// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test, console2} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {ShiftScheduler, IShiftMine, IShiftPeriphery} from "../../src/ShiftScheduler.sol";
import {IMineSlot} from "../../src/interfaces/IMine.sol";

/// @notice Independent review #3 of ShiftScheduler: rate limit, interleaving, pump attacks, steady-state cost.
contract ShiftSchedulerReview3Test is Test {
    address constant USDG = 0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168;
    address constant MINE = 0x01AFa96Afccde2039073039B00A9631b74aE7465;
    address constant PERIPHERY = 0xFc3268a6723C00F016C25648e1aB57db7F993f11;
    address constant WHALE = 0x8366a39CC670B4001A1121B8F6A443A643e40951;
    uint256 constant LAUNCH = 35;
    uint256 constant TIP = 50_000;
    uint256 constant M = 50e6; // owner's max price: 50 USDG

    ShiftScheduler s;
    IERC20 usdg = IERC20(USDG);
    IShiftMine mine = IShiftMine(MINE);

    address owner = makeAddr("owner");
    address owner2 = makeAddr("owner2");
    address attacker = makeAddr("attacker");
    address keeper = makeAddr("keeper");

    function setUp() public {
        vm.createSelectFork(vm.envString("ROBINHOOD_RPC_URL"));
        s = new ShiftScheduler(USDG, MINE, PERIPHERY, LAUNCH, TIP);
        _fund(owner, 2_000e6);
        _fund(owner2, 2_000e6);
        _fund(attacker, 2_000e6);
        vm.prank(owner);
        usdg.approve(address(s), type(uint256).max);
        vm.prank(owner2);
        usdg.approve(address(s), type(uint256).max);
        vm.prank(attacker);
        usdg.approve(PERIPHERY, type(uint256).max);
    }

    // ---------------------------------------------------------------- helpers

    function _fund(address to, uint256 amt) internal {
        vm.prank(WHALE);
        usdg.transfer(to, amt);
    }

    function _slot() internal view returns (IMineSlot.Slot memory) {
        return mine.slot();
    }

    function _price() internal view returns (uint256) {
        return mine.currentPrice();
    }

    /// Attacker mines at the current price, naming `as_` as miner.
    function _mine(address as_) internal returns (uint256 p) {
        p = _price();
        uint256 ep = _slot().epochId;
        vm.prank(attacker);
        IShiftPeriphery(PERIPHERY).mine(LAUNCH, as_, ep, block.timestamp, p, "");
    }

    /// Let the auction run out so the price is 0 and nobody we control is the miner.
    function _quiet() internal {
        vm.warp(block.timestamp + 3601);
    }

    function _place(address who, uint256 maxPrice, uint256 budget) internal returns (uint256 id) {
        vm.prank(who);
        id = s.place(maxPrice, budget, block.timestamp + 300 days, "review3");
    }

    function _take(uint256 id) internal returns (uint256 p) {
        vm.prank(keeper);
        p = s.take(id);
    }

    // ------------------------------------------------- 1. old bug: same-tx chain of self retakes

    function test_SameTxSelfRetakeChainBlocked() public {
        _quiet();
        uint256 id = _place(owner, M, 1_000e6);
        uint256 p1 = _take(id);
        assertLe(p1, M);
        assertEq(_slot().miner, owner);
        // price is now max(2*p1, 1 USDG) <= M, but a second take must not go through
        uint256 readyAt = block.timestamp + 20 minutes;
        vm.expectRevert();
        vm.prank(keeper);
        s.take(id);
        vm.warp(readyAt - 1);
        vm.expectRevert();
        vm.prank(keeper);
        s.take(id);
        vm.warp(_slot().auctionStartedAt + 30 minutes + 1); // back down to what she paid
        _take(id);
    }

    function test_SecondOrderOfSameOwnerBlocked() public {
        _quiet();
        uint256 a = _place(owner, M, 1_000e6);
        uint256 b = _place(owner, M, 1_000e6);
        _take(a);
        _mine(attacker); // owner no longer on shift; only lastTakeAt protects
        vm.expectRevert();
        _take(b);
    }

    // ------------------------------------------------- 2. old bug: attacker mines in between owner takes

    function test_InterleavedAttackerMiningBlocked() public {
        _quiet();
        uint256 id = _place(owner, M, 1_000e6);
        uint256 paid = _take(id); // ~0 -> price 1 USDG
        uint256 ownerBefore = usdg.balanceOf(owner);
        // attacker repeatedly mines and pokes the order in the same block
        for (uint256 i; i < 4; i++) {
            if (_price() > 200e6) break;
            _mine(attacker);
            vm.expectRevert();
            vm.prank(keeper);
            s.take(id);
        }
        // owner paid nothing more; they only *received* handover money
        assertGe(usdg.balanceOf(owner), ownerBefore);
        assertEq(s.getOrder(id).shifts, 1);
        paid;
    }

    // ------------------------------------------------- 3. pump attack (still possible)

    /// Single-hop pump, atomic: market price X, attacker mines at X, immediately takes owner at 2X.
    function test_Pump_SingleHop() public {
        _quiet();
        _mine(attacker); // pays 0, price -> 1 USDG floor
        // let the price fall to ~ M/2 region? it starts at 1 USDG, so raise via a self chain to 16 then decay
        for (uint256 i; i < 4; i++) _mine(attacker); // pays 1,2,4,8 -> price 16
        vm.warp(block.timestamp + 3600 - 3600 * 12 / 16); // decay 16 -> 12 (simulates a quiet market at 12)
        uint256 market = _price();
        uint256 id = _place(owner, M, 1_000e6);

        uint256 a0 = usdg.balanceOf(attacker);
        uint256 o0 = usdg.balanceOf(owner);
        uint256 x = _mine(attacker); // attacker buys at market X
        vm.expectRevert(abi.encodeWithSelector(ShiftScheduler.AboveLastPaid.selector, 2 * x, x));
        vm.prank(keeper);
        s.take(id); // the owner no longer buys at 2X
        vm.warp(_slot().auctionStartedAt + 30 minutes + 1);
        uint256 p = _take(id); // only once the price is back to what the attacker paid
        int256 attackerPnl = int256(usdg.balanceOf(attacker)) - int256(a0);
        int256 ownerPnl = int256(usdg.balanceOf(owner)) - int256(o0);
        console2.log("market price X        ", market);
        console2.log("owner paid            ", p);
        console2.log("attacker pnl          ", attackerPnl);
        console2.log("owner pnl             ", ownerPnl);
        assertLe(p, x, "the owner pays at most what the attacker paid");
        // An attacker who already holds the shift can still re-buy it (losing 20%) to raise what the order pays, and
        // must then hold it 30 minutes; what that earns is bounded by 0.6 of the owner's payment, most of which the
        // attacker would have received as the outgoing worker anyway.
        assertLe(attackerPnl, int256(p * 6 / 10));
    }

    /// Multi-hop pump from a dead auction to just under M, then take: attacker nets ~0.6 * M.
    function test_Pump_MultiHopFromZero() public {
        _quiet();
        uint256 id = _place(owner, M, 1_000e6);
        uint256 a0 = usdg.balanceOf(attacker);
        uint256 o0 = usdg.balanceOf(owner);
        uint256 hops;
        // keep doubling while the price after the next take stays <= M
        while (2 * _price() <= M || _price() == 0) {
            _mine(attacker);
            hops++;
        }
        vm.expectRevert(); // pumped price is above what the attacker last paid
        vm.prank(keeper);
        s.take(id);
        vm.warp(_slot().auctionStartedAt + 30 minutes + 1);
        uint256 p = _take(id);
        int256 attackerPnl = int256(usdg.balanceOf(attacker)) - int256(a0);
        int256 ownerPnl = int256(usdg.balanceOf(owner)) - int256(o0);
        console2.log("hops", hops);
        console2.log("owner paid          ", p);
        console2.log("attacker pnl        ", attackerPnl);
        console2.log("owner pnl           ", ownerPnl);
        assertLe(p, _slot().initialPrice / 2);
        // the attacker now has to hold the pumped shift for 30 minutes and the owner pays what the attacker paid
        assertLt(attackerPnl, int256(M / 2), "far less than the ~0.6 M before");
    }

    /// Multi-hop pump + wait for the decay to hit exactly M: attacker nets ~0.55 M, owner pays exactly M.
    function test_Pump_MultiHopToExactlyM() public {
        _quiet();
        uint256 id = _place(owner, M, 1_000e6);
        uint256 a0 = usdg.balanceOf(attacker);
        // chain until price > M, then let it decay to M; owner is ready the whole time (never took)
        while (_price() <= M) _mine(attacker);
        IMineSlot.Slot memory sl = _slot();
        // linear decay to 0 over 3600 s
        uint256 t = 3600 - (3600 * M) / sl.initialPrice;
        vm.warp(sl.auctionStartedAt + t + 1);
        vm.expectRevert(); // at M, but above what the attacker paid
        vm.prank(keeper);
        s.take(id);
        vm.warp(sl.auctionStartedAt + 30 minutes + 1);
        uint256 p = _take(id);
        int256 attackerPnl = int256(usdg.balanceOf(attacker)) - int256(a0);
        console2.log("owner paid          ", p);
        console2.log("attacker pnl        ", attackerPnl);
        assertLe(p, sl.initialPrice / 2);
        assertLt(attackerPnl, int256(M / 2));
    }

    /// The pump works on every owner independently: one tx, several victims.
    function test_Pump_ChainsAcrossOwners() public {
        _quiet();
        uint256 a = _place(owner, M, 1_000e6);
        uint256 b = _place(owner2, 4 * M, 1_000e6);
        uint256 a0 = usdg.balanceOf(attacker);
        while (2 * _price() <= M || _price() == 0) _mine(attacker);
        vm.expectRevert();
        vm.prank(keeper);
        s.take(a); // refused: above what the attacker paid
        vm.expectRevert();
        vm.prank(keeper);
        s.take(b);
        assertEq(s.getOrder(a).shifts + s.getOrder(b).shifts, 0, "no victim in the same transaction");
        a0;
    }

    // ------------------------------------------------- 4. after the first take: can the attacker profit again?

    /// Strategy: be the miner when the owner becomes ready by buying just before the 20-minute mark.
    function test_Repeat_AttackerMinesBeforeReady_Loses() public {
        _quiet();
        uint256 id = _place(owner, M, 10_000e6);
        while (2 * _price() <= M || _price() == 0) _mine(attacker);
        vm.warp(_slot().auctionStartedAt + 30 minutes + 1);
        _take(id); // first take, once the pumped price is back to what the attacker paid
        uint256 a0 = usdg.balanceOf(attacker);
        uint256 o0 = usdg.balanceOf(owner);
        uint256 takes;
        uint256 end = block.timestamp + 1 hours;
        uint256 lastOwnerTake = block.timestamp;
        while (block.timestamp < end) {
            vm.warp(block.timestamp + 30);
            // attacker re-mines whenever the owner holds the shift and is about to be ready
            if (_slot().miner == owner && block.timestamp + 60 >= lastOwnerTake + 20 minutes) _mine(attacker);
            (bool ok,) = s.ready(id);
            if (ok) {
                uint256 p = _take(id);
                assertLe(p, M);
                assertGe(block.timestamp, lastOwnerTake + 20 minutes);
                lastOwnerTake = block.timestamp;
                takes++;
            }
        }
        int256 attackerPnl = int256(usdg.balanceOf(attacker)) - int256(a0);
        int256 ownerPnl = int256(usdg.balanceOf(owner)) - int256(o0);
        console2.log("takes in hour", takes);
        console2.log("attacker pnl 1h", attackerPnl);
        console2.log("owner pnl 1h   ", ownerPnl);
        assertLt(attackerPnl, 0);
    }

    // ------------------------------------------------- 5. no adversary: steady-state self-retake cost

    function test_SteadyState_SelfRetakeCost() public {
        _quiet();
        uint256 id = _place(owner, M, 10_000e6);
        uint256 o0 = usdg.balanceOf(owner);
        uint256 gross;
        uint256 takes;
        uint256 last;
        uint256 end = block.timestamp + 8 hours;
        uint256 lastHourStart = end - 1 hours;
        uint256 lastHourGross;
        uint256 lastHourBal;
        while (block.timestamp < end) {
            if (lastHourBal == 0 && block.timestamp >= lastHourStart) lastHourBal = usdg.balanceOf(owner);
            (bool ok,) = s.ready(id);
            if (ok) {
                uint256 p = _take(id);
                gross += p + TIP;
                if (block.timestamp >= lastHourStart) lastHourGross += p + TIP;
                if (last != 0) assertGe(block.timestamp - last, 20 minutes);
                last = block.timestamp;
                takes++;
            }
            vm.warp(block.timestamp + 15);
        }
        int256 ownerNet = int256(usdg.balanceOf(owner)) - int256(o0);
        console2.log("takes in 8h", takes);
        console2.log("gross paid 8h", gross);
        console2.log("net (after 80% back to self) 8h", ownerNet);
        console2.log("last hour gross", lastHourGross);
        console2.log("last hour net  ", int256(usdg.balanceOf(owner)) - int256(lastHourBal));
        assertEq(_slot().miner, owner);
    }

    // ------------------------------------------------- 6. randomized adversary: hard invariants

    function test_RandomAdversary_Invariants() public {
        _quiet();
        uint256 a = _place(owner, M, 100_000e6);
        uint256 b = _place(owner, M / 2, 100_000e6);
        _fund(owner, 50_000e6);
        _fund(attacker, 50_000e6);
        uint256 last;
        uint256 maxIn20;
        uint256 seed = 42;
        uint256[] memory times = new uint256[](400);
        uint256 n;
        for (uint256 i; i < 600; i++) {
            seed = uint256(keccak256(abi.encode(seed)));
            vm.warp(block.timestamp + 1 + (seed % 120));
            uint256 r = (seed >> 8) % 100;
            if (r < 4 && _price() < 200e6) _mine(attacker);
            else if (r == 4 && _price() < 200e6) _mine(owner); // attacker mines in the owner's name
            for (uint256 k; k < 2; k++) {
                uint256 id = k == 0 ? a : b;
                (bool ok,) = s.ready(id);
                if (!ok) continue;
                uint256 before = usdg.balanceOf(owner);
                uint256 p = _take(id);
                uint256 spent = before - usdg.balanceOf(owner);
                assertLe(spent, s.getOrder(id).maxPrice + TIP, "paid above limit+tip");
                assertLe(p, s.getOrder(id).maxPrice);
                if (last != 0) assertGe(block.timestamp - last, 20 minutes, "two takes within 20 min");
                last = block.timestamp;
                times[n++] = block.timestamp;
            }
        }
        // max number of takes in any 20-minute half-open window
        for (uint256 i; i < n; i++) {
            uint256 c;
            for (uint256 j = i; j < n && times[j] < times[i] + 20 minutes; j++) c++;
            if (c > maxIn20) maxIn20 = c;
        }
        console2.log("takes", n);
        assertLe(maxIn20, 1);
    }

    // ------------------------------------------------- 7. DoS: mining in the owner's name blocks the order

    function test_Grief_MineInOwnersNameBlocksOrder() public {
        _quiet();
        uint256 id = _place(owner, M, 1_000e6);
        uint256 cost = _mine(owner); // free when the auction has run out
        assertEq(cost, 0);
        (bool ok, string memory why) = s.ready(id);
        assertFalse(ok);
        console2.log(why);
        // owner holds the shift for free, so this only delays a take they don't need
        assertEq(_slot().miner, owner);
    }
}
