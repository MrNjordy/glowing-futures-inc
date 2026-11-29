// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test, console2} from "forge-std/Test.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

import {EmployeePension} from "../src/EmployeePension.sol";
import {FeeSplitter} from "../src/FeeSplitter.sol";
import {JackpotHarness, MockERC20, MockMine} from "./utils/Mocks.sol";

contract FeeSplitterTest is Test {
    uint256 internal constant USDG = 1e6;

    MockERC20 internal caps;
    MockERC20 internal usdg;
    MockMine internal mine;
    FeeSplitter internal splitter;
    EmployeePension internal pension;
    JackpotHarness internal jackpot;

    address internal owner = makeAddr("owner");
    address internal staker = makeAddr("staker");

    function setUp() public {
        vm.warp(1_800_000_000);
        caps = new MockERC20("CAPS", 18);
        usdg = new MockERC20("USDG", 6);
        mine = new MockMine(usdg);

        splitter = new FeeSplitter(address(mine), address(usdg), owner);
        pension = new EmployeePension(address(caps), address(usdg), address(splitter));
        jackpot = new JackpotHarness(address(mine), address(usdg), owner);
        vm.prank(owner);
        splitter.connect(address(pension), address(jackpot));

        caps.mint(staker, 1000e18);
        vm.startPrank(staker);
        caps.approve(address(pension), type(uint256).max);
        pension.stake(1000e18);
        vm.stopPrank();
    }

    function _setShare(uint256 bps) internal {
        vm.prank(owner);
        splitter.setJackpotShare(bps);
    }

    function test_SplitsHalfAndHalf() public {
        mine.credit(address(splitter), 20 * USDG);
        assertEq(splitter.claimablePayment(address(pension)), 10 * USDG);

        pension.harvest();
        assertEq(usdg.balanceOf(address(jackpot)), 10 * USDG);
        assertApproxEqAbs(pension.rewardForDuration(), 10 * USDG, 1);

        vm.warp(block.timestamp + 7 days);
        vm.prank(staker);
        pension.getReward();
        assertApproxEqAbs(usdg.balanceOf(staker), 10 * USDG, 2);
    }

    function test_ZeroShareSendsEverythingToThePension() public {
        _setShare(0);
        mine.credit(address(splitter), 20 * USDG);
        splitter.distribute();
        assertEq(usdg.balanceOf(address(jackpot)), 0);
        assertEq(usdg.balanceOf(address(pension)), 20 * USDG);

        _setShare(5000);
        mine.credit(address(splitter), 2 * USDG);
        splitter.distribute();
        assertEq(usdg.balanceOf(address(jackpot)), 1 * USDG);
    }

    function test_ShareChangeAppliesOnlyToNewFees() public {
        mine.credit(address(splitter), 100 * USDG);
        _setShare(0);
        assertEq(usdg.balanceOf(address(jackpot)), 50 * USDG, "earlier fees split at the old share");

        mine.credit(address(splitter), 100 * USDG);
        splitter.distribute();
        assertEq(usdg.balanceOf(address(jackpot)), 50 * USDG);
        assertEq(usdg.balanceOf(address(pension)), 150 * USDG);
    }

    function test_PotIsStillWonAfterTheShareIsCut() public {
        mine.credit(address(splitter), 100 * USDG);
        splitter.distribute();
        _setShare(0);

        mine.setShift(1, block.timestamp, staker);
        jackpot.record();
        vm.warp(block.timestamp + 2 minutes);
        jackpot.settle(jackpot.beaconFor(1, true, 0));

        assertEq(usdg.balanceOf(staker), 50 * USDG);
        assertEq(jackpot.pot(), 0);
    }

    function test_PensionIsPaidWhenTheJackpotCannotReceive() public {
        mine.credit(address(splitter), 10 * USDG);
        usdg.setBlocked(address(jackpot), true);

        pension.harvest();
        assertEq(usdg.balanceOf(address(pension)), 5 * USDG);
        assertEq(splitter.jackpotOwed(), 5 * USDG);

        usdg.setBlocked(address(jackpot), false);
        mine.credit(address(splitter), 2 * USDG);
        splitter.distribute();
        assertEq(usdg.balanceOf(address(jackpot)), 6 * USDG);
        assertEq(usdg.balanceOf(address(pension)), 6 * USDG);
        assertEq(splitter.jackpotOwed(), 0);
    }

    function test_PausedUsdgDoesNotBreakTheHarvest() public {
        mine.credit(address(splitter), 10 * USDG);
        usdg.setPaused(true);
        pension.harvest();

        usdg.setPaused(false);
        uint256 gasBefore = gasleft();
        pension.harvest();
        console2.log("pension harvest through the splitter", gasBefore - gasleft());

        assertEq(usdg.balanceOf(address(pension)), 5 * USDG);
        assertEq(usdg.balanceOf(address(jackpot)), 5 * USDG);
    }

    function test_FailingMineIsSkipped() public {
        mine.credit(address(splitter), 10 * USDG);
        mine.setMode(MockMine.Mode.ClaimReverts);
        splitter.distribute();
        assertEq(usdg.balanceOf(address(pension)), 0);

        mine.setMode(MockMine.Mode.Normal);
        splitter.distribute();
        assertEq(usdg.balanceOf(address(pension)), 5 * USDG);
    }

    function test_OwnerLimits() public {
        vm.prank(owner);
        vm.expectRevert(FeeSplitter.ShareTooHigh.selector);
        splitter.setJackpotShare(5001);

        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, address(this)));
        splitter.setJackpotShare(0);

        vm.prank(owner);
        vm.expectRevert(FeeSplitter.AlreadyConnected.selector);
        splitter.connect(address(1), address(2));

        vm.prank(owner);
        vm.expectRevert(FeeSplitter.RenounceDisabled.selector);
        splitter.renounceOwnership();

        vm.expectRevert(FeeSplitter.NotPension.selector);
        splitter.claimPayment(address(this));
        assertEq(splitter.claimablePayment(address(this)), 0);
    }

    function test_UnconnectedSplitterDoesNothing() public {
        FeeSplitter unconnected = new FeeSplitter(address(mine), address(usdg), owner);
        vm.expectRevert(FeeSplitter.NotConnected.selector);
        unconnected.distribute();
        assertEq(unconnected.claimablePayment(address(0)), 0);
    }

    function testFuzz_SplitIsExact(uint64 amount, uint16 bps) public {
        uint256 fees = bound(amount, 1, 1e15);
        uint256 share = bound(bps, 0, 5000);
        _setShare(share);

        mine.credit(address(splitter), fees);
        splitter.distribute();

        assertEq(usdg.balanceOf(address(jackpot)) + usdg.balanceOf(address(pension)), fees);
        assertEq(usdg.balanceOf(address(jackpot)), (fees * share) / 10_000);
        assertEq(usdg.balanceOf(address(splitter)), 0);
    }
}
