// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";

import {LPFarm} from "../../src/LPFarm.sol";
import {MockERC20} from "../utils/Mocks.sol";

contract LPFarmHandler is Test {
    LPFarm public farm;
    MockERC20 public lp;
    MockERC20 public caps;
    address public owner;
    address[] public users;
    uint256 public funded;

    constructor(LPFarm farm_, MockERC20 lp_, MockERC20 caps_, address owner_) {
        (farm, lp, caps, owner) = (farm_, lp_, caps_, owner_);
        for (uint256 i; i < 4; i++) {
            address u = makeAddr(string(abi.encodePacked("u", i)));
            users.push(u);
            lp.mint(u, 1_000_000e18);
            vm.prank(u);
            lp.approve(address(farm), type(uint256).max);
        }
    }

    function usersLength() external view returns (uint256) {
        return users.length;
    }

    function stake(uint256 i, uint256 amount) external {
        address u = users[i % 4];
        if (lp.balanceOf(u) == 0) return;
        amount = bound(amount, 1, lp.balanceOf(u));
        vm.prank(u);
        farm.stake(amount);
    }

    function withdraw(uint256 i, uint256 amount) external {
        address u = users[i % 4];
        uint256 bal = farm.balanceOf(u);
        if (bal == 0) return;
        vm.prank(u);
        farm.withdraw(bound(amount, 1, bal));
    }

    function claim(uint256 i) external {
        vm.prank(users[i % 4]);
        farm.getReward();
    }

    function exit(uint256 i) external {
        vm.prank(users[i % 4]);
        farm.exit();
    }

    function emergency(uint256 i) external {
        address u = users[i % 4];
        if (farm.balanceOf(u) == 0) return;
        vm.prank(u);
        farm.emergencyWithdraw();
    }

    function fund(uint256 amount) external {
        amount = bound(amount, 1, 5_000_000e18);
        caps.mint(owner, amount);
        vm.startPrank(owner);
        caps.approve(address(farm), amount);
        farm.fund(amount);
        vm.stopPrank();
        funded += amount;
    }

    function setRate(uint256 rate) external {
        rate = bound(rate, 0, farm.MAX_DAILY_RATE());
        vm.prank(owner);
        farm.setDailyRate(rate);
    }

    function warp(uint256 secs) external {
        skip(bound(secs, 1, 3 days));
    }
}

contract LPFarmInvariant is Test {
    LPFarm farm;
    MockERC20 lp;
    MockERC20 caps;
    LPFarmHandler handler;

    function setUp() public {
        lp = new MockERC20("LP", 18);
        caps = new MockERC20("CAPS", 18);
        address owner = makeAddr("owner");
        farm = new LPFarm(address(lp), address(caps), 500_000e18, owner);
        handler = new LPFarmHandler(farm, lp, caps, owner);
        targetContract(address(handler));
    }

    /// Every staked LP token is held, and the sum of balances is totalSupply.
    function invariant_LpBacked() public view {
        uint256 sum;
        for (uint256 i; i < handler.usersLength(); i++) {
            sum += farm.balanceOf(handler.users(i));
        }
        assertEq(sum, farm.totalSupply());
        assertEq(lp.balanceOf(address(farm)), farm.totalSupply());
    }

    /// CAPS held always cover what is still to stream plus everything users can claim.
    function invariant_CapsSolvent() public view {
        uint256 owed;
        for (uint256 i; i < handler.usersLength(); i++) {
            owed += farm.earned(handler.users(i));
        }
        assertGe(caps.balanceOf(address(farm)), farm.rewardsRemaining() - farm.pendingStream() + owed);
    }

    /// Nothing ever paid out beyond what was funded.
    function invariant_NeverOverpays() public view {
        uint256 paid;
        for (uint256 i; i < handler.usersLength(); i++) {
            paid += caps.balanceOf(handler.users(i));
        }
        assertLe(paid + caps.balanceOf(address(farm)), handler.funded());
        assertLe(paid, handler.funded());
    }
}
