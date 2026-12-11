// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

import {LPFarm} from "../../src/LPFarm.sol";

/// @notice Fork tests of the LP farm with the live CAPS/WETH full-range LP token and CAPS.
///         ROBINHOOD_RPC_URL=… forge test --match-path test/fork/LPFarm.t.sol
contract LPFarmForkTest is Test {
    IERC20 constant LP = IERC20(0xDF49f9B857E0f32Cf0056cBe3c1C6177fe7F4288);
    IERC20 constant CAPS = IERC20(0xA8614a2307c7Abb82Db0AB5193391deD5Beb6eF9);
    address constant FUND_VAULT = 0xC1ef638D273dA79f3c2a51652eE0FE3b9F490FEe;
    uint256 constant RATE = 500_000e18;
    uint256 constant FUND = 15_000_000e18; // 30 days

    LPFarm farm;
    address owner = makeAddr("owner"); // stands in for the dev wallet
    address alice = makeAddr("alice");
    address bob = makeAddr("bob");

    function setUp() public {
        vm.createSelectFork(vm.envString("ROBINHOOD_RPC_URL"));
        farm = new LPFarm(address(LP), address(CAPS), RATE, owner);

        // Real LP tokens: move some from the fund vault to test users.
        vm.startPrank(FUND_VAULT);
        LP.transfer(alice, 100e18);
        LP.transfer(bob, 300e18);
        vm.stopPrank();
        // Real CAPS for the owner (deal adjusts totalSupply too).
        deal(address(CAPS), owner, FUND, true);

        vm.prank(owner);
        CAPS.approve(address(farm), type(uint256).max);
        vm.prank(alice);
        LP.approve(address(farm), type(uint256).max);
        vm.prank(bob);
        LP.approve(address(farm), type(uint256).max);
    }

    function test_TokensAreStandard() public {
        // LP: exact amounts move (no fee on transfer)
        vm.prank(alice);
        farm.stake(100e18);
        assertEq(farm.balanceOf(alice), 100e18);
        assertEq(LP.balanceOf(address(farm)), 100e18);
        // CAPS: full amount arrives
        vm.prank(owner);
        farm.fund(FUND);
        assertEq(farm.rewardsRemaining(), FUND);
        assertEq(CAPS.balanceOf(address(farm)), FUND);
    }

    function test_FullCycleOnLiveTokens() public {
        vm.prank(owner);
        farm.fund(FUND);
        assertApproxEqAbs(farm.periodFinish(), block.timestamp + 30 days, 1, "end before anyone stakes");

        vm.prank(alice);
        farm.stake(100e18);
        skip(1 days);
        vm.prank(bob);
        farm.stake(300e18);
        skip(1 days);

        // Day 1 all to Alice, day 2 split 1:3
        assertApproxEqAbs(farm.earned(alice), RATE + RATE / 4, 1e9);
        assertApproxEqAbs(farm.earned(bob), (RATE * 3) / 4, 1e9);

        vm.prank(alice);
        farm.getReward();
        assertApproxEqAbs(CAPS.balanceOf(alice), RATE + RATE / 4, 1e9);

        vm.prank(bob);
        farm.withdraw(150e18);
        assertEq(LP.balanceOf(bob), 150e18);

        // Top-up keeps the rate, pushes out the end
        uint256 endBefore = farm.periodFinish();
        deal(address(CAPS), owner, 5_000_000e18, true);
        vm.prank(owner);
        farm.fund(5_000_000e18);
        assertApproxEqAbs(farm.periodFinish(), endBefore + 10 days, 1);
        assertEq(farm.dailyRate(), RATE);

        // Run to the end: everything paid, LP returned
        skip(60 days);
        vm.prank(alice);
        farm.exit();
        vm.prank(bob);
        farm.exit();
        assertEq(LP.balanceOf(alice), 100e18);
        assertEq(LP.balanceOf(bob), 300e18);
        assertEq(LP.balanceOf(address(farm)), 0);
        uint256 paid = CAPS.balanceOf(alice) + CAPS.balanceOf(bob);
        assertApproxEqAbs(paid, 20_000_000e18, 1e9, "all funded CAPS paid out");
        assertLe(paid, 20_000_000e18);
        assertEq(farm.rewardsRemaining(), 0);
    }

    function test_OwnerCannotTouchStakesOrRewards() public {
        vm.prank(owner);
        farm.fund(FUND);
        vm.prank(alice);
        farm.stake(100e18);
        vm.startPrank(owner);
        vm.expectRevert(LPFarm.ProtectedToken.selector);
        farm.recover(address(LP), owner, 100e18);
        vm.expectRevert(LPFarm.ProtectedToken.selector);
        farm.recover(address(CAPS), owner, 1);
        vm.stopPrank();
    }

    function test_EmergencyWithdrawLive() public {
        vm.prank(owner);
        farm.fund(FUND);
        vm.prank(alice);
        farm.stake(100e18);
        skip(1 days);
        vm.prank(alice);
        farm.emergencyWithdraw();
        assertEq(LP.balanceOf(alice), 100e18);
        assertEq(CAPS.balanceOf(alice), 0);
    }

    function test_GasCosts() public {
        vm.prank(owner);
        farm.fund(FUND);
        vm.prank(alice);
        uint256 g = gasleft();
        farm.stake(100e18);
        emit log_named_uint("stake gas", g - gasleft());
        skip(1 days);
        vm.prank(alice);
        g = gasleft();
        farm.exit();
        emit log_named_uint("exit gas", g - gasleft());
    }
}
