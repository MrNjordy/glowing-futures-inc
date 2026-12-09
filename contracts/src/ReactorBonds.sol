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
    uint256 public constant MAX_POOL_DEVIATION_BPS = 1_000;

    // ------------------------------------------------------------------ fixed addresses
    ICaps public immutable caps;
    IERC20 public immutable usdg;
    IPositionManager public immutable positionManager;
    IUniversalRouter public immutable router;
    IPermit2 public immutable permit2;

    // ------------------------------------------------------------------ reactors
    struct Reactor {
        uint256 tokenId; // the v4 position, read from the Reactor Vault at each bond (it changes when the range moves)
        address stock; // the stock token in the pool, next to USDG
        address currency0; // pool currencies, in pool order
        address currency1;
        bool enabled;
    }

    /// @notice 0 = NNE/USDG, 1 = OKLO/USDG.
    Reactor[2] public reactors;
    /// @notice Holds the positions; collects their fees to the Welfare Fund before each bond.
    IReactorVault public immutable reactorVault;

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
    /// @notice Bonds only go through while the reactor pool's live price is within this much of the keeper's stock
    ///         price (200 = 2%), before and after the zap's swap. A pool pushed away from the market (to change what
    ///         the deposit is made of) blocks the bond instead of paying the pusher.
    uint256 public maxPoolDeviationBps = 200;
    uint64 public pricesUpdatedAt;
    uint64 public maxPriceAge = 2 hours;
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
    error PoolPriceOff(uint256 poolPrice, uint256 keeperPrice);

    constructor(
        address caps_,
        address usdg_,
        address positionManager_,
        address router_,
        address permit2_,
        address reactorVault_,
        address owner_,
        address keeper_
    ) Ownable(owner_) {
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
        Reactor memory r = _open(reactor, deadline);
        usdg.safeTransferFrom(msg.sender, address(this), usdgIn);

        IERC20 stock = IERC20(r.stock);
        (uint256 stockGot, uint256 usdgLeft) = _swap(stock, usdgIn, swap, deadline);
        uint256 value = _fill(r, reactor, liquidity, stockGot, usdgLeft, deadline);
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
        Reactor memory r = _open(reactor, deadline);
        IERC20 stock = IERC20(r.stock);
        stock.safeTransferFrom(msg.sender, address(this), stockMax);
        usdg.safeTransferFrom(msg.sender, address(this), usdgMax);
        noteId = _issue(reactor, _fill(r, reactor, liquidity, stockMax, usdgMax, deadline), minCapsOut, false);
    }

    /// @dev Adds the liquidity, sends back what the position didn't take, and returns the USDG value of what went in.
    function _fill(Reactor memory r, uint256 reactor, uint128 liquidity, uint256 stockMax, uint256 usdgMax, uint256 deadline)
        internal
        returns (uint256)
    {
        // checked again here, after the zap's swap: the deposit's make-up follows the pool price
        uint256 poolNow = _checkPool(r, reactor);
        // the Reactor Vault collects the fees to the Welfare Fund first, so they never count towards this bond
        (uint256 stockUsed, uint256 usdgUsed) = _addLiquidity(r, reactor, liquidity, stockMax, usdgMax, deadline);
        _refund(IERC20(r.stock), stockMax - stockUsed);
        _refund(usdg, usdgMax - usdgUsed);
        // the stock counts at the lower of the keeper's price and the pool's
        uint256 price = Math.min(stockPrice[reactor], poolNow);
        return usdgUsed + stockUsed * price / (10 ** IERC20Metadata(r.stock).decimals());
    }

    /// @notice The reactor pool's live price, in USDG (6 decimals) per whole stock token.
    function poolPrice(uint256 reactor) public view returns (uint256) {
        Reactor memory r = reactors[reactor];
        (IPositionManager.PoolKey memory key,) = positionManager.getPoolAndPositionInfo(reactorVault.positionOf(reactor));
        return PoolPrice.usdgPerStock(PoolPrice.sqrtPriceX96(positionManager, key), key.currency0 == r.stock);
    }

    /// @dev Reverts unless the pool price is within maxPoolDeviationBps of the keeper's stock price; returns it.
    function _checkPool(Reactor memory r, uint256 reactor) internal view returns (uint256 pool) {
        (IPositionManager.PoolKey memory key,) = positionManager.getPoolAndPositionInfo(r.tokenId);
        pool = PoolPrice.usdgPerStock(PoolPrice.sqrtPriceX96(positionManager, key), key.currency0 == r.stock);
        uint256 keeperPrice = stockPrice[reactor];
        uint256 diff = pool > keeperPrice ? pool - keeperPrice : keeperPrice - pool;
        if (diff * BPS > keeperPrice * maxPoolDeviationBps) revert PoolPriceOff(pool, keeperPrice);
    }

    function _open(uint256 reactor, uint256 deadline) internal returns (Reactor memory r) {
        if (paused) revert Paused();
        if (block.timestamp > deadline) revert Expired();
        if (reactor > 1) revert BadReactor();
        r = reactors[reactor];
        if (!r.enabled) revert ReactorOff();
        r.tokenId = reactorVault.positionOf(reactor);
        (IPositionManager.PoolKey memory key,) = positionManager.getPoolAndPositionInfo(r.tokenId);
        if (key.currency0 != r.currency0 || key.currency1 != r.currency1 || key.hooks != address(0)) revert BadReactor();
        if (block.timestamp > pricesUpdatedAt + maxPriceAge) revert PricesStale();
        uint256 price = bondPrice();
        uint256 floor = backingFloor();
        if (price <= floor) revert BelowBacking(price, floor);
        _checkPool(r, reactor); // before the zap's swap: nobody can push the pool first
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
        if (msg.sender != keeper && msg.sender != owner()) revert NotKeeper();
        if (capsPrice_ == 0 || stock0Price == 0 || stock1Price == 0 || fundVaultValue_ == 0) revert BadSetting();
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

    function setPriceRules(address keeper_, uint64 maxPriceAge_) external onlyOwner {
        if (maxPriceAge_ == 0 || maxPriceAge_ > MAX_PRICE_AGE_CAP) revert BadSetting();
        keeper = keeper_;
        maxPriceAge = maxPriceAge_;
        emit SettingsChanged();
    }

    /// @notice Safety margin of the backing guard, in basis points (0 to 50%).
    /// @notice How far the reactor pool's price may be from the keeper's stock price for bonds to go through (bps).
    function setMaxPoolDeviation(uint256 deviationBps) external onlyOwner {
        if (deviationBps == 0 || deviationBps > MAX_POOL_DEVIATION_BPS) revert BadSetting();
        maxPoolDeviationBps = deviationBps;
        emit SettingsChanged();
    }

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
        if (!ok) revert BadReactor();
        reactors[reactor] = Reactor(tokenId, stock, key.currency0, key.currency1, enabled);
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
    function withdrawFreeCaps(uint256 amount) external onlyOwner {
        uint256 free = freeCaps();
        if (amount > free) revert NotEnoughCaps(amount, free);
        IERC20(address(caps)).safeTransfer(owner(), amount);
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
