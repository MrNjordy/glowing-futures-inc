// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test, console2} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

interface IFundVault {
    function redeem(uint256 amount, address recipient, address[] calldata tokens, uint256[] calldata minAmounts, uint256 deadline)
        external;
}

interface IMine {
    function effectiveTotalSupply() external view returns (uint256);
}

/// @notice Fork test: how the GlazeCorp fund vault redeems: what it divides by, how it takes CAPS, what it pays.
///         Run with: forge test --match-path test/fork/FundVaultProbe.t.sol --fork-url $ROBINHOOD_RPC_URL -vv
contract FundVaultProbeForkTest is Test {
    address constant VAULT = 0xC1ef638D273dA79f3c2a51652eE0FE3b9F490FEe;
    address constant CAPS = 0xA8614a2307c7Abb82Db0AB5193391deD5Beb6eF9;
    address constant MINE = 0x01AFa96Afccde2039073039B00A9631b74aE7465;
    address constant HOLDER = 0x8366a39CC670B4001A1121B8F6A443A643e40951;

    address constant OKLO = 0x8B2f88497f15A18E9D4FFa1a8fFB8538399aE774;
    address constant LMT = 0x329fcACEb9AD6F9580DD5F643fed0646900D043c;
    address constant PLTR = 0x894E1EC2D74FFE5AEF8Dc8A9e84686acCB964F2A;
    address constant NNE = 0xBEF75684C43c4ea7BD18Dd532a2244674Ee8b926;
    address constant ANT = 0xbbB6c29bCc3a1028A2B54310DF73F4F7A3bcB373;
    address constant LP = 0xDF49f9B857E0f32Cf0056cBe3c1C6177fe7F4288;

    function setUp() public {
        vm.createSelectFork(vm.envString("ROBINHOOD_RPC_URL"));
    }

    function _supplyFromMine() internal view returns (uint256) {
        return IMine(MINE).effectiveTotalSupply();
    }

    function _tokens() internal pure returns (address[] memory t) {
        t = new address[](6);
        (t[0], t[1], t[2], t[3], t[4], t[5]) = (OKLO, LMT, PLTR, NNE, ANT, LP);
        // the vault wants the list in ascending address order
        for (uint256 i = 1; i < t.length; i++) {
            for (uint256 j = i; j > 0 && t[j] < t[j - 1]; j--) (t[j], t[j - 1]) = (t[j - 1], t[j]);
        }
    }

    function test_probeRedeem() public {
        address[] memory t = _tokens();
        uint256 amount = IERC20(CAPS).balanceOf(HOLDER) / 10;
        require(amount > 0, "holder empty");
        uint256 supplyBefore = IERC20(CAPS).totalSupply();
        uint256 mineSupply = _supplyFromMine();
        console2.log("CAPS totalSupply", supplyBefore);
        console2.log("mine effectiveTotalSupply", mineSupply);
        console2.log("vault CAPS      ", IERC20(CAPS).balanceOf(VAULT));
        console2.log("redeem amount   ", amount);

        uint256[] memory vb = new uint256[](t.length);
        for (uint256 i; i < t.length; i++) vb[i] = IERC20(t[i]).balanceOf(VAULT);

        address to = makeAddr("recipient");
        vm.startPrank(HOLDER);
        IERC20(CAPS).approve(VAULT, amount);
        IFundVault(VAULT).redeem(amount, to, t, new uint256[](t.length), block.timestamp + 1);
        vm.stopPrank();

        console2.log("supply drop     ", supplyBefore - IERC20(CAPS).totalSupply());
        console2.log("holder allowance left", IERC20(CAPS).allowance(HOLDER, VAULT));
        for (uint256 i; i < t.length; i++) {
            uint256 got = IERC20(t[i]).balanceOf(to);
            if (got == 0) {
                console2.log("token paid nothing", t[i]);
                continue;
            }
            // implied denominator = amount * vaultBalance / paid
            console2.log("token / implied denominator", t[i], amount * vb[i] / got);
            assertApproxEqRel(amount * vb[i] / got, mineSupply, 1e9); // the mine's effective supply, to 1e-9
        }
        assertEq(supplyBefore - IERC20(CAPS).totalSupply(), amount, "the vault burns exactly the CAPS redeemed");
    }

    function test_rejectsCapsAndUnsortedLists() public {
        uint256 amount = 1e18;
        vm.startPrank(HOLDER);
        IERC20(CAPS).approve(VAULT, amount);
        address[] memory one = new address[](1);
        one[0] = CAPS;
        vm.expectRevert(); // the vault's own CAPS can't be redeemed
        IFundVault(VAULT).redeem(amount, HOLDER, one, new uint256[](1), block.timestamp + 1);
        address[] memory two = new address[](2);
        (two[0], two[1]) = (OKLO, LMT); // descending
        vm.expectRevert();
        IFundVault(VAULT).redeem(amount, HOLDER, two, new uint256[](2), block.timestamp + 1);
        vm.stopPrank();
    }
}
