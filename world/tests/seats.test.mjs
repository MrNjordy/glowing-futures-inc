// Sitting: who has which seat, what everybody in the room sees of it, and what the page makes of a no. No browser.
import assert from 'node:assert/strict';
import test from 'node:test';
import { load, presence, rooms, store } from './harness-more.mjs';
import { CLOSED, Hall, read } from './lines.mjs';
import { net, Page, Street } from './page.mjs';

const { SEATS, bySeat } = load('world/core/seats.js'), BENCH = [0, 1, 2]; // the Lobby's bench: three places, one spot to sit down from
const hall = () => new Hall(new store.MemoryStore()), seat = (t, id = t.self) => t.actors.get(id)?.seat;
const come = (h, as, x = 10, y = 10.8) => { const t = h.tab(as).in(); t.raw({ type: 'ready' }); h.pass(); t.x = t.pose.x; t.y = t.pose.y; t.walk(x, y); h.pass(); h.pass(); return t; };
const sit = (h, t, n, more) => { t.post({ type: 'move', x: t.x, y: t.y, facing: 'S', moving: false, ...(n !== undefined && { seat: n }), ...more }); h.pass(); h.pass(); return seat(t); };

test('every seat has a place to sit down from, on the floor, clear of the furniture and out of the doorways', () => {
  for (const [id, seats] of Object.entries(SEATS)) for (const [x, y] of seats) {
    assert.ok(presence.standable(id, { x, y }), `${id} ${x},${y}`);
    for (const l of rooms.linksOf(id)) { const { out, along } = rooms.pastDoor(rooms.ROOMS[id], l.door, { x, y }); assert.ok(Math.abs(along) > l.door.half || out < -0.5, `${id}: in the doorway to ${l.to}`); }
  }
  assert.ok(bySeat('lobby', 0, { x: 10.6, y: 10.4 })); assert.ok(!bySeat('lobby', 0, { x: 10, y: 9.9 })); for (const n of [7, -1, 0.5, NaN]) assert.ok(!bySeat('lobby', n, { x: 10, y: 10.8 })); assert.ok(!bySeat('cooling', 0, { x: 1, y: 1 }));
});

test('sitting down is seen by everybody in the room, also by who comes in later, and getting up too', () => {
  const h = hall(), a = come(h, 'alice'), b = h.tab('bob').in(); assert.equal(seat(a), undefined); assert.ok(!('seat' in b.actors.get(a.self)));
  assert.equal(sit(h, a, 1), 1); assert.equal(seat(b, a.self), 1); const c = h.tab().in(); h.pass(); assert.equal(seat(c, a.self), 1);
  for (const t of [a, b, c]) { assert.deepEqual(Object.keys(t.actors.get(a.self)).sort(), ['facing', 'id', 'kind', 'look', 'moving', 'seat', 'x', 'y']); t.matches(); }
  // He stands where he stood, as far as walking goes.
  assert.deepEqual([a.pose.x, a.pose.y], [10, 10.8]); sit(h, a); for (const t of [a, b, c]) { assert.ok(!('seat' in t.actors.get(a.self))); t.matches(); }
});

test('one to a seat: whoever is second keeps standing, and nothing else of what he said is lost', () => {
  const h = hall(), a = come(h, 'alice'), b = come(h, 'bob'), c = come(h); assert.equal(sit(h, a, 0), 0);
  const n = b.heard.length; assert.equal(sit(h, b, 0, { facing: 'E' }), undefined); assert.equal(b.actors.get(b.self).facing, 'E'); assert.equal(b.moved, b.seq); assert.ok(!b.heard.slice(n).some((m) => m.type === 'refused')); assert.equal(seat(a), 0);
  assert.equal(sit(h, b, 1), 1); assert.equal(sit(h, c, 1), undefined); assert.equal(sit(h, c, 2), 2); assert.deepEqual([a, b, c].map((t) => seat(a, t.self)), BENCH);
  // On to another one, and the first is free again. The same said twice changes nothing.
  sit(h, a); assert.equal(sit(h, b, 0), 0); assert.equal(sit(h, b, 0), 0); assert.equal(sit(h, a, 1), 1);
  // Two at the very same moment: the first one heard.
  sit(h, a); sit(h, b); for (const t of [a, b]) t.post({ type: 'move', x: t.x, y: t.y, facing: 'S', moving: false, seat: 0 }); h.pass(); h.pass(); assert.deepEqual([seat(a), seat(b)], [0, undefined]);
});

test('only from beside it, only a seat of this room, and never walking', () => {
  const h = hall(), a = come(h, 'alice', 10, 9.1); assert.equal(sit(h, a, 0), undefined, 'too far away'); assert.equal(a.moved, a.seq);
  a.walk(10, 10.8); for (const n of [3, 5, 7, 5000]) assert.equal(sit(h, a, n), undefined, 'seat ' + n);
  a.post({ type: 'move', x: a.x, y: a.y, facing: 'S', moving: true, seat: 0 }); h.pass(); assert.equal(a.answer(a.seq).why, 'invalid'); h.pass(); assert.equal(seat(a), undefined);
  const ok = { type: 'move', seq: 1, visit: 1, x: 1, y: 1, facing: 'S', moving: false }; assert.ok(read(JSON.stringify({ ...ok, seat: 0 })).message);
  for (const no of [-1, 0.5, '1', null, true, [1], 1e300]) { assert.equal(read(JSON.stringify({ ...ok, seat: no })), undefined, String(no)); const t = h.tab().in(); t.raw({ ...ok, visit: t.visit, seat: no }); assert.equal(t.closed, CLOSED.invalid); }
});

test('any step gets him up, a door and a journey too, and the seat is free', () => {
  const h = hall(), a = come(h, 'alice'), b = come(h, 'bob'); sit(h, a, 0); a.move(10.2, 10.6, true); h.pass(); h.pass(); assert.equal(seat(a), undefined); assert.equal(sit(h, b, 0), 0);
  // A step the world refuses isn't one: he is where he was, on his seat.
  b.move(3, 3, true); h.pass(); h.pass(); assert.equal(b.answer(b.seq).why, 'too-fast'); assert.equal(seat(b), 0);
  h.run(2500); b.post({ type: 'travel', to: 'mine' }); h.pass(); assert.equal(b.room, 'mine'); h.run(300); assert.equal(seat(b), undefined); a.walk(10, 10.8); assert.equal(sit(h, a, 0), 0);
  const c = come(h); c.post({ type: 'travel', to: 'west' }); h.pass(); assert.equal(c.room, 'west'); h.pass(); Object.assign(c, { x: c.pose.x, y: c.pose.y }); c.walk(4.55, 1.05); assert.equal(sit(h, c, 1), 1); assert.equal(seat(a), 0, 'seats have their own numbers in every room');
});

test('a line lost: the seat is kept as long as the place is, then it is free', () => {
  const h = hall(), a = come(h, 'alice'), b = come(h, 'bob'); sit(h, a, 0); a.drop(); h.run(5000); assert.equal(seat(b, a.self), 0); assert.equal(sit(h, b, 0), undefined);
  const again = h.tab('alice').resume(a.secret); h.pass(); h.pass(); assert.equal(seat(again), 0); again.drop(); h.run(16_000); assert.ok(!b.actors.has(again.self)); assert.equal(sit(h, b, 0), 0);
  b.raw({ type: 'leave' }); h.pass(); const c = come(h); assert.equal(sit(h, c, 0), 0);
});

// ---------- the page's own side ----------

const street = async (...who) => { const s = new Street(new store.MemoryStore()), pages = who.map((as) => new Page(s, as)); await settle(s, 3000); for (const p of pages) { assert.equal(p.session.phase, 'here'); p.fixes.length = 0; } return [s, ...pages]; }; // (on coming in he's told where he is)
const settle = async (s, ms) => { for (let i = 0; i < ms / 100; i++) { s.go(100); await null; await null; await null; } };
const there = async (s, p, x = 10, y = 10.8) => { p.walk({ x, y }); await settle(s, 3000); assert.ok(Math.hypot(p.at.x - x, p.at.y - y) < 0.01); };
const own = (p) => p.session.actors.get(p.session.self).seat, seen = (p, q) => p.timeline.where(q.session.self);

test('two pages: he sits, she sees it a moment later, he walks off and is never seen walking on his seat', async () => {
  const [s, a, b] = await street('alice', 'bob'); await there(s, a); a.seat = 0; await settle(s, 1000);
  assert.equal(own(a), 0); assert.equal(a.seat, 0); assert.equal(seen(b, a).seat, 0); assert.ok(b.session.taken(0)); assert.ok(!a.session.taken(0), 'his own isn\'t somebody else\'s'); assert.ok(!b.session.taken(1));
  const sent = a.sent.length; await settle(s, 5000); assert.equal(a.sent.slice(sent).filter((m) => m.type === 'move').length, 0, 'sitting still, he has nothing to say');
  a.walk({ x: 12, y: 8 }); const wrong = []; let walked = 0; s.go(2500, () => { const w = seen(b, a); if (w.moving) walked++; if (w.moving && w.seat !== undefined) wrong.push(w); if (w.seat === undefined && b.session.taken(0)) wrong.push('taken'); }); assert.ok(walked > 20); assert.deepEqual(wrong, []); assert.equal(seen(b, a).seat, undefined); assert.ok(!b.session.taken(0)); assert.deepEqual([a.fixes, b.fixes], [[], []]);
});

test('both for the same seat at once, on slow lines: one has it, the other gets up by himself, once', async () => {
  const [s, a, b] = await street('alice', 'bob'); await there(s, a); await there(s, b); a.delay = b.delay = 180; a.seat = b.seat = 1; await settle(s, 2500);
  const sat = [a, b].filter((p) => p.seat === 1); assert.equal(sat.length, 1); const [other] = [a, b].filter((p) => p !== sat[0]); assert.equal(other.seat, undefined); assert.deepEqual([own(sat[0]), own(other)], [1, undefined]); assert.ok(other.session.taken(1)); assert.deepEqual([a.fixes, b.fixes], [[], []], 'and nobody is moved');
  other.seat = 2; await settle(s, 2500); assert.deepEqual([own(sat[0]), own(other), other.seat], [1, 2, 2]);
});

test('his line goes and comes back: he sits as he sat. Too long, and he comes in anew, standing', async () => {
  const [s, a, b] = await street('alice', 'bob'); await there(s, a); a.seat = 0; await settle(s, 800); a.down = true; a.wire.cut(); await settle(s, 4000); assert.equal(a.seat, 0); assert.equal(seen(b, a).seat, 0);
  a.down = false; await settle(s, 6000); assert.equal(a.session.phase, 'here'); assert.deepEqual([a.seat, own(a)], [0, 0]); assert.equal(seen(b, a).seat, 0);
  // Out of sight, he stays where he sits.
  a.hidden = true; a.session.still(); await settle(s, 2000); assert.equal(seen(b, a).seat, 0); a.hidden = false; await settle(s, 500); assert.equal(own(a), 0);
  a.down = true; a.wire.cut(); await settle(s, 20_000); assert.ok(!b.session.taken(0)); a.down = false; await settle(s, 9000); assert.equal(a.session.phase, 'here'); assert.equal(a.seat, undefined); assert.equal(own(a), undefined);
});

test('the page starts again while he sits: he stands beside his seat, for everybody', async () => {
  const [s, a, b] = await street('alice', 'bob'); await there(s, a); a.seat = 0; await settle(s, 800); a.wire.onclose = null; a.wire.cut(); a.at = a.seat = undefined; a.load(); await settle(s, 3000);
  assert.equal(a.session.phase, 'here'); assert.ok(Math.hypot(a.at.x - 10, a.at.y - 10.8) < 0.01); assert.equal(own(a), undefined); assert.equal(seen(b, a).seat, undefined); assert.ok(!b.session.taken(0));
});

test('between two frames: seated until the very one that has him up, and again from the one that has him down', () => {
  const t = new net.Timeline(), f = (tick, x, seat) => t.frame(tick, tick / 30 * 1000, [{ id: 'a', kind: 'human', x, y: 5, facing: 'S', moving: false, seat }]);
  f(0, 1, 3); f(6, 1, 3); f(12, 2, undefined); f(18, 3, undefined); f(24, 3, 2); const at = (tick) => { t.advance((tick / 30 + 0.25) * 1000); return t.where('a'); };
  assert.equal(at(3).seat, 3); assert.equal(at(8).seat, undefined, 'already walking'); assert.equal(at(15).seat, undefined); assert.equal(at(21).seat, undefined); assert.equal(at(24.5).seat, 2);
});
