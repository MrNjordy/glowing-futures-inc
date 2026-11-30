// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Script, console2} from "forge-std/Script.sol";

import {AuctionFiller} from "../src/AuctionFiller.sol";

/// @notice Deploys the Auction Filler, which lets anyone fill the fund's auctions paying in USDG.
///         It holds nothing and has no owner, so any wallet can deploy it. Put the address in
///         `filler` in website/index.html afterwards.
///
///         forge script script/DeployFiller.s.sol --rpc-url robinhood --broadcast --account <keystore>
contract DeployFiller is Script {
    address internal constant USDG = 0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168;
    address internal constant PERIPHERY = 0xFc3268a6723C00F016C25648e1aB57db7F993f11;
    address internal constant ROUTER = 0x204FAca1764B154221e35c0d20aBb3c525710498;
    address internal constant PERMIT2 = 0x000000000022D473030F116dDEE9F6B43aC78BA3;
    uint256 internal constant LAUNCH_ID = 35;

    function run() external returns (AuctionFiller filler) {
        vm.startBroadcast();
        filler = new AuctionFiller(USDG, PERIPHERY, ROUTER, PERMIT2, LAUNCH_ID);
        vm.stopBroadcast();
        console2.log("AuctionFiller", address(filler));
    }
}
