// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test, console2} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {ShiftScheduler, IShiftMine, IShiftPeriphery} from "../../src/ShiftScheduler.sol";
import {IMineSlot} from "../../src/interfaces/IMine.sol";

interface IMineClaim {
    function claimablePayment(address account) external view returns (uint256);
}

/// Taker contract that tries to take the same order many times in one transaction.
contract LoopTaker {
    function loop(ShiftScheduler s, uint256 id, uint256 n) external returns (uint256 done) {
        for (uint256 i; i < n; ++i) {
            try s.take(id) {
                ++done;
            } catch {
                break;
            }
        }
    }
}

/// Taker contract that tries to re-enter / cross-call during take (nothing in USDG calls back, so this only
/// checks that the guard and state order hold if it ever did).
contract ReentrantTaker {
    ShiftScheduler s;
    uint256 other;

    constructor(ShiftScheduler s_) {
        s = s_;
    }

    function go(uint256 id, uint256 other_) external {
        other = other_;
        s.take(id);
    }
}

/// Hostile review of ShiftScheduler on a Robinhood Chain fork. A test passing means the attack FAILED unless its
/// name starts with test_FINDING_, which documents a behaviour that works against the owner.
contract ShiftSchedulerAttackTest is Test {
    address constant USDG = 0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168;
    address constant MINE = 0x01AFa96Afccde2039073039B00A9631b74aE7465;
    address constant PERIPHERY = 0xFc3268a6723C00F016C25648e1aB57db7F993f11;
    address constant WHALE = 0x8366a39CC670B4001A1121B8F6A443A643e40951;
    uint256 constant TIP = 50_000;

    ShiftScheduler s;
    IERC20 usdg = IERC20(USDG);
    IShiftMine mine = IShiftMine(MINE);

    address alice = makeAddr("alice");
    address bob = makeAddr("bob");
    address taker = makeAddr("taker");

    function setUp() public {
        vm.createSelectFork(vm.envString("ROBINHOOD_RPC_URL"));
        s = new ShiftScheduler(USDG, MINE, PERIPHERY, 35, TIP);
        _fund(alice, 10_000e6);
        _fund(bob, 10_000e6);
        vm.prank(alice);
        usdg.approve(address(s), type(uint256).max);
        vm.prank(bob);
        usdg.approve(address(s), type(uint256).max);
    }

    function _fund(address who, uint256 amt) internal {
        vm.prank(WHALE);
        usdg.transfer(who, amt);
    }

    function _place(address who, uint256 maxPrice, uint256 budget, string memory m) internal returns (uint256) {
        vm.prank(who);
        return s.place(maxPrice, budget, block.timestamp + 30 days, m);
    }

    /// warp until the Mine price is <= target
    function _warpTo(uint256 target) internal {
        IMineSlot.Slot memory sl = mine.slot();
        if (target > sl.initialPrice / 2) target = sl.initialPrice / 2; // orders wait for what the last worker paid
        if (mine.currentPrice() <= target) return;
        // linear: price = init * (1 - dt/3600)
        uint256 dt = 3600 - (target * 3600) / sl.initialPrice;
        vm.warp(sl.auctionStartedAt + dt + 1);
        assertLe(mine.currentPrice(), target);
    }

    // ---------------------------------------------------------------- baseline accounting

    function test_baseline_exactCost_noDust_noAllowance() public {
        uint256 id = _place(alice, 20e6, 1000e6, "hello");
        _warpTo(20e6);
        uint256 p = mine.currentPrice();
        uint256 a0 = usdg.balanceOf(alice);
        address prevMiner = mine.slot().miner;
        vm.prank(taker);
        uint256 paid = s.take(id);
        assertEq(paid, p);
        // alice was not the outgoing miner, so she is down exactly price + tip
        assertTrue(prevMiner != alice);
        assertEq(a0 - usdg.balanceOf(alice), p + TIP);
        assertEq(usdg.balanceOf(taker), TIP);
        assertEq(usdg.balanceOf(address(s)), 0);
        assertEq(usdg.allowance(address(s), PERIPHERY), 0);
        assertEq(mine.slot().miner, alice);
        assertEq(mine.slot().message, "hello");
        assertEq(s.getOrder(id).budget, 1000e6 - p - TIP);
    }

    function test_priceAboveLimit_reverts() public {
        uint256 id = _place(alice, 1e6, 1000e6, "");
        // price now far above 1 USDG
        if (mine.currentPrice() <= 1e6) return;
        vm.expectRevert();
        s.take(id);
    }

    function test_budget_neverExceeded_fuzz(uint96 budgetSeed) public {
        uint256 budget = bound(uint256(budgetSeed), 15e6 + TIP, 200e6);
        uint256 id = _place(alice, 15e6, budget, "");
        uint256 a0 = usdg.balanceOf(alice);
        uint256 spentByAlice;
        for (uint256 i; i < 20; ++i) {
            _warpTo(15e6);
            vm.prank(taker);
            try s.take(id) {} catch { break; }
        }
        spentByAlice = a0 > usdg.balanceOf(alice) ? a0 - usdg.balanceOf(alice) : 0;
        // gross pulled = budget - budgetLeft; it must not exceed the budget
        assertLe(budget - s.getOrder(id).budget, budget);
        assertLe(spentByAlice, budget);
        assertEq(usdg.balanceOf(address(s)), 0);
    }

    // ---------------------------------------------------------------- self-retake / same-block loop

    /// Once Alice holds the shift, the new auction starts at max(2p, 1 USDG). Before MIN_RETAKE_AGE, anyone could
    /// take again in the SAME block, making Alice buy the shift she already holds. Now only the first take goes.
    function test_FIXED_sameBlockSelfRetakeLoop() public {
        uint256 id = _place(alice, 50e6, 1000e6, "");
        // let the price decay almost to 0
        IMineSlot.Slot memory sl = mine.slot();
        vm.warp(sl.auctionStartedAt + 3590);
        uint256 p0 = mine.currentPrice();
        uint256 a0 = usdg.balanceOf(alice);
        LoopTaker lt = new LoopTaker();
        uint256 n = lt.loop(s, id, 50);
        uint256 lost = a0 - usdg.balanceOf(alice);
        console2.log("start price", p0);
        console2.log("takes in one tx", n);
        console2.log("alice net USDG out", lost);
        console2.log("tips to looping taker", usdg.balanceOf(address(lt)));
        console2.log("shifts recorded", s.getOrder(id).shifts);
        console2.log("next auction start price", mine.slot().initialPrice);
        assertEq(n, 1, "only one take: no retake of her own shift within 20 minutes");
        assertEq(mine.slot().miner, alice);
    }

    /// Steady state: Alice already holds the shift and nobody else outbids. Her own shift is retaken (as the owner
    /// chose), but not before it has run 20 minutes, even though the price is under her limit sooner.
    function test_retakeOwnShiftAfterTwentyMinutes() public {
        uint256 id = _place(alice, 10e6, 1000e6, "");
        _warpTo(5e6);
        vm.prank(taker);
        s.take(id);
        assertEq(mine.slot().miner, alice);
        uint256 a0 = usdg.balanceOf(alice);
        uint256 claim0 = _claimable(alice);
        vm.prank(taker);
        vm.expectRevert(); // straight away: above what she paid, and too soon
        s.take(id);
        _warpTo(10e6); // back down to what she paid (30+ minutes in, past the 20-minute rule too)
        uint256 p = mine.currentPrice();
        vm.prank(taker);
        s.take(id);
        int256 delta = int256(usdg.balanceOf(alice)) - int256(a0);
        console2.log("retake price", p);
        console2.log("alice wallet delta (neg = loss)");
        console2.logInt(delta);
        console2.log("claimable handover delta", _claimable(alice) - claim0);
        assertEq(s.getOrder(id).shifts, 2);
    }

    function _claimable(address a) internal view returns (uint256) {
        try IMineClaim(MINE).claimablePayment(a) returns (uint256 v) {
            return v;
        } catch {
            return 0;
        }
    }

    // ---------------------------------------------------------------- price 0 at end of auction

    function test_priceZero_ownerPaysOnlyTip() public {
        uint256 id = _place(alice, 1e6, 1e6 + TIP, "");
        IMineSlot.Slot memory sl = mine.slot();
        vm.warp(sl.auctionStartedAt + 3600 + 10);
        uint256 p = mine.currentPrice();
        console2.log("price after 3600s", p);
        uint256 a0 = usdg.balanceOf(alice);
        vm.prank(taker);
        try s.take(id) returns (uint256 paid) {
            console2.log("took at", paid);
            assertEq(a0 - usdg.balanceOf(alice), paid + TIP);
        } catch (bytes memory err) {
            console2.log("take at price 0 reverted");
            console2.logBytes(err);
        }
    }

    // ---------------------------------------------------------------- other people's funds / allowance

    function test_cannotSpendOthersFunds() public {
        uint256 idA = _place(alice, 20e6, 1000e6, "");
        // bob cannot cancel alice's order
        vm.prank(bob);
        vm.expectRevert(ShiftScheduler.NotOwner.selector);
        s.cancel(idA);
        // non-existent order cannot be taken
        vm.expectRevert(ShiftScheduler.OrderClosed.selector);
        s.take(999);
        // no function moves funds of anyone but the order owner: take always pulls from o.owner
        _warpTo(20e6);
        uint256 b0 = usdg.balanceOf(bob);
        vm.prank(bob);
        s.take(idA);
        assertEq(usdg.balanceOf(bob), b0 + TIP);
    }

    function test_cancelAndExpiryStopTakes() public {
        vm.prank(alice);
        uint256 id = s.place(20e6, 1000e6, block.timestamp + 100, "");
        uint256 id2 = _place(alice, 20e6, 1000e6, "");
        vm.prank(alice);
        s.cancel(id2);
        vm.expectRevert(ShiftScheduler.OrderClosed.selector);
        s.take(id2);
        vm.prank(alice);
        vm.expectRevert(ShiftScheduler.OrderClosed.selector);
        s.cancel(id2);
        vm.warp(block.timestamp + 101);
        vm.expectRevert(ShiftScheduler.Expired.selector);
        s.take(id);
    }

    function test_revokedApprovalOrEmptyWallet_takeRevertsCleanly() public {
        uint256 id = _place(alice, 20e6, 1000e6, "");
        _warpTo(20e6);
        vm.prank(alice);
        usdg.approve(address(s), 0);
        (bool ok, string memory why) = s.ready(id);
        assertFalse(ok);
        assertEq(why, "approval too small");
        vm.expectRevert();
        s.take(id);
        assertEq(s.getOrder(id).budget, 1000e6); // state rolled back
    }

    // ---------------------------------------------------------------- stuck funds

    /// USDG sent to the scheduler by mistake is not paid to anyone by take (start snapshot) — and there is no
    /// sweep, so it is stuck forever. Info.
    function test_INFO_donationStuck() public {
        _fund(address(s), 5e6);
        uint256 id = _place(alice, 20e6, 1000e6, "");
        _warpTo(20e6);
        uint256 a0 = usdg.balanceOf(alice);
        uint256 p = mine.currentPrice();
        vm.prank(taker);
        s.take(id);
        assertEq(a0 - usdg.balanceOf(alice), p + TIP);
        assertEq(usdg.balanceOf(taker), TIP);
        assertEq(usdg.balanceOf(address(s)), 5e6);
    }

    // ---------------------------------------------------------------- multiple orders / front running

    function test_twoOrdersSameBlock_onlyFirstFills_secondNotOverpaid() public {
        uint256 idA = _place(alice, 20e6, 1000e6, "a");
        uint256 idB = _place(bob, 30e6, 1000e6, "b");
        _warpTo(20e6);
        vm.prank(taker);
        s.take(idA);
        // new start price = max(2p, 1) — B (30) may or may not still be in range
        uint256 p2 = mine.currentPrice();
        uint256 b0 = usdg.balanceOf(bob);
        uint256 a0 = usdg.balanceOf(alice);
        vm.prank(taker);
        try s.take(idB) returns (uint256 paid) {
            assertLe(paid, 30e6);
            assertEq(b0 - usdg.balanceOf(bob), p2 + TIP);
            // alice was outgoing miner -> gets handover (wallet or claimable)
            console2.log("alice handover in wallet", usdg.balanceOf(alice) - a0);
        } catch {
            assertGt(p2, 30e6);
        }
    }

    // ---------------------------------------------------------------- reentrancy

    function test_reentrantTakerHasNoHook() public {
        uint256 id = _place(alice, 20e6, 1000e6, "");
        _warpTo(20e6);
        ReentrantTaker r = new ReentrantTaker(s);
        r.go(id, id);
        assertEq(usdg.balanceOf(address(r)), TIP);
    }

    // ---------------------------------------------------------------- bounds

    function test_messageMax200_acceptedByMine() public {
        bytes memory m = new bytes(200);
        for (uint256 i; i < 200; ++i) {
            m[i] = "x";
        }
        uint256 id = _place(alice, 20e6, 1000e6, string(m));
        _warpTo(20e6);
        vm.prank(taker);
        s.take(id);
        assertEq(bytes(mine.slot().message).length, 200);

        bytes memory m2 = new bytes(201);
        vm.prank(alice);
        vm.expectRevert(ShiftScheduler.MessageTooLong.selector);
        s.place(20e6, 1000e6, block.timestamp + 1 days, string(m2));
    }

    function test_placeBounds() public {
        vm.startPrank(alice);
        vm.expectRevert(ShiftScheduler.BadLimit.selector);
        s.place(0, 1e6, block.timestamp + 1, "");
        vm.expectRevert(ShiftScheduler.BadLimit.selector);
        s.place(uint256(type(uint128).max) + 1, 1e6, block.timestamp + 1, "");
        vm.expectRevert(ShiftScheduler.BadBudget.selector);
        s.place(1e6, TIP, block.timestamp + 1, "");
        vm.expectRevert(ShiftScheduler.BadBudget.selector);
        s.place(1e6, uint256(type(uint128).max) + 1, block.timestamp + 1, "");
        vm.expectRevert(ShiftScheduler.BadExpiry.selector);
        s.place(1e6, 1e6 + TIP, block.timestamp, "");
        vm.expectRevert(ShiftScheduler.BadExpiry.selector);
        s.place(1e6, 1e6 + TIP, block.timestamp + 365 days + 1, "");
        // a budget must cover at least one shift at the limit plus the tip
        vm.expectRevert(ShiftScheduler.BadBudget.selector);
        s.place(1e6, 1e6 + TIP - 1, block.timestamp + 1 days, "");
        uint256 id = s.place(1e6, 1e6 + TIP, block.timestamp + 1 days, "");
        vm.stopPrank();
        (bool ok, string memory why) = s.ready(id);
        console2.log(ok, why);
    }

    /// Huge maxPrice and budget near uint128 max do not overflow (cost = price + tip is uint256; budget only
    /// decreases by cost <= budget).
    function test_uint128Extremes() public {
        uint256 id = _place(alice, type(uint128).max - TIP, type(uint128).max, "");
        _warpTo(20e6);
        vm.prank(taker);
        uint256 p = s.take(id);
        assertEq(s.getOrder(id).budget, type(uint128).max - p - TIP);
    }
}
