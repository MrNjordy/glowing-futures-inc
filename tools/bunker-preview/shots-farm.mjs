// Hydroponics and its mixing tank, on a desktop, a phone and a short phone, into shots/: node shots-farm.mjs [room|tank].
// Needs fork.sh and serve.mjs --practice (room: no wallet is used). The copy is put back after.
import { DESK, PHONE, inRoom, launch, open } from './browser.mjs';
const rpc = async (method, params = []) => (await (await fetch('http://127.0.0.1:8545', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) })).json()).result;
const only = process.argv[2], b = await launch(), SHORT = { ...PHONE, viewport: { width: 375, height: 640 } }, views = [[DESK, 'desk'], [PHONE, 'phone']];
const until = (p, f, what, a = null) => p.waitForFunction(f, a, { timeout: 40000 }).catch(() => console.log(what, 'late'));
async function page(size, path) {
  const ctx = await b.newContext(size);
  await ctx.addInitScript(() => { const id = '11111111-1111-4111-8111-111111111111', t = 'face skin hair colour eyes eyeColour brow nose age facial glasses hat build height outfit fabric trim boots walk idle mood'.split(' ');
    localStorage.setItem('gfi.employee.save.v2', JSON.stringify({ version: 2, activeId: id, rows: [{ version: 1, id, name: 'Glowing Pete', job: 'Miner', traits: Object.fromEntries(t.map((k) => [k, 0])) }] })); });
  const p = await open(b, null, '?wallet=auto' + path, { ctx, noHistory: true }); await inRoom(p, 'hydroponics'); await p.waitForTimeout(2500); return p;
}
if (!only || only === 'room') for (const [size, name] of views) {
  const p = await page(size, '#bunker/hydroponics');
  await p.evaluate(() => { document.getElementById('bk-frame').contentWindow.__bunker.place({ x: 18.0, y: 6.05 }, 'NW'); }); await p.waitForTimeout(1500);
  await p.screenshot({ path: `shots/${name}-farm-room.png` });
  await p.evaluate(() => { location.hash = '#bunker/hydroponics/farm'; }); await until(p, () => /\d/.test(document.getElementById('f-apr').textContent), name + ' APR'); await p.waitForTimeout(1200);
  await p.screenshot({ path: `shots/${name}-farm-nowallet.png` }); await p.context().close();
}
if (!only || only === 'tank') { // about a minute
  const snap = await rpc('evm_snapshot'); let staked = false;
  for (const [size, name] of [...views, [SHORT, 'short']]) {
    const p = await page(size, '#bunker/hydroponics/farm'), quote = () => until(p, () => !document.getElementById('f-z-get').hidden && !document.getElementById('f-z-go').disabled, name + ' quote'), shot = (n) => p.screenshot({ path: `shots/${name}-farm-${n}.png` });
    await p.evaluate(() => { if (!window.GFWallet.address()) window.GFWallet.open(); }); await until(p, () => /\d/.test(document.getElementById('f-z-avail').textContent) && /\d/.test(document.getElementById('f-total').textContent), name + ' figures');
    if (!staked) { staked = true; await p.fill('#f-z-input', '0.2'); await quote(); await p.click('#f-z-go'); await until(p, () => /Clocked in/.test(document.getElementById('f-status').textContent), 'zap'); await p.waitForTimeout(2500); await rpc('evm_increaseTime', [7200]); await rpc('hardhat_mine'); await shot('done'); await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); }
    await until(p, () => /[1-9]/.test(document.getElementById('f-earned').textContent), name + ' pay');
    await p.fill('#f-z-input', '0.05'); await quote(); await p.waitForTimeout(700); await shot('tank');
    await p.click('#f-pay-pair'); await p.fill('#f-z-input', '0.002'); await quote(); await p.waitForTimeout(400); await shot('pair');
    await p.click('#f-tab-withdraw'); await p.waitForTimeout(300); await shot('withdraw'); await p.context().close();
  }
  await rpc('evm_revert', [snap]);
}
await b.close();
