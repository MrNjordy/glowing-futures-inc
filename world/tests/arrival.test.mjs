// Arrival times, one ordered list of who is told what, doors, journeys and the lift, on both storages.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { chance, count, LOOK, presence, rooms, UTC, World } from './harness.mjs';
import { route } from './route.mjs';
import { each } from './story.mjs';

const { ROOMS, linksOf, atDoor } = rooms;

/** A world driven in milliseconds, each input with the moment it arrived. */
class Live {
  constructor(store) { this.store = store; this.t = 0; this.n = 0; this.log = []; this.open(); }
  open() { this.world = World.open(this.store, { ids: this.ids ??= count('id'), log: (e) => this.log.push(e) }); this.pass(this.t); }
  pass(t = this.t + 100) { this.t = t; return this.last = this.world.pass(t, UTC + t); }
  until(t, step = 100) { const all = []; while (this.t < t) all.push(...this.pass(Math.min(t, this.t + step)).deliver); return all; }
  send(input, at) { this.world.send(input, at); }
  person(key, permanent = true) { return new Visitor(this, key, permanent); }
  doris() { return Object.keys(ROOMS).map((r) => this.world.view(r).actors.find((a) => a.id === 'doris')).find(Boolean); }
}
class Visitor {
  constructor(live, key, permanent) { Object.assign(this, { live, key, permanent, seq: 0 }); }
  open(type, at) { this.conn = 'c' + ++this.live.n; this.seq = 0; this.live.send({ type, conn: this.conn, key: this.key, permanent: this.permanent, look: LOOK }, at); return this; }
  end(type, at) { this.live.send({ type, conn: this.conn }, at); return this; }
  join() { this.open('join'); return this.hear(this.live.pass()); }
  hear(out) { this.heard = out.deliver.filter((d) => d.conn === this.conn).map((d) => d.message); for (const m of this.heard) if (m.type === 'placed') Object.assign(this, m, { type: undefined, seq: this.seq }); return this; }
  post(m, at) { this.live.send({ type: 'message', conn: this.conn, message: { seq: ++this.seq, visit: this.visit, ...m } }, at); return this; }
  ask(m) { return this.post(m).hear(this.live.pass()).heard; }
  move(x, y, moving = false, at) { this.x = x; this.y = y; return this.post({ type: 'move', x, y, facing: 'S', moving }, at); }
  walk(x, y) { for (const c of route(this.room, { x: this.x, y: this.y }, { x, y })) this.straight(c.x, c.y); return this; }
  straight(x, y) { for (;;) { const dx = x - this.x, dy = y - this.y, d = Math.hypot(dx, dy); if (d < 1e-9) return this; const s = Math.min(d, 0.33); this.move(this.x + dx * s / d, this.y + dy * s / d, s < d).hear(this.live.pass()); assert.ok(!this.heard.some((m) => m.type === 'refused'), JSON.stringify(this.heard)); } }
  get where() { return this.live.world.where(this.conn); }
}
const types = (heard) => heard.map((m) => m.type), why = (heard) => heard.find((m) => m.type === 'refused')?.why;
const lefts = (d) => d.filter((m) => m.message.type === 'left');
/** Ann in conversation with Doris at her desk, Bob beside them. */
function trio(store) {
  const live = new Live(store), ann = live.person('ann').join(), bob = live.person('bob').join();
  ann.walk(5, 9); bob.walk(5.2, 9.2);
  assert.equal(ann.ask({ type: 'talk.request', npc: 'doris' })[0].type, 'talk.grant');
  return { live, ann, bob };
}

each('a place is held 14,999 ms and gone at 15,000, by when things arrived, however the passes fall', (store, kind) => {
  for (const offset of [0, 25]) for (const away of [14_990, 14_999, 15_000, 15_010]) for (const how of ['steady', 'stalled', 'both in one pass', 'back waits 900 ms']) {
    const { live, ann, bob } = trio(kind.make()), conv = ann.heard[0].conv, lost = live.t + offset, back = lost + away, told = [];
    ann.end('lost', lost);
    if (how === 'steady') { live.pass(); told.push(...live.last.deliver); while (live.t + 100 <= back) told.push(...live.pass().deliver); }
    if (how === 'stalled') told.push(...live.pass().deliver);
    if (how === 'back waits 900 ms') { live.pass(); while (live.t + 100 < back) told.push(...live.pass().deliver); }
    ann.open('resume', back);
    const out = live.pass(how === 'back waits 900 ms' ? back + 900 : Math.max(back, live.t) + 40); told.push(...out.deliver); ann.hear(out);
    const what = `${how}, ${offset} ms after a tick, away ${away}`;
    assert.deepEqual(types(ann.heard), away < 15_000 ? ['welcome', 'placed', 'talk.resumed'] : ['gone'], what);
    if (away < 15_000) assert.equal(ann.heard[2].conv, conv, what);
    assert.equal(lefts(told.filter((d) => d.conn === bob.conn)).length, away < 15_000 ? 0 : 1, what);
    assert.equal(live.doris().busy, away < 15_000, what);
    live.world.close(); live.store.drop();
  }
});

each('one long stall: a loss, a return and someone else\'s request, each by its own arrival', (_, kind) => {
  const run = (work, want) => { const t = trio(kind.make()), at = t.live.t; work({ ...t, at }); const out = t.live.pass(at + 20_000);
    assert.equal(types(t.bob.hear(out).heard).filter((x) => x !== 'left')[0] === 'talk.grant' ? 'granted' : t.bob.heard.find((m) => m.type === 'talk.place') ? 'waiting' : why(t.bob.heard), want); t.ann.hear(out); return { ...t, out }; };
  const ask = { type: 'talk.request', npc: 'doris' };
  // Her time was up before he asked, or not yet.
  let r = run(({ ann, bob, at }) => { ann.end('lost', at); bob.post(ask, at + 15_000); }, 'granted'); assert.equal(lefts(r.out.deliver).length, 1);
  r = run(({ ann, bob, at }) => { ann.end('lost', at); bob.post(ask, at + 14_999); }, 'waiting'); assert.equal(lefts(r.out.deliver).length, 1, 'gone by the end of the pass');
  // Back in time: she keeps Doris, though the whole of it waited out the stall.
  r = run(({ ann, bob, at }) => { ann.end('lost', at); ann.open('resume', at + 14_999); bob.post(ask, at + 15_001); }, 'waiting'); assert.deepEqual(types(r.ann.heard), ['welcome', 'placed', 'talk.resumed']); assert.equal(lefts(r.out.deliver).length, 0);
  // Late: he gets her, whichever came first within the same millisecond.
  r = run(({ ann, bob, at }) => { ann.end('lost', at); ann.open('resume', at + 15_000); bob.post(ask, at + 15_000); }, 'granted'); assert.deepEqual(types(r.ann.heard), ['gone']);
  r = run(({ ann, bob, at }) => { ann.end('lost', at); bob.post(ask, at + 15_000); ann.open('resume', at + 15_000); }, 'granted'); assert.deepEqual(types(r.ann.heard), ['gone']);
  // Lost again inside the stall: the second loss starts a new fifteen seconds.
  r = run(({ ann, bob, at }) => { ann.end('lost', at); ann.open('resume', at + 6000); ann.end('lost', at + 6001); bob.post(ask, at + 19_000); }, 'waiting'); assert.equal(lefts(r.out.deliver).length, 0);
});

each('order wins over a clock that slips; closes that come twice or late change nothing', (store) => {
  const { live, ann, bob } = trio(store), at = live.t;
  live.send({ type: 'lost', conn: ann.conn }, at + 50); live.send({ type: 'lost', conn: ann.conn }, at + 9000);
  ann.open('resume', at + 10); // told of later, though its clock says earlier
  const out = live.pass(at + 100); assert.deepEqual(types(ann.hear(out).heard), ['welcome', 'placed', 'talk.resumed']);
  const old = ann.conn; ann.open('resume', at + 9100).hear(live.pass(at + 9200)); assert.deepEqual(types(ann.heard), ['welcome', 'placed', 'talk.resumed']);
  live.send({ type: 'lost', conn: old }, at + 9300); // the old connection's close, at last
  const after = live.until(at + 26_000); assert.equal(lefts(after).length, 0); assert.ok(ann.where); assert.ok(bob.where);
  assert.throws(() => live.send({ type: 'lost', conn: ann.conn }, NaN), RangeError);
});

each('one ordered list: everyone gets what was said while they were there, and nothing else', (store) => {
  const live = new Live(store), ann = live.person('ann').join(), bob = live.person('bob').join(), cat = live.person('cat');
  const [annId, bobId] = [ann.self, bob.self], oldBob = bob.conn;
  // In one pass: Cat comes in, Bob changes device, Ann goes to the mine, Cat is cut off.
  cat.open('join', live.t); bob.open('resume', live.t); ann.post({ type: 'travel', to: 'mine' }, live.t); cat.end('lost', live.t + 1);
  const { deliver, private: alone, room } = live.pass();
  const say = (d) => [d.conn, d.visit, d.message.type, d.message.id ?? d.message.room];
  const catId = room.find((m) => m.type === 'joined').id, annNow = room.filter((m) => m.type === 'joined')[1].id;
  const events = deliver.filter((d) => !['line', 'emote'].includes(d.message.type));
  assert.deepEqual(events.map(say), [
    [ann.conn, 1, 'joined', catId], [oldBob, 1, 'joined', catId], [cat.conn, 1, 'welcome', undefined], [cat.conn, 1, 'placed', 'lobby'],
    [oldBob, undefined, 'replaced', undefined], [bob.conn, 1, 'welcome', undefined], [bob.conn, 1, 'placed', 'lobby'],
    [bob.conn, 1, 'left', annId], [cat.conn, 1, 'left', annId], [ann.conn, 2, 'placed', 'mine'],
  ]);
  assert.notEqual(annNow, annId); assert.ok(bobId);
  assert.deepEqual(deliver.filter((d) => alone.some((p) => p.message === d.message)).map(({ conn, message }) => ({ conn, message })), alone);
});

each('a busy half hour: each message reaches exactly who was in that room, stamped with their stay', (store) => {
  const live = new Live(store), rand = chance(11), all = ['ann', 'bob', 'cat', 'dan'].map((k, i) => live.person(k, i < 2)), here = new Map();
  const seen = { line: 0, left: 0, joined: 0, emote: 0 };
  const names = ['lobby', 'mine', 'west', 'pension'];
  for (let i = 0; i < 9000; i++) {
    for (const p of all) {
      const r = rand();
      if (!p.on) { if (r < 0.02) { p.open(p.away ? 'resume' : 'join', live.t + r); p.on = true; } }
      else if (r < 0.004) { p.end(r < 0.002 ? 'lost' : 'leave', live.t + r); p.away = r < 0.002; p.on = false; }
      else if (r < 0.03) p.post({ type: 'travel', to: names[Math.floor(rand() * 4)] }, live.t + r);
    }
    const { deliver, room } = live.pass(live.t + (rand() < 0.05 ? 700 : 200));
    // Membership, worked out from the list alone: `placed` starts a stay, being replaced, lost or gone ends it.
    for (const d of deliver) {
      const m = d.message;
      if (m.type === 'placed') { here.set(d.conn, m); continue; }
      if (['gone', 'taken', 'stale', 'replaced', 'clock', 'welcome'].includes(m.type)) continue;
      const at = here.get(d.conn); assert.equal(d.visit, at.visit, m.type);
      if (m.room) { assert.equal(m.room, at.room, m.type); assert.notEqual(m.id, at.self); seen[m.type]++; }
    }
    for (const m of new Set(room)) { const to = deliver.filter((d) => d.message === m).map((d) => d.conn); assert.equal(new Set(to).size, to.length); }
    for (const p of all) { p.hear({ deliver }); if (p.heard.some((m) => m.type === 'gone' || m.type === 'taken')) { p.on = false; p.away = p.heard.some((m) => m.type === 'taken'); } }
    // At the end of a pass, whoever is still connected is where their last `placed` said.
    for (const [conn, at] of here) { const w = live.world.where(conn); if (w) assert.deepEqual([w.room, w.visit], [at.room, at.visit]); }
  }
  assert.ok(seen.line > 20 && seen.left > 20 && seen.joined > 20, JSON.stringify(seen));
});

each('a tick that isn\'t stored tells nobody anything but `stale`', (store) => {
  const live = new Live(store), ann = live.person('ann').join(), bob = live.person('bob').join(); ann.walk(5, 9);
  for (let i = 0; ; i++) { const bea = live.world.view('lobby').actors.find((a) => a.id === 'bea'); if (bea && !bea.busy && Math.hypot(bea.x - ann.x, bea.y - ann.y) < 1.7) break; assert.ok(i < 9000); live.pass(); }
  const cat = live.person('cat'); store.fuse.arm(1, 'before');
  ann.post({ type: 'talk.request', npc: 'bea', act: 'once' }); cat.open('join'); bob.post({ type: 'travel', to: 'mine' });
  const { deliver } = live.pass(live.t + 34);
  assert.deepEqual(deliver.map((d) => d.message.type), ['stale', 'stale', 'stale']); assert.deepEqual(deliver.map((d) => d.conn).sort(), [ann.conn, bob.conn, cat.conn].sort());
  assert.equal(live.world.where(ann.conn), undefined); assert.equal(live.world.occupation('ann', true), undefined);
});

test('a refused move isn\'t hidden by what comes after it, and a newer accepted one settles it', async () => {
  const { store: { MemoryStore } } = await import('./harness.mjs'), live = new Live(new MemoryStore()), ann = live.person('ann').join(); ann.walk(4.9, 9.15);
  const good = ann.where.moved, pose = { x: ann.x, y: ann.y };
  ann.move(9, 9).post({ type: 'bell' }); let heard = ann.hear(live.pass()).heard;
  assert.equal(why(heard), 'too-fast'); assert.deepEqual(heard.find((m) => m.type === 'refused').at, pose); assert.ok(heard.some((m) => m.type === 'bell'));
  let w = ann.where; assert.equal(w.seq, ann.seq); assert.equal(w.moved, good); assert.deepEqual({ x: w.x, y: w.y }, pose);
  ann.move(9, 9).move(pose.x + 0.1, pose.y); ann.hear(live.pass());
  w = ann.where; assert.equal(w.moved, ann.seq); assert.equal(w.x, pose.x + 0.1);
  // Many turns, then the stop, all at once: the stop is what counts.
  for (let i = 0; i < 30; i++) ann.post({ type: 'move', x: ann.x + (i % 2) * 0.01, y: ann.y, facing: i % 2 ? 'E' : 'W', moving: true });
  ann.move(ann.x + 0.05, ann.y, false); assert.equal(why(ann.hear(live.pass()).heard), undefined); assert.equal(ann.where.moved, ann.seq);
  assert.equal(live.world.view('lobby').actors.find((a) => a.id === ann.self).moving, false);
});

test('a door opens only after the step that led to it; one room a pass; a journey belongs to its stay', async () => {
  const { store: { MemoryStore } } = await import('./harness.mjs'), live = new Live(new MemoryStore()), ann = live.person('ann').join();
  const l = linksOf('lobby')[0], beside = atDoor(ROOMS.lobby, l.door, -0.4), out = atDoor(ROOMS.lobby, l.door, 0.1);
  ann.walk(beside.x, beside.y); const stood = ann.where;
  // Beside the door, but the last step was refused: he hasn't walked through.
  ann.post({ type: 'move', x: out.x - 5, y: out.y, facing: 'W', moving: true }); let heard = ann.ask({ type: 'door', to: l.to, after: ann.seq });
  assert.deepEqual(heard.map((m) => m.why), ['out-of-bounds', 'too-far']); assert.deepEqual([ann.where.room, ann.where.visit, ann.where.x], ['lobby', stood.visit, stood.x]);
  // Naming an earlier step doesn't help.
  heard = ann.ask({ type: 'door', to: l.to, after: stood.moved - 1 }); assert.equal(why(heard), 'too-far');
  // The step and the door together, then a guess at the next stay in the same pass.
  ann.move(out.x, out.y, true); ann.post({ type: 'door', to: l.to, after: ann.seq }); const door = ann.seq;
  ann.post({ type: 'travel', to: 'mine', visit: stood.visit + 1 }); ann.post({ type: 'travel', to: 'mine', visit: stood.visit });
  heard = ann.hear(live.pass()).heard; assert.deepEqual(heard.map((m) => [m.type, m.seq, m.why]), [['placed', door, undefined], ['refused', door + 1, 'too-fast'], ['refused', door + 2, 'elsewhere']]);
  assert.deepEqual([ann.where.room, ann.where.moved], [l.to, 0]);
  assert.equal(ann.ask({ type: 'travel', to: 'mine' })[0].seq, ann.seq); assert.equal(ann.where.room, 'mine');
});

test('the lift: both ways, from beside it, out where the game walks you out', async () => {
  const { store: { MemoryStore } } = await import('./harness.mjs'), live = new Live(new MemoryStore()), ann = live.person('ann').join(), lift = (to, more) => ann.ask({ type: 'travel', to, by: 'lift', ...more });
  assert.equal(why(lift('mine')), 'too-far'); assert.equal(ann.where.room, 'lobby');
  ann.walk(18, 1.2); assert.equal(why(lift('west')), 'closed'); assert.equal(why(lift('nowhere')), 'closed'); assert.equal(why(lift('constructor')), 'closed'); assert.equal(why(ann.ask({ type: 'travel', to: 'mine', by: 'stairs' })), 'invalid');
  assert.equal(why(lift('mine', { visit: 99 })), 'elsewhere');
  let m = lift('mine')[0]; assert.deepEqual([m.type, m.room, m.x, m.y, m.seq], ['placed', 'mine', 14.5, 1.15, ann.seq]); assert.ok(presence.standable('mine', m));
  live.until(live.t + 3000); m = lift('lobby')[0]; assert.deepEqual([m.room, m.x, m.y], ['lobby', 18, 1.15]); assert.ok(presence.standable('lobby', m));
  ann.walk(17, 1.5); // and he can walk on from there
  live.until(live.t + 3000); ann.ask({ type: 'travel', to: 'west' }); live.until(live.t + 3000); assert.equal(why(lift('mine')), 'closed');
});

test('a frame adds Doris\'s seat to the view, and nothing else; the view itself is unchanged', async () => {
  const { store: { MemoryStore } } = await import('./harness.mjs'), live = new Live(new MemoryStore()); let seated = 0, up = 0;
  for (let i = 0; i < 3000; i++) { live.pass(); for (const r of Object.keys(ROOMS)) { const f = live.world.frame(r), v = live.world.view(r); assert.equal(f.tick, v.tick);
    assert.deepEqual(f.actors.map(({ home, ...a }) => a), v.actors); for (const a of f.actors) { assert.equal('home' in a, a.kind === 'doris'); if (a.kind === 'doris') a.home ? seated++ : up++; } } }
  assert.ok(seated > 100 && up > 100);
});

test('places copied from the game are still where the game has them', () => {
  const src = (f) => readFileSync(new URL(`../../bunker/src/${f}`, import.meta.url), 'utf8'), mine = readFileSync(new URL('../core/world.ts', import.meta.url), 'utf8');
  const [, x, y] = /const BELL = \{ x: ([\d.]+), y: ([\d.]+) \}/.exec(mine);
  assert.match(src('reception.ts'), new RegExp(`name: 'Reception bell'[^}]*?spot: \\(\\) => \\(\\{ x: ${x}, y: ${y} \\}\\)`.replaceAll('[^}]*?', '[\\s\\S]{0,160}?')), 'the bell has moved: change BELL in world/core/world.ts');
  assert.match(src('elevator.ts'), /door = \{ x: this\.at, y: 0\.95 \}/, 'the lift\'s way in has moved: change LIFT in world/core/presence.ts');
  assert.match(src('elevator.ts'), /out = \{ x: this\.at, y: 1\.15 \}/, 'the lift\'s way out has moved: change LIFT in world/core/presence.ts');
});

each('gone and back in one pass: a new stay, told in order, and nothing from before it', (store) => {
  const live = new Live(store), ann = live.person('ann').join(), bob = live.person('bob').join(), old = ann.conn, was = ann.self;
  ann.end('leave'); ann.open('join'); const { deliver } = live.pass(), quiet = (d) => !['line', 'emote'].includes(d.message.type), to = (conn) => deliver.filter((d) => d.conn === conn && quiet(d)).map((d) => [d.message.type, d.message.id]);
  ann.hear({ deliver }); assert.notEqual(ann.self, was); assert.deepEqual(to(bob.conn), [['left', was], ['joined', ann.self]]); assert.deepEqual(to(ann.conn).map(([t]) => t), ['welcome', 'placed']); assert.deepEqual(to(old).map(([t]) => t), ['gone']);
  assert.equal(live.world.view('lobby').actors.filter((a) => a.kind === 'human').length, 2);
});
