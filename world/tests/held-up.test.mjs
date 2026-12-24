// A line that holds everything up for a moment, and a page that does: nobody is pulled back, loses what he
// walked, or comes in again for it. The page's own code against the real gateway, on a clock the test moves.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { store } from './harness-more.mjs';
import { net, Page, Street } from './page.mjs';

const breathe = () => new Promise((ok) => setImmediate(ok));
const go = async (s, ms, each) => { for (let left = ms; left > 0; left -= 50) { await breathe(); s.go(Math.min(50, left), each); } await breathe(); };
const until = async (s, what, ms = 10_000) => { for (let t = 0; !what(); t += 17) { assert.ok(t < ms, 'never: ' + what); await breathe(); s.go(1000 / 60); } };
const street = async (names, o = {}) => { const s = new Street(new store.MemoryStore()), pages = names.map((n) => Object.assign(new Page(s, n), o)); await until(s, () => pages.every((p) => p.at)); await go(s, 1000); for (const p of pages) p.fixes = []; return [s, ...pages]; };
const same = (a, b, far = 0.05) => assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < far, `${JSON.stringify(a)} ${JSON.stringify(b)}`);
/** Up and down the middle of the Lobby, for as long as it takes. */
const LAPS = Array.from({ length: 40 }, (_, i) => ({ x: i % 2 ? 5 : 15, y: 7 }));
const inside = (p) => p.phases.filter(([q]) => q === 'here').length;

describe('held up', { concurrency: 4 }, () => {
  for (const [name, o] of [['a good line', {}], ['100 ms each way and up to 60 more', { delay: 100, jitter: 60 }]]) for (const pace of [1, 1.2]) for (const way of ['both', 'up', 'down'])
    test(`stalls of 0.3 to 2 s while he walks (${way}), at ${pace} of a walk, on ${name}`, async () => {
      const [s, a] = await street(['alice'], { ...o, pace }); a.walk({ x: 5, y: 7 }, ...LAPS); await go(s, 1500);
      for (const ms of [300, 600, 800, 1000, 1200, 1500, 2000]) for (const at of [0, 70, 130]) {
        await go(s, 1700 + at); a.keep = true; a.stall(ms, way); let was = { ...a.at }, back = 0;
        await go(s, ms + 900, () => { const d = Math.hypot(a.at.x - was.x, a.at.y - was.y); back = Math.max(back, d); was = { ...a.at }; });
        assert.deepEqual(a.fixes, [], `${ms} ms: pulled back`); assert.equal(a.refusals.length, 0, `${ms} ms: ${JSON.stringify(a.refusals)}`); assert.ok(back < 0.1, `${ms} ms: ${back} in one picture`);
      }
      assert.equal(inside(a), 1, 'the same line all along'); a.walking = undefined; await go(s, 1200); same(a.at, a.session.pose);
    });

  test('the line dies without a word while he walks: back within his time, he stands where he stopped, for everybody', async () => {
    for (const pace of [1, 1.2]) for (const out of [0, 4000, 9000]) {
      const [s, a, b] = await street(['alice', 'bob'], { pace }); a.walk({ x: 5, y: 7 }, ...LAPS); await go(s, 2500); a.wire.quiet = true; a.down = out > 0; if (out) s.later(() => { a.down = false; }, out);
      await until(s, () => a.session.phase === 'down'); a.walking = undefined; const stood = { ...a.at }; assert.ok(Math.hypot(stood.x - a.session.pose.x, stood.y - a.session.pose.y) > 3, 'he had gone on a while');
      await until(s, () => a.session.phase === 'here', 20_000); await go(s, 1500); assert.deepEqual(a.fixes, []); same(a.at, stood); same(a.session.pose, stood); same(b.timeline.where(a.session.self), stood); assert.equal(a.news, false);
    }
  });

  test('but no further than he could have walked, and never into a new stay', async () => {
    const [s, a] = await street(['alice']); const was = { ...a.at }; a.wire.quiet = true; await until(s, () => a.session.phase === 'down'); a.at = { x: 2, y: 2 }; await until(s, () => a.session.phase === 'here'); await go(s, 1000); same(a.at, was); same(a.session.pose, was);
    // Gone for good: he starts again in the Lobby, wherever his screen has him.
    a.walk({ x: 12, y: 7 }); await go(s, 2000); a.down = true; a.wire.quiet = true; await go(s, 22_000); a.down = false; await until(s, () => a.session.phase === 'here', 20_000); await go(s, 500); same(a.at, { x: 10, y: 9.1 }); assert.equal(a.news, false); assert.equal(a.told.length, 1);
  });

  test('through a door while the line holds everything up', async () => {
    for (const o of [{}, { delay: 100, jitter: 60 }]) for (const pace of [1, 1.2]) for (const ms of [200, 400, 700, 1200]) for (const before of [50, 300, 600]) {
      const [s, a] = await street(['alice'], { ...o, pace }); a.walk({ x: 2, y: 6 }); await until(s, () => !a.walking.length); await go(s, 600); a.through('west'); await until(s, () => a.at.x < before / 300); a.stall(ms);
      await until(s, () => a.room === 'west' && !a.session.between); await go(s, 2500); assert.deepEqual([a.fixes, a.refusals], [[], []], JSON.stringify({ o, pace, ms, before })); same(a.at, a.session.pose);
    }
  });

  test('a request for a ticket that hangs: another beside it, and the first answer counts', async () => {
    /** Each of these: ms until its answer, 0 for never, a word for a failure. */
    const run = async (...how) => { const due = []; let t = 0, asked = 0, end; const later = (f, ms) => due.push({ f, at: t + ms }), signals = [];
      net.firstOf((signal) => new Promise((ok, no) => { signals.push(signal); const n = asked++, ms = how[n]; if (typeof ms === 'string') no(new Error(ms)); else if (ms) later(() => ok(n), ms); }), later).then((n) => { end ??= [n, t]; }, (e) => { end ??= [e.message, t]; });
      for (; t <= 12_000; t += 100) { for (const d of due.filter((q) => q.at <= t)) { due.splice(due.indexOf(d), 1); d.f(); } await breathe(); } assert.ok(signals.every((x) => x.aborted), 'none left hanging'); return [...end, asked]; };
    assert.deepEqual(await run(300), [0, 300, 1]); assert.deepEqual(await run(0, 100), [1, 1300, 2]); assert.deepEqual(await run(0, 0, 100), [2, 2500, 3]); assert.deepEqual(await run(1800, 1500, 1500), [0, 1800, 2]); assert.deepEqual(await run(0, 0, 0), ['No ticket in time', 5000, 3]);
    assert.deepEqual(await run('refused'), ['refused', 0, 1]); assert.deepEqual(await run(0, 'refused', 200), [2, 2600, 3]);
  });

  test('the page itself stands still for a while: its line is as good as before, so it doesn\'t come in again', async () => {
    for (const ms of [1000, 3200, 5000, 8000]) { const [s, a] = await street(['bob']); a.block(ms); await go(s, ms + 3000); assert.equal(a.opened, 1, `${ms} ms: another login`); assert.equal(a.session.phase, 'here'); assert.equal(a.phases.length, 1); }
    // On the way in as well: the answer was there, only not read yet.
    for (const o of [{}, { delay: 100, jitter: 60 }]) for (const [at, ms] of [[50, 4500], [150, o.delay ? 4500 : 6500], [350, 6500]]) { const s = new Street(new store.MemoryStore()), a = Object.assign(new Page(s, 'bob'), o); await go(s, at); a.block(ms); /* (the server waits 5 s for a hello) */ await go(s, 10_000); assert.equal(a.opened, 1, `${at} ms in: another login`); assert.equal(a.session.phase, 'here'); }
    // Out of sight its timers run once a second: a line that dies then is found out all the same.
    { const [s, a] = await street(['bob']); a.hidden = true; let n = 0; const beat = () => { n++; a.session.tick(); s.later(beat, 1000); }; beat(); await go(s, 20_000); assert.equal(a.opened, 1); a.wire.quiet = true; await go(s, 6000); assert.ok(a.opened > 1, 'never noticed'); assert.equal(a.session.phase, 'here'); assert.ok(n > 20); }
    // A line that did die meanwhile is still found out, soon after.
    const [s, a] = await street(['bob']); a.wire.quiet = true; a.block(4000); await go(s, 4000); await until(s, () => a.session.phase === 'down', 3500); await until(s, () => a.session.phase === 'here');
  });

  test('whoever serves the page takes the question and never answers: given up after five seconds, as if it were away', async () => {
    const real = globalThis.fetch, asked = [], hold = setInterval(() => {}, 1000); // (nothing else keeps this process waiting for the page's own clock)
    globalThis.fetch = (page, o) => new Promise((ok, no) => { asked.push([page, o.method, o.cache]); if (page === '/there') ok({ ok: true }); if (page === '/not-found') ok({ ok: false }); if (page === '/away') no(new TypeError('no line')); o.signal.addEventListener('abort', () => no(o.signal.reason)); });
    try { assert.deepEqual(await Promise.all(['/there', '/not-found', '/away'].map(net.answers)), [true, false, false]); const at = performance.now(), said = await Promise.race([net.answers('/hangs'), new Promise((ok) => setTimeout(ok, 8000, 'still waiting').unref())]), ms = performance.now() - at; assert.equal(said, false); assert.ok(ms > 4500 && ms < 6500, `${ms}`); assert.deepEqual(asked.at(-1), ['/hangs', 'HEAD', 'no-store']); }
    finally { globalThis.fetch = real; clearInterval(hold); }
  });
});
