// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Ownable, Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {IERC721Receiver} from "@openzeppelin/contracts/token/ERC721/IERC721Receiver.sol";
import {IPositionManager, IUniversalRouter, IPermit2, IMineSupply} from "./ReactorBonds.sol";

interface ICapsMinter {
    function minter() external view returns (address);
}

/// @notice GlazeCorp fund vault: burn CAPS, receive a share of the vault's holdings.
interface IGlazeVault {
    function redeem(uint256 amount, address recipient, address[] calldata tokens, uint256[] calldata minAmounts, uint256 deadline)
        external;
}

interface IPositionManagerMint is IPositionManager {
    function nextTokenId() external view returns (uint256);
}

/// @title Reactor Vault
/// @author Glowing Futures Inc.
/// @notice Holds the company's two reactors, the NNE/USDG and OKLO/USDG Uniswap v4 positions that Reactor Bonds add
///         to, and lets CAPS holders redeem their share of them together with their share of the fund vault.
///
///         Redeeming burns CAPS once, through the fund vault, in one transaction: the holder gets the vault's payout
///         and, from here, the same share of each reactor's liquidity (and of any tokens waiting here), paid as
///         NNE, OKLO and USDG.
///
///         Liquidity only leaves through redemptions. Trading fees go to the Welfare Fund. The owner can move a
///         reactor to a new price range (in one transaction; the tokens never leave this contract).
/// @dev Status: written and unit-tested; not deployed. Fund vault behaviour confirmed on a fork (7 Dec 2026,
///      test/fork/FundVaultProbe.t.sol): it divides by the mine's effectiveTotalSupply() read before the burn, takes
///      CAPS with transferFrom and burns them, wants its token list in ascending address order and refuses CAPS.
contract ReactorVault is Ownable2Step, ReentrancyGuard, IERC721Receiver {
    using SafeERC20 for IERC20;

    struct Swap {
        bytes commands;
        bytes[] inputs;
        uint256 minStockOut;
    }

    uint256 public constant TIMELOCK = 48 hours;
    uint256 public constant MAX_EXCLUDED = 20;

    uint8 internal constant DECREASE_LIQUIDITY = 0x01;
    uint8 internal constant MINT_POSITION = 0x02;
    uint8 internal constant SETTLE_PAIR = 0x0d;
    uint8 internal constant TAKE_PAIR = 0x11;

    IERC20 public immutable caps;
    IERC20 public immutable usdg;
    IGlazeVault public immutable fundVault;
    IPositionManagerMint public immutable positionManager;
    IUniversalRouter public immutable router;
    IPermit2 public immutable permit2;

    /// @notice Current position of each reactor (0 = NNE/USDG, 1 = OKLO/USDG). Changes when the range is moved.
    uint256[2] public positionOf;
    /// @notice Stock token of each reactor.
    address[2] public stockOf;
    /// @notice Trading fees go here (the Welfare Fund).
    address public feeRecipient;

    /// @notice Addresses whose CAPS don't count in the redemption supply (locks, treasury, bonds); they can't redeem.
    address[] internal _excluded;
    mapping(address => bool) public isExcluded;
    address[] internal _pendingExcluded;
    uint256 public pendingExcludedAt; // 0 = nothing pending

    event Redeemed(address indexed holder, uint256 capsBurned, uint256 usdgOut, uint256 stock0Out, uint256 stock1Out);
    event FeesCollected(uint256 indexed reactor, address to);
    event Reranged(uint256 indexed reactor, uint256 oldTokenId, uint256 newTokenId, int24 tickLower, int24 tickUpper);
    event PositionSet(uint256 indexed reactor, uint256 tokenId, address stock);
    event ExcludedAnnounced(address[] list, uint256 applicableAt);
    event ExcludedApplied(address[] list);
    event FeeRecipientSet(address to);

    error BadReactor();
    error BadSetting();
    error Excluded();
    error Expired();
    error Slippage(uint256 index, uint256 got, uint256 minimum);
    error NotReady();
    error CannotRenounce();
    error ZeroAmount();

    constructor(
        address caps_,
        address usdg_,
        address fundVault_,
        address positionManager_,
        address router_,
        address permit2_,
        address feeRecipient_,
        address owner_
    ) Ownable(owner_) {
        caps = IERC20(caps_);
        usdg = IERC20(usdg_);
        fundVault = IGlazeVault(fundVault_);
        positionManager = IPositionManagerMint(positionManager_);
        router = IUniversalRouter(router_);
        permit2 = IPermit2(permit2_);
        feeRecipient = feeRecipient_;
    }

    // ================================================================== views

    /// @notice CAPS that share the reactors: the supply the fund vault divides by (total supply plus CAPS mined but
    ///         not yet minted), less the excluded addresses' balances (locks, treasury, bonds, the fund vault).
    function redemptionSupply() public view returns (uint256 supply) {
        supply = IMineSupply(ICapsMinter(address(caps)).minter()).effectiveTotalSupply();
        for (uint256 i; i < _excluded.length; i++) supply -= caps.balanceOf(_excluded[i]);
    }

    function excluded() external view returns (address[] memory) {
        return _excluded;
    }

    function pendingExcluded() external view returns (address[] memory) {
        return _pendingExcluded;
    }

    /// @notice Liquidity of each reactor's position.
    function liquidityOf(uint256 reactor) public view returns (uint128) {
        uint256 id = positionOf[reactor];
        return id == 0 ? 0 : positionManager.getPositionLiquidity(id);
    }

    // ================================================================== redeem

    /// @notice Burns `amount` CAPS through the fund vault (paying you its share of the vault) and pays you the same
    ///         share of both reactors. Approve this contract for the CAPS first.
    /// @param vaultTokens, vaultMins Passed to the fund vault's redeem (its tokens, in ascending address order and
    ///        without CAPS, and the least amounts).
    /// @param mins Least USDG, reactor 0 stock and reactor 1 stock to receive from the reactors.
    function redeem(
        uint256 amount,
        address[] calldata vaultTokens,
        uint256[] calldata vaultMins,
        uint256[3] calldata mins,
        uint256 deadline
    ) external nonReentrant returns (uint256[3] memory out) {
        if (block.timestamp > deadline) revert Expired();
        if (amount == 0) revert ZeroAmount();
        if (isExcluded[msg.sender]) revert Excluded();
        uint256 supply = redemptionSupply(); // before the burn
        caps.safeTransferFrom(msg.sender, address(this), amount);

        IERC20[3] memory toks = [usdg, IERC20(stockOf[0]), IERC20(stockOf[1])];
        uint256[3] memory idle;
        for (uint256 i; i < 3; i++) idle[i] = address(toks[i]) == address(0) ? 0 : toks[i].balanceOf(address(this));

        for (uint256 r; r < 2; r++) {
            uint256 id = positionOf[r];
            if (id == 0) continue;
            uint128 liq = positionManager.getPositionLiquidity(id);
            uint256 share = uint256(liq) * amount / supply;
            _collectFees(r); // fees are the Welfare Fund's, not the redeemer's
            if (share != 0) _decrease(r, share, address(this), deadline);
        }

        for (uint256 i; i < 3; i++) {
            if (address(toks[i]) == address(0)) continue;
            uint256 got = toks[i].balanceOf(address(this)) - idle[i];
            out[i] = got + idle[i] * amount / supply;
            if (out[i] < mins[i]) revert Slippage(i, out[i], mins[i]);
            if (out[i] != 0) toks[i].safeTransfer(msg.sender, out[i]);
        }

        caps.forceApprove(address(fundVault), amount);
        fundVault.redeem(amount, msg.sender, vaultTokens, vaultMins, deadline);
        emit Redeemed(msg.sender, amount, out[0], out[1], out[2]);
    }

    // ================================================================== fees

    /// @notice Sends a reactor's trading fees to the Welfare Fund. Anyone can call it.
    function collectFees(uint256 reactor) external nonReentrant {
        if (reactor > 1) revert BadReactor();
        _collectFees(reactor);
    }

    function _collectFees(uint256 reactor) internal {
        if (positionOf[reactor] == 0) return;
        _decrease(reactor, 0, feeRecipient, block.timestamp);
        emit FeesCollected(reactor, feeRecipient);
    }

    function _decrease(uint256 reactor, uint256 liquidity, address to, uint256 deadline) internal {
        uint256 id = positionOf[reactor];
        (IPositionManager.PoolKey memory key,) = positionManager.getPoolAndPositionInfo(id);
        bytes memory actions = abi.encodePacked(DECREASE_LIQUIDITY, TAKE_PAIR);
        bytes[] memory params = new bytes[](2);
        params[0] = abi.encode(id, liquidity, uint128(0), uint128(0), bytes(""));
        params[1] = abi.encode(key.currency0, key.currency1, to);
        positionManager.modifyLiquidities(abi.encode(actions, params), deadline);
    }

    // ================================================================== owner

    /// @notice Moves a reactor to a new price range: takes all its liquidity out (fees to the Welfare Fund first),
    ///         swaps through the router if needed, and opens a new position here with `liquidity` in the new range.
    ///         Anything the new position doesn't take stays here and is shared by redeemers.
    /// @param swap Universal Router commands/inputs (empty to skip) and the least stock held here after the swap.
    function rerange(
        uint256 reactor,
        int24 tickLower,
        int24 tickUpper,
        Swap calldata swap,
        uint128 liquidity,
        uint256 deadline
    ) external onlyOwner nonReentrant {
        if (reactor > 1) revert BadReactor();
        uint256 oldId = positionOf[reactor];
        (IPositionManager.PoolKey memory key,) = positionManager.getPoolAndPositionInfo(oldId);
        _collectFees(reactor);
        _decrease(reactor, positionManager.getPositionLiquidity(oldId), address(this), deadline);

        if (swap.commands.length != 0) router.execute(swap.commands, swap.inputs, deadline);
        {
            uint256 stockBal = IERC20(stockOf[reactor]).balanceOf(address(this));
            if (stockBal < swap.minStockOut) revert Slippage(1 + reactor, stockBal, swap.minStockOut);
        }

        uint256 newId = _mint(key, tickLower, tickUpper, liquidity, deadline);
        positionOf[reactor] = newId;
        emit Reranged(reactor, oldId, newId, tickLower, tickUpper);
    }

    function _mint(IPositionManager.PoolKey memory key, int24 tickLower, int24 tickUpper, uint128 liquidity, uint256 deadline)
        internal
        returns (uint256 newId)
    {
        newId = positionManager.nextTokenId();
        bytes memory actions = abi.encodePacked(MINT_POSITION, SETTLE_PAIR);
        bytes[] memory params = new bytes[](2);
        params[0] = abi.encode(
            key,
            tickLower,
            tickUpper,
            uint256(liquidity),
            uint128(IERC20(key.currency0).balanceOf(address(this))),
            uint128(IERC20(key.currency1).balanceOf(address(this))),
            address(this),
            bytes("")
        );
        params[1] = abi.encode(key.currency0, key.currency1);
        positionManager.modifyLiquidities(abi.encode(actions, params), deadline);
    }

    /// @notice Sets a reactor's position (a position this contract holds; send it here first). A reactor that
    ///         already has liquidity can only move through `rerange`.
    function setPosition(uint256 reactor, uint256 tokenId, address stock) external onlyOwner {
        if (reactor > 1) revert BadReactor();
        if (liquidityOf(reactor) != 0) revert BadSetting();
        (IPositionManager.PoolKey memory key,) = positionManager.getPoolAndPositionInfo(tokenId);
        bool ok = (key.currency0 == stock && key.currency1 == address(usdg))
            || (key.currency1 == stock && key.currency0 == address(usdg));
        if (!ok) revert BadReactor();
        positionOf[reactor] = tokenId;
        stockOf[reactor] = stock;
        _allow(stock);
        _allow(address(usdg));
        emit PositionSet(reactor, tokenId, stock);
    }

    function _allow(address token) internal {
        IERC20(token).forceApprove(address(permit2), type(uint256).max);
        permit2.approve(token, address(positionManager), type(uint160).max, type(uint48).max);
        permit2.approve(token, address(router), type(uint160).max, type(uint48).max);
    }

    function setFeeRecipient(address to) external onlyOwner {
        if (to == address(0)) revert BadSetting();
        feeRecipient = to;
        emit FeeRecipientSet(to);
    }

    /// @notice Announces a new excluded list; it can be applied after 48 hours.
    function announceExcluded(address[] calldata list) external onlyOwner {
        if (list.length > MAX_EXCLUDED) revert BadSetting();
        _pendingExcluded = list;
        pendingExcludedAt = block.timestamp + TIMELOCK;
        emit ExcludedAnnounced(list, pendingExcludedAt);
    }

    function applyExcluded() external onlyOwner {
        if (pendingExcludedAt == 0 || block.timestamp < pendingExcludedAt) revert NotReady();
        for (uint256 i; i < _excluded.length; i++) isExcluded[_excluded[i]] = false;
        _excluded = _pendingExcluded;
        for (uint256 i; i < _excluded.length; i++) isExcluded[_excluded[i]] = true;
        delete _pendingExcluded;
        pendingExcludedAt = 0;
        emit ExcludedApplied(_excluded);
    }

    function cancelExcluded() external onlyOwner {
        delete _pendingExcluded;
        pendingExcludedAt = 0;
    }

    function onERC721Received(address, address, uint256, bytes calldata) external pure returns (bytes4) {
        return IERC721Receiver.onERC721Received.selector;
    }

    function renounceOwnership() public pure override {
        revert CannotRenounce();
    }
}
