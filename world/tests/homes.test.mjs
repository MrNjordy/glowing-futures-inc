// Everybody's own room and their things: where furniture may stand, two that change places, the inventory, the tank, the doors in the
// Residential Wing, and that a thing is always in one place only, whatever happens to the line, the tab or the storage. No browser.
import assert from 'node:assert/strict';
import test from 'node:test';
import { chance, load, presence, store } from './harness-more.mjs';
import { Hall } from './lines.mjs';
import { each } from './story.mjs';

const { PIECES, IDS, MOST, piece, placesOn, seatOf, boxOf, solidOf, sizeOf, trouble, exchange, reach, inRoom } = load('bunker/src/homes/pieces.js');
const { DOORS, FLOOR, before, doorOf, home: homeId, parse, wing } = load('bunker/src/homes/plan.js'), { Homes, home: sound, movedIn, proper } = load('world/core/homes.js');
const { KINDS } = load('bunker/src/fishing/catches.js'), { SIZE } = load('bunker/src/fishing/numbers.js'), { split } = store;
const FIRST = IDS.filter((what) => piece(what).first), STANDS = IDS.filter((what) => !piece(what).wall);
const first = () => FIRST.map((what, k) => { const [x, y, turn] = piece(what).first; return { id: k + 1, what, x, y, turn }; }), id = (what) => IDS.indexOf(what) + 1;

// ---------- where furniture may stand ----------
test('the first room: all six fit, the door is clear, one can walk everywhere that matters and sit and lie down', () => {
  const all = first(); for (const s of all) assert.equal(trouble(s, all.filter((o) => o !== s), [before.out]), undefined, s.what);
  const way = reach(all.flatMap((s) => solidOf(s) ? [solidOf(s)] : [])); assert.ok(way.floor > 10, `${way.floor}`); assert.ok(way.has(before.out));
  assert.equal(FIRST.length, 6); assert.equal(Object.keys(PIECES).length, 19); for (const what of IDS) { const p = piece(what); assert.ok(p.name && Number.isInteger(p.size[0] * 2) && p.size[0] > 0 && Number.isInteger(p.size[1] * 2) && (p.wall ? p.size[1] === 0 : p.size[1] > 0), what); assert.ok(placesOn(what).length < 8); for (const { at } of placesOn(what)) assert.ok(at[0] >= 0 && at[0] <= p.size[0] && at[1] >= 0 && at[1] <= p.size[1]); }
});

test('why a piece can\'t stand somewhere: the wall, another piece, the door, somebody there, or nobody could get out', () => {
  const at = (what, x, y, turn = 0) => ({ what, x, y, turn }), chair = (x, y) => at('chair', x, y);
  for (const [x, y] of [[-0.5, 0], [6, 0], [0, 5], [5.75, 1], [1.1, 1], [NaN, 1], [Infinity, 1]]) assert.equal(trouble(chair(x, y), []), 'wall', `${x} ${y}`); assert.equal(trouble(at('bunk', 4.5, 1), []), 'wall'); assert.equal(trouble(at('bunk', 4.5, 1, 1), []), undefined);
  assert.equal(trouble(chair(3, 1), [at('shelf', 2.5, 1)]), 'piece'); assert.equal(trouble(chair(3.5, 1), [at('shelf', 2.5, 1)]), undefined, 'side by side');
  assert.equal(trouble(chair(3, 3), [at('rug', 2, 2)]), undefined, 'on the rug'); assert.equal(trouble(at('rug', 2, 2), [chair(3, 3)]), undefined, 'or the rug under it'); assert.equal(trouble(at('rug', 2, 2), [at('rug', 3, 3)]), 'piece');
  for (const [x, y] of [[0, 1], [0.5, 1.5], [0.5, 1]]) assert.equal(trouble(chair(x, y), []), 'door'); assert.equal(trouble(at('rug', 0, 0), []), undefined, 'a rug blocks nothing');
  assert.equal(trouble(chair(3, 3), [], [{ x: 3.2, y: 3.2 }]), 'somebody'); assert.equal(trouble(at('rug', 2, 2), [], [{ x: 3.2, y: 3.2 }]), undefined);
  // Somebody in a corner, and the last piece that would shut them in; a wall of beds right across.
  const corner = [at('shelf', 5, 1), at('chair', 4.5, 0.5)]; assert.equal(trouble(at('chair', 4.5, 0), corner, [{ x: 5.4, y: 0.4 }]), 'shut'); assert.equal(trouble(at('chair', 4.5, 0), corner, [before.out]), undefined, 'nobody in it');
  assert.equal(trouble(at('chair', 1, 2.5), [at('bunk', 1, 0, 1), at('chair', 1, 2), at('chair', 0.5, 2.5), at('shelf', 0, 2.5, 1)], []), 'shut', 'nobody could come in');
});

test('whatever is put anywhere, whoever is in the room can always get out, and nothing stands in the way of the door', () => {
  const rnd = chance(7), pick = (l) => l[Math.floor(rnd() * l.length)], half = (n) => Math.floor(rnd() * (n * 2 + 1)) / 2; let put = 0, not = 0, swaps = 0, refused = 0;
  for (let round = 0; round < 60; round++) {
    let all = []; const people = [before.out, ...(round % 2 ? [{ x: 3 + rnd() * 2, y: 1 + rnd() * 3 }] : [])];
    for (let k = 0; k < 30; k++) { const s = { id: k, what: pick(STANDS), x: half(FLOOR.single.w), y: half(FLOOR.single.h), turn: pick([0, 1, 2, 3]) }; if (trouble(s, all, people)) not++; else { all.push(s); put++; } }
    const free = () => { const solids = all.flatMap((s) => solidOf(s) ? [solidOf(s)] : []), way = reach(solids); assert.ok(way.floor >= 2); for (const p of people) assert.ok(way.has(p)); for (const [i, a] of all.entries()) for (const b of all.slice(i + 1)) if (!piece(a.what).flat === !piece(b.what).flat) { const [p, q] = [boxOf(a), boxOf(b)]; assert.ok(!(p[0] < q[2] && q[0] < p[2] && p[1] < q[3] && q[1] < p[3])); } };
    free();
    for (let k = 0; k < 40 && all.length > 1; k++) {
      const a = pick(all), b = pick(all.filter((o) => o !== a)), rest = all.filter((o) => o !== a && o !== b), got = exchange(a, b, rest, people); if (!got) { refused++; continue; } swaps++;
      const [p, q] = got; assert.deepEqual([p.id, q.id], [a.id, b.id]); assert.equal(trouble(p, [...rest, q], people), undefined); assert.equal(trouble(q, [...rest, p], people), undefined);
      // Each where the other stood: the middle no more than half a tile off.
      const mid = (s) => { const [x0, y0, x1, y1] = boxOf(s); return [(x0 + x1) / 2, (y0 + y1) / 2]; }; for (const [now, was] of [[p, b], [q, a]]) for (const i of [0, 1]) assert.ok(Math.abs(mid(now)[i] - mid(was)[i]) <= 0.5); all = [...rest, p, q]; free();
    }
  }
  assert.ok(put > 200 && not > 200 && swaps > 100 && refused > 100, `${put} ${not} ${swaps} ${refused}`);
});

test('two that change places: exactly, if they are the same size; turned the other\'s way if that is how they fit; never a rug with what stands on the floor', () => {
  const all = first(), by = (what) => all.find((s) => s.what === what), rest = (...w) => all.filter((s) => !w.includes(s.what)), swap = (a, b) => exchange(by(a), by(b), rest(a, b));
  const spot = ({ x, y, turn }) => [x, y, turn]; assert.deepEqual(swap('chair', 'lamp').map(spot), [spot(by('lamp')), spot(by('chair'))]); assert.deepEqual(swap('lamp', 'chair').map(spot), [spot(by('chair')), spot(by('lamp'))]); assert.deepEqual(swap('shelf', 'tank').map(spot), [spot(by('tank')), spot(by('shelf'))]);
  assert.equal(swap('rug', 'chair'), undefined); assert.equal(swap('bunk', 'rug'), undefined); assert.equal(swap('bunk', 'lamp'), undefined, 'the bed doesn\'t fit in the corner by the door');
  const chair = { ...by('chair'), x: 4, y: 4 }, tank = { ...by('tank'), x: 1.5, y: 0 }; const got = exchange(chair, tank, []); assert.ok(got); assert.deepEqual(sizeOf('tank', got[1].turn), [1, 0.5]);
  // A shelf along one wall and a tank along the other: each takes the other's way round.
  const shelf = { id: 1, what: 'shelf', x: 3, y: 0, turn: 0 }, side = { id: 2, what: 'tank', x: 0, y: 3, turn: 1 }; const tight = [{ id: 3, what: 'chair', x: 4, y: 0, turn: 0 }, { id: 4, what: 'chair', x: 2.5, y: 0, turn: 0 }, { id: 5, what: 'chair', x: 3, y: 0.5, turn: 0 }, { id: 6, what: 'chair', x: 3.5, y: 0.5, turn: 0 }];
  assert.deepEqual(exchange(shelf, side, tight).map(spot), [[0, 3, 1], [3, 0, 0]]);
  assert.equal(exchange(by('chair'), by('lamp'), rest('chair', 'lamp'), [{ x: 0.3, y: 0.3 }]), undefined, 'somebody stands there');
});

// ---------- what is kept ----------
test('a room as it is stored: nothing damaged is taken for one', () => {
  const things = { next: 9, all: [{ id: 1, what: 'tank', x: 3, y: 0, turn: 0 }, { id: 2, what: 'carp', mm: 200, in: 1 }, { id: 3, what: 'lamp', off: true }, { id: 8, what: 'koi', mm: 900 }] }, h = { n: 3, name: 'Alice', things };
  assert.ok(sound(h)); assert.ok(sound({ n: 1 })); const bad = (f) => { const c = structuredClone(h); f(c); assert.ok(!sound(c), f.toString()); };
  for (const v of [null, [], {}, { n: 0 }, { n: 1.5 }, { n: '1' }, { n: 1, x: 1 }, { n: 1, caps: 0 }, { n: 1, caps: -5 }, { n: 1, caps: 1.5 }, { n: 1, caps: '9' }, { n: 1, as: 'single' }, { n: 1, as: 'palace' }]) assert.ok(!sound(v), JSON.stringify(v));
  for (const f of [(c) => { c.name = ''; }, (c) => { c.name = ' x'; }, (c) => { c.name = 'x'.repeat(31); }, (c) => { c.name = 'a\u202eb'; }, (c) => { c.things.next = 8; }, (c) => { c.things.all[1].id = 1; }, (c) => { c.things.all[1].in = 3; }, (c) => { c.things.all[1].in = 7; }, (c) => { c.things.all[3].in = 1; }, (c) => { delete c.things.all[0].x; }, (c) => { c.things.all[0].x = 0.3; }, (c) => { c.things.all[0].x = -1; },
    (c) => { c.things.all[0].turn = 4; }, (c) => { c.things.all[0].off = true; }, (c) => { c.things.all[2].off = false; }, (c) => { c.things.all[1].mm = 0; }, (c) => { c.things.all[1].mm = 1.5; }, (c) => { c.things.all[1].x = 1; }, (c) => { c.things.all[0].what = 'sofa'; }, (c) => { c.things.all[0].what = 'toString'; }, (c) => { c.things.more = 1; }, (c) => { c.things.all = {}; }]) bad(f);
  for (const v of ['Alice', 'Zoë 2', '李']) assert.ok(proper(v)); for (const v of ['', ' a', 'a ', 'a\nb', 'a\u2028', 5, undefined, 'x'.repeat(31)]) assert.ok(!proper(v));
});

test('what somebody had caught before there were things: every fish once, the biggest at its real size, the others as big as usual, also past the limit', () => {
  assert.deepEqual(movedIn(4), { n: 4 }); const h = movedIn(2, { carp: [3, 412], sole: [130, 300], koi: [2, 100] }); assert.ok(sound(h)); const of = (k) => h.things.all.filter((i) => i.what === k).map((i) => i.mm);
  assert.deepEqual(of('carp'), [412, Math.min(412, Math.round(SIZE.carp.usual * 10)), Math.min(412, Math.round(SIZE.carp.usual * 10))]); assert.equal(of('sole').length, 130); assert.deepEqual(of('koi'), [100, 100], 'none is bigger than the biggest'); assert.equal(h.things.all.length, 6 + 135); assert.equal(new Set(h.things.all.map((i) => i.id)).size, 141);
  assert.throws(() => movedIn(1, { carp: [20_000, 100] })); for (const k of KINDS) assert.ok(sound(movedIn(1, { [k]: [2, 500] })), k);
  const all = new Homes([['p:a', h]]); assert.equal(all.fish('p:a'), 135); assert.equal(all.caught('p:a', 'carp', 100), undefined, 'past the limit nothing is added, and nothing is taken'); assert.equal(all.fish('p:a'), 135);
  const has = new Homes([['p:a', { n: 1 }]]); for (let i = 0; i < MOST.fish; i++) assert.ok(has.caught('p:a', 'carp', 100 + i)); assert.equal(has.caught('p:a', 'carp', 1), undefined); assert.equal(has.free('p:a', 7), undefined); assert.ok(has.caught('p:a', 'carp', 5)); assert.equal(has.free('p:a', 7), undefined, 'gone already: nothing more goes'); assert.equal(has.fish('p:a'), MOST.fish);
});

test('limits: forty pieces in a room and six lit lamps; a seventh is put down switched off', () => {
  const all = [...Array(8)].map((_, i) => ({ id: i + 1, what: 'lamp' })), h = new Homes([['p:a', { n: 1, things: { next: 9, all } }]]); for (let i = 0; i < 8; i++) assert.equal(h.put('p:a', [{ id: i + 1, x: 2 + (i % 4), y: i < 4 ? 0 : 4, turn: 0 }], []), undefined);
  assert.equal(h.view(1).pieces.filter((p) => !p.off).length, MOST.lit); assert.equal(h.light(1, 8, true), 'full'); assert.equal(h.light(1, 1, false), undefined); assert.equal(h.light(1, 8, true), undefined); assert.equal(h.light(1, 8, true), undefined, 'said twice');
  const many = { next: 99, all: [...Array(41)].map((_, i) => ({ id: i + 1, what: 'rug' })) }, r = new Homes([['p:a', { n: 1, things: many }]]); let up = 0; for (const i of many.all) if (up < 6) { if (!r.put('p:a', [{ id: i.id, x: (up % 3) * 2, y: up < 3 ? 0 : 2, turn: 0 }], [])) up++; } assert.equal(up, 6);
  const crowd = new Homes([['p:a', { n: 1, things: { next: 99, all: [...Array(41)].map((_, i) => ({ id: i + 1, what: 'chair', ...(i < 40 && { x: (i % 10) / 2 + 1, y: Math.floor(i / 10) / 2 + 2, turn: 0 }) })) } }]]); assert.equal(crowd.put('p:a', [{ id: 41, x: 3, y: 0, turn: 0 }], []), 'full');
});

// ---------- in the world ----------
const hall = (s = new store.MemoryStore(), o = {}) => new Hall(s, { world: { chance: chance(5), ...o } }), ready = (h, as) => { const t = h.tab(as).in(); t.raw({ type: 'ready' }); h.run(2500); return t; };
const go = (h, t, to, by) => { h.run(2100); t.post({ type: 'travel', to, ...(by && { by }) }); h.pass(); h.pass(); assert.equal(t.room, to, JSON.stringify(t.answer(t.seq))); t.x = t.pose.x; t.y = t.pose.y; return t; };
const at = (h, as, n) => go(h, ready(h, as), homeId(n)), of = (t, type) => t.heard.findLast((m) => m.type === type), view = (t) => { const m = t.heard.findLast((x) => x.type === 'home' || (x.type === 'placed' && x.home)); return m.home; };
const standing = (t, what) => { const p = view(t).pieces.find((x) => x.what === what); return p && [p.x, p.y, p.turn]; }, ANYWHERE = ['things', 'things.free', 'home.name', 'homes'], say = (t, m) => (ANYWHERE.includes(m.type) ? t.raw({ seq: ++t.seq, ...m }) : t.post(m)), act = (h, t, m) => { say(t, m); h.pass(); const a = t.answer(t.seq); return a?.type === 'refused' ? a.why : undefined; };
const inventory = (h, t) => { say(t, { type: 'things' }); h.pass(); return of(t, 'things'); }, row = (h, as) => JSON.parse(h.store.load().people.find((p) => p.key === 'p:mock-' + as)?.data ?? '{}');
/** Every thing somebody has is somewhere, and in one place: no number twice, the inventory and the room together are all of it. */
const whole = (h, t, as, many) => { const { home } = h.world.recall('mock-' + as, true), all = home.things?.all ?? first(); assert.ok(sound(home)); assert.equal(all.length, many, 'nothing lost, nothing doubled'); const loose = inventory(h, t).all, room = h.world.recall('mock-' + as, true).home.things?.all.filter((i) => i.x !== undefined || i.in !== undefined).length ?? 6; assert.equal(loose.length + room, many); };

test('coming in for the first time: a door in the wing, the broom cupboard, six pieces; a visitor has neither, and may look at everything', () => {
  const h = hall(), a = ready(h, 'alice'), b = ready(h, 'bob'), v = ready(h); assert.deepEqual([a, b, v].map((t) => of(t, 'welcome').home), [1, 2, undefined]); assert.deepEqual(row(h, 'alice'), { home: { n: 1 } });
  go(h, a, 'home-1'); assert.equal(of(a, 'placed').mine, true); assert.deepEqual(view(a), { n: 1, pieces: first() }); go(h, b, 'home-1'); assert.equal(of(b, 'placed').mine, undefined); assert.deepEqual(view(b), view(a)); go(h, v, 'home-2'); assert.equal(view(v).n, 2, 'open, and the owner is out'); for (const t of [a, b, v]) t.matches();
  assert.equal(act(h, v, { type: 'things' }), 'closed'); assert.equal(act(h, v, { type: 'home.name', on: true }), 'closed'); h.run(2100); for (const to of ['home-3', 'wing-2', 'home-999999', 'residential', 'east']) { h.run(300); assert.equal(act(h, v, { type: 'travel', to }), 'closed', to); }
  for (const to of ['home-0', 'home-01', 'wing--1', 'home-1000000', 'home-']) { const x = h.tab().in(); x.post({ type: 'travel', to }); h.pass(); assert.equal(x.closed, 4000, to); }
  go(h, v, 'wing-1'); assert.deepEqual(of(v, 'placed').wing, { k: 1, more: false, doors: [{ n: 1 }, { n: 2 }] }); assert.deepEqual(row(h, 'alice'), { home: { n: 1 } }, 'looking changes nothing');
});

test('on foot: from the Lobby\'s east door into the wing, in front of a door, in, and out again on the same doorstep', () => {
  const h = hall(), a = ready(h, 'alice'), b = ready(h, 'bob'); a.walk(18.6, 7.8); a.walk(19.7, 6); a.post({ type: 'door', to: 'wing-1', after: a.seq }); h.pass(); h.pass(); assert.equal(a.room, 'wing-1'); a.x = a.pose.x; a.y = a.pose.y; h.run(600);
  assert.equal(act(h, a, { type: 'travel', to: 'home-2', by: 'door' }), 'too-far'); a.walk(...Object.values(before.door(2))); h.run(600); assert.equal(act(h, a, { type: 'travel', to: 'home-2', by: 'door' }), undefined); h.pass(); assert.equal(a.room, 'home-2'); assert.deepEqual([a.pose.x, a.pose.y], Object.values(before.out));
  a.x = a.pose.x; a.y = a.pose.y; h.run(600); a.walk(2.2, 2.2); assert.equal(act(h, a, { type: 'travel', to: 'wing-1', by: 'door' }), 'too-far'); a.walk(...Object.values(before.out)); assert.equal(act(h, a, { type: 'travel', to: 'home-1', by: 'door' }), 'closed', 'not through the wall'); assert.equal(act(h, a, { type: 'travel', to: 'wing-1', by: 'door' }), undefined); h.pass(); assert.deepEqual([a.pose.x, a.pose.y], Object.values(before.door(2)));
  a.x = a.pose.x; a.y = a.pose.y; h.run(600); a.walk(0.4, 1.5); a.post({ type: 'door', to: 'lobby', after: a.seq }); h.pass(); assert.equal(a.room, 'lobby'); void b;
});

test('wherever the page lets somebody use a door, the world lets them through: all round the spot in front of it, not only by the wall', () => {
  const h = hall(), a = ready(h, 'alice'); go(h, a, 'home-1'); const walk = ({ x, y }, r, deg) => { a.x = a.pose.x; a.y = a.pose.y; h.run(600); a.walk(x + r * Math.cos(deg * Math.PI / 180), y + r * Math.sin(deg * Math.PI / 180)); };
  // (0.7 and 0.85 tiles: `reach` in bunker/src/homes/room.ts and wing.ts.)
  for (const deg of [0, 25, 45, 70, -25, -45]) {
    walk(before.out, 0.69, deg); assert.equal(act(h, a, { type: 'travel', to: 'wing-1', by: 'door' }), undefined, `out, from ${deg}`); h.pass(); assert.equal(a.room, 'wing-1');
    walk(before.door(1), 0.84, 90 + deg); assert.equal(act(h, a, { type: 'travel', to: 'home-1', by: 'door' }), undefined, `in, from ${90 + deg}`); h.pass(); assert.equal(a.room, 'home-1');
  }
});

test('arranging one\'s own room: everybody there sees it at once, nobody else may, and it is stored before it is told', () => {
  const h = hall(), a = at(h, 'alice', 1), b = at(h, 'bob', 1), c = at(h, undefined, 1); a.walk(3.4, 4.4); b.walk(1.6, 4.4); c.walk(2.4, 1.2); h.run(300);
  assert.equal(act(h, a, { type: 'home.put', id: id('chair'), x: 3, y: 1.5, turn: 2 }), undefined); for (const t of [a, b, c]) assert.deepEqual(standing(t, 'chair'), [3, 1.5, 2]); assert.deepEqual(row(h, 'alice').home.things.all.find((i) => i.what === 'chair'), { id: id('chair'), what: 'chair', x: 3, y: 1.5, turn: 2 });
  for (const t of [b, c]) for (const m of [{ type: 'home.put', id: id('chair'), x: 4, y: 1, turn: 0 }, { type: 'home.away', id: id('chair') }, { type: 'home.fill', id: id('tank'), fish: null }]) assert.equal(act(h, t, m), 'elsewhere'); assert.deepEqual(standing(a, 'chair'), [3, 1.5, 2]);
  const put = (x, y, turn = 0) => act(h, a, { type: 'home.put', id: id('chair'), x, y, turn }); assert.equal(put(0.5, 1.5), 'out-of-bounds', 'the door'); assert.equal(put(1.5, 4), 'busy', 'Bob stands there'); assert.equal(put(3, 0), 'out-of-bounds', 'the shelf'); assert.equal(put(3.3, 1), 'out-of-bounds'); assert.deepEqual(standing(b, 'chair'), [3, 1.5, 2]);
  assert.equal(act(h, a, { type: 'home.away', id: id('chair') }), undefined); assert.equal(standing(b, 'chair'), undefined); assert.deepEqual(of(a, 'things').all, [{ id: id('chair'), what: 'chair' }]); assert.ok(!b.heard.some((m) => m.type === 'things'), 'nobody else hears what is put away'); assert.equal(act(h, a, { type: 'home.away', id: id('chair') }), undefined, 'said twice'); assert.equal(put(4.5, 1.5, 1), undefined); whole(h, a, 'alice', 6);
  for (const m of [{ type: 'home.put', id: 99, x: 1, y: 1, turn: 0 }, { type: 'home.away', id: 99 }, { type: 'home.fill', id: id('chair'), fish: null }, { type: 'home.fill', id: id('tank'), fish: 1 }]) assert.equal(act(h, a, m), 'invalid', JSON.stringify(m)); a.raw({ type: 'home.away', seq: ++a.seq, visit: a.visit - 1, id: 1 }); h.pass(); assert.equal(a.answer(a.seq).why, 'elsewhere');
  // What stands there is in everybody's way from that moment on.
  h.run(500); b.move(b.x, b.y); h.pass(); assert.equal(act(h, a, { type: 'home.put', id: id('chair'), x: 2.5, y: 4, turn: 0 }), undefined); b.move(2.75, 4.25); h.pass(); assert.equal(b.answer(b.seq).why, 'out-of-bounds');
});

test('two change places in one move: both or neither, once, and everybody sees one picture of it, never half', () => {
  const h = hall(), a = at(h, 'alice', 1), b = at(h, 'bob', 1); a.walk(3.4, 4.4); b.walk(1.6, 4.4); h.run(300); const spot = (what) => { const [x, y, turn] = standing(a, what); return { id: id(what), x, y, turn }; }, was = [spot('chair'), spot('lamp')];
  const [p, q] = exchange({ what: 'chair', ...was[0] }, { what: 'lamp', ...was[1] }, first().filter((s) => !['chair', 'lamp'].includes(s.what))), m = { type: 'home.put', id: p.id, x: p.x, y: p.y, turn: p.turn, and: { id: q.id, x: q.x, y: q.y, turn: q.turn } }, from = b.heard.length, revision = h.store.load().world.revision;
  assert.equal(act(h, a, m), undefined); assert.deepEqual([standing(b, 'chair'), standing(b, 'lamp')], [[0, 0, 0], [4.5, 1.5, 0]]); assert.equal(b.heard.slice(from).filter((x) => x.type === 'home').length, 1); assert.equal(h.store.load().world.revision, revision + 1, 'one write'); assert.equal(act(h, a, m), undefined, 'said twice: as it was'); assert.deepEqual(standing(b, 'chair'), [0, 0, 0]); whole(h, a, 'alice', 6);
  // One alone can't go where the other still is. If either doesn't fit, neither moves.
  assert.equal(act(h, a, { ...m, ...was[0], and: undefined }), 'out-of-bounds'); const both = () => [standing(a, 'bunk'), standing(a, 'lamp')], before_ = both(); assert.equal(act(h, a, { type: 'home.put', id: id('bunk'), x: 4.5, y: 1.5, turn: 1, and: { id: id('lamp'), x: 0.5, y: 1, turn: 0 } }), 'out-of-bounds'); assert.deepEqual(both(), before_);
  assert.equal(act(h, a, { type: 'home.put', id: 1, x: 0, y: 2.5, turn: 1, and: { id: 1, x: 0, y: 3, turn: 1 } }), 'invalid', 'with itself'); act(h, a, { type: 'home.away', id: id('chair') }); assert.equal(act(h, a, { type: 'home.put', id: id('chair'), x: 4.5, y: 1.5, turn: 0, and: { id: id('lamp'), x: 0, y: 0, turn: 0 } }), 'invalid', 'only two that stand');
  // The furniture of a message that isn't whole is no message at all.
  for (const and of [{}, { id: 1 }, { id: 1, x: 0, y: 0, turn: 5 }, { id: 1, x: 0, y: 0, turn: 0, more: 1 }, [], null, 3]) { const h2 = hall(), t = at(h2, 'alice', 1); t.post({ ...m, and }); h2.pass(); assert.equal(t.closed, 4000, JSON.stringify(and)); }
});

test('sitting and lying in somebody\'s room: one to a place, by the piece\'s own number; whoever sits on something that is moved is on their feet', () => {
  const h = hall(), a = at(h, 'alice', 1), b = at(h, 'bob', 1), sit = (t, what, place = 0) => { t.post({ type: 'move', x: t.x, y: t.y, facing: 'S', moving: false, seat: seatOf(id(what), place) }); h.pass(); h.pass(); return t.actors.get(t.self).seat; };
  a.walk(4.2, 1.9); b.walk(1.4, 3.5); assert.equal(sit(a, 'chair'), seatOf(id('chair'), 0)); assert.equal(sit(b, 'chair'), undefined, 'too far, and taken'); assert.equal(sit(b, 'bunk'), seatOf(id('bunk'), 0)); assert.equal(sit(b, 'bunk', 1), undefined, 'one place in it'); assert.equal(sit(b, 'shelf'), undefined); sit(b, 'bunk'); a.matches(); b.matches(); assert.equal(a.actors.get(b.self).seat, seatOf(id('bunk'), 0));
  assert.equal(act(h, a, { type: 'home.put', id: id('bunk'), x: 0, y: 3, turn: 1 }), undefined); h.pass(); assert.equal(a.actors.get(b.self).seat, undefined); assert.equal(sit(b, 'bunk'), seatOf(id('bunk'), 0)); assert.equal(act(h, a, { type: 'home.away', id: id('bunk') }), undefined); h.pass(); assert.equal(b.actors.get(b.self).seat, undefined); for (const s of [0, 7, 8 * 99, -1]) { b.post({ type: 'move', x: b.x, y: b.y, facing: 'S', moving: false, seat: s }); h.pass(); assert.equal(b.actors.get(b.self)?.seat, undefined); if (b.closed) break; }
});

test('a lamp is switched by anybody who is there, and everybody sees it', () => {
  const h = hall(), a = at(h, 'alice', 1), v = at(h, undefined, 1), lit = (t) => !view(t).pieces.find((p) => p.what === 'lamp').off; assert.ok(lit(a)); assert.equal(act(h, v, { type: 'home.lamp', id: id('lamp'), on: false }), undefined); assert.ok(!lit(a) && !lit(v)); assert.equal(act(h, v, { type: 'home.lamp', id: id('lamp'), on: true }), 'too-fast'); h.run(600);
  assert.equal(act(h, a, { type: 'home.lamp', id: id('lamp'), on: true }), undefined); assert.ok(lit(v)); h.run(600); assert.equal(act(h, a, { type: 'home.lamp', id: id('chair'), on: true }), 'elsewhere'); assert.equal(act(h, a, { type: 'home.lamp', id: id('lamp'), on: false }), undefined); assert.equal(row(h, 'alice').home.things.all.find((i) => i.what === 'lamp').off, true); go(h, a, 'wing-1'); assert.equal(act(h, a, { type: 'home.lamp', id: id('lamp'), on: true }), 'elsewhere');
});

/** Somebody with these fish, as things. */
const stocked = (s, fish) => { const h = hall(s), a = ready(h, 'alice'); a.raw({ type: 'leave' }); h.run(300); h.world.close(); if (s.reopen) h.store = h.store.reopen(); const { world, people } = h.store.load(), data = { ...JSON.parse(people[0].data) }, home = movedIn(1, {}); home.things = { next: 7 + fish.length, all: [...first(), ...fish.map(([what, mm], i) => ({ id: 7 + i, what, mm }))] }; h.store.commit({ after: world.revision, world: { ...world, revision: world.revision + 1 }, people: [{ ...people[0], revision: world.revision + 1, data: JSON.stringify({ ...data, home }) }], receipts: [], erase: [] }); h.start(); return h; };

each('the tank: a fish out of the inventory and back, one at a time, in one place only; the Koi will not; put away, its fish is in the inventory', (s) => {
  const h = stocked(s, [['carp', 300], ['sprat', 80], ['koi', 700]].concat([['sole', 280]])), fish = JSON.parse(h.store.load().people[0].data).home.things.all.filter((i) => i.mm), n = 6 + fish.length, koi = fish.find((i) => i.what === 'koi'), [x, y] = fish.filter((i) => i !== koi), a = at(h, 'alice', 1), b = at(h, 'bob', 1), tank = id('tank');
  const shows = (t) => view(t).pieces.find((p) => p.what === 'tank')?.fish, fill = (f) => act(h, a, { type: 'home.fill', id: tank, fish: f }); assert.equal(fill(x.id), undefined); for (const t of [a, b]) assert.deepEqual(shows(t), [{ kind: x.what, cm: x.mm / 10 }]); assert.ok(!of(a, 'things').all.some((i) => i.id === x.id)); assert.equal(of(a, 'things').fish, fish.length); whole(h, a, 'alice', n);
  assert.equal(act(h, a, { type: 'things.free', id: x.id }), 'invalid', 'not out of the tank'); assert.equal(fill(y.id), undefined); assert.deepEqual(shows(b), [{ kind: y.what, cm: y.mm / 10 }]); assert.ok(of(a, 'things').all.some((i) => i.id === x.id), 'the first one is back'); if (koi) assert.equal(fill(koi.id), 'invalid', 'the Koi insists on another'); assert.deepEqual(shows(b)[0].kind, y.what); assert.equal(fill(1), 'invalid'); assert.equal(fill(null), undefined); assert.equal(shows(b), undefined); assert.equal(fill(null), undefined); fill(y.id);
  assert.equal(act(h, a, { type: 'home.away', id: tank }), undefined); assert.equal(shows(b), undefined); whole(h, a, 'alice', n); assert.equal(fill(y.id), 'invalid', 'it has to stand'); h.world.close(); if (s.reopen) h.store = h.store.reopen(); h.start(); assert.equal(h.world.recall('mock-alice', true).home.things.all.length, n); h.world.close(); h.store.drop?.();
});

test('"Let it go": gone for good, from the inventory only; and the handbook doesn\'t change', () => {
  const h = stocked(new store.MemoryStore(), [['carp', 300], ['sole', 280]]), a = ready(h, 'alice'); assert.equal(inventory(h, a).fish, 2); assert.equal(act(h, a, { type: 'things.free', id: 7 }), undefined); assert.equal(act(h, a, { type: 'things.free', id: 7 }), undefined, 'said twice: the other one stays'); assert.equal(inventory(h, a).fish, 1); assert.deepEqual(row(h, 'alice').home.things.all.filter((i) => i.mm).map((i) => i.id), [8]);
  for (const bad of [1, 9, 99]) assert.equal(act(h, a, { type: 'things.free', id: bad }), 'invalid', `${bad}`); assert.equal(row(h, 'alice').fish, undefined);
});

each('from the pool: every fish landed is a thing, stored with the book in one write; a full inventory lets it go again, and the book still counts', (s) => {
  const { soonest } = load('bunker/src/fishing/catches.js'), h = stocked(s, Array.from({ length: MOST.fish - 2 }, (_, i) => ['carp', 100 + i])), a = go(h, ready(h, 'alice'), 'reactor'); a.walk(7.3, 11.05); h.pass(); a.post({ type: 'fish.rod', on: true }); h.pass(); let kept = 0, back = 0, cards = [];
  const hear = (m) => { const n = a.heard.length; a.post(m); h.pass(); return a.heard.slice(n).find((x) => x.type.startsWith('fish.') || x.type === 'refused'); };
  for (let cast = 1; cast <= 4; cast++) { const line = hear({ type: 'fish.cast', cast }); h.run(line.wait * 1000); hear({ type: 'fish.strike', cast }); h.run(soonest(line) * 1000); const card = hear({ type: 'fish.land', cast }); assert.equal(card.type, 'fish.card'); cards.push(card); card.put === 'kept' ? kept++ : back++; assert.deepEqual(hear({ type: 'fish.land', cast }), card, 'said twice: one fish');
    const r = row(h, 'alice'); assert.equal(r.home.things.all.filter((i) => i.mm).length, MOST.fish - 2 + kept); assert.equal(Object.values(r.fish).reduce((n, [m]) => n + m, 0), cast, 'the book counts them all'); }
  assert.deepEqual(cards.map((c) => c.put), ['kept', 'kept', 'back', 'back']); assert.deepEqual(row(h, 'alice').home.things.all.slice(-2).map((i) => [i.what, i.mm]), cards.slice(0, 2).map((c) => [c.kind, Math.round(c.cm * 10)])); assert.equal(inventory(h, a).fish, MOST.fish); h.world.close(); h.store.drop?.();
});

test('two tabs, and a line that drops in the middle: whatever is said twice is done once', () => {
  const h = stocked(new store.MemoryStore(), [['carp', 300], ['sole', 280]]), a = at(h, 'alice', 1), put = { type: 'home.put', id: id('chair'), x: 3, y: 1.5, turn: 0 }; a.post(put); a.drop(); h.pass(); const again = h.tab('alice').resume(a.secret); h.pass(); h.pass(); assert.equal(again.room, 'home-1'); assert.deepEqual(standing(again, 'chair'), [3, 1.5, 0]); assert.equal(act(h, again, put), undefined); assert.equal(act(h, again, { type: 'home.fill', id: id('tank'), fish: 7 }), undefined);
  // A second tab takes over; the first one's words from before go nowhere.
  const other = h.tab('alice').hello(); h.pass(); assert.equal(other.last.type, 'taken'); other.takeover(); h.pass(); h.pass(); assert.equal(again.closed, 4001); assert.equal(act(h, other, { type: 'home.fill', id: id('tank'), fish: 7 }), undefined); assert.equal(act(h, other, { type: 'things.free', id: 7 }), 'invalid'); whole(h, other, 'alice', 8);
});

each('the write fails, before or after it landed: what is stored is what there is, and never half of a swap', (s, kind) => {
  if (!s.fuse) return; for (const when of ['before', 'after']) for (let step = 1; step <= 4; step++) {
    const h = stocked(kind.make(), [['carp', 300]]), a = at(h, 'alice', 1), was = row(h, 'alice').home; h.store.fuse.arm(step, when); a.post({ type: 'home.put', id: id('chair'), x: 0, y: 0, turn: 0, and: { id: id('lamp'), x: 4.5, y: 1.5, turn: 0 } }); h.pass(); h.pass(); const now = row(h, 'alice').home, spot = (home, what) => { const { x, y } = home.things.all.find((i) => i.what === what); return [x, y]; }, moved = spot(now, 'chair')[0] === 0;
    assert.deepEqual([spot(now, 'chair'), spot(now, 'lamp')], moved ? [[0, 0], [4.5, 1.5]] : [spot(was, 'chair'), spot(was, 'lamp')]); assert.equal(now.things.all.length, 7); if (h.world.up) assert.deepEqual(h.world.recall('mock-alice', true).home, now); h.store.drop?.();
  }
});

test('names: only on the door of whoever wants it, off again at once, and in the directory only while it is there', () => {
  const h = hall(), a = at(h, 'alice', 1), b = go(h, ready(h, 'bob'), 'wing-1'), doors = () => b.heard.findLast((m) => m.wing).wing.doors, list = () => { say(b, { type: 'homes' }); h.pass(); return of(b, 'homes'); }; assert.deepEqual([list().last, list().names], [2, []]); assert.equal(inventory(h, a).name, 'off'); assert.ok(!JSON.stringify(h.store.load()).includes('Alice'));
  assert.equal(act(h, a, { type: 'home.name', on: true }), undefined); assert.deepEqual(doors(), [{ n: 1, name: 'Alice' }, { n: 2 }]); assert.deepEqual(list().names, [{ n: 1, name: 'Alice' }]); assert.equal(view(a).name, 'Alice'); assert.equal(row(h, 'alice').home.name, 'Alice'); assert.equal(of(a, 'things').name, 'on');
  assert.equal(act(h, a, { type: 'home.name', on: false }), undefined); assert.deepEqual(doors(), [{ n: 1 }, { n: 2 }]); assert.deepEqual(list().names, []); assert.ok(!JSON.stringify(h.store.load()).includes('Alice'), 'not kept either');
});

test('"AT HOME" over a door: only while they are in, and only of somebody the map may show', () => {
  const h = hall(), b = go(h, ready(h, 'bob'), 'wing-1'), a = ready(h, 'alice'), lit = () => b.heard.findLast((m) => m.wing).wing.doors.find((d) => d.n === 2)?.in; assert.equal(lit(), undefined); go(h, a, 'home-2'); assert.equal(lit(), undefined, 'the map may not show her yet'); a.raw({ type: 'map', on: true }); h.pass(); assert.equal(lit(), true); a.raw({ type: 'map', on: false }); h.pass(); assert.equal(lit(), undefined); a.raw({ type: 'map', on: true }); h.pass(); assert.equal(lit(), true);
  a.drop(); h.pass(); assert.equal(lit(), undefined); const back = h.tab('alice').resume(a.secret); h.pass(); back.raw({ type: 'map', on: true }); h.pass(); assert.equal(lit(), true); go(h, back, 'home-1'); assert.equal(lit(), undefined, 'in Bob\'s room she isn\'t at home'); go(h, back, 'home-2'); assert.equal(lit(), true); back.raw({ type: 'leave' }); h.pass(); assert.equal(lit(), undefined);
});

each('"Forget me": the room, the things and the number are gone; a guest finds himself before the door; the next new employee gets the number', (s) => {
  const h = stocked(s, [['carp', 300]]), a = at(h, 'alice', 1), b = at(h, 'bob', 1); act(h, a, { type: 'home.name', on: true }); h.world.send({ type: 'erase', key: 'mock-alice' }); h.pass(); h.pass(); assert.equal(a.last.type, 'gone'); assert.equal(b.room, 'wing-1'); assert.deepEqual(of(b, 'placed').wing.doors, [{ n: 2 }]); assert.deepEqual([b.pose.x, b.pose.y], Object.values(before.door(1))); assert.ok(!JSON.stringify(h.store.load()).match(/alice|carp/i)); h.run(2100); assert.equal(act(h, b, { type: 'travel', to: 'home-1' }), 'closed');
  const c = ready(h, 'alice'); assert.equal(of(c, 'welcome').home, 1); go(h, c, 'home-1'); assert.deepEqual(view(c), { n: 1, pieces: first() }); assert.equal(inventory(h, c).fish, 0); h.world.close(); h.store.drop?.();
});

test('a wing that goes on: nine doors are two stretches, one walks from one to the next and back, and the map shows all of it as one place', () => {
  const s = new store.MemoryStore(), h = hall(s); for (let i = 0; i < 9; i++) h.world.send({ type: 'join', conn: 'x' + i, key: 'k' + i, permanent: true, look: {} }); h.pass(); for (let i = 0; i < 9; i++) h.world.send({ type: 'leave', conn: 'x' + i }); h.pass(); const a = ready(h, 'alice'); assert.equal(of(a, 'welcome').home, 10); go(h, a, 'wing-1'); assert.equal(of(a, 'placed').wing.more, true); assert.equal(of(a, 'placed').wing.doors.length, DOORS.each); a.walk(...Object.values(before.next)); assert.equal(act(h, a, { type: 'travel', to: 'wing-2', by: 'door' }), undefined); h.pass(); assert.equal(a.room, 'wing-2');
  assert.deepEqual(of(a, 'placed').wing, { k: 2, more: false, doors: [{ n: 9 }, { n: 10 }] }); assert.deepEqual([a.pose.x, a.pose.y], Object.values(before.last)); a.x = a.pose.x; a.y = a.pose.y; h.run(600); a.walk(...Object.values(before.door(10))); assert.equal(act(h, a, { type: 'travel', to: 'home-10', by: 'door' }), undefined); h.pass(); assert.equal(of(a, 'placed').mine, true); assert.equal(presence.mapped('home-10'), 'wing-1'); assert.equal(presence.mapped('wing-2'), 'wing-1'); assert.deepEqual([doorOf(8), doorOf(9)], [{ stretch: 1, slot: 7 }, { stretch: 2, slot: 0 }]); assert.deepEqual(parse('home-10'), { is: 'home', n: 10 }); assert.equal(wing(2), 'wing-2');
});

test('sixteen people in one cupboard: everybody gets a place to stand, and it is still possible to put things down', () => {
  const h = hall(), all = [at(h, 'alice', 1)]; for (let i = 0; i < 14; i++) { const t = h.tab().in(); t.raw({ type: 'ready' }); all.push(t); } h.run(2500); for (const t of all.slice(1)) { t.post({ type: 'travel', to: 'home-1' }); h.pass(); h.pass(); assert.equal(t.room, 'home-1'); } const spots = [...h.world.frame('home-1').actors]; assert.equal(spots.length, 15); const solids = first().flatMap((s) => solidOf(s) ? [solidOf(s)] : []); for (const p of spots) assert.ok(presence.standable('home-1', p, { solids })); const way = reach(solids); for (const p of spots) assert.ok(way.has(p));
});

test('too much at once: a burst is fine, a flood is refused and changes nothing', () => {
  const h = hall(), a = at(h, 'alice', 1); let done = 0, not = 0; for (let i = 0; i < 60; i++) { const why = act(h, a, { type: 'home.put', id: id('chair'), x: 4.5, y: 1.5, turn: (i + 1) % 4 }); if (!why) done++; else { assert.equal(why, 'too-fast'); not++; } } assert.ok(done >= 40 && not > 5, `${done} ${not}`); h.run(10_000); assert.equal(act(h, a, { type: 'home.put', id: id('chair'), x: 5, y: 1.5, turn: 0 }), undefined);
});

void split; void inRoom;
