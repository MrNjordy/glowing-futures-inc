// The Reactor Room and its controls, on a desktop, a phone and a short phone, into shots/: node shots-bonds.mjs [room|controls|closed] [desk|phone|short].
// Needs fork.sh and serve.mjs --practice (`room` only the last). Bonds are opened on the copy for it (bonds-open.mjs) and closed again.
import { DESK, PHONE, inRoom, launch, open } from './browser.mjs';
import { chainTime, giveBack, openBonds, rpc } from './bonds-open.mjs';
const [, , only, size1] = process.argv, b = await launch(), SHORT = { ...PHONE, viewport: { width: 375, height: 640 } };
const sizes = (l) => l.filter(([, n]) => !size1 || n === size1);
const until = (p, f, what, a = null) => p.waitForFunction(f, a, { timeout: 40000 }).catch(() => console.log(what, 'late'));
async function page(size, path) {
  const ctx = await b.newContext(size);
  await ctx.addInitScript(() => { const id = '11111111-1111-4111-8111-111111111111', t = 'face skin hair colour eyes eyeColour brow nose age facial glasses hat build height outfit fabric trim boots walk idle mood'.split(' ');
    localStorage.setItem('gfi.employee.save.v2', JSON.stringify({ version: 2, activeId: id, rows: [{ version: 1, id, name: 'Glowing Pete', job: 'Miner', traits: Object.fromEntries(t.map((k) => [k, 0])) }] })); });
  const p = await open(b, null, '?wallet=auto' + path, { ctx, noHistory: true }); await chainTime(p); await inRoom(p, 'reactor'); p.setDefaultTimeout(15000); await p.waitForTimeout(2500); return p;
}
const wallet = (p) => p.evaluate(() => { if (!window.GFWallet.address()) window.GFWallet.open(); });
if (!only || only === 'room') for (const [size, name] of sizes([[DESK, 'desk'], [PHONE, 'phone']])) {
  const p = await page(size, '#bunker/reactor');
  await p.evaluate(() => { document.getElementById('bk-frame').contentWindow.__bunker.place({ x: 12.9, y: 3.4 }, 'NW'); }); await p.waitForTimeout(1500);
  await p.screenshot({ path: `shots/${name}-bonds-room.png` }); await p.context().close();
}
if (!only || only === 'closed') for (const [size, name] of sizes([[DESK, 'desk'], [PHONE, 'phone']])) {
  const p = await page(size, '#bunker/reactor/bonds'), shot = (n) => p.screenshot({ path: `shots/${name}-bonds-${n}.png` });
  await until(p, () => /line/.test(document.getElementById('r-state').textContent), 'state'); await p.waitForTimeout(600); await shot('nowallet');
  await wallet(p); await until(p, () => /\d/.test(document.getElementById('r-b-avail').textContent), 'wallet'); await p.waitForTimeout(400); await shot('closed'); await p.context().close();
}
if (!only || only === 'controls') {
  const snap = await openBonds();
  for (const [size, name] of sizes([[DESK, 'desk'], [PHONE, 'phone'], [SHORT, 'short']])) {
    const inner = await rpc('evm_snapshot'), p = await page(size, '#bunker/reactor/bonds'), shot = (n) => p.screenshot({ path: `shots/${name}-bonds-${n}.png` }), tab = (t) => p.click('#r-tab-' + t);
    await wallet(p); await until(p, () => /\d/.test(document.getElementById('r-b-avail').textContent), 'wallet');
    await p.fill('#r-b-input', '20'); await until(p, () => !document.getElementById('r-b-go').disabled, name + ' bond'); await p.waitForTimeout(400); await shot('bond');
    await p.click('#r-b-go'); await until(p, () => /Bonded/.test(document.getElementById('r-status').textContent), name + ' bonded'); await p.waitForTimeout(800); await shot('bonded');
    await rpc('evm_increaseTime', [86400]); await openBonds(); await p.evaluate(() => window.dispatchEvent(new Event('reactor-shown'))); await p.waitForTimeout(1500);
    await tab('redeem'); await p.fill('#r-x-input', '20000'); await until(p, () => !document.getElementById('r-x-go').disabled, name + ' redeem'); await p.waitForTimeout(400); await shot('redeem');
    await tab('notes'); await until(p, () => !document.getElementById('r-n-go').disabled, name + ' notes'); await p.waitForTimeout(400); await shot('notes');
    await p.context().close(); await rpc('evm_revert', [inner]);
  }
  await giveBack(snap);
}
await b.close();
