// Who may know what. Doris's rules here say aloud everything they were handed (remembers.mjs), so whatever reaches them
// about somebody else would show in a reply. Every check has a leak put in on purpose that it must catch.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { Bench, chance, load, until } from './harness-more.mjs';
import { Hall, Tab } from './lines.mjs';
import { brief, DAY, had, remembering } from './remembers.mjs';
import { storages } from './storages.mjs';

const { Book } = load('world/core/notes.js'), notes = load('world/core/notes.js'), { Grapevine } = load('world/core/news.js');
const of = (t, type) => t.heard.findLast((m) => m.type === type), bare = (t, m) => { t.raw({ seq: ++t.seq, ...m }); return t; };
function hall(store, o = {}) {
  const h = new Hall(store, { world: { rules: remembering(o.rules), ...o.world } });
  h.tab = (as) => { const t = new Tab(h, as), { hear } = t; t.raw_ = []; t.hear = (m) => { t.raw_.push(JSON.stringify(m)); hear.call(t, m); if (m.type === 'talk.offer') t.offer = m.offer; if (m.type === 'talk.grant') { t.conv = m.conv; t.turn = 0; } if (['talk.reply', 'talk.stalled', 'talk.resumed'].includes(m.type)) { t.conv = m.conv; t.turn = m.turn; } }; return t; };
  return h;
}
const free = (h, t) => { for (let i = 0; ; i++) { const d = h.world.view('lobby').actors.find((x) => x.id === 'doris'); if (d && !d.busy && !d.moving && Math.hypot(d.x - t.x, d.y - t.y) < 2.6) return; assert.ok(i < 6000); h.pass(); } };
const talk = (t) => t.post({ type: 'talk.request', npc: 'doris' }), end = (t) => { bare(t, { type: 'talk.end', conv: t.conv }); t.hall.run(300); };
const say = (t, text, more) => { bare(t, { type: 'talk.say', conv: t.conv, turn: (t.turn ?? 0) + 1, text, act: `${t.as}-${t.hall.t}-${t.seq}`, ...more }); t.hall.run(300); return of(t, 'talk.reply')?.line; };
const row = (h, as) => h.store.load().people.find((p) => p.key === 'p:mock-' + as);
/** With a part of the world put wrong for a moment. */
const spoiled = (what, name, wrong, work) => { const was = what[name]; what[name] = wrong(was); try { return work(); } finally { what[name] = was; } };
const MADE = ['cover', 'repay', 'gossip', 'friendship', 'chat', 'rivalry', 'truce'];

describe('1. Bob is told the same, whatever is between Alice and Doris', () => {
  /** A world some way in, with staff news Doris has heard, told again to Kit. */
  let lived; const start = () => { if (!lived) { const s = storages[0].make(), b = new Bench(s, { ids: ((n) => () => 'w' + ++n)(0) }); until(b, () => { const heard = JSON.parse(s.load().world.data).memory.heard.map(([, r]) => r); return heard.some((r) => r.kind === 'gossip') && b.pass(1) && true; }, 200_000); b.world.close(); lived = [s.load(), s.events()]; }
    const s = storages[0].make(), [{ world, people }, events] = structuredClone(lived); let at = 0; for (const e of events) s.commit({ after: at, world: { ...world, revision: ++at }, people: [], event: e, receipts: [], erase: [] }); s.commit({ after: at, world: { ...world, revision: at + 1 }, people, receipts: [], erase: [] }); return s; };
  const PAST = ['supper', 'rude', 'trip', 'pressed', 'tray', 'bea says she is after your job', 'news'], NONE = PAST.map(() => 'hello there');
  /** Alice has a word with Doris; the server stops and starts. Next day she has another, with Bob in the lobby, then in line, then his turn. */
  function days(past, today, { change, erase } = {}) {
    const h = hall(start(), { rules: { change } }); let a = h.tab('alice').in(); a.walk(5, 9); free(h, a); talk(a); h.pass(); for (const w of past) say(a, w); end(a); h.gate.stop();
    { const { world } = h.store.load(); h.store.commit({ after: world.revision, world: { ...world, revision: world.revision + 1 }, people: [], receipts: [], erase: [erase ? 'p:mock-alice' : 'p:nobody'] }); }
    h.ahead += DAY; h.names = ((n) => () => 'day2-' + ++n)(0); h.start(); a = h.tab('alice').in(); const b = h.tab('bob').in(); a.walk(5, 9); b.walk(5.6, 9.2); free(h, a); talk(a); h.pass(); const first = say(a, today[0]); talk(b); h.pass(); for (const w of today.slice(1)) say(a, w);
    b.raw({ type: 'resync', visit: b.visit }); h.run(300); end(a); bare(b, { type: 'talk.accept', offer: b.offer }); h.run(300); assert.ok(b.conv, 'his turn');
    const got = ['What did Alice say?', 'Do you know Alice?', 'news', 'news', 'supper', 'rude', 'hello'].map((w) => say(b, w)); end(b); h.run(5000); return { h, a, b, got, first, all: b.raw_ };
  }
  const plain = () => days(NONE, ['hello', 'hello', 'hello']);
  test('all he receives is the same to the letter: her past, her words today, and whether there was ever anyone', () => {
    const none = plain(); assert.ok(none.all.length > 40 && had(none.got[2]).news.some((n) => n.what === 'cover'), 'there is news'); assert.equal(had(none.got[2]).news.length, new Set(had(none.got[2]).news.map((n) => n.original)).size);
    const full = days(PAST, ['supper', 'rude', 'thanks']); assert.deepEqual(full.all, none.all); assert.ok(had(full.first).notes.length >= 6, 'though she has plenty on her'); assert.deepEqual(had(none.first).notes, []);
    const erased = days(PAST, ['hello', 'hello', 'hello'], { erase: true }); assert.deepEqual(erased.all, none.all); assert.deepEqual(had(erased.first).notes, []);
    // His own he does get, and only his.
    assert.deepEqual(brief(had(none.got[6]).notes), ['rude 1 1', 'supper-alone 1 1']); assert.deepEqual(had(none.got[0]).notes, []); const [before, after] = [none.got[2], none.got[3]].map((l) => had(l).news); assert.equal(before[0].told, false); assert.equal(after[0].told, true);
    console.log(`  ${none.all.length} messages, ${none.all.join('').length} characters, three times the same`);
  });
  test('caught: notes handed over for the wrong person', () => { const none = plain(); spoiled(Book.prototype, 'of', () => function (_, day) { return this.save(() => true).flatMap(([, l]) => l); }, () => assert.notDeepEqual(days(PAST, ['supper', 'rude', 'thanks']).all, none.all)); });
  test('caught: rules that pick another line because of the last listener', () => {
    const change = (r) => { let cross; return { ...r, complete: (who, o) => { cross = o.act === 'rude'; return r.complete(who, o); }, prepare: (who, text) => { const p = r.prepare(who, text); return cross ? { ...p, options: [{ ...p.options[0], line: p.options[0].line + ' ' }] } : p; } }; };
    assert.notDeepEqual(days(PAST, ['supper', 'thanks', 'rude'], { change }).all, days(NONE, ['hello', 'hello', 'hello'], { change }).all);
  });
  test('caught: what Alice claims, taken for news', () => { const none = plain(); spoiled(Grapevine.prototype, 'of', (of_) => function (...x) { return [...of_.apply(this, x), ...(this.extra ?? [])]; }, () => { const { write } = Book.prototype; Book.prototype.write = function (key, v, d, l) { if (l.some((e) => e.kind === 'claim')) Grapevine.prototype.extra = [{ original: 0, what: 'chat', first: 'bea', second: 'len' }]; return write.call(this, key, v, d, l); };
    try { assert.notDeepEqual(days(PAST, ['bea', 'hello', 'hello']).all, none.all); } finally { Book.prototype.write = write; delete Grapevine.prototype.extra; } }); });
});

describe('2. her words, and the notes on her, are nowhere they shouldn\'t be', () => {
  function run(kind, work = (f) => f()) { return work(() => {
    const h = hall(kind.make()), a = h.tab('alice').in(), b = h.tab('bob').in(), c = h.tab('carol').in(); a.walk(5, 9); b.walk(5.5, 9.3); c.walk(4.7, 9.9); free(h, a); talk(a); h.pass(); talk(b); talk(c);
    for (const w of ['supper WORDMARK', 'bea WORDMARK did it', 'tray WORDMARK', 'yesterday WORDMARK', 'hello WORDMARK']) say(a, w); a.drop(); h.run(400); const again = h.tab('alice'); again.secret = a.secret; again.resume(); h.run(300); end(again); bare(b, { type: 'talk.accept', offer: b.offer }); h.run(200); say(b, 'What of Alice?'); end(b); bare(c, { type: 'talk.accept', offer: c.offer }); h.run(200); say(c, 'quiet CAROLMARK'); end(c);
    h.gate.stop(); const kept = h.store.text(), r = { a: a.raw_.join('\n'), others: [...b.raw_, ...c.raw_].join('\n'), log: JSON.stringify(h.log), kept, alice: row(h, 'alice'), people: h.store.load().people.map((p) => p.key) }; h.store.drop(); return r; }); }
  const words = /WORDMARK|CAROLMARK/, hers = /supper-alone|hearsay|"tray"|correction/;
  for (const kind of storages) test(`not in the log, on another line or in the file (${kind.name})`, { skip: kind.skip }, () => {
    const r = run(kind); assert.ok(/supper-alone/.test(r.a) && /hearsay/.test(r.a), 'she was handed them, for Alice'); assert.deepEqual(brief(JSON.parse(r.alice.data).notes), ['hearsay bea 1 1', 'not supper-alone 1 1', 'tray her open 1 1']);
    for (const [what, text] of [['others', r.others], ['log', r.log], ['stored', r.kept]]) { assert.ok(text.length > 100); assert.ok(!words.test(text), what); if (what !== 'stored') assert.ok(!hers.test(text), what); } assert.ok(!/I have/.test(r.kept + r.log)); assert.ok(!r.people.some((k) => /carol/.test(k)) && !/likes-quiet/.test(r.kept), 'Carol leaves nothing');
  });
  test('caught: her words in a note, if the check for that were gone', () => {
    const r = run(storages[0], (f) => spoiled(notes, 'writable', () => () => true, () => { const { write } = Book.prototype; Book.prototype.write = function (k, v, d, l) { return write.call(this, k, v, d, l.map((e) => (e.kind === 'claim' ? { ...e, about: 'WORDMARK did it' } : e))); }; try { return f(); } finally { Book.prototype.write = write; } })); assert.ok(words.test(r.kept));
  });
});

describe('3. news of the staff', () => {
  const event = (kind, first, second, source, more) => JSON.stringify({ kind, first, second, ...(source && { source }), room: 'lobby', dorisHeard: true, ...more }), fact = (id, actor = 'bea', recipient = 'len') => ({ id, actor, recipient });
  const heard = (events, ...ids) => new Grapevine((n) => events[n]).of(ids.map((id) => ({ id })), {}), short = (l) => l.map((n) => [n.original, n.what, n.first, n.second, ...(n.from ? [n.from, n.to] : [])].join(' '));
  test('attributed to whoever she heard, once for each story, and first hand if she has it so', () => {
    const e = { 1: event('cover', 'bea', 'len'), 2: event('gossip', 'len', 'kit', fact(1)), 3: event('repay', 'bea', 'len', fact(1)), 4: event('chat', 'bea', 'kit'), 5: event('gossip', 'bea', 'kit', fact(1)) };
    assert.deepEqual(short(heard(e, 1)), ['1 cover bea len']); assert.deepEqual(short(heard(e, 2)), ['1 cover bea len len kit'], 'Len says so, to Kit'); assert.deepEqual(short(heard(e, 1, 2)), ['1 cover bea len']); assert.deepEqual(short(heard(e, 2, 5)), ['1 cover bea len bea kit'], 'told twice is one source'); assert.deepEqual(short(heard(e, 1, 2, 3, 4, 5)), ['1 cover bea len', '4 chat bea kit', '3 repay bea len']);
    const g = new Grapevine((n) => e[n]); assert.deepEqual(g.of([{ id: 2 }, { id: 4 }], { bea: 1, len: 1 }).map((n) => n.told), [false, true]);
  });
  test('any step in doubt, private, or a player\'s: she keeps it to herself', () => {
    const cover = event('cover', 'bea', 'len'), told = (source = fact(1), more) => event('gossip', 'len', 'kit', source, more), alone = { quarrel: event('rivalry', 'len', 'kit'), 'making up': event('truce', 'len', 'kit'), 'a new kind': event('secret', 'bea', 'kit'), 'a player': event('chat', 'p:mock-alice', 'bea'), 'by a player': event('chat', 'bea', 'kit', undefined, { player: 'p:mock-alice' }), private: event('chat', 'bea', 'kit', undefined, { visibility: 'private' }), 'to himself': event('chat', 'bea', 'bea'), elsewhere: event('chat', 'bea', 'kit', undefined, { room: 'west' }), 'no source': event('gossip', 'len', 'kit'), 'a source too many': event('chat', 'len', 'kit', fact(1)), unreadable: '{', list: '[]' };
    for (const [what, data] of Object.entries(alone)) { assert.deepEqual(heard({ 1: cover, 2: data }, 2), [], what); assert.deepEqual(heard({ 1: data, 2: told() }, 2), [], `${what}, told again`); }
    for (const [what, e] of Object.entries({ 'not on record': { 2: told() }, 'said to come later': { 1: cover, 2: told(fact(2)) }, 'somebody else\'s': { 1: cover, 2: told(fact(1, 'kit')) }, 'from a player': { 1: cover, 2: told({ ...fact(1), actor: 'p:mock-alice' }) }, 'with more to it': { 1: cover, 2: told({ ...fact(1), said: 'x' }) } })) assert.deepEqual(heard(e, 2), [], what);
    // An event of this very moment isn't stored yet. Next time it is.
    const e = {}, g = new Grapevine((n) => e[n]); assert.deepEqual(g.of([{ id: 1 }], {}), []); e[1] = cover; assert.equal(g.of([{ id: 1 }], {}).length, 1);
  });
  test('in a long shift: only what she heard, never before it is stored, and Kit has it from Bea or Len', () => {
    const b = new Bench(storages[0].make(), { rules: remembering() }), kinds = new Set(), kit = b.person('kit-fan').join(); let most = 0, asked = 0, sure = 0; b.world.close(); b.open(); kit.join();
    for (let i = 0; i < 900; i++) {
      b.run(100); const events = b.store.events().map((e) => ({ id: e.sequence, ...JSON.parse(e.data) })), mine = events.filter((e) => e.dorisHeard); const g = new Grapevine((n) => b.store.event(n)), heardNow = JSON.parse(b.store.load().world.data).memory.heard.map(([, r]) => r), list = g.of(heardNow, {}); most = Math.max(most, list.length);
      for (const n of list) { kinds.add(n.what); assert.ok(!['rivalry', 'truce'].includes(n.what)); assert.ok(n.from ? mine.some((e) => e.kind === 'gossip' && e.source.id === n.original && e.first === n.from && e.second === 'kit') : mine.some((e) => e.id === n.original), 'she wasn\'t there'); }
      const k = b.world.view(kit.room).actors.find((x) => x.id === 'kit'); if (k && !k.busy && Math.hypot(k.x - kit.x, k.y - kit.y) < 1.8) { asked++; const [m] = kit.ask({ type: 'talk.request', npc: 'kit' }); if (/watch/.test(m?.line ?? '')) { sure++; const by = /^You again! Len/.test(m.line) ? 'len' : 'bea', now = b.store.events().map((e) => JSON.parse(e.data)); assert.ok(now.some((e) => e.kind === 'gossip' && e.first === by && e.second === 'kit'), 'nobody told Kit'); } } else if (k && !k.moving && Math.hypot(k.x - kit.x, k.y - kit.y) > 1.5) kit.walk(k.x + 0.9, k.y + 0.6);
    }
    assert.ok(kinds.size >= 3 && most >= 2 && sure >= 1, JSON.stringify([...kinds, most, asked, sure])); assert.ok(MADE.length);
  });
});

/** Nothing kept but the number of their room. */
const nothing = (h, who) => Object.keys(JSON.parse(row(h, who)?.data ?? '{}')).every((k) => k === 'home');
describe('4. one device, two people', () => {
  test('an answer that comes late goes to nobody, and what it would leave isn\'t the next one\'s either', () => {
    const pending = [], h = hall(storages[0].make(), { world: { ask: (q) => pending.push(q) } }), write = (q) => { h.world.send({ type: 'written', conv: q.conv, turn: q.turn, pick: 0 }); h.run(300); }; let t = h.tab('alice').in(); t.walk(5, 9); free(h, t); talk(t); h.pass(); const conv = t.conv;
    bare(t, { type: 'talk.say', conv, turn: 1, text: 'supper', act: 'same-name' }); h.run(300); const seen = t.raw_.length;
    // Alice puts it down, Bob signs in on it: the same tab, the same names for what it asks.
    t.drop(); t.as = 'bob'; t.secret = undefined; t.hello(); h.pass(); assert.ok(t.visit); write(pending[0]); t.walk(5, 9); bare(t, { type: 'talk.say', conv, turn: 1, text: 'supper', act: 'same-name' }); h.pass(); assert.equal(of(t, 'refused').why, 'elsewhere'); bare(t, { type: 'talk.say', conv, turn: 2, retry: 1, text: 'supper', act: 'same-name' }); h.pass(); assert.equal(of(t, 'refused').why, 'elsewhere'); bare(t, { type: 'talk.heard', conv, turn: 1 }); h.pass();
    assert.ok(!t.raw_.slice(seen).some((x) => x.includes('talk.reply') || x.includes('talk.resumed') || x.includes(String(conv)))); assert.ok(nothing(h, 'bob')); assert.ok(nothing(h, 'alice'));
    // His own, under that same name: his, and still not hers.
    h.run(16_000); free(h, t); talk(t); h.pass(); bare(t, { type: 'talk.say', conv: t.conv, turn: 1, text: 'quiet', act: 'same-name' }); h.run(200); write(pending[0]); write(pending.at(-1)); assert.deepEqual(brief(JSON.parse(row(h, 'bob').data).notes), ['likes-quiet 1 1']); assert.ok(nothing(h, 'alice'));
    assert.deepEqual(had(of(t, 'talk.reply').line).notes, []);
  });
  test('Alice erased with a question on its way, and back at once: the old answer isn\'t the new one\'s', () => {
    const pending = [], h = hall(storages[0].make(), { world: { ask: (q) => pending.push(q) } }); const a = h.tab('alice').in(); a.walk(5, 9); free(h, a); talk(a); h.pass(); say(a, 'supper'); h.world.send({ type: 'erase', key: 'mock-alice' }); h.pass(); const n = h.tab('alice').in(); h.world.send({ type: 'written', conv: pending[0].conv, turn: 1, pick: 0 }); h.run(500);
    assert.ok(!n.raw_.some((x) => x.includes('talk.'))); assert.deepEqual(h.world.recall('mock-alice', true).notes, []); assert.ok(nothing(h, 'alice'));
  });
});

describe('5. storms', () => {
  const OWN = { alice: ['supper', 'yesterday'], bob: ['quiet', 'tray', 'brought'], carol: ['rude'], dave: ['trip'] }, MINE = { alice: /^supper-alone$/, bob: /^(likes-quiet|tray)$/, carol: /^rude$/, dave: /^trip-asked$/ };
  const far = (t) => { const p = t.actors.get(t.self); return p ? Math.hypot(p.x - 5, p.y - 9) : 0; };
  const at = (t) => [...t.actors.values()].some((x) => x.id === 'doris' && Math.hypot(x.x - 5, x.y - 9) < 2.5), open = (t) => t.wire && t.closed === undefined && t.heard.findLast((m) => m.type === 'talk.grant' || m.type === 'talk.resumed' || (m.type === 'talk.closed' && m.conv) || m.type === 'session')?.type.match(/grant|resumed/);
  function storm(seed) {
    const rnd = chance(seed), pick = (l) => l[Math.floor(rnd() * l.length)], pending = [], done = [], h = hall(storages[0].make(), { rules: { done }, world: { ask: (q) => { if (rnd() < 0.85) pending.push({ q, at: h.t + (rnd() < 0.2 ? 5500 : rnd() * 3000) }); } } }), names = Object.keys(OWN), tabs = new Map(names.map((n) => [n, h.tab(n).in()])), old = []; let wrong = [], replies = 0; const said = new Map();
    for (const [i, t] of [...tabs.values()].entries()) t.walk(5 + i * 0.2, 9 + (i % 2) * 0.3); free(h, tabs.get('alice'));
    for (let i = 0; i < 800; i++) {
      // Whoever has her time does most of the talking.
      const n = rnd() < 0.5 ? names.find((m) => open(tabs.get(m))) ?? pick(names) : pick(names); let t = tabs.get(n); const r = rnd();
      if (t.wire === undefined || t.closed !== undefined) { if (rnd() < 0.6) { if (t.secret && t.closed === undefined && rnd() < 0.8) t.resume(); else { const q = h.tab(n); old.push(t); tabs.set(n, q); q.hello(); h.pass(); if (q.challenge) { q.takeover(); h.pass(); } } h.pass(); } }
      else if (!t.visit) h.pass(); else if (far(t) > 1.2) { const p = t.actors.get(t.self), d = far(t), s = Math.min(d, 0.6); t.move(p.x + (5 - p.x) * s / d, p.y + (9 - p.y) * s / d); h.run(200); }
      else if (r < 0.3) { if (at(t)) talk(t); else t.post({ type: 'bell' }); } else if (r < 0.68 && t.conv) { const lost = of(t, 'talk.stalled')?.turn === t.turn || of(t, 'talk.resumed')?.retry === t.turn; bare(t, { type: 'talk.say', conv: t.conv, turn: (t.turn ?? 0) + 1, text: pick(OWN[n]), act: lost && rnd() < 0.5 && t.act ? t.act : (t.act = `${n}-${i}`), ...(lost && { retry: t.turn }) }); }
      else if (r < 0.78 && t.offer) bare(t, { type: 'talk.accept', offer: t.offer }); else if (r < 0.82 && t.conv) bare(t, { type: 'talk.end', conv: t.conv }); else if (r < 0.92) t.drop(); else if (r < 0.94) { h.ahead += DAY * Math.floor(rnd() * 4); }
      else if (r < 0.945) { h.gate.stop(); for (const q of tabs.values()) q.wire = undefined; h.start(); }
      h.run(pick([100, 200, 700, 1500])); for (const x of pending.filter((p) => p.at <= h.t)) { pending.splice(pending.indexOf(x), 1); for (let k = rnd() < 0.2 ? 2 : 1; k--;) h.world.send({ type: 'written', conv: x.q.conv, turn: x.q.turn, pick: rnd() < 0.05 ? 9 : 0 }); }
      for (const m of names) for (const q of [tabs.get(m), ...old.filter((o) => o.as === m)]) { for (const x of q.raw_.slice(q.read ?? 0)) { const got = JSON.parse(x); if (got.type !== 'talk.reply' || !got.line.startsWith('I have ')) continue; const key = `${got.conv}.${got.turn}`; if (!said.has(key)) replies++; said.set(key, m); for (const note of had(got.line).notes) if (!MINE[m].test((note.of ?? note).about)) wrong.push(`${m} was answered with ${note.about}`); } q.read = q.raw_.length; }
      for (const p of h.store.load().people) { const as = p.key.slice('p:mock-'.length); if (!['alice', 'bob'].includes(as)) wrong.push(p.key); for (const note of JSON.parse(p.data).notes ?? []) if (!MINE[as]?.test((note.of ?? note).about)) wrong.push(`${as} has ${note.about}`); }
      if (wrong.length) break;
    }
    // One for one: what is stored is what she answered, each once. Trays and quiet evenings aren't corrected, so they add up.
    for (const [as, word, about] of [['bob', 'quiet', 'likes-quiet']]) { const n = (JSON.parse(row(h, as)?.data ?? '{}').notes ?? []).find((x) => x.about === about)?.times ?? 0, all = done.filter(([k, w]) => k === 'p:mock-' + as && w === word).length; if (n > all) wrong.push(`${n} of ${all}`); sums.push([n, all]); }
    return { wrong, replies };
  }
  const sums = [], seeds = Array.from({ length: +(process.env.STORMS ?? 40) }, (_, i) => i + 1), one = process.env.SEED && +process.env.SEED;
  test('nobody is answered with, or left with, a note that is another\'s', () => { let replies = 0; for (const seed of one ? [one] : seeds) { const r = storm(seed); assert.deepEqual(r.wrong, [], `SEED=${seed}`); replies += r.replies; } console.log(`  ${replies} answers in ${seeds.length} storms`); if (!one) assert.ok(replies > 10 * seeds.length, `${replies}`); assert.ok(sums.some(([n]) => n > 1)); });
  test('caught: a turn whose notes go to whoever is at the desk next', () => { let last; spoiled(Book.prototype, 'write', (w) => function (key, ...x) { const to = last ?? key; last = key; return w.call(this, to, ...x); }, () => { const n = seeds.slice(0, 8).filter((s) => { last = undefined; return storm(s).wrong.length; }).length; assert.ok(n >= Math.min(6, seeds.length), `${n} of 8`); }); });
});
