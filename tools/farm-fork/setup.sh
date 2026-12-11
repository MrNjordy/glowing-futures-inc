#!/bin/bash
# Deploys LPFarm + LPZap on a local anvil fork of Robinhood Chain, funds the farm with 15M CAPS at 500k/day, and funds a
# test wallet (anvil account 2) with USDG, CAPS and LP tokens (it has 10,000 ETH from anvil). Start anvil first:
#   anvil --fork-url https://rpc.mainnet.chain.robinhood.com --port 8545
set -e
export PATH=$HOME/.foundry/bin:$PATH
R=http://127.0.0.1:8545
K0=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80   # owner (stands in for the dev wallet)
OWNER=0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266
USER=0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC
CAPS=0xA8614a2307c7Abb82Db0AB5193391deD5Beb6eF9; USDG=0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168
LP=0xDF49f9B857E0f32Cf0056cBe3c1C6177fe7F4288; WETH=0x0Bd7D308f8E1639FAb988df18A8011f41EAcAD73
HOOK=0x07B80789253aE7a4c5BC3d56B84Ac9e639F92800; ROUTER=0x204FAca1764B154221e35c0d20aBb3c525710498
PERMIT2=0x000000000022D473030F116dDEE9F6B43aC78BA3; PM=0x8366a39CC670B4001A1121B8F6A443A643e40951
FUND=0xC1ef638D273dA79f3c2a51652eE0FE3b9F490FEe
HERE="$(cd "$(dirname "$0")" && pwd)"
cd "$HERE/../../contracts"
FARM=$(forge create src/LPFarm.sol:LPFarm --rpc-url $R --private-key $K0 --broadcast --constructor-args $LP $CAPS 500000000000000000000000 $OWNER | awk '/Deployed to/{print $3}')
ZAP=$(forge create src/LPZap.sol:LPZap --rpc-url $R --private-key $K0 --broadcast --constructor-args $FARM $HOOK $LP $WETH $CAPS $ROUTER $PERMIT2 | awk '/Deployed to/{print $3}')
[ -n "$FARM" ] && [ -n "$ZAP" ] || { echo "deploy failed (restart anvil if it says historical state is not available)"; exit 1; }
imp() { cast rpc anvil_impersonateAccount $1 --rpc-url $R >/dev/null; cast rpc anvil_setBalance $1 0x56BC75E2D63100000 --rpc-url $R >/dev/null; }
s() { cast send --rpc-url $R "$@" >/dev/null; }
imp $PM
s --unlocked --from $PM $CAPS "transfer(address,uint256)" $OWNER 15000000000000000000000000
s --unlocked --from $PM $CAPS "transfer(address,uint256)" $USER 5000000000000000000000000
s --unlocked --from $PM $USDG "transfer(address,uint256)" $USER 1000000000
imp $FUND
s --unlocked --from $FUND $LP "transfer(address,uint256)" $USER 20000000000000000000
s --private-key $K0 $CAPS "approve(address,uint256)" $FARM 15000000000000000000000000
s --private-key $K0 $FARM "fund(uint256)" 15000000000000000000000000
echo "FARM=$FARM ZAP=$ZAP"
echo "{\"farm\":\"$FARM\",\"zap\":\"$ZAP\"}" > "$HERE/addrs.json"
