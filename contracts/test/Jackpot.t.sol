// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test, console2} from "forge-std/Test.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

import {Jackpot} from "../src/Jackpot.sol";
import {JackpotHarness, MockERC20, MockMine} from "./utils/Mocks.sol";

/// @dev Signature checks against real rounds published by drand's evmnet beacon
///      (api.drand.sh/04f1e9062b8a81f848fded9c12306733282b2727ecced50032187751166ec8c3/public/<round>).
contract JackpotDrandTest is Test {
    MockERC20 internal usdg;
    MockMine internal mine;
    Jackpot internal jackpot;
    address internal worker = makeAddr("worker");

    bytes internal constant SIG_1000 =
        hex"06fd5996329504d3a56b482d9222bf7205857d0a9559ddd216ca31a286f6a8cc0a120f021aac2f13553fb164f62bc3a5ca32c76dea88a777b39bcf3cac5fdbd6";

    function setUp() public {
        usdg = new MockERC20("USDG", 6);
        mine = new MockMine(usdg);
        jackpot = new Jackpot(address(mine), address(usdg), address(this));
    }

    /// @dev Records a shift that started exactly ROLL_DELAY before `round` is published.
    function _recordForRound(uint256 epochId, uint64 round) internal {
        uint256 published = jackpot.publishTime(round);
        mine.setShift(epochId, published - jackpot.ROLL_DELAY(), worker);
        vm.warp(published - jackpot.ROLL_DELAY() + 5);
        jackpot.record();

        (, uint64 boundRound,,,) = jackpot.shifts(epochId);
        assertEq(boundRound, round);
    }

    function test_RealSignaturesVerify() public {
        uint64[4] memory rounds = [uint64(1000), 20_395_695, 20_395_697, 20_395_701];
        bytes[4] memory signatures = [
            SIG_1000,
            bytes(
                hex"06cc13be3c0bd4f606951704eef794a8949fdf30f6fffa6a8b124f65a39a1d9e10284d65ca123945945f11e30ef4b7cc26004ad4efe3d15702bd421bae12be57"
            ),
            bytes(
                hex"265f9af5b5f4b191ea7a524959949f27804d68bbfa48aa946d12a9becc05b3bc26eb14fb7a10633ad0ae0f341aa2e746585c89d4edc9ece6fe10df80a691e17b"
            ),
            bytes(
                hex"11f66d48523a18df7cbbf95b524db1be8355276b9fe00b77a0447a4c6c2203d5114b283a0e91b29a400364d231a6a0e33603bd4861de4e89f5ee7e377e424e71"
            )
        ];
        bytes32[4] memory randomness = [
            bytes32(0x0e6745667465a6f9dce5d5f994656955080be14c469ff17fc4fc588c925a8504),
            0xbe294246aba0dbfd05169da53975ea06d4230c64e862e7ff5255bcc8d51e2df3,
            0x7e7e8d2495466ba35b921c7a23da72180049e209aea5b1bc5dd099935332a2d0,
            0xf13db743f07d6a6ceb967fbe2897dbbc4dc92a613744d91b77527017c00c047b
        ];

        for (uint256 i; i < 4; ++i) {
            assertEq(sha256(signatures[i]), randomness[i]);
            _recordForRound(100 + i, rounds[i]);

            uint256 gasBefore = gasleft();
            jackpot.settle(signatures[i]);
            console2.log("settle gas", gasBefore - gasleft());
        }
        assertEq(jackpot.nextToSettle(), 4);
    }

    function test_RejectsWrongRoundAndBadSignatures() public {
        _recordForRound(1, 1001);

        vm.expectRevert(Jackpot.InvalidSignature.selector);
        jackpot.settle(SIG_1000);

        vm.expectRevert(Jackpot.InvalidSignature.selector);
        jackpot.settle(hex"1234");

        bytes memory negated = bytes.concat(SIG_1000);
        uint256 y;
        assembly {
            y := mload(add(negated, 0x40))
        }
        uint256 fieldModulus = 0x30644e72e131a029b85045b68181585d97816a916871ca8d3c208c16d87cfd47;
        uint256 negatedY = fieldModulus - y;
        assembly {
            mstore(add(negated, 0x40), negatedY)
        }
        vm.expectRevert(Jackpot.InvalidSignature.selector);
        jackpot.settle(negated);

        assertEq(jackpot.nextToSettle(), 0);
    }
}

contract JackpotTest is Test {
    uint256 internal constant USDG = 1e6;

    MockERC20 internal usdg;
    MockMine internal mine;
    JackpotHarness internal jackpot;

    address internal owner = makeAddr("owner");
    address internal alice = makeAddr("alice");
    address internal bob = makeAddr("bob");

    function setUp() public {
        vm.warp(1_800_000_000);
        usdg = new MockERC20("USDG", 6);
        mine = new MockMine(usdg);
        jackpot = new JackpotHarness(address(mine), address(usdg), owner);
    }

    /// @dev Starts and records a shift, then moves past its round.
    function _shift(uint256 epochId, address worker) internal {
        mine.setShift(epochId, block.timestamp, worker);
        jackpot.record();
        vm.warp(block.timestamp + 2 minutes);
    }

    function _beacon(uint256 epochId, bool hit) internal view returns (bytes memory) {
        return jackpot.beaconFor(epochId, hit, 0);
    }

    // ---------------------------------------------------------------------------------------------------------
    // Payouts
    // ---------------------------------------------------------------------------------------------------------

    function test_HitPaysTheWholePot() public {
        usdg.mint(address(jackpot), 37 * USDG);
        _shift(1, alice);

        assertTrue(jackpot.settle(_beacon(1, true)));
        assertEq(usdg.balanceOf(alice), 37 * USDG);
        assertEq(jackpot.pot(), 0);
    }

    function test_MissKeepsThePot() public {
        usdg.mint(address(jackpot), 10 * USDG);
        _shift(1, alice);
        assertFalse(jackpot.settle(_beacon(1, false)));

        usdg.mint(address(jackpot), 5 * USDG);
        _shift(2, bob);
        assertTrue(jackpot.settle(_beacon(2, true)));

        assertEq(usdg.balanceOf(alice), 0);
        assertEq(usdg.balanceOf(bob), 15 * USDG);
    }

    function test_SettlesInRecordOrder() public {
        usdg.mint(address(jackpot), 20 * USDG);
        _shift(1, alice);
        _shift(2, bob);

        (, uint256 next,) = jackpot.nextPending();
        assertEq(next, 1);
        assertTrue(jackpot.settle(_beacon(1, true)));
        assertEq(usdg.balanceOf(alice), 20 * USDG);

        assertTrue(jackpot.settle(_beacon(2, true)));
        assertEq(usdg.balanceOf(bob), 0, "pot already won");

        bytes memory beacon = _beacon(2, true);
        vm.expectRevert(Jackpot.NothingToSettle.selector);
        jackpot.settle(beacon);
    }

    function test_FailedTransferIsHeldForTheWinner() public {
        usdg.mint(address(jackpot), 30 * USDG);
        _shift(1, alice);

        usdg.setPaused(true);
        assertTrue(jackpot.settle(_beacon(1, true)));
        assertEq(jackpot.owed(alice), 30 * USDG);
        assertEq(jackpot.pot(), 0);

        usdg.setPaused(false);
        usdg.mint(address(jackpot), 4 * USDG);
        assertEq(jackpot.pot(), 4 * USDG, "held prize is not part of the next pot");

        vm.prank(alice);
        jackpot.claimPrize();
        assertEq(usdg.balanceOf(alice), 30 * USDG);
    }

    function test_SameChanceWhateverThePrice() public {
        mine.setShift(1, block.timestamp, alice);
        mine.setStartPrice(60e6);
        jackpot.record();
        (,,,, uint64 paid) = jackpot.shifts(1);
        assertEq(paid, 30e6);

        mine.setShift(2, block.timestamp, bob);
        mine.setStartPrice(1e6);
        jackpot.record();

        (,, uint16 odds1,,) = jackpot.shifts(1);
        (,, uint16 odds2,,) = jackpot.shifts(2);
        assertEq(odds1, 150);
        assertEq(odds2, 150);

        uint256 hits;
        uint256 samples = 30_000;
        for (uint256 i; i < samples; ++i) {
            if (jackpot.rollOf(keccak256(abi.encode(i)), 1, 150) == 0) ++hits;
        }
        assertApproxEqRel(hits * 150, samples, 0.15e18);
    }

    // ---------------------------------------------------------------------------------------------------------
    // Recording
    // ---------------------------------------------------------------------------------------------------------

    function test_RecordingWindow() public {
        mine.setShift(7, block.timestamp, alice);
        vm.warp(block.timestamp + 55);
        jackpot.record();

        vm.expectRevert(Jackpot.AlreadyRecorded.selector);
        jackpot.record();

        mine.setShift(8, block.timestamp, bob);
        vm.warp(block.timestamp + 65);
        vm.expectRevert(Jackpot.TooLate.selector);
        jackpot.record();

        mine.setShift(9, block.timestamp, address(0));
        vm.expectRevert(Jackpot.NoWorker.selector);
        jackpot.record();
    }

    function test_RecordingWindowEdge() public {
        uint256 start = block.timestamp;
        uint256 published = jackpot.publishTime(jackpot.roundAt(start + 90));

        mine.setShift(1, start, alice);
        vm.warp(published - 30);
        jackpot.record();

        mine.setShift(2, start, bob);
        vm.warp(published - 29);
        vm.expectRevert(Jackpot.TooLate.selector);
        jackpot.record();
    }

    function test_RoundIsSetByShiftStart() public {
        uint256 start = block.timestamp;
        mine.setShift(3, start, alice);
        vm.warp(start + 40);
        jackpot.record();

        (, uint64 round,,,) = jackpot.shifts(3);
        assertEq(round, jackpot.roundAt(start + 90));
        assertGe(jackpot.publishTime(round), start + 90);
        assertLt(jackpot.publishTime(round), start + 93);
    }

    function test_RejectsFutureStartTime() public {
        mine.setShift(1, block.timestamp + 365 days, alice);
        vm.expectRevert(Jackpot.BadStartTime.selector);
        jackpot.record();
    }

    function test_ShiftReplacedBeforeRecordingGetsNoRoll() public {
        mine.setShift(1, block.timestamp, alice);
        mine.setShift(2, block.timestamp, bob);
        jackpot.record();

        (address worker1,,,,) = jackpot.shifts(1);
        (address worker2,,,,) = jackpot.shifts(2);
        assertEq(worker1, address(0));
        assertEq(worker2, bob);
    }

    function test_ShiftsSharingARoundRollIndependently() public {
        mine.setShift(1, block.timestamp, alice);
        jackpot.record();
        mine.setShift(2, block.timestamp, bob);
        jackpot.record();

        (, uint64 round1,,,) = jackpot.shifts(1);
        (, uint64 round2,,,) = jackpot.shifts(2);
        assertEq(round1, round2);

        uint256 differences;
        for (uint256 i; i < 20; ++i) {
            bytes32 beacon = keccak256(abi.encode(i));
            if (jackpot.rollOf(beacon, 1, 150) != jackpot.rollOf(beacon, 2, 150)) ++differences;
        }
        assertGt(differences, 15);
    }

    function test_EpochZeroIsDistinctFromAnEmptyQueue() public {
        (bool pending,,) = jackpot.nextPending();
        assertFalse(pending);

        mine.setShift(0, block.timestamp, alice);
        jackpot.record();
        (bool pendingNow, uint256 epochId, uint64 round) = jackpot.nextPending();
        assertTrue(pendingNow);
        assertEq(epochId, 0);
        assertGt(round, 0);
    }

    function testFuzz_RoundAt(uint64 offset) public view {
        uint256 t = jackpot.DRAND_GENESIS() + 1 + uint256(offset);
        uint64 round = jackpot.roundAt(t);
        assertGe(jackpot.publishTime(round), t);
        assertLt(jackpot.publishTime(round) - t, 3);
        if (round > 1) assertLt(jackpot.publishTime(round - 1), t);
    }

    // ---------------------------------------------------------------------------------------------------------
    // Stale rounds and owner powers
    // ---------------------------------------------------------------------------------------------------------

    function test_StaleShiftCanBeVoidedAfterAWeek() public {
        usdg.mint(address(jackpot), 9 * USDG);
        _shift(1, alice);
        _shift(2, bob);
        (, uint64 round,,,) = jackpot.shifts(1);

        vm.warp(jackpot.publishTime(round) + 7 days);
        vm.expectRevert(Jackpot.NotStale.selector);
        jackpot.voidStale();

        vm.warp(jackpot.publishTime(round) + 7 days + 1);
        jackpot.voidStale();
        (, uint256 next,) = jackpot.nextPending();
        assertEq(next, 2);

        assertTrue(jackpot.settle(_beacon(2, true)));
        assertEq(usdg.balanceOf(bob), 9 * USDG);
    }

    function test_OddsOwnerOnlyAndForFutureShifts() public {
        _shift(1, alice);

        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, address(this)));
        jackpot.setOdds(250);

        vm.startPrank(owner);
        vm.expectRevert(Jackpot.OddsOutOfRange.selector);
        jackpot.setOdds(99);
        vm.expectRevert(Jackpot.OddsOutOfRange.selector);
        jackpot.setOdds(1001);
        jackpot.setOdds(250);
        vm.stopPrank();

        _shift(2, bob);
        (,, uint16 odds1,,) = jackpot.shifts(1);
        (,, uint16 odds2,,) = jackpot.shifts(2);
        assertEq(odds1, 150);
        assertEq(odds2, 250);
    }

    function test_OwnershipCannotBeRenounced() public {
        vm.prank(owner);
        vm.expectRevert(Jackpot.RenounceDisabled.selector);
        jackpot.renounceOwnership();
    }

    function testFuzz_PaysOutExactlyWhatItHolds(uint8 count, uint256 seed) public {
        uint256 shiftCount = bound(count, 1, 40);
        uint256 funded;

        for (uint256 i = 1; i <= shiftCount; ++i) {
            uint256 amount = uint256(keccak256(abi.encode(seed, i))) % (20 * USDG);
            usdg.mint(address(jackpot), amount);
            funded += amount;

            _shift(i, i % 2 == 0 ? alice : bob);
            bool hit = uint256(keccak256(abi.encode(seed, i, "hit"))) % 4 == 0;
            jackpot.settle(_beacon(i, hit));
        }
        assertEq(usdg.balanceOf(alice) + usdg.balanceOf(bob) + jackpot.pot(), funded);
    }
}
