// Someone who stands at reception, talks to Bea and to Doris, and tries again after a cut,
// asking for each thing under one act name so it can only count once.
import assert from 'node:assert/strict';
import { Person } from './harness.mjs';

const here = (b, id) => b.world.view('lobby').actors.find((a) => a.id === id);
const near = (a, b, reach) => a && Math.hypot(a.x - b.x, a.y - b.y) < reach;

export class Regular extends Person {
  confirmed = { staff: 0, doris: 0 };
  n = 0; next = 0; text = 'news';
  dropped() { this.here = this.conn = this.waiting = undefined; this.talking = false; }
  act() {
    const { bench: b } = this, t = b.ticks;
    if (!b.world.up) return this.dropped();
    if (!this.conn) { this.open('join'); this.came = t; return; }
    if (!this.here || this.waiting) return;
    if (Math.hypot(this.x - 4.9, this.y - 9.15) > 0.01) {
      if ((t - this.came) % 6) return;
      const dx = 4.9 - this.x, dy = 9.15 - this.y, d = Math.hypot(dx, dy), s = Math.min(d, 0.68);
      this.step(this.x + (dx * s) / d, this.y + (dy * s) / d, s < d); return;
    }
    // Something sent but never confirmed comes first.
    if (!this.todo) { if (t < this.next) return; this.todo = { kind: ++this.n % 2 ? 'doris' : 'staff', act: this.key + '-' + this.n }; }
    const { kind, act } = this.todo;
    if (kind === 'staff') { const bea = here(b, 'bea'); if (near(bea, this, 1.8) && !bea.busy) this.send({ type: 'talk.request', npc: 'bea', act }); }
    else if (this.talking) this.send({ type: 'talk.say', conv: this.conv, text: this.text, act });
    else { const d = here(b, 'doris'); if (near(d, this, 2.9) && !d.busy) this.send({ type: 'talk.request', npc: 'doris' }); }
  }
  send(m) { this.post(m); this.waiting = this.seq; if (m.act) this.todo.sent = true; }
  listen(out) {
    this.hear(out);
    for (const m of this.heard) {
      if (m.type === 'stale') return this.dropped();
      if (m.type === 'placed') this.here = true;
      if (m.type === 'talk.grant') { this.talking = true; this.waiting = undefined; }
      if (m.type === 'refused') { assert.notEqual(m.why, 'too-fast'); this.waiting = undefined; if (m.why === 'repeated') this.settle(); }
      if (m.type === 'answer' || m.type === 'talk.reply') this.settle();
    }
  }
  settle() {
    this.waiting = undefined; this.confirmed[this.todo.kind]++; this.next = this.bench.ticks + 900;
    if (this.todo.kind === 'doris') { this.talking = false; this.post({ type: 'talk.end', conv: this.conv }); }
    this.told?.(this.todo); this.todo = undefined;
  }
  /** One act may have been stored without us hearing of it, if it is still being retried. */
  unsure(kind, total) { return this.todo?.sent && this.todo.kind === kind && total === this.confirmed[kind] + 1 ? 1 : 0; }
}

/** The stored history makes sense: no number twice or skipped, no favour repaid or story told twice. */
export function checkHistory(list, saved) {
  assert.deepEqual(list.map((e) => e.sequence), list.map((_, i) => i + 1));
  assert.equal(new Set(list.map((e) => e.id)).size, list.length);
  assert.deepEqual(saved.events, { count: list.length, first: list.length ? 1 : 0, last: list.length });
  const world = JSON.parse(saved.world.data); assert.equal(world.social.sequence, list.length);
  let owed; const told = new Set();
  for (const e of list) {
    assert.equal(e.id, `${saved.world.id}:${e.sequence}`);
    const { kind, first, second, source } = JSON.parse(e.data);
    if (kind === 'cover') { assert.equal(owed, undefined, 'a second favour before the first is repaid'); owed = { id: e.sequence, actor: first, recipient: second }; }
    if (kind === 'repay') { assert.deepEqual(source, owed); owed = undefined; }
    if (kind === 'gossip') { assert.ok(!told.has(source.id), 'the same story twice'); told.add(source.id); assert.equal(JSON.parse(list[source.id - 1].data).kind, 'cover'); }
  }
  assert.deepEqual(world.social.owed, owed);
}
