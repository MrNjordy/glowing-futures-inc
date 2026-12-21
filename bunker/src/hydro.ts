import Phaser from 'phaser';
import { C, text } from './decor';
import { HH, HW, iso } from './iso';
import { type Pt, box, canvas, poly, put, rng, standing } from './draw';
import { FT, U, type Ctx, layFloor, longProp, raiseWall, sidePipe, downPipe, signPlate, splat, valve } from './works';
import type { BunkerScene } from './BunkerScene';
import { MixingTank } from './feeder';
import type { RoomContent } from './rooms';

// Hydroponics, the shelter's farm: humid and very much alive. Wet white tiles gone green at
// the joints, puddles, rows of planting troughs under violet grow lamps, pipes that drip,
// misted windows, mossy cream walls with the gold stripe.
//
// The landmark: one enormous tomato plant in the corner that has climbed the wall and the
// pipes, its tomatoes glowing. EMPLOYEE OF THE MONTH (PLANT DIVISION).
// By the way in from the Rail Tunnel stands the mixing tank (src/feeder.ts), for Hazard Pay.

const W = 20, H = 9, WALL_H = 310, TILE = 118, STRIPE = 132;
/** The troughs: three rows, each in two, with a way through between. */
const ROWS = [2.75, 4.95, 7.15], RUNS = [4.1, 9.3], TROUGH = { w: 4.2, d: 0.85, h: 34, tall: 118 };
const LAMP_Z = 178;
type Tomato = { x: number; y: number; r: number };

export class Hydroponics implements RoomContent {
  private drips: { drop: Phaser.GameObjects.Image; ring: Phaser.GameObjects.Image; x: number; y: number; z: number; t: number }[] = [];
  private glows: Phaser.GameObjects.Image[] = [];
  private mist: { img: Phaser.GameObjects.Image; x: number; s: number }[] = [];

  private tank?: MixingTank;

  *build(scene: BunkerScene): Generator<void, void> {
    const rand = rng(401);
    layFloor(scene, 'hydroFloor', W, H, (ctx) => paintFloor(ctx, rng(37)));
    yield;
    raiseWall(scene, 'hydroWallNE', 'ne', W, WALL_H, (ctx, w, h) => {
      paintWall(ctx, w, h, rand);
      for (const u of [10.2, 13.6, 17.0]) windowPane(ctx, u * FT, h - 246, 2.3 * FT, 92, rand);
      pipesNE(ctx, w, h);
    });
    yield;
    raiseWall(scene, 'hydroWallNW', 'nw', H, WALL_H, (ctx, w, h) => {
      paintWall(ctx, w, h, rand);
      windowPane(ctx, 0.7 * FT, h - 246, 2.3 * FT, 92, rand);
      sidePipe(ctx, 0, w, 34, 18, ['#3c5c50', '#7fa596', '#c8dccf']); sidePipe(ctx, 0, w, 56, 9, ['#7a5420', '#c8923a', '#f2cc80'], 110);
    });
    yield;

    // The tomato plant: the vine over both walls, then the heart of it in the corner.
    const onNE: Tomato[] = [], onNW: Tomato[] = [];
    raiseWall(scene, 'hydroVineNE', 'ne', W, WALL_H, (ctx, _w, h) => vines(ctx, rng(53), [[40, h - 40, 8.4 * FT, 60], [30, h - 90, 9.4 * FT, 34], [60, h - 20, 6.0 * FT, 130], [20, h - 150, 3.4 * FT, 20], [50, h - 60, 4.4 * FT, 190]], onNE), { depth: -4970 });
    yield;
    raiseWall(scene, 'hydroVineNW', 'nw', H, WALL_H, (ctx, w, h) => vines(ctx, rng(59), [[w - 30, h - 60, w - 5.0 * FT, 40], [w - 40, h - 30, w - 3.8 * FT, 130], [w - 20, h - 130, w - 2.6 * FT, 24]], onNW), { depth: -4970 });
    yield;
    const glow = (x: number, y: number, r: number, depth: number, a = 0.5) => { this.glows.push(scene.add.image(x, y, 'glow').setTint(0xff7a3a).setBlendMode(Phaser.BlendModes.ADD).setScale(r / 38).setAlpha(a).setDepth(depth)); };
    const T = 30, one = canvas(T * 3, T * 3); tomato(one.ctx, T * 1.5, T * 1.5, T); put(scene, 'hydroTomato', one.c); // (round, not slanted with the wall)
    const hang = (p: { x: number }, y: number, r: number, name: string) => scene.add.image(p.x, y, 'hydroTomato').setScale(r / T).setDepth(-4960).setName(name);
    for (const t of onNE) { const p = iso(t.x / FT, 0), y = p.y - (WALL_H - t.y); hang(p, y, t.r, 'ne'); glow(p.x, y, t.r, -4950); }
    for (const t of onNW) { const p = iso(0, H - t.x / FT), y = p.y - (WALL_H - t.y); hang(p, y, t.r, 'nw'); glow(p.x, y, t.r, -4950); }
    yield;
    const plant = paintPlant(rng(61)); put(scene, 'hydroPlant', plant.s.c); put(scene, 'hydroPlantRed', plant.red);
    const img = scene.prop('hydroPlant', 0.35, 0.35, 2.3, 1.9, { dy: 14 });
    scene.add.image(img.x, img.y, 'hydroPlantRed').setOrigin(0.5, 1).setDepth(img.depth + 0.01);
    for (const t of plant.at) glow(img.x - plant.s.c.width / 2 + t.x, img.y - plant.s.c.height + t.y, t.r, img.depth + 0.02, 0.6);
    yield;
    // Its award, framed, on the wall beside it.
    raiseWall(scene, 'hydroAward', 'ne', W, WALL_H, (ctx, _w, h) => award(ctx, 6.15 * FT, h - 206), { depth: -4940 });
    yield;

    this.tank = new MixingTank(scene);
    yield;

    // The troughs, each full of something, and the grow lamps over them.
    ROWS.forEach((gy, r) => RUNS.forEach((gx, k) => longProp(scene, `hydroTrough${r}${k}`, paintTrough(rng(70 + r * 2 + k), (r * 2 + k) % 3), gx, gy, TROUGH.w, TROUGH.d, TROUGH.tall, 12)));
    yield;
    put(scene, 'hydroLamp', paintLamp());
    for (const gy of ROWS) for (const gx of RUNS) {
      const p = iso(gx + TROUGH.w / 2, gy + TROUGH.d / 2);
      scene.add.image(p.x, p.y - LAMP_Z, 'hydroLamp').setDepth(4880);
      const beam = scene.add.image(p.x, p.y - LAMP_Z + 8, 'glow').setTint(0xc07aff).setBlendMode(Phaser.BlendModes.ADD).setScale(1.15, 0.2).setRotation(Math.atan(HH / HW)).setAlpha(0.75).setDepth(4881); void beam;
      scene.add.image(p.x, p.y - 46, 'glow').setTint(0xa860ff).setBlendMode(Phaser.BlendModes.ADD).setScale(1.5, 0.75).setRotation(Math.atan(HH / HW) * 0.7).setAlpha(0.2).setDepth(gx + TROUGH.w + gy);
    }
    for (const [gx, gy] of [[6.2, 3.3], [11.4, 3.3], [6.2, 6.6], [11.4, 6.6]]) { const p = iso(gx, gy); scene.addLamp({ x: p.x, y: p.y - LAMP_Z }, p, 0xb070ff, { radius: 430, intensity: 0.95, pool: 2.6, poolAlpha: 0.13, halo: false, steady: true }); }
    const t = iso(1.6, 1.5); scene.addLamp({ x: t.x, y: t.y - 90 }, t, 0xff9a50, { radius: 360, intensity: 1.0, pool: 1.6, poolAlpha: 0.2, halo: false, pulse: true });
    for (const [gx, gy] of [[17.0, 2.6], [16.4, 6.8]]) { const p = iso(gx, gy); scene.addLamp({ x: p.x, y: p.y - 200 }, p, 0xd8ffd8, { radius: 460, intensity: 0.42, pool: 2.2, poolAlpha: 0.05, halo: false, steady: true }); }

    // Drips from the pipes, and the mist.
    for (const [gx, gy, z] of [[8.6, 1.4, 250], [14.6, 2.3, 230], [3.0, 6.3, 240], [17.8, 5.4, 250], [13.9, 6.2, 220]]) {
      const p = iso(gx, gy);
      this.drips.push({ x: p.x, y: p.y, z, t: rand() * 3, drop: scene.add.image(p.x, p.y, 'mote').setTint(0xd8f4ff).setScale(0.8, 1.8).setAlpha(0).setDepth(gx + gy), ring: scene.add.image(p.x, p.y, 'ring').setTint(0xd8f4ff).setAlpha(0).setDepth(-8300) });
    }
    for (let k = 0; k < 8; k++) { const p = iso(2 + rand() * 16, 1 + rand() * 7); this.mist.push({ img: scene.add.image(p.x, p.y - 60, 'glow').setTint(k % 2 ? 0xd8c8ff : 0xd0f0dc).setScale(2.2, 0.9).setAlpha(0.06).setDepth(4700), x: p.x, s: rand() * 9 }); }
  }

  rad(p: { x: number; y: number }) { return 0.15 + 0.5 / (Math.hypot(p.x - 1.5, p.y - 1.4) + 1) + Math.random() * 0.03; }

  update(dt: number, time: number) {
    this.tank?.update(dt, time);
    const k = 1 + 0.16 * Math.sin(time / 1100);
    for (const g of this.glows) g.setAlpha(0.45 * k);
    for (const d of this.drips) {
      d.t += dt; const fall = Math.min(1, d.t / 0.55);
      d.drop.setAlpha(d.t < 0.55 ? 0.9 : 0).setY(d.y - d.z * (1 - fall * fall));
      const r = Math.max(0, d.t - 0.55); d.ring.setAlpha(r > 0 && r < 0.8 ? 0.55 * (1 - r / 0.8) : 0).setScale(0.05 + r * 0.34, (0.05 + r * 0.34) * 0.71);
      if (d.t > 2.2 + (d.x % 7) * 0.2) d.t = -Math.random() * 2;
      if (d.t < 0) d.drop.setAlpha(0);
    }
    for (const m of this.mist) m.img.x = m.x + Math.sin(time / 6000 + m.s) * 70;
  }
}

// ---------- floor and walls ----------

function paintFloor(ctx: Ctx, rand: () => number) {
  ctx.fillStyle = '#5d8a5e'; ctx.fillRect(0, 0, W * U, H * U); // the joints, gone green
  for (let x = 0; x < W * U; x += 50) for (let y = 0; y < H * U; y += 50) {
    const v = rand() * 16 - 8; ctx.fillStyle = rand() < 0.05 ? '#8fa890' : `rgb(${172 + v},${190 + v},${174 + v})`; const j = rand() < 0.25 ? 3 : 2;
    ctx.fillRect(x + j, y + j, 50 - j * 2, 50 - j * 2); ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fillRect(x + j, y + j, 50 - j * 2, 2);
    if (rand() < 0.05) { ctx.strokeStyle = 'rgba(50,80,56,0.6)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x + rand() * 50, y); ctx.lineTo(x + 25, y + 25); ctx.lineTo(x + rand() * 50, y + 50); ctx.stroke(); }
  }
  // Moss, thick by the walls and under the troughs, thinning out.
  for (let n = 0; n < 520; n++) { const edge = rand() < 0.5, k = rand() ** 2; const x = edge ? rand() * W * U : k * 150, y = edge ? k * 150 : rand() * H * U; ctx.fillStyle = `rgba(${70 + rand() * 40},${120 + rand() * 40},${60 + rand() * 20},${0.3 + rand() * 0.35})`; ctx.beginPath(); ctx.arc(x, y, 3 + rand() * 10, 0, Math.PI * 2); ctx.fill(); }
  for (const gy of ROWS) for (const gx of RUNS) for (let n = 0; n < 60; n++) { ctx.fillStyle = `rgba(80,128,66,${0.2 + rand() * 0.3})`; ctx.beginPath(); ctx.arc((gx - 0.1 + rand() * (TROUGH.w + 0.2)) * U, (gy + TROUGH.d + rand() ** 2 * 0.35) * U, 3 + rand() * 8, 0, Math.PI * 2); ctx.fill(); }
  // A drain down the middle aisle, with its grating.
  ctx.fillStyle = '#31463c'; ctx.fillRect(3.4 * U, 4.2 * U, 11 * U, 30); for (let x = 3.4 * U; x < 14.4 * U; x += 13) { ctx.fillStyle = '#9fb3a6'; ctx.fillRect(x, 4.2 * U + 3, 6, 24); }
  // Puddles, holding a little of the violet.
  for (const [gx, gy, r] of [[8.6, 1.4, 62], [14.6, 2.3, 50], [3.0, 6.3, 70], [17.8, 5.4, 58], [13.9, 6.2, 46], [8.8, 6.4, 40], [16.6, 7.9, 44]]) {
    splat(ctx, gx * U, gy * U, r + 5, 'rgba(60,96,84,0.45)', rand); splat(ctx, gx * U, gy * U, r, 'rgba(126,134,172,0.75)', rand);
    ctx.fillStyle = 'rgba(206,170,255,0.5)'; ctx.beginPath(); ctx.ellipse(gx * U - r * 0.2, gy * U - r * 0.1, r * 0.7, r * 0.22, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.ellipse(gx * U + r * 0.3, gy * U - r * 0.25, r * 0.25, r * 0.06, -0.2, 0, Math.PI * 2); ctx.fill();
  }
  const g = ctx.createLinearGradient(0, 0, 0, 70); g.addColorStop(0, 'rgba(20,40,30,0.5)'); g.addColorStop(1, 'rgba(20,40,30,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W * U, 70);
}

function paintWall(ctx: Ctx, w: number, h: number, rand: () => number) {
  ctx.fillStyle = '#e2dcc0'; ctx.fillRect(0, 0, w, h);
  for (let n = 0; n < w / 5; n++) { ctx.fillStyle = `rgba(${rand() < 0.6 ? '120,140,90' : '255,250,230'},${rand() * 0.12})`; ctx.fillRect(rand() * w, rand() * (h - TILE), 10 + rand() * 60, 6 + rand() * 40); }
  // White tiles below, the gold stripe over them.
  ctx.fillStyle = '#5f8a62'; ctx.fillRect(0, h - TILE, w, TILE);
  for (let x = 0; x < w; x += 24) for (let y = 0; y < TILE - 12; y += 24) { const v = rand() * 14 - 7; ctx.fillStyle = `rgb(${212 + v},${222 + v},${212 + v})`; ctx.fillRect(x + 1, h - TILE + y + 1, 22, 22); ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(x + 1, h - TILE + y + 1, 22, 2); }
  ctx.fillStyle = C.gold; ctx.fillRect(0, h - STRIPE, w, 14); ctx.fillStyle = 'rgba(255,240,200,0.5)'; ctx.fillRect(0, h - STRIPE, w, 2);
  ctx.fillStyle = '#35604c'; ctx.fillRect(0, h - 12, w, 12); ctx.fillStyle = '#cfc6a4'; ctx.fillRect(0, 0, w, 9);
  // Moss: climbing from the foot, hanging from the stripe and the top, in soft clumps.
  const clump = (x: number, y: number, r: number) => { for (let k = 0; k < 9; k++) { ctx.fillStyle = `rgba(${66 + rand() * 50},${112 + rand() * 50},${52 + rand() * 24},${0.35 + rand() * 0.35})`; ctx.beginPath(); ctx.arc(x + (rand() - 0.5) * r * 2, y + (rand() - 0.5) * r, 2 + rand() * r * 0.4, 0, Math.PI * 2); ctx.fill(); } };
  for (let n = 0; n < w / 22; n++) clump(rand() * w, h - 6 - rand() ** 2 * 70, 14 + rand() * 12);
  for (let n = 0; n < w / 46; n++) { const x = rand() * w; clump(x, h - STRIPE - 4, 12); clump(rand() * w, 12 + rand() * 26, 14); }
  for (let n = 0; n < w / 40; n++) { const x = rand() * w, l = 30 + rand() * 80, y = 8, g = ctx.createLinearGradient(0, y, 0, y + l); g.addColorStop(0, 'rgba(84,120,74,0.5)'); g.addColorStop(1, 'rgba(84,120,74,0)'); ctx.fillStyle = g; ctx.fillRect(x, y, 3 + rand() * 10, l); }
}

/** A long window of misted glass: pale green light behind, wiped in one place, dripping. */
function windowPane(ctx: Ctx, x: number, y: number, w: number, h: number, rand: () => number) {
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x + 4, y + 4, w, h); ctx.fillStyle = '#34584a'; ctx.fillRect(x, y, w, h);
  const g = ctx.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, '#d4efe0'); g.addColorStop(0.5, '#a9d6c0'); g.addColorStop(1, '#cdb8ec'); ctx.fillStyle = g; ctx.fillRect(x + 7, y + 7, w - 14, h - 14);
  ctx.save(); ctx.beginPath(); ctx.rect(x + 7, y + 7, w - 14, h - 14); ctx.clip();
  for (let n = 0; n < 5; n++) { const px = x + rand() * w, r = 20 + rand() * 22; ctx.fillStyle = 'rgba(60,120,80,0.3)'; for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.ellipse(px + (rand() - 0.5) * 30, y + h - 10 - rand() * 40, r * 0.5, 6, rand() * 3, 0, Math.PI * 2); ctx.fill(); } } // leaves, out of focus, behind it
  for (let n = 0; n < 26; n++) { const dx = x + 8 + rand() * (w - 16), dy = y + 8 + rand() * h * 0.5, l = 8 + rand() * 40; ctx.fillStyle = 'rgba(70,120,100,0.4)'; ctx.fillRect(dx, dy, 1.4, l); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(dx + 0.7, dy + l, 1.7, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
  ctx.fillStyle = '#34584a'; for (let k = 1; k < 3; k++) ctx.fillRect(x + (w * k) / 3 - 3, y, 6, h); ctx.fillRect(x, y + h * 0.36, w, 4); ctx.fillStyle = '#d8d0b0'; ctx.fillRect(x - 6, y + h, w + 12, 7);
}

function pipesNE(ctx: Ctx, w: number, h: number) {
  sidePipe(ctx, 0, w, 34, 18, ['#3c5c50', '#7fa596', '#c8dccf']); sidePipe(ctx, 0, w, 56, 9, ['#7a5420', '#c8923a', '#f2cc80'], 110);
  for (const u of [8.9, 12.95, 16.35]) { downPipe(ctx, u * FT, 34, h - 60, 12, ['#3c5c50', '#7fa596', '#c8dccf']); valve(ctx, u * FT, h - 84, 13); }
  signPlate(ctx, 13.5 * FT, h - 112, 2.5 * FT, 44, [['PLEASE DO NOT', 13], ['ENCOURAGE THEM', 13, C.red]]);
}

/** The award, in a gilt frame with a rosette. */
function award(ctx: Ctx, x: number, y: number) {
  const w = 214, h = 86;
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(x + 5, y + 6, w, h);
  const g = ctx.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, '#ffe08a'); g.addColorStop(0.5, '#c8923a'); g.addColorStop(1, '#f4c860'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#f8f0d8'; ctx.fillRect(x + 8, y + 8, w - 16, h - 16);
  text(ctx, 'EMPLOYEE', x + 118, y + 25, 18, C.teal); text(ctx, 'OF THE MONTH', x + 118, y + 46, 18, C.teal); text(ctx, '(PLANT DIVISION)', x + 118, y + 66, 12.5, C.red);
  tomato(ctx, x + 32, y + 38, 14); ctx.fillStyle = C.red; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + 32 + s * 2, y + 54); ctx.lineTo(x + 32 + s * 13, y + 73); ctx.lineTo(x + 32 + s * 2, y + 69); ctx.fill(); }
}

// ---------- plants ----------

function leaf(ctx: Ctx, x: number, y: number, a: number, l: number, w: number, col: string) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(l * 0.4, -w, l, 0); ctx.quadraticCurveTo(l * 0.4, w, 0, 0); ctx.fill();
  ctx.strokeStyle = 'rgba(220,255,180,0.3)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(1, 0); ctx.lineTo(l * 0.85, 0); ctx.stroke(); ctx.restore();
}
const GREENS = ['#3f8a3e', '#57a84a', '#2f6e38', '#78c058', '#4a9644'];
/** A tomato plant's leaf: a stalk of toothed leaflets. */
function spray(ctx: Ctx, x: number, y: number, a: number, l: number, rand: () => number) {
  const ux = Math.cos(a), uy = Math.sin(a);
  ctx.strokeStyle = '#3c7a3a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + ux * l, y + uy * l); ctx.stroke();
  for (let k = 1; k <= 3; k++) for (const s of [-1, 1]) leaf(ctx, x + ux * l * k * 0.27, y + uy * l * k * 0.27, a + s * (0.9 - k * 0.1), l * (0.62 - k * 0.07), l * 0.17, GREENS[Math.floor(rand() * 5)]);
  leaf(ctx, x + ux * l * 0.85, y + uy * l * 0.85, a, l * 0.5, l * 0.18, GREENS[Math.floor(rand() * 5)]);
}
function tomato(ctx: Ctx, x: number, y: number, r: number) {
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r); g.addColorStop(0, '#fff0b0'); g.addColorStop(0.35, '#ff9a4a'); g.addColorStop(0.8, '#ee4a2a'); g.addColorStop(1, '#b02a1a');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, r * 1.08, r * 0.96, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.ellipse(x - r * 0.38, y - r * 0.42, r * 0.24, r * 0.13, -0.6, 0, Math.PI * 2); ctx.fill();
  for (let k = 0; k < 5; k++) leaf(ctx, x, y - r * 0.82, (k / 5) * Math.PI * 2 + 0.3, r * 0.62, r * 0.14, '#4f9a44');
}
/** Vines up a wall, each from (x0, y0) wandering to (x1, y1), in leaf, with tomatoes (listed in `out`, drawn later, unlit). */
function vines(ctx: Ctx, rand: () => number, runs: number[][], out: Tomato[]) {
  ctx.lineCap = 'round'; const leaves: (() => void)[] = [];
  for (const [x0, y0, x1, y1] of runs) {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 22); let px = x0, py = y0; const s = rand() * 9;
    for (let k = 1; k <= n; k++) {
      const t = k / n, up = Math.min(1, t * 1.5), x = x0 + (x1 - x0) * t + Math.sin(t * 9 + s) * 12, y = y0 + (y1 - y0) * (up * (2 - up)) + Math.sin(t * 13 + s) * 16, w = 13 * (1 - t) + 3;
      ctx.strokeStyle = 'rgba(16,36,20,0.4)'; ctx.lineWidth = w + 3; ctx.beginPath(); ctx.moveTo(px + 3, py + 4); ctx.lineTo(x + 3, y + 4); ctx.stroke();
      ctx.strokeStyle = '#4a7a36'; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke(); ctx.strokeStyle = 'rgba(170,220,110,0.5)'; ctx.lineWidth = w * 0.3; ctx.beginPath(); ctx.moveTo(px, py - w * 0.2); ctx.lineTo(x, y - w * 0.2); ctx.stroke();
      const a = rand() * Math.PI * 2, l = 24 + rand() * 20; leaves.push(() => spray(ctx, x, y, a, l, rand)); if (rand() < 0.75) leaves.push(() => spray(ctx, x, y, a + 2 + rand(), l * 0.85, rand));
      if (k % 4 === 2 && rand() < 0.85) { const r = 9 + rand() * 9 + (1 - t) * 6, q = { x: x + (rand() - 0.5) * 20, y: y + 14 + r, r }; if (out.every((o) => Math.hypot(o.x - q.x, o.y - q.y) > o.r + q.r + 4)) out.push(q); }
      px = x; py = y;
    }
  }
  leaves.forEach((f) => f());
}

/** The heart of it: a burst bathtub of a planter in the corner, stems thick as an arm, the biggest tomatoes. */
function paintPlant(rand: () => number) {
  const fw = 2.3, fh = 1.9, tall = 250, pad = 16, s = standing(fw, fh, tall, pad), { ctx, P } = s;
  const r2 = canvas(s.c.width, s.c.height), at: Tomato[] = [];
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(...P(fw / 2, fh / 2), 120, 66, 0.1, 0, Math.PI * 2); ctx.fill();
  box(ctx, P, 0.15, 0.15, fw - 0.15, fh - 0.15, 0, 46, ['#4a3626', '#e6dfc6', '#b8b094']);
  box(ctx, P, 0.1, 0.1, fw - 0.1, fh - 0.1, 40, 50, ['#4a3626', C.gold, '#b07a28']);
  for (let n = 0; n < 26; n++) { const [x, y] = P(0.2 + rand() * (fw - 0.4), fh - 0.15, rand() * 38); ctx.fillStyle = `rgba(80,128,66,${0.3 + rand() * 0.4})`; ctx.beginPath(); ctx.arc(x, y, 2 + rand() * 7, 0, Math.PI * 2); ctx.fill(); }
  const [cx, cy] = P(fw / 2, fh / 2, 46); ctx.strokeStyle = '#3a2a1c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(...P(1.5, fh - 0.15, 40)); ctx.lineTo(...P(1.6, fh - 0.15, 18)); ctx.lineTo(...P(1.5, fh - 0.15, 2)); ctx.stroke(); // the crack it's made
  ctx.lineCap = 'round'; const tips: Pt[] = [];
  for (const [dx, dy, w, bend] of [[-70, -170, 20, -50], [30, -205, 24, 30], [86, -150, 18, 60], [-20, -120, 22, -18], [-112, -92, 14, -50], [118, -78, 13, 50]]) {
    const q = (t: number): Pt => { const u = 1 - t; return [cx + 2 * u * t * bend + t * t * dx, cy + 2 * u * t * dy * 0.7 + t * t * dy]; };
    for (let t = 0; t < 1; t += 0.04) { const a = q(t), b = q(t + 0.05), l = w * (1 - t * 0.65); ctx.strokeStyle = '#2c5426'; ctx.lineWidth = l + 4; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke(); }
    for (let t = 0; t < 1; t += 0.04) { const a = q(t), b = q(t + 0.05), l = w * (1 - t * 0.65); ctx.strokeStyle = '#5a8e3e'; ctx.lineWidth = l; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke(); ctx.strokeStyle = 'rgba(190,232,130,0.5)'; ctx.lineWidth = l * 0.25; ctx.beginPath(); ctx.moveTo(a[0] - l * 0.2, a[1]); ctx.lineTo(b[0] - l * 0.2, b[1]); ctx.stroke(); if (t > 0.3) tips.push(a); }
  }
  for (const [x, y] of tips) for (let k = 0; k < 2; k++) spray(ctx, x, y, rand() * Math.PI * 2, 30 + rand() * 26, rand);
  for (const [dx, dy, r] of [[-64, -96, 30], [14, -70, 36], [84, -92, 27], [-18, -160, 24], [60, -150, 20], [-104, -44, 20], [122, -40, 18], [34, -26, 22], [-40, -30, 19]]) { const x = cx + dx, y = cy + dy; tomato(r2.ctx, x, y, r); at.push({ x, y, r }); }
  return { s, red: r2.c, at };
}

/** A trough of plants: 0 lettuces, 1 beans up strings, 2 a glowing sort of squash. */
function paintTrough(rand: () => number, kind: number) {
  const { w, d, h, tall } = TROUGH, s = standing(w, d, tall, 12), { ctx, P } = s;
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; poly(ctx, [P(0, d, 0), P(w, d, 0), P(w, d + 0.1, 0), P(0, d + 0.1, 0)], 'rgba(0,0,0,0.3)');
  box(ctx, P, 0, 0, w, d, 0, h, ['#e8e2ca', '#d8d2b8', '#a39d84']);
  poly(ctx, [P(0, d, h - 9), P(w, d, h - 9), P(w, d, h - 4), P(0, d, h - 4)], C.gold);
  poly(ctx, [P(0.07, 0.08, h), P(w - 0.07, 0.08, h), P(w - 0.07, d - 0.08, h), P(0.07, d - 0.08, h)], '#3c2c20');
  for (let n = 0; n < 60; n++) { const [x, y] = P(rand() * w, d, rand() ** 2 * h * 0.7); ctx.fillStyle = `rgba(80,128,66,${0.2 + rand() * 0.4})`; ctx.beginPath(); ctx.arc(x, y, 1 + rand() * 4, 0, Math.PI * 2); ctx.fill(); }
  for (let u = 0.3; u < w - 0.1; u += 1.35) { const [x, y] = P(u, d, 15); ctx.save(); ctx.transform(1, HH / HW, 0, 1, x, y); ctx.fillStyle = '#f4ecd4'; ctx.fillRect(-2, -7, 44, 13); text(ctx, ['LETTUCE', 'BEANS', 'DO NOT LICK'][kind], 20, 0, kind === 2 ? 6 : 8, kind === 2 ? C.red : C.teal); ctx.restore(); }
  const spots: [number, number][] = []; for (let u = 0.28; u < w - 0.15; u += kind === 1 ? 0.3 : 0.4) for (const v of [0.24, 0.6]) spots.push([u + (rand() - 0.5) * 0.08, v]);
  for (const [u, v] of spots.sort((a, b) => a[0] + a[1] - b[0] - b[1])) {
    const [x, y] = P(u, v, h);
    if (kind === 0) for (let k = 0; k < 13; k++) { const a = -Math.PI + (k / 12) * Math.PI, l = 13 + rand() * 9; leaf(ctx, x, y, a, l, 6, ['#8fd060', '#6ab84e', '#a8e070', '#57a048'][k % 4]); }
    else if (kind === 1) { const t = 58 + rand() * 14; ctx.strokeStyle = 'rgba(240,232,200,0.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - t); ctx.stroke(); for (let k = 0; k < 9; k++) leaf(ctx, x, y - (k / 9) * t, rand() * Math.PI * 2, 10 + rand() * 8, 4.5, GREENS[k % 5]); }
    else { for (let k = 0; k < 7; k++) leaf(ctx, x, y - 4, -Math.PI + (k / 6) * Math.PI, 17 + rand() * 9, 8, GREENS[(k + 2) % 5]); if (rand() < 0.6) { const g = ctx.createRadialGradient(x - 2, y - 8, 1, x, y - 6, 9); g.addColorStop(0, '#fbffd0'); g.addColorStop(1, '#a8e040'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y - 5, 9, 7, 0, 0, Math.PI * 2); ctx.fill(); } }
  }
  return s;
}

/** A grow lamp: a long tin hood on two wires, violet tubes under it, along gx. */
function paintLamp() {
  const L = 3.5, w = L * HW, { c, ctx } = canvas(w + 20, L * HH + 100), k = HH / HW, at = (x: number, dy: number): Pt => [10 + x, 50 + x * k + dy];
  ctx.strokeStyle = 'rgba(30,30,30,0.9)'; ctx.lineWidth = 1.5; for (const x of [w * 0.15, w * 0.85]) { const p = at(x, -8); ctx.beginPath(); ctx.moveTo(p[0], p[1] - 46); ctx.lineTo(...p); ctx.stroke(); }
  poly(ctx, [at(4, -12), at(w - 4, -12), at(w, 1), at(0, 1)], '#4c6a60'); poly(ctx, [at(4, -12), at(w - 4, -12), at(w - 4, -9), at(4, -9)], '#a9c4b8');
  poly(ctx, [at(3, 1), at(w - 3, 1), at(w - 4, 7), at(4, 7)], '#e0b0ff'); poly(ctx, [at(3, 2.6), at(w - 3, 2.6), at(w - 3, 4.6), at(3, 4.6)], '#fff2ff');
  return c;
}
