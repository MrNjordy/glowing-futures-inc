// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {LPFarm} from "../../src/LPFarm.sol";
import {LPZap} from "../../src/LPZap.sol";

/// @notice Independent review fork tests for LPZap.
contract ReentrantCaller {
    LPZap zap;
    bool public tried;
    bool public reentered;

    constructor(LPZap z) {
        zap = z;
    }

    function go(LPZap.Leg[] calldata legs, LPZap.AddParams calldata p) external payable {
        zap.zap{value: msg.value}(address(0), msg.value, 0, legs, p);
    }

    receive() external payable {
        if (msg.sender == address(zap) && !tried) {
            tried = true;
            try zap.zap{value: 0}(
                address(0), 0, 0, new LPZap.Leg[](0), LPZap.AddParams(0, 0, 0, block.timestamp)
            ) returns (
                uint256
            ) {
                reentered = true;
            } catch {}
        }
    }
}

contract LPZapReviewTest is Test {
    address constant LP = 0xDF49f9B857E0f32Cf0056cBe3c1C6177fe7F4288;
    address constant CAPS = 0xA8614a2307c7Abb82Db0AB5193391deD5Beb6eF9;
    address constant WETH = 0x0Bd7D308f8E1639FAb988df18A8011f41EAcAD73;
    address constant USDG = 0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168;
    address constant HOOK = 0x07B80789253aE7a4c5BC3d56B84Ac9e639F92800;
    address constant ROUTER = 0x204FAca1764B154221e35c0d20aBb3c525710498;
    address constant PERMIT2 = 0x000000000022D473030F116dDEE9F6B43aC78BA3;
    address constant FUND_VAULT = 0xC1ef638D273dA79f3c2a51652eE0FE3b9F490FEe;

    bytes1 constant V4_SWAP = 0x10;
    bytes1 constant PERMIT2_TRANSFER_FROM = 0x02;
    uint8 constant SWAP_EXACT_IN_SINGLE = 0x06;
    uint8 constant SETTLE_ALL = 0x0c;
    uint8 constant TAKE = 0x0e;

    struct PoolKey {
        address currency0;
        address currency1;
        uint24 fee;
        int24 tickSpacing;
        address hooks;
    }

    struct ExactInputSingleParams {
        PoolKey poolKey;
        bool zeroForOne;
        uint128 amountIn;
        uint128 amountOutMinimum;
        uint256 maxHopPriceX36;
        bytes hookData;
    }

    LPFarm farm;
    LPZap zapper;
    address owner = makeAddr("owner");
    address alice = makeAddr("alice");
    address eve = makeAddr("eve");

    function setUp() public {
        vm.createSelectFork(vm.envString("ROBINHOOD_RPC_URL"));
        farm = new LPFarm(LP, CAPS, 500_000e18, owner);
        zapper = new LPZap(address(farm), HOOK, LP, WETH, CAPS, ROUTER, PERMIT2);
        deal(CAPS, owner, 15_000_000e18, true);
        vm.startPrank(owner);
        IERC20(CAPS).approve(address(farm), type(uint256).max);
        farm.fund(15_000_000e18);
        vm.stopPrank();
        vm.deal(alice, 10 ether);
        vm.deal(eve, 10 ether);
    }

    function _swap(bool zeroForOne, uint256 amt) internal view returns (LPZap.Leg memory) {
        (address i, address o) = zeroForOne ? (WETH, CAPS) : (CAPS, WETH);
        bytes[] memory params = new bytes[](3);
        params[0] = abi.encode(
            ExactInputSingleParams(PoolKey(WETH, CAPS, 10_000, 60, HOOK), zeroForOne, uint128(amt), 0, 0, "")
        );
        params[1] = abi.encode(i, amt);
        params[2] = abi.encode(o, address(zapper), uint256(0));
        bytes[] memory inputs = new bytes[](1);
        inputs[0] = abi.encode(abi.encodePacked(SWAP_EXACT_IN_SINGLE, SETTLE_ALL, TAKE), params);
        return LPZap.Leg(i, amt, abi.encodePacked(V4_SWAP), inputs);
    }

    /// A "leg" that is just PERMIT2_TRANSFER_FROM of `token` from the zap to `to`.
    function _pull(address token, address to, uint256 amt) internal pure returns (LPZap.Leg memory) {
        bytes[] memory inputs = new bytes[](1);
        inputs[0] = abi.encode(token, to, uint160(amt));
        return LPZap.Leg(token, amt, abi.encodePacked(PERMIT2_TRANSFER_FROM), inputs);
    }

    function _p() internal view returns (LPZap.AddParams memory) {
        return LPZap.AddParams(0, 0, 1, block.timestamp + 600);
    }

    /// Fixed (review L-1): every leg's token is snapshotted, so a leg that pulls stray USDG reverts.
    function test_StrayUsdgCannotBeDrained() public {
        deal(USDG, address(zapper), 1000e6); // e.g. a user sent USDG instead of calling zap
        LPZap.Leg[] memory legs = new LPZap.Leg[](2);
        legs[0] = _swap(true, 0.025 ether);
        legs[1] = _pull(USDG, eve, 1000e6);
        vm.prank(eve);
        vm.expectRevert(abi.encodeWithSelector(LPZap.StrayTouched.selector, USDG));
        zapper.zap{value: 0.05 ether}(address(0), 0.05 ether, 0, legs, _p());
        assertEq(IERC20(USDG).balanceOf(address(zapper)), 1000e6);
    }

    /// Fixed (review L-1): the LP token is snapshotted too.
    function test_StrayLpCannotBeDrained() public {
        vm.prank(FUND_VAULT);
        IERC20(LP).transfer(address(zapper), 10e18);
        LPZap.Leg[] memory legs = new LPZap.Leg[](2);
        legs[0] = _swap(true, 0.025 ether);
        legs[1] = _pull(LP, eve, 10e18);
        vm.prank(eve);
        vm.expectRevert(abi.encodeWithSelector(LPZap.StrayTouched.selector, LP));
        zapper.zap{value: 0.05 ether}(address(0), 0.05 ether, 0, legs, _p());
        assertEq(IERC20(LP).balanceOf(address(zapper)), 10e18);
    }

    /// Tracked tokens are safe: pulling stray WETH or CAPS out reverts (underflow on the snapshot).
    function test_StrayWethCapsCannotBePulled() public {
        deal(WETH, address(zapper), 1 ether);
        deal(CAPS, address(zapper), 1_000_000e18, true);
        LPZap.Leg[] memory legs = new LPZap.Leg[](2);
        legs[0] = _swap(true, 0.025 ether);
        legs[1] = _pull(WETH, eve, 1 ether);
        vm.prank(eve);
        vm.expectRevert();
        zapper.zap{value: 0.05 ether}(address(0), 0.05 ether, 0, legs, _p());
        legs[1] = _pull(CAPS, eve, 1_000_000e18);
        vm.prank(eve);
        vm.expectRevert();
        zapper.zap{value: 0.05 ether}(address(0), 0.05 ether, 0, legs, _p());
    }

    /// Re-entering zap from the ETH refund is blocked (and makes the refund, so the zap, revert).
    function test_RefundReentryBlocked() public {
        ReentrantCaller c = new ReentrantCaller(zapper);
        vm.deal(address(c), 1 ether);
        LPZap.Leg[] memory legs = new LPZap.Leg[](1);
        legs[0] = _swap(true, 0.015 ether); // leaves WETH over -> ETH refund
        c.go{value: 0.05 ether}(legs, _p());
        assertTrue(c.tried());
        assertFalse(c.reentered());
        assertGt(farm.balanceOf(address(c)), 0);
        assertEq(address(zapper).balance, 0);
    }

    /// tokenIn = ETH with zero value and CAPS only: half the CAPS sold for WETH, rest added, leftovers back.
    function test_CapsOnlyZap() public {
        deal(CAPS, alice, 2_000_000e18, true);
        LPZap.Leg[] memory legs = new LPZap.Leg[](1);
        legs[0] = _swap(false, 1_000_000e18);
        vm.startPrank(alice);
        IERC20(CAPS).approve(address(zapper), type(uint256).max);
        uint256 lp = zapper.zap(address(0), 0, 2_000_000e18, legs, _p());
        vm.stopPrank();
        assertEq(farm.balanceOf(alice), lp);
        assertEq(IERC20(WETH).balanceOf(address(zapper)), 0);
        assertEq(IERC20(CAPS).balanceOf(address(zapper)), 0);
        assertEq(address(zapper).balance, 0);
    }

    /// tokenIn = CAPS (also counted via capsIn path): leftovers returned once, not twice.
    function test_TokenInCapsNoDoubleRefund() public {
        deal(CAPS, alice, 2_000_000e18, true);
        LPZap.Leg[] memory legs = new LPZap.Leg[](1);
        legs[0] = _swap(false, 1_000_000e18);
        vm.startPrank(alice);
        IERC20(CAPS).approve(address(zapper), type(uint256).max);
        zapper.zap(CAPS, 1_000_000e18, 1_000_000e18, legs, _p());
        vm.stopPrank();
        assertEq(IERC20(CAPS).balanceOf(address(zapper)), 0);
        assertLe(IERC20(CAPS).balanceOf(alice), 2_000_000e18);
    }

    /// No Permit2 allowance survives a leg for an arbitrary leg token.
    function test_NoPermit2AllowanceLeft() public {
        deal(USDG, address(zapper), 5e6);
        LPZap.Leg[] memory legs = new LPZap.Leg[](2);
        legs[0] = _swap(true, 0.025 ether);
        legs[1] = _pull(USDG, address(zapper), 1); // self-transfer, just to set and reset an allowance
        vm.prank(eve);
        zapper.zap{value: 0.05 ether}(address(0), 0.05 ether, 0, legs, _p());
        (bool ok, bytes memory r) = PERMIT2.staticcall(
            abi.encodeWithSignature("allowance(address,address,address)", address(zapper), USDG, ROUTER)
        );
        assertTrue(ok);
        (uint160 amt,,) = abi.decode(r, (uint160, uint48, uint48));
        assertEq(amt, 0);
        assertEq(IERC20(USDG).allowance(address(zapper), PERMIT2), 0);
    }
}
