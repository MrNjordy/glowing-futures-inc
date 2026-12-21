// The Reactor Room's controls on the copy of the chain: bond in USDG and with NNE, redeem, claim, the desk shut, /bonds on the classic
// page, and a phone's trip to the wallet app. Run fork.sh and serve.mjs --practice first. node test-bonds.mjs [desktop|phone|closed|classic|return|kinds]
import { DESK, PHONE, PRACTICE, inRoom, launch, open } from './browser.mjs';
import { BONDS, CAPS, FUND, RVAULT, USDG, USER, as, at, chainTime, giveBack, held, openBonds, rpc, word } from './bonds-open.mjs';
const PATH = '#bunker/reactor/bonds', NNE = '0x' + (await rpc('eth_call', [{ to: BONDS, data: '0x517f7099' + word(0) }, 'latest'])).slice(90, 130), SHORT = { width: 375, height: 640 };
let bad = 0; const check = (name, ok, more = '') => { if (!ok) bad++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${more ? '  (' + more + ')' : ''}`); return ok; };
const text = (p, s) => p.evaluate((q) => document.querySelector(q)?.textContent.trim() ?? '', s);
const until = (p, f, a = null, ms = 25000) => p.waitForFunction(f, a, { timeout: ms }).then(() => true, () => false);
const said = (p, re) => until(p, (r) => new RegExp(r).test(document.getElementById('r-status').textContent), re), live = (p, id) => until(p, (i) => !document.getElementById(i).disabled, id);
const heard = (p, what) => until(p, (w) => window.heard.includes(w), what, 5000), notes = async () => Number(at(await rpc('eth_call', [{ to: BONDS, data: '0xbd93644a' + word(USER) }, 'latest']), 1));
/** Is all of it on the screen, with nothing scrolled? */
const seen = (p, ids) => p.evaluate((l) => l.every((i) => { const r = document.getElementById(i).getBoundingClientRect(); return r.height > 0 && r.top >= 0 && r.bottom <= innerHeight; }) && document.getElementById('rc-body').scrollTop === 0, ids);
const where = (p, id) => p.evaluate((i) => 'button ends at ' + Math.round(document.getElementById(i).getBoundingClientRect().bottom) + ' of ' + innerHeight, id);
const wide = (p) => p.evaluate(() => ['rc', 'rc-body'].every((i) => { const e = document.getElementById(i); return e.scrollWidth <= e.clientWidth; }) && document.documentElement.scrollWidth <= innerWidth);
const b = await launch(), first = await rpc('evm_snapshot'), only = process.argv[2];
const part = async (n, f, shut) => { if (only && n !== only) return; const snap = shut ? await rpc('evm_snapshot') : await openBonds(); try { await f(); } catch (e) { check(n, false, String(e).slice(0, 300)); } await giveBack(snap); };
const listen = (p) => p.evaluate(() => { if (!window.GFWallet.address()) window.GFWallet.open(); window.heard = []; document.getElementById('bk-frame')?.contentWindow.addEventListener('message', (e) => { if (e.data.type === 'happened') window.heard.push(e.data.what); }); });
/** At the controls, the wallet connected and read. */
async function controls(size, wallet = 'auto') {
  const p = await open(b, size, `?wallet=${wallet}${PATH}`, { noHistory: true }); await chainTime(p); await inRoom(p, 'reactor'); p.setDefaultTimeout(9000); await listen(p);
  await until(p, () => /\d/.test(document.getElementById('r-b-avail').textContent)); return p;
}
const lend = (n) => as(FUND, NNE, '0xa9059cbb' + word(USER) + word(n));

for (const [size, name] of [[DESK, 'desktop'], [PHONE, 'phone']]) await part(name, async () => {
  const phone = name === 'phone', p = await controls(size), press = (s) => (phone ? p.tap(s) : p.click(s)), quiet = () => p.evaluate(() => { window.heard = []; });
  const fits = async (what, ids, go) => { check(`${name}: ${what}: amounts and button without scrolling`, await seen(p, ids), await where(p, go)); if (!phone) return; await p.setViewportSize(SHORT); await p.waitForTimeout(250); check(`${name}: ${what}: and on a short one`, await seen(p, ids), await where(p, go)); await p.setViewportSize(size.viewport); };
  check(`${name}: online, with its figures`, /Online/.test(await text(p, '#r-state')) && /\$0\.0/.test(await text(p, '#r-price')) && await p.getAttribute('#rc-lamp', 'data-on') === 'yes', `${await text(p, '#r-price')}, ${await text(p, '#r-left')} left`);
  // USDG
  await p.fill('#r-b-input', '20'); await live(p, 'r-b-go'); await fits('bond', ['r-pay-usdg', 'r-b-input', 'r-b-get', 'r-b-credit', 'r-b-go'], 'r-b-go'); check(`${name}: nothing sticks out sideways`, await wide(p));
  await p.click('#r-slip button:nth-child(3)'); check(`${name}: slippage can be set`, await p.getAttribute('#r-slip button:nth-child(3)', 'aria-pressed') === 'true'); await p.evaluate(() => { document.getElementById('rc-body').scrollTop = 0; }); await until(p, () => document.getElementById('r-b-go').disabled, null, 2000); await live(p, 'r-b-go');
  const had = await held(USDG, USER), n0 = await notes(); await press('#r-b-go'); const ok = await said(p, 'Bonded'), paid = Number(had - await held(USDG, USER)) / 1e6;
  check(`${name}: bonds USDG`, ok && await notes() === n0 + 1 && paid > 15 && paid <= 20, `paid ${paid.toFixed(2)}. ${await text(p, '#r-status')}`); check(`${name}: the room hears of it`, await heard(p, 'bonds-bond'));
  // NNE with USDG
  await lend(10n ** 18n); await p.evaluate(() => window.dispatchEvent(new Event('reactor-shown'))); await p.click('#r-pay-lp'); await until(p, () => /[1-9].* NNE/.test(document.getElementById('r-b-avail').textContent)); await p.fill('#r-b-input', '0.5'); await live(p, 'r-b-go'); await quiet();
  const nne = await held(NNE, USER); await press('#r-b-go'); check(`${name}: bonds NNE with USDG`, await said(p, 'Bonded') && await notes() === n0 + 2 && await held(NNE, USER) < nne && await heard(p, 'bonds-bond'), `${Number(nne - await held(NNE, USER)) / 1e18} NNE went in`);
  // Redeem
  await p.click('#r-tab-redeem'); await p.fill('#r-x-input', '20000'); await live(p, 'r-x-go'); await fits('redeem', ['r-x-input', 'r-x-total', 'r-x-vs', 'r-x-go'], 'r-x-go'); await quiet();
  const caps = await held(CAPS, USER), n1 = await held(NNE, USER); await press('#r-x-go'); check(`${name}: redeems 20,000 CAPS`, await said(p, 'decommissioned') && caps - await held(CAPS, USER) === 20000n * 10n ** 18n && await held(NNE, USER) > n1 && await heard(p, 'bonds-redeem'), await text(p, '#r-status'));
  // Claim, a day later
  await rpc('evm_increaseTime', [86400]); await openBonds(); await p.evaluate(() => window.dispatchEvent(new Event('reactor-shown'))); await p.click('#r-tab-notes'); await live(p, 'r-n-go'); await fits('notes', ['r-n-total', 'r-n-go'], 'r-n-go'); check(`${name}: both notes listed, a third released`, await p.locator('#r-n-list .o-row').count() === 2 && await until(p, () => /3[34]% released/.test(document.getElementById('r-n-list').textContent)), await text(p, '#r-n-list small'));
  const c1 = await held(CAPS, USER); await quiet(); await press('#r-n-go'); check(`${name}: claims it`, await said(p, 'CAPS claimed') && await held(CAPS, USER) > c1 && await heard(p, 'bonds-claim'), `${Math.round(Number(await held(CAPS, USER) - c1) / 1e18)} CAPS`);
  check(`${name}: no note left behind`, await p.evaluate(() => localStorage.getItem('gf-asked-v1')) === null);
  // From here to the Vault's desk and the classic page: each has its own back.
  const own = () => p.evaluate(() => ['r-tag', 'r-state', 'r-price', 'r-left', 'r-back', 'r-tvl', 'r-nne', 'r-vest', 'r-age', 'r-b-go', 'r-x-go', 'r-n-go', 'r-status'].every((i) => document.getElementById(i).closest('#v-reactor')) && [...document.querySelectorAll('#v-reactor .cell')].map((c) => c.querySelector('b').id).join());
  await p.evaluate(() => { location.hash = '#bunker/vault/vault'; }); await until(p, () => !document.getElementById('vd').hidden); check(`${name}: at the treasury desk, the reactor's pieces are home`, await own() === 'r-state,r-price,r-left,r-back,r-nne,r-tvl,r-vest,r-age' && await p.isVisible('#vd #ro-value') && await p.isHidden('#rc'), await own());
  await p.evaluate(() => { location.hash = '#bunker/reactor/bonds'; }); await until(p, () => !document.getElementById('rc').hidden); check(`${name}: and back at the controls`, await p.isVisible('#rc #r-n-go') && await p.evaluate(() => ['v-readout', 'v-auctions', 'v-ops'].every((i) => document.getElementById(i).closest('#view-vault'))));
  await p.evaluate(() => { location.hash = '#vault'; }); await p.waitForTimeout(400); await p.click('#v-tab-reactor'); check(`${name}: whole again on the classic page`, await p.isVisible('#v-reactor #r-n-go') && await own() !== false);
  check(`${name}: no page errors`, !p.errors.length, p.errors.join(' | ').slice(0, 200)); await p.context().close();
});

// As the bonds stand today: shut. Redeeming goes on.
await part('closed', async () => {
  const p = await controls(PHONE); check('closed: says so, and why', /Offline/.test(await text(p, '#r-state')) && !!(await text(p, '#r-why')) && /closed for now/.test(await text(p, '#r-b-hint')) && await p.isVisible('#r-b-hint') && await p.isDisabled('#r-b-go') && await p.getAttribute('#rc-lamp', 'data-on') === 'no', await text(p, '#r-b-hint'));
  await p.click('#r-tab-redeem'); await p.fill('#r-x-input', '1000'); await live(p, 'r-x-go'); await p.tap('#r-x-go'); check('closed: redeeming still works', await said(p, 'decommissioned'), await text(p, '#r-status')); await p.context().close();
}, true);

// /bonds: the classic page, its Reactor tab open, bonding as before.
await part('classic', async () => {
  const p = await open(b, DESK, 'bonds?wallet=auto', { noHistory: true }); p.setDefaultTimeout(9000); check('classic: /bonds opens the Reactor tab', await until(p, () => location.hash === '#vault' && !document.getElementById('v-reactor').hidden && /Online/.test(document.getElementById('r-state').textContent)));
  await p.evaluate(() => { if (!window.GFWallet.address()) window.GFWallet.open(); }); await p.fill('#r-b-input', '10'); await live(p, 'r-b-go'); const n = await notes(); await p.click('#r-b-go'); check('classic: and bonds', await said(p, 'Bonded') && await notes() === n + 1, await text(p, '#r-status'));
  check('classic: no page errors', !p.errors.length, p.errors.join(' | ').slice(0, 200)); await p.context().close();
});

// The wallet app in front: the page dropped, the request signed there. The last fails on the chain (too little gas).
for (const [what, fails] of [['bond', false], ['redeem', false], ['claim', false], ['bond', true]]) await part('return', async () => {
  await as(USER, USDG, '0x095ea7b3' + word(BONDS) + 'f'.repeat(64)); await as(USER, CAPS, '0x095ea7b3' + word(RVAULT) + 'f'.repeat(64));
  if (what === 'claim') { const q = await controls(DESK); await q.fill('#r-b-input', '10'); await live(q, 'r-b-go'); await q.click('#r-b-go'); await said(q, 'Bonded'); await q.context().close(); await rpc('evm_increaseTime', [7200]); await rpc('hardhat_mine'); }
  const p = await controls(PHONE, 'away'), go = { bond: 'r-b-go', redeem: 'r-x-go', claim: 'r-n-go' }[what];
  if (what === 'bond') await p.fill('#r-b-input', '10'); else { await p.click(what === 'claim' ? '#r-tab-notes' : '#r-tab-redeem'); if (what === 'redeem') await p.fill('#r-x-input', '5000'); }
  await live(p, go); await p.tap('#' + go); await until(p, () => window.asked?.length && JSON.parse(localStorage.getItem('gf-asked-v1') || '{}').block);
  const tx = await p.evaluate(() => window.asked[0]), kind = await p.evaluate(() => JSON.parse(localStorage.getItem('gf-asked-v1')).kind);
  await p.goto('about:blank'); await rpc('eth_sendTransaction', [{ ...tx, gas: fails ? '0x15f90' : '0x7a1200' }]).catch(() => {}); await p.goto(PRACTICE + '?wallet=away' + PATH);
  await until(p, (r) => !document.getElementById('slip').hidden && new RegExp(r).test(document.getElementById('slip-t').textContent), fails ? 'did not go through' : 'Bonded|decommissioned|released so far', 35000); const words = (await text(p, '#slip-from')) + ': ' + (await text(p, '#slip-t'));
  check(`return: a ${what} that ${fails ? 'fails' : 'goes through'} is told so`, kind === 'bonds-' + what && (fails ? /Reactor Room: .*did not go through/ : { bond: /Reactor Room: Bonded/, redeem: /Reactor Room: .*decommissioned/, claim: /Reactor Room: The CAPS released/ }[what]).test(words), words);
  check('return: back at the controls, the screen open', await until(p, () => !document.getElementById('rc').hidden)); await p.context().close();
});

await part('kinds', async () => {
  const p = await controls(DESK, 'away'), of = (to, data) => p.evaluate(([to, data]) => { window.GFWallet.send({ to, data }); return JSON.parse(localStorage.getItem('gf-asked-v1')).kind; }, [to, data]);
  const got = []; for (const [to, data] of [[BONDS, '0x6f197e7c'], [BONDS, '0xe7aa8897'], [BONDS, '0x4e71d92d'], [RVAULT, '0x1170637a'], [FUND, '0x1170637a'], [USDG, '0x095ea7b3']]) got.push(await of(to, data));
  check('kinds: every request is told apart', got.join() === 'bonds-bond,bonds-bond,bonds-claim,bonds-redeem,other,approve', got.join()); await p.context().close();
});
await rpc('evm_revert', [first]); await b.close(); console.log(bad ? `${bad} FAILED` : 'All passed'); process.exit(bad ? 1 : 0);
