// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {IERC20Metadata} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Ownable, Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {SafeCast} from "@openzeppelin/contracts/utils/math/SafeCast.sol";

/// @notice The parts of CAPS the bonds read.
interface ICaps is IERC20 {
    function lifetimeBurned() external view returns (uint256);
    function minter() external view returns (address);
    function burn(uint256 amount) external;
}

/// @notice The CAPS mine (CAPS's minter). The fund vault divides by this supply when it redeems: total supply plus
///         the CAPS the current shift has mined but not minted yet.
interface IMineSupply {
    function effectiveTotalSupply() external view returns (uint256);
}

/// @notice Uniswap v4 PositionManager, as far as the bonds use it.
interface IPositionManager {
    struct PoolKey {
        address currency0;
        address currency1;
        uint24 fee;
        int24 tickSpacing;
        address hooks;
    }

    function modifyLiquidities(bytes calldata unlockData, uint256 deadline) external payable;
    function getPoolAndPositionInfo(uint256 tokenId) external view returns (PoolKey memory, uint256);
    function getPositionLiquidity(uint256 tokenId) external view returns (uint128);
    function poolManager() external view returns (address);
}

interface IExtsload {
    function extsload(bytes32 slot) external view returns (bytes32);
}

/// @notice Reads a Uniswap v4 pool's live price straight from the PoolManager's storage (as v4's StateLibrary does).
library PoolPrice {
    /// @dev v4 PoolManager: `mapping(PoolId => Pool.State) internal _pools` sits at storage slot 6; slot0 comes first
    ///      in Pool.State, with sqrtPriceX96 in its lowest 160 bits.
    bytes32 internal constant POOLS_SLOT = bytes32(uint256(6));

    function sqrtPriceX96(IPositionManager pm, IPositionManager.PoolKey memory key) internal view returns (uint160) {
        bytes32 poolId = keccak256(abi.encode(key));
        bytes32 slot = keccak256(abi.encodePacked(poolId, POOLS_SLOT));
        return uint160(uint256(IExtsload(pm.poolManager()).extsload(slot)));
    }

    /// @notice The sqrt price (Q64.96) at a tick: 1.0001^(tick/2) × 2^96, rounded up.
    /// @dev Own implementation: multiplies 2^128 by sqrt(1.0001)^(-2^i) (Q128, computed independently to 120 digits)
    ///      for each set bit i of |tick|, then inverts for positive ticks.
    function sqrtPriceAtTick(int24 tick) internal pure returns (uint160) {
        uint256 a = tick < 0 ? uint256(-int256(tick)) : uint256(int256(tick));
        require(a <= 887_272, "tick");
        uint256 r = 1 << 128;
        if (a & 0x1 != 0) r = (r * 0xfffcb933bd6fad37aa2d162d1a594001) >> 128;
        if (a & 0x2 != 0) r = (r * 0xfff97272373d413259a46990580e2139) >> 128;
        if (a & 0x4 != 0) r = (r * 0xfff2e50f5f656932ef12357cf3c7fdcb) >> 128;
        if (a & 0x8 != 0) r = (r * 0xffe5caca7e10e4e61c3624eaa0941ccf) >> 128;
        if (a & 0x10 != 0) r = (r * 0xffcb9843d60f6159c9db58835c926643) >> 128;
        if (a & 0x20 != 0) r = (r * 0xff973b41fa98c081472e6896dfb254bf) >> 128;
        if (a & 0x40 != 0) r = (r * 0xff2ea16466c96a3843ec78b326b52860) >> 128;
        if (a & 0x80 != 0) r = (r * 0xfe5dee046a99a2a811c461f1969c3052) >> 128;
        if (a & 0x100 != 0) r = (r * 0xfcbe86c7900a88aedcffc83b479aa3a3) >> 128;
        if (a & 0x200 != 0) r = (r * 0xf987a7253ac413176f2b074cf7815e53) >> 128;
        if (a & 0x400 != 0) r = (r * 0xf3392b0822b70005940c7a398e4b70f2) >> 128;
        if (a & 0x800 != 0) r = (r * 0xe7159475a2c29b7443b29c7fa6e889d8) >> 128;
        if (a & 0x1000 != 0) r = (r * 0xd097f3bdfd2022b8845ad8f792aa5825) >> 128;
        if (a & 0x2000 != 0) r = (r * 0xa9f746462d870fdf8a65dc1f90e061e4) >> 128;
        if (a & 0x4000 != 0) r = (r * 0x70d869a156d2a1b890bb3df62baf32f6) >> 128;
        if (a & 0x8000 != 0) r = (r * 0x31be135f97d08fd981231505542fcfa5) >> 128;
        if (a & 0x10000 != 0) r = (r * 0x9aa508b5b7a84e1c677de54f3e99bc8) >> 128;
        if (a & 0x20000 != 0) r = (r * 0x5d6af8dedb81196699c329225ee604) >> 128;
        if (a & 0x40000 != 0) r = (r * 0x2216e584f5fa1ea926041bedfe97) >> 128;
        if (a & 0x80000 != 0) r = (r * 0x48a170391f7dc42444e8fa2) >> 128;
        if (tick > 0) r = type(uint256).max / r;
        return uint160((r >> 32) + (r % (1 << 32) == 0 ? 0 : 1));
    }

    /// @notice What `liquidity` in [sqrtA, sqrtB] holds at sqrt price `sqrtP`, as (amount0, amount1). Rounds down.
    function amountsForLiquidity(uint160 sqrtP, uint160 sqrtA, uint160 sqrtB, uint128 liquidity)
        internal
        pure
        returns (uint256 amount0, uint256 amount1)
    {
        if (sqrtP < sqrtA) sqrtP = sqrtA;
        if (sqrtP > sqrtB) sqrtP = sqrtB;
        if (sqrtP < sqrtB) amount0 = Math.mulDiv(uint256(liquidity) << 96, sqrtB - sqrtP, sqrtB) / sqrtP;
        if (sqrtP > sqrtA) amount1 = Math.mulDiv(liquidity, sqrtP - sqrtA, 1 << 96);
    }

    /// @notice The sqrt price (Q64.96) for `usdgPerStock` (USDG, 6 decimals, per whole stock of `stockDecimals`).
    function sqrtPriceFor(uint256 price, uint8 stockDecimals, bool stockIs0) internal pure returns (uint160) {
        uint256 one = 10 ** stockDecimals;
        uint256 ratio = stockIs0 ? Math.mulDiv(price, 1 << 192, one) : Math.mulDiv(one, 1 << 192, price);
        return SafeCast.toUint160(Math.sqrt(ratio));
    }

    /// @notice USDG (6 decimals) per whole stock token (18 decimals) at a pool price.
    function usdgPerStock(uint160 sqrtP, bool stockIs0) internal pure returns (uint256) {
        uint256 p = Math.mulDiv(sqrtP, sqrtP, 1 << 96); // price1/price0 × 2^96
        if (p == 0) return 0;
        return stockIs0 ? Math.mulDiv(p, 1e18, 1 << 96) : Math.mulDiv(1e18, 1 << 96, p);
    }
}

/// @notice The Reactor Vault, which holds the positions and sends their fees to the Welfare Fund.
interface IReactorVault {
    function positionOf(uint256 reactor) external view returns (uint256);
    function collectFees(uint256 reactor) external;
    function redemptionSupply() external view returns (uint256);
    function liquidityOf(uint256 reactor) external view returns (uint128);
    function addLiquidity(uint256 reactor, uint128 liquidity, uint256 max0, uint256 max1, uint256 deadline)
        external
        returns (uint256 used0, uint256 used1);
}

interface IUniversalRouter {
    function execute(bytes calldata commands, bytes[] calldata inputs, uint256 deadline) external payable;
}

interface IPermit2 {
    function approve(address token, address spender, uint160 amount, uint48 expiration) external;
}

/// @title Reactor Bonds
/// @author Glowing Futures Inc.
/// @notice Buy CAPS at a discount by adding liquidity to the company's reactors: the NNE/USDG and OKLO/USDG
///         Uniswap v4 positions held by the Reactor Vault, which CAPS holders can redeem a share of. Pay with USDG (part of it is swapped into the
///         stock and both go into the position) or bring the stock and USDG yourself. The CAPS vest over 3 days.
///
///         How much can be bonded each day:
///         - Automatic mode: half of the CAPS burned the day before (read from CAPS itself), but only while the
///           CAPS market cap is at least $50,000. Split 50/50 between the two reactors.
///         - Every one of those numbers can be changed by the owner, at any time: the share of burns, the market-cap
///           floor, the split (anything from 100/0 to 0/100), the vesting time, the discount. The owner can also set
///           a manual amount for the day, which replaces the automatic one, or switch automatic mode off.
///
///         Backing guard: bonds stop whenever the discounted bond price is not above the backing per CAPS (what one
///         CAPS redeems for: its share of the fund vault plus its share of the reactors) plus a safety margin. Below
///         that, every bond would hand out CAPS for less than they redeem for and dilute every holder.
///
///         Trading fees on the positions go to the Welfare Fund (collected by the Reactor Vault before each bond).
///         Bonded CAPS come from CAPS already held by this contract (sent from the company treasury). They are never
///         minted, and no CAPS ever goes into a pool.
/// @dev Status: written and unit-tested; not deployed. Fork tests against the live reactor positions come before
///      any deployment.
contract ReactorBonds is Ownable2Step, ReentrancyGuard {
    using SafeERC20 for IERC20;

    // ------------------------------------------------------------------ constants
    uint256 public constant BPS = 10_000;
    uint256 public constant MAX_DISCOUNT_BPS = 3_000; // never more than 30% off
    uint64 public constant MAX_VESTING = 30 days;
    uint64 public constant MAX_PRICE_AGE_CAP = 1 days;
    uint256 public constant MAX_BACKING_MARGIN_BPS = 5_000;

    // ------------------------------------------------------------------ fixed addresses
    ICaps public immutable caps;
    IERC20 public immutable usdg;
    IPositionManager public immutable positionManager;
    IUniversalRouter public immutable router;
    IPermit2 public immutable permit2;

    // ------------------------------------------------------------------ reactors
    struct Reactor {
        uint256 tokenId; // the v4 position bonds go to: the Reactor Vault's newest for this reactor, read at each bond
        address stock; // the stock token in the pool, next to USDG
        address currency0; // pool currencies, in pool order
        address currency1;
        bool enabled;
        uint256 index; // the reactor's number (filled in memory)
    }

    /// @notice 0 = NNE/USDG, 1 = OKLO/USDG.
    Reactor[2] public reactors;
    /// @notice Holds the positions; collects their fees to the Welfare Fund before each bond.
    IReactorVault public immutable reactorVault;
    /// @notice Where spare CAPS go back to (the Treasury Lock). Never a wallet.
    address public immutable treasury;

    // ------------------------------------------------------------------ prices (set by the keeper)
    /// @notice USD per whole CAPS, 18 decimals (CAPS trades far below a cent, so 6 decimals would be too coarse).
    uint256 public capsPrice;
    /// @notice USDG (6 decimals) per whole token, for reactor 0's stock and reactor 1's stock.
    uint256[2] public stockPrice;
    /// @notice USDG value (6 decimals) of what the fund vault pays out on redemption (its stocks and its CAPS/WETH
    ///         LP; its own CAPS can't be redeemed and count for nothing), at the keeper's prices.
    uint256 public fundVaultValue;
    /// @notice USDG value (6 decimals) of the two reactors (positions plus tokens waiting in the Reactor Vault).
    uint256 public reactorValue;
    /// @notice Bonds need the discounted price above backing per CAPS by at least this much (500 = 5%).
    uint256 public backingMarginBps = 500;
    uint64 public pricesUpdatedAt;
    uint64 public maxPriceAge = 15 minutes;
    address public keeper;

    // ------------------------------------------------------------------ sizing
    /// @notice Automatic sizing on or off. Off: only a manual amount for the day can be bonded.
    bool public autoMode = true;
    /// @notice Automatic capacity as a share of the previous day's burns (5000 = half).
    uint256 public autoBurnShareBps = 5_000;
    /// @notice Automatic capacity only while the market cap (USDG, 6 decimals) is at least this.
    uint256 public minMarketCap = 50_000e6;
    /// @notice Share of the day's capacity for reactor 0 (NNE); the rest goes to reactor 1 (OKLO).
    uint256 public reactor0ShareBps = 5_000;
    /// @notice Safety ceiling on CAPS bonded in any one day, whatever the mode.
    uint256 public maxDailyCapacity = 1_000_000e18;
    /// @notice Largest single bond, in USDG value (6 decimals): keeps each swap and price impact small.
    uint256 public maxBondValue = 2_000e6;
    /// @notice Discount on the CAPS price, in basis points.
    uint256 public discountBps = 500;
    /// @notice How long bonded CAPS take to vest, linearly.
    uint64 public vesting = 3 days;
    bool public paused;

    /// @notice Burn snapshots: CAPS lifetimeBurned at the first action of a UTC day (the keeper pokes just after
    ///         midnight), for the latest snapshot day and the one before it.
    uint256 public snapDay;
    uint256 public snapBurned;
    uint256 public prevSnapDay;
    uint256 public prevSnapBurned;
    /// @notice A manual capacity for a given day (replaces the automatic one when set).
    mapping(uint256 day => uint256) public manualCapacity;
    mapping(uint256 day => bool) public manualSet;
    /// @notice CAPS bonded so far on a given day, per reactor.
    mapping(uint256 day => uint256[2]) internal _bondedOnDay;

    struct Swap {
        bytes commands;
        bytes[] inputs;
        uint256 minStockOut;
    }

    // ------------------------------------------------------------------ notes
    struct Note {
        uint128 amount; // CAPS owed in total
        uint128 claimed;
        uint64 start;
        uint64 duration;
    }

    mapping(address owner => Note[]) internal _notes;
    /// @notice CAPS still owed to bonders; never available to withdraw.
    uint256 public totalOwed;

    // ------------------------------------------------------------------ events / errors
    event Bonded(address indexed bonder, uint256 indexed reactor, uint256 noteId, uint256 value, uint256 capsOut, bool zap);
    event Claimed(address indexed bonder, uint256 amount);
    event KeeperSet(address keeper);
    event FreeCapsReturned(uint256 amount);
    event FreeCapsBurned(uint256 amount);
    event PricesSet(uint256 caps, uint256 stock0, uint256 stock1, uint256 fundVaultValue, uint256 reactorValue);
    event DaySnapshotted(uint256 indexed day, uint256 lifetimeBurned);
    event ManualCapacitySet(uint256 indexed day, uint256 amount, bool set);
    event SettingsChanged();
    event ReactorSet(uint256 indexed reactor, uint256 tokenId, address stock, bool enabled);

    error Paused();
    error NotKeeper();
    error BadReactor();
    error ReactorOff();
    error PricesStale();
    error Expired();
    error TooBig(uint256 value, uint256 max);
    error OverCapacity(uint256 capsOut, uint256 available);
    error SlippageCaps(uint256 capsOut, uint256 minimum);
    error SlippageStock(uint256 received, uint256 minimum);
    error NotEnoughCaps(uint256 needed, uint256 free);
    error BadSetting();
    error CannotRenounce();
    error NothingToClaim();
    error BelowBacking(uint256 bondPrice, uint256 floor);

    constructor(
        address caps_,
        address usdg_,
        address positionManager_,
        address router_,
        address permit2_,
        address reactorVault_,
        address treasury_,
        address owner_,
        address keeper_
    ) Ownable(owner_) {
        if (
            caps_ == address(0) || usdg_ == address(0) || positionManager_ == address(0) || router_ == address(0)
                || permit2_ == address(0) || reactorVault_ == address(0) || treasury_ == address(0)
        ) revert BadSetting();
        treasury = treasury_;
        caps = ICaps(caps_);
        usdg = IERC20(usdg_);
        positionManager = IPositionManager(positionManager_);
        router = IUniversalRouter(router_);
        permit2 = IPermit2(permit2_);
        reactorVault = IReactorVault(reactorVault_);
        keeper = keeper_;
        snapDay = prevSnapDay = _today();
        snapBurned = prevSnapBurned = caps.lifetimeBurned();
    }

    // ================================================================== sizing (views)

    function _today() internal view returns (uint256) {
        return block.timestamp / 1 days;
    }

    /// @notice CAPS burned during the previous day (a daily average if no snapshot was taken for a while).
    function burnedYesterday() public view returns (uint256) {
        uint256 today = _today();
        (uint256 fromDay, uint256 fromBurned, uint256 toDay, uint256 toBurned) = today == snapDay
            ? (prevSnapDay, prevSnapBurned, snapDay, snapBurned)
            : (snapDay, snapBurned, today, caps.lifetimeBurned());
        if (toDay <= fromDay || toBurned <= fromBurned) return 0;
        return (toBurned - fromBurned) / (toDay - fromDay);
    }

    /// @notice CAPS market cap in USDG (6 decimals), from the keeper's CAPS price.
    function marketCap() public view returns (uint256) {
        return caps.totalSupply() * capsPrice / 1e30;
    }

    /// @notice The price bonds sell CAPS at: the keeper's CAPS price less the discount (USD, 18 decimals).
    function bondPrice() public view returns (uint256) {
        return capsPrice * (BPS - discountBps) / BPS;
    }

    /// @notice What one CAPS redeems for (USD, 18 decimals): fund vault value over the supply the fund vault divides
    ///         by, plus reactor value over the Reactor Vault's redemption supply.
    function backingPerCaps() public view returns (uint256 backing) {
        uint256 fundSupply = IMineSupply(caps.minter()).effectiveTotalSupply();
        if (fundSupply != 0) backing = fundVaultValue * 1e30 / fundSupply;
        uint256 reactorSupply = reactorVault.redemptionSupply();
        if (reactorSupply != 0) backing += reactorValue * 1e30 / reactorSupply;
    }

    /// @notice The lowest bond price allowed: backing per CAPS plus the margin (USD, 18 decimals).
    function backingFloor() public view returns (uint256) {
        return backingPerCaps() * (BPS + backingMarginBps) / BPS;
    }

    /// @notice True when the bond price is above the backing floor (bonds may still be off for other reasons).
    function aboveBacking() public view returns (bool) {
        return bondPrice() > backingFloor();
    }

    /// @notice CAPS that can be bonded today in total, before the split.
    function todayCapacity() public view returns (uint256 total) {
        uint256 today = _today();
        if (manualSet[today]) {
            total = manualCapacity[today];
        } else if (autoMode && marketCap() >= minMarketCap) {
            total = burnedYesterday() * autoBurnShareBps / BPS;
        }
        if (total > maxDailyCapacity) total = maxDailyCapacity;
    }

    /// @notice CAPS that can still be bonded today through a reactor.
    function available(uint256 reactor) public view returns (uint256) {
        if (reactor > 1) revert BadReactor();
        uint256 total = todayCapacity();
        uint256 share = reactor == 0 ? total * reactor0ShareBps / BPS : total - total * reactor0ShareBps / BPS;
        uint256 used = _bondedOnDay[_today()][reactor];
        return share > used ? share - used : 0;
    }

    function bondedToday(uint256 reactor) external view returns (uint256) {
        return _bondedOnDay[_today()][reactor];
    }

    /// @notice CAPS out for a bond worth `value` USDG (6 decimals), at today's discount.
    function quote(uint256 value) public view returns (uint256) {
        return value * 1e30 / bondPrice();
    }

    /// @notice CAPS held here that are not owed to anyone.
    function freeCaps() public view returns (uint256) {
        uint256 bal = caps.balanceOf(address(this));
        return bal > totalOwed ? bal - totalOwed : 0;
    }

    // ================================================================== bonding

    /// @notice Bond with USDG: `usdgIn` is pulled, part is swapped into the stock through `commands`/`inputs` on the
    ///         Universal Router (built by the website from a fresh quote), then the stock and the rest of the USDG are
    ///         added to the reactor's position. Whatever the position doesn't take is sent back to you.
    /// @param swap Universal Router commands/inputs for USDG -> stock (empty to skip) and the least stock to receive.
    /// @param liquidity The liquidity to add, computed by the website for the amounts after the swap.
    /// @param minCapsOut The least CAPS the bond must give.
    function bondWithUsdg(
        uint256 reactor,
        uint256 usdgIn,
        Swap calldata swap,
        uint128 liquidity,
        uint256 minCapsOut,
        uint256 deadline
    ) external nonReentrant returns (uint256 noteId) {
        (Reactor memory r, uint256 creditPrice) = _open(reactor, deadline);
        usdg.safeTransferFrom(msg.sender, address(this), usdgIn);

        IERC20 stock = IERC20(r.stock);
        (uint256 stockGot, uint256 usdgLeft) = _swap(stock, usdgIn, swap, deadline);
        uint256 value = _fill(r, creditPrice, liquidity, stockGot, usdgLeft, deadline);
        // Only what actually went into the reactor counts, at the keeper's prices: a swap routed elsewhere, or
        // badly, earns nothing.
        noteId = _issue(reactor, value, minCapsOut, true);
    }

    /// @dev Runs the swap on the Universal Router; returns the stock received and the USDG left of `usdgIn`.
    function _swap(IERC20 stock, uint256 usdgIn, Swap calldata swap, uint256 deadline)
        internal
        returns (uint256 stockGot, uint256 usdgLeft)
    {
        uint256 stockBefore = stock.balanceOf(address(this));
        uint256 usdgBefore = usdg.balanceOf(address(this));
        if (swap.commands.length != 0) {
            // the router may take at most this bond's USDG, and nothing else held here
            permit2.approve(address(usdg), address(router), SafeCast.toUint160(usdgIn), uint48(block.timestamp));
            router.execute(swap.commands, swap.inputs, deadline);
            permit2.approve(address(usdg), address(router), 0, 0);
        }
        stockGot = stock.balanceOf(address(this)) - stockBefore;
        if (stockGot < swap.minStockOut) revert SlippageStock(stockGot, swap.minStockOut);
        usdgLeft = usdgIn - (usdgBefore - usdg.balanceOf(address(this)));
    }

    /// @notice Bond with the reactor's two tokens: up to `stockMax` stock and `usdgMax` USDG are added to the
    ///         position as `liquidity`; the unused part is sent back. Valued at the keeper's prices.
    function bondWithLiquidity(
        uint256 reactor,
        uint256 stockMax,
        uint256 usdgMax,
        uint128 liquidity,
        uint256 minCapsOut,
        uint256 deadline
    ) external nonReentrant returns (uint256 noteId) {
        (Reactor memory r, uint256 creditPrice) = _open(reactor, deadline);
        IERC20 stock = IERC20(r.stock);
        stock.safeTransferFrom(msg.sender, address(this), stockMax);
        usdg.safeTransferFrom(msg.sender, address(this), usdgMax);
        noteId = _issue(reactor, _fill(r, creditPrice, liquidity, stockMax, usdgMax, deadline), minCapsOut, false);
    }

    /// @dev Adds the liquidity, sends back what the position didn't take, and returns the USDG value of what went in.
    function _fill(Reactor memory r, uint256 creditPrice, uint128 liquidity, uint256 stockMax, uint256 usdgMax, uint256 deadline)
        internal
        returns (uint256)
    {
        // the Reactor Vault collects the fees to the Welfare Fund first, so they never count towards this bond
        (uint256 stockUsed, uint256 usdgUsed) = _addLiquidity(r, r.index, liquidity, stockMax, usdgMax, deadline);
        _refund(IERC20(r.stock), stockMax - stockUsed);
        _refund(usdg, usdgMax - usdgUsed);
        return _valueAt(r, r.tokenId, liquidity, creditPrice);
    }

    /// @notice USDG value (6 decimals) a bond adding `liquidity` to position `tokenId` would be credited now: the
    ///         tokens that liquidity holds at the credit price, valued at that price. The credit price is the lower
    ///         of the keeper's stock price and the pool's live price (the pool's as it was before any zap swap).
    ///         At a given price that value is the least those tokens can be worth whatever the pool price, and it
    ///         only rises with the price: moving the pool before a bond earns nothing, and a keeper price above the
    ///         market (a stale one) doesn't raise the credit.
    function liquidityValue(uint256 reactor, uint256 tokenId, uint128 liquidity) public view returns (uint256) {
        Reactor memory r = reactors[reactor];
        r.index = reactor;
        return _valueAt(r, tokenId, liquidity, Math.min(stockPrice[reactor], _poolPrice(r, tokenId)));
    }

    function _valueAt(Reactor memory r, uint256 tokenId, uint128 liquidity, uint256 price)
        internal
        view
        returns (uint256)
    {
        (IPositionManager.PoolKey memory key, uint256 info) = positionManager.getPoolAndPositionInfo(tokenId);
        bool stockIs0 = key.currency0 == r.stock;
        uint8 dec = IERC20Metadata(r.stock).decimals();
        // v4 PositionInfo: tickLower in bits 8-31, tickUpper in bits 32-55
        uint160 sqrtA = PoolPrice.sqrtPriceAtTick(int24(uint24(info >> 8)));
        uint160 sqrtB = PoolPrice.sqrtPriceAtTick(int24(uint24(info >> 32)));
        (uint256 a0, uint256 a1) =
            PoolPrice.amountsForLiquidity(PoolPrice.sqrtPriceFor(price, dec, stockIs0), sqrtA, sqrtB, liquidity);
        (uint256 stockAmt, uint256 usdgAmt) = stockIs0 ? (a0, a1) : (a1, a0);
        return usdgAmt + stockAmt * price / (10 ** dec);
    }

    /// @notice The reactor pool's live price, in USDG (6 decimals) per whole stock token.
    function poolPrice(uint256 reactor) public view returns (uint256) {
        return _poolPrice(reactors[reactor], reactorVault.positionOf(reactor));
    }

    function _poolPrice(Reactor memory r, uint256 tokenId) internal view returns (uint256) {
        (IPositionManager.PoolKey memory key,) = positionManager.getPoolAndPositionInfo(tokenId);
        return PoolPrice.usdgPerStock(PoolPrice.sqrtPriceX96(positionManager, key), key.currency0 == r.stock);
    }

    /// @dev Checks a bond may go ahead; returns the reactor and the credit price: the lower of the keeper's stock
    ///      price and the pool's live price before any swap.
    function _open(uint256 reactor, uint256 deadline) internal returns (Reactor memory r, uint256 creditPrice) {
        if (paused) revert Paused();
        if (block.timestamp > deadline) revert Expired();
        if (reactor > 1) revert BadReactor();
        r = reactors[reactor];
        r.index = reactor;
        if (!r.enabled) revert ReactorOff();
        r.tokenId = reactorVault.positionOf(reactor);
        (IPositionManager.PoolKey memory key,) = positionManager.getPoolAndPositionInfo(r.tokenId);
        if (key.currency0 != r.currency0 || key.currency1 != r.currency1 || key.hooks != address(0)) revert BadReactor();
        if (block.timestamp > pricesUpdatedAt + maxPriceAge) revert PricesStale();
        uint256 price = bondPrice();
        uint256 floor = backingFloor();
        if (price <= floor) revert BelowBacking(price, floor);
        creditPrice = Math.min(stockPrice[reactor], _poolPrice(r, r.tokenId));
        _snapshot();
    }

    /// @dev Takes the first-of-the-day burn snapshot (anyone's first action of a UTC day does it).
    function _snapshot() internal {
        uint256 today = _today();
        if (today == snapDay) return;
        (prevSnapDay, prevSnapBurned) = (snapDay, snapBurned);
        snapDay = today;
        snapBurned = caps.lifetimeBurned();
        emit DaySnapshotted(today, snapBurned);
    }

    /// @notice Takes today's burn snapshot; harmless, anyone can call it (the keeper does, just after midnight UTC).
    function poke() external {
        _snapshot();
    }

    function _issue(uint256 reactor, uint256 value, uint256 minCapsOut, bool zap) internal returns (uint256 noteId) {
        if (value > maxBondValue) revert TooBig(value, maxBondValue);
        uint256 out = quote(value);
        if (out < minCapsOut) revert SlippageCaps(out, minCapsOut);
        uint256 avail = available(reactor);
        if (out > avail) revert OverCapacity(out, avail);
        uint256 free = freeCaps();
        if (out > free) revert NotEnoughCaps(out, free);
        _bondedOnDay[_today()][reactor] += out;
        totalOwed += out;
        noteId = _notes[msg.sender].length;
        _notes[msg.sender].push(Note(SafeCast.toUint128(out), 0, uint64(block.timestamp), vesting));
        emit Bonded(msg.sender, reactor, noteId, value, out, zap);
    }

    /// @dev Sends up to the given amounts to the Reactor Vault, which adds `liquidity` to the position it owns and
    ///      sends back the rest. Returns what was actually used.
    function _addLiquidity(
        Reactor memory r,
        uint256 reactor,
        uint128 liquidity,
        uint256 stockMax,
        uint256 usdgMax,
        uint256 deadline
    ) internal returns (uint256 stockUsed, uint256 usdgUsed) {
        // the Reactor Vault pulls exactly these and sends back what the position doesn't take
        IERC20(r.stock).forceApprove(address(reactorVault), stockMax);
        usdg.forceApprove(address(reactorVault), usdgMax);
        bool stockIs0 = r.currency0 == r.stock;
        (uint256 max0, uint256 max1) = stockIs0 ? (stockMax, usdgMax) : (usdgMax, stockMax);
        (uint256 used0, uint256 used1) = reactorVault.addLiquidity(reactor, liquidity, max0, max1, deadline);
        (stockUsed, usdgUsed) = stockIs0 ? (used0, used1) : (used1, used0);
    }

    function _refund(IERC20 token, uint256 amount) internal {
        if (amount != 0) token.safeTransfer(msg.sender, amount);
    }

    // ================================================================== claiming

    /// @notice CAPS of a note that have vested and not been claimed yet.
    function claimable(address owner_, uint256 noteId) public view returns (uint256) {
        Note memory n = _notes[owner_][noteId];
        uint256 elapsed = block.timestamp - n.start;
        uint256 vested = elapsed >= n.duration ? n.amount : uint256(n.amount) * elapsed / n.duration;
        return vested - n.claimed;
    }

    /// @notice Claims everything vested across all your notes.
    function claim() external nonReentrant returns (uint256 total) {
        Note[] storage ns = _notes[msg.sender];
        for (uint256 i; i < ns.length; i++) {
            if (ns[i].claimed == ns[i].amount) continue;
            uint256 c = claimable(msg.sender, i);
            if (c == 0) continue;
            ns[i].claimed += uint128(c);
            total += c;
        }
        if (total == 0) revert NothingToClaim();
        totalOwed -= total;
        IERC20(address(caps)).safeTransfer(msg.sender, total);
        emit Claimed(msg.sender, total);
    }

    function notes(address owner_) external view returns (Note[] memory) {
        return _notes[owner_];
    }

    function claimableTotal(address owner_) external view returns (uint256 total) {
        for (uint256 i; i < _notes[owner_].length; i++) total += claimable(owner_, i);
    }

    // ================================================================== keeper

    /// @notice The keeper posts prices and values together (all go stale together):
    ///         CAPS in USD with 18 decimals; each reactor's stock in USDG per whole token (6 decimals); the fund vault's
    ///         and the reactors' values in USDG (6 decimals), for the backing guard.
    function setPrices(
        uint256 capsPrice_,
        uint256 stock0Price,
        uint256 stock1Price,
        uint256 fundVaultValue_,
        uint256 reactorValue_
    ) external {
        if (msg.sender != keeper) revert NotKeeper(); // only the keeper posts prices
        if (capsPrice_ == 0 || stock0Price == 0 || stock1Price == 0 || fundVaultValue_ == 0) revert BadSetting();
        // once a reactor holds liquidity it has a value: 0 would leave it out of the backing guard
        if (reactorValue_ == 0 && (reactorVault.liquidityOf(0) != 0 || reactorVault.liquidityOf(1) != 0)) {
            revert BadSetting();
        }
        capsPrice = capsPrice_;
        stockPrice[0] = stock0Price;
        stockPrice[1] = stock1Price;
        fundVaultValue = fundVaultValue_;
        reactorValue = reactorValue_;
        pricesUpdatedAt = uint64(block.timestamp);
        emit PricesSet(capsPrice_, stock0Price, stock1Price, fundVaultValue_, reactorValue_);
    }

    // ================================================================== owner controls

    /// @notice Sets (or clears) a manual capacity for today, replacing the automatic one, in either mode.
    function setManualCapacity(uint256 amount, bool set) external onlyOwner {
        uint256 today = _today();
        manualSet[today] = set;
        manualCapacity[today] = set ? amount : 0;
        emit ManualCapacitySet(today, amount, set);
    }

    function setAutoMode(bool on) external onlyOwner {
        autoMode = on;
        emit SettingsChanged();
    }

    /// @notice Automatic sizing: share of yesterday's burns (bps) and the market-cap floor (USDG, 6 decimals).
    function setAutoRules(uint256 burnShareBps, uint256 minMarketCap_) external onlyOwner {
        if (burnShareBps > BPS) revert BadSetting();
        autoBurnShareBps = burnShareBps;
        minMarketCap = minMarketCap_;
        emit SettingsChanged();
    }

    /// @notice Split of the day's capacity: reactor 0 (NNE) gets `share0Bps`, reactor 1 (OKLO) the rest.
    function setSplit(uint256 share0Bps) external onlyOwner {
        if (share0Bps > BPS) revert BadSetting();
        reactor0ShareBps = share0Bps;
        emit SettingsChanged();
    }

    function setLimits(uint256 maxDailyCapacity_, uint256 maxBondValue_) external onlyOwner {
        maxDailyCapacity = maxDailyCapacity_;
        maxBondValue = maxBondValue_;
        emit SettingsChanged();
    }

    function setTerms(uint256 discountBps_, uint64 vesting_) external onlyOwner {
        if (discountBps_ > MAX_DISCOUNT_BPS || vesting_ == 0 || vesting_ > MAX_VESTING) revert BadSetting();
        discountBps = discountBps_;
        vesting = vesting_; // applies to new bonds only
        emit SettingsChanged();
    }

    /// @notice Sets the wallet that posts prices (its only power). Takes effect at once: the old keeper can no
    ///         longer post.
    function setKeeper(address keeper_) external onlyOwner {
        if (keeper_ == address(0)) revert BadSetting();
        keeper = keeper_;
        emit KeeperSet(keeper_);
    }

    /// @notice How old the keeper's prices may be before bonds stop, in seconds (default 900 = 15 minutes).
    function setMaxPriceAge(uint64 maxPriceAge_) external onlyOwner {
        if (maxPriceAge_ == 0 || maxPriceAge_ > MAX_PRICE_AGE_CAP) revert BadSetting();
        maxPriceAge = maxPriceAge_;
        emit SettingsChanged();
    }

    /// @notice Safety margin of the backing guard, in basis points (0 to 50%).
    function setBackingMargin(uint256 marginBps) external onlyOwner {
        if (marginBps > MAX_BACKING_MARGIN_BPS) revert BadSetting();
        backingMarginBps = marginBps;
        emit SettingsChanged();
    }

    function setPaused(bool p) external onlyOwner {
        paused = p;
        emit SettingsChanged();
    }

    /// @notice Sets a reactor's stock and switches it on or off. The position comes from the Reactor Vault.
    function setReactor(uint256 reactor, address stock, bool enabled) external onlyOwner {
        if (reactor > 1) revert BadReactor();
        uint256 tokenId = reactorVault.positionOf(reactor);
        (IPositionManager.PoolKey memory key,) = positionManager.getPoolAndPositionInfo(tokenId);
        bool ok = (key.currency0 == stock && key.currency1 == address(usdg)) || (key.currency1 == stock && key.currency0 == address(usdg));
        if (!ok || IERC20Metadata(stock).decimals() != 18) revert BadReactor(); // the price maths assume 18 decimals
        reactors[reactor] = Reactor(tokenId, stock, key.currency0, key.currency1, enabled, reactor);
        // Permit2 allowance: the router swaps from here (the Reactor Vault adds the liquidity)
        _allow(stock);
        _allow(address(usdg));
        emit ReactorSet(reactor, tokenId, stock, enabled);
    }

    /// @dev Permit2 may move these tokens; the router only ever gets a one-bond allowance (see _swap).
    function _allow(address token) internal {
        IERC20(token).forceApprove(address(permit2), type(uint256).max);
    }

    /// @notice Sends CAPS that no one is owed (never bonders' CAPS) back to the owner.
    /// @notice Sends spare CAPS (never CAPS owed to bonders) back to the Treasury Lock, whose own limits then apply.
    function returnFreeCaps(uint256 amount) external onlyOwner {
        uint256 free = freeCaps();
        if (amount > free) revert NotEnoughCaps(amount, free);
        IERC20(address(caps)).safeTransfer(treasury, amount);
        emit FreeCapsReturned(amount);
    }

    /// @notice Burns spare CAPS (never CAPS owed to bonders).
    function burnFreeCaps(uint256 amount) external onlyOwner {
        uint256 free = freeCaps();
        if (amount > free) revert NotEnoughCaps(amount, free);
        caps.burn(amount);
        emit FreeCapsBurned(amount);
    }

    /// @notice Returns any other token sent here by mistake. Never CAPS.
    function recover(address token, uint256 amount) external onlyOwner {
        if (token == address(caps)) revert BadSetting();
        IERC20(token).safeTransfer(owner(), amount);
    }

    function renounceOwnership() public pure override {
        revert CannotRenounce();
    }
}
