// "Distributed to pensioners" fills in, on the classic page and in the savings book, also when the public node refuses.
// Read only, against the real chain: HOST=127.0.0.1 PORT=8092 node serve.mjs, then URL=http://127.0.0.1:8092/ node test-paid.mjs
import { DESK, PHONE, launch, open } from './browser.mjs';
const b = await launch(); let bad = 0;
await Promise.all([[DESK, 'desktop, classic page', '#pension', ''], [PHONE, 'phone, savings book', '#bunker/pension/pension', ''], [PHONE, 'phone, public node refuses', '#pension', 'all'], [DESK, 'desktop, refused once in the middle', '#pension', 'once']].map(async ([size, name, path, refuse]) => {
  const ctx = await b.newContext(size); let asked = 0, dropped = 0;
  await ctx.route((u) => u.hostname === 'rpc.mainnet.chain.robinhood.com' || u.pathname === '/rpc', (r) => {
    const body = r.request().postData() || '', pub = /robinhood\.com/.test(r.request().url()), logs = /e2403640ba68/.test(body); if (logs) asked++;
    if (pub && (refuse === 'all' || (refuse === 'once' && logs && !dropped))) { dropped++; return r.abort(); } return r.continue(); });
  const p = await open(b, null, path, { ctx }), t = Date.now();
  const ok = await p.waitForFunction(() => /^\$\d/.test(document.getElementById('p-paid').textContent), null, { timeout: 45000 }).then(() => true, () => false); if (!ok) bad++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}: ${await p.evaluate(() => document.getElementById('p-paid').textContent)} after ${((Date.now() - t) / 1000).toFixed(1)} s, ${asked} request${asked === 1 ? '' : 's'} for payments, ${dropped} refused`); await ctx.close();
}));
await b.close(); process.exit(bad ? 1 : 0);
