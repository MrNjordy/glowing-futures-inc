// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {console2} from "forge-std/Test.sol";
import {ReactorsForkTest} from "./Reactors.t.sol";
import {ReactorBonds} from "../../src/ReactorBonds.sol";

/// Found 10 Dec: one ~$40 zap moved the thin pool ~19% and every later bond reverted. Fixed: no price band any more
/// (the credit takes the lower of keeper and pool price), so later bonds go through.
contract ZapDoSTest is ReactorsForkTest {
    function test_Attack_BigZapDoesNotBlockLaterBonds() public {
        bytes[] memory params = new bytes[](3);
        params[0] = abi.encode(
            ExactOutputSingleParams(PoolKey(USDG, NNE, 10_000, 100, address(0)), true, 5e18, 80e6, 0, "")
        );
        params[1] = abi.encode(USDG, uint256(80e6));
        params[2] = abi.encode(NNE, address(bonds), uint256(0));
        bytes[] memory inputs = new bytes[](1);
        inputs[0] = abi.encode(abi.encodePacked(uint8(0x08), uint8(0x0c), uint8(0x0e)), params);
        vm.prank(alice);
        bonds.bondWithUsdg(0, 150e6, ReactorBonds.Swap(hex"10", inputs, 5e18), posLiquidity, 0, block.timestamp);
        console2.log("pool / keeper after the zap", bonds.poolPrice(0), nnePrice);

        vm.prank(bob);
        bonds.bondWithLiquidity(0, 5e18, 50e6, posLiquidity / 10, 0, block.timestamp);
        assertGt(bonds.notes(bob)[0].amount, 0);
    }
}
