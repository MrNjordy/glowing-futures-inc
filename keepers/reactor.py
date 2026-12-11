"""Reactor keeper: posts the prices the Reactor Bonds contract needs.

Every minute it samples the CAPS price; every 5 minutes (or straight away when a number moves more than 1%) it
posts five numbers with setPrices():
  1. CAPS price in USD (18 decimals): the higher of the 30-minute and 4-hour medians of one-minute samples, never
     one spot read. Pushing the pool down for a while can't lower it; a real fall shows after a few hours (until then
     bonds price CAPS high, which costs bonders, never the fund)
  2. NNE price in USDG (6 decimals)   - reactor 0's stock
  3. OKLO price in USDG (6 decimals)  - reactor 1's stock
  4. fund vault value in USDG (6 decimals): its stocks and its CAPS/WETH LP at market value, plus the fund's USDG
     (the vault's own CAPS are left out)
  5. reactor value in USDG (6 decimals): every Reactor Vault position at the pool price, plus idle tokens

Prices: stocks from Pyth if PYTH_API_KEY is set (NNE, OKLO, LMT; paid since Aug 2026), else Yahoo then Stooq quotes, and Chainlink (PLTR, ANT), and for NNE and OKLO their pools as a fallback. ETH from Chainlink. CAPS from the CAPS/WETH pool times the ETH price.

The bond contract only lets its keeper post, so this runs from the wallet set with setKeeper() - the keepers' shared
wallet (KEEPER_PRIVATE_KEY). common.Sender makes sure no two keepers send from it at the same moment.

    python reactor.py status   # read and print the five numbers, send nothing
    python reactor.py run      # keep posting
"""

from __future__ import annotations

import json
import statistics
import sys
import time
import urllib.parse
import urllib.request

from eth_abi import encode
from web3 import Web3

from common import STATE_DIR, Sender, StatusFile, connect, load_account, load_config, load_env, setup_logging

SAMPLES_FILE = STATE_DIR / "reactor-samples.json"
STATE_FILE = STATE_DIR / "reactor-state.json"

SAMPLE_EVERY = 60  # seconds between CAPS samples (and checks)
CAPS_WINDOW = 30 * 60  # short window for the CAPS median
CAPS_LONG_WINDOW = 4 * 3600  # long window: the posted CAPS price is the higher of the two medians
MIN_SAMPLES = 10  # no post until the window holds at least this many samples
HEARTBEAT = 5 * 60  # post at least this often (the contract treats prices older than 15 minutes as stale)
MOVE = 0.01  # post straight away when a number moves more than 1% from the last post
FEED_MAX_AGE = 4 * 86400  # stock markets close for weekends and holidays: accept the last close for 4 days
ETH_MAX_AGE = 25 * 3600  # ETH trades all week: Chainlink updates it at least daily, so older means the feed is down
STALE_ALERT = 10 * 60  # Telegram alert when nothing was posted for this long
STATUS_EVERY = 60
TOKEN_SCAN_EVERY = 10 * 60  # how often to look for tokens arriving in the fund vault
LOG_CHUNK = 25_000  # blocks per log query (the public RPC allows 30k when no token address is given)
TRANSFER = "0x" + Web3.keccak(text="Transfer(address,address,uint256)").hex().removeprefix("0x")

# Robinhood Chain
CAPS = "0xA8614a2307c7Abb82Db0AB5193391deD5Beb6eF9"
WETH = "0x0Bd7D308F8E1639fAb988df18A8011f41EAcaD73"
USDG = "0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168"
FUND_VAULT = "0xC1ef638D273dA79f3c2a51652eE0FE3b9F490FEe"
LP_TOKEN = "0xDF49F9b857e0F32CF0056cBE3C1C6177fe7F4288"  # CAPS/WETH full-range liquidity token held by the vault
CAPS_WETH_POOL = "0x6cd3a046a0c44dfd348c3874f4b4aac9f5eecb5f9034a3ac71f84dbdc4d6b560"  # v4, WETH is currency0
STATE_VIEW = "0xf3334192d15450cdd385c8b70e03f9a6bd9e673b"
POSITION_MANAGER = "0x58daec3116aae6D93017bAAea7749052E8a04fA7"
ETH_USD_FEED = "0x78F3556b67E17Df817D51Ef5a990cDaF09E8d3A9"  # Chainlink
# The fund's USDG not yet spent on stocks (as the website counts it): Resonance, its router and the seven auctions
FUND_USDG_HOLDERS = [
    "0x2e501353e21fd7c11aa6bf07ab18f9d7d3c94a99",
    "0xc82d7e56711b7af194dd518e9a041483414cc2c9",
    "0x89074599e56de1708873a195b893fce2e071233a",
    "0xdad0d89ba590a803670d76bb4ede31ea937a1dad",
    "0x9ce76bf30a61884de251c36d828329fef07c6a07",
    "0xf6095a4632b26ccfdc0e7c95ee48c62069f28725",
    "0xbb5ede211a5d3a4c9da972f39137e478a934a534",
    "0x108b5bc057360bfba1dfa520a27c7f119fe7119f",
    "0xfe44bcdc2391aa76d5d942b763c009269846f8fe",
]
# The vault's stocks (all 18 decimals) and where each price comes from
STOCKS = {
    "NNE": {
        "address": "0xBEF75684C43c4ea7BD18Dd532a2244674Ee8b926",
        "pyth": "0xa6fa5a4d8c9b0eb54f314df24f62382d0fd7817a0aebba8bcf5a8de833cac21d",
    },
    "OKLO": {
        "address": "0x8B2f88497f15A18E9D4FFa1a8fFB8538399aE774",
        "pyth": "0x0d283a095e94dff4d4e607614ed686eb53e548238fb3af231148c276ecefe83e",
    },
    "LMT": {
        "address": "0x329fcACEb9AD6F9580DD5F643fed0646900D043c",
        "pyth": "0x880d96a272d5ccbb3cd6f6aacb881a996cb4976b3f252b58c595cd2a418b6ea9",
    },
    "PLTR": {
        "address": "0x894E1EC2D74FFE5AEF8Dc8A9e84686acCB964F2A",
        "chainlink": "0x820ABedFF239034956B7A9d2F0a331f9F075eB4c",
    },
    "ANT": {
        "address": "0xbbB6c29bCc3a1028A2B54310DF73F4F7A3bcB373",
        "chainlink": "0x2CE18e8D24018b6d25FD8d920FB4A9915f3a233f",
    },
}
ZERO = "0x0000000000000000000000000000000000000000"
NNE_POOL_KEY = (USDG, STOCKS["NNE"]["address"], 10000, 100, ZERO)  # USDG is currency0
OKLO_POOL_KEY = (ZERO, STOCKS["OKLO"]["address"], 50000, 500, ZERO)  # native ETH is currency0 (no OKLO/USDG pool)
HERMES = "https://hermes.pyth.network/v2/updates/price/latest"
Q96 = 2**96


def _fn(name: str, inputs: list[str], outputs: list[str], mutability: str = "view") -> dict:
    return {
        "type": "function",
        "name": name,
        "stateMutability": mutability,
        "inputs": [{"name": f"a{i}", "type": t} for i, t in enumerate(inputs)],
        "outputs": [{"name": f"o{i}", "type": t} for i, t in enumerate(outputs)],
    }


ERC20_ABI = [_fn("balanceOf", ["address"], ["uint256"])]
FEED_ABI = [
    _fn("latestRoundData", [], ["uint80", "int256", "uint256", "uint256", "uint80"]),
    _fn("decimals", [], ["uint8"]),
]
STATE_VIEW_ABI = [_fn("getSlot0", ["bytes32"], ["uint160", "int24", "uint24", "uint24"])]
POOL_KEY = {
    "name": "key",
    "type": "tuple",
    "components": [
        {"name": "currency0", "type": "address"},
        {"name": "currency1", "type": "address"},
        {"name": "fee", "type": "uint24"},
        {"name": "tickSpacing", "type": "int24"},
        {"name": "hooks", "type": "address"},
    ],
}
POSITION_MANAGER_ABI = [
    {
        "type": "function",
        "name": "getPoolAndPositionInfo",
        "stateMutability": "view",
        "inputs": [{"name": "tokenId", "type": "uint256"}],
        "outputs": [POOL_KEY, {"name": "info", "type": "uint256"}],
    },
    _fn("getPositionLiquidity", ["uint256"], ["uint128"]),
]
VAULT_ABI = [_fn("positions", ["uint256"], ["uint256[]"])]
BONDS_ABI = [
    _fn("keeper", [], ["address"]),
    _fn("reactorVault", [], ["address"]),
    _fn("pricesUpdatedAt", [], ["uint64"]),
    _fn("maxPriceAge", [], ["uint64"]),
    _fn("paused", [], ["bool"]),
    _fn("setPrices", ["uint256", "uint256", "uint256", "uint256", "uint256"], [], "nonpayable"),
]


def pool_id(key: tuple) -> bytes:
    return Web3.keccak(encode(["address", "address", "uint24", "int24", "address"], list(key)))


def _int24(bits: int) -> int:
    bits &= 0xFFFFFF
    return bits - (1 << 24) if bits & 0x800000 else bits


def amounts_for_liquidity(sqrt_price_x96: int, tick_lower: int, tick_upper: int, liquidity: int) -> tuple[float, float]:
    """Token amounts (raw units) a v4 position holds at the pool's current price."""
    s = sqrt_price_x96 / Q96
    sa, sb = 1.0001 ** (tick_lower / 2), 1.0001 ** (tick_upper / 2)
    if s <= sa:
        return liquidity * (sb - sa) / (sa * sb), 0.0
    if s >= sb:
        return 0.0, liquidity * (sb - sa)
    return liquidity * (sb - s) / (s * sb), liquidity * (s - sa)


def _get_json(url: str, token: str = "") -> dict:
    headers = {"accept": "application/json", "user-agent": "glowing-reactor-keeper"}
    if token:
        headers["authorization"] = f"Bearer {token}"
    request = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(request, timeout=10) as response:
        return json.loads(response.read())


class ReactorKeeper:
    def __init__(self, config: dict, with_wallet: bool):
        self.config = config
        self.log = setup_logging("reactor")
        self.env = load_env()
        self.w3 = connect(config, self.env)
        eth = self.w3.eth

        self.bonds = None
        vault_address = config.get("reactor_vault")
        if config.get("reactor_bonds"):
            self.bonds = eth.contract(Web3.to_checksum_address(config["reactor_bonds"]), abi=BONDS_ABI)
            vault_address = vault_address or self.bonds.functions.reactorVault().call()
        self.vault = eth.contract(Web3.to_checksum_address(vault_address), abi=VAULT_ABI) if vault_address else None
        self.state_view = eth.contract(Web3.to_checksum_address(STATE_VIEW), abi=STATE_VIEW_ABI)
        self.pm = eth.contract(Web3.to_checksum_address(POSITION_MANAGER), abi=POSITION_MANAGER_ABI)
        self.eth_feed = eth.contract(Web3.to_checksum_address(ETH_USD_FEED), abi=FEED_ABI)

        self.sender = None
        self.status = None
        if with_wallet:
            if not self.bonds:
                sys.exit("Set reactor_bonds (the Reactor Bonds address) in keepers/config.json.")
            self.sender = Sender(self.w3, load_account(self.env), self.log, config.get("dry_run", True))
            self.status = StatusFile("reactor", self.log, self.sender, STATUS_EVERY)

        self.samples: list[list[float]] = json.loads(SAMPLES_FILE.read_text()) if SAMPLES_FILE.exists() else []
        default = {"last_post": 0, "last_values": None, "posts": 0, "last_prices": {}, "alerted": False}
        self.state = {**default, **(json.loads(STATE_FILE.read_text()) if STATE_FILE.exists() else {})}
        self.figures: dict = {}
        self.last_token_scan = 0.0

    # ------------------------------------------------------------------ reading

    def balance(self, token: str, holder: str) -> int:
        contract = self.w3.eth.contract(Web3.to_checksum_address(token), abi=ERC20_ABI)
        return contract.functions.balanceOf(Web3.to_checksum_address(holder)).call()

    def sqrt_price(self, pool: bytes | str) -> int:
        return self.state_view.functions.getSlot0(pool).call()[0]

    def chainlink(self, feed, max_age: int = FEED_MAX_AGE) -> float | None:
        _, answer, _, updated_at, _ = feed.functions.latestRoundData().call()
        if answer <= 0 or time.time() - updated_at > max_age:
            return None
        return answer / 10 ** feed.functions.decimals().call()

    def eth_usd(self) -> float:
        price = self.chainlink(self.eth_feed, ETH_MAX_AGE)
        if not price:
            raise RuntimeError("no fresh ETH/USD price from Chainlink")
        return price

    def caps_spot(self, eth_usd: float) -> float:
        """CAPS in USD from the CAPS/WETH pool: CAPS per WETH is the pool price (WETH is currency0)."""
        s = self.sqrt_price(CAPS_WETH_POOL) / Q96
        return eth_usd / (s * s)

    def web_quote(self, name: str) -> tuple[float, str] | None:
        """Last trade from Yahoo's chart API, else Stooq. No key; unofficial, so sanity-checked."""
        try:
            meta = _get_json(f"https://query1.finance.yahoo.com/v8/finance/chart/{name}?interval=1d&range=5d")["chart"]["result"][0]["meta"]
            price, at = float(meta["regularMarketPrice"]), int(meta["regularMarketTime"])
            if price > 0 and time.time() - at <= FEED_MAX_AGE and meta.get("currency") == "USD":
                return price, "yahoo"
        except Exception as error:
            self.log.warning("Yahoo %s failed: %s", name, str(error)[:120])
        try:
            request = urllib.request.Request(
                f"https://stooq.com/q/l/?s={name.lower()}.us&f=sd2t2c&h&e=csv", headers={"user-agent": "glowing-reactor-keeper"}
            )
            with urllib.request.urlopen(request, timeout=10) as response:
                row = response.read().decode().strip().splitlines()[-1].split(",")
            day, price = row[1], float(row[3])
            age = time.time() - time.mktime(time.strptime(day, "%Y-%m-%d"))
            if price > 0 and age <= FEED_MAX_AGE:
                return price, "stooq"
        except Exception as error:
            self.log.warning("Stooq %s failed: %s", name, str(error)[:120])
        return None

    def stock_prices(self, eth_usd: float) -> dict[str, tuple[float, str]]:
        """USD per whole token for each stock, with where it came from."""
        out: dict[str, tuple[float, str]] = {}
        pyth = {k: v for k, v in STOCKS.items() if "pyth" in v and self.env.get("PYTH_API_KEY")}  # no key: skip Pyth
        try:
            if not pyth:
                raise LookupError
            query = urllib.parse.urlencode([("ids[]", v["pyth"]) for v in pyth.values()] + [("parsed", "true")])
            parsed = {
                "0x" + p["id"].lower().removeprefix("0x"): p["price"] for p in _get_json(f"{HERMES}?{query}", self.env.get("PYTH_API_KEY", ""))["parsed"]
            }
            for name, stock in pyth.items():
                p = parsed.get(stock["pyth"].lower())
                if p and int(p["price"]) > 0 and time.time() - int(p["publish_time"]) <= FEED_MAX_AGE:
                    out[name] = (int(p["price"]) * 10 ** int(p["expo"]), "pyth")
        except LookupError:
            pass
        except Exception as error:
            self.log.warning("Pyth unavailable: %s", str(error)[:120])
        for name, stock in STOCKS.items():
            if name in out or "chainlink" not in stock:
                continue
            try:
                feed = self.w3.eth.contract(Web3.to_checksum_address(stock["chainlink"]), abi=FEED_ABI)
                price = self.chainlink(feed)
                if price:
                    out[name] = (price, "chainlink")
            except Exception as error:
                self.log.warning("Chainlink %s failed: %s", name, str(error)[:120])
        for name in STOCKS:  # no Pyth key: free stock quotes (unofficial, so each one is checked)
            if name in out:
                continue
            price = self.web_quote(name)
            if price:
                out[name] = price
        if "NNE" not in out:  # last resort: the pool itself (bonds then credit at the pool price, which they cap at)
            s = self.sqrt_price(pool_id(NNE_POOL_KEY)) / Q96  # USDG is currency0: NNE per USDG, raw units
            out["NNE"] = (1e12 / (s * s), "pool")
        if "OKLO" not in out:  # last resort: the OKLO/ETH pool times the ETH price
            s = self.sqrt_price(pool_id(OKLO_POOL_KEY)) / Q96  # OKLO per ETH
            out["OKLO"] = (eth_usd / (s * s), "pool")
        for name in STOCKS:  # a source down for a while: keep the last price (up to 4 days old)
            last = self.state["last_prices"].get(name)
            if name not in out and last and time.time() - last[1] <= FEED_MAX_AGE:
                out[name] = (last[0], "last known")
        for name, (price, source) in out.items():
            if source != "last known":
                self.state["last_prices"][name] = [price, int(time.time())]
        return out

    def fund_vault_value(self, prices: dict, eth_usd: float) -> float:
        """USD value backing CAPS in the fund vault: stocks, the LP token (both sides), the fund's USDG; not its CAPS."""
        value = 0.0
        for name, stock in STOCKS.items():
            held = self.balance(stock["address"], FUND_VAULT)
            if held and name not in prices:
                raise RuntimeError(f"no price for {name}, which the fund vault holds")
            if held:
                value += held / 1e18 * prices[name][0]
        lp = self.balance(LP_TOKEN, FUND_VAULT)
        if lp:  # full range: each liquidity unit holds 1/sqrtPrice WETH and the same value in CAPS
            value += 2 * lp / (self.sqrt_price(CAPS_WETH_POOL) / Q96) / 1e18 * eth_usd
        for holder in [FUND_VAULT, *FUND_USDG_HOLDERS]:
            value += self.balance(USDG, holder) / 1e6
        return value

    def reactor_value(self, prices: dict) -> tuple[float, int]:
        """USD value of the Reactor Vault: every position at the pool price, plus idle USDG and stock."""
        if not self.vault:
            return 0.0, 0
        by_address = {s["address"].lower(): n for n, s in STOCKS.items()}
        value, liquidity_total = 0.0, 0
        for reactor in (0, 1):
            for token_id in self.vault.functions.positions(reactor).call():
                liquidity = self.pm.functions.getPositionLiquidity(token_id).call()
                if not liquidity:
                    continue
                key, info = self.pm.functions.getPoolAndPositionInfo(token_id).call()
                a0, a1 = amounts_for_liquidity(
                    self.sqrt_price(pool_id(key)), _int24(info >> 8), _int24(info >> 32), liquidity
                )
                for currency, amount in ((key[0], a0), (key[1], a1)):
                    if currency.lower() == USDG.lower():
                        value += amount / 1e6
                    else:
                        value += amount / 1e18 * prices[by_address[currency.lower()]][0]
                liquidity_total += liquidity
        value += self.balance(USDG, self.vault.address) / 1e6
        for name in ("NNE", "OKLO"):
            held = self.balance(STOCKS[name]["address"], self.vault.address)
            if held:
                value += held / 1e18 * prices[name][0]
        return value, liquidity_total

    # ------------------------------------------------------------------ CAPS samples

    def sample(self, eth_usd: float) -> None:
        now = time.time()
        self.samples.append([now, self.caps_spot(eth_usd)])
        self.samples = [s for s in self.samples if now - s[0] <= CAPS_LONG_WINDOW]
        SAMPLES_FILE.write_text(json.dumps(self.samples))

    def caps_price(self) -> float | None:
        now = time.time()
        short = [p for t, p in self.samples if now - t <= CAPS_WINDOW]
        if len(short) < MIN_SAMPLES:
            return None
        return max(statistics.median(short), statistics.median(p for _, p in self.samples))

    # ------------------------------------------------------------------ posting

    def read(self) -> list[int] | None:
        """Samples CAPS and reads everything; returns setPrices() arguments, or None when not ready."""
        eth_usd = self.eth_usd()
        self.sample(eth_usd)
        prices = self.stock_prices(eth_usd)
        fund = self.fund_vault_value(prices, eth_usd)
        reactor, liquidity = self.reactor_value(prices)
        caps = self.caps_price()
        self.figures = {
            "caps_usd_median": caps,
            "caps_usd_spot": self.samples[-1][1],
            "caps_samples": len(self.samples),
            "eth_usd": eth_usd,
            "stocks": {n: {"usd": p, "source": s} for n, (p, s) in prices.items()},
            "fund_vault_usd": round(fund, 2),
            "reactor_usd": round(reactor, 2),
            "reactor_liquidity": liquidity,
        }
        if caps is None:
            self.log.info("collecting CAPS samples (%d of %d)", len(self.samples), MIN_SAMPLES)
            return None
        for name in ("NNE", "OKLO"):
            if name not in prices:
                self.log.warning("no %s price: not posting", name)
                return None
        values = [
            int(caps * 1e18),
            int(prices["NNE"][0] * 1e6),
            int(prices["OKLO"][0] * 1e6),
            int(fund * 1e6),
            int(reactor * 1e6),
        ]
        if values[0] == 0 or values[1] == 0 or values[2] == 0 or values[3] == 0:
            self.log.warning("a required number is zero: not posting %s", values)
            return None
        return values

    def moved(self, values: list[int]) -> bool:
        last = self.state["last_values"]
        if not last:
            return True
        return any((b == 0) != (a == 0) or (b and abs(a - b) / b > MOVE) for a, b in zip(values, last, strict=True))

    def check(self) -> None:
        values = self.read()
        if values is None:
            return
        due = time.time() - self.state["last_post"] >= HEARTBEAT
        if not (due or self.moved(values)):
            return
        if self.bonds.functions.keeper().call().lower() != self.sender.account.address.lower():
            self.log.error(
                "this wallet is not the bond contract's keeper: run setKeeper(%s)", self.sender.account.address
            )
            return
        caps, nne, oklo, fund, reactors = values[0] / 1e18, *(v / 1e6 for v in values[1:])
        label = f"setPrices caps={caps:.10f} nne={nne:.2f} oklo={oklo:.2f} fund=${fund:.2f} reactors=${reactors:.2f}"
        receipt = self.sender.send(self.bonds.functions.setPrices(*values), label)
        if receipt is None and not self.sender.dry_run:
            return
        self.state.update(last_post=int(time.time()), last_values=values, posts=self.state["posts"] + 1)
        if self.state["alerted"]:
            self.state["alerted"] = False
            self.notify("Reactor keeper: prices posted again, bonds can run.")
        STATE_FILE.write_text(json.dumps(self.state))

    def watch_tokens(self) -> None:
        """Alerts when the fund vault receives a token this keeper and the website don't know.

        GlazeCorp's redeem pays only the tokens the caller lists, so a new holding must be added to the website's
        list (LIVE.holdings) and to STOCKS here, or redeemers leave their share of it behind and backing is understated.
        """
        if time.time() - self.last_token_scan < TOKEN_SCAN_EVERY:
            return
        self.last_token_scan = time.time()
        known = {a.lower() for a in (CAPS, WETH, USDG, LP_TOKEN, *(s["address"] for s in STOCKS.values()))}
        latest = self.w3.eth.block_number
        start = self.state.get("scan_block") or latest - 1000
        vault_topic = "0x" + "0" * 24 + FUND_VAULT.lower().removeprefix("0x")
        unknown = set(self.state.get("unknown_tokens", []))
        while start < latest:
            end = min(latest, start + LOG_CHUNK)
            logs = self.w3.eth.get_logs(
                {"fromBlock": start + 1, "toBlock": end, "topics": [TRANSFER, None, vault_topic]}
            )
            for entry in logs:
                token = entry["address"].lower()
                if token not in known and token not in unknown:
                    unknown.add(token)
                    self.log.warning("fund vault received an unknown token: %s", token)
                    self.notify(
                        f"⚠️ The fund vault received a token the website and the reactor keeper don't know: {token}. "
                        "Add it to the website's holdings and the keeper before people redeem through the site."
                    )
            start = end
            self.state["scan_block"] = end
        self.state["unknown_tokens"] = sorted(unknown)
        STATE_FILE.write_text(json.dumps(self.state))

    def watch_staleness(self) -> None:
        if self.sender.dry_run or self.state["alerted"] or not self.state["last_post"]:
            return
        if time.time() - self.state["last_post"] > STALE_ALERT:
            self.state["alerted"] = True
            STATE_FILE.write_text(json.dumps(self.state))
            self.notify("⚠️ Reactor keeper: no price posted for 10 minutes. Bonds pause at 15. Check the VPS log.")

    def notify(self, text: str) -> None:
        token, chat_id = self.env.get("TELEGRAM_BOT_TOKEN"), self.env.get("TELEGRAM_CHAT_ID")
        if not token or not chat_id:
            return
        data = urllib.parse.urlencode({"chat_id": chat_id, "text": text}).encode()
        try:
            urllib.request.urlopen(f"https://api.telegram.org/bot{token}/sendMessage", data=data, timeout=10)
        except Exception as error:
            self.log.warning("telegram notification failed: %s", str(error)[:120])

    def snapshot(self) -> dict:
        snapshot = {**self.figures, "posts": self.state["posts"], "last_post": self.state["last_post"]}
        if self.bonds:
            functions = self.bonds.functions
            snapshot.update(
                bonds=self.bonds.address,
                keeper_on_chain=functions.keeper().call(),
                prices_updated_at=functions.pricesUpdatedAt().call(),
                max_price_age=functions.maxPriceAge().call(),
                paused=functions.paused().call(),
            )
        if self.sender:
            snapshot["keeper_eth"] = self.sender.eth_balance()
            snapshot["dry_run"] = self.sender.dry_run
        return snapshot


def main() -> None:
    command = sys.argv[1] if len(sys.argv) > 1 else "status"
    config = load_config()

    if command == "status":
        keeper = ReactorKeeper(config, with_wallet=False)
        values = keeper.read()
        print(json.dumps({**keeper.snapshot(), "would_post": values}, indent=2))
    elif command == "run":
        keeper = ReactorKeeper(config, with_wallet=True)
        keeper.log.info("reactor keeper started for %s from %s", keeper.bonds.address, keeper.sender.account.address)
        last_balance_check = 0.0
        while True:
            started = time.time()
            # each step on its own, so a failing price read never silences the alerts
            for step in (keeper.check, keeper.watch_staleness, keeper.watch_tokens):
                try:
                    step()
                except Exception as error:  # keep the loop alive through RPC hiccups
                    keeper.log.error("%s failed: %s", step.__name__, str(error)[:300])
            try:
                if time.time() - last_balance_check > 300:
                    last_balance_check = time.time()
                    if keeper.sender.eth_balance() < config.get("low_eth_warning", 0.0005):
                        keeper.log.warning("keeper wallet is low on gas")
                keeper.status.write(keeper.snapshot())
            except Exception as error:
                keeper.log.error("status failed: %s", str(error)[:300])
            time.sleep(max(5.0, SAMPLE_EVERY - (time.time() - started)))
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    main()
