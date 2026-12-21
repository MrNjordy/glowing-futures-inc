// Hydroponics' mixing tank on the copy of the chain: zap in (ETH, USDG, ETH + CAPS), claim, withdraw, stake LP, and a phone's
// trip to the wallet app. Run fork.sh and serve.mjs --practice first. node test-farm.mjs [desktop|phone|return|kinds]
import { DESK, PHONE, PRACTICE, inRoom, launch, open } from './browser.mjs';
const USER = '0x3c44cdddb6a900fa2b585dd299e03d12fa4293bc', FARM = '0x76f7ee32d087ba5b1f26e4a48ba6978b4ee7113e', ZAP = '0x22059592c1ff854b2ee85babdc394a75b130abf8', CAPS = '0xa8614a2307c7abb82db0ab5193391ded5beb6ef9', PENSION = '0xf9bf69282d7c1918bc41148d4fb37c2469b2fa1c', PATH = '#bunker/hydroponics/farm';
const rpc = async (method, params = []) => { const j = await (await fetch('http://127.0.0.1:8545', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }), signal: AbortSignal.timeout(45000) })).json(); if (j.error) throw Error(j.error.message); return j.result; };
const pad = (v) => v.slice(2).padStart(64, '0'), num = async (to, data) => Number(BigInt(await rpc('eth_call', [{ to, data: data + pad(USER) }, 'latest']))) / 1e18;
const staked = () => num(FARM, '0x70a08231'), caps = () => num(CAPS, '0x70a08231'), earned = () => num(FARM, '0x008cc262');
let bad = 0;
const check = (name, ok, more = '') => { if (!ok) bad++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${more ? '  (' + more + ')' : ''}`); };
const text = (p, s) => p.evaluate((q) => document.querySelector(q)?.textContent.trim() ?? '', s);
const until = (p, f, a = null, ms = 30000) => p.waitForFunction(f, a, { timeout: ms }).then(() => true, () => false);
const said = (p, re) => until(p, (r) => new RegExp(r).test(document.getElementById('f-status').textContent), re);
const enabled = (p, id) => until(p, (i) => !document.getElementById(i).disabled, id);
const slip = async (p, re) => { await until(p, (r) => !document.getElementById('slip').hidden && new RegExp(r, 'i').test(document.getElementById('slip-t').textContent), re, 40000); return (await text(p, '#slip-from')) + ': ' + (await text(p, '#slip-t')); };
const b = await launch(); let snap = await rpc('evm_snapshot');
const only = process.argv[2];
const part = async (n, f) => { if (only && n !== only) return; await rpc('evm_revert', [snap]); snap = await rpc('evm_snapshot'); try { await f(); } catch (e) { check(n, false, String(e).slice(0, 300)); } };

/** The tank open, the wallet connected, its figures read. */
async function tank(size, wallet = 'auto') {
  const p = await open(b, size, `?wallet=${wallet}${PATH}`, { noHistory: true }); await inRoom(p, 'hydroponics');
  await p.evaluate(() => { if (!window.GFWallet.address()) window.GFWallet.open(); });
  if (!await until(p, () => /[1-9]/.test(document.getElementById('f-z-avail').textContent) && /\d/.test(document.getElementById('f-total').textContent), null, 45000)) check('the tank fills in', false, await text(p, '#f-z-avail'));
  await p.evaluate(() => { window.heard = []; document.getElementById('bk-frame').contentWindow.addEventListener('message', (e) => { if (e.data.type === 'happened') window.heard.push(e.data.what); }); });
  return p;
}
const heard = (p, what) => until(p, (w) => window.heard.includes(w), what, 5000);
/** Is all of it on the screen, with nothing scrolled? (On a short phone a message takes the company line's place.) */
const seen = (p, ids) => p.evaluate((l) => l.every((i) => { if (i === 'f-total' && innerHeight < 700 && document.getElementById('f-status').textContent) return true; const r = document.getElementById(i).getBoundingClientRect(); return r.height > 0 && r.top >= 0 && r.bottom <= innerHeight; }) && document.getElementById('fh').scrollTop === 0, ids);
const where = (p, id = 'f-z-go') => p.evaluate((i) => 'button ends at ' + Math.round(document.getElementById(i).getBoundingClientRect().bottom) + ' of ' + innerHeight + ', scrolled ' + document.getElementById('fh').scrollTop, id);

for (const [size, name] of [[DESK, 'desktop'], [PHONE, 'phone']]) await part(name, async () => {
  const p = await tank(size), press = (s) => (name === 'phone' ? p.tap(s) : p.click(s)), main = ['f-total', 'f-staked', 'f-claim', 'f-z-input', 'f-z-get', 'f-z-go'];
  const zap = async (kind, amount) => {
    await press('#f-pay-' + kind); await p.fill('#f-z-input', amount); const ok = await enabled(p, 'f-z-go'), label = await text(p, '#f-z-go'), had = await staked();
    const fits = [await seen(p, kind === 'pair' ? [...main, 'f-z-caps'] : main), await where(p)], quoted = parseFloat((await text(p, '#f-z-lp')).replace(/[^\d.]/g, ''));
    if (kind === 'eth') { await p.click('#f-slip button:first-child'); check(`${name}: slippage can be set`, (await p.getAttribute('#f-slip button:first-child', 'aria-pressed')) === 'true'); await p.click('#f-slip button:nth-child(2)'); await p.waitForTimeout(400); await enabled(p, 'f-z-go'); }
    await p.evaluate(() => { window.heard = []; }); await press('#f-z-go'); const done = await said(p, 'Clocked in'), got = await staked() - had;
    check(`${name}: zaps in with ${kind}, stakes what was quoted`, ok && done && Math.abs(got / quoted - 1) < 0.02, `${label}: quoted ${quoted}, staked ${got.toFixed(4)}`);
    check(`${name}: ${kind}: figures, amounts, result and button show without scrolling`, ...fits); check(`${name}: ${kind}: the room hears of it`, await heard(p, 'farm-zap'));
  };
  await zap('eth', '0.05'); if (name === 'phone') await p.setViewportSize({ width: 375, height: 640 }); await zap('usdg', '40'); await zap('pair', '0.002');
  check(`${name}: nothing sticks out sideways`, await p.evaluate(() => { const e = document.getElementById('fh'); return e.scrollWidth <= e.clientWidth && document.documentElement.scrollWidth <= innerWidth; }));
  await rpc('evm_increaseTime', [3600]); await rpc('hardhat_mine'); const due = await earned(), had = await caps(); await enabled(p, 'f-claim'); await press('#f-claim');
  check(`${name}: claims its CAPS`, await said(p, 'Hazard pay sent') && due > 0 && Math.abs((await caps() - had) / due - 1) < 0.02 && await heard(p, 'farm-claim'), `${due.toFixed(1)} due, ${(await caps() - had).toFixed(1)} paid`);
  await press('#f-tab-withdraw'); await p.fill('#f-w-input', '10'); const before = await staked(); check(`${name}: withdraw button shows without scrolling`, await seen(p, ['f-w-input', 'f-w-go']), await where(p, 'f-w-go')); await press('#f-w-go');
  check(`${name}: withdraws part`, await said(p, 'back in your wallet') && Math.abs(before - await staked() - 10) < 1e-6 && await heard(p, 'farm-withdraw'));
  await press('#f-tab-stake'); await p.fill('#f-s-input', '4'); await enabled(p, 'f-s-go'); check(`${name}: stake button shows without scrolling`, await seen(p, ['f-s-input', 'f-s-go'])); await press('#f-s-go');
  check(`${name}: stakes LP it holds, approval first`, await said(p, 'LP on the line') && Math.abs(before - await staked() - 6) < 1e-6 && await heard(p, 'farm-stake'));
  await press('#f-tab-withdraw'); await enabled(p, 'f-exit'); await press('#f-exit');
  check(`${name}: withdraws everything`, await said(p, 'Shift over') && (await staked()) === 0);
  check(`${name}: no note left behind`, await p.evaluate(() => localStorage.getItem('gf-asked-v1')) === null);
  await press('#fh [data-close]'); check(`${name}: closed, still in the room`, await p.isHidden('#fh') && /#bunker\/hydroponics$/.test(p.url()));
  await p.evaluate(() => { location.hash = '#bunker/hydroponics/farm'; }); await p.waitForTimeout(400); await p.evaluate(() => { location.hash = '#farm'; }); await p.waitForTimeout(500);
  check(`${name}: the classic page has its pieces back`, await p.evaluate(() => ['f-total', 'f-apr', 'f-connect', 'f-me', 'f-z-go', 'f-tag', 'f-status'].every((i) => document.getElementById(i).closest('#lpfarm'))) && await p.isVisible('#f-total'));
  await p.evaluate(() => { location.hash = '#pension'; }); await p.waitForTimeout(300); check(`${name}: and the pension's page is itself`, await p.isVisible('#p-total') && await p.isHidden('#lpfarm'));
  check(`${name}: no page errors`, !p.errors.length, p.errors.join(' | ').slice(0, 200)); await p.context().close();
});

// The wallet app in front: the page dropped, the zap signed there. One goes through, one fails on the chain (too little gas).
for (const fails of [false, true]) await part('return', async () => {
  const p = await tank(PHONE, 'away'); await p.fill('#f-z-input', '0.02'); await enabled(p, 'f-z-go'); await p.tap('#f-z-go');
  await until(p, () => window.asked?.length && JSON.parse(localStorage.getItem('gf-asked-v1') || '{}').block);
  const tx = await p.evaluate(() => window.asked[0]), kind = await p.evaluate(() => JSON.parse(localStorage.getItem('gf-asked-v1')).kind);
  await p.goto('about:blank'); await rpc('eth_sendTransaction', [fails ? { ...tx, gas: '0x1d4c0' } : tx]).catch(() => {}); await p.goto(PRACTICE + '?wallet=away' + PATH);
  const words = await slip(p, fails ? 'did not go through' : 'Clocked in');
  check(`return: a zap that ${fails ? 'fails' : 'goes through'} is told so`, kind === 'farm-zap' && (await staked() > 0) === !fails && (fails ? /Hydroponics: .*did not go through/ : /Hydroponics: Clocked in/).test(words), words);
  check('return: back at the tank, the screen open', await until(p, () => !document.getElementById('fh').hidden)); await p.context().close();
});

// The pension's calls and the farm's look the same: each is told by where it goes.
await part('kinds', async () => {
  const p = await tank(DESK, 'away'), of = (to, data) => p.evaluate(([to, data]) => { window.GFWallet.send({ to, data }); return JSON.parse(localStorage.getItem('gf-asked-v1')).kind; }, [to, data]);
  const got = []; for (const [to, data] of [[FARM, '0xa694fc3a'], [FARM, '0x3d18b912'], [FARM, '0x2e1a7d4d'], [FARM, '0xe9fad8ee'], [ZAP, '0x1cf2cc31'], [PENSION, '0x3d18b912'], ['0x0000000000000000000000000000000000000001', '0x3d18b912']]) got.push(await of(to, data));
  check('kinds: every request is told apart', got.join() === 'farm-stake,farm-claim,farm-withdraw,farm-withdraw,farm-zap,pension-claim,other', got.join()); await p.context().close();
});
await rpc('evm_revert', [snap]); await b.close(); console.log(bad ? `${bad} FAILED` : 'All passed'); process.exit(bad ? 1 : 0);
