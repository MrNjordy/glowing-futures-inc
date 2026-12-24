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

const { WebSocket } = createRequire(new URL('../package.json', import.meta.url))('ws'), { ONLY: only, SHOTS } = process.env, MIN = 60_000; let dir, world;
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
    const w = wallet(), p = await open(c, [w]); world.employees.set(w.address, employee(Object.fromEntries('face skin hair colour eyes eyeColour brow nose age facial glasses hat build height outfit fabric trim boots walk idle mood'.split(' ').map((k) => [k, k === 'hat' ? 1 : 0]))));
    assert.equal(await says(p, /Welcome to the shared/), DOOR); assert.ok(await fits(p, '#bk-place button')); assert.ok(await p.evaluate(() => document.getElementById('bk-load').hidden)); assert.ok(await vault(p), 'the vault door, not a black screen'); await shot(p, 'door'); await sleep(1000); assert.deepEqual(await p.evaluate(() => window.__texts), [], 'nothing is asked by itself');
    await press(p, 'What we keep'); await p.waitForSelector('#bk-keep[open]'); assert.match(await p.textContent('#bk-keep'), /a random employee number, and your wallet address as a code/); assert.ok(await fits(p, '#bk-keep button')); await shot(p, 'keep'); await p.click('#bk-keep-x');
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
  about('two tabs: signed in as another in the second, "Forget me" in the first erases nobody, and game and desk both go on as the other', async (c) => {
    const [w, v] = [wallet(), wallet()], p = await open(c, [w, v]); await says(p, /Welcome/); await press(p, 'Sign in'); await together(p); await elsewhere(p, v); const both = rows(c).sort(); assert.equal(both.length, 2); await frame(p).evaluate(() => { window.__old = true; }); await desk(p, 'dk-forget'); await p.click('#bk-forget-y'); await says(p, /couldn't confirm/, slip); assert.deepEqual(rows(c).sort(), both);
    await until(() => frame(p).evaluate(() => !window.__old), 'the game starts again'); assert.equal((await together(p)).kind, 'own'); assert.equal(await whom(p), v.address); assert.match(await p.textContent('#dk-sign'), new RegExp('Sign out0x' + v.address.slice(2, 6), 'i')); await says(p, /Another wallet/, slip); assert.deepEqual(rows(c).sort(), both); clean(p);
  });

  about('two tabs: "Forget me" is done, but its answer comes after the other tab has signed in: that sign-in stays', async (c) => {
    const [w, v] = [wallet(), wallet()], p = await open(c, [w, v]); await says(p, /Welcome/); await press(p, 'Sign in'); await together(p); let free, there; const held = new Promise((ok) => { free = ok; }), reached = new Promise((ok) => { there = ok; }); await p.route('**/forget', async (r) => { const got = await r.fetch(); there(); await held; await r.fulfill({ response: got }); });
    await desk(p, 'dk-forget'); await p.click('#bk-forget-y'); await reached; await elsewhere(p, v); free(); await together(p); await sleep(500); assert.equal(await whom(p), v.address); assert.equal(rows(c).length, 1); assert.match(await p.textContent('#dk-sign'), /^Sign out/); clean(p);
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
    const w = wallet(), p = await open(c, [w]); await says(p, /Welcome/); await press(p, 'Sign in'); await together(p); await p.evaluate((ms) => { window.__skew = ms; }, 16 * MIN); await alone(p); await says(p, /You were away/); await p.evaluate(() => fetch('/sign-out', { method: 'POST' })); await press(p, 'Join the others'); await sleep(1500); await alone(p); await press(p, 'Join the others'); assert.equal(await says(p, /Welcome/), DOOR); await press(p, 'Sign in'); assert.equal((await together(p)).kind, 'own'); clean(p);
  });
});
