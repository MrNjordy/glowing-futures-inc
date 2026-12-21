// Gives the practice wallet (Hardhat's third test account) pretend money: USDG from Uniswap's pool, and it has ETH.
const rpc = async (method, params = []) => { const j = await (await fetch('http://127.0.0.1:8545', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) })).json(); if (j.error) throw new Error(method + ': ' + j.error.message); return j.result; };
const USER = '0x3c44cdddb6a900fa2b585dd299e03d12fa4293bc', USDG = '0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168', PM = '0x8366a39CC670B4001A1121B8F6A443A643e40951';
(async () => {
  await rpc('hardhat_mine'); await rpc('hardhat_impersonateAccount', [PM]); await rpc('hardhat_setBalance', [PM, '0x56bc75e2d63100000']);
  await rpc('eth_sendTransaction', [{ from: PM, to: USDG, data: '0xa9059cbb' + USER.slice(2).padStart(64, '0') + (1000000000n).toString(16).padStart(64, '0'), gas: '0x4c4b40' }]);
  console.log('Practice wallet has', Number(BigInt(await rpc('eth_call', [{ to: USDG, data: '0x70a08231' + USER.slice(2).padStart(64, '0') }, 'latest']))) / 1e6, 'pretend USDG');
})().catch((e) => { console.error(e.message); process.exit(1); });
