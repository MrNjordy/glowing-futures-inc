// Serves the site, a read-only RPC proxy at /rpc, the vault's stock prices at /prices and the fund's strategies at /fund.
// The private RPC URLs live in the Cloudflare secrets RPC_URL and RPC_URL_2 (backup) and never reach the browser.
const PUBLIC_RPC = "https://rpc.mainnet.chain.robinhood.com";   // for when neither answers, as when their allowance is used up
const ALLOWED = new Set([
  "eth_call", "eth_blockNumber", "eth_chainId", "eth_getLogs",
  // read-only calls the wallet library makes around a transaction (balances, gas, receipts)
  "eth_getBalance", "eth_getCode", "eth_getTransactionCount", "eth_estimateGas", "eth_gasPrice",
  "eth_maxPriorityFeePerGas", "eth_feeHistory", "eth_getBlockByNumber", "eth_getTransactionByHash", "eth_getTransactionReceipt",
]);
// eth_getLogs is limited to these events over a bounded block range: the Mine's Mined event (message board),
// the Jackpot's JackpotWon event (last winner) and the pension's RewardPaid event (USDG distributed).
const LOG_FILTERS = [
  ["0x01afa96afccde2039073039b00a9631b74ae7465", "0x1370903d27242f38e218dd67602b91c750a7d6ad0fbd80f0e3a1e8eed7e9c6b6"],
  ["0xfa7ecd27051281fcef2b7f39be9af8d3075222e8", "0xf75adeadf04a8ca4130d3774f98bdb151c71b80eb8ee92a224bced1c538e9408"],
  ["0xf9bf69282d7c1918bc41148d4fb37c2469b2fa1c", "0xe2403640ba68fed3a2f88b7557551d1993f84b99bb10ff833f0cf8db0c5e0486"],
];
const MAX_SPAN = 200000;
function okCall(c) {
  if (!c || !ALLOWED.has(c.method)) return false;
  if (c.method !== "eth_getLogs") return true;
  const f = Array.isArray(c.params) && c.params[0];
  if (!f || !Array.isArray(f.topics)) return false;
  const address = String(f.address).toLowerCase(), topic = String(f.topics[0]).toLowerCase();
  if (!LOG_FILTERS.some(([a, t]) => a && a === address && t === topic)) return false;
  if (!/^0x[0-9a-f]+$/i.test(f.fromBlock || "") || !/^0x[0-9a-f]+$/i.test(f.toBlock || "")) return false;
  const span = parseInt(f.toBlock, 16) - parseInt(f.fromBlock, 16);
  return span >= 0 && span < MAX_SPAN;
}
const MAX_BATCH = 20, MAX_BODY = 16384;
const json = j => new Response(JSON.stringify(j), { headers: { "content-type": "application/json", "cache-control": "no-store" } });

// The vault's holdings. Prices come from GeckoTerminal, then DexScreener, fetched here so the browser never calls them directly.
const HOLDINGS = [
  "0x8B2f88497f15A18E9D4FFa1a8fFB8538399aE774",   // OKLO
  "0x329fcACEb9AD6F9580DD5F643fed0646900D043c",   // LMT
  "0x894E1EC2D74FFE5AEF8Dc8A9e84686acCB964F2A",   // PLTR
  "0xBEF75684C43c4ea7BD18Dd532a2244674Ee8b926",   // NNE
  "0xbbB6c29bCc3a1028A2B54310DF73F4F7A3bcB373",   // ANT
];
const GECKO_API = "https://api.geckoterminal.com/api/v2/networks/robinhood/tokens/multi/";
const DEX_API = "https://api.dexscreener.com/tokens/v1/robinhood/";
const PRICE_TTL = 300;

async function prices(req, ctx) {
  const cache = caches.default, key = new Request(new URL("/prices", req.url).toString());
  const hit = await cache.match(key);
  if (hit) return hit;
  const out = {};
  const ask = async url => { const r = await fetch(url, { headers: { accept: "application/json", "user-agent": "glowingfutures.xyz price reader" } }); return r.ok ? r.json() : null; };
  try {
    for (const t of (await ask(GECKO_API + HOLDINGS.join(",")))?.data || []) { const at = t.attributes || {}; if (Number(at.price_usd) > 0 && at.address) out[at.address.toLowerCase()] = Number(at.price_usd); }
  } catch { /* the next source */ }
  // GeckoTerminal turns Cloudflare's shared addresses away at busy times: DexScreener for any it left out, from each one's deepest pool
  const missing = HOLDINGS.filter(a => !out[a.toLowerCase()]);
  if (missing.length) {
    try {
      const deep = {};
      for (const p of await ask(DEX_API + missing.join(",")) || []) {
        const a = String(p.baseToken?.address).toLowerCase(), usd = Number(p.priceUsd), liq = Number(p.liquidity?.usd) || 0;
        if (usd > 0 && missing.some(m => m.toLowerCase() === a) && !(deep[a] >= liq)) { deep[a] = liq; out[a] = usd; }
      }
    } catch { /* the page falls back to the pools */ }
  }
  const res = new Response(JSON.stringify(out), { headers: { "content-type": "application/json", "cache-control": "public, max-age=" + PRICE_TTL } });
  if (Object.keys(out).length) ctx.waitUntil(cache.put(key, res.clone()));
  return res;
}

// /fund: the fund's strategies the way GlazeCorp shows them, from Resonance's own events: each strategy's auction and
// asset (strategy added) and its weight (votes added minus votes removed; the sum matches Resonance's total votes).
// The bonds page names every asset on redeem (GlazeCorp's vault pays only the tokens named); the Vault readout shows
// the allocation. The state up to SEED is written in; newer blocks are scanned, cached for 10 minutes. Each request
// scans at most MAX_STEPS steps and saves its progress, so a data centre starting from SEED catches up over a few
// requests instead of hitting the subrequest limit; until it has, the answer says it is behind ("behind": true).
const RESONANCE = "0x2e501353e21fd7c11aa6bf07ab18f9d7d3c94a99";
const T_ADDED = "0x0f6423cc4002349cf549d736d2f2d5eab68b792892082f67bb50a8d8c40b1dbe";   // (auction, …) asset in the data
const T_VOTE = "0x9b86a7de5eff6a5f873fc168e80ac931167049106307adbd429d2de8892d16c5";    // (voter, auction) votes added
const T_UNVOTE = "0x143aa0dbc8c58983f11ffe4ea2692c7ffcbdf35275b0fc1304ba56f6f2caf3be";  // (voter, auction) votes removed
const SEED = { block: 139348166, strategies: {
  "0xfe44bcdc2391aa76d5d942b763c009269846f8fe": ["0xdf49f9b857e0f32cf0056cbe3c1c6177fe7f4288", "40000000000000000000000"],
  "0xdad0d89ba590a803670d76bb4ede31ea937a1dad": ["0x329fcaceb9ad6f9580dd5f643fed0646900d043c", "7500000000000000000000"],
  "0x9ce76bf30a61884de251c36d828329fef07c6a07": ["0x894e1ec2d74ffe5aef8dc8a9e84686accb964f2a", "7500000000000000000000"],
  "0x89074599e56de1708873a195b893fce2e071233a": ["0x8b2f88497f15a18e9d4ffa1a8ffb8538399ae774", "2500000000000000000000"],
  "0xf6095a4632b26ccfdc0e7c95ee48c62069f28725": ["0xbef75684c43c4ea7bd18dd532a2244674ee8b926", "10000000000000000000000"],
  "0x108b5bc057360bfba1dfa520a27c7f119fe7119f": ["0xa8614a2307c7abb82db0ab5193391ded5beb6ef9", "25000000000000000000000"],
  "0xbb5ede211a5d3a4c9da972f39137e478a934a534": ["0xbbb6c29bcc3a1028a2b54310df73f4f7a3bcb373", "7500000000000000000000"],
} };
const FUND_TTL = 600, LOG_STEP = 400000, MAX_STEPS = 10, BEHIND = 20000;   // ~36 min of blocks
async function chainCall(env, method, params) {
  for (const url of [env.RPC_URL, env.RPC_URL_2, PUBLIC_RPC].filter(Boolean)) {
    try {
      const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) });
      const j = r.ok ? await r.json() : null;
      if (j && j.result !== undefined) return j.result;
    } catch { /* next endpoint */ }
  }
  throw new Error(method + " failed");
}
async function fund(req, env, ctx) {
  const cache = caches.default, key = new Request(new URL("/fund-state-v2", req.url).toString());
  const hit = await cache.match(key);
  let state = hit ? await hit.json() : { ...SEED, at: 0, latest: 0 };
  if (Date.now() / 1000 - state.at > FUND_TTL || state.latest - state.block > BEHIND) {
    const strategies = { ...state.strategies };
    let block = state.block, latest = state.latest || 0;
    try {
      latest = parseInt(await chainCall(env, "eth_blockNumber", []), 16);
      const addr = topic => "0x" + topic.slice(-40).toLowerCase();
      for (let from = block + 1, steps = 0; from <= latest && steps < MAX_STEPS; from += LOG_STEP, steps++) {
        const to = Math.min(latest, from + LOG_STEP - 1), range = { address: RESONANCE, fromBlock: "0x" + from.toString(16), toBlock: "0x" + to.toString(16) };
        const [added, votes, unvotes] = await Promise.all([T_ADDED, T_VOTE, T_UNVOTE].map(t => chainCall(env, "eth_getLogs", [{ ...range, topics: [t] }])));
        added.forEach(l => { const a = addr(l.topics[1]); strategies[a] = ["0x" + l.data.slice(-40).toLowerCase(), strategies[a] ? strategies[a][1] : "0"]; });
        const move = (l, sign) => { const a = addr(l.topics[2]); if (!strategies[a]) strategies[a] = ["", "0"]; strategies[a][1] = (BigInt(strategies[a][1]) + sign * BigInt(l.data)).toString(); };
        votes.forEach(l => move(l, 1n)); unvotes.forEach(l => move(l, -1n));
        block = to;
      }
    } catch { /* keep what was scanned; the answer says how far it got */ }
    if (block > state.block || latest > (state.latest || 0)) {
      state = { block, latest, strategies, at: Math.floor(Date.now() / 1000) };
      ctx.waitUntil(cache.put(key, new Response(JSON.stringify(state), { headers: { "cache-control": "public, max-age=2592000" } })));
    }
  }
  const list = Object.entries(state.strategies).filter(([, [asset]]) => asset).map(([auction, [asset, votes]]) => ({ auction, asset, votes }));
  const behind = !state.latest || state.latest - state.block > BEHIND || Date.now() / 1000 - state.at > 3 * FUND_TTL;
  return new Response(JSON.stringify({ block: state.block, latest: state.latest || null, behind, strategies: list }), { headers: { "content-type": "application/json", "cache-control": "public, max-age=60" } });
}

// /bonds: the main page, where the Vault shows its Reactor tab before it opens to everyone. Linked from nowhere and
// kept out of search engines.
async function bonds(req, env) {
  const page = await env.ASSETS.fetch(new Request(new URL("/", req.url), req));
  const res = new Response(page.body, page);
  res.headers.set("x-robots-tag", "noindex, nofollow");
  res.headers.set("cache-control", "no-store");
  return res;
}

// /employee: the employee each wallet keeps (name, occupation, looks), so a player finds them again on any device. Kept in the
// Cloudflare KV namespace bound as EMPLOYEES, one per wallet, readable by anyone like the names on the terminal. Writing one takes
// the wallet's signature over exactly what is kept (employeeText, the same in bunker-entrance.js), and never an older save over a newer.
const LOOKS = { face: 3, skin: 6, hair: 8, colour: 8, eyes: 3, eyeColour: 4, brow: 3, nose: 3, age: 3, facial: 3, glasses: 4, hat: 5, build: 3, height: 3, outfit: 4, fabric: 8, trim: 5, boots: 4, walk: 4, idle: 3, mood: 3 };
const employeeText = (wallet, e) => ["Glowing Futures Inc. (glowingfutures.xyz)", "Keep my employee with this wallet. This is free and sends no transaction.", "",
  "Wallet: " + wallet, "Name: " + e.name, "Occupation: " + e.job, "Looks: " + Object.keys(LOOKS).map(k => e.traits[k]).join("-"), "Employee: " + e.id, "Saved: " + new Date(e.at).toISOString()].join("\n");
const plain = (s, max) => typeof s === "string" && s.length > 0 && s.length <= max && s === s.trim() && !/[\u0000-\u001f\u007f-\u009f\u2028\u2029\u202a-\u202e\u2066-\u2069]/.test(s);
function readEmployee(e) {
  if (!e || typeof e !== "object" || !plain(e.name, 30) || !plain(e.job, 32) || !/^[0-9a-f-]{36}$/.test(e.id) || !Number.isSafeInteger(e.at) || !e.traits) return null;
  const traits = {};
  for (const k in LOOKS) { const v = e.traits[k]; if (!Number.isInteger(v) || v < 0 || v >= LOOKS[k]) return null; traits[k] = v; }
  return { version: 1, id: e.id, name: e.name, job: e.job, traits, at: e.at };
}
// keccak-256 of bytes, as hex: what a wallet signs is the hash of the text
function keccak(bytes) {
  const M = (1n << 64n) - 1n, rot = (x, n) => n ? ((x << BigInt(n)) | (x >> BigInt(64 - n))) & M : x, s = Array(25).fill(0n), rate = 136;
  const p = new Uint8Array(Math.ceil((bytes.length + 1) / rate) * rate); p.set(bytes); p[bytes.length] ^= 1; p[p.length - 1] ^= 128;
  for (let at = 0; at < p.length; at += rate) {
    for (let i = 0; i < rate / 8; i++) { let w = 0n; for (let b = 7; b >= 0; b--) w = (w << 8n) | BigInt(p[at + i * 8 + b]); s[i] ^= w; }
    for (let round = 0, lfsr = 1; round < 24; round++) {
      const c = [0, 1, 2, 3, 4].map(x => s[x] ^ s[x + 5] ^ s[x + 10] ^ s[x + 15] ^ s[x + 20]);
      for (let i = 0; i < 25; i++) s[i] ^= c[(i + 4) % 5] ^ rot(c[(i + 1) % 5], 1);
      for (let t = 0, x = 1, y = 0, cur = s[1]; t < 24; t++) { const Y = (2 * x + 3 * y) % 5; x = y; y = Y; const k = x + 5 * y, was = s[k]; s[k] = rot(cur, ((t + 1) * (t + 2) / 2) % 64); cur = was; }
      for (let y = 0; y < 25; y += 5) { const r = s.slice(y, y + 5); for (let x = 0; x < 5; x++) s[y + x] = r[x] ^ (~r[(x + 1) % 5] & M & r[(x + 2) % 5]); }
      for (let j = 0; j < 7; j++) { if (lfsr & 1) s[0] ^= 1n << BigInt((1 << j) - 1); lfsr = (lfsr << 1) ^ (lfsr & 128 ? 0x171 : 0); }
    }
  }
  let out = ""; for (let i = 0; i < 4; i++) for (let b = 0; b < 8; b++) out += Number((s[i] >> BigInt(8 * b)) & 255n).toString(16).padStart(2, "0");
  return out;
}
// The address that made an ordinary wallet's signature, worked out here exactly as the chain's own ecrecover does it (secp256k1), so nobody
// has to be asked. Only public numbers go in. hash: 64 hex digits; v: 27 or 28; null when no key can have made it.
const P = 2n ** 256n - 2n ** 32n - 977n, N = 0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141n;
const G = [0x79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798n, 0x483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8n, 1n];
const mod = (a, m) => { const r = a % m; return r < 0n ? r + m : r; };
function inverse(a, m) { let [x, y, r, q] = [mod(a, m), m, 1n, 0n]; while (x > 1n) { const k = y / x; [y, x] = [x, y - k * x]; [q, r] = [r, q - k * r]; } return mod(r, m); }
function power(b, e, m) { let r = 1n; for (; e; e >>= 1n) { if (e & 1n) r = r * b % m; b = b * b % m; } return r; }
// Points as [x, y, z], the point itself being (x / z^2, y / z^3); null is the one at infinity
function twice(p) {
  if (!p) return null;
  const [x, y, z] = p, yy = y * y % P, d = 4n * x * yy % P, e = 3n * x * x % P, a = mod(e * e - 2n * d, P);
  return [a, mod(e * (d - a) - 8n * yy * yy, P), 2n * y * z % P];
}
function plus(p, q) {
  if (!p) return q; if (!q) return p;
  const [x1, y1, z1] = p, [x2, y2, z2] = q, a = z1 * z1 % P, b = z2 * z2 % P, u = x1 * b % P, h = mod(x2 * a - u, P), s = y1 * b * z2 % P, r = mod(y2 * a * z1 - s, P);
  if (!h) return r ? null : twice(p);
  const hh = h * h % P, hhh = hh * h % P, v = u * hh % P, x = mod(r * r - hhh - 2n * v, P);
  return [x, mod(r * (v - x) - s * hhh, P), h * z1 * z2 % P];
}
function signerOf(hash, v, r, s) {
  if ((v !== 27 && v !== 28) || r < 1n || r >= N || s < 1n || s >= N) return null;
  const c = (r * r * r + 7n) % P; let y = power(c, (P + 1n) / 4n, P); if (y * y % P !== c) return null;   // no point has this x
  if (Number(y & 1n) !== v - 27) y = P - y;
  const R = [r, y, 1n], both = plus(G, R), i = inverse(r, N), a = mod(-BigInt("0x" + hash) * i, N), b = s * i % N;   // the key is a * G + b * R
  let k = null; for (let n = 255n; n >= 0n; n--) { k = twice(k); const g = a >> n & 1n, t = b >> n & 1n; if (g || t) k = plus(k, g && t ? both : g ? G : R); }
  if (!k) return null;
  const z = inverse(k[2], P), zz = z * z % P, hex = (k[0] * zz % P).toString(16).padStart(64, "0") + (k[1] * zz * z % P).toString(16).padStart(64, "0");
  return "0x" + keccak(Uint8Array.from(hex.match(/../g), h => parseInt(h, 16))).slice(24);
}
/** true or false; null when it can't be said now. An ordinary wallet's signature gives its address back, and nobody is asked. Otherwise it may be
 * a smart wallet, whose contract says so on the chain: the private endpoints in order, then env.RPC_PUBLIC (which often turns servers away). */
async function signedBy(wallet, text, sig, env) {
  const body = new TextEncoder().encode(text), hash = keccak(new TextEncoder().encode("\x19Ethereum Signed Message:\n" + body.length + text));
  const word = v => v.toString(16).padStart(64, "0"), hex = sig.slice(2).toLowerCase();
  const call = async (to, data) => {
    for (const u of [env.RPC_URL, env.RPC_URL_2, env.RPC_PUBLIC].filter(Boolean)) {
      try {
        const r = await fetch(u, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_call", params: [{ to, data }, "latest"] }) });
        const j = await r.json();
        if (typeof j.result === "string") return j.result;
        if (j.error && (j.error.code === 3 || /revert/i.test(j.error.message || ""))) return "0x";
      } catch { /* next endpoint */ }
    }
    return null;
  };
  if (/^[0-9a-f]{130}$/.test(hex)) {
    let v = parseInt(hex.slice(128), 16); if (v < 27) v += 27;
    if (signerOf(hash, v, BigInt("0x" + hex.slice(0, 64)), BigInt("0x" + hex.slice(64, 128))) === wallet) return true;
  }
  const said = await call(wallet, "0x1626ba7e" + hash + word(64) + word(hex.length / 2) + hex.padEnd(Math.ceil(hex.length / 64) * 64, "0"));   // isValidSignature(bytes32,bytes)
  return said === null ? null : said.length >= 66 && said.slice(0, 10) === "0x1626ba7e";
}
async function employee(req, env) {
  const no = (status, error) => new Response(JSON.stringify({ error }), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
  if (!env.EMPLOYEES) return no(503, "Not set up");
  const url = new URL(req.url), ADDRESS = /^0x[0-9a-f]{40}$/;
  try {
    if (req.method === "GET") {
      const wallet = (url.searchParams.get("wallet") || "").toLowerCase();
      if (!ADDRESS.test(wallet)) return no(400, "Bad wallet");
      return json({ employee: await env.EMPLOYEES.get(wallet, "json"), now: Date.now() });
    }
    if (req.method !== "POST") return no(405, "Method not allowed");
    const origin = req.headers.get("origin");
    if (!origin || new URL(origin).host !== url.host) return no(403, "Forbidden");
    const text = await req.text(); if (text.length > MAX_BODY) return no(413, "Too large");
    let b; try { b = JSON.parse(text); } catch { return no(400, "Bad request"); }
    const wallet = String(b && b.wallet).toLowerCase(), e = readEmployee(b && b.employee);
    if (!ADDRESS.test(wallet) || !e || !/^0x([0-9a-f]{2}){64,6000}$/i.test(b.signature)) return no(400, "Bad request");
    if (e.at > Date.now() + 5 * 60e3 || e.at < Date.now() - 60 * 60e3) return no(400, "Signed too long ago");
    const newest = async () => { const k = await env.EMPLOYEES.get(wallet, "json"); return !k || k.at < e.at; };
    if (!await newest()) return no(409, "A newer save is kept");
    const ok = await signedBy(wallet, employeeText(wallet, e), b.signature, { ...env, RPC_PUBLIC: PUBLIC_RPC });
    if (ok === null) return no(502, "Could not check the signature");
    if (!ok) return no(401, "Not signed by this wallet");
    if (!await newest()) return no(409, "A newer save is kept");
    await env.EMPLOYEES.put(wallet, JSON.stringify(e));
    return json({ employee: e });
  } catch { return no(503, "Storage unavailable"); }
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (url.pathname === "/prices") return req.method === "GET" ? prices(req, ctx) : new Response("Method not allowed", { status: 405 });
    if (url.pathname === "/bonds" || url.pathname === "/bonds/") return bonds(req, env);
    if (url.pathname === "/fund") return req.method === "GET" ? fund(req, env, ctx) : new Response("Method not allowed", { status: 405 });
    if (url.pathname === "/employee") return employee(req, env);
    if (url.pathname !== "/rpc") return env.ASSETS.fetch(req);

    if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
    const origin = req.headers.get("origin");
    if (origin && new URL(origin).host !== url.host) return new Response("Forbidden", { status: 403 });
    const urls = [env.RPC_URL, env.RPC_URL_2].filter(Boolean);   // private endpoints in order; the browser falls back to the public one
    if (!urls.length) return new Response("RPC not configured", { status: 503 });

    const text = await req.text();
    if (text.length > MAX_BODY) return new Response("Too large", { status: 413 });
    let body;
    try { body = JSON.parse(text); } catch { return new Response("Bad request", { status: 400 }); }
    const calls = Array.isArray(body) ? body : [body];
    if (!calls.length || calls.length > MAX_BATCH || !calls.every(okCall))
      return new Response("Method not allowed", { status: 400 });

    // Next endpoint when one fails or is out of quota. Batches go up in parts of 3 (dRPC's free plan refuses larger ones), in parallel.
    const post = async (u, payload) => {
      try {
        const up = await fetch(u, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
        if (!up.ok) return null;
        const j = JSON.parse(await up.text());
        const items = Array.isArray(j) ? j : [j];
        if (items.some(x => x && x.error && x.result === undefined && [429, -32005].includes(x.error.code))) return null;
        return j;
      } catch { return null; }
    };
    for (const u of urls) {
      if (!Array.isArray(body)) { const j = await post(u, body); if (j) return json(j); continue; }
      const parts = [];
      for (let i = 0; i < body.length; i += 3) parts.push(body.slice(i, i + 3));
      const got = await Promise.all(parts.map(p => post(u, p)));
      if (got.every(Array.isArray)) return json(got.flat());
    }
    return new Response("Upstream RPC unavailable", { status: 502 });
  }
};
