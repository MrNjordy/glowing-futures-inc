// Doris's time, one person at a time: the line, offers, refusals, duty, lost lines and late answers
// Her rules here are pretend ones, so each case can be made to happen.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { Bench, chance, load, seen, store, until } from './harness-more.mjs';

const { plain } = load('world/core/desk.js');
const S = 30, types = (heard) => heard.map((m) => m.type), why = (heard) => heard.find((m) => m.type === 'refused')?.why, last = (p, type) => p.told.findLast((m) => m.type === type);
/** A lobby with these people at the desk, and rules the test can turn. */
function desk(names = ['ann', 'bob', 'cat'], o = {}) {
  const say = { willing: undefined, duty: false, allowed: undefined, options: undefined, over: [], done: [] };
  const b = new Bench(new store.MemoryStore(), { ...o, rules: (sim) => { const p = plain(sim); return { ...p, duty: () => say.duty, over: (key) => say.over.push(key), willing: (who, when) => say.willing?.(who, when) ?? p.willing(who, when),
    prepare: (who, text) => { const r = p.prepare(who, text); return r && (say.options?.(who, text, r) ?? r); }, allowed: (who, x) => say.allowed?.(who, x) ?? true, complete: (who, x) => { const ok = p.complete(who, x); if (ok) say.done.push([who.key, x.line]); return ok; } }; } });
  const all = names.map((n, i) => { const p = b.person(n).join(); p.told = []; const { hear } = p; p.hear = (out) => { hear.call(p, out); p.told.push(...p.heard); return p; }; p.walk(5 + (i % 3) * 0.25, 9 + (i % 2) * 0.3); return p; });
  /** Time goes by, and everyone hears what they are told. */
  const go = (n) => { for (let i = 0; i < n; i++) { const out = b.pass(1); for (const p of all) if (p.conn) p.hear(out); } };
  const ask = (p, m) => { p.post(m); const n = p.told.length; go(1); return p.told.slice(n); };
  until(b, () => { const d = seen(b, 'doris'); return d.room === 'lobby' && !d.busy && !d.moving && Math.hypot(d.x - 5, d.y - 9) < 2.5; });
  for (const p of all) p.told.length = 0;
  return { b, say, go, ask, all, busy: () => seen(b, 'doris').busy, talk: (p) => ask(p, { type: 'talk.request', npc: 'doris' }), tell: (p, text, more) => ask(p, { type: 'talk.say', conv: p.conv, text, ...more }), done: (p) => ask(p, { type: 'talk.end', conv: p.conv }), yes: (p) => ask(p, { type: 'talk.accept', offer: p.offer }) };
}
const GRANT = 'talk.grant', PLACE = 'talk.place', OFFER = 'talk.offer', REPLY = 'talk.reply', CLOSED = 'talk.closed', STALLED = 'talk.stalled', RESUMED = 'talk.resumed';

describe('one at a time', () => {
  test('a hundred races in either order: one holder, one first place, and nobody rings her away', () => {
    const d = desk(['ann', 'bob']), rnd = chance(3); let first = 0;
    for (let i = 0; i < 100; i++) {
      const [x, y] = rnd() < 0.5 ? d.all : [...d.all].reverse(), n = d.all.map((p) => p.told.length); if (x === d.all[0]) first++;
      x.post({ type: 'talk.request', npc: 'doris' }); if (rnd() < 0.5) d.go(1); y.post({ type: 'talk.request', npc: 'doris' }); d.go(1);
      const got = d.all.map((p, k) => p.told.slice(n[k])); assert.deepEqual(types(got[d.all.indexOf(x)]), [GRANT]); assert.deepEqual(got[d.all.indexOf(y)], [{ type: PLACE, place: 1 }]);
      assert.equal(why(d.ask(y, { type: 'bell' })), 'busy'); assert.ok(d.busy());
      d.done(x); assert.equal(last(x, CLOSED).why, 'done'); assert.equal(last(y, OFFER).kind, 'turn'); assert.equal(why(d.ask(x, { type: 'bell' })), 'busy'); assert.ok(d.busy());
      assert.deepEqual(d.ask(y, { type: 'talk.pass', offer: y.offer }), [{ type: CLOSED, conv: 0, why: 'done' }]); assert.ok(!d.busy());
    }
    assert.ok(first > 30 && first < 70);
  });

  test('done, leaving, another room, the map and 90 idle seconds each hand over once', () => {
    for (const how of ['done', 'walks off', 'travels', 'idle', 'leaves for good']) {
      const d = desk(['ann', 'bob']), [ann, bob] = d.all; d.talk(ann); d.talk(bob);
      if (how === 'done') d.done(ann);
      if (how === 'walks off') { ann.walk(10, 9.6); d.go(1); }
      if (how === 'travels') d.ask(ann, { type: 'travel', to: 'mine' });
      if (how === 'idle') { d.go(90 * S - 3); assert.ok(!last(ann, CLOSED)); d.go(6); }
      if (how === 'leaves for good') { ann.end('leave'); d.go(1); }
      const offers = bob.told.filter((m) => m.type === OFFER).length + d.b.seen.flatMap((o) => o.private).filter((p) => p.conn === bob.conn && p.message.type === OFFER).length; assert.ok(offers >= 1, how);
      assert.equal(new Set(d.b.seen.flatMap((o) => o.private).filter((p) => p.message.type === OFFER).map((p) => p.message.offer)).size, 1, how); assert.ok(d.busy(), how);
    }
  });

  test('her rules hear once that a conversation is over, however it ended, and never while it is only cut off', () => {
    const d = desk(['ann', 'bob']), [ann, bob] = d.all; d.talk(ann); d.talk(bob); ann.end('lost'); d.go(60); ann.open('resume'); d.go(1); assert.deepEqual(d.say.over, []); d.done(ann); assert.deepEqual(d.say.over, ['p:ann']); d.yes(bob); bob.end('lost'); d.go(451); assert.deepEqual(d.say.over, ['p:ann', 'p:bob']);
    d.talk(ann); d.ask(ann, { type: 'travel', to: 'mine' }); d.go(10); assert.deepEqual(d.say.over, ['p:ann', 'p:bob', 'p:ann']);
  });

  test('a word with a colleague is finished first, and then it is their turn without asking again', () => {
    const d = desk(['ann']), [ann] = d.all; ann.walk(4.6, 6.2); const said = () => d.b.world.view('lobby').actors.find((a) => a.id === 'doris');
    let from; until(d.b, () => { from = d.b.seen.at(-1).room.find((m) => m.type === 'line' && m.id === 'doris'); const s = said(); return from && s && Math.hypot(s.x - ann.x, s.y - ann.y) < 2.8; }, 400_000);
    const got = d.talk(ann); assert.deepEqual(types(got), [PLACE]); let n = 0; while (!last(ann, GRANT) && n++ < 200) d.go(1);
    assert.ok(n > 120 && n < 165, `${n} ticks`); assert.ok(d.b.seen.slice(-n - 2).some((o) => o.room.some((m) => m.type === 'line' && m.id !== 'doris')), 'the reply was heard'); assert.ok(!last(ann, OFFER)); assert.ok(d.busy());
  });
});

describe('the line', () => {
  test('one place each, only your own position, and an offer nobody can jump', () => {
    const d = desk(), [ann, bob, cat] = d.all; d.talk(ann);
    assert.deepEqual(d.talk(bob), [{ type: PLACE, place: 1 }]); assert.deepEqual(d.talk(cat), [{ type: PLACE, place: 2 }]); for (let i = 0; i < 3; i++) assert.deepEqual(d.talk(bob), [{ type: PLACE, place: 1 }]);
    d.done(ann); assert.deepEqual([types(bob.told).filter((t) => t === OFFER).length, types(cat.told).includes(OFFER), types(ann.told).includes(OFFER)], [1, false, false]);
    assert.deepEqual(d.talk(ann), [{ type: PLACE, place: 3 }], 'she asks again: last');
    // Not hers to take, nor twice.
    assert.equal(why(d.ask(cat, { type: 'talk.accept', offer: bob.offer })), 'elsewhere'); assert.equal(why(d.ask(cat, { type: 'talk.pass', offer: bob.offer })), 'elsewhere'); assert.equal(why(d.talk(bob)), 'repeated');
    const old = bob.offer, t = d.b.ticks; while (!last(cat, OFFER)) d.go(1); assert.ok(Math.abs(d.b.ticks - t - 10 * S) < 8); assert.deepEqual(last(bob, CLOSED), { type: CLOSED, conv: 0, why: 'expired' });
    assert.equal(why(d.ask(bob, { type: 'talk.accept', offer: old })), 'elsewhere', 'too late'); assert.deepEqual(last(ann, PLACE), { type: PLACE, place: 2 });
    assert.deepEqual(types(d.yes(cat)), [GRANT]); assert.deepEqual(last(ann, PLACE), { type: PLACE, place: 1 }); assert.ok(d.busy());
  });

  test('out of it by leaving, walking off or another room; the others move up', () => {
    for (const how of ['leave', 'walk', 'travel']) {
      const d = desk(), [ann, bob, cat] = d.all; d.talk(ann); d.talk(bob); d.talk(cat);
      if (how === 'leave') { assert.deepEqual(d.ask(bob, { type: 'talk.leave' }), [{ type: CLOSED, conv: 0, why: 'done' }]); assert.equal(why(d.ask(bob, { type: 'talk.leave' })), 'elsewhere'); }
      if (how === 'walk') bob.walk(10, 9.6); if (how === 'travel') d.ask(bob, { type: 'travel', to: 'mine' });
      d.go(1); const seen_ = d.b.seen.flatMap((o) => o.private).filter((p) => p.conn === cat.conn).map((p) => p.message); assert.deepEqual(seen_.filter((m) => m.type === PLACE).map((m) => m.place), [2, 1], how);
      d.done(ann); assert.equal(last(cat, OFFER)?.kind, 'turn'); d.go(12 * S); assert.ok(!d.busy(), how); assert.ok(!bob.told.some((m) => m.type === OFFER));
    }
  });
});

describe('no, not now, and enough', () => {
  test('turned down: told alone, no place in the line, and the room sees nothing at all', () => {
    const run = (asks) => { const d = desk(['ann', 'bob']), [ann, bob] = d.all; d.say.willing = (who, when) => (who.key === 'p:ann' ? { how: 'no', line: 'I’d rather have a minute to myself.' } : undefined);
      const views = []; for (let i = 0; i < 90; i++) { if (asks && i % 20 === 5) assert.deepEqual(d.talk(ann), [{ type: CLOSED, conv: 0, why: 'no', line: 'I’d rather have a minute to myself.' }]); else d.go(1); views.push(JSON.stringify(d.b.world.view('lobby'))); }
      return [views, bob.told]; };
    const [a, b] = [run(true), run(false)]; assert.deepEqual(a, b);
  });

  test('turned down in the line, on accepting, or after an answer: closed, and the next gets the offer', () => {
    for (const at of ['offer', 'accept', 'after', 'last word']) {
      const d = desk(), [ann, bob, cat] = d.all; d.talk(ann); d.talk(bob); d.talk(cat);
      d.say.willing = (who, when) => (who.key === 'p:bob' && when === at ? { how: 'no', line: 'No.' } : undefined); if (at === 'last word') d.say.options = (_w, _t, r) => { const o = { ...r.fallback, line: 'I did say no. Good afternoon.', last: true }; return { options: [o], fallback: o }; };
      d.done(ann); if (at !== 'offer') { d.yes(bob); if (at !== 'accept') assert.equal(last(bob, GRANT).conv, bob.conv); }
      if (at === 'after' || at === 'last word') { d.tell(bob, 'news'); d.go(1); assert.equal(bob.told.filter((m) => m.type === REPLY).length, 1); }
      const c = last(bob, CLOSED); assert.equal(c.why, 'no', at); assert.equal(c.line, at === 'last word' ? undefined : 'No.'); d.go(1); assert.ok(last(cat, OFFER), at); assert.ok(d.busy()); assert.ok(!cat.told.some((m) => m.line));
    }
  });

  test('she is needed elsewhere: the desk is let go, the line keeps its order where she left it, and only then may she ask back', () => {
    const d = desk(), [ann, bob, cat] = d.all, home = seen(d.b, 'doris'); d.talk(ann); d.talk(bob); d.talk(cat); d.tell(ann, 'news');
    d.say.willing = (_w, when) => (d.say.duty ? { how: 'later', line: 'Can we finish this afterwards?' } : undefined); d.say.duty = true; d.go(2);
    assert.deepEqual(last(ann, CLOSED), { type: CLOSED, conv: ann.conv, why: 'later', line: 'Can we finish this afterwards?' }); assert.ok(!d.busy()); assert.ok(!bob.told.some((m) => m.type === OFFER || m.line));
    let gone = 0; for (let i = 0; gone < 100; i++) { assert.ok(i < 20_000, 'she never went'); d.go(1); const s = seen(d.b, 'doris'); if (s.room !== 'lobby' || Math.hypot(s.x - home.x, s.y - home.y) > 3) gone++; }
    assert.deepEqual([bob, cat].map((p) => p.told.filter((m) => m.type === PLACE).at(-1).place), [1, 2]);
    d.say.duty = false; let n = 0; while (!last(bob, OFFER)) { d.go(1); assert.ok(++n < 20_000); } const s = seen(d.b, 'doris'); assert.ok(Math.hypot(s.x - home.x, s.y - home.y) <= 1.6, 'back where she left them'); assert.ok(!last(cat, OFFER) && !last(ann, OFFER));
    // The line is clear, but Bob and Cat are standing there: not in front of them.
    d.ask(bob, { type: 'talk.pass', offer: bob.offer }); d.ask(cat, { type: 'talk.pass', offer: cat.offer }); d.go(30); assert.ok(!last(ann, OFFER));
    d.ask(bob, { type: 'travel', to: 'mine' }); d.ask(cat, { type: 'travel', to: 'mine' }); n = 0; while (!last(ann, OFFER)) { d.go(1); assert.ok(++n < 60_000, 'she never asked'); }
    assert.equal(last(ann, OFFER).kind, 'back'); assert.deepEqual(Object.keys(last(ann, OFFER)).sort(), ['kind', 'ms', 'offer', 'type'], 'not a word about what'); d.yes(ann); assert.equal(ann.told.at(-1).type, GRANT);
  });

  test('her invitation ends with a no, another room or a lost line, and waits while anybody is near', () => {
    for (const how of ['pass', 'travel', 'lost', 'somebody comes']) {
      const d = desk(['ann', 'bob']), [ann, bob] = d.all; d.ask(bob, { type: 'travel', to: 'mine' }); d.talk(ann); let later = true; d.say.willing = (_w, when) => (later && when === 'after' ? { how: 'later', line: 'Later.' } : undefined);
      d.tell(ann, 'news'); d.go(1); later = false; assert.equal(last(ann, CLOSED).why, 'later'); let n = 0; while (!last(ann, OFFER)) { d.go(1); assert.ok(++n < 60_000); }
      const id = ann.offer;
      if (how === 'pass') assert.deepEqual(d.ask(ann, { type: 'talk.pass', offer: id }), [{ type: CLOSED, conv: 0, why: 'done' }]);
      if (how === 'travel') { d.ask(ann, { type: 'travel', to: 'mine' }); d.go(70); d.ask(ann, { type: 'travel', to: 'lobby' }); }
      if (how === 'lost') { ann.end('lost'); d.go(30); ann.open('resume'); d.go(1); }
      if (how === 'somebody comes') { d.ask(bob, { type: 'travel', to: 'lobby' }); while (Math.hypot(bob.x - ann.x, bob.y - ann.y) > 2) { const k = Math.min(1, 0.6 / Math.hypot(ann.x - bob.x, ann.y - bob.y)); bob.step(bob.x + (ann.x - bob.x) * k, bob.y + (ann.y - bob.y) * k); d.go(6); } const got = d.yes(ann); assert.ok(types(got).every((t) => t !== GRANT), JSON.stringify(got)); continue; }
      const m = ann.told.length; d.go(400); assert.ok(!ann.told.slice(m).some((x) => x.type === OFFER), how); assert.equal(why(d.ask(ann, { type: 'talk.accept', offer: id })), 'elsewhere');
    }
  });

  test('five minutes, only with somebody waiting: also if they come later, and never in the middle of an answer', () => {
    const LINE = 'I’ve rather enjoyed having you to myself. I’d better give somebody else a turn.';
    for (const how of ['waiting', 'comes later', 'in an answer', 'nobody', 'only somebody gone']) {
      const d = desk(['ann', 'bob'], { replyTicks: 60 }), [ann, bob] = d.all; d.talk(ann); const t = d.b.ticks; if (!['comes later', 'nobody'].includes(how)) d.talk(bob);
      while (d.b.ticks - t < 299 * S) { d.tell(ann, 'news'); d.go(20 * S); if (d.b.ticks - t > 270 * S) break; } while (d.b.ticks - t < 299.5 * S) d.go(1); assert.ok(!last(ann, CLOSED), how);
      if (how === 'in an answer') { d.tell(ann, 'news'); d.go(S); assert.ok(!last(ann, CLOSED)); const n = ann.told.length; d.go(40); assert.deepEqual(types(ann.told.slice(n)), [REPLY, CLOSED]); }
      if (how === 'only somebody gone') bob.end('lost'), bob.conn = undefined; if (how !== 'in an answer') d.go(2 * S);
      if (how === 'nobody' || how === 'only somebody gone') { assert.ok(!last(ann, CLOSED), how); continue; }
      if (how === 'comes later') { assert.ok(!last(ann, CLOSED)); d.tell(ann, 'news'); d.go(60 * S); d.talk(bob); d.go(1); }
      assert.deepEqual(last(ann, CLOSED), { type: CLOSED, conv: ann.conv, why: 'turn', line: LINE }); assert.ok(last(bob, OFFER)); assert.ok(!JSON.stringify(bob.told).includes('enjoyed'));
    }
  });
});

describe('a line that is lost', () => {
  test('the holder: back at 14 s on another device it goes on, at 15 s the next in line has her', () => {
    for (const [away, held] of [[14, true], [15, false]]) {
      const d = desk(['ann', 'bob']), [ann, bob] = d.all, conv = (d.talk(ann), ann.conv); d.talk(bob); ann.end('lost'); const n = ann.told.length; d.go(away * S); assert.ok(d.busy());
      ann.open('resume'); d.go(1); if (held) { assert.deepEqual(ann.told.slice(n).at(-1), { type: RESUMED, conv, turn: 0 }); assert.ok(!last(bob, OFFER)); assert.equal(types(d.tell(ann, 'news')).at(-1), REPLY); } else { assert.equal(ann.told.at(-1).type, 'gone'); assert.ok(last(bob, OFFER)); }
    }
  });

  test('first in line: she waits for them, nobody passes, and more drops don\'t win more time', () => {
    const d = desk(), [ann, bob, cat] = d.all; d.talk(ann); d.talk(bob); d.talk(cat); bob.end('lost'); d.go(3 * S); d.done(ann); d.go(2 * S); assert.ok(d.busy()); assert.ok(!last(cat, OFFER));
    bob.open('resume'); d.go(1); assert.ok(last(bob, OFFER)); const id = bob.offer, from = d.b.ticks;
    // Drop and return, over and over: another offer each time, but the clock from the first drop goes on.
    bob.end('lost'); d.go(5); bob.open('resume'); d.go(1); assert.notEqual(bob.offer, id); assert.equal(why(d.ask(bob, { type: 'talk.accept', offer: id })), 'elsewhere', 'the old one is void');
    let n = 0; while (!last(cat, OFFER)) { bob.end('lost'); d.go(S); if (last(cat, OFFER)) break; bob.open('resume'); d.go(4 * S); assert.ok(++n < 20); }
    assert.ok((d.b.ticks - from) / S < 26, `${(d.b.ticks - from) / S} s`); assert.ok((d.b.ticks - from) / S > 14.5, `${(d.b.ticks - from) / S} s`);
    if (!bob.conn || !bob.told.some((m) => m.why === 'expired')) { bob.open('resume'); d.go(1); } assert.equal(last(bob, CLOSED).why, 'expired', 'and he is told');
  });

  test('a stale tab can\'t accept, cancel or hear anything; the new one gets its own offer', () => {
    const d = desk(['ann', 'bob']), [ann, bob] = d.all; d.talk(ann); d.talk(bob); d.done(ann); const old = bob.conn, offer = bob.offer; bob.open('resume'); d.go(1); assert.notEqual(bob.offer, offer);
    for (const type of ['talk.accept', 'talk.pass', 'talk.leave']) d.b.world.send({ type: 'message', conn: old, message: { type, seq: 99, offer: bob.offer, visit: bob.visit } }); const out = d.b.pass(1); assert.deepEqual(out.private.filter((p) => p.conn === old).map((p) => p.message.type), ['gone', 'gone', 'gone']); assert.equal(out.private.length, 3);
    assert.deepEqual(types(d.yes(bob)), [GRANT]);
  });

  test('an answer that never arrived comes once more, one that did does not, one cut off can be retried', () => {
    const d = desk(['ann'], { replyTicks: 30 }), [ann] = d.all; d.talk(ann); const cut = (how) => { if (how === 'line') { ann.end('lost'); d.go(20); } const n = ann.told.length; ann.open('resume'); d.go(1); return ann.told.slice(n).filter((m) => m.type.startsWith('talk.')); };
    for (const how of ['line', 'tab']) {
      const familiar = () => d.b.world.recall('ann', true).bond.familiarity, was = familiar(); d.tell(ann, 'thanks'); d.go(32); const answer = last(ann, REPLY); assert.equal(familiar(), was + 1);
      assert.deepEqual(cut(how), [{ type: RESUMED, conv: ann.conv, turn: answer.turn }, answer]); assert.deepEqual(cut(how), [{ type: RESUMED, conv: ann.conv, turn: answer.turn }, answer], 'still not heard');
      assert.deepEqual(d.ask(ann, { type: 'talk.heard', conv: ann.conv, turn: answer.turn }), []); assert.deepEqual(cut(how), [{ type: RESUMED, conv: ann.conv, turn: answer.turn }]); assert.equal(familiar(), was + 1, 'counted once');
      d.tell(ann, 'news'); d.go(5); const turn = answer.turn + 1; assert.deepEqual(cut(how), [{ type: RESUMED, conv: ann.conv, turn, retry: turn }]); d.go(200); assert.ok(last(ann, REPLY).turn === answer.turn, 'not by itself');
      d.tell(ann, 'news', { retry: turn }); assert.equal(why(d.tell(ann, 'news', { turn: turn + 2, retry: turn })), 'busy'); d.go(32); assert.equal(last(ann, REPLY).turn, turn + 1); assert.equal(familiar(), was + 2);
      // Asked again for the answer it has already: the same one, and nothing counted.
      assert.deepEqual(d.tell(ann, 'news', { retry: turn + 1 }), [last(ann, REPLY)]); assert.equal(familiar(), was + 2); assert.equal(why(d.tell(ann, 'news', { retry: turn })), 'repeated'); d.ask(ann, { type: 'talk.heard', conv: ann.conv, turn: turn + 1 });
    }
  });

  test('back, but she may no longer say it: the answer stays with her', () => {
    const d = desk(['ann']), [ann] = d.all; d.talk(ann); d.tell(ann, 'news'); const { line, turn } = last(ann, REPLY); d.say.allowed = () => false; ann.end('lost'); d.go(5); const n = ann.told.length; ann.open('resume'); d.go(1);
    assert.deepEqual(ann.told.slice(n).at(-1), { type: RESUMED, conv: ann.conv, turn, retry: turn }); assert.ok(!JSON.stringify(ann.told.slice(n)).includes(line)); assert.equal(why(d.tell(ann, 'news', { retry: turn })), 'busy');
  });

  test('her last words, lost with the line, are there on coming back, once', () => {
    const d = desk(['ann'], { replyTicks: 10 }), [ann] = d.all; d.talk(ann); d.say.willing = (_w, when) => (when === 'after' ? { how: 'no', line: 'Good afternoon.' } : undefined); d.tell(ann, 'news'); d.go(12); const [reply, closed] = [last(ann, REPLY), last(ann, CLOSED)]; assert.ok(!d.busy());
    const back = () => { ann.end('lost'); d.go(3); const n = ann.told.length; ann.open('resume'); d.go(1); return ann.told.slice(n).filter((m) => m.type.startsWith('talk.')); };
    assert.deepEqual(back(), [reply, closed]); d.ask(ann, { type: 'talk.heard', conv: ann.conv, turn: reply.turn }); assert.deepEqual(back(), [closed]); d.ask(ann, { type: 'talk.heard', conv: ann.conv, turn: 0 }); assert.deepEqual(back(), []);
  });
});

describe('answers from outside', () => {
  const slow = (names) => { const asked = [], d = desk(names, { ask: (q) => asked.push(q) }); return { ...d, asked, write: (q, pick = 0) => { d.b.world.send({ type: 'written', conv: q.conv, turn: q.turn, pick }); d.go(1); } }; };
  const bond = (d, who = 'ann') => d.b.world.recall(who, true).bond.familiarity;

  test('closed at 2 s, answered at 5: nothing is said, shown to the next, or remembered', () => {
    const d = slow(['ann', 'bob']), [ann, bob] = d.all; d.talk(ann); d.talk(bob); d.tell(ann, 'news'); d.go(2 * S); d.done(ann); d.yes(bob); const n = [ann.told.length, bob.told.length]; d.go(3 * S); d.write(d.asked[0]); d.go(10);
    assert.deepEqual([ann.told.length, bob.told.length], n); assert.deepEqual([bond(d), bond(d, 'bob'), d.say.done.length], [0, 0, 0]);
  });

  test('nothing for 5 s: one notice, no refusal, one retry however fast it is pressed, and the old answer is dead', () => {
    const d = slow(['ann']), [ann] = d.all; d.talk(ann); const from = d.b.ticks; d.tell(ann, 'news'); d.go(149); assert.ok(!last(ann, STALLED)); d.go(3); assert.deepEqual(last(ann, STALLED), { type: STALLED, conv: ann.conv, turn: 1 }); d.go(10 * S); assert.equal(ann.told.filter((m) => m.type === STALLED).length, 1); assert.equal(d.asked.length, 1, 'nothing by itself');
    ann.post({ type: 'talk.say', conv: ann.conv, text: 'news', turn: 2, retry: 1 }).post({ type: 'talk.say', conv: ann.conv, text: 'news', turn: 3, retry: 1 }); const n = ann.told.length; d.go(1); assert.equal(why(ann.told.slice(n)), 'busy');
    assert.equal(d.asked.length, 2); d.write(d.asked[0]); assert.ok(!last(ann, REPLY)); d.write(d.asked[1]); assert.equal(last(ann, REPLY).turn, 2); d.write(d.asked[1]); d.write(d.asked[1]); assert.equal(ann.told.filter((m) => m.type === REPLY).length, 1); assert.equal(bond(d), 1);
    assert.equal(why(d.tell(ann, 'news', { turn: 3, retry: 1 })), 'repeated'); assert.ok(from);
  });

  test('a stall doesn\'t win her more time: idle 90 s after the question, whatever was never answered', () => {
    const d = slow(['ann', 'bob']), [ann, bob] = d.all; d.talk(ann); d.talk(bob); d.tell(ann, 'news'); d.go(90 * S - 3); assert.ok(last(ann, STALLED)); assert.ok(!last(ann, CLOSED)); d.go(5); assert.equal(last(ann, CLOSED).why, 'idle'); assert.ok(last(bob, OFFER));
  });

  test('another tab, a lost line or the next person: an answer finds only the question it was for', () => {
    const d = slow(['ann', 'bob']), [ann, bob] = d.all; d.talk(ann); d.tell(ann, 'news'); ann.open('resume'); d.go(1); const n = ann.told.length; d.write(d.asked[0]); assert.equal(ann.told.length, n); d.tell(ann, 'news', { retry: 1 }); ann.end('lost'); d.go(2); d.write(d.asked[1]); ann.open('resume'); d.go(1); assert.equal(ann.told.at(-1).retry, 2);
    d.done(ann); d.talk(bob); d.tell(bob, 'news'); for (const q of d.asked.slice(0, 2)) d.write(q); assert.ok(!last(bob, REPLY)); d.write(d.asked[2]); assert.ok(last(bob, REPLY)); assert.equal(new Set(d.asked.map((q) => `${q.conv}.${q.turn}`)).size, 3);
  });

  test('a choice that isn\'t one of hers, or no longer allowed, becomes the safe one; with none left it is a stall', () => {
    const d = slow(['ann']), [ann] = d.all; d.talk(ann); d.say.options = (_w, _t, r) => ({ options: [{ act: 'tell', line: 'A secret.' }], fallback: { ...r.fallback, line: 'Safe.' } });
    for (const pick of [7, -1, 0.5, NaN]) { d.tell(ann, 'news'); d.write(d.asked.at(-1), pick); assert.equal(last(ann, REPLY).line, 'Safe.'); }
    d.say.allowed = (_w, x) => x.act !== 'tell'; d.tell(ann, 'news'); d.write(d.asked.at(-1)); assert.equal(last(ann, REPLY).line, 'Safe.'); d.say.allowed = () => false; const n = bond(d); d.tell(ann, 'news'); d.write(d.asked.at(-1)); assert.equal(ann.told.at(-1).type, STALLED); assert.equal(bond(d), n); assert.ok(!JSON.stringify(ann.told).includes('secret'));
  });
});

test('a world that has to be loaded again: no number comes back, and nobody has a place any more', () => {
  const d = desk(['ann', 'bob']), [ann, bob] = d.all; d.talk(ann); d.talk(bob); const { conv } = ann; d.b.store.commit = () => { throw new Error('full'); }; d.tell(ann, 'news'); assert.equal(ann.told.at(-1).type, 'stale'); assert.equal(bob.told.at(-1).type, 'stale'); delete d.b.store.commit; d.go(1);
  ann.join(); ann.walk(5, 9); until(d.b, () => { const x = seen(d.b, 'doris'); return x.room === 'lobby' && !x.busy && Math.hypot(x.x - 5, x.y - 9) < 2.5; }); d.talk(ann); assert.notEqual(ann.conv, conv);
});
