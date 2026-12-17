#!/usr/bin/env python3
"""Scheduled shifts keeper.

Watches the shift price and takes the shift for any scheduled order whose limit it has reached, by calling the
public `take(id)` on the Shift Scheduler. The contract checks everything (limit, budget, expiry, the owner's
approval) and pays this wallet the tip, so the keeper cannot spend anyone's USDG beyond what they set.

When several orders qualify at once, the highest limit goes first (it was reached first), then the oldest order.
Only one shift exists at a time, so one take per shift.

    python3 shifts.py status   read-only snapshot
    python3 shifts.py once     one check
    python3 shifts.py run      check on a loop (used by the service)
"""

from __future__ import annotations

import json
import sys
import time
import urllib.parse
import urllib.request

from eth_account import Account
from web3 import Web3

from common import ROOT, STATE_DIR, Sender, StatusFile, connect, load_config, load_env, setup_logging

STATE_FILE = STATE_DIR / "shifts-state.json"
STATUS_EVERY = 30  # seconds between status writes
FAIL_ALERT_EVERY = 15 * 60  # at most one alert per order about failed takes in this time
GAS_ALERT_EVERY = 6 * 3600
DOWN_ALERT_AFTER = 5 * 60  # loop errors for this long before saying so
ORDERS_EVERY = 60  # seconds between checks for new orders
FULL_READ_EVERY = 10 * 60  # seconds between full re-reads of the open orders; ready() guards every take in between

ORDER_TUPLE = {
    "type": "tuple",
    "components": [
        {"name": "owner", "type": "address"},
        {"name": "expiresAt", "type": "uint64"},
        {"name": "cancelled", "type": "bool"},
        {"name": "maxPrice", "type": "uint128"},
        {"name": "budget", "type": "uint128"},
        {"name": "shifts", "type": "uint32"},
        {"name": "message", "type": "string"},
    ],
}
SCHEDULER_ABI = [
    {"name": "orderCount", "type": "function", "stateMutability": "view", "inputs": [], "outputs": [{"type": "uint256"}]},
    {"name": "tip", "type": "function", "stateMutability": "view", "inputs": [], "outputs": [{"type": "uint256"}]},
    {"name": "mine", "type": "function", "stateMutability": "view", "inputs": [], "outputs": [{"type": "address"}]},
    {"name": "usdg", "type": "function", "stateMutability": "view", "inputs": [], "outputs": [{"type": "address"}]},
    {
        "name": "getOrder",
        "type": "function",
        "stateMutability": "view",
        "inputs": [{"name": "id", "type": "uint256"}],
        "outputs": [ORDER_TUPLE],
    },
    {
        "name": "ready",
        "type": "function",
        "stateMutability": "view",
        "inputs": [{"name": "id", "type": "uint256"}],
        "outputs": [{"type": "bool"}, {"type": "string"}],
    },
    {
        "name": "take",
        "type": "function",
        "stateMutability": "nonpayable",
        "inputs": [{"name": "id", "type": "uint256"}],
        "outputs": [{"type": "uint256"}],
    },
]
MINE_ABI = [
    {"name": "currentPrice", "type": "function", "stateMutability": "view", "inputs": [], "outputs": [{"type": "uint256"}]},
]
ERC20_ABI = [
    {
        "name": "balanceOf",
        "type": "function",
        "stateMutability": "view",
        "inputs": [{"name": "a", "type": "address"}],
        "outputs": [{"type": "uint256"}],
    },
]


class ShiftsKeeper:
    def __init__(self, config: dict, with_wallet: bool):
        self.config = config
        self.log = setup_logging("shifts")
        self.env = load_env()
        self.w3 = connect(config, self.env)
        if not config.get("scheduler"):
            sys.exit("Set the scheduler address in keepers/config.json.")
        self.scheduler = self.w3.eth.contract(Web3.to_checksum_address(config["scheduler"]), abi=SCHEDULER_ABI)
        self.mine = self.w3.eth.contract(self.scheduler.functions.mine().call(), abi=MINE_ABI)
        self.usdg = self.w3.eth.contract(self.scheduler.functions.usdg().call(), abi=ERC20_ABI)
        self.tip = self.scheduler.functions.tip().call()

        self.orders: dict[int, dict] = {}  # open orders only
        self.closed: set[int] = set()  # cancelled or expired: never read again
        self.last_read = 0.0
        self.last_full_read = 0.0
        self.known_count = 0  # orders read so far: the quick read only looks at newer ones
        self.last_reason: dict[int, str] = {}

        self.telegram = self.load_telegram()
        self.fail_alerted: dict[int, float] = {}
        self.gas_alerted = 0.0
        self.failing_since: float | None = None
        self.down_alerted = False

        self.sender = None
        self.status = None
        if with_wallet:
            # Its own wallet if SHIFTS_PRIVATE_KEY is set, otherwise the keepers' shared wallet.
            key = self.env.get("SHIFTS_PRIVATE_KEY") or self.env.get("KEEPER_PRIVATE_KEY")
            if not key:
                sys.exit("Missing KEEPER_PRIVATE_KEY (or SHIFTS_PRIVATE_KEY) in keepers/.env.")
            self.sender = Sender(self.w3, Account.from_key(key), self.log, config.get("dry_run", True))
            self.status = StatusFile("shifts", self.log, self.sender, STATUS_EVERY)

        default = {"takes": 0, "tips_usdg": 0.0, "last_take": None}
        self.state = {**default, **(json.loads(STATE_FILE.read_text()) if STATE_FILE.exists() else {})}

    def load_telegram(self) -> tuple[str, str] | None:
        """The chat the Chet agent reports to: the agents' bot and chat from the app's .env (one folder up), or the
        same names in keepers/.env. Only these two values are read from the app's file."""
        values = dict(self.env)
        app_env = ROOT.parent / ".env"
        if app_env.exists():
            for line in app_env.read_text().splitlines():
                key, _, value = line.strip().partition("=")
                if key in ("TELEGRAM_AGENTS_BOT_TOKEN", "TELEGRAM_CHAT_ID") and value and key not in values:
                    values[key] = value.strip().strip('"').strip("'")
        token, chat = values.get("TELEGRAM_AGENTS_BOT_TOKEN"), values.get("TELEGRAM_CHAT_ID")
        return (token, chat) if token and chat else None

    def notify(self, text: str) -> None:
        if not self.telegram or (self.sender and self.sender.dry_run):
            return
        token, chat = self.telegram
        data = urllib.parse.urlencode({"chat_id": chat, "text": "SHIFTS \u00b7 " + text, "disable_web_page_preview": "true"}).encode()
        try:
            urllib.request.urlopen(f"https://api.telegram.org/bot{token}/sendMessage", data=data, timeout=10)
        except Exception as error:
            self.log.warning("telegram message failed: %s", str(error)[:120])

    def save_state(self) -> None:
        STATE_FILE.write_text(json.dumps(self.state, indent=2))

    def read_orders(self, full: bool = True) -> None:
        """Every open order when full; otherwise only orders placed since the last read (saves RPC quota)."""
        functions = self.scheduler.functions
        count = functions.orderCount().call()
        now = time.time()
        for order_id in range(0 if full else self.known_count, count):
            if order_id in self.closed:
                continue
            owner, expires_at, cancelled, max_price, budget, shifts, message = functions.getOrder(order_id).call()
            if cancelled or now > expires_at:
                self.closed.add(order_id)
                self.orders.pop(order_id, None)
                continue
            self.orders[order_id] = {
                "id": order_id,
                "owner": owner,
                "expires_at": expires_at,
                "max_price": max_price,
                "budget": budget,
                "shifts": shifts,
            }
        self.known_count = count
        self.last_read = now
        if full:
            self.last_full_read = now

    def check(self) -> None:
        if time.time() - self.last_full_read >= FULL_READ_EVERY:
            self.read_orders()
        elif time.time() - self.last_read >= ORDERS_EVERY:
            self.read_orders(full=False)
        if not self.orders:
            return
        price = self.mine.functions.currentPrice().call()
        now = time.time()
        due = [
            o
            for o in self.orders.values()
            if o["max_price"] >= price and o["budget"] >= price + self.tip and now <= o["expires_at"]
        ]
        due.sort(key=lambda o: (-o["max_price"], o["id"]))
        for order in due:
            ok, reason = self.scheduler.functions.ready(order["id"]).call()
            if not ok:
                if self.last_reason.get(order["id"]) != reason:  # once per change, not every poll
                    self.last_reason[order["id"]] = reason
                    self.log.info("order %d due but skipped: %s", order["id"], reason)
                continue
            self.last_reason.pop(order["id"], None)
            self.log.info(
                "taking the shift for order %d (%s) at %.2f USDG, limit %.2f",
                order["id"],
                order["owner"],
                price / 1e6,
                order["max_price"] / 1e6,
            )
            failure = None
            try:
                receipt = self.sender.send(self.scheduler.functions.take(order["id"]), f"take({order['id']})")
                if not receipt:
                    failure = "the transaction reverted"
            except Exception as error:  # someone else took the shift first, or the price moved: try next loop
                self.log.warning("take(%d) not sent: %s", order["id"], str(error)[:200])
                receipt, failure = None, str(error)[:160]
            if failure and time.time() - self.fail_alerted.get(order["id"], 0) > FAIL_ALERT_EVERY:
                still_ok, _ = self.scheduler.functions.ready(order["id"]).call()
                if still_ok:  # not just beaten to it: the order is still due and the take did not go through
                    self.fail_alerted[order["id"]] = time.time()
                    self.notify(f"Could not take the shift for order {order['id']} ({order['owner'][:6]}\u2026{order['owner'][-4:]}) at ${price / 1e6:.2f}: {failure}. Will keep trying.")
            if receipt:
                self.state.update(
                    takes=self.state["takes"] + 1,
                    tips_usdg=self.state["tips_usdg"] + self.tip / 1e6,
                    last_take={
                        "order": order["id"],
                        "owner": order["owner"],
                        "price": price / 1e6,
                        "at": int(time.time()),
                        "tx": receipt.transactionHash.hex(),
                    },
                )
                self.save_state()
                self.notify(
                    f"Shift taken for order {order['id']} ({order['owner'][:6]}\u2026{order['owner'][-4:]}) at ${price / 1e6:.2f}"
                    f" (limit ${order['max_price'] / 1e6:.2f}). https://robin.etherscan.io/tx/0x{receipt.transactionHash.hex().removeprefix('0x')}"
                )
            self.read_orders(full=bool(receipt))  # after a take, budgets changed: read them all again
            return  # one shift at a time: the price has just doubled

    def snapshot(self) -> dict:
        if time.time() - self.last_read >= ORDERS_EVERY:
            self.read_orders(full=False)
        price = self.mine.functions.currentPrice().call()
        snapshot = {
            "scheduler": self.scheduler.address,
            "shift_price_usdg": price / 1e6,
            "tip_usdg": self.tip / 1e6,
            "open_orders": len(self.orders),
            "orders": [
                {
                    "id": o["id"],
                    "owner": o["owner"],
                    "limit_usdg": o["max_price"] / 1e6,
                    "budget_left_usdg": o["budget"] / 1e6,
                    "shifts": o["shifts"],
                    "expires_at": o["expires_at"],
                }
                for o in sorted(self.orders.values(), key=lambda o: -o["max_price"])
            ][:20],
            **self.state,
        }
        if self.sender:
            snapshot["keeper_eth"] = self.sender.eth_balance()
            snapshot["keeper_usdg"] = self.usdg.functions.balanceOf(self.sender.account.address).call() / 1e6
            snapshot["dry_run"] = self.sender.dry_run
        return snapshot


def main() -> None:
    command = sys.argv[1] if len(sys.argv) > 1 else "status"
    config = load_config()

    if command == "status":
        print(json.dumps(ShiftsKeeper(config, with_wallet=False).snapshot(), indent=2))
    elif command in ("run", "once"):
        keeper = ShiftsKeeper(config, with_wallet=True)
        keeper.log.info("shifts keeper started for %s", keeper.scheduler.address)
        last_balance_check = 0.0
        last_status = 0.0
        while True:
            try:
                keeper.check()
                if keeper.down_alerted:
                    keeper.notify("Back to normal: reading the chain again.")
                keeper.failing_since, keeper.down_alerted = None, False
                if time.time() - last_balance_check > 300:
                    last_balance_check = time.time()
                    eth = keeper.sender.eth_balance()
                    if eth < config["low_eth_warning"]:
                        keeper.log.warning("shifts keeper wallet is low on gas")
                        if time.time() - keeper.gas_alerted > GAS_ALERT_EVERY:
                            keeper.gas_alerted = time.time()
                            keeper.notify(f"Keeper wallet {keeper.sender.account.address} is low on gas: {eth:.5f} ETH. Top it up so scheduled shifts keep being taken.")
                if time.time() - last_status >= STATUS_EVERY:
                    last_status = time.time()
                    keeper.status.write(keeper.snapshot())
            except Exception as error:  # keep the loop alive through RPC hiccups
                keeper.log.error("loop failed: %s", str(error)[:300])
                keeper.failing_since = keeper.failing_since or time.time()
                if not keeper.down_alerted and time.time() - keeper.failing_since > DOWN_ALERT_AFTER:
                    keeper.down_alerted = True
                    keeper.notify(f"Not working for 5 minutes, scheduled shifts are not being taken: {str(error)[:160]}")
            if command == "once":
                break
            time.sleep(config.get("shifts_poll_seconds", 2))
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    main()
