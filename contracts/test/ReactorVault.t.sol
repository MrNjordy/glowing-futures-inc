// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {IPositionManager} from "../src/ReactorBonds.sol";
import {ReactorVault} from "../src/ReactorVault.sol";
import {Tok, MockPermit2, MockRouter, MockPM} from "./ReactorBonds.t.sol";

/// Fund vault stand-in: takes the CAPS from the caller, burns them, pays the recipient 1 USDG unit per whole CAPS.
contract MockFundVault {
    Tok public caps;
    Tok public usdg;

    constructor(Tok c, Tok u) {
        caps = c;
        usdg = u;
    }

    function redeem(uint256 amount, address recipient, address[] calldata, uint256[] calldata, uint256) external {
        caps.transferFrom(msg.sender, address(this), amount);
        caps.burn(amount);
        usdg.mint(recipient, amount / 1e18);
    }
}

contract ReactorVaultTest is Test {
    Tok caps;
    Tok usdg;
    Tok nne;
    Tok oklo;
    MockPermit2 p2;
    MockRouter router;
    MockPM pm;
    MockFundVault fv;
    ReactorVault rv;

    address owner = makeAddr("owner");
    address fund = makeAddr("welfareFund");
    address bob = makeAddr("bob");
    address treasury = makeAddr("treasury");

    address[] noTokens;
    uint256[] noMins;

    function setUp() public {
        caps = new Tok("CAPS", 18);
        usdg = new Tok("USDG", 6);
        nne = new Tok("NNE", 18);
        oklo = new Tok("OKLO", 18);
        p2 = new MockPermit2();
        router = new MockRouter(p2);
        pm = new MockPM(p2);
        fv = new MockFundVault(caps, usdg);
        pm.setKey(1, address(usdg), address(nne));
        pm.setKey(2, address(oklo), address(usdg));
        rv = new ReactorVault(address(caps), address(usdg), address(fv), address(pm), address(p2), fund, owner);
        pm.setOwner(1, address(rv));
        pm.setOwner(2, address(rv));
        pm.setPrice(1, 20e6, false);
        pm.setPrice(2, 50e6, true);
        pm.setLiq(1, 1); // setPosition wants a live position
        pm.setLiq(2, 1);
        vm.startPrank(owner);
        rv.setPosition(0, 1, address(nne));
        rv.setPosition(1, 2, address(oklo));
        vm.stopPrank();
        pm.setLiq(1, 0); // the tests start from empty positions
        pm.setLiq(2, 0);

        // 1,000,000,000 CAPS: bob 10M (1%), treasury 200M, the rest elsewhere
        caps.mint(bob, 10_000_000e18);
        caps.mint(treasury, 200_000_000e18);
        caps.mint(address(1), 790_000_000e18);
        vm.prank(bob);
        caps.approve(address(rv), type(uint256).max);

        // liquidity: reactor 0 = 1,000,000 units, reactor 1 = 500,000 units
        _addLiquidity(1, 1_000_000);
        _addLiquidity(2, 500_000);
    }

    function _addLiquidity(uint256 id, uint256 l) internal {
        (address c0, address c1,,,) = pm.keys(id);
        Tok(c0).mint(address(this), l);
        Tok(c1).mint(address(this), l);
        ERC20(c0).approve(address(p2), l);
        ERC20(c1).approve(address(p2), l);
        bytes[] memory params = new bytes[](2);
        params[0] = abi.encode(id, l, uint128(l), uint128(l), bytes(""));
        params[1] = abi.encode(c0, c1);
        pm.modifyLiquidities(abi.encode(abi.encodePacked(uint8(0x00), uint8(0x0d)), params), block.timestamp);
    }

    function _redeem(address who, uint256 amount) internal returns (uint256[3] memory) {
        uint256[3] memory mins;
        vm.prank(who);
        return rv.redeem(amount, noTokens, noMins, mins, block.timestamp);
    }

    function test_RedeemPaysShareOfBothReactorsAndTheVault() public {
        uint256[3] memory out = _redeem(bob, 10_000_000e18); // 1%
        assertEq(rv.liquidityOf(0), 990_000);
        assertEq(rv.liquidityOf(1), 495_000);
        assertEq(out[0], 10_000 + 5_000); // USDG from both pools
        assertEq(out[1], 10_000); // NNE
        assertEq(out[2], 5_000); // OKLO
        assertEq(usdg.balanceOf(bob), 15_000 + 10_000_000); // + the fund vault's payout
        assertEq(nne.balanceOf(bob), 10_000);
        assertEq(oklo.balanceOf(bob), 5_000);
        assertEq(caps.totalSupply(), 990_000_000e18); // burned once, by the fund vault
        assertEq(caps.balanceOf(address(rv)), 0);
    }

    function test_FeesGoToWelfareFundNotRedeemer() public {
        pm.setFees(1, 777, 888);
        uint256[3] memory out = _redeem(bob, 10_000_000e18);
        assertEq(usdg.balanceOf(fund), 777);
        assertEq(nne.balanceOf(fund), 888);
        assertEq(out[1], 10_000);
    }

    function test_AnyoneCanSweepFees() public {
        pm.setFees(2, 5, 6);
        rv.collectFees(1);
        assertEq(oklo.balanceOf(fund), 5);
        assertEq(usdg.balanceOf(fund), 6);
    }

    function test_SlippageProtection() public {
        uint256[3] memory mins = [uint256(15_001), 0, 0];
        vm.prank(bob);
        vm.expectRevert(abi.encodeWithSelector(ReactorVault.Slippage.selector, 0, 15_000, 15_001));
        rv.redeem(10_000_000e18, noTokens, noMins, mins, block.timestamp);
    }

    function test_RerangeKeepsEverythingInside() public {
        pm.setFees(1, 3, 4);
        vm.prank(owner);
        rv.rerange(0, -600, 600, 900_000, 1, type(uint160).max, block.timestamp);
        uint256 newId = rv.positionOf(0);
        assertEq(newId, 100);
        assertEq(rv.liquidityOf(0), 900_000);
        assertEq(pm.getPositionLiquidity(1), 0);
        // the 100,000 not put back waits here and is shared by redeemers; fees went to the fund
        assertEq(usdg.balanceOf(address(rv)), 100_000);
        assertEq(nne.balanceOf(address(rv)), 100_000);
        assertEq(usdg.balanceOf(fund), 3);

        uint256[3] memory out = _redeem(bob, 10_000_000e18);
        assertEq(out[1], 9_000 + 1_000); // 1% of the new position + 1% of what waits here
    }

    function test_RerangeOnlyInsidePriceWindow() public {
        pm.setSqrtPrice(1, 1_000);
        vm.startPrank(owner);
        vm.expectRevert(abi.encodeWithSelector(ReactorVault.PriceOutsideWindow.selector, uint160(1_000)));
        rv.rerange(0, -600, 600, 900_000, 1_001, 2_000, block.timestamp);
        vm.expectRevert(abi.encodeWithSelector(ReactorVault.PriceOutsideWindow.selector, uint160(1_000)));
        rv.rerange(0, -600, 600, 900_000, 1, 999, block.timestamp);
        vm.expectRevert(ReactorVault.BadSetting.selector); // empty window
        rv.rerange(0, -600, 600, 900_000, 2_000, 1_000, block.timestamp);
        rv.rerange(0, -600, 600, 900_000, 1_000, 1_000, block.timestamp); // inside: goes through
        vm.stopPrank();
        assertEq(rv.liquidityOf(0), 900_000);
    }

    function test_SetPositionChecks() public {
        vm.startPrank(owner);
        // can't be reactor 1's position or reactor 1's stock (reactor 0 emptied first so it may be re-set)
        rv.rerange(0, -600, 600, 1, 1, type(uint160).max, block.timestamp);
        uint256 cur = rv.positionOf(0);
        pm.setKey(cur, address(usdg), address(nne));
        vm.stopPrank();
        // drain the 1 unit of liquidity left so liquidityOf(0) == 0
        pm.setLiq(cur, 0);
        pm.setLiq(7, 1);
        vm.startPrank(owner);
        vm.expectRevert(ReactorVault.BadReactor.selector);
        rv.setPosition(0, 2, address(oklo));
        // must be owned by the vault
        pm.setKey(7, address(usdg), address(nne));
        vm.expectRevert(ReactorVault.BadReactor.selector);
        rv.setPosition(0, 7, address(nne));
        vm.stopPrank();
        assertEq(rv.positionOf(0), cur);
    }

    function test_AddLiquidityOnlyReturnsWhatItPulled() public {
        // the vault holds idle tokens; whoever is set as `bonds` can't get them out
        usdg.mint(address(rv), 1_000_000);
        nne.mint(address(rv), 1_000_000);
        vm.prank(owner);
        rv.setBonds(bob);
        vm.prank(bob);
        vm.expectRevert(); // bob sent nothing in: the pull fails
        rv.addLiquidity(0, 0, 1_000_000, 1_000_000, block.timestamp);
        assertEq(usdg.balanceOf(address(rv)), 1_000_000);
        assertEq(nne.balanceOf(address(rv)), 1_000_000);
    }

    function test_OwnerOnlyAndLivePositionCannotBeSwapped() public {
        vm.expectRevert();
        rv.rerange(0, -600, 600, 1, 1, type(uint160).max, block.timestamp);
        vm.expectRevert();
        rv.setFeeRecipient(bob);
        vm.prank(owner);
        vm.expectRevert(ReactorVault.BadSetting.selector);
        rv.setPosition(0, 2, address(oklo)); // reactor 0 still holds liquidity
        vm.prank(owner);
        vm.expectRevert(ReactorVault.CannotRenounce.selector);
        rv.renounceOwnership();
    }

    function test_ZeroAndExpired() public {
        vm.expectRevert(ReactorVault.ZeroAmount.selector);
        _redeem(bob, 0);
        uint256[3] memory mins;
        vm.prank(bob);
        vm.expectRevert(ReactorVault.Expired.selector);
        rv.redeem(1e18, noTokens, noMins, mins, block.timestamp - 1);
    }
}
