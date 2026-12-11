// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

import {LPFarm} from "../src/LPFarm.sol";
import {MockERC20} from "./utils/Mocks.sol";

contract LPFarmTest is Test {
    uint256 constant RATE = 500_000e18;
    uint256 constant FUND = 10_000_000e18; // 20 days

    MockERC20 lp;
    MockERC20 caps;
    LPFarm farm;
    address owner = makeAddr("owner");
    address alice = makeAddr("alice");
    address bob = makeAddr("bob");

    function setUp() public {
        lp = new MockERC20("LP", 18);
        caps = new MockERC20("CAPS", 18);
        farm = new LPFarm(address(lp), address(caps), RATE, owner);
        caps.mint(owner, 100_000_000e18);
        vm.prank(owner);
        caps.approve(address(farm), type(uint256).max);
        for (uint256 i; i < 2; i++) {
            address u = i == 0 ? alice : bob;
            lp.mint(u, 1000e18);
            vm.prank(u);
            lp.approve(address(farm), type(uint256).max);
        }
    }

    function _fund(uint256 amount) internal {
        vm.prank(owner);
        farm.fund(amount);
    }

    function _stake(address u, uint256 amount) internal {
        vm.prank(u);
        farm.stake(amount);
    }

    // ---- streaming

    function test_StreamsDailyRateToSoleStaker() public {
        _fund(FUND);
        _stake(alice, 100e18);
        skip(1 days);
        assertApproxEqAbs(farm.earned(alice), RATE, 1e6);
        vm.prank(alice);
        farm.getReward();
        assertApproxEqAbs(caps.balanceOf(alice), RATE, 1e6);
    }

    function test_SplitsByStake() public {
        _fund(FUND);
        _stake(alice, 100e18);
        _stake(bob, 300e18);
        skip(1 days);
        assertApproxEqAbs(farm.earned(alice), RATE / 4, 1e6);
        assertApproxEqAbs(farm.earned(bob), (RATE * 3) / 4, 1e6);
    }

    function test_NothingStreamsWhileEmpty() public {
        _fund(FUND);
        skip(5 days);
        assertEq(farm.pendingStream(), 0);
        _stake(alice, 1e18);
        assertEq(farm.earned(alice), 0, "no back-pay for the empty days");
        skip(1 days);
        assertApproxEqAbs(farm.earned(alice), RATE, 1e6);
        // the five empty days were not spent: end date is still 19 days out
        assertApproxEqAbs(farm.periodFinish(), block.timestamp + 19 days, 1);
    }

    function test_StopsWhenFundsRunOut() public {
        _fund(RATE * 2);
        _stake(alice, 1e18);
        skip(10 days);
        assertEq(farm.earned(alice), RATE * 2);
        assertEq(farm.periodFinish(), 0);
        vm.prank(alice);
        farm.exit();
        assertEq(caps.balanceOf(alice), RATE * 2);
        assertEq(caps.balanceOf(address(farm)), 0);
        assertEq(lp.balanceOf(alice), 1000e18);
    }

    function test_TopUpKeepsRateAndExtendsEnd() public {
        _fund(RATE * 10);
        _stake(alice, 1e18);
        skip(4 days);
        assertApproxEqAbs(farm.periodFinish(), block.timestamp + 6 days, 1);
        _fund(RATE * 5);
        assertEq(farm.dailyRate(), RATE);
        assertApproxEqAbs(farm.periodFinish(), block.timestamp + 11 days, 1);
        skip(1 days);
        assertApproxEqAbs(farm.earned(alice), RATE * 5, 1e6);
    }

    function test_TopUpAfterRunOutRestarts() public {
        _fund(RATE);
        _stake(alice, 1e18);
        skip(3 days);
        assertEq(farm.earned(alice), RATE);
        _fund(RATE);
        skip(12 hours);
        assertApproxEqAbs(farm.earned(alice), RATE + RATE / 2, 1e6);
    }

    function test_RateChangeAppliesGoingForward() public {
        _fund(FUND);
        _stake(alice, 1e18);
        skip(1 days);
        vm.prank(owner);
        farm.setDailyRate(RATE * 2);
        skip(1 days);
        assertApproxEqAbs(farm.earned(alice), RATE * 3, 1e6);
        vm.prank(owner);
        farm.setDailyRate(0);
        skip(10 days);
        assertApproxEqAbs(farm.earned(alice), RATE * 3, 1e6);
        assertEq(farm.periodFinish(), 0);
    }

    function test_LateJoinerGetsNoPastRewards() public {
        _fund(FUND);
        _stake(alice, 100e18);
        skip(1 days);
        _stake(bob, 100e18);
        skip(1 days);
        assertApproxEqAbs(farm.earned(alice), RATE + RATE / 2, 1e6);
        assertApproxEqAbs(farm.earned(bob), RATE / 2, 1e6);
    }

    function test_StakeForCreditsAccount() public {
        _fund(FUND);
        vm.prank(bob);
        farm.stakeFor(alice, 100e18);
        assertEq(farm.balanceOf(alice), 100e18);
        assertEq(farm.balanceOf(bob), 0);
        assertEq(lp.balanceOf(bob), 900e18, "taken from the caller");
        skip(1 days);
        vm.prank(bob);
        farm.exit();
        assertEq(caps.balanceOf(bob), 0, "bob gets nothing");
        vm.prank(alice);
        farm.exit();
        assertApproxEqAbs(caps.balanceOf(alice), RATE, 1e6);
        assertEq(lp.balanceOf(alice), 1100e18, "alice owns the stake");
        vm.prank(bob);
        vm.expectRevert(LPFarm.ZeroAddress.selector);
        farm.stakeFor(address(0), 1);
    }

    // ---- withdraw / exit / emergency

    function test_WithdrawPartialKeepsEarning() public {
        _fund(FUND);
        _stake(alice, 100e18);
        skip(1 days);
        vm.prank(alice);
        farm.withdraw(40e18);
        assertEq(lp.balanceOf(alice), 940e18);
        assertApproxEqAbs(farm.earned(alice), RATE, 1e6, "earned kept");
        vm.prank(alice);
        vm.expectRevert(LPFarm.InsufficientBalance.selector);
        farm.withdraw(61e18);
    }

    function test_WithdrawWorksWhenCapsFrozen() public {
        _fund(FUND);
        _stake(alice, 100e18);
        skip(1 days);
        caps.setPaused(true);
        vm.prank(alice);
        farm.withdraw(100e18);
        assertEq(lp.balanceOf(alice), 1000e18);
        vm.prank(alice);
        vm.expectRevert();
        farm.getReward();
    }

    function test_EmergencyWithdrawForfeits() public {
        _fund(FUND);
        _stake(alice, 100e18);
        _stake(bob, 100e18);
        skip(1 days);
        vm.prank(alice);
        farm.emergencyWithdraw();
        assertEq(lp.balanceOf(alice), 1000e18);
        assertEq(farm.earned(alice), 0);
        assertEq(farm.balanceOf(alice), 0);
        // Bob can still claim; contract stays solvent
        vm.prank(bob);
        farm.exit();
        assertGe(caps.balanceOf(address(farm)), farm.rewardsRemaining());
        vm.prank(alice);
        vm.expectRevert(LPFarm.ZeroAmount.selector);
        farm.emergencyWithdraw();
    }

    // ---- owner powers

    function test_OnlyOwner() public {
        vm.startPrank(alice);
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, alice));
        farm.fund(1);
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, alice));
        farm.setDailyRate(1);
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, alice));
        farm.recover(address(caps), alice, 1);
        vm.stopPrank();
    }

    function test_OwnerCannotTakeLpOrCaps() public {
        _fund(FUND);
        _stake(alice, 100e18);
        vm.startPrank(owner);
        vm.expectRevert(LPFarm.ProtectedToken.selector);
        farm.recover(address(lp), owner, 1);
        vm.expectRevert(LPFarm.ProtectedToken.selector);
        farm.recover(address(caps), owner, 1);
        vm.expectRevert(LPFarm.CannotRenounce.selector);
        farm.renounceOwnership();
        vm.stopPrank();
    }

    function test_RecoverOtherToken() public {
        MockERC20 other = new MockERC20("X", 6);
        other.mint(address(farm), 5e6);
        vm.prank(owner);
        farm.recover(address(other), bob, 5e6);
        assertEq(other.balanceOf(bob), 5e6);
    }

    function test_RateCap() public {
        vm.prank(owner);
        vm.expectRevert(LPFarm.RateTooHigh.selector);
        farm.setDailyRate(2_000_001e18);
        vm.expectRevert(LPFarm.RateTooHigh.selector);
        new LPFarm(address(lp), address(caps), 2_000_001e18, owner);
    }

    function test_TwoStepOwnership() public {
        vm.prank(owner);
        farm.transferOwnership(bob);
        assertEq(farm.owner(), owner);
        vm.prank(bob);
        farm.acceptOwnership();
        assertEq(farm.owner(), bob);
    }

    // ---- fuzz: never pays more than funded

    function testFuzz_Solvent(uint96 a, uint96 b, uint32 t1, uint32 t2, uint64 fundAmt) public {
        uint256 sa = bound(a, 1, 1000e18);
        uint256 sb = bound(b, 1, 1000e18);
        uint256 f = bound(fundAmt, 1, 50_000_000e18);
        _fund(f);
        _stake(alice, sa);
        skip(bound(t1, 0, 40 days));
        _stake(bob, sb);
        skip(bound(t2, 0, 40 days));
        vm.prank(alice);
        farm.exit();
        vm.prank(bob);
        farm.exit();
        uint256 paid = caps.balanceOf(alice) + caps.balanceOf(bob);
        assertLe(paid, f);
        assertGe(caps.balanceOf(address(farm)), farm.rewardsRemaining());
        // dust only: everything streamed is paid within rounding
        assertApproxEqAbs(paid + farm.rewardsRemaining(), f, 1e6);
    }
}
