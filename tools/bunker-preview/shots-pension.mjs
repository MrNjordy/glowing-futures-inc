// The Pension Office and its savings book, on a desktop and a phone, into shots/: node shots-pension.mjs [room|book].
// Needs fork.sh and serve.mjs --practice. It stakes some pretend CAPS, lets three days go by, and puts the copy back after.
import { DESK, PHONE, inRoom, launch, open } from './browser.mjs';
const rpc = async (method, params = []) => (await (await fetch('http://127.0.0.1:8545', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) })).json()).result;
const USER = '0x3c44cdddb6a900fa2b585dd299e03d12fa4293bc', PENSION = '0xf9bf69282d7c1918bc41148d4fb37c2469b2fa1c', word = (v) => BigInt(v).toString(16).padStart(64, '0'), DAYS = 3.2;
const only = process.argv[2], b = await launch(), snap = await rpc('evm_snapshot'), views = [[DESK, 'desk'], [PHONE, 'phone']];
const until = (p, f, what) => p.waitForFunction(f, null, { timeout: 25000 }).catch(() => console.log(what, 'late'));
async function page(size, path, ahead) {
  const ctx = await b.newContext(size);
  await ctx.addInitScript((ms) => { const now = Date.now.bind(Date); Date.now = () => now() + ms;
    const id = '11111111-1111-4111-8111-111111111111', t = 'face skin hair colour eyes eyeColour brow nose age facial glasses hat build height outfit fabric trim boots walk idle mood'.split(' ');
    localStorage.setItem('gfi.employee.save.v2', JSON.stringify({ version: 2, activeId: id, rows: [{ version: 1, id, name: 'Glowing Pete', job: 'Miner', traits: Object.fromEntries(t.map((k) => [k, 0])) }] })); }, ahead);
  const p = await open(b, null, '?wallet=auto' + path, { ctx }); await inRoom(p, 'pension'); await p.waitForTimeout(2500); return p;
}
if (!only || only === 'room') await Promise.all(views.map(async ([size, name]) => {
  const p = await page(size, '#bunker/pension', 0);
  await p.evaluate(() => { document.getElementById('bk-frame').contentWindow.__bunker.place({ x: 6.05, y: 4.1 }, 'NW'); }); await p.waitForTimeout(1500);
  await p.screenshot({ path: `shots/${name}-pension-room.png` });
  await p.evaluate(() => { location.hash = '#bunker/pension/pension'; }); await until(p, () => /\d/.test(document.getElementById('p-apr').textContent), name + ' APR'); await p.waitForTimeout(1200);
  await p.screenshot({ path: `shots/${name}-pension-nowallet.png` }); await p.context().close();
}));
if (!only || only === 'book') {
  const send = (to, data) => rpc('eth_sendTransaction', [{ from: USER, to, data, gas: '0x4c4b40' }]), much = word(24000n * 10n ** 18n);
  await send('0xA8614a2307c7Abb82Db0AB5193391deD5Beb6eF9', '0x095ea7b3' + word(PENSION) + much); await send(PENSION, '0xa694fc3a' + much);
  await rpc('evm_increaseTime', [DAYS * 86400]); await rpc('hardhat_mine');
  await Promise.all(views.map(async ([size, name]) => {
    const p = await page(size, '#bunker/pension/pension', DAYS * 864e5); await p.evaluate(() => window.GFWallet.open());
    await until(p, () => /DAY 3/.test(document.getElementById('p-mult').textContent) && /\d/.test(document.getElementById('p-apr').textContent), name + ' figures'); await until(p, () => /\d/.test(document.getElementById('p-paid').textContent), name + ' paid');
    await p.fill('#p-input', '10000'); await p.waitForTimeout(1200); await p.screenshot({ path: `shots/${name}-pension-book.png` }); await p.context().close();
  }));
}
await rpc('evm_revert', [snap]); await b.close();
