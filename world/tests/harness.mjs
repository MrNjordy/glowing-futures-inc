// Builds the world to a temporary folder and gives the tests simple pretend browsers.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { route } from './route.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
// A test that starts other processes shares its build with them.
export const out = process.env.WORLD_BUILD ?? mkdtempSync(join(tmpdir(), 'world-'));
export const require = createRequire(import.meta.url);
if (!process.env.WORLD_BUILD) {
  process.on('exit', () => rmSync(out, { recursive: true, force: true }));
  execFileSync(process.execPath, [join(root, 'bunker/node_modules/typescript/bin/tsc'), '-p', join(root, 'world'), '--noEmit', 'false', '--outDir', out], { stdio: 'inherit' });
}

const load = (file) => require(join(out, file));
export const { World } = load('world/core/world.js');
export const clock = load('world/core/clock.js');
export const store = load('world/core/store.js');
export const presence = load('world/core/presence.js');
export const { Simulation } = load('bunker/src/simulation.js');
export const rooms = load('bunker/src/roomData.js');
export const sqlite = () => load('world/server/sqlite.js');

export const UTC = Date.UTC(2026, 11, 22, 7);
export const count = (prefix = 'n') => { let n = 0; return () => prefix + ++n; };
export const LOOK = { hair: 2, skin: 1 };
/** Repeatable chance. */
export const chance = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** A world with its clock: run(n) goes on n ticks, `cut` at a time. */
export class Bench {
  constructor(store, options = {}) {
    this.ids = options.ids ?? count('id');
    this.log = []; this.inputs = [];
    this.options = { ids: this.ids, log: (e) => this.log.push(e), ...options };
    this.store = store;
    this.ticks = 0; this.seen = [];
    this.ahead = 0; // ms the calendar is ahead of the ticks: days go by at once
    this.open();
  }
  open() { this.world = World.open(this.store, this.options); this.first = true; this.pass(0); return this.world; }
  /** One pass, n ticks later. The half millisecond keeps clear of rounding. */
  pass(n) {
    this.ticks += n;
    const ms = (this.ticks * 1000) / 30;
    const out = this.world.pass(this.first ? ms : ms + 0.5, UTC + ms + this.ahead);
    this.first = false;
    this.seen.push(out);
    return out;
  }
  run(n, cut = 3) {
    const all = { private: [], room: [], all: [], events: [], erased: [] };
    for (let left = n; left > 0;) {
      const step = Math.min(left, typeof cut === 'function' ? cut() : cut), got = this.pass(step);
      for (const k in all) all[k].push(...got[k]);
      left -= step;
    }
    return all;
  }
  person(key, permanent = true) { return new Person(this, key, permanent); }
}

let conns = 0;
/** A pretend browser that keeps track of what it was told. */
export class Person {
  constructor(bench, key, permanent) { Object.assign(this, { bench, key, permanent, seq: 0 }); }
  open(type) { this.conn = 'c' + ++conns; this.seq = 0; this.bench.world.send({ type, conn: this.conn, key: this.key, permanent: this.permanent, look: LOOK }); return this; }
  join(ticks = 1) { this.open('join'); return this.after(ticks); }
  resume(ticks = 1) { this.open('resume'); return this.after(ticks); }
  end(type) { this.bench.world.send({ type, conn: this.conn }); return this; }
  after(ticks) { if (ticks) this.hear(this.bench.run(ticks, 1)); return this; }
  hear(out) {
    this.heard = out.private.filter((p) => p.conn === this.conn).map((p) => p.message);
    for (const m of this.heard) {
      if (m.type === 'placed') Object.assign(this, { room: m.room, visit: m.visit, self: m.self, x: m.x, y: m.y });
      if (m.type === 'talk.grant') { this.conv = m.conv; this.turn = 0; }
      if (['talk.resumed', 'talk.reply', 'talk.stalled'].includes(m.type)) this.turn = m.turn;
      if (m.type === 'talk.offer') this.offer = m.offer;
    }
    return this;
  }
  /** Send a message. Left out, a room-bound one gets this visit and a talk a fresh act name. */
  post(message) {
    const m = { seq: ++this.seq, ...message };
    if (m.type === 'talk.say' && !('turn' in m)) m.turn = (this.turn ?? 0) + 1;
    if (['approach', 'talk.request', 'talk.leave', 'bell', 'surface'].includes(m.type) && !('visit' in m)) m.visit = this.visit;
    if ((m.type === 'talk.say' || (m.type === 'talk.request' && m.npc !== 'doris')) && !('act' in m)) m.act = `${this.conn}-${m.seq}`;
    this.bench.world.send({ type: 'message', conn: this.conn, message: m }); return this;
  }
  /** Send one thing, let one tick go by, and return what came back. */
  ask(message) { this.post(message).after(1); return this.heard; }
  step(x, y, moving = true) { this.x = x; this.y = y; return this.post({ type: 'move', visit: this.visit, x, y, facing: 'S', moving }); }
  /** Walk in a straight line at the game's own pace, five updates a second. */
  walk(x, y) { return route(this.room, { x: this.x, y: this.y }, { x, y }).flatMap((c) => this.straight(c.x, c.y)); }
  straight(x, y) {
    const all = [];
    for (;;) {
      const dx = x - this.x, dy = y - this.y, d = Math.hypot(dx, dy), step = Math.min(d, 3.4 / 5);
      if (d < 1e-9) return all;
      this.after(5); all.push(...this.heard); // the time it takes to cover it
      this.step(this.x + (dx * step) / d, this.y + (dy * step) / d, step < d).after(1);
      all.push(...this.heard);
    }
  }
}
/** The conversation someone was told they are back in. */
export const back = (p) => p.heard.find((m) => m.type === 'talk.resumed')?.conv;
/** Staff as a room sees them. */
export const seen = (bench, id) => { for (const r of Object.keys(rooms.ROOMS)) { const a = bench.world.view(r).actors.find((x) => x.id === id); if (a) return { room: r, ...a }; } };
/** Wait until something is true, a tick at a time. */
export function until(bench, test, most = 60000) { for (let i = 0; i < most; i++) { if (test()) return i; bench.pass(1); } throw new Error('It never happened'); }
