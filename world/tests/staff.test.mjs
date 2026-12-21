// The staff's own business through the shared world: greetings on the rounds, exchanges
// that finish once begun, a crowd that can't silence them, and a bell that waits its turn.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Bench, count, rooms, seen, store as stored, until } from './harness.mjs';
import { storages } from './storages.mjs';

const why = (heard) => heard.find((m) => m.type === 'refused')?.why;
const blob = (b) => { const all = b.store.load(); return JSON.parse(all.world.data); };
const lines = (out) => out.room.filter((m) => m.type === 'line');

test('Doris greets a colleague on her rounds: two lines, once each, in the room they are in', () => {
  const b = new Bench(new stored.MemoryStore()), all = []; let greetings = 0;
  for (let i = 0; i < 54_000; i++) { const said = lines(b.pass(1)); all.push(...said.map((m) => ({ ...m, tick: b.world.tick })));
    for (const m of said) if (m.id === 'doris') { greetings++; const d = seen(b, 'doris'); assert.equal(d.room, m.room); assert.ok(d.busy && !d.moving);
      const partner = ['bea', 'len', 'kit'].map((id) => seen(b, id)).filter((p) => p?.room === m.room && p.busy && Math.hypot(p.x - d.x, p.y - d.y) < 1.7); assert.ok(partner.length, 'someone is being greeted'); } }
  assert.ok(greetings >= 2, `${greetings}`);
  all.forEach((m, i) => { if (m.id !== 'doris') return; const answer = all.slice(i + 1).find((x) => x.room === m.room); assert.ok(answer.tick - m.tick >= 89 && answer.tick - m.tick <= 91, `${answer.tick - m.tick}`); });
});

for (const kind of storages) test(`a restart in the middle of a greeting or an exchange carries on, and repeats no line (${kind.name})`, { skip: kind.skip }, () => {
  const find = (want) => { const b = new Bench(kind.make()); const t = until(b, () => lines(b.seen.at(-1)).some((m) => (m.id === 'doris') === want)); b.world.close(); b.store.drop(); return t; };
  for (const start of [find(true), find(false)]) for (const later of [1, 40, 88, 91, 130]) {
    const a = new Bench(kind.make()), c = new Bench(kind.make()); a.run(start + later, 1); c.run(start + later, 1);
    assert.ok(c.world.close()); const w = blob(c); if (later < 90) assert.ok(w.greeting || w.community.meeting, 'in the middle of one');
    c.store = c.store.reopen(); c.open(); assert.ok(!c.log.some((e) => e.type === 'movement-reset'));
    const x = a.run(6000, 1), y = c.run(6000, 1); assert.deepEqual(y.room, x.room); assert.deepEqual(y.events.map((e) => [e.id, e.data]), x.events.map((e) => [e.id, e.data]));
    a.world.close(); c.world.close(); assert.deepEqual(blob(c), blob(a)); a.store.drop(); c.store.drop();
  }
});

test('an exchange that has begun is finished, whoever comes up; before that, a visitor comes first', () => {
  const b = new Bench(new stored.MemoryStore()), ann = b.person('ann').join(); ann.walk(9, 8.4); let begun = 0, done = 0;
  for (let i = 0; i < 60_000 && done < 3; i++) {
    const said = lines(b.pass(1)).find((m) => m.id !== 'doris' && m.room === 'lobby'), who = said && seen(b, said.id);
    if (!who || Math.hypot(who.x - ann.x, who.y - ann.y) > 1.8 || seen(b, 'doris').busy) continue;
    begun++; assert.equal(why(ann.ask({ type: 'talk.request', npc: said.id })), 'busy'); assert.equal(why(ann.ask({ type: 'approach', npc: said.id })), 'busy');
    assert.equal(b.run(190, 1).events.length, 1); done++;
  }
  assert.ok(begun >= 1 && begun === done, `${begun} ${done}`);
});

test('a crowd at the staff all day: most exchanges still happen', () => {
  const run = (crowd, act) => { const b = new Bench(new stored.MemoryStore()), all = Array.from({ length: crowd }, (_, i) => b.person('v' + i).open('join')); all.forEach((p, i) => p.hear(b.pass(1)));
    let events = 0; for (let i = 0; i < 54_000; i += 3) { if (act) act(b, all, i); const out = b.pass(3); events += out.events.length; for (const p of all) { p.hear(out); for (const m of p.heard) if (m.at) Object.assign(p, m.at); } } return events; };
  const chase = (p, at) => { if (!at) return; if (at.room !== p.room) { if (rooms.PLACES.some((x) => x.id === at.room && x.room)) p.post({ type: 'travel', to: at.room }); return; } const dx = at.x - p.x, dy = at.y - p.y, d = Math.hypot(dx, dy); if (d > 1) p.step(p.x + (dx / d) * Math.min(d - 0.9, 0.34), p.y + (dy / d) * Math.min(d - 0.9, 0.34)); };
  const staff = ['bea', 'len', 'kit'], quiet = run(0);
  const approaching = run(5, (b, all, i) => all.forEach((p, k) => { const npc = staff[k % 3], at = seen(b, npc); chase(p, at); if ((i + k * 360) % 1800 < 150) p.post({ type: 'approach', npc }); }));
  const talking = run(5, (b, all, i) => all.forEach((p, k) => { const npc = staff[k % 3], at = seen(b, npc); chase(p, at); if ((i + k * 360) % 1800 < 3) p.post({ type: 'talk.request', npc }); }));
  const pest = run(1, (b, [p]) => { chase(p, seen(b, 'bea')); p.post({ type: 'talk.request', npc: 'bea' }); });
  console.log(`  exchanges in 30 minutes: ${quiet} alone, ${approaching} with five people approaching, ${talking} with five people talking once a minute, ${pest} with one person talking to Bea without a pause`);
  assert.ok(approaching >= quiet / 2);
});

test('the bell and a conversation asked for in the same moment: whoever was first', () => {
  const b = new Bench(new stored.MemoryStore()), ann = b.person('ann').join(), bob = b.person('bob').join(); ann.walk(4.9, 9.15); bob.walk(4.9, 9.4);
  // Out from behind the desk on an errand, still close enough to talk to.
  const out = () => { const d = seen(b, 'doris'); return d.room === 'lobby' && !d.busy && d.moving && Math.hypot(d.x - 4.9, d.y - 9.15) < 2.7; };
  until(b, out); ann.post({ type: 'talk.request', npc: 'doris' }); bob.post({ type: 'bell' }); const both = b.pass(1); ann.hear(both); bob.hear(both);
  assert.equal(ann.heard[0].type, 'talk.grant'); assert.equal(why(bob.heard), 'busy');
  const at = seen(b, 'doris'); b.run(60); assert.deepEqual([seen(b, 'doris').x, seen(b, 'doris').y], [at.x, at.y], 'she stays with Ann');
});
