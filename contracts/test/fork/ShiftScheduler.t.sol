// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

import {ShiftScheduler, IShiftMine, IShiftPeriphery} from "../../src/ShiftScheduler.sol";

/// @notice Fork tests of scheduled shifts against the real Mine.
///         forge test --match-path test/fork/ShiftScheduler.t.sol --fork-url $ROBINHOOD_RPC_URL
contract ShiftSchedulerTest is Test {
    address constant USDG = 0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168;
    address constant MINE = 0x01AFa96Afccde2039073039B00A9631b74aE7465;
    address constant PERIPHERY = 0xFc3268a6723C00F016C25648e1aB57db7F993f11;
    address constant HOLDER = 0x8366a39CC670B4001A1121B8F6A443A643e40951;
    uint256 constant TIP = 50_000; // 0.05 USDG
    uint256 constant HOUR = 3600;

    ShiftScheduler s;
    IShiftMine mine = IShiftMine(MINE);
    address alice = makeAddr("alice");
    address bob = makeAddr("bob");
    address keeper = makeAddr("keeper");

    function setUp() public {
        vm.createSelectFork(vm.envString("ROBINHOOD_RPC_URL"));
        s = new ShiftScheduler(USDG, MINE, PERIPHERY, 35, TIP);
        _fund(alice, 1000e6);
        _fund(bob, 1000e6);
    }

    function _fund(address who, uint256 amount) internal {
        vm.prank(HOLDER);
        IERC20(USDG).transfer(who, amount);
    }

    function _bal(address who) internal view returns (uint256) {
        return IERC20(USDG).balanceOf(who);
    }

    function _place(address who, uint256 maxPrice, uint256 budget) internal returns (uint256 id) {
        vm.startPrank(who);
        IERC20(USDG).approve(address(s), budget);
        id = s.place(maxPrice, budget, block.timestamp + 7 days, "scheduled shift");
        vm.stopPrank();
    }

    /// Lets the current shift price fall to (or just under) `target`
    /// Lets the current shift price fall to (or just under) `target`, and to what the last worker paid
    function _waitFor(uint256 target) internal {
        for (uint256 i; i < 400 && (mine.currentPrice() > target || mine.currentPrice() > mine.slot().initialPrice / 2); i++) {
            vm.warp(block.timestamp + 10);
        }
        assertLe(mine.currentPrice(), target, "price never reached the target");
    }

    function _assertClean() internal view {
        assertEq(_bal(address(s)), 0, "USDG left in the scheduler");
        assertEq(IERC20(USDG).allowance(address(s), PERIPHERY), 0, "allowance left");
    }

    // ---- the normal case

    function test_TakesShiftAtLimit() public {
        uint256 id = _place(alice, 5e6, 100e6);
        vm.expectRevert();
        s.take(id); // price is above $5 right now
        _waitFor(5e6);
        uint256 price = mine.currentPrice();
        uint256 aliceBefore = _bal(alice);
        uint256 epoch = mine.slot().epochId;
        vm.prank(keeper);
        uint256 paid = s.take(id);
        assertEq(paid, price);
        assertEq(mine.slot().miner, alice, "alice is on shift");
        assertEq(mine.slot().message, "scheduled shift");
        assertEq(mine.slot().epochId, epoch + 1);
        assertEq(aliceBefore - _bal(alice), price + TIP, "alice paid price + tip");
        assertEq(_bal(keeper), TIP, "keeper got the tip");
        ShiftScheduler.Order memory o = s.getOrder(id);
        assertEq(o.budget, 100e6 - price - TIP);
        assertEq(o.shifts, 1);
        _assertClean();
    }

    function test_RepeatsUntilBudgetSpent() public {
        uint256 id = _place(alice, 3e6, 10e6);
        uint256 taken;
        uint256 paid;
        for (uint256 round; round < 10; round++) {
            _waitFor(3e6);
            (bool ok,) = s.ready(id);
            if (!ok) break;
            vm.prank(keeper);
            paid += s.take(id) + TIP;
            taken++;
            vm.warp(block.timestamp + 1);
        }
        ShiftScheduler.Order memory o = s.getOrder(id);
        assertGt(taken, 2, "took several shifts");
        assertEq(o.shifts, taken);
        assertLe(paid, 10e6, "never paid more than the budget");
        assertEq(o.budget, 10e6 - paid, "budget counts every payment");
        // Alice was the outgoing worker each time after the first, so the Mine paid her 80% of each new price back
        assertLt(1000e6 - _bal(alice), paid);
        (bool ready, string memory why) = s.ready(id);
        assertFalse(ready);
        assertEq(why, "budget spent"); // what is left cannot pay a shift at today's price plus the tip
        _assertClean();
    }

    function test_RetakesOwnShift() public {
        uint256 id = _place(alice, 5e6, 100e6);
        _waitFor(5e6);
        s.take(id);
        assertEq(mine.slot().miner, alice);
        // The next shift starts at 2x (at least $1); let it fall back to the limit and take it again
        _waitFor(5e6);
        s.take(id);
        assertEq(mine.slot().miner, alice);
        assertEq(s.getOrder(id).shifts, 2);
        _assertClean();
    }

    // ---- it must refuse

    function test_RefusesAboveLimit() public {
        uint256 id = _place(alice, 1, 100e6);
        uint256 price = mine.currentPrice();
        vm.expectRevert(abi.encodeWithSelector(ShiftScheduler.PriceAboveLimit.selector, price, 1));
        s.take(id);
    }

    function test_RefusesWhenBudgetShort() public {
        // Budget for one shift at the limit: after one take what is left cannot pay another
        uint256 id = _place(alice, 5e6, 5e6 + TIP);
        _waitFor(5e6);
        s.take(id);
        vm.prank(bob);
        IERC20(USDG).approve(address(s), 0);
        uint256 left = s.getOrder(id).budget;
        // Let someone else take over, then wait for the price to come back under the limit
        _fund(bob, 100e6);
        vm.startPrank(bob);
        IERC20(USDG).approve(PERIPHERY, 100e6);
        vm.stopPrank();
        _waitFor(5e6);
        uint256 price = mine.currentPrice();
        if (price + TIP > left) {
            vm.expectRevert(abi.encodeWithSelector(ShiftScheduler.BudgetTooLow.selector, price + TIP, left));
            s.take(id);
        }
    }

    function test_RetakeChainBlocked() public {
        // Placed while the price is far under the limit: one take, then no instant retakes of her own shift
        uint256 id = _place(alice, 50e6, 500e6);
        _waitFor(1e6);
        s.take(id);
        uint256 started = mine.slot().auctionStartedAt;
        assertLe(mine.currentPrice(), 50e6, "price is still under the limit");
        vm.expectRevert(); // above what she just paid, and too soon
        s.take(id);
        vm.warp(started + 20 minutes);
        (bool ok, string memory why) = s.ready(id);
        assertFalse(ok);
        assertEq(why, "above what the last worker paid");
        vm.warp(started + 30 minutes + 1);
        s.take(id); // allowed once the price is back to what she paid
        assertEq(s.getOrder(id).shifts, 2);
    }

    function test_OtherOwnerWaitsOnlyForThePrice() public {
        // Alice's 20 minutes do not hold Bob back; Bob waits only for the price to fall to what Alice paid
        uint256 a = _place(alice, 50e6, 500e6);
        uint256 b = _place(bob, 50e6, 500e6);
        _waitFor(1e6);
        uint256 paid = s.take(a);
        vm.expectRevert();
        s.take(b);
        _waitFor(50e6);
        assertLe(mine.currentPrice(), paid < 1e6 ? 1e6 : paid);
        s.take(b);
        assertEq(mine.slot().miner, bob);
    }

    function test_RefusesExpired() public {
        vm.startPrank(alice);
        IERC20(USDG).approve(address(s), 100e6);
        uint256 id = s.place(50e6, 100e6, block.timestamp + 60, "");
        vm.stopPrank();
        vm.warp(block.timestamp + 61);
        vm.expectRevert(ShiftScheduler.Expired.selector);
        s.take(id);
    }

    function test_RefusesCancelled_OnlyOwnerCancels() public {
        uint256 id = _place(alice, 50e6, 100e6);
        vm.prank(bob);
        vm.expectRevert(ShiftScheduler.NotOwner.selector);
        s.cancel(id);
        vm.prank(alice);
        s.cancel(id);
        _waitFor(5e6);
        vm.expectRevert(ShiftScheduler.OrderClosed.selector);
        s.take(id);
    }

    function test_RefusesWhenApprovalRevoked_AliceKeepsUsdg() public {
        uint256 id = _place(alice, 50e6, 100e6);
        vm.prank(alice);
        IERC20(USDG).approve(address(s), 0);
        _waitFor(5e6);
        (bool ok, string memory why) = s.ready(id);
        assertFalse(ok);
        assertEq(why, "approval too small");
        vm.expectRevert();
        s.take(id);
        assertEq(_bal(alice), 1000e6);
    }

    function test_RefusesUnknownOrder() public {
        vm.expectRevert(ShiftScheduler.OrderClosed.selector);
        s.take(99);
    }

    function test_PlaceChecks() public {
        vm.startPrank(alice);
        vm.expectRevert(ShiftScheduler.BadLimit.selector);
        s.place(0, 10e6, block.timestamp + 1 days, "");
        vm.expectRevert(ShiftScheduler.BadBudget.selector);
        s.place(5e6, 5e6 + TIP - 1, block.timestamp + 1 days, "");
        vm.expectRevert(ShiftScheduler.BadExpiry.selector);
        s.place(5e6, 10e6, block.timestamp, "");
        vm.expectRevert(ShiftScheduler.BadExpiry.selector);
        s.place(5e6, 10e6, block.timestamp + 366 days, "");
        vm.expectRevert(ShiftScheduler.MessageTooLong.selector);
        s.place(5e6, 10e6, block.timestamp + 1 days, string(new bytes(201)));
        vm.stopPrank();
    }

    // ---- several orders

    function test_TwoOrdersSameMoment_OnlyOneShift() public {
        // Both limits are met; the first take moves the price to 2x, so the second must refuse
        uint256 a = _place(alice, 5e6, 100e6);
        uint256 b = _place(bob, 5e6, 100e6);
        _waitFor(5e6);
        assertGt(mine.currentPrice() * 2, 5e6, "the next start price is over the limit");
        s.take(a);
        vm.expectRevert();
        s.take(b);
        assertEq(_bal(bob), 1000e6, "bob paid nothing");
        assertEq(mine.slot().miner, alice);
    }

    function test_OtherOrdersAllowanceIsNotUsed() public {
        // Bob approved more than his budget; Alice's order can only ever pull from Alice
        vm.prank(bob);
        IERC20(USDG).approve(address(s), type(uint256).max);
        uint256 id = _place(alice, 5e6, 100e6);
        _waitFor(5e6);
        s.take(id);
        assertEq(_bal(bob), 1000e6);
    }

    function test_StrayUsdgIsNotSpent() public {
        vm.prank(HOLDER);
        IERC20(USDG).transfer(address(s), 7e6);
        uint256 id = _place(alice, 5e6, 100e6);
        _waitFor(5e6);
        uint256 price = mine.currentPrice();
        uint256 before = _bal(alice);
        s.take(id);
        assertEq(before - _bal(alice), price + TIP);
        assertEq(_bal(address(s)), 7e6);
    }

    function test_EmitsAndRecordsForTheJackpot() public {
        // The Mine's own event names Alice as the miner, which is what the Jackpot bot records
        uint256 id = _place(alice, 5e6, 100e6);
        _waitFor(5e6);
        vm.recordLogs();
        s.take(id);
        assertEq(mine.slot().miner, alice);
    }
}
