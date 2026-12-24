import { fineCanvas } from './fine';
import { sheen } from './vaultThings';
import Phaser from 'phaser';
import type { BunkerScene } from './BunkerScene';
import { C, text } from './decor';
import { type Pt, box, canvas, onFront, poly, put, rng, standing } from './draw';
import { HH, HW, iso } from './iso';
import { bottleCap } from './mine';
import { onHappening, panel, service } from './site';
import { audio, masterOutput, soundOn, vaultSound } from './sound';

// The treasury desk in the Vault, against the back wall, facing the way in from the Pension Office: where
// the company's holdings are read, its auctions filled and its upkeep run. This file is only how it
// looks and how it reacts; what it does is one line, service('vault'), and the website opens the
// desk's screen over the room (website/bunker-entrance.js).
//
// A block of dark polished steel with safe-deposit boxes in its front and a gold stripe. On it: the
// auction dial, its needle always on the way down, a gavel, and a brass balance with a gold bar in
// one pan and bottle caps in the other. When something goes through, the balance tips and settles,
// the boxes light up from inside and the coins ring.
//
// It keeps well clear of the staff's way (from the east door along gy 6), and on the screen it stands
// between the THINKING MACHINES column and the door's frame, touching neither.

/** Where it stands and the ground it covers, in tiles; he stands at `spot`, in front of it. */
export const TREASURY = { gx: 10.1, gy: 0.45, w: 2.6, h: 0.9, spot: { x: 11.4, y: 2.3 } };
const TOP = 58, TALL = 160, PAD = 14, FT = 70;
const POST = { u: 1.92, v: 0.42, z: TOP + 74 }, ARM = 0.5, DROP = 40;
const DIAL = { u: 0.5, v: 0.4, z: TOP + 34, r: 23 };
const BRASS: [string, string, string] = ['#f0cc7c', '#c0902e', '#7a5418'];
const TILTS = 13, MOST = 0.3; // drawings of the balance, from one side down to the other, and how far that is (radians)

type P3 = (u: number, v: number, z?: number) => Pt;

function paintDesk() {
  const { w, h } = TREASURY, s = standing(w, h, TALL, PAD), { ctx, P } = s, rand = rng(61), wide = w * FT;
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); for (const p of [P(0, h), P(w + 0.1, 0.1), P(w + 0.12, h + 0.12), P(0.05, h + 0.14)]) ctx.lineTo(...p); ctx.fill();
  box(ctx, P, 0.05, 0.05, w - 0.05, h - 0.05, 0, 7, ['#1a2322', '#141c1c', '#0c1212']);
  box(ctx, P, 0, 0, w, h, 7, TOP - 5, ['#56706a', '#33504a', '#1f3430']);
  const side = (v: number, z: number) => P(w, v, z);
  poly(ctx, [side(0.06, 11), side(h - 0.06, 11), side(h - 0.06, 49), side(0.06, 49)], '#101e1c');
  poly(ctx, [side(0.09, 12), side(h - 0.09, 12), side(h - 0.09, 46), side(0.09, 46)], '#304842');
  // Its front: the gold stripe, and boxes like the ones in the walls, each with its number and its lock.
  onFront(ctx, P, h, () => {
    const g = ctx.createLinearGradient(0, -TOP + 6, 0, -TOP + 13); g.addColorStop(0, '#ffd880'); g.addColorStop(0.5, C.gold); g.addColorStop(1, '#a8701e');
    ctx.fillStyle = g; ctx.fillRect(0, -TOP + 5, wide, 8);
    let n = 1; const bw = (wide - 8) / 7;
    for (const y of [-TOP + 16, -TOP + 33]) for (let i = 0; i < 7; i++, n++) {
      const x = 4 + i * bw, v = rand() * 14 - 7; if (i > 1 && i < 5) continue;
      ctx.fillStyle = '#12201d'; ctx.fillRect(x, y, bw - 1, 16); ctx.fillStyle = `rgb(${118 + v},${152 + v},${144 + v})`; ctx.fillRect(x + 1, y + 1, bw - 3, 14);
      ctx.fillStyle = 'rgba(225,250,240,.35)'; ctx.fillRect(x + 1, y + 1, bw - 3, 1.4); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(x + 1, y + 13.4, bw - 3, 1.6);
      ctx.fillStyle = '#d8b060'; ctx.fillRect(x + 3, y + 4, 9, 6); text(ctx, String(n), x + 7.5, y + 7.3, 4.5, '#2a1a08'); ctx.beginPath(); ctx.arc(x + bw - 7, y + 8, 2.6, 0, 7); ctx.fill();
    }
    const px = 4 + 2 * bw + 1; ctx.fillStyle = '#2a1a08'; ctx.fillRect(px, -TOP + 16, bw * 3 - 3, 33); ctx.fillStyle = sheen(ctx, px, -40, 67, 13, '#b87926', '#ffe08b', '#d59a3e'); ctx.fillRect(px + 2, -TOP + 18, bw * 3 - 7, 29);
    ctx.strokeStyle = '#7a5418'; ctx.lineWidth = 1; ctx.strokeRect(px + 4, -TOP + 20, bw * 3 - 11, 25);
    text(ctx, 'TREASURY', wide / 2, -TOP + 28, 13, '#2a1a08'); text(ctx, 'EVERYTHING IS COUNTED', wide / 2, -TOP + 39, 6, '#4a2e0c');
  });
  // The top: polished steel with a brass lip, and a dark leather inlay.
  box(ctx, P, -0.04, -0.03, w + 0.04, h + 0.05, TOP - 5, TOP, ['#d8a848', '#c0902e', '#7a5418']);
  const top = (a: number, b: number, c: number, d: number, col: string) => poly(ctx, [P(a, b, TOP), P(c, b, TOP), P(c, d, TOP), P(a, d, TOP)], col);
  top(0.02, 0.03, w - 0.02, h - 0.02, '#4c5f5d'); top(0.08, 0.09, w - 0.08, h - 0.08, '#17302c');
  ctx.fillStyle = 'rgba(210,240,232,.14)'; ctx.beginPath(); for (const p of [P(1.05, 0.09, TOP), P(1.3, 0.09, TOP), P(1.05, h - 0.08, TOP), P(0.8, h - 0.08, TOP)]) ctx.lineTo(...p); ctx.fill();

  // The auction dial on its foot. The needle is a drawing of its own.
  const at = P as P3, [fx, fy] = at(DIAL.u, DIAL.v, TOP);
  ctx.fillStyle = BRASS[2]; ctx.beginPath(); ctx.ellipse(fx, fy, 17, 8.5, 0, 0, 7); ctx.fill(); ctx.fillStyle = BRASS[1]; ctx.beginPath(); ctx.ellipse(fx, fy - 3, 17, 8.5, 0, 0, 7); ctx.fill(); ctx.fillStyle = BRASS[0]; ctx.fillRect(fx - 4, fy - 14, 8, 12);
  onFront(ctx, P, DIAL.v, () => {
    const x = DIAL.u * FT, y = -DIAL.z, r = DIAL.r, ring = (d: number, rr: number, col: string) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x + d, y + d * 0.4, rr, 0, 7); ctx.fill(); };
    ring(4, r + 4, '#5a3c10'); ring(0, r + 4, '#d8a848'); ring(0, r + 1, '#6e4a16'); ring(0, r, '#f4ead0');
    ctx.strokeStyle = '#fff0ae'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(x, y, r + 3, 3.2, 5.5); ctx.stroke();
    ctx.fillStyle = sheen(ctx, x, y - r, 4, 2 * r, '#b09864', '#fff4cf', '#e4ca93');
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.strokeStyle = '#6fae3a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, r - 4, 0.15, 0.9); ctx.stroke(); // where it's a bargain
    ctx.fillStyle = '#12302c'; for (let k = 0; k <= 12; k++) { const a = Math.PI * 0.75 + (k / 12) * Math.PI * 1.5, l = k % 3 ? 2 : 4.5; ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillRect(r - 2 - l, -0.8, l, 1.6); ctx.restore(); }
    text(ctx, 'GOING', x, y + 10, 7, C.red);
  });
  // The gavel, lying on its block.
  const [gx, gy] = at(1.12, 0.6, TOP);
  ctx.fillStyle = '#1c0d05'; ctx.beginPath(); ctx.ellipse(gx, gy + 1, 15, 7.5, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#6a3c1c'; ctx.beginPath(); ctx.ellipse(gx, gy - 3, 15, 7.5, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#8a5630'; ctx.beginPath(); ctx.ellipse(gx, gy - 4, 12, 6, 0, 0, 7); ctx.fill();
  ctx.lineCap = 'round'; for (const [col, wd, d] of [['#3a1f0e', 6, 1], ['#9a6232', 4, 0], ['#d09a5c', 1.2, -1]] as const) { ctx.strokeStyle = col; ctx.lineWidth = wd; ctx.beginPath(); ctx.moveTo(gx, gy - 9 + d); ctx.lineTo(gx + 33, gy - 1 + d); ctx.stroke(); }
  ctx.save(); ctx.translate(gx - 1, gy - 10); ctx.rotate(-1.1); ctx.fillStyle = '#4e2c14'; ctx.fillRect(-12, -6, 24, 13); ctx.fillStyle = '#8a5630'; ctx.fillRect(-12, -6, 24, 8); ctx.fillStyle = '#c08a50'; ctx.fillRect(-12, -5, 24, 2); ctx.fillStyle = '#e0b048'; ctx.fillRect(-8, -6.5, 3, 14); ctx.fillRect(5, -6.5, 3, 14); ctx.restore();

  // The balance's foot and post, and loose caps that didn't make the pan.
  const [x, y] = at(POST.u, POST.v, TOP), up = POST.z - TOP;
  for (const [rx, z, col] of [[25, 0, BRASS[2]], [25, 4, BRASS[1]], [17, 6, BRASS[2]], [17, 10, BRASS[0]]] as const) { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y - z, rx, rx / 2, 0, 0, 7); ctx.fill(); }
  const g = ctx.createLinearGradient(x - 5, 0, x + 5, 0); g.addColorStop(0, '#b8842e'); g.addColorStop(0.35, '#ffe6a4'); g.addColorStop(1, '#7a5418');
  ctx.fillStyle = g; ctx.fillRect(x - 3.5, y - up - 4, 7, up - 6); for (const z of [18, up * 0.55]) { ctx.beginPath(); ctx.ellipse(x, y - z, 6.5, 4, 0, 0, 7); ctx.fill(); }
  ctx.beginPath(); ctx.arc(x, y - up - 8, 6, 0, 7); ctx.fill();
  for (const [u, v] of [[1.5, 0.74], [1.62, 0.8], [2.3, 0.72]] as const) { const [cx, cy] = at(u, v, TOP + 1); bottleCap(ctx, cx, cy, 5, u !== 1.62, u * 9, 0.5); }
  return s;
}

const B = { w: 150, h: 130, x: 75, y: 44 }; // the balance's own drawing, and where its middle is on it
/** The beam and its two pans, `a` radians off level. */
function paintBalance(a: number) {
  const { c, ctx } = fineCanvas(B.w, B.h);
  const end = (k: number): Pt => [B.x + k * Math.cos(a) * ARM * HW, B.y + k * Math.cos(a) * ARM * HH + k * Math.sin(a) * ARM * FT];
  const pan = (k: number) => {
    const [x, y] = end(k), py = y + DROP;
    ctx.strokeStyle = '#f3cc74'; ctx.lineWidth = 1.4; ctx.beginPath(); for (const d of [-17, 0, 17]) { ctx.moveTo(x, y); ctx.lineTo(x + d, py + (d ? 0 : 5)); } ctx.stroke();
    ctx.fillStyle = sheen(ctx, x - 19, py, 38, 0, '#68411a', '#ffdb81', '#b27520', '#573514'); ctx.beginPath(); ctx.ellipse(x, py + 2, 19, 10.5, 0, 0, Math.PI); ctx.fill(); ctx.fillStyle = '#ffe496'; ctx.beginPath(); ctx.ellipse(x, py, 19, 8, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#8a6420'; ctx.beginPath(); ctx.ellipse(x, py + 0.6, 16, 6, 0, 0, 7); ctx.fill();
    if (k < 0) { // the gold bar
      poly(ctx, [[x - 12, py - 1], [x + 5, py + 4], [x + 5, py - 4], [x - 9, py - 8]], '#c88f20'); poly(ctx, [[x + 5, py + 4], [x + 13, py], [x + 11, py - 7], [x + 5, py - 4]], '#8a5c10'); poly(ctx, [[x - 9, py - 8], [x + 5, py - 4], [x + 11, py - 7], [x - 3, py - 11]], '#ffe08a');
    } else for (const [dx, dy, gold] of [[-7, 0, 1], [6, 1, 0], [0, -3, 1], [-4, -6, 0], [4, -7, 1]] as const) bottleCap(ctx, x + dx, py + dy, 5.5, !!gold, dx, 0.55);
  };
  pan(-1);
  const [x0, y0] = end(-1), [x1, y1] = end(1); ctx.lineCap = 'round';
  for (const [col, w, d] of [['#6e4a16', 7, 1], ['#d8a848', 4.5, 0], ['#ffeab0', 1.4, -1]] as const) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0 + d); ctx.quadraticCurveTo(B.x, B.y - 5 + d, x1, y1 + d); ctx.stroke(); }
  ctx.fillStyle = '#f0cc7c'; ctx.beginPath(); ctx.arc(B.x, B.y - 2, 4.5, 0, 7); ctx.fill();
  pan(1);
  return c;
}
/** The dial's needle, pointing right. */
function paintNeedle() {
  const { c, ctx } = canvas(48, 12);
  ctx.fillStyle = '#c8432b'; ctx.beginPath(); ctx.moveTo(18, 3.5); ctx.lineTo(42, 6); ctx.lineTo(18, 8.5); ctx.fill(); ctx.beginPath(); ctx.arc(24, 6, 4, 0, 7); ctx.fill(); ctx.fillStyle = '#2a1a08'; ctx.beginPath(); ctx.arc(24, 6, 1.8, 0, 7); ctx.fill();
  return c;
}

export class TreasuryDesk {
  private balance: Phaser.GameObjects.Image;
  private needle: Phaser.GameObjects.Image;
  private glow: Phaser.GameObjects.Image;
  private t = -1; // seconds since something went through; under 0: quiet

  constructor(private scene: BunkerScene) {
    const { gx, gy, w, h, spot } = TREASURY;
    const s = paintDesk(); put(scene, 'vaultDesk', s.c); put(scene, 'vaultNeedle', paintNeedle());
    for (let k = 0; k < TILTS; k++) put(scene, 'vaultBal' + k, paintBalance((k / (TILTS - 1) * 2 - 1) * MOST));
    const body = scene.prop('vaultDesk', gx, gy, w, h, { dy: PAD, solid: true, depth: gx + gy + 1.15 });
    const on = (u: number, v: number, z: number) => { const p = iso(gx + u, gy + v); return { x: p.x, y: p.y - z }; };
    const post = on(POST.u, POST.v, POST.z + 4), dial = on(DIAL.u, DIAL.v, DIAL.z), front = on(w / 2, h, 26);
    this.balance = scene.add.image(post.x, post.y, 'vaultBal6').setOrigin(B.x / B.w, B.y / B.h).setDepth(body.depth + 0.002).setPipeline('Light2D');
    this.needle = scene.add.image(dial.x, dial.y, 'vaultNeedle').setDepth(body.depth + 0.002).setPipeline('Light2D');
    this.glow = scene.add.image(front.x, front.y, 'glow').setTint(0xffc850).setBlendMode(Phaser.BlendModes.ADD).setScale(1.5, 0.9).setAlpha(0).setDepth(body.depth + 0.003);
    scene.addLamp(on(1.3, 0.4, 150), iso(gx + 1.3, gy + h + 0.5), 0xffd890, { radius: 270, intensity: 0.42, pool: 1.1, poolAlpha: 0.06, halo: false, steady: true });
    scene.interact.add({
      name: 'Treasury Desk', kind: 'object', shapes: [body], reach: 1.4, spot: () => spot,
      prompt: () => 'E · See to the treasury', verb: () => 'Vault', use: () => { vaultSound()?.desk(); service('vault'); },
    });
    onHappening((what) => { if (what.startsWith('vault')) { this.t = 0; count(); } }, scene.life);
  }

  update(dt: number, time: number) {
    // Opened from the Service Desk, or from an address: he's put in front of it.
    if (panel.service === 'vault' && !this.scene.hold && this.scene.distanceTo(TREASURY.spot) > 1.8) this.scene.stepUp(TREASURY.spot, 'NE', 'vault');
    if (this.t >= 0 && (this.t += dt) > 5) this.t = -1;
    const t = this.t, tip = t < 0 ? 0 : 0.95 * Math.exp(-t * 0.9) * Math.sin(t * 5), a = tip + 0.12 * Math.sin(time / 1700);
    this.balance.setTexture('vaultBal' + Math.round((Phaser.Math.Clamp(a, -1, 1) + 1) / 2 * (TILTS - 1)));
    this.needle.setRotation((0.75 + 1.5 * ((time / 45000) % 1)) * Math.PI); // all the way down, and a new auction starts at the top
    this.glow.setAlpha(t < 0 ? 0 : 0.6 * Math.min(1, t / 0.2) * Math.max(0, 1 - t / 3.2));
  }
}

/** The gavel comes down, and coins ring into the pan. */
function count() {
  if (!soundOn()) return;
  const a = audio(); if (!a) return;
  const note = (type: OscillatorType, f: number, at: number, len: number, vol: number) => {
    const t = a.currentTime + at, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(masterOutput(a)); o.start(t); o.stop(t + len + 0.02);
  };
  note('triangle', 210, 0, 0.09, 0.14); note('sine', 105, 0, 0.12, 0.14);
  for (let k = 0; k < 7; k++) { const f = 2300 + ((k * 397) % 1300), at = 0.28 + k * 0.11 + ((k * 7) % 3) * 0.02; note('sine', f, at, 0.35, 0.03); note('sine', f * 2.4, at, 0.16, 0.012); }
}
