// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {console2} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {ReactorsForkTest, IStateView} from "../fork/Reactors.t.sol";
import {ReactorVault} from "../../src/ReactorVault.sol";
import {IPositionManager, ReactorBonds, PoolPrice} from "../../src/ReactorBonds.sol";

interface IPermit2Allowance {
    function allowance(address owner, address token, address spender) external view returns (uint160, uint48, uint48);
}

/// Attack tests. Found 7 Dec (each attack then worked); fixed 9-10 Dec: each one must now FAIL.
/// Run: ROBINHOOD_RPC_URL=... forge test --match-path test/fork/ReactorAttacks.t.sol --match-test Attack -vv
contract ReactorAttacksFork is ReactorsForkTest {
    /// Was: owner empties the reactor through rerange's router call. Now there is no rerange at all and the vault
    /// holds no router allowance: nothing the owner can call takes liquidity or tokens out.
    function test_Attack_NoRouterAllowanceOnTheVault() public view {
        (uint160 a0,,) = IPermit2Allowance(PERMIT2).allowance(address(rv), USDG, ROUTER);
        (uint160 a1,,) = IPermit2Allowance(PERMIT2).allowance(address(rv), NNE, ROUTER);
        assertEq(uint256(a0) + a1, 0, "no router allowance");
    }

    /// Was: owner points `bonds` at itself and takes every idle token through addLiquidity's refund. Now
    /// addLiquidity pulls from the caller and only sends back what it pulled.
    function test_Attack_OwnerCannotDrainViaSetBonds() public {
        vm.startPrank(POOL_MANAGER);
        IERC20(USDG).transfer(address(rv), 100e6); // tokens waiting in the vault
        IERC20(NNE).transfer(address(rv), 10e18);
        vm.stopPrank();
        uint256 u = IERC20(USDG).balanceOf(address(rv));
        uint256 n = IERC20(NNE).balanceOf(address(rv));
        vm.startPrank(owner);
        rv.setBonds(owner);
        vm.expectRevert(); // owner sent nothing in: nothing to pull
        rv.addLiquidity(0, 0, u, n, block.timestamp);
        vm.stopPrank();
        assertEq(IERC20(USDG).balanceOf(address(rv)), u);
        assertEq(IERC20(NNE).balanceOf(address(rv)), n);
        assertEq(IERC20(USDG).balanceOf(owner) + IERC20(NNE).balanceOf(owner), 0);
    }

    /// Was: reactor 1 pointed at reactor 0's position, paying every redeemer twice. Now refused.
    function test_Attack_DuplicatePositionRefused() public {
        vm.startPrank(owner);
        vm.expectRevert(ReactorVault.BadReactor.selector);
        rv.addPosition(1, NNE_POSITION, NNE);
        vm.expectRevert(ReactorVault.BadReactor.selector);
        rv.addPosition(0, NNE_POSITION, NNE);
        vm.stopPrank();
    }

    /// The zap's router allowance is for that bond only.
    function test_Attack_NoStandingRouterAllowanceOnBonds() public {
        test_BondWithUsdgZap();
        (uint160 a0,,) = IPermit2Allowance(PERMIT2).allowance(address(bonds), USDG, ROUTER);
        (uint160 a1,,) = IPermit2Allowance(PERMIT2).allowance(address(bonds), NNE, ROUTER);
        assertEq(uint256(a0) + a1, 0);
    }
}

interface IPoolManagerLite {
    struct Key {
        address c0;
        address c1;
        uint24 fee;
        int24 ts;
        address hooks;
    }

    struct SwapParams {
        bool zeroForOne;
        int256 amountSpecified;
        uint160 sqrtPriceLimitX96;
    }

    function unlock(bytes calldata) external returns (bytes memory);
    function swap(Key memory, SwapParams memory, bytes calldata) external returns (int256);
    function sync(address) external;
    function settle() external payable returns (uint256);
    function take(address, address, uint256) external;
}

/// Moves the NNE/USDG pool to a target price (exact-in, price-limited) straight on the PoolManager.
contract Pusher {
    IPoolManagerLite constant PM = IPoolManagerLite(0x8366a39CC670B4001A1121B8F6A443A643e40951);
    address constant USDG = 0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168;
    address constant NNE = 0xBEF75684C43c4ea7BD18Dd532a2244674Ee8b926;
    address immutable owner = msg.sender;

    function push(bool zeroForOne, uint160 limit) external {
        PM.unlock(abi.encode(zeroForOne, limit));
    }

    function unlockCallback(bytes calldata data) external returns (bytes memory) {
        (bool z, uint160 limit) = abi.decode(data, (bool, uint160));
        int256 d = PM.swap(
            IPoolManagerLite.Key(USDG, NNE, 10_000, 100, address(0)),
            IPoolManagerLite.SwapParams(z, -1e30, limit),
            ""
        );
        int128 a0 = int128(d >> 128);
        int128 a1 = int128(d);
        _settle(USDG, a0);
        _settle(NNE, a1);
        return "";
    }

    function _settle(address c, int128 a) internal {
        if (a < 0) {
            PM.sync(c);
            IERC20(c).transferFrom(owner, address(PM), uint256(uint128(-a)));
            PM.settle();
        } else if (a > 0) {
            PM.take(c, owner, uint256(uint128(a)));
        }
    }
}

/// Bond sandwich: push the pool above the reactor range, bond NNE-only (credited at the keeper price),
/// push the pool back through the freshly bonded liquidity.
contract ReactorAttacksSandwich is ReactorAttacksFork {
    uint160 constant SQRT_ABOVE = 39494653514448601066720082604999813; // tick 262400
    uint160 constant SQRT_LOWER = 11836944788728858756072456959220944; // tick 238300
    uint160 constant SQRT_UPPER = 39101694695500001887021621368006159; // tick 262200

    function _val() internal view returns (uint256) {
        return IERC20(USDG).balanceOf(address(this)) + IERC20(NNE).balanceOf(address(this)) * nnePrice / 1e18;
    }

    function _attacker() internal returns (Pusher p) {
        vm.startPrank(POOL_MANAGER);
        IERC20(USDG).transfer(address(this), 5_000e6);
        IERC20(NNE).transfer(address(this), 400e18);
        vm.stopPrank();
        p = new Pusher();
        IERC20(USDG).approve(address(p), type(uint256).max);
        IERC20(NNE).approve(address(p), type(uint256).max);
        IERC20(USDG).approve(address(bonds), type(uint256).max);
        IERC20(NNE).approve(address(bonds), type(uint256).max);
    }

    /// Pool pushed far off (NNE sold down, out of the range): the credit follows the lower pool price, so the
    /// NNE-only bond that used to skim 16-26% is now credited at what it's worth there.
    function test_Attack_BondSandwichFarOffEarnsNothing() public {
        vm.prank(keeper);
        bonds.setPrices(0.01e18, nnePrice, 1e6, 1e6, 1e6);
        Pusher p = _attacker();
        (uint160 s0,,,) = IStateView(STATE_VIEW).getSlot0(NNE_POOL_ID);
        uint256 v0 = _val();
        p.push(false, SQRT_ABOVE); // sell NNE: pool pushed out of the range
        uint256 nneIn = 200e18;
        uint128 liq = uint128(nneIn * (uint256(1) << 96) / (SQRT_UPPER - SQRT_LOWER));
        bonds.bondWithLiquidity(0, nneIn, 0, liq, 0, block.timestamp);
        uint256 credited = bonds.liquidityValue(0, NNE_POSITION, liq);
        p.push(true, s0); // push back
        uint256 cost = v0 - _val();
        console2.log("attacker cost (USDG)", cost);
        console2.log("credited (USDG)", credited);
        assertGe(cost, credited, "the round trip cost at least what was credited");
    }

    /// Was: push, bond NNE-heavy at the keeper price, push back: ~16-26% skimmed. Now bonds are valued at what the
    /// liquidity holds at the keeper's price, so inside the 10% band the whole round trip costs the attacker at
    /// least what it was credited (it gets only the normal bond discount, like any bonder).
    function test_Attack_SandwichInsideBandEarnsNothing() public {
        vm.prank(keeper);
        bonds.setPrices(0.01e18, nnePrice, 1e6, 1e6, 1e6); // CAPS dear enough for the bond to fit today's capacity
        Pusher p = _attacker();
        (uint160 s0,,,) = IStateView(STATE_VIEW).getSlot0(NNE_POOL_ID);
        uint256 v0 = _val();
        p.push(true, uint160(uint256(s0) * 962_000 / 1_000_000)); // buy NNE: NNE ~ +8% (sqrt 1/1.08)
        console2.log("pool / keeper after push", bonds.poolPrice(0), nnePrice);
        bonds.bondWithLiquidity(0, 200e18, 2_000e6, posLiquidity * 20, 0, block.timestamp);
        p.push(false, s0); // push back through the new liquidity
        uint256 cost = v0 - _val();
        uint256 credited = bonds.liquidityValue(0, NNE_POSITION, posLiquidity * 20);
        console2.log("attacker cost (USDG)", cost);
        console2.log("credited (USDG)", credited);
        assertGe(cost, credited, "the round trip cost at least what was credited");
    }

    /// Keeper 1% off the pool: honest bonds still go through, credited at the keeper-price value of the liquidity.
    function test_SmallDriftStillBonds() public {
        // the pool price read straight from PoolManager storage matches StateView's
        assertApproxEqRel(bonds.poolPrice(0), nnePrice, 1e12);
        vm.prank(keeper);
        bonds.setPrices(0.0001e18, nnePrice * 101 / 100, 1e6, 1e6, 1e6); // keeper 1% above the pool
        vm.prank(alice);
        bonds.bondWithLiquidity(0, 5e18, 50e6, posLiquidity / 10, 0, block.timestamp);
        assertEq(bonds.notes(alice)[0].amount, bonds.quote(bonds.liquidityValue(0, NNE_POSITION, posLiquidity / 10)));
    }

    /// The tick maths match the live pool: the pool's sqrt price sits between its tick's and the next one's.
    function test_TickMathMatchesThePool() public view {
        (uint160 sqrtP, int24 tick,,) = IStateView(STATE_VIEW).getSlot0(NNE_POOL_ID);
        assertLe(PoolPriceHarness2.at(tick), sqrtP);
        assertGt(PoolPriceHarness2.at(tick + 1), sqrtP);
        // against the values the live pool's own maths gives (1e-15 relative: rounding of the last digits only)
        assertApproxEqRel(PoolPriceHarness2.at(238_300), SQRT_LOWER, 1e3);
        assertApproxEqRel(PoolPriceHarness2.at(262_200), SQRT_UPPER, 1e3);
    }
}

library PoolPriceHarness2 {
    function at(int24 t) internal pure returns (uint160) {
        return PoolPrice.sqrtPriceAtTick(t);
    }
}
