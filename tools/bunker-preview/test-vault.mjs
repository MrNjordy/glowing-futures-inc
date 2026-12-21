// The Vault's treasury desk on the copy of the chain: holdings, filling auctions (in USDG and in the asset), maintenance, and a
// phone's trip to the wallet app. Run fork.sh and serve.mjs --practice first. node test-vault.mjs [desktop|phone|return|kinds]
import { DESK, PHONE, PRACTICE, inRoom, launch, open } from './browser.mjs';
const USER = '0x3c44cdddb6a900fa2b585dd299e03d12fa4293bc', USDG = '0x5fc5360d0400a0fd4f2af552add042d716f1d168', CAPS = '0xa8614a2307c7abb82db0ab5193391ded5beb6ef9', FUND = '0xc1ef638d273da79f3c2a51652ee0fe3b9f490fee', PLTR = '0x894e1ec2d74ffe5aef8dc8a9e84686accb964f2a';
const FILLER = '0x973d0a1bf631988b3f950a7480900fc66b267f42', PERIPHERY = '0xfc3268a6723c00f016c25648e1ab57db7f993f11', OPERATIONS = '0x14a22eefd1c342a27da6a9104a4b90701de3e032', PATH = '#bunker/vault/vault';
const rpc = async (method, params = []) => { const j = await (await fetch('http://127.0.0.1:8545', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }), signal: AbortSignal.timeout(25000) })).json(); if (j.error) throw Error(j.error.message); return j.result; };
const pad = (v) => v.slice(2).padStart(64, '0'), held = async (token, who, dec = 18) => Number(BigInt(await rpc('eth_call', [{ to: token, data: '0x70a08231' + pad(who) }, 'latest']))) / 10 ** dec;
const usdg = () => held(USDG, USER, 6);
let bad = 0;
const check = (name, ok, more = '') => { if (!ok) bad++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${more ? '  (' + more + ')' : ''}`); return ok; };
const text = (p, s) => p.evaluate((q) => document.querySelector(q)?.textContent.trim() ?? '', s);
const until = (p, f, a = null, ms = 20000) => p.waitForFunction(f, a, { timeout: ms }).then(() => true, () => false);
const said = (p, id, re) => until(p, ([i, r]) => new RegExp(r).test(document.getElementById(i).textContent), [id, re]);
const slip = async (p, re) => { await until(p, (r) => !document.getElementById('slip').hidden && new RegExp(r, 'i').test(document.getElementById('slip-t').textContent), re, 35000); return (await text(p, '#slip-from')) + ': ' + (await text(p, '#slip-t')); };
// Something to maintain: a little time has gone by, and somebody returned 500 CAPS to the vault.
const b = await launch(), first = await rpc('evm_snapshot'); await rpc('eth_sendTransaction', [{ from: USER, to: CAPS, data: '0xa9059cbb' + pad(FUND) + (500n * 10n ** 18n).toString(16).padStart(64, '0') }]); await rpc('evm_increaseTime', [60]); await rpc('hardhat_mine'); let snap = await rpc('evm_snapshot');
const only = process.argv[2];
const part = async (n, f) => { if (only && n !== only) return; await rpc('evm_revert', [snap]); snap = await rpc('evm_snapshot'); try { await f(); } catch (e) { check(n, false, String(e).slice(0, 300)); } };
const heard = (p, what) => until(p, (w) => window.heard.includes(w), what, 5000);
/** Is all of it on the screen, with nothing scrolled? */
const seen = (p, box, ids) => p.evaluate(([bx, l]) => l.every((i) => { const r = document.getElementById(i).getBoundingClientRect(); return r.height > 0 && r.top >= 0 && r.bottom <= innerHeight; }) && document.getElementById(bx).scrollTop === 0, [box, ids]);
const where = (p, id) => p.evaluate((i) => 'button ends at ' + Math.round(document.getElementById(i).getBoundingClientRect().bottom) + ' of ' + innerHeight, id);
const wide = (p) => p.evaluate(() => ['vd', 'vd-body', 'fill-dlg'].every((i) => { const e = document.getElementById(i); return e.scrollWidth <= e.clientWidth; }) && document.documentElement.scrollWidth <= innerWidth);

/** The desk open, the wallet connected, its holdings read. */
async function desk(size, wallet = 'auto') {
  const p = await open(b, size, `?wallet=${wallet}${PATH}`, { noHistory: true }); await inRoom(p, 'vault'); p.setDefaultTimeout(9000);
  await p.evaluate(() => { if (!window.GFWallet.address()) window.GFWallet.open(); window.heard = []; document.getElementById('bk-frame').contentWindow.addEventListener('message', (e) => { if (e.data.type === 'happened') window.heard.push(e.data.what); }); });
  return p;
}
const tab = (p, t) => p.click(`.vd-keys [data-tab="${t}"]`);
/** The fill panel of one auction. `asset`: pay with the asset itself. */
async function fill(p, unit, asset) {
  await tab(p, 'auctions'); await until(p, () => document.querySelector('#a-list .a-row')); if (!asset) await until(p, (u) => [...document.querySelectorAll('#a-list li')].some((l) => l.querySelector('.a-name b').textContent === u && /USDG . buys/.test(l.textContent)), unit, 30000);
  await p.click(`#a-list li:has(.a-name b:text-is("${unit}")) button`);
  if (asset) await until(p, (u) => { const x = [...document.querySelectorAll('#fd-with button')].find((e) => e.firstChild.textContent === u); if (x) x.click(); return x?.getAttribute('aria-pressed') === 'true' || document.querySelector('#fd-with [aria-pressed="true"]')?.firstChild.textContent === u; }, unit);
  await until(p, () => /\d/.test(document.getElementById('fd-pay').textContent) && !document.getElementById('fd-go').disabled);
}

for (const [size, name] of [[DESK, 'desktop'], [PHONE, 'phone']]) await part(name, async () => {
  const p = await desk(size), press = (s) => (name === 'phone' ? p.tap(s) : p.click(s)), short = () => name === 'phone' && p.setViewportSize({ width: 375, height: 640 });
  check(`${name}: holdings: the vault's value and every asset`, await until(p, () => /\$\d/.test(document.getElementById('ro-value').textContent) && document.querySelectorAll('#holdings > div').length >= 7, null, 30000), await text(p, '#ro-value')); check(`${name}: no Reactor on the desk`, await p.isHidden('#v-tab-reactor') && !/reactor/i.test(await p.innerText('#vd')));
  // Maintenance: everything that is ready is done, and the CAPS the vault holds are burned.
  await tab(p, 'ops'); await until(p, () => !document.getElementById('o-go').disabled && /ready/.test(document.getElementById('o-summary').textContent)); check(`${name}: operations: the button shows without scrolling`, await seen(p, 'vd-body', ['o-list', 'o-summary', 'o-go']), await where(p, 'o-go'));
  if (name === 'phone') { await short(); check(`${name}: and on a short one`, await seen(p, 'vd-body', ['o-go']), await where(p, 'o-go')); await p.setViewportSize(PHONE.viewport); }
  const burn = await held(CAPS, FUND); await press('#o-go'); const ran = await said(p, 'o-status', 'Maintenance done'); check(`${name}: runs the maintenance`, ran && burn > 0 && (await held(CAPS, FUND)) < 1 && await heard(p, 'vault-run'), `${Math.round(burn)} CAPS burned. ${await text(p, '#o-status')}`);
  // Palantir's auction, filled in USDG.
  await fill(p, 'PLTR'); check(`${name}: fill panel: amounts, deal and button without scrolling`, await seen(p, 'fill-dlg', ['fd-title', 'fd-with', 'fd-pay', 'fd-get', 'fd-deal', 'fd-go']), await where(p, 'fd-go'));
  if (name === 'phone') { await short(); await p.waitForTimeout(300); check(`${name}: and on a short one`, await seen(p, 'fill-dlg', ['fd-pay', 'fd-get', 'fd-result', 'fd-go']), await where(p, 'fd-go')); }
  await p.click('#fd-slip button:nth-child(2)'); check(`${name}: slippage can be set`, (await p.getAttribute('#fd-slip button:nth-child(2)', 'aria-pressed')) === 'true'); check(`${name}: nothing sticks out sideways`, await wide(p));
  const num = async (s) => parseFloat((await text(p, s)).replace(/[^\d.]/g, '')), had = await usdg(), pays = await num('#fd-pay'), gets = await num('#fd-get'), stock = await held(PLTR, FUND); await p.evaluate(() => { window.heard = []; });
  await press('#fd-go'); const ok = await said(p, 'fd-status', 'Auction filled'), now = await usdg();
  check(`${name}: fills PLTR with USDG, for what was quoted`, ok && await held(PLTR, FUND) > stock && Math.abs(now - had - (gets - pays)) < 0.02 * pays + 0.5, `pays ${pays}, gets ${gets}, wallet ${(now - had).toFixed(2)}. ${await text(p, '#fd-status')}`); check(`${name}: the room hears of it`, await heard(p, 'vault-fill'));
  await p.click('#fill-dlg .howto-x'); check(`${name}: the desk is still there under it`, await p.isVisible('#vd') && await p.isHidden('#fill-dlg'));
  check(`${name}: no note left behind`, await p.evaluate(() => localStorage.getItem('gf-asked-v1')) === null);
  await fill(p, 'LMT'); await p.evaluate(() => { location.hash = '#bunker/vault'; }); await p.waitForTimeout(500); check(`${name}: left with the fill panel open, it closes too`, await p.isHidden('#vd') && await p.evaluate(() => !document.getElementById('fill-dlg').open));
  await p.evaluate(() => { location.hash = '#vault'; }); await p.waitForTimeout(500);
  check(`${name}: the classic page has its pieces back`, await p.evaluate(() => ['v-readout', 'v-auctions', 'v-ops', 'ro-tag', 'fill-dlg', 'o-go'].every((i) => document.getElementById(i).closest('#view-vault'))) && await p.isVisible('#v-auctions'));
  await p.click('#v-tab-reactor'); check(`${name}: with its Reactor`, await p.isVisible('#v-reactor')); await p.evaluate(() => { location.hash = '#bunker/vault/vault'; }); await p.waitForTimeout(600); check(`${name}: back at the desk, on the holdings`, await p.isVisible('#vd #ro-value') && await p.isHidden('#v-reactor'));
  check(`${name}: no page errors`, !p.errors.length, p.errors.join(' | ').slice(0, 200)); await p.context().close();
});

// The wallet app in front: the page dropped, the request signed there. A fill goes through once, and fails once on the chain (too little gas).
for (const [what, fails] of [['run', false], ['fill', false], ['fill', true], ['asset', false]]) await part('return', async () => {
  const p = await desk(PHONE, 'away');
  if (what === 'run') { await tab(p, 'ops'); await until(p, () => !document.getElementById('o-go').disabled && /ready/.test(document.getElementById('o-summary').textContent)); await p.tap('#o-go'); }
  else if (what === 'asset') {   // paid with Palantir shares, lent by the vault
    await rpc('hardhat_impersonateAccount', [FUND]); await rpc('hardhat_setBalance', [FUND, '0x56bc75e2d63100000']); await rpc('eth_sendTransaction', [{ from: FUND, to: PLTR, data: '0xa9059cbb' + pad(USER) + (10n ** 18n).toString(16).padStart(64, '0') }]);
    await rpc('eth_sendTransaction', [{ from: USER, to: PLTR, data: '0x095ea7b3' + pad(PERIPHERY) + 'f'.repeat(64) }]); await fill(p, 'PLTR', true); await p.tap('#fd-go');
  } else { await rpc('eth_sendTransaction', [{ from: USER, to: USDG, data: '0x095ea7b3' + pad(FILLER) + 'f'.repeat(64) }]); await fill(p, 'PLTR'); await p.tap('#fd-go'); }
  await until(p, () => window.asked?.length && JSON.parse(localStorage.getItem('gf-asked-v1') || '{}').block);
  const tx = await p.evaluate(() => window.asked[0]), kind = await p.evaluate(() => JSON.parse(localStorage.getItem('gf-asked-v1')).kind);
  await p.goto('about:blank'); await rpc('eth_sendTransaction', [fails ? { ...tx, gas: '0x15f90' } : { ...tx, gas: '0x7a1200' }]).catch(() => {}); await p.goto(PRACTICE + '?wallet=away' + PATH);
  const words = await slip(p, fails ? 'did not go through' : 'reached the chain|filled');
  check(`return: ${what} that ${fails ? 'fails' : 'goes through'} is told so`, kind === (what === 'run' ? 'vault-run' : 'vault-fill') && (fails ? /Treasury: .*did not go through/ : what === 'run' ? /Treasury: Your maintenance request reached the chain/ : /Treasury: Auction filled/).test(words), words);
  check('return: back at the desk, the screen open', await until(p, () => !document.getElementById('vd').hidden)); await p.context().close();
});

await part('kinds', async () => {
  const p = await desk(DESK, 'away'), of = (to, data) => p.evaluate(([to, data]) => { window.GFWallet.send({ to, data }); return JSON.parse(localStorage.getItem('gf-asked-v1')).kind; }, [to, data]);
  const got = []; for (const [to, data] of [[FILLER, '0xb4387ca9'], [PERIPHERY, '0x445837f3'], [OPERATIONS, '0xd0b775af'], [PERIPHERY, '0xd95878c9'], [USDG, '0x095ea7b3']]) got.push(await of(to, data));
  check('kinds: every request is told apart', got.join() === 'vault-fill,vault-fill,vault-run,take,approve', got.join()); await p.context().close();
});
await rpc('evm_revert', [first]); await b.close(); console.log(bad ? `${bad} FAILED` : 'All passed'); process.exit(bad ? 1 : 0);
