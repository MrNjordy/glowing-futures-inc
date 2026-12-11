// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {LPFarm} from "../../src/LPFarm.sol";
import {MockERC20} from "../utils/Mocks.sol";

/// @notice Independent review tests for LPFarm.
contract LPFarmReviewTest is Test {
    uint256 constant RATE = 500_000e18;
    MockERC20 lp;
    MockERC20 caps;
    LPFarm farm;
    address owner = makeAddr("owner");
    address alice = makeAddr("alice");
    address bob = makeAddr("bob");
    address eve = makeAddr("eve");

    function setUp() public {
        lp = new MockERC20("LP", 18);
        caps = new MockERC20("CAPS", 18);
        farm = new LPFarm(address(lp), address(caps), RATE, owner);
        caps.mint(owner, 1_000_000_000e18);
        vm.prank(owner);
        caps.approve(address(farm), type(uint256).max);
        address[3] memory us = [alice, bob, eve];
        for (uint256 i; i < 3; i++) {
            lp.mint(us[i], 1_000_000e18);
            vm.prank(us[i]);
            lp.approve(address(farm), type(uint256).max);
        }
    }

    function _fund(uint256 a) internal {
        vm.prank(owner);
        farm.fund(a);
    }

    /// Fixed (review L-2): settled rewards forfeited by emergencyWithdraw go back into the stream.
    function test_EmergencyForfeitGoesBackToStream() public {
        _fund(1_000_000e18);
        vm.prank(alice);
        farm.stake(100e18);
        skip(1 days);
        vm.prank(alice);
        farm.withdraw(1); // settles ~500k into rewards[alice]
        assertApproxEqAbs(farm.rewards(alice), RATE, 1e6);
        uint256 remainingBefore = farm.rewardsRemaining();
        vm.prank(alice);
        farm.emergencyWithdraw();
        assertApproxEqAbs(farm.rewardsRemaining(), remainingBefore + RATE, 1e6, "forfeit re-streamed");
        vm.prank(bob);
        farm.stake(100e18);
        skip(10 days); // everything, forfeit included, streams out to bob
        vm.prank(bob);
        farm.exit();
        assertEq(farm.rewardsRemaining(), 0);
        assertLt(caps.balanceOf(address(farm)), 1e6, "only dust left");
        assertApproxEqAbs(caps.balanceOf(bob), 1_000_000e18 - caps.balanceOf(alice), 1e6);
    }

    /// emergencyWithdraw does not settle: the leaver's unsettled share goes to remaining stakers (not lost).
    function test_EmergencyUnsettledShareGoesToOthers() public {
        _fund(10_000_000e18);
        vm.prank(alice);
        farm.stake(100e18);
        vm.prank(bob);
        farm.stake(100e18);
        skip(1 days);
        vm.prank(alice);
        farm.emergencyWithdraw();
        assertApproxEqAbs(farm.earned(bob), RATE, 1e6, "bob gets whole day");
        // alice restakes later: no stale credit
        vm.prank(alice);
        farm.stake(1e18);
        assertEq(farm.earned(alice), 0);
    }

    /// CAPS sent directly (not via fund) are never streamed nor recoverable.
    function test_DirectCapsTransferLocked() public {
        caps.mint(address(this), 1e18);
        caps.transfer(address(farm), 1e18);
        assertEq(farm.rewardsRemaining(), 0);
        vm.prank(owner);
        vm.expectRevert(LPFarm.ProtectedToken.selector);
        farm.recover(address(caps), owner, 1e18);
    }

    /// stakeFor cannot steal or reset a victim's rewards, and the staker loses their LP to the victim.
    function test_StakeForCannotStealRewards() public {
        _fund(10_000_000e18);
        vm.prank(alice);
        farm.stake(100e18);
        skip(1 days);
        uint256 e = farm.earned(alice);
        vm.prank(eve);
        farm.stakeFor(alice, 1);
        assertEq(farm.earned(alice), e);
        assertEq(farm.balanceOf(eve), 0);
        vm.prank(eve);
        vm.expectRevert(LPFarm.InsufficientBalance.selector);
        farm.withdraw(1);
        vm.prank(eve);
        farm.getReward();
        assertEq(caps.balanceOf(eve), 0);
    }

    /// First-staker / tiny-stake: a 1-wei early staker earns only while alone; no inflation-style trick.
    function test_TinyFirstStakerGetsOnlyProRata() public {
        _fund(10_000_000e18);
        vm.prank(eve);
        farm.stake(1);
        skip(1 hours);
        vm.prank(alice);
        farm.stake(100e18);
        skip(1 days);
        uint256 eveE = farm.earned(eve);
        assertApproxEqAbs(eveE, RATE / 24, 1e18, "eve: only the hour alone");
        assertApproxEqAbs(farm.earned(alice), RATE, 1e6);
    }

    /// Solvency under per-second updates with tiny and huge stakes: payouts never exceed funding, every
    /// staker can exit, contract keeps >= rewardsRemaining.
    function testFuzz_SolventUnderSpam(uint256 tiny, uint256 big, uint8 steps) public {
        tiny = bound(tiny, 1, 1e6);
        big = bound(big, 1e18, 1_000_000e18);
        steps = uint8(bound(steps, 1, 200));
        uint256 funded = 3_000_000e18;
        _fund(funded);
        vm.prank(eve);
        farm.stake(tiny);
        vm.prank(alice);
        farm.stake(big);
        for (uint256 i; i < steps; i++) {
            skip(1 + (i * 7919) % 50_000);
            vm.prank(i % 2 == 0 ? eve : alice);
            farm.getReward();
            if (i % 17 == 0) {
                uint256 r = (i * 104_729e18) % farm.MAX_DAILY_RATE();
                vm.prank(owner);
                farm.setDailyRate(r);
            }
        }
        vm.prank(eve);
        farm.exit();
        vm.prank(alice);
        farm.exit();
        uint256 paid = caps.balanceOf(eve) + caps.balanceOf(alice);
        assertLe(paid, funded);
        assertGe(caps.balanceOf(address(farm)), farm.rewardsRemaining());
        assertEq(lp.balanceOf(address(farm)), 0);
    }

    /// Info: a rate below ~1 wei/second streams nothing if anyone pokes every block (time is consumed).
    function test_TinyRateStarvedByFrequentUpdates() public {
        vm.prank(owner);
        farm.setDailyRate(86_399);
        _fund(1e18);
        vm.prank(alice);
        farm.stake(1e18);
        for (uint256 i; i < 100; i++) {
            skip(1);
            vm.prank(bob);
            farm.getReward();
        }
        assertEq(farm.rewardsRemaining(), 1e18, "nothing streamed");
    }

    /// Owner cannot pull LP or CAPS by any owner function; rate 0 does not block withdrawals.
    function test_OwnerPowersBounded() public {
        _fund(1_000_000e18);
        vm.prank(alice);
        farm.stake(100e18);
        vm.startPrank(owner);
        vm.expectRevert(LPFarm.ProtectedToken.selector);
        farm.recover(address(lp), owner, 1);
        vm.expectRevert(LPFarm.RateTooHigh.selector);
        farm.setDailyRate(2_000_001e18);
        farm.setDailyRate(0);
        vm.expectRevert(LPFarm.CannotRenounce.selector);
        farm.renounceOwnership();
        vm.stopPrank();
        vm.prank(alice);
        farm.exit();
        assertEq(lp.balanceOf(alice), 1_000_000e18);
    }

    /// Fixed (second review L-1): rewards accrued in rewardPerTokenStored but not yet settled for the leaver
    /// (because another staker poked the farm) go back into the stream too, not stuck.
    function test_EmergencyAfterOthersPokedNothingStuck() public {
        _fund(10_000_000e18);
        vm.prank(alice);
        farm.stake(100e18);
        vm.prank(bob);
        farm.stake(100e18);
        for (uint256 d; d < 10; d++) {
            skip(1 days);
            vm.prank(bob);
            farm.getReward(); // moves alice's share into rewardPerTokenStored, not into rewards[alice]
        }
        uint256 before = farm.rewardsRemaining();
        vm.prank(alice);
        farm.emergencyWithdraw();
        assertApproxEqAbs(
            farm.rewardsRemaining(), before + 10 * RATE / 2, 1e9, "alice's 2.5M back in the stream"
        );
        assertEq(farm.earned(alice), 0);
        // the rest streams out to bob; only dust is left
        skip(100 days);
        vm.prank(bob);
        farm.exit();
        assertEq(farm.rewardsRemaining(), 0);
        assertLt(caps.balanceOf(address(farm)), 1e9, "only dust left");
        // alice can stake again with no stale credit
        vm.prank(alice);
        farm.stake(1e18);
        assertEq(farm.earned(alice), 0);
    }
}
