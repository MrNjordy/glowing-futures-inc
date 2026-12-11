// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";

/// @title LP Farm
/// @author Glowing Futures Inc.
/// @notice Stake the CAPS/WETH full-range LP token and earn CAPS. Rewards stream at a fixed daily rate
///         (500,000 CAPS a day to begin with), shared by stake, until the funded CAPS run out. Nothing is locked:
///         withdraw and claim at any time.
/// @dev StakingRewards maths, funded by amount rather than by period: the contract holds `rewardsRemaining`
///      (funded, not yet streamed) and streams `dailyRate` of it per day. Funding adds to the remainder, so the rate
///      stays the same and the end date moves out. While nothing is staked, nothing streams: the remainder waits.
///
///      The owner can fund, change the daily rate going forward (never above MAX_DAILY_RATE) and send back other
///      tokens sent here by mistake. The owner can never move staked LP tokens or CAPS: CAPS only leave as rewards.
///      Ownership moves in two steps and cannot be renounced.
contract LPFarm is Ownable2Step, ReentrancyGuard {
    using SafeERC20 for IERC20;

    /// @notice The daily rate can never be set above this.
    uint256 public constant MAX_DAILY_RATE = 2_000_000e18;
    uint256 private constant PRECISION = 1e18;

    IERC20 public immutable stakingToken;
    IERC20 public immutable rewardsToken;

    /// @notice CAPS streamed per day while anything is staked.
    uint256 public dailyRate;
    /// @notice Funded CAPS not yet streamed.
    uint256 public rewardsRemaining;
    uint256 public lastUpdateTime;
    uint256 public rewardPerTokenStored;

    uint256 public totalSupply;
    mapping(address account => uint256) public balanceOf;
    mapping(address account => uint256) public userRewardPerTokenPaid;
    mapping(address account => uint256) public rewards;

    event Staked(address indexed user, uint256 amount);
    event Withdrawn(address indexed user, uint256 amount);
    event EmergencyWithdrawn(address indexed user, uint256 amount, uint256 forfeited);
    event RewardPaid(address indexed user, uint256 reward);
    event Funded(address indexed from, uint256 amount, uint256 rewardsRemaining);
    event DailyRateSet(uint256 dailyRate);
    event Recovered(address indexed token, address indexed to, uint256 amount);

    error ZeroAmount();
    error InsufficientBalance();
    error RateTooHigh();
    error ProtectedToken();
    error CannotRenounce();
    error ZeroAddress();

    constructor(address stakingToken_, address rewardsToken_, uint256 dailyRate_, address owner_)
        Ownable(owner_)
    {
        if (stakingToken_ == rewardsToken_) revert ProtectedToken();
        if (dailyRate_ > MAX_DAILY_RATE) revert RateTooHigh();
        stakingToken = IERC20(stakingToken_);
        rewardsToken = IERC20(rewardsToken_);
        dailyRate = dailyRate_;
        lastUpdateTime = block.timestamp;
        emit DailyRateSet(dailyRate_);
    }

    // ---------------------------------------------------------------------------------------------------------
    // Views
    // ---------------------------------------------------------------------------------------------------------

    /// @notice CAPS that would be streamed if rewards were settled now.
    function pendingStream() public view returns (uint256 streamed) {
        if (totalSupply == 0) return 0;
        streamed = ((block.timestamp - lastUpdateTime) * dailyRate) / 1 days;
        if (streamed > rewardsRemaining) streamed = rewardsRemaining;
    }

    function rewardPerToken() public view returns (uint256) {
        uint256 supply = totalSupply;
        if (supply == 0) return rewardPerTokenStored;
        return rewardPerTokenStored + (pendingStream() * PRECISION) / supply;
    }

    function earned(address account) public view returns (uint256) {
        return rewards[account] + (balanceOf[account] * (rewardPerToken() - userRewardPerTokenPaid[account]))
            / PRECISION;
    }

    /// @notice When the funded CAPS run out at the current rate, if stakes stay above zero the whole time.
    ///         Zero when the rate is zero or nothing is left.
    function periodFinish() external view returns (uint256) {
        uint256 left = rewardsRemaining - pendingStream();
        if (dailyRate == 0 || left == 0) return 0;
        return block.timestamp + (left * 1 days + dailyRate - 1) / dailyRate;
    }

    // ---------------------------------------------------------------------------------------------------------
    // Staker actions
    // ---------------------------------------------------------------------------------------------------------

    function stake(uint256 amount) external nonReentrant {
        _stake(msg.sender, amount);
    }

    /// @notice Stake LP tokens taken from the caller for `account` (used by the zap). The stake and its rewards are
    ///         `account`'s alone.
    function stakeFor(address account, uint256 amount) external nonReentrant {
        if (account == address(0)) revert ZeroAddress();
        _stake(account, amount);
    }

    function withdraw(uint256 amount) public nonReentrant {
        if (amount == 0) revert ZeroAmount();
        _update(msg.sender);
        _withdraw(msg.sender, amount);
    }

    function getReward() public nonReentrant {
        _update(msg.sender);
        _payReward(msg.sender);
    }

    /// @notice Withdraw everything and claim.
    function exit() external nonReentrant {
        _update(msg.sender);
        uint256 balance = balanceOf[msg.sender];
        if (balance != 0) _withdraw(msg.sender, balance);
        _payReward(msg.sender);
    }

    /// @notice Take the LP tokens back without settling rewards first. Unclaimed CAPS are forfeited: everything
    ///         already booked (settled, or streamed up to the last update) goes back into the stream; the stream
    ///         since the last update goes to the other stakers. Use only if a normal withdraw fails.
    /// @dev Uses stored values only (no _update), so it works even if streaming maths ever reverted.
    function emergencyWithdraw() external nonReentrant {
        uint256 balance = balanceOf[msg.sender];
        if (balance == 0) revert ZeroAmount();
        uint256 stored = rewardPerTokenStored;
        uint256 forfeited =
            rewards[msg.sender] + (balance * (stored - userRewardPerTokenPaid[msg.sender])) / PRECISION;
        balanceOf[msg.sender] = 0;
        rewards[msg.sender] = 0;
        userRewardPerTokenPaid[msg.sender] = stored;
        rewardsRemaining += forfeited;
        totalSupply -= balance;
        stakingToken.safeTransfer(msg.sender, balance);
        emit EmergencyWithdrawn(msg.sender, balance, forfeited);
    }

    // ---------------------------------------------------------------------------------------------------------
    // Owner
    // ---------------------------------------------------------------------------------------------------------

    /// @notice Add CAPS to the stream (pulled from the caller). The rate stays; the end date moves out.
    function fund(uint256 amount) external onlyOwner nonReentrant {
        if (amount == 0) revert ZeroAmount();
        _update(address(0));
        uint256 before = rewardsToken.balanceOf(address(this));
        rewardsToken.safeTransferFrom(msg.sender, address(this), amount);
        uint256 received = rewardsToken.balanceOf(address(this)) - before;
        rewardsRemaining += received;
        emit Funded(msg.sender, received, rewardsRemaining);
    }

    /// @notice Change the daily rate from now on. Rewards up to now are settled at the old rate. Zero pauses.
    function setDailyRate(uint256 newDailyRate) external onlyOwner {
        if (newDailyRate > MAX_DAILY_RATE) revert RateTooHigh();
        _update(address(0));
        dailyRate = newDailyRate;
        emit DailyRateSet(newDailyRate);
    }

    /// @notice Send back a token sent here by mistake. Never the LP token or CAPS.
    function recover(address token, address to, uint256 amount) external onlyOwner {
        if (token == address(stakingToken) || token == address(rewardsToken)) revert ProtectedToken();
        IERC20(token).safeTransfer(to, amount);
        emit Recovered(token, to, amount);
    }

    function renounceOwnership() public pure override {
        revert CannotRenounce();
    }

    // ---------------------------------------------------------------------------------------------------------
    // Internal
    // ---------------------------------------------------------------------------------------------------------

    function _update(address account) internal {
        uint256 supply = totalSupply;
        if (supply != 0) {
            uint256 streamed = pendingStream();
            if (streamed != 0) {
                rewardsRemaining -= streamed;
                rewardPerTokenStored += (streamed * PRECISION) / supply;
            }
        }
        lastUpdateTime = block.timestamp;
        if (account != address(0)) {
            rewards[account] = earned(account);
            userRewardPerTokenPaid[account] = rewardPerTokenStored;
        }
    }

    /// @dev Takes the LP tokens from the caller and credits `account` with what arrived.
    function _stake(address account, uint256 amount) internal {
        if (amount == 0) revert ZeroAmount();
        _update(account);
        uint256 before = stakingToken.balanceOf(address(this));
        stakingToken.safeTransferFrom(msg.sender, address(this), amount);
        uint256 received = stakingToken.balanceOf(address(this)) - before;
        if (received == 0) revert ZeroAmount();
        totalSupply += received;
        balanceOf[account] += received;
        emit Staked(account, received);
    }

    function _withdraw(address account, uint256 amount) internal {
        uint256 balance = balanceOf[account];
        if (amount > balance) revert InsufficientBalance();
        balanceOf[account] = balance - amount;
        totalSupply -= amount;
        stakingToken.safeTransfer(account, amount);
        emit Withdrawn(account, amount);
    }

    function _payReward(address account) internal {
        uint256 reward = rewards[account];
        if (reward == 0) return;
        rewards[account] = 0;
        rewardsToken.safeTransfer(account, reward);
        emit RewardPaid(account, reward);
    }
}
