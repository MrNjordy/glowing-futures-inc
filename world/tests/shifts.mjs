// A world in a real file, with Doris's own rules and staff news she has heard, for the tests about erasing and about Bob.
import assert from 'node:assert/strict';
import { copyFileSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Bench, load, sqlite, store as core, until } from './harness-more.mjs';
import { Hall, Tab } from './lines.mjs';
import { DAY } from './remembers.mjs';
import { fused, Fuse } from './storages.mjs';

export { DAY };
export const { rules } = load('world/character/doris.js'), { LINES } = load('world/character/words.js');
export const { Erased } = load('world/server/erased.js'), { erase } = load('world/server/node.js');
/** Pretend private lines, one for each name. */
export const OWN = Object.fromEntries(LINES.map((id) => [id, `Private ${id}.`]));

/** Rows of a world some way in, with news of the staff. Made once. */
let lived;
function past() {
  if (!lived) {
    const s = new core.MemoryStore(), b = new Bench(s, { ids: ((n) => () => 'local-w' + ++n)(0) });
    until(b, () => JSON.parse(s.load().world.data).memory.heard.some(([, r]) => r.kind === 'gossip') && b.pass(1) && true, 200_000);
    b.world.close(); lived = [s.load(), s.events()];
  }
  return structuredClone(lived);
}

export class Shop {
  dir = mkdtempSync(join(tmpdir(), 'world-shift-')); path = join(this.dir, 'world.sqlite'); list = new Erased(join(this.dir, 'erased.sqlite')); log = [];
  /** `guarded`: false leaves out the list, to see that the tests need it. */
  constructor({ own = OWN, change = (r) => r, guarded = true, ask } = {}) {
    Object.assign(this, { own, change, guarded, ask }); this.round = 0;
    const [{ world, people }, events] = past(), s = this.open(); let at = 0;
    for (const e of events) s.commit({ after: at, world: { ...world, revision: ++at }, people: [], event: e, receipts: [], erase: [] });
    s.commit({ after: at, world: { ...world, revision: at + 1 }, people, receipts: [], erase: [] }); this.shut();
  }
  open() { const { openFile, SqliteStore } = sqlite(); this.db = openFile(this.path); this.fuse = new Fuse(); return (this.store = new SqliteStore(fused(this.db, this.fuse), this.path, this.guarded ? this.list : undefined)); }
  shut() { this.db.close(); this.db = undefined; }
  /** The server comes up, with names that go by the day alone. */
  start(days = 0) {
    const day = ++this.round; this.ids = ((n) => () => `day${day}-${++n}`)(0); this.open();
    const h = this.h = new Hall(this.store, { world: { ids: () => this.ids(), rules: () => this.change(rules(this.own)), ask: this.ask } });
    h.ahead = days * DAY; h.log = this.log; return h;
  }
  stop() { assert.equal(this.h.gate.stop(), true); this.shut(); }
  /** Dead, without a word. */
  die() { this.shut(); }
  tab(as) {
    const t = new Tab(this.h, as), { hear } = t; t.wire_ = [];
    t.hear = (m) => { t.wire_.push(JSON.stringify(m)); hear.call(t, m); if (m.type === 'talk.offer') t.offer = m.offer; if (m.type === 'talk.grant') { t.conv = m.conv; t.turn = 0; } if (['talk.reply', 'talk.stalled', 'talk.resumed'].includes(m.type)) { t.conv = m.conv; t.turn = m.turn; } };
    return t.in();
  }
  copy(name) { copyFileSync(this.path, join(this.dir, name)); }
  restore(name) { copyFileSync(join(this.dir, name), this.path); }
  files() { return readdirSync(this.dir).sort(); }
  /** Files here in which these letters are to be found, anywhere. */
  holding(text) { return this.files().filter((f) => readFileSync(join(this.dir, f), 'latin1').includes(text)); }
  /** What a file says, and what is on record of one person. */
  look(name = 'world.sqlite') {
    const { openFile, SqliteStore } = sqlite(), db = openFile(join(this.dir, name));
    try {
      const s = new SqliteStore(db), saved = s.load(), receipts = db.prepare('SELECT person, act, what FROM receipts ORDER BY person, act').all().map((r) => ({ ...r })), events = s.events();
      return { ...saved, receipts, events, of: (as) => { const key = 'p:mock-' + as; return { row: saved.people.find((p) => p.key === key)?.data, receipts: receipts.filter((r) => r.person === key), seen: events.filter((e) => e.witnesses.includes(key)).map((e) => e.sequence) }; } };
    } finally { db.close(); }
  }
  drop() { try { this.db?.close(); } catch { /* closed already */ } rmSync(this.dir, { recursive: true, force: true }); }
}

export const of = (t, type) => t.heard.findLast((m) => m.type === type);
export const bare = (t, m) => { t.raw({ seq: ++t.seq, ...m }); return t; };
export const free = (h, t) => { for (let i = 0; ; i++) { const d = h.world.view('lobby').actors.find((x) => x.id === 'doris'); if (d && !d.busy && !d.moving && Math.hypot(d.x - t.x, d.y - t.y) < 2.6) return; assert.ok(i < 6000, 'Doris never came'); h.pass(); } };
export const talk = (t) => { t.post({ type: 'talk.request', npc: 'doris' }); t.hall.pass(); };
export const end = (t) => { bare(t, { type: 'talk.end', conv: t.conv }); t.hall.run(300); };
export const say = (t, text, more) => { bare(t, { type: 'talk.say', conv: t.conv, turn: (t.turn ?? 0) + 1, text, act: `${t.as}-${t.hall.t}-${t.seq}`, ...more }); t.hall.run(300); return of(t, 'talk.reply')?.line; };
/** Into the Lobby and in front of her, with her time. */
export const begin = (shop, as) => { const t = shop.tab(as); t.walk(5, 9); free(shop.h, t); talk(t); assert.ok(t.conv, 'her time'); return t; };
