import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Bench, seen, store, until, clock } from '../tests/harness.mjs';
import { Hall, Tab } from '../tests/lines.mjs';
import { storages } from '../tests/storages.mjs';
import { dorisRules } from './doris.ts';

const who = { key: 'a', permanent: false, alone: true };
const other = { ...who, key: 'b' };
function answer(r, text, person = who) {
  const opt = r.prepare(person, text).options[0];
  assert.ok(r.allowed(person, opt));
  assert.ok(r.complete(person, opt));
  return opt;
}

test('supper, quiet, correction, and no assumptions carried to the next visitor', () => {
  const r = dorisRules();
  assert.match(answer(r, 'I’m having supper on my own again.').line, /^Again/);
  assert.equal(answer(r, 'I like the quiet.').act, 'quiet');
  assert.equal(answer(r, 'Eating alone again').act, 'quiet');
  r.over(who.key);
  assert.equal(answer(r, 'Eating alone').act, 'offer');
  assert.equal(answer(r, 'I meant yesterday').act, 'correction');
  assert.notEqual(answer(r, 'yes').act, 'join');
  r.over(who.key);
  assert.equal(answer(r, 'Eating alone again', other).act, 'company');
  assert.equal(answer(r, 'yes', other).act, 'join');
});

test('whole options only, no effects on cancellation, no second completion', () => {
  const r = dorisRules();
  const { options: [o], fallback } = r.prepare(who, 'That trip?');
  assert.ok(!r.allowed(other, o));
  assert.ok(!r.allowed(who, { ...o, line: 'invented' }));
  assert.ok(!r.complete(other, o));
  r.cancel(who.key);
  assert.ok(!r.complete(who, o));
  assert.ok(!r.complete(who, fallback));
  assert.equal(answer(r, 'That trip?').act, 'boundary');
  assert.ok(!r.complete(who, o));
});

test('different guesses, same boundary. A fresh subject is fine. Pressing ends it', () => {
  for (const permanent of [true, false]) {
    const p = { ...who, permanent };
    const r = dorisRules();
    const first = answer(r, 'Did you see a circus up there?', p);
    assert.equal(first.act, 'boundary');
    assert.equal(answer(r, 'Who’s Kevin?', p).act, 'fern');
    assert.equal(answer(r, 'Tell me', p).act, 'finish');
    assert.equal(r.willing(p, 'after').how, 'no');
    r.over(p.key);
    assert.equal(answer(r, 'Did you see a parade up there?', p).line, first.line);
  }
});

test('Weather needs both facts. A break is a refusal, not a duty', () => {
  const c = {}, r = dorisRules(() => c);
  for (const due of [true, false]) for (const unread of [true, false]) {
    Object.assign(c, { weatherDue: due, instrumentsUnread: unread });
    assert.equal(r.duty(), due && unread);
    for (const when of ['ask','offer','accept','after']) {
      const w = r.willing(who, when);
      assert.equal(w.how, due && unread ? 'later' : 'yes');
      assert.equal(w.line.includes('wireless'), due && unread);
    }
  }
  c.needsBreak = true;
  assert.equal(r.willing(who, 'ask').how, 'no');
  assert.equal(r.duty(), false);
});

const request = { type: 'talk.request', npc: 'doris' };
const last = (p, type) => p.heard.findLast(m => m.type === 'talk.' + type);
const say = (p, text, extra) => p.post({ type: 'talk.say', conv: p.conv, text, ...extra });
function desk(options = {}) {
  const conditions = {};
  const b = new Bench(new store.MemoryStore(), { rules: () => dorisRules(() => conditions), ...options });
  const people = ['a','b','c'].map((id, i) => {
    const p = b.person(id).join();
    p.walk(5 + i / 4, 9);
    return p;
  });
  until(b, () => {
    const d = seen(b, 'doris');
    return d.room === 'lobby' && !d.busy && !d.moving && Math.hypot(d.x - 5, d.y - 9) < 2.5;
  });
  function go(ticks = 1) {
    const out = b.run(ticks, 1);
    for (const p of people) p.hear(out);
    return out;
  }
  return { b, conditions, people, go };
}

test('100 races, private place, no interruption, cancel and stale offer', () => {
  const { people, go } = desk();
  for (let i = 0; i < 100; i++) {
    const [a,b,c] = people;
    a.post(request); b.post(request); go();
    assert.ok(last(a,'grant') && !last(b,'grant'));
    assert.equal(last(b,'place').place, 1);
    assert.ok(!last(c,'place'));
    b.post(request); c.post(request); go();
    assert.equal(last(c,'place').place, 2);
    assert.equal(c.ask({ type: 'bell' })[0].why, 'busy');
    b.post({ type: 'talk.leave' }); go();
    assert.equal(last(c,'place').place, 1);
    a.post({ type: 'talk.end', conv: a.conv }); go();
    assert.ok(last(c,'offer'));
    c.post({ type: 'talk.pass', offer: c.offer }); go();
    c.post({ type: 'talk.accept', offer: c.offer }); go();
    assert.equal(c.heard[0].why, 'elsewhere');
    people.reverse();
  }
});

test('private decline, postponement, order on return and offer expiry', () => {
  const { conditions, people: [a,b,c], go } = desk();
  conditions.needsBreak = true;
  a.post(request); go();
  assert.equal(last(a,'closed').why, 'no');
  assert.equal(b.heard.length, 0);
  Object.assign(conditions, { needsBreak: false, weatherDue: true, instrumentsUnread: true });
  b.post(request); c.post(request); go();
  assert.equal(last(b,'place').place, 1);
  assert.equal(last(c,'place').place, 2);
  conditions.instrumentsUnread = false; go();
  assert.ok(last(b,'offer'));
  go(clock.seconds(10) + 1);
  assert.equal(last(b,'closed').why, 'expired');
  assert.ok(last(c,'offer'));
});

test('14 seconds resumes. After grace the next visitor has the offer', () => {
  const { people: [a,b], go } = desk();
  a.post(request); b.post(request); go();
  const conv = a.conv;
  a.end('lost'); go(clock.seconds(14)); a.open('resume'); go();
  assert.equal(last(a,'resumed').conv, conv);
  a.end('lost'); go(clock.seconds(16));
  assert.ok(last(b,'offer'));
});

test('no reply after closing at two seconds, or after a five-second stall and double retry', () => {
  const pending = [];
  const { b, people: [a,p], go } = desk({ ask: q => pending.push(q) });
  const write = ({conv,turn}) => b.world.send({ type: 'written', conv, turn, pick: 0 });
  a.post(request); p.post(request); go();
  say(a,'that trip'); go(clock.seconds(2));
  a.post({ type: 'talk.end', conv: a.conv }); go();
  p.post({ type: 'talk.accept', offer: p.offer }); go(clock.seconds(3));
  write(pending[0]); go();
  assert.ok(!last(a,'reply') && !last(p,'reply'));
  say(p,'that trip'); go(clock.seconds(5) + 2);
  assert.equal(last(p,'stalled').turn, 1);
  say(p,'that trip',{ retry: 1 }); say(p,'that trip',{ retry: 1 }); go();
  assert.equal(pending.length, 3);
  write(pending[1]); write(pending[2]); write(pending[2]); go();
  assert.equal(p.heard.filter(m => m.type === 'talk.reply').length, 1);
  assert.match(last(p,'reply').line, /don’t want/);
  assert.ok(!last(p,'closed'));
});

test('real gateway, resync, late arrival, next listener, no private wording in storage', () => {
  const h = new Hall(storages[0].make(), { world: { rules: () => dorisRules() } });
  const a = new Tab(h,'alice').in(), b = new Tab(h,'bob').in();
  a.walk(5,9); b.walk(5.5,9);
  const ask = (p,text) => {
    p.raw({ seq: ++p.seq, type: 'talk.say', conv: last(p,'grant').conv, act: 'turn-' + p.seq, turn: 1, text });
    h.run(300);
    return last(p,'reply').line;
  };
  a.post(request); h.run(300);
  const reply = ask(a,'Supper on my own again MARKER');
  assert.match(reply,/company/);
  const c = new Tab(h,'carol').in();
  b.raw({ type: 'resync', visit: b.visit }); h.run(300);
  a.raw({ seq: ++a.seq, type: 'talk.end', conv: last(a,'grant').conv }); h.run(300);
  b.post(request); h.run(300);
  const refusal = ask(b,'What did Alice say?');
  assert.equal(refusal,answer(dorisRules(),'What did Alice say?').line);
  assert.match(refusal,/ask them/);
  h.gate.stop();
  for (const text of [JSON.stringify(b.heard), JSON.stringify(c.heard), JSON.stringify(h.log), h.store.text()]) {
    assert.ok(!text.includes(reply) && !text.includes('MARKER'));
  }
});

test('a private closing line, then a clean slate for the next visitor', () => {
  const { people: [a,b], go } = desk();
  a.post(request); b.post(request); go();
  say(a, 'what did you see up there?'); go();
  assert.ok(!last(a,'closed'));
  say(a, 'please'); go();
  assert.match(last(a,'closed').line,/Good afternoon/);
  assert.ok(!JSON.stringify(b.heard).includes('afternoon'));
  b.post({ type: 'talk.accept', offer: b.offer }); go();
  say(b,'that trip'); go();
  assert.match(last(b,'reply').line,/don’t want/);
  assert.ok(!last(b,'closed'));
});

test('a postponed conversation returns by consent only, alone and after the queue', () => {
  for (const action of ['pass','accept','leave','interrupted']) {
    const { conditions, people: [a,b,c], go } = desk();
    a.post(request); b.post(request); go();
    Object.assign(conditions, { weatherDue: true, instrumentsUnread: true });
    go();
    assert.equal(last(a,'closed').why, 'later');
    conditions.weatherDue = false; go();
    assert.equal(last(b,'offer').kind, 'turn');
    b.post({type:'talk.pass', offer:b.offer}); go();
    assert.ok(!last(a,'offer'));
    b.post({type:'travel',to:'mine'}); c.post({type:'travel',to:'mine'}); go();
    for (let i = 0; !last(a,'offer') && i < 1800; i++) go();
    assert.equal(last(a,'offer').kind, 'back');
    assert.ok(!last(a,'offer').line);
    if (action === 'interrupted') {
      const p = a.bench.person('new').join();
      p.walk(5.5,9);
    }
    a.post(action === 'leave' ? {type:'travel',to:'mine'} :
      {type: action === 'pass' ? 'talk.pass' : 'talk.accept', offer:a.offer});
    go();
    assert.equal(!!last(a,'grant'), action === 'accept', action);
  }
});

test('a replacement drops the old turn. A completed answer is replayed only until heard', () => {
  const pending = [];
  const { b, people: [a,other], go } = desk({ ask: q => pending.push(q) });
  const finish = ({conv,turn}) => b.world.send({type:'written',conv,turn,pick:0});
  a.post(request); go();
  say(a,'Who’s Kevin?'); go();
  const old = a.conn;
  a.open('resume'); go();
  finish(pending[0]);
  assert.ok(!go().private.some(p => p.message.type === 'talk.reply'));
  say(a,'Who’s Kevin?',{retry:1}); go();
  finish(pending[1]);
  const out = go();
  assert.ok(!out.private.some(p => p.conn === old || p.conn === other.conn));
  const first = last(a,'reply');
  assert.match(first.line,/fern/);
  a.open('resume'); go();
  assert.deepEqual(last(a,'reply'),first);
  a.post({type:'talk.heard',conv:a.conv,turn:first.turn}); go();
  a.open('resume'); go();
  assert.ok(!last(a,'reply'));
});
