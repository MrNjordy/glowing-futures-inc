// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {SafeCast} from "@openzeppelin/contracts/utils/math/SafeCast.sol";

import {IMine} from "./interfaces/IMine.sol";

/// @title Employee Pension
/// @author Glowing Futures Inc.
/// @notice Stake CAPS and earn USDG from the Mine's creator fee. The longer a stake stays untouched, the larger
///         its share: 1x, then 1.5x after 3 days, 2x after 7, 2.5x after 14 and 3x after 28 days.
///         Any withdrawal restarts the clock, claiming never does, and adding to a stake averages its clock by
///         amount. Nothing is ever locked.
/// @dev Rewards follow the StakingRewards model (one pot, streamed over a rolling 7-day period), applied to
///      weights rather than balances: weight = balance * multiplier, with multipliers kept in tenths (10 = 1x).
///
///      Seniority steps happen without any transaction. Each step time is rounded up to the hour, and the weight
///      a stake will gain at that hour is booked in an hourly bucket flagged in a bitmap. Before any state change
///      the contract walks the flagged hours that have passed, settles rewards up to each one, then applies the
///      weight increase. Changing a stake removes its future steps and books them again from its new start.
///
///      USDG arrives from the fee source (the Mine, or the FeeSplitter in front of it). `harvest` claims it and
///      streams it together with whatever is still unpaid over the next 7 days. Every user action harvests first.
///      Calls to the fee source and USDG are gas-capped and never revert, so they can never trap stakes.
///      There is no owner.
contract EmployeePension is ReentrancyGuard {
    using SafeERC20 for IERC20;

    struct Account {
        uint128 balance;
        uint64 start; // seniority clock start, averaged on top-ups; zero when nothing is staked
        uint8 step; // seniority step already counted in totalWeight (0 to 4)
        uint256 rewardPerWeightPaid;
        uint256 rewards;
    }

    uint256 public constant REWARDS_DURATION = 7 days;
    uint256 public constant BUCKET = 1 hours;
    uint256 public constant MAX_STEP = 4;

    /// @notice New rewards below 1 USDG don't restart the 7-day stream. They top up the running period when at
    ///         least a day is left, otherwise they wait until enough has built up.
    uint256 public constant MIN_RESTART = 1e6;

    uint256 private constant RATE_PRECISION = 1e18; // rewardRate is in USDG units * 1e18 per second
    uint256 private constant RPW_PRECISION = 1e18;
    uint256 private constant ONE = RATE_PRECISION * RPW_PRECISION;
    uint256 private constant MIN_TOPUP_WINDOW = 1 days;
    uint256 private constant MINE_VIEW_GAS = 100_000;
    uint256 private constant MINE_CLAIM_GAS = 300_000;
    uint256 private constant TOKEN_VIEW_GAS = 100_000;

    IERC20 public immutable stakingToken;
    IERC20 public immutable rewardsToken;
    IMine public immutable mine;

    uint256 public periodFinish;
    uint256 public rewardRate;
    uint256 public lastUpdateTime;
    uint256 public rewardPerWeightStored;
    /// @notice USDG already streamed or owed. Anything held above this amount is new.
    uint256 public accountedRewards;

    uint256 public totalWeight;
    uint256 public totalStaked;

    uint256 public lastProcessedHour;
    mapping(uint256 hour => uint256 weight) public weightIncreaseAt;
    mapping(uint256 hour => uint256 value) public rewardPerWeightAtHour;

    mapping(address user => Account) private _accounts;
    mapping(uint256 word => uint256 flags) private _hourBitmap;

    event Staked(address indexed user, uint256 amount, uint256 newBalance, uint256 newStart);
    event Withdrawn(address indexed user, uint256 amount);
    event EmergencyWithdrawn(address indexed user, uint256 amount);
    event RewardPaid(address indexed user, uint256 reward);
    event RewardDeferred(address indexed user, uint256 reward);
    event Harvested(uint256 claimed, uint256 newRewards, uint256 rewardRate, uint256 periodFinish);
    event HarvestSkipped();

    error ZeroAmount();
    error NothingStaked();
    error InsufficientBalance();

    constructor(address stakingToken_, address rewardsToken_, address mine_) {
        stakingToken = IERC20(stakingToken_);
        rewardsToken = IERC20(rewardsToken_);
        mine = IMine(mine_);
        lastProcessedHour = block.timestamp / BUCKET;
    }

    // ---------------------------------------------------------------------------------------------------------
    // Staker actions
    // ---------------------------------------------------------------------------------------------------------

    /// @notice Stake CAPS. The new amount starts at day 0 and is averaged into the existing clock.
    function stake(uint256 amount) external nonReentrant {
        if (amount == 0) revert ZeroAmount();
        _harvest();
        _settle(msg.sender);

        Account storage account = _accounts[msg.sender];
        uint256 balance = account.balance;
        uint256 newBalance = balance + amount;
        uint256 newStart = block.timestamp;

        if (balance != 0) {
            // Seniority past the cap counts as the cap, so an old stake can't carry new CAPS past the ramp.
            uint256 age = block.timestamp - account.start;
            uint256 maxAge = timeForStep(MAX_STEP);
            if (age > maxAge) age = maxAge;
            newStart = block.timestamp - (age * balance) / newBalance;
        }

        _restart(account, newBalance, newStart);
        totalStaked += amount;

        stakingToken.safeTransferFrom(msg.sender, address(this), amount);
        emit Staked(msg.sender, amount, newBalance, newStart);
    }

    /// @notice Withdraw CAPS. Any withdrawal restarts the clock, so what remains earns 1x again.
    function withdraw(uint256 amount) external nonReentrant {
        if (amount == 0) revert ZeroAmount();
        _harvest();
        _settle(msg.sender);
        _withdraw(msg.sender, amount, false);
    }

    /// @notice Claim earned USDG.
    function getReward() external nonReentrant {
        _harvest();
        _settle(msg.sender);
        _payReward(msg.sender);
    }

    /// @notice Withdraw all CAPS and claim earned USDG.
    function exit() external nonReentrant {
        _harvest();
        _settle(msg.sender);

        uint256 balance = _accounts[msg.sender].balance;
        if (balance != 0) _withdraw(msg.sender, balance, false);
        _payReward(msg.sender);
    }

    /// @notice Withdraw all CAPS without calling the fee source or moving USDG. Earned rewards stay on record.
    function emergencyWithdraw() external nonReentrant {
        _checkpoint();
        _settle(msg.sender);

        uint256 balance = _accounts[msg.sender].balance;
        if (balance == 0) revert NothingStaked();
        _withdraw(msg.sender, balance, true);
    }

    /// @notice Pull in new fees and stream them to stakers. Anyone can call it.
    function harvest() external nonReentrant {
        _harvest();
    }

    /// @notice Process up to `maxBuckets` passed step hours. Only needed after a very long quiet period.
    function checkpoint(uint256 maxBuckets) external nonReentrant {
        _processBuckets(maxBuckets);
    }

    // ---------------------------------------------------------------------------------------------------------
    // Views
    // ---------------------------------------------------------------------------------------------------------

    /// @return balance CAPS staked
    /// @return multiplier current multiplier in tenths (10 = 1x, 30 = 3x)
    /// @return stakedSince seniority clock start, zero when nothing is staked
    /// @return nextStepAt time of the next step up, zero at the cap or when nothing is staked
    /// @return earnedNow USDG claimable now
    function accountOf(address user)
        external
        view
        returns (
            uint256 balance,
            uint256 multiplier,
            uint256 stakedSince,
            uint256 nextStepAt,
            uint256 earnedNow
        )
    {
        Account memory account = _accounts[user];
        balance = account.balance;

        if (balance != 0) {
            uint256 step = _stepAt(account.start, block.timestamp);
            multiplier = multiplierForStep(step);
            stakedSince = account.start;
            if (step < MAX_STEP) nextStepAt = _stepHour(account.start, step + 1) * BUCKET;
        }

        earnedNow = earned(user);
    }

    function balanceOf(address user) external view returns (uint256) {
        return _accounts[user].balance;
    }

    /// @notice Current earning weight of `user` (balance * multiplier in tenths).
    function weightOf(address user) external view returns (uint256) {
        return uint256(_accounts[user].balance) * multiplierOf(user);
    }

    /// @notice USDG streamed to all stakers per period at the current rate.
    function rewardForDuration() external view returns (uint256) {
        return (rewardRate * REWARDS_DURATION) / RATE_PRECISION;
    }

    /// @notice Fees waiting at the fee source, pulled in by the next harvest.
    function pendingHarvest() external view returns (uint256) {
        return _sourceClaimable();
    }

    /// @notice Current multiplier of `user` in tenths (10 = 1x), zero when nothing is staked.
    function multiplierOf(address user) public view returns (uint256) {
        Account memory account = _accounts[user];
        if (account.balance == 0) return 0;
        return multiplierForStep(_stepAt(account.start, block.timestamp));
    }

    /// @notice USDG `user` can claim right now.
    function earned(address user) public view returns (uint256 total) {
        Account memory account = _accounts[user];

        // Step hours this user has passed that have not been counted yet.
        uint256[4] memory stepHours;
        uint256 pendingSteps;
        if (account.balance != 0) {
            for (uint256 j = uint256(account.step) + 1; j <= MAX_STEP; ++j) {
                uint256 hour = _stepHour(account.start, j);
                if (hour * BUCKET > block.timestamp) break;
                stepHours[pendingSteps++] = hour;
            }
        }

        (uint256 rewardPerWeight, uint256[4] memory atStep) = _previewRewardPerWeight(stepHours, pendingSteps);

        total = account.rewards;
        uint256 paid = account.rewardPerWeightPaid;
        uint256 step = account.step;
        for (uint256 k; k < pendingSteps; ++k) {
            total += (uint256(account.balance) * multiplierForStep(step) * (atStep[k] - paid)) / ONE;
            paid = atStep[k];
            ++step;
        }
        total += (uint256(account.balance) * multiplierForStep(step) * (rewardPerWeight - paid)) / ONE;
    }

    function lastTimeRewardApplicable() public view returns (uint256) {
        return block.timestamp < periodFinish ? block.timestamp : periodFinish;
    }

    /// @notice Multiplier for steps 0 to 4, in tenths: 1x, 1.5x, 2x, 2.5x, 3x.
    function multiplierForStep(uint256 step) public pure returns (uint256) {
        return [uint256(10), 15, 20, 25, 30][step];
    }

    /// @notice Time a stake must stay untouched to reach steps 0 to 4.
    function timeForStep(uint256 step) public pure returns (uint256) {
        return [uint256(0), 3 days, 7 days, 14 days, 28 days][step];
    }

    // ---------------------------------------------------------------------------------------------------------
    // Stakes and steps
    // ---------------------------------------------------------------------------------------------------------

    function _withdraw(address user, uint256 amount, bool emergency) private {
        Account storage account = _accounts[user];
        uint256 balance = account.balance;
        if (amount > balance) revert InsufficientBalance();

        _restart(account, balance - amount, block.timestamp);
        totalStaked -= amount;

        stakingToken.safeTransfer(user, amount);
        if (emergency) emit EmergencyWithdrawn(user, amount);
        else emit Withdrawn(user, amount);
    }

    /// @dev Replaces a settled stake with `newBalance` on a clock started at `newStart`: removes its current
    ///      weight and future steps, then books the new ones.
    function _restart(Account storage account, uint256 newBalance, uint256 newStart) private {
        uint256 balance = account.balance;
        uint256 step = account.step;
        if (balance != 0) {
            _bookSteps(balance, account.start, step, false);
            totalWeight -= balance * multiplierForStep(step);
        }

        uint256 newStep;
        if (newBalance != 0) {
            newStep = _stepAt(newStart, block.timestamp);
            _bookSteps(newBalance, newStart, newStep, true);
            totalWeight += newBalance * multiplierForStep(newStep);
        }

        account.balance = SafeCast.toUint128(newBalance);
        account.start = newBalance == 0 ? 0 : uint64(newStart);
        account.step = uint8(newStep);
    }

    /// @dev Books (or removes) the weight a stake gains at each of its future step hours.
    function _bookSteps(uint256 balance, uint256 start, uint256 fromStep, bool add) private {
        for (uint256 j = fromStep + 1; j <= MAX_STEP; ++j) {
            uint256 hour = _stepHour(start, j);
            uint256 increase = balance * (multiplierForStep(j) - multiplierForStep(j - 1));
            uint256 mask = uint256(1) << (hour & 255);

            if (add) {
                weightIncreaseAt[hour] += increase;
                _hourBitmap[hour >> 8] |= mask;
            } else {
                uint256 remaining = weightIncreaseAt[hour] - increase;
                weightIncreaseAt[hour] = remaining;
                if (remaining == 0) _hourBitmap[hour >> 8] &= ~mask;
            }
        }
    }

    /// @dev Hour index at which a clock started at `start` reaches `step`.
    function _stepHour(uint256 start, uint256 step) private pure returns (uint256) {
        return (start + timeForStep(step) + BUCKET - 1) / BUCKET;
    }

    /// @dev Step reached at time `t` by a clock started at `start`.
    function _stepAt(uint256 start, uint256 t) private pure returns (uint256 step) {
        for (uint256 j = 1; j <= MAX_STEP; ++j) {
            if (_stepHour(start, j) * BUCKET > t) break;
            step = j;
        }
    }

    // ---------------------------------------------------------------------------------------------------------
    // Reward accounting
    // ---------------------------------------------------------------------------------------------------------

    function _checkpoint() private {
        _processBuckets(type(uint256).max);
        _accrue(block.timestamp);
    }

    /// @dev Walks the flagged hours that have passed: accrues up to each one, records the accumulator, then
    ///      applies that hour's weight increase.
    function _processBuckets(uint256 maxBuckets) private {
        uint256 hour = lastProcessedHour + 1;
        uint256 end = block.timestamp / BUCKET;
        uint256 processed;

        while (hour <= end && processed < maxBuckets) {
            uint256 bits = _hourBitmap[hour >> 8] >> (hour & 255);
            if (bits == 0) {
                hour = ((hour >> 8) + 1) << 8;
                continue;
            }
            while (bits & 1 == 0) {
                bits >>= 1;
                unchecked {
                    ++hour;
                }
            }
            if (hour > end) break;

            _accrue(hour * BUCKET);
            rewardPerWeightAtHour[hour] = rewardPerWeightStored;
            totalWeight += weightIncreaseAt[hour];
            unchecked {
                ++hour;
                ++processed;
            }
        }

        lastProcessedHour = hour - 1 < end ? hour - 1 : end;
    }

    function _accrue(uint256 t) private {
        uint256 applicable = t < periodFinish ? t : periodFinish;
        if (applicable <= lastUpdateTime) return;

        uint256 elapsed = applicable - lastUpdateTime;
        if (totalWeight == 0) {
            // Nobody earned this slice: release it so the next harvest streams it again.
            uint256 idle = (elapsed * rewardRate) / RATE_PRECISION;
            accountedRewards -= idle > accountedRewards ? accountedRewards : idle;
        } else {
            rewardPerWeightStored += (elapsed * rewardRate * RPW_PRECISION) / totalWeight;
        }
        lastUpdateTime = applicable;
    }

    /// @dev Brings a user's rewards and step up to date. Buckets must already be processed up to now.
    function _settle(address user) private {
        Account storage account = _accounts[user];
        uint256 balance = account.balance;
        uint256 step = account.step;
        uint256 paid = account.rewardPerWeightPaid;
        uint256 rewards = account.rewards;

        if (balance != 0) {
            for (uint256 j = step + 1; j <= MAX_STEP; ++j) {
                uint256 hour = _stepHour(account.start, j);
                if (hour > lastProcessedHour) break;

                uint256 atStep = rewardPerWeightAtHour[hour];
                rewards += (balance * multiplierForStep(step) * (atStep - paid)) / ONE;
                paid = atStep;
                step = j;
            }
            rewards += (balance * multiplierForStep(step) * (rewardPerWeightStored - paid)) / ONE;
        }

        account.step = uint8(step);
        account.rewards = rewards;
        account.rewardPerWeightPaid = rewardPerWeightStored;
    }

    /// @dev Read-only replay of `_checkpoint`. Returns the accumulator now and at each of the given hours.
    function _previewRewardPerWeight(uint256[4] memory stepHours, uint256 count)
        private
        view
        returns (uint256 rewardPerWeight, uint256[4] memory atStep)
    {
        for (uint256 k; k < count; ++k) {
            if (stepHours[k] <= lastProcessedHour) atStep[k] = rewardPerWeightAtHour[stepHours[k]];
        }

        rewardPerWeight = rewardPerWeightStored;
        uint256 last = lastUpdateTime;
        uint256 weight = totalWeight;
        uint256 hour = lastProcessedHour + 1;
        uint256 end = block.timestamp / BUCKET;

        while (hour <= end) {
            uint256 bits = _hourBitmap[hour >> 8] >> (hour & 255);
            if (bits == 0) {
                hour = ((hour >> 8) + 1) << 8;
                continue;
            }
            while (bits & 1 == 0) {
                bits >>= 1;
                unchecked {
                    ++hour;
                }
            }
            if (hour > end) break;

            (rewardPerWeight, last) = _previewAccrue(rewardPerWeight, last, weight, hour * BUCKET);
            for (uint256 k; k < count; ++k) {
                if (stepHours[k] == hour) atStep[k] = rewardPerWeight;
            }
            weight += weightIncreaseAt[hour];
            unchecked {
                ++hour;
            }
        }

        (rewardPerWeight,) = _previewAccrue(rewardPerWeight, last, weight, block.timestamp);
    }

    function _previewAccrue(uint256 rewardPerWeight, uint256 last, uint256 weight, uint256 t)
        private
        view
        returns (uint256, uint256)
    {
        uint256 applicable = t < periodFinish ? t : periodFinish;
        if (applicable <= last) return (rewardPerWeight, last);
        if (weight != 0) rewardPerWeight += ((applicable - last) * rewardRate * RPW_PRECISION) / weight;
        return (rewardPerWeight, applicable);
    }

    // ---------------------------------------------------------------------------------------------------------
    // Harvest and payouts
    // ---------------------------------------------------------------------------------------------------------

    function _harvest() private {
        uint256 claimed = _sourceClaimable();
        if (claimed > 0) {
            // The Mine reverts on a zero claim, hence the check. A failing claim is skipped, not propagated.
            bytes memory data = abi.encodeCall(IMine.claimPayment, (address(this)));
            if (!_callNoReturn(address(mine), data, MINE_CLAIM_GAS)) {
                claimed = 0;
                emit HarvestSkipped();
            }
        }

        _checkpoint();

        (bool ok, uint256 balance) = _rewardBalance();
        if (!ok || balance <= accountedRewards) return;

        uint256 newRewards = balance - accountedRewards;
        uint256 remaining = block.timestamp < periodFinish ? periodFinish - block.timestamp : 0;

        if (newRewards < MIN_RESTART) {
            // Dust tops up the running period without extending it, or waits for more.
            if (remaining < MIN_TOPUP_WINDOW) return;
            rewardRate += (newRewards * RATE_PRECISION) / remaining;
            accountedRewards = balance;
            emit Harvested(claimed, newRewards, rewardRate, periodFinish);
            return;
        }

        rewardRate = (newRewards * RATE_PRECISION + remaining * rewardRate) / REWARDS_DURATION;
        lastUpdateTime = block.timestamp;
        periodFinish = block.timestamp + REWARDS_DURATION;
        accountedRewards = balance;
        emit Harvested(claimed, newRewards, rewardRate, periodFinish);
    }

    /// @dev Pays what it safely can and keeps the rest on record. Never reverts.
    function _payReward(address user) private {
        Account storage account = _accounts[user];
        uint256 reward = account.rewards;
        if (reward == 0) return;

        (bool ok, uint256 available) = _rewardBalance();
        if (!ok) {
            emit RewardDeferred(user, reward);
            return;
        }

        uint256 amount = reward < available ? reward : available;
        if (amount > accountedRewards) amount = accountedRewards;
        if (amount == 0) {
            emit RewardDeferred(user, reward);
            return;
        }

        account.rewards = reward - amount;
        accountedRewards -= amount;

        if (!_tryTransfer(user, amount)) {
            account.rewards = reward;
            accountedRewards += amount;
            emit RewardDeferred(user, reward);
            return;
        }
        emit RewardPaid(user, amount);
    }

    // ---------------------------------------------------------------------------------------------------------
    // External calls: gas-capped, never revert
    // ---------------------------------------------------------------------------------------------------------

    function _sourceClaimable() private view returns (uint256) {
        bytes memory data = abi.encodeCall(IMine.claimablePayment, (address(this)));
        (bool ok, uint256 value) = _staticUint(address(mine), data, MINE_VIEW_GAS);
        return ok ? value : 0;
    }

    function _rewardBalance() private view returns (bool ok, uint256 balance) {
        bytes memory data = abi.encodeCall(IERC20.balanceOf, (address(this)));
        return _staticUint(address(rewardsToken), data, TOKEN_VIEW_GAS);
    }

    /// @dev Gas-capped staticcall that reads back at most 32 bytes. Returns (false, 0) on failure or short data.
    function _staticUint(address target, bytes memory data, uint256 gasLimit)
        private
        view
        returns (bool ok, uint256 value)
    {
        assembly ("memory-safe") {
            let out := mload(0x40)
            let success := staticcall(gasLimit, target, add(data, 0x20), mload(data), out, 0x20)
            if and(success, iszero(lt(returndatasize(), 0x20))) {
                ok := 1
                value := mload(out)
            }
        }
    }

    /// @dev Gas-capped call that ignores return data.
    function _callNoReturn(address target, bytes memory data, uint256 gasLimit)
        private
        returns (bool success)
    {
        assembly ("memory-safe") {
            success := call(gasLimit, target, 0, add(data, 0x20), mload(data), 0, 0)
        }
    }

    /// @dev USDG transfer that never reverts. Succeeds only with no return data (from a contract) or `true`.
    function _tryTransfer(address to, uint256 amount) private returns (bool ok) {
        bytes memory data = abi.encodeCall(IERC20.transfer, (to, amount));
        address token = address(rewardsToken);
        assembly ("memory-safe") {
            let out := mload(0x40)
            mstore(out, 0)
            let success := call(gas(), token, 0, add(data, 0x20), mload(data), out, 0x20)
            let size := returndatasize()
            ok := and(success, or(iszero(size), and(iszero(lt(size, 0x20)), eq(mload(out), 1))))
            if and(ok, iszero(size)) { ok := gt(extcodesize(token), 0) }
        }
    }
}
