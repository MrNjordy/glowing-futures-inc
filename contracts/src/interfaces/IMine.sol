// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

/// @notice Creator-fee side of the GlazeCorp Mine.
/// @dev Fees are credited to the creator-fee recipient as a pull claim. `claimPayment` can be called by anyone,
///      always pays `account`, and reverts when nothing is owed.
interface IMine {
    function claimablePayment(address account) external view returns (uint256);
    function claimPayment(address account) external;
}

/// @notice Current-shift view of the GlazeCorp Mine.
interface IMineSlot {
    struct Slot {
        uint256 epochId;
        uint256 initialPrice; // start price of the current auction: max(2 x price paid, 1 USDG)
        uint256 auctionStartedAt; // when the current miner took the shift
        uint256 tps;
        address miner;
        string message;
    }

    function slot() external view returns (Slot memory);
}
