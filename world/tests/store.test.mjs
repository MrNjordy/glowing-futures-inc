// The Company Store on the server: a room between the Lobby and the Residential Wing, with a way to each. No page in here.
import assert from 'node:assert/strict';
import test from 'node:test';
import { load, store } from './harness-more.mjs';
import { Hall } from './lines.mjs';

const { PLACES, STORE, STORE_DOORS, TO_STORE, linksOf, roomOf } = load('bunker/src/homes/plan.js'), solo = load('bunker/src/roomData.js'), { layout, ROOM_DATA } = solo;
const { mapped, onTheMap, standable } = load('world/core/presence.js'), { FURNITURE } = load('world/core/furniture.js');
const hall = () => new Hall(new store.MemoryStore()), ready = (h, as) => { const t = h.tab(as).in(); t.raw({ type: 'ready' }); h.run(2500); return t; };
const here = (t) => { t.x = t.pose.x; t.y = t.pose.y; }, through = (h, t, to) => { t.post({ type: 'door', to, after: t.seq }); h.pass(); h.pass(); assert.equal(t.room, to, JSON.stringify(t.answer(t.seq))); here(t); h.run(600); };

test('on the plan: no two rooms in one place, every doorway the same from both sides, and three ways round', () => {
  const l = layout({ ...ROOM_DATA, 'wing-1': roomOf('wing-1'), store: STORE }, PLACES.map(({ room, ...p }) => ({ ...p, ...(room && { room: room.id }) }))); assert.deepEqual(l.planProblems(), []);
  const to = (id) => linksOf(id).map((k) => k.to).sort(); assert.deepEqual(to('store'), ['lobby', 'wing-1']); assert.deepEqual(to('lobby'), ['store', 'west', 'wing-1']); assert.deepEqual(to('wing-1'), ['lobby', 'store']);
  assert.ok(onTheMap('store')); assert.equal(mapped('store'), 'store');
});

test('the ordinary bunker, the one on the website, knows nothing of it', () => {
  assert.ok(!solo.PLACES.some((p) => p.id === 'store')); assert.equal(solo.ROOMS.store, undefined); assert.deepEqual(solo.linksOf('lobby').map((k) => k.to), ['west']);
});

test('on foot, right round: from the Lobby into the store, on into the wing, and back into the Lobby; and the other way', () => {
  const h = hall(), a = ready(h, 'alice'), b = ready(h, 'bob'), { lobby, wing } = STORE_DOORS;
  a.walk(16, 10.8); a.walk(19.7, TO_STORE.lobby); through(h, a, 'store'); assert.ok(Math.abs(a.y - lobby.at) < 0.3, 'in at the doorway he left by');
  a.walk(4, 1.8); a.walk(wing.at, 0.4); through(h, a, 'wing-1'); assert.ok(Math.abs(a.x - TO_STORE.wing) < 0.3); a.walk(2, 1.5); a.walk(0.4, 1.5); through(h, a, 'lobby');
  b.walk(18.6, 7.8); b.walk(19.7, 6); through(h, b, 'wing-1'); b.walk(TO_STORE.wing, 2.6); through(h, b, 'store'); b.walk(4, 1.8); b.walk(0.3, lobby.at); through(h, b, 'lobby');
});

test('a visitor may walk in too, and by the map; a door is refused from too far away', () => {
  const h = hall(), v = ready(h); v.post({ type: 'travel', to: 'store' }); h.pass(); h.pass(); assert.equal(v.room, 'store'); here(v); h.run(2100);
  v.post({ type: 'door', to: 'wing-1', after: v.seq }); h.pass(); assert.equal(v.room, 'store');
});

test('sixteen come in by the map: every one on the floor, clear of the furniture and of each other', () => {
  const h = hall(), all = [...Array(16)].map(() => ready(h)); for (const t of all) { t.post({ type: 'travel', to: 'store' }); h.pass(); h.pass(); assert.equal(t.room, 'store'); }
  all.forEach((t, i) => { const p = { x: t.pose.x, y: t.pose.y }; assert.ok(standable('store', p, FURNITURE.store), JSON.stringify(p)); for (const o of all.slice(i + 1)) assert.ok(Math.hypot(p.x - o.pose.x, p.y - o.pose.y) >= 0.69, `${JSON.stringify([p, o.pose])}`); });
});
