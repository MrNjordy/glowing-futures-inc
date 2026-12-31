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
import { type Point, inRoom, reach } from './pieces';
import { DOOR, HOME_SIZE, before, doorOf, wing } from './plan';
import { Arrange } from './arrange';
import { openInventory, own } from './inventory';
import { button } from './sheet';
import { Stand } from './stands';

// Somebody's own room: a broom cupboard, and whatever they have put in it. The walls and the floor are everybody's; the furniture is as
// the world has it (net/household.ts), and changes while one looks, if whoever lives there moves it.

const { w: W, h: H } = HOME_SIZE, WALL_H = 170, WIDE = 0.285, STEP = 0.25;

export class Home implements RoomContent {
  private stands = new Map<number, Stand>();
  private scene!: BunkerScene;
  private way = reach([]);
  private arrange?: Arrange;
  private start?: HTMLButtonElement;
  constructor(readonly n: number) {}
  private motion = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private effects = new Map<Stand, ReturnType<typeof localLight>>();
  private clock = 0;
  private drip!: Phaser.GameObjects.Graphics;
  private bulb!: Phaser.GameObjects.Image;
  private dip = 8 + Math.random() * 10;

  *build(scene: BunkerScene): Generator<void, void> {
    this.scene = scene;
    const id = scene.room.id, key = (s: string) => `${id}:${s}`, r = rng(77 + this.n);
    layFloor(scene, key('floor'), W, H, (ctx) => { lino(ctx, W, H, r); footOfWalls(ctx, W, H);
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
      hatch(ctx, x, h); wheel(ctx, x, h - 42); standard(ctx, x, h - 90);
      pipeRun(ctx, [[14, h], [14, 40], [l + 2, 40]]); bracket(ctx, l - 40, 40); bracket(ctx, l + 1, 40);
      ctx.save(); ctx.translate(14, h - 60); ctx.rotate(Math.PI / 2); bracket(ctx, 0, 0); ctx.restore(); pipe(ctx, x + 14, w, 17, [w - 20]);
      cageLamp(ctx, x, 19, true, 0.95); hook(ctx, l - 58, h - 96); hook(ctx, l - 34, h - 96);
    });
    raiseWall(scene, key('ne'), 'ne', W, WALL_H, (ctx, w, h) => {
      panels(ctx, w, h, [64, 190, 318, w - 7], rng(33));
      pipeRun(ctx, [[0, 17], [44, 17], [44, 62], [182, 62]]); bracket(ctx, 22, 17); bracket(ctx, 182, 62, 9); wheelOf(ctx, 84, 62); vent(ctx, 128, 36);
    });
    yield;
    const lamp = { x: iso(0, DOOR.at).x, y: iso(0, DOOR.at).y - WALL_H + 19 }, f = iso(1.5, 1.8);
    this.bulb = scene.add.image(lamp.x, lamp.y, 'glow').setTint(0xffa638).setBlendMode('ADD').setScale(0.8, 0.6).setAlpha(0.42).setDepth(-4940);
    this.drip = scene.add.graphics().setDepth(-4939);
    scene.flat(this.drip);
    scene.addLamp(lamp, f, 0xffb95e, { radius: 290, intensity: 0.46, pool: 1.15, poolAlpha: 0.05, halo: false, steady: true });
    const m = iso(3.6, 3.2); scene.addLamp(m, m, 0xffdfb2, { radius: 410, intensity: 0.48, pool: 2.2, poolAlpha: 0.05, halo: false, steady: true });
    decal(scene, key('door'), 'nw', HATCH.w / FT, HATCH.h, (ctx, w, h) => { ctx.fillStyle = '#fff'; rounded(ctx, 0, 0, w, h, [25, 25, 4, 4]); ctx.fill(); });
    const door = scene.onWall(key('door'), 'nw', DOOR.at, HATCH.h / 2).setAlpha(0.001).setDepth(-4949);
    scene.interact.add({ name: 'Residential Wing', kind: 'object', shapes: [door], outline: [door], spot: () => before.out, reach: 0.7, prompt: () => 'E · Go out', verb: () => 'Go out', use: () => goTo(wing(doorOf(this.n).stretch), { kind: 'hatch', face: 'SW' }) });
    yield;
    this.arrange = new Arrange(scene, this.stands); this.start = button('hm-open', 'move', 'Arrange', () => this.arrange!.start()); this.start.id = 'arrange-btn'; this.start.hidden = true; scene.hud.append(this.start);
    const draw = () => this.draw(); draw();
    const { hears } = shared!.homes; hears.add(draw); scene.life.addEventListener('abort', () => { hears.delete(draw); own.arrange = undefined; });
  }

  /** The furniture, as the world has it now. */
  private draw() {
    const { homes } = shared!, { scene, stands } = this; if (homes.view?.n !== this.n) return; // (not here, or not said yet)
    const now = homes.view.pieces, place = (p: { what: string; x: number; y: number; turn: number }) => `${p.what} ${p.x} ${p.y} ${p.turn}`; let moved = false;
    for (const [id, s] of stands) { const p = now.find((q) => q.id === id); if (!p || place(p) !== place(s.item)) { this.effects.get(s)?.destroy(); this.effects.delete(s); s.clear(); stands.delete(id); moved = true; } }
    for (const p of now) {
      const had = stands.get(p.id);
      if (had) had.state(p); else { stands.set(p.id, new Stand(scene, p, { by: (s) => this.by(s), own: () => shared!.homes.mine, tank: (into) => openInventory(into) })); moved = true; }
    }
    this.start!.hidden = !homes.mine; if (homes.mine) own.arrange = () => this.arrange!.start();
    for (const s of stands.values()) {
      const lit = s.item.what === 'tank' || (s.item.what === 'lamp' && !s.item.off);
      if (lit && !this.effects.has(s)) this.effects.set(s, localLight(scene, s, this.motion));
      if (!lit && this.effects.has(s)) { this.effects.get(s)!.destroy(); this.effects.delete(s); }
    }
    if (moved) this.settle();
    this.arrange!.sync();
  }
  private settle() {
    const { scene, stands } = this, solids = [...stands.values()].flatMap((s) => (s.solid ? [s.solid] : []));
    scene.solids.splice(0, scene.solids.length, ...solids); this.way = reach(solids.map((s) => [s.x0, s.y0, s.x1, s.y1] as const)); this.near.clear();
  }

  /** From where a piece can be used: every spot beside it one can walk to, and of those the nearest to him. */
  private near = new Map<Stand, Point[]>();
  private by(s: Stand) {
    let all = this.near.get(s);
    if (!all) {
      const b = s.solid!, out = 0.31, spots: Point[] = [];
      for (let u = 0; u <= 1; u += 0.125) { const x = b.x0 + (b.x1 - b.x0) * u, y = b.y0 + (b.y1 - b.y0) * u; spots.push({ x, y: b.y0 - out }, { x, y: b.y1 + out }, { x: b.x0 - out, y }, { x: b.x1 + out, y }); }
      this.near.set(s, all = spots.filter((p) => this.free(p.x, p.y) && this.way.has(p)));
    }
    const me = this.scene.here, far = (p: Point) => Math.hypot(p.x - me.x, p.y - me.y);
    return all.reduce<Point | undefined>((a, p) => (a && far(a) <= far(p) ? a : p), undefined);
  }
  private free(x: number, y: number) {
    return x >= WIDE && y >= WIDE && x <= W - WIDE && y <= H - WIDE && this.scene.solids.every((r) => Math.hypot(x - Math.max(r.x0, Math.min(r.x1, x)), y - Math.max(r.y0, Math.min(r.y1, y))) >= WIDE - 0.004);
  }

  /** The way across the room between the furniture, by quarters of a tile, then as straight as it will go. */
  path(from: Point, to: Point, free: (x: number, y: number) => boolean): Point[] {
    const clear = (a: Point, b: Point) => { const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 0.08); for (let i = 1; i <= n; i++) if (!free(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n)) return false; return true; };
    if (!free(to.x, to.y)) return [];
    if (clear(from, to)) return [to];
    const cols = W / STEP + 1, rows = H / STEP + 1, at = (k: number): Point => ({ x: (k % cols) * STEP, y: Math.floor(k / cols) * STEP }), cost = new Map<number, number>(), back = new Map<number, number>(), open: number[] = [];
    for (let k = 0; k < cols * rows; k++) { const p = at(k), d = Math.hypot(p.x - from.x, p.y - from.y); if (d < 0.45 && free(p.x, p.y) && clear(from, p)) { cost.set(k, d); open.push(k); } }
    let end = -1;
    while (open.length) {
      let i = 0; for (let j = 1; j < open.length; j++) if (cost.get(open[j])! < cost.get(open[i])!) i = j;
      const k = open.splice(i, 1)[0], p = at(k); if (Math.hypot(p.x - to.x, p.y - to.y) < 0.45 && clear(p, to)) { end = k; break; }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const cx = (k % cols) + dx, cy = Math.floor(k / cols) + dy, n = cy * cols + cx, q = { x: cx * STEP, y: cy * STEP }, c = cost.get(k)! + Math.hypot(dx, dy);
        if (cx < 0 || cy < 0 || cx >= cols || cy >= rows || c >= (cost.get(n) ?? Infinity) || !free(q.x, q.y) || !clear(p, q)) continue;
        if (!cost.has(n)) open.push(n); cost.set(n, c); back.set(n, k);
      }
    }
    if (end < 0) return [];
    const all: Point[] = [to]; for (let k: number | undefined = end; k !== undefined; k = back.get(k)) all.unshift(at(k));
    const out: Point[] = []; let here = from;
    for (let i = 0; i < all.length;) { let j = all.length - 1; while (j > i && !clear(here, all[j])) j--; out.push(here = all[j]); i = j + 1; }
    return out;
  }

  update(dt: number) {
    for (const s of this.stands.values()) s.update(dt);
    this.arrange?.update(dt);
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
      const p = iso(0, H - 14 / FT), y = p.y - WALL_H + 51 + 55 * (t / 4) ** 2;
      const a = Math.min(1, t, 4 - t);
      this.drip.fillStyle(0x57a99e, a * 0.7).fillEllipse(p.x, y, 4, 6);
      this.drip.fillStyle(0xfffdda, a).fillCircle(p.x - 0.6, y - 1, 1.2);
    }
  }
  view(dt: number, at: Point) { return this.arrange?.camera(dt, at) ?? false; }
}

/** Attached to the stand, so a swap or a turn also moves the reflection. */
function localLight(scene: BunkerScene, stand: Stand, motion: boolean) {
  const item = stand.item, tank = item.what === 'tank';
  const centre = inRoom(item, [tank ? 0.5 : 0.25, 0.25]);
  // Keep most of the light on the lino when a piece is against the wall.
  const inset = (v: number, end: number) => Math.max(0.85, Math.min(end - 0.85, v));
  const foot = iso(inset(centre.x, W), inset(centre.y, H));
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
function standard(ctx: CanvasRenderingContext2D, x: number, y: number) {
  plate(ctx, x, y, 82, 50);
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
