# Hazard Pay (LP farm) fork harness

Tests the website's Hazard Pay panel (Employee Benefits, `#farm`) against LPFarm + LPZap on a local fork.

```sh
anvil --fork-url https://rpc.mainnet.chain.robinhood.com --port 8545 &
tools/farm-fork/setup.sh                          # deploys, funds the farm (15M CAPS, 500k/day) and the test wallet
python3 -m http.server 8000 -d website &
cd tools/farm-fork && npm i playwright && npx playwright install chromium
node run.mjs                                      # zap ETH, USDG, ETH + CAPS; stake LP; a day later claim, withdraw, exit
SHOT=/tmp/farm WIDTH=390 node run.mjs             # same on a phone width, with screenshots
```

The public RPC is not an archive node: restart anvil and run `setup.sh` again if it says "historical state is not available".
