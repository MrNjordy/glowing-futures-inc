// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test, console2} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {TreasuryLock} from "../../src/TreasuryLock.sol";
import {DevVesting} from "../../src/DevVesting.sol";

interface ICaps2 is IERC20 {
    function burn(uint256) external;
    function owner() external view returns (address);
    function minter() external view returns (address);
}

/// Adversarial tests (second set) against TreasuryLock + DevVesting on a Robinhood Chain fork.
contract LocksReview2Test is Test {
    ICaps2 constant CAPS = ICaps2(0xA8614a2307c7Abb82Db0AB5193391deD5Beb6eF9);
    IERC20 constant USDG = IERC20(0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168);
    uint256 constant LIM = 500_000e18;
    uint256 constant LOCKED = 20_000_000e18;

    address owner = makeAddr("owner");
    address a = makeAddr("a");
    address b = makeAddr("b");
    address stranger = makeAddr("stranger");
    TreasuryLock lock;

    function setUp() public {
        vm.createSelectFork(vm.envString("ROBINHOOD_RPC_URL"));
        lock = new TreasuryLock(address(CAPS), owner);
        deal(address(CAPS), address(lock), LOCKED, true);
    }

    function _wl(address x) internal {
        vm.prank(owner);
        lock.announceWhitelist(x);
        skip(48 hours);
        vm.prank(owner);
        lock.addWhitelist(x);
    }

    function _send(address to, uint256 amt) internal {
        vm.prank(owner);
        lock.transfer(to, amt);
    }

    // ---------------------------------------------------------------- deployment without start()

    /// Right after deployment nothing can leave except by burn: no address can be whitelisted for 48h.
    function testFuzz_nothingMovesFirst48h(address to, uint256 amt, uint256 dt) public {
        dt = bound(dt, 0, 48 hours - 1);
        amt = bound(amt, 1, LIM);
        vm.assume(to != address(0));
        vm.prank(owner);
        lock.announceWhitelist(to);
        skip(dt);
        vm.startPrank(owner);
        vm.expectRevert();
        lock.addWhitelist(to);
        vm.expectRevert(abi.encodeWithSelector(TreasuryLock.NotWhitelisted.selector, to));
        lock.transfer(to, amt);
        vm.stopPrank();
        assertEq(CAPS.balanceOf(address(lock)), LOCKED);
    }

    /// Balance below the limit: an over-balance transfer reverts entirely and consumes neither quota nor a slot.
    function test_balanceBelowLimitFailedTransferCostsNothing() public {
        vm.prank(owner);
        lock.burn(LOCKED - 100e18);
        _wl(a);
        vm.prank(owner);
        vm.expectRevert(); // ERC20InsufficientBalance bubbles up
        lock.transfer(a, 101e18);
        assertEq(lock.transferCount(), 0);
        assertEq(lock.sentInLast24h(), 0);
        assertEq(lock.availableNow(), 100e18);
        _send(a, 100e18);
        deal(address(CAPS), address(lock), LOCKED, true); // top up: the remaining quota is the fixed limit minus 100
        assertEq(lock.availableNow(), LIM - 100e18);
    }

    // ---------------------------------------------------------------- window accounting

    /// 50 transfers, then the boundary: the 51st is refused until the first is strictly more than 24h old.
    function test_countBoundaryExact() public {
        _wl(a);
        uint256 t0 = block.timestamp;
        for (uint256 i; i < 50; i++) _send(a, 1);
        vm.warp(t0 + 24 hours);
        vm.prank(owner);
        vm.expectRevert(TreasuryLock.TooManyTransfers.selector);
        lock.transfer(a, 1);
        vm.warp(t0 + 24 hours + 1);
        _send(a, 1); // all 50 (same timestamp t0) left the window together
        assertEq(lock.sentInLast24h(), 1);
    }

    /// Worst-case gas: 50 transfers spread so that each later call has to skip/sum the maximum, plus a view
    /// after a year of inactivity. Every path stays far below block limits; no freeze possible.
    function test_worstCaseGas() public {
        _wl(a);
        // fill a window with 50 entries 1 s apart
        for (uint256 i; i < 50; i++) {
            _send(a, 1);
            skip(1);
        }
        // slide so all 50 expire, then refill: the call that skips 50 and sums 0, then 49 more
        skip(24 hours);
        vm.cool(address(lock));
        uint256 g = gasleft();
        _send(a, 1);
        uint256 g1 = g - gasleft();
        for (uint256 i; i < 48; i++) {
            _send(a, 1);
            skip(1);
        }
        vm.cool(address(lock));
        g = gasleft();
        _send(a, 1); // sums 49 entries, writes the 50th
        uint256 g2 = g - gasleft();
        skip(365 days);
        vm.cool(address(lock));
        g = gasleft();
        lock.availableNow();
        uint256 g3 = g - gasleft();
        console2.log("skip-50 transfer gas", g1);
        console2.log("sum-49 transfer gas", g2);
        console2.log("view after 1y idle gas", g3);
        assertLt(g1, 400_000);
        assertLt(g2, 400_000);
        assertLt(g3, 400_000);
    }

    /// Stateful fuzz: random transfers / limit changes / burns / deposits over time. A shadow ledger checks that in
    /// every closed 24h interval no more than the highest limit in force during it left via transfer, never above
    /// 1M, and that CAPS outflow == transfers + burns exactly.
    struct Ev {
        uint256 t;
        uint256 amt;
    }

    Ev[] internal evs;

    function testFuzz_shadowLedger(uint256 seed) public {
        _wl(a);
        uint256 maxLimitSeen = lock.dailyLimit();
        uint256 sent;
        uint256 burned;
        uint256 deposited;
        uint256 startBal = CAPS.balanceOf(address(lock));
        for (uint256 i; i < 120; i++) {
            seed = uint256(keccak256(abi.encode(seed, i)));
            uint256 op = seed % 10;
            if (op < 5) {
                uint256 amt = bound(seed >> 8, 1, lock.MAX_DAILY_LIMIT());
                vm.prank(owner);
                try lock.transfer(a, amt) {
                    evs.push(Ev(block.timestamp, amt));
                    sent += amt;
                } catch {}
            } else if (op == 5) {
                uint256 nl = bound(seed >> 8, 0, lock.dailyLimit());
                vm.prank(owner);
                try lock.lowerLimit(nl) {} catch {}
            } else if (op == 6) {
                uint256 nl = bound(seed >> 8, 0, 2_000_000e18);
                vm.prank(owner);
                try lock.announceLimitRaise(nl) {} catch {}
            } else if (op == 7) {
                vm.prank(owner);
                try lock.applyLimitRaise() {} catch {}
                if (lock.dailyLimit() > maxLimitSeen) maxLimitSeen = lock.dailyLimit();
            } else if (op == 8) {
                uint256 amt = bound(seed >> 8, 1, 300_000e18);
                if (CAPS.balanceOf(address(lock)) >= amt) {
                    vm.prank(owner);
                    lock.burn(amt);
                    burned += amt;
                }
                deal(address(CAPS), stranger, 200_000e18, true);
                vm.prank(stranger);
                CAPS.transfer(address(lock), 200_000e18);
                deposited += 200_000e18;
            }
            skip(bound(seed >> 128, 0, 30 hours));
        }
        assertLe(lock.dailyLimit(), 1_000_000e18);
        assertEq(CAPS.balanceOf(address(lock)), startBal + deposited - sent - burned, "only transfer/burn move CAPS");
        // every closed window [e.t, e.t + 24h]
        for (uint256 i; i < evs.length; i++) {
            uint256 s;
            for (uint256 j = i; j < evs.length && evs[j].t <= evs[i].t + 24 hours; j++) {
                s += evs[j].amt;
            }
            assertLe(s, maxLimitSeen, "window over the limit");
        }
        // and the on-chain view agrees with the ledger
        uint256 s2;
        for (uint256 j; j < evs.length; j++) {
            if (evs[j].t + 24 hours >= block.timestamp) s2 += evs[j].amt;
        }
        assertEq(lock.sentInLast24h(), s2);
    }

    // ---------------------------------------------------------------- limit timelock

    function test_raiseCannotBeShortened() public {
        vm.startPrank(owner);
        lock.announceLimitRaise(1_000_000e18);
        skip(47 hours);
        // re-announce does not keep the old clock
        lock.announceLimitRaise(900_000e18);
        skip(1 hours + 1);
        vm.expectRevert();
        lock.applyLimitRaise();
        // lowering cancels: nothing left to apply even after waiting
        lock.lowerLimit(400_000e18);
        skip(48 hours);
        vm.expectRevert(TreasuryLock.NothingPending.selector);
        lock.applyLimitRaise();
        // ceiling
        vm.expectRevert(TreasuryLock.BadLimit.selector);
        lock.announceLimitRaise(1_000_000e18 + 1);
        vm.expectRevert(TreasuryLock.BadLimit.selector);
        lock.announceLimitRaise(400_000e18); // not a raise
        lock.announceLimitRaise(1_000_000e18);
        skip(48 hours);
        lock.applyLimitRaise();
        assertEq(lock.dailyLimit(), 1_000_000e18);
        vm.expectRevert(TreasuryLock.BadLimit.selector);
        lock.announceLimitRaise(1_000_000e18 + 1);
        vm.expectRevert(TreasuryLock.BadLimit.selector);
        lock.lowerLimit(1_000_000e18); // equal is not lower
        vm.stopPrank();
    }

    function test_applyWindowEdges() public {
        vm.startPrank(owner);
        lock.announceLimitRaise(600_000e18);
        uint256 ready = lock.pendingLimitReadyAt();
        vm.warp(ready + 7 days + 1);
        vm.expectRevert(abi.encodeWithSelector(TreasuryLock.Lapsed.selector, ready + 7 days));
        lock.applyLimitRaise();
        vm.warp(ready + 7 days);
        lock.applyLimitRaise();
        assertEq(lock.dailyLimit(), 600_000e18);

        lock.announceWhitelist(a);
        uint256 r = lock.whitelistReadyAt(a);
        vm.warp(r + 7 days + 1);
        vm.expectRevert(abi.encodeWithSelector(TreasuryLock.Lapsed.selector, r + 7 days));
        lock.addWhitelist(a);
        vm.stopPrank();
    }

    // ---------------------------------------------------------------- whitelist timelock

    function test_whitelistRemovalKillsAnnouncement() public {
        vm.startPrank(owner);
        lock.announceWhitelist(a);
        lock.removeWhitelist(a); // removal also drops a pending announcement
        skip(48 hours);
        vm.expectRevert(abi.encodeWithSelector(TreasuryLock.NotAnnounced.selector, a));
        lock.addWhitelist(a);
        vm.stopPrank();
        // remove then re-add needs a fresh 48h
        _wl(b);
        vm.startPrank(owner);
        lock.removeWhitelist(b);
        lock.announceWhitelist(b);
        vm.expectRevert();
        lock.addWhitelist(b);
        vm.expectRevert(abi.encodeWithSelector(TreasuryLock.NotWhitelisted.selector, b));
        lock.transfer(b, 1);
        vm.stopPrank();
    }

    // ---------------------------------------------------------------- recover / self-call

    /// recover(token = the lock itself) makes the lock call its own transfer(address,uint256) (same selector as
    /// ERC20.transfer). msg.sender is then the lock, not the owner, so onlyOwner refuses it.
    function test_recoverSelfSelectorClash() public {
        _wl(a);
        vm.prank(owner);
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, address(lock)));
        lock.recover(address(lock), a, 1);
        assertEq(CAPS.balanceOf(address(lock)), LOCKED);
    }

    /// The lock can never become its own owner: acceptOwnership would have to be called by the lock.
    function test_lockCannotOwnItself() public {
        vm.prank(owner);
        lock.transferOwnership(address(lock));
        assertEq(lock.owner(), owner);
        assertEq(lock.pendingOwner(), address(lock));
        vm.prank(owner);
        lock.transferOwnership(address(0)); // cancels
        assertEq(lock.pendingOwner(), address(0));
    }

    function test_pendingOwnerHasNoPower() public {
        vm.prank(owner);
        lock.transferOwnership(stranger);
        vm.startPrank(stranger);
        vm.expectRevert();
        lock.burn(1);
        vm.expectRevert();
        lock.announceWhitelist(stranger);
        lock.acceptOwnership();
        vm.stopPrank();
        vm.prank(owner);
        vm.expectRevert();
        lock.burn(1);
        vm.prank(stranger);
        vm.expectRevert(TreasuryLock.CannotRenounce.selector);
        lock.renounceOwnership();
    }

    /// CAPS' only unidentified state-changing selector (0xe0df5b6f, takes bytes) is owner-only metadata: calling it
    /// as the CAPS owner does not touch the lock's balance slot or anyone's allowance for the lock.
    function test_capsUnknownSelectorDoesNotTouchLock() public {
        address tokOwner = CAPS.owner();
        vm.record();
        vm.prank(tokOwner);
        (bool ok,) = address(CAPS).call(abi.encodeWithSelector(bytes4(0xe0df5b6f), bytes("x")));
        (, bytes32[] memory writes) = vm.accesses(address(CAPS));
        console2.log("0xe0df5b6f ok / storage writes", ok, writes.length);
        assertEq(CAPS.balanceOf(address(lock)), LOCKED);
        // a stranger cannot call it
        vm.prank(stranger);
        (bool ok2,) = address(CAPS).call(abi.encodeWithSelector(bytes4(0xe0df5b6f), bytes("x")));
        assertFalse(ok2);
    }
}

contract DevVestingReview2Test is Test {
    IERC20 constant CAPS = IERC20(0xA8614a2307c7Abb82Db0AB5193391deD5Beb6eF9);
    address dev = makeAddr("dev");
    address newDev = makeAddr("newDev");
    address stranger = makeAddr("stranger");
    DevVesting v;
    uint256 t0;
    uint256 constant AMT = 3_650_000e18;

    function setUp() public {
        vm.createSelectFork(vm.envString("ROBINHOOD_RPC_URL"));
        v = new DevVesting(dev);
        t0 = block.timestamp;
        deal(address(CAPS), address(v), AMT, true);
    }

    function test_zeroBeneficiaryRejected() public {
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableInvalidOwner.selector, address(0)));
        new DevVesting(address(0));
    }

    function test_cliffEdge() public {
        vm.warp(t0 + 182 days);
        assertEq(v.releasable(address(CAPS)), 0);
        vm.prank(stranger);
        v.release(address(CAPS)); // releases 0, does not revert
        assertEq(CAPS.balanceOf(dev), 0);
        vm.warp(t0 + 182 days + 1 days);
        assertEq(v.releasable(address(CAPS)), AMT / 365);
        vm.warp(t0 + 182 days + 365 days);
        assertEq(v.releasable(address(CAPS)), AMT);
    }

    /// During a pending handover, releases still go to the current owner; after acceptance, to the new one.
    /// The pending owner cannot redirect anything.
    function test_handoverRouting() public {
        vm.warp(t0 + 182 days + 73 days); // 20%
        vm.prank(dev);
        v.transferOwnership(newDev);
        vm.prank(stranger);
        v.release(address(CAPS));
        assertEq(CAPS.balanceOf(dev), AMT / 5);
        vm.prank(newDev);
        v.acceptOwnership();
        vm.warp(t0 + 182 days + 146 days); // 40%
        v.release(address(CAPS));
        assertEq(CAPS.balanceOf(newDev), AMT / 5);
        vm.prank(dev);
        vm.expectRevert();
        v.transferOwnership(dev);
        vm.prank(newDev);
        vm.expectRevert(DevVesting.CannotRenounce.selector);
        v.renounceOwnership();
    }

    function test_ethVestsToo() public {
        vm.deal(address(this), 10 ether);
        (bool ok,) = address(v).call{value: 3.65 ether}("");
        assertTrue(ok);
        vm.warp(t0 + 182 days - 1);
        assertEq(v.releasable(), 0);
        vm.warp(t0 + 182 days + 365 days);
        v.release();
        assertEq(dev.balance, 3.65 ether);
    }
}
