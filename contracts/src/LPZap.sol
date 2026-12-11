// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {SafeCast} from "@openzeppelin/contracts/utils/math/SafeCast.sol";

interface IWETH {
    function deposit() external payable;
    function withdraw(uint256 amount) external;
}

interface IZapRouter {
    function execute(bytes calldata commands, bytes[] calldata inputs, uint256 deadline) external payable;
}

interface IZapPermit2 {
    function approve(address token, address spender, uint160 amount, uint48 expiration) external;
}

/// @notice GlazeCorp's full-range hook for the CAPS/WETH pool. Token 0 is WETH, token 1 is CAPS. It takes from
///         the caller only what it uses and mints the LP token to `to`.
interface IFullRangeHook {
    struct AddLiquidityParams {
        address lpToken;
        uint256 amount0Desired;
        uint256 amount1Desired;
        uint256 amount0Min;
        uint256 amount1Min;
        uint256 minLiquidity;
        address to;
        uint256 deadline;
    }

    function addLiquidity(AddLiquidityParams calldata params) external;
}

interface ILPFarm {
    function stakeFor(address account, uint256 amount) external;
}

/// @title LP Zap
/// @author Glowing Futures Inc.
/// @notice Turn ETH, USDG or any token into CAPS/WETH liquidity and stake it in the LP farm, in one transaction.
///         Bring ETH and CAPS to add liquidity directly, or bring one token and let the swaps make the pair.
///         Whatever the pool does not take is sent back (WETH as ETH).
/// @dev Holds nothing between transactions and has no owner. Each call:
///      1. takes `amountIn` of `tokenIn` (address(0) for ETH, sent as value) and `capsIn` CAPS from the caller;
///      2. runs the swap legs in order. Before each leg any ETH held is wrapped into WETH. A leg may spend at most
///         `maxIn` of its `tokenIn` through Permit2, allowance reset afterwards; the Universal Router commands are
///         built by the website and are only trusted with that allowance;
///      3. adds all the WETH and CAPS the call ended up with to the pool through the hook, with the caller's
///         minimums;
///      4. stakes the LP tokens in the farm for the caller and sends back the leftover WETH (as ETH), CAPS,
///         `tokenIn` and every leg's token.
///      Every amount is measured against the balances held before the call (WETH, CAPS, ETH, LP, `tokenIn` and
///      every leg's token), so tokens sent here by mistake are never used or paid out: a call that ends below any
///      of them reverts. Tokens a leg touches that are none of these are not checked, so legs should only route
///      through tokens they also list as a leg's `tokenIn`.
contract LPZap is ReentrancyGuard {
    using SafeERC20 for IERC20;

    struct Leg {
        address tokenIn; // the token the router may take from this contract for this leg (never ETH)
        uint256 maxIn;
        bytes commands;
        bytes[] inputs;
    }

    struct Snapshot {
        uint256 eth;
        uint256 weth;
        uint256 caps;
        uint256 tokenIn;
    }

    struct AddParams {
        uint256 wethMin;
        uint256 capsMin;
        uint256 minLiquidity;
        uint256 deadline;
    }

    ILPFarm public immutable farm;
    IFullRangeHook public immutable hook;
    IERC20 public immutable lpToken;
    IERC20 public immutable weth;
    IERC20 public immutable caps;
    IZapRouter public immutable router;
    IZapPermit2 public immutable permit2;

    event Zapped(
        address indexed user, address indexed tokenIn, uint256 amountIn, uint256 capsIn, uint256 liquidity
    );

    error ZeroAddress();
    error BadValue();
    error Expired();
    error NothingAdded();
    error LowLiquidity(uint256 got, uint256 min);
    error EthRefundFailed();
    error UnexpectedEth();
    error StrayTouched(address token);

    constructor(
        address farm_,
        address hook_,
        address lpToken_,
        address weth_,
        address caps_,
        address router_,
        address permit2_
    ) {
        if (
            farm_ == address(0) || hook_ == address(0) || lpToken_ == address(0) || weth_ == address(0)
                || caps_ == address(0) || router_ == address(0) || permit2_ == address(0)
        ) revert ZeroAddress();
        farm = ILPFarm(farm_);
        hook = IFullRangeHook(hook_);
        lpToken = IERC20(lpToken_);
        weth = IERC20(weth_);
        caps = IERC20(caps_);
        router = IZapRouter(router_);
        permit2 = IZapPermit2(permit2_);
    }

    /// @notice ETH only arrives during a zap (from WETH or the router).
    receive() external payable {
        if (!_reentrancyGuardEntered()) revert UnexpectedEth();
    }

    /// @param tokenIn Token paid in (address(0) for ETH, sent as value; then amountIn must equal the value).
    /// @param amountIn Amount of tokenIn.
    /// @param capsIn CAPS taken from the caller on top (0 for none).
    /// @param legs Swaps run in order (empty to add the tokens as they are).
    /// @param p Minimum WETH and CAPS the pool must take, minimum LP tokens, and the deadline.
    /// @return liquidity LP tokens staked for the caller.
    function zap(address tokenIn, uint256 amountIn, uint256 capsIn, Leg[] calldata legs, AddParams calldata p)
        external
        payable
        nonReentrant
        returns (uint256 liquidity)
    {
        if (block.timestamp > p.deadline) revert Expired();

        // balances that are not this caller's
        Snapshot memory before = Snapshot({
            eth: address(this).balance - msg.value,
            weth: weth.balanceOf(address(this)),
            caps: caps.balanceOf(address(this)),
            tokenIn: tokenIn != address(0) ? IERC20(tokenIn).balanceOf(address(this)) : 0
        });

        uint256 lpBefore = lpToken.balanceOf(address(this));
        uint256[] memory legBefore = new uint256[](legs.length);
        for (uint256 i; i < legs.length; i++) {
            if (legs[i].tokenIn == address(0)) revert ZeroAddress();
            legBefore[i] = IERC20(legs[i].tokenIn).balanceOf(address(this));
        }

        if (tokenIn != address(0)) {
            if (msg.value != 0) revert BadValue();
            if (amountIn != 0) IERC20(tokenIn).safeTransferFrom(msg.sender, address(this), amountIn);
        } else if (msg.value != amountIn) {
            revert BadValue();
        }
        if (capsIn != 0) caps.safeTransferFrom(msg.sender, address(this), capsIn);

        for (uint256 i; i < legs.length; i++) {
            _wrap(before.eth);
            _runLeg(legs[i], p.deadline);
        }
        _wrap(before.eth);

        liquidity =
            _add(weth.balanceOf(address(this)) - before.weth, caps.balanceOf(address(this)) - before.caps, p);
        if (liquidity < p.minLiquidity) revert LowLiquidity(liquidity, p.minLiquidity);

        lpToken.forceApprove(address(farm), liquidity);
        farm.stakeFor(msg.sender, liquidity);

        if (lpToken.balanceOf(address(this)) < lpBefore) revert StrayTouched(address(lpToken));
        _refund(before, tokenIn);
        // every leg token: never below where it started (strays untouched), anything above goes back
        for (uint256 i; i < legs.length; i++) {
            _refundToken(legs[i].tokenIn, legBefore[i]);
        }
        emit Zapped(msg.sender, tokenIn, amountIn, capsIn, liquidity);
    }

    // ---------------------------------------------------------------------------------------------------------

    function _wrap(uint256 ethBefore) internal {
        uint256 eth = address(this).balance - ethBefore;
        if (eth != 0) IWETH(address(weth)).deposit{value: eth}();
    }

    function _runLeg(Leg calldata leg, uint256 deadline) internal {
        IERC20 token = IERC20(leg.tokenIn);
        token.forceApprove(address(permit2), leg.maxIn);
        permit2.approve(leg.tokenIn, address(router), SafeCast.toUint160(leg.maxIn), uint48(block.timestamp));
        router.execute(leg.commands, leg.inputs, deadline);
        permit2.approve(leg.tokenIn, address(router), 0, 0);
        token.forceApprove(address(permit2), 0);
    }

    function _add(uint256 wethAmt, uint256 capsAmt, AddParams calldata p) internal returns (uint256) {
        if (wethAmt == 0 || capsAmt == 0) revert NothingAdded();
        uint256 lpStart = lpToken.balanceOf(address(this));
        weth.forceApprove(address(hook), wethAmt);
        caps.forceApprove(address(hook), capsAmt);
        hook.addLiquidity(
            IFullRangeHook.AddLiquidityParams({
                lpToken: address(lpToken),
                amount0Desired: wethAmt,
                amount1Desired: capsAmt,
                amount0Min: p.wethMin,
                amount1Min: p.capsMin,
                minLiquidity: p.minLiquidity,
                to: address(this),
                deadline: p.deadline
            })
        );
        weth.forceApprove(address(hook), 0);
        caps.forceApprove(address(hook), 0);
        return lpToken.balanceOf(address(this)) - lpStart;
    }

    /// @dev Sends back everything above the starting balances: WETH as ETH, CAPS, and tokenIn.
    function _refund(Snapshot memory before, address tokenIn) internal {
        uint256 wethLeft = weth.balanceOf(address(this)) - before.weth;
        if (wethLeft != 0) {
            IWETH(address(weth)).withdraw(wethLeft);
            (bool ok,) = msg.sender.call{value: wethLeft}("");
            if (!ok) revert EthRefundFailed();
        }
        uint256 capsLeft = caps.balanceOf(address(this)) - before.caps;
        if (capsLeft != 0) caps.safeTransfer(msg.sender, capsLeft);
        if (tokenIn != address(0)) _refundToken(tokenIn, before.tokenIn);
    }

    /// @dev Sends back what is held of `token` above `start`; reverts if a leg took it below. WETH and CAPS are
    ///      settled by _refund already.
    function _refundToken(address token, uint256 start) internal {
        if (token == address(weth) || token == address(caps)) return;
        uint256 bal = IERC20(token).balanceOf(address(this));
        if (bal < start) revert StrayTouched(token);
        if (bal != start) IERC20(token).safeTransfer(msg.sender, bal - start);
    }
}
