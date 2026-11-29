// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

import {IMine, IMineSlot} from "../../src/interfaces/IMine.sol";
import {Jackpot} from "../../src/Jackpot.sol";

/// @dev ERC20 with configurable decimals, an issuer-style pause and a block list (USDG has both).
contract MockERC20 is ERC20 {
    uint8 private immutable _decimals;
    bool public paused;
    mapping(address => bool) public blocked;

    constructor(string memory symbol, uint8 decimals_) ERC20(symbol, symbol) {
        _decimals = decimals_;
    }

    function decimals() public view override returns (uint8) {
        return _decimals;
    }

    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }

    function setPaused(bool paused_) external {
        paused = paused_;
    }

    function setBlocked(address account, bool blocked_) external {
        blocked[account] = blocked_;
    }

    function _update(address from, address to, uint256 value) internal override {
        require(!paused, "paused");
        require(!blocked[from] && !blocked[to], "blocked");
        super._update(from, to, value);
    }
}

/// @dev Stand-in for the GlazeCorp Mine: creator-fee pull claims plus the current-shift slot.
///      Modes simulate a misbehaving Mine.
contract MockMine is IMine {
    enum Mode {
        Normal,
        Reverts, // both the view and the claim revert
        EmptyReturn, // the view returns no data
        BurnsGas, // the view burns all gas it is given
        ClaimReverts // only the claim reverts
    }

    MockERC20 public immutable usdg;
    Mode public mode;
    mapping(address => uint256) internal _credit;
    IMineSlot.Slot internal _slot;

    error NothingToClaim(address account);

    constructor(MockERC20 usdg_) {
        usdg = usdg_;
    }

    function setMode(Mode mode_) external {
        mode = mode_;
    }

    function credit(address account, uint256 amount) external {
        usdg.mint(address(this), amount);
        _credit[account] += amount;
    }

    function claimablePayment(address account) external view returns (uint256) {
        if (mode == Mode.Reverts) revert("mine paused");
        if (mode == Mode.EmptyReturn) {
            assembly {
                return(0, 0)
            }
        }
        if (mode == Mode.BurnsGas) {
            uint256 i;
            while (true) {
                unchecked {
                    ++i;
                }
            }
        }
        return _credit[account];
    }

    function claimPayment(address account) external {
        if (mode == Mode.Reverts || mode == Mode.ClaimReverts) revert("mine paused");
        uint256 amount = _credit[account];
        if (amount == 0) revert NothingToClaim(account);
        _credit[account] = 0;
        usdg.transfer(account, amount);
    }

    /// @dev New shift. The start price defaults to 30 USDG, i.e. a shift paid 15 USDG.
    function setShift(uint256 epochId, uint256 startedAt, address miner) external {
        _slot.epochId = epochId;
        _slot.initialPrice = 30e6;
        _slot.auctionStartedAt = startedAt;
        _slot.miner = miner;
    }

    function setStartPrice(uint256 price) external {
        _slot.initialPrice = price;
    }

    function slot() external view returns (IMineSlot.Slot memory) {
        return _slot;
    }
}

/// @dev Jackpot that takes the beacon straight from the "signature" so tests can choose hits and misses.
///      Like the real contract, a round can only be used once it has been published.
contract JackpotHarness is Jackpot {
    constructor(address mine_, address usdg_, address owner_) Jackpot(mine_, usdg_, owner_) {}

    function rollOf(bytes32 beacon, uint256 epochId, uint256 odds_) public view returns (uint256) {
        return uint256(keccak256(abi.encode(beacon, block.chainid, address(this), epochId))) % odds_;
    }

    /// @dev A beacon that makes `epochId` hit (or miss).
    function beaconFor(uint256 epochId, bool hit, uint256 salt) external view returns (bytes memory beacon) {
        (,, uint16 shiftOdds,,) = this.shifts(epochId);
        for (uint256 i; beacon.length == 0; ++i) {
            bytes32 candidate = keccak256(abi.encode(salt, i, epochId));
            if ((rollOf(candidate, epochId, shiftOdds) == 0) == hit) beacon = abi.encodePacked(candidate);
        }
    }

    function _verify(bytes calldata signature, uint64 round) internal view override returns (bytes32) {
        require(block.timestamp >= publishTime(round), "round not published");
        return bytes32(signature);
    }
}
