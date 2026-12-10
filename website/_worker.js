// Serves the site, a read-only RPC proxy at /rpc, the vault's stock prices at /prices and the fund's assets at /fund-tokens.
// The private RPC URL lives in the Cloudflare secret RPC_URL and never reaches the browser.
const ALLOWED = new Set([
  "eth_call", "eth_blockNumber", "eth_chainId", "eth_getLogs",
  // read-only calls the wallet library makes around a transaction (balances, gas, receipts)
  "eth_getBalance", "eth_getCode", "eth_getTransactionCount", "eth_estimateGas", "eth_gasPrice",
  "eth_maxPriorityFeePerGas", "eth_feeHistory", "eth_getBlockByNumber", "eth_getTransactionByHash", "eth_getTransactionReceipt",
]);
// eth_getLogs is limited to these events over a bounded block range: the Mine's Mined event (message board)
// and the Jackpot's JackpotWon event (last winner).
const LOG_FILTERS = [
  ["0x01afa96afccde2039073039b00a9631b74ae7465", "0x1370903d27242f38e218dd67602b91c750a7d6ad0fbd80f0e3a1e8eed7e9c6b6"],
  ["0xfa7ecd27051281fcef2b7f39be9af8d3075222e8", "0xf75adeadf04a8ca4130d3774f98bdb151c71b80eb8ee92a224bced1c538e9408"],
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

// The vault's holdings. Prices come from the Robinhood Chain explorer, fetched here so the browser never calls it directly.
const HOLDINGS = [
  "0x8B2f88497f15A18E9D4FFa1a8fFB8538399aE774",   // OKLO
  "0x329fcACEb9AD6F9580DD5F643fed0646900D043c",   // LMT
  "0x894E1EC2D74FFE5AEF8Dc8A9e84686acCB964F2A",   // PLTR
  "0xBEF75684C43c4ea7BD18Dd532a2244674Ee8b926",   // NNE
  "0xbbB6c29bCc3a1028A2B54310DF73F4F7A3bcB373",   // ANT
];
const EXPLORER_API = "https://robinhoodchain.blockscout.com/api/v2/tokens/";
const GECKO_API = "https://api.geckoterminal.com/api/v2/networks/robinhood/tokens/multi/";
const PRICE_TTL = 300;

async function prices(req, ctx) {
  const cache = caches.default, key = new Request(new URL("/prices", req.url).toString());
  const hit = await cache.match(key);
  if (hit) return hit;
  const out = {};
  await Promise.all(HOLDINGS.map(async a => {
    try {
      const r = await fetch(EXPLORER_API + a, { headers: { accept: "application/json", "user-agent": "glowingfutures.xyz price reader" } });
      const rate = r.ok ? Number((await r.json()).exchange_rate) : NaN;
      if (rate > 0) out[a.toLowerCase()] = rate;
    } catch { /* leave it out; the page shows the holding without a value */ }
  }));
  // GeckoTerminal for any the explorer has no price for (OKLO trades only in a small ETH pool)
  const missing = HOLDINGS.filter(a => !out[a.toLowerCase()]);
  if (missing.length) {
    try {
      const r = await fetch(GECKO_API + missing.join(","), { headers: { accept: "application/json", "user-agent": "glowingfutures.xyz price reader" } });
      const list = r.ok ? (await r.json()).data || [] : [];
      for (const tk of list) { const at = tk.attributes || {}; if (Number(at.price_usd) > 0 && at.address) out[at.address.toLowerCase()] = Number(at.price_usd); }
    } catch { /* the page falls back to the pools */ }
  }
  const res = new Response(JSON.stringify(out), { headers: { "content-type": "application/json", "cache-control": "public, max-age=" + PRICE_TTL } });
  if (Object.keys(out).length) ctx.waitUntil(cache.put(key, res.clone()));
  return res;
}

// /fund-tokens: every asset the fund buys, the way GlazeCorp lists them: from Resonance's strategy-added events.
// GlazeCorp's vault pays only the tokens a redeemer names, so the bonds page names all of these. The list up to SEED is
// written here; newer blocks are scanned and the result is cached, so a new strategy shows up within 10 minutes.
const RESONANCE = "0x2e501353e21fd7c11aa6bf07ab18f9d7d3c94a99";
const STRATEGY_ADDED = "0x0f6423cc4002349cf549d736d2f2d5eab68b792892082f67bb50a8d8c40b1dbe";   // asset in the data
const SEED = { block: 134371560, tokens: [
  "0xdf49f9b857e0f32cf0056cbe3c1c6177fe7f4288", "0x329fcaceb9ad6f9580dd5f643fed0646900d043c", "0x894e1ec2d74ffe5aef8dc8a9e84686accb964f2a",
  "0x8b2f88497f15a18e9d4ffa1a8ffb8538399ae774", "0xbef75684c43c4ea7bd18dd532a2244674ee8b926", "0xa8614a2307c7abb82db0ab5193391ded5beb6ef9",
  "0xbbb6c29bcc3a1028a2b54310df73f4f7a3bcb373",
] };
const TOKENS_TTL = 600, LOG_STEP = 400000;
async function chainCall(env, method, params) {
  for (const url of [env.RPC_URL, "https://rpc.mainnet.chain.robinhood.com"].filter(Boolean)) {
    try {
      const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) });
      const j = r.ok ? await r.json() : null;
      if (j && j.result !== undefined) return j.result;
    } catch { /* next endpoint */ }
  }
  throw new Error(method + " failed");
}
async function fundTokens(req, env, ctx) {
  const cache = caches.default, key = new Request(new URL("/fund-tokens-state", req.url).toString());
  const hit = await cache.match(key);
  let state = hit ? await hit.json() : { ...SEED, at: 0 };
  if (Date.now() / 1000 - state.at > TOKENS_TTL) {
    try {
      const latest = parseInt(await chainCall(env, "eth_blockNumber", []), 16);
      const found = new Set(state.tokens);
      for (let from = state.block + 1; from <= latest; from += LOG_STEP) {
        const to = Math.min(latest, from + LOG_STEP - 1);
        const logs = await chainCall(env, "eth_getLogs", [{ address: RESONANCE, topics: [STRATEGY_ADDED], fromBlock: "0x" + from.toString(16), toBlock: "0x" + to.toString(16) }]);
        logs.forEach(l => found.add("0x" + l.data.slice(-40).toLowerCase()));
        state = { block: to, tokens: [...found], at: 0 };
      }
      state.at = Math.floor(Date.now() / 1000);
      ctx.waitUntil(cache.put(key, new Response(JSON.stringify(state), { headers: { "cache-control": "public, max-age=2592000" } })));
    } catch { /* answer with what is known */ }
  }
  return new Response(JSON.stringify({ tokens: state.tokens, block: state.block }), { headers: { "content-type": "application/json", "cache-control": "public, max-age=60" } });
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

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (url.pathname === "/prices") return req.method === "GET" ? prices(req, ctx) : new Response("Method not allowed", { status: 405 });
    if (url.pathname === "/bonds" || url.pathname === "/bonds/") return bonds(req, env);
    if (url.pathname === "/fund-tokens") return req.method === "GET" ? fundTokens(req, env, ctx) : new Response("Method not allowed", { status: 405 });
    if (url.pathname !== "/rpc") return env.ASSETS.fetch(req);

    if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
    const origin = req.headers.get("origin");
    if (origin && new URL(origin).host !== url.host) return new Response("Forbidden", { status: 403 });
    if (!env.RPC_URL) return new Response("RPC not configured", { status: 503 });

    const text = await req.text();
    if (text.length > MAX_BODY) return new Response("Too large", { status: 413 });
    let body;
    try { body = JSON.parse(text); } catch { return new Response("Bad request", { status: 400 }); }
    const calls = Array.isArray(body) ? body : [body];
    if (!calls.length || calls.length > MAX_BATCH || !calls.every(okCall))
      return new Response("Method not allowed", { status: 400 });

    const up = await fetch(env.RPC_URL, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    return new Response(up.body, { status: up.status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
  }
};
