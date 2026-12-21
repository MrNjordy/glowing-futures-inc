// Between Hardhat and Robinhood Chain: fills in the block fields Hardhat insists on, remembers what was read (the copy is
// of one fixed block, so an answer never changes; they are kept in state.json for the next start), and asks the public
// node gently: one at a time with a pause between, and a long wait when it says "too many requests".
const http = require('http'), https = require('https'), fs = require('fs'), agent = new https.Agent({ keepAlive: true, maxSockets: 1 });
const FILE = __dirname + '/state.json'; let saved = {}; try { saved = JSON.parse(fs.readFileSync(FILE)); } catch { /* first time */ }
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), kept = new Map(saved.kept || []); let dirty = false;
setInterval(() => { if (dirty) { dirty = false; fs.writeFileSync(FILE, JSON.stringify({ kept: [...kept] })); } }, 2000);
let busy = 0; const line = [];
const turn = () => new Promise((ok) => { const go = () => { busy++; ok(); }; busy < 1 ? go() : line.push(go); });
const done = () => setTimeout(() => { busy--; line.shift()?.(); }, 60);
const post = (b) => new Promise((ok, no) => { const q = https.request('https://rpc.mainnet.chain.robinhood.com', { method: 'POST', agent, headers: { 'content-type': 'application/json' } }, (r) => { let s = ''; r.on('data', (d) => (s += d)); r.on('end', () => ok({ s, after: Number(r.headers['retry-after']) || 0 })); }); q.setTimeout(8000, () => q.destroy(new Error('no answer'))); q.on('error', no); q.end(b); });
async function up(b) {
  await turn();
  try {
    for (let i = 0; ; i++) {
      const { s, after } = await post(b).catch((e) => ({ s: String(e), after: 0 })); let j; try { j = JSON.parse(s); } catch { j = { error: { code: 429, message: s.slice(0, 80) } }; }
      const all = Array.isArray(j) ? j : [j], slow = all.some((x) => x.error && (x.error.code === 429 || /too many/i.test(x.error.message)));
      if (!slow || i === 7) return j;
      await wait(after ? after * 1000 : 2000 * 2 ** Math.min(i, 3));
    }
  } finally { done(); }
}
http.createServer((q, r) => { let s = ''; q.on('data', (d) => (s += d)); q.on('end', async () => {
  try {
    const ask = JSON.parse(s), many = Array.isArray(ask), key = JSON.stringify((many ? ask : [ask]).map((x) => [x.method, x.params]));
    let j = kept.get(key);
    if (!j) {
      j = await up(s); if (!Array.isArray(j)) j = [j];
      for (const x of j) { const b = x.result; if (b && b.parentHash) { b.totalDifficulty ??= '0x0'; b.transactions = []; b.uncles ??= []; } if (x.error) console.error(s.slice(0, 160), JSON.stringify(x.error)); }
      if (many) j = ask.map((a) => j.find((x) => x.id === a.id) ?? j[0]);
      if (!j.some((x) => x.error)) { kept.set(key, j); dirty = true; }
    }
    const out = j.map((x, i) => ({ ...x, id: (many ? ask[i] : ask).id }));
    r.setHeader('content-type', 'application/json'); r.end(JSON.stringify(many ? out : out[0]));
  } catch (e) { console.error(String(e)); r.statusCode = 502; r.end(); }
}); }).listen(8546, '127.0.0.1');
