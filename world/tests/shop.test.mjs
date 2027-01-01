// Bunker accounts: fish sold at the counter's prices, pieces and the larger room bought in the Company Store, each exactly once, whatever happens to
// the line, the tab or the storage; and what the new pieces do. No browser.
import assert from 'node:assert/strict';
import test from 'node:test';
import { chance, load, store, UTC } from './harness-more.mjs';
import { Hall, read } from './lines.mjs';
import { each } from './story.mjs';

const { ALWAYS, COSTS, DAY, PAYS, TURNS, dayOf, isGoods, isRare, onSale, twoOf, worth, pays, isDear, BACK } = load('bunker/src/store/prices.js'), clock = load('world/core/clock.js');
const { IDS, PIECES, POSTERS, exchange, piece, seatOf, trouble } = load('bunker/src/homes/pieces.js'), { FLOOR, before } = load('bunker/src/homes/plan.js'), { Homes, home: sound } = load('world/core/homes.js');
const { CRAFTED } = load('bunker/src/crafting/numbers.js');
const { CATCHES, KINDS, soonest } = load('bunker/src/fishing/catches.js'), { standable } = load('world/core/presence.js');
const FIRST = IDS.filter((what) => piece(what).first), first = () => FIRST.map((what, k) => { const [x, y, turn] = piece(what).first; return { id: k + 1, what, x, y, turn }; }), STAND = FIRST.length;

const hall = (s = new store.MemoryStore()) => new Hall(s, { world: { chance: chance(5) } }), ready = (h, as) => { const t = h.tab(as).in(); t.raw({ type: 'ready' }); h.run(2500); return t; };
const go = (h, t, to) => { h.run(2100); t.post({ type: 'travel', to }); h.pass(); h.pass(); assert.equal(t.room, to, JSON.stringify(t.answer(t.seq))); t.x = t.pose.x; t.y = t.pose.y; return t; };
const FREE = ['things', 'things.free', 'things.sell'], say = (t, m) => (FREE.includes(m.type) ? t.raw({ seq: ++t.seq, ...m }) : t.post(m)), of = (t, type) => t.heard.findLast((m) => m.type === type), no = (t) => { const a = t.answer(t.seq); return a?.type === 'refused' ? a.why : undefined; };
const act = (h, t, m) => { say(t, m); h.pass(); return no(t); }, row = (h, as = 'alice') => JSON.parse(h.store.load().people.find((p) => p.key === 'p:mock-' + as)?.data ?? '{}'), caps = (h, as) => row(h, as).home.caps ?? 0, all = (h, as) => row(h, as).home.things?.all ?? first();
const sell = (h, t, ids, much) => act(h, t, { type: 'things.sell', ids, caps: much }); let named = 0; const buy = (h, t, what, name = 'act-' + ++named, much = COSTS[what]) => act(h, t, { type: 'buy', what, caps: much, act: name });
/** Somebody with these fish and that much, before the server starts. */
const rich = (s, fish = [], much = 0, more = {}) => { const h = hall(s), a = ready(h, 'alice'); a.raw({ type: 'leave' }); h.run(300); h.world.close(); if (s.reopen) h.store = h.store.reopen(); const { world, people } = h.store.load(), revision = world.revision + 1;
  const home = { n: 1, things: { next: 7 + fish.length, all: [...first(), ...fish.map(([what, mm], i) => ({ id: 7 + i, what, mm }))] }, ...(much && { caps: much }), ...more }; assert.ok(sound(home)); h.store.commit({ after: world.revision, world: { ...world, revision }, people: [{ ...people[0], revision, data: JSON.stringify({ ...JSON.parse(people[0].data), home }) }], receipts: [], erase: [] }); h.start(); return h; };
const TWO = twoOf(dayOf(UTC)), NOT = ['geiger', 'window', 'cooler', 'armchair'].filter((w) => !TWO.includes(w));

test('the price list: whole and right, one file for the page and the server', () => {
  assert.deepEqual(PAYS, { common: 15, uncommon: 40, rare: 120, 'very rare': 400 }); assert.deepEqual(COSTS, { frame: 200, stool: 400, nephew: 400, geiger: 600, window: 1200, cooler: 1500, armchair: 2500, standard: 5000 });
  for (const k of KINDS) { assert.equal(worth(k), PAYS[CATCHES[k].rarity]); assert.equal(isRare(k), worth(k) >= 120); } for (const what of Object.keys(COSTS)) { assert.ok(isGoods(what)); if (what !== 'standard') assert.ok(piece(what).line && !piece(what).first, what); }
  assert.deepEqual(IDS.filter((w) => !piece(w).first).sort(), [...Object.keys(COSTS).filter((w) => w !== 'standard'), ...CRAFTED].sort(), 'whatever isn\'t there from the start can be bought, or made and not bought'); for (const v of ['bunk', 'toString', '', 5, null, undefined, 'carp']) assert.ok(!isGoods(v));
  // What the counter pays: a fish what it is worth, a piece from the store half, and nothing for what came with the room or for the room itself.
  assert.deepEqual(Object.fromEntries(Object.keys(COSTS).map((w) => [w, pays(w)])), { frame: 100, stool: 200, nephew: 200, geiger: 300, window: 600, cooler: 750, armchair: 1250, standard: undefined }); for (const w of [...FIRST, ...CRAFTED]) assert.equal(pays(w), undefined, w); for (const v of ['toString', '', '__proto__']) assert.equal(pays(v), undefined);
  for (const k of KINDS) assert.equal(pays(k), worth(k)); assert.ok(BACK < 1); for (const w of IDS) if (pays(w) !== undefined) assert.ok(pays(w) > 0 && pays(w) < COSTS[w]); assert.deepEqual(IDS.filter(isDear).sort(), ['armchair', 'cooler', 'window']);
});

test('the day\'s two: every pair once in six days, never the same pair two days running, each back by the third day; the same day as the world\'s', () => {
  const four = ['geiger', 'window', 'cooler', 'armchair'], pair = (d) => [...twoOf(d)].sort().join(); assert.equal(new Set(TURNS.map((_, d) => pair(d))).size, 6); for (let d = 0; d < 40; d++) { assert.notEqual(pair(d), pair(d + 1)); for (const w of four) assert.ok([1, 2, 3].some((n) => twoOf(d + n).includes(w)), `${w} after ${d}`); assert.equal(four.filter((w) => onSale(w, d)).length, 2); for (const w of ALWAYS) assert.ok(onSale(w, d)); }
  for (const t of [0, UTC, UTC + 5 * 3600_000, Date.UTC(2027, 0, 1, 0), Date.UTC(2027, 0, 1) - 1, Date.UTC(2028, 1, 29, 23, 59)]) assert.equal(dayOf(t), clock.dayOf(t)); assert.equal(dayOf(Date.UTC(2027, 0, 2)), dayOf(Date.UTC(2027, 0, 2) - 1) + 1); assert.equal(DAY, 86_400_000);
});

each('selling: one, several at once, for what they were told and not otherwise; the handbook stays as it is; stored in the same write', (s) => {
  const h = rich(s, [['carp', 300], ['sole', 280], ['director', 900], ['eel', 400], ['carp', 200]]), a = ready(h, 'alice'); assert.equal(act(h, a, { type: 'things' }), undefined); assert.deepEqual([of(a, 'things').caps, of(a, 'things').as], [0, 'single']); const book = row(h).fish, was = h.store.load().world.revision;
  assert.equal(sell(h, a, [7], 15), undefined); assert.equal(h.store.load().world.revision, was + 1, 'one write'); assert.equal(caps(h), 15); assert.equal(of(a, 'things').caps, 15); assert.ok(!all(h).some((i) => i.id === 7));
  assert.equal(sell(h, a, [7], 15), 'repeated', 'said twice'); assert.equal(caps(h), 15); assert.equal(sell(h, a, [8, 9, 10], 560 + 1), 'changed'); assert.equal(sell(h, a, [8, 9, 7], 535), 'invalid', 'one of them is gone: none is sold'); assert.equal(caps(h), 15); assert.equal(sell(h, a, [8, 9, 10], 120 + 400 + 40), undefined); assert.equal(caps(h), 575); assert.deepEqual(all(h).filter((i) => i.mm).map((i) => i.id), [11]); assert.deepEqual(row(h).fish, book);
  for (const ids of [[1], [11, 11], [99], [11, 99], [11, 1]]) assert.equal(sell(h, a, ids, 15 * ids.length), 'invalid', JSON.stringify(ids)); go(h, a, 'home-1'); act(h, a, { type: 'home.fill', id: 6, fish: 11 }); assert.equal(sell(h, a, [11], 15), 'invalid', 'not out of the tank'); act(h, a, { type: 'home.fill', id: 6, fish: null }); assert.equal(sell(h, a, [11], 15), undefined); assert.equal(caps(h), 590);
  const v = ready(h), b = ready(h, 'bob'); assert.equal(sell(h, v, [7], 15), 'closed', 'a visitor has no account'); assert.equal(sell(h, b, [11], 15), 'invalid', 'nobody else\'s'); assert.ok(!b.heard.concat(v.heard).some((m) => JSON.stringify(m).includes('590'))); h.world.close(); h.store.drop?.();
});

test('right after a catch: the card has the fish\'s own number, and it can be sold there and then, once', () => {
  const h = hall(), a = go(h, ready(h, 'alice'), 'reactor'); a.walk(7.3, 11.05); h.pass(); a.post({ type: 'fish.rod', on: true }); h.pass(); const hear = (m) => { const n = a.heard.length; a.post(m); h.pass(); return a.heard.slice(n).find((x) => x.type.startsWith('fish.') || x.type === 'refused'); };
  const line = hear({ type: 'fish.cast', cast: 1 }); h.run(line.wait * 1000); hear({ type: 'fish.strike', cast: 1 }); h.run(soonest(line) * 1000); const card = hear({ type: 'fish.land', cast: 1 }); assert.equal(card.put, 'kept'); assert.equal(card.id, 7); assert.equal(sell(h, a, [card.id], worth(card.kind)), undefined); assert.equal(caps(h), worth(card.kind));
  assert.deepEqual(hear({ type: 'fish.land', cast: 1 }), card); assert.equal(all(h).length, 6, 'said twice: no second fish'); assert.equal(sell(h, a, [card.id], worth(card.kind)), 'repeated'); assert.equal(caps(h), worth(card.kind)); assert.deepEqual(row(h).fish, { [card.kind]: [1, card.best] });
  const v = go(h, ready(h), 'reactor'); v.walk(7.3, 11.05); void v;
});

each('buying: only in the store, only what it has today, for the price it says, and only with enough', (s) => {
  const h = rich(s, [], 1000), a = ready(h, 'alice'), b = ready(h, 'bob'), v = ready(h); assert.equal(buy(h, a, 'stool'), 'elsewhere'); for (const t of [a, b, v]) go(h, t, 'store'); assert.equal(buy(h, v, 'frame'), 'closed', 'a visitor has no account'); assert.equal(buy(h, b, 'frame'), 'short'); assert.deepEqual(row(h, 'bob'), { home: { n: 2 } });
  assert.equal(buy(h, a, 'stool'), undefined); assert.equal(caps(h), 600); assert.deepEqual(all(h).at(-1), { id: 7, what: 'stool' }); assert.deepEqual(of(a, 'things').all, [{ id: 7, what: 'stool' }]); assert.equal(of(a, 'things').caps, 600);
  assert.equal(buy(h, a, 'stool', undefined, 399), 'changed'); for (const w of NOT) assert.equal(buy(h, a, w), 'changed', w); assert.equal(buy(h, a, 'nephew'), undefined); assert.equal(caps(h), 200); assert.equal(buy(h, a, 'nephew'), 'short'); assert.equal(buy(h, a, 'frame'), undefined, 'to the last cap'); assert.equal(caps(h), 0); assert.ok(!('caps' in row(h).home)); assert.equal(buy(h, a, 'frame'), 'short'); assert.equal(all(h).length, STAND + 3);
  assert.ok(!b.heard.some((m) => m.type === 'things'), 'nobody else hears of it'); h.world.close(); h.store.drop?.();
});

test('at midnight (UTC) the two change, for everybody', () => {
  const h = rich(new store.MemoryStore(), [], 50_000), a = go(h, ready(h, 'alice'), 'store'), got = new Set(); for (let d = 0; d < 6; d++) { const two = twoOf(dayOf(UTC + h.t + h.ahead)); for (const w of ['geiger', 'window', 'cooler', 'armchair']) { const why = buy(h, a, w); if (two.includes(w)) { assert.equal(why, undefined, `${w} on day ${d}`); got.add(w); } else assert.equal(why, 'changed', `${w} on day ${d}`); } h.ahead += DAY; h.run(1000); } assert.equal(got.size, 4);
});

each('a purchase is one act: said again it is paid for once, after a restart too, and its name can\'t be used for another', (s) => {
  const h = rich(s, [], 2000); let a = go(h, ready(h, 'alice'), 'store'); assert.equal(buy(h, a, 'stool', 'one'), undefined); for (let i = 0; i < 3; i++) assert.equal(buy(h, a, 'stool', 'one'), 'repeated'); assert.equal(buy(h, a, 'nephew', 'one'), 'invalid'); assert.equal(caps(h), 1600); assert.equal(all(h).length, STAND + 1);
  // In one pass, from one tab, before anything is stored.
  for (let i = 0; i < 4; i++) a.post({ type: 'buy', what: 'frame', caps: 200, act: 'two' }); h.pass(); assert.equal(caps(h), 1400); assert.equal(all(h).length, STAND + 2);
  h.world.close(); if (s.reopen) h.store = h.store.reopen(); h.start(); a = ready(h, 'alice'); assert.equal(buy(h, a, 'stool', 'one'), 'repeated', 'also from another room, to know how it went'); go(h, a, 'store'); assert.equal(buy(h, a, 'frame', 'two'), 'repeated'); assert.equal(caps(h), 1400); assert.equal(buy(h, a, 'frame', 'three'), undefined); assert.equal(caps(h), 1200); h.world.close(); h.store.drop?.();
});

each('furniture sold back: half of what it cost, only what came from the store and is put away; with fish or without; what is bought and sold back never earns anything', (s) => {
  const h = rich(s, [['carp', 300]], 1000), a = go(h, ready(h, 'alice'), 'store'); for (const what of ['stool', 'frame', 'nephew']) assert.equal(buy(h, a, what), undefined); assert.equal(caps(h), 0); const id = Object.fromEntries(all(h).map((i) => [i.what, i.id]));
  // What came with the room stays, put away or not; and neither does it go along with something else.
  go(h, a, 'home-1'); assert.equal(act(h, a, { type: 'home.away', id: id.chair }), undefined); for (const [ids, much] of [[[id.chair], 1], [[id.chair], 100], [[id.chair, id.stool], 200], [[id.bunk], 1]]) assert.equal(sell(h, a, ids, much), 'invalid', JSON.stringify(ids)); assert.equal(all(h).length, STAND + 4);
  // What stands in the room isn't sold from under anybody.
  assert.equal(act(h, a, { type: 'home.put', id: id.stool, x: 4.5, y: 3.5, turn: 0 }), undefined); assert.equal(sell(h, a, [id.stool], 200), 'invalid'); assert.equal(sell(h, a, [id.stool, id.frame], 300), 'invalid'); assert.equal(act(h, a, { type: 'home.away', id: id.stool }), undefined);
  assert.equal(sell(h, a, [id.stool], 400), 'changed', 'not for what it cost'); assert.equal(sell(h, a, [id.stool], 200), undefined); assert.equal(caps(h), 200); assert.equal(sell(h, a, [id.stool], 200), 'repeated'); assert.equal(caps(h), 200); assert.equal(of(a, 'things').caps, 200);
  assert.equal(sell(h, a, [id.frame, id.nephew, 7], 315), undefined, 'a fish with them'); assert.equal(caps(h), 515); assert.deepEqual(all(h).map((i) => i.what), FIRST); assert.ok(sound(row(h).home));
  const b = ready(h, 'bob'); assert.equal(sell(h, b, [id.frame], 100), 'invalid', 'nobody else\'s'); h.world.close(); if (s.reopen) h.store = h.store.reopen(); h.start(); assert.equal(caps(h), 515); h.world.close(); h.store.drop?.();
});

test('two tabs, and a line that drops in the middle of selling or buying: once, and the rest is refused', () => {
  const h = rich(new store.MemoryStore(), [['carp', 300], ['sole', 280]], 500), a = go(h, ready(h, 'alice'), 'store'); say(a, { type: 'things.sell', ids: [7], caps: 15 }); a.post({ type: 'buy', what: 'stool', caps: 400, act: 'x' }); a.drop(); h.pass(); assert.equal(caps(h), 115);
  const again = h.tab('alice').resume(a.secret); h.pass(); h.pass(); assert.equal(again.room, 'store'); assert.equal(sell(h, again, [7], 15), 'repeated'); assert.equal(buy(h, again, 'stool', 'x'), 'repeated'); assert.equal(caps(h), 115);
  // A second tab takes over: what the first one still says goes nowhere.
  const other = h.tab('alice').hello(); h.pass(); assert.equal(other.last.type, 'taken'); say(again, { type: 'things.sell', ids: [8], caps: 120 }); other.takeover(); h.pass(); h.pass(); assert.equal(again.closed, 4001); assert.equal(caps(h), 235); assert.equal(sell(h, other, [8], 120), 'repeated'); assert.equal(caps(h), 235); assert.equal(all(h).length, STAND + 1);
});

each('the write fails at any step, before or after it landed: the fish or the CAPS, the CAPS or the piece, never both and never neither', (s, kind) => {
  if (!s.fuse) return; for (const what of ['sell', 'back', 'buy', 'standard']) for (const when of ['before', 'after']) for (let step = 1; step <= 5; step++) {
    const h = rich(kind.make(), [['sole', 280], ['carp', 300]], 5000, what === 'back' ? { things: { next: 10, all: [...first(), { id: 7, what: 'sole', mm: 280 }, { id: 8, what: 'carp', mm: 300 }, { id: 9, what: 'armchair' }] } } : {}), a = go(h, ready(h, 'alice'), 'store'), was = row(h).home; h.store.fuse.arm(step, when); if (what === 'sell') say(a, { type: 'things.sell', ids: [7, 8], caps: 135 }); else if (what === 'back') say(a, { type: 'things.sell', ids: [9], caps: 1250 }); else a.post({ type: 'buy', what: what === 'buy' ? 'stool' : what, caps: what === 'buy' ? 400 : 5000, act: 'once' }); h.pass(); h.pass(); h.store.fuse.arm(0); h.run(2500); if (!a.closed) a.raw({ type: 'leave' }); h.run(300); const now = row(h).home, done = JSON.stringify(now) !== JSON.stringify(was);
    if (done) { if (what === 'sell') { assert.equal(now.caps, 5135); assert.equal(now.things.all.length, STAND); } else if (what === 'back') { assert.equal(now.caps, 6250); assert.equal(now.things.all.length, STAND + 2); } else if (what === 'buy') { assert.equal(now.caps, 4600); assert.equal(now.things.all.length, STAND + 3); } else assert.deepEqual([now.caps, now.as, now.things], [undefined, 'standard', was.things]); }
    // And whoever asks again gets it once, all told.
    const t = go(h, ready(h, 'alice'), 'store'), why = what === 'sell' ? sell(h, t, [7, 8], 135) : what === 'back' ? sell(h, t, [9], 1250) : buy(h, t, what === 'buy' ? 'stool' : what, 'once'); assert.equal(why, done ? 'repeated' : undefined, `${what} ${when} ${step}`); assert.equal(caps(h), { sell: 5135, back: 6250, buy: 4600, standard: 0 }[what]); assert.equal(all(h).length, { sell: STAND, back: STAND + 2, buy: STAND + 3, standard: STAND + 2 }[what]); h.store.drop?.();
  }
});

each('whatever comes in whatever order, twice, from a tab that drops, with restarts: every cap is accounted for, and nobody goes below nothing', (s) => {
  const r = chance(77), fish = Array.from({ length: 60 }, () => [KINDS[Math.floor(r() * KINDS.length)], 100 + Math.floor(r() * 400)]), h = rich(s, fish, 300); let a = go(h, ready(h, 'alice'), 'store'), left = 300, bought = 0, returned = 0; const asked = [], alive = new Map(fish.map(([k], i) => [7 + i, k])), GOODS = [...ALWAYS, 'geiger', 'cooler', 'window', 'armchair'];
  for (let n = 0; n < 140; n++) {
    const k = r(); let m;
    if (k < 0.4 && alive.size) { const ids = [...alive.keys()].filter(() => r() < 0.12).slice(0, 5); if (!ids.length) continue; m = { type: 'things.sell', ids, caps: ids.reduce((sum, i) => sum + pays(alive.get(i)), 0) + (r() < 0.1 ? 1 : 0) }; } else if (k < 0.7) { const what = GOODS[Math.floor(r() * GOODS.length)]; m = { type: 'buy', what, caps: COSTS[what], act: 'n' + n }; } else if (asked.length) m = asked[Math.floor(r() * asked.length)]; else continue;
    asked.push(m); const had = caps(h), things = all(h).length, times = r() < 0.2 ? 2 : 1; for (let i = 0; i < times; i++) say(a, m); if (r() < 0.12) { a.drop(); h.pass(); const back = h.tab('alice').resume(a.secret); h.pass(); h.pass(); a = back; a.x = a.pose.x; a.y = a.pose.y; } else h.pass();
    const now = caps(h), diff = now - had; if (m.type === 'buy') { if (diff) { assert.equal(diff, -m.caps); left -= m.caps; if (m.what !== 'standard') { bought++; assert.equal(all(h).length, things + 1); const it = all(h).at(-1); assert.equal(it.what, m.what); alive.set(it.id, it.what); } } else assert.equal(all(h).length, things); } else if (diff) { assert.equal(diff, m.caps); left += m.caps; for (const i of m.ids) { if (!KINDS.includes(alive.get(i))) returned++; assert.ok(alive.delete(i), 'sold once'); } } else assert.equal(all(h).length, things);
    assert.equal(now, left); assert.ok(now >= 0); assert.equal(all(h).length, STAND + alive.size); assert.ok(sound(row(h).home)); if (r() < 0.06) { h.world.close(); if (s.reopen) h.store = h.store.reopen(); h.start(); a = go(h, ready(h, 'alice'), 'store'); } else h.run(1500);
  }
  assert.ok(bought > 3 && returned > 1 && alive.size < 30, `${bought} ${returned} ${alive.size}`); h.world.close(); h.store.drop?.();
});

each('the Standard Residence: larger, everything where it was, the guests wait outside, and there is no second one', (s) => {
  const h = rich(s, [], 5400), a = go(h, ready(h, 'alice'), 'home-1'), b = go(h, ready(h, 'bob'), 'home-1'), had = of(a, 'placed').home; assert.equal(had.as, undefined); assert.ok(!standable('home-1', { x: 7.5, y: 5.5 }, h.world.recall && undefined)); go(h, a, 'store'); assert.equal(buy(h, a, 'standard'), undefined); h.pass(); assert.equal(caps(h), 400); assert.equal(row(h).home.as, 'standard'); assert.equal(of(a, 'things').as, 'standard');
  assert.equal(b.room, 'wing-1'); assert.deepEqual([b.pose.x, b.pose.y], Object.values(before.door(1))); assert.equal(buy(h, a, 'standard'), 'repeated'); assert.equal(caps(h), 400); for (const t of [a, b]) go(h, t, 'home-1'); for (const t of [a, b]) assert.deepEqual(of(t, 'placed').home, { ...had, as: 'standard' });
  a.walk(4.2, 2.5); a.straight(7.4, 5.4); h.pass(); assert.deepEqual([a.pose.x, a.pose.y], [7.4, 5.4], 'one can walk where there was a wall'); const put = (id, x, y, turn = 0) => act(h, a, { type: 'home.put', id, x, y, turn }); assert.equal(put(3, 7.5, 0), undefined); assert.equal(put(3, 8, 0), 'out-of-bounds'); assert.equal(put(3, 0, 5.5), undefined);
  const c = ready(h); go(h, c, 'home-2'); assert.equal(of(c, 'placed').home.as, undefined, 'only theirs'); c.walk(2.2, 1.6); assert.ok(!standable('home-2', { x: 7, y: 3 })); h.world.close(); if (s.reopen) h.store = h.store.reopen(); h.start(); assert.equal(h.world.recall('mock-alice', true).home.as, 'standard'); h.world.close(); h.store.drop?.();
});

test('on a wall: at half tiles, clear of the pipes and the door, one beside the other, never in anybody\'s way; two change places from wall to wall', () => {
  const at = (what, x, y, turn) => ({ what, x, y, turn }), big = FLOOR.standard; assert.equal(trouble(at('frame', 3, 0, 0), first()), undefined, 'over the shelf'); assert.equal(trouble(at('frame', 5, 0, 0), []), undefined); assert.equal(trouble(at('frame', 5.5, 0, 0), []), 'wall'); assert.equal(trouble(at('frame', 2.5, 0, 0), []), 'pipes'); assert.equal(trouble(at('frame', 3, 0.5, 0), []), 'wall'); assert.equal(trouble(at('frame', 3, 0, 1), []), 'wall'); assert.equal(trouble(at('frame', 3, 0, 2), []), 'wall'); assert.equal(trouble(at('frame', 0, 3.5, 3), []), 'wall');
  assert.equal(trouble(at('frame', 0, 3.5, 1), first()), undefined, 'over the bunk'); for (const y of [1, 3, 4]) assert.equal(trouble(at('frame', 0, y, 1), []), 'pipes', `${y}`); assert.equal(trouble(at('window', 0, 3.5, 1), []), 'wall', 'too wide for that wall'); assert.equal(trouble(at('window', 0, 3.5, 1), [], [], big), undefined); assert.equal(trouble(at('window', 6, 0, 0), [], [], big), undefined); assert.equal(trouble(at('window', 6, 0, 0), []), 'wall');
  assert.equal(trouble(at('frame', 4, 0, 0), [at('window', 4.5, 0, 0)]), 'piece'); assert.equal(trouble(at('frame', 3.5, 0, 0), [at('window', 4.5, 0, 0)]), undefined); assert.equal(trouble(at('frame', 0, 3.5, 1), [at('frame', 3.5, 0, 0)]), undefined); assert.equal(trouble(at('geiger', 3, 0, 0), [], [{ x: 3.4, y: 0.3 }]), undefined, 'somebody under it is no matter');
  const [p, q] = exchange(at('frame', 3, 0, 0), at('geiger', 0, 3.5, 1), []); assert.deepEqual([p.x, p.y, p.turn, q.x, q.y, q.turn], [0, 3.5, 1, 3, 0, 0]); assert.equal(exchange(at('frame', 3, 0, 0), at('stool', 3, 1, 0), []), undefined); assert.equal(exchange(at('window', 4, 0, 0), at('frame', 0, 3.5, 1), []), undefined, 'the window is too wide for that wall');
  assert.ok(PIECES.window.size[0] === 2);
});

test('what they do: any company poster in a frame, the meadow or the real view, for everybody there; a seat on the stool and in the armchair', () => {
  const h = rich(new store.MemoryStore(), [], 0, { things: { next: 20, all: [...first(), { id: 7, what: 'frame' }, { id: 8, what: 'window' }, { id: 9, what: 'stool' }, { id: 10, what: 'armchair' }, { id: 11, what: 'cooler' }] } }), a = go(h, ready(h, 'alice'), 'home-1'), b = go(h, ready(h, 'bob'), 'home-1'), shown = (t, id) => { const m = t.heard.findLast((x) => x.home?.pieces); return m.home.pieces.find((p) => p.id === id); };
  const put = (id, x, y, turn = 0) => act(h, a, { type: 'home.put', id, x, y, turn }); assert.equal(put(7, 5, 0), undefined); assert.deepEqual(shown(b, 7), { id: 7, what: 'frame', x: 5, y: 0, turn: 0 }); const look = (t, id, w) => act(h, t, { type: 'home.look', id, look: w });
  assert.equal(look(b, 7, POSTERS[3]), 'elsewhere', 'only whoever lives there'); assert.equal(look(a, 7, POSTERS[3]), undefined); for (const t of [a, b]) assert.equal(shown(t, 7).look, POSTERS[3]); for (const w of ['nothing', 'real', 'x-1']) assert.equal(look(a, 7, w), 'invalid'); assert.equal(look(a, 1, 'real'), 'invalid', 'a bunk shows nothing'); assert.equal(put(8, 3, 0), undefined); assert.equal(look(a, 8, 'real'), undefined); assert.equal(shown(b, 8).look, 'real'); assert.equal(look(a, 8, 'meadow'), undefined); assert.equal(look(a, 8, 'meadow'), undefined, 'said twice');
  act(h, a, { type: 'home.away', id: 7 }); assert.deepEqual(of(a, 'things').all.find((t) => t.id === 7), { id: 7, what: 'frame', look: POSTERS[3] }, 'put away, it still has its poster'); assert.ok(sound(row(h).home));
  assert.equal(put(9, 2, 4), undefined); a.straight(1.5, 1.6); a.straight(1.7, 4.2); a.post({ type: 'move', x: a.x, y: a.y, facing: 'S', moving: false, seat: seatOf(9, 0) }); h.pass(); h.pass(); assert.equal(b.actors.get(a.self).seat, seatOf(9, 0));
});

test('a bottle from the cooler: anybody beside it, everybody sees it, and not one after the other', () => {
  const h = rich(new store.MemoryStore(), [], 0, { things: { next: 20, all: [...first(), { id: 11, what: 'cooler', x: 4, y: 4.5, turn: 2 }] } }), a = go(h, ready(h, 'alice'), 'home-1'), v = go(h, ready(h), 'home-1'), far = go(h, ready(h, 'bob'), 'home-1'), take = (t, id = 11) => act(h, t, { type: 'home.bottle', id }); v.walk(4.5, 4.05); a.walk(1.5, 1.5); h.run(300);
  assert.equal(take(a), 'too-far'); assert.equal(take(v), undefined); for (const t of [a, v, far]) assert.deepEqual({ ...of(t, 'bottle'), visit: 0 }, { type: 'bottle', visit: 0, room: 'home-1', id: v.self, from: 11 }); assert.equal(take(v), 'too-fast'); h.run(4100); assert.equal(take(v), undefined); for (const id of [1, 6, 99]) assert.equal(take(v, id), 'too-far'); a.walk(3.2, 3.6); h.run(1500); assert.equal(take(a), undefined, 'a step short of it, on the way there'); assert.equal(caps(h), 0, 'they are free'); go(h, v, 'lobby'); assert.equal(take(v), 'elsewhere');
});

each('"Forget me": the account, the receipts and the room are gone, and whoever comes back starts with nothing', (s) => {
  const h = rich(s, [['sole', 200]], 6000), a = go(h, ready(h, 'alice'), 'store'); buy(h, a, 'standard', 'mine'); buy(h, a, 'stool', 'mine-too'); sell(h, a, [7], 120); assert.equal(caps(h), 720); h.world.send({ type: 'erase', key: 'mock-alice' }); h.pass(); h.pass(); assert.equal(a.last.type, 'gone'); assert.ok(!JSON.stringify(h.store.load()).match(/alice|stool|720/)); assert.equal(h.store.receipt('p:mock-alice', 'mine'), undefined);
  const c = go(h, ready(h, 'alice'), 'store'); assert.equal(act(h, c, { type: 'things' }), undefined); assert.deepEqual([of(c, 'things').caps, of(c, 'things').as, of(c, 'things').all], [0, 'single', []]); assert.equal(buy(h, c, 'stool', 'mine-too'), 'short', 'the name of an act is free again too'); h.world.close(); h.store.drop?.();
});

each('a world from before there were accounts opens as it was, everybody with nothing in theirs; and one with an account in it is not taken for an older one', (s) => {
  const h = rich(s, [['carp', 300]]); h.world.close(); if (s.reopen) h.store = h.store.reopen(); const was = h.store.load(), four = { ...was.world, schema: 4, revision: was.world.revision + 1 }; h.store.commit({ after: was.world.revision, world: four, people: [], receipts: [], erase: [] }); h.start(); assert.ok(h.log.some((e) => e.type === 'upgraded' && e.from === 4)); const now = h.store.load(); assert.equal(now.world.schema, store.SCHEMA); assert.deepEqual(now.people, was.people, 'not a row is different');
  const a = ready(h, 'alice'); assert.equal(sell(h, a, [7], 15), undefined); h.world.close(); if (s.reopen) h.store = h.store.reopen(); const later = h.store.load(); assert.doesNotThrow(() => store.join(later)); assert.throws(() => store.join({ ...later, world: { ...later.world, schema: 4 } }, undefined, 4), /Unreadable room/); h.store.drop?.();
});

test('only whole messages count', () => {
  const ok = { type: 'things.sell', seq: 1, ids: [7, 8], caps: 30 }, buy = { type: 'buy', seq: 1, visit: 1, what: 'stool', caps: 400, act: 'abc' }, is = (m) => !!read(JSON.stringify(m))?.message; for (const m of [ok, buy, { type: 'home.look', seq: 1, visit: 1, id: 7, look: 'real' }, { type: 'home.bottle', seq: 1, visit: 1, id: 7 }]) assert.ok(is(m), JSON.stringify(m));
  for (const more of [{ ids: [] }, { ids: 7 }, { ids: [0] }, { ids: [1.5] }, { ids: ['7'] }, { ids: Array.from({ length: 101 }, (_, i) => i + 1) }, { caps: 0 }, { caps: -30 }, { caps: 1.5 }, { caps: '30' }, { wallet: 'x' }, { visit: 1 }]) assert.ok(!is({ ...ok, ...more }), JSON.stringify(more)); assert.ok(is({ ...ok, ids: Array.from({ length: 100 }, (_, i) => 1e8 + i) }) && JSON.stringify({ ...ok, ids: Array.from({ length: 100 }, (_, i) => 1e8 + i) }).length < 2048);
  for (const more of [{ what: 'bunk' }, { what: 'toString' }, { what: 1 }, { caps: 0 }, { caps: -400 }, { act: '' }, { act: 'a b' }, { act: undefined }, { n: 2 }]) assert.ok(!is({ ...buy, ...more }), JSON.stringify(more)); for (const look of ['', 'A', 'x'.repeat(49), 1, null]) assert.ok(!is({ type: 'home.look', seq: 1, visit: 1, id: 7, look }));
});

test('things as they are stored: a price, a room or a look that makes no sense is damage', () => {
  const h = (i) => ({ n: 1, things: { next: 9, all: [i] } }); assert.ok(sound({ n: 1, caps: 5, as: 'standard' })); assert.ok(sound(h({ id: 1, what: 'frame', x: 3, y: 0, turn: 0, look: POSTERS[0] }))); for (const i of [{ id: 1, what: 'frame', look: 'x' }, { id: 1, what: 'stool', look: 'real' }, { id: 1, what: 'window', look: POSTERS[0] }, { id: 1, what: 'cooler', off: true }]) assert.ok(!sound(h(i)), JSON.stringify(i));
  const many = new Homes([['p:a', { n: 1, caps: 1e9, things: { next: 2001, all: Array.from({ length: 2000 }, (_, i) => ({ id: i + 1, what: 'stool' })) } }]]); assert.equal(many.buy('p:a', 'stool'), 'full'); assert.equal(many.caps('p:a'), 1e9); assert.equal(many.buy('p:a', 'standard'), undefined);
});
