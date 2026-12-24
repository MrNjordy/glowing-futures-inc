// The bunker full: a line for a place, one offer for each place, and nobody passed. And whoever has been
// away too long: their place is free, whatever their page does. No browser.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { store } from './harness-more.mjs';
import { CLOSED, Hall, LIMITS, PROTOCOL, read } from './lines.mjs';

const MIN = 60_000;
const hall = () => new Hall(new store.MemoryStore());
/** Sixteen in. They say they are there whenever the test lets time go by with `still`. */
const filled = (h, n = LIMITS.places) => Array.from({ length: n }, () => { const t = h.tab().hello(); h.pass(); assert.ok(t.visit, 'in'); return t.raw({ type: 'ready' }); });
const still = (h, all, ms) => { for (let left = ms; left > 0; left -= 30_000) { for (const t of all) if (t.closed === undefined && t.wire) t.raw({ type: 'active' }); h.run(Math.min(30_000, left)); } };
const goes = (h, t) => { t.raw({ type: 'leave' }); h.pass(); h.pass(); };
const offers = (t) => t.heard.filter((m) => m.type === 'offer').length;
const people = (h) => ['lobby', 'west', 'mine'].flatMap((r) => h.world.view(r).actors).filter((a) => a.kind === 'human').length;

describe('the line for a place', { concurrency: 4 }, () => {
  test('full: a number each, in the order they came, and nothing about anybody else', () => {
    const h = hall(); filled(h); const q = [1, 2, 3].map(() => { const t = h.tab().queue(); h.pass(); return t; });
    assert.deepEqual(q.map((t) => t.place), [1, 2, 3]); assert.ok(q.every((t) => t.closed === undefined && !t.visit && t.wait));
    for (const t of q) { assert.deepEqual(t.types(), ['waiting', 'queue']); for (const m of t.heard) assert.ok(Object.keys(m).every((k) => ['type', 'place', 'wait'].includes(k)), JSON.stringify(m)); }
    const n = q[2].heard.length; h.run(5000); assert.equal(q[2].heard.length, n, 'said again only when it changes'); assert.equal(people(h), 16);
  });

  test('a page that knows of no line is told it is full, as before', () => { const h = hall(); filled(h); assert.equal(h.tab().hello().closed, CLOSED.full); });

  test('a place comes free: offered to the first alone, for a minute, and to nobody by itself', () => {
    const h = hall(), all = filled(h), [a, b] = [h.tab().queue(), h.tab().queue()]; h.pass(); goes(h, all[0]);
    assert.deepEqual([offers(a), offers(b)], [1, 0]); assert.equal(a.last.ms, 60_000); assert.equal(b.place, 1); assert.equal(people(h), 15, 'nobody was moved');
    a.raw({ type: 'take' }); assert.equal(a.last.type, 'held'); a.drop(); h.run(2000); a.again({ take: true }); h.pass(); assert.ok(a.visit && a.secret); assert.equal(people(h), 16); assert.equal(offers(b), 0);
  });

  test('two places, two offers; one that is not taken goes to the next, and that person is out', () => {
    const h = hall(), all = filled(h), q = [1, 2, 3].map(() => h.tab().queue()); h.pass(); goes(h, all[0]); goes(h, all[1]); assert.deepEqual(q.map(offers), [1, 1, 0]);
    q[1].again({ take: true }); h.pass(); assert.ok(q[1].visit); still(h, [...all, q[1]], MIN); h.pass();
    assert.equal(q[0].last.type, 'missed'); assert.equal(q[0].closed, CLOSED.missed); assert.equal(offers(q[2]), 1); assert.equal(q[0].again({ take: true }).closed, CLOSED.gone, 'its secret opens nothing now');
  });

  test('taken in time, the page may need a while to come back; it is not kept for ever', () => {
    for (const [away, ok] of [[40_000, true], [50_000, false]]) { const h = hall(), all = filled(h), a = h.tab().queue(); h.pass(); goes(h, all[0]); still(h, all, 59_000); a.raw({ type: 'take' }); a.drop(); still(h, all, away); a.again({ take: true }); h.pass(); assert.equal(!!a.visit, ok, `${away}`); }
  });

  test('not now, or out of the line: at once, and the next moves up', () => {
    const h = hall(), all = filled(h), [a, b, c] = [1, 2, 3].map(() => h.tab().queue()); h.pass(); b.raw({ type: 'quit' }); h.pass(); assert.equal(b.closed, CLOSED.gone); assert.equal(c.place, 2);
    goes(h, all[0]); assert.equal(offers(a), 1); a.raw({ type: 'quit' }); h.pass(); assert.equal(offers(c), 1);
  });

  test('somebody new never passes those who wait, not even in the moment a place is free', () => {
    const h = hall(), all = filled(h), a = h.tab().queue(); h.pass(); goes(h, all[0]); const late = h.tab().queue(); assert.equal(h.tab().hello().closed, CLOSED.full); h.pass(); assert.ok(!late.visit); assert.equal(late.place, 1); assert.equal(offers(a), 1);
    all[1].raw({ type: 'leave' }); h.world.pass(h.t, 0); const quick = h.tab().queue(); h.pass(); h.pass(); assert.ok(!quick.visit); assert.equal(offers(late), 1);
  });

  test('the line is lost: two minutes the same spot, no offer meanwhile, then it is over', () => {
    const h = hall(), all = filled(h), [a, b] = [h.tab().queue(), h.tab().queue()]; h.pass(); a.drop(); h.pass(); assert.equal(b.place, 2);
    goes(h, all[0]); assert.equal(offers(b), 1, 'the next who is there'); a.again(); h.pass(); assert.equal(a.place, 1); goes(h, all[1]); assert.equal(offers(a), 1);
    const c = h.tab().queue(); h.pass(); c.drop(); still(h, all, 2 * MIN + 200); assert.equal(c.again().closed, CLOSED.gone);
  });

  test('a silent line is found out, and an offer runs on while it is gone', () => {
    const h = hall(), all = filled(h), a = h.tab().queue(); h.pass(); a.answers = false; h.run(10_500); assert.equal(a.closed, 'cut'); goes(h, all[0]); assert.equal(offers(a), 0); a.answers = true; a.again(); h.pass(); assert.equal(offers(a), 1);
    h.run(20_000); a.drop(); h.run(5000); a.again(); h.pass(); assert.equal(offers(a), 2); assert.ok(a.last.ms < 36_000 && a.last.ms > 30_000, `${a.last.ms}`);
  });

  test('not just now (something is waiting in their wallet, which is not said): they keep the front, the offer goes on', () => {
    const h = hall(), all = filled(h), [a, b] = [h.tab().queue(), h.tab().queue()]; h.pass(); a.raw({ type: 'hold', on: true }); goes(h, all[0]); assert.deepEqual([offers(a), offers(b)], [0, 1]);
    h.pass(); assert.equal(a.place, 1); a.raw({ type: 'hold', on: false }); h.pass(); assert.equal(offers(a), 0, 'that place is held'); goes(h, all[1]); assert.equal(offers(a), 1);
    a.raw({ type: 'hold', on: true }); h.pass(); assert.equal(a.last.type, 'queue'); assert.equal(a.last.place, 1, 'given up, and first again'); const c = h.tab().queue(); h.pass(); h.pass(); assert.ok(c.visit, 'the next, who came just now, has it');
  });

  test('"Join the others": an offer at once if there is a place, else the end of the line', () => {
    const h = hall(), [one] = filled(h, 3); void one; const a = h.tab().queue('always'); h.pass(); assert.ok(!a.visit); assert.equal(offers(a), 1); a.raw({ type: 'take' }); a.again({ take: true }); h.pass(); assert.ok(a.visit);
    const g = hall(); filled(g); const b = g.tab().queue(), c = g.tab().queue('always'); g.pass(); assert.deepEqual([b.place, c.place], [1, 2]);
  });

  test('with room, `queue` changes nothing: straight in', () => { const h = hall(), a = h.tab().queue(); h.pass(); assert.ok(a.visit); });

  test('the same employee in a second tab has the same spot, and the first is told', () => {
    const h = hall(); filled(h); const a = h.tab('alice').queue(), b = h.tab().queue(); h.pass(); const two = h.tab('alice').queue(); h.pass(); assert.equal(a.last.type, 'replaced'); assert.equal(a.closed, CLOSED.replaced); assert.equal(two.place, 1); assert.equal(b.place, 2); assert.equal(a.again().closed, CLOSED.gone);
  });

  test('somebody with a place is asked about it, not queued', () => {
    const h = hall(), a = h.tab('alice').in(); filled(h, 15); const b = h.tab('alice').queue(); h.pass(); assert.deepEqual(b.types(), ['taken']); void a;
    const c = h.tab('alice').queue('always'); h.pass(); assert.equal(offers(c), 1); c.again({ take: true }); h.pass(); assert.deepEqual(c.types().slice(-1), ['taken']);
  });

  test('coming to take what is not offered: they are in the line, not in the bunker', () => { const h = hall(); filled(h); const a = h.tab().queue(); h.pass(); a.drop(); a.again({ take: true }); h.pass(); assert.ok(!a.visit); assert.equal(a.last.type, 'queue'); });

  test('the line is full too: told so. It takes nobody else\'s connections', () => {
    const h = hall(), all = filled(h), q = Array.from({ length: LIMITS.queue }, () => h.tab().queue()); h.pass(); assert.ok(q.every((t) => t.closed === undefined)); assert.equal(q.at(-1).place, LIMITS.queue); assert.equal(h.tab().queue().closed, CLOSED.full); assert.equal(h.gate.full, false);
    all[3].drop(); all[3].resume(); h.pass(); assert.equal(all[3].closed, undefined, 'coming back is as easy as ever');
  });

  test('only what belongs there is heard from somebody in the line', () => {
    for (const m of [{ type: 'ready' }, { type: 'active' }, { type: 'leave' }, { type: 'move', seq: 1, visit: 1, x: 1, y: 1, facing: 'S', moving: false }, { type: 'takeover', challenge: 'x'.repeat(20) }]) { const h = hall(); filled(h); const a = h.tab().queue(); h.pass(); a.raw(m); assert.equal(a.closed, CLOSED.invalid, m.type); }
    const h = hall(), a = h.tab().in(); for (const type of ['take', 'quit']) { const t = h.tab().in(); t.raw({ type }); assert.equal(t.closed, CLOSED.invalid); } void a;
    for (const m of [{ type: 'hold' }, { type: 'hold', on: 1 }, { type: 'take', why: 'x' }, { type: 'active', wallet: 'x' }, { type: 'hello', v: PROTOCOL, ticket: 'x'.repeat(20), queue: 'now' }]) assert.ok(!read(JSON.stringify(m))?.message, JSON.stringify(m));
  });

  test('a thousand at random: never more than sixteen in and held, every offer to the first who can have it, everybody served in order', () => {
    for (let round = 0; round < 6; round++) {
      let seed = 11 + round; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, h = hall(), inside = new Set(filled(h)), line = [];
      for (let i = 0; i < 400; i++) {
        const r = rnd(); for (const t of inside) t.raw({ type: 'active' });
        if (r < 0.35) line.push(h.tab().queue());
        else if (r < 0.6 && inside.size) { const t = [...inside][Math.floor(rnd() * inside.size)]; inside.delete(t); t.raw({ type: 'leave' }); }
        else if (r < 0.7 && line.length) { const [t] = line.splice(Math.floor(rnd() * line.length), 1); if (t.closed === undefined) t.raw({ type: 'quit' }); }
        h.pass(); h.pass(); if (line.at(-1)?.visit) { assert.equal(line.length, 1, 'straight in only if nobody waits'); inside.add(line.pop().raw({ type: 'ready' })); }
        const free = 16 - people(h), held = line.filter((t) => t.last?.type === 'offer'); assert.ok(held.length <= free, `${held.length} held, ${free} free`); assert.equal(held.length, Math.min(free, line.length)); assert.deepEqual(held, line.slice(0, held.length), 'the first in line');
        line.slice(held.length).forEach((t, n) => assert.equal(t.place, n + 1));
        if (held.length && rnd() < 0.7) { const t = held[Math.floor(rnd() * held.length)]; line.splice(line.indexOf(t), 1); t.raw({ type: 'take' }); t.again({ take: true }); h.pass(); assert.ok(t.visit); t.raw({ type: 'ready' }); inside.add(t); }
        h.run(200);
      }
    }
  });

  test('the server starts again: an old number is worth nothing, and the page asks anew', () => { const h = hall(); filled(h); const a = h.tab().queue(); h.pass(); h.gate.stop(); assert.equal(a.closed, CLOSED.stopping); h.start(); assert.equal(a.again().closed, CLOSED.gone); a.queue('always'); h.pass(); assert.equal(offers(a), 1); });
});

describe('away too long', { concurrency: 4 }, () => {
  test('a page that never says a word more: sixteen minutes, then its place is free, whatever else it sends', () => {
    const h = hall(), all = filled(h), a = h.tab().queue(); h.pass(); const [quiet, ...rest] = all, frames = () => { quiet.move(quiet.x, quiet.y); };
    for (let i = 0; i < 31; i++) { frames(); still(h, rest, 30_000); } assert.equal(quiet.closed, undefined); assert.equal(offers(a), 0); still(h, rest, 31_000); assert.equal(quiet.heard.findLast((m) => m.type === 'idle')?.type, 'idle'); assert.equal(quiet.closed, CLOSED.idle); assert.equal(offers(a), 1, 'at once, not after a lost line\'s grace'); assert.equal(quiet.resume().closed, CLOSED.gone);
  });
  test('still here, now and then: it stays for hours', () => { const h = hall(), a = h.tab().in(); for (let i = 0; i < 12; i++) { h.run(15 * MIN); a.raw({ type: 'active' }); } assert.equal(a.closed, undefined); });
  test('a line lost and found does not start it again', () => { const h = hall(), a = h.tab().in(); a.raw({ type: 'ready' }); for (let i = 0; i < 16; i++) { if (a.closed) break; h.run(MIN - 100); a.drop(); a.resume(); h.pass(); } h.run(2000); assert.equal(a.closed, CLOSED.idle); });
  test('going by oneself: gone from the room and the place free in the same moment', () => { const h = hall(), all = filled(h), a = h.tab().queue(); h.pass(); all[2].raw({ type: 'leave' }); h.pass(); assert.equal(people(h), 15); h.pass(); assert.equal(offers(a), 1); assert.equal(all[2].closed, CLOSED.gone); });
  test('this server stood still: that counts against nobody', () => { const h = hall(), a = h.tab().in(); h.run(10 * MIN); h.pass(20 * MIN); assert.equal(a.closed, undefined); h.run(5 * MIN); assert.equal(a.closed, undefined); });
});
