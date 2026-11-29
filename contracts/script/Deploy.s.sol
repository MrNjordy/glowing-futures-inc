// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Script, console2} from "forge-std/Script.sol";

import {EmployeePension} from "../src/EmployeePension.sol";
import {FeeSplitter} from "../src/FeeSplitter.sol";
import {Jackpot} from "../src/Jackpot.sol";

/// @notice Deploys the Fee Splitter, Employee Pension and Shift Jackpot and wires them together.
///         Run it from the fund owner's wallet, then point the Mine's creator fee at the splitter with
///         `FundController.setCreatorFeeRecipient(splitter)`.
///
///         forge script script/Deploy.s.sol --rpc-url robinhood --broadcast --account <keystore>
contract Deploy is Script {
    address internal constant MINE = 0x01AFa96Afccde2039073039B00A9631b74aE7465;
    address internal constant CAPS = 0xA8614a2307c7Abb82Db0AB5193391deD5Beb6eF9;
    address internal constant USDG = 0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168;

    function run() external returns (FeeSplitter splitter, EmployeePension pension, Jackpot jackpot) {
        vm.startBroadcast();
        address owner = msg.sender;

        splitter = new FeeSplitter(MINE, USDG, owner);
        pension = new EmployeePension(CAPS, USDG, address(splitter));
        jackpot = new Jackpot(MINE, USDG, owner);
        splitter.connect(address(pension), address(jackpot));

        vm.stopBroadcast();

        console2.log("FeeSplitter    ", address(splitter));
        console2.log("EmployeePension", address(pension));
        console2.log("Jackpot        ", address(jackpot));
    }
}
