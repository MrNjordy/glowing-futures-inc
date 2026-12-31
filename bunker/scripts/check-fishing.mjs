// The fishing test's rules (src/fishing: numbers, catches, round), played thousands of times without the game.
// node --test scripts/check-fishing.mjs            LOOK=1 prints what comes out, for turning the numbers.
import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';

const out = await build({
  stdin: { contents: "export * from './src/fishing/numbers'; export * from './src/fishing/catches'; export * from './src/fishing/round'; export * from './src/fishing/remarks';", resolveDir: '.', loader: 'ts' },
  bundle: true, format: 'esm', write: false, metafile: true,
});
const { ODDS, ROUND, CORES, SAYS, ONLY, FIGHT, TIME, LEGEND, SIZE, BEAT, BITE, LINE, OCCUPANT, CATCHES, KINDS, biting, coreAt, glowAt, decide, length, remark, Round } = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].contents).toString('base64'));
const look = !!process.env.LOOK, DT = 1 / 60;
// The same chances every time, so it can't pass today and fail tomorrow.
const seeded = (n) => () => { n = (n + 0x6d2b79f5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pct = (a, q) => a.sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * q))];

/** Play one cast to its end. `hand(round, seconds)`: whether the button is down. */
function play(round, hand, most = 240) {
  const seen = [];
  round.press(); round.release();
  let gauge = 0;
  for (let t = 0; t < most; t += DT) {
    const down = hand(round, t);
    if (down !== round.held) down ? round.press() : round.release();
    seen.push(...round.tick(DT));
    gauge = Math.max(gauge, round.tension);
    assert(round.tension >= 0 && round.tension <= 1 && round.out >= 0 && round.out <= 1);
    if (seen.includes('landed') || seen.includes('late')) return { seen, time: round.since, gauge, cast: round.cast };
  }
  return { seen, time: Infinity, gauge, cast: round.cast };
}
/** Somebody who plays it well: strikes on the bite, lets go when it pulls, a human moment late each time. */
function goodHand(r) {
  let was, change = 0, want = false, down = false;
  return (round, t) => {
    const now = round.phase === 'bite' ? 'bite' : round.phase === 'reel' ? (round.pull ? 'pull' : 'calm') : 'idle';
    if (now !== was) { change = t + 0.22 + 0.25 * r(); want = now === 'bite' || now === 'calm'; was = now; if (now === 'calm' && down) change = t; }
    if (t >= change) down = want;
    return down;
  };
}

test('the rules know nothing of the game or of drawing', () => {
  assert.deepEqual(Object.keys(out.metafile.inputs).filter((f) => f !== '<stdin>').sort(), ['src/fishing/catches.ts', 'src/fishing/numbers.ts', 'src/fishing/remarks.ts', 'src/fishing/round.ts']);
});

test('twenty catches: seven common, six uncommon, five rare, two very rare, numbered in order', () => {
  assert.deepEqual(KINDS.map((k) => CATCHES[k].no), Array.from({ length: 20 }, (_, i) => i + 1));
  const n = {}; for (const k of KINDS) n[CATCHES[k].rarity] = (n[CATCHES[k].rarity] ?? 0) + 1;
  assert.deepEqual(n, { common: 7, uncommon: 6, rare: 5, 'very rare': 2 });
  assert.equal(new Set(KINDS.map((k) => CATCHES[k].name)).size, 20); assert.equal(new Set(KINDS.map((k) => CATCHES[k].line)).size, 20);
  for (const k of KINDS) assert(FIGHT[k] && SIZE[k].from < SIZE[k].usual && SIZE[k].usual < SIZE[k].to, k);
});

test('the core: three conditions, a third of the round each, the same for everybody, and all three met by whoever always comes after work', () => {
  assert.deepEqual(CORES.map((c) => SAYS[c]), ['PLEASANT', 'COSY', 'EXCEPTIONALLY COSY']);
  for (const pace of ['trial', 'real']) {
    const n = { cool: 0, steady: 0, warm: 0 }, order = []; let was;
    for (let s = 0; s < ROUND[pace]; s += ROUND[pace] / 900) { const c = coreAt(s * 1000, ROUND[pace]); n[c.now]++; assert(c.heat >= 0 && c.heat < 1); if (c.now !== was) order.push(was = c.now); }
    for (const c of CORES) assert(Math.abs(n[c] - 300) <= 1, pace + ' ' + c); assert.deepEqual(order, CORES);
  }
  // A quarter of an hour at the same time every day, whenever that is: all three within the week.
  for (let hour = 0; hour < 24; hour += 0.5) { const met = new Set(); for (let day = 0; day < 7; day++) met.add(coreAt((day * 24 + hour) * 3600e3, ROUND.real).now); assert.equal(met.size, 3, `always at ${hour}`); }
});

test('a few only bite in one condition, all the others always, and there is something of every rarity in each', () => {
  assert.deepEqual(ONLY, { mackerel: 'cool', eel: 'cool', koi: 'steady', committee: 'steady', carp: 'warm', lampfish: 'warm' });
  const r = seeded(21);
  for (const core of CORES) {
    assert.equal(biting(core).length, 16); for (const rarity of Object.keys(ODDS.real)) assert(biting(core, rarity).length);
    for (let i = 0; i < 20000; i++) { const { kind } = decide(r, { core }); assert((ONLY[kind] ?? core) === core, `${kind} while ${core}`); }
  }
});

test('the odds: by rarity, the same whatever the core does, and shared equally by those that bite', () => {
  const r = seeded(1), n = 60000;
  for (const pace of ['trial', 'real']) for (const core of CORES) {
    assert(Math.abs(Object.values(ODDS[pace]).reduce((a, b) => a + b, 0) - 100) < 1e-9);
    const got = {}, by = {}; for (let i = 0; i < n; i++) { const { kind } = decide(r, { core, odds: ODDS[pace] }); got[kind] = (got[kind] ?? 0) + 1; by[CATCHES[kind].rarity] = (by[CATCHES[kind].rarity] ?? 0) + 1; }
    for (const [rarity, odds] of Object.entries(ODDS[pace])) {
      assert(Math.abs(by[rarity] / n - odds / 100) < 0.008, `${pace} ${core} ${rarity}`);
      const here = biting(core, rarity); for (const k of here) assert(Math.abs(got[k] / n - odds / 100 / here.length) < 0.006, `${pace} ${core} ${k}`);
    }
  }
});

test('how long it takes to meet them', () => {
  // Somebody who keeps casting: 14 seconds a round for a common one, up to 40 for a very rare one, the card included.
  const r = seeded(22), long = { common: 11, uncommon: 15, rare: 24, 'very rare': 36 };
  const meet = (pace, tries, enough) => Array.from({ length: tries }, () => { const s = new Set(); let t = r() * ROUND[pace], from = t, casts = 0, at20; while (s.size < enough) { const { kind } = decide(r, { core: coreAt(t * 1000, ROUND[pace]).now, odds: ODDS[pace] }); s.add(kind); casts++; if (casts === 20) at20 = s.size; t += long[CATCHES[kind].rarity]; } return { min: (t - from) / 60, casts, at20 }; });
  const trial = meet('trial', 800, 20), half = (a) => pct(a, 0.5);
  const kinds20 = half(trial.map((x) => x.at20)), all = half(trial.map((x) => x.min)), casts = half(trial.map((x) => x.casts));
  if (look) console.log('trying out: after 20 casts', kinds20, 'different ones; all twenty after', casts, 'casts,', all.toFixed(0), 'min (half of all tries)');
  assert(kinds20 >= 11, 'a good many in twenty casts'); assert(all < 60);
  // For real, five minutes a day, always at the same time.
  const days = Array.from({ length: 300 }, () => { const s = new Set(), hour = r() * 24; for (let day = 0; ; day++) { for (let t = 0; t < 300;) { const { kind } = decide(r, { core: coreAt((day * 86400 + hour * 3600 + t) * 1000, ROUND.real).now, odds: ODDS.real }); s.add(kind); t += long[CATCHES[kind].rarity]; } if (s.size === 20) return day + 1; } });
  if (look) console.log('for real, five minutes a day: all twenty after', half(days), 'days (half of all players), nine in ten by day', pct(days, 0.9));
});

test('from the cast to the catch as long as it should be, for somebody who plays it well', () => {
  const r = seeded(2), times = {}, short = [], known = new Set(KINDS);
  for (let i = 0; i < 14000; i++) {
    const kind = KINDS[i % KINDS.length], res = play(new Round(known, () => true, () => decide(r, { kind })), goodHand(r));
    assert(res.seen.includes('landed'), 'a good hand lands everything');
    const { rarity } = CATCHES[res.cast.kind];
    (times[res.cast.kind + (res.cast.legend ? ' (legend)' : '')] ??= { rarity, legend: res.cast.legend, all: [] }).all.push(res.time);
  }
  for (const [k, { rarity, legend, all }] of Object.entries(times)) {
    const [from, to] = legend ? LEGEND.time : TIME[rarity], inside = all.filter((t) => t >= from - 0.3 && t <= to + 0.3).length / all.length;
    if (look) console.log(k.padEnd(22), String(all.length).padStart(5), 'should be', from + ' to ' + to, ' is', pct(all, 0.02).toFixed(1), 'to', pct(all, 0.98).toFixed(1), ' half by', pct(all, 0.5).toFixed(1), ' inside', (100 * inside).toFixed(0) + '%');
    if (inside <= 0.95) short.push(`${k}: ${(100 * inside).toFixed(0)}% inside ${from} to ${to}`);
  }
  assert.deepEqual(short, []);
  for (const k of KINDS) assert.equal(!!times[k + ' (legend)'], CATCHES[k].rarity === 'common', 'now and then a common one fights hard, and only those: ' + k);
});

test('the line slips, it never breaks: whoever only holds on, or lets go too often, still lands it', () => {
  const r = seeded(3);
  for (let i = 0; i < 3000; i++) {
    const hold = play(new Round(new Set(), () => true, () => decide(r)), (round) => round.phase === 'bite' || round.phase === 'reel');
    assert(hold.seen.includes('landed'));
    if (hold.cast.pulls.some((p) => p.strength >= 0.8 && p.seconds > 0.8)) assert(hold.seen.includes('slip'), 'holding on through a hard pull slips');
    const nervous = play(new Round(new Set(), () => true, () => decide(r)), (round, t) => round.phase === 'bite' || (round.phase === 'reel' && t % 0.7 < 0.3));
    assert(nervous.seen.includes('landed'));
  }
  // The better hand is the quicker one.
  const c = { ...decide(r, { kind: 'director' }), occupant: undefined };
  const well = play(new Round(new Set(), () => true, () => c), goodHand(r)), stubborn = play(new Round(new Set(), () => true, () => c), (round) => round.phase === 'bite' || round.phase === 'reel');
  if (look) console.log('one Director-General: played well', well.time.toFixed(1), 's, only holding on', stubborn.time.toFixed(1), 's');
  assert(stubborn.time > well.time);
});

test('it takes some skill: holding on costs line, and a slow hand misses bites', () => {
  const holds = (round) => round.phase === 'bite' || round.phase === 'reel', both = {}, soft = [];
  const r = seeded(9), h = seeded(10);
  for (let i = 0; i < 8000; i++) {
    const c = { ...decide(r, { kind: KINDS[i % KINDS.length] }), occupant: undefined }, key = c.legend ? 'legend' : c.kind, b = both[key] ??= { well: 0, hold: 0, n: 0, slipped: 0, late: 0, pulled: 0 };
    const well = play(new Round(new Set(), () => true, () => c), goodHand(h)), hold = play(new Round(new Set(), () => true, () => c), holds);
    b.n++; b.pulled += c.pulls.length > 0; b.slipped += hold.seen.includes('slip'); b.well += well.time - BEAT.flight - c.wait; b.hold += hold.time - BEAT.flight - c.wait;
    // Somebody who takes 0.5 to 1.1 seconds to strike.
    const slow = 0.5 + 0.6 * h(); let since; const late = play(new Round(new Set(), () => true, () => c), (round, t) => { if (round.phase !== 'bite') { since = undefined; return round.phase === 'reel'; } since ??= t; return t - since >= slow; });
    b.late += late.seen.includes('late');
  }
  for (const [k, b] of Object.entries(both)) {
    const longer = b.hold / b.well;
    if (look) console.log(k.padEnd(11), 'on the line: played well', (b.well / b.n).toFixed(1), 's, only holding on', (b.hold / b.n).toFixed(1), 's (x' + longer.toFixed(2) + '), slips', (100 * b.slipped / b.n).toFixed(0) + '%, a slow hand misses', (100 * b.late / b.n).toFixed(0) + '%');
    assert(b.pulled === b.n, k + ' always pulls at least once');
    if (longer <= (CATCHES[k]?.rarity === 'common' ? 1.15 : 1.35)) soft.push(k + ' x' + longer.toFixed(2));
  }
  assert.deepEqual(soft, [], 'holding on costs time');
  assert(BITE.common > BITE.uncommon && BITE.uncommon > BITE['very rare'] && BITE['very rare'] >= 0.6, 'the rarer, the shorter, but never too short for a hand');
});

test('too early lifts the float, too late loses nothing, and he can cast again at once', () => {
  const r = seeded(4);
  for (let i = 0; i < 500; i++) {
    const c = { ...decide(r), occupant: undefined }, round = new Round(new Set(), () => true, () => c), seen = [];
    round.press(); round.release();
    while (round.phase !== 'wait') round.tick(DT);
    round.press(); round.release(); seen.push(...round.tick(DT));
    assert(seen.includes('early') && round.phase === 'wait' && round.settling > 0);
    let t = 0; while (round.phase === 'wait') { round.tick(DT); t += DT; }
    assert(round.phase === 'bite' && Math.abs(t - c.wait - BEAT.settle) < 0.1, 'it settles, then bites as before');
    t = 0; while (round.phase === 'bite') { seen.push(...round.tick(DT)); t += DT; }
    assert(seen.includes('late') && Math.abs(t - c.bite) < 0.05 && round.label === 'Cast' && round.live);
    round.press(); assert.equal(round.phase, 'cast');
  }
});

test('the button: Cast, Strike, Reel, and Cast; the first of a kind is inspected in full, after that it can be skipped', () => {
  const r = seeded(5), known = new Set(), c = { ...decide(r), occupant: undefined }, round = new Round(known, () => true, () => c), says = [];
  const step = () => { if (says.at(-1) !== round.label) says.push(round.label); return round.tick(DT); };
  const land = () => { const hand = goodHand(r); for (let t = 0; round.phase !== 'land'; t += DT) { const d = hand(round, t); if (d !== round.held) d ? round.press() : round.release(); step(); } round.release(); };
  step(); round.press(); round.release(); land();
  assert(round.fresh);
  let t = 0; while (round.phase !== 'card') { round.press(); round.release(); assert(['land', 'inspect'].includes(round.phase), 'no casting past a first inspection'); step(); t += DT; }
  assert(Math.abs(t - BEAT.land - BEAT.inspect) < 0.1 && known.has(c.kind));
  step(); assert.deepEqual(says, ['Cast', 'Strike', 'Reel', 'Cast']);
  round.press(); round.release(); assert.equal(round.phase, 'cast');
  land(); assert(!round.fresh);
  round.press(); round.release(); assert.equal(round.phase, 'land', 'not by a thumb still tapping');
  while (round.t < BEAT.skip) step();
  round.press(); assert.equal(round.phase, 'cast');
});

test('getting up works at any moment', () => {
  const r = seeded(6), round = new Round(new Set(), () => true, () => decide(r)), hand = goodHand(r);
  for (let i = 0; i < 3000; i++) {
    if (round.label === 'Cast' && round.live) { round.press(); round.release(); }
    const stop = r() * 1500;
    for (let k = 0; k < stop; k++) { const d = hand(round, k * DT); if (d !== round.held) d ? round.press() : round.release(); round.tick(DT); }
    round.stop();
    assert(round.phase === 'ready' && !round.cast && !round.held && !round.tension && round.label === 'Cast' && round.live && !round.tick(DT).length);
  }
});

test('the occupant passes now and then, whatever is on the line, and is never caught', () => {
  const r = seeded(7); let passes = 0; const n = 4000, kinds = {};
  for (let i = 0; i < n; i++) {
    const c = decide(r), round = new Round(new Set(), () => true, () => c), seen = [], before = { ...c };
    round.press(); round.release();
    for (let t = 0; t < 120 && !['land', 'ready'].includes(round.phase); t += DT) {
      if (round.phase === 'occupant') { round.press(); assert.equal(round.phase, 'occupant', 'striking does nothing'); round.release(); }
      const down = round.phase === 'bite' || (round.phase === 'reel' && !round.pull);
      if (down !== round.held) down ? round.press() : round.release();
      seen.push(...round.tick(DT));
    }
    if (seen.includes('occupant')) { passes++; kinds[c.kind] = 1; assert(seen.includes('passed') && seen.indexOf('passed') < seen.indexOf('bite') && seen.includes('landed')); }
    assert(KINDS.includes(round.cast.kind)); assert.deepEqual({ ...round.cast }, before, 'the same catch as before he came');
  }
  if (look) console.log('the occupant came by on', (100 * passes / n).toFixed(1) + '% of casts');
  assert(Math.abs(passes / n - OCCUPANT.chance) < 0.015); assert(Object.keys(kinds).length >= 12);
  assert(!Object.values(CATCHES).some((c) => /occupant|metre/i.test(c.name)));
  // Already swimming by himself: he isn't asked twice at once.
  const c = { ...decide(r), occupant: 0.3 }, round = new Round(new Set(), () => false, () => c); round.press();
  const seen = []; while (round.phase !== 'bite') seen.push(...round.tick(DT));
  assert(!seen.includes('occupant'));
});

test('lengths: each its own, big ones rare', () => {
  const r = seeded(8), n = 40000;
  for (const k of KINDS) {
    const all = Array.from({ length: n }, () => length(k, r)), { usual, from, to } = SIZE[k], big = all.filter((x) => x >= usual * 1.5).length / n;
    if (look) console.log(k.padEnd(11), 'half by', pct(all, 0.5), 'cm, one in ten over', pct(all, 0.9), ', one in a hundred over', pct(all, 0.99), ', the longest of', n, all.at(-1));
    assert(all.every((x) => x >= from && x <= to)); assert(Math.abs(pct(all, 0.5) - usual) < usual * 0.03 && big < 0.04);
  }
});

test('a word on the size: right for the length, short enough for the card, and not always the same one', () => {
  const r = seeded(11), n = 20000;
  for (const k of KINDS) {
    const got = {}, { from, to } = SIZE[k];
    for (let i = 0; i < n; i++) { const w = remark(k, length(k, r)); got[w] = (got[w] ?? 0) + 1; }
    for (let cm = from; cm <= to; cm = Math.round(cm * 10 + 1) / 10) { const w = remark(k, cm); assert(w && w.length <= 52, `${k} ${cm}: ${w}`); assert.equal(w, remark(k, cm)); }
    const share = (re) => Object.entries(got).filter(([w]) => re.test(w)).reduce((s, [, c]) => s + c, 0) / n;
    if (look) for (const [w, c] of Object.entries(got).sort((a, b) => b[1] - a[1])) console.log(k.padEnd(11), (100 * c / n).toFixed(1).padStart(5) + '%', w.replace(/[^ -~]/g, "'")); // (node's test runner trips over ’ and “ in what's printed)
    if (k === 'wellington' || k === 'rightBoot') { assert(Object.keys(got).length === 3 && Object.keys(got).every((w) => /^Size nine\./.test(w))); continue; }
    for (const w of Object.keys(got)) assert(/^(Tiny|Small|Smallish|A little short|On the small side|Usual|Regular|Average|Big|Large|Larger|Long|Very large|A giant)\b/.test(w), 'says the size first: ' + w);
    assert(share(/^A giant/) > 0.003 && share(/^A giant/) < 0.02, k + ': a giant is about one in a hundred');
    assert(share(/^Tiny/) > 0.05 && share(/^Tiny/) < 0.11); assert(/^A giant/.test(remark(k, to)) && /^Tiny/.test(remark(k, from)));
    assert(Object.keys(got).length >= 8, k + ' has a few to say');
    assert(share(/she said/) > 0.008 && share(/she said/) < 0.03, k + ': the rare one is rare, and does come');
  }
});

test("the pool's light is the core's: its own green while it's steady, blue and amber for the other two, and slowly from one to the next", () => {
  let was = glowAt(0.9999); for (let k = 0; k <= 5000; k++) {
    const heat = (k % 5000) / 5000, g = glowAt(heat), { now } = coreAt(heat * 1000 * 100, 100), edge = Math.min(...[0, 1 / 3, 2 / 3, 1].map((e) => Math.abs(heat - e)));
    assert.ok(g.cool >= 0 && g.warm >= 0 && g.cool + g.warm <= 1.0001); assert.ok(Math.abs(g.cool - was.cool) < 0.02 && Math.abs(g.warm - was.warm) < 0.02, 'never at once'); was = g;
    if (edge > 0.021) assert.deepEqual(g, { cool: now === 'cool' ? 1 : 0, warm: now === 'warm' ? 1 : 0 }, `${heat}`); else if (edge > 0.001) assert.ok({ cool: g.cool, warm: g.warm, steady: 1 - g.cool - g.warm }[now] > 0.5, `mostly the right one at ${heat}`);
  }
});
