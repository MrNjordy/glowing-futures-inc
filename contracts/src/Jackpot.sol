// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Ownable, Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

import {IMineSlot} from "./interfaces/IMine.sol";
import {BLS} from "./vendor/drand/BLS.sol";

/// @title Shift Jackpot
/// @author Glowing Futures Inc.
/// @notice A USDG pot that builds up from 1% of every shift until it hits. Every shift worked at the Mine gets
///         one roll, with a 1-in-`odds` chance that the whole pot goes to the worker on that shift.
/// @dev Randomness comes from drand's evmnet beacon (League of Entropy), verified on-chain as a BLS signature on
///      BN254. Each shift is bound to the round published `ROLL_DELAY` after the shift started, so the round is set
///      by the Mine and nobody can pick it. Recording closes `RECORD_MARGIN` before that round is published, so
///      the result is unknown to everyone when a shift is recorded. Shifts settle strictly in the order recorded.
///      The owner can only change the odds for future shifts and can never touch the pot.
contract Jackpot is Ownable2Step, ReentrancyGuard {
    using SafeERC20 for IERC20;

    struct Shift {
        address worker;
        uint64 round;
        uint16 odds;
        bool settled;
        uint64 paid;
    }

    /// @dev drand evmnet, chain hash 04f1e9062b8a81f848fded9c12306733282b2727ecced50032187751166ec8c3.
    uint256 public constant DRAND_GENESIS = 1_727_521_075;
    uint256 public constant DRAND_PERIOD = 3 seconds;
    string public constant DRAND_DST = "BLS_SIG_BN254G1_XMD:KECCAK-256_SVDW_RO_NUL_";

    uint256 public constant ROLL_DELAY = 90 seconds;
    uint256 public constant RECORD_MARGIN = 30 seconds;
    uint256 public constant STALE_AFTER = 7 days;
    uint256 public constant MIN_ODDS = 100;
    uint256 public constant MAX_ODDS = 1000;

    /// @dev The Mine starts each auction at max(2 x price paid, 1 USDG).
    uint256 private constant MINE_MIN_START_PRICE = 1e6;

    IMineSlot public immutable mine;
    IERC20 public immutable usdg;

    uint256 public odds = 150;

    mapping(uint256 epochId => Shift) public shifts;
    uint256[] public queue;
    uint256 public nextToSettle;

    /// @notice Prizes whose transfer failed, held for their winners.
    mapping(address worker => uint256 amount) public owed;
    uint256 public owedTotal;

    event ShiftRecorded(
        uint256 indexed epochId, address indexed worker, uint64 round, uint256 odds, uint256 paid
    );
    event Rolled(uint256 indexed epochId, address indexed worker, uint256 roll, uint256 paid, bool hit);
    event ShiftVoided(uint256 indexed epochId, uint64 round);
    event JackpotWon(uint256 indexed epochId, address indexed worker, uint256 amount);
    event PrizeHeld(address indexed worker, uint256 amount);
    event PrizeClaimed(address indexed worker, uint256 amount);
    event OddsChanged(uint256 oldOdds, uint256 newOdds);

    error AlreadyRecorded();
    error BadStartTime();
    error InvalidSignature();
    error NoWorker();
    error NotStale();
    error NothingOwed();
    error NothingToSettle();
    error OddsOutOfRange();
    error RenounceDisabled();
    error TooLate();

    constructor(address mine_, address usdg_, address owner_) Ownable(owner_) {
        mine = IMineSlot(mine_);
        usdg = IERC20(usdg_);
    }

    // ---------------------------------------------------------------------------------------------------------
    // Shifts
    // ---------------------------------------------------------------------------------------------------------

    /// @notice Records the shift currently being worked. Anyone can call it, within about a minute of the shift
    ///         starting.
    function record() external nonReentrant returns (uint256 epochId) {
        IMineSlot.Slot memory current = mine.slot();
        if (current.miner == address(0)) revert NoWorker();
        if (current.auctionStartedAt > block.timestamp || current.auctionStartedAt <= DRAND_GENESIS) {
            revert BadStartTime();
        }

        epochId = current.epochId;
        if (shifts[epochId].round != 0) revert AlreadyRecorded();

        uint64 round = roundAt(current.auctionStartedAt + ROLL_DELAY);
        if (block.timestamp + RECORD_MARGIN > publishTime(round)) revert TooLate();

        uint256 paid = current.initialPrice > MINE_MIN_START_PRICE ? current.initialPrice / 2 : 0;
        shifts[epochId] = Shift({
            worker: current.miner, round: round, odds: uint16(odds), settled: false, paid: uint64(paid)
        });
        queue.push(epochId);

        emit ShiftRecorded(epochId, current.miner, round, odds, paid);
    }

    /// @notice Settles the next shift in line using the signature of its drand round (64 bytes, as published at
    ///         api.drand.sh/<chain hash>/public/<round>). Anyone can call it. On a hit the pot goes to the worker.
    function settle(bytes calldata signature) external nonReentrant returns (bool hit) {
        if (nextToSettle >= queue.length) revert NothingToSettle();

        uint256 epochId = queue[nextToSettle];
        Shift storage shift = shifts[epochId];
        bytes32 beacon = _verify(signature, shift.round);

        unchecked {
            ++nextToSettle;
        }
        shift.settled = true;

        uint256 roll =
            uint256(keccak256(abi.encode(beacon, block.chainid, address(this), epochId))) % shift.odds;
        hit = roll == 0;
        emit Rolled(epochId, shift.worker, roll, shift.paid, hit);

        if (hit) _pay(epochId, shift.worker);
    }

    /// @notice Skips the next shift when its round still hasn't been proven a week after publication, so a drand
    ///         outage can never freeze the queue. The pot stays for later shifts. Anyone can call it.
    function voidStale() external nonReentrant {
        if (nextToSettle >= queue.length) revert NothingToSettle();

        uint256 epochId = queue[nextToSettle];
        Shift storage shift = shifts[epochId];
        if (block.timestamp <= publishTime(shift.round) + STALE_AFTER) revert NotStale();

        unchecked {
            ++nextToSettle;
        }
        shift.settled = true;
        emit ShiftVoided(epochId, shift.round);
    }

    /// @notice Collects a prize that couldn't be sent automatically, for example while USDG was paused.
    function claimPrize() external nonReentrant {
        uint256 amount = owed[msg.sender];
        if (amount == 0) revert NothingOwed();

        owed[msg.sender] = 0;
        owedTotal -= amount;
        usdg.safeTransfer(msg.sender, amount);
        emit PrizeClaimed(msg.sender, amount);
    }

    // ---------------------------------------------------------------------------------------------------------
    // Owner
    // ---------------------------------------------------------------------------------------------------------

    /// @notice Sets the odds (1 in `newOdds`, from 100 to 1,000) for shifts recorded from now on.
    function setOdds(uint256 newOdds) external onlyOwner {
        if (newOdds < MIN_ODDS || newOdds > MAX_ODDS) revert OddsOutOfRange();
        emit OddsChanged(odds, newOdds);
        odds = newOdds;
    }

    /// @dev Ownership can be transferred (in two steps) but never dropped.
    function renounceOwnership() public pure override {
        revert RenounceDisabled();
    }

    // ---------------------------------------------------------------------------------------------------------
    // Views
    // ---------------------------------------------------------------------------------------------------------

    function queueLength() external view returns (uint256) {
        return queue.length;
    }

    /// @notice The next shift waiting for its roll.
    function nextPending() external view returns (bool pending, uint256 epochId, uint64 round) {
        if (nextToSettle >= queue.length) return (false, 0, 0);
        epochId = queue[nextToSettle];
        return (true, epochId, shifts[epochId].round);
    }

    /// @notice USDG won on the next hit.
    function pot() public view returns (uint256) {
        uint256 balance = usdg.balanceOf(address(this));
        return balance > owedTotal ? balance - owedTotal : 0;
    }

    /// @notice First drand round published at or after time `t`.
    function roundAt(uint256 t) public pure returns (uint64) {
        if (t <= DRAND_GENESIS) return 1;
        return uint64((t - DRAND_GENESIS + DRAND_PERIOD - 1) / DRAND_PERIOD + 1);
    }

    function publishTime(uint64 round) public pure returns (uint256) {
        return DRAND_GENESIS + (uint256(round) - 1) * DRAND_PERIOD;
    }

    // ---------------------------------------------------------------------------------------------------------
    // Internal
    // ---------------------------------------------------------------------------------------------------------

    /// @dev Verifies a drand evmnet signature for `round` and returns the round's randomness.
    function _verify(bytes calldata signature, uint64 round) internal view virtual returns (bytes32) {
        if (signature.length != 64) revert InvalidSignature();

        BLS.PointG1 memory sig = BLS.g1Unmarshal(signature);
        if (!BLS.isValidPointG1(sig)) revert InvalidSignature();

        bytes memory message = abi.encodePacked(keccak256(abi.encodePacked(round)));
        BLS.PointG1 memory hashed = BLS.hashToPoint(bytes(DRAND_DST), message);
        (bool pairingOk, bool callOk) = BLS.verifySingle(sig, _drandPublicKey(), hashed);
        if (!pairingOk || !callOk) revert InvalidSignature();

        return sha256(signature);
    }

    /// @dev Pays the whole pot. If the transfer fails the prize is held for the worker and the queue moves on.
    function _pay(uint256 epochId, address worker) private {
        uint256 amount = pot();
        if (amount == 0) return;

        emit JackpotWon(epochId, worker, amount);
        if (!_tryTransfer(worker, amount)) {
            owed[worker] += amount;
            owedTotal += amount;
            emit PrizeHeld(worker, amount);
        }
    }

    function _tryTransfer(address to, uint256 amount) private returns (bool) {
        (bool ok, bytes memory ret) = address(usdg).call(abi.encodeCall(IERC20.transfer, (to, amount)));
        if (!ok) return false;
        if (ret.length == 0) return address(usdg).code.length > 0;
        return ret.length >= 32 && abi.decode(ret, (bool));
    }

    /// @dev drand evmnet group public key (G2).
    function _drandPublicKey() private pure returns (BLS.PointG2 memory) {
        return BLS.PointG2(
            [
                0x557ec32c2ad488e4d4f6008f89a346f18492092ccc0d594610de2732c8b808f,
                0x7e1d1d335df83fa98462005690372c643340060d205306a9aa8106b6bd0b382
            ],
            [
                0x297d3a4f9749b33eb2d904c9d9ebf17224150ddd7abd7567a9bec6c74480ee0b,
                0x95685ae3a85ba243747b1b2f426049010f6b73a0cf1d389351d5aaaa1047f6
            ]
        );
    }
}
