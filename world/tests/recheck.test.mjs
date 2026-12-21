// Grace at its exact limit, and an employee erased in the tick of an act, on both storages.
import assert from 'node:assert/strict';
import { Bench, rooms, seen, until } from './harness.mjs';
import { each } from './story.mjs';

const why = (heard) => heard.find((m) => m.type === 'refused')?.why;
const at = (b, id, p, reach) => { const a = seen(b, id); return a?.room === 'lobby' && !a.busy && Math.hypot(a.x - p.x, a.y - p.y) < reach; };
const doris = (b, p) => { until(b, () => at(b, 'doris', p, 2.6)); assert.equal(p.ask({ type: 'talk.request', npc: 'doris' })[0].type, 'talk.grant'); };
const rows = (b) => b.store.load().people.map((p) => p.key);

// ---------- A. grace, whatever the passes look like ----------

/** Passes of these sizes, one after the other; the last one hears the resume. */
const cut = (n, size) => [...Array(Math.ceil(n / size) - 1).fill(size), n - size * (Math.ceil(n / size) - 1)];

each('A. a place is held 449 ticks and gone at 450, in one stalled pass, in batches or tick by tick', (_, kind) => {
  for (const loss of [1, 3, 30, 100]) for (const size of [1, 3, 7, 30, Infinity]) for (const n of [448, 449, 450, 451, 465, 478, 479]) {
    const b = new Bench(kind.make()), ann = b.person('ann').join(); ann.walk(5, 9); doris(b, ann);
    ann.end('lost'); b.pass(loss);
    const passes = size === Infinity ? [n] : cut(n, size);
    for (const k of passes.slice(0, -1)) b.pass(k);
    ann.open('resume'); const out = b.pass(passes.at(-1)); ann.hear(out);
    const where = `lost in a pass of ${loss}, back after ${n} in passes of ${size}`;
    if (n < 450) { assert.equal(ann.heard[0].type, 'welcome', where); assert.equal(ann.heard[0].conv, ann.conv, where); }
    else {
      assert.deepEqual(ann.heard.map((m) => m.type), ['gone'], where); assert.equal(seen(b, 'doris').busy, false, where);
      assert.ok(!b.world.view('lobby').actors.some((a) => a.kind === 'human'), where);
    }
    b.world.close(); b.store.drop();
  }
});

each('A. a place that ran out during a stall is free for whoever asks in that pass, and its owner can join again', (store) => {
  const b = new Bench(store), ann = b.person('ann').join(), bob = b.person('bob').join(); ann.walk(5, 9); bob.walk(5.2, 9.1); doris(b, ann);
  ann.end('lost'); b.pass(1);
  // The same pass brings Bob's request and Ann's late join. Her place ended before either.
  ann.open('join'); bob.post({ type: 'talk.request', npc: 'doris' });
  const out = b.pass(450); ann.hear(out); bob.hear(out);
  assert.deepEqual(ann.heard.map((m) => m.type), ['welcome', 'placed']); assert.equal(bob.heard[0].type, 'talk.grant');
  assert.equal(out.room.filter((m) => m.type === 'left').length, 1);
});

each('A. catching up still moves the world one tick at a time', (store, kind) => {
  const one = new Bench(store), three = new Bench(kind.make());
  one.run(3000, 1); three.run(3000, 30);
  assert.equal(one.world.tick, three.world.tick); assert.deepEqual(one.world.view('lobby'), three.world.view('lobby'));
  const told = (b) => b.seen.flatMap((o) => o.room); assert.deepEqual(told(one), told(three));
  three.world.close(); three.store.drop();
});

// ---------- B. erased in the tick of an act ----------

/** Ann with Bea at reception, and her near-namesake with Kit across the lobby, both free. */
function pair(b) {
  const ann = b.person('ann').join(), other = b.person('ann2').join(); ann.walk(5, 9); other.walk(15.4, 8.5);
  until(b, () => at(b, 'bea', ann, 1.8) && at(b, 'kit', other, 1.8));
  return { ann, other };
}
const both = (b, { ann, other }) => {
  other.post({ type: 'talk.request', npc: 'kit', act: 'mine' }); ann.post({ type: 'talk.request', npc: 'bea', act: 'eraseMe' });
  b.world.send({ type: 'erase', key: 'ann' });
};

each('B. an act done and erased in one tick leaves nothing; another employee\'s is kept', (store) => {
  const b = new Bench(store), { ann, other } = pair(b);
  both(b, { ann, other });
  const out = b.pass(1); assert.deepEqual(out.erased, ['ann']); assert.equal(other.hear(out).heard[0].type, 'answer');
  const clean = () => {
    assert.equal(b.store.receipt('p:ann', 'eraseMe'), undefined); assert.equal(b.store.receipt('p:ann2', 'mine'), 'staff:kit');
    assert.deepEqual(rows(b), ['p:ann2']); assert.equal(b.world.recall('ann2', true).visits.kit, 1);
    assert.ok(!b.store.text().includes('eraseMe'));
  };
  clean(); b.world.close(); b.store = b.store.reopen(); b.open(); clean();
  // Known by nobody: someone new under that key may use the name, once.
  ann.join(); ann.walk(5, 9); doris(b, ann);
  const say = () => ann.ask({ type: 'talk.say', conv: ann.conv, text: 'thanks', act: 'eraseMe' });
  assert.equal(say()[0].type, 'talk.reply'); assert.equal(why(say()), 'repeated'); assert.equal(b.world.recall('ann', true).bond.affection, 1);
});

each('B. erased and back in one tick: old acts are gone, stored or not, and the new one is kept', (_, kind) => {
  const { spawn } = rooms.ROOMS.lobby;
  for (const name of ['old', 'pending', 'fresh']) {
    const b = new Bench(kind.make()), ann = b.person('ann').join(); ann.walk(5, 9);
    const bea = () => until(b, () => at(b, 'bea', ann, 1.8) && at(b, 'kit', spawn, 1.8));
    bea(); assert.equal(ann.ask({ type: 'talk.request', npc: 'bea', act: 'old' })[0].type, 'answer'); assert.equal(b.store.receipt('p:ann', 'old'), 'staff:bea');
    bea(); ann.post({ type: 'talk.request', npc: 'bea', act: 'pending' }); b.world.send({ type: 'erase', key: 'ann' });
    // Back at once on a new connection, and speaking to Kit by the way in under one of the names.
    ann.open('join'); ann.visit = 1; ann.post({ type: 'talk.request', npc: 'kit', act: name });
    ann.hear(b.pass(1)); assert.deepEqual(ann.heard.map((m) => m.type), ['welcome', 'placed', 'answer'], name);
    const kept = () => {
      for (const act of ['old', 'pending', 'fresh']) assert.equal(b.store.receipt('p:ann', act), act === name ? 'staff:kit' : undefined, `${name} ${act}`);
      assert.deepEqual(b.world.recall('ann', true).visits, { bea: 0, len: 0, kit: 1 }, name);
    };
    kept(); assert.equal(why(ann.ask({ type: 'talk.request', npc: 'kit', act: name })), 'repeated', name);
    b.world.close(); b.store = b.store.reopen(); b.open(); kept();
    b.world.close(); b.store.drop();
  }
});

each('B. a write that fails in that tick is all or nothing, and the deletion can be sent again', (_, kind) => {
  let broke = 0, landed = 0;
  for (const when of ['before', 'after']) for (const dead of [false, true]) for (let step = 1; ; step++) {
    const b = new Bench(kind.make()), { ann, other } = pair(b), where = `${step} ${when} ${dead}`;
    both(b, { ann, other });
    b.store.fuse.arm(step, when, dead);
    const out = b.pass(1), { broken } = b.store.fuse;
    if (!broken) { b.world.close(); b.store.drop(); break; }
    broke++;
    assert.deepEqual([out.erased, out.private.some((p) => p.message.type === 'answer')], [[], false], where);
    if (dead) { b.store = b.store.reopen(); b.open(); }
    const done = b.store.receipt('p:ann2', 'mine') !== undefined; if (done) landed++;
    assert.equal(b.world.recall('ann2', true)?.visits.kit ?? 0, done ? 1 : 0, where);
    assert.equal(b.store.receipt('p:ann', 'eraseMe'), undefined, where);
    b.world.send({ type: 'erase', key: 'ann' }); assert.deepEqual(b.pass(1).erased, ['ann'], where);
    assert.ok(!rows(b).includes('p:ann'), where); assert.equal(b.store.receipt('p:ann2', 'mine') !== undefined, done, where);
    b.world.close(); b.store.drop();
  }
  assert.ok(broke >= 20 && landed >= 2, `${broke} ${landed}`);
});
