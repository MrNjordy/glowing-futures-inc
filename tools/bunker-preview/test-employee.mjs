// The employee and the wallet: the name reserved from the creator, the employee kept with a free signature and brought back on
// another device. Needs fork.sh and serve.mjs --practice (restart serve.mjs first: it holds the employees kept). [one|two]
import { DESK, PHONE, game, inRoom, launch, open } from './browser.mjs';
let bad = 0; const check = (n, ok, more = '') => { if (!ok) bad++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${more ? '  (' + String(more).slice(0, 220) + ')' : ''}`); };
const b = await launch(), ADDR = '0x3c44cdddb6a900fa2b585dd299e03d12fa4293bc';
// From a clean start: no name on the chain (the employees kept are in serve.mjs's memory).
await fetch('http://127.0.0.1:8545', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_sendTransaction', params: [{ from: ADDR, to: '0x0cB8e2872974a8472C138a203F82e6A88A8FC70b', data: '0xc47f0027' + '20'.padStart(64, '0') + '0'.repeat(64), gas: '0x4c4b40' }] }) });
const creator = async (p) => { await p.waitForFunction(() => window.atCreatorNow = document.getElementById('bk-frame').contentWindow.document.getElementById('wallet'), null, { timeout: 15000 }).catch(() => {}); await p.waitForTimeout(700); return game(p); };
const line = (g, re, ms = 25000) => g.waitForFunction((r) => new RegExp(r).test(document.querySelector('#wallet span').textContent), re, { timeout: ms }).then(() => true, () => false);
const notice = (g, re, ms = 40000) => g.waitForFunction((r) => new RegExp(r).test(document.getElementById('notice').textContent), re, { timeout: ms }).then(() => true, () => false);
const T = (g, s) => g.evaluate((q) => document.querySelector(q).textContent, s);
const device = async (size, tag) => { const ctx = await b.newContext(size), p = await open(b, null, '?wallet=auto#bunker', { ctx, noHistory: true }); await inRoom(p, 'lobby'); p.tag = tag; return p; };
const toCreator = async (p) => { await game(p).click('a[href="creator.html"]'); return creator(p); };
const kept = (p) => p.evaluate((a) => fetch('/employee?wallet=' + a).then((r) => r.json()).then((j) => j.employee), ADDR);
const who = (p, name, ms = 15000) => p.waitForFunction((n) => { const w = document.getElementById('bk-frame').contentWindow, a = w.document?.querySelector('a[href="creator.html"]'); return a && a.textContent.includes(n); }, name, { timeout: ms }).then(() => true, () => false);
try {
  const p = await device(PHONE, 'phone'); let g = await toCreator(p);
  await g.fill('#name', 'Bad!Name'); check('a name the contract refuses is explained at once', /^Names take/.test(await T(g, '#wallet span'))); await g.click('#save'); check('and not saved', /^Names take/.test(await T(g, '#notice')));
  await g.fill('#name', 'A name that is far too long to fit'); check('the field stops at 20', (await g.inputValue('#name')).length === 20);
  await g.fill('#name', 'Practice Pete'); await g.click('#save'); check('without a wallet: saved here, and says the name is not reserved', /isn’t reserved yet/.test(await T(g, '#notice')) && /only saved on this browser/.test(await T(g, '#wallet span')), await T(g, '#notice')); await p.screenshot({ path: 'shots/phone-creator-nowallet.png', fullPage: true });
  await g.click('#connect'); check('connecting from the creator: the name is free', await line(g, 'is free'), await T(g, '#wallet span'));
  await g.evaluate(() => document.getElementById('wallet').scrollIntoView({ block: 'center' })); await p.screenshot({ path: 'shots/phone-creator-wallet.png' });
  await p.evaluate(() => { window.refuse = true; }); await g.click('#save'); check('signature refused: kept here, says why', await notice(g, 'Nothing was signed'), await T(g, '#notice')); check('and nothing is stored', await kept(p) === null);
  await p.evaluate(() => { window.refuse = false; window.refuseSend = true; }); await g.click('#save'); check('name transaction refused: says so', await notice(g, 'wallet cancelled it'), await T(g, '#notice')); check('the employee is kept all the same', (await kept(p))?.name === 'Practice Pete');
  await p.evaluate(() => { window.refuseSend = false; window.signed = []; }); await g.click('#save'); check('saved again: only the name is asked, and it is reserved', await notice(g, 'is on file') && await p.evaluate(() => window.signed.length) === 0, await T(g, '#notice')); check('the line says it is his', await line(g, 'reserved for you'));
  await g.click('#tabs button:has-text("Gear")'); await g.click('#fields button:has-text("Hard hat")'); await g.evaluate(() => document.getElementById('enter').click());
  await inRoom(p, 'lobby'); check('only the looks changed: one free signature, then into the bunker', await p.evaluate(() => window.signed.length) === 1 && (await kept(p)).traits.hat === 1); console.log('--- the text he signs\n' + await p.evaluate(() => window.signed[0]) + '\n---');
  check('phone: no page errors', !p.errors.length, p.errors.join(' | ')); await p.close();
  const q = await device(DESK, 'desktop'); await q.evaluate(() => { location.hash = '#bunker/mine/shift'; }); await inRoom(q, 'mine'); await q.evaluate(() => window.GFWallet.open());
  check('another device: connecting brings him back', await who(q, 'Practice Pete'), await q.textContent('#slip-t')); await inRoom(q, 'mine'); await q.waitForTimeout(1500);
  check('with the console still open, in the same room', await q.evaluate(() => location.hash === '#bunker/mine/shift' && !document.getElementById('mc').hidden)); check('and his name on it', await q.waitForFunction(() => document.getElementById('mc-emp-name').textContent === 'Practice Pete', null, { timeout: 5000 }).then(() => true, () => false)); await q.screenshot({ path: 'shots/desk-welcome-back.png' }); check('desktop: no page errors', !q.errors.length, q.errors.join(' | ')); await q.close();
  const r = await device(DESK, 'other'); g = await toCreator(r); await g.fill('#name', 'Somebody Else'); await g.click('#enter'); await inRoom(r, 'lobby'); await r.evaluate(() => window.GFWallet.open());
  const asked = await r.waitForSelector('#who-slip:not([hidden])', { timeout: 15000 }).then(() => true, () => false); check('a browser with somebody else: it asks', asked, await r.textContent('#who-t')); await r.waitForTimeout(500); await r.screenshot({ path: 'shots/desk-who.png' }); check('nothing changed before the answer', (await kept(r)).name === 'Practice Pete' && await who(r, 'Somebody Else', 500));
  await r.click('#who-kept'); check("choosing the wallet's brings him back", await who(r, 'Practice Pete')); check('the other one is still in the list', await r.evaluate(() => JSON.parse(localStorage.getItem('gfi.employee.save.v2')).rows.length) === 2);
  await r.waitForTimeout(2500); check('and it does not ask again', !await r.isVisible('#who-slip')); check('other: no page errors', !r.errors.length, r.errors.join(' | ')); await r.close();
} catch (e) { check('the test ran to its end', false, e.stack.slice(0, 400)); }
await b.close(); console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
