// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

import {AuctionFiller, IAuction} from "../../src/AuctionFiller.sol";

interface IPermit2Allowance {
    function allowance(address owner, address token, address spender) external view returns (uint160, uint48, uint48);
    function approve(address token, address spender, uint160 amount, uint48 expiration) external;
}

interface IRouter {
    function execute(bytes calldata commands, bytes[] calldata inputs, uint256 deadline) external payable;
}

interface IPeriphery {
    function buy(uint256, address, address, uint256, uint256, uint256) external;
}

/// @notice Fork tests of what happens when a USDG fill goes wrong. In every failure the buyer must keep their USDG
///         and the vault must never receive less than the auction's price.
///         forge test --match-path test/fork/AuctionFillerScenarios.t.sol --fork-url $ROBINHOOD_RPC_URL
contract AuctionFillerScenariosTest is Test {
    address constant USDG = 0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168;
    address constant PERIPHERY = 0xFc3268a6723C00F016C25648e1aB57db7F993f11;
    address constant ROUTER = 0x204FAca1764B154221e35c0d20aBb3c525710498;
    address constant PERMIT2 = 0x000000000022D473030F116dDEE9F6B43aC78BA3;
    address constant AUCTION = 0x9cE76bf30a61884dE251C36d828329fef07c6A07;
    address constant PLTR = 0x894E1EC2D74FFE5AEF8Dc8A9e84686acCB964F2A;
    address constant VAULT = 0xC1ef638D273dA79f3c2a51652eE0FE3b9F490FEe;
    address constant HOLDER = 0x8366a39CC670B4001A1121B8F6A443A643e40951;
    bytes constant SWAP_OUT = hex"01";
    bytes constant SWAP_IN = hex"00";

    AuctionFiller filler;
    address buyer = makeAddr("buyer");
    address other = makeAddr("other");

    function setUp() public {
        vm.createSelectFork(vm.envString("ROBINHOOD_RPC_URL"));
        filler = new AuctionFiller(USDG, PERIPHERY, ROUTER, PERMIT2, 35);
        _fund(buyer, 2000e6);
        vm.prank(buyer);
        IERC20(USDG).approve(address(filler), type(uint256).max);
    }

    function _fund(address who, uint256 amount) internal {
        vm.prank(HOLDER);
        IERC20(USDG).transfer(who, amount);
    }

    /// Buys `amountOut` PLTR for at most `maxIn` USDG on the v3 0.3% pool and sends it to `to`
    function _route(address to, uint256 amountOut, uint256 maxIn) internal pure returns (bytes[] memory inputs) {
        inputs = new bytes[](1);
        inputs[0] = abi.encode(to, amountOut, maxIn, abi.encodePacked(PLTR, uint24(3000), USDG), true, new uint256[](0));
    }

    /// The USDG the route needs right now (what the website's quote gives)
    function _quote(uint256 amountOut) internal returns (uint256 cost) {
        uint256 snap = vm.snapshotState();
        address q = makeAddr("quoter");
        _fund(q, 5000e6);
        vm.startPrank(q);
        IERC20(USDG).approve(PERMIT2, type(uint256).max);
        IPermit2Allowance(PERMIT2).approve(USDG, ROUTER, type(uint160).max, type(uint48).max);
        uint256 before = IERC20(USDG).balanceOf(q);
        IRouter(ROUTER).execute(SWAP_OUT, _route(q, amountOut, 5000e6), block.timestamp);
        cost = before - IERC20(USDG).balanceOf(q);
        vm.stopPrank();
        vm.revertToState(snap);
    }

    function _fill(address who, uint256 epoch, uint256 maxPayment, uint256 maxIn, bytes[] memory inputs, uint256 deadline)
        internal
        returns (uint256 spent, uint256 revenue)
    {
        vm.prank(who);
        return filler.fill(AUCTION, epoch, maxPayment, maxIn, SWAP_OUT, inputs, deadline);
    }

    function _assertClean() internal view {
        assertEq(IERC20(USDG).balanceOf(address(filler)), 0, "USDG left in the filler");
        assertEq(IERC20(PLTR).balanceOf(address(filler)), 0, "PLTR left in the filler");
        assertEq(IERC20(USDG).allowance(address(filler), PERMIT2), 0, "Permit2 allowance left");
        assertEq(IERC20(PLTR).allowance(address(filler), PERIPHERY), 0, "periphery allowance left");
        (uint160 amount,,) = IPermit2Allowance(PERMIT2).allowance(address(filler), USDG, ROUTER);
        assertEq(amount, 0, "router allowance left");
    }

    // ---- the normal case, as the website sends it: quote + 1%

    function test_NormalFill_QuotePlusOnePercent() public {
        uint256 price = IAuction(AUCTION).currentPrice();
        uint256 epoch = IAuction(AUCTION).epochId();
        uint256 maxIn = _quote(price) * 101 / 100;
        uint256 vaultBefore = IERC20(PLTR).balanceOf(VAULT);
        uint256 usdgBefore = IERC20(USDG).balanceOf(buyer);
        (uint256 spent, uint256 revenue) = _fill(buyer, epoch, price, maxIn, _route(address(filler), price, maxIn), block.timestamp + 600);
        assertEq(IERC20(PLTR).balanceOf(VAULT) - vaultBefore, price, "vault got the price");
        assertLe(spent, maxIn);
        assertEq(IERC20(USDG).balanceOf(buyer), usdgBefore - spent + revenue);
        assertEq(IAuction(AUCTION).epochId(), epoch + 1, "auction moved on");
        _assertClean();
    }

    // ---- the swap fails

    function test_SwapCostsMoreThanCap_RevertsAndBuyerKeepsUsdg() public {
        uint256 price = IAuction(AUCTION).currentPrice();
        uint256 epoch = IAuction(AUCTION).epochId();
        uint256 maxIn = _quote(price) / 2;  // cap far below what the pool needs
        uint256 usdgBefore = IERC20(USDG).balanceOf(buyer);
        vm.expectRevert();
        _fill(buyer, epoch, price, maxIn, _route(address(filler), price, maxIn), block.timestamp + 600);
        assertEq(IERC20(USDG).balanceOf(buyer), usdgBefore);
        assertEq(IAuction(AUCTION).epochId(), epoch, "auction untouched");
    }

    function test_PoolMovesAfterQuote_Reverts() public {
        // Quote, then someone pushes the PLTR price up 10%+ before our transaction lands
        uint256 price = IAuction(AUCTION).currentPrice();
        uint256 epoch = IAuction(AUCTION).epochId();
        uint256 maxIn = _quote(price) * 101 / 100;
        address whale = makeAddr("whale");
        _fund(whale, 100_000e6);
        vm.startPrank(whale);
        IERC20(USDG).approve(PERMIT2, type(uint256).max);
        IPermit2Allowance(PERMIT2).approve(USDG, ROUTER, type(uint160).max, type(uint48).max);
        bytes[] memory big = new bytes[](1);
        big[0] = abi.encode(whale, uint256(20_000e6), uint256(0), abi.encodePacked(USDG, uint24(3000), PLTR), true, new uint256[](0));
        IRouter(ROUTER).execute(SWAP_IN, big, block.timestamp);
        vm.stopPrank();
        assertGt(_quote(price), maxIn, "the pool really moved");
        uint256 usdgBefore = IERC20(USDG).balanceOf(buyer);
        vm.expectRevert();
        _fill(buyer, epoch, price, maxIn, _route(address(filler), price, maxIn), block.timestamp + 600);
        assertEq(IERC20(USDG).balanceOf(buyer), usdgBefore);
    }

    function test_SwapBuysTooLittle_SwapShort() public {
        uint256 price = IAuction(AUCTION).currentPrice();
        uint256 epoch = IAuction(AUCTION).epochId();
        uint256 maxIn = 1000e6;
        // The route buys one wei less than the auction asks; the vault must not be short-changed
        uint256 asked = IAuction(AUCTION).currentPrice();
        bytes[] memory inputs = _route(address(filler), price - 1, maxIn);
        vm.expectRevert(abi.encodeWithSelector(AuctionFiller.SwapShort.selector, price - 1, asked));
        _fill(buyer, epoch, price, maxIn, inputs, block.timestamp + 600);
    }

    function test_SwapSendsAssetElsewhere_SwapShort() public {
        // A route whose output goes to another address: the filler receives nothing and stops
        uint256 price = IAuction(AUCTION).currentPrice();
        uint256 epoch = IAuction(AUCTION).epochId();
        vm.expectRevert(abi.encodeWithSelector(AuctionFiller.SwapShort.selector, 0, price));
        _fill(buyer, epoch, price, 1000e6, _route(other, price, 1000e6), block.timestamp + 600);
        assertEq(IERC20(PLTR).balanceOf(other), 0);
    }

    function test_EmptyRoute_SwapShort() public {
        uint256 price = IAuction(AUCTION).currentPrice();
        uint256 epoch = IAuction(AUCTION).epochId();
        vm.prank(buyer);
        vm.expectRevert(abi.encodeWithSelector(AuctionFiller.SwapShort.selector, 0, price));
        filler.fill(AUCTION, epoch, price, 1000e6, "", new bytes[](0), block.timestamp + 600);
    }

    // ---- the auction changes under us

    function test_SomeoneFillsFirst_Reverts() public {
        uint256 price = IAuction(AUCTION).currentPrice();
        uint256 epoch = IAuction(AUCTION).epochId();
        uint256 maxIn = _quote(price) * 101 / 100;
        bytes[] memory inputs = _route(address(filler), price, maxIn);
        // Another buyer fills the same epoch first, through the filler too
        _fund(other, 2000e6);
        vm.prank(other);
        IERC20(USDG).approve(address(filler), type(uint256).max);
        _fill(other, epoch, price, maxIn * 2, _route(address(filler), price, maxIn * 2), block.timestamp + 600);
        uint256 usdgBefore = IERC20(USDG).balanceOf(buyer);
        // The new epoch starts at 1.2x, so the old route also buys too little; either way it must revert
        vm.expectRevert();
        _fill(buyer, epoch, price, maxIn, inputs, block.timestamp + 600);
        assertEq(IERC20(USDG).balanceOf(buyer), usdgBefore);
    }

    function test_StaleEpochWithEnoughAsset_Reverts() public {
        // Even if the route buys plenty, a wrong epoch is refused by GlazeCorp
        uint256 price = IAuction(AUCTION).currentPrice();
        uint256 epoch = IAuction(AUCTION).epochId();
        vm.expectRevert();
        _fill(buyer, epoch + 1, price, 1000e6, _route(address(filler), price, 1000e6), block.timestamp + 600);
    }

    function test_PriceAboveMaximum() public {
        uint256 price = IAuction(AUCTION).currentPrice();
        uint256 epoch = IAuction(AUCTION).epochId();
        uint256 asked = IAuction(AUCTION).currentPrice();
        bytes[] memory inputs = _route(address(filler), price, 1000e6);
        vm.expectRevert(abi.encodeWithSelector(AuctionFiller.PriceAboveMaximum.selector, asked, price - 1));
        _fill(buyer, epoch, price - 1, 1000e6, inputs, block.timestamp + 600);
    }

    function test_PriceFallsBeforeFill_ExtraAssetGoesToBuyer() public {
        // The transaction lands 20 minutes late: the auction asks less, the swap still buys the quoted amount
        uint256 price = IAuction(AUCTION).currentPrice();
        uint256 epoch = IAuction(AUCTION).epochId();
        uint256 maxIn = _quote(price) * 101 / 100;
        bytes[] memory inputs = _route(address(filler), price, maxIn);
        vm.warp(block.timestamp + 20 minutes);
        uint256 later = IAuction(AUCTION).currentPrice();
        assertLt(later, price);
        uint256 vaultBefore = IERC20(PLTR).balanceOf(VAULT);
        _fill(buyer, epoch, price, maxIn, inputs, block.timestamp + 600);
        assertEq(IERC20(PLTR).balanceOf(VAULT) - vaultBefore, later, "vault got the live price");
        assertEq(IERC20(PLTR).balanceOf(buyer), price - later, "buyer kept the difference");
        _assertClean();
    }

    function test_Expired() public {
        uint256 price = IAuction(AUCTION).currentPrice();
        uint256 epoch = IAuction(AUCTION).epochId();
        bytes[] memory inputs = _route(address(filler), price, 1000e6);
        vm.expectRevert(AuctionFiller.Expired.selector);
        _fill(buyer, epoch, price, 1000e6, inputs, block.timestamp - 1);
    }

    // ---- the buyer's side

    function test_NotEnoughUsdgOrAllowance_Reverts() public {
        uint256 price = IAuction(AUCTION).currentPrice();
        uint256 epoch = IAuction(AUCTION).epochId();
        address poor = makeAddr("poor");
        _fund(poor, 1e6);
        vm.prank(poor);
        IERC20(USDG).approve(address(filler), type(uint256).max);
        bytes[] memory inputs = _route(address(filler), price, 1000e6);
        vm.expectRevert();
        _fill(poor, epoch, price, 1000e6, inputs, block.timestamp + 600);
        // Enough USDG but approved less than maxIn (the site approves exactly maxIn)
        address stingy = makeAddr("stingy");
        _fund(stingy, 2000e6);
        vm.prank(stingy);
        IERC20(USDG).approve(address(filler), 999e6);
        vm.expectRevert();
        _fill(stingy, epoch, price, 1000e6, inputs, block.timestamp + 600);
    }

    function test_OverfundedCapIsRefunded() public {
        // A huge cap only means a bigger refund: the swap still pays the pool price
        uint256 price = IAuction(AUCTION).currentPrice();
        uint256 epoch = IAuction(AUCTION).epochId();
        uint256 cost = _quote(price);
        (uint256 spent,) = _fill(buyer, epoch, price, 1500e6, _route(address(filler), price, 1500e6), block.timestamp + 600);
        assertEq(spent, cost, "paid the pool price, not the cap");
        _assertClean();
    }

    // ---- other people's funds

    function test_ApprovedBystanderIsNeverTouched() public {
        // `other` has approved the filler without limit and holds USDG; buyer's fill must not move it
        _fund(other, 1000e6);
        vm.prank(other);
        IERC20(USDG).approve(address(filler), type(uint256).max);
        uint256 price = IAuction(AUCTION).currentPrice();
        uint256 epoch = IAuction(AUCTION).epochId();
        uint256 maxIn = _quote(price) * 101 / 100;
        _fill(buyer, epoch, price, maxIn, _route(address(filler), price, maxIn), block.timestamp + 600);
        assertEq(IERC20(USDG).balanceOf(other), 1000e6);
    }

    function test_StrayFundsInFillerStayPut() public {
        // USDG sent to the filler by mistake is not paid to the next buyer, and doesn't break fills
        vm.prank(HOLDER);
        IERC20(USDG).transfer(address(filler), 50e6);
        uint256 price = IAuction(AUCTION).currentPrice();
        uint256 epoch = IAuction(AUCTION).epochId();
        uint256 maxIn = _quote(price) * 101 / 100;
        uint256 usdgBefore = IERC20(USDG).balanceOf(buyer);
        (uint256 spent, uint256 revenue) = _fill(buyer, epoch, price, maxIn, _route(address(filler), price, maxIn), block.timestamp + 600);
        assertEq(IERC20(USDG).balanceOf(buyer), usdgBefore - spent + revenue);
        assertEq(IERC20(USDG).balanceOf(address(filler)), 50e6);
    }

    // ---- an auction that was just emptied

    function test_EmptyAuctionRefused_BuyerKeepsUsdg() public {
        uint256 price = IAuction(AUCTION).currentPrice();
        uint256 epoch = IAuction(AUCTION).epochId();
        uint256 maxIn = _quote(price) * 101 / 100;
        _fill(buyer, epoch, price, maxIn, _route(address(filler), price, maxIn), block.timestamp + 600);
        // Straight after, the auction has no USDG to give: GlazeCorp refuses the next fill and nothing is spent
        price = IAuction(AUCTION).currentPrice();
        epoch = IAuction(AUCTION).epochId();
        maxIn = _quote(price) * 101 / 100;
        uint256 usdgBefore = IERC20(USDG).balanceOf(buyer);
        vm.expectRevert();
        _fill(buyer, epoch, price, maxIn, _route(address(filler), price, maxIn), block.timestamp + 600);
        assertEq(IERC20(USDG).balanceOf(buyer), usdgBefore);
        _assertClean();
    }
}
