// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test, console2} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

import {EmployeePension} from "../../src/EmployeePension.sol";
import {FeeSplitter} from "../../src/FeeSplitter.sol";
import {Jackpot} from "../../src/Jackpot.sol";

interface IGlazeMine {
    struct Slot {
        uint256 epochId;
        uint256 initialPrice;
        uint256 auctionStartedAt;
        uint256 tps;
        address miner;
        string message;
    }

    function slot() external view returns (Slot memory);
    function currentPrice() external view returns (uint256);
    function mine(
        address miner,
        uint256 epochId,
        uint256 deadline,
        uint256 maxPayment,
        string calldata message
    ) external returns (uint256);
    function usdg() external view returns (address);
    function coin() external view returns (address);
    function owner() external view returns (address);
    function creatorFeeRecipient() external view returns (address);
    function creatorFeeBps() external view returns (uint256);
    function claimablePayment(address account) external view returns (uint256);
}

interface IFundController {
    function owner() external view returns (address);
    function setCreatorFeeRecipient(address recipient) external;
}

/// @dev Runs on a fork of Robinhood Chain mainnet against the live Glowing Futures Mine.
///      Set ROBINHOOD_RPC_URL to use a private endpoint.
abstract contract MainnetForkBase is Test {
    IGlazeMine internal constant MINE = IGlazeMine(0x01AFa96Afccde2039073039B00A9631b74aE7465);
    address internal constant FUND_OWNER = 0xAB496a50D488B5b6A9591cfDec3C9daAa60298CE;
    uint256 internal constant CREATOR_FEE_BPS = 200;

    IERC20 internal caps;
    IERC20 internal usdg;
    IFundController internal controller;

    address internal staker = makeAddr("staker");
    address internal worker = makeAddr("worker");

    function setUp() public virtual {
        vm.createSelectFork(vm.envOr("ROBINHOOD_RPC_URL", string("https://rpc.mainnet.chain.robinhood.com")));
        caps = IERC20(MINE.coin());
        usdg = IERC20(MINE.usdg());
        controller = IFundController(MINE.owner());
    }

    function _workShift() internal returns (uint256 paid) {
        IGlazeMine.Slot memory current = MINE.slot();
        uint256 price = MINE.currentPrice();
        deal(address(usdg), worker, price + 1e6);

        vm.startPrank(worker);
        usdg.approve(address(MINE), type(uint256).max);
        paid = MINE.mine(worker, current.epochId, block.timestamp + 300, price + 1e6, "fork test");
        vm.stopPrank();
    }

    function _stake(EmployeePension pension, uint256 amount) internal {
        deal(address(caps), staker, amount);
        vm.startPrank(staker);
        caps.approve(address(pension), type(uint256).max);
        pension.stake(amount);
        vm.stopPrank();
    }
}

contract PensionForkTest is MainnetForkBase {
    EmployeePension internal pension;

    function setUp() public override {
        super.setUp();
        pension = new EmployeePension(address(caps), address(usdg), address(MINE));
    }

    function test_Fork_PensionAsFeeRecipient() public {
        assertEq(controller.owner(), FUND_OWNER);
        assertEq(MINE.creatorFeeBps(), CREATOR_FEE_BPS);

        vm.prank(FUND_OWNER);
        controller.setCreatorFeeRecipient(address(pension));
        assertEq(MINE.creatorFeeRecipient(), address(pension));

        _stake(pension, 1_000_000e18);

        uint256 paid = _workShift();
        uint256 total = (paid * CREATOR_FEE_BPS) / 10_000;
        assertEq(MINE.claimablePayment(address(pension)), total, "2% credited");

        // Work shifts until the fees pass the 1 USDG minimum that starts a stream.
        for (uint256 i; i < 12 && MINE.claimablePayment(address(pension)) < 1.2e6; ++i) {
            vm.warp(block.timestamp + 30 minutes);
            total += (_workShift() * CREATOR_FEE_BPS) / 10_000;
        }

        pension.harvest();
        assertEq(MINE.claimablePayment(address(pension)), 0);

        vm.warp(block.timestamp + 7 days + 1);
        assertEq(pension.multiplierOf(staker), 20);

        vm.prank(staker);
        pension.getReward();
        assertApproxEqAbs(usdg.balanceOf(staker), total, 3);

        vm.prank(staker);
        pension.exit();
        assertEq(caps.balanceOf(staker), 1_000_000e18);
    }
}

contract FullDeploymentForkTest is MainnetForkBase {
    FeeSplitter internal splitter;
    EmployeePension internal pension;
    Jackpot internal jackpot;

    function setUp() public override {
        super.setUp();

        vm.startPrank(FUND_OWNER);
        splitter = new FeeSplitter(address(MINE), address(usdg), FUND_OWNER);
        pension = new EmployeePension(address(caps), address(usdg), address(splitter));
        jackpot = new Jackpot(address(MINE), address(usdg), FUND_OWNER);
        splitter.connect(address(pension), address(jackpot));
        controller.setCreatorFeeRecipient(address(splitter));
        vm.stopPrank();
    }

    function test_Fork_FeesFlowToPensionAndJackpot() public {
        _stake(pension, 1_000_000e18);

        uint256 total;
        for (uint256 i; i < 3; ++i) {
            total += (_workShift() * CREATOR_FEE_BPS) / 10_000;

            uint256 epochId = jackpot.record();
            (address recordedWorker, uint64 round,,,) = jackpot.shifts(epochId);
            assertEq(recordedWorker, worker);
            assertGe(jackpot.publishTime(round), block.timestamp + 30);

            vm.warp(block.timestamp + 30 minutes);
        }
        assertEq(MINE.claimablePayment(address(splitter)), total);

        uint256 gasBefore = gasleft();
        vm.prank(address(pension));
        splitter.claimPayment(address(pension));
        console2.log("splitter claim gas", gasBefore - gasleft());

        assertApproxEqAbs(usdg.balanceOf(address(jackpot)), total / 2, 1);
        assertApproxEqAbs(usdg.balanceOf(address(pension)), total - total / 2, 1);

        for (uint256 i; i < 12 && splitter.claimablePayment(address(pension)) < 1.2e6; ++i) {
            _workShift();
            jackpot.record();
            vm.warp(block.timestamp + 30 minutes);
        }

        uint256 pensionBefore = usdg.balanceOf(address(pension));
        pension.harvest();
        assertGt(usdg.balanceOf(address(pension)), pensionBefore);
        assertEq(MINE.claimablePayment(address(splitter)), 0);

        vm.warp(block.timestamp + 8 days);
        vm.prank(staker);
        pension.getReward();
        assertGt(usdg.balanceOf(staker), 0);
    }
}
