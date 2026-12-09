// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Ownable, Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {IERC721Receiver} from "@openzeppelin/contracts/token/ERC721/IERC721Receiver.sol";
import {SafeCast} from "@openzeppelin/contracts/utils/math/SafeCast.sol";
import {IPositionManager, IPermit2, IMineSupply, PoolPrice} from "./ReactorBonds.sol";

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
    function ownerOf(uint256 tokenId) external view returns (address);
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
///         reactor to a new price range (in one transaction, without any swap, only while the pool price is inside
///         a window the owner gives; the tokens never leave this contract). Nothing here holds a router allowance.
/// @dev Status: written and unit-tested; not deployed. Fund vault behaviour confirmed on a fork (7 Dec 2026,
///      test/fork/FundVaultProbe.t.sol): it divides by the mine's effectiveTotalSupply() read before the burn, takes
///      CAPS with transferFrom and burns them, wants its token list in ascending address order and refuses CAPS.
contract ReactorVault is Ownable2Step, ReentrancyGuard, IERC721Receiver {
    using SafeERC20 for IERC20;


    uint8 internal constant INCREASE_LIQUIDITY = 0x00;
    uint8 internal constant DECREASE_LIQUIDITY = 0x01;
    uint8 internal constant MINT_POSITION = 0x02;
    uint8 internal constant SETTLE_PAIR = 0x0d;
    uint8 internal constant TAKE_PAIR = 0x11;

    IERC20 public immutable caps;
    IERC20 public immutable usdg;
    IGlazeVault public immutable fundVault;
    IPositionManagerMint public immutable positionManager;
    IPermit2 public immutable permit2;

    /// @notice Current position of each reactor (0 = NNE/USDG, 1 = OKLO/USDG). Changes when the range is moved.
    uint256[2] public positionOf;
    /// @notice Stock token of each reactor.
    address[2] public stockOf;
    /// @notice Trading fees go here (the Welfare Fund).
    address public feeRecipient;
    /// @notice The bond contract: the only caller of addLiquidity. It can only ever add to the reactors.
    address public bonds;

    event Redeemed(address indexed holder, uint256 capsBurned, uint256 usdgOut, uint256 stock0Out, uint256 stock1Out);
    event FeesCollected(uint256 indexed reactor, address to);
    event Reranged(uint256 indexed reactor, uint256 oldTokenId, uint256 newTokenId, int24 tickLower, int24 tickUpper);
    event PositionSet(uint256 indexed reactor, uint256 tokenId, address stock);
    event FeeRecipientSet(address to);
    event BondsSet(address bonds);
    event LiquidityAdded(uint256 indexed reactor, uint128 liquidity, uint256 amount0, uint256 amount1);

    error BadReactor();
    error BadSetting();
    error Expired();
    error Slippage(uint256 index, uint256 got, uint256 minimum);
    error CannotRenounce();
    error ZeroAmount();
    error NotBonds();
    error PriceOutsideWindow(uint160 sqrtPriceX96);

    constructor(
        address caps_,
        address usdg_,
        address fundVault_,
        address positionManager_,
        address permit2_,
        address feeRecipient_,
        address owner_
    ) Ownable(owner_) {
        caps = IERC20(caps_);
        usdg = IERC20(usdg_);
        fundVault = IGlazeVault(fundVault_);
        positionManager = IPositionManagerMint(positionManager_);
        permit2 = IPermit2(permit2_);
        feeRecipient = feeRecipient_;
    }

    // ================================================================== views

    /// @notice CAPS that share the reactors: exactly the supply the fund vault divides by (total supply plus CAPS
    ///         mined but not yet minted), so one CAPS gets the same share of the reactors as of the fund vault. Locked
    ///         and treasury CAPS count, as they do in the fund vault: they become redeemable when released.
    function redemptionSupply() public view returns (uint256) {
        return IMineSupply(ICapsMinter(address(caps)).minter()).effectiveTotalSupply();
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
        uint256 supply = redemptionSupply(); // before the burn
        caps.safeTransferFrom(msg.sender, address(this), amount);

        IERC20[3] memory toks = [usdg, IERC20(stockOf[0]), IERC20(stockOf[1])];
        uint256[3] memory idle;
        for (uint256 i; i < 3; i++) idle[i] = address(toks[i]) == address(0) ? 0 : toks[i].balanceOf(address(this));

        for (uint256 r; r < 2; r++) {
            uint256 id = positionOf[r];
            if (id == 0) continue;
            uint128 liq = positionManager.getPositionLiquidity(id);
            if (liq == 0) continue; // v4 refuses to touch an empty position, even to collect fees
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

    // ================================================================== bonds

    /// @notice Adds `liquidity` to a reactor. Only the bond contract calls it, after sending in up to `max0`/`max1`
    ///         of the pool's currency0/currency1 (pulled from it here); whatever the position doesn't take goes back.
    ///         Only the tokens pulled in this call can go back, so the bond contract (whoever it is) can only ever add
    ///         to the reactors. The vault owns the position: the bond contract needs no approval over it.
    function addLiquidity(uint256 reactor, uint128 liquidity, uint256 max0, uint256 max1, uint256 deadline)
        external
        nonReentrant
        returns (uint256 used0, uint256 used1)
    {
        if (msg.sender != bonds) revert NotBonds();
        if (reactor > 1 || positionOf[reactor] == 0) revert BadReactor();
        _collectFees(reactor); // otherwise v4 would fold the pending fees into this add
        uint256 id = positionOf[reactor];
        (IPositionManager.PoolKey memory key,) = positionManager.getPoolAndPositionInfo(id);
        IERC20 t0 = IERC20(key.currency0);
        IERC20 t1 = IERC20(key.currency1);
        t0.safeTransferFrom(msg.sender, address(this), max0);
        t1.safeTransferFrom(msg.sender, address(this), max1);
        uint256 b0 = t0.balanceOf(address(this));
        uint256 b1 = t1.balanceOf(address(this));

        bytes memory actions = abi.encodePacked(INCREASE_LIQUIDITY, SETTLE_PAIR);
        bytes[] memory params = new bytes[](2);
        params[0] =
            abi.encode(id, uint256(liquidity), SafeCast.toUint128(max0), SafeCast.toUint128(max1), bytes(""));
        params[1] = abi.encode(key.currency0, key.currency1);
        positionManager.modifyLiquidities(abi.encode(actions, params), deadline);

        used0 = b0 - t0.balanceOf(address(this));
        used1 = b1 - t1.balanceOf(address(this));
        if (max0 > used0) t0.safeTransfer(msg.sender, max0 - used0);
        if (max1 > used1) t1.safeTransfer(msg.sender, max1 - used1);
        emit LiquidityAdded(reactor, liquidity, used0, used1);
    }

    // ================================================================== fees

    /// @notice Sends a reactor's trading fees to the Welfare Fund. Anyone can call it.
    function collectFees(uint256 reactor) external nonReentrant {
        if (reactor > 1) revert BadReactor();
        _collectFees(reactor);
    }

    function _collectFees(uint256 reactor) internal {
        uint256 id = positionOf[reactor];
        if (id == 0 || positionManager.getPositionLiquidity(id) == 0) return; // nothing to collect from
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

    /// @notice Moves a reactor to a new price range: takes all its liquidity out (fees to the Welfare Fund first)
    ///         and opens a new position here with `liquidity` in the new range. No swap: whatever the new position
    ///         doesn't take stays here and is shared by redeemers (bonds rebalance it over time).
    ///         Only while the pool's live price is within [minSqrtPriceX96, maxSqrtPriceX96], so nobody can move the
    ///         pool first and have the new position minted at a price they chose.
    function rerange(
        uint256 reactor,
        int24 tickLower,
        int24 tickUpper,
        uint128 liquidity,
        uint160 minSqrtPriceX96,
        uint160 maxSqrtPriceX96,
        uint256 deadline
    ) external onlyOwner nonReentrant {
        if (reactor > 1 || positionOf[reactor] == 0) revert BadReactor();
        if (liquidity == 0 || minSqrtPriceX96 == 0 || maxSqrtPriceX96 < minSqrtPriceX96) revert BadSetting();
        uint256 oldId = positionOf[reactor];
        (IPositionManager.PoolKey memory key,) = positionManager.getPoolAndPositionInfo(oldId);
        uint160 sqrtP = PoolPrice.sqrtPriceX96(positionManager, key);
        if (sqrtP < minSqrtPriceX96 || sqrtP > maxSqrtPriceX96) revert PriceOutsideWindow(sqrtP);
        _collectFees(reactor);
        _decrease(reactor, positionManager.getPositionLiquidity(oldId), address(this), deadline);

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
            SafeCast.toUint128(IERC20(key.currency0).balanceOf(address(this))),
            SafeCast.toUint128(IERC20(key.currency1).balanceOf(address(this))),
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
        // the vault must own it, and it can't be the other reactor's position or stock (one position twice would pay
        // every redeemer twice)
        if (positionManager.ownerOf(tokenId) != address(this)) revert BadReactor();
        uint256 other = 1 - reactor;
        if (tokenId == positionOf[other] || stock == stockOf[other]) revert BadReactor();
        // switching stocks would strand the old stock still waiting here
        address oldStock = stockOf[reactor];
        if (oldStock != address(0) && oldStock != stock && IERC20(oldStock).balanceOf(address(this)) != 0) {
            revert BadSetting();
        }
        (IPositionManager.PoolKey memory key,) = positionManager.getPoolAndPositionInfo(tokenId);
        bool ok = (key.currency0 == stock && key.currency1 == address(usdg))
            || (key.currency1 == stock && key.currency0 == address(usdg));
        // no hook: a hook runs on every add and remove and could skim them
        if (!ok || key.hooks != address(0)) revert BadReactor();
        if (positionManager.getPositionLiquidity(tokenId) == 0) revert BadSetting();
        positionOf[reactor] = tokenId;
        stockOf[reactor] = stock;
        _allow(stock);
        _allow(address(usdg));
        emit PositionSet(reactor, tokenId, stock);
    }

    function _allow(address token) internal {
        IERC20(token).forceApprove(address(permit2), type(uint256).max);
        permit2.approve(token, address(positionManager), type(uint160).max, type(uint48).max);
    }

    /// @notice Sets the bond contract. Harmless to change: addLiquidity only ever adds the caller's own tokens and
    ///         sends back only what it pulled from the caller in that call.
    function setBonds(address bonds_) external onlyOwner {
        bonds = bonds_;
        emit BondsSet(bonds_);
    }

    function setFeeRecipient(address to) external onlyOwner {
        if (to == address(0)) revert BadSetting();
        feeRecipient = to;
        emit FeeRecipientSet(to);
    }

    function onERC721Received(address, address, uint256, bytes calldata) external pure returns (bytes4) {
        return IERC721Receiver.onERC721Received.selector;
    }

    function renounceOwnership() public pure override {
        revert CannotRenounce();
    }
}
