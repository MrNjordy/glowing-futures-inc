// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test, console2} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

import {LPFarm} from "../../src/LPFarm.sol";
import {LPZap} from "../../src/LPZap.sol";

interface IRouter {
    function execute(bytes calldata commands, bytes[] calldata inputs, uint256 deadline) external payable;
}

interface IPermit2Full {
    function approve(address token, address spender, uint160 amount, uint48 expiration) external;
}

/// @notice Fork tests of the LP zap + farm on the live CAPS/WETH hook pool, Universal Router and ETH/USDG pool.
///         ROBINHOOD_RPC_URL=… forge test --match-path test/fork/LPZap.t.sol
contract LPZapForkTest is Test {
    address constant LP = 0xDF49f9B857E0f32Cf0056cBe3c1C6177fe7F4288;
    address constant CAPS = 0xA8614a2307c7Abb82Db0AB5193391deD5Beb6eF9;
    address constant WETH = 0x0Bd7D308f8E1639FAb988df18A8011f41EAcAD73;
    address constant USDG = 0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168;
    address constant HOOK = 0x07B80789253aE7a4c5BC3d56B84Ac9e639F92800;
    address constant ROUTER = 0x204FAca1764B154221e35c0d20aBb3c525710498;
    address constant PERMIT2 = 0x000000000022D473030F116dDEE9F6B43aC78BA3;

    bytes1 constant V4_SWAP = 0x10;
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
    }

    // ---- leg builders (what the website will build)

    function _capsKey() internal pure returns (PoolKey memory) {
        return PoolKey(WETH, CAPS, 10_000, 60, HOOK);
    }

    /// WETH -> CAPS on the hook pool, CAPS to the zap.
    function _wethToCaps(uint256 wethIn) internal view returns (LPZap.Leg memory leg) {
        bytes[] memory params = new bytes[](3);
        params[0] = abi.encode(ExactInputSingleParams(_capsKey(), true, uint128(wethIn), 0, 0, ""));
        params[1] = abi.encode(WETH, wethIn);
        params[2] = abi.encode(CAPS, address(zapper), uint256(0));
        bytes[] memory inputs = new bytes[](1);
        inputs[0] = abi.encode(abi.encodePacked(SWAP_EXACT_IN_SINGLE, SETTLE_ALL, TAKE), params);
        leg = LPZap.Leg(WETH, wethIn, abi.encodePacked(V4_SWAP), inputs);
    }

    /// USDG -> native ETH on Uniswap's ETH/USDG 0.05% pool, ETH to the zap.
    function _usdgToEth(uint256 usdgIn) internal view returns (LPZap.Leg memory leg) {
        bytes[] memory params = new bytes[](3);
        params[0] = abi.encode(
            ExactInputSingleParams(
                PoolKey(address(0), USDG, 500, 10, address(0)), false, uint128(usdgIn), 0, 0, ""
            )
        );
        params[1] = abi.encode(USDG, usdgIn);
        params[2] = abi.encode(address(0), address(zapper), uint256(0));
        bytes[] memory inputs = new bytes[](1);
        inputs[0] = abi.encode(abi.encodePacked(SWAP_EXACT_IN_SINGLE, SETTLE_ALL, TAKE), params);
        leg = LPZap.Leg(USDG, usdgIn, abi.encodePacked(V4_SWAP), inputs);
    }

    function _params(uint256 minLiquidity) internal view returns (LPZap.AddParams memory) {
        return LPZap.AddParams(0, 0, minLiquidity, block.timestamp + 600);
    }

    function _assertZapEmpty() internal view {
        assertEq(IERC20(WETH).balanceOf(address(zapper)), 0, "weth left");
        assertEq(IERC20(CAPS).balanceOf(address(zapper)), 0, "caps left");
        assertEq(IERC20(USDG).balanceOf(address(zapper)), 0, "usdg left");
        assertEq(IERC20(LP).balanceOf(address(zapper)), 0, "lp left");
        assertEq(address(zapper).balance, 0, "eth left");
    }

    // ---- tests

    function test_AddEthAndCapsDirectly() public {
        deal(CAPS, alice, 2_000_000e18, true);
        vm.startPrank(alice);
        IERC20(CAPS).approve(address(zapper), type(uint256).max);
        uint256 ethBefore = alice.balance;
        uint256 lp = zapper.zap{value: 0.05 ether}(
            address(0), 0.05 ether, 2_000_000e18, new LPZap.Leg[](0), _params(1)
        );
        vm.stopPrank();
        assertGt(lp, 0);
        assertEq(farm.balanceOf(alice), lp, "staked for alice");
        // one side was fully used; the other came back
        uint256 ethSpent = ethBefore - alice.balance;
        uint256 capsSpent = 2_000_000e18 - IERC20(CAPS).balanceOf(alice);
        assertTrue(ethSpent == 0.05 ether || capsSpent == 2_000_000e18, "one side fully used");
        console2.log("LP", lp);
        console2.log("ETH used (wei)", ethSpent);
        console2.log("CAPS used", capsSpent / 1e18);
        _assertZapEmpty();
    }

    function test_ZapFromEthOnly() public {
        LPZap.Leg[] memory legs = new LPZap.Leg[](1);
        legs[0] = _wethToCaps(0.025 ether); // half (the 1% fee leaves a little ETH over)
        uint256 ethBefore = alice.balance;
        vm.prank(alice);
        uint256 lp = zapper.zap{value: 0.05 ether}(address(0), 0.05 ether, 0, legs, _params(1));
        assertEq(farm.balanceOf(alice), lp);
        uint256 used = ethBefore - alice.balance;
        console2.log("LP from 0.05 ETH", lp);
        console2.log("ETH refunded (wei)", 0.05 ether - used);
        assertGt(used, 0.048 ether, "almost all used");
        _assertZapEmpty();

        uint256 capsRefund = IERC20(CAPS).balanceOf(alice); // CAPS the pool didn't take came back
        console2.log("CAPS refunded", capsRefund / 1e18);
        skip(1 days);
        vm.prank(alice);
        farm.exit();
        assertApproxEqAbs(IERC20(CAPS).balanceOf(alice) - capsRefund, 500_000e18, 1e12, "earns the whole day");
        assertEq(IERC20(LP).balanceOf(alice), lp);
    }

    function test_ZapFromUsdgOnly() public {
        uint256 usdgIn = 20e6;
        deal(USDG, alice, usdgIn);
        // measure what the USDG buys, then put back the chain
        uint256 snap = vm.snapshotState();
        uint256 ethOut = _measureUsdgToEth(usdgIn);
        vm.revertToState(snap);

        LPZap.Leg[] memory legs = new LPZap.Leg[](2);
        legs[0] = _usdgToEth(usdgIn);
        legs[1] = _wethToCaps(ethOut / 2);
        uint256 ethBefore = alice.balance;
        vm.startPrank(alice);
        IERC20(USDG).approve(address(zapper), usdgIn);
        uint256 lp = zapper.zap(USDG, usdgIn, 0, legs, _params(1));
        vm.stopPrank();
        assertEq(farm.balanceOf(alice), lp);
        assertEq(IERC20(USDG).balanceOf(alice), 0, "all USDG used");
        console2.log("LP from 20 USDG", lp);
        console2.log("ETH bought (wei)", ethOut);
        console2.log("ETH refunded (wei)", alice.balance - ethBefore);
        _assertZapEmpty();
    }

    function _measureUsdgToEth(uint256 usdgIn) internal returns (uint256) {
        address m = makeAddr("measure");
        deal(USDG, m, usdgIn);
        bytes[] memory params = new bytes[](3);
        params[0] = abi.encode(
            ExactInputSingleParams(
                PoolKey(address(0), USDG, 500, 10, address(0)), false, uint128(usdgIn), 0, 0, ""
            )
        );
        params[1] = abi.encode(USDG, usdgIn);
        params[2] = abi.encode(address(0), m, uint256(0));
        bytes[] memory inputs = new bytes[](1);
        inputs[0] = abi.encode(abi.encodePacked(SWAP_EXACT_IN_SINGLE, SETTLE_ALL, TAKE), params);
        vm.startPrank(m);
        IERC20(USDG).approve(PERMIT2, usdgIn);
        IPermit2Full(PERMIT2).approve(USDG, ROUTER, uint160(usdgIn), uint48(block.timestamp));
        uint256 b = m.balance;
        IRouter(ROUTER).execute(abi.encodePacked(V4_SWAP), inputs, block.timestamp);
        vm.stopPrank();
        return m.balance - b;
    }

    function test_MinLiquidityProtects() public {
        LPZap.Leg[] memory legs = new LPZap.Leg[](1);
        legs[0] = _wethToCaps(0.025 ether);
        vm.prank(alice);
        vm.expectRevert();
        zapper.zap{value: 0.05 ether}(address(0), 0.05 ether, 0, legs, _params(1_000_000e18));
    }

    function test_DeadlineAndValueChecks() public {
        LPZap.AddParams memory p = _params(1);
        p.deadline = block.timestamp - 1;
        vm.prank(alice);
        vm.expectRevert(LPZap.Expired.selector);
        zapper.zap{value: 0.01 ether}(address(0), 0.01 ether, 0, new LPZap.Leg[](0), p);
        vm.prank(alice);
        vm.expectRevert(LPZap.BadValue.selector);
        zapper.zap{value: 0.01 ether}(address(0), 0.02 ether, 0, new LPZap.Leg[](0), _params(1));
        // ETH alone with no swap: nothing to pair it with
        vm.prank(alice);
        vm.expectRevert(LPZap.NothingAdded.selector);
        zapper.zap{value: 0.01 ether}(address(0), 0.01 ether, 0, new LPZap.Leg[](0), _params(1));
    }

    function test_RejectsStrayEth() public {
        vm.prank(alice);
        (bool ok,) = address(zapper).call{value: 1 ether}("");
        assertFalse(ok);
    }

    function test_StrayTokensNotUsedOrPaidOut() public {
        LPZap.Leg[] memory legs = new LPZap.Leg[](1);
        legs[0] = _wethToCaps(0.025 ether);
        // the same zap without strays, for reference
        uint256 snap = vm.snapshotState();
        vm.prank(alice);
        uint256 lpRef = zapper.zap{value: 0.05 ether}(address(0), 0.05 ether, 0, legs, _params(1));
        uint256 capsRef = IERC20(CAPS).balanceOf(alice);
        uint256 ethRef = alice.balance;
        vm.revertToState(snap);

        deal(CAPS, address(zapper), 1_000_000e18, true);
        deal(WETH, address(zapper), 1 ether);
        vm.prank(alice);
        uint256 lp = zapper.zap{value: 0.05 ether}(address(0), 0.05 ether, 0, legs, _params(1));
        assertEq(IERC20(CAPS).balanceOf(address(zapper)), 1_000_000e18, "stray CAPS untouched");
        assertEq(IERC20(WETH).balanceOf(address(zapper)), 1 ether, "stray WETH untouched");
        assertEq(lp, lpRef, "same LP");
        assertEq(IERC20(CAPS).balanceOf(alice), capsRef, "same CAPS refund");
        assertEq(alice.balance, ethRef, "same ETH refund");
    }

    function test_LegCannotSpendStrays() public {
        // a leg that asks for more WETH than the caller brought dips into the strays: the call reverts
        deal(WETH, address(zapper), 1 ether);
        LPZap.Leg[] memory legs = new LPZap.Leg[](1);
        legs[0] = _wethToCaps(0.5 ether);
        vm.prank(alice);
        vm.expectRevert();
        zapper.zap{value: 0.05 ether}(address(0), 0.05 ether, 0, legs, _params(1));
    }

    function test_NoAllowancesLeft() public {
        LPZap.Leg[] memory legs = new LPZap.Leg[](1);
        legs[0] = _wethToCaps(0.025 ether);
        vm.prank(alice);
        zapper.zap{value: 0.05 ether}(address(0), 0.05 ether, 0, legs, _params(1));
        assertEq(IERC20(WETH).allowance(address(zapper), PERMIT2), 0);
        assertEq(IERC20(WETH).allowance(address(zapper), HOOK), 0);
        assertEq(IERC20(CAPS).allowance(address(zapper), HOOK), 0);
        assertEq(IERC20(LP).allowance(address(zapper), address(farm)), 0);
    }
}
