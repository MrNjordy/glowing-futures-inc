// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {VestingWallet} from "@openzeppelin/contracts/finance/VestingWallet.sol";

/// @title Dev Vesting
/// @author Glowing Futures Inc.
/// @notice Holds the dev supply. Nothing can leave for the first 6 months after deployment; then it vests in a
///         straight line over 12 months. Anyone can call `release(token)` to send what has vested to the
///         beneficiary. Nobody can speed it up, take it back or move unvested tokens.
/// @dev OpenZeppelin's VestingWallet with its start set 6 months after deployment and a 12-month duration, so the
///      cliff is the lock itself and nothing vests before it. Tokens sent in at any time follow the same schedule.
///      The beneficiary is the owner: they can hand it to a new wallet in two steps (the new wallet must accept),
///      and can never give it up, which would leave the tokens unreleasable.
contract DevVesting is VestingWallet, Ownable2Step {
    uint64 public constant LOCK = 182 days;
    uint64 public constant VESTING = 365 days;

    error CannotRenounce();

    constructor(address beneficiary)
        VestingWallet(beneficiary, uint64(block.timestamp) + LOCK, VESTING)
    {}

    function renounceOwnership() public pure override {
        revert CannotRenounce();
    }

    function transferOwnership(address newOwner) public override(Ownable, Ownable2Step) onlyOwner {
        Ownable2Step.transferOwnership(newOwner);
    }

    function _transferOwnership(address newOwner) internal override(Ownable, Ownable2Step) {
        Ownable2Step._transferOwnership(newOwner);
    }
}
