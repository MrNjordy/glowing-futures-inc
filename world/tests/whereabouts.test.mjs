// The map's numbers: how many people are in each room and in the bunker, and nobody who doesn't want to be found. No browser.
import assert from 'node:assert/strict';
import test from 'node:test';
import { presence, rooms, store } from './harness-more.mjs';
import { CLOSED, Hall, LIMITS } from './lines.mjs';
import { Page, Street } from './page.mjs';

const hall = () => new Hall(new store.MemoryStore()), told = (t) => t.heard.filter((m) => m.type === 'crowd'), last = (t) => { const { type, ...m } = told(t).at(-1) ?? {}; return m; };
const come = (h, as, on = true) => { const t = h.tab(as).in(); t.raw({ type: 'ready' }); if (on !== undefined) t.raw({ type: 'map', on }); return t; };
const go = (h, t, to) => { h.run(2500); t.post({ type: 'travel', to }); h.pass(); assert.equal(t.room, to); };

test('who is where, in numbers: coming, going to another room, a line lost and leaving', () => {
  const h = hall(), a = come(h, 'alice'), b = come(h, 'bob'); h.run(1100); for (const t of [a, b]) assert.deepEqual(last(t), { all: 2, rooms: { lobby: 2 } });
  const c = come(h); h.run(1100); for (const t of [a, b, c]) assert.deepEqual(last(t), { all: 3, rooms: { lobby: 3 } });
  go(h, b, 'mine'); h.run(1100); for (const t of [a, b, c]) assert.deepEqual(last(t), { all: 3, rooms: { lobby: 2, mine: 1 } });
  // He is kept a place for a moment, and stands there for everybody: he still counts. Then no more.
  c.drop(); h.run(1100); assert.deepEqual(last(a), { all: 3, rooms: { lobby: 2, mine: 1 } }); h.run(16_000); assert.deepEqual(last(a), { all: 2, rooms: { lobby: 1, mine: 1 } });
  b.raw({ type: 'leave' }); h.run(1100); assert.deepEqual(last(a), { all: 1, rooms: { lobby: 1 } });
});

test('only when it changes, and only numbers', () => {
  const h = hall(), a = come(h, 'alice'); come(h, 'bob'); h.run(1100); const n = told(a).length; h.run(20_000); assert.equal(told(a).length, n); assert.ok(n <= 2);
  for (const m of told(a)) { assert.deepEqual(Object.keys(m).sort(), ['all', 'rooms', 'type']); assert.ok(Object.values(m.rooms).every(Number.isInteger)); }
});

test('who isn\'t to be shown is in the total alone, from the first moment, for everybody, himself included', () => {
  const h = hall(), a = come(h, 'alice'); h.run(1100);
  const b = h.tab('bob').in(); h.run(3000); assert.deepEqual(last(a), { all: 2, rooms: { lobby: 1 } }, 'his page hasn\'t said'); b.raw({ type: 'map', on: false }); h.run(1100); assert.deepEqual(last(a), { all: 2, rooms: { lobby: 1 } });
  go(h, b, 'mine'); h.run(1100); for (const t of [a, b]) assert.deepEqual(last(t), { all: 2, rooms: { lobby: 1 } }); assert.ok(!JSON.stringify([...told(a), ...told(b)]).includes('mine'));
  b.raw({ type: 'map', on: true }); h.run(1100); assert.deepEqual(last(a), { all: 2, rooms: { lobby: 1, mine: 1 } }); b.raw({ type: 'map', on: false }); h.run(1100); assert.deepEqual(last(a), { all: 2, rooms: { lobby: 1 } });
  // Whoever is in the same room sees him all the same.
  go(h, a, 'mine'); assert.equal([...a.actors.values()].filter((x) => x.kind === 'human').length, 2);
});

test('back on another line, or in another tab: that page says it anew, and until then he isn\'t shown', () => {
  const h = hall(), a = come(h, 'alice'), b = come(h, 'bob'); h.run(1100); assert.deepEqual(last(a), { all: 2, rooms: { lobby: 2 } });
  b.drop(); const again = h.tab('bob').resume(b.secret); h.run(1100); assert.equal(again.closed, undefined); assert.deepEqual(last(a), { all: 2, rooms: { lobby: 1 } }); again.raw({ type: 'map', on: true }); h.run(1100); assert.deepEqual(last(a), { all: 2, rooms: { lobby: 2 } });
  const other = h.tab('bob').hello(); h.pass(); other.takeover(); h.run(1100); assert.equal(again.closed, CLOSED.replaced); assert.deepEqual(last(a), { all: 2, rooms: { lobby: 1 } });
});

test('a room that isn\'t on the map is never named', () => {
  const h = hall(), a = come(h, 'alice'); come(h, 'bob'); h.run(1100); const real = h.world.room.bind(h.world);
  const off = Object.keys(rooms.ROOMS).filter((id) => !presence.onTheMap(id)); assert.ok(off.length); for (const room of off) { let n = 0; h.world.room = (...who) => (n++ % 2 ? room : real(...who)); h.run(1100); assert.deepEqual(last(a), { all: 2, rooms: { lobby: 1 } }, room); }
  assert.ok(!off.some((id) => JSON.stringify(told(a)).includes(`"${id}"`)));
});

test('whoever waits for a place isn\'t counted and hears nothing of it; anything else than yes or no is no message', () => {
  const h = hall(), all = Array.from({ length: LIMITS.places }, () => come(h)), w = h.tab().queue(); h.run(1100); assert.ok(w.wait); assert.equal(told(w).length, 0); assert.deepEqual(last(all[0]), { all: 16, rooms: { lobby: 16 } });
  w.raw({ type: 'map', on: true }); assert.equal(w.closed, CLOSED.invalid);
  for (const m of [{ type: 'map' }, { type: 'map', on: 1 }, { type: 'map', on: true, room: 'mine' }]) { const t = all.pop(); t.raw(m); assert.equal(t.closed, CLOSED.invalid, JSON.stringify(m)); }
  const early = h.tab().connect(); early.raw({ type: 'map', on: true }); assert.equal(early.closed, CLOSED.invalid);
});

test('the page says it on every line, as he chose, and knows nothing without one', async () => {
  const street = new Street(new store.MemoryStore()), settle = async (ms) => { for (let i = 0; i < ms / 100; i++) { street.go(100); await null; await null; await null; } };
  const p = new Page(street, 'alice'), q = new Page(street, 'bob'); q.onMap = false; await settle(3000); assert.equal(p.session.phase, 'here'); assert.equal(q.session.phase, 'here');
  for (const x of [p, q]) assert.deepEqual(x.session.crowd, { all: 2, rooms: { lobby: 1 } });
  q.onMap = true; q.session.tellMap(); await settle(1500); assert.deepEqual(p.session.crowd, { all: 2, rooms: { lobby: 2 } });
  q.onMap = false; q.down = true; q.wire.end(1006); await settle(500); assert.equal(q.session.crowd, undefined); q.session.tellMap(); q.down = false; await settle(6000); assert.equal(q.session.phase, 'here');
  assert.deepEqual(p.session.crowd, { all: 2, rooms: { lobby: 1 } }); assert.deepEqual(q.session.crowd, p.session.crowd); assert.ok(p.counts.length >= 3);
});
