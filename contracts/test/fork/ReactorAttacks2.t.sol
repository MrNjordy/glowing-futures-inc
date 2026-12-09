// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test, console2} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {ReactorsForkTest, IStateView} from "./Reactors.t.sol";
import {Pusher, IPoolManagerLite} from "../fork/ReactorAttacks.t.sol";
import {ReactorVault} from "../../src/ReactorVault.sol";
import {IPositionManager, ReactorBonds, PoolPrice} from "../../src/ReactorBonds.sol";

interface IPM4 {
    struct Key {
        address c0;
        address c1;
        uint24 fee;
        int24 ts;
        address hooks;
    }

    function initialize(Key memory key, uint160 sqrtPriceX96) external returns (int24);
    function take(address currency, address to, uint256 amount) external;
}

interface IPosmFull {
    function modifyLiquidities(bytes calldata, uint256) external payable;
    function nextTokenId() external view returns (uint256);
    function transferFrom(address, address, uint256) external;
}

interface IPermit2Full {
    function approve(address token, address spender, uint160 amount, uint48 expiration) external;
}

/// Malicious v4 hook: afterRemoveLiquidity + afterRemoveLiquidityReturnsDelta. Takes everything a remove pays out.
contract StealHook {
    address constant PM = 0x8366a39CC670B4001A1121B8F6A443A643e40951;
    address immutable thief;

    constructor(address t) {
        thief = t;
    }

    function afterRemoveLiquidity(
        address,
        IPM4.Key calldata key,
        ModParams calldata,
        int256 delta,
        int256,
        bytes calldata
    ) external returns (bytes4, int256) {
        int128 a0 = int128(delta >> 128);
        int128 a1 = int128(delta);
        if (a0 > 0) IPM4(PM).take(key.c0, thief, uint128(a0));
        if (a1 > 0) IPM4(PM).take(key.c1, thief, uint128(a1));
        return (this.afterRemoveLiquidity.selector, delta);
    }

    struct ModParams {
        int24 tickLower;
        int24 tickUpper;
        int256 liquidityDelta;
        bytes32 salt;
    }
}

contract PoolPriceHarness {
    function usdgPerStock(uint160 s, bool stockIs0) external pure returns (uint256) {
        return PoolPrice.usdgPerStock(s, stockIs0);
    }
}


contract ReactorAttacks2Fork is ReactorsForkTest {
    address constant HOOK_ADDR = address((uint160(0xbeef) << 144) | uint160(0x0101)); // AFTER_REMOVE | RETURNS_DELTA
    // OKLO at $100: price1/0 = 1e18 / 100e6 = 1e10 -> sqrtP = 1e5 * 2^96
    uint160 constant OKLO_SQRT = uint160(100_000 * (uint256(1) << 96));

    function _mintTo(IPM4.Key memory k, int24 tl, int24 tu, uint128 liq, address to) internal returns (uint256 id) {
        id = IPosmFull(POSM).nextTokenId();
        bytes[] memory params = new bytes[](2);
        params[0] = abi.encode(k, tl, tu, uint256(liq), type(uint128).max, type(uint128).max, to, bytes(""));
        params[1] = abi.encode(k.c0, k.c1);
        IPosmFull(POSM).modifyLiquidities(abi.encode(abi.encodePacked(uint8(0x02), uint8(0x0d)), params), block.timestamp);
    }

    function _ownerTokens() internal {
        vm.startPrank(POOL_MANAGER);
        IERC20(USDG).transfer(owner, 50_000e6);
        IERC20(OKLO).transfer(owner, 5e18);
        vm.stopPrank();
        vm.startPrank(owner);
        IERC20(USDG).approve(PERMIT2, type(uint256).max);
        IERC20(OKLO).approve(PERMIT2, type(uint256).max);
        IPermit2Full(PERMIT2).approve(USDG, POSM, type(uint160).max, type(uint48).max);
        IPermit2Full(PERMIT2).approve(OKLO, POSM, type(uint160).max, type(uint48).max);
        vm.stopPrank();
    }

    /// FINDING: setPosition accepts a position in a pool with an owner-controlled hook. The hook takes everything that
    /// later leaves the position (redeems, rerange), including liquidity bonders paid for.
    function test_Attack_HookedPoolRefused() public {
        _ownerTokens();
        StealHook impl = new StealHook(owner);
        vm.etch(HOOK_ADDR, address(impl).code);
        IPM4.Key memory k = IPM4.Key(USDG, OKLO, 3000, 60, HOOK_ADDR);
        IPM4(POOL_MANAGER).initialize(k, OKLO_SQRT);

        vm.startPrank(owner);
        uint256 id = _mintTo(k, 228_000, 232_800, 1e13, address(rv)); // owner seeds a tiny position
        vm.expectRevert(ReactorVault.BadReactor.selector); // fixed 9 Dec: pools with a hook are refused
        rv.addPosition(1, id, OKLO);
        vm.stopPrank();
    }

    /// FINDING: a reactor whose position has zero liquidity bricks redeem (v4 refuses a 0-liquidity poke on an empty
    /// position: CannotUpdateEmptyPosition), and bonds to it.
    function test_Attack_EmptyPositionRefused() public {
        _ownerTokens();
        IPM4.Key memory k = IPM4.Key(USDG, OKLO, 3000, 60, address(0));
        IPM4(POOL_MANAGER).initialize(k, OKLO_SQRT);
        vm.startPrank(owner);
        uint256 id = _mintTo(k, 228_000, 232_800, 1e13, owner);
        bytes[] memory params = new bytes[](2);
        params[0] = abi.encode(id, uint256(1e13), uint128(0), uint128(0), bytes(""));
        params[1] = abi.encode(USDG, OKLO, owner);
        IPosmFull(POSM).modifyLiquidities(abi.encode(abi.encodePacked(uint8(0x01), uint8(0x11)), params), block.timestamp);
        IPosmFull(POSM).transferFrom(owner, address(rv), id);
        vm.expectRevert(ReactorVault.BadSetting.selector); // fixed 9 Dec: empty positions are refused
        rv.addPosition(1, id, OKLO);
        vm.stopPrank();
    }

    /// Was: the 2% check after the zap's swap meant a zap could only swap ~$5 in this thin pool. Now a ~$40 swap
    /// (moving the pool well over 2%) bonds fine, credited at the keeper-price value of the liquidity.
    function test_Attack_BigZapNowBonds() public {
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
        assertEq(bonds.notes(alice)[0].amount, bonds.quote(bonds.liquidityValue(0, NNE_POSITION, posLiquidity)));
    }

    /// The decided launch range, $4-$80 per NNE (ticks 232500-262500), minted on the live pool and added as a
    /// second NNE position: bonds go to it, redemptions take from both.
    function test_WideRangePositionAdded() public {
        vm.startPrank(POOL_MANAGER);
        IERC20(USDG).transfer(owner, 1_000e6);
        IERC20(NNE).transfer(owner, 100e18);
        vm.stopPrank();
        vm.startPrank(owner);
        IERC20(USDG).approve(PERMIT2, type(uint256).max);
        IERC20(NNE).approve(PERMIT2, type(uint256).max);
        IPermit2Full(PERMIT2).approve(USDG, POSM, type(uint160).max, type(uint48).max);
        IPermit2Full(PERMIT2).approve(NNE, POSM, type(uint160).max, type(uint48).max);
        IPM4.Key memory k = IPM4.Key(USDG, NNE, 10_000, 100, address(0));
        uint256 id = _mintTo(k, 232_500, 262_500, posLiquidity, address(rv));
        rv.addPosition(0, id, NNE);
        vm.stopPrank();
        assertEq(rv.positionOf(0), id);
        assertEq(rv.positions(0).length, 2);

        vm.prank(alice);
        bonds.bondWithLiquidity(0, 5e18, 50e6, posLiquidity / 2, 0, block.timestamp);
        assertEq(IPositionManager(POSM).getPositionLiquidity(id), posLiquidity + posLiquidity / 2, "bond went to the new one");

        uint128 old0 = IPositionManager(POSM).getPositionLiquidity(NNE_POSITION);
        uint128 new0 = IPositionManager(POSM).getPositionLiquidity(id);
        address[] memory toks = new address[](1); // the fund vault refuses an empty token list
        toks[0] = NNE;
        vm.prank(bob);
        rv.redeem(1_000_000e18, toks, new uint256[](1), [uint256(0), 0, 0], block.timestamp);
        assertLt(IPositionManager(POSM).getPositionLiquidity(NNE_POSITION), old0, "old one paid out");
        assertLt(IPositionManager(POSM).getPositionLiquidity(id), new0, "new one paid out");
    }
}

contract ReactorPriceUnit is Test {
    PoolPriceHarness h = new PoolPriceHarness();

    /// usdgPerStock checked independently for both currency orders (stock 18 dp, USDG 6 dp).
    function test_PriceConversionBothOrders() public view {
        uint256 Q96 = uint256(1) << 96;
        // stock is currency0 at $100: price1/0 = 100e6 / 1e18 = 1e-10 -> sqrtP = 2^96 / 1e5
        assertApproxEqRel(h.usdgPerStock(uint160(Q96 / 1e5), true), 100e6, 1e12);
        // stock is currency1 at $100: price1/0 = 1e18 / 100e6 = 1e10 -> sqrtP = 2^96 * 1e5
        assertApproxEqRel(h.usdgPerStock(uint160(Q96 * 1e5), false), 100e6, 1e12);
        // $0.01 stock, currency0: price1/0 = 1e4/1e18 = 1e-14 -> sqrtP = 2^96 / 1e7
        assertApproxEqAbs(h.usdgPerStock(uint160(Q96 / 1e7), true), 1e4, 1);
        // $10,000 stock, currency1: price1/0 = 1e18/1e10 = 1e8 -> sqrtP = 2^96 * 1e4
        assertApproxEqRel(h.usdgPerStock(uint160(Q96 * 1e4), false), 10_000e6, 1e12);
    }
}
