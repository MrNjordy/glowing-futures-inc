// Fills the copy of the chain with every scheduled order, gently, so test-console.mjs rest passes first time: node warm.mjs, until it says N of N.
const rpc = async (data) => { try { const r = await fetch('http://127.0.0.1:8545', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_call', params: [{ to: '0xb87f713e9d17f86fe9f96e7f0f38c7b31b692fdf', data }, 'latest'] }), signal: AbortSignal.timeout(20000) }); return await r.json(); } catch (e) { return { error: { message: String(e) } }; } };
const end = Date.now() + 60000, n = Number(BigInt((await rpc('0x2453ffa8')).result ?? '0x0')); let ok = 0, last = ''; console.log('orders', n);
for (let i = 0; i < n && Date.now() < end; i++) { const j = await rpc('0xd09ef241' + i.toString(16).padStart(64, '0')); if (j.result) ok++; else last = i + ' ' + j.error?.message?.slice(0, 120); }
console.log('read', ok, 'of', n, last);
