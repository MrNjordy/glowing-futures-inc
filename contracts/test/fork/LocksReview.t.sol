// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test, console2} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {TreasuryLock} from "../../src/TreasuryLock.sol";
import {DevVesting} from "../../src/DevVesting.sol";

interface ICapsFull is IERC20 {
    function burn(uint256) external;
    function mint(address, uint256) external;
    function setMinter(address) external;
    function minter() external view returns (address);
    function owner() external view returns (address);
    function permit(address, address, uint256, uint256, uint8, bytes32, bytes32) external;
}

/// Independent review of TreasuryLock + DevVesting against the real CAPS token on Robinhood Chain.
contract LocksReviewTest is Test {
    ICapsFull constant CAPS = ICapsFull(0xA8614a2307c7Abb82Db0AB5193391deD5Beb6eF9);
    IERC20 constant USDG = IERC20(0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168);

    address owner = makeAddr("owner");
    address friend = makeAddr("friend"); // future whitelisted
    address stranger = makeAddr("stranger");
    TreasuryLock lock;
    uint256 constant LOCKED = 10_000_000e18;

    function setUp() public {
        vm.createSelectFork(vm.envString("ROBINHOOD_RPC_URL"));
        lock = new TreasuryLock(address(CAPS), owner);
        deal(address(CAPS), address(lock), LOCKED, true);
    }

    function caps_balance(TreasuryLock l) internal view returns (uint256) {
        return CAPS.balanceOf(address(l));
    }

    function _start() internal {
        uint256 balance = caps_balance(lock); // read first: an external call would use up the prank
        vm.prank(owner);
        lock.start(balance);
    }

    function _whitelist(address a) internal {
        vm.prank(owner);
        lock.announceWhitelist(a);
        skip(48 hours);
        vm.prank(owner);
        lock.addWhitelist(a);
    }

    function _send(address to, uint256 amt) internal {
        vm.prank(owner);
        lock.transfer(to, amt);
    }

    // ------------------------------------------------------------------ basics / access

    function test_startFixesLimits() public {
        _start();
        assertEq(lock.dailyLimit(), LOCKED / 100);
        assertEq(lock.maxDailyLimit(), LOCKED / 50);
        vm.prank(owner);
        vm.expectRevert(TreasuryLock.AlreadyStarted.selector);
        lock.start(1);
    }

    function test_nonOwnerCannotDoAnything() public {
        _start();
        vm.startPrank(stranger);
        vm.expectRevert();
        lock.transfer(stranger, 1);
        vm.expectRevert();
        lock.burn(1);
        vm.expectRevert();
        lock.recover(address(USDG), stranger, 1);
        vm.expectRevert();
        lock.announceWhitelist(stranger);
        vm.expectRevert();
        lock.announceLimitRaise(LOCKED / 50);
        vm.stopPrank();
    }

    function test_nonWhitelistedAndTimelock() public {
        _start();
        vm.prank(owner);
        vm.expectRevert(abi.encodeWithSelector(TreasuryLock.NotWhitelisted.selector, friend));
        lock.transfer(friend, 1);

        vm.prank(owner);
        lock.announceWhitelist(friend);
        uint256 readyAt = block.timestamp + 48 hours;
        skip(48 hours - 1);
        vm.prank(owner);
        vm.expectRevert(abi.encodeWithSelector(TreasuryLock.TooEarly.selector, readyAt));
        lock.addWhitelist(friend);
        // re-announcing resets the clock, never shortens it
        vm.prank(owner);
        lock.announceWhitelist(friend);
        skip(1);
        vm.prank(owner);
        vm.expectRevert();
        lock.addWhitelist(friend);
        skip(48 hours);
        vm.prank(owner);
        lock.addWhitelist(friend);
        _send(friend, 1e18);
        assertEq(CAPS.balanceOf(friend), 1e18);

        // removal is immediate
        vm.prank(owner);
        lock.removeWhitelist(friend);
        vm.prank(owner);
        vm.expectRevert();
        lock.transfer(friend, 1);
    }

    function test_transferBeforeStartImpossible() public {
        _whitelist(friend);
        vm.prank(owner);
        vm.expectRevert(TreasuryLock.NotStarted.selector);
        lock.transfer(friend, 1);
    }

    // ------------------------------------------------------------------ recover / token paths

    function test_recoverNeverCaps() public {
        _start();
        vm.prank(owner);
        vm.expectRevert(TreasuryLock.NotCaps.selector);
        lock.recover(address(CAPS), owner, 1);

        deal(address(USDG), address(lock), 100e6);
        vm.prank(owner);
        lock.recover(address(USDG), owner, 100e6);
        assertEq(USDG.balanceOf(owner), 100e6);
        assertEq(CAPS.balanceOf(address(lock)), LOCKED);
    }

    /// A fake "token" passed to recover() only receives transfer(to, amount) from the lock; a callback into the
    /// lock comes from the fake token, not the owner, so onlyOwner stops it.
    function test_recoverMaliciousTokenCannotReenter() public {
        _start();
        _whitelist(friend);
        Reenterer evil = new Reenterer(lock, friend);
        vm.prank(owner);
        vm.expectRevert(); // inner onlyOwner revert bubbles up
        lock.recover(address(evil), owner, 1);
        assertEq(CAPS.balanceOf(address(lock)), LOCKED);
    }

    /// The lock never calls approve and cannot sign: permit with the lock as owner is impossible.
    function test_permitAsLockFails() public {
        vm.expectRevert();
        CAPS.permit(address(lock), stranger, type(uint256).max, block.timestamp + 1, 27, bytes32(uint256(1)), bytes32(uint256(2)));
        assertEq(CAPS.allowance(address(lock), stranger), 0);
        vm.prank(stranger);
        vm.expectRevert();
        CAPS.transferFrom(address(lock), stranger, 1);
    }

    function test_capsMintIsNotOpen() public {
        vm.prank(owner);
        vm.expectRevert();
        CAPS.mint(owner, 1);
        address tokenOwner = CAPS.owner();
        vm.prank(tokenOwner);
        vm.expectRevert();
        CAPS.setMinter(tokenOwner); // minterLocked
        console2.log("CAPS minter", CAPS.minter());
    }

    // ------------------------------------------------------------------ burn

    function test_burnHasNoSideEffectsAndKeepsLimit() public {
        _start();
        uint256 supply = CAPS.totalSupply();
        uint256 usdgBefore = USDG.balanceOf(address(lock));
        uint256 ethBefore = address(lock).balance;
        uint256 ownerCaps = CAPS.balanceOf(owner);
        vm.prank(owner);
        lock.burn(9_900_000e18);
        assertEq(CAPS.totalSupply(), supply - 9_900_000e18, "supply drops");
        assertEq(CAPS.balanceOf(address(lock)), 100_000e18);
        assertEq(USDG.balanceOf(address(lock)), usdgBefore, "no USDG refund");
        assertEq(address(lock).balance, ethBefore, "no ETH refund");
        assertEq(CAPS.balanceOf(owner), ownerCaps);
        // by design: limit stays 100k, which is now 100% of what is left
        assertEq(lock.availableNow(), 100_000e18);
    }

    function test_burnBeforeStartWorks() public {
        vm.prank(owner);
        lock.burn(LOCKED);
        assertEq(CAPS.balanceOf(address(lock)), 0);
    }

    // ------------------------------------------------------------------ start() timing

    /// Fixed: start() takes the expected balance, so starting with dust by mistake is refused.
    function test_startTooEarlyRefused() public {
        TreasuryLock l2 = new TreasuryLock(address(CAPS), owner);
        deal(address(CAPS), address(l2), 49, true);
        vm.prank(owner);
        vm.expectRevert(abi.encodeWithSelector(TreasuryLock.BalanceBelowExpected.selector, 49, LOCKED));
        l2.start(LOCKED);
        vm.prank(owner);
        vm.expectRevert(TreasuryLock.NothingToLock.selector);
        l2.start(0);
    }

    /// Anyone can donate before start() and inflate the fixed limit (they lose the tokens doing so).
    function test_donationBeforeStartRaisesLimit() public {
        deal(address(CAPS), stranger, LOCKED, true);
        vm.prank(stranger);
        CAPS.transfer(address(lock), LOCKED);
        _start();
        assertEq(lock.dailyLimit(), (2 * LOCKED) / 100);
    }

    /// Deposits after start() do not raise the limit.
    function test_depositAfterStartDoesNotRaiseLimit() public {
        _start();
        deal(address(CAPS), address(lock), 3 * LOCKED, true);
        assertEq(lock.dailyLimit(), LOCKED / 100);
        assertEq(lock.maxDailyLimit(), LOCKED / 50);
    }

    // ------------------------------------------------------------------ rolling window

    function test_windowEdges() public {
        _start();
        _whitelist(friend);
        uint256 lim = lock.dailyLimit();
        _send(friend, lim);
        uint256 t0 = block.timestamp;
        vm.warp(t0 + 24 hours - 1);
        vm.prank(owner);
        vm.expectRevert(abi.encodeWithSelector(TreasuryLock.OverDailyLimit.selector, 1, 0));
        lock.transfer(friend, 1);
        vm.warp(t0 + 24 hours);
        vm.prank(owner); // fixed: the window is [now-24h, now], so at exactly t0 + 24h the first transfer still counts
        vm.expectRevert(abi.encodeWithSelector(TreasuryLock.OverDailyLimit.selector, 1, 0));
        lock.transfer(friend, 1);
        vm.warp(t0 + 24 hours + 1);
        _send(friend, lim);
        assertEq(CAPS.balanceOf(friend), 2 * lim);
    }

    /// Fuzz: random gaps and amounts; for every transfer time t, the sum over (t-24h, t] never exceeds the limit
    /// in force (limit only lowered here, or raised through the timelock).
    function testFuzz_rollingWindowNeverExceeded(uint256 seed) public {
        _start();
        _whitelist(friend);
        uint256 lim = lock.dailyLimit();
        uint256[] memory at = new uint256[](40);
        uint256[] memory amt = new uint256[](40);
        uint256 n;
        for (uint256 i; i < 40; i++) {
            seed = uint256(keccak256(abi.encode(seed, i)));
            skip(seed % 30 hours);
            uint256 avail = lock.availableNow();
            if (avail == 0) continue;
            uint256 a = 1 + (seed >> 64) % avail;
            _send(friend, a);
            at[n] = block.timestamp;
            amt[n] = a;
            n++;
            // try to overshoot by 1
            uint256 over = lock.availableNow() + 1;
            vm.prank(owner);
            vm.expectRevert();
            lock.transfer(friend, over);
        }
        for (uint256 i; i < n; i++) {
            uint256 sum;
            for (uint256 j; j < n; j++) {
                if (at[j] + 24 hours > at[i] && at[j] <= at[i]) sum += amt[j];
            }
            assertLe(sum, lim);
        }
    }

    // ------------------------------------------------------------------ limit raise / lower ordering

    function test_raiseCapAndTimelock() public {
        _start();
        uint256 max = lock.maxDailyLimit();
        vm.startPrank(owner);
        vm.expectRevert(TreasuryLock.BadLimit.selector);
        lock.announceLimitRaise(max + 1);
        lock.announceLimitRaise(max);
        vm.expectRevert();
        lock.applyLimitRaise();
        skip(48 hours - 1);
        vm.expectRevert();
        lock.applyLimitRaise();
        skip(1);
        lock.applyLimitRaise();
        assertEq(lock.dailyLimit(), max);
        vm.expectRevert(TreasuryLock.BadLimit.selector);
        lock.announceLimitRaise(max + 1);
        vm.stopPrank();
    }

    /// lowerLimit() does not cancel a pending raise: announce 2%, lower to ~0, apply -> back to 2% with no new
    /// notice after the lowering. Still bounded by the earlier public announcement and the 2% cap.
    /// Fixed: lowering cancels a pending raise.
    function test_lowerCancelsPendingRaise() public {
        _start();
        uint256 max = lock.maxDailyLimit();
        vm.startPrank(owner);
        lock.announceLimitRaise(max);
        lock.lowerLimit(1);
        skip(48 hours);
        vm.expectRevert(TreasuryLock.NothingPending.selector);
        lock.applyLimitRaise();
        vm.stopPrank();
        assertEq(lock.dailyLimit(), 1);
    }

    /// Announcements never expire: a raise or whitelist announced once can be applied a year later, instantly.
    function test_staleAnnouncementsApplyMuchLater() public {
        _start();
        uint256 max = lock.maxDailyLimit();
        vm.startPrank(owner);
        lock.announceLimitRaise(max);
        lock.announceWhitelist(friend);
        vm.stopPrank();
        skip(365 days);
        vm.startPrank(owner); // fixed: announcements lapse 7 days after they become ready
        vm.expectRevert();
        lock.applyLimitRaise();
        vm.expectRevert();
        lock.addWhitelist(friend);
        vm.stopPrank();
        assertFalse(lock.whitelisted(friend));
    }

    // ------------------------------------------------------------------ whitelist edge cases

    /// Whitelisting the lock itself only burns daily allowance; balance unchanged.
    function test_whitelistSelf() public {
        _start();
        _whitelist(address(lock));
        _send(address(lock), lock.dailyLimit());
        assertEq(CAPS.balanceOf(address(lock)), LOCKED);
        assertEq(lock.availableNow(), 0);
    }

    /// A whitelisted forwarder contract (owner-controlled) can pass CAPS anywhere, but only what the lock sent it,
    /// i.e. still within the daily limit. Holders must inspect announced addresses.
    function test_whitelistedForwarderStillLimited() public {
        _start();
        Forwarder fwd = new Forwarder(owner);
        _whitelist(address(fwd));
        uint256 lim = lock.dailyLimit();
        _send(address(fwd), lim);
        vm.prank(owner);
        fwd.forward(CAPS, stranger, lim);
        assertEq(CAPS.balanceOf(stranger), lim);
        vm.prank(owner);
        vm.expectRevert();
        lock.transfer(address(fwd), 1);
    }

    // ------------------------------------------------------------------ ownership

    function test_ownershipTwoStepNoRenounce() public {
        _start();
        vm.startPrank(owner);
        vm.expectRevert(TreasuryLock.CannotRenounce.selector);
        lock.renounceOwnership();
        lock.announceWhitelist(friend); // pending items survive an ownership change
        lock.transferOwnership(stranger);
        vm.stopPrank();
        assertEq(lock.owner(), owner);
        vm.prank(stranger);
        lock.acceptOwnership();
        skip(48 hours);
        vm.prank(stranger);
        lock.addWhitelist(friend);
        vm.prank(owner);
        vm.expectRevert();
        lock.transfer(friend, 1);
    }

    // ------------------------------------------------------------------ gas griefing

    /// Many dust transfers in one window make _window() O(n): first the in-window sum loop, then (24h later) the
    /// expired-skip loop, both in one call. Measures gas per entry to extrapolate a permanent freeze.
    function test_gasGriefWindowLoop() public {
        _start();
        _whitelist(friend);
        uint256 N = 49; // fixed: at most 50 transfers in any 24 hours, so the loops stay short
        vm.startPrank(owner);
        for (uint256 i; i < N; i++) {
            lock.transfer(friend, 1);
        }
        vm.cool(address(lock)); // a real later tx starts with cold storage
        uint256 g = gasleft();
        lock.transfer(friend, 1);
        uint256 inWindow = g - gasleft();
        skip(24 hours + 1); // the window is inclusive: one second past it
        vm.cool(address(lock));
        g = gasleft();
        lock.transfer(friend, 1); // skips N+1 expired entries in one call
        uint256 expired = g - gasleft();
        vm.stopPrank();
        console2.log("entries", N);
        console2.log("gas, next transfer in same window", inWindow);
        console2.log("gas, first transfer after expiry", expired);
        console2.log("approx gas per entry (expiry loop)", expired / N);
        assertLt(expired, 500_000, "a transfer after a full window stays cheap");
        assertLt(inWindow, 500_000);
    }
}

contract Reenterer {
    TreasuryLock lock;
    address to;

    constructor(TreasuryLock l, address t) {
        lock = l;
        to = t;
    }

    function transfer(address, uint256) external returns (bool) {
        lock.transfer(to, lock.dailyLimit());
        return true;
    }
}

contract Forwarder {
    address immutable boss;

    constructor(address b) {
        boss = b;
    }

    function forward(IERC20 t, address to, uint256 a) external {
        require(msg.sender == boss);
        t.transfer(to, a);
    }
}

contract DevVestingReviewTest is Test {
    ICapsFull constant CAPS = ICapsFull(0xA8614a2307c7Abb82Db0AB5193391deD5Beb6eF9);
    address dev = makeAddr("dev");
    address newDev = makeAddr("newDev");
    address stranger = makeAddr("stranger");
    DevVesting v;
    uint256 constant AMT = 5_000_000e18;
    uint256 deployedAt;

    function setUp() public {
        vm.createSelectFork(vm.envString("ROBINHOOD_RPC_URL"));
        v = new DevVesting(dev);
        deployedAt = block.timestamp;
        deal(address(CAPS), address(v), AMT, true);
    }

    function test_schedule() public {
        assertEq(v.start(), deployedAt + 182 days);
        assertEq(v.duration(), 365 days);
        assertEq(v.owner(), dev);

        vm.warp(deployedAt + 182 days);
        assertEq(v.releasable(address(CAPS)), 0);
        v.release(address(CAPS)); // anyone, no-op
        assertEq(CAPS.balanceOf(dev), 0);

        vm.warp(deployedAt + 182 days + 1);
        assertEq(v.releasable(address(CAPS)), AMT / 365 days);

        vm.warp(deployedAt + 182 days + 182 days + 12 hours);
        vm.prank(stranger);
        v.release(address(CAPS));
        assertEq(CAPS.balanceOf(dev), AMT / 2);

        vm.warp(deployedAt + 182 days + 365 days);
        v.release(address(CAPS));
        assertEq(CAPS.balanceOf(dev), AMT);
        assertEq(CAPS.balanceOf(address(v)), 0);
    }

    function testFuzz_neverAheadOfSchedule(uint256 dt) public {
        dt = bound(dt, 0, 600 days);
        vm.warp(deployedAt + dt);
        v.release(address(CAPS));
        uint256 expected;
        if (dt >= 182 days + 365 days) expected = AMT;
        else if (dt > 182 days) expected = AMT * (dt - 182 days) / 365 days;
        assertEq(CAPS.balanceOf(dev), expected);
    }

    function test_ownershipTwoStepNoRenounce() public {
        vm.prank(dev);
        vm.expectRevert(DevVesting.CannotRenounce.selector);
        v.renounceOwnership();

        vm.prank(stranger);
        vm.expectRevert();
        v.transferOwnership(stranger);

        vm.prank(dev);
        v.transferOwnership(newDev);
        assertEq(v.owner(), dev);
        assertEq(v.pendingOwner(), newDev);
        vm.prank(stranger);
        vm.expectRevert();
        v.acceptOwnership();
        vm.prank(newDev);
        v.acceptOwnership();
        assertEq(v.owner(), newDev);

        // hand-over does not reset or speed up the schedule
        vm.warp(deployedAt + 182 days + 73 days);
        v.release(address(CAPS));
        assertEq(CAPS.balanceOf(newDev), AMT * 73 days / 365 days);
        assertEq(CAPS.balanceOf(dev), 0);
    }

    /// transferOwnership(0) only clears the pending owner; owner can never become 0.
    function test_transferToZeroIsCancel() public {
        vm.startPrank(dev);
        v.transferOwnership(newDev);
        v.transferOwnership(address(0));
        vm.stopPrank();
        assertEq(v.owner(), dev);
        assertEq(v.pendingOwner(), address(0));
    }

    /// Tokens added late follow the same curve retroactively (a donation after the end is releasable at once).
    function test_lateTopUpVestsRetroactively() public {
        vm.warp(deployedAt + 182 days + 365 days / 2);
        deal(address(CAPS), address(v), 2 * AMT, true);
        assertEq(v.releasable(address(CAPS)), AMT);
    }

    function test_eth() public {
        vm.deal(address(this), 1 ether);
        (bool ok,) = address(v).call{value: 1 ether}("");
        assertTrue(ok);
        vm.warp(deployedAt + 182 days);
        v.release();
        assertEq(dev.balance, 0);
        vm.warp(deployedAt + 182 days + 365 days);
        v.release();
        assertEq(dev.balance, 1 ether);
    }
}
