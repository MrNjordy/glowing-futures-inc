// What somebody asked for, when the line goes in the middle of it: a click on "Continue here" is
// for the tab it was asked about and no later one, counts once however its answer is lost, and
// nobody waits because of a line that is long dead. And Back, pressed before all that, is over.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { store } from './harness-more.mjs';
import { Page, Screen } from './screen.mjs';
import { Street } from './page.mjs';

const breathe = () => new Promise((ok) => setImmediate(ok));
const go = async (s, ms, each) => { for (let left = ms; left > 0; left -= 50) { await breathe(); s.go(Math.min(50, left), each); } await breathe(); };
const until = async (s, what, ms = 10_000) => { for (let t = 0; !what(); t += 17) { assert.ok(t < ms, 'never: ' + what); await breathe(); s.go(1000 / 60); } };
const street = async (...names) => { const s = new Street(new store.MemoryStore()), pages = names.map((n) => new Page(s, n)); await until(s, () => pages.every((p) => p.at)); return [s, ...pages]; };
const last = (p) => p.phases.at(-1)?.[0], all = (...pages) => pages.map(last), tab = (s, o = {}) => Object.assign(new Page(s, 'alice'), o);
const restart = async (s, how) => { if (how === 'stop') s.gate.stop(); s.asleep = true; const were = s.pages.map((p) => p.down); for (const p of s.pages) { p.down = true; p.wire?.cut(); } await go(s, 1500); s.start(); s.next = s.t + 100; s.asleep = false; s.pages.forEach((p, i) => { p.down = were[i]; }); };
/** Whenever a tab asks for the place, the one that has it is the one its last click was about. */
const taken = (p, from) => p.phases.filter(([x, t]) => x === 'taken' && t > from).length;

describe('a click is for the tab it was asked about', { concurrency: 4 }, () => {
  for (const [slow, quick] of [[150, 0], [0, 150], [300, 0], [0, 0], [150, 150]]) test(`two click one after the other, ${slow} and ${quick} ms away: whoever is in stays in`, async () => {
    // Both old questions, both fresh ones, and one of each.
    for (const [first, wait] of [[600, 4200], [600, 1200], [2600, 1500]]) for (const gap of [0, 50, 150, 400]) {
      const [s] = await street('alice'); await go(s, first); const b = tab(s, { delay: slow }), c = tab(s, { delay: quick }); await until(s, () => last(b) === 'taken' && last(c) === 'taken'); await go(s, wait);
      b.session.continueHere(); await go(s, gap); c.session.continueHere(); const wins = []; await go(s, 9000, () => { for (const p of [b, c]) if (last(p) === 'here' && wins.at(-1) !== p) wins.push(p); });
      const what = `asked for ${wait} ms, ${gap} ms between`; assert.equal(wins.length, 1, `${what}: ${wins.length} had it in turn`); const other = wins[0] === b ? c : b; assert.equal(last(wins[0]), 'here', what); assert.ok(['taken', 'replaced'].includes(last(other)), what);
      other.session.continueHere(); await go(s, 4000); if (last(other) === 'taken') { other.session.continueHere(); await go(s, 4000); } assert.deepEqual(all(other, wins[0]), ['here', 'replaced'], what + ': asked again, and chosen');
    }
  });

  test('the same from a tab that was replaced: its click is for the one that replaced it', async () => {
    const [s, a] = await street('alice'); await go(s, 500); const b = tab(s); await go(s, 500); b.session.continueHere(); await go(s, 1000); const c = tab(s); await go(s, 1000); assert.deepEqual(all(a, b, c), ['replaced', 'here', 'taken']); a.delay = 150;
    a.session.continueHere(); await go(s, 50); c.session.continueHere(); await go(s, 8000); assert.deepEqual(all(a, c), ['taken', 'here']);
    a.session.continueHere(); await go(s, 3000); assert.deepEqual(all(a, c), ['here', 'replaced']);
  });

  for (const how of ['stop', 'kill']) test(`a click about the tab from before the server went (${how}) takes nothing from whoever is in after it`, async () => {
    const [s, a] = await street('alice'); await go(s, 500); const b = tab(s); await go(s, 4000); assert.equal(last(b), 'taken'); await restart(s, how); await go(s, 6000); assert.deepEqual(all(a, b), ['here', 'taken']);
    const from = s.t; b.session.continueHere(); await go(s, 4000); assert.deepEqual(all(a, b), ['here', 'taken']); assert.equal(taken(b, from), 1, 'asked again');
    b.session.continueHere(); await go(s, 3000); assert.deepEqual(all(a, b), ['replaced', 'here']);
  });

  test('the same tab back after a cut is still the one he was asked about: one click', async () => {
    const [s, a] = await street('alice'); await go(s, 500); const b = tab(s); await go(s, 4000); a.wire.cut(); await go(s, 2000); assert.deepEqual(all(a, b), ['here', 'taken']); b.session.continueHere(); await go(s, 3000); assert.deepEqual(all(a, b), ['replaced', 'here']);
    // And while it is on its way back, whichever is first.
    for (let wait = 0; wait <= 600; wait += 50) { const [s, a] = await street('alice'); a.delay = 60; await go(s, 500); const b = tab(s); await go(s, 1000); a.wire.cut(); await go(s, wait); const from = s.t; b.session.continueHere(); await go(s, 5000); assert.equal(last(b), 'here', `${wait}`); assert.equal(taken(b, from), 0, `${wait}`); assert.ok(['taken', 'replaced'].includes(last(a))); }
  });
});

describe('a click whose answer is lost', { concurrency: 4 }, () => {
  test('the line died a moment before he clicked, or long before: one click is enough', async () => {
    for (const delay of [0, 100]) for (const wait of [0, 100, 1000, 2600, 2900, 3000, 3100, 8000]) {
      const [s, a] = await street('alice'); await go(s, 800); const b = tab(s, { delay }); await go(s, 500); assert.equal(last(b), 'taken'); b.wire.quiet = true; await go(s, wait);
      const from = s.t; b.session.continueHere(); await go(s, 9000); assert.deepEqual(all(a, b), ['replaced', 'here'], `${delay} ms, ${wait} ms after it died`); assert.equal(taken(b, from), 0); assert.ok(b.phases.at(-1)[1] - from < 5000, `${b.phases.at(-1)[1] - from} ms`);
    }
    // And if the next line goes too, before anything could be asked on it.
    const [s, a] = await street('alice'); await go(s, 800); const b = tab(s); await go(s, 5000); b.session.continueHere(); b.wire?.cut(); await until(s, () => b.opened === 2); b.wire.cut(); await go(s, 3000); assert.deepEqual(all(a, b), ['replaced', 'here']);
  });

  test('it was done, and he never heard: the other tab stops, and this one is in all the same', async () => {
    let done = 0; for (const how of ['cut', 'silence']) for (let wait = 20; wait <= 600; wait += 20) {
      const [s, a] = await street('alice'); await go(s, 800); const b = tab(s, { delay: 100 }); await go(s, 800); const from = s.t; b.session.continueHere(); await go(s, wait); if (how === 'cut') b.wire.cut(); else b.wire.quiet = true;
      if (!b.kept && s.log.filter((e) => e.type === 'in').length > 1) done++;
      await go(s, 9000); assert.deepEqual(all(a, b), ['replaced', 'here'], `${how} after ${wait}`); assert.equal(taken(b, from), 0, `${how} after ${wait}: asked about himself`); assert.ok(b.placed.every((p) => !p.fresh));
    }
    assert.ok(done >= 8, `${done}`);
  });

  test('and if somebody else is in by the time he can ask again, that one stays', async () => {
    for (const how of ['before', 'after']) { // his first click got there, or it didn't
      const [s, a] = await street('alice'); await go(s, 800); const c = tab(s), b = tab(s, { delay: 100 }); await go(s, 800); if (how === 'before') b.wire.quiet = true; b.session.continueHere(); if (how === 'after') { await go(s, 180); b.wire.quiet = true; } await go(s, 400);
      if (last(c) === 'taken') c.session.continueHere(); await go(s, 500); if (last(c) === 'taken') { c.session.continueHere(); await go(s, 500); } assert.equal(last(c), 'here', how); await go(s, 12_000); assert.deepEqual(all(a, b, c), ['replaced', 'taken', 'here'], how);
    }
  });

  test('a click does not stand for ever: after a long time without a line he is asked', async () => {
    const [s, a] = await street('alice'); await go(s, 800); const b = tab(s); await go(s, 500); b.wire.quiet = true; b.session.continueHere(); await go(s, 500); b.down = true; await go(s, 60_000); b.down = false; await go(s, 12_000); assert.deepEqual(all(a, b), ['here', 'taken']);
  });
});

describe('timers that run late', { concurrency: 4 }, () => {
  /** B is asked about A, who is cut and just coming back as he clicks: refused once, so B waits a moment to ask again. From the click on, B's timers wait for `run`. */
  const waiting = async () => {
    const [s, a] = await street('alice'); await go(s, 600); const b = tab(s); await go(s, 550); a.wire.cut(); await go(s, 1300); assert.deepEqual(all(a, b), ['here', 'taken']);
    const held = [], at = s.t, n = b.sent.length; b.timer = (f, ms) => held.push({ f, at: s.t + ms }); b.session.continueHere(); await go(s, 300);
    const asked = () => b.sent.slice(n).filter((m) => m.type === 'takeover').length; assert.equal(asked(), 1); assert.equal(held.length, 2); assert.equal(last(b), 'joining');
    return { s, a, b, asked, run: (late, turned) => { s.t = at + late; b.timer = Page.prototype.timer; held.sort((x, y) => (x.at - y.at) * (turned ? -1 : 1)); for (const { f } of held) f(); } };
  };

  for (const late of [300, 19_999]) test(`the second try ${late} ms after the click: it still counts`, async () => {
    const { s, a, b, asked, run } = await waiting(); if (late > 300) await go(s, late - 400); run(late); assert.equal(asked(), 2); await go(s, 3000); assert.deepEqual(all(a, b), ['replaced', 'here']);
  });

  for (const late of [20_000, 20_001, 21_800, 50_000]) for (const turned of [false, true]) test(`the second try ${late} ms after the click${turned ? ', the line given up first' : ''}: too late, he is asked again`, async () => {
    const { s, a, b, asked, run } = await waiting(); await go(s, late - 400); const { self } = a.session, n = b.opened; run(late, turned); assert.equal(asked(), 1); if (!turned) assert.equal(last(b), 'taken', 'at once');
    await go(s, 10_000); assert.deepEqual(all(a, b), ['here', 'taken']); assert.equal(asked(), 1); assert.equal(b.opened, n + (turned ? 1 : 0), 'and nothing is tried'); assert.equal(a.session.self, self);
    // And a new click is enough.
    const from = s.t; b.session.continueHere(); await go(s, 4000); assert.deepEqual(all(a, b), ['replaced', 'here']); assert.equal(taken(b, from), 0);
  });
});

describe('the world stands still while a tab comes back twice', { concurrency: 4 }, () => {
  /** In as the world has it, on a line that says nothing more; the next goes just after his hello, by a cut or without a word, and the one after comes before the world has looked at either. */
  const twice = async (s, p, n, how) => { const said = p.sent.length; s.asleep = true; await until(s, () => p.opened > n); await until(s, () => p.sent.length > said); await go(s, 50); if (how === 'cut') p.wire.cut(); else p.wire.quiet = true; await until(s, () => p.opened > n + 1); await go(s, 100); const { opened } = p; s.asleep = false; s.next = s.t; return opened; };

  for (const how of ['cut', 'silence']) test(`by his secret, the one before the last (${how}): the same place, in the same room, and no new start`, async () => {
    const [s, a] = await street('alice'); await go(s, 500); await Promise.all([a.travel('west'), go(s, 3000)]); assert.equal(a.room, 'west'); await go(s, 500); const { self } = a.session, { kept } = a, first = a.opened, n = a.placed.length, ins = () => s.log.filter((e) => e.type === 'in').length, was = ins();
    a.delay = 100; a.wire.cut(); await until(s, () => a.opened > first); await until(s, () => ins() > was); a.wire.quiet = true; a.delay = 0; assert.equal(a.kept, kept, 'done, and he never heard');
    await twice(s, a, a.opened, how); await go(s, 8000);
    assert.equal(last(a), 'here'); assert.deepEqual([a.session.room, a.session.self], ['west', self]); assert.deepEqual(a.placed.slice(n).filter((p) => p.fresh), []); assert.ok(!a.heard.some((t) => t.startsWith('{"type":"gone"'))); assert.ok(!a.phases.some(([p]) => p === 'taken'));
  });

  for (const how of ['cut', 'silence']) test(`by a new ticket, after a click that was done (${how}): in, and never asked about himself`, async () => {
    const [s, a] = await street('alice'); await go(s, 800); const b = tab(s, { delay: 100 }), ins = () => s.log.filter((e) => e.type === 'in').length; await go(s, 800); assert.equal(last(b), 'taken'); const was = ins(), from = s.t;
    b.session.continueHere(); await until(s, () => ins() > was); b.wire.quiet = true; b.delay = 0; assert.equal(b.kept, undefined, 'done, and he never heard');
    await twice(s, b, b.opened, how); await go(s, 8000);
    assert.deepEqual(all(a, b), ['replaced', 'here']); assert.equal(taken(b, from), 0, 'asked about himself');
  });
});

describe('told of a new start, and only of that', { concurrency: 4 }, () => {
  const ins = (s) => s.log.filter((e) => e.type === 'in').length, stay = (s) => s.world.occupation('mock-alice', true);
  /** A was in West, B has the place, and A clicks to have it back: its line goes `wait` ms after it has asked, by a cut or in silence. B is gone for good. */
  const clicked = async (wait, how, delay = 100) => {
    const [s, a] = await street('alice'); await go(s, 500); await Promise.all([a.travel('west'), go(s, 3000)]); const { self } = a.session, was = stay(s), b = tab(s); await go(s, 500); b.session.continueHere(); await go(s, 1000); assert.deepEqual(all(a, b), ['replaced', 'here']);
    a.delay = delay; a.session.continueHere(); const n = ins(s); await until(s, () => a.sent.at(-1).type === 'takeover'); await go(s, wait); const done = ins(s) > n; b.down = a.down = true; b.wire?.cut(); if (how === 'cut') a.wire.cut(); else a.wire.quiet = true; a.delay = 0; assert.equal(a.told.length, 0); return { s, a, b, self, was, done };
  };

  for (const how of ['cut', 'silence']) test(`"Continue here", and the line goes (${how}): back in time he is told nothing, too late he is told once`, async () => {
    const seen = new Set(); for (const wait of [0, 50, 150, 200, 250, 300]) for (const away of [4500, 45_000]) {
      const { s, a, self, was, done } = await clicked(wait, how); if (last(a) === 'here') continue; seen.add(done); await go(s, away); a.down = false; await go(s, 12_000); const what = `${how} after ${wait}, away ${away}, ${done ? 'done' : 'not done'}`; assert.equal(last(a), 'here', what);
      const same = stay(s) === was; assert.equal(same, away < 15_000, what); assert.deepEqual([a.session.room, a.session.self === self, a.told.length], same ? ['west', true, 0] : ['lobby', false, 1], what);
      // And cut again a moment later, it is no news any more.
      a.wire.cut(); await go(s, 3000); assert.equal(last(a), 'here'); assert.equal(a.told.length, same ? 0 : 1, what);
    } assert.deepEqual([...seen].sort(), [false, true], 'both before and after it was done');
  });

  test('a new start whose answer is lost, once or more: told when he hears of it, and once', async () => {
    let lost = 0; for (const how of ['cut', 'silence']) for (const first of [false, true]) for (let wait = 60; wait <= 560; wait += 20) {
      const [s, a] = await street('alice'); await go(s, 500); await Promise.all([a.travel('west'), go(s, 3000)]); const was = stay(s); a.down = true; a.wire.cut(); await go(s, 20_000); if (first) a.kept = undefined;
      a.delay = 100; const n = a.opened, k = ins(s), told = a.told.length; a.down = false; await until(s, () => a.opened > n + (first ? 0 : 1)); await go(s, wait); if (last(a) === 'here') continue; if (how === 'cut') a.wire?.cut(); else if (a.wire) a.wire.quiet = true; if (ins(s) > k) lost++;
      await go(s, 14_000); const what = `${how} after ${wait}`; assert.equal(last(a), 'here', what); assert.notEqual(stay(s), was); assert.equal(a.room, 'lobby'); assert.equal(a.told.length - told, 1, what);
      a.wire.cut(); await go(s, 3000); assert.equal(a.told.length - told, 1, what);
    } assert.ok(lost >= 8, `${lost}`);
  });

  test('the line goes between "a new start" and the room: told once he is in, and not of the next tab\'s', async () => {
    for (const other of [false, true]) {
      const [s, a] = await street('alice'); await go(s, 500); await Promise.all([a.travel('west'), go(s, 3000)]); a.down = true; a.wire.cut(); await go(s, 20_000); const was = a.kept, n = a.placed.length, open = a.open.bind(a);
      // Only the secret arrives, and his `ready` with it.
      a.open = () => { const w = open(); let on; Object.defineProperty(w, 'onmessage', { get: () => on, set: (f) => { on = f && ((e) => { f(e); if (a.kept && a.kept !== was) { a.open = open; a.down = other; w.onmessage = null; s.later(() => w.cut(), 20); } }); } }); return w; };
      a.down = false; await until(s, () => a.kept && a.kept !== was, 12_000); assert.equal(a.placed.length, n);
      if (other) { await go(s, 500); const b = tab(s); await go(s, 500); b.session.continueHere(); await go(s, 1000); assert.equal(last(b), 'here'); await Promise.all([b.travel('west'), go(s, 3000)]); a.down = false; await go(s, 8000); assert.equal(last(a), 'taken'); a.session.continueHere(); }
      await go(s, 4000); assert.equal(last(a), 'here'); assert.equal(a.session.room, other ? 'west' : 'lobby'); assert.equal(a.told.length, other ? 0 : 1);
    }
  });

  test('in for the first time, he is told nothing, even if the world never hears that he is', async () => {
    for (const how of ['cut', 'silence']) for (let wait = 0; wait <= 600; wait += 20) {
      const s = new Street(new store.MemoryStore()), a = tab(s, { delay: 100 }); a.open = ((open) => () => { const w = open(), { send } = w; if (a.opened === 1) w.send = (t) => { if (!t.includes('"ready"')) send(t); }; return w; })(a.open.bind(a));
      await go(s, 200 + wait); if (how === 'cut') a.wire?.cut(); else if (a.wire) a.wire.quiet = true; await go(s, 14_000); assert.equal(last(a), 'here', `${how} after ${200 + wait}`); assert.equal(a.told.length, 0, `${how} after ${200 + wait}`);
    }
  });

  test('another tab\'s new start, taken over by a click, is no news: he asked for that one', async () => {
    const [s, a] = await street('alice'); await go(s, 500); const b = tab(s); await go(s, 500); b.session.continueHere(); await go(s, 1000); b.down = true; b.wire.cut(); await go(s, 20_000); b.down = false; await go(s, 9000); assert.equal(b.told.length, 1); await Promise.all([b.travel('west'), go(s, 3000)]);
    a.session.continueHere(); await go(s, 3000); if (last(a) === 'taken') { a.session.continueHere(); await go(s, 3000); } assert.deepEqual(all(a, b), ['here', 'replaced']); assert.equal(a.session.room, 'west'); assert.equal(a.told.length, 0);
  });
});

describe('a bad line, and an answer now and then', { concurrency: 4 }, () => {
  /** Every other time, the line goes just after he has asked to come in: the world has heard him, and he not the world. */
  const flaky = (s, p) => { p.delay = 60; const open = p.open.bind(p); let n = 0; p.open = () => { const w = open(); if (p.down) return w; const odd = ++n % 2 === 1; if (odd) { const { send } = w; w.send = (t) => { send(t); if (t.includes('"hello"')) s.later(() => { w.cut(); w.onmessage = null; }, 70); }; } return w; }; };

  test('another tab has the place: he is asked the first time he hears so', async () => {
    const [s, a] = await street('alice'); await go(s, 500); const b = new Page(s, 'alice'); flaky(s, b); const from = s.t; await go(s, 6000); assert.deepEqual(all(a, b), ['here', 'taken']); assert.ok(b.phases.at(-1)[1] - from < 2000, `${b.phases.at(-1)[1] - from} ms`);
    const n = b.opened; await go(s, 120_000); assert.equal(b.opened, n, 'and tries nothing'); assert.equal(a.opened, 1);
  });

  test('somebody took the place while he was away: he hears it once, lets go of his secret, and is asked', async () => {
    const [s, a] = await street('alice'); await go(s, 500); a.down = true; a.wire.cut(); await go(s, 500); const b = tab(s); await until(s, () => last(b) === 'taken'); b.session.continueHere(); await until(s, () => last(b) === 'here'); await go(s, 500);
    flaky(s, a); a.down = false; const gone = () => a.heard.filter((t) => t.startsWith('{"type":"gone"')).length; await go(s, 15_000); assert.deepEqual(all(a, b), ['taken', 'here']); assert.ok(gone() <= 2, 'once on a line that went, once heard'); assert.equal(a.kept, undefined); await go(s, 120_000); assert.equal(b.opened, 1);
  });

  test('one lost hello does not hide a real question', async () => {
    for (const how of ['cut', 'silence']) { const [s, a] = await street('alice'); await go(s, 500); const b = tab(s, { delay: 100 }), from = s.t; await go(s, 120); if (how === 'cut') b.wire.cut(); else b.wire.quiet = true; await until(s, () => last(b) === 'taken', 20_000); const took = s.t - from; assert.ok(took < (how === 'cut' ? 1500 : 7500), `${how}: ${took} ms`); assert.equal(last(a), 'here'); }
  });

  test('his place, on a line that is dead and nobody has noticed: his again at once, by his own secret', async () => {
    let lost = 0; for (let wait = 20; wait <= 560; wait += 10) { const [s, a] = await street('alice'); a.delay = 100; await go(s, 1000); const { self } = a.session, { kept } = a, n = a.opened, ins = () => s.log.filter((e) => e.type === 'in').length, was = ins(); a.wire.cut(); await until(s, () => a.opened > n); await go(s, wait); a.wire.quiet = true; if (a.kept === kept && ins() > was) lost++;
      const from = s.t; await go(s, 1000); await until(s, () => last(a) === 'here', 20_000); assert.equal(a.session.self, self, `${wait}`); assert.ok(s.t - from < 8000, `${wait}: ${s.t - from} ms`); assert.ok(!a.phases.some(([p]) => p === 'taken')); }
    assert.ok(lost >= 3, `${lost}`);
  });
});

describe('Back, pressed on a journey, and then the line goes', { concurrency: 4 }, () => {
  const ready = async (delay = 150) => { const [s, a] = await street('alice'), g = new Screen(a); await until(s, () => g.still && g.scene); a.delay = delay; for (const to of ['west', 'pension']) { await go(s, 2500); g.game.goTo(to, { kind: 'jump' }); await until(s, () => g.still && g.room === to); } await go(s, 2500); return [s, a, g]; };

  test('with a good line it takes him there, after the journey', async () => { const [s, , g] = await ready(); g.game.goTo('mine', { kind: 'jump' }); await go(s, 50); g.back('west'); await go(s, 6000); assert.equal(g.room, 'west'); assert.deepEqual(g.trips.slice(-2).map(([to]) => to), ['mine', 'west']); });

  for (const [how, off] of [['back in the Lobby', 20_000], ['the same stay, the same room', 3000]]) for (const asleep of [true, false]) test(`${how}, ${asleep ? 'nothing drawn meanwhile' : 'the page in sight'}: it is over`, async () => {
    // Before the line goes, as it goes, and while it is down but the screen still dark.
    for (const [press, cut] of [[50, 50], [50, 100], [100, 50], [200, 100]]) {
      const [s, a, g] = await ready(); const n = g.trips.length; g.game.goTo('mine', { kind: 'jump' }); const from = s.t; let pressed = false, lost = false;
      while (!pressed || !lost) { if (!pressed && s.t - from >= press) { pressed = true; g.back('west'); if (lost && asleep) g.asleep = true; } if (!lost && s.t - from >= cut) { lost = true; a.down = true; a.wire.cut(); if (pressed && asleep) g.asleep = true; } await go(s, 17); }
      await go(s, off); a.down = false; await go(s, 10_000); assert.equal(last(a), 'here'); g.asleep = false; g.overlay.hidden = false; await go(s, 6000);
      const what = `pressed after ${press} ms, cut after ${cut}`; assert.deepEqual(g.trips.slice(n).map(([to]) => to), ['mine'], what); assert.equal(g.room, a.session.room, what); assert.equal(g.room, off > 15_000 ? 'lobby' : 'pension', what);
      // And he can still ask.
      g.back('west'); await go(s, 4000); assert.equal(g.room, 'west', what);
    }
  });
});
