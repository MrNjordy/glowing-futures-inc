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
| [`AuctionFiller`](contracts/src/AuctionFiller.sol) | Fills the fund's asset auctions with USDG in one transaction: it buys exactly the asset the auction asks for on Uniswap, fills the auction in the buyer's name and returns anything left over. The buyer caps both the USDG spent and the auction price. Holds nothing between calls and has no owner. |
| [`ShiftScheduler`](contracts/src/ShiftScheduler.sol) | "Schedule your shift": set the most you'll pay for a shift, a budget and an expiry. Whenever the price is at or under your limit, anyone (in practice our keeper) can take the shift in your name for a small fixed tip, one shift at a time, until the budget runs out, the order expires or you cancel. The USDG stays in your wallet until a shift is taken, and the CAPS mined go straight to you. No admin. |
| [`DevVesting`](contracts/src/DevVesting.sol) | Locks the dev supply: nothing can be released for 182 days after deployment, then it vests evenly over 365 days (OpenZeppelin `VestingWallet`). Cannot be renounced. |
| [`TreasuryLock`](contracts/src/TreasuryLock.sol) | Holds the company's CAPS. They can only go to whitelisted addresses, at most 500,000 CAPS in any rolling 24 hours, and any amount can be burned. See [Supply locks](#supply-locks). |
| [`ShiftNames`](contracts/src/ShiftNames.sol) | A name for your wallet on the shift terminal. Each wallet sets its own; names are unique whatever the capitals, 1 to 20 plain characters. No owner. |
| [`ReactorBonds`](contracts/src/ReactorBonds.sol) | Buy CAPS at a discount by adding liquidity to the NNE/USDG and OKLO/USDG reactors (pay USDG, or bring both tokens). CAPS vest over 3 days. Deployed; bonds not open yet. |
| [`ReactorVault`](contracts/src/ReactorVault.sol) | Holds the two reactors. Redeem burns CAPS once through the fund vault and pays your share of the vault and of both reactors in one transaction. Fees to the Welfare Fund. |
| [`LPFarm`](contracts/src/LPFarm.sol) | Hazard Pay: stake the CAPS/WETH full-range LP token and earn CAPS at a fixed daily rate (500,000 a day at launch), shared by stake, until the funded CAPS run out. Nothing streams while nothing is staked. Nothing is locked. The owner can add CAPS and change the rate (at most 2,000,000 a day); it can never take staked LP or any CAPS. |
| [`LPZap`](contracts/src/LPZap.sol) | ETH, USDG or ETH + CAPS to staked LP in one transaction: swaps through the Universal Router, adds the liquidity on GlazeCorp's full-range pool, stakes it in the farm for the caller and sends back what the pool didn't take. Holds nothing between calls and has no owner. |

### Deployments (Robinhood Chain, chain id 4663)

| | Address |
| --- | --- |
| GlazeCorp Mine | [`0x01AFa96Afccde2039073039B00A9631b74aE7465`](https://robin.etherscan.io/address/0x01AFa96Afccde2039073039B00A9631b74aE7465) |
| CAPS | [`0xA8614a2307c7Abb82Db0AB5193391deD5Beb6eF9`](https://robin.etherscan.io/address/0xA8614a2307c7Abb82Db0AB5193391deD5Beb6eF9) |
| USDG | [`0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168`](https://robin.etherscan.io/address/0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168) |
| Fund vault | [`0xC1ef638D273dA79f3c2a51652eE0FE3b9F490FEe`](https://robin.etherscan.io/address/0xC1ef638D273dA79f3c2a51652eE0FE3b9F490FEe) |
| FeeSplitter | [`0xF0B86628962695C6cb2d8c4f01e711E3fef3A264`](https://robin.etherscan.io/address/0xF0B86628962695C6cb2d8c4f01e711E3fef3A264) |
| EmployeePension | [`0xf9Bf69282d7C1918bc41148d4fB37C2469b2fa1c`](https://robin.etherscan.io/address/0xf9Bf69282d7C1918bc41148d4fB37C2469b2fa1c) |
| Jackpot | [`0xFA7ecd27051281fcEF2b7f39be9Af8D3075222E8`](https://robin.etherscan.io/address/0xFA7ecd27051281fcEF2b7f39be9Af8D3075222E8) |
| AuctionFiller | [`0x973D0A1BF631988b3f950a7480900fC66B267F42`](https://robin.etherscan.io/address/0x973D0A1BF631988b3f950a7480900fC66B267F42) |
| ShiftScheduler | [`0xB87f713E9d17f86Fe9F96e7F0F38c7B31B692fDf`](https://robin.etherscan.io/address/0xB87f713E9d17f86Fe9F96e7F0F38c7B31B692fDf) |
| DevVesting | [`0x2F4C87497a712d1e3B6528455283213823038F46`](https://robin.etherscan.io/address/0x2F4C87497a712d1e3B6528455283213823038F46) |
| TreasuryLock | [`0xBB394BC14408515be572F95feEE0C15651b865F4`](https://robin.etherscan.io/address/0xBB394BC14408515be572F95feEE0C15651b865F4) |
| ShiftNames | [`0x0cB8e2872974a8472C138a203F82e6A88A8FC70b`](https://robin.etherscan.io/address/0x0cB8e2872974a8472C138a203F82e6A88A8FC70b) |
| ReactorVault | [`0x789c84C2c4F0d0813f19F3C6Cd971C0652d9749E`](https://robin.etherscan.io/address/0x789c84C2c4F0d0813f19F3C6Cd971C0652d9749E) |
| ReactorBonds | [`0x7195135225446B85d47C45F67467c0Df1216867c`](https://robin.etherscan.io/address/0x7195135225446B85d47C45F67467c0Df1216867c) |
| LPFarm | [`0x76f7Ee32D087BA5B1F26e4a48BA6978b4EE7113E`](https://robin.etherscan.io/address/0x76f7Ee32D087BA5B1F26e4a48BA6978b4EE7113E) |
| LPZap | [`0x22059592c1ff854b2Ee85BaBdc394A75b130ABf8`](https://robin.etherscan.io/address/0x22059592c1ff854b2Ee85BaBdc394A75b130ABf8) |

## Supply locks

The team's CAPS are held in two contracts, both owned by the CEO wallet
[`0xAB496a50D488B5b6A9591cfDec3C9daAa60298CE`](https://robin.etherscan.io/address/0xAB496a50D488B5b6A9591cfDec3C9daAa60298CE).

**Dev Vesting** holds the dev supply (10,000,000 CAPS at deployment). Nothing can leave before
2 June 2027 (08:55 NZT); it then vests evenly until 1 June 2028. Anything added later follows the same dates.

**Treasury Lock** holds the company's CAPS (20,000,000 at deployment, to be topped up). Its rules are enforced by
the contract and can't be changed:

- CAPS can only be sent to **whitelisted** addresses. Adding an address is announced on-chain first and takes
  effect **48 hours** later, so anyone can check it; an announcement not acted on within 7 days lapses.
  Removing an address is immediate.
- At most **500,000 CAPS in any rolling 24 hours**, a fixed amount whatever the balance. It can be lowered at
  once, or raised after a 48-hour announcement, never above **1,000,000**.
- **Burning** is open: any amount, at any time.
- Other tokens sent there by mistake can be returned; CAPS can only leave by a whitelisted transfer or a burn.
- At most 50 transfers in any 24 hours. Ownership moves in two steps and can't be renounced.

To watch it: `whitelistReadyAt(address)`, `whitelisted(address)`, `dailyLimit()`, `pendingLimit()`,
`sentInLast24h()` and `availableNow()` on its explorer page, or its `WhitelistAnnounced` and
`LimitRaiseAnnounced` events.

Both contracts are covered by mainnet fork tests, including adversarial ones, in
[`contracts/test/fork`](contracts/test/fork).

## Reactor bonds

Deployed 11 December 2026 (addresses above). The NNE reactor holds liquidity and redeems; **bonds are not open yet.**
Two contracts:

- [`ReactorBonds`](contracts/src/ReactorBonds.sol) sells CAPS at a discount in exchange for liquidity in the
  company's two reactors, the NNE/USDG and OKLO/USDG Uniswap v4 positions. NNE is live first.
- [`ReactorVault`](contracts/src/ReactorVault.sol) holds those positions as an add-on to the fund vault. Redeeming
  through it burns your CAPS once, through the fund vault (which pays its usual share to you), and pays you the
  same share of both reactors, as NNE, OKLO and USDG, in the same transaction. Liquidity only leaves through
  redemptions; the owner can't take it. Trading fees go to the Welfare Fund (collected before every redemption and
  every bond, so no redeemer or bonder takes them). Each reactor holds up to five positions; the owner can only add
  one. Nothing is ever moved or removed. The NNE reactor's range is $4 to $80 per NNE.

Bonds:

- **Two ways to pay.** USDG alone (the contract swaps part of it into the stock and adds both to the position), or
  the stock and USDG directly. Whatever the position doesn't take is sent back. Only what actually goes into the
  reactor is counted, at the lower of the keeper's stock price and the pool price.
- **Price and vesting.** The keeper's CAPS price minus the discount (set to 15%), vesting linearly over 3 days;
  claim any time. A bond is refused unless its price is above the backing per CAPS (fund vault plus reactors) plus 5%.
- **Daily size.** Automatic: half of the CAPS burned the previous day, while the CAPS market cap is at least $50,000.
  Below that, only a manual amount the owner opens for one UTC day.
- **Owner settings.** Share of burns, market-cap floor, split between the reactors, automatic mode, the day's manual
  amount, discount (max 30%), vesting (max 30 days), size per bond, a daily ceiling, backing margin, pause, the keeper.
- **Supply.** Bonded CAPS come from CAPS held by the contract, sent from the treasury lock. Nothing is minted and no
  CAPS goes into a pool. CAPS owed to bonders can't be withdrawn.
- **Prices.** Only the keeper posts prices: CAPS as the higher of its 30-minute and 4-hour medians (never the spot
  price), the stocks, and the fund and reactor values. Bonds stop if the prices are more than 15 minutes old.

Tested: unit tests, fork tests against the live positions and the fund vault, and a deploy rehearsal on a fork.
Next: a second bond contract that prices by Dutch auction and reads more of its prices
on-chain, before the market cap nears $50,000. It plugs into the same vault.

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
  src/          EmployeePension, FeeSplitter, Jackpot, AuctionFiller, ShiftScheduler, DevVesting,
                TreasuryLock, ShiftNames, ReactorBonds, ReactorVault, LPFarm, LPZap, interfaces, vendored drand BLS library
  test/         unit, edge-case, invariant and mainnet fork tests
  script/       deployment
keepers/        harvest, jackpot and shift-scheduler keepers (Python)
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
`RPC_URL`, so the key never reaches the browser. The figures that every open page keeps asking for go to the public RPC first and to the
proxy when that fails (`figureRpcs` in `index.html`). Whatever goes with a payment asks the proxy first, then the public RPC.

The wallet button (Reown AppKit on Robinhood Chain) is built from `wallet/`: `cd wallet && npm ci && npm run build`
writes `website/assets/wallet/`.

## Third-party code

`contracts/src/vendor/drand` is the BLS-on-BN254 library from
[randa-mu/bls-solidity](https://github.com/randa-mu/bls-solidity) (MIT, commit `11af179`), unchanged.
OpenZeppelin Contracts v5.1.0 and forge-std are git submodules.

## License

MIT
