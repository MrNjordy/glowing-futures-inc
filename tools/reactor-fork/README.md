# Reactor fork harness

Tests the website's bonds panel (at /bonds) against the real contracts on a local fork.

```sh
anvil --fork-url https://rpc.mainnet.chain.robinhood.com --port 8545 &
tools/reactor-fork/setup.sh                       # deploys and funds, writes addrs.json
python3 -m http.server 8000 -d website &
cd tools/reactor-fork && npm i playwright && npx playwright install chromium
node run.mjs                                      # bond with USDG, bond with NNE + USDG, redeem
```

`cast rpc evm_snapshot` after setup and `evm_revert` to start again. The keeper's prices are posted once by `setup.sh`
(price age raised to a day on the fork); post again with `setPrices` from anvil account 1 if they go stale.

The public RPC is not an archive node: an anvil fork more than a few minutes old can fail with "historical state is
not available" when it touches an account it hasn't loaded yet. Restart anvil and run `setup.sh` again.
