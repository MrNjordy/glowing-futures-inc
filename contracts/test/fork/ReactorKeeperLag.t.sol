// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {console2} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {ReactorsForkTest} from "./Reactors.t.sol";
import {IPositionManager} from "../../src/ReactorBonds.sol";

/// Found 10 Dec: with a keeper price above the market (a stale post), bonds were credited more than they deposited.
/// Fixed 10 Dec: the credit uses the lower of the keeper's and the pool's price.
contract KeeperLagTest is ReactorsForkTest {
    function _bond(uint256 keeperPrice) internal returns (uint256 cost, uint256 credited) {
        vm.prank(keeper);
        bonds.setPrices(0.01e18, keeperPrice, 1e6, 1e6, 1e6);
        uint256 u0 = IERC20(USDG).balanceOf(alice);
        uint256 n0 = IERC20(NNE).balanceOf(alice);
        vm.prank(alice);
        bonds.bondWithLiquidity(0, 20e18, 1_000e6, posLiquidity, 0, block.timestamp);
        // real cost, at the market (= pool) price
        cost = (u0 - IERC20(USDG).balanceOf(alice)) + (n0 - IERC20(NNE).balanceOf(alice)) * nnePrice / 1e18;
        credited = bonds.liquidityValue(0, NNE_POSITION, posLiquidity);
        assertEq(bonds.notes(alice)[0].amount, bonds.quote(credited));
    }

    function test_Attack_KeeperAboveMarketNoOverCredit() public {
        // market (pool) = nnePrice; keeper stale 9.5% above it: within the 10% sanity band
        (uint256 cost, uint256 credited) = _bond(nnePrice * 1095 / 1000);
        console2.log("cost at market (USDG)", cost);
        console2.log("credited (USDG)      ", credited);
        assertLe(credited, cost, "never credited more than the deposit is worth at market");
    }

    function test_KeeperEqualMarketBaseline() public {
        (uint256 cost, uint256 credited) = _bond(nnePrice);
        console2.log("cost", cost, "credited", credited);
        assertLe(credited, cost);
    }
}
