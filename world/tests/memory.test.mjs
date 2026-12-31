// What Doris notes, how long she has it, and that it counts once: on both storages, with days that go by at will.
// Her rules here are pretend ones that leave what a test wants (remembers.mjs).
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import test from 'node:test';
import { Bench, chance, clock, load, seen, Simulation, sqlite, store as stored, until, World } from './harness-more.mjs';
import { brief, DAY, had, LEFT, QUIET, remembering, SUPPER } from './remembers.mjs';
import { storages } from './storages.mjs';
import { each } from './story.mjs';

const { Book, faded, habit, MOST, sound, writable } = load('world/core/notes.js'), S = clock.seconds;
const last = (p, type) => p.told.findLast((m) => m.type === 'talk.' + type);

/** A world with Doris at her desk. */
function desk(store, { rules, ...o } = {}) {
  const done = [], b = new Bench(store, { rules: remembering({ done, ...rules }), ...o }), all = [];
  const go = (n) => { for (let i = 0; i < n; i++) { const out = b.pass(1); for (const p of all) if (p.conn) { p.hear(out); p.told.push(...p.heard); } } };
  const ask = (p, m) => { p.post(m); const n = p.told.length; go(1); return p.told.slice(n); };
  const free = (p) => until(b, () => { const d = seen(b, 'doris'); return d.room === 'lobby' && !d.busy && !d.moving && Math.hypot(d.x - p.x, d.y - p.y) < 2.6; });
  const come = (name, permanent = true) => { const p = b.person(name, permanent); p.told = []; all.push(p); p.join(); p.walk(5, 9); return p; };
  const talk = (p) => { free(p); ask(p, { type: 'talk.request', npc: 'doris' }); assert.ok(last(p, 'grant'), 'her time'); return p; };
  const say = (p, text, more) => ask(p, { type: 'talk.say', conv: p.conv, text, ...more });
  const leave = (p) => { p.end('leave'); go(1); p.conn = undefined; all.splice(all.indexOf(p), 1); };
  /** One time in the bunker: in, at the desk, these things said, and gone again. What she had before the first. */
  const visit = (name, ...words) => { const p = talk(come(name)); let first; for (const w of words) { say(p, w); first ??= had(last(p, 'reply').line); } leave(p); return first; };
  const again = () => { assert.ok(b.world.close()); b.store = b.store.reopen(); b.open(); all.length = 0; };
  return { b, done, go, ask, come, talk, say, leave, visit, again, later: (days) => { b.ahead += days * DAY; go(1); }, on: (name) => brief(b.world.recall(name, true).notes), bond: (name) => b.world.recall(name, true).bond };
}

each('supper is remembered after a restart, on another connection, and counts once', (store) => {
  const d = desk(store), { b } = d; const ann = d.talk(d.come('ann'));
  d.say(ann, 'supper, on my own again', { act: 'one' }); assert.deepEqual(had(last(ann, 'reply').line).notes, []); assert.deepEqual(d.on('ann'), ['supper-alone 1 1']);
  d.again(); d.later(1);
  const back = d.talk(d.come('ann')); assert.deepEqual(d.say(back, 'supper, on my own again', { act: 'one' }).map((m) => m.why), ['repeated']); assert.deepEqual(d.on('ann'), ['supper-alone 1 1'], 'the same act, a day later');
  d.say(back, 'hello'); const { notes, bond, day } = had(last(back, 'reply').line); assert.deepEqual(brief(notes), ['supper-alone 1 1']); assert.equal(day - notes[0].last, 1); assert.equal(bond.familiarity, 1);
  assert.deepEqual(b.world.recall('bob', true).notes, []);
});

each('a retry, a second tab or a lost answer: still once', (store) => {
  const pending = [], d = desk(store, { ask: (q) => pending.push(q) }), { b, go } = d, write = (q) => b.world.send({ type: 'written', conv: q.conv, turn: q.turn, pick: 0 }), ann = d.talk(d.come('ann'));
  d.say(ann, 'supper'); go(S(5) + 1); assert.ok(last(ann, 'stalled')); assert.deepEqual(d.on('ann'), []);
  d.say(ann, 'supper', { retry: 1 }); d.say(ann, 'supper', { retry: 1 }); assert.equal(pending.length, 2);
  write(pending[0]); go(1); assert.deepEqual(d.on('ann'), [], 'the turn that was given up'); write(pending[1]); write(pending[1]); go(2); assert.deepEqual(d.on('ann'), ['supper-alone 1 1']);
  // The answer is lost with the line, and asked for again from another tab.
  const reply = last(ann, 'reply'); ann.told.length = 0; ann.open('resume'); go(1); assert.deepEqual(last(ann, 'reply'), reply); d.say(ann, 'supper', { retry: reply.turn, turn: reply.turn + 1 }); go(3);
  assert.deepEqual(d.on('ann'), ['supper-alone 1 1']); assert.deepEqual(d.done, [['p:ann', 'supper']]);
});

each('closed, left, late, never picked: nothing stays', (store) => {
  const pending = [], d = desk(store, { ask: (q) => pending.push(q) }), { b, go } = d, was = b.store.load().people;
  const ends = { closed: (p) => d.ask(p, { type: 'talk.end', conv: p.conv }), 'another room': (p) => d.ask(p, { type: 'travel', to: 'mine' }), gone: (p) => d.leave(p), 'line lost': (p) => { p.end('lost'); go(1); }, stalled: () => go(S(5) + 1) };
  for (const [what, end] of Object.entries(ends)) {
    const p = d.talk(d.come('ann ' + what)); d.say(p, 'supper'); go(S(2)); end(p); const { conv, turn } = pending.at(-1); go(S(3)); b.world.send({ type: 'written', conv, turn, pick: 0 }); go(3);
    assert.deepEqual(d.on('ann ' + what), [], what); assert.ok(!last(p, 'reply'), what); go(S(16)); if (p.conn) d.leave(p); }
  assert.deepEqual(d.done, []); assert.deepEqual(was, []); for (const p of b.store.load().people) assert.match(p.data, /^\{"home":\{"n":\d\}\}$/, 'the number of a room, and nothing else');
  // Nor does whoever picks get to see what a line would leave.
  assert.ok(pending.length >= 5 && pending.every((q) => q.options.every((o) => !('leaves' in o))));
});

each('days: a trifle fades, three visits make a habit, and the rest stays', (store) => {
  const d = desk(store); d.visit('ann', 'supper', 'supper', 'quiet'); assert.deepEqual(d.on('ann'), ['likes-quiet 1 1', 'supper-alone 2 1']);
  d.visit('ann', 'supper'); assert.deepEqual(d.on('ann'), ['likes-quiet 1 1', 'supper-alone 3 1'], 'back the same day, or cut off: one visit');
  d.later(14); assert.deepEqual(d.on('ann'), ['likes-quiet 1 1', 'supper-alone 3 1']); d.later(1); assert.deepEqual(d.on('ann'), [], 'fifteen days: gone');
  assert.deepEqual(d.visit('ann', 'supper').notes, []); assert.deepEqual(d.on('ann'), ['supper-alone 1 1'], 'and it starts again');
  d.later(10); d.visit('ann', 'supper'); d.later(10); d.visit('ann', 'supper'); assert.deepEqual(d.on('ann'), ['supper-alone 3 3']);
  d.visit('ann', 'rude', 'trip', 'tray', 'bea'); const all = d.on('ann'), bond = d.bond('ann'); d.again(); d.later(400);
  const then = d.visit('ann', 'hello'); assert.deepEqual(brief(then.notes), all); assert.deepEqual(all, ['hearsay bea 1 1', 'rude 1 1', 'supper-alone 3 3', 'tray her open 1 1', 'trip-asked 1 1']); assert.deepEqual(then.bond, bond, 'being away costs nothing');
  // One visit across midnight is one visit.
  const p = d.talk(d.come('eve')); d.say(p, 'supper'); d.later(1); d.say(p, 'supper'); assert.deepEqual(d.on('eve'), ['supper-alone 2 1']);
});

each('promises: open until kept, released or overtaken, and whose it was', (store) => {
  const d = desk(store);
  d.visit('ann', 'brought'); assert.deepEqual(d.on('ann'), [], 'none to keep');
  for (const [end, state] of [['brought', 'kept'], ['never', 'released'], ['instead', 'overtaken']]) {
    d.visit(end, 'tray', 'mine'); assert.deepEqual(d.on(end), ['tray her open 1 1', 'tray them open 1 1']); d.later(60); d.visit(end, end); assert.deepEqual(d.on(end), [`tray her ${state} 1 1`, 'tray them open 1 1']);
    d.visit(end, state === 'kept' ? 'never' : 'brought'); assert.deepEqual(d.on(end), [`tray her ${state} 1 1`, 'tray them open 1 1'], 'settled is settled'); d.visit(end, 'tray'); assert.deepEqual(d.on(end), ['tray her open 1 1', 'tray them open 1 1'], 'a new one');
  }
});

each('a correction takes the wrong version back, for good', (store) => {
  const d = desk(store); d.visit('ann', 'yesterday'); assert.deepEqual(d.on('ann'), [], 'nothing she had wrong');
  d.visit('ann', 'supper', 'yesterday'); assert.deepEqual(d.on('ann'), ['not supper-alone 1 1']); assert.deepEqual(d.b.world.recall('ann', true).notes[0].of, SUPPER, 'and says what was wrong');
  d.again(); d.later(3); assert.deepEqual(brief(d.visit('ann', 'hello').notes), ['not supper-alone 1 1']);
  // A habit, and then one evening of it was a mistake: that evening goes, the habit doesn't.
  for (let i = 0; i < 3; i++) { d.visit('bob', 'supper'); d.later(2); } d.visit('bob', 'supper', 'supper', 'yesterday'); assert.deepEqual(d.on('bob'), ['not supper-alone 1 1', 'supper-alone 3 3']);
  // The line went, and he said it again the same evening: neither is left.
  d.visit('eve', 'supper'); d.visit('eve', 'supper', 'yesterday'); assert.deepEqual(d.on('eve'), ['not supper-alone 1 1']);
  // Taken back another day, she can't tell which part: all of it goes.
  d.later(1); d.visit('bob', 'yesterday'); assert.deepEqual(d.on('bob'), ['not supper-alone 2 2']);
  d.visit('bob', 'supper'); assert.deepEqual(d.on('bob'), ['not supper-alone 2 2', 'supper-alone 1 1'], 'said again, it is news');
});

each('each part of a feeling by itself, and nothing that can\'t be stored', (store) => {
  const bad = { made: [{ kind: 'small', about: 'said MARKER' }], other: [{ kind: 'gossip', about: 'supper-alone' }], more: [{ ...SUPPER, text: 'MARKER' }], days: [{ ...SUPPER, times: 9 }], twice: [SUPPER, SUPPER], player: [{ kind: 'claim', about: 'hearsay', who: 'bob' }],
    whose: [{ kind: 'promise', about: 'tray', by: 'bob', state: 'open' }], state: [{ kind: 'promise', about: 'tray', by: 'her', state: 'maybe' }], limit: [{ kind: 'correction', of: { kind: 'boundary', about: 'trip-asked' } }], loop: [{ kind: 'correction', of: { kind: 'correction', of: SUPPER } }], list: SUPPER, nothing: [null] };
  const left = { ...Object.fromEntries(Object.entries(bad).map(([k, notes]) => [k, { notes }])), fancy: { bond: { attraction: 1 } }, discreet: { bond: { discretion: -1 } }, leap: { bond: { trust: 4 } }, half: { bond: { trust: 0.5 } }, part: { bond: { luck: 1 } }, extra: { notes: [SUPPER], text: 'MARKER' }, tale: { told: 999 } };
  const d = desk(store, { rules: { left } }); const p = d.talk(d.come('ann'));
  for (const word of ['rude', 'thanks', 'thanks', 'sorry']) d.say(p, word); const { resentment, gratitude, affection, attraction, discretion } = d.bond('ann'); assert.deepEqual([resentment, gratitude, affection, attraction, discretion], [2, 2, 1, 0, 0], 'thanks and sorry cancel nothing');
  const was = JSON.stringify(d.b.world.recall('ann', true));
  for (const word of Object.keys(left)) { d.say(p, word); assert.equal(last(p, 'reply').line, 'Sorry?', word); assert.equal(d.b.log.at(-1).type, 'unfit'); } assert.equal(JSON.stringify(d.b.world.recall('ann', true)), was);
  assert.ok(!/MARKER/.test(d.b.store.text() + JSON.stringify(d.b.log))); assert.deepEqual(d.b.log.filter((e) => e.type === 'unfit').length, Object.keys(left).length); assert.ok(d.b.world.up);
});

each('somebody here for one visit: known until they go, never stored', (store) => {
  const d = desk(store), carol = d.talk(d.come('carol', false)); d.say(carol, 'supper'); d.ask(carol, { type: 'talk.end', conv: carol.conv }); d.talk(carol); d.say(carol, 'hello'); assert.deepEqual(brief(had(last(carol, 'reply').line).notes), ['supper-alone 1 1']);
  assert.ok(!/carol|supper-alone/.test(d.b.store.text())); assert.deepEqual(d.b.store.load().people, []); d.leave(carol);
  const back = d.talk(d.come('carol', false)); d.say(back, 'hello'); const now = had(last(back, 'reply').line); assert.deepEqual(now.notes, []); assert.equal(now.bond.familiarity, 0);
  assert.ok(d.b.world.close()); assert.ok(!/carol|supper-alone/.test(d.b.store.text()));
});

each('erased: a stranger, and nobody else is touched', (store) => {
  const d = desk(store), { b } = d; d.visit('to-delete', 'supper', 'rude', 'tray'); d.visit('bob', 'quiet'); const bob = JSON.stringify(b.store.load().people.find((p) => p.key === 'p:bob')), was = d.on('bob');
  // In the middle of a conversation, with an answer given in that very tick and one more on its way.
  const p = d.talk(d.come('to-delete')); d.say(p, 'supper'); p.post({ type: 'talk.say', conv: p.conv, text: 'trip' }); b.world.send({ type: 'erase', key: 'to-delete' }); d.go(3);
  const clean = () => { assert.ok(!/to-delete|supper-alone|trip-asked/.test(b.store.text())); assert.equal(JSON.stringify(b.store.load().people.find((x) => x.key === 'p:bob')), bob); }; clean(); d.go(2000); clean();
  // A stranger at once, with the server still running, and after a restart.
  const stranger = () => { const now = d.visit('to-delete', 'hello'); assert.deepEqual(now.notes, []); assert.ok(Object.values(now.bond).every((n) => n === 0)); }; stranger(); d.visit('to-delete', 'quiet'); assert.deepEqual(d.on('to-delete'), ['likes-quiet 1 1'], 'and starting again');
  b.world.send({ type: 'erase', key: 'to-delete' }); d.go(1); d.again(); clean(); stranger(); assert.deepEqual(d.on('bob'), was);
});

each('damaged notes stop the start, and are left as they are', (store) => {
  const d = desk(store); d.visit('ann', 'supper', 'tray', 'rude', 'yesterday'); d.b.world.close(); const good = d.b.store.load(), row = JSON.parse(good.people[0].data), n = row.notes.findIndex((x) => x.kind === 'manner'), wrong = row.notes.findIndex((x) => x.kind === 'correction');
  const bad = { 'none, but there': (r) => { r.notes = []; }, 'not a list': (r) => { r.notes = {}; }, 'an unknown word': (r) => { r.notes[n].about = 'charming'; }, 'their words': (r) => { r.notes[n].said = 'x'; }, 'no days': (r) => { delete r.notes[n].last; }, 'backwards': (r) => { r.notes[n].first = r.notes[n].last + 1; }, 'more visits than times': (r) => { r.notes[n].visits = 5; },
    'half a day': (r) => { r.notes[n].last += 0.5; }, 'twice': (r) => { r.notes.push(r.notes[n]); }, 'a correction of nothing': (r) => { delete r.notes[wrong].of; }, 'too many': (r) => { r.notes = Array(MOST + 1).fill(r.notes[n]); }, 'another part': (r) => { r.diary = []; } };
  for (const [what, spoil] of Object.entries(bad)) { const saved = structuredClone(good), r = structuredClone(row); spoil(r); saved.people[0].data = JSON.stringify(r); let wrote = 0;
    assert.throws(() => World.open({ load: () => saved, commit: () => wrote++, aside: () => wrote++ }, d.b.options), stored.Damaged, what); assert.equal(wrote, 0); }
  assert.ok(World.open({ load: () => good, commit() {} }, d.b.options));
});

test('a full row: a trifle goes or a new one is skipped, and what has to stay stays', () => {
  const { WORDS } = load('world/character/words.js'), was = Object.fromEntries(Object.entries(WORDS).map(([k, v]) => [k, [...v]])), rand = chance(11), pick = (l) => l[Math.floor(rand() * l.length)];
  WORDS.small.push(...Array.from({ length: 30 }, (_, i) => 'small-' + i)); WORDS.claim.push('b', 'c', 'd'); WORDS.manner.push('m', 'n'); WORDS.promise.push('p', 'q', 'r');
  try {
    let full = 0, taken = 0;
    for (let run = 0; run < 150; run++) {
      const b = new Book(), firm = new Map(); let day = 100, visit = 1;
      for (let i = 0; i < 160; i++) {
        if (rand() < 0.3) { visit++; if (rand() < 0.7) day += Math.floor(rand() * 5); }
        const kind = pick(['small', 'small', 'small', 'claim', 'claim', 'manner', 'boundary', 'promise', 'correction']);
        const fact = (k) => ({ kind: k, about: pick(WORDS[k]), ...(k === 'claim' && { who: pick(['bea', 'len', 'kit']) }), ...(k === 'promise' && { by: pick(['her', 'them']) }) }), id = ({ kind: k, about, who, by }) => [k, about, who, by].join();
        const e = kind === 'correction' ? { kind, of: fact(pick(['small', 'claim', 'promise'])) } : kind === 'promise' ? { ...fact(kind), state: pick(['open', 'open', 'kept', 'released']) } : fact(kind); assert.ok(writable([e]));
        b.write('a', visit, day, [e]); const now = b.of('a', day); assert.ok(now.length <= MOST); assert.ok(!now.length || sound(now)); if (now.filter((n) => n.kind === 'small' || n.kind === 'claim' || (n.kind === 'promise' && n.state !== 'open')).length === 12) full++;
        // What has to stay, kept here by hand: all of it is still there.
        if (kind === 'manner' || kind === 'boundary') firm.set(id(e), 1); if (kind === 'promise') { if (e.state === 'open') firm.set(id(e), 1); else firm.delete(id(e)); }
        if (kind === 'correction' && e.of.kind === 'promise' && !now.some((n) => id(n) === id(e.of) && n.state === 'open')) firm.delete(id(e.of));
        for (const what of firm.keys()) assert.ok(now.some((n) => id(n) === what && (n.kind !== 'promise' || n.state === 'open')), `run ${run}: ${what} was pushed out`);
        for (const n of now) assert.ok(n.kind === 'correction' || !faded(n, day)); if (kind === 'correction') { assert.ok(!now.some((n) => id(n) === id(e.of) && n.last >= day), 'the wrong version is still there'); taken++; }
      }
    }
    assert.ok(full > 1000 && taken > 1000, `${full} ${taken}`);
    // Nothing but habits, and one more trifle: that one isn't taken. With a trifle among them, the trifle goes.
    const b = new Book(), small = (i) => [{ kind: 'small', about: 'small-' + i }], on = (day) => b.of('a', day).map((n) => n.about); for (let day = 1; day < 4; day++) for (let i = 0; i < 12; i++) b.write('a', day, day, small(i));
    const habits = on(4); assert.equal(habits.length, 12); b.write('a', 4, 4, small(20)); assert.deepEqual(on(4), habits); b.write('a', 4, 4, [{ kind: 'manner', about: 'rude' }, ...['trip-asked', 'trip-pressed'].map((about) => ({ kind: 'boundary', about }))]); assert.equal(on(4).length, 15);
    const c = new Book(); for (let day = 1; day < 4; day++) for (let i = 0; i < 11; i++) c.write('a', day, day, small(i)); c.write('a', 4, 4, small(20)); c.write('a', 5, 5, small(21)); assert.deepEqual(c.of('a', 5).map((n) => n.about).filter((x) => /2\d/.test(x)), ['small-21']);
  } finally { for (const k of Object.keys(was)) WORDS[k].splice(0, WORDS[k].length, ...was[k]); }
});

// ---------- older worlds ----------

/** Back to how schema 1 kept it: the same, without notes, and nobody had a room. */
const homeless = (people) => people.map((p) => { const { home: _, ...rest } = JSON.parse(p.data); return { ...p, data: JSON.stringify(rest) }; });
function older(store, kind) {
  if (kind.name === 'memory') { const { world, people } = store.load(); store.commit({ after: world.revision, world: { ...world, schema: 1, revision: world.revision + 1 }, people: homeless(people), receipts: [], erase: [] }); assert.ok(people.length); return store; }
  store.commit({ after: store.load().world.revision, world: { ...store.load().world, schema: 1, revision: store.load().world.revision + 1 }, people: homeless(store.load().people), receipts: [], erase: [] }); return store;
}
const copies = (store, kind) => kind.name === 'memory' ? [...store.copies.keys()] : readdirSync(dirname(store.path)).filter((f) => f !== 'world.db');
/** A world from before there were notes, with people in it who have a past. */
function past(store, kind) {
  const b = new Bench(store); const ann = b.person('ann').join(), bob = b.person('bob').join(); ann.walk(5, 9); bob.walk(5.4, 9.2);
  for (const [p, words] of [[ann, ['thanks', 'thanks', 'news']], [bob, ['you are useless']]]) { until(b, () => { const d = seen(b, 'doris'); return d.room === 'lobby' && !d.busy && !d.moving && Math.hypot(d.x - p.x, d.y - p.y) < 2.6; }); p.ask({ type: 'talk.request', npc: 'doris' }); for (const text of words) p.ask({ type: 'talk.say', conv: p.conv, text }); p.ask({ type: 'talk.end', conv: p.conv }); }
  b.run(9000); assert.ok(b.world.close()); older(b.store, kind); return { b, was: b.store.load(), events: b.store.events() };
}

each('an older world: a copy first, then today\'s layout, with everyone\'s past as it was', (store, kind) => {
  const { b, was, events } = past(store, kind); b.options.rules = remembering(); b.store = b.store.reopen(); b.open(); const now = b.store.load();
  assert.equal(now.world.schema, stored.SCHEMA); assert.equal(now.world.revision, was.world.revision + 1); assert.deepEqual(now.people.map((p) => JSON.parse(p.data).home), [{ n: 1 }, { n: 2 }], 'everybody has a room'); const bare = (l) => homeless(l).map(({ key, data }) => [key, data]); assert.deepEqual([bare(now.people), now.world.data, now.events, b.store.events()], [bare(was.people), was.world.data, was.events, events]);
  const name = `schema-1.revision-${was.world.revision}`; assert.ok(b.log.some((e) => e.type === 'upgraded' && e.from === 1 && e.copy === name)); assert.deepEqual(copies(b.store, kind), [kind.name === 'memory' ? name : 'world.db.' + name]);
  if (kind.name === 'memory') assert.deepEqual(b.store.copies.get(name), was);
  else { const { openFile, SqliteStore } = sqlite(), db = openFile(`${b.store.path}.${name}`), copy = new SqliteStore(db); assert.deepEqual([copy.load(), copy.events()], [was, events], 'the copy is the world as it was'); assert.deepEqual(db.prepare('SELECT * FROM receipts').all().length, 4); db.close(); }
  assert.equal(b.world.recall('ann', true).bond.affection, 2); assert.equal(b.world.recall('bob', true).bond.resentment, 1); assert.deepEqual(b.world.recall('ann', true).notes, []);
  // And it goes on from there: notes are added to the past, and it isn't done twice.
  const d = desk(b.store); d.visit('ann', 'supper'); assert.deepEqual(d.on('ann'), ['supper-alone 1 1']); assert.deepEqual([d.bond('ann').affection, d.bond('ann').familiarity], [2, 4]); d.again(); assert.equal(copies(d.b.store, kind).length, 1); assert.ok(!d.b.log.some((e) => e.type === 'upgraded')); assert.deepEqual(d.on('ann'), ['supper-alone 1 1']);
});

each('an older world, stopped anywhere in it: as it was, or done, and the next start goes on', (store, kind) => {
  let done = 0, not = 0;
  for (const when of ['before', 'after']) for (let at = 1; at < 12; at++) {
    const { b, was } = past(kind.make(), kind); b.store = b.store.reopen(); b.store.fuse.arm(at, when, true); let failed = false;
    try { b.open(); } catch { failed = true; } if (!failed) { b.world.close(); b.store.drop(); continue; }
    b.store = b.store.reopen(); const left = b.store.load(); assert.deepEqual(homeless(left.people).map((p) => p.data), was.people.map((p) => p.data)); if (left.world.schema === 1) { assert.deepEqual(left, was); not++; } else { assert.equal(copies(b.store, kind).filter((f) => !f.endsWith('.part')).length, 1, 'never without a copy'); done++; }
    b.open(); assert.equal(b.world.recall('ann', true).bond.affection, 2); assert.equal(b.store.load().world.schema, stored.SCHEMA); b.world.close(); b.store.drop();
  }
  assert.ok(not >= 2 && done >= 1, `${not} ${done}`);
});

each('an older world that is damaged, or can\'t be copied, is left alone', (store, kind) => {
  const { b, was } = past(store, kind); b.store = b.store.reopen(); let wrote = 0;
  const with_ = (spoil) => { const saved = structuredClone(was); spoil(saved); return { load: () => saved, commit: () => wrote++, aside: () => wrote++ }; }, row = (f) => (s) => { const p = JSON.parse(s.people[0].data); f(p); s.people[0].data = JSON.stringify(p); };
  for (const spoil of [row((p) => { p.doris.bond.trust = 'lots'; }), row((p) => { p.notes = [{ ...QUIET, first: 1, last: 1, times: 1, visits: 1 }]; }), (s) => { s.events.count--; }, (s) => { s.world.schema = 0; }, (s) => { s.world.data = s.world.data.slice(9); }]) assert.throws(() => World.open(with_(spoil), b.options)); assert.equal(wrote, 0);
  assert.throws(() => World.open(b.store, { ...b.options, expect: 'other' }), /Not this world/); assert.deepEqual(copies(b.store, kind), []);
  b.store.aside = () => { throw new Error('disk full'); }; assert.throws(() => b.open(), /disk full/); assert.deepEqual(b.store.load(), was); delete b.store.aside; b.open(); assert.equal(b.store.load().world.schema, stored.SCHEMA);
});

test('a checkpoint with notes is still one the simulation takes back', () => { const d = desk(storages[0].make()); d.visit('ann', 'supper', 'rude'); d.b.world.close(); const { checkpoint, notes } = stored.join(d.b.store.load()); assert.ok(!Simulation.restore(checkpoint).movementReset); assert.deepEqual(notes.map(([key, l]) => [key, brief(l)]), [['p:ann', ['rude 1 1', 'supper-alone 1 1']]]); });
