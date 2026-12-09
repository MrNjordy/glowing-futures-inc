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
import threading
import time
import urllib.parse
import urllib.request

from eth_abi import encode
from web3 import HTTPProvider, Web3

from common import STATE_DIR, Sender, StatusFile, connect, load_account, load_config, load_env, setup_logging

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
PENSION_ABI = [
    {"name": "mine", "type": "function", "stateMutability": "view", "inputs": [], "outputs": [{"type": "address"}]}
]
SPLITTER_ABI = [
    {"name": "distribute", "type": "function", "stateMutability": "nonpayable", "inputs": [], "outputs": []}
]


def _view(name: str, outputs: list[dict], inputs: list[dict] | None = None) -> dict:
    return {"name": name, "type": "function", "stateMutability": "view", "inputs": inputs or [], "outputs": outputs}


JACKPOT_ABI = [
    _view("mine", [{"type": "address"}]),
    _view("pot", [{"type": "uint256"}]),
    _view("odds", [{"type": "uint256"}]),
    _view("ROLL_DELAY", [{"type": "uint256"}]),
    _view("RECORD_MARGIN", [{"type": "uint256"}]),
    _view("STALE_AFTER", [{"type": "uint256"}]),
    _view("queueLength", [{"type": "uint256"}]),
    _view("nextToSettle", [{"type": "uint256"}]),
    _view("queue", [{"type": "uint256"}], [{"type": "uint256"}]),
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


STATE_FILE = STATE_DIR / "jackpot-state.json"
STATUS_EVERY = 30  # seconds between status writes


def predict_roll(signature: bytes, chain_id: int, jackpot: str, epoch_id: int, odds: int) -> int:
    """The roll `settle()` will make for this signature: zero is a hit."""
    beacon = hashlib.sha256(signature).digest()
    packed = encode(["bytes32", "uint256", "address", "uint256"], [beacon, chain_id, jackpot, epoch_id])
    return int.from_bytes(Web3.keccak(packed), "big") % odds


class JackpotKeeper:
    MAX_SETTLES_PER_LOOP = 20

    def __init__(self, config: dict, with_wallet: bool, record_only: bool = False):
        self.config = config
        self.log = setup_logging("jackpot")
        self.env = load_env()
        self.w3 = connect(config, self.env)

        if not config.get("jackpot"):
            sys.exit("Set the jackpot address in keepers/config.json.")
        self.jackpot = self.w3.eth.contract(Web3.to_checksum_address(config["jackpot"]), abi=JACKPOT_ABI)
        self.mine = self.w3.eth.contract(self.jackpot.functions.mine().call(), abi=MINE_ABI)
        # One reader per RPC endpoint: nodes can lag a minute behind, and the record window is ~55 s, so the
        # current shift is read from every endpoint and the newest answer wins.
        urls = [url for url in (self.env.get("RPC_URL"), config.get("rpc_url")) if url]
        self.slot_readers = [
            Web3(HTTPProvider(url, request_kwargs={"timeout": 5})).eth.contract(self.mine.address, abi=MINE_ABI)
            for url in urls
        ]
        # The splitter holds back the jackpot's share until fees are distributed. Before a winning roll the keeper
        # distributes first, so the winner gets every fee earned so far.
        self.splitter = None
        if config.get("pension"):
            pension = self.w3.eth.contract(Web3.to_checksum_address(config["pension"]), abi=PENSION_ABI)
            self.splitter = self.w3.eth.contract(pension.functions.mine().call(), abi=SPLITTER_ABI)

        functions = self.jackpot.functions
        self.record_window = functions.ROLL_DELAY().call() - functions.RECORD_MARGIN().call()
        self.stale_after = functions.STALE_AFTER().call()

        self.last_missed: int | None = None
        self.waiting_round: int | None = None
        self.sender = None
        self.status = None
        if with_wallet:
            env = dict(self.env)
            if env.get("JACKPOT_PRIVATE_KEY"):  # optional dedicated wallet, so no other keeper can block it
                env["KEEPER_PRIVATE_KEY"] = env["JACKPOT_PRIVATE_KEY"]
            self.sender = Sender(self.w3, load_account(env), self.log, config.get("dry_run", True))
            if not record_only:
                self.status = StatusFile("jackpot", self.log, self.sender, STATUS_EVERY)

        default = {"last_record": 0, "last_settle": 0, "records": 0, "settles": 0, "wins": 0, "last_win": None}
        self.state = {**default, **(json.loads(STATE_FILE.read_text()) if STATE_FILE.exists() else {})}

    def save_state(self) -> None:
        STATE_FILE.write_text(json.dumps(self.state, indent=2))

    def record_current_shift(self) -> None:
        epoch_id, _, started_at, _, miner, _ = self.freshest_slot()
        if int(miner, 16) == 0:
            return
        if self.jackpot.functions.shifts(epoch_id).call()[1] != 0:
            return

        age = int(time.time()) - started_at
        if age > self.record_window - 5:
            if epoch_id != self.last_missed:
                self.last_missed = epoch_id
                self.log.warning("missed shift %d: started %ds ago", epoch_id, age)
                self.notify(f"Jackpot keeper missed shift {epoch_id} (seen {age}s after it started, window {self.record_window}s)")
            return

        self.log.info("recording shift %d (%s, %ds in)", epoch_id, miner, age)
        if self.sender.send(self.jackpot.functions.record(), f"record() shift {epoch_id}"):
            self.state.update(last_record=int(time.time()), records=self.state["records"] + 1)
            self.save_state()

    def freshest_slot(self):
        best = None
        for reader in self.slot_readers:
            try:
                slot = reader.functions.slot().call()
            except Exception:  # a slow or failing endpoint just doesn't vote
                continue
            if best is None or (slot[0], slot[2]) > (best[0], best[2]):
                best = slot
        return best if best is not None else self.mine.functions.slot().call()

    def record_loop(self) -> None:
        while True:
            try:
                self.record_current_shift()
            except Exception as error:  # keep recording through RPC hiccups
                self.log.error("record loop failed: %s", str(error)[:300])
            time.sleep(self.config.get("jackpot_record_poll_seconds", 2))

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
                if round_number != self.waiting_round:  # once per round, not every poll
                    self.waiting_round = round_number
                    self.log.warning("waiting for drand: %s", error)
                return

            odds = functions.shifts(epoch_id).call()[2]
            chain_id = self.sender.chain_id
            if self.splitter and predict_roll(signature, chain_id, self.jackpot.address, epoch_id, odds) == 0:
                self.log.info("shift %d hits: moving waiting fees into the pot first", epoch_id)
                self.sender.send(self.splitter.functions.distribute(), "distribute()")

            receipt = self.sender.send(functions.settle(signature), f"settle() shift {epoch_id} round {round_number}")
            if not receipt:
                return
            self.state.update(last_settle=int(time.time()), settles=self.state["settles"] + 1)
            for event in self.jackpot.events.JackpotWon().process_receipt(receipt):
                amount = event.args.amount / 1e6
                message = f"Jackpot hit on shift {event.args.epochId}: {event.args.worker} wins {amount:.2f} USDG"
                self.log.info(message)
                self.notify(message)
                self.state["wins"] += 1
                self.state["last_win"] = {
                    "shift": event.args.epochId,
                    "worker": event.args.worker,
                    "amount": amount,
                    "at": int(time.time()),
                    "tx": receipt.transactionHash.hex(),
                }
            self.save_state()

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
        queue_length = functions.queueLength().call()
        settled = functions.nextToSettle().call()
        current_epoch, _, started_at, _, miner, _ = self.mine.functions.slot().call()
        current_recorded = self.jackpot.functions.shifts(current_epoch).call()[1] != 0

        # Shifts since the first recorded one that never got a roll. The current shift only counts once its
        # recording window has closed.
        missed = 0
        if queue_length:
            first = functions.queue(0).call()
            still_open = int(miner, 16) != 0 and time.time() - started_at <= self.record_window
            missed = max(0, current_epoch - first + 1 - queue_length - (0 if current_recorded or not still_open else 1))

        snapshot = {
            "pot_usdg": functions.pot().call() / 1e6,
            "odds": functions.odds().call(),
            "current_shift": current_epoch,
            "current_recorded": current_recorded,
            "recorded": queue_length,
            "settled": settled,
            "waiting": queue_length - settled,
            "missed": missed,
            "next_pending_shift": epoch_id if pending else None,
            "next_pending_round": round_number if pending else None,
            "next_pending_published": functions.publishTime(round_number).call() if pending else None,
            **self.state,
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
        # Recording has a ~55 s window after each shift starts, so it runs in its own loop on its own connection,
        # every 2 s, and never waits behind settling (drand fetches, receipts) in the main loop.
        recorder = JackpotKeeper(config, with_wallet=True, record_only=True)
        threading.Thread(target=recorder.record_loop, name="recorder", daemon=True).start()
        last_balance_check = 0.0
        last_status = 0.0
        while True:
            try:
                keeper.settle_pending()
                if time.time() - last_balance_check > 300:
                    last_balance_check = time.time()
                    if keeper.sender.eth_balance() < config["low_eth_warning"]:
                        keeper.log.warning("keeper wallet is low on gas")
                if time.time() - last_status >= STATUS_EVERY:
                    last_status = time.time()
                    keeper.status.write(keeper.snapshot())
            except Exception as error:  # keep the loop alive through RPC hiccups
                keeper.log.error("loop failed: %s", str(error)[:300])
            time.sleep(config["jackpot_poll_seconds"])
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    main()
