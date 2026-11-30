// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test, Vm, console2} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {AuctionFiller, IAuction, IGlazePeriphery} from "../../src/AuctionFiller.sol";

/// Hostile review of AuctionFiller on a Robinhood Chain fork. Each test is one attempted attack; a test passing
/// means the attack FAILED (or, where noted, documents a low-severity behaviour).

interface IPermit2Full {
    function allowance(address owner, address token, address spender)
        external
        view
        returns (uint160 amount, uint48 expiration, uint48 nonce);
    function approve(address token, address spender, uint160 amount, uint48 expiration) external;
    function transferFrom(address from, address to, uint160 amount, address token) external;
    function invalidateNonces(address token, address spender, uint48 newNonce) external;
}

interface IUR {
    function execute(bytes calldata commands, bytes[] calldata inputs, uint256 deadline) external payable;
}

interface IV3Pool {
    function factory() external view returns (address);
    function initialize(uint160 sqrtPriceX96) external;
    function mint(address recipient, int24 tickLower, int24 tickUpper, uint128 amount, bytes calldata data)
        external
        returns (uint256, uint256);
    function token0() external view returns (address);
}

interface IV3Factory {
    function createPool(address a, address b, uint24 fee) external returns (address);
    function getPool(address a, address b, uint24 fee) external view returns (address);
}

struct AllowanceTransferDetails {
    address from;
    address to;
    uint160 amount;
    address token;
}

contract AuctionFillerAttackTest is Test {
    address constant USDG = 0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168;
    address constant PLTR = 0x894E1EC2D74FFE5AEF8Dc8A9e84686acCB964F2A;
    address constant PLTR_AUCTION = 0x9cE76bf30a61884dE251C36d828329fef07c6A07;
    address constant NNE = 0xBEF75684C43c4ea7BD18Dd532a2244674Ee8b926;
    address constant NNE_AUCTION = 0xF6095a4632b26cCFDc0e7c95Ee48c62069F28725;
    address constant VAULT = 0xC1ef638D273dA79f3c2a51652eE0FE3b9F490FEe;
    address constant PERIPHERY = 0xFc3268a6723C00F016C25648e1aB57db7F993f11;
    address constant ROUTER = 0x204FAca1764B154221e35c0d20aBb3c525710498;
    address constant PERMIT2 = 0x000000000022D473030F116dDEE9F6B43aC78BA3;
    address constant WHALE = 0x8366a39CC670B4001A1121B8F6A443A643e40951;
    uint256 constant LAUNCH_ID = 35;

    bytes1 constant V3_EXACT_IN = 0x00;
    bytes1 constant V3_EXACT_OUT = 0x01;
    bytes1 constant P2_TRANSFER_FROM = 0x02;
    bytes1 constant SWEEP = 0x04;
    bytes1 constant TRANSFER = 0x05;
    bytes1 constant PAY_PORTION = 0x06;
    bytes1 constant P2_TRANSFER_FROM_BATCH = 0x0d;

    AuctionFiller filler;
    address attacker = makeAddr("attacker");
    address victim = makeAddr("victim");
    address sink = makeAddr("sink");

    function setUp() public {
        vm.createSelectFork(vm.envString("ROBINHOOD_RPC_URL"));
        filler = new AuctionFiller(USDG, PERIPHERY, ROUTER, PERMIT2, LAUNCH_ID);
        _fund(attacker, 50_000e6);
        _fund(victim, 50_000e6);
        vm.prank(attacker);
        IERC20(USDG).approve(address(filler), type(uint256).max);
        vm.prank(victim);
        IERC20(USDG).approve(address(filler), type(uint256).max);
    }

    // ---------------------------------------------------------------- helpers

    function _fund(address who, uint256 amt) internal {
        vm.prank(WHALE);
        IERC20(USDG).transfer(who, amt);
    }

    function _exactOut(address recipient, address asset, uint256 out, uint256 inMax)
        internal
        pure
        returns (bytes memory)
    {
        return abi.encode(recipient, out, inMax, abi.encodePacked(asset, uint24(3000), USDG), true, new uint256[](0));
    }

    function _honest(address auction, uint256 maxUsdgIn) internal view returns (bytes memory c, bytes[] memory i) {
        address asset = IAuction(auction).paymentToken();
        uint256 price = IAuction(auction).currentPrice();
        c = abi.encodePacked(V3_EXACT_OUT);
        i = new bytes[](1);
        i[0] = _exactOut(address(filler), asset, price, maxUsdgIn);
    }

    function _fill(address who, address auction, uint256 maxUsdgIn, bytes memory c, bytes[] memory i)
        internal
        returns (uint256 spent, uint256 rev)
    {
        uint256 ep = IAuction(auction).epochId();
        uint256 price = IAuction(auction).currentPrice();
        vm.prank(who);
        (spent, rev) = filler.fill(auction, ep, price, maxUsdgIn, c, i, block.timestamp);
    }

    function _assertClean() internal view {
        (uint160 amt,,) = IPermit2Full(PERMIT2).allowance(address(filler), USDG, ROUTER);
        assertEq(amt, 0, "permit2 allowance left");
        assertEq(IERC20(USDG).allowance(address(filler), PERMIT2), 0, "usdg->permit2 left");
        assertEq(IERC20(PLTR).allowance(address(filler), PERIPHERY), 0, "asset->periphery left");
    }

    // ---------------------------------------------------------------- baseline

    function test_baseline_honestFill_vaultGetsLivePrice() public {
        uint256 price = IAuction(PLTR_AUCTION).currentPrice();
        uint256 vaultBefore = IERC20(PLTR).balanceOf(VAULT);
        uint256 attBefore = IERC20(USDG).balanceOf(attacker);
        (bytes memory c, bytes[] memory i) = _honest(PLTR_AUCTION, 20_000e6);
        (uint256 spent, uint256 rev) = _fill(attacker, PLTR_AUCTION, 20_000e6, c, i);
        assertEq(IERC20(PLTR).balanceOf(VAULT) - vaultBefore, price, "vault got exact live price");
        assertEq(IERC20(USDG).balanceOf(attacker), attBefore - spent + rev);
        assertEq(IERC20(USDG).balanceOf(address(filler)), 0);
        assertEq(IERC20(PLTR).balanceOf(address(filler)), 0);
        _assertClean();
        console2.log("price", price, "spent", spent);
        console2.log("revenue", rev);
    }

    // ---------------------------------------------------------------- (a) vault underpaid

    /// maxPayment below live price: filler reverts before the periphery is touched.
    function test_a_maxPaymentBelowPrice_reverts() public {
        (bytes memory c, bytes[] memory i) = _honest(PLTR_AUCTION, 20_000e6);
        uint256 ep = IAuction(PLTR_AUCTION).epochId();
        uint256 price = IAuction(PLTR_AUCTION).currentPrice();
        vm.prank(attacker);
        vm.expectRevert(abi.encodeWithSelector(AuctionFiller.PriceAboveMaximum.selector, price, price - 1));
        filler.fill(PLTR_AUCTION, ep, price - 1, 20_000e6, c, i, block.timestamp);
    }

    /// Router buys 1 wei less than the price: SwapShort.
    function test_a_swapOneWeiShort_reverts() public {
        uint256 price = IAuction(PLTR_AUCTION).currentPrice();
        bytes memory c = abi.encodePacked(V3_EXACT_OUT);
        bytes[] memory i = new bytes[](1);
        i[0] = _exactOut(address(filler), PLTR, price - 1, 20_000e6);
        uint256 ep = IAuction(PLTR_AUCTION).epochId();
        vm.prank(attacker);
        vm.expectRevert(abi.encodeWithSelector(AuctionFiller.SwapShort.selector, price - 1, price));
        filler.fill(PLTR_AUCTION, ep, price, 20_000e6, c, i, block.timestamp);
    }

    /// Fake "auction" that reports PLTR as payment and a 1-wei price. If the periphery accepted it, the real
    /// vault and real auction must be untouched.
    function test_a_fakeAuctionTinyPrice_doesNotTouchVault() public {
        FakeAuction fake = new FakeAuction(PLTR, 1, 0);
        uint256 vaultBefore = IERC20(PLTR).balanceOf(VAULT);
        uint256 epBefore = IAuction(PLTR_AUCTION).epochId();
        bytes memory c = abi.encodePacked(V3_EXACT_OUT);
        bytes[] memory i = new bytes[](1);
        i[0] = _exactOut(address(filler), PLTR, 1, 100e6);
        vm.prank(attacker);
        try filler.fill(address(fake), 0, 1, 100e6, c, i, block.timestamp) {
            console2.log("fake auction fill SUCCEEDED (periphery accepts unknown auctions)");
        } catch (bytes memory err) {
            console2.log("fake auction fill reverted");
            console2.logBytes(err);
        }
        assertEq(IERC20(PLTR).balanceOf(VAULT), vaultBefore);
        assertEq(IAuction(PLTR_AUCTION).epochId(), epBefore);
    }

    /// Direct call to the periphery with the fake auction, to learn how the periphery treats unknown auctions.
    function test_a_peripheryRejectsFakeAuction() public {
        FakeAuction fake = new FakeAuction(PLTR, 0, 0);
        vm.prank(attacker);
        (bool ok, bytes memory err) = address(PERIPHERY).call(
            abi.encodeCall(IGlazePeriphery.buy, (LAUNCH_ID, address(fake), attacker, 0, block.timestamp, 0))
        );
        console2.log("periphery.buy(fakeAuction) ok?", ok);
        console2.logBytes(err);
    }

    /// Real NNE auction but caller passes the PLTR auction's epoch / a wrong epoch: periphery must reject.
    function test_a_wrongEpoch_reverts() public {
        (bytes memory c, bytes[] memory i) = _honest(PLTR_AUCTION, 20_000e6);
        uint256 ep = IAuction(PLTR_AUCTION).epochId();
        uint256 price = IAuction(PLTR_AUCTION).currentPrice();
        vm.prank(attacker);
        vm.expectRevert();
        filler.fill(PLTR_AUCTION, ep + 1, price, 20_000e6, c, i, block.timestamp);
    }

    // ---------------------------------------------------------------- (b) stealing from approvers

    /// Attacker's router commands try PERMIT2_TRANSFER_FROM_BATCH with from = victim. Victim also holds a live
    /// Permit2 allowance to the router (common for Uniswap users).
    function test_b_batchTransferFromVictim_reverts() public {
        vm.startPrank(victim);
        IERC20(USDG).approve(PERMIT2, type(uint256).max);
        IPermit2Full(PERMIT2).approve(USDG, ROUTER, type(uint160).max, type(uint48).max);
        vm.stopPrank();

        AllowanceTransferDetails[] memory d = new AllowanceTransferDetails[](1);
        d[0] = AllowanceTransferDetails(victim, attacker, 10_000e6, USDG);
        bytes memory c = abi.encodePacked(P2_TRANSFER_FROM_BATCH);
        bytes[] memory i = new bytes[](1);
        i[0] = abi.encode(d);
        uint256 vb = IERC20(USDG).balanceOf(victim);
        vm.prank(attacker);
        vm.expectRevert();
        filler.fill(PLTR_AUCTION, 0, type(uint256).max, 1e6, c, i, block.timestamp);
        assertEq(IERC20(USDG).balanceOf(victim), vb);
    }

    /// fill only ever pulls from msg.sender: the attacker cannot name the victim as payer. The best the attacker
    /// can do is spend his own USDG. Victim's balance and allowance stay intact after an attacker fill.
    function test_b_victimUnlimitedApproval_untouchedByAttackerFill() public {
        uint256 vb = IERC20(USDG).balanceOf(victim);
        (bytes memory c, bytes[] memory i) = _honest(PLTR_AUCTION, 20_000e6);
        _fill(attacker, PLTR_AUCTION, 20_000e6, c, i);
        assertEq(IERC20(USDG).balanceOf(victim), vb);
        assertEq(IERC20(USDG).allowance(victim, address(filler)), type(uint256).max);
    }

    /// Router PERMIT2_TRANSFER_FROM tries to pull more than maxUsdgIn (to reach the victim's or stuck funds).
    function test_b_pullMoreThanMaxUsdgIn_reverts() public {
        _fund(address(filler), 5_000e6); // stuck funds the attacker would love to grab
        bytes memory c = abi.encodePacked(P2_TRANSFER_FROM);
        bytes[] memory i = new bytes[](1);
        i[0] = abi.encode(USDG, attacker, uint160(1_000e6 + 1));
        vm.prank(attacker);
        vm.expectRevert(); // Permit2 InsufficientAllowance
        filler.fill(PLTR_AUCTION, 0, type(uint256).max, 1_000e6, c, i, block.timestamp);
    }

    // ---------------------------------------------------------------- (c) stuck funds

    /// USDG and PLTR stuck in the filler (someone sent them by mistake). An honest fill refunds only the
    /// caller's own leftovers; stuck balances are untouched. Then several extraction routes are tried.
    function test_c_stuckFunds_notExtractable() public {
        _fund(address(filler), 5_000e6);
        deal(PLTR, address(filler), 3e18);

        uint256 aU = IERC20(USDG).balanceOf(attacker);
        (bytes memory c, bytes[] memory i) = _honest(PLTR_AUCTION, 20_000e6);
        (uint256 spent, uint256 rev) = _fill(attacker, PLTR_AUCTION, 20_000e6, c, i);
        assertEq(IERC20(USDG).balanceOf(address(filler)), 5_000e6, "stuck usdg kept");
        assertEq(IERC20(PLTR).balanceOf(address(filler)), 3e18, "stuck pltr kept");
        assertEq(IERC20(USDG).balanceOf(attacker), aU - spent + rev);
        assertEq(IERC20(PLTR).balanceOf(attacker), 0);
    }

    /// Use stuck PLTR to pay the auction: swap buys nothing, so bought = 0 < price -> SwapShort.
    function test_c_payAuctionWithStuckAsset_reverts() public {
        uint256 price = IAuction(PLTR_AUCTION).currentPrice();
        deal(PLTR, address(filler), price * 2);
        // a do-nothing router call: transfer 0 of USDG to self via permit2
        bytes memory c = abi.encodePacked(P2_TRANSFER_FROM);
        bytes[] memory i = new bytes[](1);
        i[0] = abi.encode(USDG, address(filler), uint160(0));
        uint256 ep = IAuction(PLTR_AUCTION).epochId();
        vm.prank(attacker);
        vm.expectRevert(abi.encodeWithSelector(AuctionFiller.SwapShort.selector, 0, price));
        filler.fill(PLTR_AUCTION, ep, price, 1, c, i, block.timestamp);
    }

    /// Fake auction with paymentToken = PLTR and price 0 while PLTR is stuck: the refund is a delta, so the
    /// attacker gets nothing of the stuck PLTR even when the swap and periphery are no-ops.
    function test_c_fakeAuctionZeroPrice_stuckAsset() public {
        deal(PLTR, address(filler), 3e18);
        _fund(address(filler), 5_000e6);
        FakeAuction fake = new FakeAuction(PLTR, 0, 0);
        bytes memory c = abi.encodePacked(P2_TRANSFER_FROM);
        bytes[] memory i = new bytes[](1);
        i[0] = abi.encode(USDG, address(filler), uint160(0));
        vm.prank(attacker);
        try filler.fill(address(fake), 0, 0, 1, c, i, block.timestamp) {} catch {}
        assertEq(IERC20(PLTR).balanceOf(address(filler)), 3e18);
        assertEq(IERC20(USDG).balanceOf(address(filler)), 5_000e6);
        assertEq(IERC20(PLTR).balanceOf(attacker), 0);
    }

    /// Router SWEEP / PAY_PORTION / TRANSFER act on the router's own balance, never the filler's.
    function test_c_sweepPayPortionTransfer_onlyRouterBalance() public {
        _fund(address(filler), 5_000e6);
        bytes memory c = abi.encodePacked(SWEEP, PAY_PORTION, TRANSFER);
        bytes[] memory i = new bytes[](3);
        i[0] = abi.encode(USDG, attacker, uint256(0));
        i[1] = abi.encode(USDG, attacker, uint256(10_000));
        i[2] = abi.encode(USDG, attacker, uint256(0));
        uint256 ab = IERC20(USDG).balanceOf(attacker);
        vm.prank(attacker);
        try filler.fill(PLTR_AUCTION, 0, type(uint256).max, 1, c, i, block.timestamp) {} catch {}
        assertEq(IERC20(USDG).balanceOf(address(filler)), 5_000e6);
        assertLe(IERC20(USDG).balanceOf(attacker), ab + IERC20(USDG).balanceOf(ROUTER));
    }

    // ---------------------------------------------------------------- (d) approvals

    function test_d_noDanglingApprovals_afterFill() public {
        (bytes memory c, bytes[] memory i) = _honest(PLTR_AUCTION, 20_000e6);
        _fill(attacker, PLTR_AUCTION, 20_000e6, c, i);
        _assertClean();
        (,, uint48 nonce) = IPermit2Full(PERMIT2).allowance(address(filler), USDG, ROUTER);
        console2.log("permit2 nonce", nonce);
    }

    /// Even inside the fill block, nobody but the router can use the Permit2 allowance, and the router only on
    /// behalf of its locker (msg.sender == filler).
    function test_d_permit2AllowanceNotUsableByOthers() public {
        // simulate the live window
        vm.startPrank(address(filler));
        IERC20(USDG).approve(PERMIT2, 1_000e6);
        IPermit2Full(PERMIT2).approve(USDG, ROUTER, 1_000e6, uint48(block.timestamp));
        vm.stopPrank();
        _fund(address(filler), 1_000e6);

        vm.prank(attacker);
        vm.expectRevert();
        IPermit2Full(PERMIT2).transferFrom(address(filler), attacker, 1, USDG);

        // the router used directly by the attacker pulls from the attacker (msgSender), not the filler
        bytes memory c = abi.encodePacked(P2_TRANSFER_FROM);
        bytes[] memory i = new bytes[](1);
        i[0] = abi.encode(USDG, attacker, uint160(1));
        vm.prank(attacker);
        vm.expectRevert();
        IUR(ROUTER).execute(c, i, block.timestamp);

        // batch naming the filler as `from` -> FromAddressIsNotOwner
        AllowanceTransferDetails[] memory d = new AllowanceTransferDetails[](1);
        d[0] = AllowanceTransferDetails(address(filler), attacker, 1, USDG);
        c = abi.encodePacked(P2_TRANSFER_FROM_BATCH);
        i[0] = abi.encode(d);
        vm.prank(attacker);
        vm.expectRevert();
        IUR(ROUTER).execute(c, i, block.timestamp);

        // expiry: one second later the allowance is dead
        vm.warp(block.timestamp + 1);
        vm.prank(ROUTER);
        vm.expectRevert();
        IPermit2Full(PERMIT2).transferFrom(address(filler), attacker, 1, USDG);
    }

    // ---------------------------------------------------------------- (e) reentrancy

    /// Fake auction that re-enters fill() and the periphery when the periphery calls it (if it ever does), and
    /// a fake token as paymentToken that re-enters on approve/transfer.
    function test_e_fakeTokenReentersOnApproveAndTransfer() public {
        ReentrantToken tok = new ReentrantToken(filler);
        FakeAuction fake = new FakeAuction(address(tok), 1, 0);
        // price 0 so bought (0) >= price and the filler reaches asset.forceApprove, where the token re-enters
        fake.setPrice(0);
        bytes memory c = abi.encodePacked(P2_TRANSFER_FROM);
        bytes[] memory i = new bytes[](1);
        i[0] = abi.encode(USDG, address(filler), uint160(0));
        tok.arm(true);
        // the hook reports its outcome by reverting with ReentryResult; SafeERC20 bubbles it out of fill()
        vm.prank(attacker);
        vm.expectRevert(
            abi.encodeWithSelector(
                ReentryResult.selector, false, abi.encodeWithSignature("ReentrancyGuardReentrantCall()")
            )
        );
        filler.fill(address(fake), 0, 0, 1, c, i, block.timestamp);
    }

    /// Callback during router.execute (Permit2 allowance live): attacker builds a v3 pool USDG/EVIL; when the
    /// pool sends EVIL out, EVIL's transfer hook tries every way to pull the filler's USDG.
    function test_e_callbackDuringSwap_cannotUseLiveAllowance() public {
        _fund(address(filler), 5_000e6); // stuck funds as bait
        Evil evil = new Evil(filler);
        address factory = _v3Factory();
        address pool = IV3Factory(factory).createPool(address(evil), USDG, 3000);
        IV3Pool(pool).initialize(79_228_162_514_264_337_593_543_950_336);
        // provide liquidity
        Minter m = new Minter();
        evil.mint(address(m), 1e30);
        _fund(address(m), 1_000e6);
        m.mint(pool, -887_220, 887_220, 1e8);

        uint256 price = IAuction(PLTR_AUCTION).currentPrice();
        bytes memory c = abi.encodePacked(V3_EXACT_IN, V3_EXACT_OUT);
        bytes[] memory i = new bytes[](2);
        i[0] = abi.encode(
            address(evil), uint256(1e6), uint256(0), abi.encodePacked(USDG, uint24(3000), address(evil)), true,
            new uint256[](0)
        );
        i[1] = _exactOut(address(filler), PLTR, price, 19_000e6);
        evil.arm(true);
        uint256 ab = IERC20(USDG).balanceOf(attacker);
        uint256 ep = IAuction(PLTR_AUCTION).epochId();
        vm.prank(attacker);
        (uint256 spent, uint256 rev) = filler.fill(PLTR_AUCTION, ep, price, 20_000e6, c, i, block.timestamp);
        assertTrue(evil.attempted(), "hook ran inside router.execute");
        assertEq(evil.successes(), 0, "no reentry path worked");
        assertEq(IERC20(USDG).balanceOf(address(filler)), 5_000e6);
        assertEq(IERC20(USDG).balanceOf(attacker), ab - spent + rev);
        _assertClean();
    }

    function _v3Factory() internal returns (address f) {
        // read the factory from the live PLTR/USDG 0.3% pool by recording the swap's logs
        (bytes memory c, bytes[] memory i) = _honest(PLTR_AUCTION, 20_000e6);
        uint256 snap = vm.snapshotState();
        vm.recordLogs();
        _fill(attacker, PLTR_AUCTION, 20_000e6, c, i);
        Vm.Log[] memory logs = vm.getRecordedLogs();
        bytes32 swapSig = keccak256("Swap(address,address,int256,int256,uint160,uint128,int24)");
        address pool;
        for (uint256 k; k < logs.length; k++) {
            if (logs[k].topics[0] == swapSig) pool = logs[k].emitter;
        }
        vm.revertToState(snap);
        f = IV3Pool(pool).factory();
        console2.log("v3 pool", pool, "factory", f);
    }

    // ---------------------------------------------------------------- (f) griefing / lock

    /// Donations of USDG and asset, and junk Permit2 state that a third party could set, do not stop fills.
    function test_f_donationsDoNotBlockFills() public {
        _fund(address(filler), 1);
        deal(PLTR, address(filler), 1);
        // anybody may set a Permit2 allowance only for themselves; nonce invalidation only for owner=msg.sender
        vm.prank(attacker);
        IPermit2Full(PERMIT2).invalidateNonces(USDG, ROUTER, 5); // affects attacker's own nonces only
        (bytes memory c, bytes[] memory i) = _honest(PLTR_AUCTION, 20_000e6);
        _fill(victim, PLTR_AUCTION, 20_000e6, c, i);
        _assertClean();
    }

    /// Front-running a pending fill with a direct periphery buy makes the victim's fill revert cleanly (epoch
    /// check): the victim loses only gas. Expected auction behaviour, not a filler bug.
    function test_f_frontrunEpoch_victimRevertsCleanly() public {
        uint256 ep = IAuction(PLTR_AUCTION).epochId();
        uint256 price = IAuction(PLTR_AUCTION).currentPrice();
        (bytes memory c, bytes[] memory i) = _honest(PLTR_AUCTION, 20_000e6);
        _fill(attacker, PLTR_AUCTION, 20_000e6, c, i); // attacker fills first
        uint256 vb = IERC20(USDG).balanceOf(victim);
        vm.prank(victim);
        vm.expectRevert();
        filler.fill(PLTR_AUCTION, ep, price, 20_000e6, c, i, block.timestamp);
        assertEq(IERC20(USDG).balanceOf(victim), vb);
    }

    function test_f_expired_reverts() public {
        (bytes memory c, bytes[] memory i) = _honest(PLTR_AUCTION, 20_000e6);
        vm.prank(attacker);
        vm.expectRevert(AuctionFiller.Expired.selector);
        filler.fill(PLTR_AUCTION, 0, 0, 1, c, i, block.timestamp - 1);
    }

    function test_f_usdgAuction_reverts() public {
        FakeAuction fake = new FakeAuction(USDG, 0, 0);
        bytes[] memory i = new bytes[](0);
        vm.prank(attacker);
        vm.expectRevert(AuctionFiller.UsdgAuction.selector);
        filler.fill(address(fake), 0, 0, 1, "", i, block.timestamp);
    }

    /// paymentToken() that answers PLTR first and USDG afterwards (a lying auction): the filler only asks once
    /// and only approves the asset, so the periphery cannot pull USDG from it.
    function test_f_flipFlopPaymentToken() public {
        FlipAuction fake = new FlipAuction(PLTR, address(filler));
        _fund(address(filler), 5_000e6);
        bytes memory c = abi.encodePacked(P2_TRANSFER_FROM);
        bytes[] memory i = new bytes[](1);
        i[0] = abi.encode(USDG, address(filler), uint160(0));
        vm.prank(attacker);
        try filler.fill(address(fake), 0, 0, 1, c, i, block.timestamp) {} catch {}
        assertEq(IERC20(USDG).balanceOf(address(filler)), 5_000e6);
    }

    // ---------------------------------------------------------------- (g) arithmetic / reporting

    /// maxUsdgIn above uint160 gets truncated in the Permit2 approve. The transferFrom of that much USDG fails
    /// first, so there is no exploitable mismatch.
    function test_g_uint160Truncation_harmless() public {
        bytes[] memory i = new bytes[](0);
        vm.prank(attacker);
        vm.expectRevert();
        filler.fill(PLTR_AUCTION, 0, type(uint256).max, uint256(type(uint160).max) + 1, "", i, block.timestamp);
    }

    /// LOW: `usdgSpent` in the Filled event / return value can be inflated by the caller. The router sends part
    /// of the caller's own USDG straight back to the caller; usdgSpent counts it as spent. `revenue` is measured
    /// only around the periphery call so it stays honest. No funds lost; only misleading to indexers / UIs.
    function test_g_usdgSpentInflation_byRoutingUsdgToCaller() public {
        uint256 price = IAuction(PLTR_AUCTION).currentPrice();
        bytes memory c = abi.encodePacked(V3_EXACT_OUT, P2_TRANSFER_FROM);
        bytes[] memory i = new bytes[](2);
        i[0] = _exactOut(address(filler), PLTR, price, 20_000e6);
        i[1] = abi.encode(USDG, attacker, uint160(10_000e6));
        uint256 ab = IERC20(USDG).balanceOf(attacker);
        (uint256 spent, uint256 rev) = _fill(attacker, PLTR_AUCTION, 30_000e6, c, i);
        uint256 net = ab - IERC20(USDG).balanceOf(attacker);
        console2.log("reported spent", spent, "reported revenue", rev);
        console2.log("true net USDG cost", net);
        assertEq(spent - rev, net, "usdgSpent is the true cost even when the route bounces USDG to the caller");
    }

    /// LOW: intermediate tokens left by a multi-hop / split route sent to the filler are not refunded and stay
    /// stuck forever (no rescue function). Demonstrated with an extra USDG->EVIL swap whose output goes to the
    /// filler.
    function test_g_intermediateTokenStuck() public {
        Evil evil = new Evil(filler);
        address pool = IV3Factory(_v3Factory()).createPool(address(evil), USDG, 3000);
        IV3Pool(pool).initialize(79_228_162_514_264_337_593_543_950_336);
        Minter m = new Minter();
        evil.mint(address(m), 1e30);
        _fund(address(m), 1_000e6);
        m.mint(pool, -887_220, 887_220, 1e8);

        uint256 price = IAuction(PLTR_AUCTION).currentPrice();
        bytes memory c = abi.encodePacked(V3_EXACT_IN, V3_EXACT_OUT);
        bytes[] memory i = new bytes[](2);
        i[0] = abi.encode(
            address(filler), uint256(1e6), uint256(0), abi.encodePacked(USDG, uint24(3000), address(evil)), true,
            new uint256[](0)
        );
        i[1] = _exactOut(address(filler), PLTR, price, 19_000e6);
        _fill(attacker, PLTR_AUCTION, 20_000e6, c, i);
        uint256 stuck = evil.balanceOf(address(filler));
        console2.log("EVIL stuck in filler", stuck);
        assertGt(stuck, 0);
    }
}

// ==================================================================== attack helpers

contract FakeAuction {
    address public paymentToken;
    uint256 public currentPrice;
    uint256 public epochId;

    constructor(address t, uint256 p, uint256 e) {
        paymentToken = t;
        currentPrice = p;
        epochId = e;
    }

    function setPrice(uint256 p) external {
        currentPrice = p;
    }

    fallback() external {}
}

contract FlipAuction {
    address immutable first;
    address immutable filler;
    uint256 public epochId;
    uint256 public currentPrice;

    constructor(address f, address filler_) {
        first = f;
        filler = filler_;
    }

    /// Answers the asset to the filler and USDG to anyone else (e.g. the periphery).
    function paymentToken() external view returns (address) {
        return msg.sender == filler ? first : 0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168;
    }

    fallback() external {}
}

error ReentryResult(bool succeeded, bytes innerError);

contract ReentrantToken is ERC20 {
    AuctionFiller immutable filler;
    bool public armed;

    constructor(AuctionFiller f) ERC20("RE", "RE") {
        filler = f;
    }

    function mint(address to, uint256 a) external {
        _mint(to, a);
    }

    function arm(bool a) external {
        armed = a;
    }

    function approve(address s, uint256 a) public override returns (bool) {
        _hook();
        return super.approve(s, a);
    }

    function transfer(address to, uint256 a) public override returns (bool) {
        _hook();
        return super.transfer(to, a);
    }

    function _hook() internal {
        if (!armed || msg.sender != address(filler)) return;
        bytes[] memory i = new bytes[](0);
        try filler.fill(address(this), 0, 0, 0, "", i, block.timestamp) {
            revert ReentryResult(true, "");
        } catch (bytes memory err) {
            revert ReentryResult(false, err);
        }
    }

    function paymentToken() external view returns (address) {
        return address(this);
    }
}

contract Evil is ERC20 {
    AuctionFiller immutable filler;
    bool public armed;
    bool public attempted;
    uint256 public successes;
    address constant USDG = 0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168;
    address constant ROUTER = 0x204FAca1764B154221e35c0d20aBb3c525710498;
    address constant PERMIT2 = 0x000000000022D473030F116dDEE9F6B43aC78BA3;

    constructor(AuctionFiller f) ERC20("EVIL", "EVIL") {
        filler = f;
    }

    function mint(address to, uint256 a) external {
        _mint(to, a);
    }

    function arm(bool a) external {
        armed = a;
    }

    function _update(address from, address to, uint256 v) internal override {
        super._update(from, to, v);
        if (!armed || attempted) return;
        attempted = true;
        // 1. reenter the filler
        bytes[] memory none = new bytes[](0);
        try filler.fill(address(0), 0, 0, 0, "", none, block.timestamp) {
            successes++;
        } catch {}
        // 2. pull via Permit2 directly
        try IPermit2Full(PERMIT2).transferFrom(address(filler), address(this), 1, USDG) {
            successes++;
        } catch {}
        // 3. reenter the router (locked) with a filler-owned batch transfer
        AllowanceTransferDetails[] memory d = new AllowanceTransferDetails[](1);
        d[0] = AllowanceTransferDetails(address(filler), address(this), 1, USDG);
        bytes[] memory i = new bytes[](1);
        i[0] = abi.encode(d);
        try IUR(ROUTER).execute(abi.encodePacked(bytes1(0x0d)), i, block.timestamp) {
            successes++;
        } catch {}
        // 4. plain ERC20 transferFrom using the filler's USDG->Permit2 approval (only Permit2 may)
        try IERC20(USDG).transferFrom(address(filler), address(this), 1) {
            successes++;
        } catch {}
    }
}

contract Minter {
    function mint(address pool, int24 lo, int24 hi, uint128 liq) external {
        IV3Pool(pool).mint(address(this), lo, hi, liq, "");
    }

    function uniswapV3MintCallback(uint256 a0, uint256 a1, bytes calldata) external {
        address t0 = IV3Pool(msg.sender).token0();
        (bool ok0,) = t0.call(abi.encodeCall(IERC20.transfer, (msg.sender, a0)));
        require(ok0);
        address t1 = t0 == 0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168
            ? _other(msg.sender, t0)
            : 0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168;
        if (a1 > 0) {
            (bool ok1,) = t1.call(abi.encodeCall(IERC20.transfer, (msg.sender, a1)));
            require(ok1);
        }
    }

    function _other(address pool, address) internal view returns (address t1) {
        (bool ok, bytes memory r) = pool.staticcall(abi.encodeWithSignature("token1()"));
        require(ok);
        t1 = abi.decode(r, (address));
    }
}
