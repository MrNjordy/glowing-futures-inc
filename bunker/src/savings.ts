import { fineCanvas } from './fine';
import Phaser from 'phaser';
import type { BunkerScene } from './BunkerScene';
import { C, text } from './decor';
import { type Pt, box, canvas, onFront, poly, put, rng, standing } from './draw';
import { iso } from './iso';
import { onHappening, panel, service } from './site';
import { audio, masterOutput, soundOn } from './sound';

// The savings counter in the Pension Office, in front of the seniority clock: where CAPS are
// staked, USDG is claimed and savings are taken out. This file is only how it looks and how
// it reacts; what it does is one line, service('pension'), and the website opens the savings
// book over the room (website/bunker-entrance.js).
//
// A panelled wooden counter: a brass teller's window with nobody behind it (BACK IN 28 DAYS),
// a green bank lamp, a bell, and the savings book lying open. When something goes through,
// the big rubber stamp comes down on the book and the bell rings.
//
// It keeps clear of the runner (gy 5.6), where the staff and Doris walk.

/** Where it stands and the ground it covers, in tiles; he stands at `spot`, in front of the book. */
export const COUNTER = { gx: 4.1, gy: 2.15, w: 2.9, h: 0.85, spot: { x: 6.05, y: 3.95 } };
const DESK = 56, TOP = DESK + 6, TALL = 150, PAD = 14, FT = 70;
const CAGE = { u0: 0.14, u1: 1.3, v: 0.3, lo: TOP, hi: 134 };
const BOOK = { u: 1.98, v: 0.5, hw: 0.36, hh: 0.22 };

function paintCounter() {
  const { w, h } = COUNTER, s = standing(w, h, TALL, PAD), { ctx, P } = s, rand = rng(41);
  const wood: [string, string, string] = ['#7a4c26', '#5a341a', '#3a1f0e'], dark: [string, string, string] = ['#3a1f0e', '#2a1509', '#1c0d05'];
  const brass: [string, string, string] = ['#e0b862', '#b8842e', '#7a5418'];
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); for (const p of [P(0, h), P(w + 0.1, 0.1), P(w + 0.12, h + 0.12), P(0.05, h + 0.14)]) ctx.lineTo(...p); ctx.fill();
  box(ctx, P, 0.04, 0.05, w - 0.04, h - 0.04, 0, 8, dark);
  box(ctx, P, 0, 0, w, h, 8, DESK, wood);
  // Its front: raised panels, a gold line, the brass plate.
  onFront(ctx, P, h, () => {
    const n = 4, pw = (w * FT) / n;
    for (let i = 0; i < n; i++) {
      const x = i * pw + 6, y = -DESK + 9, ww = pw - 12, hh = DESK - 23;
      ctx.fillStyle = '#3e2210'; ctx.fillRect(x, y, ww, hh);
      ctx.fillStyle = '#6a4022'; ctx.fillRect(x + 3, y + 3, ww - 6, hh - 6);
      ctx.fillStyle = 'rgba(255,215,150,.22)'; ctx.fillRect(x + 3, y + 3, ww - 6, 1.5); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(x + 3, y + hh - 5, ww - 6, 2);
    }
    ctx.fillStyle = C.gold; ctx.fillRect(0, -DESK + 2, w * FT, 3); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(0, -13, w * FT, 2);
    const cx = w * FT / 2;
    ctx.fillStyle = '#3a2408'; ctx.fillRect(cx - 47, -43, 94, 25); ctx.fillStyle = '#c4964a'; ctx.fillRect(cx - 45, -41, 90, 21);
    text(ctx, 'PENSION SAVINGS', cx, -34, 9.5, '#3a2408'); text(ctx, 'PLEASE BE PATIENT', cx, -25, 6.5, '#5a3a10');
  });
  // The top: polished, with a brass edge and a green leather inlay to write on.
  box(ctx, P, -0.04, -0.02, w + 0.04, h + 0.06, DESK, TOP, ['#8a5a30', '#4e2c14', '#3a1f0e']);
  poly(ctx, [P(1.5, 0.16, TOP), P(w - 0.12, 0.16, TOP), P(w - 0.12, h - 0.08, TOP), P(1.5, h - 0.08, TOP)], '#c79a45');
  poly(ctx, [P(1.52, 0.18, TOP), P(w - 0.14, 0.18, TOP), P(w - 0.14, h - 0.1, TOP), P(1.52, h - 0.1, TOP)], '#2f5238');

  // The teller's window: dark inside, brass bars, its blind notice, a gap to pass things under.
  const { u0, u1, v, lo, hi } = CAGE;
  box(ctx, P, u0 - 0.06, v - 0.08, u0 + 0.05, v + 0.05, lo, hi, wood); 
  onFront(ctx, P, v, () => {
    const x0 = (u0 + 0.05) * FT, x1 = (u1 - 0.05) * FT, m = (x0 + x1) / 2;
    ctx.fillStyle = 'rgba(24,14,6,.62)'; ctx.fillRect(x0, -hi, x1 - x0, hi - lo);
    ctx.strokeStyle = '#7a5418'; ctx.lineWidth = 3.4; ctx.beginPath(); for (let x = x0 + 6; x < x1; x += 9.5) { ctx.moveTo(x, -hi); ctx.lineTo(x, -lo - 14); } ctx.stroke();
    ctx.strokeStyle = '#eec063'; ctx.lineWidth = 1.7; ctx.beginPath(); for (let x = x0 + 5.6; x < x1; x += 9.5) { ctx.moveTo(x, -hi); ctx.lineTo(x, -lo - 14); } ctx.stroke();
    ctx.fillStyle = '#d09a3c'; ctx.fillRect(x0, -lo - 16, x1 - x0, 3.5); ctx.fillRect(x0, -hi + 13, x1 - x0, 2.5);
    ctx.save(); ctx.translate(m, -lo - 38); ctx.rotate(-0.04);
    ctx.strokeStyle = '#cbb98a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-18, -13); ctx.lineTo(0, -22); ctx.lineTo(18, -13); ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(-27, -11, 58, 27); ctx.fillStyle = '#f1e6c6'; ctx.fillRect(-29, -13, 58, 27);
    text(ctx, 'BACK IN', 0, -6, 8, '#8a2c1a'); text(ctx, '28 DAYS', 0, 5.5, 13, '#8a2c1a'); ctx.restore();
  });
  box(ctx, P, u1 - 0.05, v - 0.08, u1 + 0.06, v + 0.05, lo, hi, wood);
  box(ctx, P, u0 - 0.1, v - 0.12, u1 + 0.1, v + 0.09, hi, hi + 17, brass);
  onFront(ctx, P, v + 0.09, () => text(ctx, 'SAVINGS', (u0 + u1) / 2 * FT, -hi - 8, 13, '#3a2408'));

  // The bank lamp, behind the book.
  const [lx, ly] = P(1.62, 0.2, TOP);
  ctx.fillStyle = '#b8892e'; ctx.beginPath(); ctx.ellipse(lx, ly, 10, 4.5, 0, 0, 7); ctx.fill(); ctx.fillRect(lx - 1.5, ly - 34, 3, 34);
  ctx.fillStyle = '#1e6a36'; ctx.beginPath(); ctx.moveTo(lx - 23, ly - 31); ctx.quadraticCurveTo(lx, ly - 51, lx + 23, ly - 31); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(200,255,190,.45)'; ctx.fillRect(lx - 13, ly - 40, 11, 2); ctx.fillStyle = '#fff0b8'; ctx.fillRect(lx - 19, ly - 32, 38, 2.5);

  // The savings book, open: green covers, cream pages, ruled lines, a red ribbon.
  const { u, hw, hh } = BOOK, bv = BOOK.v, z = TOP;
  const flat = (a: number, b: number, c: number, d: number, up: number, fill: string) => poly(ctx, [P(a, b, up), P(c, b, up), P(c, d, up), P(a, d, up)], fill);
  flat(u - hw - 0.02, bv - hh + 0.02, u + hw + 0.06, bv + hh + 0.07, z, 'rgba(0,0,0,.35)');
  box(ctx, P, u - hw - 0.03, bv - hh - 0.03, u + hw + 0.03, bv + hh + 0.03, z, z + 2, ['#1f5a3a', '#17432b', '#10301f']);
  box(ctx, P, u - hw, bv - hh, u + hw, bv + hh, z + 2, z + 6, ['#f6edd2', '#d8c99c', '#b8a878']);
  flat(u - 0.03, bv - hh, u, bv + hh, z + 6, 'rgba(120,90,40,.35)'); flat(u, bv - hh, u + 0.05, bv + hh, z + 6, 'rgba(120,90,40,.18)');
  for (let i = 0; i < 6; i++) for (const a of [u - hw + 0.05, u + 0.07]) flat(a, bv - hh + 0.06 + i * 0.06, a + 0.12 + rand() * 0.13, bv - hh + 0.075 + i * 0.06, z + 6, i ? 'rgba(70,90,110,.7)' : '#1f5a3a');
  poly(ctx, [P(u + 0.01, bv - hh, z + 6.5), P(u + 0.04, bv - hh, z + 6.5), P(u + 0.05, bv + hh + 0.1, z + 4), P(u + 0.02, bv + hh + 0.12, z + 4)], '#c8432b');

  // A pen on a chain, the ink pad, the bell.
  box(ctx, P, 2.5, 0.54, 2.7, 0.7, z, z + 4, ['#7a2a1a', '#33302c', '#22201d']);
  const [bx, by] = P(2.58, 0.3, z);
  ctx.fillStyle = '#2a1509'; ctx.beginPath(); ctx.ellipse(bx, by, 11, 5, 0, 0, 7); ctx.fill();
  const g = ctx.createRadialGradient(bx - 4, by - 9, 1, bx, by - 3, 13); g.addColorStop(0, '#fff6c8'); g.addColorStop(0.45, '#e0ac48'); g.addColorStop(1, '#7a5018');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(bx - 10, by - 2); ctx.quadraticCurveTo(bx - 9, by - 13, bx, by - 13); ctx.quadraticCurveTo(bx + 9, by - 13, bx + 10, by - 2); ctx.quadraticCurveTo(bx, by + 3, bx - 10, by - 2); ctx.fill();
  ctx.fillStyle = '#f6d488'; ctx.beginPath(); ctx.arc(bx, by - 15, 2.2, 0, 7); ctx.fill();
  // Years of elbows.
  ctx.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 90; i++) { const [x, y] = P(rand() * w, h, rand() * DESK); ctx.fillStyle = rand() < 0.5 ? 'rgba(20,8,2,.2)' : 'rgba(255,210,140,.09)'; ctx.fillRect(x, y, 2 + rand() * 9, 1); }
  ctx.globalCompositeOperation = 'source-over';
  return s;
}

/** The rubber stamp: a turned wooden handle on a block. */
function paintStamp() {
  const { c, ctx } = fineCanvas(30, 44);
  ctx.fillStyle = '#8a2c1a'; ctx.beginPath(); ctx.ellipse(15, 38, 12, 5, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#4e2c14'; ctx.beginPath(); ctx.ellipse(15, 35, 12, 5, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#8a5a30'; ctx.beginPath(); ctx.ellipse(15, 32, 12, 5, 0, 0, 7); ctx.fill();
  const g = ctx.createLinearGradient(8, 0, 22, 0); g.addColorStop(0, '#b87a42'); g.addColorStop(1, '#4e2c14');
  ctx.fillStyle = g; ctx.fillRect(12, 14, 6, 18); ctx.beginPath(); ctx.arc(15, 10, 8, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,240,200,.5)'; ctx.beginPath(); ctx.arc(12, 7, 2, 0, 7); ctx.fill();
  return c;
}

export class SavingsCounter {
  private stamp: Phaser.GameObjects.Image;
  private glow: Phaser.GameObjects.Image;
  private rest: { x: number; y: number };
  private page: { x: number; y: number };
  private t = -1;          // seconds since something went through; under 0: resting
  private hit = false;

  constructor(private scene: BunkerScene) {
    const { gx, gy, w, h, spot } = COUNTER;
    const s = paintCounter(); put(scene, 'penCounter', s.c); put(scene, 'penStamp', paintStamp());
    const body = scene.prop('penCounter', gx, gy, w, h, { dy: PAD, solid: true }).setTint(0xcfc4b4); // (three lamps shine on it)
    const on = (u: number, v: number, z: number) => { const p = iso(gx + u, gy + v); return { x: p.x, y: p.y - z }; };
    this.rest = on(2.64, 0.62, TOP + 4); this.page = on(BOOK.u + 0.18, BOOK.v, TOP + 6);
    this.stamp = scene.add.image(this.rest.x, this.rest.y, 'penStamp').setOrigin(0.5, 0.88).setDepth(body.depth + 0.001).setPipeline('Light2D');
    this.glow = scene.add.image(this.page.x - 8, this.page.y, 'glow').setTint(0xffd070).setBlendMode(Phaser.BlendModes.ADD).setScale(0.9, 0.55).setAlpha(0).setDepth(body.depth + 0.002);
    const lamp = on(1.62, 0.2, TOP + 30), floor = iso(gx + 1.9, gy + h + 0.5);
    scene.addLamp(lamp, floor, 0xffd890, { radius: 240, intensity: 0.22, pool: 0.9, poolAlpha: 0.06, halo: false, steady: true });
    scene.add.image(lamp.x, lamp.y - 6, 'glow').setTint(0xa8ff8a).setBlendMode(Phaser.BlendModes.ADD).setScale(0.22, 0.1).setAlpha(0.5).setDepth(body.depth + 0.002);
    scene.interact.add({
      name: 'Savings Book', kind: 'object', shapes: [body], reach: 1.4, spot: () => spot,
      prompt: () => 'E · Open your savings book', verb: () => 'Savings', use: () => service('pension'),
    });
    onHappening((what) => { if (what.startsWith('pension')) { this.t = 0; this.hit = false; } }, scene.life);
  }

  update(dt: number) {
    // Opened from the Service Desk, or from an address: he's put in front of it.
    if (panel.service === 'pension' && !this.scene.hold && this.scene.distanceTo(COUNTER.spot) > 1.8) this.scene.stepUp(COUNTER.spot, 'NW', 'pension');
    if (this.t < 0) return;
    this.t += dt;
    // Up and over to the page (0.45 s), down hard, a moment there, and home.
    const t = this.t, ease = (x: number) => { const c = Phaser.Math.Clamp(x, 0, 1); return c * c * (3 - 2 * c); };
    const over = ease(t / 0.4) - ease((t - 1.1) / 0.5), up = 34 * (ease(t / 0.3) - ease((t - 0.45) / 0.1)) + 26 * (ease((t - 0.95) / 0.25) - ease((t - 1.35) / 0.3));
    this.stamp.setPosition(Phaser.Math.Linear(this.rest.x, this.page.x, over), Phaser.Math.Linear(this.rest.y, this.page.y, over) - up);
    if (t > 0.55 && !this.hit) { this.hit = true; ring(); }
    this.glow.setAlpha(t > 0.55 ? 0.75 * Math.max(0, 1 - (t - 0.55) / 1.6) : 0);
    if (t > 2.4) { this.t = -1; this.stamp.setPosition(this.rest.x, this.rest.y); this.glow.setAlpha(0); }
  }
}

/** The stamp's thump, then the counter bell. */
function ring() {
  if (!soundOn()) return;
  const a = audio(); if (!a) return;
  const note = (type: OscillatorType, f: number, at: number, len: number, vol: number) => {
    const t = a.currentTime + at, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(masterOutput(a)); o.start(t); o.stop(t + len + 0.02);
  };
  note('sine', 95, 0, 0.14, 0.16); note('sine', 2093, 0.22, 1.1, 0.05); note('sine', 4190, 0.22, 0.5, 0.02);
}
