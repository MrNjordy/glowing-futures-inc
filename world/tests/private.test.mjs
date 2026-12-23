// Nobody else receives what is said to Doris, or any clue to it, through the
// real gateway: what one connection gets, as text, before anything reads it. Every check has a leak planted
// that it has to catch, or it would prove nothing.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { chance, load } from './harness-more.mjs';
import { Hall, Tab, write } from './lines.mjs';
import { storages } from './storages.mjs';

const { plain } = load('world/core/desk.js');
const PRIVATE = /^talk\./;
/** A hall that keeps every text each tab is sent. `leak`: something put wrong on purpose. */
function hall({ rules, leak, ask, replyTicks } = {}) {
  const h = new Hall(storages[0].make(), { world: { rules, ask, replyTicks } });
  if (leak) { const { pass } = h.world; h.world.pass = (...at) => { const out = pass.apply(h.world, at); leak(out, h); return out; }; }
  h.tab = (as) => { const t = new Tab(h, as), { hear } = t; t.raw_ = []; t.hear = (m) => { t.raw_.push(JSON.stringify(m)); hear.call(t, m); if (m.type === 'talk.offer') t.offer = m.offer; if (m.type === 'talk.grant') { t.conv = m.conv; t.turn = 0; } if (['talk.reply', 'talk.stalled', 'talk.resumed'].includes(m.type)) { t.conv = m.conv; t.turn = m.turn; } }; return t; };
  h.doris = () => h.world.view('lobby').actors.find((x) => x.id === 'doris');
  return h;
}
const bare = (t, m) => { t.raw({ seq: ++t.seq, ...m }); return t; }, talk = (t) => t.post({ type: 'talk.request', npc: 'doris' }), end = (t) => bare(t, { type: 'talk.end', conv: t.conv });
const say = (t, text, more) => bare(t, { type: 'talk.say', conv: t.conv, turn: (t.turn ?? 0) + 1, text, act: `${t.as}-${t.line.n ?? ''}${t.hall.t}-${t.seq}`, ...more });
const talks = (t) => t.raw_.filter((x) => x.includes('"type":"talk.')), of = (t, type) => t.heard.findLast((m) => m.type === type);
const free = (h, t) => { for (let i = 0; ; i++) { const d = h.doris(); if (d && !d.busy && !d.moving && Math.hypot(d.x - t.x, d.y - t.y) < 2.6) return; assert.ok(i < 5000); h.pass(); } };

describe('1. twin worlds: the same shift twice, and only the words differ', () => {
  const lines = (tag) => (sim) => { const p = plain(sim); let n = 0; return { ...p, prepare: (who, text) => { const r = p.prepare(who, text), o = r && { act: 'answer', line: `${tag} ${++n}, about “${text}”` }; return o && { options: [o], fallback: o }; } }; };
  /** Alice talks, is cut off, comes back; Bob walks, resyncs, changes room, waits, and has his own turn. All he ever got. */
  function shift(tag, words, leak) {
    const h = hall({ rules: lines(tag), leak }), a = h.tab('alice').in(), b = h.tab('bob').in(); a.walk(5, 9); b.walk(6.2, 9.4); free(h, a);
    talk(a); h.pass(); assert.ok(a.conv); let i = 0; const tell = () => { say(a, words[i++ % words.length]); h.run(900); };
    tell(); b.walk(5.6, 8.8); tell(); b.raw({ type: 'resync', visit: b.visit }); tell(); b.post({ type: 'travel', to: 'west' }); h.run(400); tell(); h.run(2500); b.post({ type: 'travel', to: 'lobby' }); h.run(400); b.walk(5.6, 9); tell();
    const secret = b.secret; b.drop(); h.run(600); b.resume(secret); h.run(400); tell(); a.drop(); h.run(1000); a.resume(); h.run(300); tell(); const mark = b.raw_.length; end(a); h.run(300); assert.ok(!b.raw_.slice(mark).some((x) => x.includes('talk.')));
    talk(b); h.run(300); assert.ok(b.conv, JSON.stringify(b.heard.at(-1))); const own = b.raw_.length; say(b, 'What did she say?'); h.run(500); end(b); h.run(12_000); const answer = b.raw_.slice(own).filter((x) => x.includes('talk.reply')); assert.equal(answer.length, 1);
    return { all: b.raw_.filter((x) => !x.includes('talk.reply')), a, h, b };
  }
  const W1 = ['news', 'thanks', 'remember me?', 'bea'], W2 = ['You are a rude machine', 'I ate alone again, and I am sorry for all of it. '.repeat(3), 'Who stole the promotion?', 'len'];
  test('all Bob receives is the same to the letter, his own answer apart', () => {
    const x = shift('first', W1), y = shift('second', W2); assert.equal(x.all.length, y.all.length); assert.deepEqual(x.all, y.all); assert.ok(x.all.length > 100); assert.notDeepEqual(talks(x.a), talks(y.a)); console.log(`  ${x.all.length} messages, ${x.all.join('').length} characters, the same twice`);
  });
  test('a leak is caught, even if all it gives away is whether the answer had an odd number of letters', () => {
    const x = shift('first', W1), lens = (out) => { for (const p of out.private) if (p.message.type === 'talk.reply') out.deliver.push({ conn: 'c2', visit: out.deliver.at(-1)?.visit, message: { type: 'emote', room: 'lobby', id: 'bea', emote: p.message.line.length % 2 ? 'rad' : 'heart' } }); };
    assert.notDeepEqual(shift('second', W2, lens).all, x.all);
  });

  /** Alice and Carol stand at the desk, and one of them talks. Bob is told the same, whichever it is. */
  function who(name, glance) {
    const h = hall(), a = h.tab('alice').in(), c = h.tab('carol').in(), b = h.tab('bob').in(), t = name === 'alice' ? a : c; a.walk(5, 8.9); c.walk(4.6, 10); b.walk(6.4, 9.4); free(h, a);
    if (glance) { const { frame } = h.world; h.world.frame = (room) => { const f = frame.call(h.world, room); return room === 'lobby' && h.doris()?.busy ? { ...f, actors: f.actors.map((x) => (x.id === 'doris' ? { ...x, facing: name === 'alice' ? 'E' : 'S' } : x)) } : f; }; }
    const n = b.raw_.length; talk(t); h.pass(); assert.ok(t.conv); for (const x of ['news', 'thanks']) { say(t, x); h.run(1200); } end(t); h.run(1500); return b.raw_.slice(n);
  }
  test('nor whom she is talking to: the same to the letter whichever of two it is', () => { const x = who('alice'); assert.deepEqual(x, who('carol')); assert.ok(x.length > 15 && x.some((m) => m.includes('"busy":true'))); assert.notDeepEqual(who('alice', true), who('carol', true), 'a glance would give it away'); });
});

describe('2. words marked, then looked for everywhere', () => {
  const run = (leak) => {
    const rules = (sim) => { const p = plain(sim); return { ...p, prepare: (who, text) => { const r = p.prepare(who, text), o = r && { act: 'answer', line: 'REPLYMARK ' + text }; return o && { options: [o], fallback: o }; }, willing: (who, when) => (when === 'after' && who.key.includes('dave') ? { how: 'no', line: 'LASTMARK' } : p.willing(who, when)) }; };
    const h = hall({ rules, leak }), a = h.tab('alice').in(), b = h.tab('bob').in(), c = h.tab('carol'); a.walk(5, 9); b.walk(5.5, 9.3); free(h, a); talk(a); talk(b); h.pass(); const conv = a.conv;
    say(a, 'ASKMARK one'); h.run(300); c.in(); say(a, 'ASKMARK two'); h.run(200); b.raw({ type: 'resync', visit: b.visit }); h.run(300); b.post({ type: 'travel', to: 'mine' }); h.run(2300); b.post({ type: 'travel', to: 'lobby' }); h.run(300); b.walk(5.5, 9.3); talk(b);
    say(a, 'ASKMARK three'); a.drop(); h.run(500); const again = h.tab('alice'); again.secret = a.secret; again.resume(); h.run(300); end(again); h.run(200); bare(b, { type: 'talk.accept', offer: b.offer }); h.run(200); assert.ok(b.conv && b.conv !== conv); say(b, 'What did she say?'); h.run(300);
    h.gate.stop(); const kept = h.store.text(), old = b.raw_.length; h.start(); b.hello(); h.run(300); return { h, a: [...a.raw_, ...again.raw_], others: [...b.raw_, ...c.raw_].filter((x) => !x.includes('What did she say?')), kept, late: b.raw_.slice(old), conv };
  };
  test('on Alice\'s line only: not on another, in the log, in what is stored, or after a restart', () => {
    const r = run(); assert.ok(r.a.some((x) => x.includes('REPLYMARK ASKMARK one')) && r.a.some((x) => x.includes('REPLYMARK ASKMARK two')), 'found where it belongs');
    for (const [what, text] of [['others', r.others.join('\n')], ['log', JSON.stringify(r.h.log)], ['stored', r.kept], ['after a restart', r.late.join('\n')]]) { assert.ok(!/ASKMARK|REPLYMARK|LASTMARK/.test(text), what); assert.ok(!/p:mock|s:mock|mock-/.test(what === 'stored' ? '' : text), what); }
    assert.ok(r.kept.length > 1000 && r.others.length > 50); assert.ok(!r.others.some((x) => x.includes(`"conv":${r.conv}`)), 'not even that there was one');
  });
  test('the same search finds it when it is let out', () => { const r = run((out) => { for (const p of out.private) if (p.message.type === 'talk.reply') out.deliver.push({ conn: 'c2', visit: 1, message: { type: 'line', room: 'lobby', id: 'doris', line: p.message.line } }); }); assert.ok(r.others.some((x) => /REPLYMARK/.test(x))); });
});

describe('3. addressed to one, or not sent', () => {
  test('every private word the world makes is for whoever it concerns, and a room message never carries one', () => {
    let all = 0; const h = hall({ leak: (out) => { for (const d of out.deliver) if (PRIVATE.test(d.message.type)) { all++; assert.equal(d.only, true); assert.ok(out.private.some((p) => p.conn === d.conn && p.message === d.message)); } for (const m of [...out.room, ...out.all]) assert.ok(!PRIVATE.test(m.type)); } });
    const a = h.tab('alice').in(), b = h.tab('bob').in(); a.walk(5, 9); b.walk(5.4, 9.2); free(h, a); talk(a); talk(b); h.pass(); say(a, 'news'); h.run(300); end(a); h.run(300); bare(b, { type: 'talk.pass', offer: b.offer }); h.run(200); assert.ok(all >= 6, `${all}`); assert.equal(a.closed ?? b.closed, undefined);
  });
  test('without that address it stops at the door, whoever it is for', () => {
    const h = hall({ leak: (out) => { for (const d of out.deliver) delete d.only; } }), a = h.tab('alice').in(); a.walk(5, 9); free(h, a); talk(a); h.run(300); assert.deepEqual(talks(a), []); assert.ok(h.doris().busy);
    for (const type of ['talk.reply', 'talk.grant', 'talk.place', 'talk.offer', 'talk.closed', 'talk.stalled', 'talk.resumed']) assert.equal(write({ conn: 'c1', visit: 1, message: { type, conv: 1, line: 'x' } }), undefined);
  });
  test('on another stay, an answer is not for him any more', () => {
    const h = hall({ replyTicks: 3 }), a = h.tab('alice').in(); a.walk(5, 9); free(h, a); talk(a); h.pass(); say(a, 'news').post({ type: 'travel', to: 'mine' }); h.run(1000); assert.ok(!of(a, 'talk.reply')); assert.equal(of(a, 'talk.closed').why, 'elsewhere');
  });
});

describe('5. storms: many people, any moment', () => {
  function storm(seed, leak) {
    const rnd = chance(seed), pick = (l) => l[Math.floor(rnd() * l.length)], pending = [], owner = new Map(), wrong = [], count = { reply: 0, granted: 0, retried: 0, stalled: 0, resumed: 0, again: 0 };
    const h = hall({ leak, ask: (q) => { if (rnd() < 0.85) pending.push({ q, at: h.t + (rnd() < 0.25 ? 5500 : rnd() * 4000) }); }, rules: (sim) => { const p = plain(sim); return { ...p, willing: (who, when) => { const r = rnd(); return r < 0.03 ? { how: 'no', line: 'No.' } : p.willing(who, when); }, prepare: (who, text) => { const r = p.prepare(who, text), o = r && { act: 'answer', line: `For ${text}` }; return o && { options: [o], fallback: o }; } }; } });
    const names = ['alice', 'bob', 'carol', 'dave'], tabs = new Map(names.map((n) => [n, h.tab(n).in()])), old = [];
    for (const [i, t] of [...tabs.values()].entries()) t.walk(5 + i * 0.2, 9 + (i % 2) * 0.3); free(h, tabs.get('alice'));
    const check = () => { for (const n of names) for (const t of [tabs.get(n), ...old.filter((o) => o.as === n)]) { for (const x of t.raw_.slice(t.read ?? 0)) { const m = JSON.parse(x); if (!PRIVATE.test(m.type) && !x.includes('For ')) continue; if (m.type === 'talk.grant') { count.granted++; if (owner.has(m.conv)) wrong.push(`${m.conv} granted twice`); owner.set(m.conv, n); }
      if (m.type === 'talk.stalled') count.stalled++; if (m.type === 'talk.resumed') count.resumed++; if (m.type === 'talk.reply') { count.reply++; if (!m.line.startsWith(`For ${n} `)) wrong.push(`${n} got “${m.line}”`); const k = `${m.conv}.${m.turn}`, was = (t.hall.said ??= new Map()).get(k); if (was) count.again++; if (was && was !== m.line) wrong.push('another answer to the same turn'); t.hall.said.set(k, m.line); }
      if (m.conv && owner.get(m.conv) !== n) wrong.push(`${n} heard of ${m.conv}, ${owner.get(m.conv)}'s`); if (m.type === 'line' && /For /.test(m.line)) wrong.push('aloud'); } t.read = t.raw_.length; } };
    for (let i = 0; i < 420; i++) {
      const n = pick(names); let t = tabs.get(n); const r = rnd();
      if (t.wire === undefined || t.closed !== undefined) { if (rnd() < 0.5) { if (t.secret && t.closed === undefined && rnd() < 0.8) { t.resume(); } else { const q = h.tab(n); old.push(t); tabs.set(n, q); t = q; q.hello(); h.pass(); if (q.challenge) { q.takeover(); h.pass(); } } h.pass(); } }
      else if (!t.visit) h.pass();
      else if (r < 0.25) talk(t); else if (r < 0.6 && t.conv) say(t, `${n} ${i}`, of(t, 'talk.stalled')?.turn === t.turn || of(t, 'talk.resumed')?.retry === t.turn ? (count.retried++, { retry: t.turn }) : {});
      else if (r < 0.7 && t.offer) bare(t, { type: rnd() < 0.8 ? 'talk.accept' : 'talk.pass', offer: t.offer }); else if (r < 0.74 && t.conv) end(t); else if (r < 0.77) t.post({ type: 'talk.leave' }); else if (r < 0.82) { const m = of(t, 'talk.reply'); if (m) bare(t, { type: 'talk.heard', conv: m.conv, turn: m.turn }); }
      else if (r < 0.9) t.drop(); else if (r < 0.94) { const q = h.tab(n); q.hello(); h.pass(); if (q.challenge) { q.takeover(); h.pass(); } old.push(t); tabs.set(n, q); if (q.visit) q.conv = undefined; } else if (r < 0.95) t.post({ type: 'bell' });
      h.run(pick([100, 100, 200, 700, 1500])); for (const x of pending.filter((p) => p.at <= h.t)) { pending.splice(pending.indexOf(x), 1); for (let k = rnd() < 0.2 ? 2 : 1; k--;) h.world.send({ type: 'written', conv: x.q.conv, turn: x.q.turn, pick: rnd() < 0.1 ? 9 : 0 }); }
      check(); if (wrong.length) break;
    }
    // Everybody gone: nothing keeps her.
    for (const t of tabs.values()) if (t.wire && t.closed === undefined) t.drop(); h.run(16_000); if (!wrong.length) assert.equal(h.world.view('lobby').actors.filter((x) => x.kind === 'human').length, 0); if (h.doris()) for (let i = 0; h.doris()?.busy && i < 80; i++) h.pass(); assert.ok(!h.doris()?.busy || wrong.length, 'still held for nobody');
    return { wrong, count, seed };
  }
  const seeds = process.env.SEED ? [+process.env.SEED] : Array.from({ length: +(process.env.STORMS ?? 40) }, (_, i) => i + 1);
  test(`${seeds.length} of them: every answer reaches the one who asked, or nobody`, () => {
    const sum = {}; for (const seed of seeds) { const { wrong, count } = storm(seed); assert.deepEqual(wrong, [], `SEED=${seed}`); for (const [k, n] of Object.entries(count)) sum[k] = (sum[k] ?? 0) + n; } console.log('  ' + JSON.stringify(sum)); if (seeds.length > 5) for (const [k, n] of Object.entries(sum)) assert.ok(n > 5, `${k}: ${n}`);
  });
  test('an answer sent to the wrong line is noticed', () => { const caught = seeds.slice(0, 8).filter((s) => storm(s, (out, h) => { for (const d of [...out.deliver]) if (d.message.type === 'talk.reply') for (let i = 1; i < 90; i++) { const at = h.world.where('c' + i); if (at && 'c' + i !== d.conn) out.deliver.push({ ...d, conn: 'c' + i, visit: at.visit }); } }).wrong.length).length; assert.ok(caught >= Math.min(6, seeds.length), `${caught}`); });
});

describe('6. what can be worked out from what he does get', () => {
  /** Bob has his turn, others have theirs in between, and so on: the numbers he was given. */
  const numbers = (between) => { const h = hall(), a = h.tab('alice').in(), b = h.tab('bob').in(), got = []; a.walk(5, 9); b.walk(5.5, 9.2); free(h, a);
    for (let i = 0; i < 24; i++) { for (let k = 0; k < between; k++) { talk(a); h.run(200); end(a); h.run(200); } talk(b); h.run(200); assert.ok(b.conv && !got.includes(b.conv)); got.push(b.conv); end(b); h.run(200); } return got; };
  /** They go up, by little: somebody is counting. */
  const counted = (list) => list.every((n, i) => !i || (n > list[i - 1] && n - list[i - 1] < 1e6));
  test('numbers of conversations say nothing of how many there were in between', () => {
    for (const between of [0, 3]) { const got = numbers(between); assert.ok(!counted(got)); assert.ok(got.every((n) => Number.isSafeInteger(n) && n > 0)); const ups = got.filter((n, i) => i && n > got[i - 1]).length; assert.ok(ups > 3 && ups < 20, `${ups} of 23 go up`); }
    assert.ok(counted([1, 2, 3]) && counted([1, 5, 9]), 'and counting would be noticed');
  });
  test('standing still, Doris looks at whoever is nearest, whether she has somebody\'s time or not', () => {
    const h = hall(), a = h.tab('alice').in(), b = h.tab('bob').in(); a.walk(5, 9); b.walk(5.2, 7); free(h, a); h.run(300); const was = h.doris(); assert.ok(!was.busy); talk(b); h.run(300); const held = h.doris(); assert.ok(held.busy); assert.equal(held.facing, was.facing); end(b); h.run(300); assert.equal(h.doris().facing, was.facing); talk(a); h.run(300); assert.equal(h.doris().facing, was.facing);
  });
});
