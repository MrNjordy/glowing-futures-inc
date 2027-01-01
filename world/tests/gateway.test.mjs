// The gateway without a network: the way in, takeovers, limits, routing and frames, on both storages.
import assert from 'node:assert/strict';
import test from 'node:test';
import { chance, load, store as stored } from './harness-more.mjs';
import { CLOSED, Hall, LIMITS, PROTOCOL, read, write } from './lines.mjs';
import { each } from './story.mjs';

const { choices } = load('bunker/src/employeeData.js');
const hall = () => new Hall(new stored.MemoryStore());
const humans = (tab) => [...tab.actors.values()].filter((a) => a.kind === 'human');

test('coming in: secret, welcome, place, then the whole room, in that order', () => {
  const h = hall(), a = h.tab('alice').in(), b = h.tab('bob').in();
  assert.deepEqual(b.heard.slice(0, 4).map((m) => m.type), ['session', 'welcome', 'placed', 'snapshot']); assert.deepEqual(Object.keys(b.heard[1]).sort(), ['clock', 'home', 'permanent', 'type']); assert.deepEqual([a.heard[1].home, b.heard[1].home], [1, 2]);
  assert.equal(a.heard.at(-1).type === 'joined' || a.heard.some((m) => m.type === 'joined' && m.id === b.self), true); h.run(200);
  a.matches(); b.matches(); assert.equal(humans(a).length, 2); assert.notDeepEqual(a.looks.get(a.self), a.looks.get(b.self));
  assert.deepEqual(a.looks.get(a.self), h.tickets.issue('alice').look);
  // A look of one's own: only the creator's traits, the rest as the made-up employee has them.
  const c = h.tab('carol').hello({ look: { hair: 5, skin: 99, wallet: 7 } }); h.pass(); assert.deepEqual(c.looks.get(c.self), { ...h.tickets.issue('carol').look, hair: 5 });
  for (const as of ['alice', 'bob', 'carol', 'dave', undefined]) { const { look } = h.tickets.issue(as); for (const [k, of] of Object.entries(choices)) assert.ok(look[k] < of.length, k); }
});

test('no way in without proof: each is refused and changes nothing', () => {
  const h = hall(), a = h.tab('alice').in(), before = h.world.view('lobby').actors.length;
  const t = h.tickets.issue('bob').ticket, tries = [
    [{ type: 'hello', v: PROTOCOL, ticket: 'x'.repeat(43) }, CLOSED.gone], [{ type: 'hello', v: PROTOCOL, resume: 'x'.repeat(43) }, CLOSED.gone],
    [{ type: 'hello', v: 1, ticket: t }, CLOSED.version], [{ type: 'hello', v: 99, other: 1 }, CLOSED.version], [{ type: 'hello', ticket: t }, CLOSED.invalid],
    [{ type: 'hello', v: PROTOCOL, ticket: t, resume: a.secret }, CLOSED.version], [{ type: 'hello', v: PROTOCOL, ticket: t, as: 'alice' }, CLOSED.version],
    [{ type: 'takeover', challenge: 'x'.repeat(43) }, CLOSED.invalid], [{ type: 'move', seq: 1, visit: 1, x: 1, y: 1, facing: 'S', moving: false }, CLOSED.invalid], [{ type: 'ready' }, CLOSED.invalid], ['nonsense', CLOSED.invalid], ['', CLOSED.invalid], ['null', CLOSED.invalid], ['[]', CLOSED.invalid]];
  for (const [m, code] of tries) { const x = h.tab().connect().raw(m); h.pass(); assert.equal(x.closed, code, JSON.stringify(m)); assert.ok(!x.heard.some((k) => k.type === 'session')); }
  assert.equal(h.tab().connect().raw({ type: 'hello', v: 1, ticket: t }).last.need, PROTOCOL);
  assert.equal(h.world.view('lobby').actors.length, before);
  // Refused for its version, the ticket is still good; used, or too old, it isn't.
  const b = h.tab().connect().raw({ type: 'hello', v: PROTOCOL, ticket: t }); h.pass(); assert.ok(b.secret);
  const again = h.tab().connect().raw({ type: 'hello', v: PROTOCOL, ticket: t }); assert.equal(again.closed, CLOSED.gone);
  const old = h.tickets.issue('dave').ticket; h.run(59_900); const late = h.tickets.issue('carol').ticket; h.run(100);
  assert.equal(h.tab().connect().raw({ type: 'hello', v: PROTOCOL, ticket: old }).closed, CLOSED.gone); assert.equal(h.tab().connect().raw({ type: 'hello', v: PROTOCOL, ticket: late }).closed, undefined);
  // One made by another start of the server.
  const other = hall().tickets.issue('alice').ticket; h.secrets.make(); assert.equal(h.tab().connect().raw({ type: 'hello', v: PROTOCOL, ticket: other + 'z' }).closed, CLOSED.gone);
  assert.equal(h.tickets.issue('mallory'), undefined); assert.equal(h.tickets.issue('constructor'), undefined);
  assert.equal(a.closed, undefined);
});

test('a second tab is offered the place, and only gets it by asking; the first stops', () => {
  const h = hall(), one = h.tab('alice').in(), two = h.tab('alice').hello(); one.walk(8, 9); const { self } = one;
  assert.deepEqual(two.types(), ['taken']); h.run(3000); assert.equal(one.closed, undefined); assert.deepEqual(two.types(), ['taken']);
  const was = one.secret; two.takeover(); h.pass();
  assert.deepEqual(one.last, { type: 'replaced', holder: one.last.holder }); assert.notEqual(one.last.holder, two.heard[0].holder, 'another tab, another name'); assert.equal(one.closed, CLOSED.replaced); assert.deepEqual(two.types(), ['taken', 'session', 'welcome', 'placed']); assert.deepEqual([two.self, two.x], [self, 8]);
  // The first one's secret, its late close and its last words count for nothing.
  one.line.lost(); one.line.text('{}'); assert.equal(h.tab().resume(was).closed, CLOSED.gone);
  h.run(16_000); assert.equal(two.closed, undefined); two.matches(); assert.equal(humans(two).length, 1);
  assert.equal(two.takeover().closed, CLOSED.invalid, 'an offer is good once');
});

test('takeovers racing: one holder, one actor, and whoever lost has to ask again', () => {
  for (const order of [[0, 1, 2], [2, 1, 0], [1, 0, 2]]) {
    const h = hall(), first = h.tab('alice').in(), tabs = [0, 1, 2].map(() => h.tab('alice').hello()); h.pass(); const offers = tabs.map((t) => t.challenge);
    for (const i of order) tabs[i].takeover(); h.run(200);
    const [won, ...lost] = order.map((i) => tabs[i]);
    assert.ok(won.secret); assert.equal(first.closed, CLOSED.replaced); for (const t of lost) { assert.equal(t.secret, undefined); assert.equal(t.closed, undefined); assert.ok(!offers.includes(t.challenge)); assert.deepEqual(t.types(), ['taken', 'taken']); }
    h.run(2000); assert.equal(won.closed, undefined); assert.equal(humans(won).length, 1);
    // An offer made to one connection is no use to another.
    assert.equal(lost[0].takeover(lost[1].challenge).closed, CLOSED.invalid); lost[1].takeover(); h.pass(); assert.ok(lost[1].secret); assert.equal(won.closed, CLOSED.replaced);
    assert.deepEqual(h.world.view('lobby').actors.filter((a) => a.kind === 'human').length, 1);
  }
  // The first tab comes back with its secret in the very moment someone takes over, either way round.
  for (const early of [true, false]) {
    const h = hall(), one = h.tab('alice').in(), two = h.tab('alice').hello(); h.pass(); one.drop(); const back = h.tab('alice');
    if (early) { back.resume(one.secret); two.takeover(); } else { two.takeover(); back.resume(one.secret); }
    h.run(200); assert.deepEqual([!!back.secret, !!two.secret], [early, !early]); assert.equal(back.closed, early ? undefined : CLOSED.gone); assert.equal(two.closed, undefined);
  }
});

test('a copied secret works once; a tab that was replaced isn\'t let back by it', () => {
  const h = hall(), a = h.tab('alice').in(), copy = h.tab().resume(a.secret), third = h.tab().resume(a.secret); h.pass();
  assert.equal(third.closed, CLOSED.gone); assert.equal(a.closed, CLOSED.replaced); assert.ok(copy.secret); assert.notEqual(copy.secret, a.secret);
  assert.equal(h.tab().resume(a.secret).closed, CLOSED.gone); h.run(1000); assert.equal(copy.closed, undefined);
});

test('the new secret never arrives: the old one works again once that connection is gone, and not after it is confirmed', () => {
  const h = hall(), a = h.tab('alice').in(), first = a.secret;
  a.drop(); const lost = h.tab().resume(first); h.pass(); assert.ok(lost.secret); // the browser never saw it
  assert.equal(h.tab().resume(first).closed, CLOSED.gone, 'still held');
  lost.drop(); const b = h.tab().resume(first); h.pass(); assert.ok(b.secret); assert.equal(b.self, a.self);
  assert.equal(h.tab().resume(lost.secret).closed, CLOSED.gone, 'nor does the one that got lost');
  b.raw({ type: 'ready' }).drop(); assert.equal(h.tab().resume(first).closed, CLOSED.gone); const c = h.tab().resume(b.secret); h.pass(); assert.ok(c.secret);
  // Any other message confirms it too.
  const d = h.tab().resume(c.secret); h.pass(); d.ask({ type: 'bell' }); d.drop(); assert.equal(h.tab().resume(c.secret).closed, CLOSED.gone);
  // And hanging up before the answer comes changes nothing.
  const e = h.tab().resume(d.secret); e.drop(); h.pass(); const f = h.tab().resume(d.secret); h.pass(); assert.ok(f.secret); assert.equal(f.self, a.self);
});

test('hanging up on the way in leaves a place that can be taken up again, then is gone', () => {
  const h = hall(); h.tab('alice').hello().drop(); h.pass(); assert.ok(h.world.occupation('mock-alice', true));
  // Nobody was ever known to have that place, and its line is dead: there is no other tab to ask about.
  const b = h.tab('alice').hello(); h.pass().pass(); assert.deepEqual(b.types(), ['session', 'welcome', 'placed']); b.raw({ type: 'ready' }).drop();
  const c = h.tab('alice').hello(); h.pass(); assert.deepEqual(c.types(), ['taken']); h.run(15_000); // over while they thought about it
  c.takeover(); h.pass(); assert.deepEqual(c.types(), ['taken', 'gone']); h.tab('alice').in(); assert.equal(h.tab().resume(b.secret).closed, CLOSED.gone);
});

each('fifteen seconds, by the secret: the same place at 14,999 ms, a new start at 15,000', (_, kind) => {
  for (const offset of [0, 25]) for (const away of [14_990, 14_999, 15_000, 15_010]) for (const stall of [false, true]) {
    const h = new Hall(kind.make()), a = h.tab('alice').in(), b = h.tab('bob').in(); a.walk(8, 8); const from = b.heard.length;
    h.t += offset; a.drop(); const back = h.t + away;
    if (!stall) while (h.t + 100 <= back) h.pass();
    h.t = back; const c = h.tab('alice').resume(a.secret); h.t += stall ? 700 : 40; h.gate.pass();
    const held = away < 15_000, lefts = b.heard.slice(from).filter((m) => m.type === 'left').length; h.run(200);
    if (held) { assert.equal(c.self, a.self); assert.equal(c.pose.x, 8); assert.equal(lefts, 0); }
    else { assert.deepEqual([c.closed, lefts], [CLOSED.gone, 1]); const d = h.tab('alice').in(); assert.notEqual(d.self, a.self); assert.equal(d.room, 'lobby'); assert.equal(h.tab().resume(a.secret).closed, CLOSED.gone); }
    b.matches(); h.gate.stop(); h.store.drop();
  }
});

test('a line that goes silent counts as lost ten seconds after its last word, once; our own stall doesn\'t', () => {
  const h = hall(), a = h.tab('alice').in(), b = h.tab('bob').in(); h.run(20_000); assert.equal(a.closed, undefined); assert.ok(a.pings >= 3 && a.pings <= 5);
  a.answers = false; a.ask({ type: 'bell' }); const word = h.t - 100, mark = b.heard.length, conn = 'c1';
  while (h.world.where(conn)) { h.pass(); assert.ok(h.t < word + 11_000); } assert.equal(a.closed, 'cut'); const noticed = h.t; assert.ok(noticed - word >= 10_000 && noticed - word <= 10_300, `${noticed - word}`);
  const left = () => b.heard.slice(mark).filter((m) => m.type === 'left').length;
  a.line.lost(); // its close comes at last, and is no news
  while (!left()) { h.pass(); assert.ok(h.t < noticed + 16_000); } assert.ok(h.t - noticed >= 14_900 && h.t - noticed <= 15_200, `${h.t - noticed}`); h.run(20_000); assert.equal(left(), 1);
  // Silent, but back with the secret while the server still thinks the old line is up.
  b.answers = false; h.run(3000); const c = h.tab('bob').resume(b.secret); h.pass(); assert.equal(b.closed, CLOSED.replaced); assert.equal(c.self, b.self); b.line.lost(); h.run(30_000); assert.equal(c.closed, undefined);
  // The server stood still for a minute: nobody is blamed for it.
  c.answers = false; h.pass(60_000); assert.equal(c.closed, undefined); h.run(9000); assert.equal(c.closed, undefined); h.run(1500); assert.equal(c.closed, 'cut');
});

test('a message of 2,048 bytes is read, one byte more closes that line, whoever carries it and whatever it says', () => {
  const h = hall(), b = h.tab('bob').in(), at = (m, n) => { const t = JSON.stringify(m); return t + ' '.repeat(n - Buffer.byteLength(t)); }, step = (x) => ({ type: 'move', seq: ++x.seq, visit: x.visit, x: x.x, y: x.y, facing: 'E', moving: false });
  assert.equal(LIMITS.message, 2048); let a = h.tab('alice').in(); a.raw(at(step(a), 2048)); h.pass(); assert.equal(a.closed, undefined); assert.equal(a.actors.get(a.self).facing, 'E', 'read'); a.raw(at(step(a), 2049)); assert.equal(a.closed, CLOSED.invalid);
  // Bytes, not letters: of two, three and four each. (Within a text that is allowed otherwise, so it is the size that counts.)
  for (const [c, n] of [['é', 2], ['€', 3], ['😀', 4]]) for (const [more, code] of [[0, undefined], [1, CLOSED.invalid]]) { a = h.tab().in(); const m = { ...step(a), type: 'talk.say', conv: 1, turn: 1, act: 'x'.repeat(20), text: c.repeat(40) }; for (const k of ['x', 'y', 'facing', 'moving', 'visit']) delete m[k]; assert.equal(Buffer.byteLength(c), n); a.raw(at(m, 2048 + more)); assert.equal(a.closed, code, `${c} ${more}`); }
  const first = h.tab().connect().raw(at({ type: 'hello', v: PROTOCOL, ticket: h.tickets.issue('alice').ticket }, 2049)); assert.equal(first.closed, CLOSED.invalid, 'before he is in as well'); h.tab().connect().raw('x'.repeat(5_000_000)); const n = b.rev; h.run(400); assert.equal(b.closed, undefined); assert.ok(b.rev > n);
});

test('limits: each closes that connection and leaves the other alone', () => {
  const h = hall(), b = h.tab('bob').in(), fine = () => { const n = b.rev; h.run(400); assert.equal(b.closed, undefined); assert.ok(b.rev > n); b.matches(); };
  const quiet = h.tab().connect(); h.run(4900); assert.equal(quiet.closed, undefined); h.run(100); assert.equal(quiet.closed, CLOSED.waited); fine();
  const slow = h.tab('bob').hello(); h.run(59_900); assert.equal(slow.closed, undefined); h.run(200); assert.equal(slow.closed, CLOSED.waited); fine();
  let a = h.tab('alice').in(); for (let i = 0; i < 39; i++) a.move(a.x, a.y); assert.equal(a.closed, undefined); a.move(a.x, a.y); a.move(a.x, a.y); assert.equal(a.closed, CLOSED.flooded); fine();
  a = h.tab('alice').resume(a.secret); h.pass(); assert.ok(a.pose);
  for (let i = 0; i < 100 && !a.closed; i++) { a.move(a.x, a.y); a.move(a.x, a.y); a.move(a.x, a.y); h.pass(); } assert.equal(a.closed, CLOSED.flooded, '30 a second is too many'); fine();
  a = h.tab('alice').resume(a.secret); h.pass(); for (let i = 0; i < 100; i++) { a.move(a.x, a.y); a.move(a.x, a.y); h.pass(); } assert.equal(a.closed, undefined, '20 a second isn\'t'); fine();
  a.raw({ type: 'move', seq: 1 }); assert.equal(a.closed, CLOSED.invalid); fine();
  const many = Array.from({ length: LIMITS.connections - 1 }, () => h.tab().connect()); assert.equal(h.gate.full, true); assert.ok(many.every((m) => m.closed === undefined)); assert.equal(h.tab().connect().closed, CLOSED.full); fine();
});

test('a slow browser: frames wait, one whole one catches it up, and it is cut if it never does', () => {
  // It says it's there, but what it answers shows how little of what it was sent has got there. (Small limits, so that it takes no crowd.)
  const { skip, full, probe } = LIMITS; Object.assign(LIMITS, { skip: 8000, full: 20_000, probe: 1000 });
  try {
    const h = hall(), a = h.tab('alice').in(), b = h.tab('bob').in(), frames = () => a.heard.filter((m) => /snapshot|delta/.test(m.type)), alive = () => a.raw({ type: 'resync', visit: a.visit + 1 });
    a.answers = false; const from = a.bytes, step = (n) => { for (let i = 0; i < n; i++) { b.move(b.x + (i % 2 ? -0.3 : 0.3), b.y, true); h.run(200); if (i % 20 === 0) alive(); } };
    step(200); const n = frames().length, sent = a.bytes; step(20); assert.equal(frames().length, n, 'nothing more is piled up'); assert.ok(sent - from > 8000 && sent - from < 11_000, `${sent - from}`); assert.equal(a.closed, undefined);
    b.move(b.x, b.y); b.ask({ type: 'travel', to: 'mine' }); h.run(2500); b.ask({ type: 'travel', to: 'lobby' }); h.run(400); assert.equal(frames().length, n);
    a.pong(); h.run(200); assert.equal(frames()[n].type, 'snapshot'); h.run(200); a.answers = true; a.pong(); a.matches(); assert.equal(humans(a).length, 2);
    // Everything else that is said goes on, up to a point.
    a.answers = false; for (let i = 0; !a.closed; i++) { assert.ok(i < 2000, 'never cut'); a.post({ type: 'travel', to: 'nowhere' }); h.run(100); } assert.equal(a.closed, 'cut'); assert.ok(a.bytes > 20_000); h.run(15_200); b.matches(); assert.equal(humans(b).length, 1);
  } finally { Object.assign(LIMITS, { skip, full, probe }); }
});

test('a page that says more has arrived than has: it can\'t know what to say, and little is ever kept for it', () => {
  // It takes nothing from the third ping on, and tries what it knows: the same again, the next ones, numbers of its own.
  for (const lie of [(all) => all.at(-1), (all) => all[0], (all) => all.at(-1) + 1, (all) => 2 * all.at(-1) - all.at(-2), () => 4, () => 2 ** 48 + 5]) {
    const h = hall(), a = h.tab('alice').in(), known = []; a.answers = false; const take = () => { known.push(...a.late); a.pong(); }; while (known.length < 3) { h.run(5000); take(); } assert.equal(a.closed, undefined); assert.equal(new Set(known).size, known.length);
    assert.ok(known.every((n) => Number.isSafeInteger(n) && n > 2 ** 40), 'nothing one could count up to'); h.run(5000); a.raw({ type: 'pong', n: lie(known) }); assert.equal(a.closed, CLOSED.invalid, String(lie));
  }
  // And one that says it is there all the time, but not that anything arrived, is cut as before.
  const { full, probe } = LIMITS; Object.assign(LIMITS, { full: 20_000, probe: 1000 }); try { const h = hall(), a = h.tab('alice').in(); a.answers = false; for (let i = 0; !a.closed; i++) { assert.ok(i < 3000, 'never cut'); a.post({ type: 'travel', to: 'nowhere' }); h.run(100); } assert.equal(a.closed, 'cut'); assert.ok(a.bytes < 22_000, `${a.bytes}`); } finally { Object.assign(LIMITS, { full, probe }); }
  // An answer counts for what was sent up to that question, and not for what came after: always the oldest, one of three, and it falls behind.
  Object.assign(LIMITS, { full: 20_000, probe: 1000 }); try { const h = hall(), a = h.tab('alice').in(); a.answers = false; for (let i = 0, at = a.pings; !a.closed; i++) { assert.ok(i < 5000, 'never cut'); a.post({ type: 'travel', to: 'nowhere' }); h.run(100); if (!a.closed && a.pings >= at + 3) { at = a.pings; a.raw({ type: 'pong', n: a.late.shift() }); } } assert.equal(a.closed, 'cut'); assert.ok(a.bytes > 24_000 && a.bytes < 36_000, `${a.bytes}`); } finally { Object.assign(LIMITS, { full, probe }); }
});

test('a fast line is never taken for a slow one, however much is said; an answer to nothing asked closes it', () => {
  const h = hall(), a = h.tab('alice').in(), all = Array.from({ length: 13 }, () => h.tab().in());
  for (let i = 0; i < 1000; i++) { all.forEach((b) => b.move(b.x + (i % 8 < 4 ? -0.2 : 0.2), b.y, true)); h.run(100); }
  assert.equal(a.closed, undefined); h.run(200); a.matches(); assert.ok(a.bytes > LIMITS.full, `enough to tell: ${a.bytes}`); assert.ok(a.pings > 100 / 5, `asked more often when more is said: ${a.pings}`);
  a.raw({ type: 'pong', n: 1 }); assert.equal(a.closed, CLOSED.invalid);
  for (const n of [0, -1, 1.5, '1', null]) assert.equal(read(JSON.stringify({ type: 'pong', n })), undefined);
  // Before he has said who he is, and in the line for a place, he is asked too: it is no way in.
  const q = h.tab().connect(); q.answers = true; h.run(4900); assert.equal(q.closed, undefined); h.run(200); assert.equal(q.closed, CLOSED.waited);
});

test('resync: one whole frame, looks and all, and no words from before', () => {
  const h = hall(), a = h.tab('alice').in(), b = h.tab('bob').in(); h.run(200); const n = a.heard.length;
  a.raw({ type: 'resync', visit: a.visit }).raw({ type: 'resync', visit: a.visit }).raw({ type: 'resync', visit: a.visit + 1 }); h.run(400);
  const frames = a.heard.slice(n).filter((m) => /snapshot|delta/.test(m.type)); assert.deepEqual(frames.map((m) => m.type), ['snapshot', 'delta']); assert.ok(frames[0].actors.filter((x) => x.kind === 'human').every((x) => Object.keys(x.look).length === 21)); a.matches(); assert.ok(b);
  assert.deepEqual(Object.keys(frames[0]).sort(), ['ack', 'actors', 'moved', 'pose', 'rev', 'tick', 'type', 'visit']); assert.deepEqual(Object.keys(frames[1]).sort(), ['ack', 'base', 'changed', 'gone', 'moved', 'pose', 'rev', 'tick', 'type', 'visit']);
});

test('a conversation that was never granted: refused, and it costs nothing', () => {
  const h = hall(), a = h.tab('alice').in(); a.walk(5, 9); const busy = () => h.world.view('lobby').actors.find((x) => x.id === 'doris')?.busy, bare = (m) => { a.raw({ seq: ++a.seq, ...m }); h.pass(); return a.answer(a.seq); };
  for (const m of [{ type: 'talk.say', conv: 1, turn: 1, text: 'hello', act: 'x' }, { type: 'talk.end', conv: 1 }, { type: 'talk.accept', offer: 1 }, { type: 'talk.pass', offer: 1 }, { type: 'talk.heard', conv: 1, turn: 1 }, { type: 'talk.leave', visit: a.visit }]) assert.equal(bare(m).why, 'elsewhere', m.type);
  assert.ok(!busy()); assert.equal(h.world.recall('mock-alice', true).bond.familiarity, 0); assert.equal(a.closed, undefined); assert.equal(a.ask({ type: 'bell' }).type, 'bell');
});

test('coming in and going out, only the fields that are agreed', () => {
  const ok = { type: 'move', seq: 1, visit: 1, x: 1, y: 1, facing: 'S', moving: true }; assert.ok(read(JSON.stringify(ok)).message);
  for (const bad of [{ ...ok, extra: 1 }, { ...ok, seq: 0 }, { ...ok, seq: 1.5 }, { ...ok, x: '1' }, { ...ok, x: null }, { ...ok, facing: 'UP' }, { ...ok, moving: 1 }, { ...ok, visit: undefined }, { type: 'door', seq: 1, visit: 1, to: 'west' }, { type: 'travel', seq: 1, to: 'mine' }, { type: 'travel', seq: 1, visit: 1, to: 'mine', by: 'foot' },
    { type: 'talk.request', seq: 1, visit: 1, npc: 'bea' }, { type: 'talk.request', seq: 1, visit: 1, npc: 'bea', act: 'hello there' }, { type: 'constructor' }, { type: '__proto__' }, { type: 'erase', key: 'x' }, { type: 'join' }, { type: 1 }, 5, 'x', [ok]]) assert.equal(read(JSON.stringify(bad)), undefined, JSON.stringify(bad));
  assert.equal(read('{"type":"move","seq":1,"visit":1,"x":1e999,"y":1,"facing":"S","moving":true}'), undefined);
  assert.equal(read('{"type":"bell","seq":1,"visit":1,"__proto__":{"a":1}}'), undefined);
  // The world's own object with more in it than it should have.
  const secret = { key: 'p:mock-alice', observers: ['p:x'], conv: 7 };
  assert.deepEqual(write({ conn: 'c9', visit: 3, message: { type: 'line', room: 'lobby', id: 'bea', line: 'Hello', ...secret } }), { type: 'line', room: 'lobby', id: 'bea', line: 'Hello', visit: 3 });
  assert.deepEqual(write({ conn: 'c9', visit: 3, message: { type: 'welcome', permanent: true, clock: { utc: 1, day: 'd', cycle: 1, phase: 1, ...secret }, ...secret } }), { type: 'welcome', permanent: true, clock: { utc: 1, day: 'd', cycle: 1, phase: 1 } });
  for (const type of ['taken', 'event', 'constructor', 'talk.request', 'talk.say']) assert.equal(write({ conn: 'c9', only: true, message: { type, ...secret } }), undefined);
  // Doris's words: only if they were made for one connection, and only these fields.
  const all = { place: 1, offer: 2, kind: 'turn', ms: 10_000, seq: 3, conv: 4, line: 'Hello', turn: 5, act: 'a', retry: 5, why: 'no', room: 'lobby', id: 'x', person: 'p:mock-alice', text: 'what he asked', options: ['x'], heard: false };
  const may = { 'talk.place': ['place', 'line'], 'talk.offer': ['offer', 'kind', 'ms'], 'talk.grant': ['seq', 'conv', 'line'], 'talk.reply': ['conv', 'turn', 'act', 'line'], 'talk.stalled': ['conv', 'turn'], 'talk.resumed': ['conv', 'turn', 'retry'], 'talk.closed': ['conv', 'why', 'line'] };
  for (const [type, names] of Object.entries(may)) { const message = { ...all, ...secret, conv: 4, type }; assert.equal(write({ conn: 'c9', visit: 3, message }), undefined, `${type} to a room`); assert.deepEqual(Object.keys(write({ conn: 'c9', visit: 3, only: true, message })).sort(), ['type', 'visit', ...names].sort(), type); }
});

each('storage fails in the tick someone comes in, talks and leaves: only `stale` goes out, then all can come back', (store) => {
  const h = new Hall(store), a = h.tab('alice').in(), b = h.tab('bob').in(); a.walk(5, 9);
  for (let i = 0; ; i++) { const bea = h.world.view('lobby').actors.find((x) => x.id === 'bea'); if (bea && !bea.busy && Math.hypot(bea.x - 5, bea.y - 9) < 1.7) break; assert.ok(i < 20_000); h.pass(); }
  const c = h.tab('carol'), marks = [a.heard.length, b.heard.length]; store.fuse.arm(1, 'before');
  c.hello(); a.post({ type: 'talk.request', npc: 'bea', act: 'one' }); b.post({ type: 'travel', to: 'mine' }); h.pass(34);
  assert.deepEqual([a.heard.slice(marks[0]), b.heard.slice(marks[1]), c.heard], [[{ type: 'stale' }], [{ type: 'stale' }], [{ type: 'stale' }]]); assert.deepEqual([a.closed, b.closed, c.closed], Array(3).fill(CLOSED.stale));
  assert.equal(h.world.recall('mock-alice', true)?.visits.bea ?? 0, 0); assert.equal(h.tab().resume(a.secret).closed, CLOSED.gone);
  h.pass(); const d = h.tab('alice').in(); assert.equal(d.room, 'lobby'); d.walk(5, 9); h.run(200); d.matches();
});

test('what B hears in a busy hour: their own stay, nobody\'s secrets, answers or names, and the picture always whole', () => {
  const h = hall(), rand = chance(5), b = h.tab('bob').in(), others = ['alice', 'carol', 'dave'].map((as) => h.tab(as)), given = new Set(), told = new Set(); let on = b, mine = new Set([b.secret]), all = [], answers = 0, moves = 0, checks = 0;
  const swap = (next) => { all.push(...on.heard); on = next; };
  for (let i = 0; i < 18_000; i++) {
    for (const o of others) {
      const r = rand(); if (o.secret) given.add(o.secret); if (o.challenge) given.add(o.challenge);
      if (!o.wire || o.closed) { if (r < 0.02) { o.away && r < 0.01 ? o.resume() : o.hello(); o.away = false; } continue; }
      if (o.last?.type === 'taken') { if (r < 0.1) o.takeover(); continue; }
      if (!o.visit || !o.pose) continue;
      if (r < 0.003) { o.away = true; o.drop(); } else if (r < 0.01) { o.post({ type: 'travel', to: rand() < 0.5 ? 'lobby' : 'mine' }); }
      else if (r < 0.06) { const near = [...o.actors.values()].find((x) => x.kind === 'staff' && Math.hypot(x.x - o.pose.x, x.y - o.pose.y) < 1.8); if (near) o.post({ type: 'talk.request', npc: near.id, act: 'act-' + i + o.as }); }
      else if (r < 0.2) { const s = [...o.actors.values()].find((x) => x.kind === 'staff'); if (s) { const dx = s.x - o.pose.x, dy = s.y - o.pose.y, d = Math.hypot(dx, dy) || 1; o.post({ type: 'move', x: o.pose.x + dx / d * 0.3, y: o.pose.y + dy / d * 0.3, facing: 'S', moving: true }); } }
      for (const m of o.heard) if (m.type === 'answer') { told.add(m.line); answers++; } o.heard = [o.heard.at(-1)].filter(Boolean);
    }
    const r = rand(); if (r < 0.002) { const next = h.tab('bob').resume(on.secret); h.pass(); mine.add(next.secret); swap(next); } else if (r < 0.006) on.raw({ type: 'resync', visit: on.visit }); else if (r < 0.01 && on.pose) { on.post({ type: 'travel', to: on.room === 'lobby' ? 'mine' : 'lobby' }); moves++; }
    if (i % 3000 === 2999) on.raw({ type: 'active' }); // (somebody is there)
    h.pass(); if (i % 2) { on.matches(); checks++; }
  }
  all.push(...on.heard); assert.ok(answers > 5 && moves > 20 && checks > 8000, JSON.stringify([answers, moves, checks]));
  const text = JSON.stringify(all.filter((m) => m.type !== 'session')); for (const s of [...given, ...mine]) assert.ok(!text.includes(s)); assert.ok(!/mock-|visitor-|"p:|"s:|"c\d+"/.test(text));
  assert.ok(all.filter((m) => m.type === 'session').every((m) => mine.has(m.resume) || m.resume === b.secret)); assert.ok(!all.some((m) => m.type === 'answer'));
  // Nothing a colleague said to someone else alone was said to the room either.
  const said = new Set(all.filter((m) => m.type === 'line').map((m) => m.line)); for (const line of told) assert.ok(!said.has(line), line);
  const allowed = { session: ['v', 'resume', 'fresh'], welcome: ['permanent', 'clock', 'home'], placed: ['room', 'visit', 'self', 'x', 'y', 'seq', 'salvage'], refused: ['seq', 'why', 'at', 'visit'], joined: ['room', 'id', 'visit'], left: ['room', 'id', 'visit'], line: ['room', 'id', 'line', 'visit'], emote: ['room', 'id', 'emote', 'visit'], clock: ['utc', 'day', 'cycle', 'phase'], replaced: ['holder'], crowd: ['all', 'rooms'],
    snapshot: ['visit', 'rev', 'tick', 'ack', 'moved', 'pose', 'actors'], delta: ['visit', 'rev', 'base', 'tick', 'ack', 'moved', 'pose', 'changed', 'gone'] };
  const actor = { human: ['id', 'kind', 'x', 'y', 'facing', 'moving', 'look'], staff: ['id', 'kind', 'x', 'y', 'facing', 'moving', 'busy'], doris: ['id', 'kind', 'x', 'y', 'facing', 'moving', 'busy', 'home'], pet: ['id', 'kind', 'x', 'y', 'left', 'frame'] };
  for (const m of all.filter((x) => x.type === 'crowd')) assert.match(JSON.stringify(m), /^\{"type":"crowd","all":\d+,"rooms":\{("[a-z]+":\d+,?)*\}\}$/);
  for (const { salvage: s } of all.filter((x) => x.salvage)) { for (const k of Object.keys(s)) assert.ok(['day', 'have', 'found', 'all', 'left', 'here'].includes(k), `salvage.${k}`); for (const f of s.here) assert.deepEqual(Object.keys(f), ['n', 'what', 'x', 'y']); }
  for (const m of all) { assert.ok(allowed[m.type], m.type); for (const k of Object.keys(m)) assert.ok(k === 'type' || allowed[m.type].includes(k), `${m.type}.${k}`); for (const a of m.actors ?? m.changed ?? []) for (const k of Object.keys(a)) assert.ok(actor[a.kind].includes(k), k); }
});

test('something for another stay, another connection or an unknown kind is never passed on', () => {
  const h = hall(), a = h.tab('alice').in(), n = a.heard.length, pass = h.world.pass.bind(h.world), line = { type: 'line', room: 'mine', id: 'kit', line: 'Not for you' };
  h.world.pass = (...at) => { const got = pass(...at); got.deliver.push({ conn: 'c1', visit: a.visit + 1, message: line }, { conn: 'c1', visit: a.visit - 1, message: line }, { conn: 'c77', visit: a.visit, message: line }, { conn: 'c1', visit: a.visit, message: { type: 'talk.reply', text: 'private' } }); return got; };
  h.pass(); assert.ok(!JSON.stringify(a.heard.slice(n)).match(/Not for you|private/)); assert.equal(a.closed, undefined);
});

test('forty may wait for a pass, however slowly they came; that line closes, and its place is kept', () => {
  const h = hall(), a = h.tab('alice').in(); for (let i = 0; i < 40; i++) { h.t += 60; a.move(a.x, a.y); } assert.equal(a.closed, undefined); a.move(a.x, a.y); assert.equal(a.closed, CLOSED.flooded);
  const b = h.tab('alice').resume(a.secret); h.pass(); assert.equal(b.self, a.self);
});

test('a tab knows itself: the place it was given and never heard of is its own, on any line', () => {
  const claim = 'the-first-tab-of-alice', other = 'the-other-tab-of-alice', main = (t) => t.types().filter((x) => x !== 'joined' && x !== 'left');
  // A login, a way back and a click, each done, each answer lost, with the old line still up.
  for (const how of ['login', 'back', 'click']) {
    const h = hall(), b = h.tab('bob').in(); let id, a = h.tab('alice').hello({ claim }), old; h.pass();
    if (how === 'back') { a.raw({ type: 'ready' }); old = a.secret; id = a.self; a.drop(); a = h.tab(); a.connect().raw({ type: 'hello', v: PROTOCOL, resume: old, claim }); h.pass(); assert.notEqual(a.secret, old); }
    if (how === 'click') { a.raw({ type: 'ready' }); a = h.tab('alice').hello({ claim: other }); h.pass(); a.takeover(); h.pass(); }
    id ??= a.self; const mine = how === 'click' ? other : claim, not = how === 'click' ? claim : other;
    // Another tab is asked, or refused, for as long as that line is up. So is one that says nothing about itself.
    for (const more of [{ claim: not }, {}]) { const c = h.tab('alice').hello(more); h.pass(); assert.deepEqual(main(c), ['taken'], how); c.drop(); if (old) assert.equal(h.tab().connect().raw({ type: 'hello', v: PROTOCOL, resume: old, ...more }).closed, CLOSED.gone); }
    const again = old ? h.tab().connect().raw({ type: 'hello', v: PROTOCOL, resume: old, claim }) : h.tab('alice').hello({ claim: mine }); h.pass().pass();
    assert.deepEqual(main(again), ['session', 'welcome', 'placed'], how); assert.equal(again.self, id); assert.equal(a.closed, CLOSED.replaced); h.run(400); assert.equal(humans(b).length, 2); again.matches();
    // Once it has been heard, what it calls itself opens nothing.
    again.raw({ type: 'ready' }); const late = h.tab('alice').hello({ claim: mine }); h.pass().pass(); assert.deepEqual(main(late), ['taken'], how); assert.equal(again.closed, undefined);
  }
});

test('what a tab calls itself takes nothing from whoever came after it, or is on the way, or is somebody else', () => {
  const claim = 'the-first-tab-of-alice', h = hall(), a = h.tab('alice').hello({ claim }); h.pass(); const c = h.tab('alice').hello({ claim: 'the-other-tab-of-alice' }); h.pass(); c.takeover();
  const early = h.tab('alice').hello({ claim }); h.pass(); assert.deepEqual(early.types(), ['taken'], 'on the way'); assert.ok(c.secret); assert.equal(a.closed, CLOSED.replaced);
  const late = h.tab('alice').hello({ claim }); h.pass(); assert.deepEqual(late.types(), ['taken'], 'after it'); assert.equal(h.tab().connect().raw({ type: 'hello', v: PROTOCOL, resume: a.secret, claim }).closed, CLOSED.gone);
  const bob = h.tab('bob').hello({ claim: 'the-other-tab-of-alice' }); h.pass(); assert.notEqual(bob.self, c.self); assert.equal(c.closed, undefined); assert.equal(c.types().filter((t) => t === 'placed').length, 1);
  // Its name for others is no key of any kind.
  const { holder } = late.heard[0]; assert.equal(h.tab().resume(holder).closed, CLOSED.gone); late.takeover(holder); assert.equal(late.closed, CLOSED.invalid); const x = h.tab('alice').hello({ claim: holder }); h.pass(); assert.deepEqual(x.types(), ['taken']);
  for (const bad of ['', 'short', 7, null, 'x'.repeat(129), 'with a space in it']) assert.equal(h.tab('alice').hello({ claim: bad }).closed, CLOSED.version);
});

test('the same way back sent twice before the world has answered: the second is told to wait, not that it is over', () => {
  const claim = 'the-first-tab-of-alice', h = hall(), a = h.tab('alice').hello({ claim }); h.pass(); a.raw({ type: 'ready' }).drop(); h.pass(); const back = () => h.tab().connect().raw({ type: 'hello', v: PROTOCOL, resume: a.secret, claim }), one = back(), two = back(); assert.equal(two.closed, CLOSED.waited); one.drop(); h.pass();
  const three = back(); h.pass(); assert.equal(three.self, a.self);
});

test('the same by the secret before the last, whose answer was lost on a line still up: wait, and nobody else hears so', () => {
  const claim = 'the-first-tab-of-alice', other = 'the-other-tab-of-alice', hello = (h, resume, c) => h.tab().connect().raw({ type: 'hello', v: PROTOCOL, resume, ...(c && { claim: c }) });
  for (const quit of [false, true]) {
    const h = hall(), a = h.tab('alice').hello({ claim }); h.pass(); a.raw({ type: 'ready' }); const kept = a.secret; a.drop(); h.pass();
    const b = hello(h, kept, claim); h.pass(); assert.ok(b.secret); // done, and never heard; that line is still up
    const c = hello(h, kept, claim), d = hello(h, kept, claim); assert.equal(d.closed, CLOSED.waited); assert.deepEqual(d.heard, []); if (quit) c.drop();
    // Another tab, one that says nothing about itself, and a secret that was never this place's: refused as before.
    for (const [secret, who] of [[kept, other], [kept, undefined], ['x'.repeat(43), claim]]) assert.equal(hello(h, secret, who).closed, CLOSED.gone);
    h.pass(); assert.equal(b.closed, CLOSED.replaced); let e = c; if (quit) { e = hello(h, kept, claim); h.pass(); } assert.equal(e.self, a.self); assert.equal(e.closed, undefined);
    // Heard: from here on that secret is nothing at all, and the new one is the only way back.
    e.raw({ type: 'ready' }); assert.equal(hello(h, kept, claim).closed, CLOSED.gone); e.drop(); assert.equal(hello(h, kept, claim).closed, CLOSED.gone); const f = hello(h, e.secret, claim); h.pass(); assert.equal(f.self, a.self);
  }
  // Somebody else clicked in meanwhile: it is over, whoever asks.
  const h = hall(), a = h.tab('alice').hello({ claim }); h.pass(); a.raw({ type: 'ready' }); const kept = a.secret; const two = h.tab('alice').hello({ claim: other }); h.pass(); two.takeover(); assert.equal(hello(h, kept, claim).closed, CLOSED.gone); h.pass(); assert.equal(hello(h, kept, claim).closed, CLOSED.gone); assert.equal(two.closed, undefined);
});

test('the same tab logging in twice before the world has answered is not asked about itself', () => {
  const claim = 'the-first-tab-of-alice', other = 'the-other-tab-of-alice', h = hall(), a = h.tab('alice').hello({ claim }); h.pass(); // done, never heard
  const b = h.tab('alice').hello({ claim }), c = h.tab('alice').hello({ claim }), d = h.tab('alice').hello({ claim: other }); h.pass();
  assert.equal(c.closed, CLOSED.waited); assert.deepEqual(c.heard, []); assert.deepEqual(d.types(), ['taken'], 'another tab is'); h.pass(); assert.equal(b.self, a.self); assert.equal(b.closed, undefined); assert.equal(a.closed, CLOSED.replaced);
});

test('a new start is called one until some tab is known to have heard it; what is gone back to, or taken over, never is', () => {
  const claim = 'the-first-tab-of-alice', other = 'the-other-tab-of-alice', fresh = (t) => t.heard.findLast((m) => m.type === 'session')?.fresh, by = (h, resume, c = claim) => { const t = h.tab().connect().raw({ type: 'hello', v: PROTOCOL, resume, claim: c }); h.pass().pass(); return t; }, login = (h, c = claim) => { const t = h.tab('alice').hello({ claim: c }); h.pass().pass(); return t; };
  // The answer is lost, twice: the line cut, or still up as far as the server knows.
  for (const cut of [true, false]) { const h = hall(); let a; for (let i = 0; i < 3; i++) { a = login(h); assert.equal(fresh(a), true, `${i}`); if (cut) a.drop(); } if (cut) a = login(h); a.raw({ type: 'ready' }).drop(); const b = by(h, a.secret); assert.equal(fresh(b), false); b.drop(); const c = by(h, a.secret); assert.equal(fresh(c), false, 'by the one before'); c.raw({ type: 'ready' }).drop();
    // By a ticket, and by a click whose answer is lost too: still that same place.
    const d = login(h, other); assert.deepEqual(d.types(), ['taken']); d.takeover(); h.pass(); assert.equal(fresh(d), false); const e = login(h, other); assert.equal(fresh(e), false, 'the click was done, he never heard'); assert.equal(e.self, a.self); e.raw({ type: 'ready' }).drop();
    // Over: the next is new, however he comes.
    h.run(15_000); assert.equal(by(h, e.secret, other).closed, CLOSED.gone); const f = login(h, other); assert.equal(fresh(f), true); assert.notEqual(f.self, a.self); }
  // He comes back with that very secret, so he did hear, whatever became of his `ready`. And nobody else gets the place without asking after that.
  { const h = hall(), a = login(h); a.drop(); const b = by(h, a.secret); assert.equal(fresh(b), false); b.drop(); assert.deepEqual(login(h, other).types(), ['taken']); }
  // Chosen by a click before anybody heard of it: he asked for that tab's place, new or not.
  { const h = hall(), a = login(h), b = login(h, other); assert.equal(fresh(a), true); b.takeover(); h.pass(); assert.equal(fresh(b), false); }
  // The server started again: whatever anybody had is over.
  { const h = hall(), a = login(h); a.raw({ type: 'ready' }); h.gate.stop(); h.start(); assert.equal(by(h, a.secret).closed, CLOSED.gone); assert.equal(fresh(login(h)), true); }
});
