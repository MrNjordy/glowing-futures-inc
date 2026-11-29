// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test, console2} from "forge-std/Test.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

import {EmployeePension} from "../src/EmployeePension.sol";
import {IMine} from "../src/interfaces/IMine.sol";
import {MockERC20, MockMine} from "./utils/Mocks.sol";

/// @dev Reward token that tries to re-enter the pension every time it pays out.
contract ReentrantToken is ERC20 {
    EmployeePension public target;
    uint256 public attempts;
    uint256 public successes;

    constructor() ERC20("USDG", "USDG") {}

    function decimals() public pure override returns (uint8) {
        return 6;
    }

    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }

    function arm(EmployeePension target_) external {
        target = target_;
    }

    function _update(address from, address to, uint256 value) internal override {
        super._update(from, to, value);
        if (address(target) == address(0) || from != address(target)) return;

        ++attempts;
        try target.getReward() {
            ++successes;
        } catch {}
        try target.withdraw(1) {
            ++successes;
        } catch {}
        try target.harvest() {
            ++successes;
        } catch {}
    }
}

contract ReentrantMine is IMine {
    ReentrantToken public immutable token;
    mapping(address => uint256) public claimablePayment;

    constructor(ReentrantToken token_) {
        token = token_;
    }

    function credit(address account, uint256 amount) external {
        token.mint(address(this), amount);
        claimablePayment[account] += amount;
    }

    function claimPayment(address account) external {
        uint256 amount = claimablePayment[account];
        claimablePayment[account] = 0;
        token.transfer(account, amount);
    }
}

contract EmployeePensionEdgeTest is Test {
    uint256 internal constant USDG = 1e6;
    uint256 internal constant START_CAPS = 1e30;

    MockERC20 internal caps;
    MockERC20 internal usdg;
    MockMine internal mine;
    EmployeePension internal pension;

    address internal alice = makeAddr("alice");
    address internal bob = makeAddr("bob");
    address internal carol = makeAddr("carol");

    function setUp() public {
        vm.warp(1_800_000_000);
        caps = new MockERC20("CAPS", 18);
        usdg = new MockERC20("USDG", 6);
        mine = new MockMine(usdg);
        pension = new EmployeePension(address(caps), address(usdg), address(mine));

        _fund(alice, START_CAPS);
        _fund(bob, START_CAPS);
        _fund(carol, START_CAPS);
    }

    function _fund(address user, uint256 amount) internal {
        caps.mint(user, amount);
        vm.prank(user);
        caps.approve(address(pension), type(uint256).max);
    }

    function _stake(address user, uint256 amount) internal {
        vm.prank(user);
        pension.stake(amount);
    }

    function _getReward(address user) internal {
        vm.prank(user);
        pension.getReward();
    }

    // ---------------------------------------------------------------------------------------------------------
    // Reentrancy and outside failures
    // ---------------------------------------------------------------------------------------------------------

    function test_ReentryIsBlocked() public {
        ReentrantToken token = new ReentrantToken();
        ReentrantMine reentrantMine = new ReentrantMine(token);
        EmployeePension target = new EmployeePension(address(caps), address(token), address(reentrantMine));

        vm.startPrank(alice);
        caps.approve(address(target), type(uint256).max);
        target.stake(1000e18);
        vm.stopPrank();

        reentrantMine.credit(address(target), 7 * USDG);
        target.harvest();
        vm.warp(block.timestamp + 7 days);

        token.arm(target);
        uint256 balanceBefore = token.balanceOf(address(target));
        vm.prank(alice);
        target.getReward();

        assertGt(token.attempts(), 0);
        assertEq(token.successes(), 0);
        assertApproxEqAbs(token.balanceOf(alice), 7 * USDG, 2);
        assertEq(token.balanceOf(address(target)), balanceBefore - token.balanceOf(alice));
        assertEq(target.earned(alice), 0);
    }

    function test_EmergencyWithdrawIgnoresMineAndUsdg() public {
        _stake(alice, 100e18);
        mine.credit(address(pension), 700 * USDG);
        pension.harvest();
        vm.warp(block.timestamp + 1 days);

        mine.setMode(MockMine.Mode.BurnsGas);
        usdg.setPaused(true);
        vm.prank(alice);
        pension.emergencyWithdraw();

        assertEq(caps.balanceOf(alice), START_CAPS);
        assertGt(pension.earned(alice), 0);
    }

    function test_MalformedMineResponseIsIgnored() public {
        _stake(alice, 100e18);
        mine.credit(address(pension), 700 * USDG);
        pension.harvest();
        vm.warp(block.timestamp + 1 days);

        mine.setMode(MockMine.Mode.EmptyReturn);
        vm.startPrank(alice);
        pension.withdraw(1e18);
        pension.getReward();
        assertGt(usdg.balanceOf(alice), 0);
        pension.exit();
        vm.stopPrank();
        assertEq(caps.balanceOf(alice), START_CAPS);
    }

    function test_GasBurningMineIsCapped() public {
        _stake(alice, 100e18);
        mine.setMode(MockMine.Mode.BurnsGas);

        uint256 gasBefore = gasleft();
        vm.prank(alice);
        pension.withdraw{gas: 5_000_000}(1e18);
        console2.log("withdraw gas with a gas-burning mine", gasBefore - gasleft());
    }

    function test_PausedUsdgDefersRewards() public {
        _stake(alice, 100e18);
        mine.credit(address(pension), 700 * USDG);
        pension.harvest();
        vm.warp(block.timestamp + 8 days);

        usdg.setPaused(true);
        uint256 owed = pension.earned(alice);
        vm.prank(alice);
        pension.exit();
        assertEq(caps.balanceOf(alice), START_CAPS);
        assertEq(pension.earned(alice), owed);

        usdg.setPaused(false);
        _getReward(alice);
        assertEq(usdg.balanceOf(alice), owed);
    }

    // ---------------------------------------------------------------------------------------------------------
    // Seniority edge cases
    // ---------------------------------------------------------------------------------------------------------

    function test_EarnedMatchesPayoutAcrossSteps() public {
        _stake(alice, 100e18);
        vm.warp(block.timestamp + 3 days + 1 hours);
        _stake(bob, 100e18);
        mine.credit(address(pension), 700 * USDG);
        pension.harvest();
        vm.warp(block.timestamp + 20 days);

        uint256 earnedAlice = pension.earned(alice);
        uint256 earnedBob = pension.earned(bob);
        _getReward(alice);
        _getReward(bob);

        assertEq(usdg.balanceOf(alice), earnedAlice);
        assertEq(usdg.balanceOf(bob), earnedBob);
        assertGt(earnedAlice, earnedBob);
    }

    function test_NothingIsLocked() public {
        _stake(bob, 100e18);
        vm.warp(block.timestamp + 1);
        vm.startPrank(bob);
        pension.withdraw(50e18);
        pension.emergencyWithdraw();
        vm.stopPrank();
        assertEq(caps.balanceOf(bob), START_CAPS);
    }

    /// @dev Age is capped at 28 days before averaging, so an old stake can't carry a large top-up to 3x.
    function test_OldStakeCannotCarryTopUpPastTheRamp() public {
        _stake(alice, 1000e18);
        vm.warp(block.timestamp + 365 days);
        _stake(bob, 13_000e18);
        _stake(alice, 12_000e18);

        assertEq(pension.multiplierOf(alice), 10);
        (,, uint256 stakedSince,,) = pension.accountOf(alice);
        uint256 maxAge = 28 days;
        assertEq(stakedSince, block.timestamp - (maxAge * 1000e18) / 13_000e18);

        mine.credit(address(pension), 700 * USDG);
        pension.harvest();
        vm.warp(block.timestamp + 3 days - 1);
        assertLt(pension.earned(alice), (pension.earned(bob) * 3) / 2);
    }

    function test_StepExactlyOnTheCurrentSecond() public {
        uint256 hour = (block.timestamp / 1 hours + 1) * 1 hours;
        vm.warp(hour);
        _stake(alice, 10e18);

        vm.warp(hour + 3 days);
        assertEq(pension.multiplierOf(alice), 15);

        _stake(bob, 10e18);
        _stake(alice, 10e18);
        assertEq(pension.multiplierOf(alice), 10);
        assertEq(pension.totalWeight(), pension.weightOf(alice) + pension.weightOf(bob));

        vm.prank(alice);
        pension.withdraw(20e18);
        vm.prank(bob);
        pension.withdraw(10e18);
        assertEq(pension.totalWeight(), 0);
    }

    function test_PartialCheckpointsKeepAccountsExact() public {
        _stake(alice, 10e18);
        vm.warp(block.timestamp + 2 days);
        _stake(bob, 5e18);
        vm.warp(block.timestamp + 5 hours);
        _stake(carol, 7e18);
        mine.credit(address(pension), 1000 * USDG);
        pension.harvest();
        vm.warp(block.timestamp + 40 days);

        pension.checkpoint(1);
        pension.checkpoint(2);
        uint256 earnedAlice = pension.earned(alice);
        uint256 earnedBob = pension.earned(bob);
        uint256 earnedCarol = pension.earned(carol);

        vm.prank(bob);
        pension.withdraw(1e18);
        pension.checkpoint(3);
        _getReward(alice);
        _getReward(carol);

        assertEq(usdg.balanceOf(alice), earnedAlice);
        assertEq(usdg.balanceOf(carol), earnedCarol);
        assertEq(pension.earned(bob), earnedBob);
        assertLe(earnedAlice + earnedBob + earnedCarol, 1000 * USDG);
    }

    function test_IdlePeriodIsStreamedAgain() public {
        _stake(alice, 100e18);
        mine.credit(address(pension), 700 * USDG);
        pension.harvest();
        vm.warp(block.timestamp + 1 days);

        vm.prank(alice);
        pension.exit();
        vm.warp(block.timestamp + 3 days);
        _stake(bob, 100e18);
        vm.warp(block.timestamp + 30 days);
        vm.prank(bob);
        pension.exit();

        uint256 paid = usdg.balanceOf(alice) + usdg.balanceOf(bob);
        assertLe(paid, 700 * USDG);
        assertGe(paid, 700 * USDG - 10);
    }

    function test_DustCannotStretchTheStream() public {
        _stake(alice, 100e18);
        mine.credit(address(pension), 700 * USDG);
        pension.harvest();

        for (uint256 i; i < 168; ++i) {
            vm.warp(block.timestamp + 1 hours);
            usdg.mint(address(pension), 1);
            pension.harvest();
        }
        assertApproxEqAbs(pension.earned(alice), 700 * USDG, 1000);
    }

    function test_BalancesAboveUint128AreRejected() public {
        caps.mint(carol, uint256(type(uint128).max) + 2);
        uint256 balanceBefore = caps.balanceOf(carol);

        vm.prank(carol);
        vm.expectRevert();
        pension.stake(uint256(type(uint128).max) + 1);
        assertEq(caps.balanceOf(carol), balanceBefore);
    }

    // ---------------------------------------------------------------------------------------------------------
    // Gas
    // ---------------------------------------------------------------------------------------------------------

    /// @dev A step booked in every hour for four weeks, then a year with no activity.
    function test_GasAfterLongIdleWithEveryHourBooked() public {
        for (uint256 i; i < 672; ++i) {
            address user = address(uint160(0x5000 + i));
            _fund(user, 1e18);
            _stake(user, 1e18);
            vm.warp(block.timestamp + 1 hours);
        }
        mine.credit(address(pension), 700 * USDG);
        vm.warp(block.timestamp + 365 days);

        uint256 gasBefore = gasleft();
        _stake(alice, 1e18);
        console2.log("stake after 2,688 pending step hours", gasBefore - gasleft());
    }

    /// @dev One wallet averaging its clock down hour by hour books a step in almost every hour. Emptied hours
    ///      are unflagged, so the next user doesn't pay for them.
    function test_GasAfterRepeatedTopUps() public {
        address whale = makeAddr("whale");
        _fund(whale, 1e40);
        _stake(whale, 1e18);
        vm.warp(block.timestamp + 28 days + 2 hours);

        vm.startPrank(whale);
        for (uint256 ageHours = 672; ageHours >= 1; --ageHours) {
            (uint256 balance,, uint256 stakedSince,,) = pension.accountOf(whale);
            uint256 age = block.timestamp - stakedSince;
            uint256 target = ageHours * 1 hours - 30 minutes;
            if (age <= target) continue;
            pension.stake((balance * (age - target)) / target + 1);
        }
        vm.stopPrank();

        uint256 nowHour = block.timestamp / 1 hours;
        uint256 booked;
        for (uint256 h = nowHour + 1; h <= nowHour + 673; ++h) {
            if (pension.weightIncreaseAt(h) != 0) ++booked;
        }
        assertLe(booked, 4);

        mine.credit(address(pension), 700 * USDG);
        pension.harvest();
        vm.warp(block.timestamp + 29 days);

        uint256 gasBefore = gasleft();
        _stake(bob, 1e18);
        console2.log("stake after repeated top-ups and 29 idle days", gasBefore - gasleft());
        assertEq(pension.lastProcessedHour(), block.timestamp / 1 hours);
    }

    function test_GasDailyHarvest() public {
        for (uint256 i; i < 50; ++i) {
            address user = address(uint160(0x6000 + i));
            _fund(user, 1e18);
            _stake(user, 1e18);
            vm.warp(block.timestamp + 20 minutes);
        }
        vm.warp(block.timestamp + 4 days);
        mine.credit(address(pension), 10 * USDG);

        uint256 gasBefore = gasleft();
        pension.harvest();
        console2.log("daily harvest with 50 stakers", gasBefore - gasleft());
    }
}
