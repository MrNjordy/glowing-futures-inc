// Fills a new copy of the chain with what the treasury desk reads (every pool that may quote an auction, the maintenance and a
// fill of Palantir's), so test-vault.mjs and shots-vault.mjs don't wait for it. Run it by itself, in the background, after fork.sh and
// serve.mjs --practice: it takes some minutes.
// The public node forgets a block within about ten minutes, so the fill and the maintenance come first and the other quotes last. What it does on the copy is undone.
import { request } from 'node:http';
import { DESK, inRoom, launch, open } from './browser.mjs';
const raw = (method, params = []) => new Promise((ok, no) => { const q = request({ host: '127.0.0.1', port: 8545, method: 'POST', headers: { 'content-type': 'application/json' } }, (r) => { let s = ''; r.on('data', (d) => (s += d)); r.on('end', () => ok(JSON.parse(s))); }); q.on('error', no); q.end(JSON.stringify({ jsonrpc: '2.0', id: 1, method, params })); });
const rpc = async (...a) => (await raw(...a)).result;
const snap = await rpc('evm_snapshot'), b = await launch(), ctx = await b.newContext(DESK), t = Date.now(), say = (w) => console.log(w, Math.round((Date.now() - t) / 1000) + ' s');
await ctx.addInitScript(() => { const every = window.setInterval; window.setInterval = (f, ms, ...a) => (ms >= 5000 ? 0 : every(f, ms, ...a)); }); // one reading, not a new one on top every half minute
// First only Palantir's quotes are let through, then all.
let all = false; await ctx.route((u) => u.pathname === '/rpc', async (r) => {
  const ask = JSON.parse(r.request().postData()), other = (c) => /^0x(33e885ed|8dc178ef)/.test(c.params?.[0]?.to || '') && !/894e1ec2d74ffe5aef8dc8a9e84686accb964f2a/i.test(c.params[0].data);
  if (/^\[.{0,60}"eth_get(Logs|BlockByNumber)"/.test(r.request().postData())) return r.abort();
  const one = async (c) => (!all && other(c) ? { jsonrpc: '2.0', id: c.id, error: { code: 3, message: 'later' } } : { ...await raw(c.method, c.params), id: c.id });   // straight to the copy: serve.mjs gives up after 30 s
  const got = []; for (const c of [ask].flat()) got.push(await one(c));
  return r.fulfill({ json: Array.isArray(ask) ? got : got[0] }).catch(() => {});
});
const p = await open(b, null, '?wallet=auto#bunker/vault/vault', { ctx }), until = (f) => p.waitForFunction(f, null, { timeout: 600000 }), key = (t) => p.click(`.vd-keys [data-tab="${t}"]`); await inRoom(p, 'vault');
await p.evaluate(() => { if (!window.GFWallet.address()) window.GFWallet.open(); });
await key('auctions'); await until(() => /USDG . buys/.test(document.getElementById('a-list').textContent)); say('Palantir quoted');
await p.click('#a-list li:has(.a-name b:text-is("PLTR")) button'); await until(() => !document.getElementById('fd-go').disabled); await p.click('#fd-go'); await until(() => /filled|[a-z]\.$/.test(document.getElementById('fd-status').textContent)); say(await p.textContent('#fd-status'));
await p.click('#fill-dlg .howto-x'); await key('ops'); await until(() => document.getElementById('o-summary').textContent); if (await p.isEnabled('#o-go')) { await p.click('#o-go'); await until(() => /done|[a-z]\.$/.test(document.getElementById('o-status').textContent)); } say('Maintenance run');
let out = 0, quiet = Date.now(); const less = (r) => { if (/rpc$/.test(r.url())) { out--; quiet = Date.now(); } }; p.on('request', (r) => { if (/rpc$/.test(r.url())) out++; }); p.on('requestfinished', less); p.on('requestfailed', less);
all = true; await key('auctions'); while (out > 0 || Date.now() - quiet < 3000) await new Promise((ok) => setTimeout(ok, 500)); say('Warm.');
await b.close(); await rpc('evm_revert', [snap]);
