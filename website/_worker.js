// Serves the site and a read-only RPC proxy at /rpc.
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

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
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
