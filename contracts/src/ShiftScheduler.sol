// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

import {IMineSlot} from "./interfaces/IMine.sol";

interface IShiftMine is IMineSlot {
    function currentPrice() external view returns (uint256);
}

interface IShiftPeriphery {
    function mine(
        uint256 launchId,
        address miner,
        uint256 expectedEpochId,
        uint256 deadline,
        uint256 maximumPayment,
        string calldata message
    ) external;
}

/// @title Shift Scheduler
/// @author Glowing Futures Inc.
/// @notice Schedule your shift: set the most you will pay for a shift, a budget and an expiry. Whenever the shift
///         price falls to your limit, anyone can take the shift in your name and is paid a small fixed tip for it.
///         It repeats, one shift at a time, until the budget runs out, the order expires or you cancel it.
///         A shift is only taken once its price has fallen to what the last worker paid (half its start price,
///         at least 30 minutes in), so nobody can push the price up to your limit and then make you buy.
/// @dev The owner's USDG stays in their wallet. They approve this contract, and each shift pulls exactly the price
///      plus the tip. The owner is the miner, so the handover and the CAPS mined go straight to them. Nothing is
///      held here between transactions and there is no admin.
contract ShiftScheduler is ReentrancyGuard {
    using SafeERC20 for IERC20;

    struct Order {
        address owner;
        uint64 expiresAt;
        bool cancelled;
        uint128 maxPrice;
        uint128 budget;
        uint32 shifts;
        string message;
    }

    uint256 public constant MAX_MESSAGE = 200;
    uint256 public constant MAX_DURATION = 365 days;
    /// @notice At most one scheduled shift per owner in this time, across all their orders, and an owner already on
    ///         shift is only re-taken once their shift has run this long. A shift bought at the limit takes about
    ///         30 minutes to fall back to it (longer if someone else takes it in between), so this never delays a
    ///         normal take; it stops a chain of takes when the price is far under the limit, including one where
    ///         someone else slips their own shift in between.
    uint256 public constant MIN_RETAKE_AGE = 20 minutes;

    IERC20 public immutable usdg;
    IShiftMine public immutable mine;
    IShiftPeriphery public immutable periphery;
    uint256 public immutable launchId;
    /// @notice USDG paid to whoever takes a scheduled shift, out of the order's budget.
    uint256 public immutable tip;

    mapping(uint256 id => Order) internal _orders;
    /// @notice When each owner last had a shift taken for them.
    mapping(address owner => uint256) public lastTakeAt;
    uint256 public orderCount;

    event OrderPlaced(
        uint256 indexed id, address indexed owner, uint256 maxPrice, uint256 budget, uint256 expiresAt, string message
    );
    event OrderCancelled(uint256 indexed id, address indexed owner);
    event ShiftTaken(
        uint256 indexed id,
        address indexed owner,
        uint256 indexed epochId,
        uint256 price,
        address taker,
        uint256 budgetLeft
    );

    error ZeroAddress();
    error BadLimit();
    error BadBudget();
    error BadExpiry();
    error MessageTooLong();
    error NotOwner();
    error OrderClosed();
    error Expired();
    error PriceAboveLimit(uint256 price, uint256 maxPrice);
    error BudgetTooLow(uint256 needed, uint256 budget);
    error PaidTooMuch(uint256 spent, uint256 price);
    error TooSoonToRetake(uint256 readyAt);
    error AboveLastPaid(uint256 price, uint256 lastPaid);

    constructor(address usdg_, address mine_, address periphery_, uint256 launchId_, uint256 tip_) {
        if (usdg_ == address(0) || mine_ == address(0) || periphery_ == address(0)) revert ZeroAddress();
        usdg = IERC20(usdg_);
        mine = IShiftMine(mine_);
        periphery = IShiftPeriphery(periphery_);
        launchId = launchId_;
        tip = tip_;
    }

    /// @notice Place an order. Approve this contract for `budget` USDG first (or before the first shift is due).
    /// @param maxPrice The most to pay for one shift, in USDG units (6 decimals).
    /// @param budget Total to spend across all shifts, tips included; at least one shift at `maxPrice` plus the tip.
    /// @param expiresAt When the order stops; at most a year away.
    /// @param message Left on each shift, like a shift message on the site.
    function place(uint256 maxPrice, uint256 budget, uint256 expiresAt, string calldata message)
        external
        returns (uint256 id)
    {
        if (maxPrice == 0 || maxPrice > type(uint128).max) revert BadLimit();
        if (budget < maxPrice + tip || budget > type(uint128).max) revert BadBudget();
        if (expiresAt <= block.timestamp || expiresAt > block.timestamp + MAX_DURATION) revert BadExpiry();
        if (bytes(message).length > MAX_MESSAGE) revert MessageTooLong();
        id = orderCount++;
        _orders[id] = Order({
            owner: msg.sender,
            expiresAt: uint64(expiresAt),
            cancelled: false,
            maxPrice: uint128(maxPrice),
            budget: uint128(budget),
            shifts: 0,
            message: message
        });
        emit OrderPlaced(id, msg.sender, maxPrice, budget, expiresAt, message);
    }

    /// @notice Stop an order. Revoking the USDG approval stops it too.
    function cancel(uint256 id) external {
        Order storage o = _orders[id];
        if (o.owner != msg.sender) revert NotOwner();
        if (o.cancelled) revert OrderClosed();
        o.cancelled = true;
        emit OrderCancelled(id, msg.sender);
    }

    /// @notice Take the shift for an order whose limit the price has reached. Anyone may call it and is paid `tip`.
    /// @return price What the shift cost the owner, before the tip.
    function take(uint256 id) external nonReentrant returns (uint256 price) {
        Order storage o = _orders[id];
        address owner = o.owner;
        if (owner == address(0) || o.cancelled) revert OrderClosed();
        if (block.timestamp > o.expiresAt) revert Expired();

        price = mine.currentPrice();
        if (price > o.maxPrice) revert PriceAboveLimit(price, o.maxPrice);
        uint256 cost = price + tip;
        if (cost > o.budget) revert BudgetTooLow(cost, o.budget);
        IShiftMine.Slot memory current = mine.slot();
        uint256 epochId = current.epochId;
        if (price > current.initialPrice / 2) revert AboveLastPaid(price, current.initialPrice / 2);
        uint256 readyAt = _readyAt(owner, current);
        if (block.timestamp < readyAt) revert TooSoonToRetake(readyAt);
        lastTakeAt[owner] = block.timestamp;

        o.budget -= uint128(cost);
        o.shifts += 1;

        uint256 start = usdg.balanceOf(address(this));
        usdg.safeTransferFrom(owner, address(this), cost);
        usdg.forceApprove(address(periphery), price);
        periphery.mine(launchId, owner, epochId, block.timestamp, price, o.message);
        usdg.forceApprove(address(periphery), 0);

        // The Mine charges the price of this block, which is what was read above; anything unspent goes back
        uint256 left = usdg.balanceOf(address(this)) - start;
        if (left < tip) revert PaidTooMuch(cost - left, price);
        uint256 unspent = left - tip;
        if (unspent > 0) {
            o.budget += uint128(unspent);
            price -= unspent;
            usdg.safeTransfer(owner, unspent);
        }
        if (tip > 0) usdg.safeTransfer(msg.sender, tip);

        emit ShiftTaken(id, owner, epochId, price, msg.sender, o.budget);
    }

    /// @dev The earliest time a shift can be taken for `owner`: 20 minutes after their last scheduled shift, and,
    ///      if they are on shift now (however they got it), 20 minutes into it.
    function _readyAt(address owner, IShiftMine.Slot memory current) private view returns (uint256 at) {
        uint256 last = lastTakeAt[owner];
        if (last != 0) at = last + MIN_RETAKE_AGE;
        if (current.miner == owner && current.auctionStartedAt + MIN_RETAKE_AGE > at) {
            at = current.auctionStartedAt + MIN_RETAKE_AGE;
        }
    }

    function getOrder(uint256 id) external view returns (Order memory) {
        return _orders[id];
    }

    /// @notice Whether `take(id)` would go through now, as far as this contract can tell (and why not).
    function ready(uint256 id) external view returns (bool, string memory) {
        Order storage o = _orders[id];
        if (o.owner == address(0) || o.cancelled) return (false, "closed");
        if (block.timestamp > o.expiresAt) return (false, "expired");
        uint256 price = mine.currentPrice();
        if (price > o.maxPrice) return (false, "price above limit");
        uint256 cost = price + tip;
        if (cost > o.budget) return (false, "budget spent");
        IShiftMine.Slot memory current = mine.slot();
        if (price > current.initialPrice / 2) return (false, "above what the last worker paid");
        if (block.timestamp < _readyAt(o.owner, current)) return (false, "on shift, too soon to retake");
        if (usdg.allowance(o.owner, address(this)) < cost) return (false, "approval too small");
        if (usdg.balanceOf(o.owner) < cost) return (false, "balance too small");
        return (true, "");
    }
}
