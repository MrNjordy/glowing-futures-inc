// Stands in for assets/wallet/wallet.js on the practice server: a pretend wallet on the copy of the chain. It asks before
// "signing", and stays connected across a reload, as a real one does. ?wallet=auto skips the question (for the tests).
// ?wallet=away is a phone's wallet app at its worst: the request leaves (window.asked) and the answer never comes back.
const USER = '0x3c44cdddb6a900fa2b585dd299e03d12fa4293bc', mode = new URLSearchParams(location.search).get('wallet'), auto = mode === 'auto';
const rpc = async (method, params) => { const j = await (await fetch('/rpc', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) })).json(); if (j.error) throw new Error(j.error.message); return j.result; };
let on = localStorage.getItem('practice-wallet') === 'on';
const say = () => window.dispatchEvent(new CustomEvent('wallet-change', { detail: { address: on ? USER : null, chainId: 4663 } }));
window.GFWallet = {
  open() { on = !on; localStorage.setItem('practice-wallet', on ? 'on' : 'off'); say(); },
  address: () => (on ? USER : null),
  async sign(text) {
    if (window.refuse || (!auto && mode !== 'away' && !confirm('PRACTICE WALLET\nSign this text? It is free.\n\n' + text))) throw Object.assign(new Error('User rejected the request.'), { code: 4001 });
    (window.signed ??= []).push(text); return rpc('personal_sign', ['0x' + Array.from(new TextEncoder().encode(text), (b) => b.toString(16).padStart(2, '0')).join(''), USER]);
  },
  async send({ to, data, value }) {
    if (window.refuseSend) throw Object.assign(new Error('User rejected the request.'), { code: 4001 });
    if (mode === 'away') { (window.asked ??= []).push({ from: USER, to, data, value: value ? '0x' + BigInt(value).toString(16) : undefined, gas: '0x4c4b40' }); return new Promise(() => {}); }
    if (!auto && !confirm('PRACTICE WALLET\nSign this with pretend money?')) throw Object.assign(new Error('User rejected the request.'), { code: 4001 });
    const hash = await rpc('eth_sendTransaction', [{ from: USER, to, data, value: value ? '0x' + BigInt(value).toString(16) : undefined, gas: '0x4c4b40' }]);
    for (let i = 0; i < 100; i++) { const rc = await rpc('eth_getTransactionReceipt', [hash]); if (rc) { if (rc.status !== '0x1') throw new Error('The transaction failed on-chain.'); return hash; } await new Promise((r) => setTimeout(r, 200)); }
    throw new Error('No receipt.');
  },
};
setTimeout(say, 300); window.dispatchEvent(new Event('wallet-ready'));
