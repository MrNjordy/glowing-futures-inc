// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {ReactorsForkTest} from "./Reactors.t.sol";

interface IPosmX {
    function modifyLiquidities(bytes calldata, uint256) external payable;
}

/// A stranger cannot increase (and so collect the fees of) the vault's position: v4 checks approval on increase.
contract ThirdPartyIncreaseTest is ReactorsForkTest {
    function test_StrangerCannotIncreaseVaultPosition() public {
        bytes[] memory params = new bytes[](2);
        params[0] = abi.encode(NNE_POSITION, uint256(1e10), type(uint128).max, type(uint128).max, bytes(""));
        params[1] = abi.encode(USDG, NNE, alice);
        vm.prank(alice);
        vm.expectRevert();
        IPosmX(POSM).modifyLiquidities(abi.encode(abi.encodePacked(uint8(0x00), uint8(0x11)), params), block.timestamp);
    }
}
