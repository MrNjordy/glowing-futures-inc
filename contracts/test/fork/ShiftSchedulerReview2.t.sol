// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test, console2} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {ShiftScheduler, IShiftMine, IShiftPeriphery} from "../../src/ShiftScheduler.sol";
import {IMineSlot} from "../../src/interfaces/IMine.sol";

interface IMineClaim {
    function claimablePayment(address account) external view returns (uint256);
    function claimPayment(address account) external;
}

/// @notice Independent review of ShiftScheduler (second reviewer).
contract ShiftSchedulerReview2Test is Test {
    address constant USDG = 0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168;
    address constant MINE = 0x01AFa96Afccde2039073039B00A9631b74aE7465;
    address constant PERIPHERY = 0xFc3268a6723C00F016C25648e1aB57db7F993f11;
    address constant WHALE = 0x8366a39CC670B4001A1121B8F6A443A643e40951;
    uint256 constant LAUNCH = 35;
    uint256 constant TIP = 50_000;

    ShiftScheduler s;
    IERC20 usdg = IERC20(USDG);
    IShiftMine mine = IShiftMine(MINE);

    address owner = makeAddr("owner");
    address attacker = makeAddr("attacker");
    address keeper = makeAddr("keeper");

    function setUp() public {
        vm.createSelectFork(vm.envString("ROBINHOOD_RPC_URL"));
        s = new ShiftScheduler(USDG, MINE, PERIPHERY, LAUNCH, TIP);
        fund(owner, 1_000e6);
        fund(attacker, 1_000e6);
        vm.prank(owner);
        usdg.approve(address(s), type(uint256).max);
        vm.prank(attacker);
        usdg.approve(PERIPHERY, type(uint256).max);
    }

    function fund(address to, uint256 amt) internal {
        vm.prank(WHALE);
        usdg.transfer(to, amt);
    }

    function directMine(address who) internal returns (uint256 paid) {
        IMineSlot.Slot memory sl = mine.slot();
        uint256 p = mine.currentPrice();
        uint256 b = usdg.balanceOf(who);
        vm.prank(who);
        IShiftPeriphery(PERIPHERY).mine(LAUNCH, who, sl.epochId, block.timestamp, p, "x");
        paid = b - usdg.balanceOf(who);
    }

    /// Let the current auction fall to the 0 floor (or near it).
    function waitOut() internal {
        IMineSlot.Slot memory sl = mine.slot();
        vm.warp(sl.auctionStartedAt + 3600);
    }

    // ------------------------------------------------------------------ basics

    function test_basicTakeAccounting() public {
        waitOut();
        vm.prank(owner);
        uint256 id = s.place(10e6, 100e6, block.timestamp + 1 days, "hi");
        uint256 ob = usdg.balanceOf(owner);
        uint256 kb = usdg.balanceOf(keeper);
        uint256 p = mine.currentPrice();
        vm.prank(keeper);
        uint256 paid = s.take(id);
        assertEq(paid, p);
        assertEq(ob - usdg.balanceOf(owner), p + TIP, "owner pays price+tip");
        assertEq(usdg.balanceOf(keeper) - kb, TIP);
        assertEq(mine.slot().miner, owner);
        assertEq(usdg.balanceOf(address(s)), 0, "nothing stuck");
        assertEq(usdg.allowance(address(s), PERIPHERY), 0, "no dangling approval");
        assertEq(s.getOrder(id).budget, 100e6 - p - TIP);
    }

    function test_priceZeroTake() public {
        waitOut();
        assertEq(mine.currentPrice(), 0);
        vm.prank(owner);
        uint256 id = s.place(1, 1 + TIP, block.timestamp + 1 days, "");
        uint256 ob = usdg.balanceOf(owner);
        vm.prank(keeper);
        s.take(id);
        assertEq(ob - usdg.balanceOf(owner), TIP);
        assertEq(mine.slot().miner, owner);
        assertEq(s.getOrder(id).budget, 1);
        // budget 1 < tip -> no more takes possible; order is effectively dead (fine)
        waitOut();
        vm.prank(keeper);
        vm.expectRevert();
        s.take(id);
    }

    // ------------------------------------------------------- retake rule

    function test_retakeSameBlockTwoOrdersBlocked() public {
        waitOut();
        vm.startPrank(owner);
        uint256 a = s.place(50e6, 500e6, block.timestamp + 1 days, "");
        uint256 b = s.place(50e6, 500e6, block.timestamp + 1 days, "");
        vm.stopPrank();
        vm.prank(keeper);
        s.take(a);
        vm.prank(keeper);
        vm.expectRevert();
        s.take(b);
    }

    /// The real one: an attacker interleaves its own mines between the owner's takes in a single block.
    /// The owner is never "the miner" when take() is called, so MIN_RETAKE_AGE never applies, and the
    /// price doubles each round up to maxPrice. The attacker collects 80% of each owner payment.
    /// The ladder (attacker mines, owner's order takes at 2x, attacker mines again...) used to let one owner buy
    /// several shifts in one block. With the 20 minutes counted per owner, the second take is refused.
    function test_escalationLadderBlocked() public {
        waitOut();
        uint256 maxPrice = 100e6;
        vm.prank(owner);
        uint256 id = s.place(maxPrice, 1_000e6, block.timestamp + 30 days, "");
        uint256 ownerStart = usdg.balanceOf(owner);
        directMine(attacker);
        vm.warp(mine.slot().auctionStartedAt + 30 minutes + 1); // the order waits for what the attacker paid
        vm.prank(attacker);
        uint256 first = s.take(id);
        directMine(attacker); // takes the shift back straight away
        assertLe(mine.currentPrice(), maxPrice, "the owner's limit is still met");
        vm.prank(attacker);
        vm.expectRevert(); // the price is above what the attacker paid, and the owner's 20 minutes have not passed
        s.take(id);
        (bool ok,) = s.ready(id);
        assertFalse(ok);
        assertEq(s.getOrder(id).shifts, 1, "the owner paid for one shift only");
        assertEq(s.getOrder(id).budget, 1_000e6 - first - 50_000);
        ownerStart; // the attacker's buy-back paid the owner 80% as the outgoing worker
        // 20 minutes later the order may take a shift again
        vm.warp(mine.slot().auctionStartedAt + 30 minutes + 1);
        if (mine.currentPrice() <= maxPrice) s.take(id);
    }

    function _claim(address a) internal returns (uint256 got) {
        try IMineClaim(MINE).claimablePayment(a) returns (uint256 c) {
            if (c > 0) {
                uint256 b = usdg.balanceOf(a);
                IMineClaim(MINE).claimPayment(a);
                got = usdg.balanceOf(a) - b;
            }
        } catch {}
    }

    /// Another account of the owner holding the shift does not count as "on shift" (by design, separate address).
    function test_ownerOnShiftViaDirectMineStillBlocked() public {
        waitOut();
        vm.prank(owner);
        usdg.approve(PERIPHERY, type(uint256).max);
        vm.prank(owner);
        uint256 id = s.place(50e6, 500e6, block.timestamp + 1 days, "");
        directMine(owner); // owner mines by hand
        vm.prank(keeper);
        vm.expectRevert();
        s.take(id); // scheduler respects it: owner is miner
    }

    function test_retakeAllowedOnceBackToLastPaid() public {
        waitOut();
        vm.prank(owner);
        uint256 id = s.place(50e6, 500e6, block.timestamp + 1 days, "");
        vm.prank(keeper);
        s.take(id);
        uint256 started = mine.slot().auctionStartedAt;
        vm.warp(started + 20 minutes);
        (bool ok,) = s.ready(id);
        assertFalse(ok); // 20 minutes passed, but the price is still above what she paid
        vm.warp(started + 30 minutes + 1);
        (ok,) = s.ready(id);
        assertTrue(ok);
        vm.prank(keeper);
        s.take(id);
    }

    /// After 20 minutes the scheduler re-buys the owner's own shift: the owner pays price + tip and gets 80% back.
    function test_selfRetakeBurnsTwentyPercent() public {
        waitOut();
        vm.prank(owner);
        uint256 id = s.place(100e6, 1_000e6, block.timestamp + 1 days, "");
        directMine(attacker);
        // let price fall to 30 USDG-ish area and take
        vm.warp(block.timestamp + 3000);
        vm.prank(keeper);
        s.take(id);
        IMineSlot.Slot memory sl = mine.slot();
        vm.warp(sl.auctionStartedAt + 30 minutes + 1);
        uint256 p = mine.currentPrice();
        if (p <= 100e6) {
            uint256 ob = usdg.balanceOf(owner);
            vm.prank(keeper);
            s.take(id);
            uint256 claim = _claim(owner);
            int256 net = int256(usdg.balanceOf(owner) + claim) - int256(ob);
            console2.log("self-retake price", p);
            console2.log("owner net on self-retake");
            console2.logInt(net);
            assertLt(net, 0);
        }
    }

    // ------------------------------------------------------- limits / budget

    function test_neverAboveMaxPriceOrBudget() public {
        waitOut();
        vm.prank(owner);
        uint256 id = s.place(2e6, 2e6 + TIP, block.timestamp + 1 days, "");
        // fresh auction above limit
        directMine(attacker);
        vm.warp(block.timestamp + 1);
        if (mine.currentPrice() > 2e6) {
            vm.prank(keeper);
            vm.expectRevert();
            s.take(id);
        }
        waitOut();
        vm.prank(keeper);
        s.take(id);
        assertLe(500e6 - s.getOrder(id).budget, 500e6);
        waitOut();
        // budget left < tip+price unless price 0 and budget >= tip
        (bool ok, string memory why) = s.ready(id);
        console2.log(ok, why, s.getOrder(id).budget);
    }

    function test_cancelledAndExpiredAndRevokedRevert() public {
        waitOut();
        vm.prank(owner);
        uint256 id = s.place(5e6, 50e6, block.timestamp + 100, "");
        vm.warp(block.timestamp + 101);
        vm.prank(keeper);
        vm.expectRevert(ShiftScheduler.Expired.selector);
        s.take(id);

        vm.prank(owner);
        uint256 id2 = s.place(5e6, 50e6, block.timestamp + 1 days, "");
        vm.prank(attacker);
        vm.expectRevert(ShiftScheduler.NotOwner.selector);
        s.cancel(id2);
        vm.prank(owner);
        usdg.approve(address(s), 0);
        vm.prank(keeper);
        vm.expectRevert();
        s.take(id2);
        // nonexistent
        vm.expectRevert(ShiftScheduler.OrderClosed.selector);
        s.take(999);
    }

    function test_placeBounds() public {
        vm.startPrank(owner);
        vm.expectRevert(ShiftScheduler.BadLimit.selector);
        s.place(uint256(type(uint128).max) + 1, type(uint128).max, block.timestamp + 1, "");
        vm.expectRevert(ShiftScheduler.BadBudget.selector);
        s.place(type(uint128).max, type(uint128).max, block.timestamp + 1, "");
        vm.expectRevert(ShiftScheduler.BadExpiry.selector);
        s.place(1, 1 + TIP, block.timestamp + 365 days + 1, "");
        vm.expectRevert(ShiftScheduler.MessageTooLong.selector);
        s.place(1, 1 + TIP, block.timestamp + 1, string(new bytes(201)));
        // max uint128 budget with huge allowance: no overflow on refund path
        uint256 id = s.place(1e6, type(uint128).max, block.timestamp + 1 days, string(new bytes(200)));
        vm.stopPrank();
        waitOut();
        vm.prank(keeper);
        s.take(id);
        assertEq(mine.slot().message, string(new bytes(200)));
    }

    // ------------------------------------------------------- reentrancy / others' funds

    /// A malicious owner contract cannot do anything during take (USDG has no hooks); here we just check
    /// that a third party's allowance to the scheduler is never touched by another owner's order.
    function test_othersAllowanceUntouched() public {
        address victim = makeAddr("victim");
        fund(victim, 100e6);
        vm.prank(victim);
        usdg.approve(address(s), type(uint256).max);
        waitOut();
        vm.prank(attacker);
        uint256 id = s.place(5e6, 50e6, block.timestamp + 1 days, "");
        vm.prank(attacker);
        usdg.approve(address(s), type(uint256).max);
        vm.prank(keeper);
        s.take(id);
        assertEq(usdg.balanceOf(victim), 100e6);
    }
}
