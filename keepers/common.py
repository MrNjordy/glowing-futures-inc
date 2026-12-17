"""Shared helpers for the keepers: config, logging, RPC connection and transaction sending."""

from __future__ import annotations

import fcntl
import json
import logging
import sys
import threading
import time
from collections import deque
from pathlib import Path

from eth_account import Account
from eth_account.signers.local import LocalAccount
from web3 import HTTPProvider, Web3
from web3.contract.contract import ContractFunction
from web3.types import RPCEndpoint, RPCResponse

ROOT = Path(__file__).resolve().parent
STATE_DIR = ROOT / ".cache"


def load_config() -> dict:
    path = ROOT / "config.json"
    if not path.exists():
        sys.exit("Missing keepers/config.json. Copy config.example.json and fill in the contract addresses.")
    return json.loads(path.read_text())


def load_env() -> dict[str, str]:
    path = ROOT / ".env"
    values: dict[str, str] = {}
    if not path.exists():
        return values
    for line in path.read_text().splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        values[key.strip()] = value.strip()
    return values


def load_account(env: dict[str, str]) -> LocalAccount:
    key = env.get("KEEPER_PRIVATE_KEY")
    if not key:
        sys.exit("Missing KEEPER_PRIVATE_KEY in keepers/.env (a wallet that only holds ETH for gas).")
    return Account.from_key(key)


def setup_logging(name: str) -> logging.Logger:
    STATE_DIR.mkdir(exist_ok=True)
    logger = logging.getLogger(name)
    if logger.handlers:  # already set up (the jackpot keeper builds two instances)
        return logger
    logger.setLevel(logging.INFO)
    formatter = logging.Formatter("%(asctime)s  %(levelname)-7s %(message)s", "%Y-%m-%d %H:%M:%S")
    for handler in (logging.StreamHandler(sys.stdout), logging.FileHandler(STATE_DIR / f"{name}.log")):
        handler.setFormatter(formatter)
        logger.addHandler(handler)
    return logger


RPC_REST = 300  # seconds a failing RPC endpoint is skipped


class FallbackProvider(HTTPProvider):
    """Sends each request to the first endpoint that answers: the private RPC first, then the public one."""

    def __init__(self, urls: list[str]):
        if not urls:
            raise ValueError("no RPC endpoint configured")
        super().__init__(urls[0], request_kwargs={"timeout": 8})
        self.providers = [HTTPProvider(url, request_kwargs={"timeout": 8}) for url in urls]
        self.resting: dict[int, float] = {}  # endpoint index -> time it may be tried again

    def make_request(self, method: RPCEndpoint, params) -> RPCResponse:
        """An endpoint that fails rests for 5 minutes, so a dead RPC doesn't slow every call; if all rest, try all."""
        now = time.time()
        order = [i for i in range(len(self.providers)) if self.resting.get(i, 0) <= now]
        order += [i for i in range(len(self.providers)) if i not in order]
        last_error: Exception | None = None
        for i in order:
            try:
                response = self.providers[i].make_request(method, params)
                self.resting.pop(i, None)
                return response
            except Exception as error:  # timeouts, HTTP errors, rate limits
                self.resting[i] = time.time() + RPC_REST
                last_error = error
        raise last_error


def connect(config: dict, env: dict[str, str]) -> Web3:
    """Private RPCs from .env (RPC_URL, then the backup RPC_URL_2) when set, with the public endpoint in config.json as fallback."""
    urls = [url for url in (env.get("RPC_URL"), env.get("RPC_URL_2"), config.get("rpc_url")) if url]
    return Web3(FallbackProvider(urls))


# Two locks, so no two senders pick the same nonce: one between threads of this process, and a file lock between
# the keeper processes (jackpot, harvest, shifts, reactor), which all send from the same shared wallet.
_SEND_LOCK = threading.Lock()
_SEND_LOCK_FILE = STATE_DIR / "send.lock"


class _WalletLock:
    """Held while a transaction is built, signed and handed to the node (about a second), never while waiting for
    its receipt."""

    def __enter__(self):
        _SEND_LOCK.acquire()
        try:
            STATE_DIR.mkdir(exist_ok=True)
            self.file = open(_SEND_LOCK_FILE, "a")
            fcntl.flock(self.file, fcntl.LOCK_EX)
        except BaseException:
            _SEND_LOCK.release()
            raise
        return self

    def __exit__(self, *exc):
        try:
            fcntl.flock(self.file, fcntl.LOCK_UN)
            self.file.close()
        finally:
            _SEND_LOCK.release()


class Sender:
    """Signs and sends transactions from the keeper wallet, or only logs them in dry-run mode."""

    def __init__(self, w3: Web3, account: LocalAccount, log: logging.Logger, dry_run: bool):
        self.w3 = w3
        self.account = account
        self.log = log
        self.dry_run = dry_run
        self.chain_id = w3.eth.chain_id

    def send(self, call: ContractFunction, label: str):
        """Returns the receipt of a successful transaction, otherwise None."""
        if self.dry_run:
            self.log.info("[dry run] would send %s", label)
            return None

        # Several keepers can share one wallet: if another one just used the same nonce, fetch it again and resend.
        for attempt in range(3):
            with _WalletLock():
                tx = call.build_transaction(
                    {
                        "from": self.account.address,
                        "chainId": self.chain_id,
                        "nonce": self.w3.eth.get_transaction_count(self.account.address, "pending"),
                    }
                )
                tx["gas"] = int(self.w3.eth.estimate_gas(tx) * 1.3)
                signed = self.account.sign_transaction(tx)
                try:
                    tx_hash = self.w3.eth.send_raw_transaction(signed.raw_transaction)
                    break
                except Exception as error:
                    text = str(error).lower()
                    if attempt == 2 or not ("nonce" in text or "replacement" in text or "already known" in text):
                        raise
                    self.log.warning("%s: nonce taken by another sender, retrying", label)
                    time.sleep(1.5)
        receipt = self.w3.eth.wait_for_transaction_receipt(tx_hash, timeout=180)

        if receipt.status != 1:
            self.log.error("%s reverted: %s", label, tx_hash.hex())
            return None
        self.log.info("%s: %s", label, tx_hash.hex())
        return receipt

    def eth_balance(self) -> float:
        return self.w3.eth.get_balance(self.account.address) / 1e18


class _EventLog(logging.Handler):
    def __init__(self, events: deque):
        super().__init__(logging.INFO)
        self.events = events

    def emit(self, record: logging.LogRecord) -> None:
        self.events.append({"ts": int(record.created), "level": record.levelname, "text": record.getMessage()[:300]})


class StatusFile:
    """Writes a keeper's status for the dashboard: a heartbeat, its wallet, recent log lines and its own figures.

    Read-only for whoever reads it; it holds no key.
    """

    def __init__(self, name: str, log: logging.Logger, sender: Sender, interval: int):
        self.path = STATE_DIR / f"{name}-status.json"
        self.name = name
        self.sender = sender
        self.interval = interval
        self.started_at = int(time.time())
        self.events: deque = deque(maxlen=40)
        log.addHandler(_EventLog(self.events))

    def write(self, figures: dict) -> None:
        status = {
            "name": self.name,
            "updated_at": int(time.time()),
            "started_at": self.started_at,
            "interval_seconds": self.interval,
            "dry_run": self.sender.dry_run,
            "wallet": self.sender.account.address,
            "eth": self.sender.eth_balance(),
            "figures": figures,
            "events": list(self.events),
        }
        temporary = self.path.with_suffix(".tmp")
        temporary.write_text(json.dumps(status, indent=2))
        temporary.replace(self.path)
