// The line lost, the server gone and back, tabs taking over: the page's own code against the
// real gateway, without a browser. The cases a page meets one at a time are in page.test.mjs.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { store } from './harness-more.mjs';
import { net, Page, Street } from './page.mjs';

const breathe = () => new Promise((ok) => setImmediate(ok));
const go = async (s, ms, each) => { for (let left = ms; left > 0; left -= 50) { await breathe(); s.go(Math.min(50, left), each); } await breathe(); };
const until = async (s, what, ms = 10_000) => { for (let t = 0; !what(); t += 17) { assert.ok(t < ms, 'never: ' + what); await breathe(); s.go(1000 / 60); } };
const street = async (names, o = {}, kept = new store.MemoryStore()) => { const s = new Street(kept), pages = names.map((n) => Object.assign(new Page(s, n), o)); await until(s, () => pages.every((p) => p.at)); return [s, ...pages]; };
const last = (p) => p.phases.at(-1)?.[0], people = (p) => [...p.session.actors.values()].filter((a) => a.kind === 'human');
const same = (a, b, what = '') => assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 0.05, `${what} ${JSON.stringify(a)} ${JSON.stringify(b)}`);
/** The server goes: `stop` saves and says goodbye, `kill` does neither. Then it is started again on what was stored. */
const restart = async (s, how, off = 2000) => {
  if (how === 'stop') assert.equal(s.gate.stop(), true);
  s.asleep = true; const were = s.pages.map((p) => p.down);
  for (const p of s.pages) { p.down = true; if (p.wire && how === 'kill') p.wire.cut(); }
  await go(s, off); s.start(); s.next = s.t + 100; s.asleep = false; s.pages.forEach((p, i) => { p.down = were[i]; });
};

describe('getting back', { concurrency: 4 }, () => {
  test('"Continue here" clicked at any moment, on any line: one click is enough', async () => {
    for (const delay of [0, 100, 300]) for (const at of [500, 2800, 2900, 3000, 3100, ...Array.from({ length: 17 }, (_, i) => 5000 + i * 100), 59_900, 60_100]) {
      const [s, a] = await street(['alice']), b = Object.assign(new Page(s, 'alice'), { delay }), from = s.t; await until(s, () => last(b) === 'taken');
      await go(s, at - (s.t - from)); b.session.continueHere(); await go(s, 4000);
      assert.deepEqual([last(b), last(a)], ['here', 'replaced'], `${delay} ms each way, clicked after ${at}`); assert.ok(b.opened <= 2);
    }
  });

  test('"Continue here" on a line that died unnoticed while the question stood there: one click is still enough', async () => {
    const [s, a] = await street(['alice']), b = new Page(s, 'alice'); await until(s, () => last(b) === 'taken'); b.wire.quiet = true; await go(s, 8000); b.session.continueHere(); await go(s, 1000); assert.deepEqual([last(b), last(a)], ['here', 'replaced']);
  });

  test('cut on the way in for the first time, before he had his secret: in again by himself, nobody is asked about another tab', async () => {
    let ghosts = 0; for (const how of ['cut', 'silence']) for (let wait = 40; wait <= 560; wait += 40) {
      const s = new Street(new store.MemoryStore()), b = new Page(s, 'bob'); await until(s, () => b.at); const a = Object.assign(new Page(s, 'alice'), { delay: 100 }), from = s.t; await go(s, wait); if (how === 'cut') a.wire?.cut(); else if (a.wire) a.wire.quiet = true;
      if (!a.kept && s.world.occupation('mock-alice', true)) ghosts++; // in, as the world has it, and she was never told
      await until(s, () => last(a) === 'here', 20_000); assert.ok(!a.phases.some(([p]) => p === 'taken'), `${how} after ${wait}`); assert.ok(s.t - from < (how === 'cut' ? 1500 : 16_000), `${how} after ${wait}: ${s.t - from}`); await go(s, 1000); assert.equal(people(b).length, 2); await go(s, 16_000); assert.equal(people(b).length, 2);
    }
    assert.ok(ghosts >= 6, `${ghosts}`);
  });

  test('the line dies as he comes back, before he had the new secret: the same place, by the one he has', async () => {
    let lost = 0; for (const how of ['cut', 'silence']) for (let wait = 40; wait <= 560; wait += 40) {
      const [s, a] = await street(['alice'], { delay: 100 }); await go(s, 1000); const { self } = a.session, { kept } = a; a.wire.cut(); const n = a.opened, ins = () => s.log.filter((e) => e.type === 'in').length, was = ins(); await until(s, () => a.opened > n); await go(s, wait); if (how === 'cut') a.wire.cut(); else a.wire.quiet = true;
      if (a.kept === kept && ins() > was) lost++; // a new secret was made, and never got here
      await go(s, 1000); await until(s, () => last(a) === 'here', 25_000); assert.equal(a.session.self, self, `${how} after ${wait}`); assert.ok(!a.phases.some(([p]) => p === 'taken'));
    }
    assert.ok(lost >= 4, `${lost}`);
  });

  test('another tab with the place is never pushed out by those retries', async () => {
    for (const how of ['cut', 'silence']) { const [s, a] = await street(['alice']); await go(s, 500); const b = Object.assign(new Page(s, 'alice'), { delay: 100 }); await go(s, 120); if (how === 'cut') b.wire.cut(); else b.wire.quiet = true; await go(s, 30_000); assert.deepEqual([last(a), last(b)], ['here', 'taken'], how); assert.equal(a.opened, 1); }
  });

  test('storage that keeps failing: the page knocks less and less often, and is back once it works', async () => {
    const kept = new store.MemoryStore(), real = kept.commit.bind(kept), [s, a, b] = await street(['alice', 'bob'], {}, kept); await go(s, 6000);
    kept.commit = () => { throw new Error('disk full'); }; const from = a.opened; await go(s, 60_000);
    const tries = a.opened - from; assert.ok(tries >= 5 && tries <= 40, `${tries} connections in a minute`);
    kept.commit = real; await go(s, 12_000); for (const p of [a, b]) { assert.equal(last(p), 'here'); same(p.at, p.session.pose); assert.equal(people(p).length, 2); }
  });

  for (const how of ['stop', 'kill']) test(`the server goes (${how}) with one tab in, one replaced and one asking: only the first comes back by itself`, async () => {
    const [s, old] = await street(['alice']), a = new Page(s, 'alice'); await until(s, () => last(a) === 'taken'); a.session.continueHere(); await until(s, () => last(a) === 'here'); const c = new Page(s, 'alice'); await until(s, () => last(c) === 'taken');
    const n = [old.opened, c.opened]; await restart(s, how); await go(s, 30_000); assert.deepEqual([last(old), last(a), last(c)], ['replaced', 'here', 'taken']); assert.deepEqual([old.opened, c.opened], n, 'those two try nothing'); assert.equal(people(a).length, 1);
    c.session.continueHere(); await go(s, 3000); if (last(c) === 'taken') { c.session.continueHere(); await go(s, 2000); } assert.deepEqual([last(a), last(c)], ['replaced', 'here']); assert.equal(people(c).length, 1);
  });
});
