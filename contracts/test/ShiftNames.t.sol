// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {ShiftNames} from "../src/ShiftNames.sol";

contract ShiftNamesTest is Test {
    ShiftNames names;
    address alice = makeAddr("alice");
    address bob = makeAddr("bob");

    function setUp() public {
        names = new ShiftNames();
    }

    function _set(address who, string memory n) internal {
        vm.prank(who);
        names.setName(n);
    }

    function test_SetAndRead() public {
        _set(alice, "Vault Dweller 101");
        assertEq(names.nameOf(alice), "Vault Dweller 101");
        assertEq(names.holderOf(names.keyOf("vault dweller 101")), alice);
        address[] memory a = new address[](2);
        a[0] = alice;
        a[1] = bob;
        string[] memory got = names.namesOf(a);
        assertEq(got[0], "Vault Dweller 101");
        assertEq(got[1], "");
    }

    function test_UniqueWhateverTheCapitals() public {
        _set(alice, "Chet");
        vm.prank(bob);
        vm.expectRevert(abi.encodeWithSelector(ShiftNames.NameTaken.selector, alice));
        names.setName("CHET");
        assertFalse(names.available("chet", bob));
        assertTrue(names.available("chet", alice));
    }

    function test_ChangingFreesTheOldName() public {
        _set(alice, "Chet");
        _set(alice, "Doris");
        assertEq(names.holderOf(names.keyOf("chet")), address(0));
        _set(bob, "chet");
        assertEq(names.nameOf(bob), "chet");
    }

    function test_SameNameNewCapitals() public {
        _set(alice, "chet");
        _set(alice, "Chet");
        assertEq(names.nameOf(alice), "Chet");
        assertEq(names.holderOf(names.keyOf("CHET")), alice);
    }

    function test_ClearFreesIt() public {
        _set(alice, "Chet");
        _set(alice, "");
        assertEq(names.nameOf(alice), "");
        _set(bob, "Chet");
        assertEq(names.holderOf(names.keyOf("chet")), bob);
    }

    function test_NobodyElseCanChangeYours() public {
        _set(alice, "Chet");
        _set(bob, "Doris");
        assertEq(names.nameOf(alice), "Chet");
    }

    function test_BadNames() public {
        string[10] memory bad = [
            " Chet",
            "Chet ",
            "Chet  Lumen",
            unicode"Chét",
            "Chet<b>",
            "Chet\nLumen",
            "123456789012345678901",
            "Chet!",
            unicode"Сhet", // Cyrillic C
            " "
        ];
        for (uint256 i; i < bad.length; i++) {
            vm.prank(alice);
            vm.expectRevert(ShiftNames.BadName.selector);
            names.setName(bad[i]);
            assertFalse(names.available(bad[i], alice));
        }
    }

    function test_GoodNames() public {
        _set(alice, "12345678901234567890");
        _set(alice, "a");
        _set(alice, "Mr_Njordy-1.0");
        _set(alice, "The Overseer");
        assertEq(names.nameOf(alice), "The Overseer");
    }

    function test_FailedChangeKeepsTheOldName() public {
        _set(alice, "Chet");
        _set(bob, "Doris");
        vm.prank(alice);
        vm.expectRevert();
        names.setName("Doris");
        assertEq(names.nameOf(alice), "Chet");
        assertEq(names.holderOf(names.keyOf("chet")), alice);
    }

    function testFuzz_KeyIgnoresCapitals(uint8 seed) public view {
        bytes memory up = "SHIFT WORKER";
        bytes memory mixed = new bytes(up.length);
        for (uint256 i; i < up.length; i++) {
            mixed[i] = (seed >> (i % 8)) & 1 == 1 && up[i] != 0x20 ? bytes1(uint8(up[i]) + 32) : up[i];
        }
        assertEq(names.keyOf(string(mixed)), names.keyOf("shift worker"));
    }
}
