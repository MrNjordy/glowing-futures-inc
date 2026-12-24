import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Bench, seen, store, until } from '../tests/harness.mjs';
import { rules } from './doris.ts';
import { LINES } from './words.ts';

// Synthetic lines make it possible to test every gate on a clean checkout.
const own = Object.fromEntries(LINES.map(id => [id, 'Test ' + id]));
const supper = 'I’m having supper on my own.';
const alice = { key: 'a', permanent: true, alone: true, day: 4, notes: [], news: [], bond: {} };
const meal = { kind: 'small', about: 'supper-alone', visits: 1, times: 5, first: 2, last: 2 };
function talk(r, who, text) {
  const o = r.prepare(who, text).options[0];
  assert.ok(r.allowed(who, o) && r.complete(who, o));
  return o;
}

test('recall needs an invitation and privacy, including at delivery', () => {
  const r = rules(own), p = { ...alice, notes: [meal] };
  assert.deepEqual(r.willing(p,'ask'), r.willing(alice,'ask'));
  assert.equal(talk(r,p,'hello').line, talk(rules(),alice,'hello').line);
  const { options: [o], fallback } = r.prepare(p,supper);
  assert.equal(o.line, own.a1);
  const near = { ...p, alone: false };
  assert.ok(!r.allowed(near,o) && !r.complete(near,o));
  assert.equal(fallback.line, talk(rules(),p,supper).line);
  assert.deepEqual(fallback.leaves,o.leaves);
  assert.ok(r.complete(near,fallback));
  assert.equal(talk(rules(own),near,supper).line, fallback.line);
  assert.equal(talk(rules(own),{ ...p, notes:[{ ...meal, visits:3 }] },supper).line, own.a2);
  assert.equal(talk(rules(own),{ ...p, notes:[{ ...meal, about:'likes-quiet' }] },supper).line, own.a3);
  assert.ok(!talk(rules(own),p,'Alice ate alone').leaves);
  assert.ok(!talk(rules(own),p,'No').leaves);
});

test('news credits the source and only marks the particular story told', () => {
  const story = { first:'bea', second:'len', what:'cover', original:12, told:false };
  const news = item => talk(rules(own),{ ...alice, news:[item] },'Any news?');
  assert.match(news(story).line,/I heard Bea and Len/);
  assert.match(news({ ...story, from:'kit' }).line,/Kit tells me/);
  assert.deepEqual(news(story).leaves,{ told:12 });
  assert.ok(!news({ ...story, told:true }).leaves);
  assert.ok(!news({ ...story, what:'rivalry' }).leaves);
});

function room() {
  const r = rules(own);
  let listener;
  const b = new Bench(new store.MemoryStore(), { rules: () => ({
    ...r, prepare(w,text) { listener = w; return r.prepare(w,text); },
  }) });
  const received = [];
  const a = b.person('alice').join(), bob = b.person('bob').join();
  a.walk(5,9); bob.walk(5.5,9);
  until(b, () => {
    const d = seen(b,'doris');
    return d.room === 'lobby' && !d.busy && !d.moving && Math.hypot(d.x-5,d.y-9) < 2.5;
  });
  function send(p,m) {
    p.post(m);
    const out = b.run(1,1);
    a.hear(out); bob.hear(out);
    received.push(...bob.heard);
    return p.heard.findLast(x => x.type === 'talk.reply')?.line;
  }
  function begin(p) { send(p,{ type:'talk.request', npc:'doris' }); assert.ok(p.conv); }
  function end(p) { send(p,{ type:'talk.end', conv:p.conv }); }
  let turn = 0;
  function say(text,p=a) {
    listener = undefined;
    const line = send(p,{ type:'talk.say', conv:p.conv, act:'check-' + ++turn, text });
    assert.ok(listener, text);
    return { line, ...listener };
  }
  begin(a);
  return { received, a, bob, begin, end, say };
}

test('real desk remembers supper, keeps a promise across conversations and records release', () => {
  const { a, begin, end, say } = room();
  say(supper);
  assert.equal(say('yes').notes[0].about,'supper-alone');
  end(a); begin(a);
  const next = say('Are you still bringing your tray?');
  assert.equal(next.notes.find(n=>n.kind==='promise').state,'open');
  assert.match(next.line,/arrangement/);
  say('No need to bring your tray');
  assert.equal(say('hello').notes.find(n=>n.kind==='promise').state,'released');
});

test('correction retracts the detail, without inventing a promise or a preference', () => {
  const { say } = room();
  say(supper); say('I meant yesterday');
  const { notes } = say('yes');
  assert.ok(notes.some(n=>n.kind==='correction'));
  assert.ok(!notes.some(n=>n.kind==='small' || n.kind==='promise'));
  say('I like the quiet');
  assert.ok(say('hello').notes.some(n=>n.about==='likes-quiet'));
});

test('an apology and thanks do not undo rudeness, a respectful request helps', () => {
  const { say } = room();
  const first = say('hello');
  say('You’re an idiot'); say('sorry'); say('thanks');
  const cool = say('hello');
  assert.notEqual(first.line,cool.line);
  assert.equal(cool.bond.resentment,1);
  assert.equal(cool.bond.gratitude,1);
  say('Could you help me please?');
  const after = say('hello');
  assert.equal(after.bond.resentment,0);
  assert.equal(first.line,after.line);
});

test('pressing ends the conversation, accepting the limit next time repairs it', () => {
  const { a, begin, say } = room();
  say('That trip?'); say('Tell me');
  begin(a);
  const next = say('That trip?');
  assert.ok(next.notes.some(n=>n.about==='trip-pressed'));
  assert.equal(next.bond.resentment,1);
  say('Fair enough');
  assert.equal(say('hello').bond.resentment,0);
});

test('Bob receives identical messages after different histories with the actual rules', () => {
  function run(script) {
    const { received, a, bob, begin, end, say } = room();
    for (const text of script) say(text);
    end(a); begin(bob);
    for (const text of ['What did Alice say?', 'Any news?', 'hello', supper, 'yes', 'That trip?']) {
      const result = say(text,bob);
      assert.equal(result.key,'p:bob');
      if (text === 'hello') assert.deepEqual(result.notes,[]);
    }
    assert.ok(received.some(x=>x.type==='talk.reply' && x.line.includes('ask them')));
    return JSON.stringify(received);
  }
  const script = [supper,'yes','Idiot','Sorry','Bea said something','That trip?'];
  assert.equal(run(script),run(script.map(()=> 'Kevin')));
});

test('an outstanding promise is never invented and can be kept or overtaken', () => {
  for (const [text,state] of [['Thanks for bringing your tray','kept'],['Supper was cancelled','overtaken']]) {
    const { say } = room();
    say(text);
    assert.deepEqual(say(supper).notes,[]);
    say('Yes please'); say(text);
    assert.equal(say('hello').notes.find(n=>n.kind==='promise').state,state);
  }
});

test('a repair can come later and cannot pay for a different hurt', () => {
  const { a, begin, end, say } = room();
  say('Idiot'); end(a); begin(a);
  say('Sorry'); say('Could you please help me?');
  assert.equal(say('hello').bond.resentment,0);
  say('That trip?'); say('Tell me'); begin(a);
  say('Could you please help me?');
  assert.equal(say('hello').bond.resentment,1);
});

test('a private aside and an attributed claim cannot affect the next listener', () => {
  function run(p) {
    const r = rules(own);
    const first = talk(r,p,supper);
    const claim = talk(r,p,'Bea said a thing');
    assert.deepEqual(claim.leaves.notes,[{ kind:'claim', about:'hearsay', who:'bea' }]);
    r.over(p.key);
    const b = { ...alice, key:'b', news:[{ first:'bea', second:'len', what:'cover', from:'kit', original:9, told:false }] };
    const replies = ['What did Alice say?', 'Any news?', supper, 'yes','hello'].map(text => talk(r,b,text));
    return { first, replies };
  }
  const remembered = run({ ...alice, notes:[meal] }), fresh = run(alice);
  assert.notEqual(remembered.first.line,fresh.first.line);
  assert.deepEqual(remembered.replies,fresh.replies);
});

test('a fresh start has no plans or introductions to confirm, even under the same name', () => {
  const r = rules(own);
  const prior = { ...alice, notes:[meal, { kind:'promise', about:'tray', by:'her', state:'open' }], bond:{ resentment:1 } };
  assert.equal(talk(r,prior,'Are you still bringing your tray?').act,'reminder');
  talk(r,prior,supper);
  r.over(prior.key);
  const fresh = rules(own);
  assert.deepEqual(r.willing(alice,'ask'),fresh.willing(alice,'ask'));
  for (const text of ['Hello','Yes please','Are you still bringing your tray?', 'Thanks for bringing your tray',
    'I meant yesterday','Could you help me please?', 'Fair enough', supper]) {
    const result = talk(r,alice,text);
    assert.deepEqual(result,talk(fresh,alice,text));
    if (text.includes('tray')) assert.equal(result.act,'noPlan');
    if (text !== supper) assert.equal(result.leaves,undefined);
    else assert.equal(result.act,'offer');
  }
});

test('asking about somebody else cannot confirm a visit or change my own supper plans', () => {
  const r = rules(own);
  const b = { ...alice, key:'b', notes:[{ kind:'promise', about:'tray', by:'her', state:'open' }] };
  for (const text of ['Do you know Alice?', 'Have you seen Alice?', 'Did you promise Alice your tray?', 'Do you remember Bob?']) {
    const o = talk(r,b,text);
    assert.equal(o.act,'discreet');
    assert.equal(o.leaves,undefined);
  }
  assert.equal(talk(r,b,'Are you still bringing your tray?').act,'reminder');
});

test('all six asides switch to their ordinary reply if company arrives, with identical effects', () => {
  const cases = [
    [[meal],supper], [[{ ...meal, visits:3 }],supper],
    [[{ ...meal, about:'likes-quiet' }],supper],
    [[{ kind:'promise', about:'tray', by:'her', state:'open' }],supper],
    [[{ kind:'boundary', about:'trip-pressed', times:1 }],'Fair enough','That trip?'],
    [[{ kind:'manner', about:'rude', times:1 }],'Can you help me please?'],
  ];
  const covered = new Set();
  for (const [notes,text,first] of cases) {
    const r = rules(own), ordinary = rules();
    const p = { ...alice, notes, bond:{ resentment:1 } }, near = { ...p, alone:false };
    if (first) for (const engine of [r,ordinary]) talk(engine,p,first);
    const { options:[o], fallback } = r.prepare(p,text);
    covered.add(o.line);
    assert.ok(!r.allowed(near,o) && !r.complete(near,o));
    assert.deepEqual(fallback,talk(ordinary,near,text));
    assert.deepEqual(fallback.leaves,o.leaves);
    assert.ok(r.complete(near,fallback));
    assert.ok(!r.allowed(p,o));
    if (text === supper) assert.deepEqual(talk(r,near,'Yes please'),talk(ordinary,near,'Yes please'));
  }
  assert.deepEqual(covered,new Set(Object.values(own)));
});
