// The Vault and its treasury desk, on a desktop, a phone and a short phone, into shots/: node shots-vault.mjs [room|desk].
// Needs fork.sh and serve.mjs --practice. Nothing is sent.
import { DESK, PHONE, inRoom, launch, open } from './browser.mjs';
const only = process.argv[2], b = await launch(), SHORT = { ...PHONE, viewport: { width: 375, height: 640 } };
const until = (p, f, what, a = null) => p.waitForFunction(f, a, { timeout: 25000 }).catch(() => console.log(what, 'late'));
async function page(size, path) {
  const ctx = await b.newContext(size);
  await ctx.addInitScript(() => { const id = '11111111-1111-4111-8111-111111111111', t = 'face skin hair colour eyes eyeColour brow nose age facial glasses hat build height outfit fabric trim boots walk idle mood'.split(' ');
    localStorage.setItem('gfi.employee.save.v2', JSON.stringify({ version: 2, activeId: id, rows: [{ version: 1, id, name: 'Glowing Pete', job: 'Miner', traits: Object.fromEntries(t.map((k) => [k, 0])) }] })); });
  const p = await open(b, null, '?wallet=auto' + path, { ctx, noHistory: true }); await inRoom(p, 'vault'); p.setDefaultTimeout(9000); await p.waitForTimeout(2500); return p;
}
if (!only || only === 'room') for (const [size, name] of [[DESK, 'desk'], [PHONE, 'phone']]) {
  const p = await page(size, '#bunker/vault');
  await p.evaluate(() => { document.getElementById('bk-frame').contentWindow.__bunker.place({ x: 12.25, y: 4.95 }, 'NW'); }); await p.waitForTimeout(1500);
  await p.screenshot({ path: `shots/${name}-vault-room.png` }); await p.context().close();
}
if (!only || only === 'desk') for (const [size, name] of [[DESK, 'desk'], [PHONE, 'phone'], [SHORT, 'short']]) {
  const p = await page(size, '#bunker/vault/vault'), shot = (n) => p.screenshot({ path: `shots/${name}-vault-${n}.png` }), tab = (t) => p.click(`.vd-keys [data-tab="${t}"]`);
  await p.evaluate(() => { if (!window.GFWallet.address()) window.GFWallet.open(); });
  await until(p, () => /\d/.test(document.getElementById('ro-value').textContent) && !document.getElementById('alloc').hidden, name + ' holdings'); await p.waitForTimeout(1500); await shot('holdings');
  await tab('ops'); await until(p, () => document.getElementById('o-summary').textContent, name + ' ops'); await shot('ops');
  await tab('auctions'); await until(p, () => /USDG . buys/.test(document.getElementById('a-list').textContent), name + ' auctions'); await p.waitForTimeout(500); await shot('auctions');
  await p.locator('#a-list li:has-text("buys") button').first().click(); await until(p, () => /USDG/.test(document.getElementById('fd-pay').textContent), name + ' quote'); await p.waitForTimeout(500); await shot('fill');
  await p.context().close();
}
await b.close();
