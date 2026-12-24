// What a page does with its line to the world (bunker/src/net/session.ts, timeline.ts): the
// real gateway, no browser and no network, delays and cuts where the test wants them.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { rooms, store } from './harness-more.mjs';
import { net, Page, Street } from './page.mjs';

const breathe = () => new Promise((ok) => setImmediate(ok));
/** Time goes by, with the page's own promises kept. */
const go = async (s, ms, each) => { for (let left = ms; left > 0; left -= 50) { await breathe(); s.go(Math.min(50, left), each); } await breathe(); };
const until = async (s, what, ms = 10_000) => { for (let t = 0; !what(); t += 17) { assert.ok(t < ms, 'never: ' + what); await breathe(); s.go(1000 / 60); } };
const street = async (names, o = {}) => { const s = new Street(new store.MemoryStore()), pages = names.map((n) => Object.assign(new Page(s, n), o)); await until(s, () => pages.every((p) => p.at)); return [s, ...pages]; };
const last = (p) => p.phases.at(-1)[0], people = (p) => [...p.session.actors.values()].filter((a) => a.kind === 'human');
const same = (a, b) => assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 0.05, `${JSON.stringify(a)} ${JSON.stringify(b)}`);

describe('a page and the world', { concurrency: 4 }, () => {
  for (const [name, o] of [['a good line', {}], ['100 ms each way and up to 60 more', { delay: 100, jitter: 60 }]]) {
    test(`every doorway, both ways, on ${name}: nobody is refused or pulled back`, async () => {
      const [s, a, b] = await street(['alice', 'bob'], o); let doors = 0; const seen = new Set();
      const ways = Object.keys(rooms.ROOMS).flatMap((id) => rooms.linksOf(id).map((l) => [id, l.to]));
      for (const [from, to] of ways) {
        if (a.room !== from) { if (rooms.PLACES.some((p) => p.id === from && p.room)) await Promise.all([a.travel(from).catch(() => {}), go(s, 4500)]); }
        if (a.room !== from) continue;
        const fixes = a.fixes.length, refused = a.refusals.length; a.through(to); await until(s, () => a.room === to); await go(s, 1500);
        assert.equal(a.session.room, to, `${from} to ${to}`); assert.equal(a.fixes.length, fixes, `${from} to ${to} pulled back`); assert.equal(a.refusals.length, refused, `${from} to ${to}`);
        same(a.at, a.session.pose); seen.add(from + '>' + to); doors++;
      }
      assert.equal(doors, 16); assert.equal(seen.size, 16); assert.equal(b.session.phase, 'here');
    });
  }

  test('what B is shown of A: on the path, close to the world\'s own account, never backwards, and exact once A stops', async () => {
    for (const o of [{}, { delay: 100, jitter: 60 }]) {
      const [s, a, b] = await street(['alice', 'bob'], o), hist = [], off = []; let x = -1, back = 0;
      s.passed = () => { const f = s.world.frame('lobby'), m = f.actors.find((q) => q.id === a.session.self); hist.push({ tick: f.tick, x: m.x, y: m.y }); };
      const see = () => { const w = b.timeline.where(a.session.self), t = b.timeline.tick, i = hist.findLastIndex((h) => h.tick <= t), h = hist[i], n = hist[i + 1]; if (!w || !h || !n) return; const k = (t - h.tick) / (n.tick - h.tick); off.push(Math.hypot(w.x - h.x - (n.x - h.x) * k, w.y - h.y - (n.y - h.y) * k)); };
      for (let i = 0; i < 3; i++) { a.walk({ x: 14, y: 9.1 }, { x: 14, y: 6.5 }, { x: 10, y: 6.5 }, { x: 14, y: 6.5 }, { x: 14, y: 9.1 }, { x: 9, y: 9.1 }); await go(s, 8500, see); }
      await go(s, 700); same(b.timeline.where(a.session.self), a.at); assert.equal(b.timeline.where(a.session.self).moving, false);
      off.sort((p, q) => p - q); const p95 = off[Math.floor(off.length * 0.95)]; assert.ok(p95 < 0.35, `${p95}`);
      x = a.at.x; a.walk({ x: 15, y: 9.1 }); await go(s, 3000, () => { const w = b.timeline.where(a.session.self); if (w.x < x - 1e-9) back++; x = w.x; }); assert.equal(back, 0);
    }
  });

  test('A goes through a door: gone from B\'s room within a quarter of a second, and back once', async () => {
    const [s, a, b] = await street(['alice', 'bob']), took = [];
    for (let i = 0; i < 10; i++) {
      const id = a.session.self; let left; a.through('west'); await until(s, () => { if (a.room === 'west' && left === undefined) left = s.t; return left !== undefined && !b.session.actors.has(id); }); took.push(s.t - left);
      await go(s, 1000); a.through('lobby'); await until(s, () => people(b).length === 2); await go(s, 900); assert.equal(people(b).length, 2);
    }
    assert.ok(Math.max(...took) <= 250, `${took}`);
  });

  test('a refused step is put right once; not if a later one was taken', async () => {
    const [s, a] = await street(['alice']); a.fixes = []; await go(s, 500); const was = { ...a.at };
    a.at = { x: was.x + 5, y: was.y }; await go(s, 600); assert.equal(a.fixes.length, 1); same(a.at, was); await go(s, 1000); assert.equal(a.fixes.length, 1); same(a.session.pose, was);
    s.go(s.next - s.t + 1); a.at = { x: was.x + 4, y: was.y }; s.go(17); a.at = { ...was, x: was.x + 0.3 }; a.facing = 'N'; await go(s, 1000); assert.equal(a.fixes.length, 1, 'a later step was taken'); same(a.session.pose, a.at);
  });

  test('a door the world refuses: back in the room he came from, where the world has him', async () => {
    const [s, a] = await street(['alice'], { delay: 60 }); a.fixes = []; await go(s, 500); const was = { ...a.at };
    // The screen says he's at the door; he can't have got there.
    a.at = rooms.atDoor(rooms.ROOMS.lobby, rooms.linksOf('lobby').find((l) => l.to === 'west').door, 0.9); a.through('west'); await until(s, () => a.room === 'west'); await until(s, () => a.room === 'lobby'); same(a.at, was);
    await go(s, 1000); a.walk({ x: was.x + 1, y: was.y }); await go(s, 1000); same(a.session.pose, { x: was.x + 1, y: was.y }); assert.equal(a.session.frozen, false);
  });

  test('journeys: one at a time, two close together both arrive, a refused one leaves him where he is', async () => {
    const [s, a] = await street(['alice'], { delay: 100 }); const first = a.travel('west'); assert.equal(a.session.frozen, true); await assert.rejects(a.session.travel('mine')); await go(s, 500); assert.equal((await first).room, 'west');
    const second = a.travel('pension'); await go(s, 3000); assert.equal((await second).room, 'pension'); await go(s, 500); assert.equal(a.refusals.length, 0, 'it waited rather than ask too soon');
    const no = a.travel('nowhere').then(() => 'yes', (e) => e.message); await go(s, 3000); assert.equal(await no, 'closed'); assert.equal(a.session.frozen, false); assert.equal(a.room, 'pension');
    const lift = a.travel('mine', 'lift').then(() => 'yes', (e) => e.message); await go(s, 3000); assert.equal(await lift, 'closed'); await go(s, 300); assert.equal(a.session.room, 'pension'); assert.equal(last(a), 'here');
  });

  test('the lift: from beside it, both ways, out at its door', async () => {
    const [s, a] = await street(['alice']); a.walk({ x: 18, y: 0.95 }); await go(s, 4500); assert.equal(a.fixes.length, 1, 'only on coming in');
    for (const [to, x] of [['mine', 14.5], ['lobby', 18]]) { const p = a.travel(to, 'lift'); await go(s, 3000); assert.deepEqual(await p, { room: to, at: { x, y: 1.15 } }); same(a.session.pose, { x, y: 1.15 }); }
  });

  test('the last step before a stop always gets there, and turning on the spot never floods the line', async () => {
    const [s, a] = await street(['alice']); const from = a.sent.length; let i = 0; const real = a.session.moved.bind(a.session); a.session.moved = (h, at, f, m) => real(h, at, 'SWNE'[i++ % 4], m);
    await go(s, 10_000); assert.ok(a.sent.length - from < 160, `${a.sent.length - from}`); assert.equal(last(a), 'here'); a.session.moved = real; a.walk({ x: a.at.x + 2.03, y: a.at.y }); await go(s, 1500); assert.deepEqual(a.session.pose, a.at); assert.equal(a.sent.findLast((m) => m.type === 'move').moving, false);
  });

  test('silence: still after 1.5 s, one new line after 3, the same place; B plays on', async () => {
    const [s, a, b] = await street(['alice', 'bob']); await go(s, 6000); a.walk({ x: 12, y: 9.1 }); await go(s, 1000); const { self } = a.session, opened = a.opened, lefts = b.heard.length;
    a.wire.quiet = true; await go(s, 1250); assert.equal(a.session.frozen, false); await go(s, 350); assert.equal(a.session.frozen, true); const at = { ...a.at }; await go(s, 1000); same(a.at, at); assert.equal(a.opened, opened, 'not yet given up');
    await go(s, 1500); assert.equal(a.opened, opened + 1); assert.equal(last(a), 'here'); assert.equal(a.session.self, self); same(a.at, a.session.pose); await go(s, 15_000); assert.equal(a.opened, opened + 1); assert.equal(b.heard.slice(lefts).some((t) => t.includes('"type":"left"')), false); assert.equal(people(b).length, 2);
    a.walk({ x: 8, y: 9.1 }); await go(s, 2000); same(a.session.pose, { x: 8, y: 9.1 });
  });

  test('a short silence is only a pause', async () => {
    const [s, a] = await street(['alice']); await go(s, 500); const { opened } = a; s.asleep = true; await go(s, 2000); assert.equal(a.session.frozen, true); s.asleep = false; s.next = s.t; await go(s, 400); assert.equal(a.session.frozen, false); assert.equal(a.opened, opened);
  });

  test('cut for 5 s: the same place. For 20 s: the Lobby, afresh, once', async () => {
    const [s, a, b] = await street(['alice', 'bob']); a.through('west'); await until(s, () => a.room === 'west'); await go(s, 1500); const { self } = a.session, at = { ...a.at };
    a.down = true; a.wire.cut(); await go(s, 5000); assert.equal(last(a), 'down'); a.down = false; await go(s, 6000); assert.equal(a.session.self, self); same(a.at, at); assert.equal(a.room, 'west'); assert.equal(a.placed.at(-1).fresh, false);
    a.down = true; a.wire.cut(); const opened = a.opened; await go(s, 20_000); assert.ok(a.opened - opened <= 8, `${a.opened - opened} tries in 20 s`); a.down = false; await go(s, 7000); assert.equal(last(a), 'here'); assert.equal(a.room, 'lobby'); assert.deepEqual(a.placed.at(-1), { back: true, fresh: true }); assert.equal(people(b).length, 2);
  });

  test('cut while a door, or a journey, is on its way: he ends where the world has him, and can walk', async () => {
    for (const lost of [false, true]) for (const what of ['door', 'trip']) {
      const [s, a] = await street(['alice'], { delay: 100 }); await go(s, 500); let trip;
      if (what === 'door') { a.through('west'); await until(s, () => a.room === 'west'); } else { trip = a.travel('west').then(() => 'there', () => 'lost'); }
      if (lost) a.wire.quiet = true; else { await go(s, 100); a.wire.cut(); }
      await go(s, 9000); if (trip) assert.equal(await trip, 'lost'); assert.equal(last(a), 'here'); assert.equal(a.room, a.session.room); assert.equal(a.room, lost ? 'lobby' : 'west', what); same(a.at, a.session.pose); assert.equal(a.session.frozen, false);
      const to = { x: a.at.x + (lost ? 0.5 : 0), y: a.at.y + (lost ? 0 : 0.2) }; a.walk(to); await go(s, 1000); same(a.session.pose, to);
    }
  });

  test('two tabs: asked, never taken by itself; the older one stays stopped', async () => {
    const [s, a] = await street(['alice']); const b = new Page(s, 'alice'); await go(s, 1000); assert.equal(last(b), 'taken'); assert.equal(last(a), 'here'); const tries = b.opened;
    await go(s, 70_000); assert.equal(last(b), 'taken'); assert.equal(b.opened, tries, 'nothing is tried without an answer'); assert.equal(last(a), 'here');
    b.session.continueHere(); await go(s, 1500); assert.equal(last(b), 'here'); assert.equal(last(a), 'replaced'); assert.equal(b.placed.at(-1).fresh, false); assert.equal(a.kept, undefined);
    const old = a.opened; await go(s, 30_000); assert.equal(a.opened, old); assert.equal(last(a), 'replaced'); assert.equal(last(b), 'here'); assert.equal(people(b).length, 1);
    a.session.continueHere(); await go(s, 1500); assert.equal(last(a), 'here'); assert.equal(last(b), 'replaced');
  });

  test('lost for long enough to be replaced: the retry asks, and does not take it back', async () => {
    const [s, a] = await street(['alice']); a.down = true; a.wire.cut(); await go(s, 1000); const b = new Page(s, 'alice'); await go(s, 1000); if (last(b) === 'taken') { b.session.continueHere(); await go(s, 1000); } assert.equal(last(b), 'here');
    a.down = false; await go(s, 12_000); assert.equal(last(a), 'taken'); assert.equal(last(b), 'here'); await go(s, 5000); assert.equal(last(b), 'here');
  });

  test('a click that comes to nothing is not kept for later', async () => {
    const [s, a] = await street(['alice']), b = new Page(s, 'alice'); await go(s, 70_000); b.down = true; b.session.continueHere(); await go(s, 1000); assert.equal(last(b), 'down'); b.down = false; await go(s, 6000); assert.equal(last(b), 'taken'); assert.equal(last(a), 'here');
  });

  test('a full house: it keeps knocking, gently, and gets in when there is room', async () => {
    const [s, ...all] = await street(Array(16).fill(undefined)), late = new Page(s, 'bob'); await go(s, 30_000); assert.notEqual(last(late), 'here'); assert.ok(late.opened <= 11, `${late.opened}`); assert.ok(all.every((p) => last(p) === 'here'));
    all[0].down = true; all[0].wire.cut(); await go(s, 5000); assert.notEqual(last(late), 'here', 'kept for who lost the line'); await go(s, 25_000); assert.equal(last(late), 'here');
  });

  test('the server stops and starts: back in the Lobby by itself, told why', async () => {
    const [s, a, b] = await street(['alice', 'bob']); a.through('west'); await until(s, () => a.room === 'west'); await go(s, 1000); s.gate.stop(); a.down = b.down = true; for (const p of [a, b]) p.wire.cut(); s.asleep = true; await go(s, 3000); assert.equal(a.session.frozen, true);
    s.start(); s.next = s.t + 100; s.asleep = false; a.down = b.down = false; await go(s, 8000); for (const p of [a, b]) { assert.equal(last(p), 'here'); assert.equal(p.room, 'lobby'); assert.equal(p.placed.at(-1).fresh, true); } assert.equal(people(b).length, 2);
  });

  test('a page of another version stops for good', async () => {
    const [s, a] = await street(['alice']); a.wire.onmessage({ data: '{"type":"version","need":3}' }); const { opened } = a; await go(s, 30_000); assert.equal(last(a), 'version'); assert.equal(a.opened, opened);
  });

  test('a frame goes missing: one request for a whole picture, nothing believed until it comes', async () => {
    const [s, a, b] = await street(['alice', 'bob'], { delay: 100 }); await go(s, 500); const hear = b.wire.onmessage; let skipped = 0; b.wire.onmessage = (e) => { if (!skipped && e.data.startsWith('{"type":"delta"')) { skipped++; return; } hear(e); };
    a.walk({ x: 12, y: 9.1 }); await until(s, () => !b.session.whole); await go(s, 1500); assert.equal(skipped, 1); assert.equal(b.sent.filter((m) => m.type === 'resync').length, 1); assert.equal(b.session.whole, true); same(b.session.actors.get(a.session.self), a.at); assert.ok(b.session.actors.get(a.session.self).look);
  });

  test('out of sight: he stops there, and coming back everyone is where they are now', async () => {
    const [s, a, b] = await street(['alice', 'bob']); await go(s, 500); b.walk({ x: 14, y: 9.1 }); await go(s, 500); b.hidden = true; b.session.still(); await go(s, 300); assert.equal(a.session.actors.get(b.session.self).moving, false);
    a.walk({ x: 14, y: 6 }); await go(s, 10_000); b.hidden = false; b.timeline.snap(); await go(s, 100); same(b.timeline.where(a.session.self), a.at); assert.equal(last(b), 'here');
  });

  // Out of sight in the middle of a crossing: nothing more is drawn, but nobody may see him walk on the spot.
  const hide = (p) => { p.hidden = true; p.session.still(); };
  /** Whether B is told, and shown, that A is walking. */
  const walks = (b, a) => { const x = b.session.actors.get(a.session.self); return x && [x.moving, b.timeline.where(a.session.self)?.moving]; };
  const crossing = async (delay) => { const [s, a, b] = await street(['alice', 'bob']); a.delay = delay; b.through('west'); await until(s, () => b.session.room === 'west'); await go(s, 3000); a.through('west'); await until(s, () => a.session.between); return [s, a, b]; };
  for (const delay of [0, 100]) test(`out of sight in a doorway, ${delay} ms away, before the world lets him in or after: others see him stop`, async () => {
    for (const wait of [0, 50, 100, 150, 200, 250, 300, 500]) {
      const [s, a, b] = await crossing(delay); await go(s, wait); hide(a); await go(s, 1500); assert.equal(a.session.room, 'west'); assert.deepEqual(walks(b, a), [false, false], `${wait} ms in`);
      const n = a.sent.length; await go(s, 10_000); assert.equal(a.sent.length, n, 'said once');
      a.hidden = false; await go(s, 400); const to = { x: a.at.x - 2, y: a.at.y }; a.walk(to); await go(s, 450); assert.equal(walks(b, a)[0], true, 'on again'); await go(s, 2000); same(a.session.pose, to); assert.deepEqual(walks(b, a), [false, false]); assert.equal(a.refusals.length, 0);
    }
  });
  test('out of sight as the world refuses the door: he stops in the room he came from', async () => {
    const [s, a, b] = await street(['alice', 'bob'], { delay: 100 }); a.through('west'); a.link = { ...a.link, to: 'pension', back: rooms.linksOf('west')[0].back }; await until(s, () => a.session.between); hide(a); await go(s, 1500);
    assert.equal(a.refusals.length, 1); assert.equal(a.session.room, 'lobby'); assert.deepEqual(walks(b, a), [false, false]);
    a.hidden = false; await go(s, 500); assert.equal(a.room, 'lobby'); same(a.at, a.session.pose); a.walk({ x: a.at.x + 1, y: a.at.y }); await go(s, 1500); same(a.session.pose, a.at);
  });
  test('out of sight as a step is refused, or in a short silence: he stops all the same', async () => {
    for (const how of ['refused', 'silence']) {
      const [s, a, b] = await street(['alice', 'bob'], { delay: 60 }); a.walk({ x: 16, y: 9.1 }); await go(s, 600); assert.equal(walks(b, a)[0], true);
      if (how === 'refused') { a.at = { x: a.at.x, y: a.at.y - 4 }; await go(s, 120); hide(a); }
      else { const { wire } = a, hear = wire.onmessage; wire.onmessage = () => {}; await until(s, () => a.session.silent); hide(a); wire.onmessage = hear; }
      await go(s, 1500); assert.equal(last(a), 'here'); assert.deepEqual(walks(b, a), [false, false], how);
    }
  });
  test('back in sight before the stop could be said: it is forgotten', async () => {
    const [s, a, b] = await crossing(100); hide(a); await go(s, 50); const n = a.sent.length; a.hidden = false; await go(s, 700); assert.deepEqual(a.sent.slice(n).filter((m) => m.type === 'move').slice(0, 3).map((m) => m.moving), [true, true, true]); await go(s, 2000); assert.deepEqual(walks(b, a), [false, false]); assert.equal(a.refusals.length, 0);
  });

  test('time on screen: held when there is no news, never back, and 40 minutes drift nowhere', () => {
    const t = new net.Timeline(); let tick = 0, before = 0; for (let ms = 0; ms < 2_400_000; ms += 50) { if (ms % 200 === 0) t.frame(tick += 6, ms * 1.0003, [{ id: 'a', x: 0, y: 0, facing: 'S', moving: false }]); t.advance(ms * 1.0003); if (ms > 5000) { assert.ok(t.tick >= before); const behind = tick - t.tick; assert.ok(behind > 0 && behind < 9, `${behind}`); } before = t.tick; }
    t.advance(2_400_000 * 1.0003 + 10_000); assert.ok(t.tick - tick < 330); assert.equal(t.where('a').x, 0);
  });
});
