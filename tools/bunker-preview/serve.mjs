// Serves website/ on this Mac the way Cloudflare does: the files, and the site's own _worker.js for /rpc, /prices, /fund.
//   node tools/bunker-preview/serve.mjs                the real chain, to look at and to try connecting a wallet
//   node tools/bunker-preview/serve.mjs --practice     the copy of the chain (fork.sh first) and a pretend wallet with pretend money
// PORT (8080) and HOST (0.0.0.0, so a phone on the same Wi-Fi can open it) can be set.
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), site = resolve(here, '../../website');
const practice = process.argv.includes('--practice'), port = Number(process.env.PORT || 8080), host = process.env.HOST || '0.0.0.0';
const PUBLIC = 'https://rpc.mainnet.chain.robinhood.com', COPY = 'http://127.0.0.1:8545';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4' };

const kept = new Map();
globalThis.caches = { default: { match: async (r) => kept.get(r.url)?.clone(), put: async (r, v) => { kept.set(r.url, v); } } };
const worker = (await import('data:text/javascript;base64,' + readFileSync(join(site, '_worker.js')).toString('base64'))).default;

const file = (path) => {
  let p = normalize(join(site, decodeURIComponent(path)));
  if (!p.startsWith(site) || p.endsWith('_worker.js')) return null;
  if (existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html');
  if (!existsSync(p) && existsSync(p + '.html')) p += '.html';
  return existsSync(p) ? p : null;
};
const ASSETS = { fetch: async (req) => {
  const p = file(new URL(req.url).pathname);
  if (!p) return new Response('Not found', { status: 404 });
  let body = readFileSync(p);
  if (practice && p === join(site, 'index.html')) body = String(body).replaceAll(`"${PUBLIC}"`, '"/rpc"').replace('assets/wallet/wallet.js', '/practice-wallet.js')
    .replace('<body', '<body data-practice').replace('</body>', '<div style="position:fixed;z-index:99;left:50%;bottom:0;transform:translateX(-50%);background:#c8432b;color:#fff;font:13px sans-serif;padding:2px 10px;pointer-events:none">PRACTICE · pretend money</div></body>');
  return new Response(body, { headers: { 'content-type': TYPES[extname(p)] || 'application/octet-stream', 'cache-control': p.includes('/bunker/assets/') ? 'public, max-age=3600' : 'no-cache', etag: '"' + createHash('sha1').update(body).digest('hex') + '"' } });
} };
// (The employees kept with wallets: in memory here, forgotten when this stops.)
const drawer = new Map(), EMPLOYEES = { get: async (k) => JSON.parse(drawer.get(k) ?? 'null'), put: async (k, v) => { drawer.set(k, v); } };
const env = { ASSETS, EMPLOYEES, RPC_URL: PUBLIC }, ctx = { waitUntil() {} };

// The practice /rpc: everything goes to the copy, except log searches and blocks from before the copy was made. Those are history, the
// same on both, and too heavy for it; they are read from the real chain, as the live site does.
let made = null;
const askCopy = async (body) => (await fetch(COPY, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(45000) })).json();
const HIST = join(here, 'state-logs.json'); let logs = {}; try { logs = JSON.parse(readFileSync(HIST)); } catch { /* first time */ }
// One at a time, and kept: the public node says "too many requests" soon enough. The mine and the jackpot go first.
const FIRST = /01afa96afccde2039073039b00a9631b74ae7465|fa7ecd27051281fcef2b7f39be9af8d3075222e8/i, line = []; let busy = false;
async function next() {
  if (busy || !line.length) return; busy = true;
  const at = Math.max(0, line.findIndex((x) => FIRST.test(x.key))), { key, body, ok } = line.splice(at, 1)[0], j = await askNode(body);
  if (j.result) { logs[key] = structuredClone(j.result); writeFileSync(HIST, JSON.stringify(logs)); }
  ok(j); setTimeout(() => { busy = false; next(); }, 150);
}
const askReal = (body) => { const key = JSON.stringify(body.params); return logs[key] ? { jsonrpc: '2.0', id: body.id, result: structuredClone(logs[key]) } : new Promise((ok) => { line.push({ key, body, ok }); next(); }); };
const askNode = async (body) => { for (let i = 0; i < 5; i++) { try { const j = await (await fetch(PUBLIC, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(8000) })).json(); if (!j.error) return j; } catch { /* again */ } await new Promise((k) => setTimeout(k, 2000 * 2 ** Math.min(i, 3))); } return { jsonrpc: '2.0', id: body.id, error: { code: 429, message: 'busy' } }; };
async function practiceRpc(text) {
  const ask = JSON.parse(text), many = Array.isArray(ask), all = many ? ask : [ask];
  made ??= (await askCopy({ jsonrpc: '2.0', id: 1, method: 'hardhat_metadata', params: [] })).result.forkedNetwork.forkBlockNumber;
  const hex = (n) => '0x' + n.toString(16), num = (v, d) => (/^0x/.test(v ?? '') ? Number(v) : d);
  const local = [], out = new Map();
  await Promise.all(all.map(async (a) => {
    const f = a.method === 'eth_getLogs' && !a.params[0].blockHash ? a.params[0] : null, from = f && num(f.fromBlock, f.fromBlock === 'earliest' ? 0 : Infinity), to = f && num(f.toBlock, Infinity);
    if (a.method === 'eth_getBlockByNumber' && num(a.params[0], Infinity) <= made) return void out.set(a.id, await askReal(a));
    if (!f || from > made) return local.push(a);
    const old = await askReal({ ...a, params: [{ ...f, toBlock: hex(Math.min(to, made)) }] });
    if (to > made && old.result) { const now = await askCopy({ ...a, params: [{ ...f, fromBlock: hex(made + 1), toBlock: 'latest' }] }); if (now.result) old.result.push(...now.result); }
    out.set(a.id, old);
  }).concat((async () => { await null; if (local.length) for (const j of await askCopy(local)) out.set(j.id, j); })()));
  const j = all.map((a) => out.get(a.id)); return new Response(JSON.stringify(many ? j : j[0]), { headers: { 'content-type': 'application/json' } });
}

// The real chain, without the site's private endpoint: two requests at a time, the mine's first, asked again if refused.
const wait = []; let going = 0;
function start() {
  while (going < 2 && wait.length) {
    const { go, ok } = wait.splice(Math.max(0, wait.findIndex((x) => FIRST.test(x.text))), 1)[0]; going++;
    (async () => { let r; for (let i = 0; i < 5; i++) { r = await go(); if (r.status !== 502) break; await new Promise((k) => setTimeout(k, 700 * (i + 1))); } ok(r); setTimeout(() => { going--; start(); }, 80); })();
  }
}
const gently = (text, go) => new Promise((ok) => { wait.push({ text, go, ok }); start(); });

createServer(async (q, r) => {
  const parts = []; for await (const d of q) parts.push(d);
  const url = `http://${q.headers.host}${q.url}`;
  let res;
  try {
    if (practice && q.url === '/rpc') res = await practiceRpc(String(Buffer.concat(parts)));
    else if (practice && q.url === '/practice-wallet.js') res = new Response(readFileSync(join(here, 'practice-wallet.js')), { headers: { 'content-type': 'text/javascript' } });
    else if (q.url === '/rpc') res = await gently(String(Buffer.concat(parts)), () => worker.fetch(new Request(url, { method: q.method, headers: q.headers, body: Buffer.concat(parts) }), env, ctx));
    else res = await worker.fetch(new Request(url, { method: q.method, headers: q.headers, body: parts.length ? Buffer.concat(parts) : undefined }), env, ctx);
  } catch (e) { res = new Response(String(e), { status: 502 }); }
  const h = Object.fromEntries(res.headers); delete h['content-encoding']; delete h['transfer-encoding']; delete h['content-length'];
  const body = Buffer.from(await res.arrayBuffer());
  // (Safari only plays a film or the radio in pieces.)
  const m = /^bytes=(\d+)-(\d*)$/.exec(q.headers.range || '');
  if (m && res.status === 200) { const a = +m[1], b = m[2] ? Math.min(+m[2], body.length - 1) : body.length - 1; r.writeHead(206, { ...h, 'accept-ranges': 'bytes', 'content-range': `bytes ${a}-${b}/${body.length}` }); return r.end(body.subarray(a, b + 1)); }
  if (h.etag && q.headers['if-none-match'] === h.etag) { r.writeHead(304, h); return r.end(); }   // kept by the browser, as on the real site
  // (Zipped like the real site, so a start measured here means something.)
  if (res.status === 200 && body.length > 1000 && /text|javascript|json|svg/.test(h['content-type'] || '') && /gzip/.test(q.headers['accept-encoding'] || '')) { r.writeHead(200, { ...h, 'content-encoding': 'gzip', vary: 'accept-encoding' }); return r.end(gzipSync(body, { level: 5 })); }
  r.writeHead(res.status, h); r.end(body);
}).listen(port, host, () => {
  const wifi = Object.values(networkInterfaces()).flat().filter((i) => i.family === 'IPv4' && !i.internal).map((i) => `http://${i.address}:${port}`);
  console.log(`${practice ? 'PRACTICE, pretend money' : 'The real chain'}\n  this Mac  http://localhost:${port}\n  a phone   ${host === '0.0.0.0' ? wifi.join('  or  ') : '(this Mac only)'}`);
});
