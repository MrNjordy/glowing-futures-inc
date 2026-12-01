// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

import {DevVesting} from "../../src/DevVesting.sol";

/// @notice Fork tests of the dev vesting with the real CAPS token.
///         forge test --match-path test/fork/DevVesting.t.sol --fork-url $ROBINHOOD_RPC_URL
contract DevVestingTest is Test {
    IERC20 constant CAPS = IERC20(0xA8614a2307c7Abb82Db0AB5193391deD5Beb6eF9);
    uint256 constant AMOUNT = 12_000_000e18;

    DevVesting vest;
    address dev = makeAddr("dev");
    address anyone = makeAddr("anyone");
    uint256 t0;

    function setUp() public {
        vm.createSelectFork(vm.envString("ROBINHOOD_RPC_URL"));
        t0 = block.timestamp;
        vest = new DevVesting(dev);
        deal(address(CAPS), address(vest), AMOUNT, true);
    }

    function _release() internal {
        vm.prank(anyone); // anyone may trigger it; it always pays the beneficiary
        vest.release(address(CAPS));
    }

    function test_Schedule() public {
        assertEq(vest.start(), t0 + 182 days);
        assertEq(vest.duration(), 365 days);
        assertEq(vest.end(), t0 + 182 days + 365 days);
        assertEq(vest.owner(), dev);
    }

    function test_NothingDuringTheLock() public {
        vm.warp(t0 + 182 days - 1);
        assertEq(vest.releasable(address(CAPS)), 0);
        _release();
        assertEq(CAPS.balanceOf(dev), 0);
        vm.warp(t0 + 182 days);
        assertEq(vest.releasable(address(CAPS)), 0, "nothing at the very start of vesting either");
    }

    function test_LinearOver12Months() public {
        vm.warp(t0 + 182 days + 365 days / 4);
        _release();
        assertApproxEqAbs(CAPS.balanceOf(dev), AMOUNT / 4, 1e18);
        vm.warp(t0 + 182 days + 365 days / 2);
        _release();
        assertApproxEqAbs(CAPS.balanceOf(dev), AMOUNT / 2, 1e18);
        vm.warp(t0 + 182 days + 365 days);
        _release();
        assertEq(CAPS.balanceOf(dev), AMOUNT);
        assertEq(CAPS.balanceOf(address(vest)), 0);
        vm.warp(t0 + 1000 days);
        _release();
        assertEq(CAPS.balanceOf(dev), AMOUNT, "nothing extra later");
    }

    function test_LaterDepositsFollowTheSameSchedule() public {
        vm.warp(t0 + 182 days + 365 days / 2);
        deal(address(CAPS), address(vest), AMOUNT * 2, true); // doubled half way through
        _release();
        assertApproxEqAbs(CAPS.balanceOf(dev), AMOUNT, 1e18, "half of the new total");
    }

    function test_NewWalletTwoSteps_NoRenounce() public {
        address hardware = makeAddr("hardware");
        vm.prank(anyone);
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, anyone));
        vest.transferOwnership(anyone);
        vm.prank(dev);
        vest.transferOwnership(hardware);
        assertEq(vest.owner(), dev, "nothing changes until accepted");
        vm.prank(hardware);
        vest.acceptOwnership();
        vm.warp(t0 + 182 days + 365 days);
        _release();
        assertEq(CAPS.balanceOf(hardware), AMOUNT, "pays the new wallet");
        vm.prank(hardware);
        vm.expectRevert(DevVesting.CannotRenounce.selector);
        vest.renounceOwnership();
    }

    function test_NoWayToTakeUnvested() public {
        // Owner has no function to pull tokens; transferring ownership does not release anything early
        vm.warp(t0 + 100 days);
        vm.prank(dev);
        vest.transferOwnership(anyone);
        vm.prank(anyone);
        vest.acceptOwnership();
        _release();
        assertEq(CAPS.balanceOf(anyone) + CAPS.balanceOf(dev), 0);
        assertEq(CAPS.balanceOf(address(vest)), AMOUNT);
    }
}
