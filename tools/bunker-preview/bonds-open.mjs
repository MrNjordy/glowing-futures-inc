// Opens the bond desk on the copy of the chain, as its owner and its keeper would: CAPS for it to give, prices, today's amount and
// a discount that stays clear of the backing. Only on 127.0.0.1:8545. `giveBack(snap)` undoes it all.
export const rpc = async (method, params = []) => { const j = await (await fetch('http://127.0.0.1:8545', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }), signal: AbortSignal.timeout(60000) })).json(); if (j.error) throw Error(method + ': ' + j.error.message); return j.result; };
export const USER = '0x3c44cdddb6a900fa2b585dd299e03d12fa4293bc', USDG = '0x5fc5360d0400a0fd4f2af552add042d716f1d168', CAPS = '0xa8614a2307c7abb82db0ab5193391ded5beb6ef9', FUND = '0xc1ef638d273da79f3c2a51652ee0fe3b9f490fee';
export const BONDS = '0x7195135225446b85d47c45f67467c0df1216867c', RVAULT = '0x789c84c2c4f0d0813f19f3c6cd971c0652d9749e';
export const word = (v) => BigInt(v).toString(16).padStart(64, '0'), view = (to, data) => rpc('eth_call', [{ to, data }, 'latest']);
export const at = (hex, i = 0) => BigInt('0x' + (hex.slice(2 + i * 64, 66 + i * 64) || '0')), held = async (token, who) => at(await view(token, '0x70a08231' + word(who)));
export async function as(who, to, data) {
  await rpc('hardhat_impersonateAccount', [who]); await rpc('hardhat_setBalance', [who, '0x56bc75e2d63100000']);
  const r = await rpc('eth_getTransactionReceipt', [await rpc('eth_sendTransaction', [{ from: who, to, data, gas: '0x4c4b40' }])]); if (r.status !== '0x1') throw Error('refused: ' + data.slice(0, 10));
}
const SEL = { setPrices: '7bc6ec1a', setManualCapacity: '213170ce', setMaxPriceAge: 'b7bbba85', setBackingMargin: '6205ee74', setTerms: '6334f377', fundVaultValue: 'f8862897' };
const call = async (who, sel, ...a) => as(who, BONDS, '0x' + sel + a.map(word).join(''));
export async function openBonds() {
  const snap = await rpc('evm_snapshot'), owner = '0x' + (await view(BONDS, '0x8da5cb5b')).slice(26), keeper = '0x' + (await view(BONDS, '0xaced1661')).slice(26);
  if (!at(await view(BONDS, '0xf4a7d2ad'))) { // the keeper never posted: pretend prices, near the real ones
    const nne = at(await view(BONDS, '0xd52e4f06' + word(0))); await call(keeper, SEL.setPrices, 3n * 10n ** 14n, nne, 60n * 10n ** 6n, 1000n * 10n ** 6n, 30n * 10n ** 6n);
  } else await call(keeper, SEL.setPrices, at(await view(BONDS, '0xc89231ee')), at(await view(BONDS, '0xaee98511' + word(0))), at(await view(BONDS, '0xaee98511' + word(1))), at(await view(BONDS, '0x' + SEL.fundVaultValue)), at(await view(BONDS, '0x721c317c')));
  await call(owner, SEL.setMaxPriceAge, 3600); await call(owner, SEL.setBackingMargin, 0);
  for (const d of [1500, 1000, 500, 200, 0]) { await call(owner, SEL.setTerms, d, 3 * 86400); if (at(await view(BONDS, '0xd7ccfb0b')) > at(await view(BONDS, '0x56147612'))) break; }
  const half = (await held(CAPS, FUND)) * 3n / 4n; await as(FUND, CAPS, '0xa9059cbb' + word(BONDS) + word(half)); await call(owner, SEL.setManualCapacity, half, 1);
  return snap;
}
export const giveBack = (snap) => rpc('evm_revert', [snap]);
/** `noHistory` (browser.mjs) also stops the page asking for the chain's own time, which these pages need once the clock is put forward. */
export const chainTime = (p) => p.context().route((u) => u.pathname === '/rpc', (r) => (/"eth_getBlockByNumber","params":\["latest",false\]/.test(r.request().postData() || '') ? r.continue() : r.fallback()));
