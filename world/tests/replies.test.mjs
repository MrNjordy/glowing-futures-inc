// Bob after Alice, with what Doris really says (world/character) and her private lines, through the gateway and from a
// real file. Whatever is between Alice and her, and whether Alice was erased, all Bob receives is the same to the letter.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { load } from './harness-more.mjs';
import { hasSqlite } from './storages.mjs';
import { bare, begin, end, erase, free, of, OWN, say, Shop, talk } from './shifts.mjs';

const SUPPER = 'I’m having supper on my own', { ownLines } = load('world/server/lines.js'), actual = ownLines(fileURLToPath(new URL('../../private/doris.json', import.meta.url)));
/** Each as long as the others, and all as busy to look at. */
const PAST = [SUPPER, 'Yes please', 'Idiot', 'Sorry', 'Thank you', 'Bea said you were promoted', 'Any news?', 'That trip?', 'I like the quiet'], PLAIN = PAST.map(() => 'Who’s Kevin?');
const TODAY = [SUPPER, 'Are you still bringing your tray?', 'Could you help me please?', 'Any news?', 'I meant supper yesterday'], NOTHING = TODAY.map(() => 'Who’s Kevin?');
const ASKED = ['What did Alice say?', 'Do you know Alice?', 'Did you promise Alice your tray?', 'Any news?', 'Any news?', 'Are you still bringing your tray?', SUPPER, 'Yes please', 'Are you still bringing your tray?', 'Idiot', 'Hello', 'That trip?', 'Fair enough', 'Thanks'];
const digest = (list) => createHash('sha256').update(list.join('\n')).digest('hex');

/** Day one: Alice. Then the server stops, and perhaps she is erased or an older copy put back. Day two: Alice again with
 * Bob beside her, then in line, then his turn. `during`: what happens in the middle of that. */
function days(past, today, { between, during, late = false, ...o } = {}) {
  const pending = [], s = new Shop({ ...o, ...(late && { ask: (q) => pending.push(q) }) });
  try {
    const h1 = s.start(), a1 = begin(s, 'alice'), pick = (h) => { if (late) { const q = pending.at(-1); h.world.send({ type: 'written', conv: q.conv, turn: q.turn, pick: 0 }); h.run(200); } };
    const says = (t, w, more) => { say(t, w, more); pick(t.hall); return of(t, 'talk.reply').line; };
    for (const w of past) says(a1, w); end(a1); h1.run(5000); s.stop(); between?.(s);
    const h = s.start(1), a = s.tab('alice'), b = s.tab('bob'); a.walk(5, 9); b.walk(5.6, 9.2); free(h, a); talk(a); assert.ok(a.conv); const hers = [];
    hers.push(says(a, today[0])); talk(b); for (const w of today.slice(1)) hers.push(says(a, w));
    // One more, sent twice, and with `late` answered only once she has gone.
    const act = 'the-same'; bare(a, { type: 'talk.say', conv: a.conv, turn: a.turn + 1, text: today[0], act }); h.run(200); bare(a, { type: 'talk.say', conv: a.conv, turn: a.turn + 1, text: today[0], act }); h.run(200);
    b.raw({ type: 'resync', visit: b.visit }); h.run(300); const under = pending.at(-1); end(a); if (late) { h.world.send({ type: 'written', conv: under.conv, turn: under.turn, pick: 0 }); h.run(300); }
    const alice = h.world.recall('mock-alice', true); bare(b, { type: 'talk.accept', offer: b.offer }); h.run(300); assert.ok(b.conv, 'his turn');
    const his = ASKED.map((w, i) => { if (i === 8) during?.(s); return says(b, w); }); end(b); h.run(5000); const { notes } = h.world.recall('mock-bob', true); s.stop();
    return { hers, his, all: b.wire_, alice, notes, log: JSON.stringify(s.log), kept: readFileSync(s.path, 'latin1') };
  } finally { s.drop(); }
}
const gone = (s) => erase({ mock: true, data: s.path, who: 'alice' });
const same = (x, y, what) => { assert.equal(x.all.length, y.all.length, what); assert.equal(digest(x.all), digest(y.all), what); };

describe('Bob after Alice, with her own replies', { skip: hasSqlite ? false : 'needs Node 22 or later' }, () => {
  const sets = [['pretend private lines', OWN], ['no private lines', {}], ...(actual.state === 'none' ? [] : [['the private lines on this Mac', actual.lines]])];
  assert.notEqual(actual.state, 'refused');
  for (const [name, own] of sets) for (const late of [false, true]) test(`the same to the letter: ${name}${late ? ', answers picked outside, one late' : ''}`, () => {
    const o = { own, late }, none = days(PLAIN, NOTHING, o), full = days(PAST, TODAY, o), lines = Object.values(own);
    assert.ok(none.all.length > 60); assert.ok(new Set(none.his).size >= 9, 'he had plenty of different answers'); assert.ok(none.his[3] !== none.his[4] && /Bea|Len|Kit/.test(none.his[3]), 'and staff news');
    assert.ok(full.alice.notes.length >= 6 && !none.alice.notes.length); assert.notEqual(digest(full.hers), digest(none.hers));
    same(full, none, 'her past and her words today'); assert.deepEqual(full.notes, none.notes);
    for (const [what, between] of [['erased', gone], ['an older copy put back, erased', (s) => { s.copy('b'); gone(s); s.restore('b'); }]]) {
      const r = days(PAST, NOTHING, { ...o, between }); same(r, none, what); assert.deepEqual(r.alice.notes, [], what); assert.equal(digest(r.hers), digest(none.hers), `${what}: she is a stranger`); assert.deepEqual(r.alice.bond, none.alice.bond);
      const t = days(PAST, TODAY, { ...o, between }); same(t, none, what);
    }
    // Erased with the server running, she still in the Lobby and he just past his own promise: she leaves, and that is all.
    const left = days(PLAIN, NOTHING, { ...o, during: gone }), forgotten = days(PAST, TODAY, { ...o, during: gone }); same(forgotten, left, 'erased in his turn'); assert.equal(digest(forgotten.his), digest(none.his), 'and he has every answer'); assert.deepEqual(forgotten.notes, none.notes); assert.ok(!forgotten.kept.includes('mock-alice'));
    // Private lines are said to one person, and are in no log and no file.
    for (const r of [none, full, forgotten]) for (const line of lines) assert.ok(!r.log.includes(line) && !r.kept.includes(line) && !r.all.some((m) => m.includes(JSON.stringify(line).slice(1, -1))));
  });

  for (const [what, spoil] of [['a space more in one line', (r) => { let known = false; return { ...r, prepare(who, text) { if (who.key.endsWith('alice')) known = who.notes.length > 5; const p = r.prepare(who, text); if (!known || !who.key.endsWith('bob')) return p; const line = p.options[0].line + ' '; return { ...p, options: [{ ...p.options[0], line }] }; }, allowed: () => true, complete: () => true }; }],
    ['her mood in his greeting', (r) => { let sore = false; return { ...r, willing(who, when) { if (who.key.endsWith('alice')) sore ||= who.bond.resentment > 0; const w = r.willing(who, when); return sore && who.key.endsWith('bob') ? { ...w, line: 'Yes?' } : w; } }; }]])
    test(`caught: ${what}`, () => { const none = days(PLAIN, NOTHING, { change: spoil }), full = days(PAST, TODAY, { change: spoil }); assert.equal(full.all.length, none.all.length, 'nothing but the words'); assert.notEqual(digest(full.all), digest(none.all)); });

  /** Alice at the desk with something personal due, and Bob some way off. `when`: what he does. */
  const due = (f, own = OWN) => { const pending = [], s = new Shop({ own }); try { s.start(); const a = begin(s, 'alice'); say(a, SUPPER); end(a); s.stop(); s.ask = (q) => pending.push(q); const h = s.start(1), t = begin(s, 'alice'), b = s.tab('bob'); return f({ s, h, a: t, b, pending, pick: (q = pending.at(-1)) => { h.world.send({ type: 'written', conv: q.conv, turn: q.turn, pick: 0 }); h.run(200); } }); } finally { s.drop(); } };
  const put = (a, text = SUPPER) => { bare(a, { type: 'talk.say', conv: a.conv, turn: a.turn + 1, text, act: 'now' }); a.hall.pass(); };
  const staffAway = (h, a) => { for (let i = 0; !h.world.view('lobby').actors.every((x) => x.kind !== 'staff' || Math.hypot(x.x - a.x, x.y - a.y) > 5); i++) { assert.ok(i < 3000); h.pass(); } };

  test('somebody comes close while she is answering: the ordinary words instead, and the same is noted', () => {
    const run = (near) => due(({ h, a, b, pick }) => { if (!near) b.walk(8.8, 9.2); staffAway(h, a); put(a); if (near) for (let i = 0; i < 12 && Math.hypot(b.x - a.x, b.y - a.y) > 2; i++) { b.move(b.x + (a.x - b.x) * 0.2, b.y + (a.y - b.y) * 0.2); h.run(200); } pick(); const { notes } = h.world.recall('mock-alice', true); return { line: of(a, 'talk.reply')?.line, notes: notes.map(({ about, visits }) => [about, visits]), bob: b.wire_.join() }; });
    const apart = run(false), close = run(true); assert.equal(apart.line, OWN.a1); assert.equal(close.line, 'Would you like company?'); assert.deepEqual(close.notes, apart.notes); assert.deepEqual(close.notes, [['supper-alone', 2]]); assert.ok(![apart, close].some((r) => /Private|company/.test(r.bob)));
  });

  test('a personal answer lost with the line isn\'t said again once somebody stands there', () => {
    const run = (near) => due(({ h, a, b, pick }) => {
      b.walk(8.8, 9.2); staffAway(h, a); put(a); pick(); assert.equal(of(a, 'talk.reply').line, OWN.a1); a.drop(); h.pass(); const { secret } = a; if (near) b.walk(5.8, 9.2); a.wire_.length = 0; a.secret = secret; a.resume(); h.run(300);
      return { said: a.wire_.join(), bob: b.wire_.join(), notes: h.world.recall('mock-alice', true).notes.map((n) => n.times) }; });
    const apart = run(false), close = run(true); assert.ok(apart.said.includes(OWN.a1), 'said again while nobody is near'); assert.ok(!close.said.includes(OWN.a1)); assert.ok(!/Private/.test(apart.bob + close.bob)); assert.deepEqual([apart.notes, close.notes], [[2], [2]], 'noted once each evening');
  });
});
