// What is kept, what isn't, deletion, and storage that is damaged, foreign or out of reach.
// Every test runs on both storages.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Bench, chance, seen, Simulation, store as stored, until, World } from './harness.mjs';
import { Regular } from './regular.mjs';
import { check, each, story } from './story.mjs';
import { storages } from './storages.mjs';

const people = (store) => Object.fromEntries(store.load().people.map((p) => [p.key, JSON.parse(p.data)]));


each('stops at any tick, up to six in one run', (store, kind) => {
  const rand = chance(5);
  for (let i = 0; i < 40; i++) { const s = kind.make(), stops = Array.from({ length: 1 + (i % 6) }, () => 1 + Math.floor(rand() * 14_000)); const r = story(s, { stops: [...stops] }); check(r, stops.join()); r.b.store.drop(); }
});

each('a clean restart changes nothing: stopped and started, or never stopped', (store, kind) => {
  const end = (b) => { assert.ok(b.world.close()); const { world, events } = b.store.load(); return [world.data, events, b.store.events().map(({ at, ...e }) => e)]; };
  const other = kind.make(), a = new Bench(store), c = new Bench(other); a.run(40_000);
  for (const n of [1, 6999, 9000, 11_000, 13_000]) { c.run(n); assert.ok(c.world.close()); c.store = c.store.reopen(); c.open(); }
  assert.deepEqual(end(c), end(a)); c.store.drop();
});

each('a save every minute, and only what changed', (store) => {
  const b = new Bench(store), revision = () => b.store.load().world.revision; let last = 0, was = revision(), quiet = 0;
  for (let i = 0; i < 20_000; i++) { const event = b.pass(1).events.length; if (revision() === was) { assert.ok(b.world.tick - last < 1800); continue; } assert.equal(revision(), ++was); if (!event) { quiet++; assert.equal(b.world.tick - last, 1800); } last = b.world.tick; }
  assert.ok(quiet > 3);
  for (let i = 0; i < 300; i++) b.person('many' + i).open('join'); b.pass(1);
  const ann = b.person('ann').join(); ann.walk(5, 9.1);
  const talk = (n) => { for (let i = 0; i < n; i++) { until(b, () => { const p = seen(b, 'bea'); return p?.room === 'lobby' && !p.busy && Math.hypot(p.x - ann.x, p.y - ann.y) < 1.8; }); assert.equal(ann.ask({ type: 'talk.request', npc: 'bea' })[0].type, 'answer'); b.run(160); } };
  talk(2); const rows = b.store.load();
  const own = (r) => r.people.find((p) => p.key === 'p:ann'), others = (r) => r.people.filter((p) => p.key !== 'p:ann');
  // Everybody has the number of a room, written once as they come in, and no more than that.
  assert.equal(others(rows).length, 300); assert.equal(new Set(others(rows).map((p) => p.revision)).size, 1); for (const p of others(rows)) assert.match(p.data, /^\{"home":\{"n":\d+\}\}$/); assert.deepEqual(JSON.parse(own(rows).data), { visits: { bea: 2, len: 0, kit: 0 }, home: { n: 301 } }); assert.ok(own(rows).revision > others(rows)[0].revision);
  b.run(4000); const later = b.store.load(); assert.ok(later.world.revision > own(later).revision); assert.deepEqual(others(later), others(rows)); // an older row is fine
  assert.ok(b.world.close()); b.store = b.store.reopen(); b.open(); assert.equal(b.world.recall('ann', true).visits.bea, 2);
  assert.ok(b.log.some((e) => e.type === 'loaded'));
});

each('a session employee leaves nothing in storage, not even as a witness', (store) => {
  const b = new Bench(store), bob = b.person('session-bob', false).join(), ann = b.person('ann').join(); bob.walk(9, 7); ann.walk(9.5, 7.5);
  const heard = b.run(20_000, 1).events; assert.ok(heard.length && heard.some((e) => e.witnesses.includes('p:ann')));
  for (let i = 0; i < 60; i++) { b.run(100); for (const npc of ['bea', 'len', 'kit']) bob.ask({ type: 'talk.request', npc, act: 'mine' + i + npc }); }
  assert.ok(Object.values(b.world.recall('session-bob', false).visits).some((n) => n > 0));
  assert.ok(b.world.close()); assert.ok(!/session-bob|s:|mine\d/.test(b.store.text())); assert.ok(!/hair/.test(b.store.text()));
  b.store = b.store.reopen(); b.open(); assert.deepEqual(b.world.recall('session-bob', false).visits, { bea: 0, len: 0, kit: 0 });
});

each('a deleted employee stays deleted: row, name on events, everything', (store, kind) => {
  const set = (s) => { const b = new Bench(s), del = b.person('to-delete').join(), ann = b.person('ann').join(); ann.walk(9.5, 7.5); del.walk(5, 9.1);
    until(b, () => { const p = seen(b, 'bea'); return p?.room === 'lobby' && !p.busy && Math.hypot(p.x - 5, p.y - 9.1) < 1.8; }); assert.equal(del.ask({ type: 'talk.request', npc: 'bea' })[0].type, 'answer');
    until(b, () => b.store.events().some((e) => e.witnesses.includes('p:to-delete')), 60_000); return { b, del }; };
  const { b, del } = set(store); assert.ok(b.store.text().includes('to-delete'));
  b.world.send({ type: 'erase', key: 'to-delete' }); del.after(1);
  assert.deepEqual(del.heard, [{ type: 'gone' }]); assert.deepEqual(b.seen.at(-1).erased, ['to-delete']);
  const clean = (x) => { assert.ok(!x.store.text().includes('to-delete'), 'nothing left, even in freed space'); assert.ok(x.store.events().some((e) => e.witnesses.includes('p:ann'))); };
  clean(b); b.run(3000); b.store = b.store.reopen(); b.open(); clean(b);
  // Coming back is starting again.
  del.join(); assert.deepEqual(b.world.recall('to-delete', true).visits, { bea: 0, len: 0, kit: 0 }); b.run(4000); assert.deepEqual(people(b.store)['p:to-delete'], { home: { n: 1 } }, 'a new room, behind the lowest door that is vacant');
  // Someone who isn't there, or never was: no harm.
  b.world.send({ type: 'erase', key: 'nobody' }); b.pass(1); assert.equal(b.world.up, true);
  // A deletion whose write fails is not announced, is still possible afterwards, and is never half done.
  for (const when of ['before', 'after']) for (let at = 1; at <= 5; at++) {
    const { b: c } = set(kind.make()); c.store.fuse.arm(at, when); c.world.send({ type: 'erase', key: 'to-delete' }); const out = c.pass(1);
    if (!c.store.fuse.broken) { c.store.drop(); continue; }
    assert.deepEqual(out.erased, []); const left = c.store.text().includes('to-delete'), row = !!people(c.store)['p:to-delete'], named = c.store.events().some((e) => e.witnesses.includes('p:to-delete'));
    assert.equal(row, named, 'all or nothing'); assert.equal(left, row);
    c.world.send({ type: 'erase', key: 'to-delete' }); assert.deepEqual(c.pass(1).erased, ['to-delete']); clean(c); c.store.drop();
  }
});

each('either half of a memory can be missing, and rows are joined by name', (store) => {
  const b = new Bench(store), only = b.person('visits-only').join(), doris = b.person('doris-only').join(); only.walk(5, 9.1); doris.walk(4.9, 9.15);
  until(b, () => { const p = seen(b, 'bea'); return p?.room === 'lobby' && !p.busy && Math.hypot(p.x - 5, p.y - 9.1) < 1.8; }); only.ask({ type: 'talk.request', npc: 'bea' });
  until(b, () => { const d = seen(b, 'doris'); return d.room === 'lobby' && !d.busy && Math.hypot(d.x - 4.9, d.y - 9.15) < 2.5; }); doris.ask({ type: 'talk.request', npc: 'doris' }); doris.ask({ type: 'talk.say', conv: doris.conv, text: 'thanks' });
  const rows = people(b.store); assert.deepEqual(Object.keys(rows['p:visits-only']), ['visits', 'home']); assert.deepEqual(Object.keys(rows['p:doris-only']), ['doris', 'home']);
  const was = [b.world.recall('visits-only', true), b.world.recall('doris-only', true)]; assert.equal(was[1].bond.affection, 1);
  b.store = b.store.reopen(); b.open(); assert.deepEqual([b.world.recall('visits-only', true), b.world.recall('doris-only', true)], was);
  const { checkpoint } = stored.join(b.store.load()); assert.ok(Simulation.restore(checkpoint).movementReset === undefined);
});

each('damaged or foreign storage is refused, and left exactly as it was', (store, kind) => {
  const b = new Bench(store), ann = new Regular(b, 'ann', true); while (b.store.events().length < 2) { ann.act(); ann.listen(b.pass(1)); }
  b.world.close(); const good = b.store.load(); const row = good.people[0], blob = JSON.parse(good.world.data), person = JSON.parse(row.data);
  const edit = (f) => { const d = structuredClone(good); f(d); return d; }, world = (f) => edit((d) => { const w = structuredClone(blob); f(w); d.world.data = JSON.stringify(w); }), one = (f) => edit((d) => { const p = structuredClone(person); f(p); d.people[0].data = JSON.stringify(p); });
  const bad = {
    'another schema': edit((d) => { d.world.schema = stored.SCHEMA + 1; }), 'another layout': world((w) => { w.version = 1; }), 'a later layout': world((w) => { w.version = 3; }),
    'cut short': edit((d) => { d.world.data = d.world.data.slice(0, 99); }), 'a newer person': edit((d) => { d.people[0].revision = d.world.revision + 1; }),
    'a person from elsewhere': edit((d) => { d.people[0].world = 'other'; }), 'the same person twice': edit((d) => { d.people.push(d.people[0]); }),
    'people in the world': world((w) => { w.social.visits.push(['p:x', { bea: 1, len: 0, kit: 0 }]); }), 'an event missing': edit((d) => { d.events.count--; }), 'an event too many': edit((d) => { d.events.count++; d.events.last++; }),
    'an unheard report': one((p) => { p.doris.last = [['bea', blob.social.sequence + 1]]; }), 'a bad count': one((p) => { p.visits.bea = -1; }), 'a bad bond': one((p) => { p.doris.bond.trust = 'lots'; }), 'an unreadable person': edit((d) => { d.people[0].data = '[]'; }),
  };
  for (const [name, saved] of Object.entries(bad)) { let wrote = 0; assert.throws(() => World.open({ load: () => saved, commit: () => wrote++ }, b.options), Error, name); assert.equal(wrote, 0, name); }
  assert.ok(World.open({ load: () => good, commit() {} }, { ...b.options, expect: good.world.id }));
  assert.throws(() => World.open({ load: () => good, commit() {} }, { ...b.options, expect: 'other' }), /Not this world/);
  assert.throws(() => World.open(kind.make(), { ...b.options, expect: 'other' }), /not in this storage/);
  // Rooms have changed since: everyone goes back to their place, memories stay, only the log says so.
  const moved = world((w) => { w.routes = 'older'; }), at = b.log.length, w = World.open({ load: () => moved, commit() {} }, b.options);
  assert.ok(b.log.slice(at).some((e) => e.type === 'movement-reset' && e.why === 'routes-changed')); assert.deepEqual(w.recall('ann', true).visits, person.visits); assert.ok(!/reset|routes/.test(JSON.stringify([w.pass(0, 0), w.view('lobby')])));
});

each('an old copy of the world can never write over a newer one', (store) => {
  const b = new Bench(store), log = [], old = World.open(store, { ...b.options, log: (e) => log.push(e) });
  old.send({ type: 'join', conn: 'late', key: 'ann', permanent: true, look: {} }); old.pass(0, 0); b.run(2000); const now = b.store.load();
  let stale = false; for (let t = 1; t < 1810; t++) stale ||= old.pass((t * 1000) / 30 + 0.5, 0).private.some((p) => p.message.type === 'stale');
  assert.ok(stale); assert.match(log.find((e) => e.type === 'tick-failed').error, /moved on/); assert.equal(b.store.load().world.data, now.world.data);
});

each('anything else that breaks inside a tick: back to the last save, nothing half done', (store) => {
  let trip = false, n = 0; const b = new Bench(store, { ids: () => { if (trip) { trip = false; throw new Error('tripped'); } return 'id' + ++n; } }), ann = b.person('ann').join(), bob = b.person('bob');
  b.run(3000); trip = true; ann.post({ type: 'travel', to: 'mine' }); bob.join(); ann.hear(b.seen.at(-1));
  assert.deepEqual([...ann.heard, ...bob.heard].map((m) => m.type), ['stale', 'stale']); assert.ok(b.world.up); assert.ok(b.world.view('mine').actors.every((a) => a.kind !== 'human'));
  assert.ok(b.log.some((e) => e.type === 'tick-failed' && e.error === 'tripped')); ann.join(); assert.equal(ann.room, 'lobby'); b.run(9000); assert.ok(b.store.events().length);
});

each('storage out of reach: nobody is told anything untrue, and it comes back by itself', (store) => {
  const b = new Bench(store), ann = b.person('ann').join(); const revision = b.store.load().world.revision; b.store.fuse.arm(1, 'before', true);
  const out = b.run(2000); assert.deepEqual(out.private.filter((p) => p.conn === ann.conn).map((p) => p.message.type), ['stale']);
  assert.equal(b.world.up, false); assert.equal(b.world.view('lobby'), undefined); ann.join(); assert.deepEqual(ann.heard, [{ type: 'stale' }]); assert.ok(b.log.some((e) => e.type === 'down')); assert.ok(b.log.length < 20);
  b.store.fuse.broken = false; b.store.fuse.at = 0; b.run(60); assert.equal(b.world.up, true); ann.join(); assert.equal(ann.heard[0].type, 'welcome');
  b.run(1900); assert.ok(b.store.load().world.revision > revision);
  // Closing while the last write fails says so, and the save before it holds.
  b.store.fuse.arm(2, 'before'); const kept = b.store.load(); assert.equal(b.world.close(), false); assert.deepEqual(b.store.load(), kept); assert.equal(b.world.close(), false);
});

test('both storages end up holding the same', { skip: storages[1].skip }, () => {
  const [a, c] = storages.map((s) => { const r = story(s.make()); r.b.world.close(); const all = [r.b.store.load(), r.b.store.events()]; r.b.store.drop(); return all; });
  assert.deepEqual(a, c);
});
