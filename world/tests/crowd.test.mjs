// The bunker full: 16 employees with tabs and lost lines to spare, tickets nobody can use up for the others,
// room to stand, and nobody in the furniture. No browser.
import assert from 'node:assert/strict';
import test from 'node:test';
import { load, presence, rooms, store } from './harness-more.mjs';
import { CLOSED, Hall, LIMITS, PROTOCOL } from './lines.mjs';

const hall = () => new Hall(new store.MemoryStore());
const NAMES = ['alice', 'bob', 'carol', 'dave'];
/** Sixteen in, each by a ticket of their own. */
const filled = (h) => { const all = Array.from({ length: LIMITS.places }, (_, i) => h.tab(NAMES[i])); for (const t of all) { t.hello(); h.pass(); assert.ok(t.visit, 'in'); t.raw({ type: 'ready' }); } return all; };

test('sixteen people are in, a second tab each is asked, and whoever lost a line comes back', () => {
  const h = hall(), all = filled(h); h.run(1000); assert.ok(all.every((t) => t.closed === undefined)); assert.equal(h.world.view('lobby').actors.filter((a) => a.kind === 'human').length, 16);
  const more = NAMES.map((n) => h.tab(n).hello()); h.pass(); for (const t of more) assert.deepEqual([t.types(), t.closed], [['taken'], undefined]);
  // All of them lose their line at once, unnoticed by the server, and come back while it still believes in the old ones.
  const back = all.map((t) => { t.answers = false; return h.tab().resume(t.secret); }); h.pass(); for (const t of back) assert.ok(t.secret && t.closed === undefined, `${t.closed}`);
  // The seventeenth is told so, and is no trouble to anybody.
  const one = h.tab().hello(); h.pass(); assert.equal(one.closed, CLOSED.full); h.run(500); assert.ok(back.every((t) => t.closed === undefined));
});

test('one employee\'s many tabs leave room for the others', () => {
  const h = hall(), alice = h.tab('alice').in(); alice.raw({ type: 'ready' });
  // Tab after tab of Alice's, none of them answered: only her latest few stay.
  const tabs = Array.from({ length: 100 }, () => { assert.equal(h.gate.full, false); const t = h.tab('alice').hello(); h.pass(); return t; });
  assert.ok(tabs.filter((t) => t.closed === undefined).length <= 4); assert.equal(tabs.at(-1).closed, undefined); assert.deepEqual(new Set(tabs.slice(0, -4).map((t) => t.closed)), new Set([CLOSED.waited]));
  tabs.at(-1).takeover(); h.pass(); assert.ok(tabs.at(-1).secret); assert.equal(alice.closed, CLOSED.replaced);
  const bob = h.tab('bob').in(); assert.equal(bob.closed, undefined);
});

test('tickets: nobody can use them up for somebody else', () => {
  const h = hall();
  for (let i = 0; i < 1000; i++) assert.ok(h.tickets.issue('alice')); for (let i = 0; i < 5000; i++) assert.ok(h.tickets.issue(), 'a visitor more');
  const bob = h.tickets.issue('bob'); assert.ok(bob); for (let i = 0; i < 1000; i++) h.tickets.issue('alice'); for (let i = 0; i < 5000; i++) h.tickets.issue();
  const b = h.tab().connect().raw({ type: 'hello', v: PROTOCOL, ticket: bob.ticket }); h.pass(); assert.ok(b.secret, 'Bob\'s own is still good');
  assert.ok(h.tickets.waiting <= 300, `${h.tickets.waiting} kept`);
  // Somebody's latest few are good, so that a second request doesn't spoil the first; the ones before are not.
  const carol = Array.from({ length: 6 }, () => h.tickets.issue('carol').ticket); assert.deepEqual(carol.map((t) => !!h.tickets.redeem(t)), [false, false, true, true, true, true]);
  // Somebody new just now gets in, however many came before.
  const mine = h.tickets.issue().ticket; for (let i = 0; i < 100; i++) h.tickets.issue(); assert.ok(h.tickets.redeem(mine)); assert.equal(h.tickets.redeem(mine), undefined, 'once');
  h.run(60_000); h.tickets.issue(); assert.equal(h.tickets.waiting, 1, 'the old ones are gone');
});
