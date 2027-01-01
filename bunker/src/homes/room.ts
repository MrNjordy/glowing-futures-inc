import type { BunkerScene } from '../BunkerScene';
import { decal, text } from '../decor';
import { rng } from '../draw';
import { iso } from '../iso';
import { shared } from '../net/seam';
import type { RoomContent } from '../rooms';
import { FT, layFloor, raiseWall } from '../works';
import { goTo } from '../world';
import { HATCH, INK, bracket, cageLamp, footOfWalls, hatch, lino, panels, pipe, pipeRun, plate, rivet, rounded, wheel } from './paint';
import { TANK } from './art';
import { type Point, boxOf, inRoom, piece, reach } from './pieces';
import { DOOR, FLOOR, type Residence, before, doorOf, wing } from './plan';
import { Arrange } from './arrange';
import { openFrame } from './frames';
import { openInventory, own } from './inventory';
import { button } from './sheet';
import { Sips, handOf } from './sips';
import { GLOWS, Stand } from './stands';
import { across } from './way';

// Somebody's own room: a broom cupboard, and whatever they have put in it. The walls and the floor are everybody's; the furniture is as
// the world has it (net/household.ts), and changes while one looks, if whoever lives there moves it. The larger one from the Company Store is
// the same room with more of it: the door, the pipes and the corner at the back are where they were.

const WALL_H = 170, WIDE = 0.285;

export class Home implements RoomContent {
  private stands = new Map<number, Stand>();
  private scene!: BunkerScene;
  private way = reach([]);
  private arrange?: Arrange;
  private start?: HTMLButtonElement;
  private sips?: Sips;
  /** How large it is, in tiles. */
  private W: number; private H: number;
  constructor(readonly n: number, private as: Residence = 'single') { ({ w: this.W, h: this.H } = FLOOR[as]); }
  private motion = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private effects = new Map<Stand, ReturnType<typeof localLight>>();
  private clock = 0;
  private drip!: Phaser.GameObjects.Graphics;
  private bulb!: Phaser.GameObjects.Image;
  private dip = 8 + Math.random() * 10;

  *build(scene: BunkerScene): Generator<void, void> {
    this.scene = scene; const { W, H } = this, large = this.as === 'standard';
    const id = scene.room.id, key = (s: string) => `${id}:${s}`, r = rng(77 + this.n);
    layFloor(scene, key('floor'), W, H, (ctx) => { lino(ctx, W, H, r); footOfWalls(ctx, W, H);
      if (large) {
        // A double brass inlay around the extra floor, below the rugs and furniture.
        for (const inset of [12, 20]) {
          ctx.strokeStyle = '#392919'; ctx.lineWidth = 4; ctx.strokeRect(inset, inset, W * 100 - 2 * inset, H * 100 - 2 * inset);
          ctx.strokeStyle = '#d3a960'; ctx.lineWidth = 2; ctx.strokeRect(inset, inset, W * 100 - 2 * inset, H * 100 - 2 * inset);
        }
      }
      // Keep the open edges darker than the centre, even with all the lights on.
      const x = W * 50, y = H * 50;
      const shade = ctx.createRadialGradient(x, y, x * 0.42, x, y, Math.hypot(x, y));
      shade.addColorStop(0, '#171c1400'); shade.addColorStop(0.72, '#15231d35'); shade.addColorStop(1, '#07180f90');
      ctx.fillStyle = shade; ctx.fillRect(0, 0, W * 100, H * 100); });
    yield;
    // The left wall: his door, with what it says on it, two hooks for a coat, a pipe that has to go somewhere.
    raiseWall(scene, key('nw'), 'nw', H, WALL_H, (ctx, w, h) => {
      const x = (H - DOOR.at) * FT, l = x - HATCH.w / 2 - 9;
      panels(ctx, w, h, [l - 2, x + HATCH.w / 2 + 9], rng(31));
      hatch(ctx, x, h); wheel(ctx, x, h - 42); sayings(ctx, x, h - 90, large);
      pipeRun(ctx, [[14, h], [14, 40], [l + 2, 40]]); bracket(ctx, l - 40, 40); bracket(ctx, l + 1, 40);
      ctx.save(); ctx.translate(14, h - 60); ctx.rotate(Math.PI / 2); bracket(ctx, 0, 0); ctx.restore(); pipe(ctx, x + 14, w, 17, [w - 20]);
      cageLamp(ctx, x, 19, true, 0.95); hook(ctx, l - 58, h - 96); hook(ctx, l - 34, h - 96);
    });
    raiseWall(scene, key('ne'), 'ne', W, WALL_H, (ctx, w, h) => {
      panels(ctx, w, h, large ? [64, 190, 318, 446, w - 7] : [64, 190, 318, w - 7], rng(33));
      pipeRun(ctx, [[0, 17], [44, 17], [44, 62], [182, 62]]); bracket(ctx, 22, 17); bracket(ctx, 182, 62, 9); wheelOf(ctx, 84, 62); vent(ctx, 128, 36);
      if (large) {
        const x = w - 105;
        pipe(ctx, 182, x, 22, [226, 354]);
        pipeRun(ctx, [[182, 62], [182, 22], [207, 22]]);
        const light = ctx.createRadialGradient(x, 22, 6, x, 22, 129);
        light.addColorStop(0, '#ffdb82ef'); light.addColorStop(1, '#ff9d2300');
        ctx.fillStyle = light; ctx.fillRect(x - 130, 0, 260, 154);
        cageLamp(ctx, x, 22, true, 1.12);
      }
    });
    yield;
    const lamp = { x: iso(0, DOOR.at).x, y: iso(0, DOOR.at).y - WALL_H + 19 }, f = iso(1.5, 1.8);
    this.bulb = scene.add.image(lamp.x, lamp.y, 'glow').setTint(0xffa638).setBlendMode('ADD').setScale(0.8, 0.6).setAlpha(0.42).setDepth(-4940);
    this.drip = scene.add.graphics().setDepth(-4939);
    scene.flat(this.drip);
    scene.addLamp(lamp, f, 0xffb95e, { radius: 290, intensity: 0.46, pool: 1.15, poolAlpha: 0.05, halo: false, steady: true });
    if (large) {
      const glow = iso(W - 1.5, 0);
      scene.add.image(glow.x, glow.y - WALL_H + 22, 'glow').setTint(0xffad42).setBlendMode('ADD').setScale(0.74, 0.55).setAlpha(0.37).setDepth(-4940);
    }
    for (const [x, y, much] of large ? [[3, 2.6, 0.42], [6, 2.35, 0.49]] : [[3.6, 3.2, 0.48]]) { const m = iso(x, y); scene.addLamp(m, m, 0xffdfb2, { radius: 410, intensity: much, pool: 2.2, poolAlpha: 0.05, halo: false, steady: true }); }
    decal(scene, key('door'), 'nw', HATCH.w / FT, HATCH.h, (ctx, w, h) => { ctx.fillStyle = '#fff'; rounded(ctx, 0, 0, w, h, [25, 25, 4, 4]); ctx.fill(); });
    const door = scene.onWall(key('door'), 'nw', DOOR.at, HATCH.h / 2).setAlpha(0.001).setDepth(-4949);
    scene.interact.add({ name: 'Residential Wing', kind: 'object', shapes: [door], outline: [door], spot: () => before.out, reach: 0.7, prompt: () => 'E · Go out', verb: () => 'Go out', use: () => goTo(wing(doorOf(this.n).stretch), { kind: 'hatch', face: 'SW' }) });
    yield;
    this.arrange = new Arrange(scene, this.stands); this.start = button('hm-open', 'move', 'Arrange', () => this.arrange!.start()); this.start.id = 'arrange-btn'; this.start.hidden = true; scene.hud.append(this.start);
    const draw = () => this.draw(); draw();
    const { hears, pours } = shared!.homes, sips = this.sips = new Sips(scene, (who) => handOf(scene.crew.figureOf?.(scene, who))), pour = (who: string, from: number) => { const s = this.stands.get(from); if (s) sips.pour(who, s.item); };
    hears.add(draw); pours.add(pour); scene.life.addEventListener('abort', () => { hears.delete(draw); pours.delete(pour); own.arrange = undefined; });
  }

  /** The furniture, as the world has it now. */
  private draw() {
    const { homes } = shared!, { scene, stands } = this; if (homes.view?.n !== this.n) return; // (not here, or not said yet)
    const now = homes.view.pieces, place = (p: { what: string; x: number; y: number; turn: number }) => `${p.what} ${p.x} ${p.y} ${p.turn}`; let moved = false;
    for (const [id, s] of stands) { const p = now.find((q) => q.id === id); if (!p || place(p) !== place(s.item)) { this.effects.get(s)?.destroy(); this.effects.delete(s); s.clear(); stands.delete(id); moved = true; } }
    for (const p of now) {
      const had = stands.get(p.id);
      if (had) had.state(p); else { stands.set(p.id, new Stand(scene, p, { by: (s) => this.by(s), own: () => shared!.homes.mine, tank: (into) => openInventory(into), frame: (id) => openFrame(scene, id), glow: (s) => this.glow(s) })); moved = true; }
    }
    this.start!.hidden = !homes.mine; if (homes.mine) own.arrange = () => this.arrange!.start();
    for (const s of stands.values()) {
      const lit = s.item.what === 'tank' || (s.item.what === 'lamp' && !s.item.off);
      if (lit && !this.effects.has(s)) this.effects.set(s, localLight(scene, s, this.motion, this));
      if (!lit && this.effects.has(s)) { this.effects.get(s)!.destroy(); this.effects.delete(s); }
    }
    if (moved) this.settle();
    this.arrange!.sync();
  }
  private settle() {
    const { scene, stands } = this, solids = [...stands.values()].flatMap((s) => (s.solid ? [s.solid] : []));
    scene.solids.splice(0, scene.solids.length, ...solids); this.way = reach(solids.map((s) => [s.x0, s.y0, s.x1, s.y1] as const), { w: this.W, h: this.H }); this.near.clear();
  }

  /** From where a piece can be used: every spot beside it one can walk to, and of those the nearest to him. */
  private near = new Map<Stand, Point[]>();
  private by(s: Stand) {
    let all = this.near.get(s);
    if (!all) {
      const [x0, y0, x1, y1] = boxOf(s.item), b = s.solid ?? { x0, y0, x1, y1 }, out = 0.31, spots: Point[] = [];
      // On a wall: in front of it, or in front of whatever stands under it.
      if (!s.solid) for (let u = 0; u <= 1; u += 0.25) for (let d = out; d < 1.6; d += 0.25) { const p = piece(s.item.what).wall && s.item.turn ? { x: d, y: y0 + (y1 - y0) * u } : { x: x0 + (x1 - x0) * u, y: d }; if (this.free(p.x, p.y) && this.way.has(p)) { spots.push(p); break; } }
      else for (let u = 0; u <= 1; u += 0.125) { const x = b.x0 + (b.x1 - b.x0) * u, y = b.y0 + (b.y1 - b.y0) * u; spots.push({ x, y: b.y0 - out }, { x, y: b.y1 + out }, { x: b.x0 - out, y }, { x: b.x1 + out, y }); }
      this.near.set(s, all = spots.filter((p) => this.free(p.x, p.y) && this.way.has(p)));
    }
    const me = this.scene.here, far = (p: Point) => Math.hypot(p.x - me.x, p.y - me.y);
    return all.reduce<Point | undefined>((a, p) => (a && far(a) <= far(p) ? a : p), undefined);
  }
  /** How close to a Geiger counter something glows: 1 right beside it, 0 nowhere near. */
  private glow(s: Stand) {
    const mid = (b: readonly number[]) => ({ x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2 }), at = mid(s.box);
    return Math.max(0, ...[...this.stands.values()].map((o) => { if (!o.item.fish || !(GLOWS as readonly string[]).includes(o.item.fish.kind)) return 0; const p = mid(o.box); return 1 - Math.hypot(p.x - at.x, p.y - at.y) / 7; }));
  }
  private free(x: number, y: number) {
    const { W, H } = this;
    return x >= WIDE && y >= WIDE && x <= W - WIDE && y <= H - WIDE && this.scene.solids.every((r) => Math.hypot(x - Math.max(r.x0, Math.min(r.x1, x)), y - Math.max(r.y0, Math.min(r.y1, y))) >= WIDE - 0.004);
  }

  path(from: Point, to: Point, free: (x: number, y: number) => boolean) { return across(this.W, this.H, from, to, free); }

  update(dt: number) {
    for (const s of this.stands.values()) s.update(dt);
    this.arrange?.update(dt); this.sips?.update(dt);
    this.clock += dt;
    for (const fx of this.effects.values()) fx.update(this.clock);
    if (!this.motion || !this.drip) return;
    this.dip -= dt;
    if (this.dip < -0.45) this.dip = 16 + Math.random() * 22;
    this.bulb.setAlpha(this.dip > 0 ? 0.42 : 0.42 - 0.34 * Math.sin(-this.dip * Math.PI / 0.45));
    // Condensation collects on the elbow and runs down to the clamp.
    const t = (this.clock % 21) - 4;
    this.drip.clear();
    if (t >= 0 && t < 4) {
      const p = iso(0, this.H - 14 / FT), y = p.y - WALL_H + 51 + 55 * (t / 4) ** 2;
      const a = Math.min(1, t, 4 - t);
      this.drip.fillStyle(0x57a99e, a * 0.7).fillEllipse(p.x, y, 4, 6);
      this.drip.fillStyle(0xfffdda, a).fillCircle(p.x - 0.6, y - 1, 1.2);
    }
  }
  get size() { return FLOOR[this.as]; }
  view(dt: number, at: Point) { return this.arrange?.camera(dt, at) ?? false; }
}

/** Attached to the stand, so a swap or a turn also moves the reflection. */
function localLight(scene: BunkerScene, stand: Stand, motion: boolean, room: { size: { w: number; h: number } }) {
  const item = stand.item, tank = item.what === 'tank';
  const centre = inRoom(item, [tank ? 0.5 : 0.25, 0.25]);
  // Keep most of the light on the lino when a piece is against the wall.
  const inset = (v: number, end: number) => Math.max(0.85, Math.min(end - 0.85, v));
  const foot = iso(inset(centre.x, room.size.w), inset(centre.y, room.size.h));
  const pool = scene.add.image(foot.x, foot.y, 'glow').setBlendMode('ADD').setDepth(-8980)
    .setTint(tank ? 0x23f6e8 : 0xff9826).setScale(tank ? 0.78 : 1.09, tank ? 0.44 : 0.74);
  scene.flat(pool);
  const air = scene.add.graphics().setDepth(stand.top + 0.003);
  scene.flat(air);
  const edge = inRoom(item, [0.19, item.turn < 2 ? TANK.water[4] : TANK.water[1]]);
  const p = tank ? iso(edge.x, edge.y) : iso(centre.x, centre.y);
  pool.setAlpha(tank ? 0.32 : 0.28);
  const phase = item.id * 2.17;
  return {
    destroy() { pool.destroy(); air.destroy(); },
    update(time: number) {
      const visible = stand.shapes[0].visible;
      pool.setVisible(visible); air.setVisible(visible);
      if (!visible) return;
      const t = motion ? time + phase : phase;
      pool.setAlpha(tank ? 0.32 + 0.035 * Math.sin(t * 1.7) : 0.28);
      if (!motion) return;
      air.clear();
      if (tank) {
        for (let i = 0; i < 4; i++) {
          const k = ((t + i * 0.56) % 5) / 3;
          if (k >= 1) continue;
          const x = p.x + 2 * Math.sin(k * 8 + i), y = p.y - TANK.water[2] - 8 - k * 30;
          const a = Math.sin(k * Math.PI);
          air.lineStyle(1, 0xadfff5, a).strokeCircle(x, y, 1.4 + k);
          air.fillStyle(0xffffff, a).fillCircle(x - 0.6, y - 0.6, 0.8);
        }
      } else {
        for (let i = 0; i < 9; i++) {
          const k = (t * (0.09 + 0.007 * i) + i * 0.61) % 1;
          const x = p.x + 27 * Math.sin(i * 3.7 + k * 2);
          air.fillStyle(0xffebaf, Math.sin(k * Math.PI) * 0.8).fillCircle(x, p.y - 14 - k * 69, 0.9 + i % 3 * 0.3);
        }
      }
    },
  };
}

/** What it says on everybody's door, on the inside. */
function sayings(ctx: CanvasRenderingContext2D, x: number, y: number, large: boolean) {
  plate(ctx, x, y, 82, 50);
  if (large) {
    text(ctx, 'STANDARD', x, y - 16, 8, INK); text(ctx, 'RESIDENCE.', x, y - 6, 8, INK);
    text(ctx, 'Formerly two broom', x, y + 3, 5.4, INK); text(ctx, 'cupboards. The wall', x, y + 10, 5.4, INK); text(ctx, 'has been rehoused.', x, y + 17, 5.4, INK); return;
  }
  text(ctx, 'STANDARD SINGLE', x, y - 16, 8, INK); text(ctx, 'RESIDENCE.', x, y - 6, 8, INK);
  text(ctx, 'Formerly a broom', x, y + 3, 5.4, INK);
  text(ctx, 'cupboard. The brooms', x, y + 10, 5.4, INK);
  text(ctx, 'have been rehoused.', x, y + 17, 5.4, INK);
}
function hook(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = 'rgba(60,30,4,.35)'; rounded(ctx, x - 5, y - 9, 13, 21, 3); ctx.fill(); ctx.fillStyle = '#6b4a1c'; rounded(ctx, x - 6, y - 11, 12, 20, 3); ctx.fill(); ctx.fillStyle = '#b88a3c'; rounded(ctx, x - 4.6, y - 9.6, 9, 17, 2); ctx.fill();
  rivet(ctx, x, y - 7, 1.6);
  for (const [col, w] of [['#4a300e', 5], ['#d9b063', 2.8]] as const) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x, y + 6); ctx.quadraticCurveTo(x, y + 13, x + 7, y + 10); ctx.lineTo(x + 8, y + 5); ctx.stroke(); }
}
/** A valve's red wheel, on its pipe. */
function wheelOf(ctx: CanvasRenderingContext2D, x: number, y: number) {
  // Socket and packing nut behind the shutoff wheel.
  ctx.fillStyle = '#50291b'; ctx.fillRect(x - 10, y - 7, 20, 14);
  ctx.fillStyle = '#d59856'; ctx.fillRect(x - 9, y - 5, 18, 3);
  for (const a of [-14, 14]) bracket(ctx, x + a, y, 8);
  ctx.fillStyle = 'rgba(40,10,4,.35)'; ctx.beginPath(); ctx.arc(x + 2, y + 3.4, 13, 0, 7); ctx.fill();
  for (const [col, w] of [['#4c100c', 5.4], ['#b8332a', 3.4], ['#f08a78', 0.9]] as const) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.stroke(); if (w > 1) { ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 10, y + Math.sin(a) * 10); } ctx.lineWidth = w * 0.62; ctx.stroke(); } }
  ctx.fillStyle = '#5a1712'; ctx.beginPath(); ctx.arc(x, y, 3.4, 0, 7); ctx.fill(); ctx.fillStyle = '#e0b46a'; ctx.beginPath(); ctx.arc(x, y, 1.7, 0, 7); ctx.fill();
}
function vent(ctx: CanvasRenderingContext2D, x: number, y: number) {
  const dot = (r: number, col: string) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };
  ctx.save(); ctx.shadowColor = '#331d0f99'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 3;
  dot(22, '#453924'); ctx.restore();
  dot(20.5, '#d1ba87'); dot(18.8, '#8e7853'); dot(16.4, '#463a26'); dot(15, '#14170f');
  ctx.beginPath(); ctx.arc(x, y, 20, Math.PI, Math.PI * 1.82);
  ctx.strokeStyle = '#fff0c2'; ctx.lineWidth = 2; ctx.stroke();
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, 15, 0, 7); ctx.clip(); for (let i = -13; i < 15; i += 5) { ctx.fillStyle = '#8f8365'; ctx.fillRect(x - 16, y + i, 32, 2.6); ctx.fillStyle = '#c8bb95'; ctx.fillRect(x - 16, y + i, 32, 0.8); } ctx.restore();
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2; rivet(ctx, x + Math.cos(a) * 18, y + Math.sin(a) * 18, 1.5, '#786744'); }
}
