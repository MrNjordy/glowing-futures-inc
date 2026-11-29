// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";

import {FeeSplitter} from "../../src/FeeSplitter.sol";
import {JackpotHarness, MockERC20, MockMine} from "../utils/Mocks.sol";

contract JackpotHandler is Test {
    MockERC20 public immutable usdg;
    MockMine public immutable mine;
    FeeSplitter public immutable splitter;
    JackpotHarness public immutable jackpot;
    address public immutable owner;
    address public immutable pension;

    address[4] internal workers;
    uint256 internal nextEpoch = 1;

    uint256 public funded; // USDG into the jackpot
    uint256 public paid; // USDG out of the jackpot to winners
    uint256 public claimedFromMine;
    uint256 public toPension;
    uint256 public lastCursor;
    mapping(uint256 epochId => uint256 count) public settleCount;

    bool public orderBroken;
    bool public windowBroken;
    bool public ownerMovedFunds;

    constructor(
        MockERC20 usdg_,
        MockMine mine_,
        FeeSplitter splitter_,
        JackpotHarness jackpot_,
        address owner_,
        address pension_
    ) {
        usdg = usdg_;
        mine = mine_;
        splitter = splitter_;
        jackpot = jackpot_;
        owner = owner_;
        pension = pension_;
        workers = [makeAddr("w0"), makeAddr("w1"), makeAddr("w2"), makeAddr("w3")];
    }

    // ---- shifts

    function newShift(uint8 who, bool recordIt, uint8 delay) external {
        mine.setShift(nextEpoch++, block.timestamp, workers[who % 4]);
        if (delay % 4 == 0) vm.warp(block.timestamp + delay % 70);
        if (recordIt) record();
    }

    function record() public {
        try jackpot.record() returns (uint256 epochId) {
            (, uint64 round,,,) = jackpot.shifts(epochId);
            if (jackpot.publishTime(round) < block.timestamp + 30) windowBroken = true;
        } catch {}
    }

    function settle(bool hit, uint8 salt) external {
        (bool pending, uint256 epochId, uint64 round) = jackpot.nextPending();
        if (!pending) return;
        if (block.timestamp < jackpot.publishTime(round)) vm.warp(jackpot.publishTime(round));

        (address worker,,,,) = jackpot.shifts(epochId);
        bytes memory beacon = jackpot.beaconFor(epochId, hit, salt);
        uint256 balanceBefore = usdg.balanceOf(worker);
        uint256 owedBefore = jackpot.owed(worker);

        try jackpot.settle(beacon) returns (bool won) {
            ++settleCount[epochId];
            paid += usdg.balanceOf(worker) - balanceBefore;
            if (!won && jackpot.owed(worker) != owedBefore) orderBroken = true;
        } catch {}

        if (jackpot.nextToSettle() < lastCursor) orderBroken = true;
        lastCursor = jackpot.nextToSettle();
    }

    function settleBeforePublication() external {
        (bool pending,, uint64 round) = jackpot.nextPending();
        if (!pending || block.timestamp >= jackpot.publishTime(round)) return;
        try jackpot.settle(abi.encodePacked(bytes32(uint256(1)))) {
            orderBroken = true;
        } catch {}
    }

    function claimPrize(uint8 who) external {
        address worker = workers[who % 4];
        uint256 balanceBefore = usdg.balanceOf(worker);
        vm.prank(worker);
        try jackpot.claimPrize() {
            paid += usdg.balanceOf(worker) - balanceBefore;
        } catch {}
    }

    // ---- fees

    function credit(uint32 amount) external {
        if (amount == 0) return;
        mine.credit(address(splitter), amount);
    }

    function distribute() public {
        uint256 claimable = mine.claimablePayment(address(splitter));
        uint256 jackpotBefore = usdg.balanceOf(address(jackpot));
        uint256 pensionBefore = usdg.balanceOf(pension);

        try splitter.distribute() {
            uint256 toJackpot = usdg.balanceOf(address(jackpot)) - jackpotBefore;
            uint256 toPensionNow = usdg.balanceOf(pension) - pensionBefore;
            claimedFromMine += claimable - mine.claimablePayment(address(splitter));
            funded += toJackpot;
            toPension += toPensionNow;

            assertEq(usdg.balanceOf(address(splitter)), splitter.jackpotOwed(), "splitter keeps nothing else");
            assertLe(toJackpot * 10_000, (toJackpot + toPensionNow) * 5000 + 10_000, "jackpot share capped");
        } catch {}
    }

    function pensionClaim() external {
        uint256 claimable = mine.claimablePayment(address(splitter));
        uint256 jackpotBefore = usdg.balanceOf(address(jackpot));
        uint256 pensionBefore = usdg.balanceOf(pension);

        vm.prank(pension);
        try splitter.claimPayment(pension) {
            claimedFromMine += claimable - mine.claimablePayment(address(splitter));
            funded += usdg.balanceOf(address(jackpot)) - jackpotBefore;
            toPension += usdg.balanceOf(pension) - pensionBefore;
        } catch {}
    }

    function donate(uint32 amount) external {
        usdg.mint(address(jackpot), amount);
        funded += amount;
    }

    // ---- environment

    function togglePause() external {
        usdg.setPaused(!usdg.paused());
    }

    function toggleBlock(uint8 who) external {
        address worker = workers[who % 4];
        usdg.setBlocked(worker, !usdg.blocked(worker));
    }

    function warp(uint16 seconds_) external {
        vm.warp(block.timestamp + seconds_);
    }

    /// @dev Changing the share first distributes earned fees (same as `distribute`), so do that first and check
    ///      that the owner action moves nothing on top of it.
    function ownerAction(uint16 value, uint8 which) external {
        distribute();
        if (splitter.jackpotOwed() != 0) return;

        uint256 jackpotBefore = usdg.balanceOf(address(jackpot));
        uint256 splitterBefore = usdg.balanceOf(address(splitter));
        uint256 pensionBefore = usdg.balanceOf(pension);
        uint256 potBefore = jackpot.pot();
        uint256 owedBefore = jackpot.owedTotal();

        vm.startPrank(owner);
        if (which % 3 == 0) {
            try splitter.setJackpotShare(value % 6001) {} catch {}
        } else if (which % 3 == 1) {
            try jackpot.setOdds(value % 1100) {} catch {}
        } else {
            try splitter.connect(address(0xdead), address(0xbeef)) {} catch {}
        }
        vm.stopPrank();

        if (
            usdg.balanceOf(address(jackpot)) != jackpotBefore
                || usdg.balanceOf(address(splitter)) != splitterBefore
                || usdg.balanceOf(pension) != pensionBefore || jackpot.pot() != potBefore
                || jackpot.owedTotal() != owedBefore || splitter.pension() != pension
        ) ownerMovedFunds = true;
    }
}

contract JackpotInvariantTest is Test {
    MockERC20 internal usdg;
    MockMine internal mine;
    FeeSplitter internal splitter;
    JackpotHarness internal jackpot;
    JackpotHandler internal handler;

    address internal owner = makeAddr("owner");
    address internal pension = makeAddr("pension");

    function setUp() public {
        vm.warp(1_800_000_000);
        usdg = new MockERC20("USDG", 6);
        mine = new MockMine(usdg);
        splitter = new FeeSplitter(address(mine), address(usdg), owner);
        jackpot = new JackpotHarness(address(mine), address(usdg), owner);
        vm.prank(owner);
        splitter.connect(pension, address(jackpot));

        handler = new JackpotHandler(usdg, mine, splitter, jackpot, owner, pension);
        targetContract(address(handler));
    }

    function invariant_PotPlusHeldPlusPaidEqualsFunded() public view {
        assertEq(jackpot.pot() + jackpot.owedTotal() + handler.paid(), handler.funded());
        assertGe(usdg.balanceOf(address(jackpot)), jackpot.owedTotal());
    }

    function invariant_EveryClaimedFeeIsAccountedFor() public view {
        assertGe(handler.funded() + handler.toPension() + splitter.jackpotOwed(), handler.claimedFromMine());
    }

    function invariant_SettlesInOrderOnce() public view {
        assertFalse(handler.orderBroken());
        assertFalse(handler.windowBroken());

        uint256 cursor = jackpot.nextToSettle();
        uint256 length = jackpot.queueLength();
        assertLe(cursor, length);
        for (uint256 i; i < length; ++i) {
            uint256 epochId = jackpot.queue(i);
            (,,, bool settled,) = jackpot.shifts(epochId);
            assertEq(settled, i < cursor);
            assertLe(handler.settleCount(epochId), 1);
        }
    }

    function invariant_OwnerCannotMoveFunds() public view {
        assertFalse(handler.ownerMovedFunds());
        assertLe(splitter.jackpotShareBps(), 5000);
        uint256 odds = jackpot.odds();
        assertTrue(odds >= 100 && odds <= 1000);
    }
}
