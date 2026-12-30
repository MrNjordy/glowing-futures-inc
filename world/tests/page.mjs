// The browser's side of the line (bunker/src/net), without a browser: the same Session and
// Timeline the page uses, against the real gateway, on a clock the test moves.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { Hall } from './lines.mjs';
import { route } from './route.mjs';

const req = createRequire(new URL('../../bunker/package.json', import.meta.url)), { buildSync } = createRequire(req.resolve('vite'))('esbuild');
const src = (f) => fileURLToPath(new URL('../../bunker/src/net/' + f, import.meta.url));
/** `change`: try it with another number in it. */
export function bundle(change = (t) => t) {
  const [out] = buildSync({ stdin: { contents: "export * from './session'; export * from './ticket'; export * from './idle'; export { Queue } from './queue'; export * from './timeline'; export * from '../roomData';", resolveDir: src('.'), loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'neutral' }).outputFiles, m = { exports: {} };
  new Function('module', 'exports', change(out.text))(m, m.exports); return m.exports;
}
export const net = bundle();

/** A hall whose clock moves a frame at a time, with things due in between. */
export class Street extends Hall {
  due = []; order = 0; pages = []; history = []; at60 = 0;
  constructor(store, o) { super(store, o); this.next = this.t + 100; }
  later(f, ms) { this.due.push({ f, at: this.t + ms, n: this.order++ }); }
  /** Until `ms` have gone: 60 frames a second for the pages, a pass every 100 ms for the world. */
  go(ms, each) {
    for (const end = this.t + ms; this.t < end - 1e-6;) {
      this.t = Math.min(end, this.t + 1000 / 60);
      for (;;) { const i = this.due.filter((d) => d.at <= this.t).sort((a, b) => a.at - b.at || a.n - b.n)[0]; if (!i) break; this.due.splice(this.due.indexOf(i), 1); i.f(); }
      if (this.t >= this.next && !this.asleep) { this.gate.pass(); this.next += 100; this.passed?.(); }
      for (const p of this.pages) p.frame();
      each?.();
    }
    return this;
  }
  until(what, ms = 10_000) { for (const end = this.t + ms; !what();) { if (this.t > end) throw new Error('never: ' + what); this.go(1000 / 60); } return this; }
}

let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
/** The same jitter and waits again, for a test that is to be played twice. */
export const reseed = (n) => { seed = n; };
/** A page: the session, the timeline, and a walker like the game's, without walls. */
export class Page {
  delay = 0; jitter = 0; down = false; silent = false; opened = 0; phases = []; placed = []; sent = []; heard = []; fixes = []; walking; facing = 'S'; kept; wires = []; said = []; emoted = []; told = []; hers = []; nows = []; counts = [];
  constructor(street, as, lib = net) {
    Object.assign(this, { street, as, lib }); street.pages.push(this); this.timeline = new lib.Timeline(); this.load();
  }
  load() {
    const { street, lib } = this;
    this.session = new lib.Session({
      open: () => this.open(), now: () => street.t, later: (f, ms) => this.timer(f, ms), random: rnd,
      ticket: async () => { if (this.down) throw new Error('down'); return street.tickets.issue(this.as).ticket; },
      secret: { get: () => this.kept, set: (s) => { this.kept = s; } },
      wait: this.wait ??= { get: () => this.spot, set: (s) => { this.spot = s; } }, away: () => this.away?.() ?? false,
      claim: this.claim ??= `tab-${street.pages.indexOf(this)}-of-its-own-name`, act: () => street.names(), said: (id, line) => this.said.push([id, line]), doris: { said: (line) => this.hers.push(line), changed: () => this.nows.push({ ...this.session.doris.now, held: this.session.doris.held }) }, emoted: (id, emote) => this.emoted.push([id, emote]),
      placed: (p) => { this.placed.push(p); if (p.back) this.news = p.fresh; this.timeline.clear(); if (p.back) this.timeline.snap(); },
      onMap: () => this.onMap ?? true, crowd: () => this.counts.push(this.session.crowd),
      frame: (tick, actors) => { this.timeline.frame(tick, street.t, [...actors].filter((a) => a.id !== this.session.self)); },
      phase: (p) => { this.phases.push([p, street.t]); if (p === 'here') { if (this.news) this.told.push(street.t); this.news = false; } }, // how often he is owed the notice: sign.mjs is whether he sees it
    });
    this.session.start();
  }
  /** The page's own timers: a browser may run them late, all of them at once, in the order they were due. */
  timer(f, ms) { this.street.later(() => (this.busyTill > this.street.t ? this.street.later(f, this.busyTill - this.street.t) : f()), ms); }
  /** The line holds everything up for `ms`, that way or both, and then brings it all at once. */
  stall(ms, way = 'both') { const till = this.street.t + ms; if (way !== 'down') this.upTill = till; if (way !== 'up') this.downTill = till; }
  /** The page itself does nothing for `ms` (it is drawing something big). Then its timers run, and only after them what came meanwhile. */
  block(ms) { this.busyTill = this.street.t + ms; this.street.later(() => this.session.tick(), ms); }
  /** One way: in order, however late. (A wire that is `quiet` carries nothing more, either way. A `deaf` one still takes what the page says, and loses every answer.) */
  way(f, held = () => 0) { let last = 0; return (...a) => { const at = Math.max(last, this.street.t + this.delay + rnd() * this.jitter, held()); last = at; this.street.later(() => f(...a), at - this.street.t); }; }
  open() {
    this.opened++;
    const { street } = this, page = this; let line, ended = false;
    const wire = { onopen: null, onmessage: null, onclose: null, send: null, close: null }, quiet = () => wire.quiet;
    const toPage = this.way((kind, x) => { if (quiet() || (wire.deaf && kind === 'onmessage')) return; if (kind === 'onmessage' && page.wire === wire && !wire.left) page.got = JSON.parse(x.data); wire[kind]?.(x); }, () => Math.max(this.downTill ?? 0, (this.busyTill ?? 0) + 0.01)), toWorld = this.way((f) => { if (!quiet()) f(); }, () => this.upTill ?? 0);
    wire.end = (code) => { if (ended) return; ended = true; toPage('onclose', { code }); };
    wire.cut = () => { toWorld(() => line?.lost()); wire.end(1006); };
    wire.send = (text) => { page.sent.push({ ...JSON.parse(text), t: street.t }); toWorld(() => { if (!ended || wire.left) line?.text(text); }); }; // (what was sent before he closed it still arrives)
    wire.close = () => { ended = wire.left = true; toWorld(() => line?.lost()); };
    this.wires.push(wire); this.wire = wire;
    if (this.down || street.gate.full) { wire.end(1006); return wire; }
    toWorld(() => { line = street.gate.open({ send: (text) => { page.heard.push(text); toPage('onmessage', { data: text }); }, close: (code) => wire.end(code), cut: () => wire.end(1006) }, page.pass); toPage('onopen'); }); // (`pass`: what this browser is signed in with)
    return wire;
  }
  /** What the game does each frame, in the room on screen. */
  frame() {
    const s = this.session; if (this.hidden || this.busyTill > this.street.t) return;
    if (!s.silent) this.timeline.advance(this.street.t);
    if (!this.at && s.phase === 'here' && s.whole) { this.room = s.room; this.at = { ...s.pose }; }
    if (!this.at) { s.tick(); return; }
    const fix = this.busy ? undefined : s.correction(this.room);
    if (fix) { this.fixes.push(fix); this.room = fix.room; this.at = { ...fix.at }; if (!this.keep) this.walking = undefined; }
    let moving = false;
    if (this.walking?.length && !s.frozen) {
      const [to] = this.walking, dx = to.x - this.at.x, dy = to.y - this.at.y, d = Math.hypot(dx, dy), step = (3.4 * (this.pace ?? 1)) / 60; moving = true;
      this.facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'E' : 'W') : dy > 0 ? 'S' : 'N';
      if (d <= step) { this.at = { ...to }; this.walking.shift(); } else this.at = { x: this.at.x + dx * step / d, y: this.at.y + dy * step / d };
    }
    if (moving) this.seat = undefined;
    s.moved(this.room, this.at, this.facing, moving, this.seat); if (s.upright) this.seat = undefined;
    this.trail?.push({ t: this.street.t, ...this.at });
    const l = this.link; if (l && this.lib.pastDoor(this.lib.ROOMS[this.room], l.door, this.at).out > l.gap / 2 + 0.12 && !s.between) {
      s.walked(l.to); this.room = l.to; this.at = { x: this.at.x - l.offset.x, y: this.at.y - l.offset.y }; this.link = undefined; this.walking = [this.lib.atDoor(this.lib.ROOMS[l.to], l.back, -1.8)]; }
  }
  walk(...to) { this.walking = to.flatMap((b, i) => route(this.room, i ? to[i - 1] : this.at, b)); }
  through(to) { const { linksOf, atDoor, ROOMS } = this.lib, l = this.link = linksOf(this.room).find((k) => k.to === to), r = ROOMS[this.room]; this.walk(atDoor(r, l.door, -0.6), atDoor(r, l.door, l.gap / 2 + 0.6)); }
  async travel(to, by) { this.busy = true; try { const p = await this.session.travel(to, by); this.room = p.room; this.at = p.at; this.walking = undefined; return p; } finally { this.busy = false; } }
  get refusals() { return this.heard.filter((t) => t.includes('"refused"')).map((t) => JSON.parse(t)); }
}
