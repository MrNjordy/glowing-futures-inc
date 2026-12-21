// Takes a shift from inside the Mine on the copy of the chain, then plays out what a phone does when the wallet app opens:
// the page dropped or kept, the request signed or not. Run fork.sh and serve.mjs --practice first.
import { DESK, game, PHONE, PRACTICE, inRoom, launch, open } from './browser.mjs';
const USER = '0x3c44cdddb6a900fa2b585dd299e03d12fa4293bc', MINE = '0x01afa96afccde2039073039b00a9631b74ae7465', PAYS = '0xfc3268a6723c00f016c25648e1ab57db7f993f11';
const rpc = async (method, params = []) => { const j = await (await fetch('http://127.0.0.1:8545', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }), signal: AbortSignal.timeout(45000) })).json(); if (j.error) throw Error(j.error.message); return j.result; };
const holds = async () => { const h = (await rpc('eth_call', [{ to: MINE, data: '0x1a88bc66' }, 'latest'])).slice(2), w = (i) => h.slice(i * 64, i * 64 + 64), b = Number(BigInt('0x' + w(0))) / 32; return '0x' + w(b + 4).slice(24) === USER; };
let bad = 0; const check = (name, ok, more = '') => { if (!ok) bad++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${more ? '  (' + more + ')' : ''}`); };
const text = (p, s) => p.evaluate((q) => document.querySelector(q)?.textContent.trim() ?? '', s);
const slip = async (p, re, ms = 40000) => { await p.waitForFunction((r) => !document.getElementById('slip').hidden && new RegExp(r, 'i').test(document.getElementById('slip-t').textContent), re, { timeout: ms }).catch(() => {}); return text(p, '#slip-t'); };
const ready = (p) => p.waitForFunction(() => !document.getElementById('m-go').disabled && /\d/.test(document.querySelector('.m-quote b').textContent), null, { timeout: 60000 });
const connect = (p) => p.evaluate(() => { if (!window.GFWallet.address()) window.GFWallet.open(); });
const snap = await rpc('evm_snapshot'), b = await launch();
const fresh = async () => { await rpc('evm_revert', [snapId]); snapId = await rpc('evm_snapshot'); }; let snapId = snap;
const only = process.argv[2], part = async (n, f) => { if (only && !n.includes(only)) return; await fresh(); try { await f(); } catch (e) { check(n, false, String(e).slice(0, 300)); } };

await part('desktop', async () => {
  const p = await open(b, DESK, '?wallet=auto#bunker/mine/shift', { noHistory: true }); await inRoom(p, 'mine'); await connect(p); await ready(p);
  const pay = await text(p, '.mc .m-quote b'); await p.click('.mc-go button');
  await p.waitForFunction(() => /Welcome/.test(document.getElementById('m-status').textContent), null, { timeout: 60000 }).catch(() => {});
  check('desktop: the lever takes the shift', await holds(), `price ${pay}; ticket: ${await text(p, '#m-status')}`);
  await p.waitForTimeout(3500); await p.screenshot({ path: 'shots/desk-console-taken.png' });
  check('desktop: the console shows him on shift', await p.isVisible('.mc .you-tag'), await text(p, '.mc [data-slot="worker"]'));
  check('desktop: no note left behind', await p.evaluate(() => localStorage.getItem('gf-asked-v1')) === null);
  await p.click('.mc [data-close]'); await p.evaluate(() => { location.hash = '#shift'; }); await p.waitForTimeout(600);
  check('classic Shift page has its pieces back', await p.evaluate(() => ['m-go', 't-worker', 'm-name-box', 'm-sched', 'board', 'm-status'].every((i) => document.getElementById(i).closest('#view-shift'))) && await p.isVisible('#m-go'));
  check('desktop: no page errors', !p.errors.length, p.errors.join(' | ').slice(0, 200)); await p.close();
});

const noName = () => rpc('eth_sendTransaction', [{ from: USER, to: '0x0cB8e2872974a8472C138a203F82e6A88A8FC70b', data: '0xc47f0027' + '20'.padStart(64, '0') + '0'.repeat(64), gas: '0x4c4b40' }]);   // (test-employee.mjs may have left one; restart serve.mjs after it too)
await part('rest', async () => { await noName();   // the name, a scheduled shift, and the pay after somebody relieves him
  const p = await open(b, DESK, '?wallet=auto#bunker/mine/shift', { noHistory: true }); await inRoom(p, 'mine'); await connect(p); await ready(p);
  const until = (f, ms = 25000) => p.waitForFunction(f, null, { timeout: ms }).then(() => true, () => false);
  // His name: made before he had a wallet, put on the terminal from the console. (From the creator with a wallet: test-employee.mjs.)
  check('console: without an employee it offers to make one', /Create your employee/.test(await text(p, '#mc-emp-edit'))); await p.evaluate(() => window.GFWallet.open()); await p.click('#mc-emp-edit');
  await p.waitForFunction(() => document.getElementById('bk-frame').contentWindow.document.getElementById('enter'), null, { timeout: 15000 }); await p.waitForTimeout(1200); await game(p).fill('#name', 'Practice Pete'); await game(p).click('#enter');
  check('console: back at the console from the creator, with his name', await until(() => !document.getElementById('mc').hidden && document.getElementById('mc-emp-name').textContent === 'Practice Pete'), await text(p, '#mc-emp-name'));
  await inRoom(p, 'mine'); await connect(p); check('console: the name can go on the terminal', await until(() => !document.getElementById('mc-emp-put').hidden), await text(p, '#mc-emp-say')); await p.screenshot({ path: 'shots/desk-console-name.png' });
  await p.click('#mc-emp-put'); check('console: his name is on the terminal', await until(() => /Other workers see this name/.test(document.getElementById('mc-emp-say').textContent)), await text(p, '#mc-emp-say')); await ready(p);
  await p.click('.mc-keys [data-mode="sched"]'); await p.fill('#sc-limit', '1'); await p.fill('#sc-budget', '5'); await until(() => !document.getElementById('sc-go').disabled); await p.click('#sc-go');
  check('console: a scheduled shift is placed', await until(() => document.querySelector('#sc-list .sc-top')), (await text(p, '#sc-status')) + ' ' + (await text(p, '#sc-list')).slice(0, 80)); await p.screenshot({ path: 'shots/desk-console-scheduled.png' });
  await p.click('.mc-keys [data-mode="take"]'); await p.evaluate(() => { const w = window.GFWallet, s = w.send; w.send = (t) => { if (t.data.startsWith('0xd95878c9')) window.took = t; return s(t); }; });
  await p.click('.mc-go button'); await until(() => /Welcome/.test(document.getElementById('m-status').textContent), 30000);
  const RICH = '0x8366a39cc670b4001a1121b8f6a443a643e40951', t = await p.evaluate(() => window.took), w = (i) => 10 + i * 64, W = (v) => BigInt(v).toString(16).padStart(64, '0');
  const usdg = async () => Number(BigInt(await rpc('eth_call', [{ to: '0x5fc5360d0400a0fd4f2af552add042d716f1d168', data: '0x70a08231' + W(USER) }, 'latest']))) / 1e6, had = await usdg();
  await rpc('evm_increaseTime', [600]); await rpc('hardhat_mine'); await rpc('hardhat_impersonateAccount', [RICH]);
  await rpc('eth_sendTransaction', [{ from: RICH, to: '0x5fc5360d0400a0fd4f2af552add042d716f1d168', data: '0x095ea7b3' + W(PAYS) + W(10n ** 12n) }]);
  const epoch = BigInt('0x' + t.data.slice(w(2), w(3))) + 1n, d = t.data.slice(0, w(1)) + W(RICH) + W(epoch) + W(4102444800) + W(10n ** 12n) + t.data.slice(w(5));
  await rpc('eth_sendTransaction', [{ from: RICH, to: PAYS, data: d, gas: '0x4c4b40' }]);
  check('console: relieved by a second worker, he is paid without asking', !(await holds()) && await usdg() > had, `${had} to ${await usdg()} USDG`);
  // The mine only holds pay it couldn't deliver. That's made up here, to see the ticket show it and ask the wallet for the right thing.
  await p.route('**/rpc', async (r) => { const q = r.request().postData(); if (!/"owed"/.test(q)) return r.fallback(); const f = await r.fetch(), j = await f.json(); j.find((x) => x.id === 'owed').result = '0x' + W(5000000); await r.fulfill({ response: f, json: j }); });
  await p.evaluate(() => { window.GFWallet.send = (t) => { window.claimed = t; return Promise.resolve('0x'); }; window.dispatchEvent(new Event('shift-change')); });
  check('console: pay the mine is holding is on the ticket', await until(() => document.getElementById('m-owed').checkVisibility()), await text(p, '#m-owed')); await p.screenshot({ path: 'shots/desk-console-owed.png' });
  await p.click('#m-claim'); check('console: Claim asks the mine for it', await until(() => window.claimed?.data.startsWith('0x31b0459f')) && (await p.evaluate(() => window.claimed.to.toLowerCase())) === MINE);
  await p.unrouteAll({ behavior: 'ignoreErrors' }); check('console: no page errors', !p.errors.length, p.errors.join(' | ').slice(0, 200)); await p.close();
});
await part('eth', async () => {
  const p = await open(b, PHONE, '?wallet=auto#bunker/mine/shift', { noHistory: true }); await inRoom(p, 'mine'); await connect(p); await ready(p);
  await p.tap('.mc-pay .m-switch button:nth-child(2)'); await p.waitForFunction(() => /\d ETH/.test(document.querySelector('.m-quote').textContent) && !document.getElementById('m-go').disabled, null, { timeout: 30000 });
  await p.screenshot({ path: 'shots/phone-console-eth.png' }); const pay = await text(p, '.mc .m-quote b'); await p.tap('.mc-go button');
  await p.waitForFunction(() => /Welcome|fail|wrong/i.test(document.getElementById('m-status').textContent), null, { timeout: 40000 }).catch(() => {});
  check('phone: paying in ETH takes the shift', await holds(), `${pay}; ticket: ${await text(p, '#m-status')}`); await p.waitForTimeout(1500); await p.screenshot({ path: 'shots/phone-console-taken.png' }); await p.close();
});

// The phone. `sign`: how many of the requests get signed in the "app" before he comes back. `drop`: the browser dropped the page.
const phone = async (name, { drop, sign, expect }) => {
  if (sign === 'take') {   // the approval is behind him already, so the request is the shift itself
    const usdg = '0x5fc5360d0400a0fd4f2af552add042d716f1d168'; await rpc('eth_sendTransaction', [{ from: USER, to: usdg, data: '0x095ea7b3' + PAYS.slice(2).padStart(64, '0') + 'f'.repeat(16).padStart(64, '0') }]);
  }
  const ctx = await b.newContext(PHONE), p = await open(b, null, '?wallet=away#bunker/mine/shift', { ctx, noHistory: true }); await inRoom(p, 'mine'); await connect(p); await ready(p);
  await p.tap('.mc-go button'); await p.waitForFunction(() => window.asked?.length, null, { timeout: 30000 }); await p.waitForTimeout(1500);
  await p.screenshot({ path: `shots/phone-asking.png` });
  const [tx] = await p.evaluate(() => window.asked);
  if (drop) { await p.goto('about:blank'); }
  if (sign) await rpc('eth_sendTransaction', [tx]);
  if (drop) { await p.goto(PRACTICE + '?wallet=away#bunker/mine/shift'); } else await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  const said = await slip(p, expect); if (drop) await inRoom(p, 'mine'); await p.waitForTimeout(1500);
  check(name, new RegExp(expect, 'i').test(said), said || 'no slip');
  if (drop) check(`${name}: same room, console open`, await p.evaluate(() => location.hash === '#bunker/mine/shift' && !document.getElementById('mc').hidden));
  if (sign === 'take') check(`${name}: he holds the shift`, await holds());
  await p.screenshot({ path: `shots/phone-back-${name.replace(/\W+/g, '-')}.png` }); await ctx.close();
};
await part('page A: dropped, shift signed', () => phone('page A: dropped, shift signed', { drop: true, sign: 'take', expect: 'on shift' }));
await part('page B: dropped, approval signed', () => phone('page B: dropped, approval signed', { drop: true, sign: 'approve', expect: 'One step is left' }));
await part('page C: kept, answer lost', () => phone('page C: kept, answer lost', { drop: false, sign: 'take', expect: 'on shift' }));
await part('page D: dropped, never signed', () => phone('page D: dropped, never signed', { drop: true, sign: null, expect: 'Checking' }));   // (it says so, plainly, after two minutes)
await b.close(); await rpc('evm_revert', [snapId]); console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
