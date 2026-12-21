# Bunker preview

Shows the website with the bunker inside it on this Mac, and tests it. Nothing here is part of the site.

After a change to the game: `cd bunker && npm run build:site` (builds it into `website/bunker/`, not in Git).

| Command | What it does |
|---|---|
| `node tools/bunker-preview/serve.mjs` | The site as it will be, on the **real** chain. Look round, connect a wallet, reject what it asks. |
| `tools/bunker-preview/fork.sh` | A copy of the chain on this Mac, with a pretend wallet holding pretend money. Slow for the first two minutes; start it again after about 40. |
| `node tools/bunker-preview/serve.mjs --practice` | The site on that copy, with the pretend wallet. Marked PRACTICE. |

`PORT` (8080) and `HOST` (0.0.0.0, reachable from a phone on the same Wi-Fi) can be set.

Tests, in a hidden Brave with its own profile, against `HOST=127.0.0.1 PORT=8091 … --practice`:

- `test-console.mjs [desktop|rest|eth|page]`: takes a shift from the Mine, pays in ETH, name, schedule, pay, and the phone's
  trip to the wallet app and back. Needs `fork.sh`. A failure by timeout on a new copy usually means it's still filling: run it again.
- `test-rooms.mjs [doors|desk]`: every doorway with staff on, MAP in every room, Service Desk, addresses, creator. No chain needed.
- `shots.mjs [landing|mine]`: pictures into `shots/`.
- `warm.mjs`: fills a new copy with the scheduled orders. Run it before `test-console.mjs rest`.
- `test-employee.mjs`: the name reserved from the creator, the employee kept with the wallet. Needs `fork.sh`; restart `serve.mjs` before and after.
- `test-worker.mjs`: `/employee` in `website/_worker.js`. Needs `fork.sh`, not `serve.mjs`.
- `test-start.mjs [lobby|mine|landing] [fast]`: how long until the game shows. No chain needed.
- `shots-phone.mjs`: the phone console in `shots/`. Needs `fork.sh`.
- `test-pension.mjs [desktop|phone|return|farm]`: the Pension Office's savings book: stake, claim, withdraw, and back from the wallet app. Needs `fork.sh`. The practice wallet gets 50,000 pretend CAPS from it.
- `shots-pension.mjs [room|book]`: the Pension Office in `shots/`. Needs `fork.sh`.
- `test-farm.mjs [desktop|phone|return|kinds]`: Hydroponics' mixing tank: zap in with ETH, USDG and ETH + CAPS, claim, withdraw, stake LP, and back from the wallet app. Needs `fork.sh`.
- `shots-farm.mjs [room|tank]`: Hydroponics in `shots/`. Needs `fork.sh`.
- `warm-vault.mjs`: fills a new copy with what the treasury desk reads. Run it once, by itself, before the two below: it takes a few minutes.
- `test-vault.mjs [desktop|phone|return|kinds]`: the Vault's treasury desk: holdings, maintenance, filling an auction, and back from the wallet app. Needs `fork.sh`.
- `shots-vault.mjs [room|desk]`: the Vault in `shots/`. Needs `fork.sh`.
- `test-bonds.mjs [desktop|phone|closed|classic|return|kinds]`: the Reactor Room's controls: bond in USDG and with NNE, redeem, claim, the desk shut, `/bonds` on the classic page, and back from the wallet app. Needs `fork.sh`. It opens bonds on the copy itself (`bonds-open.mjs`) and undoes it.
- `shots-bonds.mjs [room|controls|closed] [desk|phone|short]`: the Reactor Room in `shots/`. Needs `fork.sh`.
- `pension-paid.mjs`: prints `pensionRead` for `website/index.html` (USDG claimed so far). `test-paid.mjs`: that figure fills in, also when the public node refuses. Real chain, read only.
- `test-orders.mjs`: the Schedule tab reads only the orders it needs, and approves the right amount. Made-up scheduler, no `fork.sh` needed.
