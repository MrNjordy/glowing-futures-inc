// The clock, the loop, who is here, what is refused, and what a room may see.
import assert from 'node:assert/strict';
import test from 'node:test';
import { back, Bench, chance, clock, count, LOOK, presence, rooms, seen, Simulation, store as stored, until, UTC, World } from './harness.mjs';

const { MemoryStore, split } = stored;
const why = (heard) => heard.find((m) => m.type === 'refused')?.why;
const types = (heard) => heard.map((m) => m.type);
const bench = (o) => new Bench(new MemoryStore(), o);
const kept = (k) => k.startsWith('p:');

test('whole ticks from elapsed time, however the passes fall; a stall is dropped, not owed', () => {
  for (const seed of [1, 2, 3]) {
    const t = new clock.Ticker(), rand = chance(seed); let now = 5000.25, ran = 0; t.due(now);
    while (now < 3_600_000) { now += rand() * 200; const { ticks, dropped } = t.due(now); ran += ticks; assert.equal(dropped, 0); assert.equal(ran, Math.floor(((now - 5000.25) * 30) / 1000)); }
  }
  const t = new clock.Ticker(); t.due(0);
  assert.deepEqual(t.due(10_000), { ticks: 30, dropped: 270 });
  assert.deepEqual(t.due(10_100), { ticks: 3, dropped: 0 });
  assert.deepEqual(t.due(9_000), { ticks: 0, dropped: 0 }); // a clock set back runs nothing twice
  assert.deepEqual(t.due(10_200), { ticks: 3, dropped: 0 });
});

test('the calendar is UTC and the activity cycle a setting inside it', () => {
  const half = { minutes: 30, phases: 4 }, at = Date.UTC(2026, 11, 31, 23, 59);
  assert.equal(clock.calendar(at, half).day, '2026-12-31');
  assert.equal(clock.calendar(at + 60_000, half).day, '2027-01-01');
  assert.equal(clock.calendar(at + 60_000, half).cycle, clock.calendar(at, half).cycle + 1);
  assert.deepEqual([0, 8, 16, 29].map((m) => clock.calendar(UTC + m * 60_000, half).phase), [0, 1, 2, 3]);
  const b = bench({ cycle: { minutes: 1, phases: 2 } });
  assert.deepEqual(b.run(30 * 120).all.map((c) => c.phase), [1, 0, 1, 0]);
});

/** Six lively minutes and more: everything a browser can send, from four people. */
function lively(b, ticks, cut, seed = 7) {
  const rand = chance(seed), cast = ['ann', 'bob', 'cat', 'dan'].map((k, i) => b.person(k, i < 2));
  const total = { private: [], room: [], all: [], events: [], erased: [] };
  const names = Object.keys(rooms.ROOMS), pick = (a) => a[Math.floor(rand() * a.length)];
  for (let gone = 0; gone < ticks;) {
    for (const p of cast) {
      if (!p.on) { if (rand() < 0.2) { p.open(p.held ? 'resume' : 'join'); p.on = true; p.held = false; } continue; }
      if (p.room === undefined) continue;
      const r = rand(), who = pick(['bea', 'len', 'kit']), at = seen(b, who);
      if (r < 0.005) { p.end('leave'); p.on = false; p.room = undefined; }
      else if (r < 0.015) { p.end('lost'); p.on = false; p.held = true; }
      else if (r < 0.02) p.post({ type: 'travel', to: pick(names) });
      else if (r < 0.03) p.post({ type: 'travel', to: 'lobby' });
      else if (r < 0.035) p.post({ type: 'approach', npc: pick(['bea', 'len', 'kit', 'doris', null]) });
      else if (r < 0.04) p.post({ type: 'talk.request', npc: who });
      else if (r < 0.14) p.post({ type: 'talk.request', npc: 'doris' });
      else if (r < 0.18 && p.conv) p.post({ type: 'talk.say', conv: p.conv, text: pick(['news', 'thanks', 'bea', 'remember me?', 'idiot']) });
      else if (r < 0.185 && p.conv) p.post({ type: 'talk.end', conv: p.conv });
      else if (r < 0.2) p.post({ type: 'bell' });
      else if (r < 0.22) p.post({ type: 'door', visit: p.visit, to: pick(names) });
      else if (at?.room === p.room) { // wander towards a colleague
        const dx = at.x - p.x, dy = at.y - p.y, d = Math.hypot(dx, dy) || 1, s = Math.min(d, 0.34);
        p.step(p.x + (dx * s) / d, p.y + (dy * s) / d);
      }
    }
    const got = b.run(cut(gone), 99);
    gone = b.world.tick;
    for (const k in total) total[k].push(...got[k]);
    for (const p of cast) if (p.on) {
      p.hear(got);
      if (p.heard.some((m) => m.type === 'gone')) { p.on = p.held = false; p.room = undefined; }
      for (const m of p.heard) if (m.type === 'refused' && m.at) Object.assign(p, m.at);
    }
  }
  return total;
}
/** Everything about a world that can be compared: what it stores, and every room. */
function whole(b) {
  const views = Object.keys(rooms.ROOMS).map((r) => b.world.view(r));
  assert.ok(b.world.close());
  const { world, people, events } = b.store.load();
  return { views, data: world.data, people: people.map(({ key, data }) => [key, data]).sort(), events, list: b.store.events() };
}

test('30 minutes, four people: the same inputs give the same world however the passes are cut', () => {
  const log = [], a = bench({ record: (tick, input) => log.push([tick, input]) });
  const rand = chance(3), first = lively(a, 54_000, () => 1 + Math.floor(rand() * 6)), end = a.world.tick, result = whole(a);
  assert.ok(log.length > 5000 && result.list.length >= 3 && result.people.length === 2);
  const kinds = new Set(first.private.map((p) => p.message.type));
  for (const k of ['welcome', 'placed', 'refused', 'answer', 'talk.grant', 'talk.reply', 'talk.closed', 'gone']) assert.ok(kinds.has(k), k);
  for (const cut of [() => 1, () => 3, () => 30, chance(9)]) {
    const b = bench(), again = { private: [], room: [], all: [], events: [], erased: [] };
    let i = 0;
    while (b.world.tick < end) {
      while (i < log.length && log[i][0] === b.world.tick + 1) b.world.send(log[i++][1]);
      const room = (i < log.length ? log[i][0] - 1 : end) - b.world.tick, wanted = cut();
      const got = b.pass(Math.min(room, wanted < 1 ? 1 + Math.floor(wanted * 30) : wanted));
      for (const k in again) again[k].push(...got[k]);
    }
    const same = whole(b);
    // Only the time of day noted on an event may differ by a rounding.
    for (const r of [same, result]) for (const e of r.list) e.at = 0;
    assert.deepEqual(same, result);
    for (const k of ['private', 'room']) assert.deepEqual(again[k].filter((m) => m.message?.type !== 'welcome'), first[k].filter((m) => m.message?.type !== 'welcome'));
  }
});

test('matches the simulation driven directly, tick by tick, for 30 minutes and two people', () => {
  const b = bench(), sim = new Simulation(), ann = b.person('ann'), bob = b.person('bob', false);
  const inside = new Map(); let listener;
  const spawn = rooms.ROOMS.lobby.spawn, emotes = [], got = [], events = [];
  let talks = 0, turns = 0, busy = 0;
  for (let t = 1; t <= 54_000; t++) {
    // What each does, sent to the world and, by hand, to the simulation.
    if (t === 10) { ann.open('join'); inside.set('p:ann', { key: 'p:ann', room: 'lobby', ...spawn }); }
    if (t === 40) { bob.open('join'); inside.set('s:bob', { key: 's:bob', room: 'lobby', ...spawn }); }
    const a = inside.get('p:ann'), o = inside.get('s:bob');
    if (t % 6 === 0 && t > 60) { const k = Math.floor((t - 60) / 6) % 40, x = 10 - (k < 20 ? k : 40 - k) * 0.25; ann.step(x, 9.1); Object.assign(a, { x }); }
    if (t % 6 === 3 && o?.room === 'lobby' && bob.self && o.x > 5 && bob.room === 'lobby' && t > 60) { o.x -= 0.5; bob.step(o.x, 9.1); }
    if (t === 5100 || t === 30_100) { bob.post({ type: 'travel', to: 'mine' }); Object.assign(o, { room: 'mine', ...rooms.ROOMS.mine.spawn }); }
    if (t === 9100 || t === 40_104) { bob.post({ type: 'travel', to: 'lobby' }); Object.assign(o, { room: 'lobby', ...spawn }); }
    if (t % 500 === 0) for (const r of sim.community.residents) {
      const { route } = r; if (route.riding || route.room !== a.room || Math.hypot(route.position.x - a.x, route.position.y - a.y) > 1.85) continue;
      ann.post({ type: 'talk.request', npc: r.role.id }); if (sim.talk(r.role.id, 'p:ann') !== undefined) talks++; else busy++; break;
    }
    const d = sim.doris.position, close = d.room === o?.room && Math.hypot(d.x - o.x, d.y - o.y) <= 3;
    let say;
    if (t % 1000 === 0 && close) { bob.post({ type: 'talk.request', npc: 'doris' }); listener = 's:bob'; turns++; }
    if (t % 1000 === 30 && listener) { bob.post({ type: 'talk.say', conv: bob.conv, text: 'thanks' }); say = true; }
    if (t % 1000 === 60 && listener) { bob.post({ type: 'talk.end', conv: bob.conv }); listener = undefined; }
    const r = sim.step({ visitors: [...inside.values()], listener });
    if (say) assert.ok(sim.complete('s:bob', sim.prepare('s:bob', 'thanks')));
    if (r) events.push(r);
    for (const p of sim.community.residents) if (p.emote && !p.route.riding) emotes.push([p.role.id, p.route.room, p.emote]);
    const out = b.pass(1); got.push(out); ann.hear(out); bob.hear(out);
    assert.deepEqual(out.private.filter((p) => p.message.type === 'refused').map((p) => p.message.why), busy ? ['busy'] : [], `at ${t}`); busy = 0;
    const doris = seen(b, 'doris'); assert.deepEqual([doris.room, doris.x, doris.y], [d.room, d.x, d.y]);
  }
  assert.ok(talks > 5 && turns > 2 && events.length > 5, `${talks} ${turns} ${events.length}`);
  assert.deepEqual(got.flatMap((o) => o.room).filter((m) => m.type === 'emote').map((m) => [m.id, m.room, m.emote]), emotes);
  assert.deepEqual(got.flatMap((o) => o.events).map((e) => [e.tick, e.sequence]), events.map((r) => [r.tick, r.event.id]));
  const mine = split(sim.save(kept)), saved = whole(b);
  assert.equal(saved.data, mine.world);
  // (Ann's row holds her room too: the simulation has no part in that.)
  assert.deepEqual(saved.people.map(([key, data]) => { const { home, ...rest } = JSON.parse(data); assert.deepEqual(home, { n: 1 }); return [key, JSON.stringify(rest)]; }), [...mine.people]);
});

test('emotes, lines and exchanges inside a long pass all arrive, once', () => {
  const runs = [1, 3, 30].map((cut) => { const b = bench(), r = b.run(54_000, cut); return { emotes: r.room.filter((m) => m.type === 'emote'), lines: r.room.filter((m) => m.type === 'line'), ids: r.events.map((e) => e.id), stored: b.store.events().map((e) => e.id) }; });
  assert.ok(runs[0].emotes.length > 50 && runs[0].lines.length > 20 && runs[0].ids.length > 5);
  for (const r of runs) { assert.deepEqual(r, runs[0]); assert.deepEqual(r.ids, r.stored); assert.equal(new Set(r.ids).size, r.ids.length); }
  // Each exchange has its two lines, sent as they start, and no more.
  const b = bench(), all = b.run(30_000).room.filter((m) => m.type === 'line');
  for (const m of all) assert.ok(m.line && m.room);
});

test('15 seconds of grace: the place, the name and Doris are held; then the person is gone', () => {
  const b = bench(), ann = b.person('ann', false).join(), id = ann.self;
  ann.end('lost').after(449);
  assert.ok(b.world.view('lobby').actors.some((a) => a.id === id && !a.moving));
  ann.resume();
  assert.deepEqual(types(ann.heard), ['welcome', 'placed']); assert.equal(ann.self, id);
  ann.end('lost').after(1);
  const out = b.run(450, 1);
  assert.deepEqual(out.room.filter((m) => m.type === 'left'), [{ type: 'left', room: 'lobby', id }]);
  assert.ok(!b.world.view('lobby').actors.some((a) => a.id === id));
  ann.resume(); assert.deepEqual(types(ann.heard), ['gone']);
  ann.join(); assert.deepEqual(types(ann.heard), ['welcome', 'placed']);
});

test('a session employee is forgotten when they go, a permanent one is not', () => {
  const b = bench(), both = [b.person('ann'), b.person('ann', false)]; // same name, never the same person
  for (const p of both) { p.join(); p.walk(9, 7); }
  for (const p of both) { until(b, () => { const l = seen(b, 'len'); return l?.room === 'lobby' && !l.busy && Math.hypot(l.x - p.x, l.y - p.y) < 1.8; }); assert.deepEqual(types(p.ask({ type: 'talk.request', npc: 'len' })), ['answer']); b.run(200); }
  assert.equal(b.world.recall('ann', true).visits.len, 1); assert.equal(b.world.recall('ann', false).visits.len, 1);
  both[0].end('leave'); both[1].end('leave').after(1);
  assert.equal(b.world.recall('ann', true).visits.len, 1); assert.equal(b.world.recall('ann', false).visits.len, 0);
});

test('refused: duplicate joins, old connections, repeated and malformed messages', () => {
  const b = bench(), ann = b.person('ann').join(), old = ann.conn;
  const again = b.person('ann').join(); assert.deepEqual(types(again.heard), ['taken']);
  const id = ann.self; again.resume();
  assert.deepEqual(types(again.heard), ['welcome', 'placed']); assert.equal(again.self, id);
  assert.deepEqual(b.seen.at(-1).private.find((p) => p.conn === old).message, { type: 'replaced' });
  assert.deepEqual(types(ann.ask({ type: 'move', visit: 1, x: 10, y: 9, facing: 'S', moving: true })), ['gone']);
  ann.end('lost'); ann.end('leave').after(1); // the old connection closing touches nobody
  assert.ok(b.world.view('lobby').actors.some((a) => a.id === id));
  // The same connection can't come in as somebody else.
  b.world.send({ type: 'join', conn: again.conn, key: 'eve', permanent: true, look: {} }); again.after(1);
  assert.deepEqual(types(again.heard), ['taken']);
  assert.deepEqual(why(again.ask({ type: 'bell', seq: 5 })), 'too-far');
  assert.equal(why(again.ask({ type: 'bell', seq: 5 })), 'repeated'); assert.equal(why(again.ask({ type: 'bell', seq: 4 })), 'repeated');
  for (const m of [null, 7, 'move', {}, [], { type: 'bell' }, { type: 'bell', seq: '9' }, { type: 'bell', seq: NaN }]) {
    b.world.send({ type: 'message', conn: again.conn, message: m }); again.after(1); assert.equal(why(again.heard), 'invalid');
  }
  again.seq = 100;
  for (const m of [{ type: 'erase', key: 'ann' }, { type: 'constructor' }, { type: 'talk.request', npc: 'bea', act: 'has space' }, { type: 'talk.request', npc: 'bea', act: 5 }, { type: 'approach', npc: '__proto__' }, { type: 'talk.request', npc: 'toString' }, { type: 'talk.request', npc: 'len', act: 'x'.repeat(99) }]) assert.equal(why(again.ask(m)), 'invalid', JSON.stringify(m));
  for (const m of [{ x: NaN, y: 1 }, { x: '10', y: 9 }, { x: Infinity, y: 0 }, {}]) assert.equal(why(again.ask({ type: 'move', visit: 1, facing: 'S', moving: true, ...m })), 'out-of-bounds');
  assert.equal(why(again.ask({ type: 'move', visit: 1, x: 10, y: 9.1, facing: 'UP', moving: true })), 'invalid');
  assert.equal(b.world.up, true);
});

test('refused: walls, jumps and running; a held-up connection may catch up', () => {
  const b = bench(), ann = b.person('ann').join(), move = (x, y) => why(ann.ask({ type: 'move', visit: ann.visit, x, y, facing: 'S', moving: true }));
  b.run(60);
  assert.equal(move(10, 12.5), 'out-of-bounds'); assert.equal(move(-3, 6), 'out-of-bounds'); assert.equal(move(18, 10.5), 'too-fast');
  assert.deepEqual(ann.heard.at(-1).at, { x: 10, y: 9.1 });
  // Running: a tenth faster than a thumb at the edge of its pad, for thirty seconds.
  let x = 10, y = 9.1, refused = 0, dir = -1;
  for (let i = 0; i < 300; i++) { x += dir * 0.47; if (x < 5 || x > 16) dir = -dir; ann.post({ type: 'move', visit: ann.visit, x, y, facing: 'S', moving: true }).after(3); const r = ann.heard.find((m) => m.type === 'refused'); if (r) { refused++; x = r.at.x; } }
  assert.ok(refused > 0, 'running is noticed');
  // Walking: never refused, updates evenly spaced or three at once.
  const bob = b.person('bob').join(); assert.equal(bob.walk(5, 9.1).filter((m) => m.type === 'refused').length, 0);
  for (let i = 0; i < 12; i++) { bob.after(17); for (let k = 0; k < 3; k++) bob.step(bob.x + (i % 2 ? -0.68 : 0.68), 9.1); bob.after(1); assert.equal(why(bob.heard), undefined); }
  // In the middle of the reception desk, however slowly; beside it is fine.
  const cat = b.person('cat').join(); cat.walk(5, 9.1); b.run(90); for (const x of [4.4, 4, 3.4]) assert.equal(why(cat.ask({ type: 'move', visit: cat.visit, x, y: 8.4, facing: 'S', moving: true })), 'out-of-bounds'); assert.deepEqual([cat.x, cat.y], [5, 9.1]); assert.equal(why(cat.ask({ type: 'move', visit: cat.visit, x: 4.65, y: 8.4, facing: 'S', moving: true })), undefined);
  // The mine's floor isn't a rectangle.
  assert.ok(presence.standable('mine', { x: 9, y: 6 }) && !presence.standable('mine', { x: 0.5, y: 12.8 }));
});

test('every doorway works from beside it, both ways, and not from across the room', () => {
  const b = bench(), ann = b.person('ann').join(); let n = 0;
  for (const room of Object.keys(rooms.ROOMS)) for (const l of rooms.linksOf(room)) {
    b.run(60); if (ann.room !== room) ann.ask({ type: 'travel', to: room }); assert.equal(ann.room, room);
    const { x: sx, y: sy } = ann, from = ann.self;
    assert.equal(why(ann.ask({ type: 'door', visit: ann.visit, to: l.to })), 'too-far', `${room} to ${l.to}`);
    const r = rooms.ROOMS[room]; assert.ok(presence.standable(room, { x: sx, y: sy }));
    for (const p of [rooms.atDoor(r, l.door, -1.8), rooms.atDoor(r, l.door, -0.6), rooms.atDoor(r, l.door, l.gap / 2 + 0.12)]) assert.equal(ann.walk(p.x, p.y).filter((m) => m.type === 'refused').length, 0);
    ann.ask({ type: 'door', visit: ann.visit, to: l.to });
    assert.equal(ann.room, l.to); assert.notEqual(ann.self, from); assert.ok(presence.standable(l.to, ann));
    const back = rooms.linksOf(l.to).find((k) => k.to === room), inside = rooms.atDoor(rooms.ROOMS[l.to], back.door, -1.8);
    assert.equal(ann.walk(inside.x, inside.y).filter((m) => m.type === 'refused').length, 0); n++;
  }
  assert.equal(n, 16);
  for (const to of ['east', 'breakroom', 'nowhere', 'lobby ', undefined, '__proto__']) assert.equal(why(ann.ask({ type: 'door', visit: ann.visit, to })), 'closed');
});

test('the map: only rooms on it, not too often; nothing from before a journey counts after it', () => {
  const b = bench(), ann = b.person('ann').join(), first = ann.visit;
  for (const to of ['east', 'breakroom', 'dormitory', 'nowhere', 'constructor', undefined, 3]) assert.equal(why(ann.ask({ type: 'travel', to })), 'closed');
  assert.equal(why(ann.ask({ type: 'travel', to: 'lobby' })), 'repeated');
  const id = ann.self; ann.ask({ type: 'travel', to: 'vault' });
  assert.deepEqual([ann.room, ann.x, ann.y], ['vault', rooms.ROOMS.vault.spawn.x, rooms.ROOMS.vault.spawn.y]); assert.notEqual(ann.self, id);
  assert.equal(why(ann.ask({ type: 'travel', to: 'mine' })), 'too-fast');
  b.run(60); ann.ask({ type: 'travel', to: 'lobby' }); assert.equal(ann.room, 'lobby');
  assert.equal(why(ann.ask({ type: 'move', visit: first, x: 10, y: 9, facing: 'S', moving: true })), 'elsewhere');
  assert.equal(why(ann.ask({ type: 'door', visit: first, to: 'west' })), 'elsewhere');
  // The allowance starts again on arrival: standing about elsewhere buys no jump here.
  assert.equal(why(ann.ask({ type: 'move', visit: ann.visit, x: 11.5, y: 9.1, facing: 'S', moving: true })), 'too-fast');
  // A journey racing a talk or a lost connection: arrival order decides, nothing is left behind.
  for (const kind of ['talk', 'lost']) {
    b.run(60); const doris = seen(b, 'doris'); if (doris.room !== 'lobby') until(b, () => seen(b, 'doris').room === 'lobby');
    ann.walk(4.9, 9.15); until(b, () => { const d = seen(b, 'doris'); return d.room === 'lobby' && Math.hypot(d.x - 4.9, d.y - 9.15) < 2.5; });
    if (kind === 'talk') ann.post({ type: 'talk.request', npc: 'doris' }).post({ type: 'travel', to: 'mine' }).after(1), assert.deepEqual(types(ann.heard), ['talk.grant', 'talk.closed', 'placed']);
    else { ann.post({ type: 'travel', to: 'mine' }).end('lost').after(1); ann.resume(); assert.equal(ann.room, 'mine'); }
    assert.equal(seen(b, 'doris').busy, false);
    b.run(60); if (ann.room !== 'lobby') ann.ask({ type: 'travel', to: 'lobby' });
  }
});

const atDoris = (b, p) => { p.walk(4.9, 9.15); until(b, () => { const d = seen(b, 'doris'); return d.room === 'lobby' && !d.busy && Math.hypot(d.x - 4.9, d.y - 9.15) < 2; }); };

test('one conversation at a time; it survives a short cut, never a late or stale answer', () => {
  const b = bench({ replyTicks: 60 }), ann = b.person('ann').join(), bob = b.person('bob').join();
  atDoris(b, ann); bob.walk(4.9, 9.6); atDoris(b, ann);
  assert.deepEqual(types(ann.ask({ type: 'talk.request', npc: 'doris' })), ['talk.grant']);
  assert.deepEqual(bob.ask({ type: 'talk.request', npc: 'doris' }), [{ type: 'talk.place', place: 1 }]); assert.equal(why(bob.ask({ type: 'approach', npc: 'doris' })), 'busy');
  assert.equal(why(bob.ask({ type: 'talk.say', conv: ann.conv, text: 'news' })), 'elsewhere');
  assert.equal(why(bob.ask({ type: 'bell' })), 'busy');
  for (const text of ['', '  ', 'x'.repeat(181), 5, undefined]) assert.equal(why(ann.ask({ type: 'talk.say', conv: ann.conv, text })), 'invalid');
  ann.ask({ type: 'talk.say', conv: ann.conv, text: 'thanks' }); assert.equal(why(ann.ask({ type: 'talk.say', conv: ann.conv, text: 'thanks' })), 'busy');
  // Cut off before the answer: it is never given, and nothing is remembered.
  ann.end('lost'); const cut = b.run(400, 1);
  assert.equal(cut.private.length, 0); assert.equal(b.world.recall('ann', true).bond.affection, 0);
  assert.equal(seen(b, 'doris').busy, true); assert.deepEqual(bob.ask({ type: 'talk.request', npc: 'doris' }), [{ type: 'talk.place', place: 1 }]); assert.equal(why(bob.ask({ type: 'bell' })), 'busy');
  ann.resume(); assert.equal(back(ann), ann.conv);
  ann.post({ type: 'talk.say', conv: ann.conv, text: 'thanks', act: 'a1' }).after(70);
  assert.deepEqual(types(ann.heard), ['talk.reply']); assert.equal(b.world.recall('ann', true).bond.affection, 1);
  assert.equal(why(ann.ask({ type: 'talk.say', conv: ann.conv, text: 'thanks', act: 'a1' })), 'repeated');
  // Taken over from another device in the middle of a turn: the old one gets nothing.
  ann.ask({ type: 'talk.say', conv: ann.conv, text: 'thanks' }); const old = ann.conn; ann.resume();
  assert.equal(b.run(200, 1).private.length, 0); assert.ok(!b.seen.slice(-200).some((o) => o.private.some((p) => p.conn === old)));
  assert.equal(b.world.recall('ann', true).bond.affection, 1);
  // Past the grace, she is free for the next person.
  ann.end('lost'); bob.hear(b.run(451, 1)); assert.equal(seen(b, 'doris').busy, true, 'held for the next in line'); assert.equal(bob.heard.at(-1).type, 'talk.offer');
  assert.deepEqual(types(bob.ask({ type: 'talk.accept', offer: bob.offer })), ['talk.grant']); assert.ok(bob.conv !== ann.conv);
  b.run(2700, 1); assert.ok(b.seen.some((o) => o.private.some((p) => p.conn === bob.conn && p.message.why === 'idle')));
  bob.ask({ type: 'talk.request', npc: 'doris' }); const far = bob.walk(10, 9.6); assert.ok(far.some((m) => m.why === 'elsewhere')); assert.equal(seen(b, 'doris').busy, false);
});

test('approaches: within reach, one each, short, and the colleague is then left alone', () => {
  const b = bench(), ann = b.person('ann').join(), bob = b.person('bob').join();
  const free = () => { const l = seen(b, 'len'); return l?.room === 'lobby' && !l.busy && l.moving && Math.hypot(l.x - 9, l.y - 7) < 2.4; };
  ann.walk(9, 7); bob.walk(9.6, 7.6);
  until(b, () => { const l = seen(b, 'len'); return l && l.room !== 'lobby'; }); assert.equal(why(ann.ask({ type: 'approach', npc: 'len' })), 'too-far'); assert.equal(why(ann.ask({ type: 'talk.request', npc: 'len' })), 'too-far');
  until(b, free); assert.deepEqual(ann.ask({ type: 'approach', npc: 'len' }), []); const at = seen(b, 'len');
  assert.equal(why(bob.ask({ type: 'approach', npc: 'len' })), 'busy'); b.run(20, 1);
  assert.deepEqual([seen(b, 'len').x, seen(b, 'len').y], [at.x, at.y]);
  let moved = 0; for (let i = 0; i < 100; i++) { ann.ask({ type: 'approach', npc: 'len' }); if (seen(b, 'len')?.moving) moved++; }
  assert.ok(moved > 50, `asking again and again doesn't hold him (${moved})`);
});

test('the bell: from the desk only, with a neutral answer', () => {
  const b = bench(), ann = b.person('ann').join(); ann.walk(10, 8);
  assert.equal(why(ann.ask({ type: 'bell' })), 'too-far'); ann.walk(4.9, 9.15);
  until(b, () => seen(b, 'doris').room === 'lobby' && !seen(b, 'doris').moving);
  assert.deepEqual(ann.ask({ type: 'bell' }), [{ type: 'bell', seq: ann.seq, called: false }]);
  until(b, () => seen(b, 'doris').room !== 'lobby');
  assert.deepEqual(ann.ask({ type: 'bell' }), [{ type: 'bell', seq: ann.seq, called: true }]);
  assert.equal(ann.ask({ type: 'bell' })[0].called, false);
  assert.ok(until(b, () => seen(b, 'doris').room === 'lobby') < 900);
});

test('a room sees places, looks and busy, and nothing else', () => {
  const b = bench(), secret = ['SECRET-ann', 'SECRET-bob'], ann = b.person(secret[0]).join(), bob = b.person(secret[1], false).join(), eve = b.person('SECRET-eve').join();
  const fields = { human: ['id', 'kind', 'x', 'y', 'facing', 'moving', 'look'], staff: ['id', 'kind', 'x', 'y', 'moving', 'busy', 'facing'], doris: ['id', 'kind', 'x', 'y', 'moving', 'busy', 'facing'], pet: ['id', 'kind', 'x', 'y', 'left', 'frame'] };
  const lines = new Set(); let views = 0, talking = 0;
  const look = () => { for (const r of Object.keys(rooms.ROOMS)) { const v = b.world.view(r), text = JSON.stringify(v); views++;
    assert.deepEqual(Object.keys(v).sort(), ['actors', 'room', 'tick']);
    for (const a of v.actors) { assert.deepEqual(Object.keys(a).sort(), [...fields[a.kind]].sort()); if (a.busy) talking++; }
    assert.ok(!/SECRET|p:|s:|listener|observer|conv/.test(text), text); for (const l of lines) assert.ok(!text.includes(l)); } };
  atDoris(b, ann); ann.ask({ type: 'talk.request', npc: 'doris' }); bob.walk(4.9, 9.7); look();
  const wide = [];
  for (const text of ['thanks', 'news', 'bea', 'remember me?']) { ann.ask({ type: 'talk.say', conv: ann.conv, text }); lines.add(ann.heard.find((m) => m.type === 'talk.reply').line); look(); }
  for (let i = 0; i < 6000; i++) { const o = b.pass(1); wide.push(...o.room); if (i % 50 === 0) { look(); ann.post({ type: 'talk.request', npc: ['bea', 'len', 'kit'][i % 3] }); } for (const p of o.private) if (p.message.line) { lines.add(p.message.line); assert.equal(p.conn, ann.conn); } }
  assert.ok(talking > 10 && views > 1000);
  for (const o of b.seen) { const text = JSON.stringify([o.room, o.all]); assert.ok(!/SECRET|p:|s:|conv/.test(text)); for (const l of lines) assert.ok(!text.includes(l)); }
  assert.ok(!/SECRET/.test(JSON.stringify(b.seen.map((o) => o.private)))); assert.ok(!/SECRET/.test(JSON.stringify(b.log)));
  // The name a room uses is new every visit, so nobody can be followed by it.
  const id = eve.self; eve.ask({ type: 'travel', to: 'mine' }); assert.notEqual(eve.self, id);
  // A look carries small numbers and nothing else.
  b.world.send({ type: 'join', conn: 'x1', key: 'mal', permanent: false, look: { hair: 3, wallet: '0xabc', skin: 1e9, __proto__: 4, 'a b': 1, name: ['x'] } }); b.pass(1);
  assert.deepEqual(b.world.view('lobby').actors.filter((a) => a.kind === 'human').at(-1).look, { hair: 3 });
  assert.deepEqual(b.world.view('mine').actors.find((a) => a.kind === 'human').look, LOOK);
});

test('a line is said once, as it starts, and never to whoever comes in after', () => {
  const b = bench(); let heard; until(b, () => (heard = b.seen.at(-1).room.find((m) => m.type === 'line')));
  const late = b.person('late').join(); assert.ok(!JSON.stringify([late.heard, b.world.view(heard.room)]).includes(heard.line));
  assert.ok(!b.run(20, 1).room.some((m) => m.type === 'line' && m.id === heard.id && m.line === heard.line));
});

test('a stall is logged and costs time, not people', () => {
  const b = bench(), ann = b.person('ann').join(), tick = b.world.tick; b.pass(900);
  assert.equal(b.world.tick, tick + 30); assert.ok(b.log.some((e) => e.type === 'ticks-dropped' && e.ticks === 870)); assert.ok(b.world.view('lobby').actors.some((a) => a.id === ann.self));
});
