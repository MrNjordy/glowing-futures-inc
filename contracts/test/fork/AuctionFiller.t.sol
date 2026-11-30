// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test, console2} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

import {AuctionFiller, IAuction} from "../../src/AuctionFiller.sol";

/// @notice Fork test: fills the fund's live auctions with USDG through Uniswap v3 and v4 routes.
///         Run with: forge test --match-path test/fork/AuctionFiller.t.sol --fork-url $ROBINHOOD_RPC_URL
contract AuctionFillerForkTest is Test {
    address constant USDG = 0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168;
    address constant WETH = 0x0Bd7D308f8E1639FAb988df18A8011f41EAcAD73;
    address constant CAPS = 0xA8614a2307c7Abb82Db0AB5193391deD5Beb6eF9;
    address constant PERIPHERY = 0xFc3268a6723C00F016C25648e1aB57db7F993f11;
    address constant ROUTER = 0x204FAca1764B154221e35c0d20aBb3c525710498;
    address constant PERMIT2 = 0x000000000022D473030F116dDEE9F6B43aC78BA3;
    address constant FULL_RANGE_HOOK = 0x07B80789253aE7a4c5BC3d56B84Ac9e639F92800;
    uint256 constant LAUNCH_ID = 35;

    address constant PLTR_AUCTION = 0x9cE76bf30a61884dE251C36d828329fef07c6A07;
    address constant NNE_AUCTION = 0xF6095a4632b26cCFDc0e7c95Ee48c62069F28725;
    address constant CAPS_AUCTION = 0x108b5bc057360BfbA1dFa520A27C7F119Fe7119f;
    address constant PLTR = 0x894E1EC2D74FFE5AEF8Dc8A9e84686acCB964F2A;
    address constant NNE = 0xBEF75684C43c4ea7BD18Dd532a2244674Ee8b926;
    address constant VAULT = 0xC1ef638D273dA79f3c2a51652eE0FE3b9F490FEe;

    // Universal Router commands and v4 actions
    bytes1 constant V3_SWAP_EXACT_OUT = 0x01;
    bytes1 constant V4_SWAP = 0x10;
    uint8 constant SWAP_EXACT_OUT_SINGLE = 0x08;
    uint8 constant SWAP_EXACT_OUT = 0x09;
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

    struct ExactOutputParams {
        address currencyOut;
        PathKey[] path;
        uint256[] maxHopSlippage;
        uint128 amountOut;
        uint128 amountInMaximum;
    }

    struct PathKey {
        address intermediateCurrency;
        uint24 fee;
        int24 tickSpacing;
        address hooks;
        bytes hookData;
    }

    AuctionFiller filler;
    address buyer = makeAddr("buyer");

    function setUp() public {
        vm.createSelectFork(vm.envString("ROBINHOOD_RPC_URL"));
        filler = new AuctionFiller(USDG, PERIPHERY, ROUTER, PERMIT2, LAUNCH_ID);
        // Fund the buyer with USDG from a holder (the pool manager holds plenty)
        vm.prank(0x8366a39CC670B4001A1121B8F6A443A643e40951);
        IERC20(USDG).transfer(buyer, 2000e6);
        vm.prank(buyer);
        IERC20(USDG).approve(address(filler), type(uint256).max);
    }

    uint256 vaultBefore;
    uint256 buyerBefore;
    uint256 askedPrice;

    function _fill(address auction, bytes memory commands, bytes[] memory inputs, uint256 maxUsdgIn) internal {
        IERC20 asset = IERC20(IAuction(auction).paymentToken());
        askedPrice = IAuction(auction).currentPrice();
        vaultBefore = asset.balanceOf(VAULT);
        buyerBefore = IERC20(USDG).balanceOf(buyer);
        uint256 epoch = IAuction(auction).epochId();
        vm.prank(buyer);
        (uint256 spent, uint256 revenue) =
            filler.fill(auction, epoch, askedPrice, maxUsdgIn, commands, inputs, block.timestamp + 600);
        _check(asset, spent, revenue);
    }

    function _check(IERC20 asset, uint256 spent, uint256 revenue) internal view {
        // The vault received at least the auction price, the buyer's USDG moved by exactly revenue - spent
        assertGe(asset.balanceOf(VAULT) - vaultBefore, askedPrice, "vault short");
        assertEq(int256(IERC20(USDG).balanceOf(buyer)) - int256(buyerBefore), int256(revenue) - int256(spent));
        assertEq(IERC20(USDG).balanceOf(address(filler)), 0, "usdg left in filler");
        assertEq(asset.balanceOf(address(filler)), 0, "asset left in filler");
        console2.log("price (asset)", askedPrice);
        console2.log("usdg spent", spent);
        console2.log("usdg revenue", revenue);
    }

    function test_FillPltrThroughV3() public {
        uint256 price = IAuction(PLTR_AUCTION).currentPrice();
        uint256 maxIn = 1000e6;
        // v3 exact output paths run from the output token back to the input token
        bytes memory path = abi.encodePacked(PLTR, uint24(3000), USDG);
        bytes[] memory inputs = new bytes[](1);
        inputs[0] = abi.encode(address(filler), price, maxIn, path, true, new uint256[](0));
        _fill(PLTR_AUCTION, abi.encodePacked(V3_SWAP_EXACT_OUT), inputs, maxIn);
    }

    function test_FillNneThroughV4() public {
        uint256 price = IAuction(NNE_AUCTION).currentPrice();
        uint128 maxIn = 1000e6;
        PoolKey memory key = PoolKey(USDG, NNE, 10_000, 100, address(0));
        bytes[] memory params = new bytes[](3);
        params[0] = abi.encode(ExactOutputSingleParams(key, true, uint128(price), maxIn, 0, ""));
        params[1] = abi.encode(USDG, uint256(maxIn));
        params[2] = abi.encode(NNE, address(filler), uint256(0));
        bytes[] memory inputs = new bytes[](1);
        inputs[0] = abi.encode(abi.encodePacked(SWAP_EXACT_OUT_SINGLE, SETTLE_ALL, TAKE), params);
        _fill(NNE_AUCTION, abi.encodePacked(V4_SWAP), inputs, maxIn);
    }

    function test_FillCapsThroughWeth() public {
        uint256 price = IAuction(CAPS_AUCTION).currentPrice();
        uint128 maxIn = 1000e6;
        // Exact output: the path lists the pools from the input side, ending at the output currency
        PathKey[] memory path = new PathKey[](2);
        path[0] = PathKey(USDG, 450, 9, address(0), "");
        path[1] = PathKey(WETH, 10_000, 60, FULL_RANGE_HOOK, "");
        uint256[] memory maxHop = new uint256[](0);
        bytes[] memory params = new bytes[](3);
        params[0] = abi.encode(ExactOutputParams(CAPS, path, maxHop, uint128(price), maxIn));
        params[1] = abi.encode(USDG, uint256(maxIn));
        params[2] = abi.encode(CAPS, address(filler), uint256(0));
        bytes[] memory inputs = new bytes[](1);
        inputs[0] = abi.encode(abi.encodePacked(SWAP_EXACT_OUT, SETTLE_ALL, TAKE), params);
        _fill(CAPS_AUCTION, abi.encodePacked(V4_SWAP), inputs, maxIn);
    }

    function test_RevertsWhenSlippageCapTooLow() public {
        uint256 price = IAuction(PLTR_AUCTION).currentPrice();
        bytes memory path = abi.encodePacked(PLTR, uint24(3000), USDG);
        bytes[] memory inputs = new bytes[](1);
        inputs[0] = abi.encode(address(filler), price, uint256(1e6), path, true, new uint256[](0));
        uint256 epoch = IAuction(PLTR_AUCTION).epochId();
        vm.prank(buyer);
        vm.expectRevert();
        filler.fill(PLTR_AUCTION, epoch, price, 1e6, abi.encodePacked(V3_SWAP_EXACT_OUT), inputs, block.timestamp + 600);
    }

    function test_RevertsOnStaleEpoch() public {
        uint256 price = IAuction(PLTR_AUCTION).currentPrice();
        uint256 maxIn = 1000e6;
        bytes memory path = abi.encodePacked(PLTR, uint24(3000), USDG);
        bytes[] memory inputs = new bytes[](1);
        inputs[0] = abi.encode(address(filler), price, maxIn, path, true, new uint256[](0));
        uint256 epoch = IAuction(PLTR_AUCTION).epochId();
        vm.prank(buyer);
        vm.expectRevert();
        filler.fill(PLTR_AUCTION, epoch + 1, price, maxIn, abi.encodePacked(V3_SWAP_EXACT_OUT), inputs, block.timestamp + 600);
    }
}
