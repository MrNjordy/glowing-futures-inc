// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Ownable, Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

import {IMine} from "./interfaces/IMine.sol";

/// @title Fee Splitter
/// @author Glowing Futures Inc.
/// @notice Receives the Mine's creator fee and splits it between the Employee Pension and the Shift Jackpot.
///         `jackpotShareBps` of every distribution goes to the Jackpot and the rest to the Pension. The default is
///         half each (1% + 1% of every shift). The owner can set the Jackpot's share anywhere from 0 to 50%;
///         at 0 the whole fee goes to stakers.
/// @dev The Pension treats this contract as its Mine: it reads `claimablePayment(pension)` and calls
///      `claimPayment(pension)`. The owner can only change the split. It cannot redirect, withdraw or keep fees.
contract FeeSplitter is IMine, Ownable2Step, ReentrancyGuard {
    using SafeERC20 for IERC20;

    uint256 public constant MAX_JACKPOT_SHARE_BPS = 5000;
    uint256 private constant BPS = 10_000;
    uint256 private constant MINE_VIEW_GAS = 40_000; // keeps the Pension's view call within its own gas limit

    IMine public immutable mine;
    IERC20 public immutable usdg;

    address public pension;
    address public jackpot;
    uint256 public jackpotShareBps = 5000;
    /// @notice Jackpot share that could not be delivered yet. Sent with the next distribution.
    uint256 public jackpotOwed;

    event Connected(address pension, address jackpot);
    event Distributed(uint256 claimed, uint256 toPension, uint256 toJackpot);
    event JackpotShareChanged(uint256 oldBps, uint256 newBps);

    error AlreadyConnected();
    error NotConnected();
    error NotPension();
    error ShareTooHigh();
    error ZeroAddress();
    error RenounceDisabled();

    constructor(address mine_, address usdg_, address owner_) Ownable(owner_) {
        mine = IMine(mine_);
        usdg = IERC20(usdg_);
    }

    /// @notice One-time wiring. The Pension is deployed with this contract's address, so it comes second.
    function connect(address pension_, address jackpot_) external onlyOwner {
        if (pension != address(0)) revert AlreadyConnected();
        if (pension_ == address(0) || jackpot_ == address(0)) revert ZeroAddress();

        pension = pension_;
        jackpot = jackpot_;
        emit Connected(pension_, jackpot_);
    }

    /// @notice Sets the Jackpot's share of the fee in basis points (0 to 5,000). Fees already earned are
    ///         distributed at the old share first.
    function setJackpotShare(uint256 bps) external onlyOwner nonReentrant {
        if (bps > MAX_JACKPOT_SHARE_BPS) revert ShareTooHigh();
        if (pension != address(0)) _distribute();

        emit JackpotShareChanged(jackpotShareBps, bps);
        jackpotShareBps = bps;
    }

    /// @notice Claims the Mine's fees and splits everything held. Anyone can call it.
    function distribute() external nonReentrant {
        _distribute();
    }

    /// @notice Called by the Pension when it harvests.
    function claimPayment(address account) external nonReentrant {
        if (account != pension) revert NotPension();
        _distribute();
    }

    /// @notice What the Pension would receive if fees were distributed now.
    function claimablePayment(address account) external view returns (uint256) {
        if (account == address(0) || account != pension) return 0;

        uint256 total = _mineClaimable() + usdg.balanceOf(address(this)) - jackpotOwed;
        return total - (total * jackpotShareBps) / BPS;
    }

    /// @dev Ownership can be transferred (in two steps) but never dropped.
    function renounceOwnership() public pure override {
        revert RenounceDisabled();
    }

    function _distribute() private {
        if (pension == address(0)) revert NotConnected();

        uint256 balanceBefore = usdg.balanceOf(address(this));
        // The Mine reverts on a zero claim, hence the check. A failing Mine is skipped.
        if (_mineClaimable() > 0) {
            try mine.claimPayment(address(this)) {} catch {}
        }

        uint256 balance = usdg.balanceOf(address(this));
        uint256 claimed = balance - balanceBefore;
        uint256 fresh = balance - jackpotOwed;
        uint256 toJackpot = (fresh * jackpotShareBps) / BPS;
        uint256 toPension = fresh - toJackpot;

        if (toPension > 0) usdg.safeTransfer(pension, toPension);

        // The Jackpot's share is held back if it can't be delivered, so the Pension is always paid.
        uint256 owed = jackpotOwed + toJackpot;
        if (owed > 0) {
            jackpotOwed = owed;
            if (_tryTransfer(jackpot, owed)) jackpotOwed = 0;
        }

        if (claimed > 0 || toPension > 0 || toJackpot > 0) emit Distributed(claimed, toPension, toJackpot);
    }

    function _mineClaimable() private view returns (uint256 amount) {
        bytes memory data = abi.encodeCall(IMine.claimablePayment, (address(this)));
        (bool ok, bytes memory ret) = address(mine).staticcall{gas: MINE_VIEW_GAS}(data);
        if (ok && ret.length >= 32) amount = abi.decode(ret, (uint256));
    }

    function _tryTransfer(address to, uint256 amount) private returns (bool) {
        (bool ok, bytes memory ret) = address(usdg).call(abi.encodeCall(IERC20.transfer, (to, amount)));
        if (!ok) return false;
        if (ret.length == 0) return address(usdg).code.length > 0;
        return ret.length >= 32 && abi.decode(ret, (bool));
    }
}
