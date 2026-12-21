// Acts done once, damaged rows, grace and looks, on both storages.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Bench, seen, until, World } from './harness.mjs';
import { each } from './story.mjs';
import { storages } from './storages.mjs';

const why = (heard) => heard.find((m) => m.type === 'refused')?.why;
const free = (b, at, reach) => () => { const d = seen(b, 'doris'); return d.room === 'lobby' && !d.busy && Math.hypot(d.x - at.x, d.y - at.y) < reach; };
const doris = (b, p) => { until(b, free(b, p, 2.6)); assert.equal(p.ask({ type: 'talk.request', npc: 'doris' })[0].type, 'talk.grant'); };
const say = (p, act, text = 'thanks') => p.post({ type: 'talk.say', conv: p.conv, text, act }).after(1);
const reply = (p) => p.heard.find((m) => m.type === 'talk.reply');

// ---------- 1. repeated acts ----------

each('1. an act is done once, however late or from wherever it is sent again', (store) => {
  const b = new Bench(store), ann = b.person('ann').join(); ann.walk(5, 9);
  doris(b, ann);
  for (let i = 0; i <= 8; i++) { say(ann, 'act' + i); assert.equal(reply(ann)?.act, 'act' + i); }
  assert.equal(b.world.recall('ann', true).bond.affection, 9);
  assert.equal(why(say(ann, 'act8').heard), 'repeated');
  // Reopened, back again, the very first act: still refused.
  b.world.close(); b.store = b.store.reopen(); b.open(); ann.join(); ann.walk(5, 9); doris(b, ann);
  assert.equal(why(say(ann, 'act0').heard), 'repeated'); assert.equal(b.world.recall('ann', true).bond.affection, 9);
  // Hundreds of acts later, the first is still known.
  for (let i = 9; i < 300; i++) { say(ann, 'act' + i); assert.ok(reply(ann)); }
  assert.equal(why(say(ann, 'act0').heard), 'repeated'); assert.equal(why(say(ann, 'act1', 'bea').heard), 'repeated');
  // An act's name used for another kind of act is refused too, and counted nowhere.
  until(b, () => { const p = seen(b, 'bea'); return p?.room === 'lobby' && !p.busy && Math.hypot(p.x - ann.x, p.y - ann.y) < 1.8; });
  assert.equal(why(ann.ask({ type: 'talk.request', npc: 'bea', act: 'act3' })), 'invalid'); assert.equal(b.world.recall('ann', true).visits.bea, 0);
});

each('1. the same act sent to Doris and to Bea in one tick: only the first', (store) => {
  const b = new Bench(store), ann = b.person('ann').join(); ann.walk(5, 9);
  until(b, () => { const d = seen(b, 'doris'), p = seen(b, 'bea'); return free(b, ann, 2.6)() && p?.room === 'lobby' && !p.busy && Math.hypot(p.x - 5, p.y - 9) < 1.8; });
  doris(b, ann);
  ann.post({ type: 'talk.say', conv: ann.conv, text: 'thanks', act: 'same' }).post({ type: 'talk.request', npc: 'bea', act: 'same' }).after(3);
  assert.deepEqual(ann.heard.map((m) => m.type === 'refused' ? m.why : m.type), ['invalid', 'talk.reply']);
  assert.deepEqual(b.world.recall('ann', true).visits.bea, 0); assert.equal(b.world.recall('ann', true).bond.affection, 1);
  b.world.close(); b.store = b.store.reopen(); b.open(); assert.equal(b.store.receipt('p:ann', 'same'), 'doris');
});

each('1. an act cut off before it was answered can be sent again, once', (store) => {
  const b = new Bench(store, { replyTicks: 60 }), ann = b.person('ann').join(); ann.walk(5, 9); doris(b, ann);
  // Lost connection before the answer: freed, and done on the retry.
  say(ann, 'cut'); ann.end('lost').after(10); ann.resume(); assert.equal(ann.heard[0].conv, ann.conv);
  ann.post({ type: 'talk.say', conv: ann.conv, text: 'thanks', act: 'cut' }).after(70); assert.equal(reply(ann)?.act, 'cut');
  // Taken over by another device mid-turn: the same.
  say(ann, 'swap'); ann.resume(); ann.post({ type: 'talk.say', conv: ann.conv, text: 'thanks', act: 'swap' }).after(70); assert.equal(reply(ann)?.act, 'swap');
  // Waiting for its answer, the same act is already under way: refused, not done twice.
  say(ann, 'wait'); assert.equal(why(say(ann, 'wait').heard), 'repeated'); ann.after(70); assert.equal(reply(ann)?.act, 'wait');
  assert.equal(b.world.recall('ann', true).bond.affection, 3);
  for (const act of ['cut', 'swap', 'wait']) assert.equal(why(say(ann, act).heard), 'repeated');
});

each('1. a staff talk and a Doris turn must have an act; session acts are kept for the stay only', (store) => {
  const b = new Bench(store), ann = b.person('ann').join(), bob = b.person('bob', false).join(); ann.walk(5, 9); bob.walk(5.2, 9.1);
  until(b, () => { const p = seen(b, 'bea'); return p?.room === 'lobby' && !p.busy && Math.hypot(p.x - 5, p.y - 9) < 1.6; });
  for (const act of [undefined, '', 'a b', 'x'.repeat(65), 7]) assert.equal(why(ann.ask({ type: 'talk.request', npc: 'bea', act })), 'invalid');
  assert.equal(bob.ask({ type: 'talk.request', npc: 'bea', act: 'b1' })[0].type, 'answer');
  b.run(170); assert.equal(why(bob.ask({ type: 'talk.request', npc: 'bea', act: 'b1' })), 'repeated');
  doris(b, ann); assert.equal(why(ann.ask({ type: 'talk.say', conv: ann.conv, text: 'hello' })), undefined);
  assert.equal(why(ann.ask({ type: 'talk.say', conv: ann.conv, text: 'hello', act: undefined })), 'invalid');
  b.world.close(); assert.ok(!/b1|bob/.test(b.store.text()));
});

test('1. an act whose write failed or whose confirmation was lost: the stored answer decides', () => {
  for (const kind of storages) for (const when of ['before', 'after']) for (let at = 1; at <= 7; at++) {
    if (kind.skip) continue;
    const b = new Bench(kind.make()), ann = b.person('ann').join(); ann.walk(5, 9); doris(b, ann);
    b.store.fuse.arm(at, when); say(ann, 'risky'); ann.after(2);
    if (!b.store.fuse.broken) { b.store.drop(); continue; }
    const landed = b.store.receipt('p:ann', 'risky') === 'doris', bond = () => b.world.recall('ann', true).bond.affection;
    assert.equal(bond(), landed ? 1 : 0, `${kind.name} ${at} ${when}`);
    ann.join(); ann.walk(5, 9); doris(b, ann); say(ann, 'risky');
    assert.deepEqual(ann.heard.map((m) => m.type === 'refused' ? m.why : m.type), [landed ? 'repeated' : 'talk.reply'], `${kind.name} ${at} ${when} ${JSON.stringify(ann.heard)}`); assert.equal(bond(), 1);
    b.store.drop();
  }
});

// ---------- 2. damaged personal rows ----------

each('2. a damaged half of a memory is never taken for a missing one', (store) => {
  const b = new Bench(store), ann = b.person('ann').join(); ann.walk(5, 9); doris(b, ann); say(ann, 'a1'); until(b, () => b.store.events().length > 0); b.world.close();
  const good = b.store.load(), row = good.people.findIndex((p) => p.key === 'p:ann'), was = JSON.parse(good.people[row].data);
  const as = (f) => { const d = structuredClone(good); f(d); return d; }, data = (v) => as((d) => { d.people[row].data = typeof v === 'string' ? v : JSON.stringify(v); });
  const { bond, last } = was.doris;
  const bad = {
    'Doris half null': data({ doris: null }), 'empty': data({}), 'visits null': data({ visits: null, doris: was.doris }), 'visits empty': data({ visits: {}, doris: was.doris }),
    'a visit missing': data({ visits: { bea: 1, len: 0 }, doris: was.doris }), 'a visit extra': data({ visits: { bea: 1, len: 0, kit: 0, bob: 2 } }), 'a visit negative': data({ visits: { bea: -1, len: 0, kit: 0 } }),
    'a visit as text': data({ visits: { bea: '1', len: 0, kit: 0 } }), 'no bond': data({ doris: { last } }), 'bond short': data({ doris: { bond: { affection: 1 }, last } }),
    'bond extra': data({ doris: { bond: { ...bond, wallet: 1 }, last } }), 'bond fraction': data({ doris: { bond: { ...bond, trust: 0.5 }, last } }), 'last missing': data({ doris: { bond } }),
    'last as object': data({ doris: { bond, last: {} } }), 'last twice': data({ doris: { bond, last: [['bea', 0], ['bea', 0]] } }), 'last unknown': data({ doris: { bond, last: [['chet', 0]] } }),
    'an unknown field': data({ ...was, done: ['x'] }), 'not an object': data('[1]'), 'a session row': as((d) => { d.people[row].key = 's:test'; }),
    'a bare key': as((d) => { d.people[row].key = 'test'; }), 'an empty key': as((d) => { d.people[row].key = 'p:'; }),
    'an event numbered 0': as((d) => { d.events.first = 0; }),
  };
  for (const [name, saved] of Object.entries(bad)) { let wrote = 0; assert.throws(() => World.open({ load: () => saved, commit: () => wrote++, receipt() {} }, b.options), Error, name); assert.equal(wrote, 0, name); }
  const ok = World.open({ load: () => good, commit() {}, receipt() {} }, b.options); assert.equal(ok.recall('ann', true).bond.affection, 1);
  for (const half of [{ visits: { bea: 2, len: 0, kit: 1 } }, { doris: was.doris }]) assert.ok(World.open({ load: () => data(half), commit() {}, receipt() {} }, b.options));
});

// ---------- 3. grace ----------

// Grace is counted in ticks of the steady clock, dropped ticks included: 450 is 15 seconds,
// to the nearest 33 ms, between the passes that handle the loss and the resume.
each('3. grace is fifteen seconds of real time: a stall neither stretches it nor shortens it', (store, kind) => {
  for (const [ticks, held] of [[449, true], [450, false], [451, false], [600, false]]) for (const stall of [false, true]) {
    const b = new Bench(kind.make()), ann = b.person('ann').join(); ann.walk(5, 9); doris(b, ann);
    ann.end('lost'); assert.equal(b.pass(1).private.length, 0);
    if (stall) { ann.open('resume'); ann.hear(b.pass(ticks)); }
    else { for (let i = 1; i < ticks; i++) b.pass(1); ann.open('resume'); ann.hear(b.pass(1)); }
    const where = `${ticks} ticks${stall ? ', in one pass' : ''}`;
    if (held) { assert.equal(ann.heard[0].type, 'welcome', where); assert.equal(ann.heard[0].conv, ann.conv, where); }
    else { assert.deepEqual(ann.heard.map((m) => m.type), ['gone'], where); assert.equal(seen(b, 'doris').busy, false, where); }
    if (stall) assert.ok(b.log.some((e) => e.type === 'ticks-dropped'));
    b.world.close(); b.store.drop();
  }
});

each('3. a conversation near its idle limit keeps its grace, and goes on after it', (store) => {
  const b = new Bench(store), ann = b.person('ann').join(); ann.walk(5, 9); doris(b, ann);
  b.run(2670, 1); ann.end('lost'); b.run(60, 1); ann.resume();
  assert.equal(ann.heard[0].conv, ann.conv); assert.equal(seen(b, 'doris').busy, true);
  b.run(2000, 1); assert.equal(seen(b, 'doris').busy, true, 'idle counts again from the resume');
  say(ann, 'back'); assert.ok(reply(ann));
  // Lost again and never back: free once the grace is over, not before.
  ann.end('lost'); b.run(449, 1); assert.equal(seen(b, 'doris').busy, true); b.run(2, 1); assert.equal(seen(b, 'doris').busy, false);
});

// ---------- 4. looks ----------

test('4. a look holds the creator\'s traits within their choices, and nothing else, wherever it is seen', () => {
  const b = new Bench(new (storages[0].make().constructor)()), sneaky = { hair: 2, privateMarker: 17, wallet: 55, skin: 99, face: 1.5, mood: -1, eyes: '1', build: 2, toString: 3, __proto__: { glasses: 1 } };
  b.world.send({ type: 'join', conn: 'look1', key: 'ann', permanent: true, look: sneaky }); b.pass(1);
  const mine = () => Object.keys(b.world.view(b.world.view('lobby').actors.some((a) => a.kind === 'human') ? 'lobby' : 'mine').actors.find((a) => a.kind === 'human').look).sort();
  assert.deepEqual(b.world.view('lobby').actors.find((a) => a.kind === 'human').look, { hair: 2, build: 2 });
  b.world.send({ type: 'message', conn: 'look1', message: { seq: 1, type: 'travel', to: 'mine' } }); b.pass(1);
  assert.deepEqual(mine(), ['build', 'hair']);
  b.world.send({ type: 'resume', conn: 'look2', key: 'ann', permanent: true }); b.pass(1); assert.deepEqual(mine(), ['build', 'hair']);
  for (const look of [null, 'hair', [1, 2], 5]) { b.world.send({ type: 'join', conn: 'x' + look, key: 'k' + look, permanent: false, look }); b.pass(1); }
  assert.ok(b.world.view('lobby').actors.filter((a) => a.kind === 'human').every((a) => Object.keys(a.look).length === 0));
});

// ---------- visits ----------

test('room-bound acts belong to a visit: an approach, a talk or the bell from before a journey does nothing', () => {
  const b = new Bench(new (storages[0].make().constructor)()), ann = b.person('ann').join(), first = ann.visit; ann.walk(5, 9);
  b.run(60); ann.ask({ type: 'travel', to: 'west' }); b.run(60); ann.ask({ type: 'travel', to: 'lobby' }); ann.walk(5, 9);
  for (const m of [{ type: 'approach', npc: 'bea' }, { type: 'talk.request', npc: 'bea' }, { type: 'talk.request', npc: 'doris' }, { type: 'bell' }]) assert.equal(why(ann.ask({ ...m, visit: first })), 'elsewhere', m.type);
});
