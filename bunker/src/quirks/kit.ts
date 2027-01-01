import type Phaser from 'phaser';
import { Aside } from '../aside';
import type { BunkerScene } from '../BunkerScene';
import { decal } from '../decor';
import { put } from '../draw';
import { fineCanvas } from '../fine';
import type { Point } from '../homes/pieces';
import type { Entry, Usable } from '../interact';
import { shared } from '../net/seam';
import type { Ctx } from '../works';

// What the rooms of the shared bunker do for the fun of it: the Workshop, the Company Store, the Residential Wing and everybody's own room,
// a file for each. Everybody sees their own; the world knows nothing of it, and nothing in it gives or takes CAPS. This is what the four share:
// clocks (everything that happens has one, and is set from it, so that it ends where it began), a line said by a thing, and sparks, steam and dust.

export type Pic = Phaser.GameObjects.Image;
/** Whoever asked for little movement gets what happens, without the shaking, the swinging and the flicker. */
export const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const ease = (k: number) => { const q = Math.max(0, Math.min(1, k)); return q * q * (3 - 2 * q); };
/** 0, up to 1 between `a` and `b`, back to 0 between `c` and `d`. */
export const hold = (t: number, a: number, b: number, c: number, d: number) => (t < a ? 0 : ease((t - a) / (b - a)) * (1 - ease((t - c) / (d - c))));

/** Another picture of the same size for something that stands, however many slices it has. */
export function redress(all: readonly Pic[], key: string) {
  for (const i of all) { if (i.texture.key === key) continue; const c = i.isCropped ? (i as unknown as { _crop: { x: number; width: number } })._crop : undefined, x = c?.x, w = c?.width; i.setTexture(key); if (x !== undefined) i.setCrop(x, 0, w!, 1e4); }
}

type Cue = readonly [at: number, then: () => void];
export class Clocks {
  private on = new Map<string, { t: number; last: number; cues: Cue[] }>();
  /** It begins, and is over after `last` seconds. `cues`: what happens on the way. */
  start(what: string, last: number, ...cues: Cue[]) { this.on.set(what, { t: 0, last, cues: [...cues].sort((a, b) => a[0] - b[0]) }); }
  /** Seconds since it began; -1: it isn't happening. */
  at(what: string) { return this.on.get(what)?.t ?? -1; }
  has(what: string) { return this.on.has(what); }
  stop(what: string) { this.on.delete(what); }
  update(dt: number) {
    for (const [k, c] of [...this.on]) { c.t += dt; while (c.cues.length && c.cues[0][0] <= c.t) c.cues.shift()![1](); if (c.t >= c.last && this.on.get(k) === c) this.on.delete(k); }
  }
}

/** One small thing at a time that a room does by itself: `first` seconds after one comes in, then so many apart. */
export class Idle {
  constructor(private wait: number, private apart: readonly [number, number], private act: () => boolean) {}
  update(dt: number) { if ((this.wait -= dt) > 0) return; const [a, b] = this.apart; this.wait = this.act() ? a + Math.random() * (b - a) : 1.5; }
}

type Bit = { img: Pic; t: number; life: number; x: number; y: number; vx: number; vy: number; pull: number; from: number; to: number; much: number };
/** What flies about: from `at` (world px), `n` of them, each way by up to `wide`, up at `up` px a second, pulled down by `pull`. */
export type Puff = { at: Point; n: number; what: 'soft' | 'spark'; tint?: number; life?: number; wide?: number; up?: number; push?: number; pull?: number; size?: readonly [number, number]; much?: number; depth: number; over?: number; glows?: boolean };

export class Quirks {
  readonly on = new Clocks();
  private aside: Aside; private bits: Bit[] = []; private told = new Map<string, number>();
  constructor(protected scene: BunkerScene) {
    this.aside = new Aside(scene);
    for (const what of ['soft', 'spark'] as const) this.paint(what, () => { const r = what === 'soft' ? 24 : 4, { c, ctx } = fineCanvas(r * 2, r * 2), g = ctx.createRadialGradient(r, r, r * 0.05, r, r, r * 0.96); g.addColorStop(0, '#fff'); g.addColorStop(what === 'soft' ? 0.3 : 0.5, what === 'soft' ? 'rgba(255,255,255,.55)' : '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, r * 2, r * 2); return c; });
  }

  /** A picture of this room's own, painted when it is first asked for and gone with the room. */
  protected paint(name: string, draw: () => HTMLCanvasElement) { const key = this.key(name); if (!this.scene.textures.exists(key)) { put(this.scene, key, draw()); this.mine(key); } return key; }
  /** The same, flat on a wall: `w` by `h` px, 70 to a tile. */
  protected onto(name: string, wall: 'ne' | 'nw', w: number, h: number, draw: (ctx: Ctx, w: number, h: number) => void) { const key = this.key(name); if (!this.scene.textures.exists(key)) { decal(this.scene, key, wall, w / 70, h, draw); this.mine(key); } return key; }
  private key(name: string) { return `${this.scene.room.id}:quirk:${name}`; }
  private mine(key: string) { const { scene } = this; scene.life.addEventListener('abort', () => { if (scene.textures.exists(key)) scene.textures.remove(key); }); }
  protected add(key: string, x: number, y: number, depth: number, lit = true) { const i = this.scene.add.image(x, y, key).setDepth(depth); if (lit) i.setPipeline('Light2D'); this.scene.flat(i); return i; }

  /** Something that can be used. `says`: who speaks when it does, so that its tag makes way. */
  protected use(name: string, o: Omit<Usable, 'name' | 'kind'>): Entry { return this.scene.interact.add({ name, kind: 'object', quiet: () => this.aside.speaks(name), ...o }); }
  /** The next of its lines, over a point (tiles), `up` px above the floor. */
  say(who: string, lines: readonly string[], at: Point, up: number) { const n = this.told.get(who) ?? 0; this.told.set(who, n + 1); this.aside.say(who, lines[n % lines.length], at.x, at.y, up); return n; }
  /** The nearest of these places to him. */
  protected near(...all: readonly Point[]) { return () => { const m = this.scene.here, far = (p: Point) => Math.hypot(p.x - m.x, p.y - m.y); return all.reduce((a, p) => (far(p) < far(a) ? p : a)); }; }
  /** How loud something there is for him: 1 beside it. */
  protected heard(at: Point) { const m = this.scene.here; return 1 / (1 + 0.1 * ((m.x - at.x) ** 2 + (m.y - at.y) ** 2)); }
  /** Everybody in the room. */
  protected all(): Point[] { return [this.scene.here, ...shared!.people()]; }

  protected puff(p: Puff) {
    if (still()) return;
    for (let i = 0; i < p.n; i++) {
      let b = this.bits.find((q) => q.t >= q.life); if (!b) { if (this.bits.length >= 90) return; const img = this.scene.add.image(0, 0, this.key('soft')); this.scene.flat(img); b = { img, t: 0, life: 0, x: 0, y: 0, vx: 0, vy: 0, pull: 0, from: 0, to: 0, much: 0 }; this.bits.push(b); }
      const r = Math.random, { wide = 30, up = 30, push = 0, pull = 0, size = [0.3, 0.9], much = 0.5, life = 1.2 } = p;
      Object.assign(b, { t: -r() * (p.over ?? 0), life: life * (0.7 + r() * 0.6), x: p.at.x + (r() - 0.5) * 8, y: p.at.y + (r() - 0.5) * 5, vx: push + (r() - 0.5) * 2 * wide, vy: -up * (0.5 + r()), pull, from: size[0], to: size[1], much });
      b.img.setTexture(this.key(p.what)).setTint(p.tint ?? 0xffffff).setDepth(p.depth).setBlendMode(p.glows ? 'ADD' : 'NORMAL').setVisible(false);
    }
  }
  /** Whether anything still flies about (for the tests). */
  get flying() { return this.bits.filter((b) => b.t < b.life).length; }

  update(dt: number) {
    this.aside.update(dt); this.on.update(dt);
    for (const b of this.bits) {
      if (b.t >= b.life) continue; b.t += dt; const k = b.t / b.life; b.img.setVisible(k > 0 && k < 1); if (k <= 0) continue;
      b.vy += b.pull * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.img.setPosition(b.x, b.y).setScale(b.from + (b.to - b.from) * k).setAlpha(b.much * Math.min(1, k * 8) * (1 - k) ** 0.8);
    }
  }
}
