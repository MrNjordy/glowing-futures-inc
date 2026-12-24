// A run with everything in it that gets stored, stopped wherever a test asks.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Bench } from './harness.mjs';
import { checkHistory, Regular } from './regular.mjs';
import { storages } from './storages.mjs';

/** One test on each storage. */
export const each = (name, work) => { for (const s of storages) test(`${name} (${s.name})`, { skip: s.skip }, () => { const store = s.make(); try { work(store, s); } finally { try { store.drop(); } catch { /* reopened since */ } } }); };

/** A few lively minutes: a permanent and a session employee, exchanges, talks, Doris, a deletion. `rules`: hers, and what is said to her. */
export function story(store, { ticks = 15_000, fault, stops = [], rules, text = 'news' } = {}) {
  const b = new Bench(store, { ...(rules && { rules }) }), ann = new Regular(b, 'ann', true), bob = new Regular(b, 'bob', false), zoe = b.person('zoe');
  ann.text = bob.text = text;
  const told = []; let erased = false, erasing = false, zoeKnown = false, stales = 0;
  b.store.fuse.arm(...(fault ?? [0]));
  while (b.ticks < ticks) {
    if (stops.includes(b.ticks) || (b.store.fuse.broken && b.store.fuse.dead)) { // the process went; another starts
      b.store = b.store.reopen(); b.open(); ann.dropped(); bob.dropped(); zoe.conn = undefined; stops = stops.filter((t) => t !== b.ticks); stales++;
    }
    if (b.ticks > 1500 && !zoeKnown && !zoe.conn) zoe.open('join');
    if (b.ticks > 6000 && !erased && !erasing) { b.world.send({ type: 'erase', key: 'zoe' }); erasing = true; }
    ann.act(); bob.act();
    const out = b.pass(1);
    ann.listen(out); bob.listen(out); zoe.hear(out);
    if (out.private.some((p) => p.message.type === 'stale')) { stales++; zoe.conn = undefined; erasing = false; }
    if (!b.world.up) erasing = false;
    if (out.erased.length) { erased = true; }
    if (erased && !zoeKnown) zoeKnown = true;
    told.push(...out.events);
  }
  return { b, ann, bob, told, erased, stales };
}
export function check({ b, ann, told, erased }, what) {
  const list = b.store.events();
  checkHistory(list, b.store.load());
  assert.ok(!b.log.some((e) => e.type === 'movement-reset'), `${what}: a healthy save was not taken back whole`);
  // Everything announced is stored, as it was announced, and announced once.
  assert.equal(new Set(told.map((e) => e.id)).size, told.length, what);
  for (const e of told) assert.deepEqual(list.find((x) => x.id === e.id)?.data, e.data, what);
  // Each thing Ann did counts exactly once, however often it was sent.
  const now = b.world.recall('ann', true);
  assert.equal(now.visits.bea, ann.confirmed.staff + ann.unsure('staff', now.visits.bea), `${what}: talks`);
  assert.equal(now.bond.familiarity, ann.confirmed.doris + ann.unsure('doris', now.bond.familiarity), `${what}: Doris`);
  // And so does what each turn left her with.
  if (b.options.rules) assert.equal(now.notes.reduce((n, x) => n + x.times, 0), now.bond.familiarity, `${what}: notes`);
  assert.ok(erased, what);
  const text = JSON.stringify([b.store.load(), list]);
  assert.ok(!/bob|zoe|s:/.test(text), what);
}

export const everyWrite = (kind, o = {}) => test(`a stop inside every write${o.rules ? ', with notes' : ''}, before and after each step: nothing repeated, nothing lost (${kind.name})`, { skip: kind.skip }, () => {
  const store = kind.make();
  const calm = story(store, o), names = [...calm.b.store.fuse.writes]; check(calm, 'calm');
  const talked = calm.ann.confirmed;
  assert.ok(talked.staff >= 3 && talked.doris >= 3 && calm.told.length >= 2, JSON.stringify([talked, calm.told.length]));
  assert.equal(calm.stales, 0);
  store.drop();
  // Every step of every write in the first run.
  let runs = 0, landed = 0;
  for (let at = 1; at <= names.length; at++) for (const when of ['before', 'after']) for (const dead of o.rules ? [at % 2 > 0] : [false, true]) {
    const s = kind.make();
    const r = story(s, { ...o, fault: [at, when, dead] });
    assert.ok(r.stales >= 1, `${at} ${when}`); check(r, `step ${at} (${names[at - 1]}), ${when}, ${dead ? 'process gone' : 'write failed'}`);
    if (r.b.log.some((e) => e.type === 'reloaded' && e.landed)) landed++;
    r.b.store.drop(); runs++;
  }
  assert.ok(runs > 100 && landed > 5, `${runs} ${landed}`);
  console.log(`  ${kind.name}: ${runs} runs, ${landed} with the confirmation lost`);
});
