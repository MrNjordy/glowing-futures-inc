// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";

import {EmployeePension} from "../src/EmployeePension.sol";
import {MockERC20, MockMine} from "./utils/Mocks.sol";

contract EmployeePensionTest is Test {
    uint256 internal constant USDG = 1e6;
    uint256 internal constant START_CAPS = 10_000_000e18;

    MockERC20 internal caps;
    MockERC20 internal usdg;
    MockMine internal mine;
    EmployeePension internal pension;

    address internal alice = makeAddr("alice");
    address internal bob = makeAddr("bob");

    function setUp() public {
        caps = new MockERC20("CAPS", 18);
        usdg = new MockERC20("USDG", 6);
        mine = new MockMine(usdg);
        pension = new EmployeePension(address(caps), address(usdg), address(mine));

        _fund(alice);
        _fund(bob);
    }

    function _fund(address user) internal {
        caps.mint(user, START_CAPS);
        vm.prank(user);
        caps.approve(address(pension), type(uint256).max);
    }

    function _stake(address user, uint256 amount) internal {
        vm.prank(user);
        pension.stake(amount);
    }

    function _alignToHour() internal {
        vm.warp((block.timestamp / 1 hours + 1) * 1 hours);
    }

    // ---------------------------------------------------------------------------------------------------------
    // Streaming
    // ---------------------------------------------------------------------------------------------------------

    function test_HarvestWithNothingToClaim() public {
        pension.harvest();
        _stake(alice, 1e18);
        vm.prank(alice);
        pension.getReward();
        assertEq(usdg.balanceOf(alice), 0);
    }

    function test_SingleStakerReceivesEverything() public {
        _stake(alice, 1_000_000e18);
        mine.credit(address(pension), 7 * USDG);
        pension.harvest();
        assertEq(mine.claimablePayment(address(pension)), 0);

        vm.warp(block.timestamp + 7 days);
        vm.prank(alice);
        pension.getReward();
        assertApproxEqAbs(usdg.balanceOf(alice), 7 * USDG, 2);
    }

    function test_UserActionsHarvestFirst() public {
        _stake(alice, 1e18);
        mine.credit(address(pension), 5 * USDG);

        _stake(bob, 1e18);
        assertEq(mine.claimablePayment(address(pension)), 0);
        assertGt(pension.rewardRate(), 0);

        mine.credit(address(pension), 2 * USDG);
        vm.prank(alice);
        pension.withdraw(1);
        assertEq(mine.claimablePayment(address(pension)), 0);
    }

    function test_RewardsSplitByWeight() public {
        _stake(alice, 3_000_000e18);
        _stake(bob, 1_000_000e18);
        mine.credit(address(pension), 100 * USDG);
        pension.harvest();
        vm.warp(block.timestamp + 7 days);

        vm.prank(alice);
        pension.exit();
        vm.prank(bob);
        pension.exit();

        assertApproxEqAbs(usdg.balanceOf(alice), 75 * USDG, 3);
        assertApproxEqAbs(usdg.balanceOf(bob), 25 * USDG, 3);
        assertEq(caps.balanceOf(alice), START_CAPS);
    }

    function test_DustWaitsForTheRestartMinimum() public {
        _stake(alice, 5_000_000e18);

        mine.credit(address(pension), USDG / 2);
        pension.harvest();
        assertEq(pension.rewardRate(), 0, "0.50 USDG waits");

        mine.credit(address(pension), USDG / 2);
        pension.harvest();
        assertGt(pension.rewardRate(), 0, "1.00 USDG starts the stream");

        vm.warp(block.timestamp + 1 hours);
        assertGt(pension.earned(alice), 0);

        vm.warp(block.timestamp + 7 days);
        vm.prank(alice);
        pension.getReward();
        assertApproxEqAbs(usdg.balanceOf(alice), USDG, 2);
    }

    function test_RewardsStreamedWithNoStakersAreKept() public {
        mine.credit(address(pension), 7 * USDG);
        pension.harvest();
        vm.warp(block.timestamp + 3 days);

        _stake(alice, 1e18);
        vm.warp(block.timestamp + 7 days);
        vm.prank(alice);
        pension.getReward();
        assertApproxEqAbs(usdg.balanceOf(alice), 7 * USDG, 3);
    }

    function test_RollingTopUps() public {
        _stake(alice, 1e18);
        for (uint256 i; i < 10; ++i) {
            mine.credit(address(pension), 3 * USDG);
            vm.warp(block.timestamp + 1 days);
            pension.harvest();
        }
        vm.warp(block.timestamp + 8 days);

        vm.prank(alice);
        pension.getReward();
        assertApproxEqAbs(usdg.balanceOf(alice), 30 * USDG, 10);
        assertLe(usdg.balanceOf(alice), 30 * USDG);
    }

    function test_FlashStakeEarnsNothing() public {
        _stake(alice, 1000e18);
        mine.credit(address(pension), 100 * USDG);
        caps.mint(bob, 990_000_000e18);

        vm.startPrank(bob);
        pension.stake(500_000_000e18);
        pension.exit();
        vm.stopPrank();
        assertEq(usdg.balanceOf(bob), 0);

        vm.warp(block.timestamp + 7 days);
        vm.prank(alice);
        pension.getReward();
        assertApproxEqAbs(usdg.balanceOf(alice), 100 * USDG, 3);
    }

    // ---------------------------------------------------------------------------------------------------------
    // Outside failures
    // ---------------------------------------------------------------------------------------------------------

    function test_FailingMineNeverBlocksWithdrawals() public {
        _stake(alice, 1000e18);
        mine.credit(address(pension), 7 * USDG);
        mine.setMode(MockMine.Mode.ClaimReverts);
        vm.warp(block.timestamp + 1 days);

        vm.startPrank(alice);
        pension.withdraw(400e18);
        pension.exit();
        vm.stopPrank();
        assertEq(caps.balanceOf(alice), START_CAPS);

        mine.setMode(MockMine.Mode.Normal);
        pension.harvest();
        assertEq(mine.claimablePayment(address(pension)), 0, "fees collected once the Mine recovers");
    }

    function test_PausedUsdgNeverBlocksExit() public {
        _stake(alice, 1000e18);
        mine.credit(address(pension), 7 * USDG);
        pension.harvest();
        vm.warp(block.timestamp + 7 days);

        usdg.setPaused(true);
        vm.prank(alice);
        pension.exit();
        assertEq(caps.balanceOf(alice), START_CAPS);
        assertApproxEqAbs(pension.earned(alice), 7 * USDG, 2);

        usdg.setPaused(false);
        vm.prank(alice);
        pension.getReward();
        assertApproxEqAbs(usdg.balanceOf(alice), 7 * USDG, 2);
    }

    function test_EmergencyWithdrawWorksWhenEverythingElseFails() public {
        _stake(alice, 1000e18);
        mine.credit(address(pension), 7 * USDG);
        pension.harvest();
        vm.warp(block.timestamp + 3 days);

        mine.setMode(MockMine.Mode.Reverts);
        usdg.setPaused(true);
        vm.prank(alice);
        pension.emergencyWithdraw();

        assertEq(caps.balanceOf(alice), START_CAPS);
        assertApproxEqAbs(pension.earned(alice), 3 * USDG, 2, "rewards so far stay on record");
    }

    // ---------------------------------------------------------------------------------------------------------
    // Seniority
    // ---------------------------------------------------------------------------------------------------------

    function test_MultiplierSchedule() public {
        _alignToHour();
        uint256 start = block.timestamp;
        _stake(alice, 100e18);
        assertEq(pension.multiplierOf(alice), 10);

        uint256[6] memory elapsed = [uint256(3 days - 1), 3 days, 7 days, 14 days, 28 days, 400 days];
        uint256[6] memory expected = [uint256(10), 15, 20, 25, 30, 30];
        for (uint256 i; i < 6; ++i) {
            vm.warp(start + elapsed[i]);
            assertEq(pension.multiplierOf(alice), expected[i]);
        }

        (, uint256 multiplier, uint256 stakedSince, uint256 nextStepAt,) = pension.accountOf(alice);
        assertEq(multiplier, 30);
        assertEq(stakedSince, start);
        assertEq(nextStepAt, 0);
    }

    function test_StepsRoundUpToTheHour() public {
        _alignToHour();
        vm.warp(block.timestamp + 10 minutes);
        uint256 start = block.timestamp;
        _stake(alice, 1e18);

        (,,, uint256 nextStepAt,) = pension.accountOf(alice);
        assertEq(nextStepAt, start + 3 days + 50 minutes);

        vm.warp(nextStepAt - 1);
        assertEq(pension.multiplierOf(alice), 10);
        vm.warp(nextStepAt);
        assertEq(pension.multiplierOf(alice), 15);
    }

    function test_SeniorStakerEarnsMore() public {
        _alignToHour();
        _stake(alice, 1000e18);
        vm.warp(block.timestamp + 28 days);
        _stake(bob, 1000e18);

        mine.credit(address(pension), 70 * USDG);
        pension.harvest();
        vm.warp(block.timestamp + 7 days);

        // Alice is at 3x throughout. Bob is at 1x for 3 days, then 1.5x:
        // alice's share = (3 days * 3/4 + 4 days * 2/3) / 7 days = 59/84.
        uint256 earnedAlice = pension.earned(alice);
        uint256 earnedBob = pension.earned(bob);
        assertApproxEqRel(earnedAlice, (70 * USDG * 59) / 84, 1e15);
        assertApproxEqAbs(earnedAlice + earnedBob, 70 * USDG, 3);

        vm.prank(alice);
        pension.getReward();
        vm.prank(bob);
        pension.getReward();
        assertEq(usdg.balanceOf(alice), earnedAlice);
        assertEq(usdg.balanceOf(bob), earnedBob);
    }

    function test_AnyWithdrawalRestartsTheClock() public {
        _alignToHour();
        _stake(alice, 1000e18);
        vm.warp(block.timestamp + 30 days);
        assertEq(pension.multiplierOf(alice), 30);

        vm.prank(alice);
        pension.withdraw(1);
        assertEq(pension.multiplierOf(alice), 10);

        (uint256 balance,, uint256 stakedSince,,) = pension.accountOf(alice);
        assertEq(balance, 1000e18 - 1);
        assertEq(stakedSince, block.timestamp);
        assertEq(pension.totalWeight(), (1000e18 - 1) * 10);
    }

    function test_ClaimingKeepsTheClock() public {
        _alignToHour();
        _stake(alice, 1000e18);
        mine.credit(address(pension), 7 * USDG);
        pension.harvest();
        vm.warp(block.timestamp + 10 days);

        vm.prank(alice);
        pension.getReward();
        assertEq(pension.multiplierOf(alice), 20);
        assertGt(usdg.balanceOf(alice), 0);
    }

    function test_TopUpAveragesTheClock() public {
        _alignToHour();
        uint256 start = block.timestamp;
        _stake(alice, 100e18);
        vm.warp(start + 28 days);

        _stake(alice, 100e18);
        (, uint256 multiplier, uint256 stakedSince,,) = pension.accountOf(alice);
        assertEq(stakedSince, start + 14 days);
        assertEq(multiplier, 25);
        assertEq(pension.totalWeight(), 200e18 * 25);

        vm.warp(start + 42 days);
        assertEq(pension.multiplierOf(alice), 30);
    }

    function test_LargeTopUpStartsNearDayZero() public {
        _alignToHour();
        _stake(alice, 1e18);
        vm.warp(block.timestamp + 60 days);

        _stake(alice, 1_000_000e18);
        assertEq(pension.multiplierOf(alice), 10);

        _stake(bob, 1_000_000e18);
        mine.credit(address(pension), 100 * USDG);
        pension.harvest();
        vm.warp(block.timestamp + 1 days);
        assertApproxEqRel(pension.earned(alice), pension.earned(bob), 1e14);
    }

    function test_StepsApplyWithoutTransactions() public {
        _alignToHour();
        _stake(alice, 1000e18);
        _stake(bob, 1000e18);
        vm.warp(block.timestamp + 5 days);

        vm.prank(bob);
        pension.withdraw(1);
        mine.credit(address(pension), 700 * USDG);
        pension.harvest();
        vm.warp(block.timestamp + 40 days);

        uint256 earnedAlice = pension.earned(alice);
        uint256 earnedBob = pension.earned(bob);
        assertGt(earnedAlice, earnedBob);
        assertApproxEqAbs(earnedAlice + earnedBob, 700 * USDG, 5);

        vm.prank(alice);
        pension.exit();
        vm.prank(bob);
        pension.exit();
        assertEq(usdg.balanceOf(alice), earnedAlice);
        assertEq(usdg.balanceOf(bob), earnedBob);
        assertEq(pension.totalWeight(), 0);
        assertEq(pension.totalStaked(), 0);
    }

    // ---------------------------------------------------------------------------------------------------------
    // Fuzz
    // ---------------------------------------------------------------------------------------------------------

    function testFuzz_NeverPaysMoreThanReceived(
        uint96 stakeA,
        uint96 stakeB,
        uint96 topUp,
        uint32 fee1,
        uint32 fee2,
        uint32 wait1,
        uint32 wait2,
        uint32 wait3,
        uint8 actions
    ) public {
        uint256 amountA = bound(stakeA, 1, 5_000_000e18);
        uint256 amountB = bound(stakeB, 1, 5_000_000e18);
        uint256 amountTopUp = bound(topUp, 1, 1_000_000e18);
        uint256 feeA = bound(fee1, 0, 10_000 * USDG) + 1;
        uint256 feeB = bound(fee2, 0, 10_000 * USDG) + 1;

        _stake(alice, amountA);
        mine.credit(address(pension), feeA);
        vm.warp(block.timestamp + bound(wait1, 0, 30 days));

        _stake(bob, amountB);
        if (actions & 1 != 0) _stake(alice, amountTopUp);
        vm.warp(block.timestamp + bound(wait2, 0, 30 days));

        if (actions & 2 != 0) {
            vm.prank(bob);
            pension.withdraw(amountB / 2 + 1 > amountB ? amountB : amountB / 2 + 1);
        }
        if (actions & 4 != 0) {
            vm.prank(alice);
            pension.getReward();
        }

        mine.credit(address(pension), feeB);
        vm.warp(block.timestamp + bound(wait3, 0, 30 days));

        uint256 owed = pension.earned(alice) + pension.earned(bob);
        pension.harvest();
        assertGe(usdg.balanceOf(address(pension)), owed, "solvent");
        assertEq(pension.totalWeight(), pension.weightOf(alice) + pension.weightOf(bob), "weights add up");

        vm.warp(block.timestamp + 60 days);
        vm.prank(alice);
        pension.exit();
        vm.prank(bob);
        pension.exit();

        assertLe(usdg.balanceOf(alice) + usdg.balanceOf(bob), feeA + feeB);
        assertEq(caps.balanceOf(alice), START_CAPS);
        assertEq(caps.balanceOf(bob), START_CAPS);
        assertEq(pension.totalWeight(), 0);
    }

    function testFuzz_TwoStakersStaySolvent(
        uint96 stakeA,
        uint96 stakeB,
        uint32 fee1,
        uint32 fee2,
        uint32 wait1,
        uint32 wait2
    ) public {
        uint256 feeA = bound(fee1, 0, 10_000 * USDG);
        uint256 feeB = bound(fee2, 0, 10_000 * USDG);

        _stake(alice, bound(stakeA, 1, 5_000_000e18));
        mine.credit(address(pension), feeA + 1);
        vm.warp(block.timestamp + bound(wait1, 0, 10 days));

        _stake(bob, bound(stakeB, 1, 5_000_000e18));
        mine.credit(address(pension), feeB + 1);
        vm.warp(block.timestamp + bound(wait2, 0, 10 days));

        vm.prank(alice);
        pension.exit();
        vm.prank(bob);
        pension.exit();
        vm.warp(block.timestamp + 30 days);

        assertLe(usdg.balanceOf(alice) + usdg.balanceOf(bob), feeA + feeB + 2);
        assertGe(usdg.balanceOf(address(pension)), pension.earned(alice) + pension.earned(bob));
        assertEq(caps.balanceOf(alice), START_CAPS);
        assertEq(caps.balanceOf(bob), START_CAPS);
    }
}
