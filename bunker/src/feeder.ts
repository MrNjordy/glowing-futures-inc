import { fineCanvas } from './fine';
import Phaser from 'phaser';
import type { BunkerScene } from './BunkerScene';
import { C, text } from './decor';
import { type Pt, box, canvas, onFront, put, rng, standing } from './draw';
import { HH, HW, iso } from './iso';
import { onHappening, panel, service } from './site';
import { audio, masterOutput, soundOn } from './sound';
import { gauge } from './works';

// The mixing tank in Hydroponics, on the clear floor by the way in from the Rail Tunnel: where
// liquidity is put on the line, hazard pay is claimed and LP is taken out. This file is only how
// it looks and how it reacts; what it does is one line, service('farm'), and the website opens
// the tank's panel over the room (website/bunker-entrance.js).
//
// A mossy tiled cabinet with brass on it: a glass of ETH and a glass of CAPS, piped into a big
// glass tank of glowing plant feed. When something goes through, the red wheel turns, the tank
// boils up and brightens, and it gurgles.
//
// It keeps clear of the staff's way (gx 15.5, and gy 1.5 to the east door).

/** Where it stands and the ground it covers, in tiles; he stands at `spot`, in front of it. */
export const TANK = { gx: 16.95, gy: 4.25, w: 2.6, h: 0.9, spot: { x: 18.0, y: 6.05 } };
const TOP = 52, TALL = 158, PAD = 14, FT = 70;
const BIG = { u: 1.86, v: 0.45, r: 0.36, z0: TOP + 6, z1: TOP + 74, level: 0.86 };
const BRASS: [string, string, string] = ['#e8c878', '#b8842e', '#6e4a16'];
const TURNS = 5; // drawings of the wheel, from one spoke to the next

type P3 = (u: number, v: number, z?: number) => Pt;
const SQ = Math.SQRT2;

/** An upright round thing from z0 to z1, shaded across: `cols` dark, mid, light. */
export function drum(ctx: CanvasRenderingContext2D, P: P3, u: number, v: number, r: number, z0: number, z1: number, [dark, mid, hi]: [string, string, string], top?: string) {
  const [x, y] = P(u, v, 0), rx = r * HW * SQ, ry = r * HH * SQ, g = ctx.createLinearGradient(x - rx, 0, x + rx, 0);
  g.addColorStop(0, mid); g.addColorStop(0.28, hi); g.addColorStop(0.6, mid); g.addColorStop(1, dark);
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y - z0, rx, ry, 0, 0, Math.PI); ctx.lineTo(x - rx, y - z1); ctx.ellipse(x, y - z1, rx, ry, 0, Math.PI, 0, true); ctx.closePath(); ctx.fill();
  ctx.fillStyle = top ?? hi; ctx.beginPath(); ctx.ellipse(x, y - z1, rx, ry, 0, 0, 7); ctx.fill();
}
/** A glass with something in it, between a brass foot and a brass lid. */
function glass(ctx: CanvasRenderingContext2D, P: P3, u: number, v: number, r: number, z0: number, z1: number, level: number, cols: [string, string, string], top: string) {
  const [x, y] = P(u, v, 0), rx = r * HW * SQ, lz = z0 + (z1 - z0) * level;
  drum(ctx, P, u, v, r + 0.045, z0 - 6, z0, [BRASS[2], BRASS[1], BRASS[0]]);
  drum(ctx, P, u, v, r, z0, z1, ['rgba(20,44,40,.8)', 'rgba(60,100,92,.55)', 'rgba(210,240,230,.55)']);
  drum(ctx, P, u, v, r * 0.93, z0, lz, cols, top);
  ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(x - rx * 0.62, y - z1 + 8, Math.max(2, rx * 0.12), (z1 - z0) * 0.72);
  ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillRect(x + rx * 0.62, y - z1 + 12, Math.max(1.5, rx * 0.07), (z1 - z0) * 0.6);
  drum(ctx, P, u, v, r + 0.045, z1, z1 + 7, [BRASS[2], BRASS[1], BRASS[0]]);
}
export function pipe(ctx: CanvasRenderingContext2D, pts: Pt[], w: number) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [col, d, off] of [['#4a300c', w + 2.5, 0], ['#b8842e', w, 0], ['#f2d48a', w * 0.32, -w * 0.2]] as const) {
    ctx.strokeStyle = col; ctx.lineWidth = d; ctx.beginPath(); for (const [x, y] of pts) ctx.lineTo(x + off, y + off); ctx.stroke();
  }
}

function paintTank() {
  const { w, h } = TANK, s = standing(w, h, TALL, PAD), { ctx, P } = s, rand = rng(97);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); for (const p of [P(0, h), P(w + 0.1, 0.1), P(w + 0.12, h + 0.12), P(0.05, h + 0.14)]) ctx.lineTo(...p); ctx.fill();
  box(ctx, P, 0.05, 0.05, w - 0.05, h - 0.05, 0, 7, ['#24443a', '#1c382f', '#132820']);
  box(ctx, P, 0, 0, w, h, 7, TOP - 5, ['#d8e4d6', '#c9d8c9', '#8fa593']);
  // Its front: the room's white tiles, gone green at the joints.
  onFront(ctx, P, h, () => {
    ctx.fillStyle = '#5f8a62'; ctx.fillRect(0, -TOP + 5, w * FT, TOP - 12);
    for (let x = 0; x < w * FT - 2; x += 20.2) for (let y = -TOP + 5; y < -8; y += 20) { const v = rand() * 16 - 8; ctx.fillStyle = `rgb(${214 + v},${225 + v},${213 + v})`; ctx.fillRect(x + 1, y + 1, 18.2, 18); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(x + 1, y + 1, 18.2, 1.6); }
    gauge(ctx, 166, -27, 9, 0.62);
  });
  // The top: brass, with a lip.
  box(ctx, P, -0.04, -0.03, w + 0.04, h + 0.05, TOP - 5, TOP, BRASS);
  box(ctx, P, 0.05, 0.06, w - 0.05, h - 0.05, TOP - 0.5, TOP, ['#7d9a86', '#5f7a68', '#4a6252']);

  // The pipes over the back, from both glasses into the tank; then the glasses, back to front.
  const at = P as P3, lid = TOP + 60, over = TOP + 84;
  pipe(ctx, [at(0.36, 0.42, lid), at(0.36, 0.42, over), at(BIG.u, 0.42, over), at(BIG.u, 0.42, BIG.z1 + 8)], 6);
  pipe(ctx, [at(0.96, 0.42, lid), at(0.96, 0.42, over)], 6);
  glass(ctx, P, 0.36, 0.45, 0.17, TOP + 6, TOP + 54, 0.74, ['#3a6e9a', '#74b4dc', '#d4f0ff'], '#c4e8fc');
  glass(ctx, P, 0.96, 0.45, 0.17, TOP + 6, TOP + 54, 0.66, ['#a8601a', '#eaa038', '#ffe09a'], '#ffd880');
  for (const [u, name] of [[0.36, 'ETH'], [0.96, 'CAPS']] as const) { // a paper label tied on each
    const [x, y] = P(u, 0.45, TOP + 24); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(x - 13, y + 1, 28, 13); ctx.fillStyle = '#f6edd2'; ctx.fillRect(x - 14, y - 1, 28, 13); text(ctx, name, x, y + 5.8, 9, '#2a1e12');
  }
  glass(ctx, P, BIG.u, BIG.v, BIG.r, BIG.z0, BIG.z1, BIG.level, ['#2c6a26', '#5cb83c', '#c8f47a'], '#d6ff8c');
  const [bx, by] = P(BIG.u, BIG.v, BIG.z1 + 7);
  ctx.fillStyle = '#e8c878'; ctx.beginPath(); ctx.ellipse(bx, by - 2, 17, 9, 0, Math.PI, 0); ctx.ellipse(bx, by - 2, 17, 7, 0, 0, Math.PI); ctx.fill(); ctx.fillStyle = 'rgba(255,250,220,.6)'; ctx.fillRect(bx - 9, by - 9, 7, 2);
  // The feed line, off the end and down into the drain.
  pipe(ctx, [at(w - 0.32, 0.62, TOP + 6), at(w + 0.02, 0.62, TOP + 6), at(w + 0.1, 0.62, TOP), at(w + 0.1, 0.62, 5)], 7);

  // Moss, and something that has rooted in the corner without asking.
  ctx.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 90; i++) { const [x, y] = P(rand() * w, h, 5 + rand() ** 2.4 * 34); ctx.fillStyle = `rgba(${74 + rand() * 40},${124 + rand() * 40},${58 + rand() * 20},${0.25 + rand() * 0.4})`; ctx.beginPath(); ctx.arc(x, y, 1.5 + rand() * 4.5, 0, 7); ctx.fill(); }
  ctx.globalCompositeOperation = 'source-over';
  onFront(ctx, P, h, () => { // (the plate is kept wiped)
    ctx.fillStyle = '#2a1e12'; ctx.fillRect(9, -42, 104, 31); ctx.fillStyle = '#f2e7c8'; ctx.fillRect(11, -40, 100, 27); ctx.strokeStyle = C.gold; ctx.lineWidth = 1.2; ctx.strokeRect(13, -38, 96, 23);
    text(ctx, 'HAZARD PAY', 61, -31, 12, C.red); text(ctx, 'KEEP IT TOPPED UP', 61, -19.5, 7, C.teal);
  });
  const [mx, my] = P(0.1, h - 0.1, TOP);
  for (let k = 0; k < 9; k++) { const a = -Math.PI * (0.05 + 0.1 * k) , l = 9 + rand() * 9, x = mx + Math.cos(a) * l, y = my + Math.sin(a) * l; ctx.strokeStyle = '#3c7a3a'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(x, y); ctx.stroke(); ctx.fillStyle = k % 2 ? '#78c058' : '#57a84a'; ctx.beginPath(); ctx.ellipse(x, y, 4.6, 2.6, a, 0, 7); ctx.fill(); }
  return s;
}

/** The red wheel, on the slant of the cabinet's front, turned `k` of the way to its next spoke. */
function paintWheel(k: number) {
  const { c, ctx } = fineCanvas(40, 48);
  ctx.translate(20, 24); ctx.transform(HW / FT, HH / FT, 0, 1, 0, 0);
  const ring = (col: string, w: number, d: number) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(d, d, 14, 0, 7); for (let i = 0; i < 3; i++) { const a = ((i + k / TURNS) * Math.PI) / 3; ctx.moveTo(d - Math.cos(a) * 14, d - Math.sin(a) * 14); ctx.lineTo(d + Math.cos(a) * 14, d + Math.sin(a) * 14); } ctx.stroke(); };
  ring('rgba(0,0,0,.4)', 4, 2); ring('#7a2014', 5, 0); ring('#dc4a30', 3, 0);
  ctx.fillStyle = '#e8c878'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, 7); ctx.fill();
  return c;
}

export class MixingTank {
  private wheel: Phaser.GameObjects.Image;
  private glow: Phaser.GameObjects.Image;
  private bubbles: { img: Phaser.GameObjects.Image; dx: number; t: number; s: number }[] = [];
  private foot: { x: number; y: number };
  private t = -1;          // seconds since something went through; under 0: ticking over
  private turned = 0;

  constructor(private scene: BunkerScene) {
    const { gx, gy, w, h, spot } = TANK;
    const s = paintTank(); put(scene, 'hydroMix', s.c); for (let k = 0; k < TURNS; k++) put(scene, 'hydroWheel' + k, paintWheel(k));
    const body = scene.prop('hydroMix', gx, gy, w, h, { dy: PAD, solid: true }).setTint(0xdcdcd4);
    const on = (u: number, v: number, z: number) => { const p = iso(gx + u, gy + v); return { x: p.x, y: p.y - z }; };
    const wheel = on(1.86, h, 26); this.wheel = scene.add.image(wheel.x, wheel.y, 'hydroWheel0').setDepth(body.depth + 0.003).setPipeline('Light2D');
    this.foot = on(BIG.u, BIG.v, BIG.z0);
    this.glow = scene.add.image(this.foot.x, this.foot.y - 30, 'glow').setTint(0xa8ff50).setBlendMode(Phaser.BlendModes.ADD).setScale(1.0, 1.15).setAlpha(0.3).setDepth(body.depth + 0.002);
    for (let k = 0; k < 9; k++) this.bubbles.push({ img: scene.add.image(0, 0, 'mote').setTint(0xf0ffc0).setAlpha(0).setDepth(body.depth + 0.001), dx: ((k * 37) % 40) - 20, t: k / 9, s: 0.5 + ((k * 7) % 5) * 0.14 });
    const floor = iso(gx + 1.3, gy + h + 0.5);
    scene.addLamp(on(BIG.u, BIG.v, 90), floor, 0xb8ff70, { radius: 250, intensity: 0.28, pool: 1.0, poolAlpha: 0.06, halo: false, steady: true });
    scene.interact.add({
      name: 'Mixing Tank', kind: 'object', shapes: [body], reach: 1.4, spot: () => spot,
      prompt: () => 'E · See to the mixing tank', verb: () => 'Hazard Pay', use: () => service('farm'),
    });
    onHappening((what) => { if (what.startsWith('farm')) { this.t = 0; gurgle(); } }, scene.life);
  }

  update(dt: number, time: number) {
    // Opened from the Service Desk, or from an address: he's put in front of it.
    if (panel.service === 'farm' && !this.scene.hold && this.scene.distanceTo(TANK.spot) > 1.8) this.scene.stepUp(TANK.spot, 'NW', 'farm');
    if (this.t >= 0 && (this.t += dt) > 4) this.t = -1;
    const up = this.t < 0 ? 0 : Math.min(1, this.t / 0.4) * Math.min(1, (4 - this.t) / 1.6); // 0: ticking over, 1: at the boil
    if (up) { this.turned += dt * 26 * up; this.wheel.setTexture('hydroWheel' + (Math.floor(this.turned) % TURNS)); }
    this.glow.setAlpha(0.26 + 0.06 * Math.sin(time / 900) + 0.6 * up);
    const deep = (BIG.z1 - BIG.z0) * BIG.level;
    for (const b of this.bubbles) {
      b.t += dt * (0.22 + 1.3 * up) * (0.7 + b.s * 0.5); if (b.t > 1) b.t -= 1;
      b.img.setPosition(this.foot.x + b.dx + Math.sin(b.t * 9 + b.dx) * 2, this.foot.y + 10 - b.t * deep).setScale(b.s * (0.6 + b.t * 0.6) * (1 + 0.5 * up)).setAlpha(Math.sin(b.t * Math.PI) * (0.55 + 0.4 * up));
    }
  }
}

/** Water finding its way: a run of rising blips over a low rumble. */
function gurgle() {
  if (!soundOn()) return;
  const a = audio(); if (!a) return;
  const blip = (type: OscillatorType, f0: number, f1: number, at: number, len: number, vol: number) => {
    const t = a.currentTime + at, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(masterOutput(a)); o.start(t); o.stop(t + len + 0.02);
  };
  blip('sine', 70, 95, 0, 1.6, 0.07);
  for (let k = 0; k < 9; k++) blip('sine', 180 + ((k * 53) % 130), 420 + ((k * 97) % 260), 0.12 + k * 0.17, 0.12, 0.05);
}
