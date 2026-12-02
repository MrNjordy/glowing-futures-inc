// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ReactorBonds, IPositionManager} from "../src/ReactorBonds.sol";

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
contract MockPM {
    MockPermit2 public p2;
    uint256 public ratio = 1;
    mapping(uint256 => IPositionManager.PoolKey) public keys;
    mapping(uint256 => uint128) public liq;
    address public feeTo;

    constructor(MockPermit2 p) {
        p2 = p;
    }

    function setKey(uint256 id, address c0, address c1) external {
        keys[id] = IPositionManager.PoolKey(c0, c1, 3000, 60, address(0));
    }

    function setRatio(uint256 r) external {
        ratio = r;
    }

    function getPoolAndPositionInfo(uint256 id) external view returns (IPositionManager.PoolKey memory, uint256) {
        return (keys[id], 0);
    }

    function getPositionLiquidity(uint256 id) external view returns (uint128) {
        return liq[id];
    }

    function modifyLiquidities(bytes calldata data, uint256) external {
        (, bytes[] memory params) = abi.decode(data, (bytes, bytes[]));
        (,, feeTo) = abi.decode(params[1], (address, address, address));
        (uint256 id, uint256 l, uint128 max0, uint128 max1,) = abi.decode(params[2], (uint256, uint256, uint128, uint128, bytes));
        uint256 a0 = l;
        uint256 a1 = l * ratio;
        require(a0 <= max0 && a1 <= max1, "max");
        IPositionManager.PoolKey memory k = keys[id];
        p2.pull(k.currency0, msg.sender, address(this), a0);
        p2.pull(k.currency1, msg.sender, address(this), a1);
        liq[id] += uint128(l);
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

    address owner = makeAddr("owner");
    address keeper = makeAddr("keeper");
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
        bonds = new ReactorBonds(
            address(caps), address(usdg), address(pm), address(router), address(p2), fund, owner, keeper
        );
        vm.startPrank(owner);
        bonds.setReactor(0, 1, address(nne), true);
        bonds.setReactor(1, 2, address(oklo), true);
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

    function _prices(uint256 capsP, uint256 s0, uint256 s1) internal {
        vm.prank(keeper);
        bonds.setPrices(capsP, s0, s1);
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
        bonds.setPrices(1, 1, 1);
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
        // NNE pool: currency0 = USDG, currency1 = NNE, ratio 1 → 1 liquidity = 1 USDG unit + 1 NNE wei
        // swap 500 USDG for 25 NNE ($500 at $20); add 400e6 liquidity = 400 USDG + 400e6 wei NNE (tiny)
        _zap(0, 1_000e6, 500e6, 25e18, address(bonds), 400e6);
        // only what went in counts: 400 USDG + 4e8 wei NNE (≈ $0) → $400 → CAPS at 5% off $0.001
        uint256 expected = bonds.quote(400e6 + uint256(400e6) * 20e6 / 1e18);
        ReactorBonds.Note[] memory n = bonds.notes(alice);
        assertEq(n[0].amount, expected);
        assertEq(bonds.bondedToday(0), expected);
        // leftovers went back: 100 USDG and the unused NNE
        assertEq(usdg.balanceOf(alice), 1_000_000e6 - 900e6);
        assertEq(nne.balanceOf(alice), 1_000e18 + 25e18 - 400e6);
        assertEq(usdg.balanceOf(address(bonds)), 0);
        assertEq(nne.balanceOf(address(bonds)), 0);
    }

    function test_SwapRoutedElsewhereEarnsNothing() public {
        // the swap pays the stock to alice directly; the bond then adds no stock → reverts in the mock (max),
        // and with stock 0 nothing of the swapped USDG is counted
        vm.expectRevert();
        _zap(0, 1_000e6, 1_000e6, 50e18, alice, 1);
    }

    function test_BondWithLiquidity() public {
        // OKLO pool: currency0 = OKLO, currency1 = USDG; ratio 1e-? → use ratio so 1 liq = 1 OKLO wei + 1 USDG unit
        vm.prank(alice);
        bonds.bondWithLiquidity(1, 10e18, 100e6, 100e6, 0, block.timestamp);
        uint256 value = 100e6 + uint256(100e6) * 50e6 / 1e18; // 100 USDG + 1e8 wei OKLO
        assertEq(bonds.notes(alice)[0].amount, bonds.quote(value));
        assertEq(oklo.balanceOf(alice), 1_000e18 - 100e6);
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
        bonds.bondWithLiquidity(1, 1e18, 10e6, 10e6, 0, block.timestamp); // $10 → ~105k CAPS
    }

    function test_SizeCapAndSlippage() public {
        vm.prank(owner);
        bonds.setLimits(1_000_000e18, 5e6);
        vm.prank(alice);
        vm.expectRevert();
        bonds.bondWithLiquidity(1, 1e18, 10e6, 10e6, 0, block.timestamp); // ≈ $10 > $5

        vm.prank(alice);
        vm.expectRevert();
        bonds.bondWithLiquidity(1, 1e18, 1e6, 1e6, type(uint256).max, block.timestamp);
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
        bonds.setReactor(1, 2, address(oklo), false);
        vm.stopPrank();
        vm.prank(alice);
        vm.expectRevert(ReactorBonds.ReactorOff.selector);
        bonds.bondWithLiquidity(1, 1e18, 1e6, 1e6, 0, block.timestamp);
    }

    function test_WrongPoolRejected() public {
        vm.prank(owner);
        vm.expectRevert(ReactorBonds.BadReactor.selector);
        bonds.setReactor(0, 2, address(nne), true); // position 2 is OKLO/USDG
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
        bonds.bondWithLiquidity(1, 1e18, 10e6, 10e6, 0, block.timestamp);
        uint256 free = bonds.freeCaps();
        assertEq(free, 20_000_000e18 - bonds.totalOwed());
        vm.prank(owner);
        vm.expectRevert();
        bonds.withdrawFreeCaps(free + 1);
        vm.prank(owner);
        bonds.withdrawFreeCaps(free);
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
        bonds.withdrawFreeCaps(20_000_000e18 - 1e18);
        vm.prank(alice);
        vm.expectRevert();
        bonds.bondWithLiquidity(1, 1e18, 10e6, 10e6, 0, block.timestamp);
    }
}
