#!/bin/bash
# Deploys ReactorVault + ReactorBonds on a local anvil fork of Robinhood Chain, set up as in the deploy plan (NNE only),
# and funds a test wallet (anvil account 2) with USDG, NNE and CAPS. Start anvil first:
#   anvil --fork-url https://rpc.mainnet.chain.robinhood.com --port 8545
set -e
export PATH=$HOME/.foundry/bin:$PATH
R=http://127.0.0.1:8545
K0=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80   # owner
OWNER=0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266
K1=0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d   # keeper
KEEPER=0x70997970C51812dc3A010C7d01b50e0d17dc79C8
USER=0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC
CAPS=0xA8614a2307c7Abb82Db0AB5193391deD5Beb6eF9; USDG=0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168
NNE=0xBEF75684C43c4ea7BD18Dd532a2244674Ee8b926; FUND=0xC1ef638D273dA79f3c2a51652eE0FE3b9F490FEe
POSM=0x58daec3116aae6D93017bAAea7749052E8a04fA7; ROUTER=0x204FAca1764B154221e35c0d20aBb3c525710498
PERMIT2=0x000000000022D473030F116dDEE9F6B43aC78BA3; WF=0x1197453c8b3e140852F8350C3AD3027e6360c15B
TL=0xBB394BC14408515be572F95feEE0C15651b865F4; PM=0x8366a39CC670B4001A1121B8F6A443A643e40951
HERE="$(cd "$(dirname "$0")" && pwd)"
cd "$HERE/../../contracts"
RV=$(forge create src/ReactorVault.sol:ReactorVault --rpc-url $R --private-key $K0 --broadcast --constructor-args $CAPS $USDG $FUND $POSM $PERMIT2 $WF $OWNER | awk '/Deployed to/{print $3}')
RB=$(forge create src/ReactorBonds.sol:ReactorBonds --rpc-url $R --private-key $K0 --broadcast --constructor-args $CAPS $USDG $POSM $ROUTER $PERMIT2 $RV $TL $OWNER $KEEPER | awk '/Deployed to/{print $3}')
[ -n "$RV" ] && [ -n "$RB" ] || { echo "deploy failed (restart anvil if it says historical state is not available)"; exit 1; }
imp() { cast rpc anvil_impersonateAccount $1 --rpc-url $R >/dev/null; cast rpc anvil_setBalance $1 0x56BC75E2D63100000 --rpc-url $R >/dev/null; }
s() { cast send --rpc-url $R "$@" >/dev/null; }
imp $WF; s --unlocked --from $WF $POSM "safeTransferFrom(address,address,uint256)" $WF $RV 4381907
s --private-key $K0 $RV "addPosition(uint256,uint256,address)" 0 4381907 $NNE
s --private-key $K0 $RV "setBonds(address)" $RB
s --private-key $K0 $RB "setReactor(uint256,address,bool)" 0 $NNE true
s --private-key $K0 $RB "setSplit(uint256)" 10000
s --private-key $K0 $RB "setManualCapacity(uint256,bool)" 600000000000000000000000 true
s --private-key $K0 $RB "setMaxPriceAge(uint64)" 86400
imp $PM
s --unlocked --from $PM $CAPS "transfer(address,uint256)" $RB 2000000000000000000000000
s --unlocked --from $PM $USDG "transfer(address,uint256)" $USER 1000000000
s --unlocked --from $PM $NNE "transfer(address,uint256)" $USER 20000000000000000000
s --unlocked --from $PM $CAPS "transfer(address,uint256)" $USER 5000000000000000000000000
NP=$(cast call $RB "poolPrice(uint256)(uint256)" 0 --rpc-url $R | awk '{print $1}')
s --private-key $K1 $RB "setPrices(uint256,uint256,uint256,uint256,uint256)" 31100000000000 $NP 43870000 2940000000 34000000
echo "RV=$RV RB=$RB NNE_PRICE=$NP"
echo "{\"vault\":\"$RV\",\"bonds\":\"$RB\"}" > "$HERE/addrs.json"
