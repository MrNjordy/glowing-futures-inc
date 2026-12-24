// His own bunker when the shared one is full, away, or he was: the website with the shared game in its frame, in
// hidden Brave. No wallet but a pretend one that sends nothing anywhere. Run as two-browsers.test.mjs is.
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Case, PHONE, SITE, sleep } from './browsers.mjs';
import { PROTOCOL } from './lines.mjs';
import { website } from './website.mjs';

const { WebSocket } = createRequire(new URL('../package.json', import.meta.url))('ws');
const { ONLY: only, SHOTS, WORLD_SOLO: SOLO } = process.env, MIN = 60_000;
let dir;
const about = (name, f) => test(name, { skip: only && !new RegExp(only).test(name) && 'not asked for' }, async () => { const c = new Case(); try { await c.start({ site: join(dir, 'site') }); await f(c); } finally { await c.close(); } });
const shot = (p, name) => SHOTS && p.screenshot({ path: `${SHOTS}/private-${name}.png` });

/** In every frame: a clock that can be put on, and nobody looking when the test says so. Outside: a wallet that waits for the test. */
const INIT = () => {
  const real = Date.now.bind(Date), top = window.top; top.__skew ??= 0; Date.now = () => real() + top.__skew;
  Object.defineProperty(document, 'hidden', { get: () => !!top.__hidden }); Object.defineProperty(document, 'visibilityState', { get: () => (top.__hidden ? 'hidden' : 'visible') });
  if (window !== top) { window.addEventListener('message', (e) => (top.__toGame ??= []).push(e.data?.type)); return; }
  window.__asked = []; window.GFWallet = { address: () => null, open() {}, send: () => new Promise((ok, no) => window.__asked.push({ ok, no })) };
};
const open = async (c, as, { hash = '#bunker', ...o } = {}) => { const p = await c.open(as, { init: INIT, heard: (q) => q.route(/assets\/wallet\/wallet\.js/, (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.dispatchEvent(new Event("wallet-ready"));' })), ...o }); await p.waitForFunction(() => !!document.getElementById('bunker')); await p.evaluate((h) => { location.hash = h; }, hash); return p; };
const frame = (p) => p.frames().find((f) => f !== p.mainFrame() && /\/bunker\//.test(f.url()));
/** Until something is so in the game's frame, which may be starting again just then. */
const inGame = async (p, f, arg, ms = 30_000) => { const end = Date.now() + ms; let why; for (;;) { try { const got = await frame(p)?.evaluate(f, arg); if (got) return got; why = got; } catch (e) { why = e.message; } if (Date.now() > end) throw new Error(`never: ${f} ${JSON.stringify(arg)} (${why}) ${await notice(p)} ${p.errors}`); await sleep(60); } };
const together = (p, room, ms) => inGame(p, (r) => { const s = window.__bunker, w = window.__world; return !!s && !!w && !s.entering && !s.hold && w.session.phase === 'here' && w.session.whole && !w.session.between && (!r || (s.room.id === r && w.session.room === r)); }, room, ms);
const alone = (p, room, ms) => inGame(p, (r) => { const s = window.__bunker; return !!s && !window.__world && !!window.__own && !s.entering && !s.hold && (!r || s.room.id === r); }, room, ms);
const notice = (p) => p.evaluate(() => { const n = document.getElementById('bk-place'); return !n || n.hidden ? '' : n.firstChild.textContent + [...n.querySelectorAll('button')].map((b) => ` [${b.textContent}]`).join(''); });
const says = async (p, what, ms = 15_000) => { const end = Date.now() + ms; for (;;) { const n = await notice(p); if (what.test(n)) return n; if (Date.now() > end) assert.match(n, what); await sleep(60); } };
const press = (p, text) => p.locator('#bk-place button', { hasText: text }).click();
const skew = (p, ms) => p.evaluate((ms) => { window.__skew = ms; }, ms);
const look = (p, on) => p.evaluate((h) => { window.__hidden = h; document.dispatchEvent(new Event('visibilitychange')); const f = document.getElementById('bk-frame').contentDocument; f.dispatchEvent(new (f.defaultView.Event)('visibilitychange')); }, !on);
const openNow = (p) => p.evaluate(() => ['mc', 'pb', 'fh', 'vd', 'rc', 'dk'].filter((id) => !document.getElementById(id).hidden).join());
/** Whether a click there would reach it. */
const reach = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s), r = e.getBoundingClientRect(), hit = document.elementFromPoint(r.x + r.width / 2, r.y + Math.min(20, r.height / 2)); return !!hit && e.contains(hit); }, sel);
/** Others in the bunker, who only stand there. */
const crowd = async (c, n) => { const own = `127.0.0.1:${c.port}`, all = []; for (let i = 0; i < n; i++) { const { ticket } = await (await fetch(`http://${own}/ticket`, { method: 'POST', headers: { origin: `http://${own}` }, body: '{}' })).json(), ws = new WebSocket(`ws://${own}/world`, { headers: { origin: `http://${own}` } }); await new Promise((ok) => ws.on('open', ok)); ws.send(JSON.stringify({ type: 'hello', v: PROTOCOL, ticket })); await new Promise((ok) => ws.once('message', ok)); ws.go = () => ws.send('{"type":"leave"}'); all.push(ws); } return all; };
const clean = (...l) => { for (const p of l) assert.deepEqual(p.errors.filter((e) => !/Analytics SDK/.test(e)), []); };

describe('his own bunker', { concurrency: 3, skip: !SITE && 'set WORLD_SITE to the shared build' }, () => {
  before(() => { dir = mkdtempSync(join(tmpdir(), 'world-website-')); website(SITE, join(dir, 'site')); if (SOLO) website(SOLO, join(dir, 'solo')); });
  after(() => rmSync(dir, { recursive: true, force: true }));

  about('full: his own bunker opens, with a number, everything within reach; his turn comes, and only his click takes him in', async (c) => {
    const all = await crowd(c, 16), p = await open(c, 'alice', { hash: '#bunker/mine/shift' }); await alone(p, 'mine'); assert.equal(await says(p, /number 1/), 'The shared bunker is full. Management has provided a private one. Everything works here. You are number 1 in the queue. [Leave the queue]');
    assert.equal(await openNow(p), 'mc'); assert.ok(await reach(p, '#mc header .mc-plate')); await shot(p, 'full');
    all[0].go(); assert.equal(await says(p, /A place has opened/), 'A place has opened in the shared bunker. It is yours for 60 seconds. [Join the others] [Not now]'); await shot(p, 'offer'); await sleep(2500); await alone(p, 'mine');
    await press(p, 'Join the others'); await together(p, 'mine'); assert.equal(await notice(p), ''); assert.equal(await openNow(p), 'mc'); clean(p);
  });

  about('on a phone: the notice over a terminal, the small one without', async (c) => {
    await crowd(c, 16); const p = await open(c, 'bob', { size: PHONE, hash: '#bunker/pension/pension' }); await alone(p, 'pension'); await says(p, /You are number 1 in the queue/); await shot(p, 'phone-full'); assert.ok(await reach(p, '#pb [data-close]')); assert.ok(await reach(p, '#bk-place button'));
    await says(p, /^Private bunker\. Number 1 in the queue\./, 25_000); await p.evaluate(() => document.querySelector('#pb [data-close]').click()); await sleep(800); await shot(p, 'phone-small'); assert.ok(await frame(p).evaluate(() => { const a = document.getElementById('act'), r = a.getBoundingClientRect(), n = window.top.document.getElementById('bk-place').getBoundingClientRect(); return a.hidden || r.left >= n.right || r.right <= n.left || r.top >= n.bottom || r.bottom <= n.top; }), 'the round button is free'); await press(p, 'Leave the queue'); assert.equal(await says(p, /^Private bunker\. \[/), 'Private bunker. [Join the others]'); clean(p);
  });

  about('idle with nothing open: a warning, which a click ends; then his own bunker, the same room, and his place free', async (c) => {
    const p = await open(c, 'alice', { hash: '#bunker/west' }); await together(p, 'west'); const all = await crowd(c, 15), q = await open(c, 'bob'); await alone(q); await says(q, /number 1/);
    await p.keyboard.press('Shift'); // (his minutes count from here, however long the others took to come in)
    await skew(p, 14 * MIN + 5000); assert.equal(await says(p, /Still with us/), 'Still with us, employee? Click or take a step within 60 seconds to keep your place.'); await shot(p, 'warning'); await p.mouse.click(640, 420); await says(p, /^$/); await sleep(500); await together(p, 'west');
    await skew(p, 30 * MIN); await alone(p, 'west'); assert.equal(await says(p, /You were away/), 'You were away, so your place is free for a colleague. Management has provided a private bunker. Everything works here. [Join the others]'); await shot(p, 'idle');
    await says(q, /A place has opened/); await sleep(1500); await alone(p, 'west'); await press(p, 'Join the others'); await says(p, /Number 1/); await alone(p, 'west'); await shot(p, 'small');
    all[4].go(); await says(p, /A place has opened/); await press(p, 'Join the others'); await together(p, 'west'); clean(p, q);
  });

  about('with a terminal open: what he types there counts; moved, it is still open, in the same room, with every word in it', async (c) => {
    const p = await open(c, 'alice', { hash: '#bunker/mine/shift' }); await together(p, 'mine'); assert.equal(await openNow(p), 'mc'); const box = p.locator('#mc #m-msg'); await box.click();
    for (const m of [14, 28, 42]) { await skew(p, m * MIN); await p.keyboard.type('caps '); await sleep(1200); } await together(p, 'mine'); assert.equal(await notice(p), ''); const typed = await box.inputValue(); assert.match(typed, /caps caps caps/);
    await p.evaluate(() => { document.getElementById('mc').__same = true; }); await skew(p, 56 * MIN + 5000); await says(p, /Still with us/); assert.ok(await reach(p, '#bk-place')); await shot(p, 'warning-terminal'); await skew(p, 58 * MIN); await alone(p, 'mine');
    await says(p, /You were away/); assert.equal(await openNow(p), 'mc'); assert.equal(await box.inputValue(), typed); assert.equal(await p.evaluate(() => document.getElementById('mc').__same), true); await inGame(p, () => { const s = window.__bunker; return Math.hypot(s.pos.x - s.here.x, s.pos.y - s.here.y) < 1; }); await shot(p, 'idle-terminal');
    await press(p, 'Join the others'); await together(p, 'mine'); assert.equal(await openNow(p), 'mc'); assert.equal(await box.inputValue(), typed); clean(p);
  });

  about('something waits in his wallet: not moved for hours; once it is answered, the full time again', async (c) => {
    const p = await open(c, 'alice', { hash: '#bunker/pension/pension' }); await together(p, 'pension'); await p.evaluate(() => { window.GFWallet.send({ to: '0x' + '1'.repeat(40), data: '0x' }).catch(() => {}); }); await sleep(300);
    await skew(p, 180 * MIN); await sleep(1500); await together(p, 'pension'); assert.equal(await notice(p), ''); await p.evaluate(() => window.__asked[0].no(new Error('rejected'))); await sleep(500); await skew(p, 194 * MIN - 5000); await sleep(600); assert.equal(await notice(p), ''); await together(p, 'pension');
    // The line goes for good while another waits: the screen stays until that is done.
    await p.evaluate(() => { window.GFWallet.send({ to: '0x' + '1'.repeat(40), data: '0x' }).catch(() => {}); }); await sleep(300); p.line.gone(true); await sleep(33_000); assert.ok(await frame(p).evaluate(() => !!window.__world)); await p.evaluate(() => window.__asked[1].ok('0x1')); await alone(p, 'pension'); await says(p, /The line to the shared bunker is down/); clean(p);
  });

  about('nobody looking: his place is free at once, his own bunker opens when he looks', async (c) => {
    const p = await open(c, 'alice'); await together(p, 'lobby'); const all = await crowd(c, 15), q = await open(c, 'bob'); void all; await alone(q); await says(q, /number 1/); await look(p, false); await skew(p, 16 * MIN); await says(q, /A place has opened/); await sleep(1500); assert.ok(await frame(p).evaluate(() => !!window.__world)); await look(p, true); await alone(p, 'lobby'); await says(p, /You were away/); clean(p, q);
  });

  about('the server is away: at the door, and later; back again, he is offered a place and not moved', async (c) => {
    const p = await open(c, 'alice', { hash: '#bunker/west' }); await together(p, 'west'); p.line.gone(true); const at = Date.now(); await alone(p, 'west', 60_000); const took = Date.now() - at; console.log('  his own bunker after', took, 'ms without the line'); assert.ok(took > 29_000 && took < 45_000);
    assert.equal(await says(p, /The line/), 'The line to the shared bunker is down. Management has provided a private one. Everything works here.'); await shot(p, 'down'); p.line.gone(false); await says(p, /A place has opened/, 40_000); await sleep(1000); await alone(p, 'west'); await press(p, 'Not now'); await says(p, /^Private bunker\. \[Join the others\]/); clean(p);
  });
  about('the server is away from the first', async (c) => { const p = await c.open('bob', { init: INIT }); p.line.gone(true); await p.goto(p.url_ + '#bunker', { waitUntil: 'commit' }); await p.reload({ waitUntil: 'commit' }); const at = Date.now(); await alone(p, 'lobby', 60_000); console.log('  at the door', Date.now() - at, 'ms'); await says(p, /The line to the shared bunker is down/); assert.ok(await reach(p, '#bk-desk-btn')); clean(p); });

  // Mining and staking wait for nobody: our server takes every question and answers none.
  for (const [name, size] of [['a computer', undefined], ['a phone', PHONE], ['a phone on its side', { ...PHONE, viewport: { width: 780, height: 390 } }]]) about(`the server never answers, on ${name}: the Service Desk is above the loading screen, and what is opened there stays open`, async (c) => {
    const heard = async (q) => { for (const url of ['**/ticket', '**/pass']) await q.route(url, () => {}); await q.route(/assets\/wallet\/wallet\.js/, (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.dispatchEvent(new Event("wallet-ready"));' })); };
    const p = await open(c, undefined, { heard, ...(size && { size }) }), line = () => p.evaluate(() => { const e = document.getElementById('bk-load-d'); return e.getClientRects().length ? e.textContent : ''; }), end = Date.now() + 15_000;
    while (!(await reach(p, '#bk-desk-btn'))) { assert.ok(Date.now() < end, 'the button'); await sleep(50); } assert.equal(await p.evaluate(() => document.getElementById('bk-load').hidden), false, 'while it loads'); assert.equal(await line(), '', 'not said at once'); await shot(p, `slow-${name}-0`);
    while (!(await line())) { assert.ok(Date.now() < end, 'said'); await sleep(50); } assert.equal(await line(), 'The bunker is slow to answer. The Service Desk is open.'); await shot(p, `slow-${name}`);
    assert.ok(await p.evaluate(() => { const b = document.getElementById('bk-desk-btn').getBoundingClientRect(); return [...document.querySelectorAll('.bk-load-in > p:not([hidden])')].every((e) => { const g = document.createRange(); g.selectNodeContents(e); const r = g.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && (r.right <= b.left || r.left >= b.right || r.bottom <= b.top || r.top >= b.bottom); }); }), 'neither covers the other');
    await p.click('#bk-desk-btn'); assert.ok(await reach(p, '#dk header')); await p.locator('#dk-list button', { hasText: 'Shift Console' }).first().click(); assert.equal(await openNow(p), 'mc'); assert.equal(await p.evaluate(() => document.getElementById('bk-load').hidden), false); assert.ok(await reach(p, '#mc header .mc-plate')); await p.locator('#mc #m-msg').click(); await p.keyboard.type('caps'); await shot(p, `slow-${name}-terminal`);
    await alone(p, 'mine', 60_000); assert.equal(await openNow(p), 'mc'); assert.equal(await p.locator('#mc #m-msg').inputValue(), 'caps'); assert.equal(await line(), ''); clean(p);
  });

  about('the page itself can\'t come back: it is not let go of', async (c) => { const p = await open(c, 'alice'); await together(p, 'lobby'); await c.kill('SIGKILL'); await sleep(36_000); assert.ok(await frame(p).evaluate(() => !!window.__world)); await c.start({ port: c.port, data: c.data, site: join(dir, 'site') }); await alone(p, 'lobby', 40_000); });

  for (const locks of [true, false]) about(`the page's host takes the question and never answers, in two tabs: given up after a while and asked again; well again, both go on. Web Locks ${locks}`, async (c) => {
    const heard = async (q) => { q.heads = 0; if (!locks) await q.addInitScript(() => Object.defineProperty(navigator, 'locks', { value: undefined })); await q.route(/assets\/wallet\/wallet\.js/, (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.dispatchEvent(new Event("wallet-ready"));' })); await q.route(/\/bunker\//, (r) => { if (r.request().method() !== 'HEAD' || !c.hang) return r.continue(); q.heads++; }); };
    const p = await open(c, 'alice', { hash: '#bunker/mine/shift', heard }); await together(p, 'mine'); const q = await p.ctx.newPage(); q.errors = []; q.on('pageerror', (e) => q.errors.push(e.message)); await q.addInitScript(INIT); await heard(q); await q.goto(p.url_.replace('alice', 'bob') + '#bunker/west'); await together(q, 'west');
    for (const x of [p, q]) assert.equal(await frame(x).evaluate(() => !!navigator.locks), locks);
    await p.locator('#mc #m-msg').click(); await p.keyboard.type('caps'); c.hang = true; p.line.gone(true); const end = Date.now() + 60_000; while (p.heads < 2 || q.heads < 2) { assert.ok(Date.now() < end, `asked again: ${p.heads} ${q.heads}`); await sleep(100); }
    for (const x of [p, q]) assert.ok(await frame(x).evaluate(() => !!window.__world), 'not let go of meanwhile'); assert.equal(await openNow(p), 'mc'); c.hang = false; await Promise.all([alone(p, 'mine'), alone(q, 'west')]); assert.equal(await openNow(p), 'mc'); assert.equal(await p.locator('#mc #m-msg').inputValue(), 'caps'); clean(p, q);
  });

  about('already here in another tab: the question can be read, and the terminals reached', async (c) => { const a = await open(c, 'alice'); await together(a, 'lobby'); const p = await open(c, 'alice'); await inGame(p, () => /already on shift in another tab/.test(document.getElementById('line')?.innerText)); await sleep(300); assert.ok(await p.evaluate(() => document.getElementById('bk-load').hidden)); assert.ok(await reach(p, '#bk-desk-btn')); await frame(p).locator('#line button').click(); await together(p); clean(p); });

  about('every terminal from the Service Desk, in the shared bunker: he goes to its room and walks up to it', async (c) => {
    const p = await open(c, 'alice'); await together(p, 'lobby');
    for (const [id, room, name] of [['shift', 'mine', 'Shift Console'], ['pension', 'pension'], ['farm', 'hydroponics'], ['vault', 'vault'], ['bonds', 'reactor']]) {
      void name; await p.evaluate((h) => { location.hash = h; }, `#bunker/${room}/${id}`); await together(p, room); assert.notEqual(await openNow(p), ''); await inGame(p, () => !window.__bunker.path.length && window.__bunker.called_ !== undefined); await sleep(400);
      const far = await inGame(p, () => { const s = window.__bunker, w = window.__world.session; return { apart: Math.hypot(s.pos.x - w.pose.x, s.pos.y - w.pose.y), called: s.called_ }; }); assert.ok(far.apart < 0.4, JSON.stringify(far)); console.log('  ', id, JSON.stringify(far)); await shot(p, 'shared-' + id);
      assert.equal(await p.evaluate(() => location.hash), `#bunker/${room}/${id}`);
    } clean(p);
  });

  about('without the website round it', async (c) => {
    const all = await crowd(c, 16), p = await c.open('alice', { init: INIT }); await p.goto(p.url_.replace('/?', '/bunker/?')); const words = () => p.evaluate(() => { const n = document.getElementById('place'); return n?.hidden ? '' : n?.innerText; }); await p.waitForFunction(() => /You are number 1 in the queue/.test(document.getElementById('place')?.innerText) && window.__bunker && !window.__bunker.entering, null, { timeout: 30_000 }); await shot(p, 'bare-full');
    all[3].go(); await p.waitForFunction(() => /A place has opened/.test(document.getElementById('place').innerText)); await p.locator('#place button', { hasText: 'Join the others' }).click(); await p.waitForFunction(() => window.__world?.session.phase === 'here' && window.__bunker, null, { timeout: 30_000 }); assert.equal(await words(), ''); clean(p);
  });

  about('the graphics taken away: it starts again in the same room, his place and the terminal still his', async (c) => {
    const p = await open(c, 'alice', { hash: '#bunker/mine/shift' }); await together(p, 'mine'); await p.locator('#mc #m-msg').click(); await p.keyboard.type('kept'); const me = await inGame(p, () => window.__world.session.self); await frame(p).evaluate(() => { window.__before = true; });
    await frame(p).evaluate(() => { const gl = window.__world.game.renderer.gl; gl.getExtension('WEBGL_lose_context').loseContext(); });
    await inGame(p, () => !window.__before); await together(p, 'mine'); assert.equal(await inGame(p, () => window.__world.session.self), me); assert.equal(await openNow(p), 'mc'); assert.equal(await p.locator('#mc #m-msg').inputValue(), 'kept'); clean(p);
  });

  test('the ordinary game in the website: none of this', { skip: (!SOLO && 'set WORLD_SOLO to an ordinary build') || (only && !/ordinary/.test(only) && 'not asked for') }, async () => {
    const c = new Case(); try { await c.start({ site: join(dir, 'solo') }); const p = await open(c, undefined), asked = []; p.on('request', (r) => { if (/\/(world|ticket)$/.test(r.url())) asked.push(r.url()); }); p.on('websocket', (w) => asked.push(w.url())); await inGame(p, () => !!window.__bunker && !window.__bunker.entering);
      await p.mouse.click(640, 420); await p.evaluate(() => { location.hash = '#bunker/mine/shift'; }); await inGame(p, () => window.__bunker.room.id === 'mine' && !window.__bunker.entering); await p.locator('#mc #m-msg').click(); await p.keyboard.type('hello'); await p.evaluate(() => { window.GFWallet.send({ to: '0x' + '1'.repeat(40), data: '0x' }).catch(() => {}); }); await skew(p, 60 * MIN); await sleep(1500);
      assert.equal(await notice(p), ''); assert.deepEqual(asked, []); const heard = await p.evaluate(() => [...new Set(window.__toGame)]); assert.ok(!heard.some((t) => ['active', 'busy', 'pressed'].includes(t)), String(heard)); assert.ok(heard.includes('panel')); await inGame(p, () => window.__bunker.room.id === 'mine'); clean(p); } finally { await c.close(); }
  });
});
