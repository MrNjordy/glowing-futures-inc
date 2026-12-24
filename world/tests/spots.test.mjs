// Nobody is put where somebody already stands: coming in, from the map, out of the lift.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { Bench, presence, rooms, store } from './harness.mjs';
import { load } from './harness-more.mjs';

const { ROOMS } = rooms, spots = load('world/core/spots.js'), MOST = 16, NEAR = 0.7;
const bench = () => new Bench(new store.MemoryStore()), crowd = (b, n, from = 0) => Array.from({ length: n }, (_, i) => b.person('p' + (from + i)).join());
const closest = (l) => Math.min(...l.flatMap((p, i) => l.slice(i + 1).map((q) => Math.hypot(p.x - q.x, p.y - q.y))));
const apart = (l, what) => { assert.ok(closest(l) >= NEAR, `${what}: ${closest(l)}`); for (const p of l) assert.ok(presence.standable(p.room, p), `${what}: ${JSON.stringify([p.room, p.x, p.y])}`); };
const at = (p) => [p.room, p.x, p.y];

test('coming in: the first at the usual spot, and a full bunker with nobody on anybody', () => {
  const b = bench(), all = crowd(b, MOST), { x, y } = ROOMS.lobby.spawn;
  assert.deepEqual(at(all[0]), ['lobby', x, y]); apart(all, 'in one after another');
  const c = bench(), together = Array.from({ length: MOST }, (_, i) => c.person('q' + i).open('join')), out = c.pass(3);
  for (const p of together) p.hear(out); apart(together, 'all in one pass');
});

test('from the map: into every room it leads to, two together and all sixteen', () => {
  for (const to of Object.keys(ROOMS).filter((id) => id !== 'lobby' && presence.onTheMap(id))) for (const n of [2, MOST]) {
    const b = bench(), all = crowd(b, n); b.run(90); for (const p of all) p.post({ type: 'travel', to }); const out = b.pass(1); for (const p of all) p.hear(out);
    assert.deepEqual(at(all[0]), [to, ROOMS[to].spawn.x, ROOMS[to].spawn.y]); assert.ok(all.every((p) => p.room === to)); apart(all, `${n} to ${to}`);
  }
});

test('out of the lift: beside whoever is still standing there, both ways', () => {
  const b = bench(), all = crowd(b, 3); b.run(90);
  for (const [to, from] of [['mine', 'lobby'], ['lobby', 'mine']]) {
    for (const p of all) { p.walk(ROOMS[from].elevator.at, 1.2); p.ask({ type: 'travel', to, by: 'lift' }); assert.equal(p.room, to, JSON.stringify(p.heard)); }
    assert.deepEqual([all[0].x, all[0].y], [ROOMS[to].elevator.at, 1.15]); apart(all, 'out in ' + to); b.run(90);
  }
});

test('near is as good as on it; the usual spot is used again once it is free', () => {
  const b = bench(), { x, y } = ROOMS.lobby.spawn, ann = b.person('ann').join(); ann.walk(x + 0.4, y);
  const bob = b.person('bob').join(); apart([ann, bob], 'a step aside'); assert.notDeepEqual([bob.x, bob.y], [x, y]);
  ann.walk(x + 3, y); const cat = b.person('cat').join(); assert.deepEqual([cat.x, cat.y], [x, y]); apart([ann, bob, cat], 'three');
});

test('a place is kept for somebody whose line has gone, and he comes back to it', () => {
  const b = bench(), ann = b.person('ann').join(), was = at(ann); ann.end('lost'); b.run(30);
  const bob = b.person('bob').join(); apart([ann, bob], 'while he is away'); ann.resume(); assert.deepEqual(at(ann), was); apart([ann, bob], 'when he is back');
});

test('sixteen all round the usual spot, each a little off the listed ones: the next still has room', () => {
  const b = bench(), all = crowd(b, MOST - 1), taken = spots.SPOTS.lobby; b.run(200);
  all.forEach((p, i) => { p.walk(taken[i][0] + 0.3, taken[i][1] + 0.12); }); const last = b.person('last').join(), far = Math.min(...all.map((p) => Math.hypot(p.x - last.x, p.y - last.y)));
  assert.ok(far >= NEAR, `${far}`); assert.ok(presence.standable('lobby', last)); assert.ok(Math.hypot(last.x - 10, last.y - 9.1) < 5, 'not at the other end of the room');
});

test('through a doorway nothing has changed: he goes on from where he was', () => {
  const b = bench(), link = rooms.linksOf('lobby').find((l) => l.to === 'west'), stand = rooms.atDoor(ROOMS.lobby, link.door, -0.4), out = rooms.atDoor(ROOMS.lobby, link.door, 0.2), all = crowd(b, 2), seen = [];
  for (const p of all) { p.walk(stand.x, stand.y); p.walk(out.x, out.y); p.ask({ type: 'door', to: 'west', visit: p.visit }); assert.equal(p.room, 'west'); seen.push(at(p)); }
  assert.deepEqual(seen[0], seen[1]);
});

test('the list: one for everybody, the usual one first, on the floor and apart; more people than that still get in', () => {
  for (const id of Object.keys(ROOMS).filter((r) => presence.onTheMap(r))) { const l = spots.SPOTS[id]; assert.ok(l, `${id} is on the map, but has no spots in world/core/spots.ts`); assert.deepEqual(l[0], [ROOMS[id].spawn.x, ROOMS[id].spawn.y], `${id}: its spawn has moved: look the spots up again`); assert.equal(l.length, MOST); apart(l.map(([x, y]) => ({ room: id, x, y })), id); }
  for (const id of Object.keys(ROOMS).filter((r) => ROOMS[r].elevator)) { const l = spots.OUT[id]; assert.deepEqual(l[0], [ROOMS[id].elevator.at, 1.15]); assert.equal(l.length, MOST); apart(l.map(([x, y]) => ({ room: id, x, y })), id); }
  // All sixteen spots taken, and more people than that: beside them, on the floor, and nobody on anybody.
  for (const id of Object.keys(ROOMS).filter((r) => presence.onTheMap(r))) { const full = spots.SPOTS[id].map(([x, y]) => ({ room: id, x, y })); for (let i = 0; i < 4; i++) full.push({ room: id, ...spots.inRoom(id, full) }); apart(full, id + ', full'); }
});

// ---------- one in front of the other (bunker/src/net/layers.ts) ----------

const file = fileURLToPath(new URL('../../bunker/src/net/layers.ts', import.meta.url));
test('drawn: however close, all of one person is in front of all of the other, and hardly moved', () => {
  assert.ok(existsSync(file)); const req = createRequire(new URL('../../bunker/package.json', import.meta.url)), { buildSync } = createRequire(req.resolve('vite'))('esbuild'), m = { exports: {} };
  new Function('module', 'exports', buildSync({ entryPoints: [file], bundle: true, write: false, format: 'cjs' }).outputFiles[0].text)(m, m.exports); const { Layers } = m.exports, HEAD = 0.0006; // (a head over its body: Dweller.place)
  let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let round = 0; round < 3000; round++) {
    const me = rnd() * 32, l = new Layers(); l.start(me); const all = [me];
    for (let i = 0; i < 19; i++) { const d = round % 3 === 0 ? me : me + (rnd() - 0.5) * (round % 3 === 1 ? 0.003 : 3), got = l.take(d); assert.ok(got <= d && d - got < 0.03, `${d} ${got}`); all.push(got); }
    all.sort((a, b) => a - b); for (let i = 1; i < all.length; i++) assert.ok(all[i] - all[i - 1] > HEAD, `${all[i - 1]} ${all[i]}`);
  }
  // Nobody near: exactly as before. On my own spot: behind me.
  const l = new Layers(); l.start(19.1); assert.equal(l.take(12), 12); assert.ok(l.take(19.1) + HEAD < 19.1);
});
