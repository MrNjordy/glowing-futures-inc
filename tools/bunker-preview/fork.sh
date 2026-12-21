#!/bin/bash
# A copy of Robinhood Chain on this Mac (port 8545), with a practice wallet holding pretend money. Ctrl-C ends it.
# Nothing sent here reaches the real chain. What it has read is kept, so the public node is asked less; but that node
# forgets old state after about an hour, so a copy older than 40 minutes is taken anew (or always, with --new). The first
# minute or two are slow: the node limits how much it is asked. After an hour, end this and serve.mjs and start both again.
# Uses the Hardhat 2 already in npm's cache; otherwise: npm i hardhat@2.14.1
set -e
cd "$(dirname "$0")"
if [ "$1" = --new ] || [ -z "$(find state-from -mmin -40 2>/dev/null)" ]; then rm -f state.json state-logs.json; touch state-from; fi
if [ ! -d node_modules/hardhat ]; then
  from=$(ls -d ~/.npm/_npx/*/node_modules/hardhat 2>/dev/null | head -1)
  [ -n "$from" ] || { echo "Hardhat is not here. Run: npm i --no-save hardhat@2.14.1 in $(pwd), then this again."; exit 1; }
  cp -R "$(dirname "$from")" node_modules
fi
[ -f node_modules/.patched ] || { node patch-evm.js && touch node_modules/.patched; }
node proxy.cjs & p=$!
HARDHAT_DISABLE_TELEMETRY_PROMPT=true node node_modules/hardhat/internal/cli/cli.js node --hostname 127.0.0.1 --port 8545 > /dev/null & h=$!
trap 'kill $p $h 2>/dev/null' EXIT
for i in $(seq 120); do curl -s -o /dev/null 127.0.0.1:8545 && break; sleep 0.5; done
node fund.cjs
echo "The copy is up. Now: node tools/bunker-preview/serve.mjs --practice"
wait $h
