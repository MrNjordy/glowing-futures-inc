// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test, console2} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

import {ReactorBonds, IPositionManager, PoolPrice} from "../../src/ReactorBonds.sol";
import {ReactorVault} from "../../src/ReactorVault.sol";

interface IERC721Min {
    function ownerOf(uint256) external view returns (address);
    function safeTransferFrom(address from, address to, uint256 id) external;
}

interface IStateView {
    function getSlot0(bytes32 poolId) external view returns (uint160 sqrtPriceX96, int24 tick, uint24, uint24);
}

/// @notice Fork test: Reactor Bonds + Reactor Vault against the live fund vault, the Welfare Fund's NNE/USDG
///         position and the live Universal Router. NNE only, OKLO not set (the launch set-up).
///         Run with: forge test --match-path test/fork/Reactors.t.sol --fork-url $ROBINHOOD_RPC_URL -vv
contract ReactorsForkTest is Test {
    address constant CAPS = 0xA8614a2307c7Abb82Db0AB5193391deD5Beb6eF9;
    address constant USDG = 0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168;
    address constant NNE = 0xBEF75684C43c4ea7BD18Dd532a2244674Ee8b926;
    address constant OKLO = 0x8B2f88497f15A18E9D4FFa1a8fFB8538399aE774;
    address constant LMT = 0x329fcACEb9AD6F9580DD5F643fed0646900D043c;
    address constant PLTR = 0x894E1EC2D74FFE5AEF8Dc8A9e84686acCB964F2A;
    address constant ANT = 0xbbB6c29bCc3a1028A2B54310DF73F4F7A3bcB373;
    address constant LP = 0xDF49f9B857E0f32Cf0056cBe3c1C6177fe7F4288;
    address constant FUND_VAULT = 0xC1ef638D273dA79f3c2a51652eE0FE3b9F490FEe;
    address constant TREASURY_LOCK = 0xBB394BC14408515be572F95feEE0C15651b865F4;
    address constant WELFARE_FUND = 0x1197453c8b3e140852F8350C3AD3027e6360c15B;
    address constant POSM = 0x58daec3116aae6D93017bAAea7749052E8a04fA7;
    address constant POOL_MANAGER = 0x8366a39CC670B4001A1121B8F6A443A643e40951; // holds plenty of every token
    address constant STATE_VIEW = 0xF3334192D15450CdD385c8B70e03f9A6bD9E673b;
    address constant ROUTER = 0x204FAca1764B154221e35c0d20aBb3c525710498;
    address constant PERMIT2 = 0x000000000022D473030F116dDEE9F6B43aC78BA3;
    uint256 constant NNE_POSITION = 4_381_907; // Welfare Fund's NNE/USDG position, ticks 238300..262200
    bytes32 constant NNE_POOL_ID = 0x9b0ca1c4906f6517a12802513c3ae6f1c1e3ec47d81c6d23437fc401b6e2771b;

    bytes1 constant V4_SWAP = 0x10;
    uint8 constant SWAP_EXACT_OUT_SINGLE = 0x08;
    uint8 constant SETTLE_ALL = 0x0c;
    uint8 constant TAKE = 0x0e;

    struct PoolKey {
        address currency0;
        address currency1;
        uint24 fee;
        int24 tickSpacing;
        address hooks;
    }

    struct ExactOutputSingleParams {
        PoolKey poolKey;
        bool zeroForOne;
        uint128 amountOut;
        uint128 amountInMaximum;
        uint256 maxHopPriceX36;
        bytes hookData;
    }

    ReactorVault rv;
    ReactorBonds bonds;
    address owner = makeAddr("owner");
    address keeper = makeAddr("keeper");
    address alice = makeAddr("alice");
    address bob = makeAddr("bob");
    uint128 posLiquidity;
    uint256 nnePrice; // USDG (6 decimals) per NNE, from the pool

    function setUp() public {
        vm.createSelectFork(vm.envString("ROBINHOOD_RPC_URL"));
        rv = new ReactorVault(CAPS, USDG, FUND_VAULT, POSM, PERMIT2, WELFARE_FUND, owner);
        bonds = new ReactorBonds(CAPS, USDG, POSM, ROUTER, PERMIT2, address(rv), TREASURY_LOCK, owner, keeper);

        // the Welfare Fund hands its NNE position to the Reactor Vault
        vm.prank(WELFARE_FUND);
        IERC721Min(POSM).safeTransferFrom(WELFARE_FUND, address(rv), NNE_POSITION);
        posLiquidity = IPositionManager(POSM).getPositionLiquidity(NNE_POSITION);

        vm.startPrank(owner);
        rv.addPosition(0, NNE_POSITION, NNE);
        rv.setBonds(address(bonds));
        bonds.setReactor(0, NNE, true);
        bonds.setSplit(10_000); // NNE only
        bonds.setManualCapacity(1_000_000e18, true);
        vm.stopPrank();

        // bond CAPS (from the treasury in real life)
        vm.prank(POOL_MANAGER);
        IERC20(CAPS).transfer(address(bonds), 2_000_000e18);

        (uint160 sqrtP,,,) = IStateView(STATE_VIEW).getSlot0(NNE_POOL_ID);
        // USDG is currency0: price1/0 = sqrtP^2 / 2^192 NNE-wei per USDG-unit → USDG per NNE = 1e18 * 2^192 / sqrtP^2
        nnePrice = (uint256(1) << 192) / (uint256(sqrtP) * sqrtP / 1e18);
        console2.log("NNE price (USDG, 6 dp)", nnePrice);

        // CAPS at $0.0001, backing far below: the guard is tested on its own below
        vm.prank(keeper);
        bonds.setPrices(0.0001e18, nnePrice, 1e6, 1e6, 1e6);

        _fund(alice);
        _fund(bob);
    }

    function _fund(address who) internal {
        vm.startPrank(POOL_MANAGER);
        IERC20(USDG).transfer(who, 1_000e6);
        IERC20(NNE).transfer(who, 20e18);
        IERC20(CAPS).transfer(who, 1_000_000e18);
        vm.stopPrank();
        vm.startPrank(who);
        IERC20(USDG).approve(address(bonds), type(uint256).max);
        IERC20(NNE).approve(address(bonds), type(uint256).max);
        IERC20(CAPS).approve(address(rv), type(uint256).max);
        vm.stopPrank();
    }

    function test_BondWithLiquidity() public {
        uint128 add = posLiquidity / 10;
        uint256 u0 = IERC20(USDG).balanceOf(alice);
        uint256 n0 = IERC20(NNE).balanceOf(alice);
        vm.prank(alice);
        bonds.bondWithLiquidity(0, 5e18, 50e6, add, 0, block.timestamp);

        assertEq(IPositionManager(POSM).getPositionLiquidity(NNE_POSITION), posLiquidity + add, "liquidity added");
        uint256 usdgUsed = u0 - IERC20(USDG).balanceOf(alice);
        uint256 nneUsed = n0 - IERC20(NNE).balanceOf(alice);
        uint256 value = usdgUsed + nneUsed * nnePrice / 1e18;
        // credited at what the liquidity holds at the keeper's price: never more than what went in, and with the pool
        // at the keeper's price practically the same
        uint256 credited = bonds.liquidityValue(0, NNE_POSITION, add);
        assertLe(credited, value);
        assertApproxEqRel(credited, value, 1e13);
        assertEq(bonds.notes(alice)[0].amount, bonds.quote(credited), "credited at the keeper-price value");
        assertEq(IERC20(USDG).balanceOf(address(bonds)), 0);
        assertEq(IERC20(NNE).balanceOf(address(bonds)), 0);
        console2.log("bond value (USDG)", value);
        console2.log("CAPS owed", bonds.notes(alice)[0].amount);
    }

    function test_BondWithUsdgZap() public {
        PoolKey memory key = PoolKey(USDG, NNE, 10_000, 100, address(0));
        // the NNE the new liquidity needs at today's pool price (+2%), so the test follows the live chain head
        (, uint256 nneNeeded) = PoolPrice.amountsForLiquidity(
            PoolPrice.sqrtPriceX96(IPositionManager(POSM), IPositionManager.PoolKey(USDG, NNE, 10_000, 100, address(0))),
            PoolPrice.sqrtPriceAtTick(238_300),
            PoolPrice.sqrtPriceAtTick(262_200),
            posLiquidity / 10
        );
        uint128 nneOut = uint128(nneNeeded * 102 / 100);
        uint128 maxIn = 10e6;
        bytes[] memory params = new bytes[](3);
        params[0] = abi.encode(ExactOutputSingleParams(key, true, nneOut, maxIn, 0, ""));
        params[1] = abi.encode(USDG, uint256(maxIn));
        params[2] = abi.encode(NNE, address(bonds), uint256(0));
        bytes[] memory inputs = new bytes[](1);
        inputs[0] = abi.encode(abi.encodePacked(SWAP_EXACT_OUT_SINGLE, SETTLE_ALL, TAKE), params);

        uint256 u0 = IERC20(USDG).balanceOf(alice);
        vm.prank(alice);
        bonds.bondWithUsdg(
            0, 20e6, ReactorBonds.Swap(abi.encodePacked(V4_SWAP), inputs, nneOut), posLiquidity / 10, 0, block.timestamp
        );
        assertEq(IPositionManager(POSM).getPositionLiquidity(NNE_POSITION), posLiquidity + posLiquidity / 10);
        assertGt(bonds.notes(alice)[0].amount, 0);
        assertEq(IERC20(USDG).balanceOf(address(bonds)), 0, "usdg left in bonds");
        assertEq(IERC20(NNE).balanceOf(address(bonds)), 0, "nne left in bonds");
        console2.log("usdg spent", u0 - IERC20(USDG).balanceOf(alice));
        console2.log("CAPS owed", bonds.notes(alice)[0].amount);
    }

    function test_OkloNotSetIsClosed() public {
        vm.prank(alice);
        vm.expectRevert(ReactorBonds.ReactorOff.selector);
        bonds.bondWithLiquidity(1, 1e18, 10e6, 1, 0, block.timestamp);
        assertEq(bonds.available(1), 0);
    }

    function test_ClaimAfterVesting() public {
        vm.prank(alice);
        bonds.bondWithLiquidity(0, 5e18, 50e6, posLiquidity / 10, 0, block.timestamp);
        uint256 owed = bonds.notes(alice)[0].amount;
        vm.warp(block.timestamp + 3 days);
        uint256 c0 = IERC20(CAPS).balanceOf(alice);
        vm.prank(alice);
        bonds.claim();
        assertEq(IERC20(CAPS).balanceOf(alice) - c0, owed);
    }

    function test_RedeemEndToEnd() public {
        address[] memory toks = new address[](6);
        (toks[0], toks[1], toks[2], toks[3], toks[4], toks[5]) = (OKLO, LMT, PLTR, NNE, ANT, LP);
        for (uint256 i = 1; i < toks.length; i++) {
            for (uint256 j = i; j > 0 && toks[j] < toks[j - 1]; j--) (toks[j], toks[j - 1]) = (toks[j - 1], toks[j]);
        }
        uint256 amount = 1_000_000e18;
        uint256 supply = rv.redemptionSupply();
        uint256 fundLmt = IERC20(LMT).balanceOf(FUND_VAULT);
        uint256 capsSupply = IERC20(CAPS).totalSupply();
        uint256 wf0 = IERC20(USDG).balanceOf(WELFARE_FUND);

        vm.prank(bob);
        uint256[3] memory out = rv.redeem(amount, toks, new uint256[](6), [uint256(0), 0, 0], block.timestamp);

        // reactor share
        uint256 share = uint256(posLiquidity) * amount / supply;
        assertEq(IPositionManager(POSM).getPositionLiquidity(NNE_POSITION), posLiquidity - share, "reactor share out");
        assertGt(out[0] + out[1], 0, "reactor paid something");
        // fund vault share, same divisor
        assertApproxEqAbs(IERC20(LMT).balanceOf(bob), fundLmt * amount / supply, 1, "fund vault share");
        // CAPS burned once
        assertEq(capsSupply - IERC20(CAPS).totalSupply(), amount, "burned once");
        assertEq(IERC20(CAPS).balanceOf(address(rv)), 0);
        // fees went to the Welfare Fund, not to bob (none may be pending: just never less)
        assertGe(IERC20(USDG).balanceOf(WELFARE_FUND), wf0);
        console2.log("reactor USDG out", out[0]);
        console2.log("reactor NNE out", out[1]);
    }

    function test_GuardOnTheLiveSetup() public {
        // backing set just above the bond price: closed
        uint256 supply = rv.redemptionSupply();
        uint256 fundValue = supply * 0.0001e18 / 1e30; // $0.0001 per CAPS of fund backing
        vm.prank(keeper);
        bonds.setPrices(0.0001e18, nnePrice, 1e6, fundValue, 1);
        assertFalse(bonds.aboveBacking());
        vm.prank(alice);
        vm.expectRevert();
        bonds.bondWithLiquidity(0, 5e18, 50e6, posLiquidity / 10, 0, block.timestamp);
    }

    function test_OnlyBondsCanAddLiquidity() public {
        vm.prank(alice);
        vm.expectRevert(ReactorVault.NotBonds.selector);
        rv.addLiquidity(0, 1, 1e18, 1e6, block.timestamp);
    }
}
