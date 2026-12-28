// How much may come from one internet address: the counting alone, with a clock in hand. (In use: cloud-door.test.mjs.)
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { load, store } from './harness-more.mjs';
import { CLOSED, Hall, PROTOCOL } from './lines.mjs';
const { Limits, networks, RATES } = load('world/server/limits.js');

test('an address and the block it is in: every way of writing the same one is the same', () => {
  assert.deepEqual(networks('203.0.113.7'), ['203.0.113.7']); assert.deepEqual(networks('::ffff:203.0.113.7'), ['203.0.113.7']);
  const one = ['2001:db8:1:2/64', '2001:db8:1/48']; for (const ip of ['2001:db8:1:2::3', '2001:0DB8:0001:0002:0000:0000:0000:0003', '2001:db8:1:2:ffff:1:2:3', '2001:db8:1:2::%en0']) assert.deepEqual(networks(ip), one, ip);
  assert.deepEqual(networks('::1'), ['0:0:0:0/64', '0:0:0/48']); assert.deepEqual(networks('2001:db8::5'), ['2001:db8:0:0/64', '2001:db8:0/48']); assert.notDeepEqual(networks('2001:db8:1:3::3')[0], one[0]); assert.equal(networks('2001:db8:1:3::3')[1], one[1]);
  for (const odd of ['', 'nonsense', ':::', '1:2:3:4:5:6:7:8:9']) assert.equal(networks(odd).length, 2, odd);
});

test('so many at once and then one at a time; each address for itself, and a block of blocks twice as much', () => {
  let t = 0; const l = new Limits(() => t), a = networks('203.0.113.7'), b = networks('203.0.113.8'), n = (from, what, tries = 500) => { let ok = 0; for (let i = 0; i < tries; i++) if (l.may(typeof from === 'function' ? from(i) : from, what)) ok++; return ok; };
  for (const [what, [burst, each]] of Object.entries(RATES)) { assert.equal(n(a, what), burst, what); assert.equal(n(a, what), 0); t += each - 1; assert.equal(n(a, what), 0); t += 1; assert.equal(n(a, what), 1); assert.equal(n(b, what), burst, 'another is not held up'); t += each * burst * 2; assert.equal(n(a, what), burst, 'never more saved up than that'); }
  t += 1e7; assert.equal(n((i) => networks(`2001:db8:9:${i.toString(16)}::1`), 'line', 5000), RATES.line[0] * 2); assert.equal(l.could(a, 'forged'), true); assert.equal(l.could(a, 'forged'), true);
  // Addresses without end: what is in mind stays small, and whoever comes by all the time isn't forgotten.
  n(a, 'line'); for (let i = 0; i < 60_000; i++) { l.may([`x${i}`], 'line'); if (i % 5000 === 0) assert.equal(l.could(a, 'line'), false, `${i}`); }
});

test('signatures: two at once from one address, and after five that weren\'t his none is looked at for a while', async () => {
  let t = 0, asked = 0; const l = new Limits(() => t), a = ['a'], look = (from, said, wait) => l.check(from, async () => { asked++; await wait; return said; }, (x) => x === 'forged'); let free; const wait = new Promise((ok) => { free = ok; });
  const three = [look(a, 'in', wait), look(a, 'in', wait), look(a, 'in', wait)], other = look(['b'], 'in'); assert.equal(await three[2], undefined); assert.equal(await other, 'in'); free(); assert.deepEqual(await Promise.all(three), ['in', 'in', undefined]); assert.equal(asked, 3);
  await assert.rejects(l.check(a, async () => { throw new Error('away'); }, () => false)); for (let i = 0; i < 50; i++) assert.equal(await look(a, 'in'), 'in', 'as often as he likes'); asked = 0; for (let i = 0; i < 50; i++) await look(a, 'forged'); assert.equal(asked, 5); assert.equal(await look(a, 'in'), undefined); t += 120_000; assert.equal(await look(a, 'in'), 'in');
});

test('places and lines: four employees and eight lines from one address, in the queue or not; where none is known, as ever', () => {
  const h = new Hall(new store.MemoryStore()), { gate } = h, from = ['here'], open = (f, pass) => { if (gate.refuses(f, pass)) return undefined; const w = { heard: [], send(t) { this.heard.push(JSON.parse(t)); }, close(c) { this.closed = c; }, cut() {} }; w.line = gate.open(w, pass, f); return w; };
  const eight = Array.from({ length: 12 }, () => open(from)); assert.equal(eight.filter(Boolean).length, 8); assert.ok(open(['there'])); eight[0].line.lost(); assert.ok(open(from)); assert.equal(open(from), undefined);
  // 32 for whoever isn't signed in, and none are refused where no address is known (on a machine of one's own).
  let n = 9; for (let i = 0; i < 60; i++) if (open(['x' + i])) n++; assert.equal(n, 32); for (let i = 0; i < 60; i++) if (open(undefined)) n++; assert.equal(n, 48); assert.equal(gate.full, true); assert.ok(CLOSED.full);

  // Places: four of them from here, whoever they are; the fifth is told it is full, also if he would wait.
  const k = new Hall(new store.MemoryStore()), come = (f, queue) => { const w = { heard: [], send(t) { this.heard.push(JSON.parse(t)); }, close(c) { this.closed = c; }, cut() {} }; w.line = k.gate.open(w, undefined, f); w.line.text(JSON.stringify({ type: 'hello', v: PROTOCOL, ticket: k.tickets.issue().ticket, ...(queue && { queue }) })); k.pass(); return w; };
  const four = Array.from({ length: 4 }, () => come(['here'])); assert.ok(four.every((w) => w.heard.some((m) => m.type === 'welcome'))); assert.equal(come(['here']).closed, CLOSED.full); assert.equal(come(['here'], 'full').closed, CLOSED.full); assert.ok(come(['there', 'both']).heard.some((m) => m.type === 'welcome'));
  for (let i = 0; i < 11; i++) come(undefined); assert.equal(k.gate.count.people, 16); const wait = Array.from({ length: 6 }, () => come(['third'], 'full')); assert.deepEqual(wait.map((w) => w.closed ?? 'waits'), ['waits', 'waits', 'waits', 'waits', CLOSED.full, CLOSED.full], 'a spot in the queue counts as well');
});
