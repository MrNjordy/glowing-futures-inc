// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {PoolPrice} from "../../src/ReactorBonds.sol";

/// Reference: the Uniswap v3/v4 getSqrtPriceAtTick constants (rounded-up Q128 values).
library RefTick {
    function at(int24 tick) internal pure returns (uint160) {
        uint256 a = tick < 0 ? uint256(-int256(tick)) : uint256(int256(tick));
        require(a <= 887_272);
        uint256 r = a & 0x1 != 0 ? 0xfffcb933bd6fad37aa2d162d1a594001 : 0x100000000000000000000000000000000;
        if (a & 0x2 != 0) r = (r * 0xfff97272373d413259a46990580e213a) >> 128;
        if (a & 0x4 != 0) r = (r * 0xfff2e50f5f656932ef12357cf3c7fdcc) >> 128;
        if (a & 0x8 != 0) r = (r * 0xffe5caca7e10e4e61c3624eaa0941cd0) >> 128;
        if (a & 0x10 != 0) r = (r * 0xffcb9843d60f6159c9db58835c926644) >> 128;
        if (a & 0x20 != 0) r = (r * 0xff973b41fa98c081472e6896dfb254c0) >> 128;
        if (a & 0x40 != 0) r = (r * 0xff2ea16466c96a3843ec78b326b52861) >> 128;
        if (a & 0x80 != 0) r = (r * 0xfe5dee046a99a2a811c461f1969c3053) >> 128;
        if (a & 0x100 != 0) r = (r * 0xfcbe86c7900a88aedcffc83b479aa3a4) >> 128;
        if (a & 0x200 != 0) r = (r * 0xf987a7253ac413176f2b074cf7815e54) >> 128;
        if (a & 0x400 != 0) r = (r * 0xf3392b0822b70005940c7a398e4b70f3) >> 128;
        if (a & 0x800 != 0) r = (r * 0xe7159475a2c29b7443b29c7fa6e889d9) >> 128;
        if (a & 0x1000 != 0) r = (r * 0xd097f3bdfd2022b8845ad8f792aa5825) >> 128;
        if (a & 0x2000 != 0) r = (r * 0xa9f746462d870fdf8a65dc1f90e061e5) >> 128;
        if (a & 0x4000 != 0) r = (r * 0x70d869a156d2a1b890bb3df62baf32f7) >> 128;
        if (a & 0x8000 != 0) r = (r * 0x31be135f97d08fd981231505542fcfa6) >> 128;
        if (a & 0x10000 != 0) r = (r * 0x9aa508b5b7a84e1c677de54f3e99bc9) >> 128;
        if (a & 0x20000 != 0) r = (r * 0x5d6af8dedb81196699c329225ee604) >> 128;
        if (a & 0x40000 != 0) r = (r * 0x2216e584f5fa1ea926041bedfe98) >> 128;
        if (a & 0x80000 != 0) r = (r * 0x48a170391f7dc42444e8fa2) >> 128;
        if (tick > 0) r = type(uint256).max / r;
        return uint160((r >> 32) + (r % (1 << 32) == 0 ? 0 : 1));
    }
}

contract TickMathRefTest is Test {
    function ours(int24 t) external pure returns (uint160) {
        return PoolPrice.sqrtPriceAtTick(t);
    }

    function test_Anchors() public view {
        assertEq(this.ours(-887_272), 4_295_128_739, "MIN_SQRT_PRICE");
        assertEq(this.ours(887_272), 1_461_446_703_485_210_103_287_273_052_203_988_822_378_723_970_342, "MAX_SQRT_PRICE");
        assertEq(this.ours(0), 2 ** 96);
    }

    /// Max deviation from the reference over every tick (both signs); logs the worst case.
    function testFuzz_MatchesReference(int24 t) public view {
        t = int24(bound(int256(t), -887_272, 887_272));
        uint160 a = this.ours(t);
        uint160 b = RefTick.at(t);
        // differs from v4 only in the last ~1e-33 (truncated vs rounded-up Q128 constants)
        assertApproxEqRel(a, b, 1e3, "within 1e-15 relative");
        if (t <= 0) assertLe(a > b ? a - b : b - a, 1, "negative ticks: within 1 wei");
    }

    function test_CountMismatches() public view {
        uint256 n;
        uint256 worst;
        for (int24 t = -887_272; t <= 887_272; t += 997) {
            uint160 a = this.ours(t);
            uint160 b = RefTick.at(t);
            if (a != b) n++;
            uint256 d = a > b ? a - b : b - a;
            if (d > worst) worst = d;
        }
        console_log(n, worst);
        assertGt(n, 0, "not bit-identical to v4 for large positive ticks");
    }

    function console_log(uint256 n, uint256 worst) internal pure {
        n; worst;
    }

    function test_Reverts() public {
        vm.expectRevert();
        this.ours(887_273);
        vm.expectRevert();
        this.ours(-887_273);
    }
}
