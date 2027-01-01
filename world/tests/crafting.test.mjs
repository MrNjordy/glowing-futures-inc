// Finding, crafting and the mushroom bed: what lies there for whom and on which day, each thing picked up, made and paid for exactly once, whatever happens to
// the line, the tab or the storage, and nobody else hears of it. And tanks for more than one fish. No browser.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { out, require } from './harness.mjs';
import { chance, load, store, UTC } from './harness-more.mjs';
import { Hall, read } from './lines.mjs';
import { each } from './story.mjs';

const { BEAT, BED, CRAFTED, DAYS, FOUND, LATER, LIES, MATERIALS, RECIPES, RHYTHM, enough, knows, roundOf } = load('bunker/src/crafting/numbers.js'), { BENCH, LYING, REACH, RECIPE, TUB, findsOf, isAt } = load('bunker/src/crafting/places.js');
// The rhythm is the page's alone, so the server's build doesn't have it.
const { Rhythm } = (() => { const file = 'bunker/src/crafting/rhythm', ts = require('../../bunker/node_modules/typescript'); writeFileSync(join(out, file + '.js'), ts.transpileModule(readFileSync(new URL(`../../${file}.ts`, import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText); return load(file + '.js'); })();
const { IDS, MOST, isLit, piece, roomFor, seatOf } = load('bunker/src/homes/pieces.js'), { Homes, home: sound } = load('world/core/homes.js'), { DAY, dayOf, pays } = load('bunker/src/store/prices.js');
const { roomOf, linksOf } = load('bunker/src/homes/plan.js'), { pastDoor } = load('bunker/src/roomData.js'), { standable } = load('world/core/presence.js'), { nearby, blocked } = load('world/core/furniture.js'), { KINDS } = load('bunker/src/fishing/catches.js');
const ROOMS = ['rail', 'mine', 'cooling', 'hydroponics'], TODAY = dayOf(UTC), sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
const first = () => IDS.filter((what) => piece(what).first).map((what, k) => { const [x, y, turn] = piece(what).first; return { id: k + 1, what, x, y, turn }; });

const hall = (s = new store.MemoryStore()) => new Hall(s, { world: { chance: chance(5) } }), ready = (h, as) => { const t = h.tab(as).in(); t.raw({ type: 'ready' }); h.run(2500); return t; };
const at = (t) => { t.x = t.pose.x; t.y = t.pose.y; return t; }, go = (h, t, to) => { if (t.room === to) return t; h.run(2100); t.post({ type: 'travel', to }); h.pass(); h.pass(); assert.equal(t.room, to, JSON.stringify(t.answer(t.seq))); return at(t); };
const FREE = ['things', 'things.sell'], no = (t) => { const a = t.answer(t.seq); return a?.type === 'refused' ? a.why : undefined; }, say = (t, m) => (FREE.includes(m.type) ? t.raw({ seq: ++t.seq, ...m }) : t.post(m)), act = (h, t, m) => { say(t, m); h.pass(); return no(t); };
const of = (t, type) => t.heard.findLast((m) => m.type === type), lies = (t) => t.heard.findLast((m) => m.salvage).salvage, row = (h, as = 'alice') => JSON.parse(h.store.load().people.find((p) => p.key === 'p:mock-' + as)?.data ?? '{}').home, has = (h, as) => row(h, as)?.craft?.have ?? {}, all = (h, as) => row(h, as).things?.all ?? first();
/** Step up to a spot, or as near to it as one can stand. */
const upTo = (h, t, p) => { const q = standable(t.room, p) ? p : nearby(t.room, p, (q) => Math.hypot(q.x - p.x, q.y - p.y) < 1); if (Math.hypot(t.x - q.x, t.y - q.y) > 0.05) t.walk(q.x, q.y); h.run(200); return t; };
const pick = (h, t, f, day = lies(t).day) => act(h, t, { type: 'find', day, n: f.n }), ahead = (h, days = 1) => { h.ahead += days * DAY; h.run(300); };
/** Everything that lies there for them today. */
const sweep = (h, t) => { let n = 0; for (const room of ROOMS) { go(h, t, room); for (const f of lies(t).here) { upTo(h, t, f); assert.equal(pick(h, t, f), undefined, `${room} ${f.n}`); n++; } } return n; };
let named = 0; const craft = (h, t, what, name = 'made-' + ++named, clean = false) => act(h, t, { type: 'craft', what, clean, act: name }), toBench = (h, t) => upTo(h, go(h, t, BENCH.room), BENCH.spot), toTub = (h, t) => upTo(h, go(h, t, TUB.room), TUB.spot);
/** Somebody with this in their room's record, before the server starts. */
const given = (s, more, as = 'alice') => { const h = hall(s), a = ready(h, as); a.raw({ type: 'leave' }); h.run(300); h.world.close(); if (s.reopen) h.store = h.store.reopen(); const { world, people } = h.store.load(), revision = world.revision + 1, home = { n: 1, ...more };
  assert.ok(sound(home), JSON.stringify(home)); h.store.commit({ after: world.revision, world: { ...world, revision }, people: [{ ...people[0], revision, data: JSON.stringify({ home }) }], receipts: [], erase: [] }); h.start(); return h; };
const again = (h, s) => { h.world.close(); if (s?.reopen) h.store = h.store.reopen(); h.start(); return ready(h, 'alice'); }, shut = (h) => { h.world.close(); h.store.drop?.(); };
const FULL = { planks: 20, scrap: 20, glass: 20, moss: 20 }, stocked = (more = {}) => ({ craft: { have: { ...FULL }, days: 9, day: TODAY - 1, got: [0], found: 4, ...more } });

// ---------- the numbers ----------
test('the numbers: six pieces, about fifty materials, six finds a day, the first two pieces on day 2 and all six by day 9', () => {
  assert.deepEqual(RECIPES, { crate: { planks: 5, scrap: 1 }, mushroom: { glass: 2, moss: 4 }, locker: { scrap: 7, glass: 1 }, sofa: { planks: 3, scrap: 6, moss: 1 }, cabinet: { planks: 5, glass: 3, moss: 1 }, aquarium: { scrap: 2, glass: 7, moss: 2 } });
  assert.equal(CRAFTED.reduce((n, w) => n + sum(RECIPES[w]), 0), 50); assert.deepEqual(knows(0), ['crate', 'mushroom']); assert.deepEqual(knows(2), ['crate', 'mushroom', 'locker', 'sofa']); assert.deepEqual(knows(4), CRAFTED); assert.equal(BED.pays, 100);
  for (const r of [...DAYS, ...LATER]) assert.equal(r.reduce((a, b) => a + b), 6); for (const w of CRAFTED) { assert.ok(piece(w).line && !piece(w).first, w); assert.equal(pays(w), undefined); } for (const m of ['planks', 'scrap', 'glass', 'moss', 'recipe']) assert.equal(pays(m), undefined);
  const have = {}, made = {}; let found = 0;
  for (let d = 0; d < 12; d++) { for (const f of findsOf(3, 20_000 + d, d, found)) { if (f.what === 'recipe') found++; else have[f.what] = (have[f.what] ?? 0) + 1; } for (const w of knows(found)) if (!made[w] && enough(have, w)) { made[w] = d + 1; for (const [m, n] of Object.entries(RECIPES[w])) have[m] -= n; } }
  assert.deepEqual(made, { crate: 2, mushroom: 2, locker: 4, sofa: 6, cabinet: 7, aquarium: 9 });
  assert.ok(roomFor('tank') === 1 && roomFor('aquarium') === 5 && roomFor('crate') === 0); assert.ok(isLit({ what: 'cabinet', open: true }) && !isLit({ what: 'cabinet' }) && !isLit({ what: 'crate', open: true }) && isLit({ what: 'mushroom' }) && !isLit({ what: 'lamp', off: true }));
});

test('where things lie: always in their own room, each in a place of its own, the same when asked again, elsewhere for somebody else and another day', () => {
  const key = (l) => JSON.stringify(l.map(({ x, y }) => [x, y])); let same = 0;
  for (let who = 1; who < 40; who++) for (let day = TODAY; day < TODAY + 20; day++) for (const before of [0, 1, 4, 7, 12]) {
    const l = findsOf(who, day, before, 0), mats = l.filter((f) => f.what !== 'recipe'); assert.deepEqual(l, findsOf(who, day, before, 0)); assert.equal(mats.length, 6); assert.deepEqual(mats.map((f) => f.n), [0, 1, 2, 3, 4, 5]); assert.equal(new Set(l.map((f) => `${f.room} ${f.x} ${f.y}`)).size, l.length);
    assert.deepEqual(MATERIALS.map((m) => mats.filter((f) => f.what === m).length), [...roundOf(before)]); for (const f of mats) assert.equal(f.room, LIES[f.what]); assert.deepEqual(l.filter((f) => f.what === 'recipe').map((f) => [f.n, f.room]), before ? [[RECIPE, FOUND[0].room]] : []);
    if (key(l) === key(findsOf(who + 1, day, before, 0)) || key(l) === key(findsOf(who, day + 1, before, 0))) same++;
  }
  assert.ok(same < 8, `${same}`);
  // Every place is used, now and then.
  for (const room of ROOMS) { const used = new Set(); for (let who = 1; who < 400; who++) for (const f of findsOf(who, TODAY, who % 9, 0)) if (f.room === room) used.add(`${f.x} ${f.y}`); assert.equal(used.size, LYING[room].length, room); }
});

test('every place: on the floor, clear of the furniture and the doorways, apart from the others, and somebody can walk up to it; so can they to the workbench and the bathtub', () => {
  for (const room of ROOMS) for (const [x, y] of LYING[room]) {
    const what = `${room} ${x} ${y}`; assert.ok(standable(room, { x, y }), what); assert.ok(!blocked(room, { x, y }, 0.34), `${what}: too near something`); for (const l of linksOf(room)) { const { out, along } = pastDoor(roomOf(room), l.door, { x, y }); assert.ok(Math.abs(along) > l.door.half + 0.1 || out < -1.4, `${what}: in a doorway`); }
    assert.ok(nearby(room, roomOf(room).spawn, (p) => Math.hypot(p.x - x, p.y - y) < 0.5), `${what}: no way there`); for (const [a, b] of LYING[room]) assert.ok((a === x && b === y) || Math.hypot(a - x, b - y) >= 0.9, `${what}: beside ${a} ${b}`);
  }
  for (const t of [BENCH, TUB]) { const [x0, y0, x1, y1] = t.box; assert.ok(standable(t.room, t.spot) && isAt(t, t.spot), t.room); assert.ok(!standable(t.room, { x: (x0 + x1) / 2, y: (y0 + y1) / 2 }), `${t.room}: one can't walk through it`); assert.ok(nearby(t.room, roomOf(t.room).spawn, (p) => Math.hypot(p.x - t.spot.x, p.y - t.spot.y) < 0.3)); }
  // Wherever the page lets somebody begin, the world takes it, with something to spare for whoever is still walking on a slow line.
  for (const t of [BENCH, TUB]) for (let i = 0; i < 360; i++) for (const r of [0.5, 1]) { const d = t.reach * r + 0.3 * r, p = { x: t.spot.x + d * Math.cos((i * Math.PI) / 180), y: t.spot.y + d * Math.sin((i * Math.PI) / 180) }; assert.ok(isAt(t, p), `${t.room}: refused at ${p.x.toFixed(2)}, ${p.y.toFixed(2)}`); }
  assert.ok(Object.values(LYING).every((l) => l.length >= 8)); assert.ok(REACH.find < 2 && REACH.at < 2);
});

// ---------- finding ----------
each('finding: only what lies there for them today, from beside it, each once; stored at once; nobody else hears of it', (s) => {
  const h = hall(s), a = ready(h, 'alice'), b = ready(h, 'bob'), v = ready(h); assert.equal(lies(a).all, 6); assert.deepEqual([lies(a).here, lies(a).have, lies(a).found, lies(a).day], [[], {}, 0, TODAY]); assert.ok(!v.heard.some((m) => m.salvage), 'a visitor has none');
  for (const t of [a, b, v]) go(h, t, 'mine'); const [f] = lies(a).here; assert.equal(f.what, 'scrap'); assert.ok(LYING.mine.some(([x, y]) => x === f.x && y === f.y)); assert.ok(!v.heard.some((m) => m.salvage)); assert.equal(act(h, v, { type: 'find', day: TODAY, n: 0 }), 'closed');
  const far = LYING.mine.map(([x, y]) => ({ x, y })).sort((p, q) => Math.hypot(q.x - f.x, q.y - f.y) - Math.hypot(p.x - f.x, p.y - f.y))[0]; upTo(h, a, far); assert.equal(pick(h, a, f), 'too-far'); upTo(h, a, f); for (const day of [TODAY - 1, TODAY + 1]) assert.equal(pick(h, a, f, day), 'changed'); for (const n of [6, 7, RECIPE, 99]) assert.equal(pick(h, a, { n }), 'invalid', `${n}`); assert.equal(pick(h, a, { n: 0 }), 'elsewhere', 'a plank lies in another room'); assert.deepEqual(row(h), { n: 1 });
  const was = h.store.load().world.revision, heard = [b.heard.length, v.heard.length]; assert.equal(pick(h, a, f), undefined); assert.equal(h.store.load().world.revision, was + 1, 'one write'); assert.deepEqual(row(h).craft, { have: { scrap: 1 }, days: 1, day: TODAY, got: [f.n] }); assert.deepEqual([lies(a).here, lies(a).left, lies(a).have], [[], 5, { scrap: 1 }]);
  for (let i = 0; i < 3; i++) assert.equal(pick(h, a, f), 'repeated'); assert.deepEqual(has(h), { scrap: 1 }); assert.deepEqual([b.heard, v.heard].map((l, i) => l.slice(heard[i]).filter((m) => m.type !== 'delta' && m.type !== 'snapshot' && JSON.stringify(m).match(/scrap|salvage|craft/))), [[], []]);
  const [g] = lies(b).here; upTo(h, b, g); assert.equal(pick(h, b, g), undefined, 'theirs is theirs'); assert.deepEqual([has(h), has(h, 'bob')], [{ scrap: 1 }, { scrap: 1 }]);
  assert.equal(sweep(h, a), 5); assert.deepEqual(has(h), { planks: 2, scrap: 1, glass: 1, moss: 2 }); assert.equal(lies(a).left, 0); const c = again(h, s); assert.deepEqual([lies(c).left, lies(c).have], [0, { planks: 2, scrap: 1, glass: 1, moss: 2 }]); for (const room of ROOMS) { go(h, c, room); assert.deepEqual(lies(c).here, []); } shut(h);
});

test('another day, at midnight UTC: what was left is replaced, whoever is there hears of it at once, and only days on which something is picked up count', () => {
  const h = hall(), a = go(h, ready(h, 'alice'), 'mine'), [f] = lies(a).here; upTo(h, a, f); ahead(h, 1); assert.equal(lies(a).day, TODAY + 1); assert.equal(pick(h, a, f, TODAY), 'changed'); assert.equal(lies(a).here.length, 1, 'still the first round'); ahead(h, 3); assert.deepEqual([lies(a).day, lies(a).all, lies(a).left], [TODAY + 4, 6, 6]);
  const [g] = lies(a).here; upTo(h, a, g); assert.equal(pick(h, a, g), undefined); ahead(h); assert.deepEqual([lies(a).all, lies(a).left], [7, 7], 'the second round, and a recipe'); assert.deepEqual(has(h), { scrap: 1 }); ahead(h, 6); assert.equal(lies(a).all, 7, 'it waits'); assert.equal(row(h).craft.days, 1);
  const before = Date.UTC(2027, 5, 1) - 1; assert.equal(dayOf(before) + 1, dayOf(before + 1));
});

each('nine days of picking up everything: every piece on its day, the recipes on the second, fourth, sixth and eighth, at the workbench, with restarts between; what is left over adds up', (s) => {
  const h = hall(s); let a = ready(h, 'alice'); const made = {}, got = {}, recipes = {};
  for (let d = 1; d <= 9; d++) {
    const known = lies(a).found; sweep(h, a); if (lies(a).found > known) recipes[FOUND[known].what] = d; roundOf(d - 1).forEach((n, k) => { got[MATERIALS[k]] = (got[MATERIALS[k]] ?? 0) + n; });
    toBench(h, a); for (const w of CRAFTED) if (!made[w]) { const why = craft(h, a, w); if (!why) { made[w] = d; for (const [m, n] of Object.entries(RECIPES[w])) got[m] -= n; } else assert.equal(why, knows(lies(a).found).includes(w) ? 'short' : 'closed', w); } assert.ok(sound(row(h))); assert.deepEqual({ planks: 0, scrap: 0, glass: 0, moss: 0, ...has(h) }, got); assert.equal(row(h).craft.days, d);
    if (d % 3 === 0) a = again(h, s); ahead(h);
  }
  assert.deepEqual(made, { crate: 2, mushroom: 2, locker: 4, sofa: 6, cabinet: 7, aquarium: 9 }); assert.deepEqual(recipes, { locker: 2, sofa: 4, cabinet: 6, aquarium: 8 }); assert.deepEqual(all(h).slice(6).map((i) => i.what), Object.keys(made)); assert.equal(sum(has(h)), 4); assert.equal(lies(a).all, 6, 'no more recipes, and six things every day after'); shut(h);
});

// ---------- the workbench ----------
each('the workbench: from beside it, a recipe they have, with all it takes; the materials go as the piece comes, in one write; said again it is made once', (s) => {
  const h = given(s, { craft: { have: { planks: 11, scrap: 2, glass: 9 }, days: 1, day: TODAY - 1, got: [0] } }); let a = go(h, ready(h, 'alice'), BENCH.room); const v = toBench(h, ready(h)); assert.equal(craft(h, v, 'crate'), 'closed', 'a visitor has nothing to make it of'); assert.equal(craft(h, a, 'crate', 'one'), 'too-far'); toBench(h, a);
  for (const w of ['stool', 'bunk', 'planks', 'carp', '', 5, null, 'toString']) { const n = a.heard.length; if (!read(JSON.stringify({ type: 'craft', seq: 1, visit: 1, what: w, clean: false, act: 'x' }))) continue; assert.fail(`${w} ${n}`); } assert.equal(craft(h, a, 'locker'), 'closed', 'not found yet'); assert.equal(craft(h, a, 'mushroom'), 'short'); assert.deepEqual(has(h), { planks: 11, scrap: 2, glass: 9 });
  const was = h.store.load().world.revision; assert.equal(craft(h, a, 'crate', 'one'), undefined); assert.equal(h.store.load().world.revision, was + 1, 'one write'); assert.deepEqual(has(h), { planks: 6, scrap: 1, glass: 9 }); assert.deepEqual(all(h).at(-1), { id: 7, what: 'crate' }); assert.deepEqual(of(a, 'things').all, [{ id: 7, what: 'crate' }]); assert.deepEqual(lies(a).have, { planks: 6, scrap: 1, glass: 9 });
  for (let i = 0; i < 3; i++) assert.equal(craft(h, a, 'crate', 'one'), 'repeated'); assert.equal(craft(h, a, 'mushroom', 'one'), 'invalid', 'its name is that one piece'); for (let i = 0; i < 4; i++) say(a, { type: 'craft', what: 'crate', clean: false, act: 'two' }); h.pass(); assert.deepEqual(has(h), { planks: 1, glass: 9 }, 'none left is not written down'); assert.equal(all(h).length, 8, 'as many as one likes, but each once');
  a = toBench(h, again(h, s)); assert.equal(craft(h, a, 'crate', 'two'), 'repeated'); assert.equal(craft(h, a, 'crate', 'three'), 'short'); assert.equal(all(h).length, 8); assert.equal(act(h, a, { type: 'things.sell', ids: [7], caps: 1 }), 'invalid', 'nobody buys it'); go(h, a, 'store'); assert.equal(act(h, a, { type: 'find', day: TODAY, n: 0 }), 'elsewhere'); shut(h);
});

// ---------- the hammering ----------
/** Play it: `hits` says for each moment whether he strikes now. Back come the seconds it took, or nothing if it wasn't done in that time. */
const play = (r, hits, most = 90, dt = 1 / 120) => { for (let t = 0; t < most; t += dt) { r.step(dt); if (hits(r, t, dt)) r.strike(); if (r.done) return r.t; } return undefined; };
/** Strikes that long after each lamp is at its brightest. */
const steady = (off = 0) => { let did = -1; return (r, _t, dt) => { if (did === r.next || r.left + off > dt / 2) return false; did = r.next; return true; }; };

test('a rhythm for each piece: the rarer it is, the more blows, the faster and the less time for each; who keeps to it needs each lamp once', () => {
  const all = CRAFTED.map((w) => RHYTHM[w]), n = all.map((r) => r.every.length), wide = all.map((r) => r.early + r.late), mean = all.map((r) => sum(r.every) / r.every.length), even = (r) => new Set(r.every).size === 1; assert.deepEqual(n, [4, 5, 5, 6, 7, 8]); for (let i = 1; i < 6; i++) { assert.ok(n[i] >= n[i - 1] && wide[i] <= wide[i - 1] && mean[i] < mean[i - 1], CRAFTED[i]); } assert.deepEqual(all.map(even), [true, true, false, false, false, false]);
  for (const r of all) { assert.ok(wide.every((w) => w <= 0.31 && w >= 0.24)); for (const e of r.every) assert.ok(e > r.early + r.late + 0.12, 'dark in between'); assert.ok(BEAT.lead - r.early > BEAT.ready); }
  for (const w of CRAFTED) for (const off of [0, -0.08, 0.1]) { const r = new Rhythm(RHYTHM[w]), took = play(r, steady(off)); assert.ok(took && r.clean && !r.missed, `${w} ${off}`); assert.ok(took < 7, `${w}: ${took} s`); }
});

test('tapping away blindly: fast, not one piece in a minute; slower, one now and then, and never without a mistake', () => {
  const won = []; for (const w of CRAFTED) for (let gap = 0.05; gap < 0.62; gap += 0.01) for (const from of [0, 0.17]) { let next = from; const r = new Rhythm(RHYTHM[w]), took = play(r, (_r, t) => t >= next && ((next += gap), true), 60); if (took) won.push([w, gap.toFixed(2), took.toFixed(0), r.clean]); } assert.ok(won.every(([, , , clean]) => !clean), JSON.stringify(won.filter((q) => q[3]))); assert.deepEqual(won.filter(([, gap]) => gap < 0.35), []); assert.ok(won.length < 0.35 * 6 * 58 * 2, `${won.length} of ${6 * 58 * 2}`);
});

test('a mistake costs that lamp its turn and nothing else: too early, missed, too late; it comes round again, and a second blow right behind a good one is none', () => {
  const r = new Rhythm(RHYTHM.crate), on = (to) => { while (r.t < to - 1e-9) r.step(1 / 240); }; r.step(0.2); assert.equal(r.strike(), undefined, 'not begun yet'); assert.ok(r.clean);
  on(0.9); assert.equal(r.strike(), 'early'); assert.ok(!r.clean && r.spoilt); on(BEAT.lead); assert.ok(!r.open && r.bright === 0); assert.equal(r.strike(), 'early', 'and it stays dark'); on(r.next + 0.18); assert.deepEqual([r.at, r.missed, r.spoilt], [1, 1, false]);
  assert.equal(r.strike(), 'late', 'meant for the one before: the next is as it was'); assert.ok(!r.spoilt); on(r.next); assert.equal(r.strike(), 'good'); r.step(0.05); assert.equal(r.strike(), undefined); assert.ok(!r.spoilt); assert.deepEqual(r.hit, [false, true, false, false]);
  on(r.next); assert.equal(r.strike(), 'good'); on(r.next + 0.18); assert.deepEqual([r.at, r.missed], [0, 2], 'the fourth went by; now the first again'); on(r.next); assert.equal(r.strike(), 'good'); assert.equal(r.at, 3); assert.ok(!r.done); on(r.next); assert.equal(r.strike(), 'good'); assert.ok(r.done && !r.clean); assert.equal(r.strike(), undefined);
});

each('the maker\'s plate: only with a new piece, paid for in full, if there was no mistake in it; for good, and seen by whoever is there', (s) => {
  const chest = { id: 7, what: 'crate', x: 2, y: 2, turn: 0 }, h = given(s, { craft: { have: { scrap: 15, glass: 2 }, found: 1, days: 9, day: TODAY - 1, got: [0] }, things: { next: 8, all: [...first().filter((i) => i.what === 'bunk'), chest] } }); let a = toBench(h, ready(h, 'alice')), b = go(h, ready(h, 'bob'), 'home-1'); const plates = (t) => (JSON.stringify(t.heard.findLast((m) => JSON.stringify(m).includes('"pieces"'))).match(/"plate":true/g) ?? []).length;
  // Each one costs the same, with the plate or without it.
  assert.equal(craft(h, a, 'locker', 'not', false), undefined); assert.deepEqual(has(h), { scrap: 8, glass: 1 }); assert.equal(craft(h, a, 'locker', 'good', true), undefined); assert.deepEqual(has(h), { scrap: 1 }); assert.deepEqual(all(h).slice(-2), [{ id: 8, what: 'locker' }, { id: 9, what: 'locker', plate: true }]); assert.deepEqual(of(a, 'things').all.slice(-2), [{ id: 8, what: 'locker' }, { id: 9, what: 'locker', plate: true }]);
  // Without the materials there is none, however well it was hammered.
  const was = JSON.stringify(row(h)); assert.equal(craft(h, a, 'locker', 'more', true), 'short'); assert.equal(craft(h, a, 'locker', 'not', true), 'repeated', 'the one without it, said again as if it had been better'); assert.equal(JSON.stringify(row(h)), was);
  assert.equal(act(h, a, { type: 'things.sell', ids: [9], caps: 1 }), 'invalid', 'worth nothing'); assert.equal(plates(b), 0);
  // Nor for a piece there is already: no such thing can be asked for, and whoever tries is out.
  act(h, a, { type: 'plate', id: 8 }); assert.ok(a.closed); assert.equal(JSON.stringify(row(h)), was); a = again(h, s); b = go(h, ready(h, 'bob'), 'home-1');
  // Put up in the room, put away, brought back, and after a restart it is still on it.
  go(h, a, 'home-1'); assert.equal(act(h, a, { type: 'home.put', id: 9, x: 4, y: 0.5, turn: 0 }), undefined); assert.equal(plates(b), 1, 'they see it there'); assert.equal(act(h, a, { type: 'home.away', id: 9 }), undefined); assert.equal(plates(b), 0);
  a = again(h, s); go(h, a, 'home-1'); assert.equal(act(h, a, { type: 'home.put', id: 9, x: 4, y: 0.5, turn: 0 }), undefined); assert.deepEqual(all(h).filter((i) => i.plate).map((i) => i.id), [9]); shut(h);
});

test('two tabs, and a line that drops in the middle: found once, made once, planted once, paid once', () => {
  const h = given(new store.MemoryStore(), { craft: { have: { planks: 5, scrap: 1 }, days: 2, day: TODAY - 1, got: [0], bed: TODAY - 1 } }), a = toBench(h, ready(h, 'alice')); say(a, { type: 'craft', what: 'crate', clean: false, act: 'x' }); a.drop(); h.pass(); assert.equal(all(h).length, 7);
  const back = h.tab('alice').resume(a.secret); h.pass(); h.pass(); at(back); assert.equal(back.room, 'workshop'); assert.deepEqual(lies(back).have, {}, 'it says how it is as they are back'); assert.equal(craft(h, back, 'crate', 'x'), 'repeated'); assert.equal(all(h).length, 7);
  go(h, back, 'mine'); const [f] = lies(back).here; upTo(h, back, f); say(back, { type: 'find', day: TODAY, n: f.n }); back.drop(); h.pass(); const third = h.tab('alice').resume(back.secret); h.pass(); h.pass(); at(third); assert.equal(pick(h, third, f), 'repeated'); assert.equal(has(h).scrap, 1);
  toTub(h, third); say(third, { type: 'bed.pick', planted: TODAY - 1 }); third.drop(); h.pass(); assert.equal(row(h).caps, 100); const on = h.tab('alice').resume(third.secret); h.pass(); h.pass(); at(on); assert.equal(act(h, on, { type: 'bed.pick', planted: TODAY - 1 }), 'repeated'); assert.equal(row(h).caps, 100);
  const other = h.tab('alice').hello(); h.pass(); assert.equal(other.last.type, 'taken'); say(on, { type: 'bed.plant' }); other.takeover(); h.pass(); h.pass(); at(other); assert.equal(on.closed, 4001); assert.equal(row(h).craft.bed, TODAY); assert.equal(act(h, other, { type: 'bed.plant' }), 'repeated'); assert.equal(act(h, other, { type: 'bed.pick', planted: TODAY }), 'busy'); assert.equal(row(h).caps, 100);
});

// ---------- the mushroom bed ----------
each('the mushroom bed: planted today, ready from midnight, never dies, a hundred CAPS once, and everybody has their own', (s) => {
  const h = hall(s); let a = go(h, ready(h, 'alice'), 'hydroponics'); const b = toTub(h, ready(h, 'bob')), v = toTub(h, ready(h)); assert.equal(act(h, a, { type: 'bed.plant' }), 'too-far'); toTub(h, a); assert.equal(act(h, v, { type: 'bed.plant' }), 'closed'); assert.equal(act(h, a, { type: 'bed.pick', planted: TODAY }), 'repeated', 'nothing there'); assert.equal(act(h, a, { type: 'bed.plant' }), undefined); assert.deepEqual(row(h), { n: 1, craft: { bed: TODAY } }); assert.equal(lies(a).bed, TODAY); assert.equal(act(h, a, { type: 'bed.plant' }), 'repeated'); assert.equal(act(h, a, { type: 'bed.pick', planted: TODAY }), 'busy');
  assert.equal(lies(b).bed, undefined); assert.ok(!b.heard.slice(-20).some((m) => JSON.stringify(m).includes('"bed"'))); a = toTub(h, again(h, s)); ahead(h, 40); assert.equal(lies(a).day, TODAY + 40); assert.equal(lies(a).bed, TODAY); for (const d of [TODAY + 1, TODAY - 1, 0]) assert.equal(act(h, a, { type: 'bed.pick', planted: d }), 'repeated', 'those were never there');
  assert.equal(act(h, a, { type: 'bed.pick', planted: TODAY }), undefined); assert.deepEqual(row(h), { n: 1, caps: 100 }); assert.equal(of(a, 'things').caps, 100); assert.equal(lies(a).bed, undefined); assert.equal(act(h, a, { type: 'bed.pick', planted: TODAY }), 'repeated'); assert.equal(act(h, a, { type: 'bed.plant' }), undefined); assert.equal(act(h, a, { type: 'bed.pick', planted: TODAY }), 'repeated', 'the ones from before, asked for again'); assert.equal(row(h).caps, 100); ahead(h); assert.equal(act(h, a, { type: 'bed.pick', planted: TODAY + 40 }), undefined); assert.equal(row(h).caps, 200);
  go(h, a, 'lobby'); assert.equal(act(h, a, { type: 'bed.plant' }), 'elsewhere'); shut(h);
});

// ---------- whatever goes wrong ----------
each('the write fails at any step, before or after it landed: all of it or nothing, and asking again gets it once', (s, kind) => {
  if (!s.fuse) return; for (const what of ['find', 'craft', 'plant', 'pick']) for (const when of ['before', 'after']) for (let step = 1; step <= 5; step++) {
    const bed = what === 'pick' ? { bed: TODAY - 1 } : {}, h = given(kind.make(), { craft: { have: { planks: 5, scrap: 1 }, days: 2, day: TODAY - 1, got: [0], ...bed } }), to = (t) => (what === 'find' ? upTo(h, go(h, t, 'mine'), lies(t).here[0] ?? t.pose) : what === 'craft' ? toBench(h, t) : toTub(h, t)), a = to(ready(h, 'alice')), n = what === 'find' ? lies(a).here[0].n : 0;
    const m = { find: { type: 'find', day: TODAY, n }, craft: { type: 'craft', what: 'crate', clean: true, act: 'once' }, plant: { type: 'bed.plant' }, pick: { type: 'bed.pick', planted: TODAY - 1 } }[what], was = JSON.stringify(row(h)); h.store.fuse.arm(step, when); say(a, m); h.pass(); h.pass(); h.store.fuse.arm(0); h.run(2500); if (!a.closed) a.raw({ type: 'leave' }); h.run(300);
    const now = row(h), done = JSON.stringify(now) !== was, end = { find: { have: { planks: 5, scrap: 2 }, days: 3, day: TODAY, got: [n] }, craft: { days: 2, day: TODAY - 1, got: [0] }, plant: { have: { planks: 5, scrap: 1 }, days: 2, day: TODAY - 1, got: [0], bed: TODAY }, pick: { have: { planks: 5, scrap: 1 }, days: 2, day: TODAY - 1, got: [0] } }[what]; if (done) assert.deepEqual(now.craft, end);
    const t = ready(h, 'alice'); if (what === 'find' && done) go(h, t, 'mine'); else to(t); if (what === 'find' && done) upTo(h, t, { x: a.x, y: a.y }); assert.equal(act(h, t, m), done ? 'repeated' : undefined, `${what} ${when} ${step}`); assert.deepEqual(row(h).craft, end); if (what === 'craft') assert.deepEqual(all(h).slice(6), [{ id: 7, what: 'crate', plate: true }]); else assert.equal(all(h).length, 6); assert.equal(row(h).caps ?? 0, what === 'pick' ? 100 : 0); h.store.drop?.();
  }
});

each('whatever comes in whatever order, twice, from a tab that drops, with restarts, over weeks: every plank is accounted for', (s) => {
  const r = chance(91), h = hall(s); let a = ready(h, 'alice'), days = 0, mine = { planks: 0, scrap: 0, glass: 0, moss: 0 }, made = 0, paid = 0, acts = 0; const asked = [];
  for (let n = 0; n < 260; n++) {
    const k = r(); let m; if (k < 0.5) { const room = ROOMS[Math.floor(r() * 4)]; go(h, a, room); const [f] = lies(a).here; if (!f) continue; upTo(h, a, f); m = { type: 'find', day: lies(a).day, n: f.n }; } else if (k < 0.68) { toBench(h, a); m = { type: 'craft', what: CRAFTED[Math.floor(r() * 6)], clean: r() < 0.5, act: 'n' + ++acts }; } else if (k < 0.8) { toTub(h, a); m = lies(a).bed === undefined ? { type: 'bed.plant' } : { type: 'bed.pick', planted: lies(a).bed }; } else if (k < 0.9 && asked.length) m = asked[Math.floor(r() * asked.length)]; else { h.ahead += DAY; h.run(300); days++; continue; }
    asked.push(m); const was = row(h), had = { planks: 0, scrap: 0, glass: 0, moss: 0, ...was.craft?.have }, many = all(h).length; for (let i = 0; i < (r() < 0.3 ? 3 : 1); i++) say(a, m);
    if (r() < 0.2) { a.drop(); h.pass(); const back = h.tab('alice').resume(a.secret); h.pass(); h.pass(); a = at(back); } else h.pass();
    const now = row(h), left = { planks: 0, scrap: 0, glass: 0, moss: 0, ...now.craft?.have }, diff = sum(left) - sum(had); assert.ok(sound(now));
    if (m.type === 'find') { assert.ok(diff === 0 || diff === 1); if (diff) for (const x of MATERIALS) mine[x] += left[x] - had[x]; assert.equal(all(h).length, many); } else if (m.type === 'craft') { if (all(h).length > many) { made++; assert.equal(all(h).length, many + 1); assert.equal(diff, -sum(RECIPES[m.what])); for (const [x, c] of Object.entries(RECIPES[m.what])) mine[x] -= c; } else assert.equal(diff, 0); } else { assert.equal(diff, 0); paid += (now.caps ?? 0) - (was.caps ?? 0); assert.ok([0, 100].includes((now.caps ?? 0) - (was.caps ?? 0))); }
    assert.deepEqual(left, mine); assert.equal(now.caps ?? 0, paid); if (r() < 0.05) a = again(h, s); else h.run(1600);
  }
  assert.ok(made >= 3 && paid >= 300 && days > 10 && sum(mine) >= 0, JSON.stringify({ made, paid, days, mine })); shut(h);
});

// ---------- what the pieces do ----------
test('opening and shutting: by anybody there, for everybody; a lit Drinks Cabinet counts as a lamp; what is put away is shut', () => {
  const stand = (id, what, x, y, more = {}) => ({ id, what, x, y, turn: 0, ...more }), things = [stand(1, 'locker', 5.5, 0), stand(2, 'cabinet', 3, 0), stand(3, 'crate', 3, 3), ...Array.from({ length: 6 }, (_, i) => stand(4 + i, i % 2 ? 'lamp' : 'mushroom', i, 4.5, i === 5 ? { off: true } : {})), stand(12, 'bunk', 4, 1.5)];
  const h = given(new store.MemoryStore(), { things: { next: 20, all: things } }), a = go(h, ready(h, 'alice'), 'home-1'), b = go(h, ready(h, 'bob'), 'home-1'), v = go(h, ready(h), 'home-1'), seen = (t, id) => t.heard.findLast((m) => m.home?.pieces).home.pieces.find((p) => p.id === id), turn = (t, id, open) => { h.run(500); return act(h, t, { type: 'home.open', id, open }); }, light = (t, id, on) => { h.run(500); return act(h, t, { type: 'home.lamp', id, on }); };
  assert.equal(turn(v, 1, true), undefined); for (const t of [a, b, v]) assert.equal(seen(t, 1).open, true); assert.equal(turn(b, 1, true), undefined, 'said twice'); assert.equal(turn(b, 1, false), undefined); assert.ok(!('open' in seen(a, 1))); for (const id of [12, 4, 99]) assert.equal(turn(a, id, true), 'elsewhere'); assert.equal(light(a, 2, true), 'elsewhere', 'it opens, it has no switch');
  assert.equal(turn(a, 2, true), undefined, 'the sixth light'); assert.equal(light(a, 9, true), 'full'); assert.equal(turn(a, 3, true), undefined, 'a crate lights nothing'); assert.equal(turn(a, 2, false), undefined); assert.equal(light(a, 9, true), undefined); assert.equal(turn(a, 2, true), 'full'); assert.equal(light(b, 4, false), undefined); assert.equal(turn(b, 2, true), undefined); assert.equal(act(h, a, { type: 'home.open', id: 2, open: false }) ?? act(h, a, { type: 'home.open', id: 2, open: true }), 'too-fast');
  turn(a, 2, true); assert.equal(act(h, a, { type: 'home.away', id: 2 }), undefined); assert.deepEqual(all(h).find((i) => i.id === 2), { id: 2, what: 'cabinet' }); assert.equal(act(h, a, { type: 'home.put', id: 2, x: 3, y: 0, turn: 0 }), undefined); assert.ok(!('open' in seen(b, 2))); assert.equal(act(h, a, { type: 'home.put', id: 3, x: 3, y: 2.5, turn: 2 }), undefined); assert.equal(seen(b, 3).open, true, 'moved, it stays as it is'); assert.ok(sound(row(h))); go(h, v, 'lobby'); assert.equal(turn(v, 1, true), 'elsewhere');
});

test('the Mine Cart Sofa seats two, side by side', () => {
  const h = given(new store.MemoryStore(), { things: { next: 20, all: [{ id: 7, what: 'sofa', x: 3, y: 1, turn: 0 }] } }), a = go(h, ready(h, 'alice'), 'home-1'), b = go(h, ready(h, 'bob'), 'home-1'), sit = (t, place) => { t.post({ type: 'move', x: t.x, y: t.y, facing: 'S', moving: false, seat: seatOf(7, place) }); h.pass(); h.pass(); return a.actors.get(t.self).seat; };
  a.straight(3.6, 2.3); b.straight(1.2, 2.4); b.straight(4.4, 2.3); assert.equal(sit(a, 0), seatOf(7, 0)); assert.equal(sit(b, 0), undefined, 'taken'); assert.equal(sit(b, 1), seatOf(7, 1)); assert.equal(sit(b, 2), undefined, 'there are two');
});

each('tanks: five fish in the Corner Aquarium, the Koi too, one in the small one; in and out and the one for the other, each in one place only; everybody sees them, only their owner which is which', (s) => {
  const KIND = ['carp', 'koi', 'sole', 'eel', 'trout', 'perch', 'bream', 'koi'], fish = KIND.map((what, i) => ({ id: 20 + i, what, mm: 100 + i * 10 })), h = given(s, { things: { next: 40, all: [{ id: 1, what: 'aquarium', x: 3, y: 0, turn: 0 }, { id: 2, what: 'tank', x: 4.5, y: 0, turn: 0 }, ...fish] } }); let a = go(h, ready(h, 'alice'), 'home-1'); const b = go(h, ready(h, 'bob'), 'home-1');
  const fill = (id, f, out) => act(h, a, { type: 'home.fill', id, fish: f, ...(out !== undefined && { out }) }), seen = (t, id) => (t.heard.findLast((m) => m.home?.pieces).home.pieces.find((p) => p.id === id).fish ?? []).map((f) => f.cm * 10), inside = (id) => all(h).filter((i) => i.in === id).map((i) => i.id);
  for (const f of [20, 21, 22, 23, 24]) assert.equal(fill(1, f), undefined, `${f}`); assert.deepEqual(seen(b, 1), [100, 110, 120, 130, 140]); assert.equal(fill(1, 25), 'full'); assert.equal(fill(1, 22), undefined, 'in it already'); assert.deepEqual(inside(1), [20, 21, 22, 23, 24]); assert.deepEqual(of(a, 'things').tanks, fish.slice(0, 5).map(({ id, what, mm }) => ({ id, in: 1, what, cm: mm / 10 }))); assert.ok(!JSON.stringify(b.heard.findLast((m) => m.home?.pieces).home.pieces[0].fish).includes('id')); assert.ok(!b.heard.some((m) => m.type === 'things'));
  assert.equal(fill(1, 25, 22), undefined, 'the one for the other'); assert.deepEqual(inside(1), [20, 21, 23, 24, 25]); assert.equal(fill(1, 25, 22), undefined, 'said twice'); assert.equal(fill(1, null, 23), undefined); assert.equal(fill(1, null, 23), undefined, 'said twice'); assert.deepEqual(inside(1), [20, 21, 24, 25]); assert.equal(fill(2, 20), 'invalid', 'it is in the other one'); assert.equal(fill(2, 27), 'invalid', 'the Koi will not'); assert.equal(fill(1, 27), undefined); assert.equal(fill(1, 1), 'invalid'); assert.equal(fill(1, 27, 27), 'invalid'); assert.equal(fill(2, 22), undefined); assert.equal(fill(2, 26), undefined, 'room for one: it makes way'); assert.deepEqual(inside(2), [26]); assert.equal(fill(2, null), undefined); assert.deepEqual(inside(2), []);
  assert.equal(of(a, 'things').fish, 8); assert.equal(act(h, a, { type: 'things.sell', ids: [20], caps: 15 }), 'invalid', 'not out of a tank'); a = go(h, again(h, s), 'home-1'); assert.deepEqual(seen(a, 1), [100, 110, 140, 150, 170]); assert.equal(act(h, a, { type: 'home.away', id: 1 }), undefined); assert.ok(all(h).every((i) => i.in === undefined)); assert.equal(of(a, 'things').all.length, 9); assert.equal(all(h).length, 10); assert.equal(fill(1, 20), 'invalid', 'it has to stand there'); shut(h);
});

// ---------- keeping and forgetting ----------
test('nothing damaged is taken for somebody\'s room', () => {
  const ok = { n: 1, craft: { have: { planks: 2 }, found: 1, days: 3, day: 5, got: [0, 4, RECIPE], bed: 4 } }; assert.ok(sound(ok)); assert.ok(sound({ n: 1, craft: { bed: 0 } })); assert.ok(sound({ n: 1, craft: { days: 1, day: 5, got: [1] } }));
  for (const bad of [{ craft: {} }, { craft: null }, { craft: { ...ok.craft, have: {} } }, { craft: { ...ok.craft, have: { planks: 0 } } }, { craft: { ...ok.craft, have: { gold: 1 } } }, { craft: { ...ok.craft, have: { planks: 1.5 } } }, { craft: { ...ok.craft, found: 5 } }, { craft: { ...ok.craft, found: 0 } }, { craft: { ...ok.craft, days: 0 } }, { craft: { ...ok.craft, got: [] } }, { craft: { ...ok.craft, got: [1, 1] } }, { craft: { ...ok.craft, got: [4, 1] } }, { craft: { ...ok.craft, got: [10] } }, { craft: { ...ok.craft, bed: -1 } }, { craft: { ...ok.craft, more: 1 } }, { craft: { have: { planks: 1 } } }, { craft: { found: 1 } }, { craft: { days: 1, got: [1] } }]) assert.ok(!sound({ n: 1, ...bad }), JSON.stringify(bad));
  const room = (all) => sound({ n: 1, things: { next: 50, all } }), tank = (id, what) => ({ id, what, x: id, y: 0, turn: 0 }), fish = (n, into) => Array.from({ length: n }, (_, i) => ({ id: 20 + i, what: 'carp', mm: 100, in: into })); assert.ok(room([tank(1, 'aquarium'), ...fish(5, 1)])); assert.ok(!room([tank(1, 'aquarium'), ...fish(6, 1)])); assert.ok(!room([tank(1, 'tank'), ...fish(2, 1)])); assert.ok(!room([tank(1, 'crate'), ...fish(1, 1)])); assert.ok(!room([{ id: 1, what: 'aquarium' }, ...fish(1, 1)]));
  assert.ok(room([{ ...tank(1, 'locker'), open: true }])); assert.ok(room([{ ...tank(1, 'locker'), plate: true }, { id: 2, what: 'crate', plate: true }])); for (const bad of [{ ...tank(1, 'locker'), open: false }, { id: 1, what: 'locker', open: true }, { ...tank(1, 'lamp'), open: true }, { ...tank(1, 'locker'), off: true }, { id: 1, what: 'crate', plate: false }, { id: 1, what: 'crate', plate: 1 }, { id: 1, what: 'bunk', plate: true }, { id: 1, what: 'armchair', plate: true }, { id: 1, what: 'carp', mm: 100, plate: true }]) assert.ok(!room([bad]), JSON.stringify(bad)); void KINDS; void MOST;
});

for (const from of [4, 5]) each(`a world of schema ${from} opens as it was, and one with something found, made, opened or planted in it is not taken for an older one`, (s) => {
  const h = given(s, { ...(from > 4 && { caps: 70 }), things: { next: 8, all: [...first(), { id: 7, what: 'carp', mm: 300 }] } }); h.world.close(); if (s.reopen) h.store = h.store.reopen(); const was = h.store.load(), older = { ...was.world, schema: from, revision: was.world.revision + 1 }; h.store.commit({ after: was.world.revision, world: older, people: [], receipts: [], erase: [] }); h.start();
  assert.ok(h.log.some((e) => e.type === 'upgraded' && e.from === from && e.copy)); const now = h.store.load(); assert.equal(now.world.schema, 6); assert.deepEqual(now.people, was.people, 'not a row is different'); const a = toTub(h, ready(h, 'alice')); assert.equal(lies(a).left, 6); assert.equal(act(h, a, { type: 'bed.plant' }), undefined); h.world.close(); if (s.reopen) h.store = h.store.reopen(); const later = h.store.load(); assert.doesNotThrow(() => store.join(later));
  for (const home of [JSON.parse(later.people[0].data).home, { n: 1, things: { next: 9, all: [{ id: 1, what: 'crate' }] } }, { n: 1, craft: { bed: 3 } }]) assert.throws(() => store.join({ ...later, people: [{ ...later.people[0], data: JSON.stringify({ home }) }], world: { ...later.world, schema: from } }, undefined, from), /Unreadable room/); h.store.drop?.();
});

each('"Forget me": what they found, made and planted, their recipes and days, and the acts are all gone, and whoever comes back starts at the beginning', (s) => {
  const h = given(s, { ...stocked({ bed: TODAY - 1 }), caps: 30 }), a = toBench(h, ready(h, 'alice')); craft(h, a, 'sofa', 'mine', true); craft(h, a, 'aquarium', 'mine-too'); toTub(h, a); act(h, a, { type: 'bed.pick', planted: TODAY - 1 }); act(h, a, { type: 'bed.plant' }); assert.equal(row(h).caps, 130); h.world.send({ type: 'erase', key: 'mock-alice' }); h.pass(); h.pass(); assert.equal(a.last.type, 'gone');
  assert.ok(!JSON.stringify(h.store.load()).match(/alice|sofa|aquarium|planks|"bed"|craft|plate/)); assert.equal(h.store.receipt('p:mock-alice', 'mine'), undefined); const c = ready(h, 'alice'); assert.deepEqual([lies(c).have, lies(c).found, lies(c).all, lies(c).left, lies(c).bed], [{}, 0, 6, 6, undefined]); assert.deepEqual(row(h), { n: 1 }); shut(h);
});

test('only whole messages count', () => {
  const is = (m) => !!read(JSON.stringify(m))?.message, v = { seq: 1, visit: 1 }; for (const m of [{ type: 'find', ...v, day: 5, n: 0 }, { type: 'craft', ...v, what: 'sofa', clean: true, act: 'a' }, { type: 'bed.plant', ...v }, { type: 'bed.pick', ...v, planted: 0 }, { type: 'home.open', ...v, id: 1, open: true }, { type: 'home.fill', ...v, id: 1, fish: null, out: 3 }, { type: 'home.fill', ...v, id: 1, fish: 4 }]) assert.ok(is(m), JSON.stringify(m));
  for (const m of [{ type: 'find', ...v, day: 5 }, { type: 'find', ...v, day: 5, n: -1 }, { type: 'find', ...v, day: 1.5, n: 0 }, { type: 'find', seq: 1, day: 5, n: 0 }, { type: 'find', ...v, day: 5, n: 0, x: 1 }, { type: 'craft', ...v, what: 'sofa', clean: true }, { type: 'craft', ...v, what: 'sofa', act: 'a' }, { type: 'craft', ...v, what: 'sofa', clean: 1, act: 'a' }, { type: 'craft', ...v, what: 'armchair', clean: true, act: 'a' }, { type: 'craft', ...v, what: 'sofa', clean: true, act: 'a', caps: 1 }, { type: 'plate', ...v, id: 7 }, { type: 'bed.plant', ...v, day: 3 }, { type: 'bed.pick', ...v }, { type: 'home.open', ...v, id: 1, open: 1 }, { type: 'home.fill', ...v, id: 1, fish: 4, out: null }]) assert.ok(!is(m), JSON.stringify(m));
});
