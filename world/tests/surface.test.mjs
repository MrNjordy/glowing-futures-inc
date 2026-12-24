// The door to the surface: one door, the same for everybody in the Lobby.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Bench, rooms, store } from './harness.mjs';
import { PROTOCOL, read } from './lines.mjs';
import { Page, Street } from './page.mjs';

const why = (l) => l.find((m) => m.type === 'refused')?.why, open = (b, room = 'lobby') => b.world.frame(room).surface;
const breathe = () => new Promise((ok) => setImmediate(ok));
const until = async (s, what, ms = 10_000) => { for (let t = 0; !what(); t += 17) { assert.ok(t < ms, 'never: ' + what); await breathe(); s.go(1000 / 60); } };

test('from beside it, along all of its track; not from afar, from another room, or twice a second', () => {
  const b = new Bench(new store.MemoryStore()), ann = b.person('ann').join(), bob = b.person('bob').join(), turn = (p, o) => why(p.ask({ type: 'surface', open: o }));
  assert.equal(turn(ann, true), 'too-far'); assert.equal(open(b), false); ann.walk(10, 1.3); bob.walk(13.3, 1.6);
  assert.equal(turn(ann, true), undefined); assert.equal(open(b), true); assert.equal(open(b, 'west'), false); assert.equal(turn(bob, true), undefined, 'both at once'); assert.equal(turn(bob, false), 'busy'); assert.equal(open(b), true);
  b.run(30); assert.equal(turn(bob, false), undefined); assert.equal(open(b), false); b.run(30);
  for (const bad of ['yes', 1, undefined, null]) assert.equal(turn(ann, bad), 'invalid'); assert.equal(why(ann.ask({ type: 'surface', open: true, visit: ann.visit + 1 })), 'elsewhere'); assert.equal(open(b), false);
});

test('left open, it shuts once nobody is in the Lobby; the staff there look up at it', () => {
  const b = new Bench(new store.MemoryStore()), ann = b.person('ann').join(), bob = b.person('bob').join(); ann.walk(10, 1.3); ann.ask({ type: 'surface', open: true }); b.run(90);
  ann.ask({ type: 'travel', to: 'mine' }); assert.equal(open(b), true, 'Bob is still there'); bob.ask({ type: 'travel', to: 'mine' }); b.run(2); assert.equal(open(b), false);
  let looked = false; const c = new Bench(new store.MemoryStore()), cat = c.person('cat').join(); cat.walk(10, 1.3);
  for (let i = 0; i < 40 && !looked; i++) { cat.ask({ type: 'surface', open: true }); for (let k = 0; k < 60 && !looked; k++) { looked = c.pass(1).room.some((m) => m.type === 'emote' && m.room === 'lobby'); } cat.ask({ type: 'surface', open: false }); c.run(300); } assert.ok(looked);
});

test('on the wire: only what it should be', () => {
  const m = (o) => read(JSON.stringify({ type: 'surface', seq: 1, visit: 1, ...o })); assert.ok(m({ open: true })?.message); for (const o of [{}, { open: 1 }, { open: true, by: 'me' }]) assert.equal(m(o), undefined); assert.ok(PROTOCOL >= 6);
});

test('two pages: both see it open and shut, whoever does it, and whoever comes in finds it as it is', async () => {
  const s = new Street(new store.MemoryStore()), a = new Page(s, 'alice'), b = new Page(s, 'bob'); await until(s, () => a.at && b.at && a.session.whole && b.session.whole); assert.deepEqual([a.session.surface, b.session.surface], [false, false]);
  a.walk({ x: 10, y: 1.3 }); await until(s, () => !a.walking?.length); a.session.openSurface(true); await until(s, () => a.session.surface && b.session.surface);
  const c = new Page(s, 'carol'); await until(s, () => c.session.whole); assert.equal(c.session.surface, true);
  c.through('west'); await until(s, () => c.room === 'west' && c.session.whole && !c.session.between); assert.equal(c.session.surface, false);
  b.wire.cut(); await until(s, () => b.session.phase === 'down'); assert.equal(b.session.surface, undefined); await until(s, () => b.session.surface); for (let i = 0; i < 80; i++) { await breathe(); s.go(20); } a.session.openSurface(false); await until(s, () => a.session.surface === false && b.session.surface === false);
});
