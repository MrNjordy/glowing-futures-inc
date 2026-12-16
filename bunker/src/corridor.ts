import Phaser from 'phaser';
import { C, decal, text } from './decor';
import { HH, HW, iso } from './iso';
import { canvas, put, rng, standing } from './draw';
import { DOOR_H, cutWest, paintDoorFrame, westBeyond } from './doors';
import type { BunkerScene, Lamp } from './BunkerScene';
import type { RoomContent } from './rooms';

// The West Corridor, from the Lobby to the offices: long and narrow, tidy and official,
// but old. Cream walls over a teal dado with the gold stripe between, polished dark green
// lino with a path worn down the middle, pipes along the top of the walls, and one light
// hanging in the middle that flickers. Along the back wall: a row of framed company
// posters, a long window looking down into the mine shaft far below (darkness, tiny warm
// lamps, a slow green glow), a water cooler glowing faintly green, a clock stopped at
// 11:57 and an arrow: PATIENCE THIS WAY. About five seconds end to end.

const FT = 70, U = 100;
const W = 12, H = 3, WALL_H = 200; // long, narrow and low: the rooms either end are 280 and up
/** The dado's height (the teal below, the gold stripe on top of it). */
const DADO = 86;
/** The window down into the shaft, along the back wall (tiles) and up it (px). */
const WIN = { a: 3.0, b: 8.3, lo: 92, hi: 160 };
const LIGHT = { gx: 6.0, gy: 1.2, z: 168 };

export class Corridor implements RoomContent {
  private lamp: Lamp;
  private tube: Phaser.GameObjects.Image;
  private stutter = 0;
  private next = 2;
  private shaftGlow: Phaser.GameObjects.Image;
  private twinkles: Phaser.GameObjects.Image[] = [];

  constructor(scene: BunkerScene) {
    const rand = rng(61);
    put(scene, 'westFloor', paintFloor(rng(7)));
    scene.add.image(iso(0, H).x, 0, 'westFloor').setOrigin(0, 0).setDepth(-10000).setPipeline('Light2D');

    // What the window looks down on: the shaft, far below, dark.
    decal(scene, 'westShaft', 'ne', WIN.b - WIN.a, WIN.hi - WIN.lo, (ctx, w, h) => paintShaft(ctx, w, h, rng(19)));
    const mid = (WIN.a + WIN.b) / 2, up = (WIN.lo + WIN.hi) / 2;
    scene.onWall('westShaft', 'ne', mid, up).setDepth(-5001);
    // Its slow green glow, and the lamps down there.
    const g = iso(mid, 0);
    this.shaftGlow = scene.add.image(g.x, g.y - up + 26, 'glow').setTint(0x7dff5a).setBlendMode(Phaser.BlendModes.ADD).setScale(2.4, 0.5).setAlpha(0.2).setDepth(-5000.5);
    for (let k = 0; k < 9; k++) {
      const at = WIN.a + 0.4 + rand() * (WIN.b - WIN.a - 0.8), p = iso(at, 0), z = WIN.lo + 10 + rand() * 60;
      this.twinkles.push(scene.add.image(p.x, p.y - z, 'glow').setTint(0xffc070).setBlendMode(Phaser.BlendModes.ADD).setScale(0.03 + rand() * 0.03).setAlpha(0.8).setDepth(-5000.4));
    }

    // The walls.
    const pal = { upper: '#e4dcc4', lower: '#2f5f57', trim: '#22433c' };
    decal(scene, 'westWallNE', 'ne', W, WALL_H, (ctx, w, h) => {
      paintWall(ctx, w, h, rand, pal);
      // The window: its opening, steel frame and mullions, the glass.
      const x0 = WIN.a * FT, x1 = WIN.b * FT, y0 = h - WIN.hi, y1 = h - WIN.lo;
      ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = '#000'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); ctx.restore();
      ctx.fillStyle = 'rgba(160,200,190,0.07)'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);   // the glass, faintly
      for (let n = 0; n < 6; n++) { const x = x0 + rand() * (x1 - x0); ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x + 30, y0); ctx.lineTo(x - 10, y1); ctx.lineTo(x - 40, y1); ctx.fill(); }
      const steel = (x: number, y: number, ww: number, hh: number) => { ctx.fillStyle = '#1d3a34'; ctx.fillRect(x, y, ww, hh); ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fillRect(x, y, ww, 1.5); };
      steel(x0 - 8, y0 - 10, x1 - x0 + 16, 10); steel(x0 - 8, y1, x1 - x0 + 16, 12); steel(x0 - 8, y0, 8, y1 - y0); steel(x1, y0, 8, y1 - y0);
      for (let x = x0 + (x1 - x0) / 4; x < x1 - 4; x += (x1 - x0) / 4) steel(x - 3, y0, 6, y1 - y0);
      ctx.fillStyle = '#c9bf9f'; ctx.fillRect(x0 - 12, y1 + 10, x1 - x0 + 24, 5);   // the sill
      ctx.fillStyle = '#e8dcbc'; ctx.fillRect(mid * FT - 92, y1 + 22, 184, 15);
      text(ctx, 'MINE SHAFT No. 1 · FAR BELOW · PLEASE DO NOT TAP THE GLASS', mid * FT, y1 + 30, 6, C.teal);
      // The clock, stopped, and the arrow.
      clock(ctx, 10.6 * FT, h - 142, rand);
      arrow(ctx, 10.6 * FT, h - 46);
      pipes(ctx, w, h, rand);
    });
    decal(scene, 'westWallNW', 'nw', H, WALL_H, (ctx, w, h) => {
      paintWall(ctx, w, h, rand, pal);
      cutWest(ctx, scene.room, h);
      paintDoorFrame(ctx, scene.room, h, { jamb: '#244a43', lintel: '#1d3a34', ink: C.gold, trim: C.gold });
      pipes(ctx, w, h, rand);
    });
    westBeyond(scene, { floor: '#4a3e2c', wall: '#6a5a36', stripe: 'rgba(240,168,58,0.4)' });
    scene.add.image(0, -WALL_H, 'westWallNE').setOrigin(0, 0).setDepth(-5000).setPipeline('Light2D');
    scene.add.image(iso(0, H).x, -WALL_H, 'westWallNW').setOrigin(0, 0).setDepth(-5000).setPipeline('Light2D');

    // The row of framed posters (ours, or code-drawn ones without them).
    scene.hangPoster('ne', 0.85, 132, 0.8, { fallback: 'posterShareholder' });
    scene.hangPoster('ne', 2.05, 132, 0.8, { fallback: 'posterShift' });

    // The water cooler, under the clock, glowing faintly green.
    const cool = paintCooler(rng(3));
    put(scene, 'westCooler', cool.c);
    scene.prop('westCooler', 8.65, 0.08, 0.6, 0.5, { dy: 14 });
    const cp = iso(8.95, 0.33);
    scene.add.image(cp.x, cp.y - 92, 'glow').setTint(0x9dff6a).setBlendMode(Phaser.BlendModes.ADD).setScale(0.32, 0.4).setAlpha(0.35).setDepth(1.5);
    scene.addLamp({ x: cp.x, y: cp.y - 90 }, cp, 0x8dff5a, { radius: 150, intensity: 0.45, pool: 0.5, poolAlpha: 0.08, halo: false, pulse: true });

    // The one light, hanging in the middle on two rods, that flickers.
    const L = iso(LIGHT.gx, LIGHT.gy), f = iso(LIGHT.gx, LIGHT.gy);
    put(scene, 'westFixture', paintFixture());
    scene.add.image(L.x, L.y - LIGHT.z, 'westFixture').setOrigin(0.5, 112 / 150).setDepth(4900);
    this.tube = scene.add.image(L.x, L.y - LIGHT.z + 2, 'glow').setTint(0xf2fff6).setBlendMode(Phaser.BlendModes.ADD).setScale(0.9, 0.16).setRotation(Math.atan(HH / HW)).setAlpha(0.9).setDepth(4901);
    this.lamp = scene.addLamp({ x: L.x, y: L.y - LIGHT.z + 8 }, f, 0xeef6e8, { radius: 560, intensity: 1.5, pool: 2.4, poolAlpha: 0.16, halo: false });
    // Softer fill from each end, so he's always easy to see.
    for (const gx of [1.8, 10.2]) { const p = iso(gx, 1.5); scene.addLamp({ x: p.x, y: p.y - 170 }, p, 0xe8e0c8, { radius: 330, intensity: 0.55, pool: 1.2, poolAlpha: 0.06, halo: false, steady: true }); }
  }

  update(dt: number, time: number) {
    // Every few seconds the tube stutters: off, on, off, on.
    this.next -= dt;
    if (this.next <= 0) { this.next = 3 + Math.random() * 5; this.stutter = 0.5 + Math.random() * 0.4; }
    if (this.stutter > 0) { this.stutter -= dt; if (Math.sin(this.stutter * 55) > 0.2) this.lamp.dip = 0.03; }
    const k = this.lamp.light.intensity / this.lamp.base;
    this.tube.setAlpha(0.25 + 0.7 * k);
    this.shaftGlow.setAlpha(0.14 + 0.08 * Math.sin(time / 1300));
    this.twinkles.forEach((t, i) => t.setAlpha(0.55 + 0.35 * Math.sin(time / (700 + i * 90) + i)));
  }
}

// ---------- floor ----------

function paintFloor(rand: () => number) {
  const { c, ctx } = canvas((W + H) * HW, (W + H) * HH);
  ctx.setTransform(HW / U, HH / U, -HW / U, HH / U, H * HW, 0);
  // Polished dark green lino, in big tiles, a path worn paler down the middle.
  ctx.fillStyle = '#1f3b33'; ctx.fillRect(0, 0, W * U, H * U);
  for (let x = 0; x < W * U; x += 50) for (let y = 0; y < H * U; y += 50) {
    const v = rand() * 10 - 5; ctx.fillStyle = `rgb(${31 + v},${59 + v},${51 + v})`; ctx.fillRect(x + 1, y + 1, 48, 48);
  }
  const worn = ctx.createLinearGradient(0, 0.4 * U, 0, (H - 0.4) * U);
  worn.addColorStop(0, 'rgba(120,140,120,0)'); worn.addColorStop(0.5, 'rgba(120,140,120,0.32)'); worn.addColorStop(1, 'rgba(120,140,120,0)');
  ctx.fillStyle = worn; ctx.fillRect(0, 0.4 * U, W * U, (H - 0.8) * U);
  for (let n = 0; n < 500; n++) { ctx.fillStyle = `rgba(200,210,190,${rand() * 0.06})`; ctx.fillRect(rand() * W * U, (H / 2 - 0.6 + rand() * 1.2) * U, 4 + rand() * 30, 1); } // scuffs along the path
  // The polish: long soft streaks of shine.
  for (let n = 0; n < 16; n++) { const x = rand() * W * U, g = ctx.createLinearGradient(x, 0, x + 120, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.07)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(x, 0, 120, H * U); }
  // Skirting shadows and a cream border strip along the walls.
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(0, 0, W * U, 14); ctx.fillRect(0, 0, 14, H * U);
  ctx.fillStyle = '#b9ae8c'; ctx.fillRect(0, 14, W * U, 6); ctx.fillRect(14, 0, 6, H * U);
  // Thresholds at both ends.
  ctx.fillStyle = '#8a8670'; ctx.fillRect(0, (H / 2 - 0.8) * U, 0.3 * U, 1.6 * U); ctx.fillRect((W - 0.3) * U, (H / 2 - 0.8) * U, 0.3 * U, 1.6 * U);
  return c;
}

// ---------- walls ----------

function paintWall(ctx: CanvasRenderingContext2D, w: number, h: number, rand: () => number, pal: { upper: string; lower: string; trim: string }) {
  ctx.fillStyle = pal.upper; ctx.fillRect(0, 0, w, h);
  for (let n = 0; n < w / 4; n++) { ctx.fillStyle = `rgba(120,100,70,${rand() * 0.06})`; ctx.fillRect(rand() * w, rand() * (h - DADO), 2 + rand() * 20, 2 + rand() * 30); }
  // Teal dado below, the gold stripe on top of it, a dark skirting.
  ctx.fillStyle = pal.lower; ctx.fillRect(0, h - DADO, w, DADO);
  for (let x = 0; x < w; x += 70) { ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(x, h - DADO, 1.5, DADO); }
  ctx.fillStyle = C.gold; ctx.fillRect(0, h - DADO - 12, w, 12); ctx.fillStyle = 'rgba(255,240,200,0.4)'; ctx.fillRect(0, h - DADO - 12, w, 2);
  ctx.fillStyle = pal.trim; ctx.fillRect(0, h - 12, w, 12);
  // A cornice.
  ctx.fillStyle = '#c9bf9f'; ctx.fillRect(0, 0, w, 8); ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fillRect(0, 8, w, 3);
  for (let n = 0; n < w / 60; n++) { ctx.fillStyle = 'rgba(130,62,22,0.25)'; ctx.fillRect(rand() * w, h - 14 - rand() * 18, 2, 4 + rand() * 10); }
}

function pipes(ctx: CanvasRenderingContext2D, w: number, h: number, rand: () => number) {
  for (const [y, d, a, b] of [[12, 11, '#5a6460', '#8a948e'], [27, 7, '#7a5a34', '#b0884a']] as const) {
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(0, y + 3, w, d);
    ctx.fillStyle = a; ctx.fillRect(0, y, w, d); ctx.fillStyle = b; ctx.fillRect(0, y + 2, w, 2);
    for (let x = 40; x < w; x += 140) { ctx.fillStyle = '#2a2c2a'; ctx.fillRect(x, y - 3, 6, d + 6); }
  }
  void h; void rand;
}

/** The clock: round, cream face, brass rim, stopped at 11:57. */
function clock(ctx: CanvasRenderingContext2D, x: number, y: number, rand: () => number) {
  const r = 20;
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.arc(x + 3, y + 3, r + 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b8892e'; ctx.beginPath(); ctx.arc(x, y, r + 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2ead2'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; ctx.fillStyle = C.teal; ctx.fillRect(x + Math.sin(a) * (r - 4) - 1, y - Math.cos(a) * (r - 4) - 1, 2, 2); }
  const hand = (a: number, len: number, wd: number) => { ctx.strokeStyle = '#1a1a18'; ctx.lineWidth = wd; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(a) * len, y - Math.cos(a) * len); ctx.stroke(); };
  hand(((11 + 57 / 60) / 12) * Math.PI * 2, r * 0.55, 2.4); hand((57 / 60) * Math.PI * 2, r * 0.82, 1.5);
  ctx.fillStyle = C.red; ctx.beginPath(); ctx.arc(x, y, 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.beginPath(); ctx.arc(x - 6, y - 7, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8dcbc'; ctx.fillRect(x - 24, y + r + 6, 48, 10); text(ctx, 'OUT OF ORDER', x, y + r + 11, 4.4, C.red);
  void rand;
}

/** PATIENCE THIS WAY, stencilled on the dado, pointing down the corridor to the offices. */
function arrow(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x - 78, y - 22, 160, 46);
  ctx.fillStyle = C.cream; ctx.beginPath(); ctx.moveTo(x - 80, y); ctx.lineTo(x - 52, y - 22); ctx.lineTo(x + 80, y - 22); ctx.lineTo(x + 80, y + 22); ctx.lineTo(x - 52, y + 22); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = C.teal; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 74, y); ctx.lineTo(x - 50, y - 18); ctx.lineTo(x + 76, y - 18); ctx.lineTo(x + 76, y + 18); ctx.lineTo(x - 50, y + 18); ctx.closePath(); ctx.stroke();
  text(ctx, 'PATIENCE THIS WAY', x + 10, y + 1, 12, C.teal);
  ctx.fillStyle = 'rgba(47,95,87,0.5)'; ctx.fillRect(x + 40, y + 22, 2, 9); // where the paint ran
}

/** Down the shaft: dark rock going down, cables, and work lamps far below. */
function paintShaft(ctx: CanvasRenderingContext2D, w: number, h: number, rand: () => number) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#0e100f'); g.addColorStop(0.6, '#0a0c0b'); g.addColorStop(1, '#141a12');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  // The far side of the shaft: rock faces and timber, barely there.
  for (let n = 0; n < 60; n++) { ctx.fillStyle = `rgba(60,52,44,${0.08 + rand() * 0.1})`; ctx.fillRect(rand() * w, rand() * h, 10 + rand() * 40, 4 + rand() * 14); }
  for (let x = 30; x < w; x += 90 + rand() * 40) { ctx.fillStyle = 'rgba(70,50,30,0.25)'; ctx.fillRect(x, 0, 5, h); }
  for (const x of [w * 0.3, w * 0.34, w * 0.71]) { ctx.strokeStyle = 'rgba(40,40,38,0.8)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
  // Platforms far down, and the green coming up from the deep.
  for (let n = 0; n < 5; n++) { const y = h * (0.5 + rand() * 0.45); ctx.fillStyle = 'rgba(80,64,44,0.35)'; ctx.fillRect(rand() * w * 0.8, y, 30 + rand() * 60, 2); }
  const deep = ctx.createRadialGradient(w * 0.55, h * 1.1, 4, w * 0.55, h * 1.1, h * 0.9);
  deep.addColorStop(0, 'rgba(110,230,80,0.35)'); deep.addColorStop(1, 'rgba(110,230,80,0)');
  ctx.fillStyle = deep; ctx.fillRect(0, 0, w, h);
}

/** The water cooler: a steel cabinet, a big glass bottle of faintly green water on top. */
function paintCooler(rand: () => number) {
  const s = standing(0.6, 0.5, 132, 10), { ctx, P } = s;
  const face = (u0: number, u1: number, v: number, z0: number, z1: number, col: string) => { ctx.fillStyle = col; ctx.beginPath(); for (const p of [P(u0, v, z0), P(u1, v, z0), P(u1, v, z1), P(u0, v, z1)]) ctx.lineTo(...p); ctx.fill(); };
  const side = (u: number, v0: number, v1: number, z0: number, z1: number, col: string) => { ctx.fillStyle = col; ctx.beginPath(); for (const p of [P(u, v0, z0), P(u, v1, z0), P(u, v1, z1), P(u, v0, z1)]) ctx.lineTo(...p); ctx.fill(); };
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(...P(0.3, 0.3), 30, 12, 0, 0, Math.PI * 2); ctx.fill();
  face(0.05, 0.55, 0.45, 0, 76, '#d8d2bc'); side(0.55, 0.05, 0.45, 0, 76, '#a8a28c');
  ctx.fillStyle = '#c4bea8'; ctx.beginPath(); for (const p of [P(0.05, 0.05, 76), P(0.55, 0.05, 76), P(0.55, 0.45, 76), P(0.05, 0.45, 76)]) ctx.lineTo(...p); ctx.fill();
  face(0.05, 0.55, 0.45, 60, 64, C.gold);
  const [tx, ty] = P(0.3, 0.45, 48); ctx.fillStyle = '#3a3a36'; ctx.fillRect(tx - 4, ty - 4, 8, 6); ctx.fillStyle = C.red; ctx.fillRect(tx - 2, ty - 2, 4, 3); // the tap
  // The bottle: a glass dome of green water.
  const [bx, by] = P(0.3, 0.25, 76);
  const g = ctx.createLinearGradient(bx - 18, 0, bx + 18, 0); g.addColorStop(0, 'rgba(150,230,130,0.55)'); g.addColorStop(0.4, 'rgba(200,255,170,0.75)'); g.addColorStop(1, 'rgba(90,170,80,0.6)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(bx - 17, by - 6); ctx.lineTo(bx - 17, by - 40); ctx.quadraticCurveTo(bx - 17, by - 54, bx, by - 56); ctx.quadraticCurveTo(bx + 17, by - 54, bx + 17, by - 40); ctx.lineTo(bx + 17, by - 6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(bx - 12, by - 46, 3, 34);
  for (let n = 0; n < 5; n++) { ctx.fillStyle = 'rgba(230,255,220,0.6)'; ctx.beginPath(); ctx.arc(bx - 8 + rand() * 16, by - 12 - rand() * 30, 1.2, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#e8dcbc'; ctx.fillRect(...P(0.12, 0.45, 40), 22, 10);
  return s;
}

/** The fixture: a long enamel box on two rods, its tube underneath. */
function paintFixture() {
  // Long, along the corridor (gx): its slope on screen is the iso one.
  const { c, ctx } = canvas(150, 150), k = HH / HW, L = (x: number) => 112 - (x - 75) * -k;
  ctx.strokeStyle = '#2a2a28'; ctx.lineWidth = 1.5;
  for (const x of [40, 110]) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, L(x) - 10); ctx.stroke(); }
  const pt = (x: number, dy: number): [number, number] => [x, L(x) + dy];
  ctx.fillStyle = '#2f5f57'; ctx.beginPath(); for (const p of [pt(14, -12), pt(136, -12), pt(140, 0), pt(10, 0)]) ctx.lineTo(...p); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e6dcc0'; ctx.beginPath(); for (const p of [pt(18, -11), pt(132, -11), pt(132, -9), pt(18, -9)]) ctx.lineTo(...p); ctx.fill();
  ctx.fillStyle = '#f2fff6'; ctx.beginPath(); for (const p of [pt(14, 0), pt(136, 0), pt(134, 3), pt(16, 3)]) ctx.lineTo(...p); ctx.fill();
  void DOOR_H;
  return c;
}
