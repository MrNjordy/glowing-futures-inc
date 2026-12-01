// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";

interface IBurnable {
    function burn(uint256 amount) external;
}

/// @title Treasury Lock
/// @author Glowing Futures Inc.
/// @notice Holds the company's CAPS. They can only go to whitelisted addresses, and no more than a daily limit in
///         any 24 hours. Adding an address to the whitelist is announced first and takes effect 48 hours later,
///         so anyone can review it. Any amount can be burned at any time.
///         Announcements must be acted on within 7 days of becoming ready. At most 50 transfers in any 24 hours.
/// @dev Once started, the daily limit is 1% of the balance at that moment and stays a fixed amount (it does not
///      shrink as the balance does). The owner can lower it at once, or raise it after a 48-hour notice, never
///      above 2% of that starting balance. Removing an address from the whitelist is immediate. Ownership moves in
///      two steps and cannot be renounced.
contract TreasuryLock is Ownable2Step {
    using SafeERC20 for IERC20;

    uint256 public constant TIMELOCK = 48 hours;
    uint256 public constant WINDOW = 24 hours;
    /// @notice An announcement must be acted on within this time after it becomes ready, or announced again.
    uint256 public constant APPLY_WITHIN = 7 days;
    /// @notice At most this many transfers in any 24 hours (keeps every transfer cheap to check).
    uint256 public constant MAX_TRANSFERS_PER_WINDOW = 50;

    struct Sent {
        uint64 at;
        uint192 amount;
    }

    IERC20 public immutable caps;

    /// @notice CAPS held when the lock started; the limits are fixed fractions of it.
    uint256 public startBalance;
    uint256 public startedAt;
    /// @notice Most CAPS that can leave in any 24 hours.
    uint256 public dailyLimit;
    /// @notice The daily limit can never be raised above this (2% of the starting balance).
    uint256 public maxDailyLimit;

    uint256 public pendingLimit;
    uint256 public pendingLimitReadyAt;

    mapping(address account => bool) public whitelisted;
    /// @notice When an announced address can be added (0: nothing announced).
    mapping(address account => uint256) public whitelistReadyAt;

    Sent[] internal _sent;
    uint256 internal _firstInWindow;

    event Started(uint256 startBalance, uint256 dailyLimit, uint256 maxDailyLimit);
    event Transferred(address indexed to, uint256 amount, uint256 sentInLast24h);
    event Burned(uint256 amount);
    event WhitelistAnnounced(address indexed account, uint256 readyAt);
    event WhitelistAdded(address indexed account);
    event WhitelistCancelled(address indexed account);
    event WhitelistRemoved(address indexed account);
    event LimitLowered(uint256 oldLimit, uint256 newLimit);
    event LimitRaiseAnnounced(uint256 newLimit, uint256 readyAt);
    event LimitRaised(uint256 oldLimit, uint256 newLimit);
    event LimitRaiseCancelled(uint256 newLimit);
    event Recovered(address indexed token, address indexed to, uint256 amount);

    error ZeroAddress();
    error AlreadyStarted();
    error NotStarted();
    error NothingToLock();
    error NotWhitelisted(address account);
    error AlreadyWhitelisted(address account);
    error NotAnnounced(address account);
    error TooEarly(uint256 readyAt);
    error Lapsed(uint256 lapsedAt);
    error TooManyTransfers();
    error BalanceBelowExpected(uint256 balance, uint256 expected);
    error OverDailyLimit(uint256 amount, uint256 available);
    error BadLimit();
    error NothingPending();
    error ZeroAmount();
    error NotCaps();
    error CannotRenounce();

    constructor(address caps_, address owner_) Ownable(owner_) {
        if (caps_ == address(0)) revert ZeroAddress();
        caps = IERC20(caps_);
    }

    // ---------------------------------------------------------------- start

    /// @notice Starts the lock once the CAPS are in: fixes the daily limit at 1% of the balance now (2% at most later).
    /// @param expectedBalance The CAPS you expect to be locked; starting refuses if less is here (so it cannot be
    ///        started too early by mistake, which would fix the limit near zero).
    function start(uint256 expectedBalance) external onlyOwner {
        if (startedAt != 0) revert AlreadyStarted();
        if (expectedBalance == 0) revert NothingToLock();
        uint256 balance = caps.balanceOf(address(this));
        if (balance < expectedBalance) revert BalanceBelowExpected(balance, expectedBalance);
        startBalance = balance;
        startedAt = block.timestamp;
        dailyLimit = balance / 100;
        maxDailyLimit = (balance * 2) / 100;
        emit Started(balance, dailyLimit, maxDailyLimit);
    }

    // ---------------------------------------------------------------- moving CAPS

    /// @notice Sends CAPS to a whitelisted address, within the daily limit.
    function transfer(address to, uint256 amount) external onlyOwner {
        if (startedAt == 0) revert NotStarted();
        if (amount == 0) revert ZeroAmount();
        if (!whitelisted[to]) revert NotWhitelisted(to);
        (uint256 first, uint256 spent) = _window();
        if (first != _firstInWindow) _firstInWindow = first; // older transfers are never read again
        if (_sent.length - first >= MAX_TRANSFERS_PER_WINDOW) revert TooManyTransfers();
        uint256 available = dailyLimit > spent ? dailyLimit - spent : 0;
        if (amount > available) revert OverDailyLimit(amount, available);
        _sent.push(Sent({at: uint64(block.timestamp), amount: uint192(amount)}));
        caps.safeTransfer(to, amount);
        emit Transferred(to, amount, spent + amount);
    }

    /// @notice Burns any amount of the CAPS held here. Not limited.
    function burn(uint256 amount) external onlyOwner {
        if (amount == 0) revert ZeroAmount();
        IBurnable(address(caps)).burn(amount);
        emit Burned(amount);
    }

    /// @notice Sends out a token sent here by mistake. Never CAPS.
    function recover(address token, address to, uint256 amount) external onlyOwner {
        if (token == address(caps)) revert NotCaps();
        if (to == address(0)) revert ZeroAddress();
        IERC20(token).safeTransfer(to, amount);
        emit Recovered(token, to, amount);
    }

    // ---------------------------------------------------------------- whitelist

    /// @notice Announces an address; it can be added after 48 hours.
    function announceWhitelist(address account) external onlyOwner {
        if (account == address(0)) revert ZeroAddress();
        if (whitelisted[account]) revert AlreadyWhitelisted(account);
        uint256 readyAt = block.timestamp + TIMELOCK;
        whitelistReadyAt[account] = readyAt;
        emit WhitelistAnnounced(account, readyAt);
    }

    /// @notice Adds an announced address once its 48 hours have passed.
    function addWhitelist(address account) external onlyOwner {
        uint256 readyAt = whitelistReadyAt[account];
        if (readyAt == 0) revert NotAnnounced(account);
        if (block.timestamp < readyAt) revert TooEarly(readyAt);
        if (block.timestamp > readyAt + APPLY_WITHIN) revert Lapsed(readyAt + APPLY_WITHIN);
        delete whitelistReadyAt[account];
        whitelisted[account] = true;
        emit WhitelistAdded(account);
    }

    /// @notice Drops an announcement before it is added.
    function cancelWhitelist(address account) external onlyOwner {
        if (whitelistReadyAt[account] == 0) revert NotAnnounced(account);
        delete whitelistReadyAt[account];
        emit WhitelistCancelled(account);
    }

    /// @notice Removes an address at once (and any announcement for it).
    function removeWhitelist(address account) external onlyOwner {
        if (!whitelisted[account] && whitelistReadyAt[account] == 0) revert NotWhitelisted(account);
        whitelisted[account] = false;
        delete whitelistReadyAt[account];
        emit WhitelistRemoved(account);
    }

    // ---------------------------------------------------------------- daily limit

    /// @notice Lowers the daily limit, effective at once. Also cancels any announced raise.
    function lowerLimit(uint256 newLimit) external onlyOwner {
        if (startedAt == 0) revert NotStarted();
        if (newLimit >= dailyLimit) revert BadLimit();
        if (pendingLimitReadyAt != 0) {
            emit LimitRaiseCancelled(pendingLimit);
            delete pendingLimit;
            delete pendingLimitReadyAt;
        }
        emit LimitLowered(dailyLimit, newLimit);
        dailyLimit = newLimit;
    }

    /// @notice Announces a higher daily limit, at most 2% of the starting balance; it applies after 48 hours.
    function announceLimitRaise(uint256 newLimit) external onlyOwner {
        if (startedAt == 0) revert NotStarted();
        if (newLimit <= dailyLimit || newLimit > maxDailyLimit) revert BadLimit();
        pendingLimit = newLimit;
        pendingLimitReadyAt = block.timestamp + TIMELOCK;
        emit LimitRaiseAnnounced(newLimit, pendingLimitReadyAt);
    }

    /// @notice Applies the announced limit once its 48 hours have passed.
    function applyLimitRaise() external onlyOwner {
        if (pendingLimitReadyAt == 0) revert NothingPending();
        if (block.timestamp < pendingLimitReadyAt) revert TooEarly(pendingLimitReadyAt);
        if (block.timestamp > pendingLimitReadyAt + APPLY_WITHIN) revert Lapsed(pendingLimitReadyAt + APPLY_WITHIN);
        uint256 newLimit = pendingLimit;
        delete pendingLimit;
        delete pendingLimitReadyAt;
        emit LimitRaised(dailyLimit, newLimit);
        dailyLimit = newLimit;
    }

    function cancelLimitRaise() external onlyOwner {
        if (pendingLimitReadyAt == 0) revert NothingPending();
        emit LimitRaiseCancelled(pendingLimit);
        delete pendingLimit;
        delete pendingLimitReadyAt;
    }

    // ---------------------------------------------------------------- reading

    /// @notice CAPS sent in the last 24 hours.
    function sentInLast24h() external view returns (uint256) {
        (, uint256 spent) = _window();
        return spent;
    }

    /// @notice CAPS that can still be sent right now.
    function availableNow() external view returns (uint256) {
        (, uint256 spent) = _window();
        return dailyLimit > spent ? dailyLimit - spent : 0;
    }

    function transferCount() external view returns (uint256) {
        return _sent.length;
    }

    function renounceOwnership() public pure override {
        revert CannotRenounce();
    }

    /// @dev Sums the transfers of the last 24 hours, starting from the first one still inside the window.
    function _window() internal view returns (uint256 first, uint256 spent) {
        uint256 n = _sent.length;
        // The window is the last 24 hours inclusive: a transfer exactly 24 hours ago still counts
        uint256 from = block.timestamp > WINDOW ? block.timestamp - WINDOW : 0;
        first = _firstInWindow;
        while (first < n && _sent[first].at < from) first++;
        for (uint256 k = first; k < n; k++) {
            spent += _sent[k].amount;
        }
    }
}
