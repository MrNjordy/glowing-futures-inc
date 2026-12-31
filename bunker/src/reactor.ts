import { fineCanvas } from './fine';
import { reactorSound } from './sound';
import Phaser from 'phaser';
import { C, text } from './decor';
import { HH, HW, iso } from './iso';
import { canvas, put, rng } from './draw';
import { cutNorth, cutWest, paintDoorFrame } from './doors';
import { Controls } from './controls';
import { bezel, finish, handwheel, stud } from './reactorThings';
import { ReactorLife } from './reactorLife';
import { FT, U, type Ctx, downPipe, gauge, layFloor, raiseWall, sidePipe, signPlate } from './works';
import type { BunkerScene } from './BunkerScene';
import type { RoomContent } from './rooms';
import { fishing } from './fishing/on';
import { Railing } from './fishing/railing';

// The Reactor Room: vast and humming, the walls going up out of sight. The floor is steel
// grating over a deep green glow, so the light comes from below and the catwalks' shadows
// go up the walls; gauges, valve wheels, pipes as thick as a man.
//
// The landmark: a round railed pool, the core glowing at the bottom of clear water, slow
// bubbles, REACTOR No. 1. Beside it a smaller base, capped: No. 2 · RESERVED.
// By the way in from the mine stand the reactor controls (src/controls.ts). Everything else in the
// room, and what it does by itself, is in src/reactorLife.ts, drawn in src/reactorThings.ts.

const W = 15, H = 14, WALL_H = 440;
const POOL = { gx: 7.3, gy: 8.0, r: 2.45, curb: 22, rail: 62, deep: 128 };
const TWO = { gx: 12.1, gy: 10.9, r: 1.15, h: 30 };
const DIAL = { u: 5.2, z: 214, r: 62 };
/** A circle on the floor, seen from here: how wide and high `r` tiles are. */
const RX = HW * Math.SQRT2, RY = HH * Math.SQRT2;

export class Reactor implements RoomContent {
  private glow!: Phaser.GameObjects.Image;
  private core: Phaser.GameObjects.Image[] = [];
  private bubbles: { img: Phaser.GameObjects.Image; x: number; t: number; v: number; s: number }[] = [];
  private needle!: Phaser.GameObjects.Graphics;
  private controls?: Controls;
  private life?: ReactorLife;
  /** The fishing test, if it's on (src/fishing/on.ts). */
  declare private railing?: Railing; declare view?: RoomContent['view'];

  *build(scene: BunkerScene): Generator<void, void> {
    const rand = rng(503);
    // Far below, the glow; over it the grating, open between its bars.
    this.glow = layFloor(scene, 'reactorDeep', W, H, (ctx) => paintDeep(ctx, rng(11)), -10002, false);
    yield;
    layFloor(scene, 'reactorFloor', W, H, (ctx) => paintGrating(ctx));
    yield;
    raiseWall(scene, 'reactorWallNE', 'ne', W, WALL_H, (ctx, w, h) => {
      paintWall(ctx, w, h, rand);
      dial(ctx, DIAL.u * FT, h - DIAL.z, DIAL.r);
      for (const u of [1.0, 2.5]) riser(ctx, u * FT, 0, h - 20, 46, ['#274a42', '#5f8f82', '#a8ccbe'], 130);
      handwheel(ctx, 1.75 * FT, h - 120, 26); handwheel(ctx, 1.75 * FT, h - 190, 18, C.gold);
      // A single recessed instrument cabinet, fed by the brass manifold.
      const bx = 6.9 * FT, bw = 2.6 * FT;
      ctx.fillStyle = 'rgba(6,20,17,.54)'; ctx.fillRect(bx - 7, h - 268, bw + 18, 123);
      ctx.fillStyle = finish(ctx, [0, h - 257], [0, h - 138], '#101e1a', '#6a837a', '#233933', '#8db398');
      ctx.fillRect(bx - 5, h - 257, bw + 10, 119);
      ctx.fillStyle = '#1b332e'; ctx.fillRect(bx, h - 252, bw, 107);
      sidePipe(ctx, bx, bx + bw, h - 196, 8, ['#7a5420', '#c8923a', '#f2cc80'], 90);
      for (const u of [7.35, 8.15, 8.95]) {
        ctx.fillStyle = '#a87e43'; ctx.fillRect(u * FT - 4, h - 203, 8, 25);
      }
      [7.35, 8.15, 8.95].forEach((u, k) => { instrument(ctx, u * FT, h - 222, 21, 0.3 + k * 0.17); instrument(ctx, u * FT, h - 168, 14, 0.5 - k * 0.1); });
      riser(ctx, 13.4 * FT, 0, h - 20, 34, ['#7a3418', '#c8643a', '#f0a070'], 110); handwheel(ctx, 14.3 * FT, h - 130, 24);
      cutNorth(ctx, scene.room, h); paintDoorFrame(ctx, scene.room, h, { jamb: '#54685e', lintel: '#20362e', ink: C.gold, trim: C.gold, side: 'north' });
    });
    yield;
    raiseWall(scene, 'reactorWallNW', 'nw', H, WALL_H, (ctx, w, h) => {
      paintWall(ctx, w, h, rand);
      const at = (gy: number) => (H - gy) * FT;
      for (const gy of [1.2, 2.4]) riser(ctx, at(gy), 0, h - 20, 46, ['#274a42', '#5f8f82', '#a8ccbe'], 130);
      for (const gy of [3.5, 12.45]) {
        const u = at(gy);
        ctx.fillStyle = '#172e28'; ctx.fillRect(u - 9, h - 195, 18, 75);
        ctx.fillStyle = finish(ctx, [u - 6, 0], [u + 6, 0], '#684725', '#ddb867', '#633817');
        ctx.fillRect(u - 6, h - 195, 12, 65);
      }
      sidePipe(ctx, at(13), at(11.9), h - 196, 12, ['#573820', '#bc8144', '#f0ce8e']);
      handwheel(ctx, at(3.5), h - 130, 24, C.red, -1); instrument(ctx, at(3.5), h - 196, 20, 0.45, -1);
      mountedSign(ctx, at(10.6), h - 236, 2.7 * FT, 78, [['THE HUM IS', 19], ['PERFECTLY NORMAL', 17], ['(IF IT STOPS, TELL DORIS)', 9.5, C.red]]);
      for (const gy of [11.9, 13.0]) instrument(ctx, at(gy), h - 196, 24, 0.6 - (gy % 1) * 0.3, -1);
      handwheel(ctx, at(12.45), h - 130, 28, C.gold, -1);
      cutWest(ctx, scene.room, h); paintDoorFrame(ctx, scene.room, h, { jamb: '#54685e', lintel: '#20362e', ink: C.gold, trim: C.gold });
    });
    this.needle = scene.add.graphics().setDepth(-4940);
    yield;

    // The pool: water, the curb round it, then its railing in two halves, cut in slices so he
    // passes behind the near one and in front of the far one.
    const p = iso(POOL.gx, POOL.gy), pool = paintPool(rng(19));
    put(scene, 'reactorPool', pool.c);
    const water = scene.add.image(p.x, p.y, 'reactorPool').setOrigin(0.5, pool.oy / pool.c.height).setDepth(-8800);
    for (const [s, a] of [[1.5, 0.5], [0.7, 0.75]] as const) this.core.push(scene.add.image(p.x, p.y + 44, 'glow').setTint(0x9dffb0).setBlendMode(Phaser.BlendModes.ADD).setScale(s, s * 0.8).setAlpha(a).setDepth(-8790));
    for (let k = 0; k < 14; k++) this.bubbles.push({ img: scene.add.image(p.x, p.y, 'ring').setTint(0xe8fff0).setAlpha(0).setDepth(-8780), x: (rand() - 0.5) * 150, t: rand(), v: 0.12 + rand() * 0.1, s: 0.05 + rand() * 0.09 });
    yield;
    const R = POOL.r + 0.12;
    for (const front of [false, true]) {
      const r = paintRail(R, front), key = front ? 'reactorRailNear' : 'reactorRailFar', n = 10; put(scene, key, r.c);
      for (let k = 0; k < n; k++) {
        const x0 = Math.round((k * r.c.width) / n), x1 = Math.round(((k + 1) * r.c.width) / n), d = Math.min(1, Math.abs((x0 + x1) / 2 - r.c.width / 2) / (R * RX));
        scene.add.image(p.x, p.y, key).setOrigin(0.5, r.oy / r.c.height).setCrop(x0, 0, x1 - x0, r.c.height).setDepth(POOL.gx + POOL.gy + (front ? 1 : -1) * Math.SQRT2 * R * Math.sqrt(1 - d * d)).setPipeline('Light2D');
      }
    }
    yield;
    // Its name, on a plate on the near railing.
    const plate = paintPlate('REACTOR No. 1', 190, 46); put(scene, 'reactorPlate', plate);
    const pp = iso(POOL.gx - 0.15, POOL.gy + R); scene.add.image(pp.x, pp.y - 36, 'reactorPlate').setDepth(POOL.gx + POOL.gy + R * 1.42 + 0.02).setPipeline('Light2D');
    round(scene, POOL.gx, POOL.gy, R - 0.08); // (a hair inside the rail, or it catches him between two tiles on its left)
    yield;
    const two = paintCapped(); put(scene, 'reactorTwo', two.c);
    const q = iso(TWO.gx, TWO.gy); const lid = scene.add.image(q.x, q.y, 'reactorTwo').setOrigin(0.5, two.oy / two.c.height).setDepth(TWO.gx + TWO.gy).setPipeline('Light2D');
    round(scene, TWO.gx, TWO.gy, TWO.r);

    // Light: up through the floor and out of the pool; a plain lamp at each door.
    const lamps = [scene.addLamp({ x: p.x, y: p.y }, p, 0x7dffa0, { radius: 720, intensity: 1.5, pool: 4.2, poolAlpha: 0.2, halo: false, pulse: true })];
    for (const [gx, gy] of [[2.4, 2.2], [12.6, 6.6], [3.0, 12.2]]) { const f = iso(gx, gy); lamps.push(scene.addLamp({ x: f.x, y: f.y }, f, 0x66f08a, { radius: 480, intensity: 0.75, pool: 2.6, poolAlpha: 0.09, halo: false, pulse: true })); }
    const n = iso(10.9, 1.1), w = iso(1.1, 5.5);
    for (const f of [n, w]) lamps.push(scene.addLamp({ x: f.x, y: f.y - 190 }, f, 0xfff0cc, { radius: 340, intensity: 0.9, pool: 1.6, poolAlpha: 0.14, halo: false, steady: true }));
    scene.add.particles(p.x, p.y - 100, 'mote', {
      x: { min: -560, max: 560 }, y: { min: -180, max: 330 }, lifespan: 7000, speedY: { min: -16, max: -5 }, speedX: { min: -3, max: 3 },
      alpha: { start: 0, end: 0, ease: (t: number) => Math.sin(t * Math.PI) * 0.6 }, scale: { min: 0.3, max: 0.8 }, frequency: 90, tint: [0xa8ffb8, 0x7dffa0], blendMode: Phaser.BlendModes.ADD,
    }).setDepth(4600);
    yield;
    this.controls = new Controls(scene);
    yield;
    const life = new ReactorLife(scene, { gx: POOL.gx, gy: POOL.gy, r: R }, water, lid);
    yield* life.build(); life.takeLamps(lamps); this.life = life;
    if (__FISHING__ && fishing()) { const r = this.railing = new Railing(scene, () => life.act('swim'), { picture: pool.c, water, at: { x: pool.c.width / 2, y: pool.oy - POOL.curb, rx: POOL.r * RX - 17, ry: POOL.r * RY - 12 }, core: this.core, lamp: lamps[0] }); yield; yield* r.build(); this.view = (dt, at) => r.view(dt, at); }
  }

  rad(p: { x: number; y: number }) { return 0.3 + 2.6 / (Math.max(0, Math.hypot(p.x - POOL.gx, p.y - POOL.gy) - POOL.r) + 1.4) + Math.random() * 0.05; }

  update(dt: number, time: number) {
    this.controls?.update(dt, time);
    this.life?.update(dt, time);
    if (__FISHING__) this.railing?.update(dt, time);
    const k = 0.5 + 0.5 * Math.sin(time / 1300), more = this.life?.surge ?? 0;
    this.glow.setAlpha((0.84 + 0.16 * k) * (1 - 0.5 * (this.life?.dark ?? 0)));
    this.core[0].setAlpha(0.4 + 0.14 * k + 0.3 * more); this.core[1].setAlpha(0.6 + 0.2 * k + 0.2 * more + 0.04 * Math.sin(time / 70));
    const p = iso(POOL.gx, POOL.gy);
    for (const b of this.bubbles) {
      if (__FISHING__ && this.railing && this.railing.bubbles < 0.05) { b.img.setAlpha(0); continue; } // (hush: somebody is passing)
      b.t += dt * b.v; if (b.t >= 1) {
        if (b.s > .11) reactorSound()?.bubble(b.s);
        b.t = 0; b.x = (Math.random() - 0.5) * 190;
      }
      const y = 66 - b.t * 88, s = b.s * (0.5 + b.t * 0.7);
      b.img.setPosition(p.x + b.x * (0.6 + b.t * 0.4) + Math.sin(time / 500 + b.v * 90) * 4, p.y + y).setScale(s, b.t > 0.93 ? s * 0.6 : s).setAlpha(Math.min(0.75, b.t * 5, (1 - b.t) * 12));
      if (__FISHING__ && this.railing) b.img.setAlpha(b.img.alpha * this.railing.bubbles);
    }
    // The dial: happily at CHEERFUL.
    const a = -0.62 + 0.09 * Math.sin(time / 800) + 0.04 * Math.sin(time / 170), at = (r: number, t: number) => { const q = iso(DIAL.u + (Math.cos(t) * r) / FT, 0); return new Phaser.Math.Vector2(q.x, q.y - DIAL.z - 12 - Math.sin(t) * -r); };
    const g = this.needle.clear(), c = at(0, 0), e = at(DIAL.r * 0.74, a);
    g.lineStyle(4, 0x1a1a18).lineBetween(c.x, c.y, e.x, e.y).fillStyle(0xc8432b).fillCircle(c.x, c.y, 6);
  }
}

/** A round thing in the way, as strips. */
function round(scene: BunkerScene, gx: number, gy: number, r: number) {
  const n = 9; for (let k = 0; k < n; k++) { const a = -1 + (k + 0.5) * (2 / n), y0 = gy + (-1 + (k * 2) / n) * r, half = Math.sqrt(1 - a * a) * r; scene.solids.push({ x0: gx - half, y0, x1: gx + half, y1: y0 + (2 * r) / n }); }
}

// ---------- floor and walls ----------

function paintDeep(ctx: Ctx, rand: () => number) {
  ctx.fillStyle = '#0c2a1a'; ctx.fillRect(0, 0, W * U, H * U);
  const x = POOL.gx * U, y = POOL.gy * U, g = ctx.createRadialGradient(x, y, 60, x, y, 1050);
  g.addColorStop(0, '#d8ffb8'); g.addColorStop(0.25, '#7cf08a'); g.addColorStop(0.6, '#2fa860'); g.addColorStop(1, '#14603c'); ctx.fillStyle = g; ctx.fillRect(0, 0, W * U, H * U);
  // Things down there: beams, pipes, the backs of other catwalks.
  for (let n = 0; n < 9; n++) { const v = 40 + rand() * (n % 2 ? W : H) * U; ctx.fillStyle = `rgba(6,30,20,${0.35 + rand() * 0.2})`; if (n % 2) ctx.fillRect(v, 0, 22 + rand() * 40, H * U); else ctx.fillRect(0, v, W * U, 22 + rand() * 40); }
}

function paintGrating(ctx: Ctx) {
  // Bars across each tile, left open between; a frame round every panel of two by two.
  for (let x = 0; x < W * U; x += 25) { ctx.fillStyle = '#4a5c54'; ctx.fillRect(x, 0, 12, H * U); ctx.fillStyle = '#8ba096'; ctx.fillRect(x, 0, 3, H * U); }
  for (let y = 0; y < H * U; y += 50) { ctx.fillStyle = '#56685f'; ctx.fillRect(0, y, W * U, 8); ctx.fillStyle = '#93a89d'; ctx.fillRect(0, y, W * U, 2.5); }
  for (let x = 0; x <= W * U; x += 200) { ctx.fillStyle = '#34443d'; ctx.fillRect(x - 9, 0, 18, H * U); ctx.fillStyle = '#7f958a'; ctx.fillRect(x - 9, 0, 3, H * U); }
  for (let y = 0; y <= H * U; y += 200) { ctx.fillStyle = '#34443d'; ctx.fillRect(0, y - 9, W * U, 18); ctx.fillStyle = '#7f958a'; ctx.fillRect(0, y - 9, W * U, 3); }
  // Solid plate where people walk: from each door to the pool, and round it, edged in gold.
  const plate = (path: () => void) => { ctx.save(); ctx.beginPath(); path(); ctx.fillStyle = '#66786f'; ctx.fill('evenodd'); ctx.clip('evenodd'); for (let x = 0; x < W * U; x += 26) for (let y = 0; y < H * U; y += 26) { const k = (x + y) / 26 % 2; ctx.fillStyle = 'rgba(210,230,218,0.2)'; ctx.fillRect(x + 4, y + 8, k ? 15 : 5, k ? 5 : 15); } ctx.restore(); ctx.beginPath(); path(); ctx.strokeStyle = C.gold; ctx.lineWidth = 7; ctx.stroke(); };
  plate(() => { ctx.rect(10.05 * U, 0, 1.7 * U, 6.3 * U); }); plate(() => { ctx.rect(0, 4.65 * U, 5.2 * U, 1.7 * U); });
  const x = POOL.gx * U, y = POOL.gy * U; plate(() => { ctx.arc(x, y, (POOL.r + 1.25) * U, 0, Math.PI * 2); ctx.moveTo(x + POOL.r * U, y); ctx.arc(x, y, POOL.r * U, 0, Math.PI * 2); });
  ctx.save(); ctx.translate(10.9 * U, 3.1 * U); text(ctx, 'MIND THE GLOW', 0, 0, 15, '#1e2c26'); ctx.restore();
  // The catwalk overhead throws its shadow across.
  ctx.fillStyle = 'rgba(4,14,9,0.28)'; ctx.fillRect(0, 2.05 * U, W * U, 0.9 * U); for (let k = 0; k < W; k += 1) ctx.fillRect(k * U, 1.85 * U, 8, 1.3 * U);
}

/** Offset in wall space, towards the corner and up, away from the floor light. */
function instrument(ctx: Ctx, x: number, y: number, r: number, at: number, side = 1) {
  ctx.save();
  const disc = (dx: number, dy: number, radius: number, col: string | CanvasGradient) => {
    ctx.beginPath(); ctx.arc(x + dx * side, y + dy, radius, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill();
  };
  disc(9, -11, r + 6, 'rgba(2,17,13,.47)');
  disc(6, -6, r + 5, '#112620');
  const casework = finish(ctx, [x, y - r], [x, y + r], '#1a2925', '#55655d', '#2a3833', '#9caf88');
  for (let j = 5; j >= 0; j--) disc(j, -j, r + 4, casework);
  gauge(ctx, x, y, r, at); bezel(ctx, x, y, r);
  stud(ctx, [x, y], 2.1); ctx.restore();
}

function riser(ctx: Ctx, x: number, top: number, end: number, w: number, tones: [string, string, string], step: number) {
  ctx.save();
  const [dark, mid, hi] = tones, left = x - w / 2;
  ctx.fillStyle = 'rgba(5,20,16,.44)'; ctx.fillRect(left - 9, top, w + 19, end - top - 8);
  downPipe(ctx, x, top, end, w, tones, step);
  for (let y = top + step / 2; y < end - 6; y += step) {
    ctx.fillStyle = finish(ctx, [x, y - 25], [x, y - 5], 'rgba(0,0,0,0)', 'rgba(5,16,11,.65)');
    ctx.fillRect(left, y - 25, w, 20);
    ctx.fillStyle = '#10251f'; ctx.fillRect(left - 6, y - 9, w + 12, 17);
    ctx.fillStyle = finish(ctx, [left - 5, y], [left + w + 5, y], dark, hi, mid, dark, '#182823');
    ctx.fillRect(left - 5, y - 8, w + 10, 13);
    ctx.fillStyle = '#162d26'; ctx.fillRect(left - 5, y - 2, w + 10, 2);
    ctx.fillStyle = '#a2d698'; ctx.fillRect(left - 5, y + 5, w + 10, 1.8);
    for (const u of [-.43, .33]) stud(ctx, [x + u * w, y + 1], 3);
  }
  ctx.restore();
}

function mountedSign(ctx: Ctx, x: number, y: number, w: number, h: number, lines: [string, number, string?][]) {
  ctx.save(); ctx.fillStyle = 'rgba(9,20,15,.55)'; ctx.fillRect(x - 5, y - 9, w + 8, h + 9);
  ctx.fillStyle = '#24332d'; ctx.fillRect(x - 3, y - 4, w + 6, h + 8);
  signPlate(ctx, x, y, w, h, lines);
  ctx.fillStyle = finish(ctx, [x, y], [x, y + h], 'rgba(108,58,20,.24)', 'rgba(255,255,255,.06)', 'rgba(173,243,153,.19)');
  ctx.fillRect(x + 3, y + 3, w - 6, h - 6);
  for (const u of [x + 8, x + w - 8]) for (const v of [y + 8, y + h - 8]) stud(ctx, [u, v], 2.3);
  ctx.restore();
}

function paintWall(ctx: Ctx, w: number, h: number, rand: () => number) {
  ctx.fillStyle = '#3f6a5e'; ctx.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 105) for (let y = 0; y < h; y += 88) { const v = rand() * 12 - 6; ctx.fillStyle = `rgb(${68 + v},${112 + v},${99 + v})`; ctx.fillRect(x + 1.5, y + 1.5, 102, 85); ctx.fillStyle = 'rgba(220,255,235,0.14)'; ctx.fillRect(x + 1.5, y + 1.5, 102, 2); for (const [a, b] of [[8, 8], [96, 8], [8, 79], [96, 79]]) { ctx.fillStyle = '#203a33'; ctx.beginPath(); ctx.arc(x + a, y + b, 2.2, 0, Math.PI * 2); ctx.fill(); } }
  for (let n = 0; n < w / 24; n++) { ctx.fillStyle = `rgba(${rand() < 0.5 ? '140,70,30' : '10,30,24'},${rand() * 0.25})`; ctx.fillRect(rand() * w, rand() * h, 3 + rand() * 10, 16 + rand() * 60); }
  ctx.fillStyle = C.gold; ctx.fillRect(0, h - 100, w, 13); ctx.fillStyle = 'rgba(255,240,200,0.4)'; ctx.fillRect(0, h - 100, w, 2);
  // Catwalks, high up, one over another, with their railings; the light from below throws them onto the wall.
  for (const y of [h - 300, h - 392]) {
    ctx.fillStyle = 'rgba(4,20,14,0.4)'; ctx.fillRect(0, y - 26, w, 18); for (let x = 12; x < w; x += 52) ctx.fillRect(x, y - 66, 6, 42);
    ctx.strokeStyle = '#22362f'; ctx.lineWidth = 4; for (const r of [0, -16, -32]) { ctx.beginPath(); ctx.moveTo(0, y + r); ctx.lineTo(w, y + r); ctx.stroke(); } for (let x = 0; x < w; x += 52) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 34); ctx.stroke(); }
    for (let x = 0; x < w; x += 52) {
      ctx.fillStyle = '#172922'; ctx.fillRect(x - 4, y - 6, 9, 22);
      ctx.fillStyle = '#80aa89'; ctx.fillRect(x - 2, y - 33, 1.6, 31);
      ctx.beginPath(); ctx.moveTo(x - 2, y + 10); ctx.lineTo(x + 23, y + 10); ctx.lineTo(x - 2, y + 31);
      ctx.fillStyle = '#142922'; ctx.fill();
    }
    ctx.fillStyle = '#2c443b'; ctx.fillRect(0, y, w, 11); ctx.fillStyle = '#8fd8a0'; ctx.fillRect(0, y + 9, w, 3);
  }
  const g = ctx.createLinearGradient(0, h, 0, h - 260); g.addColorStop(0, 'rgba(130,255,150,0.45)'); g.addColorStop(0.3, 'rgba(110,240,140,0.2)'); g.addColorStop(1, 'rgba(110,240,140,0)'); ctx.fillStyle = g; ctx.fillRect(0, h - 260, w, 260);
  const d = ctx.createLinearGradient(0, 0, 0, h * 0.5); d.addColorStop(0, 'rgba(3,12,9,0.85)'); d.addColorStop(1, 'rgba(3,12,9,0)'); ctx.fillStyle = d; ctx.fillRect(0, 0, w, h * 0.5);
  ctx.fillStyle = '#16281f'; ctx.fillRect(0, h - 10, w, 10);
}

/** RADIATION LEVEL: a big brass dial, most of it given over to CHEERFUL. */
function dial(ctx: Ctx, x: number, y: number, r: number) {
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.arc(x + 5, y + 6, r + 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b8892e'; ctx.beginPath(); ctx.arc(x, y, r + 9, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#ffe0a0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, r + 7, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#f6eed6'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  const cy = y + 12; // (the needle's middle)
  for (const [a, b, col] of [[-Math.PI * 0.97, -Math.PI * 0.72, '#c9c3ad'], [-Math.PI * 0.72, -Math.PI * 0.5, '#f0a83a'], [-Math.PI * 0.5, -Math.PI * 0.03, '#7ccf4a']] as const) { ctx.strokeStyle = col; ctx.lineWidth = 11; ctx.beginPath(); ctx.arc(x, cy, r * 0.72, a, b); ctx.stroke(); }
  bezel(ctx, x, y, r);
  for (let j = 0; j < 12; j++) {
    const a = j * Math.PI / 6;
    stud(ctx, [x + Math.cos(a) * (r + 6), y + Math.sin(a) * (r + 6)], 2);
  }
  text(ctx, 'DULL', x - r * 0.46, cy - 4, 6.5, '#7a7462'); text(ctx, 'RADIATION', x, cy - r * 0.95 + 2, 9, C.teal);
  mountedSign(ctx, x - 82, y + r - 18, 164, 50, [['RADIATION LEVEL:', 12], ['CHEERFUL', 20, '#2f7a2a']]);
}

// ---------- the pool ----------

function paintPool(rand: () => number) {
  const rx = POOL.r * RX, ry = POOL.r * RY, pad = 14, { c, ctx } = fineCanvas(rx * 2 + pad * 2, ry * 2 + POOL.curb + pad * 2), x = c.width / 2, oy = pad + POOL.curb + ry, top = oy - POOL.curb;
  const ell = (cx: number, cy: number, a: number, b: number) => { ctx.beginPath(); ctx.ellipse(cx, cy, a, b, 0, 0, Math.PI * 2); };
  // The curb: its outside, then its rim.
  ctx.fillStyle = '#8f9a88'; ctx.beginPath(); ctx.ellipse(x, oy, rx, ry, 0, 0, Math.PI); ctx.lineTo(x - rx, top); ctx.ellipse(x, top, rx, ry, 0, Math.PI, 0, true); ctx.fill();
  for (let k = 0; k < 26; k++) { const a = (k / 26) * Math.PI, px = x + Math.cos(a) * rx; ctx.fillStyle = k % 2 ? C.gold : '#1c1c18'; ctx.beginPath(); const b = ((k + 1) / 26) * Math.PI; ctx.moveTo(px, oy + Math.sin(a) * ry - 3); ctx.lineTo(x + Math.cos(b) * rx, oy + Math.sin(b) * ry - 3); ctx.lineTo(x + Math.cos(b) * rx, oy + Math.sin(b) * ry - 13); ctx.lineTo(px, oy + Math.sin(a) * ry - 13); ctx.fill(); }
  ctx.fillStyle = '#d4dcc8'; ell(x, top, rx, ry); ctx.fill();
  const ix = rx - 17, iy = ry - 12; ctx.save(); ell(x, top, ix, iy); ctx.clip();
  // Down through the water: the tiled wall on the far side, ring by ring, to the floor of it.
  for (let z = 0; z <= POOL.deep; z += 2) { const k = z / POOL.deep, sh = Math.floor(z / 16) % 2; ctx.fillStyle = `rgb(${Math.round(116 - 60 * k + sh * 8)},${Math.round(206 - 40 * k + sh * 8)},${Math.round(190 - 50 * k + sh * 8)})`; ell(x, top + z * 0.72, ix, iy); ctx.fill(); }
  for (let k = -9; k < 10; k++) { const a = -Math.PI / 2 + k * 0.17; ctx.strokeStyle = 'rgba(20,90,80,0.3)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * ix, top + Math.sin(a) * iy); ctx.lineTo(x + Math.cos(a) * ix, top + Math.sin(a) * iy + POOL.deep * 0.72); ctx.stroke(); }
  const by = top + POOL.deep * 0.72, bg = ctx.createRadialGradient(x, by - 10, 10, x, by, ix); bg.addColorStop(0, '#eaffd0'); bg.addColorStop(0.3, '#9dffa0'); bg.addColorStop(1, 'rgba(50,160,120,0)'); ctx.fillStyle = bg; ell(x, by, ix, iy); ctx.fill();
  // The core: a round crown of rods, white-hot between.
  const cy = by - 6; ctx.fillStyle = '#1e4a3c'; ell(x, cy + 4, 78, 44); ctx.fill();
  const rods: [number, number][] = []; for (let i = -4; i <= 4; i++) for (let j = -3; j <= 3; j++) { const u = i * 16 + (j % 2 ? 8 : 0), v = j * 11; if ((u / 72) ** 2 + (v / 40) ** 2 < 1) rods.push([u, v]); }
  for (const [u, v] of rods.sort((a, b) => a[1] - b[1])) { const px = x + u, py = cy + v, g = ctx.createLinearGradient(0, py - 46, 0, py); g.addColorStop(0, '#fdfff0'); g.addColorStop(0.4, '#c8ff9a'); g.addColorStop(1, '#4ad06a'); ctx.fillStyle = g; ctx.fillRect(px - 4.5, py - 44, 9, 44); ctx.fillStyle = '#2c5c48'; ctx.beginPath(); ctx.ellipse(px, py - 44, 5.5, 3.4, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#f0c860'; ctx.beginPath(); ctx.ellipse(px, py - 45, 3, 1.8, 0, 0, Math.PI * 2); ctx.fill(); }
  // The water's surface: clear, a few slow lines of light.
  ctx.fillStyle = 'rgba(150,255,220,0.1)'; ell(x, top + 5, ix, iy); ctx.fill();
  for (let n = 0; n < 26; n++) { const a = rand() * Math.PI * 2, r = 0.45 + rand() * 0.5, l = 14 + rand() * 34, px = x + Math.cos(a) * ix * r, py = top + 5 + Math.sin(a) * iy * r; ctx.strokeStyle = `rgba(240,255,248,${0.2 + rand() * 0.35})`; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(px - l, py); ctx.quadraticCurveTo(px, py - 5, px + l, py); ctx.stroke(); }
  ctx.restore();
  ctx.strokeStyle = 'rgba(20,50,40,0.6)'; ctx.lineWidth = 3; ell(x, top, ix, iy); ctx.stroke();
  return { c, oy };
}

/** Half of the round railing: posts and two rails, yellow. */
function paintRail(r: number, front: boolean) {
  const rx = r * RX, ry = r * RY, pad = 10, { c, ctx } = fineCanvas(rx * 2 + pad * 2, ry * 2 + POOL.rail + pad * 2), x = c.width / 2, oy = pad + POOL.rail + ry, [a0, a1] = front ? [0, Math.PI] : [Math.PI, Math.PI * 2];
  const n = 9; for (let k = 0; k <= n; k++) { const a = a0 + ((a1 - a0) * k) / n, px = x + Math.cos(a) * rx, py = oy + Math.sin(a) * ry; ctx.fillStyle = '#7a5418'; ctx.fillRect(px - 3.5, py - POOL.rail, 7, POOL.rail); ctx.fillStyle = '#f4c050'; ctx.fillRect(px - 3.5, py - POOL.rail, 3, POOL.rail); ctx.fillStyle = '#3a4a42'; ctx.fillRect(px - 6, py - 4, 12, 5); }
  for (const z of [POOL.rail * 0.52, POOL.rail]) for (const [col, w, d] of [['#7a5418', 7, 1], ['#f0b040', 5, 0], ['#ffe09a', 1.8, -1.4]] as const) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.ellipse(x, oy - z + d, rx, ry, 0, a0, a1); ctx.stroke(); }
  return { c, oy };
}

/** A name plate, seen along gx. */
function paintPlate(s: string, w: number, h: number) {
  const k = HW / FT, sl = (HH / HW) * k, { c, ctx } = fineCanvas(w * k, h + w * sl); ctx.setTransform(k, sl, 0, 1, 0, 0);
  ctx.fillStyle = '#181d16'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = finish(ctx, [0, 0], [w, h], '#614323', '#ffdf8b', '#86612d', '#f3c769', '#6a4118');
  ctx.fillRect(1, 1, w - 4, h - 5);
  ctx.fillStyle = '#493416'; ctx.fillRect(4, 4, w - 10, h - 11);
  ctx.fillStyle = finish(ctx, [0, 4], [0, h - 6], '#9e6a26', '#f5d480', '#e2b652', '#ffdf86');
  ctx.fillRect(6, 6, w - 14, h - 15);
  for (const u of [9, w - 12]) for (const v of [9, h - 12]) stud(ctx, [u, v], 1.9);
  text(ctx, '', 0, 0, h * .46, '#1c2a24');
  ctx.fillText(s, w / 2 - 1, h / 2 - 1, w - 28);
  return c;
}

/** No. 2: a lower, smaller base with a bolted lid, waiting. */
function paintCapped() {
  const rx = TWO.r * RX, ry = TWO.r * RY, pad = 16, { c, ctx } = fineCanvas(rx * 2 + pad * 2, ry * 2 + TWO.h + pad * 2 + 46), x = c.width / 2, oy = pad + 20 + TWO.h + ry, top = oy - TWO.h;
  const ell = (cy: number, k: number) => { ctx.beginPath(); ctx.ellipse(x, cy, rx * k, ry * k, 0, 0, Math.PI * 2); };
  const metal = finish(ctx, [x - rx, top], [x + rx, top], '#222f2e', '#66847a', '#a4b6a4', '#566e63', '#2c463f', '#172d29');
  ctx.fillStyle = 'rgba(0,12,8,.62)'; ell(oy + 5, 1.09); ctx.fill();
  ctx.fillStyle = metal; ell(oy, 1); ctx.fill(); ctx.fillRect(x - rx, top, rx * 2, TWO.h);
  const course = (cy: number, k: number, width: number, stroke: string | CanvasGradient) => {
    ctx.beginPath(); ctx.ellipse(x, cy, rx * k, ry * k, 0, 0, Math.PI);
    ctx.lineWidth = width; ctx.strokeStyle = stroke; ctx.stroke();
  };
  course(oy, 1, 5, '#172920'); course(oy + 1, 1, 1.6, '#92c183');
  for (let k = 0; k < 18; k++) {
    const a = k * Math.PI / 18, b = (k + 1) * Math.PI / 18;
    ctx.fillStyle = k % 2 ? C.gold : '#1c1c18'; ctx.beginPath();
    for (const [t, z] of [[a, 5], [b, 5], [b, 14], [a, 14]]) ctx.lineTo(x + Math.cos(t) * rx, oy + Math.sin(t) * ry - z);
    ctx.fill();
  }
  course(top + 8, 1, 7, '#162920'); course(top + 5, 1, 5, metal);
  course(top + 7, 1, 1.5, '#a4c393');
  ctx.fillStyle = '#263a34'; ell(top, 1); ctx.fill();
  ctx.fillStyle = metal; ell(top - 2, .98); ctx.fill();
  ctx.fillStyle = '#12201d'; ell(top - 2, .91); ctx.fill();
  ctx.fillStyle = metal; ell(top - 4, .89); ctx.fill();
  ctx.fillStyle = finish(ctx, [x - 56, top - 46], [x + 44, top + 46], '#9aaba0', '#688078', '#435750', '#839a82');
  ell(top - 9, .88); ctx.fill();
  ctx.fillStyle = '#1b302a'; ell(top - 9, .61); ctx.fill();
  ctx.fillStyle = '#728d7d'; ell(top - 7, .56); ctx.fill();
  ctx.fillStyle = finish(ctx, [x, top - 43], [x, top + 24], '#32493f', '#687c71', '#8ea690');
  ell(top - 11, .55); ctx.fill();
  const rand = rng(137);
  for (let i = 0; i < 135; i++) {
    const a = rand() * Math.PI * 2, k = .15 + .7 * rand();
    ctx.fillStyle = i % 3 ? 'rgba(36,29,12,.23)' : 'rgba(230,248,197,.45)';
    ctx.fillRect(x + Math.cos(a) * rx * k, top - 10 + Math.sin(a) * ry * k, rand() * 5, 1.2);
  }
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6, u = x + Math.cos(a) * rx * .745, v = top - 9 + Math.sin(a) * ry * .745;
    ctx.fillStyle = '#192c27'; ctx.beginPath(); ctx.ellipse(u, v, 7, 5, 0, 0, 7); ctx.fill();
    for (const z of [2, 5]) {
      ctx.fillStyle = z === 2 ? '#33443e' : '#afbdab'; ctx.beginPath();
      for (let j = 0; j < 6; j++) ctx.lineTo(u + Math.cos(j * Math.PI / 3) * 5.3, v - z + Math.sin(j * Math.PI / 3) * 4);
      ctx.fill();
    }
    ctx.fillStyle = '#51665a'; ctx.fillRect(u - 2, v - 6, 4, 2);
  }
  // The dog wheel sits high enough to get a gloved hand underneath.
  ctx.save(); ctx.translate(x, top - 24); ctx.scale(1, ry / rx);
  ctx.fillStyle = 'rgba(7,18,14,.47)'; ctx.beginPath(); ctx.ellipse(2, 16, 25, 24, 0, 0, 7); ctx.fill();
  ctx.fillStyle = finish(ctx, [-7, 0], [7, 0], '#21332e', '#9daba0', '#36493d');
  ctx.fillRect(-7, 0, 14, 19);
  handwheel(ctx, 0, 0, 22); ctx.restore();
  // Stand-offs keep the projecting ends of the plate off the curved skirt.
  for (const k of [-1, 1]) {
    const u = x - rx * .36 + k * 38, v = oy + ry * .62 - 6 + k * 27;
    ctx.strokeStyle = '#1c2b22'; ctx.lineWidth = 8; ctx.beginPath();
    ctx.moveTo(u, v); ctx.lineTo(u + 10, v - 19); ctx.stroke();
    ctx.strokeStyle = '#adac78'; ctx.lineWidth = 2; ctx.stroke();
  }
  const p = paintPlate('No. 2 · RESERVED', 132, 32); ctx.drawImage(p, x - rx * 0.36 - p.width / 2, oy + ry * 0.62 - p.height / 2 - 6);
  return { c, oy };
}
