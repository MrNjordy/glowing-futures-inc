// The console on a phone, in each state of its button: node shots-phone.mjs [prefix]
import { PHONE, inRoom, launch, open } from './browser.mjs';
const tag = process.argv[2] || 'v4', b = await launch(), ctx = await b.newContext(PHONE);
await ctx.addInitScript(() => { const id = '11111111-1111-4111-8111-111111111111', t = 'face skin hair colour eyes eyeColour brow nose age facial glasses hat build height outfit fabric trim boots walk idle mood'.split(' ');
  if (!localStorage.getItem('gfi.employee.save.v2')) localStorage.setItem('gfi.employee.save.v2', JSON.stringify({ version: 2, activeId: id, rows: [{ version: 1, id, name: 'Glowing Pete', job: 'Miner', traits: Object.fromEntries(t.map((k) => [k, 0])) }] })); });
const p = await open(b, null, '?wallet=away#bunker/mine/shift', { ctx, noHistory: true }), shot = (n) => p.screenshot({ path: `shots/${tag}-${n}.png` });
await inRoom(p, 'mine'); await p.waitForTimeout(1500); await shot('no-wallet');
await p.evaluate(() => window.GFWallet.open());
await p.waitForFunction(() => !document.getElementById('m-go').disabled && /\d/.test(document.getElementById('m-pay').textContent) && /\d/.test(document.getElementById('m-bal').textContent), null, { timeout: 40000 }).catch(() => console.log('figures late')); await p.waitForTimeout(1500); await shot('ready');
console.log(await p.evaluate(() => { const g = document.getElementById('mc-glass'), G = g.getBoundingClientRect(); return { screen: [Math.round(G.height), g.scrollHeight], fits: ['t-worker', 'm-pay', 'm-earn', 'mc-emp-name', 'mc-emp-put'].map((i) => [i, Math.round(G.bottom - document.getElementById(i).getBoundingClientRect().bottom)]) }; }));
await p.tap('.mc-go button'); await p.waitForFunction(() => window.asked?.length, null, { timeout: 12000 }).catch(() => {}); await p.waitForTimeout(1000); await shot('asking');
await b.close();
