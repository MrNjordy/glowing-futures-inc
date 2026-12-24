// The page's side of a full bunker and of nobody being there (bunker/src/net/queue.ts, idle.ts), without a
// browser: the real files on pretend lines to the real gateway. Real pages: private-pages.test.mjs.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { store } from './harness-more.mjs';
import { net, Page, Street } from './page.mjs';

const breathe = () => new Promise((ok) => setImmediate(ok)), MIN = 60_000;
const go = async (s, ms) => { for (let left = ms; left > 0; left -= 50) { await breathe(); s.go(Math.min(50, left)); } await breathe(); };
const last = (p) => p.phases.at(-1)?.[0];
/** Somebody in his own bunker. It uses the Page's lines and nothing else of it. */
class Own {
  changes = []; went = 0;
  constructor(s, as) { this.s = s; this.p = Object.assign(Object.create(Page.prototype), { street: s, as, delay: 0, jitter: 0, wires: [], heard: [], sent: [], opened: 0 }); this.load(); }
  load() {
    const { p, s } = this;
    this.q = new net.Queue({ open: () => p.open(), ticket: async () => { if (p.down) throw new Error('down'); return s.tickets.issue(p.as).ticket; }, claim: this.claim ??= 'own-bunker-of-' + s.names(), now: () => s.t, later: (f, ms) => s.later(f, ms), random: () => 0.5,
      wait: { get: () => this.spot, set: (x) => { this.spot = x; } }, changed: (n) => this.changes.push([n.at, n.place ?? n.why, s.t]), go: () => { this.went++; } });
    if (!this.ticking) { this.ticking = true; const tick = () => { this.q.tick(); s.later(tick, 500); }; tick(); } return this;
  }
  get now() { return this.q.now; }
}
const full = async (n = 16) => { const s = new Street(new store.MemoryStore()), all = Array.from({ length: n }, () => new Page(s)); await go(s, 1500); assert.ok(all.every((p) => last(p) === 'here')); return { s, all }; };
const leaves = (p) => { p.session.leave(); };

describe('in his own bunker, waiting', { concurrency: 4 }, () => {
  test('a number, an offer when it is his turn, and nothing happens without a click', async () => {
    const { s, all } = await full(), a = new Own(s), b = new Own(s); a.q.start(); await go(s, 300); b.q.start(); await go(s, 300); assert.deepEqual([a.now.place, b.now.place], [1, 2]);
    leaves(all[0]); await go(s, 500); assert.equal(a.now.at, 'offer'); assert.equal(b.now.place, 1); await go(s, 30_000); assert.equal(a.went, 0);
    a.q.join(); await go(s, 300); assert.equal(a.went, 1); assert.ok(a.spot);
  });

  test('from the click to the bunker: the page starts again there, on the place held for him', async () => {
    const { s, all } = await full(), a = new Own(s); a.q.start(); leaves(all[0]); await go(s, 500); a.q.join(); await go(s, 5000);
    const again = new Page(s, undefined, { ...net, Session: class { start() {} tick() {} moved() {} } }); again.lib = net; again.spot = a.spot; again.load(); await go(s, 1500); assert.equal(last(again), 'here'); assert.equal(again.spot, undefined);
  });

  test('an offer let go: he is told, and asked nothing more until he clicks', async () => {
    const { s, all } = await full(), a = new Own(s), b = new Own(s); a.q.start(); await go(s, 200); b.q.start(); leaves(all[0]); await go(s, 61_000); assert.deepEqual([a.now.at, a.now.why], ['home', 'missed']); assert.equal(b.now.at, 'offer'); const n = a.p.opened; await go(s, 5 * MIN); assert.equal(a.p.opened, n);
  });

  test('"Join the others": straight in with a place free, else a number', async () => {
    const { s } = await full(3), a = new Own(s); assert.equal(a.p.opened, 0, 'the server is asked for nothing before'); a.q.join(); await go(s, 500); assert.equal(a.went, 1);
    const g = await full(), b = new Own(g.s); b.q.join(); await go(g.s, 500); assert.equal(b.now.place, 1); leaves(g.all[0]); await go(g.s, 500); assert.equal(b.now.at, 'offer'); await go(g.s, 3000); assert.equal(b.went, 0, 'that click was for then');
  });

  test('leaving the line, and "not now"', async () => { for (const offered of [false, true]) { const { s, all } = await full(), a = new Own(s), b = new Own(s); a.q.start(); await go(s, 200); b.q.start(); await go(s, 200); if (offered) { leaves(all[0]); await go(s, 300); } a.q.quit(); await go(s, 300); assert.equal(a.now.at, 'home'); assert.equal(a.spot, undefined); if (offered) assert.equal(b.now.at, 'offer'); else assert.equal(b.now.place, 1); } });

  test('the line is lost for a while: the same number; told only if it lasts', async () => {
    const { s } = await full(), a = new Own(s), b = new Own(s); a.q.start(); await go(s, 200); b.q.start(); await go(s, 200); a.p.wire.cut(); await go(s, 3000); assert.equal(a.now.place, 1); assert.ok(!a.changes.some(([at]) => at === 'down'));
    a.p.down = true; a.p.wire.cut(); await go(s, 30_000); assert.equal(a.now.at, 'down'); a.p.down = false; await go(s, 35_000); assert.equal(a.now.at, 'queue'); assert.equal(a.now.place, 1); assert.equal(b.now.place, 2);
  });

  test('silent instead of cut, on the way in', async () => { const { s } = await full(), a = new Own(s); const open = a.p.open.bind(a.p); let n = 0; a.p.open = () => { const w = open(); if (!n++) w.quiet = true; return w; }; a.load(); a.q.start(); await go(s, 12_000); assert.equal(a.now.place, 1); });

  test('the server is down and comes back: he is offered a place, and not moved', async () => {
    const { s } = await full(2), a = new Own(s); a.p.down = true; a.q.start(); await go(s, 5 * MIN); assert.equal(a.now.at, 'down'); assert.ok(a.p.opened < 5); a.p.down = false; await go(s, 75_000); assert.ok(a.changes.some(([at]) => at === 'offer')); assert.equal(a.went, 0);
  });

  test('the server starts again while he waits: a new number, by itself', async () => { const { s } = await full(), a = new Own(s); a.q.start(); await go(s, 300); const old = a.spot; s.gate.stop(); s.start(); s.next = s.t + 100; await go(s, 8000); assert.notEqual(a.spot, old); assert.ok(['queue', 'offer'].includes(a.now.at)); });

  test('something waits in his wallet: no offer, the front of the line kept, and the offer after', async () => {
    const { s, all } = await full(), a = new Own(s), b = new Own(s); a.q.start(); await go(s, 200); b.q.start(); await go(s, 200); a.q.hold(true); leaves(all[0]); await go(s, 500); assert.equal(a.now.place, 1); assert.equal(b.now.at, 'offer');
    a.p.wire.cut(); await go(s, 3000); leaves(all[1]); await go(s, 500); assert.equal(a.now.place, 1, 'said again on a new line'); a.q.hold(false); await go(s, 500); assert.equal(a.now.at, 'offer');
    // Nothing the server heard says why.
    assert.ok(a.p.sent.every((m) => !/wallet|transaction|0x/i.test(JSON.stringify(m))));
  });

  test('another tab of his takes the spot: this one says so and lets it be', async () => { const { s } = await full(), a = new Own(s, 'alice'), b = new Own(s, 'alice'); a.q.start(); await go(s, 300); b.q.start(); await go(s, 300); assert.deepEqual([a.now.at, a.now.why], ['home', 'elsewhere']); assert.equal(b.now.place, 1); const n = a.p.opened; await go(s, MIN); assert.equal(a.p.opened, n); a.q.join(); await go(s, 300); assert.equal(a.now.place, 1); assert.equal(b.now.why, 'elsewhere'); });
});

describe('nobody there', { concurrency: 4 }, () => {
  const watch = (o = {}) => { const w = { t: 1e12, said: 0, warned: [], outs: 0, up: true }; w.idle = new net.Idle({ now: () => w.t, say: () => { if (w.up) w.said++; return w.up; }, warn: (l) => w.warned.push(l), out: () => { w.outs++; }, ...o }); w.go = (ms, step = 1000) => { for (const end = w.t + ms; w.t < end;) { w.t = Math.min(end, w.t + step); w.idle.tick(); } return w; }; return w; };

  test('a warning at fourteen minutes, out at fifteen, once', () => { const w = watch().go(14 * MIN - 1000); assert.deepEqual(w.warned, []); w.go(1000); assert.equal(w.warned.at(-1), MIN); w.go(59_000); assert.equal(w.outs, 0); w.go(1000); assert.equal(w.outs, 1); assert.equal(w.warned.at(-1), undefined); w.idle.touch(); w.go(20 * MIN); assert.equal(w.outs, 1); });
  test('one click in the last minute keeps the place, and the server hears of it at once', () => { const w = watch(); w.idle.touch(); const { said } = w; w.go(15 * MIN - 1000); w.idle.touch(); assert.equal(w.said, said + 1); assert.equal(w.warned.at(-1), undefined); w.go(14 * MIN - 1000); assert.equal(w.outs, 0); assert.equal(w.warned.at(-1), undefined); });
  test('busy with a terminal: said now and then, not with every key', () => { const w = watch(); for (let i = 0; i < 600; i++) { w.idle.touch(); w.go(1000); } assert.ok(w.said >= 19 && w.said <= 21, `${w.said}`); });
  test('a transaction waiting: never, however long, and the full time after it', () => { const w = watch().go(14.5 * MIN); w.idle.busy(true); assert.equal(w.warned.at(-1), undefined); const { said } = w; w.go(3 * 60 * MIN); assert.equal(w.outs, 0); assert.ok(w.said - said >= 300, 'and the server goes on hearing that somebody is there'); w.idle.busy(false); w.go(15 * MIN - 1000); assert.equal(w.outs, 0); w.go(1000); assert.equal(w.outs, 1); });
  test('a hidden tab, looked at once a minute; a computer asleep: up as soon as it wakes', () => { const w = watch().go(15 * MIN, MIN); assert.equal(w.outs, 1); const z = watch(); z.t += 60 * MIN; assert.equal(z.idle.away(), true); z.idle.touch(); z.idle.tick(); assert.equal(z.outs, 1, 'a click that late is too late'); });
  test('the clock put back or the line down: no harm', () => { const w = watch(); w.t -= 60 * MIN; w.go(15 * MIN - 1000); assert.equal(w.outs, 0); w.up = false; w.idle.touch(); w.up = true; const { said } = w; w.idle.touch(); assert.equal(w.said, said + 1); });

  test('gone by himself: his place is somebody else\'s in the same moment, and he doesn\'t come back in', async () => { const { s, all } = await full(), a = new Own(s); a.q.start(); await go(s, 300); const { opened } = all[0]; leaves(all[0]); await go(s, 400); assert.equal(a.now.at, 'offer'); assert.equal(last(all[0]), 'idle'); await go(s, MIN); assert.equal(all[0].opened, opened); });
  test('a page asleep loses its place, and on waking doesn\'t take one', async () => { const { s, all: [a] } = await full(2); a.session.leave = undefined; a.wire.cut(); a.down = true; await go(s, 20_000); a.away = () => true; a.down = false; const { opened } = a; await go(s, 20_000); assert.equal(last(a), 'idle'); assert.ok(a.opened <= opened + 1); assert.equal(a.kept, undefined); });
  test('the server lets go of a page that says nothing, and that page stops', async () => { const { s, all: [a, b] } = await full(2); const t = s.t; while (s.t - t < 16.2 * MIN) { b.session.active(); await go(s, 30_000); } assert.equal(last(a), 'idle'); assert.equal(last(b), 'here'); });
});

describe('his sign-in ends while a line is open', { concurrency: 4 }, () => {
  /** Who each pass is, as the server would know it. A ticket is for whoever the browser is signed in as. */
  const signed = (s, passes) => { s.tickets.still = (who, pass) => !who.permanent || (pass !== undefined && 'mock-' + passes.get(pass) === who.key); return passes; };
  const tickets = (p, passes) => { p.lib = net; const { issue } = p.street.tickets; p.asked = []; return () => { const as = passes.get(p.pass); p.asked.push(as); if (!as) throw new Error('nobody'); return issue.call(p.street.tickets, as).ticket; }; };
  /** A page signed in by `pass`. */
  const inside = async (s, passes, pass) => { const p = new Page(s, passes.get(pass), { ...net, Session: class { start() {} tick() {} moved() {} } }); p.lib = net; p.pass = pass; p.load(); const ask = tickets(p, passes); p.session.o.ticket = async () => ask(); await go(s, 1500); assert.equal(last(p), 'here'); return p; };

  test('in the room, only signed in again: a moment without a line, then the same place, asked nothing; also if the browser hears of it after the server', async () => {
    // However it falls between two of the server's looks. The new cookie comes with an answer that may be slower than the line.
    for (let wait = 0; wait < 1000; wait += 125) for (const late of [0, 700]) {
      const s = new Street(new store.MemoryStore()), passes = signed(s, new Map([['one', 'alice']])), p = await inside(s, passes, 'one'), me = p.session.self, { opened } = p, n = p.asked.length; await go(s, 2000 + wait); assert.equal(p.opened, opened, 'nothing before');
      passes.set('two', 'alice'); passes.delete('one'); await go(s, late); p.pass = 'two'; await go(s, 3500); const at = `${wait} ${late}`;
      assert.equal(last(p), 'here', at); assert.equal(p.session.self, me); assert.equal(p.opened, opened + 1, at); assert.equal(p.asked.length, n, 'by his secret, not by a ticket: ' + at); assert.ok(!p.phases.some(([x]) => x === 'taken')); assert.equal(p.session.ended, false); assert.deepEqual(p.told, [], 'no new start');
    }
  });
  test('in the room, signed out: he is somebody only by a new ticket, and there is none', async () => {
    const s = new Street(new store.MemoryStore()), passes = signed(s, new Map([['one', 'alice']])), p = await inside(s, passes, 'one'), n = p.asked.length; passes.delete('one'); await go(s, 4000);
    assert.equal(last(p), 'down'); assert.ok(p.asked.length > n); assert.equal(p.asked.at(-1), undefined); assert.equal(p.kept, undefined, 'the secret is let go of'); assert.equal(p.session.ended, true, 'and the page knows why');
  });
  test('with a question on the screen: it is not left standing there for somebody else', async () => {
    const s = new Street(new store.MemoryStore()), passes = signed(s, new Map([['one', 'alice'], ['other', 'alice']])), there = await inside(s, passes, 'other'), p = new Page(s, 'alice'); p.pass = 'one'; const ask = tickets(p, passes); p.session.o.ticket = async () => ask(); await go(s, 1500); assert.equal(last(p), 'taken');
    passes.delete('one'); await go(s, 4000); assert.equal(last(p), 'down'); assert.equal(p.asked.at(-1), undefined); assert.equal(last(there), 'here', 'the other tab is not touched');
    passes.set('two', 'alice'); p.pass = 'two'; await go(s, 6000); assert.equal(last(p), 'taken', 'signed in again: asked again');
  });
  test('waiting in his own bunker: signed in again, the same number; signed out, nobody', async () => {
    for (const again of [true, false]) {
      const { s } = await full(), passes = signed(s, new Map([['one', 'alice']])), a = new Own(s, 'alice'), b = new Own(s); a.p.pass = 'one'; const ask = tickets(a.p, passes); a.q.o.ticket = async () => ask(); a.q.start(); await go(s, 300); b.q.start(); await go(s, 5000); assert.deepEqual([a.now.place, b.now.place, a.q.ended], [1, 2, false]); const n = a.p.asked.length;
      passes.delete('one'); if (again) { passes.set('two', 'alice'); a.p.pass = 'two'; } await go(s, 6000);
      if (again) { assert.deepEqual([a.now.at, a.now.place, a.q.ended], ['queue', 1, false]); assert.equal(a.p.asked.length, n); } else { assert.equal(a.q.ended, true); assert.equal(a.p.asked.at(-1), undefined); assert.equal(a.spot, undefined); }
      assert.ok(!a.changes.some(([at]) => at === 'offer')); assert.equal(a.went, 0);
    }
  });
});
