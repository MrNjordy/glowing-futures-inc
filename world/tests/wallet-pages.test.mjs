// Signing in, in real pages: the website with the shared game in its frame, in hidden Brave. The wallet is a pretend one
// with real signatures (signer.mjs), checked by the website's own code. Run as two-browsers.test.mjs is.
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Case, DESK, PHONE, SITE, sleep } from './browsers.mjs';
import { PROTOCOL } from './lines.mjs';
import { employee, outside, wallet } from './signer.mjs';
import { website } from './website.mjs';
import { WebSocket } from './sockets.mjs';

const { ONLY: only, SHOTS } = process.env, MIN = 60_000; let dir, world;
const about = (name, f) => test(name, { skip: only && !new RegExp(only).test(name) && 'not asked for', timeout: 150_000 }, async () => { const c = new Case(); try { await c.start({ site: join(dir, 'site'), how: ['--wallets', '--rpc', world.url, '--employees', world.url] }); await f(c); } finally { await c.close(); } });
const shot = (p, name) => SHOTS && p.screenshot({ path: `${SHOTS}/wallet-${name}.png` });

/** A wallet in the page. `__mode`: what it does when asked to sign. It is connected, or connects when opened. */
const INIT = (first) => {
  const real = Date.now.bind(Date), top = window.top; top.__skew ??= 0; Date.now = () => real() + top.__skew; if (window !== top) return;
  let at = first; window.__mode = 'yes'; window.__texts = []; const say = () => window.dispatchEvent(new CustomEvent('wallet-change', { detail: { address: at, chainId: 4663 } }));
  window.__connect = (a) => { at = a; say(); };
  window.GFWallet = { address: () => at, open() { window.__opened = (window.__opened ?? 0) + 1; }, send: () => new Promise((ok, no) => { window.__sent = { ok, no }; }), async sign(text) { window.__texts.push(text); if (window.__mode === 'no') throw new Error('User rejected the request.'); if (window.__mode === 'never') return new Promise((ok) => { window.__late = async () => ok(await window.__sign(at, text)); }); return window.__sign(window.__by ?? at, text); } };
  addEventListener('DOMContentLoaded', () => setTimeout(say, 300));
};
/** `wallets`: the ones this browser has, the first connected (unless `off`). */
async function open(c, wallets = [], { off, hash = '#bunker', context, size } = {}) {
  const init = `(${INIT})(${JSON.stringify(off || !wallets[0] ? null : wallets[0].address)})`, p = await c.open(undefined, { init, size, context, heard: (q) => q.route(/assets\/wallet\/wallet\.js/, (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.dispatchEvent(new Event("wallet-ready"));' })) });
  await p.exposeFunction('__sign', (a, text) => wallets.find((w) => w.address === a.toLowerCase()).sign(text)); await p.waitForFunction(() => !!document.getElementById('bunker')); await p.evaluate((h) => { location.hash = h; }, hash); return p;
}
const frame = (p) => p.frames().find((f) => f !== p.mainFrame() && /\/bunker\//.test(f.url()));
const until = async (f, what, ms = 30_000) => { const end = Date.now() + ms; let got; for (;;) { try { got = await f(); if (got) return got; } catch (e) { got = e.message; } if (Date.now() > end) throw new Error(`never: ${what} (${got})`); await sleep(60); } };
const inGame = (p, f, arg, ms) => until(() => frame(p)?.evaluate(f, arg), f, ms).catch(async (e) => { throw new Error(`${e.message} ${await notice(p)} | ${await slip(p)} ${p.errors}`); });
const together = (p, room) => inGame(p, (r) => { const s = window.__bunker, w = window.__world; return !!s && !!w && !s.entering && !s.hold && w.session.phase === 'here' && w.session.whole && !w.session.between && (!r || s.room.id === r) && { self: w.session.self, look: { ...w.session.actors.get(w.session.self).look }, kind: JSON.parse(sessionStorage.getItem(Object.keys(sessionStorage).find((k) => k.startsWith('gfi.world.')))).kind }; }, room);
const alone = (p) => inGame(p, () => { const s = window.__bunker; return !!s && !window.__world && !!window.__own && !s.entering && !s.hold; });
const notice = (p) => p.evaluate(() => { const n = document.getElementById('bk-place'); return !n || n.hidden ? '' : n.firstChild.textContent + [...n.querySelectorAll('button')].map((b) => ` [${b.textContent}]`).join(''); });
const slip = (p) => p.evaluate(() => ['slip', 'who-slip', 'switch-slip'].map((id) => document.getElementById(id)).filter((e) => !e.hidden).map((e) => e.querySelector('p').textContent + [...e.querySelectorAll('button')].filter((b) => !b.hidden).map((b) => ` [${b.textContent}]`).join('')).join(' + '));
const says = (p, what, how = notice) => until(async () => { const n = await how(p); return what.test(n) && n; }, what, 20_000).catch(async (e) => { throw new Error(`${e.message} instead: ${await notice(p)} | ${await slip(p)}`); });
const press = (p, text) => p.locator('#bk-place button', { hasText: text }).click();
const desk = async (p, id) => { if (await p.evaluate(() => document.getElementById('dk').hidden)) await p.click('#bk-desk-btn'); if (id) await p.click('#' + id); };
const rows = (c) => { const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite'), db = new DatabaseSync(c.data, { readOnly: true }); try { return db.prepare('SELECT id FROM accounts').all().map((r) => r.id); } finally { db.close(); } };
/** How much of it can be seen and pressed: nothing off the screen or under something else. */
const fits = (p, sel) => p.evaluate((s) => [...document.querySelectorAll(s)].filter((e) => e.getClientRects().length).every((e) => { const r = e.getBoundingClientRect(), hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight && e.contains(hit); }), sel);
const vault = (p) => p.evaluate(() => { const v = document.querySelector('.bk-vault'); return !!v && v.getClientRects().length > 0; });
const clean = (...l) => { for (const p of l) assert.deepEqual(p.errors.filter((e) => !/Analytics SDK/.test(e)), []); };
const DOOR = "Welcome to the shared bunker. Sign in with your wallet and you'll be remembered. It's gasless. Visitors are forgotten when they leave. [Sign in] [Look around] [What we keep]";
const crowd = async (c, n) => { const own = `127.0.0.1:${c.port}`, all = []; for (let i = 0; i < n; i++) { const { ticket } = await (await fetch(`http://${own}/ticket`, { method: 'POST', headers: { origin: `http://${own}` }, body: '{"visitor":true}' })).json(), ws = new WebSocket(`ws://${own}/world`, { headers: { origin: `http://${own}` } }); await new Promise((ok) => ws.on('open', ok)); ws.send(JSON.stringify({ type: 'hello', v: PROTOCOL, ticket })); await new Promise((ok) => ws.once('message', ok)); all.push(ws); } return all; };

describe('signing in, in real pages', { concurrency: 2, skip: !SITE && 'set WORLD_SITE to the shared build' }, () => {
  before(async () => { dir = mkdtempSync(join(tmpdir(), 'world-website-')); website(SITE, join(dir, 'site')); world = await outside(); });
  after(() => { world.close(); rmSync(dir, { recursive: true, force: true }); });

  about('the door: refused, then signed; straight in after a reload and after a restart of the server; a second tab asks first', async (c) => {
    const w = wallet(); world.employees.set(w.address, employee(Object.fromEntries('face skin hair colour eyes eyeColour brow nose age facial glasses hat build height outfit fabric trim boots walk idle mood'.split(' ').map((k) => [k, k === 'hat' ? 1 : 0])))); const p = await open(c, [w]); // (kept before the page asks)
    assert.equal(await says(p, /Welcome to the shared/), DOOR); assert.ok(await fits(p, '#bk-place button')); assert.ok(await p.evaluate(() => document.getElementById('bk-load').hidden)); assert.ok(await vault(p), 'the vault door, not a black screen'); await shot(p, 'door'); await sleep(1000); assert.deepEqual(await p.evaluate(() => window.__texts), [], 'nothing is asked by itself');
    await press(p, 'What we keep'); await p.waitForSelector('#bk-keep[open]'); assert.match(await p.textContent('#bk-keep'), /a random employee number, and your wallet address as a code/); assert.match(await p.textContent('#bk-keep'), /your bunker account: how many CAPS are in it/); assert.match(await p.textContent('#bk-keep'), /your mushroom bed: the day you planted it/); assert.match(await p.textContent('#bk-forget'), /your recipes, your mushroom bed and the CAPS in your bunker account will be gone/); assert.match(await p.textContent('#bk-keep'), /Only you see what you've put away, your materials, recipes, finds and mushroom bed, and what's in your bunker account\./); assert.match(await p.textContent('#bk-forget'), /your room, everything in your inventory, your recipes, your mushroom bed and the CAPS in your bunker account will be gone, [\s\S]* The CAPS in your wallet, your pension, shifts and saved employee don't change\./); assert.match(await p.textContent('#bk-keep'), /People in your room can see the bubbles you send\. We don't keep them\./); assert.ok(await fits(p, '#bk-keep button')); await shot(p, 'keep'); await p.click('#bk-keep-x');
    await p.evaluate(() => { window.__mode = 'no'; }); await press(p, 'Sign in'); assert.equal(await says(p, /Nothing was signed/), 'Nothing was signed. You can try again, or look around as a visitor. [Sign in] [Look around] [What we keep]'); assert.equal(rows(c).length, 0);
    await p.evaluate(() => { window.__mode = 'yes'; }); await press(p, 'Sign in'); const me = await together(p, 'lobby'); assert.deepEqual([me.kind, me.look.hat, await notice(p)], ['own', 1, '']); assert.equal(await vault(p), false, 'and out of the way'); assert.equal(rows(c).length, 1); assert.match((await p.evaluate(() => window.__texts)).at(-1), /^127\.0\.0\.1:\d+ wants you to sign in with your Ethereum account:\n0x/); await shot(p, 'in'); assert.equal(await says(p, /kept Pat/, slip), 'Welcome back. Your wallet kept Pat for you. [Understood]'); await sleep(500); await together(p); // (the website brings his employee to this browser, and the game starts again as them)
    await p.reload(); await p.evaluate(() => { location.hash = '#bunker'; }); await together(p); assert.deepEqual(await p.evaluate(() => window.__texts), []); const { port } = c; await c.kill('SIGTERM'); await c.start({ port, site: join(dir, 'site') }); await sleep(1500); assert.equal((await together(p)).kind, 'own'); assert.deepEqual(await p.evaluate(() => window.__texts), [], 'known without signing again'); assert.ok(await p.evaluate(() => !document.cookie.includes('gfi')));
    const q = await p.ctx.newPage(); q.setDefaultTimeout(12_000); q.errors = []; await q.addInitScript(`(${INIT})(${JSON.stringify(w.address)})`); await q.goto(p.url_ + '#bunker'); await until(() => frame(q)?.evaluate(() => /already on shift in another tab/.test(document.getElementById('line')?.innerText)), 'the second tab asks'); assert.equal(rows(c).length, 1); clean(p, q);
  });

  about('a visitor: no wallet at all; not asked again in this tab; signs in later at the Service Desk, and signs out', async (c) => {
    const w = wallet(), p = await open(c, [w], { off: true }); await says(p, /Welcome to the shared/); await press(p, 'Look around'); assert.equal((await together(p, 'lobby')).kind, 'visitor'); assert.equal(rows(c).length, 0); await p.reload(); await p.evaluate(() => { location.hash = '#bunker'; }); assert.equal((await together(p)).kind, 'visitor');
    await desk(p); assert.equal(await p.innerText('#dk-sign b'), await p.evaluate(() => document.getElementById('dk-sign').firstChild.innerText)); assert.match(await p.textContent('#dk-sign'), /^Sign in/); await shot(p, 'desk'); await p.click('#dk-sign'); await until(() => p.evaluate(() => window.__opened), 'his wallet opens first'); assert.equal((await p.evaluate(() => window.__texts)).length, 0); await p.evaluate((a) => window.__connect(a), w.address);
    await until(async () => (await together(p)).kind === 'own', 'signed in'); assert.equal(rows(c).length, 1); await desk(p); assert.match(await p.textContent('#dk-sign'), /^Sign out/); await p.click('#dk-sign'); assert.equal(await says(p, /Welcome to the shared/), DOOR); await press(p, 'Look around'); assert.equal((await together(p)).kind, 'visitor'); clean(p);
  });

  about('another wallet while he is inside: he stays and is asked; Stay, and Switch employee; disconnected, nothing changes', async (c) => {
    const [w, v] = [wallet(), wallet()], p = await open(c, [w, v]); await says(p, /Welcome/); await press(p, 'Sign in'); const one = await together(p); await p.evaluate(() => window.__connect(null)); await sleep(1500); assert.equal(await slip(p), ''); await p.evaluate((a) => window.__connect(a), w.address); await sleep(1500); assert.equal(await slip(p), '');
    await p.evaluate((a) => window.__connect(a), v.address); assert.equal(await says(p, /Another wallet/, slip), "Another wallet is connected. You're still here as your first employee. [Switch employee] [Stay]"); assert.ok(await fits(p, '#switch-slip button')); await shot(p, 'switch'); await p.click('#switch-stay'); await sleep(1500); assert.equal(await slip(p), ''); assert.equal((await together(p)).self, one.self);
    await p.evaluate((a) => window.__connect(a), w.address); await sleep(300); await p.evaluate((a) => window.__connect(a), v.address); await sleep(300); await says(p, /Another wallet/, slip); await frame(p).evaluate(() => { window.__old = true; }); await p.click('#switch-go'); await until(() => frame(p).evaluate(() => !window.__old), 'starts again'); await together(p); assert.equal(rows(c).length, 2); assert.equal((await p.evaluate(() => fetch('/pass', { method: 'POST' }).then((r) => r.json()))).wallet, v.address); assert.equal(await slip(p), ''); clean(p);
  });

  about('"Forget me": asked twice, refused and then signed; back at the door, and nothing left of him', async (c) => {
    const w = wallet(), p = await open(c, [w]); await says(p, /Welcome/); await press(p, 'Sign in'); await together(p); const [id] = rows(c); await desk(p); assert.ok(await fits(p, '#dk-sign, #dk-keep, #dk-forget'), 'all three in sight at once'); await shot(p, 'desk-in'); await p.click('#dk-forget'); await p.waitForSelector('#bk-forget[open]'); await shot(p, 'forget'); await p.click('#bk-forget-n'); assert.deepEqual(rows(c), [id]);
    await p.click('#dk-keep'); await p.click('#bk-keep-f'); await p.evaluate(() => { window.__mode = 'no'; }); await p.click('#bk-forget-y'); assert.equal(await says(p, /couldn't confirm/, slip), "We couldn't confirm that. Please try again. [Understood]"); await together(p); assert.deepEqual(rows(c), [id]);
    await p.click('#slip-ok'); await p.evaluate(() => { window.__mode = 'yes'; }); await desk(p, 'dk-keep'); await p.click('#bk-keep-f'); await p.click('#bk-forget-y'); assert.equal(await says(p, /been forgotten/), "You've been forgotten. You're welcome back as a new employee. [Sign in] [Look around] [What we keep]"); assert.match((await p.evaluate(() => window.__texts)).at(-1), /Forget me in the shared bunker, for good\./); assert.deepEqual(rows(c), []); await until(async () => !(await p.ctx.cookies()).length, 'no cookie is left'); await shot(p, 'forgotten');
    await press(p, 'Sign in'); await together(p); assert.equal(rows(c).length, 1); assert.notEqual(rows(c)[0], id); clean(p);
  });

  about('"Forget me" with another wallet connected: not that one either; he is asked which employee, from the desk, from "What we keep", and after connecting again', async (c) => {
    const [w, v] = [wallet(), wallet()], p = await open(c, [w, v]), ASK = "Another wallet is connected. You're still here as your first employee. [Switch employee] [Stay]"; await says(p, /Welcome/); await press(p, 'Sign in'); await together(p); const [id] = rows(c), n = await p.evaluate(() => window.__texts.length);
    const nothing = async (what) => { await sleep(700); assert.equal(await p.evaluate(() => window.__texts.length), n, `${what}: nothing to sign`); assert.deepEqual(rows(c), [id], what); assert.equal((await together(p)).kind, 'own', what); }, stay = async () => { assert.equal(await says(p, /Another wallet/, slip), ASK); await p.click('#switch-stay'); };
    await p.evaluate((a) => window.__connect(a), v.address); await stay(); await desk(p, 'dk-forget'); assert.equal(await p.evaluate(() => document.getElementById('bk-forget').open), false); await nothing('from the desk'); await stay();
    await desk(p, 'dk-keep'); await p.click('#bk-keep-f'); assert.equal(await p.evaluate(() => document.getElementById('bk-forget').open), false); await nothing('from what we keep'); await stay();
    await p.evaluate(() => window.__connect(null)); await desk(p, 'dk-forget'); await p.click('#bk-forget-y'); await until(() => p.evaluate(() => window.__opened), 'he connects first'); await p.evaluate((a) => window.__connect(a), v.address); await nothing('connected again, with another'); await stay();
    await p.evaluate(() => window.__connect(null)); await desk(p, 'dk-forget'); await p.click('#bk-forget-y'); await p.evaluate((a) => window.__connect(a), w.address); await says(p, /been forgotten/); assert.deepEqual(rows(c), []); clean(p);
  });

  /** What another tab of this browser does: signs in as somebody else. */
  const elsewhere = async (p, w) => { const q = await p.ctx.newPage(); await q.goto(p.url_ + 'favicon.png'); await q.exposeFunction('__sign', (t) => w.sign(t)); const r = await q.evaluate(async (a) => { const ask = (path, m) => fetch(path, { method: 'POST', body: JSON.stringify(m) }), c = await (await ask('/challenge', { wallet: a, for: 'in' })).json(); return (await ask('/sign-in', { token: c.token, signature: await window.__sign(c.text) })).status; }, w.address); assert.equal(r, 200); await q.close(); };
  const whom = (p) => p.evaluate(() => fetch('/pass', { method: 'POST' }).then((r) => r.json())).then((m) => m.wallet);
  // Use the exact same origin. A second relay would share cookies but have a different Web Lock.
  async function sibling(p, wallet, locks = true) {
    const q = await p.ctx.newPage();
    if (!locks) await q.addInitScript(() => Object.defineProperty(navigator, 'locks', { value: undefined }));
    q.errors = []; q.on('pageerror', e => q.errors.push(e.message));
    await q.route(/assets\/wallet\/wallet\.js/, r => r.fulfill({ contentType: 'text/javascript', body: 'window.dispatchEvent(new Event("wallet-ready"));' }));
    await q.addInitScript(`(${INIT})(${JSON.stringify(wallet.address)})`);
    await q.exposeFunction('__sign', (_, text) => wallet.sign(text));
    await q.goto(p.url_ + '#bunker');
    return q;
  }
  about('two tabs: Look around is unavailable after dispatch', async c => {
    const a = wallet(), b = wallet(), p = await open(c, [a]), q = await sibling(p, b);
    await says(p, /Welcome/); await says(q, /Welcome/);
    await press(q, 'Look around'); await together(q);
    const held = Promise.withResolvers(), posted = Promise.withResolvers();
    await p.route('**/sign-in', async r => { posted.resolve(); await held.promise; await r.continue(); });
    await press(p, 'Sign in'); await posted.promise;
    try {
      const look = p.getByRole('button', { name: 'Look around' });
      assert.ok(await look.isDisabled()); await look.evaluate(e => e.click());
    } finally { held.resolve(); }
    assert.equal((await together(p)).kind, 'own'); assert.equal(await whom(q), a.address);
    assert.equal((await together(q)).kind, 'visitor'); clean(p, q);
  });

  about('Morale: keyboard, visitor on a phone, cancellation and Service Desk', async c => {
    const p = await open(c,[wallet()]), q = await open(c,[],{size:PHONE});
    await says(p,/Welcome/); await says(q,/Welcome/);
    await press(p,'Sign in'); await press(q,'Look around'); await together(p); await together(q);
    const deskGame = frame(p), phone = frame(q);
    await deskGame.focus('.shift-call'); await p.keyboard.press('Enter');
    await deskGame.waitForSelector('.shift-picker[open]');
    await p.keyboard.press('Escape'); await deskGame.waitForSelector('.shift-picker[open]',{state:'hidden'});
    for (const [width,height] of [[320,568],[568,320]]) {
      await q.setViewportSize({width,height}); await phone.tap('.shift-call');
      assert.ok(await phone.evaluate(() => [...document.querySelectorAll('.shift-picker button')].every(b => b.offsetWidth >= 44 && b.offsetHeight >= 44)));
      await phone.evaluate(() => { document.querySelector('.shift-scroll').scrollLeft = 900; });
      await phone.tap('.shift-close');
    }
    // Under nothing of the website's round it, at any size, and its strip neither.
    const onTop = async (page, f, s) => { const r = await f.evaluate(s => { const e = document.querySelector(s), b = e.getBoundingClientRect(), x = b.x + b.width / 2, y = b.y + b.height / 2; return { x, y, mine: e.contains(document.elementFromPoint(x, y)), corners: [[b.left + 2, b.top + 2], [b.right - 2, b.top + 2], [b.left + 2, b.bottom - 2], [b.right - 2, b.bottom - 2]] }; }, s);
      return r.mine && page.evaluate(({ corners }) => { const i = document.querySelector('#bunker iframe'), o = i.getBoundingClientRect(); return corners.every(([x, y]) => document.elementFromPoint(o.x + x, o.y + y) === i); }, r); };
    for (const [page, f, sizes] of [[p, deskGame, [[1280, 800], [900, 700], [1920, 1080]]], [q, phone, [[320, 568], [568, 320], [844, 390], [390, 780]]]]) for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height }); await sleep(500); await shot(page, `morale-${width}`); assert.ok(await onTop(page, f, '.shift-call'), `the button at ${width}`);
      await f.click('.shift-call'); await sleep(200); await shot(page, `morale-strip-${width}`); assert.ok(await onTop(page, f, '.shift-close'), `Close at ${width}`); assert.ok(await onTop(page, f, '.shift-choice'), `the first at ${width}`); await f.click('.shift-close');
    }
    await p.setViewportSize({ width: 1280, height: 800 });
    await deskGame.click('.shift-call'); await desk(p);
    await deskGame.waitForSelector('.shift-words',{state:'hidden'});
    await p.click('#dk [data-close]'); await deskGame.focus('.shift-call'); await p.keyboard.press('Enter');
    // (Somebody of the staff may stand so that one doesn't fit, which is then left out: the next one is tried.)
    const seen = async (send, f, what) => { for (const [i, s] of what.entries()) { if (i) await sleep(5200); await send(i); if (await f.waitForSelector(s, {timeout:1500}).catch(() => null)) return; } throw new Error('never seen: ' + what); };
    const key = async i => { if (i) { await deskGame.focus('.shift-call'); await p.keyboard.press('Enter'); } await deskGame.locator('.shift-choice').nth(i).focus(); await p.keyboard.press('Space'); };
    await seen(key, phone, ['.shift-note img[alt="Glowing"]','.shift-note img[alt="Surprise"]','.shift-note img[alt="Lovely"]','.shift-note:text-is("Morning, shift!")']);
    const words = ['Morning, shift!','Thanks, all.','Clocking off.','Still glowing.'];
    await seen(async i => { await phone.tap('.shift-call'); await phone.getByText(words[i],{exact:true}).tap(); }, deskGame, words.map(w => `.shift-note:text-is("${w}")`));
    await sleep(3200);
    for (const f of [deskGame,phone]) assert.equal(await f.locator('.shift-note').count(),0);
    clean(p,q);
  });

  for (const locks of [true, false]) about('two tabs in game: stale Sign out, Web Locks ' + locks, async c => {
    const a = wallet(), b = wallet(), p = await open(c, [a]), q = await sibling(p, b);
    for (const tab of [p, q]) {
      await says(tab, /Welcome/);
      if (!locks) await tab.evaluate(() => Object.defineProperty(navigator, 'locks', { value: undefined }));
    }
    // (It can't find out by itself yet, so its desk still says the first.)
    await press(p, 'Sign in'); await together(p); await desk(p); await p.route('**/ticket', r => r.abort());
    await press(q, 'Sign in'); await together(q); assert.ok((await p.textContent('#dk-sign')).toLowerCase().includes(a.address.slice(0, 6)));
    await p.click('#dk-sign'); await p.unroute('**/ticket');
    await until(async () => (await p.textContent('#dk-sign')).toLowerCase().includes(b.address.slice(0, 6)), 'desk follows second tab');
    assert.equal(await whom(q), b.address); clean(p, q);
  });
  about('two tabs: Look around while waiting behind the other tab', async c => {
    const a = wallet(), b = wallet(), p = await open(c, [a]), q = await sibling(p, b);
    await says(p, /Welcome/); await says(q, /Welcome/);
    await press(p, 'Sign in'); await together(p);
    await p.evaluate(() => { navigator.locks.request('gf-pass', () => new Promise(ok => { window.release = ok; })); });
    await until(() => p.evaluate(() => !!window.release), 'holding lock');
    await press(q, 'Sign in');
    await until(() => p.evaluate(async () => (await navigator.locks.query()).pending.some(l => l.name === 'gf-pass')), 'waiting');
    await press(q, 'Look around'); await p.evaluate(() => window.release());
    assert.equal((await together(q)).kind, 'visitor'); assert.equal(await whom(p), a.address); clean(p, q);
  });
  about('two tabs: late sign-out without Web Locks', async c => {
    const a = wallet(), b = wallet(), p = await open(c, [a]), q = await sibling(p, b);
    for (const tab of [p, q]) { await says(tab, /Welcome/); await tab.evaluate(() => Object.defineProperty(navigator, 'locks', { value: undefined })); }
    await press(p, 'Sign in'); await together(p);
    const hold = Promise.withResolvers(), reached = Promise.withResolvers();
    await p.route('**/sign-out', async r => { const response = await r.fetch(); reached.resolve(); await hold.promise; await r.fulfill({ response }); });
    await desk(p, 'dk-sign'); await reached.promise;
    await press(q, 'Sign in'); await together(q); hold.resolve();
    await says(p, /Another wallet/, slip); assert.equal(await whom(q), b.address); clean(p, q);
  });

  /** The website's desk, the browser's pass and the player in the room are one employee. Each wallet here has a look of its own. */
  const LOOKS = 'face skin hair colour eyes eyeColour brow nose age facial glasses hat build height outfit fabric trim boots walk idle mood'.split(' ');
  const dress = (w, hat) => world.employees.set(w.address, employee(Object.fromEntries(LOOKS.map((k) => [k, k === 'hat' ? hat : 0]))));
  const asks = (p) => until(() => frame(p)?.evaluate(() => { const l = document.getElementById('line'); return !!l && !l.hidden && /already on shift in another tab/.test(l.innerText); }), 'asks whether to continue here', 20_000);
  const wasOld = (p) => frame(p).evaluate(() => { window.__old = true; }), again = (p) => until(() => frame(p)?.evaluate(() => !window.__old), 'the game starts again');
  async function allAs(p, w, hat) {
    const at = await together(p); assert.deepEqual([at.kind, at.look.hat], ['own', hat], 'the game'); assert.equal(await whom(p), w.address, 'the pass');
    await until(async () => (await p.textContent('#dk-sign')).toLowerCase().includes(w.address.slice(0, 6)), 'the desk');
  }
  /** The website has brought the employee his wallet kept, and the game has started again as him. */
  const settled = async (p, there) => { await says(p, /kept Pat/, slip); await sleep(500); await there(p); if (await p.isVisible('#slip-ok')) await p.click('#slip-ok'); };
  const noLocks = (tab) => tab.evaluate(() => Object.defineProperty(navigator, 'locks', { value: undefined }));
  for (const locks of [true, false]) about('two tabs: signed in as another in the second, the first reloads at once, Web Locks ' + locks, async (c) => {
    const a = wallet(), b = wallet(), p = await open(c, [a]); dress(a, 1); dress(b, 2);
    if (!locks) await p.addInitScript(() => Object.defineProperty(navigator, 'locks', { value: undefined }));
    await says(p, /Welcome/); if (!locks) await noLocks(p); await press(p, 'Sign in'); await allAs(p, a, 1); await elsewhere(p, b);
    // Straight away: his place is still his for a while, and this tab has the secret to it.
    await p.reload(); await p.evaluate(() => { location.hash = '#bunker'; }); await allAs(p, b, 2); await says(p, /Another wallet/, slip); clean(p);
  });
  about('two tabs: the second signs in as another, and the line of the first goes in the same moment: the door', async (c) => {
    const a = wallet(), b = wallet(), p = await open(c, [a]); dress(a, 1); dress(b, 2);
    await says(p, /Welcome/); await press(p, 'Sign in'); await settled(p, () => allAs(p, a, 1)); await elsewhere(p, b); await wasOld(p);
    p.line.cut(); await again(p); assert.equal(await says(p, /Welcome/), DOOR); assert.equal(await whom(p), b.address); clean(p);
  });

  // ---------- a tab that is simply left open, when its sign-in is over ----------

  /** At a terminal, with something typed in it, and a mark on the game behind it. */
  const typing = async (p) => { await p.evaluate(() => { location.hash = '#bunker/mine/shift'; }); await inGame(p, () => { const s = window.__bunker; return !!s && s.room.id === 'mine' && !s.entering && !s.hold; }); const box = p.locator('#mc #m-msg'); await box.click(); await p.keyboard.type('caps'); await p.evaluate(() => { document.getElementById('mc').__same = true; }); await wasOld(p); };
  const untouched = async (p) => assert.deepEqual(await p.evaluate(() => { const m = document.getElementById('mc'); return [m.hidden, m.__same, m.querySelector('#m-msg').value]; }), [false, true, 'caps'], 'the terminal and every word in it');
  const sameGame = async (p) => assert.equal(await frame(p).evaluate(() => window.__old), true, 'the game was not started again');
  const lineOf = (p) => frame(p).evaluate(() => window.__world.session.line);
  const both = async (c, wallets, locks) => { const p = await open(c, [wallets[0]]); if (!locks) { await p.addInitScript(() => Object.defineProperty(navigator, 'locks', { value: undefined })); await p.reload(); await p.evaluate(() => { location.hash = '#bunker'; }); } const q = await sibling(p, wallets[1], locks); for (const x of [p, q]) { await says(x, /Welcome/); assert.deepEqual([await x.evaluate(() => !!navigator.locks), await frame(x).evaluate(() => !!navigator.locks)], [locks, locks]); } return [p, q]; };

  for (const locks of [true, false]) about('two tabs left open: the same employee signs in again in the second, and the first is back by itself; signed out there, the first goes to the door, but not while its wallet waits. Web Locks ' + locks, async (c) => {
    const a = wallet(), [p, q] = await both(c, [a, a], locks); await press(p, 'Sign in'); await together(p); await typing(p); const { self } = await together(p), was = await lineOf(p); assert.ok(was);
    await press(q, 'Sign in'); await asks(q);
    await until(async () => ![0, was].includes(await lineOf(p)), 'the first has a new line'); assert.equal((await together(p)).self, self, 'the same place'); await sameGame(p); await untouched(p); assert.equal(await notice(p), '');
    await p.evaluate(() => { window.GFWallet.send({ to: '0x' + '1'.repeat(40), data: '0x' }).catch(() => {}); }); await desk(q, 'dk-sign'); assert.equal(await says(q, /Welcome/), DOOR);
    await sleep(5000); await sameGame(p); await untouched(p); assert.equal(await notice(p), ''); assert.ok(await frame(p).evaluate(() => window.__world.session.phase !== 'here'), 'and nobody is Alice there any more');
    await p.evaluate(() => window.__sent.ok('0x1')); assert.equal(await says(p, /Welcome/), DOOR); await untouched(p); assert.equal(await whom(p), undefined); assert.match(await p.textContent('#dk-sign'), /^Sign in/); await shot(p, 'ended-door'); clean(p, q);
  });

  for (const locks of [true, false]) about('two tabs left open: another signs in in the second, and the first goes to the door, in as neither; a reload changes nothing. Web Locks ' + locks, async (c) => {
    const a = wallet(), b = wallet(), [p, q] = await both(c, [a, b], locks); await press(p, 'Sign in'); await together(p); await typing(p); await press(q, 'Sign in');
    assert.equal(await says(p, /Welcome/), DOOR); await untouched(p); assert.equal((await together(q)).kind, 'own'); assert.equal(await whom(p), b.address); await until(async () => (await p.textContent('#dk-sign')).toLowerCase().includes(b.address.slice(0, 6)), 'the desk');
    await p.reload(); await p.evaluate(() => { location.hash = '#bunker'; }); assert.equal(await says(p, /Welcome/), DOOR); await sleep(1500); assert.equal(await says(p, /Welcome/), DOOR, 'nothing by itself'); await press(p, 'Look around'); assert.equal((await together(p)).kind, 'visitor'); await sleep(2500); assert.equal((await together(p)).kind, 'visitor', 'a visitor is left alone'); assert.equal((await together(q)).kind, 'own'); assert.equal(await whom(q), b.address); clean(p, q);
  });

  about('two tabs left open: the week is over, in the room and with the question on the screen: both go to the door', async (c) => {
    const a = wallet(), [p, q] = await both(c, [a, a], true); await press(p, 'Sign in'); await together(p); await q.reload(); await q.evaluate(() => { location.hash = '#bunker'; }); await asks(q); await wasOld(p); await sleep(2500); await sameGame(p);
    const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite'), db = new DatabaseSync(c.data); db.exec('PRAGMA busy_timeout = 3000; UPDATE passes SET until = 1'); db.close();
    assert.equal(await says(p, /Welcome/), DOOR); assert.equal(await says(q, /Welcome/), DOOR); clean(p, q);
  });

  about('in his own bunker with a number: signed in again he keeps both; as another, or signed out, the door, and his terminal as it was', async (c) => {
    await crowd(c, 16); const a = wallet(), b = wallet(), p = await open(c, [a]); await says(p, /Welcome/); await press(p, 'Sign in'); await alone(p); await says(p, /number 1/); await typing(p);
    await elsewhere(p, a); await sleep(4500); await sameGame(p); await untouched(p); await says(p, /[Nn]umber 1/); assert.equal(await frame(p).evaluate(() => window.__own.queue.ended), false, 'known again');
    await elsewhere(p, b); assert.equal(await says(p, /Welcome/), DOOR); await untouched(p); assert.equal(await whom(p), b.address);
    await press(p, 'Sign in'); await alone(p); await says(p, /[Nn]umber 1/); await untouched(p); assert.equal(await whom(p), a.address); await p.evaluate((w) => fetch('/sign-out', { method: 'POST', body: JSON.stringify({ wallet: w }) }), a.address); assert.equal(await says(p, /Welcome/), DOOR); await untouched(p); clean(p);
  });

  for (const locks of [true, false]) about('two tabs left open: signed out while whoever serves the page takes the question and never answers: both get to the door once it does. Web Locks ' + locks, async (c) => {
    const a = wallet(), [p, q] = await both(c, [a, a], locks); await press(p, 'Sign in'); await together(p); await typing(p); let hang = true; const heads = [0, 0]; for (const [i, x] of [p, q].entries()) await x.route(/\/bunker\//, (r) => { if (r.request().method() !== 'HEAD' || !hang) return r.continue(); heads[i]++; }); // (never answered)
    await press(q, 'Sign in'); await asks(q); await desk(q, 'dk-sign'); await until(() => heads[0] > 1 && heads[1] > 1, 'given up, and asked again', 25_000); await sameGame(p); await untouched(p); hang = false; assert.equal(await says(p, /Welcome/), DOOR); assert.equal(await says(q, /Welcome/), DOOR); await untouched(p); clean(p, q);
  });
  about('two tabs: signed out in the second, the line of the first goes: the door, not back in', async (c) => {
    const a = wallet(), p = await open(c, [a]); await says(p, /Welcome/); await press(p, 'Sign in'); await together(p);
    await p.evaluate((w) => fetch('/sign-out', { method: 'POST', body: JSON.stringify({ wallet: w }) }), a.address);
    p.line.cut(); assert.equal(await says(p, /Welcome/), DOOR); clean(p);
  });
  about('the server cannot say who is signed in as the page starts: still nobody but the one who is', async (c) => {
    const a = wallet(), b = wallet(), p = await open(c, [a]); dress(a, 1); dress(b, 2);
    await says(p, /Welcome/); await press(p, 'Sign in'); await allAs(p, a, 1); await elsewhere(p, b);
    let n = 0; await p.route('**/pass', (r) => (n++ ? r.continue() : r.fulfill({ status: 503, body: '{}' })));
    await p.reload(); await p.evaluate(() => { location.hash = '#bunker'; }); await allAs(p, b, 2); assert.ok(n > 1); clean(p);
  });
  about('queue: signed in as another in the second tab, a reload does not take the place that was waited for by the first', async (c) => {
    const all = await crowd(c, 16), a = wallet(), b = wallet(), p = await open(c, [a]); dress(a, 1); dress(b, 2);
    await says(p, /Welcome/); await press(p, 'Sign in'); await alone(p); await settled(p, alone); await says(p, /number 1/); await elsewhere(p, b);
    await p.reload(); await p.evaluate(() => { location.hash = '#bunker'; }); await alone(p); await until(async () => (await p.textContent('#dk-sign')).toLowerCase().includes(b.address.slice(0, 6)), 'the desk');
    for (const x of all.slice(0, 4)) x.send('{"type":"leave"}');
    await says(p, /\[Join the others\]/); await press(p, 'Join the others'); await allAs(p, b, 2); clean(p);
  });
  about('queue: signed in as another in the second tab, his turn comes in the same moment: the place is offered to neither', async (c) => {
    const all = await crowd(c, 16), a = wallet(), b = wallet(), p = await open(c, [a]); dress(a, 1); dress(b, 2);
    await says(p, /Welcome/); await press(p, 'Sign in'); await alone(p); await settled(p, alone); await says(p, /number 1/); await elsewhere(p, b);
    for (const x of all.slice(0, 4)) x.send('{"type":"leave"}');
    assert.equal(await says(p, /Welcome/), DOOR); assert.equal(await whom(p), b.address); clean(p);
  });
  about('own bunker after idling: signed in as another in the second tab, "Join the others" is as that one', async (c) => {
    const a = wallet(), b = wallet(), p = await open(c, [a]); dress(a, 1); dress(b, 2);
    await says(p, /Welcome/); await press(p, 'Sign in'); await together(p); await settled(p, together); await p.evaluate((ms) => { window.__skew = ms; }, 16 * MIN); await alone(p); await says(p, /You were away/);
    await elsewhere(p, b); await press(p, 'Join the others'); await allAs(p, b, 2); clean(p);
  });
  for (const locks of [true, false]) about('signed out, but the look at the pass after it fails: out all the same, Web Locks ' + locks, async (c) => {
    const a = wallet(), p = await open(c, [a]); await says(p, /Welcome/); if (!locks) await noLocks(p); await press(p, 'Sign in'); await together(p);
    let failed = 0; await p.route('**/sign-out', async (r) => { const response = await r.fetch(); await p.route('**/pass', (x) => (failed++ ? x.continue() : x.abort())); await r.fulfill({ response }); });
    await desk(p, 'dk-sign'); assert.equal(await says(p, /Welcome/), DOOR); assert.equal(await slip(p), ''); assert.equal(await whom(p), undefined); assert.ok(failed); clean(p);
  });

  about('two tabs: signed in as another in the second, "Forget me" in the first erases nobody, and game and desk both go on as the other', async (c) => {
    const [w, v] = [wallet(), wallet()], p = await open(c, [w, v]); await says(p, /Welcome/); await press(p, 'Sign in'); await together(p); await elsewhere(p, v); const both = rows(c).sort(); assert.equal(both.length, 2); await frame(p).evaluate(() => { window.__old = true; }); await desk(p, 'dk-forget'); await p.click('#bk-forget-y'); await says(p, /couldn't confirm/, slip); assert.deepEqual(rows(c).sort(), both);
    await until(() => frame(p).evaluate(() => !window.__old), 'the game starts again'); assert.equal((await together(p)).kind, 'own'); assert.equal(await whom(p), v.address); assert.match(await p.textContent('#dk-sign'), new RegExp('Sign out0x' + v.address.slice(2, 6), 'i')); await says(p, /Another wallet/, slip); assert.deepEqual(rows(c).sort(), both); clean(p);
  });

  about('two tabs: "Forget me" is done, but its answer comes after the other tab has signed in: that sign-in stays', async (c) => {
    const [w, v] = [wallet(), wallet()], p = await open(c, [w, v]); await says(p, /Welcome/); await press(p, 'Sign in'); await together(p); let free, there; const held = new Promise((ok) => { free = ok; }), reached = new Promise((ok) => { there = ok; }); await p.route('**/forget', async (r) => { const got = await r.fetch(); there(); await held; await r.fulfill({ response: got }); });
    await desk(p, 'dk-forget'); await p.click('#bk-forget-y'); await reached; await elsewhere(p, v); free(); await says(p, /been forgotten/); await sleep(500); assert.equal(await whom(p), v.address); assert.equal(rows(c).length, 1); assert.match(await p.textContent('#dk-sign'), /^Sign out/); clean(p);
  });

  // The server has let go of him, so the game asks for a new ticket. That answer comes as the page is starting again.
  for (const other of [true, false]) about(`"Forget me", and the game's own question answered only as the page is on its way out: he is told, and stands at the door${other ? ', also with another tab signed in by then' : ''}`, async (c) => {
    const [w, v] = [wallet(), wallet()], p = await open(c, [w, v]); await says(p, /Welcome/); await press(p, 'Sign in'); await together(p); let free, there, mark, settled; const held = new Promise((ok) => { free = ok; }), reached = new Promise((ok) => { there = ok; }), asked = new Promise((ok) => { mark = ok; }), signed = new Promise((ok) => { settled = ok; });
    await p.route('**/ticket', async (r) => { await signed; const got = await r.fetch(); mark(); await held; await sleep(150); await r.fulfill({ response: got }).catch(() => {}); });
    await p.route('**/forget', async (r) => { const got = await r.fetch(); there(); await held; await r.fulfill({ response: got }); }); await desk(p, 'dk-forget'); await p.click('#bk-forget-y'); await reached; if (other) await elsewhere(p, v); settled();
    assert.ok(await Promise.race([asked.then(() => true), sleep(10_000)]), 'the game asks'); free(); await says(p, /been forgotten/); await sleep(1500); assert.match(await notice(p), /been forgotten/); if (!other) assert.equal(await slip(p), ''); assert.equal(rows(c).length, other ? 1 : 0); clean(p);
  });

  about('on a phone: the page is dropped while the wallet asks; asked again only by a tap; everything can be read and reached', async (c) => {
    const w = wallet(), p = await open(c, [w], { size: PHONE }); await says(p, /Welcome/); assert.ok(await fits(p, '#bk-place button')); await shot(p, 'phone-door'); for (const [width, height, name] of [[812, 375, 'side'], [320, 568, 'small'], [768, 1024, 'tablet'], [1920, 1080, 'big']]) { await p.setViewportSize({ width, height }); await sleep(250); await shot(p, name + '-door'); assert.ok(await fits(p, '#bk-place button, #bk-desk-btn'), name); } await p.setViewportSize({ width: 390, height: 844 }); await press(p, 'What we keep'); await p.waitForSelector('#bk-keep[open]'); assert.ok(await fits(p, '#bk-keep button')); await shot(p, 'phone-keep'); await p.click('#bk-keep-f'); await p.waitForSelector('#bk-forget[open]'); assert.ok(await fits(p, '#bk-forget button')); await shot(p, 'phone-forget'); await p.click('#bk-forget-n');
    await p.evaluate(() => { window.__mode = 'never'; }); await press(p, 'Sign in'); assert.equal(await says(p, /Please sign in your wallet/), "Please sign in your wallet. It's gasless and sends no transaction. [Look around]"); await shot(p, 'phone-waiting'); await until(() => p.evaluate(() => window.__texts.length), 'asked');
    await p.reload(); await p.evaluate(() => { location.hash = '#bunker'; }); assert.equal(await says(p, /no longer valid/), 'That request is no longer valid. Please sign in again. [Sign in] [Look around] [What we keep]'); assert.deepEqual(await p.evaluate(() => window.__texts), []); await press(p, 'Sign in'); assert.equal((await together(p)).kind, 'own'); clean(p);
  });

  about('looking around while the wallet still asks: a visitor, and an answer that comes later changes nothing; a wrong one is refused', async (c) => {
    const [w, v] = [wallet(), wallet()], p = await open(c, [w, v]); await says(p, /Welcome/); await p.evaluate((a) => { window.__by = a; }, v.address); await press(p, 'Sign in'); assert.match(await says(p, /doesn't belong/), /^That signature doesn't belong to this wallet\. Please try again\./);
    await p.evaluate(() => { window.__by = undefined; window.__mode = 'never'; }); await press(p, 'Sign in'); await says(p, /Please sign/); await until(() => p.evaluate(() => !!window.__late), 'asked'); await press(p, 'Look around'); await together(p); await p.evaluate(() => window.__late()); await sleep(2000); assert.equal((await together(p)).kind, 'visitor'); assert.equal(rows(c).length, 0); clean(p);
  });

  about('full: signed in, he waits in his own bunker with his number, and his turn takes him in as himself; never moved while a signature waits', async (c) => {
    const all = await crowd(c, 16), w = wallet(), p = await open(c, [w]); await says(p, /Welcome/); await press(p, 'Sign in'); await alone(p); assert.match(await says(p, /number 1/), /^The shared bunker is full\. .* You are number 1 in the queue\. \[Leave the queue\]$/); all[0].send('{"type":"leave"}'); await says(p, /A place has opened/); await press(p, 'Join the others'); assert.equal((await together(p)).kind, 'own');
    await p.evaluate(() => { window.__mode = 'never'; }); await desk(p, 'dk-keep'); await p.click('#bk-keep-f'); await p.click('#bk-forget-y'); await says(p, /Please sign/, slip); await sleep(300); await p.evaluate((ms) => { window.__skew = ms; }, 40 * MIN); await sleep(2000); await together(p); assert.equal(await notice(p), ''); await p.evaluate(() => window.__late()); await says(p, /no longer valid|forgotten/); clean(p);
  });

  about('from his own bunker: signed out by the clock, he keeps it, and "Join the others" is the door', async (c) => {
    const w = wallet(), p = await open(c, [w]); await says(p, /Welcome/); await press(p, 'Sign in'); await together(p); await p.evaluate((ms) => { window.__skew = ms; }, 16 * MIN); await alone(p); await says(p, /You were away/); await p.evaluate(wallet => fetch('/sign-out', { method: 'POST', body: JSON.stringify({ wallet }) }), w.address); await press(p, 'Join the others'); await sleep(1500); await alone(p); await press(p, 'Join the others'); assert.equal(await says(p, /Welcome/), DOOR); await press(p, 'Sign in'); assert.equal((await together(p)).kind, 'own'); clean(p);
  });
});
