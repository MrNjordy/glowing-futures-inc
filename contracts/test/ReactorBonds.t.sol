// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {Test} from "forge-std/Test.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {PoolPrice, ReactorBonds, IPositionManager} from "../src/ReactorBonds.sol";
import {ReactorVault} from "../src/ReactorVault.sol";

contract Tok is ERC20 {
    uint8 private immutable _d;
    uint256 public lifetimeBurned;

    constructor(string memory n, uint8 d) ERC20(n, n) {
        _d = d;
    }

    function decimals() public view override returns (uint8) {
        return _d;
    }

    function mint(address to, uint256 a) external {
        _mint(to, a);
    }

    function burn(uint256 a) external {
        _burn(msg.sender, a);
        lifetimeBurned += a;
    }

    // CAPS only: stands in for the mine too (minter() is this token)
    uint256 public pendingMint;

    function minter() external view returns (address) {
        return address(this);
    }

    function effectiveTotalSupply() external view returns (uint256) {
        return totalSupply() + pendingMint;
    }

    function setPendingMint(uint256 a) external {
        pendingMint = a;
    }
}

/// Permit2 stand-in: allowances are not tracked, transfers pull with the owner's ERC-20 approval to this contract.
contract MockPermit2 {
    function approve(address, address, uint160, uint48) external {}

    function pull(address token, address from, address to, uint256 amount) external {
        ERC20(token).transferFrom(from, to, amount);
    }
}

/// Router stand-in: input = (usdg, stock, usdgIn, stockOut, recipient). Pulls USDG from the caller, pays stock.
contract MockRouter {
    MockPermit2 public p2;

    constructor(MockPermit2 p) {
        p2 = p;
    }

    function execute(bytes calldata, bytes[] calldata inputs, uint256) external {
        (address u, address s, uint256 inAmt, uint256 out, address to) =
            abi.decode(inputs[0], (address, address, uint256, uint256, address));
        p2.pull(u, msg.sender, address(this), inAmt);
        Tok(s).mint(to, out);
    }
}

/// Position manager stand-in: one liquidity unit = 1 unit of currency0 + `ratio` units of currency1.
/// Supports INCREASE (0x00), DECREASE (0x01), MINT (0x02), SETTLE_PAIR (0x0d), TAKE_PAIR (0x11). Fees set by the
/// test are paid out on the next DECREASE of that position.
contract MockPM {
    MockPermit2 public p2;
    uint256 public ratio = 1;
    uint256 public nextTokenId = 100;
    mapping(uint256 => IPositionManager.PoolKey) public keys;
    mapping(uint256 => uint128) public liq;
    mapping(uint256 => uint256[2]) public fees;
    uint256 internal owed0;
    uint256 internal owed1;
    mapping(bytes32 => bytes32) internal slots;
    mapping(uint256 => address) public ownerOf;

    constructor(MockPermit2 p) {
        p2 = p;
    }

    // stands in for the PoolManager too: the price is read with extsload, as on the real one
    function poolManager() external view returns (address) {
        return address(this);
    }

    function extsload(bytes32 slot) external view returns (bytes32) {
        return slots[slot];
    }

    function setOwner(uint256 id, address o) external {
        ownerOf[id] = o;
    }

    function setLiq(uint256 id, uint128 l) external {
        liq[id] = l;
    }

    /// @dev Sets the pool price of position `id`'s pool to `usdgPerStock` (6 decimals per whole 18-decimal stock).
    function setPrice(uint256 id, uint256 usdgPerStock, bool stockIs0) external {
        uint256 sqrtP = stockIs0
            ? Math.sqrt(usdgPerStock * (uint256(1) << 192) / 1e18)
            : Math.sqrt((uint256(1e18) << 192) / usdgPerStock);
        setSqrtPrice(id, uint160(sqrtP));
    }

    function setSqrtPrice(uint256 id, uint160 sqrtP) public {
        bytes32 poolId = keccak256(abi.encode(keys[id]));
        slots[keccak256(abi.encodePacked(poolId, bytes32(uint256(6))))] = bytes32(uint256(sqrtP));
    }

    function setKey(uint256 id, address c0, address c1) external {
        keys[id] = IPositionManager.PoolKey(c0, c1, 3000, 60, address(0));
    }

    function setFees(uint256 id, uint256 f0, uint256 f1) external {
        fees[id] = [f0, f1];
    }

    mapping(uint256 => uint256) internal infos;

    /// @dev v4 PositionInfo layout: tickLower in bits 8-31, tickUpper in bits 32-55.
    function setRange(uint256 id, int24 lo, int24 hi) public {
        infos[id] = (uint256(uint24(hi)) << 32) | (uint256(uint24(lo)) << 8);
    }

    function getPoolAndPositionInfo(uint256 id) external view returns (IPositionManager.PoolKey memory, uint256) {
        return (keys[id], infos[id]);
    }

    function getPositionLiquidity(uint256 id) external view returns (uint128) {
        return liq[id];
    }

    function modifyLiquidities(bytes calldata data, uint256) external {
        (bytes memory actions, bytes[] memory params) = abi.decode(data, (bytes, bytes[]));
        for (uint256 i; i < actions.length; i++) {
            uint8 a = uint8(actions[i]);
            if (a == 0x00) {
                (uint256 id, uint256 l, uint128 max0, uint128 max1,) =
                    abi.decode(params[i], (uint256, uint256, uint128, uint128, bytes));
                _pullFor(id, l, max0, max1);
                liq[id] += uint128(l);
            } else if (a == 0x01) {
                (uint256 id, uint256 l,,,) = abi.decode(params[i], (uint256, uint256, uint128, uint128, bytes));
                liq[id] -= uint128(l);
                IPositionManager.PoolKey memory k = keys[id];
                Tok(k.currency0).mint(address(this), fees[id][0]);
                Tok(k.currency1).mint(address(this), fees[id][1]);
                (uint256 o0, uint256 o1) = _amounts(id, l, false);
                owed0 += o0 + fees[id][0];
                owed1 += o1 + fees[id][1];
                delete fees[id];
            } else if (a == 0x02) {
                (IPositionManager.PoolKey memory k,,, uint256 l, uint128 max0, uint128 max1,,) = abi.decode(
                    params[i], (IPositionManager.PoolKey, int24, int24, uint256, uint128, uint128, address, bytes)
                );
                uint256 id = nextTokenId++;
                keys[id] = k;
                ownerOf[id] = msg.sender;
                _pull(k, l, max0, max1);
                liq[id] = uint128(l);
            } else if (a == 0x11) {
                (address c0, address c1, address to) = abi.decode(params[i], (address, address, address));
                ERC20(c0).transfer(to, owed0);
                ERC20(c1).transfer(to, owed1);
                owed0 = owed1 = 0;
            }
        }
    }

    /// @dev With a range set, real v4 amounts at the mock pool price (rounded up when paying in); otherwise 1 liquidity
    ///      = 1 unit of currency0 + `ratio` of currency1.
    function _amounts(uint256 id, uint256 l, bool up) internal view returns (uint256 a0, uint256 a1) {
        if (infos[id] == 0) return (l, l * ratio);
        bytes32 poolId = keccak256(abi.encode(keys[id]));
        uint160 sqrtP = uint160(uint256(slots[keccak256(abi.encodePacked(poolId, bytes32(uint256(6))))]));
        uint160 sqrtA = PoolPrice.sqrtPriceAtTick(int24(uint24(infos[id] >> 8)));
        uint160 sqrtB = PoolPrice.sqrtPriceAtTick(int24(uint24(infos[id] >> 32)));
        (a0, a1) = PoolPrice.amountsForLiquidity(sqrtP, sqrtA, sqrtB, uint128(l));
        if (up) {
            if (a0 != 0) a0 += 1;
            if (a1 != 0) a1 += 1;
        }
    }

    function _pullFor(uint256 id, uint256 l, uint128 max0, uint128 max1) internal {
        (uint256 a0, uint256 a1) = _amounts(id, l, true);
        require(a0 <= max0 && a1 <= max1, "max");
        IPositionManager.PoolKey memory k = keys[id];
        p2.pull(k.currency0, msg.sender, address(this), a0);
        p2.pull(k.currency1, msg.sender, address(this), a1);
    }

    function _pull(IPositionManager.PoolKey memory k, uint256 l, uint128 max0, uint128 max1) internal {
        require(l <= max0 && l * ratio <= max1, "max");
        p2.pull(k.currency0, msg.sender, address(this), l);
        p2.pull(k.currency1, msg.sender, address(this), l * ratio);
    }
}

contract ReactorBondsTest is Test {
    Tok caps;
    Tok usdg;
    Tok nne;
    Tok oklo;
    MockPermit2 p2;
    MockRouter router;
    MockPM pm;
    ReactorBonds bonds;
    ReactorVault rv;

    address owner = makeAddr("owner");
    address keeper = makeAddr("keeper");
    address treasury = makeAddr("treasury");
    address fund = makeAddr("welfareFund");
    address alice = makeAddr("alice");

    uint256 constant DAY = 1 days;

    function setUp() public {
        vm.warp(1_800_000_000 - (1_800_000_000 % DAY) + 1 hours);
        caps = new Tok("CAPS", 18);
        usdg = new Tok("USDG", 6);
        nne = new Tok("NNE", 18);
        oklo = new Tok("OKLO", 18);
        p2 = new MockPermit2();
        router = new MockRouter(p2);
        pm = new MockPM(p2);
        // NNE pool: USDG is currency0; OKLO pool: OKLO is currency0
        pm.setKey(1, address(usdg), address(nne));
        pm.setKey(2, address(oklo), address(usdg));

        caps.mint(address(this), 1_000_000_000e18);
        rv = new ReactorVault(address(caps), address(usdg), address(0xF00D), address(pm), address(p2), fund, owner);
        pm.setOwner(1, address(rv));
        pm.setOwner(2, address(rv));
        bonds = new ReactorBonds(
            address(caps), address(usdg), address(pm), address(router), address(p2), address(rv), treasury, owner, keeper
        );
        pm.setLiq(1, 1); // addPosition wants a live position
        pm.setLiq(2, 1);
        pm.setRange(1, -887_200, 887_200);
        pm.setRange(2, -887_200, 887_200);
        vm.startPrank(owner);
        rv.addPosition(0, 1, address(nne));
        rv.addPosition(1, 2, address(oklo));
        rv.setBonds(address(bonds));
        vm.stopPrank();
        pm.setLiq(1, 0); // the tests start from empty positions
        pm.setLiq(2, 0);
        vm.startPrank(owner);
        bonds.setReactor(0, address(nne), true);
        bonds.setReactor(1, address(oklo), true);
        vm.stopPrank();
        caps.transfer(address(bonds), 20_000_000e18);

        // yesterday: 2,000,000 CAPS burned; price $0.001 → market cap ≈ $1M
        caps.burn(2_000_000e18);
        _nextDay();
        _prices(1_000, 20e6, 50e6);

        usdg.mint(alice, 1_000_000e6);
        nne.mint(alice, 1_000e18);
        oklo.mint(alice, 1_000e18);
        vm.startPrank(alice);
        usdg.approve(address(bonds), type(uint256).max);
        nne.approve(address(bonds), type(uint256).max);
        oklo.approve(address(bonds), type(uint256).max);
        vm.stopPrank();
    }

    function _nextDay() internal {
        vm.warp(block.timestamp + DAY);
        bonds.poke();
    }

    uint256 fundValue = 1e6; // $1 of backing by default: far below the bond price
    uint256 reactorVal;

    /// @dev capsP in micro-dollars (1_000 = $0.001), as the tests were written; the contract takes 18 decimals.
    function _prices(uint256 capsP, uint256 s0, uint256 s1) internal {
        vm.prank(keeper);
        bonds.setPrices(capsP * 1e12, s0, s1, fundValue, reactorVal);
        // the pools trade at the keeper's prices unless a test moves them
        pm.setPrice(1, s0, false);
        pm.setPrice(2, s1, true);
    }

    // ----------------------------------------------------------- automatic sizing

    function test_AutoCapacityIsHalfOfYesterdaysBurns() public view {
        assertEq(bonds.burnedYesterday(), 2_000_000e18);
        assertEq(bonds.todayCapacity(), 1_000_000e18);
        assertEq(bonds.available(0), 500_000e18);
        assertEq(bonds.available(1), 500_000e18);
    }

    function test_AutoOffBelowMarketCapFloor() public {
        _prices(40, 20e6, 50e6); // ≈ $39k
        assertLt(bonds.marketCap(), 50_000e6);
        assertEq(bonds.todayCapacity(), 0);
    }

    function test_CapacityFollowsTheNewDay() public {
        caps.burn(600_000e18);
        _nextDay();
        assertEq(bonds.burnedYesterday(), 600_000e18);
        assertEq(bonds.todayCapacity(), 300_000e18);
    }

    function test_DaysWithoutPokeAverage() public {
        caps.burn(3_000_000e18);
        vm.warp(block.timestamp + 3 * DAY); // nobody acted for 3 days
        assertEq(bonds.burnedYesterday(), 1_000_000e18);
    }

    function test_HardDailyCeiling() public {
        vm.prank(owner);
        bonds.setLimits(400_000e18, 2_000e6);
        assertEq(bonds.todayCapacity(), 400_000e18);
    }

    // ----------------------------------------------------------- manual overrides

    function test_ManualCapacityBelowFloor() public {
        _prices(40, 20e6, 50e6);
        vm.prank(owner);
        bonds.setManualCapacity(250_000e18, true);
        assertEq(bonds.todayCapacity(), 250_000e18);
        vm.prank(owner);
        bonds.setManualCapacity(0, false);
        assertEq(bonds.todayCapacity(), 0);
    }

    function test_ManualCapacityOnlyForToday() public {
        vm.prank(owner);
        bonds.setManualCapacity(1e18, true);
        _nextDay();
        assertEq(bonds.todayCapacity(), 0); // nothing burned yesterday, back on auto
    }

    function test_AutoModeOffMeansManualOnly() public {
        vm.prank(owner);
        bonds.setAutoMode(false);
        assertEq(bonds.todayCapacity(), 0);
        vm.prank(owner);
        bonds.setManualCapacity(10e18, true);
        assertEq(bonds.todayCapacity(), 10e18);
    }

    function test_AdjustAutoRulesAndSplit() public {
        vm.startPrank(owner);
        bonds.setAutoRules(2_500, 10_000e6); // a quarter of burns, $10k floor
        bonds.setSplit(10_000); // 100/0
        vm.stopPrank();
        assertEq(bonds.todayCapacity(), 500_000e18);
        assertEq(bonds.available(0), 500_000e18);
        assertEq(bonds.available(1), 0);
        vm.prank(owner);
        bonds.setSplit(7_500);
        assertEq(bonds.available(0), 375_000e18);
        assertEq(bonds.available(1), 125_000e18);
    }

    function test_OnlyOwnerAdjusts() public {
        vm.expectRevert();
        bonds.setSplit(0);
        vm.expectRevert();
        bonds.setManualCapacity(1, true);
        vm.expectRevert();
        bonds.setAutoMode(false);
        vm.prank(alice);
        vm.expectRevert(ReactorBonds.NotKeeper.selector);
        bonds.setPrices(1, 1, 1, 1, 1);
        vm.prank(owner); // the owner doesn't post prices either: only the keeper
        vm.expectRevert(ReactorBonds.NotKeeper.selector);
        bonds.setPrices(1, 1, 1, 1, 1);
        vm.expectRevert(); // only the owner picks the keeper
        bonds.setKeeper(alice);
    }

    function test_KeeperSwitchAndPriceAge() public {
        assertEq(bonds.maxPriceAge(), 900);
        address newKeeper = makeAddr("newKeeper");
        vm.prank(owner);
        bonds.setKeeper(newKeeper);
        assertEq(bonds.maxPriceAge(), 900, "switching keeper leaves the age alone");
        vm.prank(keeper); // the old keeper is out at once
        vm.expectRevert(ReactorBonds.NotKeeper.selector);
        bonds.setPrices(1e15, 20e6, 50e6, 1e6, 0);
        vm.prank(newKeeper);
        bonds.setPrices(1e15, 20e6, 50e6, 1e6, 0);
        vm.startPrank(owner);
        vm.expectRevert(ReactorBonds.BadSetting.selector);
        bonds.setKeeper(address(0));
        vm.expectRevert(ReactorBonds.BadSetting.selector);
        bonds.setMaxPriceAge(0);
        vm.expectRevert(ReactorBonds.BadSetting.selector);
        bonds.setMaxPriceAge(1 days + 1);
        bonds.setMaxPriceAge(600);
        vm.stopPrank();
        assertEq(bonds.maxPriceAge(), 600);
    }

    function test_SettingBounds() public {
        vm.startPrank(owner);
        vm.expectRevert(ReactorBonds.BadSetting.selector);
        bonds.setSplit(10_001);
        vm.expectRevert(ReactorBonds.BadSetting.selector);
        bonds.setTerms(3_001, 3 days);
        vm.expectRevert(ReactorBonds.BadSetting.selector);
        bonds.setTerms(500, 31 days);
        vm.expectRevert(ReactorBonds.CannotRenounce.selector);
        bonds.renounceOwnership();
        vm.stopPrank();
    }

    // ----------------------------------------------------------- bonding

    function _zap(uint256 reactor, uint256 usdgIn, uint256 swapIn, uint256 stockOut, address to, uint128 l)
        internal
        returns (uint256)
    {
        bytes[] memory inputs = new bytes[](1);
        address stock = reactor == 0 ? address(nne) : address(oklo);
        inputs[0] = abi.encode(address(usdg), stock, swapIn, stockOut, to);
        vm.prank(alice);
        return bonds.bondWithUsdg(reactor, usdgIn, ReactorBonds.Swap(hex"00", inputs, 0), l, 0, block.timestamp);
    }

    function test_BondWithUsdgZap() public {
        // swap 500 USDG for 25 NNE, then add ≈ $100 of liquidity (50 USDG + 2.5 NNE at $20)
        _zap(0, 1_000e6, 500e6, 25e18, address(bonds), L100_NNE);
        uint256 value = bonds.liquidityValue(0, 1, L100_NNE);
        assertApproxEqRel(value, 100e6, 1e15);
        uint256 expected = bonds.quote(value);
        ReactorBonds.Note[] memory n = bonds.notes(alice);
        assertEq(n[0].amount, expected);
        assertEq(bonds.bondedToday(0), expected);
        // leftovers went back: everything but the swap and the liquidity
        assertApproxEqAbs(usdg.balanceOf(alice), 1_000_000e6 - 550e6, 2);
        assertApproxEqAbs(nne.balanceOf(alice), 1_000e18 + 25e18 - 2.5e18, 1e6);
        assertEq(usdg.balanceOf(address(bonds)), 0);
        assertEq(nne.balanceOf(address(bonds)), 0);
    }

    function test_FeesGoToWelfareFundNotBonder() public {
        _bondSmall(); // a live position (an empty one earns no fees)
        pm.setFees(2, 7e18, 9e6); // OKLO pool: currency0 OKLO, currency1 USDG
        vm.prank(alice);
        bonds.bondWithLiquidity(1, 10e18, 100e6, L10_OKLO, 0, block.timestamp);
        assertEq(oklo.balanceOf(fund), 7e18);
        assertEq(usdg.balanceOf(fund), 9e6);
        // the fees went to the fund, not into this bond's value
        assertEq(bonds.notes(alice)[1].amount, bonds.quote(bonds.liquidityValue(1, 2, L10_OKLO)));
    }

    function test_SwapRoutedElsewhereEarnsNothing() public {
        // the swap pays the stock to alice directly; the bond then adds no stock → reverts in the mock (max),
        // and with stock 0 nothing of the swapped USDG is counted
        vm.expectRevert();
        _zap(0, 1_000e6, 1_000e6, 50e18, alice, 1);
    }

    function test_BondWithLiquidity() public {
        // ≈ $10: 0.1 OKLO + 5 USDG at $50
        vm.prank(alice);
        bonds.bondWithLiquidity(1, 10e18, 100e6, L10_OKLO, 0, block.timestamp);
        uint256 value = bonds.liquidityValue(1, 2, L10_OKLO);
        assertApproxEqRel(value, 10e6, 1e15);
        assertEq(bonds.notes(alice)[0].amount, bonds.quote(value));
        assertApproxEqAbs(oklo.balanceOf(alice), 1_000e18 - 0.1e18, 1e6);
    }

    function test_ValueIsTheLeastOverPoolPrices() public {
        // the same liquidity is worth its keeper-price amounts; bonding it with the pool 8% off costs more
        pm.setPrice(2, 54e6, true);
        uint256 atKeeper = bonds.liquidityValue(1, 2, L10_OKLO); // pool above the keeper: the keeper's price counts
        uint256 o0 = oklo.balanceOf(alice);
        uint256 u0 = usdg.balanceOf(alice);
        vm.prank(alice);
        bonds.bondWithLiquidity(1, 10e18, 100e6, L10_OKLO, 0, block.timestamp);
        uint256 paid = (u0 - usdg.balanceOf(alice)) + (o0 - oklo.balanceOf(alice)) * 50e6 / 1e18;
        assertGe(paid, atKeeper);
        assertEq(bonds.notes(alice)[0].amount, bonds.quote(atKeeper));
    }

    function test_DiscountMath() public view {
        // $100 at $0.001 with 5% off = 100 / 0.00095 ≈ 105,263.16 CAPS
        assertApproxEqAbs(bonds.quote(100e6), 105_263_157_894_736_842_105_263, 1e6);
    }

    function test_OverCapacityReverts() public {
        vm.prank(owner);
        bonds.setManualCapacity(1_000e18, true); // 500 per reactor
        vm.prank(alice);
        vm.expectRevert();
        bonds.bondWithLiquidity(1, 1e18, 10e6, L10_OKLO, 0, block.timestamp); // $10 → ~10.5k CAPS
    }

    function test_SizeCapAndSlippage() public {
        vm.prank(owner);
        bonds.setLimits(1_000_000e18, 5e6);
        vm.prank(alice);
        vm.expectRevert();
        bonds.bondWithLiquidity(1, 1e18, 10e6, L10_OKLO, 0, block.timestamp); // ≈ $10 > $5

        vm.prank(alice);
        vm.expectRevert();
        bonds.bondWithLiquidity(1, 1e18, 10e6, L10_OKLO / 4, type(uint256).max, block.timestamp);
    }

    function test_StalePricesBlockBonds() public {
        vm.warp(block.timestamp + 3 hours);
        vm.prank(alice);
        vm.expectRevert(ReactorBonds.PricesStale.selector);
        bonds.bondWithLiquidity(1, 1e18, 1e6, 1e6, 0, block.timestamp);
    }

    function test_PausedAndDisabledReactor() public {
        vm.prank(owner);
        bonds.setPaused(true);
        vm.prank(alice);
        vm.expectRevert(ReactorBonds.Paused.selector);
        bonds.bondWithLiquidity(1, 1e18, 1e6, 1e6, 0, block.timestamp);
        vm.startPrank(owner);
        bonds.setPaused(false);
        bonds.setReactor(1, address(oklo), false);
        vm.stopPrank();
        vm.prank(alice);
        vm.expectRevert(ReactorBonds.ReactorOff.selector);
        bonds.bondWithLiquidity(1, 1e18, 1e6, 1e6, 0, block.timestamp);
    }

    function test_WrongPoolRejected() public {
        vm.prank(owner);
        vm.expectRevert(ReactorBonds.BadReactor.selector);
        bonds.setReactor(0, address(oklo), true); // reactor 0's position is NNE/USDG
    }

    // ----------------------------------------------------------- vesting

    function test_LinearThreeDayVesting() public {
        vm.prank(alice);
        bonds.bondWithLiquidity(1, 1e18, 10e6, 10e6, 0, block.timestamp);
        uint256 owed = bonds.notes(alice)[0].amount;

        vm.warp(block.timestamp + 1 days);
        assertApproxEqAbs(bonds.claimableTotal(alice), owed / 3, 1);
        vm.prank(alice);
        bonds.claim();
        assertApproxEqAbs(caps.balanceOf(alice), owed / 3, 1);

        vm.warp(block.timestamp + 5 days);
        vm.prank(alice);
        bonds.claim();
        assertEq(caps.balanceOf(alice), owed);
        assertEq(bonds.totalOwed(), 0);

        vm.prank(alice);
        vm.expectRevert(ReactorBonds.NothingToClaim.selector);
        bonds.claim();
    }

    function test_OwedCapsCannotBeWithdrawn() public {
        vm.prank(alice);
        bonds.bondWithLiquidity(1, 1e18, 10e6, L10_OKLO, 0, block.timestamp);
        uint256 free = bonds.freeCaps();
        assertEq(free, 20_000_000e18 - bonds.totalOwed());
        vm.prank(owner);
        vm.expectRevert();
        bonds.returnFreeCaps(free + 1);
        vm.prank(owner);
        bonds.burnFreeCaps(1e18); // spare CAPS can be burned...
        vm.prank(owner);
        bonds.returnFreeCaps(free - 1e18); // ...or go back to the treasury, never to a wallet
        assertEq(caps.balanceOf(treasury), free - 1e18);
        assertEq(caps.balanceOf(owner), 0);
        vm.expectRevert();
        bonds.returnFreeCaps(0); // owner only
        vm.prank(owner);
        vm.expectRevert(ReactorBonds.BadSetting.selector);
        bonds.recover(address(caps), 1);
        // bonders still get paid in full
        vm.warp(block.timestamp + 3 days);
        vm.prank(alice);
        bonds.claim();
    }

    function test_NotEnoughCapsHeld() public {
        vm.prank(owner);
        bonds.returnFreeCaps(20_000_000e18 - 1e18);
        vm.prank(alice);
        vm.expectRevert();
        bonds.bondWithLiquidity(1, 1e18, 10e6, L10_OKLO, 0, block.timestamp);
    }

    // ----------------------------------------------------------- backing guard

    // liquidity worth ≈ $10 in the OKLO pool (0.1 OKLO + 5 USDG at $50) and ≈ $100 in the NNE pool (50 USDG +
    // 2.5 NNE at $20), both over (almost) the full range
    uint128 constant L10_OKLO = 707_106_781_187;
    uint128 constant L100_NNE = 11_180_339_887_499;

    function _bondSmall() internal {
        vm.prank(alice);
        bonds.bondWithLiquidity(1, 1e18, 10e6, L10_OKLO, 0, block.timestamp);
    }

    function test_BackingPerCapsSumsFundAndReactors() public {
        // supply 998M (1B minted, 2M burned), both denominators are 998M
        fundValue = 998_000e6; // $0.001 per CAPS
        reactorVal = 499_000e6; // $0.0005 per CAPS
        _prices(1_000, 20e6, 50e6);
        assertEq(bonds.backingPerCaps(), 0.0015e18);
        assertEq(bonds.backingFloor(), 0.001575e18); // + 5%
    }

    function test_BondsStopAtBacking() public {
        // bond price $0.00095; backing $0.0009 → floor $0.000945 < bond price: open
        fundValue = 898_200e6;
        _prices(1_000, 20e6, 50e6);
        assertTrue(bonds.aboveBacking());
        _bondSmall();

        // backing $0.00091 → floor $0.0009555 ≥ bond price: closed
        fundValue = 908_180e6;
        reactorVal = 1; // the reactor holds liquidity now: the keeper must value it
        _prices(1_000, 20e6, 50e6);
        assertFalse(bonds.aboveBacking());
        vm.prank(alice);
        vm.expectPartialRevert(ReactorBonds.BelowBacking.selector);
        bonds.bondWithLiquidity(1, 1e18, 10e6, 10e6, 0, block.timestamp);

        // a smaller margin reopens it; the owner decides
        vm.prank(owner);
        bonds.setBackingMargin(0);
        _bondSmall();
    }

    function test_ReactorValueCountsTowardsBacking() public {
        fundValue = 898_200e6; // $0.0009: open on its own
        reactorVal = 49_900e6; // + $0.00005 → $0.00095 backing: closed
        _prices(1_000, 20e6, 50e6);
        vm.prank(alice);
        vm.expectRevert();
        bonds.bondWithLiquidity(1, 1e18, 10e6, 10e6, 0, block.timestamp);
    }

    function test_UnmintedCapsDiluteBacking() public {
        fundValue = 908_180e6; // $0.00091 per CAPS: closed
        _prices(1_000, 20e6, 50e6);
        assertFalse(bonds.aboveBacking());
        // the current shift has mined 100M CAPS not minted yet: the fund vault divides by 1,098M
        caps.setPendingMint(100_000_000e18);
        assertLt(bonds.backingPerCaps(), 0.00083e18);
        assertTrue(bonds.aboveBacking());
        assertEq(rv.redemptionSupply(), 1_098_000_000e18);
    }

    function test_BackingSettingsBounds() public {
        vm.prank(alice);
        vm.expectRevert();
        bonds.setBackingMargin(0);
        vm.prank(owner);
        vm.expectRevert(ReactorBonds.BadSetting.selector);
        bonds.setBackingMargin(5_001);
        vm.prank(keeper);
        vm.expectRevert(ReactorBonds.BadSetting.selector);
        bonds.setPrices(1e15, 20e6, 50e6, 0, 0); // a fund value of 0 would switch the guard off
    }

    function test_SubCentPriceIsPrecise() public {
        // $0.0000444 (CAPS on 25 Nov): 6 decimals would round this to 44 micro-dollars; 18 decimals don't
        vm.prank(keeper);
        bonds.setPrices(0.0000444e18, 20e6, 50e6, 1e6, 0);
        // $10 at 5% off → 10 / 0.00004218 CAPS
        assertApproxEqRel(bonds.quote(10e6), 237_079.184e18, 1e12);
    }

    // ----------------------------------------------------------- pool price check

    function test_CreditAtTheLowerOfKeeperAndPool() public {
        pm.setPrice(2, 60e6, true); // pool above the keeper: the keeper's $50 counts
        uint256 atKeeper = bonds.liquidityValue(1, 2, L10_OKLO);
        assertApproxEqRel(atKeeper, 10e6, 1e15);
        pm.setPrice(2, 45e6, true); // the market fell 10% since the keeper's post: the pool's price counts
        uint256 atPool = bonds.liquidityValue(1, 2, L10_OKLO);
        assertLt(atPool, atKeeper);
        _bondSmall();
        assertEq(bonds.notes(alice)[0].amount, bonds.quote(atPool), "a stale keeper price doesn't raise the credit");
    }

    function test_FarOffPoolStillBonds() public {
        pm.setPrice(2, 75e6, true); // a big zap left the pool 50% off: later bonds still go through
        _bondSmall();
        assertGt(bonds.notes(alice)[0].amount, 0);
    }

    function test_KeeperMustValueLiveReactors() public {
        _bondSmall(); // reactor 1 now holds liquidity
        vm.prank(keeper);
        vm.expectRevert(ReactorBonds.BadSetting.selector);
        bonds.setPrices(1e15, 20e6, 50e6, 1e6, 0);
    }
}
