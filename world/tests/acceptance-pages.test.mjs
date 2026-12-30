// The whole of it in one sitting, in two real pages (hidden Brave): two employees come in, walk, ask, ring, travel, lose the
// line, change tab and see the server restarted, and all they were shown is held against the server's own record.
//   WORLD_SITE=<shared build> [WORLD_SOLO=<ordinary build>] [SHOTS=<folder>] node --test world/tests/acceptance-pages.test.mjs
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { Case, DESK, inside, PHONE, SITE, sleep, state } from './browsers.mjs';
import { count, sqlite, store, UTC, World } from './harness-more.mjs';
import { against, dance, drew, exact, record, Seen, summary } from './history.mjs';

const SOLO = process.env.WORLD_SOLO, only = process.env.ONLY;
const until = async (f, what, ms = 10_000) => { for (const end = Date.now() + ms; ;) { const v = await f(); if (v) return v; assert.ok(Date.now() < end, 'never: ' + what); await sleep(40); } };
const phase = (p, want, ms = 14_000) => until(async () => (await p.evaluate(() => window.__world?.session.phase)) === want, want, ms);
const words = (p) => p.evaluate(() => { const e = document.getElementById('line'); return !e || e.hidden ? '' : e.innerText; });
/** The screen, the address and the world agree, and nothing is left over the room. */
const sound = async (p, room) => { let s; for (let i = 0; i < 40; i++) { s = await state(p); if (s.room === room && s.world === room && !s.frozen && Math.hypot(s.at.x - s.pose.x, s.at.y - s.pose.y) <= 0.05) break; await sleep(100); } assert.deepEqual([s.room, s.world, s.url, s.frozen, s.fade, s.ride, s.hold], [room, room, room, false, false, false, false], JSON.stringify(s)); assert.ok(Math.hypot(s.at.x - s.pose.x, s.at.y - s.pose.y) <= 0.05, JSON.stringify(s)); assert.ok(!s.others.some((o) => o.id === s.self), 'himself twice'); return s; };
const through = async (p, to) => { await p.waitForFunction((to) => { const s = window.__bunker; return !s.entering && s.beside.some((b) => b.id === to); }, to, { timeout: 15_000 }); assert.ok(await p.evaluate((to) => { const s = window.__bunker; return s.goThrough(s.doors.find((d) => d.link.to === to).link); }, to), to); await inside(p, to, 15_000); };
const map = async (p, name) => { await p.click('#map-btn'); await p.click(`#map-view button.place:has-text("${name}")`); };
const go = async (p, x, y, near = 0.3) => { await until(() => p.evaluate(([x, y]) => window.__bunker.walkTo({ x, y }), [x, y]), 'a way'); await until(async () => { const { at } = await state(p); return Math.hypot(at.x - x, at.y - y) < near; }, `at ${x}, ${y}`, 15_000); };
const alone = (p, n = 1) => until(async () => { const { others } = await state(p); return others.length === n && others.every((o) => o.here && o.ready); }, `${n} other`, 15_000);
/** As a click on whoever is nearest does, until one of them has answered. */
const ask = (p) => p.evaluate(async () => { const n = window.__world.session, real = n.talk.bind(n); let got; n.talk = (id) => real(id).then((line) => { if (line) got = [id, line]; return line; }); for (const end = performance.now() + 60_000; !got && performance.now() < end;) { const { here, interact } = window.__bunker, far = (e) => { const s = e.spot(); return Math.hypot(s.x - here.x, s.y - here.y); }, e = interact.list.filter((x) => x.kind === 'character' && x.name !== 'Doris' && x.available()).sort((x, y) => far(x) - far(y))[0]; if (e && !interact.pending) interact.activate(e); await new Promise((ok) => setTimeout(ok, 250)); } n.talk = real; return got; });
/** A world wound forward to `lead` seconds before Doris leaves her desk. */
const wound = (path, lead) => {
  const run = (kept, until) => { const w = World.open(kept, { ids: count('local-') }); let i = 0; do { i++; w.pass(i * 100 + 0.5, UTC + i * 100); } while (!until(i, w)); return [i, w]; };
  let was = true; const [at] = run(new store.MemoryStore(), (i, w) => { assert.ok(i < 100_000); const home = !!w.frame('lobby').actors.find((x) => x.id === 'doris')?.home, left = was && !home; was = home; return left; }), { openFile, SqliteStore } = sqlite(), db = openFile(path);
  const [, w] = run(new SqliteStore(db), (i) => i >= at - lead * 10); assert.ok(w.close()); db.close();
};
const people = (file) => { const db = new DatabaseSync(file, { readOnly: true }); try { return db.prepare('SELECT key, data FROM people').all().map((r) => [r.key, JSON.parse(r.data)]); } finally { db.close(); } };

describe('one whole shift', { concurrency: 2, skip: !SITE && 'set WORLD_SITE to the shared build' }, () => {
  for (const [name, size, line, far] of [['desktop', DESK, {}, 0.35], ['phone, 100 ms each way and jitter', PHONE, { delay: 100, jitter: 60 }, 0.4]])
    test(`from coming in to a restarted server: ${name}`, { timeout: 280_000, skip: only && !new RegExp(only).test(name) && 'not asked for' }, async () => {
      const c = new Seen(), kind = name.split(',')[0], shot = (p, what) => (process.env.SHOTS ? p.screenshot({ path: `${process.env.SHOTS}/shift-${kind}-${what}.png` }) : undefined), step = (what) => console.log(`  ${kind}: ${((Date.now() - from) / 1000).toFixed(0)} s ${what}`), from = Date.now();
      try {
        c.dir = mkdtempSync(join(tmpdir(), 'world-page-')); const data = join(c.dir, 'world.sqlite'); wound(data, 34); await c.start({ data }); const { port } = c;
        const heard_ = (p) => { p.wire = []; p.ins = []; p.on('websocket', (w) => w.on('framereceived', (f) => { const m = String(f.payload); p.wire.push(m); if (m.includes('"type":"session"')) p.ins.push(Date.now()); })); }, [a, b] = await Promise.all([c.open('alice', { size, line, heard: heard_ }), c.open('bob', { line, heard: heard_ })]), errors = [a, b]; // (before the page is asked for: it can be in within a second)
        await Promise.all([inside(a), inside(b)]); await Promise.all([alone(a), alone(b)]); await Promise.all([record(a), record(b)]);
        // Each looks to the other as to himself, and they are not alike.
        const worn = (p) => p.evaluate(() => { const s = window.__bunker, k = (d) => [d.body.texture.key, d.head.texture.key.replace(/^head-v1-[\d.]+/, '')]; return [k(s.roomDweller), k([...s.crew.guests.values()][0].actor)]; }), [x, y] = [await worn(a), await worn(b)]; assert.deepEqual(x[0], y[1]); assert.deepEqual(y[0], x[1]); assert.notDeepEqual(x[0], x[1]);
        await Promise.all([dance(a), dance(b)]); await sleep(500); await sound(a, 'lobby'); await sound(b, 'lobby'); step('in, and walked about together'); await go(b, 11.5, 8); await sleep(900); await Promise.all([shot(a, '1-together-a'), shot(b, '1-together-b')]);

        // One Doris, and the bell: told to whoever rang, neutral to the other.
        await Promise.all([go(a, 4.9, 9.3), go(b, 5.6, 9.2)]); await a.waitForFunction(() => window.__world.desk.home === false && window.__bunker.crew.walker?.at, undefined, { timeout: 60_000, polling: 20 }); await sleep(2500); await Promise.all([shot(a, '2-doris-away-a'), shot(b, '2-doris-away-b')]);
        await a.evaluate(() => { const { interact: i } = window.__bunker; i.activate(i.list.find((e) => e.name === 'Reception bell')); }); await until(() => a.evaluate(() => window.__world.desk.prompt === 'Doris is on her way'), 'she is called'); assert.equal(await b.evaluate(() => window.__world.desk.prompt), 'E · Ring for Doris'); await shot(a, '3-bell');
        await Promise.all([a, b].map((p) => p.waitForFunction(() => window.__world.desk.home, undefined, { timeout: 40_000, polling: 20 }))); step('Doris left, was called and is back');

        // A colleague's answer is for whoever asked.
        const heard = b.wire.length, got = await ask(a); assert.ok(got, 'nobody answered'); await sleep(300); await shot(a, '4-answer-a'); await shot(b, '4-answer-b'); assert.ok(a.wire.some((t) => t.includes('"answer"'))); assert.ok(!b.wire.slice(heard).some((t) => t.includes(got[1]) || t.includes('"answer"')), 'on the other line'); step('one answer, in private');

        // Doors, the map and the elevator. One of him, wherever he is.
        await through(a, 'west'); await alone(b, 0); await through(b, 'west'); await alone(a); await alone(b); await sleep(400); await shot(b, '5-west-b'); await through(a, 'pension'); await sound(a, 'pension'); await alone(b, 0); await through(b, 'lobby');
        await map(a, 'MINE SHAFT'); await inside(a, 'mine', 15_000); await sleep(600); await sound(a, 'mine'); await shot(a, '6-mine-a'); await go(a, 14.5, 1.3); await sleep(500); await a.evaluate(() => window.__bunker.interact.list.find((e) => e.name === 'Elevator').use()); await a.waitForSelector('#lift:not([hidden])'); await a.evaluate(() => [...document.querySelectorAll('#lift .btn')].find((q) => q.querySelector('i').textContent === '0').click()); await inside(a, 'lobby', 20_000); await sleep(500); await sound(a, 'lobby'); await alone(a); await alone(b); step('West, Pension, Mine, and up by the elevator');

        // The line: 5 seconds, and he is where he was; 20, and he starts again in the Lobby and is told. Bob plays on.
        await through(a, 'west'); await sleep(900); const was = await sound(a, 'west'); a.line.off = true; a.line.cut(); await phase(a, 'down'); await sleep(4500); assert.match(await words(a), /line to Management is down\. Please hold\./); await shot(a, '7-line-down-a'); a.line.off = false; await phase(a, 'here'); await sleep(700); let s = await sound(a, 'west'); assert.equal(s.self, was.self); assert.ok(Math.hypot(s.at.x - was.at.x, s.at.y - was.at.y) < 0.05); assert.equal(await words(a), '');
        a.line.off = true; a.line.cut(); const quiet = Date.now(); await dance(b); assert.equal((await state(b)).phase, 'here'); await sleep(Math.max(0, 20_000 - (Date.now() - quiet))); a.line.off = false; await phase(a, 'here'); await inside(a, 'lobby', 15_000); assert.match(await words(a), /Connection restored\. Please report to the Lobby\./); await shot(a, '8-report-a'); await alone(b); await sleep(6500); s = await sound(a, 'lobby'); assert.notEqual(s.self, was.self); assert.equal(await words(a), ''); step('lost for 5 s and for 20 s');

        // Another tab: asked first, then one click; the first one stops.
        const t = await c.open('alice', { context: a.ctx, line }); errors.push(t); await until(async () => /already on shift/.test(await words(t)), 'asked'); await shot(t, '9-other-tab'); assert.equal((await state(a)).phase, 'here'); await t.click('#line button'); await inside(t, 'lobby'); await phase(a, 'replaced'); await until(async () => /continues in another tab/.test(await words(a)), 'told'); await shot(a, '10-replaced-a'); await alone(b); await sound(t, 'lobby'); step('continued in another tab');

        // The server stopped and started: whoever had the place is back by himself, and only he.
        await record(t); const stopped = Date.now(), before = b.ins.length; await c.kill('SIGTERM'); await Promise.all([t, b].map((p) => phase(p, 'down'))); await c.start({ data, port }); await Promise.all([t, b].map((p) => phase(p, 'here'))); for (const p of [t, b]) { await inside(p, 'lobby', 15_000); assert.match(await words(p), /Connection restored/); await alone(p); } assert.equal((await state(a)).phase, 'replaced'); await sleep(6500); await Promise.all([dance(t), dance(b)]); await sleep(500); await Promise.all([t, b].map((p) => sound(p, 'lobby'))); await shot(b, '11-after-restart-b'); step('server restarted, both back');

        for (const p of errors) assert.deepEqual(p.errors, []); for (const p of [a, b]) assert.ok(!p.wire.some((m) => /mock-|"key"|"ticket"/.test(m)), 'something private'); console.log(`  ${kind}: Bob let in`, JSON.stringify(b.ins.map((q) => q - from)), 'stopped at', stopped - from, JSON.stringify(c.log.map((e) => e.type + (e.n ?? '')))); assert.equal(before, 1, 'Bob was never put out by any of it');
        // The pictures first, then the record: the other way round the last pictures would be of what isn't in it yet.
        const pages = [await drew(a), await drew(b), await drew(t)], passes = c.passes(); if (process.env.KEEP) writeFileSync(`${process.env.KEEP}/${kind}.json`, JSON.stringify({ passes, pages }));
        const stood = passes.slice(1).map((q, i) => Math.round(q.at - passes[i].at)).filter((ms) => ms > 250); console.log(`  ${kind}: the server stood still, ms (one is its restart):`, JSON.stringify(stood));
        for (const [i, who] of ['Alice', 'Bob', 'Alice, other tab'].entries()) { const r = against(passes, pages[i], far), n = summary(r); console.log(`  ${kind}, ${who}'s page:`, JSON.stringify(n)); assert.ok(r.compared > 300, `${r.compared}`); assert.ok(r.walking.length > 200, `only ${r.walking.length} pictures of anybody walking`); assert.ok(exact(r.walking, 0.95) <= far, `walking ${exact(r.walking, 0.95)}`); assert.ok(r.settled.length > 100 && exact(r.settled, 1) <= 0.05, `settled ${exact(r.settled, 1)}`);
          // The staff, Doris and the cat within 0.2 tiles. Whoever turns right round between two frames is out by up to half that way, 0.24 at their pace for frames 0.2 s apart, for a picture or two.
          const cast = Object.values(r.cast).flat(); for (const [id, l] of Object.entries(r.cast)) assert.ok(exact(l, 1) <= 0.24, `${id} ${exact(l, 1)}`); assert.ok(cast.filter((d) => d > 0.2).length <= cast.length * 0.001, 'more than the odd picture');
          assert.ok(!r.coming.length || exact(r.coming, 1) <= 0.85, `coming in ${exact(r.coming, 1)}`); assert.deepEqual([r.seat, r.strangers], [0, 0]);
          // Whole poses, everybody who should be there, and the cat's own picture among them.
          assert.ok(r.posed > 300 && r.cats > 100, `${r.posed} poses, ${r.cats} of the cat`); assert.ok(exact(r.place, 1) <= 0.005, `somebody is ${exact(r.place, 1)} from where the page's own frames put them`); assert.deepEqual(r.pose.slice(0, 5), []); assert.deepEqual(r.missing.slice(0, 5), []); }
        await c.kill('SIGTERM'); const kept = people(data), alice = kept.find(([k]) => k === 'p:mock-alice')[1], bob = kept.find(([k]) => k === 'p:mock-bob')?.[1]; const visits = (q) => Object.values(q?.visits ?? {}).reduce((m, n) => m + n, 0); assert.deepEqual([visits(alice), visits(bob)], [1, 0], 'remembered once, and of her alone');
      } finally { await c.close(); }
    });

  test('the ordinary game has none of it, and plays as ever', { timeout: 150_000, skip: !SOLO ? 'set WORLD_SOLO to the ordinary build' : only && !/ordinary/.test(only) && 'not asked for' }, async () => {
    const c = new Case(); try { await c.start({ site: SOLO }); // (this server would answer, if it were asked)
      const asked = [], init = () => { window.__sockets = 0; const W = window.WebSocket; window.WebSocket = function (...q) { window.__sockets++; return new W(...q); }; }, up = (p, room) => p.waitForFunction((r) => window.__bunker && !window.__bunker.entering && window.__bunker.room.id === r, room, { timeout: 30_000 }), saves = (p) => p.evaluate(() => JSON.stringify([Object.entries(localStorage).sort(), Object.entries(sessionStorage).sort()]));
      const p = await c.open('alice', { init }); p.on('request', (q) => asked.push(new URL(q.url()).pathname)); await up(p, 'lobby'); assert.equal(await p.evaluate(() => typeof window.__world), 'undefined'); await p.waitForFunction(() => window.__bunker.staffed, undefined, { timeout: 25_000 }); const before = await saves(p);
      assert.equal(await p.evaluate(() => window.__bunker.interact.list.some((e) => e.name === 'Doris' && e.available())), true, 'Doris can be talked to');
      const bell = () => p.evaluate(() => { const e = window.__bunker.interact.list.find((q) => q.name === 'Reception bell'); return !!e && e.available(); }); assert.equal(await bell(), false); await until(bell, 'she leaves, and there is the bell', 60_000); await p.evaluate(() => { const { interact: i } = window.__bunker; i.activate(i.list.find((e) => e.name === 'Reception bell')); }); await until(async () => !(await bell()), 'back at her desk', 60_000);
      await map(p, 'MINE SHAFT'); await up(p, 'mine'); await p.evaluate(() => history.back()); await until(() => p.evaluate(() => window.__bunker.room.id === 'lobby' && !window.__bunker.entering), 'back', 20_000); await p.waitForFunction(() => window.__bunker.beside.some((q) => q.id === 'west')); await p.evaluate(() => { const s = window.__bunker; s.goThrough(s.doors.find((d) => d.link.to === 'west').link); }); await up(p, 'west'); if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/solo-west.png` });
      // The elevator lets him out right in front of it, as it always has.
      await map(p, 'MINE SHAFT'); await up(p, 'mine'); await sleep(500); await p.evaluate(() => window.__bunker.interact.list.find((e) => e.name === 'Elevator').use()); await p.waitForSelector('#lift:not([hidden])'); await p.evaluate(() => [...document.querySelectorAll('#lift .btn')].find((q) => q.querySelector('i').textContent === '0').click());
      await until(() => p.evaluate(() => window.__bunker.room.id === 'lobby' && !window.__bunker.hold), 'up by the elevator', 25_000); assert.deepEqual(await p.evaluate(() => ({ ...window.__bunker.here })), { x: 18, y: 1.15 });
      await p.click('#map-btn'); assert.deepEqual(await p.evaluate(() => [document.getElementById('map-view').hidden, document.querySelectorAll('#map-view .people, #map-view .who').length]), [false, 0], 'nobody is counted here'); await p.keyboard.press('Escape');
      assert.equal(await p.evaluate(() => window.__sockets), 0); assert.ok(!asked.some((q) => /ticket|\/world/.test(q)), `${asked}`); assert.ok(!c.log.some((e) => e.type === 'opened')); assert.equal(await saves(p), before); assert.deepEqual(p.errors, []);
    } finally { await c.close(); }
  });
});
