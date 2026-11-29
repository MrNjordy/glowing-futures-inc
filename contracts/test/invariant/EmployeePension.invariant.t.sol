// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";

import {EmployeePension} from "../../src/EmployeePension.sol";
import {MockERC20, MockMine} from "../utils/Mocks.sol";

contract PensionHandler is Test {
    EmployeePension public immutable pension;
    MockERC20 public immutable caps;
    MockERC20 public immutable usdg;
    MockMine public immutable mine;

    address[] public actors;
    uint256 public funded;
    uint256 public paidOut;
    uint256 public payoutMismatches;
    uint256 public weightMismatches;

    constructor(EmployeePension pension_, MockERC20 caps_, MockERC20 usdg_, MockMine mine_) {
        pension = pension_;
        caps = caps_;
        usdg = usdg_;
        mine = mine_;

        for (uint256 i; i < 6; ++i) {
            address actor = address(uint160(0xA000 + i));
            actors.push(actor);
            caps.mint(actor, 1e33);
            vm.prank(actor);
            caps.approve(address(pension), type(uint256).max);
        }
    }

    function actorCount() external view returns (uint256) {
        return actors.length;
    }

    // ---- actions

    function stake(uint256 seed, uint256 amount) external {
        uint256 size = amount % 3;
        if (size == 0) amount = bound(amount, 1, 1e6);
        else if (size == 1) amount = bound(amount, 1e15, 1e21);
        else amount = bound(amount, 1e21, 1e27);

        vm.prank(_actor(seed));
        pension.stake(amount);
        _checkWeights();
    }

    function withdraw(uint256 seed, uint256 amount) external {
        address actor = _actor(seed);
        uint256 balance = pension.balanceOf(actor);
        if (balance == 0) return;

        vm.prank(actor);
        pension.withdraw(bound(amount, 1, balance));
        _checkWeights();
    }

    function getReward(uint256 seed) external {
        address actor = _actor(seed);
        uint256 expected = pension.earned(actor);
        bool paused = usdg.paused();
        uint256 before = paused ? 0 : usdg.balanceOf(actor);

        vm.prank(actor);
        pension.getReward();
        _recordPayout(actor, expected, before, paused);
        _checkWeights();
    }

    function exit(uint256 seed) external {
        address actor = _actor(seed);
        uint256 expected = pension.earned(actor);
        bool paused = usdg.paused();
        uint256 before = paused ? 0 : usdg.balanceOf(actor);

        vm.prank(actor);
        pension.exit();
        _recordPayout(actor, expected, before, paused);
        _checkWeights();
    }

    function emergencyWithdraw(uint256 seed) external {
        address actor = _actor(seed);
        if (pension.balanceOf(actor) == 0) return;

        uint256 expected = pension.earned(actor);
        vm.prank(actor);
        pension.emergencyWithdraw();
        if (pension.earned(actor) != expected) ++payoutMismatches;
        _checkWeights();
    }

    function harvest() external {
        pension.harvest();
        _checkWeights();
    }

    function checkpoint(uint256 buckets) external {
        pension.checkpoint(bound(buckets, 0, 4));
    }

    function creditMine(uint256 amount) external {
        if (usdg.paused()) return;
        amount = amount % 2 == 0 ? bound(amount, 1, 2e6) : bound(amount, 1e6, 1e11);
        mine.credit(address(pension), amount);
        funded += amount;
    }

    function donate(uint256 amount) external {
        if (usdg.paused()) return;
        amount = bound(amount, 1, 5e6);
        usdg.mint(address(pension), amount);
        funded += amount;
    }

    function togglePause() external {
        usdg.setPaused(!usdg.paused());
    }

    function setMineMode(uint256 mode) external {
        mine.setMode(MockMine.Mode(mode % 5));
    }

    function warp(uint256 seconds_) external {
        uint256 range = seconds_ % 4;
        if (range == 0) seconds_ = bound(seconds_, 1, 1 hours);
        else if (range == 1) seconds_ = bound(seconds_, 1 hours, 1 days);
        else if (range == 2) seconds_ = bound(seconds_, 1 days, 8 days);
        else seconds_ = bound(seconds_, 8 days, 40 days);
        vm.warp(block.timestamp + seconds_);
    }

    // ---- helpers

    function _actor(uint256 seed) internal view returns (address) {
        return actors[seed % actors.length];
    }

    function _recordPayout(address actor, uint256 expected, uint256 before, bool paused) internal {
        if (paused) return;
        uint256 received = usdg.balanceOf(actor) - before;
        if (received != expected) ++payoutMismatches;
        paidOut += received;
    }

    /// @dev The stored total weight is only current once every passed step hour has been processed.
    function _checkWeights() internal {
        if (pension.lastProcessedHour() != block.timestamp / 1 hours) return;
        uint256 sum;
        for (uint256 i; i < actors.length; ++i) {
            sum += pension.weightOf(actors[i]);
        }
        if (sum != pension.totalWeight()) ++weightMismatches;
    }
}

contract EmployeePensionInvariantTest is Test {
    EmployeePension internal pension;
    MockERC20 internal caps;
    MockERC20 internal usdg;
    MockMine internal mine;
    PensionHandler internal handler;

    function setUp() public {
        vm.warp(1_800_000_000);
        caps = new MockERC20("CAPS", 18);
        usdg = new MockERC20("USDG", 6);
        mine = new MockMine(usdg);
        pension = new EmployeePension(address(caps), address(usdg), address(mine));
        handler = new PensionHandler(pension, caps, usdg, mine);
        targetContract(address(handler));
    }

    function invariant_Solvent() public view {
        uint256 owed;
        for (uint256 i; i < handler.actorCount(); ++i) {
            owed += pension.earned(handler.actors(i));
        }
        assertLe(owed, usdg.balanceOf(address(pension)), "earned exceeds balance");
        assertLe(owed, pension.accountedRewards(), "earned exceeds accounted");
        assertLe(pension.accountedRewards(), usdg.balanceOf(address(pension)), "accounted exceeds balance");
    }

    function invariant_NeverPaysMoreThanFunded() public view {
        assertLe(handler.paidOut() + usdg.balanceOf(address(pension)), handler.funded());
    }

    function invariant_StakesFullyBacked() public view {
        uint256 staked;
        for (uint256 i; i < handler.actorCount(); ++i) {
            staked += pension.balanceOf(handler.actors(i));
        }
        assertEq(staked, pension.totalStaked());
        assertEq(caps.balanceOf(address(pension)), staked);
    }

    function invariant_WeightsAddUp() public view {
        assertEq(handler.weightMismatches(), 0);
    }

    function invariant_EarnedEqualsPaid() public view {
        assertEq(handler.payoutMismatches(), 0);
    }
}
