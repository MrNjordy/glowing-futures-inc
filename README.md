# Glowing Futures Inc.

[![Glowing Futures Inc. on HEY Research Lab](https://heyresearch.xyz/api/badge/glowing-futures-inc)](https://heyresearch.xyz/project/glowing-futures-inc?utm_source=badge&utm_medium=readme)

Contracts and keepers for **Glowing Futures Inc. ($CAPS)**, a fund launched on the GlazeCorp launchpad on
Robinhood Chain. CAPS is issued through the GlazeCorp Mine: workers pay USDG to take a shift, and 2% of every
shift goes to the fund creator as a creator fee. This repo routes that fee back to the community:

- **1% to the Employee Pension**: stake CAPS, earn USDG. The longer you stay, the bigger your share.
- **1% to the Shift Jackpot**: a pot that builds up until a shift hits it at random.

```
GlazeCorp Mine --(2% creator fee)--> FeeSplitter --(1%)--> EmployeePension --> stakers
                                                 \--(1%)--> Jackpot ---------> one lucky shift
```

## Contracts

| Contract | What it does |
| --- | --- |
| [`EmployeePension`](contracts/src/EmployeePension.sol) | CAPS staking paying USDG over a rolling 7-day stream. Weight grows with time staked: 1x, 1.5x after 3 days, 2x after 7, 2.5x after 14, 3x after 28. Any withdrawal restarts the clock; claiming doesn't; topping up averages the clock by amount. Nothing is locked and there is no owner. |
| [`FeeSplitter`](contracts/src/FeeSplitter.sol) | Receives the creator fee and splits it between the pension and the jackpot. The owner can move the jackpot's share between 0% and 50% of the fee and nothing else. |
| [`Jackpot`](contracts/src/Jackpot.sol) | Every shift gets one roll at 1-in-`odds` (150 at launch). A hit pays the whole pot to that shift's worker. Randomness is drand's evmnet beacon, verified on-chain. The owner can change the odds for future shifts (100 to 1,000) and can't touch the pot. |

### Deployments (Robinhood Chain, chain id 4663)

| | Address |
| --- | --- |
| GlazeCorp Mine | `0x01AFa96Afccde2039073039B00A9631b74aE7465` |
| CAPS | `0xA8614a2307c7Abb82Db0AB5193391deD5Beb6eF9` |
| USDG | `0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168` |
| FeeSplitter | [`0xF0B86628962695C6cb2d8c4f01e711E3fef3A264`](https://robinhoodchain.blockscout.com/address/0xF0B86628962695C6cb2d8c4f01e711E3fef3A264) |
| EmployeePension | [`0xf9Bf69282d7C1918bc41148d4fB37C2469b2fa1c`](https://robinhoodchain.blockscout.com/address/0xf9Bf69282d7C1918bc41148d4fB37C2469b2fa1c) |
| Jackpot | [`0xFA7ecd27051281fcEF2b7f39be9Af8D3075222E8`](https://robinhoodchain.blockscout.com/address/0xFA7ecd27051281fcEF2b7f39be9Af8D3075222E8) |

## How the pieces work

**Pension rewards.** The pension follows the StakingRewards model, applied to weights instead of balances
(`weight = balance * multiplier`). New USDG is streamed over 7 days together with whatever is still unpaid.
Amounts under 1 USDG top up the running stream instead of restarting it, so nobody can drag the stream out with
dust. Seniority steps happen on the hour without a transaction: each step is booked in an hourly bucket, and the
contract settles everyone up to each passed bucket before applying it.

**Failure handling.** Calls to the fee source and to USDG are gas-capped and never revert. A broken Mine or a
paused USDG can delay rewards but can never trap CAPS, and `emergencyWithdraw` returns a stake without touching
either. If the jackpot can't receive its share, the splitter holds it and the pension is still paid.

**Jackpot randomness.** Robinhood Chain has no VRF service and `prevrandao` is constant, so the jackpot uses
[drand](https://drand.love)'s evmnet beacon (League of Entropy, a new BLS signature on BN254 every 3 seconds).
Each shift is bound to the round published 90 seconds after the shift started, and has to be recorded at least
30 seconds before that round exists, so nobody knows the result when a shift is recorded. Shifts settle in order.
A round that still can't be proven a week later can be skipped by anyone so the queue can't get stuck.

Trust assumption: the sequencer's clock is honest to within a minute. If the chain clock fell a full minute
behind real time, a worker could learn a roll before mining.

## Repository layout

```
contracts/      Foundry project
  src/          EmployeePension, FeeSplitter, Jackpot, interfaces, vendored drand BLS library
  test/         unit, edge-case, invariant and mainnet fork tests
  script/       deployment
keepers/        harvest and jackpot keepers (Python)
website/        glowingfutures.xyz (Cloudflare Pages)
```

## Development

Requires [Foundry](https://book.getfoundry.sh).

```sh
git clone --recursive https://github.com/MrNjordy/glowing-futures-inc
cd glowing-futures-inc/contracts
forge build
forge test                      # includes fork tests against Robinhood Chain mainnet
forge test --no-match-path "test/fork/*"
```

Fork tests use the public RPC by default. Set `ROBINHOOD_RPC_URL` to use another endpoint.

### Deploying

From the fund owner's wallet:

```sh
forge script script/Deploy.s.sol --rpc-url robinhood --broadcast --account <keystore>
```

Then point the Mine's creator fee at the splitter with `FundController.setCreatorFeeRecipient(<splitter>)`.

## Keepers

Two small services keep things moving. Both only call public functions and pay gas from a wallet that holds a
little ETH and nothing else.

- `harvest.py` pulls fees into the pension during quiet periods (every staker action already harvests).
- `jackpot.py` records each new shift and settles it once its drand round is published.

```sh
cd keepers
cp config.example.json config.json   # fill in the pension and jackpot addresses
cp .env.example .env                 # keeper wallet key, optional private RPC and Telegram alert
./install.sh                         # own virtualenv, a status check, then the systemd services
```

Both start in dry run (`"dry_run": true` in `config.json`): they log what they would send and send nothing.
Requests go to the private RPC in `.env` (`RPC_URL`) when it is set, and fall back to the public endpoint in
`config.json`. Each keeper writes its log and a `<name>-status.json` (heartbeat, wallet balance, recent activity
and its own figures) to `keepers/.cache/` for monitoring.

## Website

`website/` is the static site at [glowingfutures.xyz](https://glowingfutures.xyz), deployed on Cloudflare Pages.
It reads live data from the chain on its own; staking goes through the visitor's wallet. `_worker.js` serves the site and a read-only RPC proxy at
`/rpc`: it forwards a short allowlist of read calls to the private endpoint stored in the Cloudflare secret
`RPC_URL`, so the key never reaches the browser. The page falls back to the public RPC if the proxy fails.

The wallet button (Reown AppKit on Robinhood Chain) is built from `wallet/`: `cd wallet && npm ci && npm run build`
writes `website/assets/wallet/`.

## Third-party code

`contracts/src/vendor/drand` is the BLS-on-BN254 library from
[randa-mu/bls-solidity](https://github.com/randa-mu/bls-solidity) (MIT, commit `11af179`), unchanged.
OpenZeppelin Contracts v5.1.0 and forge-std are git submodules.

## License

MIT
