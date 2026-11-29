#!/usr/bin/env python3
"""Shift Jackpot keeper.

Records every new shift within seconds of it starting, then settles it once its drand round is published. Both
`record()` and `settle()` are public; the keeper only pays gas. A round still unproven a week after publication is
voided so the queue keeps moving.

    python3 jackpot.py status   read-only snapshot
    python3 jackpot.py run      record and settle on a loop (used by the service)
"""

from __future__ import annotations

import hashlib
import json
import sys
import time
import urllib.parse
import urllib.request

from web3 import Web3

from common import Sender, connect, load_account, load_config, load_env, setup_logging

DRAND_CHAIN_HASH = "04f1e9062b8a81f848fded9c12306733282b2727ecced50032187751166ec8c3"  # evmnet
DRAND_ENDPOINTS = (
    "https://api.drand.sh",
    "https://api2.drand.sh",
    "https://api3.drand.sh",
    "https://drand.cloudflare.com",
)

SLOT = {
    "type": "tuple",
    "components": [
        {"name": "epochId", "type": "uint256"},
        {"name": "initialPrice", "type": "uint256"},
        {"name": "auctionStartedAt", "type": "uint256"},
        {"name": "tps", "type": "uint256"},
        {"name": "miner", "type": "address"},
        {"name": "message", "type": "string"},
    ],
}
MINE_ABI = [{"name": "slot", "type": "function", "stateMutability": "view", "inputs": [], "outputs": [SLOT]}]


def _view(name: str, outputs: list[dict], inputs: list[dict] | None = None) -> dict:
    return {"name": name, "type": "function", "stateMutability": "view", "inputs": inputs or [], "outputs": outputs}


JACKPOT_ABI = [
    _view("mine", [{"type": "address"}]),
    _view("pot", [{"type": "uint256"}]),
    _view("odds", [{"type": "uint256"}]),
    _view("ROLL_DELAY", [{"type": "uint256"}]),
    _view("RECORD_MARGIN", [{"type": "uint256"}]),
    _view("STALE_AFTER", [{"type": "uint256"}]),
    _view("nextPending", [{"type": "bool"}, {"type": "uint256"}, {"type": "uint64"}]),
    _view("publishTime", [{"type": "uint256"}], [{"type": "uint64"}]),
    _view(
        "shifts",
        [
            {"name": "worker", "type": "address"},
            {"name": "round", "type": "uint64"},
            {"name": "odds", "type": "uint16"},
            {"name": "settled", "type": "bool"},
            {"name": "paid", "type": "uint64"},
        ],
        [{"type": "uint256"}],
    ),
    {
        "name": "record",
        "type": "function",
        "stateMutability": "nonpayable",
        "inputs": [],
        "outputs": [{"type": "uint256"}],
    },
    {
        "name": "settle",
        "type": "function",
        "stateMutability": "nonpayable",
        "inputs": [{"name": "signature", "type": "bytes"}],
        "outputs": [{"type": "bool"}],
    },
    {"name": "voidStale", "type": "function", "stateMutability": "nonpayable", "inputs": [], "outputs": []},
    {
        "name": "JackpotWon",
        "type": "event",
        "anonymous": False,
        "inputs": [
            {"name": "epochId", "type": "uint256", "indexed": True},
            {"name": "worker", "type": "address", "indexed": True},
            {"name": "amount", "type": "uint256", "indexed": False},
        ],
    },
]


def fetch_drand_signature(round_number: int) -> bytes:
    """Fetches a round's signature and checks the response is consistent (randomness == sha256(signature))."""
    last_error = "no endpoint answered"
    for endpoint in DRAND_ENDPOINTS:
        url = f"{endpoint}/{DRAND_CHAIN_HASH}/public/{round_number}"
        try:
            with urllib.request.urlopen(url, timeout=10) as response:
                beacon = json.loads(response.read())
            signature = bytes.fromhex(beacon["signature"])
            if (
                int(beacon["round"]) == round_number
                and len(signature) == 64
                and hashlib.sha256(signature).hexdigest() == beacon["randomness"]
            ):
                return signature
            last_error = f"{endpoint}: inconsistent response"
        except Exception as error:
            last_error = f"{endpoint}: {str(error)[:120]}"
    raise RuntimeError(f"round {round_number} unavailable ({last_error})")


class JackpotKeeper:
    MAX_SETTLES_PER_LOOP = 20

    def __init__(self, config: dict, with_wallet: bool):
        self.config = config
        self.log = setup_logging("jackpot")
        self.w3 = connect(config["rpc_url"])

        if not config.get("jackpot"):
            sys.exit("Set the jackpot address in keepers/config.json.")
        self.jackpot = self.w3.eth.contract(Web3.to_checksum_address(config["jackpot"]), abi=JACKPOT_ABI)
        self.mine = self.w3.eth.contract(self.jackpot.functions.mine().call(), abi=MINE_ABI)

        functions = self.jackpot.functions
        self.record_window = functions.ROLL_DELAY().call() - functions.RECORD_MARGIN().call()
        self.stale_after = functions.STALE_AFTER().call()

        self.last_missed: int | None = None
        self.env = load_env()
        self.sender = None
        if with_wallet:
            self.sender = Sender(self.w3, load_account(self.env), self.log, config.get("dry_run", True))

    def record_current_shift(self) -> None:
        epoch_id, _, started_at, _, miner, _ = self.mine.functions.slot().call()
        if int(miner, 16) == 0:
            return
        if self.jackpot.functions.shifts(epoch_id).call()[1] != 0:
            return

        age = int(time.time()) - started_at
        if age > self.record_window - 5:
            if epoch_id != self.last_missed:
                self.last_missed = epoch_id
                self.log.warning("missed shift %d: started %ds ago", epoch_id, age)
            return

        self.log.info("recording shift %d (%s, %ds in)", epoch_id, miner, age)
        self.sender.send(self.jackpot.functions.record(), f"record() shift {epoch_id}")

    def settle_pending(self) -> None:
        functions = self.jackpot.functions
        for _ in range(self.MAX_SETTLES_PER_LOOP):
            pending, epoch_id, round_number = functions.nextPending().call()
            if not pending:
                return

            published = functions.publishTime(round_number).call()
            now = time.time()
            if now < published + 2:
                return

            if now > published + self.stale_after + 60:
                self.log.warning("round %d unproven for a week, voiding shift %d", round_number, epoch_id)
                if not self.sender.send(functions.voidStale(), f"voidStale() shift {epoch_id}"):
                    return
                continue

            try:
                signature = fetch_drand_signature(round_number)
            except RuntimeError as error:
                self.log.info("waiting for drand: %s", error)
                return

            receipt = self.sender.send(functions.settle(signature), f"settle() shift {epoch_id} round {round_number}")
            if not receipt:
                return
            for event in self.jackpot.events.JackpotWon().process_receipt(receipt):
                amount = event.args.amount / 1e6
                message = f"Jackpot hit on shift {event.args.epochId}: {event.args.worker} wins {amount:.2f} USDG"
                self.log.info(message)
                self.notify(message)

    def notify(self, text: str) -> None:
        token = self.env.get("TELEGRAM_BOT_TOKEN")
        chat_id = self.env.get("TELEGRAM_CHAT_ID")
        if not token or not chat_id:
            return
        data = urllib.parse.urlencode({"chat_id": chat_id, "text": text}).encode()
        try:
            urllib.request.urlopen(f"https://api.telegram.org/bot{token}/sendMessage", data=data, timeout=10)
        except Exception as error:
            self.log.warning("telegram notification failed: %s", str(error)[:120])

    def snapshot(self) -> dict:
        functions = self.jackpot.functions
        pending, epoch_id, round_number = functions.nextPending().call()
        snapshot = {
            "pot_usdg": functions.pot().call() / 1e6,
            "odds": functions.odds().call(),
            "next_pending_shift": epoch_id if pending else None,
            "next_pending_round": round_number if pending else None,
        }
        if self.sender:
            snapshot["keeper_eth"] = self.sender.eth_balance()
            snapshot["dry_run"] = self.sender.dry_run
        return snapshot


def main() -> None:
    command = sys.argv[1] if len(sys.argv) > 1 else "status"
    config = load_config()

    if command == "status":
        print(json.dumps(JackpotKeeper(config, with_wallet=False).snapshot(), indent=2))
    elif command == "run":
        keeper = JackpotKeeper(config, with_wallet=True)
        keeper.log.info("jackpot keeper started for %s", keeper.jackpot.address)
        last_balance_check = 0.0
        while True:
            try:
                keeper.record_current_shift()
                keeper.settle_pending()
                if time.time() - last_balance_check > 300:
                    last_balance_check = time.time()
                    if keeper.sender.eth_balance() < config["low_eth_warning"]:
                        keeper.log.warning("keeper wallet is low on gas")
            except Exception as error:  # keep the loop alive through RPC hiccups
                keeper.log.error("loop failed: %s", str(error)[:300])
            time.sleep(config["jackpot_poll_seconds"])
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    main()
