#!/usr/bin/env bash
# Verifies the deployed contracts on Etherscan (robin.etherscan.io) through the Etherscan v2 API.
#
#   ETHERSCAN_API_KEY=<key> ./script/verify.sh        (run from contracts/)
set -euo pipefail
: "${ETHERSCAN_API_KEY:?set ETHERSCAN_API_KEY (etherscan.io account, API keys)}"

MINE=0x01AFa96Afccde2039073039B00A9631b74aE7465
CAPS=0xA8614a2307c7Abb82Db0AB5193391deD5Beb6eF9
USDG=0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168
OWNER=0xAB496a50D488B5b6A9591cfDec3C9daAa60298CE

SPLITTER=0xF0B86628962695C6cb2d8c4f01e711E3fef3A264
PENSION=0xf9Bf69282d7C1918bc41148d4fB37C2469b2fa1c
JACKPOT=0xFA7ecd27051281fcEF2b7f39be9Af8D3075222E8

verify() {
    local address="$1" contract="$2" args="$3"
    forge verify-contract "$address" "$contract" \
        --chain-id 4663 \
        --verifier etherscan \
        --verifier-url "https://api.etherscan.io/v2/api?chainid=4663" \
        --etherscan-api-key "$ETHERSCAN_API_KEY" \
        --compiler-version 0.8.28 \
        --num-of-optimizations 200 \
        --constructor-args "$(cast abi-encode "constructor(address,address,address)" $args)" \
        --watch
}

verify "$SPLITTER" src/FeeSplitter.sol:FeeSplitter "$MINE $USDG $OWNER"
verify "$PENSION" src/EmployeePension.sol:EmployeePension "$CAPS $USDG $SPLITTER"
verify "$JACKPOT" src/Jackpot.sol:Jackpot "$MINE $USDG $OWNER"

# Auction Filler: FILLER=<address> ./script/verify.sh
if [ -n "${FILLER:-}" ]; then
    forge verify-contract "$FILLER" src/AuctionFiller.sol:AuctionFiller \
        --chain-id 4663 \
        --verifier etherscan \
        --verifier-url "https://api.etherscan.io/v2/api?chainid=4663" \
        --etherscan-api-key "$ETHERSCAN_API_KEY" \
        --compiler-version 0.8.28 \
        --num-of-optimizations 200 \
        --constructor-args "$(cast abi-encode "constructor(address,address,address,address,uint256)" \
            $USDG 0xFc3268a6723C00F016C25648e1aB57db7F993f11 0x204FAca1764B154221e35c0d20aBb3c525710498 \
            0x000000000022D473030F116dDEE9F6B43aC78BA3 35)" \
        --watch
fi
