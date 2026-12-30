// Pretend connections for the gateway, with their own clock, and a browser's side of the frames.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { count, load, LOOK, rooms, UTC, World } from './harness-more.mjs';
import { route } from './route.mjs';

export const { Gateway, LIMITS } = load('world/server/gateway.js');
export const { MockTickets } = load('world/server/tickets.js');
export const { read, write } = load('world/server/wire.js');
export const { PROTOCOL, CLOSED } = load('world/protocol.js');

/** What a browser would make of the frames it gets, strictly: anything out of order fails. */
export class Picture {
  heard = []; actors = new Map(); looks = new Map();
  hear(m) {
    if (m.type === 'ping') return; // (whoever carries the line answers it)
    this.heard.push(m);
    if (m.type === 'session') this.secret = m.resume;
    if (m.type === 'taken') this.challenge = m.challenge;
    if (m.type === 'waiting') this.wait = m.wait;
    if (m.type === 'queue') this.place = m.place;
    if (m.type === 'placed') { Object.assign(this, { room: m.room, visit: m.visit, self: m.self, x: m.x, y: m.y, rev: 0, fresh: true }); this.actors.clear(); this.looks.clear(); }
    if (m.visit !== undefined && m.type !== 'placed') assert.equal(m.visit, this.visit, `${m.type} from another stay`);
    if (m.type === 'snapshot') { assert.equal(m.rev > this.rev, true); this.actors = new Map(); this.looks.clear(); for (const a of m.actors) this.see(a, true); this.frame(m); this.fresh = false; }
    if (m.type === 'delta') {
      assert.equal(this.fresh, false, 'a delta before any snapshot'); assert.equal(m.base, this.rev); assert.equal(m.rev, m.base + 1);
      for (const a of m.changed) this.see(a, !this.actors.has(a.id)); for (const id of m.gone) { assert.ok(this.actors.delete(id)); this.looks.delete(id); }
      this.frame(m);
    }
    if (m.type === 'line') this.lines = [...(this.lines ?? []), m.line];
  }
  frame(m) { Object.assign(this, { rev: m.rev, tick: m.tick, ack: m.ack, moved: m.moved, pose: m.pose }); }
  see(a, first) {
    if (a.kind === 'human') { assert.equal('look' in a, first, 'a look comes once'); if (first) { assert.equal(Object.keys(a.look).length, 21); this.looks.set(a.id, a.look); } }
    this.actors.set(a.id, a.kind === 'human' ? { ...a, look: this.looks.get(a.id) } : a);
  }
  get last() { return this.heard.at(-1); }
  types(from = 0) { return this.heard.slice(from).map((m) => m.type).filter((t) => !['snapshot', 'delta', 'line', 'emote', 'clock', 'crowd'].includes(t)); }
  answer(seq) { return this.heard.findLast((m) => m.seq === seq && m.type !== 'snapshot'); }
}

export class Hall {
  constructor(store, o = {}) { this.store = store; this.t = 0; this.ahead = 0; this.log = []; this.names = count('id'); let n = 0;
    this.secrets = { make: () => 'secret-' + String(++n).padStart(20, '0'), hash: (s) => createHash('sha256').update(s).digest('hex') }; this.o = o; this.start(); }
  start() {
    this.world = World.open(this.store, { ids: this.names, log: (e) => this.log.push(e), ...this.o.world });
    this.tickets = new MockTickets(this.secrets, () => this.t);
    this.gate = new Gateway(this.world, { tickets: this.tickets, secrets: this.secrets, now: () => this.t, utc: () => UTC + this.t + this.ahead, log: (e) => this.log.push(e) }); this.pass(0);
  }
  pass(ms = 100) { this.t += ms; this.gate.pass(); return this; }
  /** Time goes by, everyone's pings answered. */
  run(ms) { for (const end = this.t + ms; this.t < end;) this.pass(Math.min(100, end - this.t)); return this; }
  tab(as) { return new Tab(this, as); }
}
/** One tab: a connection, its picture, and what it would send. */
export class Tab extends Picture {
  /** `answers`: whether it says it's there. `late`: what it was asked and hasn't answered. `bytes`: all it was sent. */
  pings = 0; answers = true; late = []; bytes = 0; seq = 0;
  constructor(hall, as) { super(); this.hall = hall; this.as = as; }
  connect() {
    this.closed = undefined; this.seq = 0; this.late = []; this.bytes = 0; const mine = this.wire = {};
    const tab = this, live = () => tab.wire === mine;
    this.line = this.hall.gate.open({ send: (t) => { assert.equal(tab.closed, undefined, 'sent after closing'); if (!live()) return; tab.bytes += t.length; const m = JSON.parse(t); if (m.type !== 'ping') return tab.hear(m); tab.pings++; tab.late.push(m.n); if (tab.answers) tab.pong(); },
      close: (code) => { if (live()) tab.closed = code; }, cut: () => { if (live()) tab.closed = 'cut'; } });
    return this;
  }
  /** What it was asked, answered now. */
  pong() { for (const n of this.late.splice(0)) this.line.text(JSON.stringify({ type: 'pong', n })); return this; }
  raw(m) { this.line.text(typeof m === 'string' ? m : JSON.stringify(m)); return this; }
  hello(more) { return this.connect().raw({ type: 'hello', v: PROTOCOL, ticket: this.hall.tickets.issue(this.as).ticket, ...more }); }
  resume(secret = this.secret) { return this.connect().raw({ type: 'hello', v: PROTOCOL, resume: secret }); }
  /** In line for a place, or back in it; `take`: into the bunker on the place held for them. */
  queue(how = 'full') { return this.hello({ queue: how }); }
  again(more, wait = this.wait) { return this.connect().raw({ type: 'hello', v: PROTOCOL, wait, ...more }); }
  takeover(challenge = this.challenge) { return this.raw({ type: 'takeover', challenge }); }
  in() { this.hello(); this.hall.pass(); assert.equal(this.visit !== undefined, true); return this; }
  post(m) { return this.raw({ seq: ++this.seq, visit: this.visit, ...m }); }
  ask(m) { this.post(m); this.hall.pass(); return this.answer(this.seq); }
  move(x, y, moving = false) { this.x = x; this.y = y; return this.post({ type: 'move', x, y, facing: 'S', moving }); }
  walk(x, y) { for (const c of route(this.room, { x: this.x, y: this.y }, { x, y })) this.straight(c.x, c.y); return this; }
  straight(x, y) { for (;;) { const dx = x - this.x, dy = y - this.y, d = Math.hypot(dx, dy); if (d < 1e-9) return this; const s = Math.min(d, 0.65); this.move(this.x + dx * s / d, this.y + dy * s / d, s < d); this.hall.run(200); assert.notEqual(this.answer(this.seq)?.type, 'refused'); } }
  drop() { this.line.lost(); this.wire = undefined; return this; }
  /** The picture is exactly what the world shows. */
  matches() {
    if (this.tick !== this.hall.world.tick) this.hall.pass(); // frames go out every other pass
    const round = (n) => Math.round(n * 1000) / 1000 + 0, f = this.hall.world.frame(this.room);
    assert.equal(this.tick, f.tick); assert.deepEqual([...this.actors.values()].sort((a, b) => a.id < b.id ? -1 : 1), f.actors.map((a) => ({ ...a, x: round(a.x), y: round(a.y) })).sort((a, b) => a.id < b.id ? -1 : 1));
  }
}
export { LOOK, rooms };
