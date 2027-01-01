import type { BunkerScene } from '../BunkerScene';
import { HUNG } from '../homes/goods';
import type { Pen } from '../homes/model';
import { STORE } from '../homes/plan';
import { upright } from '../homes/stands';
import { HH, HW, iso } from '../iso';
import { shared } from '../net/seam';
import { isNoticeOpen } from '../posters';
import { COUNTER, DIAL_UP, ON, ROUND, bell, counterPen, crate, plinth, scales } from '../store/furniture';
import { Idle, type Pic, Quirks, ease, hold, redress, still } from './kit';
import { buzz, ding, gaveUp, no, pops, prints, shades, shuts, sits, springs } from './sounds';
import { CHEAP, cake, card, cheap, dark, drawer, head, pointer, ring, slip, stand, truth } from './things';

// The Company Store (store/room.ts): scales that give up, a bell that brings a ticket, a till that springs open, fish on ice, lamps that run round the
// platform, a letter of the sign that has had enough; a pair of sunglasses, the last snack cake, and a bear who keeps coming back.

const SCALES_SAY = ['You weigh: yes.', 'It went all the way round and lay down.', 'It has seen heavier. It won’t say who.'], BELL_SAYS = ['Nobody came. A ticket did.', 'Now serving: 7. Still.', 'Your number comes up in about a year.'];
const ICE_SAYS = ['One of them winked.', 'Fresh this morning. So it says.', 'It did it again.'], SHADES_SAY = ['Oh. So that’s what they say.', 'You can’t unread it.', 'It’s all in the small print.'];
const CAKE_SAYS = ['The last one. Anywhere, possibly.', 'It expires when we do.', 'Everybody has asked. Everybody has been told no.'], BEAR_SAYS = ['He’s back. He knows the way.', 'You still have your cap. And no bear.', 'Sold again. Returned again.'];
/** What the sunglasses show: on the posters, over the door to the till and on the sign. Nobody says so otherwise. */
const SAYS = [['EAT', 'BEANS.'], ['STAY', 'IN.'], ['SMILE', 'ANYWAY.']] as const, SIGN = ['YOU WERE FINE WITHOUT IT.'] as const, BOARD = ['WE DON’T KNOW', 'WHAT THE FISH', 'ARE FOR.'] as const;

/** Where the small things are, their corners nearest the back of the room; `glasses`: on the counter. The world has a copy of what can't be walked through (world/core/furniture.ts). */
const AT = { bear: { x: 0.28, y: 0.2 }, cake: { x: 8.25, y: 0.2, w: 0.6, z: 30 }, glasses: { x: 1.38, y: COUNTER.y + 0.34 } } as const;
/** How long the sunglasses stay on. */
const ON_FOR = 5.4, FIRST = 41;

export class StoreQuirks extends Quirks {
  /** The counter's own corner on the screen, and how near to us it is where something stands on it. */
  private at: { x: number; y: number }; private z: number;
  private needle!: Pic; private bell!: Pic; private fish!: Pic; private ticket!: Pic; private drawer: Pic[] = []; private out = 0; private caps?: number; private opened = false;
  private lamps: Pic[]; private lit = 0; private turn = 0; private letter: Pic; private truths: Pic[] = []; private stand!: Pic; private cake!: Pic; private bear: Pic[] = []; private fog = 0; private number = FIRST;
  private sign = new Idle(9, [16, 34], () => this.act('sign')); private wink = new Idle(5, [7, 15], () => this.act('wink'));

  /** `counter`: its slices, as it stands. `frames`: where the posters hang. */
  constructor(scene: BunkerScene, private o: { counter: Pic[]; frames: readonly number[] }) {
    super(scene); const pen = counterPen(), p = iso(COUNTER.x, COUNTER.y); this.at = { x: p.x - pen.ox, y: p.y - pen.oy }; this.z = Math.max(...o.counter.map((i) => i.depth));
    this.onCounter(); this.behindIt(); this.tillOf(); this.lamps = this.round(); this.letter = this.onSign(); this.glasses(); this.underGlass(); this.inCorner();
  }

  // ---------- the counter ----------
  /** Something of the counter's, once more by itself, exactly over where it is. */
  private again(name: string, draw: (pen: Pen) => void) { return this.add(this.paint(name, () => { const pen = counterPen(); draw(pen); return pen.c; }), this.at.x, this.at.y, this.z + 0.002).setOrigin(0, 0); }
  /** A place on the counter, in world px. */
  private spot(u: number, v: number, up: number) { const [x, y] = counterPen().P(u, v, up); return { x: this.at.x + x, y: this.at.y + y }; }
  private onCounter() {
    { const [u, v] = ON.scales, shape = this.again('scales', (p) => scales(p, u, v, false)), c = this.spot(u - 0.1, v, DIAL_UP), where = { x: COUNTER.x + u, y: COUNTER.y + v }; this.needle = this.add(this.paint('needle', pointer), c.x, c.y, this.z + 0.003).setOrigin(0.5, 10 / 12);
      this.use('Scales', { shapes: [shape], reach: 0.32, spot: () => ({ x: 2.72, y: 5.56 }), available: () => !this.on.has('weigh'), prompt: () => 'E · Weigh yourself', verb: () => 'Weigh', use: () => { gaveUp(1); this.on.start('weigh', 3.6, [1.3, () => this.say('Scales', SCALES_SAY, where, 136)]); } }); }
    { const [u, v] = ON.bell, where = { x: COUNTER.x + u, y: COUNTER.y + v }; this.bell = this.again('bell', (p) => bell(p, u, v)); const c = this.spot(1.94, 2.28, ON.top); this.ticket = this.add(this.paint(`slip-${FIRST}`, () => slip(FIRST)), c.x, c.y, this.z + 0.006).setOrigin(0.5, 1).setVisible(false);
      this.use('Bell', { shapes: [this.bell], reach: 0.34, spot: () => ({ x: 2.72, y: 6.3 }), available: () => !this.on.has('ring'), prompt: () => 'E · Ring', verb: () => 'Ring', use: () => {
        ding(1); this.on.start('ring', 5.2, [1, () => { prints(1); const n = ++this.number; this.ticket.setTexture(this.paint(`slip-${n}`, () => slip(n))); }], [1.5, () => this.say('Bell', BELL_SAYS, where, 122)]);
      } }); }
  }
  private behindIt() {
    const [u, v] = ON.ice, shape = this.again('ice', crate), c = this.spot(u - 0.19, v + 0.25, 23); for (const w of [false, true]) this.paint(`fish-${w}`, () => head(w)); this.fish = this.add(this.paint('fish-false', () => head(false)), c.x, c.y, this.z + 0.003).setOrigin(0.5, 0.94);
    this.use('Ice box', { shapes: [shape, this.fish], reach: 0.42, spot: () => ({ x: 0.5, y: 3.94 }), available: () => !this.on.has('lean'), prompt: () => 'E · Look a fish in the eye', verb: () => 'Look', use: () => { this.on.start('lean', 2.4, [0.5, () => { this.on.start('wink', 0.42); pops(0.35); }], [0.9, () => this.say('Ice box', ICE_SAYS, { x: COUNTER.x + u, y: COUNTER.y + v }, 64)]); this.mist(9); } });
  }
  private mist(n: number) { const [u, v] = ON.ice, p = this.spot(u + (Math.random() - 0.5) * 0.5, v + (Math.random() - 0.5) * 0.4, 30); this.puff({ at: p, n, what: 'soft', tint: 0xb8e9ff, wide: 17, up: 12, life: 2.6, size: [0.27, 1.55], much: 0.32, over: n > 1 ? 0.5 : 0, depth: this.z + 0.005 }); }
  // ---------- the till: open whenever his account changes in here, until he has closed the window ----------
  private tillOf() {
    const [u, v] = ON.till, p = iso(COUNTER.x + u + 0.44, COUNTER.y + v + 0.04); this.drawer = [1, 2, 3, 4].map((i) => { const pen = drawer(i / 4); return this.add(this.paint(`drawer-${i}`, () => pen.c), p.x - pen.ox, p.y - pen.oy - ON.top, this.z + 0.007).setOrigin(0, 0).setVisible(false); });
    const { homes } = shared!, look = () => { const now = homes.things?.caps, was = this.caps; this.caps = now; if (was !== undefined && now !== undefined && was !== now) this.act('till'); }; homes.hears.add(look); this.scene.life.addEventListener('abort', () => homes.hears.delete(look)); look();
  }
  private till(dt: number) {
    if (isNoticeOpen() && this.on.has('till')) this.on.start('till', 1.9); const to = this.on.has('till') ? 1 : 0, was = this.out; this.out = still() ? to : this.out < to ? Math.min(to, this.out + dt * 9) : Math.max(to, this.out - dt * 5);
    if (!to && was > 0 && !this.out) shuts(0.8); const k = Math.round(this.out * 4); this.drawer.forEach((d, i) => d.setVisible(i + 1 === k));
  }

  // ---------- the platform ----------
  private round() { const rx = ROUND.r * Math.SQRT2 * HW - 9, ry = ROUND.r * Math.SQRT2 * HH - 7, p = iso(ROUND.x, ROUND.y); return [-1, 0, 1, 2, 3].map((n) => this.add(this.paint(`ring-${n}`, () => ring(n, rx, ry)), p.x, p.y - ROUND.z, n < 0 ? -8699 : -8698, n < 0).setBlendMode(n < 0 ? 'NORMAL' : 'ADD').setAlpha(0)); }
  private runs(dt: number) {
    const near = Math.min(...this.all().map((p) => Math.hypot(p.x - ROUND.x, p.y - ROUND.y))) - ROUND.r, to = Math.max(0, Math.min(1, (1.15 - near) / 0.5)); this.lit += (to - this.lit) * Math.min(1, dt * 5); if (this.lit < 0.01) this.lit = 0; this.turn += dt * 7;
    this.lamps.forEach((l, i) => l.setAlpha(this.lit * (!i ? 1 : still() ? 0.6 : Math.max(0, Math.cos(this.turn - (i * Math.PI) / 2)) ** 1.4)));
  }
  // ---------- the sign: one letter of it ----------
  private onSign() { const p = iso(3.1, 0); return this.add(this.onto('dark', 'ne', 262, 66, dark), p.x, p.y - (STORE.wallH - 50), -4945).setName('ne').setVisible(false); }

  // ---------- the sunglasses ----------
  private glasses() {
    const { x, y } = AT.glasses, p = iso(x, y); for (const on of [false, true]) this.paint(`stand-${on}`, () => stand(on)); this.stand = this.add(this.paint('stand-false', () => stand(false)), p.x, p.y - ON.top + 4, this.z + 0.004).setOrigin(0.5, 1).setScale(0.86);
    const hang = (key: string, wall: 'ne' | 'nw', gx: number, gy: number, up: number) => { const q = iso(gx, gy); this.truths.push(this.add(key, q.x, q.y - up, -4930, false).setName(wall).setVisible(false)); };
    this.o.frames.forEach((gx, i) => hang(this.onto(`truth-${i}`, 'ne', 56, 56, truth(SAYS[i % SAYS.length], 19)), 'ne', gx + 0.5, 0.03, HUNG)); hang(this.onto('truth-sign', 'ne', 262, 66, truth(SIGN, 25)), 'ne', 3.1, 0, STORE.wallH - 50); hang(this.onto('truth-board', 'nw', 134, 106, truth(BOARD, 20)), 'nw', 0, 5.5, STORE.wallH - 67);
    this.use('Sunglasses', { shapes: [this.stand], reach: 0.42, spot: () => ({ x: 1.5, y: 3.94 }), available: () => !this.on.has('shades'), prompt: () => 'E · Try them on', verb: () => 'Try on', use: () => this.act('shades') });
    this.scene.life.addEventListener('abort', () => this.see(false));
  }
  /** Everything black and white, and every poster what it means. */
  private see(on: boolean) { const { style } = this.scene.game.canvas; style.transition = on && !still() ? 'filter .3s' : ''; style.filter = on ? 'grayscale(1) contrast(1.15)' : ''; for (const t of this.truths) t.setVisible(on); }

  // ---------- under glass ----------
  private underGlass() {
    const { x, y, w, z } = AT.cake, pen = plinth(w, w, z), p = iso(x, y), base = upright(this.scene, this.paint('plinth', () => pen.c), { x: p.x - pen.ox, y: p.y - pen.oy }, x, y, [w, w]), m = iso(x + w / 2, y + w / 2), f = iso(x + w, y + w), d = base[0].depth; this.scene.solids.push({ x0: x, y0: y, x1: x + w, y1: y + w });
    for (const red of [false, true]) this.paint(`cake-${red}`, () => cake(red)); this.cake = this.add(this.paint('cake-false', () => cake(false)), m.x, m.y - z + 9, d + 0.002).setOrigin(0.5, 52 / 56); const says = this.add(this.paint('saving', () => card('NOT FOR SALE.', 'WE ARE SAVING IT.', 92)), f.x, f.y + 7, d + 0.35).setOrigin(0.5, 1);
    this.use('The last snack cake', { shapes: [...base, this.cake, says], outline: [...base, this.cake], reach: 0.55, spot: () => ({ x: 8.1, y: 1.42 }), available: () => !this.on.has('cake'), prompt: () => 'E · Just one bite', verb: () => 'Ask', use: () => { no(1); this.on.start('cake', 2.2, [0.35, () => this.say('The last snack cake', CAKE_SAYS, { x: x + w / 2, y: y + w / 2 }, 112)]); } });
  }
  // ---------- the bear ----------
  private inCorner() {
    const { x, y } = AT.bear, [open, shut] = [cheap(), cheap(true)], { w, d } = CHEAP, p = iso(x, y); this.paint('bear-shut', () => shut.c); this.bear = upright(this.scene, this.paint('bear', () => open.c), { x: p.x - open.ox, y: p.y - open.oy }, x, y, [w, d]); this.scene.solids.push({ x0: x, y0: y, x1: x + w, y1: y + d });
    const f = iso(x + w, y + d), says = this.add(this.paint('comes-back', () => card('HE KEEPS', 'COMING BACK.', 76)), f.x, f.y + 13, this.bear[0].depth + 0.3).setOrigin(0.5, 1), m = iso(x + w / 2, y + d / 2), cloud = () => this.puff({ at: { x: m.x, y: m.y - 24 }, n: 10, what: 'soft', tint: 0xf0dcb0, wide: 34, up: 16, life: 0.7, size: [0.5, 1.3], much: 0.6, depth: this.bear[0].depth + 0.1 });
    this.use('Teddy bear', { shapes: [...this.bear, says], outline: this.bear, reach: 0.5, spot: this.near({ x: 1.48, y: 0.7 }, { x: 0.7, y: 1.66 }), available: () => !this.on.has('sold'), prompt: () => 'E · Take him home', verb: () => 'Take', use: () => { pops(1); cloud(); this.on.start('sold', 5, [3, () => { cloud(); sits(1); }], [3.3, () => this.say('Teddy bear', BEAR_SAYS, { x: x + w / 2, y: y + d / 2 }, 84)]); } });
  }

  /** What the room does by itself, or after something has happened. False: not now. */
  act(what: string) {
    if (what === 'sign') { if (this.on.has('sign') || this.on.has('shades')) return false; const v = this.heard({ x: 3.1, y: 0.5 }); this.on.start('sign', 3.2, [0.02, () => buzz(v)], [2.6, () => buzz(v * 0.8)]); return true; }
    if (what === 'wink') { if (this.on.has('wink')) return false; this.on.start('wink', 0.32); return true; }
    if (what === 'till') { if (!this.on.has('till')) springs(1); this.on.start('till', 1.9); return true; }
    if (what === 'shades') { shades(1, true); this.see(true); this.on.start('shades', ON_FOR, [0.9, () => this.say('Sunglasses', SHADES_SAY, AT.glasses, 128)], [ON_FOR - 0.05, () => { shades(1, false); this.see(false); }]); return true; }
    return false;
  }

  override update(dt: number, time = 0) {
    super.update(dt); this.sign.update(dt); this.wink.update(dt); this.till(dt); this.runs(dt);
    if ((this.fog -= dt) < 0) { this.fog = 0.5 + Math.random() * 0.5; this.mist(1); }
    this.fish.setTexture(this.paint(`fish-${this.on.has('wink')}`, () => head(true)));
    { const t = this.on.at('weigh'), a = 0.648; this.needle.setRotation(t < 0 ? a : still() ? Math.PI : t < 0.85 ? a + Math.PI * 2 * ease(t / 0.85) : t < 2.9 ? Math.PI + (a - Math.PI) * Math.cos((t - 0.85) * 8) * Math.exp(-(t - 0.85) * 2.8) : Math.PI + (a - Math.PI) * ease((t - 2.9) / 0.6)); }
    { const t = this.on.at('ring'), up = hold(t, 1, 1.45, 4.6, 5.1); this.bell.setY(this.at.y + (t >= 0 && t < 0.35 && !still() ? Math.sin(t * 90) * 0.9 * (1 - t / 0.35) : 0)); this.ticket.setVisible(up > 0.02).setCrop(0, 0, 1e4, Math.ceil(44 * up)).setY(this.spot(1.94, 2.28, ON.top).y + 44 * (1 - up) * 0.999).setAlpha(Math.min(1, (5.15 - t) * 4)); }
    { const t = this.on.at('sign'); this.letter.setVisible(t >= 0 && !this.on.has('shades') && (still() || ![[0.09, 0.16], [0.3, 0.36], [0.62, 0.66], [2.62, 2.7], [2.82, 2.94], [3.02, 9]].some(([a, b]) => t >= a && t < b))); }
    this.stand.setTexture(this.paint(`stand-${this.on.has('shades')}`, () => stand(true))); { const t = this.on.at('cake'); this.cake.setTexture(this.paint(`cake-${t >= 0 && t < 1.6 && (still() || t % 0.4 < 0.24)}`, () => cake(false))); }
    { const t = this.on.at('sold'), gone = t >= 0 && t < 3; redress(this.bear, this.paint(time % 4700 < 140 || (t > 3 && t < 3.5) ? 'bear-shut' : 'bear', () => cheap().c)); for (const b of this.bear) b.setVisible(!gone); }
  }
}
