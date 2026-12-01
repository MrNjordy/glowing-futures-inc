// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

import {TreasuryLock} from "../../src/TreasuryLock.sol";

/// @notice Fork tests of the Treasury Lock with the real CAPS token.
///         forge test --match-path test/fork/TreasuryLock.t.sol --fork-url $ROBINHOOD_RPC_URL
contract TreasuryLockTest is Test {
    IERC20 constant CAPS = IERC20(0xA8614a2307c7Abb82Db0AB5193391deD5Beb6eF9);
    uint256 constant AMOUNT = 10_000_000e18;
    uint256 constant ONE_PCT = 100_000e18;

    TreasuryLock lock;
    address owner = makeAddr("owner");
    address bonds = makeAddr("bonds");
    address stranger = makeAddr("stranger");

    function setUp() public {
        vm.createSelectFork(vm.envString("ROBINHOOD_RPC_URL"));
        lock = new TreasuryLock(address(CAPS), owner);
        deal(address(CAPS), address(lock), AMOUNT, true);
    }

    function _start() internal {
        vm.prank(owner);
        lock.start(AMOUNT);
    }

    function _whitelist(address a) internal {
        vm.prank(owner);
        lock.announceWhitelist(a);
        vm.warp(block.timestamp + 48 hours);
        vm.prank(owner);
        lock.addWhitelist(a);
    }

    function _send(address to, uint256 amount) internal {
        vm.prank(owner);
        lock.transfer(to, amount);
    }

    // ---- start

    function test_StartFixesLimits() public {
        _start();
        assertEq(lock.startBalance(), AMOUNT);
        assertEq(lock.dailyLimit(), ONE_PCT);
        assertEq(lock.maxDailyLimit(), 2 * ONE_PCT);
        vm.prank(owner);
        vm.expectRevert(TreasuryLock.AlreadyStarted.selector);
        lock.start(AMOUNT);
    }

    function test_StartNeedsCapsAndOwner() public {
        TreasuryLock empty = new TreasuryLock(address(CAPS), owner);
        vm.prank(owner);
        vm.expectRevert(abi.encodeWithSelector(TreasuryLock.BalanceBelowExpected.selector, 0, AMOUNT));
        empty.start(AMOUNT);
        vm.prank(owner);
        vm.expectRevert(abi.encodeWithSelector(TreasuryLock.BalanceBelowExpected.selector, AMOUNT, AMOUNT + 1));
        lock.start(AMOUNT + 1);
        vm.prank(stranger);
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, stranger));
        lock.start(AMOUNT);
    }

    function test_NoTransferBeforeStart() public {
        vm.prank(owner);
        lock.announceWhitelist(bonds);
        vm.warp(block.timestamp + 48 hours);
        vm.prank(owner);
        lock.addWhitelist(bonds);
        vm.prank(owner);
        vm.expectRevert(TreasuryLock.NotStarted.selector);
        lock.transfer(bonds, 1);
    }

    // ---- whitelist

    function test_WhitelistWaits48h() public {
        _start();
        vm.prank(owner);
        lock.announceWhitelist(bonds);
        uint256 readyAt = block.timestamp + 48 hours;
        vm.prank(owner);
        vm.expectRevert(abi.encodeWithSelector(TreasuryLock.TooEarly.selector, readyAt));
        lock.addWhitelist(bonds);
        vm.warp(readyAt - 1);
        vm.prank(owner);
        vm.expectRevert(abi.encodeWithSelector(TreasuryLock.TooEarly.selector, readyAt));
        lock.addWhitelist(bonds);
        // Not usable while only announced
        vm.prank(owner);
        vm.expectRevert(abi.encodeWithSelector(TreasuryLock.NotWhitelisted.selector, bonds));
        lock.transfer(bonds, 1);
        vm.warp(readyAt);
        vm.prank(owner);
        lock.addWhitelist(bonds);
        assertTrue(lock.whitelisted(bonds));
        _send(bonds, 1e18);
        assertEq(CAPS.balanceOf(bonds), 1e18);
    }

    function test_NotWhitelistedRefused() public {
        _start();
        vm.prank(owner);
        vm.expectRevert(abi.encodeWithSelector(TreasuryLock.NotWhitelisted.selector, stranger));
        lock.transfer(stranger, 1);
    }

    function test_CancelAndRemove() public {
        _start();
        vm.prank(owner);
        lock.announceWhitelist(bonds);
        vm.prank(owner);
        lock.cancelWhitelist(bonds);
        vm.warp(block.timestamp + 48 hours);
        vm.prank(owner);
        vm.expectRevert(abi.encodeWithSelector(TreasuryLock.NotAnnounced.selector, bonds));
        lock.addWhitelist(bonds);

        _whitelist(bonds);
        vm.prank(owner);
        lock.removeWhitelist(bonds); // immediate
        vm.prank(owner);
        vm.expectRevert(abi.encodeWithSelector(TreasuryLock.NotWhitelisted.selector, bonds));
        lock.transfer(bonds, 1);

        // Removing also drops a pending announcement
        vm.prank(owner);
        lock.announceWhitelist(stranger);
        vm.prank(owner);
        lock.removeWhitelist(stranger);
        vm.warp(block.timestamp + 48 hours);
        vm.prank(owner);
        vm.expectRevert(abi.encodeWithSelector(TreasuryLock.NotAnnounced.selector, stranger));
        lock.addWhitelist(stranger);
    }

    function test_ReannouncingRestartsTheClock() public {
        _start();
        vm.prank(owner);
        lock.announceWhitelist(bonds);
        vm.warp(block.timestamp + 47 hours);
        vm.prank(owner);
        lock.announceWhitelist(bonds); // a fresh 48 hours from now
        vm.warp(block.timestamp + 2 hours);
        vm.prank(owner);
        vm.expectRevert();
        lock.addWhitelist(bonds);
    }

    // ---- daily limit, rolling 24 hours

    function test_DailyLimitExact() public {
        _start();
        _whitelist(bonds);
        _send(bonds, ONE_PCT);
        vm.prank(owner);
        vm.expectRevert(abi.encodeWithSelector(TreasuryLock.OverDailyLimit.selector, 1, 0));
        lock.transfer(bonds, 1);
    }

    function test_RollingWindow() public {
        _start();
        _whitelist(bonds);
        _send(bonds, 60_000e18); // 0.6% at t0
        vm.warp(block.timestamp + 12 hours);
        _send(bonds, 40_000e18); // 0.4% at t0 + 12h: the full 1% is used
        assertEq(lock.availableNow(), 0);
        // Just before midnight-style resets: still nothing, the window is rolling
        vm.warp(block.timestamp + 12 hours - 1);
        assertEq(lock.availableNow(), 0);
        // Exactly 24h after the first transfer it still counts; one second later its 0.6% is free again
        vm.warp(block.timestamp + 1);
        assertEq(lock.availableNow(), 0);
        vm.warp(block.timestamp + 1);
        assertEq(lock.availableNow(), 60_000e18);
        vm.prank(owner);
        vm.expectRevert(abi.encodeWithSelector(TreasuryLock.OverDailyLimit.selector, 60_000e18 + 1, 60_000e18));
        lock.transfer(bonds, 60_000e18 + 1);
        _send(bonds, 60_000e18);
        vm.warp(block.timestamp + 12 hours);
        assertEq(lock.availableNow(), 40_000e18);
    }

    function test_NeverMoreThanLimitInAny24h(uint256 seed) public {
        _start();
        _whitelist(bonds);
        uint256[] memory at = new uint256[](40);
        uint256[] memory amt = new uint256[](40);
        uint256 n;
        for (uint256 i; i < 40; i++) {
            seed = uint256(keccak256(abi.encode(seed, i)));
            vm.warp(block.timestamp + (seed % 10 hours));
            uint256 want = (seed >> 64) % (ONE_PCT + 1);
            uint256 can = lock.availableNow();
            if (want > can) want = can;
            if (want == 0) continue;
            _send(bonds, want);
            at[n] = block.timestamp;
            amt[n] = want;
            n++;
        }
        // Every 24-hour span starting at a transfer holds at most the daily limit
        for (uint256 i; i < n; i++) {
            uint256 sum;
            for (uint256 k = i; k < n && at[k] < at[i] + 24 hours; k++) sum += amt[k];
            assertLe(sum, ONE_PCT);
        }
    }

    function test_LimitStaysFixedAsBalanceFalls() public {
        _start();
        vm.prank(owner);
        lock.burn(AMOUNT / 2);
        assertEq(lock.dailyLimit(), ONE_PCT, "1% of the starting balance, not of what is left");
        deal(address(CAPS), address(lock), CAPS.balanceOf(address(lock)) + AMOUNT, true);
        assertEq(lock.dailyLimit(), ONE_PCT, "later deposits do not change it either");
    }

    function test_LowerAtOnce_RaiseAfter48hUpTo2Pct() public {
        _start();
        vm.prank(owner);
        lock.lowerLimit(ONE_PCT / 2);
        assertEq(lock.dailyLimit(), ONE_PCT / 2);
        vm.prank(owner);
        vm.expectRevert(TreasuryLock.BadLimit.selector);
        lock.announceLimitRaise(2 * ONE_PCT + 1); // above 2%
        vm.prank(owner);
        lock.announceLimitRaise(2 * ONE_PCT);
        vm.warp(block.timestamp + 48 hours - 1);
        vm.prank(owner);
        vm.expectRevert();
        lock.applyLimitRaise();
        assertEq(lock.dailyLimit(), ONE_PCT / 2);
        vm.warp(block.timestamp + 1);
        vm.prank(owner);
        lock.applyLimitRaise();
        assertEq(lock.dailyLimit(), 2 * ONE_PCT);
        vm.prank(owner);
        vm.expectRevert(TreasuryLock.BadLimit.selector);
        lock.announceLimitRaise(2 * ONE_PCT + 1);
    }

    function test_CancelLimitRaise() public {
        _start();
        vm.prank(owner);
        lock.announceLimitRaise(15 * ONE_PCT / 10);
        vm.prank(owner);
        lock.cancelLimitRaise();
        vm.warp(block.timestamp + 48 hours);
        vm.prank(owner);
        vm.expectRevert(TreasuryLock.NothingPending.selector);
        lock.applyLimitRaise();
        assertEq(lock.dailyLimit(), ONE_PCT);
    }

    // ---- burn and other tokens

    function test_BurnAnyAmount() public {
        _start();
        uint256 supply = IERC20(address(CAPS)).totalSupply();
        vm.prank(owner);
        lock.burn(5 * ONE_PCT); // more than the daily limit
        assertEq(CAPS.balanceOf(address(lock)), AMOUNT - 5 * ONE_PCT);
        assertEq(IERC20(address(CAPS)).totalSupply(), supply - 5 * ONE_PCT, "really burned");
        vm.prank(stranger);
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, stranger));
        lock.burn(1);
    }

    function test_RecoverOtherTokensNotCaps() public {
        IERC20 usdg = IERC20(0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168);
        deal(address(usdg), address(lock), 5e6);
        vm.prank(owner);
        lock.recover(address(usdg), owner, 5e6);
        assertEq(usdg.balanceOf(owner), 5e6);
        vm.prank(owner);
        vm.expectRevert(TreasuryLock.NotCaps.selector);
        lock.recover(address(CAPS), owner, 1);
    }

    // ---- owner

    function test_OnlyOwner() public {
        _start();
        vm.startPrank(stranger);
        bytes memory err = abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, stranger);
        vm.expectRevert(err);
        lock.transfer(bonds, 1);
        vm.expectRevert(err);
        lock.announceWhitelist(stranger);
        vm.expectRevert(err);
        lock.addWhitelist(stranger);
        vm.expectRevert(err);
        lock.removeWhitelist(bonds);
        vm.expectRevert(err);
        lock.lowerLimit(0);
        vm.expectRevert(err);
        lock.announceLimitRaise(ONE_PCT + 1);
        vm.expectRevert(err);
        lock.recover(bonds, stranger, 1);
        vm.stopPrank();
    }

    function test_OwnershipTwoStepNoRenounce() public {
        vm.prank(owner);
        vm.expectRevert(TreasuryLock.CannotRenounce.selector);
        lock.renounceOwnership();
        address next = makeAddr("next");
        vm.prank(owner);
        lock.transferOwnership(next);
        assertEq(lock.owner(), owner, "nothing changes until accepted");
        vm.prank(next);
        lock.acceptOwnership();
        assertEq(lock.owner(), next);
    }

    // ---- fixes from the review

    function test_AnnouncementsLapseAfter7Days() public {
        _start();
        vm.prank(owner);
        lock.announceWhitelist(bonds);
        uint256 readyAt = block.timestamp + 48 hours;
        vm.warp(readyAt + 7 days + 1);
        vm.prank(owner);
        vm.expectRevert(abi.encodeWithSelector(TreasuryLock.Lapsed.selector, readyAt + 7 days));
        lock.addWhitelist(bonds);
        // the same goes for a limit raise
        vm.prank(owner);
        lock.announceLimitRaise(2 * ONE_PCT);
        readyAt = block.timestamp + 48 hours;
        vm.warp(readyAt + 7 days + 1);
        vm.prank(owner);
        vm.expectRevert(abi.encodeWithSelector(TreasuryLock.Lapsed.selector, readyAt + 7 days));
        lock.applyLimitRaise();
        // on the last allowed second it still works
        vm.prank(owner);
        lock.announceWhitelist(bonds);
        vm.warp(block.timestamp + 48 hours + 7 days);
        vm.prank(owner);
        lock.addWhitelist(bonds);
    }

    function test_LoweringCancelsAPendingRaise() public {
        _start();
        vm.prank(owner);
        lock.announceLimitRaise(2 * ONE_PCT);
        vm.prank(owner);
        lock.lowerLimit(1);
        vm.warp(block.timestamp + 48 hours);
        vm.prank(owner);
        vm.expectRevert(TreasuryLock.NothingPending.selector);
        lock.applyLimitRaise();
        assertEq(lock.dailyLimit(), 1);
    }

    function test_AtMost50TransfersPer24h() public {
        _start();
        _whitelist(bonds);
        for (uint256 i; i < 50; i++) _send(bonds, 1e18);
        vm.prank(owner);
        vm.expectRevert(TreasuryLock.TooManyTransfers.selector);
        lock.transfer(bonds, 1e18);
        vm.warp(block.timestamp + 24 hours + 1);
        _send(bonds, 1e18); // a new window
    }
}
