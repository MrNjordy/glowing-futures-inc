#!/usr/bin/env python3
"""Employee Pension harvest keeper.

Every staker action already harvests, so this only covers quiet periods. It calls the public `harvest()` when
enough fees are waiting, or when anything has been waiting too long. Harvesting through the Fee Splitter also
delivers the Jackpot's share.

    python3 harvest.py status   read-only snapshot
    python3 harvest.py once     one check
    python3 harvest.py run      check on a loop (used by the service)
"""

from __future__ import annotations

import json
import sys
import time

from web3 import Web3

from common import STATE_DIR, Sender, StatusFile, connect, load_account, load_config, load_env, setup_logging

PENSION_ABI = [
    {"name": "harvest", "type": "function", "stateMutability": "nonpayable", "inputs": [], "outputs": []},
    {
        "name": "pendingHarvest",
        "type": "function",
        "stateMutability": "view",
        "inputs": [],
        "outputs": [{"type": "uint256"}],
    },
    {
        "name": "rewardForDuration",
        "type": "function",
        "stateMutability": "view",
        "inputs": [],
        "outputs": [{"type": "uint256"}],
    },
    {
        "name": "periodFinish",
        "type": "function",
        "stateMutability": "view",
        "inputs": [],
        "outputs": [{"type": "uint256"}],
    },
    {
        "name": "totalStaked",
        "type": "function",
        "stateMutability": "view",
        "inputs": [],
        "outputs": [{"type": "uint256"}],
    },
    {"name": "mine", "type": "function", "stateMutability": "view", "inputs": [], "outputs": [{"type": "address"}]},
]
SPLITTER_ABI = [
    {"name": "mine", "type": "function", "stateMutability": "view", "inputs": [], "outputs": [{"type": "address"}]},
    {
        "name": "jackpotShareBps",
        "type": "function",
        "stateMutability": "view",
        "inputs": [],
        "outputs": [{"type": "uint256"}],
    },
]
MINE_ABI = [
    {
        "name": "creatorFeeRecipient",
        "type": "function",
        "stateMutability": "view",
        "inputs": [],
        "outputs": [{"type": "address"}],
    },
]

STATE_FILE = STATE_DIR / "harvest-state.json"


class HarvestKeeper:
    def __init__(self, config: dict, with_wallet: bool):
        self.config = config
        self.log = setup_logging("harvest")
        self.env = load_env()
        self.w3 = connect(config, self.env)

        if not config.get("pension"):
            sys.exit("Set the pension address in keepers/config.json.")
        self.pension = self.w3.eth.contract(Web3.to_checksum_address(config["pension"]), abi=PENSION_ABI)
        self.splitter = self.w3.eth.contract(self.pension.functions.mine().call(), abi=SPLITTER_ABI)
        self.mine = self.w3.eth.contract(self.splitter.functions.mine().call(), abi=MINE_ABI)

        self.sender = None
        self.status = None
        if with_wallet:
            account = load_account(self.env)
            self.sender = Sender(self.w3, account, self.log, config.get("dry_run", True))
            self.status = StatusFile("harvest", self.log, self.sender, config["check_every_minutes"] * 60)

        self.state = json.loads(STATE_FILE.read_text()) if STATE_FILE.exists() else {"last_harvest": 0, "count": 0}

    def snapshot(self) -> dict:
        pension = self.pension.functions
        recipient = self.mine.functions.creatorFeeRecipient().call()
        snapshot = {
            "pending_usdg": pension.pendingHarvest().call() / 1e6,
            "weekly_stream_usdg": pension.rewardForDuration().call() / 1e6,
            "period_finish": pension.periodFinish().call(),
            "total_staked": pension.totalStaked().call() / 1e18,
            "jackpot_share_pct": self.splitter.functions.jackpotShareBps().call() / 100,
            "fees_routed_to_splitter": recipient.lower() == self.splitter.address.lower(),
            "last_harvest": self.state["last_harvest"],
            "harvests": self.state["count"],
        }
        if self.sender:
            snapshot["keeper_eth"] = self.sender.eth_balance()
            snapshot["dry_run"] = self.sender.dry_run
        return snapshot

    def check(self) -> None:
        snapshot = self.snapshot()
        try:
            self._check(snapshot)
        finally:
            snapshot.update(last_harvest=self.state["last_harvest"], harvests=self.state["count"])
            self.status.write(snapshot)

    def _check(self, snapshot: dict) -> None:
        if not snapshot["fees_routed_to_splitter"]:
            self.log.warning("the Mine's creator fee is not routed to the splitter yet")
        if snapshot.get("keeper_eth", 1) < self.config["low_eth_warning"]:
            self.log.warning("keeper wallet is low on gas: %.6f ETH", snapshot["keeper_eth"])

        pending = snapshot["pending_usdg"]
        hours_since = (time.time() - self.state["last_harvest"]) / 3600
        due = (pending >= self.config["harvest_min_usdg"] and hours_since >= self.config["min_gap_hours"]) or (
            pending > 0 and hours_since >= self.config["max_gap_hours"]
        )
        if not due:
            return

        self.log.info("harvesting %.2f USDG (%.1f h since the last harvest)", pending, hours_since)
        if self.sender.send(self.pension.functions.harvest(), "harvest()"):
            self.state["last_harvest"] = int(time.time())
            self.state["count"] += 1
            STATE_FILE.write_text(json.dumps(self.state, indent=2))


def main() -> None:
    command = sys.argv[1] if len(sys.argv) > 1 else "status"
    config = load_config()

    if command == "status":
        print(json.dumps(HarvestKeeper(config, with_wallet=False).snapshot(), indent=2))
    elif command == "once":
        HarvestKeeper(config, with_wallet=True).check()
    elif command == "run":
        keeper = HarvestKeeper(config, with_wallet=True)
        keeper.log.info("harvest keeper started for %s", keeper.pension.address)
        while True:
            try:
                keeper.check()
            except Exception as error:  # keep the loop alive through RPC hiccups
                keeper.log.error("check failed: %s", str(error)[:300])
                try:
                    keeper.status.write({})
                except Exception:
                    pass
            time.sleep(config["check_every_minutes"] * 60)
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    main()
