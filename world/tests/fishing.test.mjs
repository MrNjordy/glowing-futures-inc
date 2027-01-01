// Fishing at the Reactor Room's pool: who may, what the world settles and when it says so, what the room sees, and what is
// kept. Then the page's own round (bunker/src/fishing/round.ts) and its line to the world, on good lines and bad. No browser.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { chance, load, store, UTC } from './harness-more.mjs';
import { Hall, read } from './lines.mjs';
import { Page, Street } from './page.mjs';
import { each } from './story.mjs';

const { CATCHES, KINDS, coreAt, soonest } = load('bunker/src/fishing/catches.js'), { ONLY, ROUND, ODDS, SIZE } = load('bunker/src/fishing/numbers.js');
const { SEATS } = load('world/core/seats.js'), { BY_STOOL, atRailing } = load('bunker/src/fishing/places.js'), { basket } = load('world/core/creel.js');
const RAIL = [7.3, 11.05], STOOL = 2;
const hall = (o = {}, s = new store.MemoryStore()) => new Hall(s, { world: { chance: chance(5), ...o } });
/** In the Reactor Room, standing there. */
const come = (h, as, [x, y] = RAIL) => { const t = h.tab(as).in(); t.raw({ type: 'ready' }); h.run(2500); t.post({ type: 'travel', to: 'reactor' }); h.pass(); h.pass(); assert.equal(t.room, 'reactor'); t.x = t.pose.x; t.y = t.pose.y; t.walk(x, y); h.pass(); h.pass(); return t; };
const rod = (h, t, on = true) => { t.post({ type: 'fish.rod', on }); h.pass(); h.pass(); return t.answer(t.seq)?.why ?? shown(t); };
const shown = (t, id = t.self) => t.actors.get(id)?.rod;
/** What came back of one word about a cast. */
const say = (h, t, what, cast) => { const n = t.heard.length; t.post({ type: 'fish.' + what, cast }); h.pass(); return t.heard.slice(n).find((m) => m.type.startsWith('fish.') || (m.type === 'refused' && m.seq === t.seq)); };
/** One whole cast, played as fast as it can be. */
const fish = (h, t, cast) => { const line = say(h, t, 'cast', cast); assert.equal(line.type, 'fish.line', JSON.stringify(line)); h.run(line.wait * 1000); const on = say(h, t, 'strike', cast); assert.equal(on.type, 'fish.on', JSON.stringify(on)); h.run(soonest(line) * 1000); return { line, on, card: say(h, t, 'land', cast) }; };
const book = (h, t) => { t.post({ type: 'fish.book' }); h.pass(); return t.heard.findLast((m) => m.type === 'fish.book'); };

test('a rod is taken up at the railing or on a stool, standing still, and everybody in the room sees it; a step, a seat, a door or a journey puts it down', () => {
  const h = hall(), a = come(h, 'alice'), b = come(h, 'bob', [3, 11]); assert.equal(shown(a), undefined);
  assert.deepEqual(rod(h, a), { is: 'up' }); assert.deepEqual(shown(b, a.self), { is: 'up' }); assert.deepEqual(Object.keys(b.actors.get(a.self)).sort(), ['facing', 'id', 'kind', 'look', 'moving', 'rod', 'x', 'y']);
  const c = h.tab().in(); c.raw({ type: 'ready' }); h.run(2500); c.post({ type: 'travel', to: 'reactor' }); h.pass(); h.pass(); assert.deepEqual(shown(c, a.self), { is: 'up' }, 'also by who comes later'); for (const t of [a, b, c]) t.matches();
  assert.equal(rod(h, a, false), undefined); assert.equal(shown(b, a.self), undefined); assert.deepEqual(rod(h, a), { is: 'up' }); assert.deepEqual(rod(h, a), { is: 'up' }, 'said twice');
  // Eased up to the railing as he takes it: no step. A real one is.
  a.move(a.x + 0.3, a.y - 0.05); h.pass(); h.pass(); assert.deepEqual(shown(a), { is: 'up' }); a.move(a.x + 0.2, a.y, true); h.pass(); h.pass(); assert.equal(shown(b, a.self), undefined); a.move(a.x, a.y); h.pass();
  assert.equal(rod(h, b), 'too-far'); b.walk(1.5, 9.9); b.post({ type: 'move', x: b.x, y: b.y, facing: 'S', moving: false, seat: 0 }); h.pass(); assert.equal(rod(h, b), 'too-far', 'a bench is no stool');
  b.post({ type: 'move', x: b.x, y: b.y, facing: 'S', moving: false }); h.pass(); b.walk(...SEATS.reactor[STOOL]); assert.equal(rod(h, b), 'too-far', 'by the stool he sits down first'); b.post({ type: 'move', x: b.x, y: b.y, facing: 'E', moving: false, seat: STOOL }); h.pass();
  assert.deepEqual(rod(h, b), { is: 'up' }); assert.equal(a.actors.get(b.self).seat, STOOL); b.post({ type: 'move', x: b.x, y: b.y, facing: 'E', moving: false }); h.pass(); h.pass(); assert.equal(shown(b), undefined, 'up from the stool');
  a.walk(...RAIL); assert.deepEqual(rod(h, a), { is: 'up' }); h.run(2500); a.post({ type: 'travel', to: 'mine' }); h.pass(); h.pass(); assert.equal(a.room, 'mine'); assert.equal(shown(a), undefined); assert.equal(rod(h, a), 'too-far', 'nothing to fish in here');
  assert.deepEqual(BY_STOOL.map(({ x, y }) => [x, y]), SEATS.reactor.slice(2), 'both stools are seats');
});

test('one to a place: beside somebody with a rod there is room for another only an arm away', () => {
  const h = hall(), a = come(h, 'alice'), b = come(h, 'bob', [7.8, 11.05]); assert.deepEqual(rod(h, a), { is: 'up' }); assert.equal(rod(h, b), 'busy'); b.walk(8.35, 10.95); assert.deepEqual(rod(h, b), { is: 'up' });
  b.move(8.35, 10.95, true); h.pass(); b.move(8.35, 10.95); b.walk(7.5, 11.05); assert.equal(rod(h, b), 'busy'); rod(h, a, false); assert.deepEqual(rod(h, b), { is: 'up' });
});

test('a whole cast: how it plays, then what it is, then that it is his; nothing sooner than it can be, and counted once', () => {
  const h = hall(), a = come(h, 'alice'), b = come(h, 'bob', [3, 11]); assert.equal(say(h, a, 'cast', 1).why, 'elsewhere', 'no rod'); rod(h, a);
  const from = b.heard.length, line = say(h, a, 'cast', 1); assert.deepEqual(Object.keys(line).filter((k) => k !== 'occupant').sort(), ['bite', 'cast', 'pulls', 'reel', 'shadow', 'type', 'visit', 'wait']); assert.equal(line.shadow % 10, 0, 'only about how long');
  assert.deepEqual(say(h, a, 'cast', 1), line, 'said again: the same'); h.pass(); assert.deepEqual(shown(b, a.self), { is: 'out' });
  assert.equal(say(h, a, 'strike', 1).why, 'too-fast'); assert.equal(say(h, a, 'land', 1).why, 'elsewhere'); assert.equal(say(h, a, 'strike', 2).why, 'elsewhere'); h.run(line.wait * 1000);
  const on = say(h, a, 'strike', 1); assert.equal(on.type, 'fish.on'); assert.ok(KINDS.includes(on.kind)); assert.deepEqual(say(h, a, 'strike', 1), on); h.pass(); assert.deepEqual(shown(b, a.self), { is: 'reel' });
  assert.ok(!JSON.stringify(b.heard.slice(from)).includes(on.kind), 'nobody else is told what is on his line'); assert.equal(say(h, a, 'land', 1).why, 'too-fast'); h.run(soonest(line) * 1000);
  const card = say(h, a, 'land', 1); assert.deepEqual({ ...card, visit: 0 }, { type: 'fish.card', visit: 0, cast: 1, kind: on.kind, cm: on.cm, n: 1, best: Math.round(on.cm * 10), put: 'kept', id: 7 }); assert.deepEqual(say(h, a, 'land', 1), card, 'counted once'); assert.deepEqual(book(h, a), { type: 'fish.book', visit: a.visit, kept: true, all: { [on.kind]: [1, card.best] } });
  h.pass(); assert.deepEqual(shown(b, a.self), { is: 'shown', kind: on.kind, cm: on.cm }); for (const t of [a, b]) t.matches(); assert.deepEqual(book(h, b).all, {}, 'his alone');
  assert.equal(say(h, a, 'cast', 1).why, 'repeated'); say(h, a, 'cast', 2); h.pass(); assert.deepEqual(shown(b, a.self), { is: 'out' });
});

test('casting again brings nothing better: the same one waits, until it is landed or its whole bite has gone by', () => {
  const h = hall(), a = come(h, 'alice'); rod(h, a); const one = say(h, a, 'cast', 1), same = (l, m = one) => assert.deepEqual({ ...l, cast: 0, visit: 0 }, { ...m, cast: 0, visit: 0 });
  same(say(h, a, 'cast', 2)); say(h, a, 'miss', 2); same(say(h, a, 'cast', 3)); // (missed before it could bite: it hadn't)
  rod(h, a, false); rod(h, a); same(say(h, a, 'cast', 4)); a.move(a.x, a.y, true); h.pass(); a.move(a.x, a.y); h.pass(); rod(h, a); same(say(h, a, 'cast', 5)); h.run(2500);
  a.post({ type: 'travel', to: 'mine' }); h.pass(); h.pass(); a.post({ type: 'travel', to: 'reactor' }); h.run(3000); if (a.room !== 'reactor') { a.post({ type: 'travel', to: 'reactor' }); h.run(300); } Object.assign(a, { x: a.pose.x, y: a.pose.y }); a.walk(...RAIL); h.pass(); rod(h, a); same(say(h, a, 'cast', 6), one);
  // Struck and never landed: still the same. Seen by nobody else.
  h.run(one.wait * 1000); const on = say(h, a, 'strike', 6); rod(h, a, false); rod(h, a); same(say(h, a, 'cast', 7)); h.run(one.wait * 1000); assert.equal(say(h, a, 'strike', 7).cm, on.cm);
  rod(h, a, false); rod(h, a); say(h, a, 'cast', 8); h.run(one.wait * 1000); say(h, a, 'miss', 8); assert.notDeepEqual({ ...say(h, a, 'cast', 9), cast: 0, visit: 0 }, { ...one, cast: 0, visit: 0 }, 'gone, and another one');
});

test('the occupant comes when the cast says so, once, for the whole room', () => {
  const h = hall(), a = come(h, 'alice'), b = come(h, 'bob', [3, 11]); rod(h, a); let line, n = 0; do { ({ line } = fish(h, a, ++n)); } while (!line.occupant && n < 200 && !(line = say(h, a, 'cast', ++n)).occupant && (h.run(line.wait * 1000), say(h, a, 'miss', n), true));
  if (say(h, a, 'swim', n)?.why) { do { line = say(h, a, 'cast', ++n); if (line.occupant) break; h.run(line.wait * 1000); say(h, a, 'miss', n); } while (n < 400); assert.ok(line.occupant); say(h, a, 'swim', n); }
  assert.ok(b.heard.some((m) => m.type === 'swim' && m.room === 'reactor')); assert.ok(!a.heard.some((m) => m.type === 'swim')); const seen = b.heard.filter((m) => m.type === 'swim').length;
  assert.equal(say(h, a, 'swim', n).why, 'elsewhere', 'once'); assert.equal(b.heard.filter((m) => m.type === 'swim').length, seen);
});

test('what bites goes by the core as the calendar has it, the same for everybody, and how rare by the real odds', () => {
  for (const [k, core] of ['cool', 'steady', 'warm'].entries()) {
    const at = [0, 1, 2].map((i) => (i * ROUND.real * 1000) / 3).find((ms) => coreAt(UTC + ms, ROUND.real).now === core), h = hall({ chance: chance(k + 2) }), a = come(h, 'alice'); h.ahead = at; h.pass(); rod(h, a); const kinds = new Set();
    for (let n = 1; n <= 60; n++) { const { on } = fish(h, a, n); kinds.add(on.kind); assert.ok(on.cm >= SIZE[on.kind].from && on.cm <= SIZE[on.kind].to); assert.equal(coreAt(UTC + h.t + h.ahead, ROUND.real).now, core); }
    for (const kind of kinds) assert.equal(ONLY[kind] ?? core, core, `${kind} while it is ${core}`); assert.ok(kinds.size > 5);
  }
  // (Straight from the rules, or this would take all day.)
  const { cast } = load('world/core/angling.js'), r = chance(9), got = {}, N = 40_000; for (let i = 0; i < N; i++) { const p = { rod: { is: 'up', cast: 0 } }; cast(p, 1, 0, 'steady', r); const { rarity } = CATCHES[p.fish.kind]; got[rarity] = (got[rarity] ?? 0) + 1; }
  const all = Object.values(ODDS.real).reduce((s, n) => s + n); for (const [rarity, n] of Object.entries(ODDS.real)) assert.ok(Math.abs(got[rarity] / N - n / all) < 0.012, `${rarity}: ${got[rarity] / N}`);
});

test('words the world does not take', () => {
  const ok = { type: 'fish.cast', seq: 1, visit: 1, cast: 1 }; for (const type of ['cast', 'strike', 'land', 'miss', 'swim']) assert.ok(read(JSON.stringify({ ...ok, type: 'fish.' + type })).message);
  for (const m of [{ ...ok, cast: -1 }, { ...ok, cast: 0 }, { ...ok, cast: 1.5 }, { ...ok, cast: '1' }, { ...ok, kind: 'carp' }, { ...ok, cm: 900 }, { ...ok, type: 'fish.win' }, { type: 'fish.rod', seq: 1, visit: 1 }, { type: 'fish.rod', seq: 1, visit: 1, on: 1 }, { type: 'fish.book', seq: 1 }, { type: 'fish.card', seq: 1, visit: 1, cast: 1 }]) assert.equal(read(JSON.stringify(m)), undefined, JSON.stringify(m));
  const h = hall(), a = come(h, 'alice'); rod(h, a); a.raw({ type: 'fish.cast', seq: ++a.seq, visit: a.visit - 1, cast: 1 }); h.pass(); assert.equal(a.answer(a.seq).why, 'elsewhere', 'from the room before');
});

test('a line lost and found: he still has his rod and his fish; gone for good, both are gone, and so is a visitor\'s book', () => {
  const h = hall(), a = come(h, 'alice'), b = come(h, 'bob', [3, 11]); rod(h, a); const line = say(h, a, 'cast', 1); h.run(line.wait * 1000); const on = say(h, a, 'strike', 1); a.drop(); h.run(5000); assert.deepEqual(shown(b, a.self), { is: 'reel' });
  const again = h.tab('alice').resume(a.secret); h.pass(); h.pass(); h.run(soonest(line) * 1000); const card = say(h, again, 'land', 1); assert.equal(card.kind, on.kind); assert.deepEqual(say(h, again, 'land', 1), card); again.drop(); h.run(16_000); assert.ok(!b.actors.has(a.self));
  const back = come(h, 'alice'); assert.equal(shown(back), undefined); assert.deepEqual(book(h, back).all, { [on.kind]: [1, card.best] });
  const c = come(h, undefined, [8.4, 10.95]); rod(h, c); const got = fish(h, c, 1); assert.deepEqual(book(h, c), { type: 'fish.book', visit: c.visit, kept: false, all: { [got.on.kind]: [1, got.card.best] } }); c.raw({ type: 'leave' }); h.run(300); assert.ok(!JSON.stringify(h.store.load()).includes('s:'));
  assert.deepEqual(h.store.load().people.map((p) => p.key), ['p:mock-alice', 'p:mock-bob']);
});

test('the bunker full and all of them at the pool: everybody fishes, everybody sees everybody, and a pass costs next to nothing', () => {
  const h = hall(), here = [0, 2, 4, 6, 8, 14, 17, 20, 22, 24, 26, 28, 30, 33, 36, 38].map((k, i) => { const x = 7.3 + 3.2 * Math.sin(k * Math.PI / 20), y = 8 + 3.2 * Math.cos(k * Math.PI / 20); assert.ok(atRailing({ x, y })); return come(h, ['alice', 'bob'][i], [x, y]); });
  assert.equal(here.length, 16); for (const t of here) assert.deepEqual(rod(h, t), { is: 'up' }); for (const t of here) { t.matches(); assert.equal([...t.actors.values()].filter((o) => o.rod).length, 16); }
  let slowest = 0; const pass = () => { const at = performance.now(); h.pass(); slowest = Math.max(slowest, performance.now() - at); };
  for (let n = 1; n <= 4; n++) {
    const from = here.map((t) => t.heard.length), mine = (t, i, type) => t.heard.slice(from[i]).filter((m) => m.type === type), lines = [], due = here.map(() => ({ at: h.t, say: 'cast' })), cards = []; for (const [i, t] of here.entries()) t.post({ type: 'fish.cast', cast: n });
    for (let k = 0; k < 4000 && cards.length < 16; k++) { pass(); for (const [i, t] of here.entries()) { const d = due[i]; if (d.say === 'cast') { const [line] = mine(t, i, 'fish.line'); if (line) { lines[i] = line; Object.assign(d, { say: 'strike', at: h.t + line.wait * 1000 }); } } else if (d.say === 'strike' && h.t >= d.at) { t.post({ type: 'fish.strike', cast: n }); Object.assign(d, { say: 'land', at: h.t + soonest(lines[i]) * 1000 + 100 }); } else if (d.say === 'land' && h.t >= d.at) { t.post({ type: 'fish.land', cast: n }); d.say = 'card'; } else if (d.say === 'card' && mine(t, i, 'fish.card')[0]) { cards.push(i); d.say = ''; } } }
    assert.equal(cards.length, 16, `cast ${n}`); for (const [i, t] of here.entries()) assert.deepEqual([mine(t, i, 'fish.card').length, mine(t, i, 'fish.on').length], [1, 1], 'his own, nobody else\'s');
  }
  for (const t of here) t.matches(); assert.ok(slowest < 60, `the slowest pass took ${slowest} ms`); if (process.env.LOOK) console.log(`slowest pass ${slowest.toFixed(1)} ms`);
});

// ---------- kept ----------
const row = (s, key) => { const p = s.load().people.find((r) => r.key === key); return p && JSON.parse(p.data); };

each('kept: how many of each kind and the biggest, there again after a restart; forgotten with everything else', (s, kind) => {
  const h = new Hall(s, { world: { chance: chance(11) } }), a = come(h, 'alice'), v = come(h, undefined, [8.4, 10.95]); rod(h, a); rod(h, v); const all = {}; let row0;
  for (let n = 1; n <= 25; n++) { const { card } = fish(h, a, n), was = all[card.kind] ?? [0, 0]; all[card.kind] = [was[0] + 1, Math.max(was[1], Math.round(card.cm * 10))]; assert.deepEqual([card.n, card.best], all[card.kind]); row0 = row(h.store, 'p:mock-alice'); assert.deepEqual(row0.fish, all, 'stored before he hears of it'); }
  fish(h, v, 1); h.run(300); assert.deepEqual(h.store.load().people.map((p) => p.key), ['p:mock-alice'], 'nothing of a visitor'); assert.ok(Object.values(all).some(([n]) => n > 1)); assert.ok(basket(all)); assert.deepEqual(Object.keys(row0), ['fish', 'home'], 'and nothing else about him'); assert.deepEqual(row0.home.things.all.filter((i) => i.mm).length, 25, 'and each of them is his');
  assert.ok(h.world.close()); h.store = h.store.reopen(); h.start(); assert.deepEqual(h.world.recall('mock-alice', true).fish, all); const back = come(h, 'alice'); assert.deepEqual(book(h, back).all, all);
  h.world.send({ type: 'erase', key: 'mock-alice' }); h.pass(); assert.deepEqual(h.world.recall('mock-alice', true)?.fish ?? {}, {}); assert.equal(row(h.store, 'p:mock-alice'), undefined); h.world.close(); h.store.drop?.();
});

each('a world from before there was fishing opens as it was, and people fish in it; catches that make no sense are refused', (s) => {
  const h = new Hall(s, { world: { chance: chance(3) } }), a = come(h, 'alice'); rod(h, a); const { card } = fish(h, a, 1); h.world.close(); h.store = h.store.reopen();
  // Back to how schema 2 had it: a row with everything but catches.
  const was = h.store.load(), older = { ...was.people[0], revision: was.world.revision + 1, data: JSON.stringify({ visits: { bea: 2, len: 0, kit: 1 } }) }, two = { ...was.world, schema: 2, revision: was.world.revision + 1 };
  h.store.commit({ after: was.world.revision, world: two, people: [older], receipts: [], erase: [] }); h.start(); assert.ok(h.log.some((e) => e.type === 'upgraded' && e.from === 2)); assert.deepEqual([h.store.load().world.schema, h.world.recall('mock-alice', true).fish], [store.SCHEMA, {}]); assert.deepEqual(row(h.store, older.key), { ...JSON.parse(older.data), home: { n: 1 } });
  const b = come(h, 'alice'); rod(h, b); const next = fish(h, b, 1).card; assert.equal(next.n, 1); const { home, ...rest } = row(h.store, older.key); assert.deepEqual(rest, { visits: { bea: 2, len: 0, kit: 1 }, fish: { [next.kind]: [1, next.best] } }); assert.equal(home.n, 1);
  const now = h.store.load(); for (const bad of [null, {}, [], { herring: [1, 200] }, { carp: 1 }, { carp: [0, 200] }, { carp: [1, 200, 3] }, { carp: [1, 20.5] }, { carp: [-1, 200] }]) { assert.ok(!basket(bad), JSON.stringify(bad)); assert.throws(() => store.join({ ...now, people: [{ ...now.people[0], data: JSON.stringify({ fish: bad }) }] }), /Unreadable catches/); }
  assert.ok(basket({ [card.kind]: [3, card.best] })); assert.doesNotThrow(() => store.join(now)); assert.throws(() => store.join({ ...now, world: { ...now.world, schema: 2 } }), undefined, 'not before its time'); h.world.close(); h.store.drop?.();
});

// ---------- the page's own round, against the world ----------
const req = createRequire(new URL('../../bunker/package.json', import.meta.url)), { buildSync } = createRequire(req.resolve('vite'))('esbuild');
const { Round, LINE } = (() => { const [out] = buildSync({ stdin: { contents: "export { Round } from './round'; export { LINE } from './numbers';", resolveDir: fileURLToPath(new URL('../../bunker/src/fishing', import.meta.url)), loader: 'ts' }, bundle: true, write: false, format: 'cjs' }).outputFiles, m = { exports: {} }; new Function('module', 'exports', out.text)(m, m.exports); return m.exports; })();
/** Somebody who plays it well: strikes in time, and lets go when it pulls. */
class Angling {
  cards = []; news = [];
  constructor(street, as, at = RAIL) { Object.assign(this, { street, page: new Page(street, as), at }); }
  async start() {
    const { street, page, at } = this; await this.until(() => page.at && page.session.phase === 'here'); street.go(2500); const go = page.travel('reactor'); await this.until(() => page.room === 'reactor'); await go; page.walk({ x: at[0], y: at[1] }); await this.until(() => !page.walking?.length); return this.take();
  }
  async until(what, ms = 20_000) { for (const end = this.street.t + ms; !what();) { assert.ok(this.street.t < end, 'never: ' + what); this.street.go(50); await null; await null; } }
  take() {
    const f = this.fish = this.page.session.fish, r = this.round = new Round({ has: (k) => !!f.book[k], add: () => new Set() }, () => true, () => { f.cast(); return undefined; }, f);
    f.hears = { line: (c) => r.given(c), on: (k, cm) => r.revealed(k, cm), card: () => r.sure(), swim() {}, over: (rod) => { r.stop(); this.news.push(rod ? 'no rod' : 'over'); } }; f.look(); f.take(true); return this;
  }
  /** One frame of it. */
  play() {
    const { round: r, page: { session } } = this; if (session.frozen) return;
    if (r.phase === 'ready' || r.phase === 'card') { r.press(); r.release(); } else if (r.phase === 'bite' && r.t > 0.2) r.press();
    if (r.phase === 'reel') { if (r.tension > 0.8) r.release(); else if (!r.pull || r.tension < 0.6) r.held = true; }
    for (const h of r.tick(1 / 60)) { this.news.push(h); if (h === 'stamp') this.cards.push([r.cast.kind, r.cast.cm]); }
  }
  async catches(n, ms = 300_000, each) { const to = this.cards.length + n; for (const end = this.street.t + ms; this.cards.length < to;) { assert.ok(this.street.t < end, `${this.cards.length} of ${to}: ${this.news.slice(-12)} ${JSON.stringify(this.page.refusals.slice(-3))}`); this.street.go(1000 / 60, () => { this.play(); each?.(); }); await null; await null; } }
  get told() { const all = {}; for (const [kind, cm] of this.cards) { const [n, best] = all[kind] ?? [0, 0]; all[kind] = [n + 1, Math.max(best, Math.round(cm * 10))]; } return all; }
}
const street = (o = {}) => new Street(new store.MemoryStore(), { world: { chance: chance(21), ...o } });
/** What the world has is what he was shown. */
const agree = async (a, key = 'mock-alice') => { a.street.go(600); await null; assert.deepEqual(a.street.world.recall(key, true).fish, a.told); assert.deepEqual(a.fish.book, a.told); };

for (const [name, line] of [['a good line', {}], ['a slow one', { delay: 180, jitter: 120 }]]) test(`the page and the world agree, catch after catch: ${name}`, async () => {
  const s = street(), a = new Angling(s, 'alice'); Object.assign(a.page, line); await a.start(); await a.catches(12); assert.deepEqual(a.page.refusals, []); assert.ok(!a.news.includes('over')); await agree(a);
});

test('the line goes at any moment of a cast: the fish is still his, and counted once', async () => {
  for (const when of ['cast', 'plop', 'nibble', 'bite', 'strike', 'pull', 'landed', 'cradle']) for (const [how, off] of [['cut', 300], ['deaf', 200], ['long', 4000]]) {
    const s = street({ chance: chance(when.length * 7 + off) }), a = new Angling(s, 'alice'); a.page.delay = 40; await a.start(); await a.catches(1); let done = 0;
    await a.catches(3, 200_000, () => { if (!done && a.news.at(-1) === when) { done = 1; const { page } = a; if (how === 'deaf') { page.wire.deaf = true; s.later(() => page.wire?.cut(), 700); } else { page.down = off > 1000; page.wire.cut(); s.later(() => { page.down = false; }, off); } } });
    assert.ok(done || when === 'nibble', `${when} never came`); await agree(a);
  }
});

test('the world starts again under him: he casts on, and keeps what he was shown', async () => {
  const s = street(), a = new Angling(s, 'alice'); await a.start(); await a.catches(2); const had = structuredClone(a.fish.book); assert.ok(s.world.close()); for (const p of s.pages) p.wire.cut(); s.store = s.store.reopen?.() ?? s.store; s.start(); a.page.room = undefined; a.page.at = undefined;
  await a.until(() => a.page.at && a.page.session.phase === 'here' && a.page.session.whole, 30_000); assert.deepEqual(s.world.recall('mock-alice', true).fish, had);
  if (a.page.room !== 'reactor') { s.go(2500); const go = a.page.travel('reactor'); await a.until(() => a.page.room === 'reactor'); await go; } a.fish.take(false); a.page.walk({ x: RAIL[0], y: RAIL[1] }); await a.until(() => !a.page.walking?.length); a.take(); await a.catches(2); await agree(a);
});

test('one page more for the same person, and one place for two: whoever is second has no rod', async () => {
  const s = street(), a = await new Angling(s, 'alice').start(), b = await new Angling(s, 'bob').start(); s.go(500); await null; assert.ok(b.news.includes('no rod')); await a.catches(1); await agree(a);
});

test('the world has put his rod down and his page doesn\'t know: one cast comes to nothing, the next is good', async () => {
  const s = street(), a = await new Angling(s, 'alice').start(); await a.catches(1); a.fish.o.send({ type: 'fish.rod', on: false }); s.go(400); await null; const n = a.news.length; await a.catches(2);
  assert.equal(a.news.slice(n).filter((w) => w === 'over').length, 1); assert.ok(!a.news.includes('no rod')); await agree(a);
});
