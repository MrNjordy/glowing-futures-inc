// The Pension Office's savings book on the copy of the chain: stake, claim, withdraw, and a phone's trip to the wallet app.
// Run fork.sh and serve.mjs --practice first. node test-pension.mjs [desktop|phone|return|farm]
import { DESK, PHONE, PRACTICE, inRoom, launch, open } from './browser.mjs';
const USER = '0x3c44cdddb6a900fa2b585dd299e03d12fa4293bc', PENSION = '0xf9bf69282d7c1918bc41148d4fb37c2469b2fa1c', DAY = 86400, PATH = '#bunker/pension/pension';
const rpc = async (method, params = []) => { const j = await (await fetch('http://127.0.0.1:8545', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }), signal: AbortSignal.timeout(45000) })).json(); if (j.error) throw Error(j.error.message); return j.result; };
const pad = (v) => v.slice(2).padStart(64, '0');
const acct = async () => { const h = (await rpc('eth_call', [{ to: PENSION, data: '0x8086b8ba' + pad(USER) }, 'latest'])).slice(2), w = (i) => Number(BigInt('0x' + h.slice(i * 64, i * 64 + 64))); return { staked: w(0) / 1e18, mult: w(1) / 10, earned: w(4) / 1e6 }; };
const usdg = async () => Number(BigInt(await rpc('eth_call', [{ to: '0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168', data: '0x70a08231' + pad(USER) }, 'latest']))) / 1e6;
let bad = 0;
const check = (name, ok, more = '') => { if (!ok) bad++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${more ? '  (' + more + ')' : ''}`); };
const text = (p, s) => p.evaluate((q) => document.querySelector(q)?.textContent.trim() ?? '', s);
const until = (p, f, a = null, ms = 30000) => p.waitForFunction(f, a, { timeout: ms }).then(() => true, () => false);
const said = (p, re) => until(p, (r) => new RegExp(r).test(document.getElementById('p-status').textContent), re);
const slip = async (p, re) => { await until(p, (r) => !document.getElementById('slip').hidden && new RegExp(r, 'i').test(document.getElementById('slip-t').textContent), re, 40000); return (await text(p, '#slip-from')) + ': ' + (await text(p, '#slip-t')); };
const b = await launch(); let snap = await rpc('evm_snapshot');
const only = process.argv[2];
const part = async (n, f) => { if (only && !n.includes(only)) return; await rpc('evm_revert', [snap]); snap = await rpc('evm_snapshot'); try { await f(); } catch (e) { check(n, false, String(e).slice(0, 300)); } };

/** The book open, the wallet connected, its figures read. The page's clock can be put forward along with the chain's. */
async function book(size, wallet = 'auto') {
  const ctx = await b.newContext(size);
  await ctx.addInitScript(() => { const now = Date.now.bind(Date); Date.now = () => { try { return now() + (+localStorage.getItem('test-ahead') || 0); } catch { return now(); } }; });
  const p = await open(b, null, `?wallet=${wallet}${PATH}`, { ctx, noHistory: true }); await inRoom(p, 'pension');
  await p.evaluate(() => { if (!window.GFWallet.address()) window.GFWallet.open(); });
  if (!await until(p, () => /[1-9]/.test(document.getElementById('p-avail').textContent) && /\d/.test(document.getElementById('p-total').textContent), null, 45000)) check('the book fills in', false, await text(p, '#p-avail'));
  await p.evaluate(() => { window.heard = []; document.getElementById('bk-frame').contentWindow.addEventListener('message', (e) => { if (e.data.type === 'happened') window.heard.push(e.data.what); }); });
  return p;
}
const later = async (p, days) => { await rpc('evm_increaseTime', [days * DAY]); await rpc('hardhat_mine'); await p.evaluate((d) => { localStorage.setItem('test-ahead', d * 864e5); document.dispatchEvent(new Event('visibilitychange')); }, days); };
const heard = (p, what) => until(p, (w) => window.heard.includes(w), what, 5000);

for (const [size, name] of [[DESK, 'desktop'], [PHONE, 'phone']]) await part(name, async () => {
  const p = await book(size), press = (s) => (name === 'phone' ? p.tap(s) : p.click(s)), shot = (n) => p.screenshot({ path: `shots/${name === 'phone' ? 'phone' : 'desk'}-pension-${n}.png` });
  p.on('dialog', (d) => d.accept());
  await p.fill('#p-input', '20000'); await p.waitForTimeout(300);
  check(`${name}: figures, amount and button show without scrolling`, await p.evaluate(() => ['p-go', 'p-input', 'p-claim', 'p-total'].every((i) => { const r = document.getElementById(i).getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }) && document.getElementById('pb').scrollTop === 0), await p.evaluate(() => 'button ends at ' + Math.round(document.getElementById('p-go').getBoundingClientRect().bottom) + ' of ' + innerHeight));
  check(`${name}: nothing sticks out sideways`, await p.evaluate(() => { const e = document.getElementById('pb'); return e.scrollWidth <= e.clientWidth && document.documentElement.scrollWidth <= innerWidth; }));
  await shot('amount'); await press('#p-go');
  check(`${name}: stakes, approval first`, await said(p, 'Welcome to the pension') && Math.abs((await acct()).staked - 20000) < 1e-6, await text(p, '#p-status'));
  check(`${name}: the room hears of it`, await heard(p, 'pension-stake')); await p.waitForTimeout(1000); await shot('staked');
  await later(p, 8);
  check(`${name}: seniority after 8 days`, await until(p, () => /^2X . DAY 8/.test(document.getElementById('p-mult').textContent) && document.querySelector('#pb-ladder [aria-current]')?.dataset.x === '2'), await text(p, '#p-mult'));
  await until(p, () => !document.getElementById('p-claim').disabled); await p.waitForTimeout(4500); await shot('day8');
  const had = await usdg(), due = (await acct()).earned; await press('#p-claim');
  check(`${name}: claims its USDG, seniority kept`, await said(p, 'USDG sent') && due > 0 && Math.abs(await usdg() - had - due) < 0.05 && (await acct()).mult === 2, `$${due.toFixed(4)} due, $${(await usdg() - had).toFixed(4)} paid`);
  check(`${name}: the room hears of the claim`, await heard(p, 'pension-claim'));
  await press('#p-tab-withdraw'); await p.fill('#p-input', '5000'); await p.waitForTimeout(300); await shot('withdraw');
  check(`${name}: the seniority warning shows without scrolling`, await p.evaluate(() => { const h = document.getElementById('p-hint'), r = h.getBoundingClientRect(); return /resets/.test(h.textContent) && r.bottom <= innerHeight; })); await press('#p-go');
  check(`${name}: withdraws part`, await said(p, 'returned to your wallet') && Math.abs((await acct()).staked - 15000) < 1e-6, await text(p, '#p-status'));
  await until(p, () => !document.getElementById('p-exit').disabled); await press('#p-exit');
  check(`${name}: withdraws everything`, await said(p, 'Thank you for your service') && (await acct()).staked === 0);
  check(`${name}: no note left behind`, await p.evaluate(() => localStorage.getItem('gf-asked-v1')) === null);
  await press('#pb [data-close]'); check(`${name}: closed, still in the room`, await p.isHidden('#pb') && /#bunker\/pension$/.test(p.url()));
  await p.evaluate(() => { location.hash = '#pension'; }); await p.waitForTimeout(500);
  check(`${name}: the classic page has its pieces back`, await p.evaluate(() => ['p-total', 'p-paid', 'p-apr', 'p-connect', 'p-me', 'p-go', 'p-tag', 'p-status'].every((i) => document.getElementById(i).closest('#view-pension'))) && await p.isVisible('#p-go'));
  check(`${name}: no page errors`, !p.errors.length, p.errors.join(' | ').slice(0, 200)); await p.context().close();
});

// The wallet app in front: the page dropped, the request signed there. One goes through, one fails on the chain.
for (const fails of [false, true]) await part('return', async () => {
  const allow = (v) => rpc('eth_sendTransaction', [{ from: USER, to: '0xA8614a2307c7Abb82Db0AB5193391deD5Beb6eF9', data: '0x095ea7b3' + pad(PENSION) + v.toString(16).padStart(64, '0'), gas: '0x4c4b40' }]);
  await allow(1000n * 10n ** 18n);   // allowed beforehand, so the stake itself is what's asked
  const p = await book(PHONE, 'away'); await p.fill('#p-input', '1000'); await until(p, () => document.getElementById('p-go').textContent === 'Stake');
  if (fails) await allow(0n);
  await p.tap('#p-go'); await until(p, () => window.asked?.length && JSON.parse(localStorage.getItem('gf-asked-v1') || '{}').block);
  const tx = await p.evaluate(() => window.asked[0]), kind = await p.evaluate(() => JSON.parse(localStorage.getItem('gf-asked-v1')).kind);
  await p.goto('about:blank'); await rpc('eth_sendTransaction', [tx]).catch(() => {}); await p.goto(PRACTICE + '?wallet=away' + PATH);
  const words = await slip(p, fails ? 'did not go through' : 'savings book');
  check(`return: a stake that ${fails ? 'fails' : 'goes through'} is told so`, kind === 'pension-stake' && (fails ? /Pension Office: .*did not go through/ : /Pension Office: Welcome to the pension/).test(words), words);
  check('return: back at the counter, the book open', await until(p, () => !document.getElementById('pb').hidden)); await p.context().close();
});

// The farm's calls look the same: they must not be taken for the pension's.
await part('farm', async () => {
  const p = await book(DESK, 'away');
  await p.evaluate(() => { window.GFWallet.send({ to: '0x0000000000000000000000000000000000000001', data: '0x3d18b912' }); });
  check('farm: a claim elsewhere is not the pension\u2019s', await p.evaluate(() => JSON.parse(localStorage.getItem('gf-asked-v1')).kind) === 'other'); await p.context().close();
});
await rpc('evm_revert', [snap]); await b.close(); console.log(bad ? `${bad} FAILED` : 'All passed'); process.exit(bad ? 1 : 0);
