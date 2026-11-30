// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @notice The fund's asset auctions on GlazeCorp. Each sells the fund's USDG for one asset at a falling price.
interface IAuction {
    function paymentToken() external view returns (address);
    function currentPrice() external view returns (uint256);
    function epochId() external view returns (uint256);
}

/// @notice GlazeCorp's helper. `buy` routes waiting revenue into the auction, takes the payment from the caller and
///         sends the auction's USDG to `revenueReceiver`.
interface IGlazePeriphery {
    function buy(
        uint256 launchId,
        address auction,
        address revenueReceiver,
        uint256 expectedEpochId,
        uint256 deadline,
        uint256 maximumPayment
    ) external;
}

interface IUniversalRouter {
    function execute(bytes calldata commands, bytes[] calldata inputs, uint256 deadline) external payable;
}

interface IPermit2 {
    function approve(address token, address spender, uint160 amount, uint48 expiration) external;
}

/// @title Auction Filler
/// @author Glowing Futures Inc.
/// @notice Fills one of the fund's asset auctions with USDG in a single transaction. The buyer's USDG buys exactly the
///         asset the auction asks for on Uniswap, the auction is filled in the buyer's name through GlazeCorp's
///         helper, and everything left over goes back to the buyer.
/// @dev The swap is a Universal Router call built by the website from a fresh quote. The buyer caps it with
///      `maxUsdgIn` and the auction price with `maxPayment`; the auction itself decides what the vault receives, so
///      no route can pay the vault less than the auction's live price. The router can only spend the USDG pulled for
///      this fill (a Permit2 allowance capped at `maxUsdgIn` that expires in the same block and is cleared after).
///      The contract holds nothing between calls and has no owner. Only USDG and the auction's asset are refunded,
///      so a route must not leave any other token here (the website's routes never do).
contract AuctionFiller is ReentrancyGuard {
    using SafeERC20 for IERC20;

    IERC20 public immutable usdg;
    IGlazePeriphery public immutable periphery;
    IUniversalRouter public immutable router;
    IPermit2 public immutable permit2;
    uint256 public immutable launchId;

    event Filled(
        address indexed buyer,
        address indexed auction,
        uint256 indexed epochId,
        uint256 usdgSpent,
        uint256 payment,
        uint256 revenue
    );

    /// @dev One fill's working figures, kept in memory to stay clear of the stack limit.
    struct Fill {
        IERC20 asset;
        uint256 usdgStart;
        uint256 assetStart;
        uint256 callerStart;
        uint256 price;
    }

    error Expired();
    error PriceAboveMaximum(uint256 price, uint256 maximum);
    error SwapShort(uint256 received, uint256 needed);
    error UsdgAuction();

    constructor(address usdg_, address periphery_, address router_, address permit2_, uint256 launchId_) {
        usdg = IERC20(usdg_);
        periphery = IGlazePeriphery(periphery_);
        router = IUniversalRouter(router_);
        permit2 = IPermit2(permit2_);
        launchId = launchId_;
    }

    /// @notice Buys the auction's asset with USDG and fills the auction for the caller.
    /// @param auction The auction (the fund's strategy contract for one asset).
    /// @param epochId The auction epoch the buyer saw; the fill reverts if someone filled it first.
    /// @param maxPayment Most asset the buyer accepts paying. The price only falls within an epoch.
    /// @param maxUsdgIn Most USDG the swap may spend: the quote plus the buyer's slippage allowance.
    /// @param commands Universal Router commands for the swap. Its output must arrive at this contract.
    /// @param inputs Universal Router inputs matching `commands`.
    /// @param deadline Last timestamp the fill may execute.
    /// @return usdgSpent USDG the fill cost the caller, before the auction's payout. The rest of `maxUsdgIn` is refunded.
    /// @return revenue USDG the auction paid the caller.
    function fill(
        address auction,
        uint256 epochId,
        uint256 maxPayment,
        uint256 maxUsdgIn,
        bytes calldata commands,
        bytes[] calldata inputs,
        uint256 deadline
    ) external nonReentrant returns (uint256 usdgSpent, uint256 revenue) {
        if (block.timestamp > deadline) revert Expired();
        Fill memory f;
        f.asset = IERC20(IAuction(auction).paymentToken());
        if (address(f.asset) == address(usdg)) revert UsdgAuction();
        f.usdgStart = usdg.balanceOf(address(this));
        f.assetStart = f.asset.balanceOf(address(this));
        f.callerStart = usdg.balanceOf(msg.sender);
        usdg.safeTransferFrom(msg.sender, address(this), maxUsdgIn);

        uint256 bought = _swap(f, maxUsdgIn, commands, inputs, deadline);
        f.price = IAuction(auction).currentPrice();
        if (f.price > maxPayment) revert PriceAboveMaximum(f.price, maxPayment);
        if (bought < f.price) revert SwapShort(bought, f.price);

        revenue = _buy(f, auction, epochId, deadline);
        _refund(f);
        // What the fill really cost the caller, whatever the route did with their USDG on the way
        usdgSpent = f.callerStart + revenue - usdg.balanceOf(msg.sender);
        emit Filled(msg.sender, auction, epochId, usdgSpent, f.price, revenue);
    }

    /// @dev The router pulls the USDG through a Permit2 allowance that only lives for this call, and sends the asset here.
    function _swap(
        Fill memory f,
        uint256 maxUsdgIn,
        bytes calldata commands,
        bytes[] calldata inputs,
        uint256 deadline
    ) private returns (uint256 bought) {
        usdg.forceApprove(address(permit2), maxUsdgIn);
        permit2.approve(address(usdg), address(router), uint160(maxUsdgIn), uint48(block.timestamp));
        router.execute(commands, inputs, deadline);
        permit2.approve(address(usdg), address(router), 0, uint48(block.timestamp));
        usdg.forceApprove(address(permit2), 0);
        bought = f.asset.balanceOf(address(this)) - f.assetStart;
    }

    /// @dev The helper takes `price` of the asset from here and pays the auction's USDG straight to the caller.
    function _buy(Fill memory f, address auction, uint256 epochId, uint256 deadline) private returns (uint256 revenue) {
        uint256 before = usdg.balanceOf(msg.sender);
        f.asset.forceApprove(address(periphery), f.price);
        periphery.buy(launchId, auction, msg.sender, epochId, deadline, f.price);
        f.asset.forceApprove(address(periphery), 0);
        revenue = usdg.balanceOf(msg.sender) - before;
    }

    /// @dev Sends what is left of this fill back to the caller.
    function _refund(Fill memory f) private {
        uint256 usdgLeft = usdg.balanceOf(address(this)) - f.usdgStart;
        if (usdgLeft > 0) usdg.safeTransfer(msg.sender, usdgLeft);
        uint256 assetLeft = f.asset.balanceOf(address(this)) - f.assetStart;
        if (assetLeft > 0) f.asset.safeTransfer(msg.sender, assetLeft);
    }
}
