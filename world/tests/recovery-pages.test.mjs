// Losing the line and getting back, in real pages (hidden Brave), two at a time. Run as
// two-browsers.test.mjs is; the cases a page meets without anything drawn are in recovery.test.mjs.
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { Case, inside, PHONE, SITE, sleep, state } from './browsers.mjs';
import { load } from './harness-more.mjs';

const only = process.env.ONLY;
const about = (name, f) => test(name, { skip: only && !new RegExp(only).test(name) && 'not asked for', timeout: 180_000 }, async () => { const c = new Case(); try { await f(c); } finally { await c.close(); } });
const until = async (f, what, ms = 10_000) => { for (const end = Date.now() + ms; ;) { const v = await f(); if (v) return v; assert.ok(Date.now() < end, 'never: ' + what); await sleep(40); } };
const phase = (p, want, ms) => until(async () => (await p.evaluate(() => window.__world?.session.phase)) === want, want, ms);
const clean = (...pages) => { for (const p of pages) assert.deepEqual(p.errors, []); };
const sign = async (p) => (await state(p)).sign;
/** The screen, the address and the world agree, nothing is in the way, and he can walk. */
const sound = async (p, room) => {
  const s = await until(async () => { const q = await state(p); return q.room === room && q.world === room && !q.frozen && !q.fade && !q.ride && !q.hold && Math.hypot(q.at.x - q.pose.x, q.at.y - q.pose.y) <= 0.05 && q; }, 'settled in ' + room, 8000).catch(async (e) => { throw new Error(`${e.message} ${JSON.stringify(await state(p))}`); });
  assert.equal(s.url, room); assert.ok(!s.others.some((o) => o.id === s.self)); return s;
};
const walks = async (p) => { const { at } = await state(p); for (const [x, y] of [[0.8, 0.3], [-0.8, 0.3], [0, 0.9]]) { if (!await p.evaluate(([x, y]) => window.__bunker.walkTo({ x, y }), [at.x + x, at.y + y])) continue; await sleep(900); const s = await state(p); if (Math.hypot(s.at.x - at.x, s.at.y - at.y) > 0.3) { await until(async () => { const q = await state(p); return Math.hypot(q.at.x - q.pose.x, q.at.y - q.pose.y) < 0.05; }, 'the world agrees'); return; } } assert.fail('he can\'t walk'); };
const through = async (p, to) => { await p.waitForFunction((to) => !window.__bunker.entering && window.__bunker.beside.some((b) => b.id === to), to, { timeout: 15_000 }); await p.evaluate((to) => { const s = window.__bunker; s.goThrough(s.doors.find((d) => d.link.to === to).link); }, to); await inside(p, to, 15_000); };
const map = async (p, name) => { await p.click('#map-btn'); await p.click(`#map-view button.place:has-text("${name}")`); };
const lose = (p) => { p.line.off = true; p.line.cut(); }, find = (p) => { p.line.off = false; };
const lift = async (p, n) => { await p.evaluate(() => window.__bunker.interact.list.find((e) => e.name === 'Elevator').use()); await p.waitForSelector('#lift:not([hidden])'); await p.evaluate((n) => [...document.querySelectorAll('#lift .btn')].find((b) => b.querySelector('i').textContent === n).click(), n); };
const hide = (p, on) => p.evaluate((on) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => on }); document.dispatchEvent(new Event('visibilitychange')); }, on);
/** Every frame of news from now on, and when: [ms, the tick, the staff, Doris and the cat]. */
const news = (p) => p.evaluate(() => { const t = window.__world.timeline, f = t.frame.bind(t); window.__news = []; t.frame = (tick, now, people) => { const all = [...people]; window.__news.push([performance.timeOrigin + performance.now(), tick, all.filter((a) => a.kind !== 'human').map(({ id, x, y, facing, busy, home }) => ({ id, x, y, facing, busy, home })).sort((a, b) => (a.id < b.id ? -1 : 1))]); return f(tick, now, all); }; });
const heard = (p) => p.evaluate(() => window.__news);
const rows = (path, sql) => { const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite'), db = new DatabaseSync(path, { readOnly: true }); try { return db.prepare(sql).all(); } finally { db.close(); } };

describe('getting back, in pages', { concurrency: 3, skip: !SITE && 'set WORLD_SITE to the shared build' }, () => {
  about('the map left open while he is away too long: he is in the Lobby, and so is the map', async (c) => {
    await c.start(); const a = await c.open('alice'); await inside(a); await through(a, 'west'); await sleep(500); lose(a); await phase(a, 'down'); await a.click('#map-btn'); assert.equal(await a.isVisible('#map-view'), true);
    await sleep(17_000); find(a); await phase(a, 'here', 14_000); await inside(a, 'lobby', 15_000); await sleep(500); assert.equal(await a.isVisible('#map-view'), false, 'a map of where he was');
    await sound(a, 'lobby'); await a.click('#map-btn'); assert.match(await a.evaluate(() => document.querySelector('#map-view .here')?.textContent ?? ''), /lobby/i); await a.keyboard.press('Escape'); await walks(a); clean(a);
  });

  about('back pressed on a journey that the line cut short: he is not taken there later', async (c) => {
    await c.start(); const a = await c.open('alice', { line: { delay: 150 } }); await inside(a); await through(a, 'west'); await sleep(2500);
    await map(a, 'PENSION OFFICE'); await inside(a, 'pension', 15_000); await sleep(2500);
    // On the way to the Mine he asks for the last room instead, and the line goes.
    await map(a, 'MINE SHAFT'); await sleep(60); await a.evaluate(() => history.back()); await sleep(60); lose(a); await phase(a, 'down'); await sleep(17_000); find(a); await phase(a, 'here', 14_000);
    await inside(a, 'lobby', 15_000); await sleep(4000); await sound(a, 'lobby'); await walks(a); clean(a);
  });

  about('the same, and the line goes again before he looks: still told, for as long, and once', async (c) => {
    await c.start(); const a = await c.open('alice'); await inside(a); await through(a, 'west'); await hide(a, true); lose(a); await phase(a, 'down'); await sleep(17_000); find(a); await phase(a, 'here', 14_000); const { self } = await state(a);
    for (const off of [0, 3000]) { await sleep(500); lose(a); await phase(a, 'down'); await sleep(off); find(a); await phase(a, 'here', 14_000); } await sleep(8000); assert.equal((await state(a)).self, self);
    await hide(a, false); await sleep(200); assert.match(await sign(a), /Connection restored\. Please report to the Lobby\./); await sleep(5000); assert.match(await sign(a), /Connection restored/); await sleep(1500); assert.equal(await sign(a), '');
    lose(a); await phase(a, 'down'); find(a); await phase(a, 'here', 14_000); await sleep(300); assert.equal(await sign(a), ''); await sound(a, 'lobby'); await walks(a); clean(a);
  });

  for (const lost of [false, true]) about(`told to report to the Lobby, he goes to the Mine ${lost ? 'and the answer is lost with the line' : 'and looks away on the way'}: not told so there`, async (c) => {
    await c.start(); const a = await c.open('alice'); await inside(a); await through(a, 'west'); await hide(a, true); lose(a); await phase(a, 'down'); await sleep(17_000); find(a); await phase(a, 'here', 14_000); await inside(a, 'lobby', 15_000); await sleep(2500);
    // Where the world puts him, what the sign says there and then (once he is in, if the line went), and that he has asked to go.
    await a.evaluate(() => { const { session } = window.__world, { o } = session, { placed, phase } = o, line = document.getElementById('line'), says = () => (line.hidden ? '' : line.innerText); window.__placed = []; window.__in = []; o.placed = (p) => { placed(p); window.__placed.push([session.room, p.back]); if (session.phase === 'here') window.__in.push(says()); }; o.phase = (p) => { phase(p); if (p === 'here') window.__in.push(says()); }; const { send } = WebSocket.prototype; WebSocket.prototype.send = function (t) { send.call(this, t); if (String(t).includes('"travel"')) window.__asked = true; }; });
    await hide(a, false); await sleep(300); assert.match(await sign(a), /Connection restored\. Please report to the Lobby\./);
    a.line.delay = lost ? 600 : 150; await map(a, 'MINE SHAFT'); await until(() => a.evaluate(() => window.__asked), 'asked', 5000);
    // (There by 600 ms, dealt with by 700, and he would hear of it at 1200.)
    if (lost) { await sleep(900); assert.deepEqual(await a.evaluate(() => window.__placed), []); lose(a); a.line.delay = 0; await phase(a, 'down'); find(a); } else { await hide(a, true); assert.deepEqual(await a.evaluate(() => window.__placed), []); }
    await until(() => a.evaluate(() => window.__in.length), 'in', 14_000); assert.deepEqual(await a.evaluate(() => [window.__placed, window.__in]), [[['mine', lost]], ['']]);
    await inside(a, 'mine', 15_000); assert.equal(await sign(a), ''); await sleep(1500); await hide(a, false); for (let i = 0; i < 14; i++) { assert.equal(await sign(a), ''); await sleep(500); }
    a.line.delay = 0; lose(a); await phase(a, 'down'); find(a); await phase(a, 'here', 14_000); await sleep(300); assert.equal(await sign(a), ''); await sound(a, 'mine'); await walks(a); clean(a);
  });

  about('back in the Lobby while the page was out of sight: told why when he looks', async (c) => {
    await c.start(); const a = await c.open('alice', { size: PHONE }); await inside(a); await through(a, 'west'); lose(a); await phase(a, 'down'); await hide(a, true); await sleep(17_000); find(a); await phase(a, 'here', 14_000); await sleep(8000);
    await hide(a, false); await sleep(200); assert.match(await sign(a), /Connection restored\. Please report to the Lobby\./); await sleep(6500); assert.equal(await sign(a), ''); await sound(a, 'lobby'); clean(a);
  });

  about('a way to walk and a key held when the line goes: he stands, and does not set off by himself', async (c) => {
    await c.start(); const [a, b] = await Promise.all([c.open('alice'), c.open('bob')]); await Promise.all([inside(a), inside(b)]);
    await a.evaluate(() => window.__bunker.walkTo({ x: 16, y: 9 })); await sleep(300); lose(a); await phase(a, 'down'); const { at } = await state(a); await sleep(2500); find(a); await phase(a, 'here', 8000); await sleep(1500); let s = await sound(a, 'lobby'); assert.ok(Math.hypot(s.at.x - at.x, s.at.y - at.y) < 1.1, `${JSON.stringify([at, s.at])}`);
    const still = await b.evaluate(() => [...window.__world.session.actors.values()].filter((x) => x.kind === 'human').every((x) => !x.moving)); assert.equal(still, true);
    // A bell he was on his way to is not rung afterwards.
    assert.equal(await a.evaluate(() => { const i = window.__bunker.interact; return !i.pending; }), true); await walks(a); clean(a, b);
  });

  about('the elevator: the server goes during the ride, and the line while its doors are shut', async (c) => {
    await c.start(); const a = await c.open('alice', { line: { delay: 100 } }); await inside(a); const { port, data } = c;
    const at = async () => { await until(() => a.evaluate(() => window.__bunker.walkTo({ x: 18, y: 1.2 })), 'a way'); await until(async () => { const q = await state(a); return Math.hypot(q.at.x - 18, q.at.y - 1.2) < 0.3; }, 'at the elevator'); await sleep(500); };
    // Killed and started again while he rides: the world has him in the middle of the Lobby.
    await at(); await lift(a, '1'); await sleep(1200); assert.equal((await state(a)).hold, true); await c.kill('SIGKILL'); await c.start({ data, port }); await phase(a, 'here', 14_000); await until(async () => { const q = await state(a); return !q.hold && !q.ride; }, 'let out', 15_000); await sleep(1500); await sound(a, 'lobby'); await walks(a);
    // The line goes just as he asks to be let out below.
    await at(); await lift(a, '1'); await a.waitForFunction(() => window.__world.session.between, undefined, { timeout: 12_000, polling: 5 }); lose(a); await phase(a, 'down'); await sleep(1500); find(a); await phase(a, 'here', 8000); await until(async () => { const q = await state(a); return !q.hold && !q.ride && !q.fade; }, 'let out', 15_000); await sleep(1500); const { world } = await state(a); await sound(a, world); await walks(a); clean(a);
  });

  about('silent to the very end: Bob is not kept waiting, a remembered employee is, a visitor is not', async (c) => {
    await c.start(); const [a, d, b] = await Promise.all([c.open('alice'), c.open('carol'), c.open('bob')]); await Promise.all([a, b, d].map((p) => inside(p))); await until(async () => (await state(b)).others.length === 2, 'three'); await news(b); await sleep(7000); // (by then the server has closed the lines the pictures came down: only the socket is left to go silent)
     const ids = (await state(b)).others.map((o) => o.id);
    const from = Date.now(); for (const p of [a, d]) { p.line.off = true; p.line.silence(); } await phase(a, 'down', 5000); await until(async () => !(await state(b)).others.length, 'both gone', 30_000); const took = Date.now() - from; assert.ok(took > 19_500 && took < 27_000, `${took} ms`);
    const times = (await heard(b)).map(([t]) => t), gaps = times.slice(1).map((t, i) => t - times[i]); console.log(`  gone after ${took} ms; Bob had news ${times.length} times, longest wait ${Math.round(Math.max(...gaps))} ms`); assert.ok(Math.max(...gaps) < 1000, `${Math.max(...gaps)}`);
    for (const p of [a, d]) p.line.off = false; await Promise.all([a, d].map((p) => phase(p, 'here', 14_000))); await until(async () => (await state(b)).others.length === 2, 'back once each'); await sleep(500); const now = (await state(b)).others.map((o) => o.id); assert.ok(!now.some((id) => ids.includes(id)), 'new to the room'); for (const p of [a, d]) { assert.match(await sign(p), /Connection restored/); await sound(p, 'lobby'); }
    await c.kill('SIGTERM'); assert.deepEqual(rows(c.data, 'SELECT key FROM people ORDER BY key').map((r) => r.key).filter((k) => !k.startsWith('p:')), []); clean(a, b, d);
  });

  about('two tabs over a restart: the one that had the place is back, the other still waits for a click', async (c) => {
    await c.start(); const a = await c.open('alice'); await inside(a); const p = await a.ctx.newPage(); p.errors = []; p.on('pageerror', (e) => p.errors.push(e.message)); await p.goto(a.url()); const says = (q) => q.evaluate(() => document.getElementById('line')?.innerText ?? ''); await until(async () => /already on shift/.test(await says(p)), 'asked');
    await sleep(4000); await p.click('#line button'); await inside(p, 'lobby'); await phase(a, 'replaced'); const { port, data } = c; let tries = 0; a.on('websocket', () => tries++);
    for (const signal of ['SIGTERM', 'SIGKILL']) { await c.kill(signal); await phase(p, 'down', 6000); await c.start({ data, port }); await phase(p, 'here', 12_000); await sleep(3000); assert.equal((await state(a)).phase, 'replaced'); } assert.equal(tries, 0);
    await a.click('#line button'); await until(async () => /already on shift/.test(await says(a)) || (await state(a)).phase === 'here', 'an answer'); // (the place was given out anew since he was told: that is a new question)
    assert.match(await says(a), /already on shift/); assert.equal((await state(p)).phase, 'here'); await a.click('#line button'); await phase(a, 'here', 5000); await phase(p, 'replaced', 5000); await inside(a, 'lobby'); await sleep(500); await sound(a, 'lobby'); await walks(a); clean(a, p);
  });

  /** Another tab of the same employee: a page of its own, on a line of its own. */
  const asks = async (c, p, o) => { const q = await c.open('alice', { context: p.ctx, ...o }); await until(async () => /already on shift/.test(await words(q)), 'asked'); return q; }, words = (q) => q.evaluate(() => document.getElementById('line')?.innerText ?? ''), press = (q) => q.evaluate(() => document.querySelector('#line button').click());
  const phases = (q) => q.evaluate(() => { const { o } = window.__world?.session ?? {}; window.__phases = []; if (o) { const { phase } = o; o.phase = (p) => { window.__phases.push(p); phase(p); }; } }), seen = (q) => q.evaluate(() => window.__phases);

  about('two tabs asked, both clicked, the first on a slow line: whoever is in is not put out by the other click', async (c) => {
    await c.start(); const a = await c.open('alice'); await inside(a); const b = await asks(c, a, { line: { delay: 150 } }), d = await asks(c, a); await sleep(4200);
    await press(b); await sleep(50); await press(d); await until(async () => (await Promise.all([b, d].map(words))).some((w) => !w), 'one of them in', 8000); await sleep(4000);
    const says = await Promise.all([b, d].map(words)), i = says.findIndex((w) => !w); assert.ok(i >= 0); const [won, lost] = i ? [d, b] : [b, d]; await inside(won, 'lobby'); assert.match(await words(lost), /already on shift/, JSON.stringify(says)); assert.match(await words(a), /continues in another tab/);
    // Asked again, and chosen: then it changes hands.
    await press(lost); await inside(lost, 'lobby'); await until(async () => /continues in another tab/.test(await words(won)), 'told'); await sound(lost, 'lobby'); await walks(lost); clean(a, b, d);
  });

  about('"Continue here" just after its line died: one click, and he is in', async (c) => {
    await c.start(); const a = await c.open('alice'); await inside(a); for (const wait of [100, 2600, 5000]) { const b = await asks(c, a); b.line.silence(true); await sleep(wait); const from = Date.now(); await press(b); await inside(b, 'lobby', 9000); console.log(`  in ${Date.now() - from} ms after the click`); await sound(b, 'lobby'); clean(b); await b.close(); await sleep(300); await a.reload(); await until(async () => /already on shift/.test(await words(a)) || (await a.evaluate(() => window.__world?.session.phase)) === 'here', 'an answer'); if (await words(a)) await press(a); await inside(a, 'lobby'); } clean(a);
  });

  for (const [away, room] of [[3000, 'west'], [22_000, 'lobby']]) about(`"Continue here", and the line goes as it is asked, for ${away / 1000} s: ${room === 'west' ? 'the same place, and no notice' : 'the Lobby, and he is told'}`, async (c) => {
    await c.start(); const a = await c.open('alice'); await inside(a); await through(a, 'west'); await sleep(1500); const b = await asks(c, a), before = await state(a); await press(b); await phase(b, 'here', 5000); await until(async () => /continues in another tab/.test(await words(a)), 'told');
    await a.evaluate(() => { const { o } = window.__world.session, { phase } = o; window.__said = []; o.phase = (p) => { phase(p); window.__said.push([p, document.getElementById('line').hidden ? '' : document.getElementById('line').innerText]); }; const { send } = WebSocket.prototype; WebSocket.prototype.send = function (t) { send.call(this, t); if (String(t).includes('"takeover"')) window.__asked = true; }; });
    a.line.delay = 150; await press(a); await until(() => a.evaluate(() => window.__asked), 'asked', 5000); lose(a); lose(b); a.line.delay = 0; await phase(a, 'down'); await sleep(away); find(a); await phase(a, 'here', 14_000);
    const said = (await a.evaluate(() => window.__said)).filter(([p]) => p === 'here'), after = await state(a); assert.equal(said.length, 1); if (room === 'west') { assert.equal(said[0][1], ''); assert.equal(after.self, before.self); } else { assert.match(said[0][1], /Connection restored\. Please report to the Lobby\./); assert.notEqual(after.self, before.self); }
    await inside(a, room, 15_000); await sleep(700); await sound(a, room); assert.equal(/Connection restored/.test(await sign(a)), room === 'lobby'); await walks(a); clean(a, b);
  });

  for (const [late, wins] of [[500, true], [21_000, false]]) about(`the page's timers held for ${late / 1000} s after a click that had to be tried twice: ${wins ? 'he is in' : 'he is asked again'}`, async (c) => {
    await c.start(); const a = await c.open('alice'); await inside(a);
    const init = () => { const { send } = WebSocket.prototype, real = window.setTimeout; window.__sent = []; WebSocket.prototype.send = function (t) { window.__sent.push(JSON.parse(t).type); send.call(this, t); };
      const every = window.setInterval; window.setInterval = (f, ms, ...q) => every(() => { if (!window.__held) f(...q); }, ms); // (a page that is held stands still altogether)
      window.setTimeout = (f, ms = 0, ...q) => (window.__held ? window.__held.push([performance.now() + ms, () => f(...q), ms]) : real(f, ms, ...q)); window.__free = () => { const held = window.__held.sort((x, y) => x[0] - y[0]); window.__held = undefined; for (const [, f] of held) f(); }; };
    const b = await asks(c, a, { init }), asked = () => b.evaluate(() => window.__sent.filter((t) => t === 'takeover').length);
    lose(a); await phase(a, 'down'); find(a); await phase(a, 'here', 3000); // back, so what he was offered is out of date
    await b.evaluate(() => { window.__held = []; document.querySelector('#line button').click(); }); await until(() => b.evaluate(() => window.__held.some(([, , ms]) => ms === 250)), 'refused once, and waiting', 2000); assert.equal(await asked(), 1);
    await sleep(late); await b.evaluate(() => window.__free());
    if (!wins) { await until(async () => /already on shift/.test(await words(b)), 'asked again', 1000); await sleep(3000); assert.equal(await asked(), 1); assert.equal((await state(a)).phase, 'here'); assert.match(await words(b), /already on shift/); await press(b); }
    await inside(b, 'lobby'); await until(async () => /continues in another tab/.test(await words(a)), 'told'); await sound(b, 'lobby'); await walks(b); clean(a, b);
  });

  about('a line that lets only every other answer through: he is asked at once, and nothing goes on by itself', async (c) => {
    await c.start(); const a = await c.open('alice'); await inside(a);
    const init = () => { const { send } = WebSocket.prototype; let n = 0; window.__opened = 0; WebSocket.prototype.send = function (t) { send.call(this, t); if (String(t).includes('"hello"')) { window.__opened++; if (++n % 2) this.close(); } }; };
    const from = Date.now(), b = await asks(c, a, { init }), took = Date.now() - from; console.log(`  asked after ${took} ms, page and all`); const n = await b.evaluate(() => window.__opened); assert.ok(n <= 2, `${n} tries`); await sleep(8000); assert.equal(await b.evaluate(() => window.__opened), n); assert.equal((await state(a)).phase, 'here'); clean(a, b);
  });

  for (const [off, room] of [[17_000, 'lobby'], [3000, 'pension']]) about(`back pressed on a journey, the line lost for ${off / 1000} s and nothing drawn meanwhile: it is over`, async (c) => {
    await c.start(); const a = await c.open('alice', { line: { delay: 150 } }); await inside(a); await through(a, 'west'); await sleep(2500); await map(a, 'PENSION OFFICE'); await inside(a, 'pension', 15_000); await sleep(2500);
    const trips = await a.evaluateHandle(() => { const n = window.__world.session, real = n.travel.bind(n), asked = []; n.travel = (...q) => { asked.push(q[0]); return real(...q); }; return asked; });
    await map(a, 'MINE SHAFT'); await sleep(50); await a.evaluate(() => { history.back(); setTimeout(() => window.__world.game.loop.sleep(), 40); }); await sleep(50); lose(a); await phase(a, 'down'); await sleep(off); find(a); await phase(a, 'here', 14_000); await sleep(3000);
    await a.evaluate(() => window.__world.game.loop.wake()); await sleep(6000); assert.deepEqual(await trips.jsonValue(), ['mine']); await sound(a, room); await walks(a); clean(a);
  });

  about('killed, then stopped: what Bea and Doris know, the calendar, the events and one answer, all kept', async (c) => {
    // Before the server: Alice and Doris have talked, which nobody can do over the line yet.
    c.dir = mkdtempSync(join(tmpdir(), 'world-page-')); const data = join(c.dir, 'world.sqlite'), { openFile, SqliteStore } = load('world/server/sqlite.js'), { World } = load('world/core/world.js');
    { const db = openFile(data); let n = 0; const w = World.open(new SqliteStore(db), { ids: () => 'local-' + ++n }); let t = 0; const pass = () => w.pass(t += 100, Date.now()), q = { seq: 0 }, say = (m) => { w.send({ type: 'message', conn: 'x', message: { seq: ++q.seq, visit: 1, ...m } }); return pass().private.map((x) => x.message); }; pass(); w.send({ type: 'join', conn: 'x', key: 'mock-alice', permanent: true, look: {} }); pass();
      for (let i = 1; i <= 20; i++) say({ type: 'move', x: 10 - i * 0.25, y: 9.1, facing: 'W', moving: i < 20 }); const { conv } = say({ type: 'talk.request', npc: 'doris' }).find((m) => m.type === 'talk.grant'); say({ type: 'talk.say', conv, turn: 1, text: 'thanks', act: 'seed' }); pass(); assert.equal(w.close(), true); db.close(); }
    const alice = () => JSON.parse(rows(data, "SELECT data FROM people WHERE key = 'p:mock-alice'")[0].data), world = () => { const [w] = rows(data, 'SELECT id, revision, data FROM world'); return { id: w.id, revision: w.revision, tick: JSON.parse(w.data).tick }; }, seeded = alice(), start = world();
    await c.start({ data }); const { port } = c, [a, b] = await Promise.all([c.open('alice'), c.open('bob')]); const days = []; for (const p of [a, b]) p.on('websocket', (w) => w.on('framereceived', (f) => { const m = JSON.parse(String(f.payload)); if (m.type === 'welcome') days.push([m.clock.utc, Date.now()]); })); await Promise.all([inside(a), inside(b)]); await Promise.all([news(a), news(b)]);
    // She asks whoever will answer, as a click does, until one of them has.
    const asked = await a.evaluate(async () => { const n = window.__world.session, real = n.talk.bind(n); let got; n.talk = (id) => real(id).then((line) => { got = [id, line]; return line; }); for (const end = performance.now() + 60_000; !got && performance.now() < end;) { const { here, interact } = window.__bunker, far = (e) => { const s = e.spot(); return Math.hypot(s.x - here.x, s.y - here.y); }, e = interact.list.filter((x) => x.kind === 'character' && x.name !== 'Doris' && x.available()).sort((x, y) => far(x) - far(y))[0]; if (e && !interact.pending) interact.activate(e); await new Promise((ok) => setTimeout(ok, 250)); } return got; }); assert.ok(asked, 'nobody answered');
    await c.kill('SIGKILL'); const after = alice(); assert.deepEqual(after.doris, seeded.doris); assert.equal(Object.values(after.visits).reduce((x, y) => x + y, 0) - Object.values(seeded.visits ?? {}).reduce((x, y) => x + y, 0), 1, `one answer, remembered once: ${JSON.stringify([asked, seeded.visits, after.visits, rows(data, 'SELECT * FROM receipts')])}`);
    const back = async () => { await Promise.all([a, b].map((p) => phase(p, 'here', 14_000))); for (const p of [a, b]) { await inside(p, 'lobby', 15_000); assert.match(await sign(p), /Connection restored/); await sound(p, 'lobby'); await until(async () => (await state(p)).others.filter((o) => o.here).length === 1, 'the other one'); await sleep(300); assert.equal((await state(p)).others.length, 1); } }; // (the one who was there before fades as the new one comes)
    const kept = world(); await phase(b, 'down', 6000); await c.start({ data, port }); await back(); const last = async (p) => (await heard(p)).at(-1); assert.ok((await last(a))[1] >= kept.tick);
    // Stopped properly: everyone goes on from the very place they were.
    await sleep(1500); const was = await last(a); await c.kill('SIGTERM'); const saved = world(); assert.ok(saved.tick >= was[1]); await phase(b, 'down', 6000); await c.start({ data, port }); await back(); const all = await heard(a), i = all.findLastIndex((f, k) => k && f[0] - all[k - 1][0] > 400 && f[1] >= saved.tick), first = all[i]; assert.ok(first[1] - saved.tick < 200, `${first[1] - saved.tick} ticks on`);
    for (const x of was[2]) { const y = first[2].find((q) => q.id === x.id); if (y) assert.ok(Math.hypot(x.x - y.x, x.y - y.y) <= ((first[1] - was[1]) / 30) * 3.4 + 0.1, x.id); } assert.equal(first[2].filter((x) => x.id === 'doris').length, was[2].filter((x) => x.id === 'doris').length);
    await sleep(3000); const [x, y] = [new Map((await heard(a)).slice(i).map((f) => [f[1], JSON.stringify(f[2])])), (await heard(b))]; let same = 0; for (const f of y.slice(-40)) if (x.has(f[1])) { assert.equal(x.get(f[1]), JSON.stringify(f[2])); same++; } assert.ok(same >= 8, `${same}`);
    for (const [utc, now] of days) assert.ok(Math.abs(utc - now) < 5000); assert.ok(days.length >= 4); await c.kill('SIGTERM'); const end = alice(); assert.deepEqual(end.doris, seeded.doris); assert.deepEqual(end.visits, after.visits); assert.equal(world().id, start.id); assert.equal(rows(data, "SELECT count(*) AS n FROM receipts WHERE person = 'p:mock-alice'")[0].n, 2);
    const events = rows(data, 'SELECT sequence FROM events ORDER BY sequence').map((e) => e.sequence); assert.deepEqual(events, events.map((_, k) => k + 1)); clean(a, b);
  });
});
