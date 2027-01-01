import { text } from '../decor';
import { rng } from '../draw';
import { fineCanvas } from '../fine';
import { type Space, type Tones, Pen } from '../homes/model';
import { cageLamp, down, rivet, rounded, trefoil, wheelOf } from '../homes/paint';
import { HH, HW } from '../iso';
import type { Ctx } from '../works';

// What the quirks of the four rooms look like (kit.ts says what they are): only pictures in here. What stands on a floor is drawn with the pen
// of the furniture (homes/model.ts), what hangs on a wall flat, and what is held up to us as one looks at it.

const WOOD: Tones = ['#dd9c50', '#c07c38', '#8f5524'], IRON: Tones = ['#5d6664', '#414a49', '#2b3333'], TEAL: Tones = ['#5f9488', '#3c7268', '#295650'], MUSTARD: Tones = ['#f0c45e', '#cf982f', '#93651a'], LEATHER: Tones = ['#7c4c2c', '#63391e', '#432411'], GOLD: Tones = ['#8a6424', '#d6aa52', '#fbe3a6'];
const INK = '#3a1810', PAPER = '#fbf1d8';
const dot = (ctx: Ctx, x: number, y: number, rx: number, ry: number, col: string | CanvasGradient, turn = 0) => { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, turn, 0, 7); ctx.fill(); };
const line = (ctx: Ctx, pts: readonly (readonly [number, number])[], col: string, w = 1) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); for (const p of pts) ctx.lineTo(...p); ctx.stroke(); };
/** Lettering that never runs off its card. */
const fit = (ctx: Ctx, s: string, x: number, y: number, size: number, col: string, most: number) => { text(ctx, '', 0, 0, size, col); text(ctx, s, x, y, Math.min(size, (size * most) / ctx.measureText(s).width), col); };
const ball = (ctx: Ctx, x: number, y: number, r: number, [hi, mid, lo]: readonly string[]) => { const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.45, 0, x, y, r * 1.1); g.addColorStop(0, hi); g.addColorStop(0.55, mid); g.addColorStop(1, lo); return g; };

// ---------- the teddy bears: one in every room ----------

const FUR = ['#ffdb97', '#d68a42', '#793612'] as const, EDGE = '#4e2810';
export const TEDDY = { w: 64, h: 76 } as const;
/** Sitting, his middle at x and the bottom of his feet at y; about 66 high. `arms`: where his paws are, from his middle and that bottom; none: they are painted elsewhere. */
export function teddy(ctx: Ctx, x: number, y: number, o: { arms?: readonly (readonly [number, number])[]; blink?: boolean; oneLeg?: boolean; look?: number } = {}) {
  const at = (v: number) => y - 67 + v, blob = (u: number, v: number, rx: number, ry: number, tones: readonly string[] = FUR, turn = 0) => { dot(ctx, x + u, at(v), rx + 1.1, ry + 1.1, EDGE, turn); dot(ctx, x + u, at(v), rx, ry, ball(ctx, x + u, at(v), Math.max(rx, ry), tones), turn); }, r = rng(91);
  for (const s of [-1, 1]) { blob(s * 12.5, 10.5, 6.2, 6.2); dot(ctx, x + s * 12.5, at(11.3), 3.3, 3.3, '#7a3f22'); }
  blob(0, 48, 15.4, 15.6); dot(ctx, x, at(50.5), 9.4, 10.2, '#f2d3a0');
  for (const s of o.oneLeg ? [-1] : [-1, 1]) { blob(s * 11.5, 60.4, 6.6, 5.9); dot(ctx, x + s * 11.5, at(60.8), 3.6, 3.1, '#f2d3a0'); }
  blob(0, 22, 16.4, 14.4); dot(ctx, x, at(27.2), 7.8, 5.7, '#fbe2b2');
  for (let i = 0; i < 46; i++) { const a = r() * 7, q = Math.sqrt(r()); const u = x + Math.cos(a) * q * 14, v = at((i % 2 ? 48 : 21) + Math.sin(a) * q * 12); ctx.fillStyle = i % 3 ? 'rgba(255,236,190,.24)' : 'rgba(70,32,8,.2)'; ctx.fillRect(u, v, 1, 2.4); }
  // The same darned ear, centre seam and faded neck ribbon in every room.
  line(ctx, [[x - 9, at(35)], [x, at(38)], [x + 9, at(35)]], '#732618', 4);
  line(ctx, [[x - 9, at(34)], [x, at(37)], [x + 9, at(34)]], '#d74527', 2);
  dot(ctx, x, at(38), 3, 3, '#9a2313');
  line(ctx, [[x, at(8)], [x, at(15)]], '#895129', 1.1);
  for (const v of [10, 13]) line(ctx, [[x - 1.7, at(v)], [x + 1.7, at(v + 0.7)]], '#ffdfaa', 1);
  dot(ctx, x - 13, at(10), 4.9, 4.6, '#18635c');
  for (const s of [-1, 1]) line(ctx, [[x - 15, at(10 + s * 2)], [x - 11, at(10 - s * 2)]], '#ffeab8', 1.3);
  const k = o.look ?? 0; for (const s of [-1, 1]) { if (o.blink) line(ctx, [[x + s * 6.6 - 2.4, at(20)], [x + s * 6.6, at(21)], [x + s * 6.6 + 2.4, at(20)]], '#2a1408', 1.5); else { dot(ctx, x + s * 6.6 + k, at(19.6), 2.7, 3.1, '#180e0b'); dot(ctx, x + s * 6.6 + k - 0.7, at(18.4), 1.1, 1.1, '#fff'); } }
  dot(ctx, x, at(24.6), 3, 2.1, '#28180e'); dot(ctx, x - 0.8, at(24), 1.1, 0.6, '#a08a78'); line(ctx, [[x, at(26.6)], [x, at(28.6)]], '#5a3014', 1.1); line(ctx, [[x - 3, at(29.4)], [x, at(28.4)], [x + 3, at(29.4)]], '#5a3014', 1.2);
  for (const [i, [u, v]] of (o.arms ?? []).entries()) { const s = u < 0 ? -1 : 1, a = Math.atan2(at(40) - at(67 + v), x + s * 13 - (x + u)); void i; dot(ctx, (x + s * 13 + x + u) / 2, (at(40) + at(67 + v)) / 2, 8.6, 5.6, EDGE, a); dot(ctx, (x + s * 13 + x + u) / 2, (at(40) + at(67 + v)) / 2, 7.6, 4.6, ball(ctx, (x + s * 13 + x + u) / 2, (at(40) + at(67 + v)) / 2, 8, FUR), a); blob(u, 67 + v, 4.8, 4.8); }
}

/** In the Workshop: on a crate, one leg off, and seeing to it himself. His arm with the needle is its own picture. */
export const MENDER = { w: 0.5, d: 0.75, z: 24 } as const;
export function mender(blink = false) {
  const { w, d, z } = MENDER, pen = new Pen([w, d], 92, 0), { ctx } = pen, at: Space = [0, 0, 0, w, d, z]; pen.shadow([0.02, 0.02, 0, w + 0.02, d + 0.02, 0], 0.5); pen.box(at, WOOD, 'rgba(40,16,4,.8)');
  pen.side(at, 'front', (c, W, H) => { for (let i = 1; i < 3; i++) { c.fillStyle = 'rgba(50,22,4,.6)'; c.fillRect(0, (i * H) / 3, W, 1.3); } for (const x of [4, W - 4]) for (const y of [4, H - 4]) rivet(c, x, y, 1.1, '#d8b27a'); });
  pen.side(at, 'right', (c, W, H) => { c.fillStyle = 'rgba(30,12,2,.5)'; c.fillRect(4, 4, W - 6, H - 5); c.fillStyle = PAPER; c.fillRect(3, 2.4, W - 6, H - 5); fit(c, 'SELF-REPAIR.', W / 2, H * 0.34, 9, INK, W - 12); fit(c, 'DAY 41.', W / 2, H * 0.68, 8, '#a63a26', W - 14); });
  pen.top(at, z, (c, W, H) => {
    c.fillStyle = down(c, 0, H, '#aa622b', '#eaa860'); c.fillRect(0, 0, W, H);
    for (let v = 8; v < H; v += 10) { c.fillStyle = '#602f14'; c.fillRect(0, v, W, 1); }
  });
  const [x, y] = pen.P(0.25, 0.42, z);
  dot(ctx, x, y + 1, 18, 8, '#3b190ba8'); teddy(ctx, x, y + 6, { arms: [[-14, -14]], oneLeg: true, blink });
  // A patch, a seam that isn't finished, and what he is filled with.
  ctx.save(); ctx.translate(x - 6, y - 10); ctx.rotate(-0.2); ctx.fillStyle = '#3c7268'; ctx.fillRect(-4.6, -4.6, 9.2, 9.2); ctx.strokeStyle = '#f2e2b8'; ctx.lineWidth = 0.9; ctx.setLineDash([1.8, 1.4]); ctx.strokeRect(-3.6, -3.6, 7.2, 7.2); ctx.restore();
  for (const [u, v, r] of [[11, -4, 3.6], [14.5, -2, 2.8], [8.8, -0.6, 2.6], [13, 1, 2.4]] as const) dot(ctx, x + u, y + v, r, r * 0.86, ball(ctx, x + u, y + v, r, ['#fff', '#ece2cc', '#bdb097']));
  // The leg, beside him.
  const [lx, ly] = pen.P(0.4, 0.66, z); dot(ctx, lx - 1, ly - 3, 8.8, 6.2, EDGE, -0.5); dot(ctx, lx - 1, ly - 3, 7.8, 5.2, ball(ctx, lx, ly - 3, 8, FUR), -0.5); dot(ctx, lx - 5.6, ly - 1, 3, 3.4, '#f2d3a0', -0.5);
  return { pen, paw: [x + 13, y - 20] as const };
}
/** His arm, from the shoulder (6, 8), the needle in his paw and the thread down from it. */
export function needle() {
  const { c, ctx } = fineCanvas(44, 44); line(ctx, [[24, 15], [31, 24], [22, 33], [12, 36]], '#a63a26', 1.1); dot(ctx, 14, 12, 9.6, 5.6, EDGE, 0.3); dot(ctx, 14, 12, 8.6, 4.6, ball(ctx, 14, 12, 9, FUR), 0.3); line(ctx, [[20, 18], [32, 4]], '#2b3132', 2.6); line(ctx, [[20, 18], [32, 4]], '#dbe4e2', 1.4); dot(ctx, 21.6, 15, 5.6, 5.6, EDGE); dot(ctx, 21.6, 15, 4.6, 4.6, ball(ctx, 21.6, 15, 5, FUR)); return c;
}
/** In the Company Store: with his price on his ear, and the card he stands by. */
export const CHEAP = { w: 0.55, d: 0.55 } as const;
export function cheap(blink = false) {
  const { w, d } = CHEAP, pen = new Pen([w, d], 76, 0), { ctx } = pen, [x, y] = pen.P(w / 2, d / 2); pen.shadow([0.08, 0.08, 0, w, d, 0], 0.5); teddy(ctx, x, y + 9, { arms: [[-15, -17], [15, -17]], blink });
  line(ctx, [[x + 15, y - 49], [x + 20, y - 42]], '#f2e2b8', 1); ctx.save(); ctx.translate(x + 21, y - 36); ctx.rotate(0.16); ctx.fillStyle = 'rgba(40,14,4,.45)'; rounded(ctx, -10.4, -5.4, 23, 13.6, 2.4); ctx.fill(); ctx.fillStyle = PAPER; rounded(ctx, -11.4, -6.6, 23, 13.6, 2.4); ctx.fill(); ctx.strokeStyle = '#a63a26'; ctx.lineWidth = 1.2; ctx.stroke(); fit(ctx, '1 CAP', 0, 0.9, 8.6, INK, 18); ctx.restore(); return pen;
}
/** A card that stands on the floor by something: two lines. */
export function card(one: string, two: string, w: number) {
  const { c, ctx } = fineCanvas(w, 30); ctx.fillStyle = 'rgba(40,14,4,.45)'; rounded(ctx, 3, 4, w - 5, 24, 3); ctx.fill(); ctx.fillStyle = down(ctx, 1, 25, '#fff6dc', '#e4cd9f'); rounded(ctx, 1.4, 1.4, w - 5, 24, 3); ctx.fill(); ctx.strokeStyle = '#a63a26'; ctx.lineWidth = 1.5; ctx.stroke(); fit(ctx, one, w / 2 - 1, 9.4, 9, INK, w - 14); fit(ctx, two, w / 2 - 1, 19, 9, INK, w - 13); return c;
}
/** In the Residential Wing: on his suitcase. */
export const WAITS = { w: 0.8, d: 0.34, z: 25 } as const;
/** `how`: his eyes shut for a moment, or his hat off to whoever sits with him. */
export function waits(how?: 'shut' | 'hat') {
  const { w, d, z } = WAITS, pen = new Pen([w, d], 92, 0), { ctx } = pen, at: Space = [0, 0, 2, w, d, z]; pen.shadow([0.02, 0.02, 0, w + 0.02, d + 0.03, 0], 0.55); pen.box(at, LEATHER, 'rgba(36,14,2,.8)');
  pen.side(at, 'front', (c, W, H) => {
    c.fillStyle = down(c, 0, H, '#ffbb7144', '#521d0b22', '#17090388'); c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(244,214,150,.82)'; c.lineWidth = 0.8; c.setLineDash([2.4, 1.8]); c.strokeRect(2.4, 2.4, W - 4.8, H - 4.8); c.setLineDash([]); for (const x of [W * 0.1, W * 0.9]) { c.fillStyle = '#4a2410'; c.fillRect(x - 2.6, 0, 5.2, H); c.fillStyle = '#d6aa52'; c.fillRect(x - 3.2, H * 0.42, 6.4, 4.4); c.fillStyle = '#4a2410'; c.fillRect(x - 1.5, H * 0.42 + 1.4, 3, 1.6); }
    c.save(); c.translate(W / 2, H / 2 + 0.4); c.rotate(-0.025); c.fillStyle = 'rgba(24,8,0,.5)'; c.fillRect(-18, -7.4, 38, 17); c.fillStyle = PAPER; c.fillRect(-19, -8.6, 38, 17); fit(c, 'WAITING FOR', 0, -3.5, 7.4, INK, 33); fit(c, 'A ROOM.', 0, 4.4, 7.4, '#a63a26', 30); c.restore();
  });
  pen.side(at, 'right', (c, W, H) => { c.fillStyle = '#4a2410'; c.fillRect(0, H / 2 - 1, W, 1.6); rounded(c, W / 2 - 6, 4, 12, 4.6, 2); c.strokeStyle = '#2c1206'; c.lineWidth = 2; c.stroke(); });
  pen.side(at, 'right', (c, W, H) => {
    c.fillStyle = down(c, 0, H, '#ad632f', '#603118', '#381b12'); c.fillRect(0, 0, W, H);
    c.fillStyle = '#281409'; c.fillRect(0, 6, W, 2);
    for (const u of [0, W - 5]) for (const v of [0, H - 6]) {
      c.fillStyle = '#c38e43'; c.fillRect(u, v, 5, 6); rivet(c, u + 2, v + 3, 1, '#ffde8e');
    }
    line(c, [[5, 11], [7, 16], [W - 7, 16], [W - 5, 11]], '#251711', 4);
    line(c, [[6, 11], [8, 15], [W - 8, 15], [W - 6, 11]], '#bc8853', 1.5);
  });
  const [x, y] = pen.P(0.36, 0.2, z);
  dot(ctx, x, y + 1, 18, 7, '#351a0ccc'); teddy(ctx, x, y + 6, { arms: [[-8, -15], how === 'hat' ? [21, -46] : [8, -15]], blink: how === 'shut' });
  // His hat is in his paws.
  ctx.save(); if (how === 'hat') { ctx.translate(x + 23, y - 46); ctx.rotate(0.45); ctx.translate(-x, -y + 9); }
  dot(ctx, x, y - 6, 12.4, 4.6, '#1c1510'); dot(ctx, x, y - 7.2, 11.6, 4, '#4b4438'); dot(ctx, x, y - 10.4, 7.4, 5.4, '#2c261d'); dot(ctx, x, y - 11.2, 6.8, 4.8, '#5e5546'); ctx.fillStyle = '#a63a26'; ctx.fillRect(x - 7.2, y - 9.6, 14.4, 2.2); ctx.restore(); return pen;
}
/** Behind the slats of a vent, in a round hole of 15: how far he is up, 0 to 1. */
export const lurks = (up: number, blink = false) => (ctx: Ctx, w: number, h: number) => {
  const x = w / 2, y = h / 2; ctx.save(); ctx.beginPath(); ctx.arc(x, y, 14.6, 0, 7); ctx.clip(); ctx.save(); ctx.translate(x, y - 1 + (1 - up) * 30); ctx.scale(0.77, 0.77); teddy(ctx, 0, 47, { blink }); ctx.restore(); ctx.fillStyle = 'rgba(14,12,6,.05)'; ctx.fillRect(0, 0, w, h);
  for (const i of [-13, -6.5, 7, 12]) { ctx.fillStyle = '#251a12bb'; ctx.fillRect(0, y + i, w, 2.6);
    ctx.fillStyle = '#78674c'; ctx.fillRect(0, y + i, w, 1.8); ctx.fillStyle = '#dfc791'; ctx.fillRect(0, y + i, w, 0.8); } ctx.restore();
};

// ---------- the Workshop ----------

/** An empty cart, its front toward the room. `w` along the rails. */
export const CART = { w: 0.95, d: 0.72, h: 46 } as const;
export function cart() {
  const { w, d, h } = CART, pen = new Pen([w, d], h + 6, 0), { ctx } = pen; pen.shadow([0.04, 0.08, 0, w - 0.02, d, 0], 0.6);
  const wheel = (u: number, v: number) => { const [x, y] = pen.P(u, v, 8); dot(ctx, x, y, 7, 8.6, '#14191a', 0.3); dot(ctx, x - 0.8, y - 0.4, 5.6, 7.2, '#5d6664', 0.3); dot(ctx, x - 1, y - 0.6, 4.2, 5.4, '#1f2626', 0.3); rivet(ctx, x - 1, y - 1, 2.5, '#c2914e'); };
  wheel(0.22, 0.12); wheel(0.76, 0.12); pen.box([0.06, 0.12, 8, w - 0.06, d - 0.1, 15], IRON);
  const tub: Space = [0, 0.02, 15, w, d - 0.02, h]; pen.box(tub, TEAL, 'rgba(8,24,20,.8)');
  for (const s of ['front', 'right'] as const) pen.side(tub, s, (c, W, H) => { c.fillStyle = down(c, 0, H, 'rgba(210,240,226,.2)', 'rgba(8,24,20,.4)'); c.fillRect(0, 0, W, H); c.fillStyle = '#1d4a42'; for (const x of [W * 0.06, W * 0.94]) c.fillRect(x - 2.4, 0, 4.8, H); c.fillRect(0, H - 4, W, 4); for (const x of [W * 0.06, W * 0.94]) for (const y of [5, H - 7]) rivet(c, x, y, 1.3, '#c9d8d0'); const r = rng(s.length); for (let i = 0; i < 22; i++) { c.fillStyle = `rgba(160,82,34,${0.15 + r() * 0.35})`; c.fillRect(r() * W, H * 0.35 + r() * H * 0.6, 1 + r() * 6, 1 + r() * 4); }
    c.fillStyle = down(c, 0, 9, '#12282cc4', '#20252800'); c.fillRect(0, 0, W, 9);
    c.fillStyle = '#acc8b8'; c.fillRect(0, 0, W, 1.6);
    for (const x of [W * 0.21, W * 0.79]) {
      c.fillStyle = '#163a35'; c.fillRect(x - 2.5, 0, 5, H);
      c.fillStyle = '#75a693'; c.fillRect(x - 2.5, 0, 1.5, H);
      for (const v of [4, H - 5]) rivet(c, x, v, 1.5, '#e5c995');
    }
    if (s === 'front') text(c, '9', W / 2, H / 2 + 1, 17, '#f0b41f'); else { c.fillStyle = '#f0b41f'; for (let x = -H; x < W; x += 12) { c.beginPath(); c.moveTo(x, H - 4); c.lineTo(x + 6, H - 4); c.lineTo(x + 11, H - 10); c.lineTo(x + 5, H - 10); c.fill(); } } });
  // Nothing in it: one sees the far sides, and its floor in the dark.
  const e = 0.06, P = pen.P.bind(pen), rim = [P(e, 0.02 + e, h), P(w - e, 0.02 + e, h), P(w - e, d - 0.02 - e, h), P(e, d - 0.02 - e, h)] as const; pen.fill(rim, '#0d1716'); ctx.save(); ctx.beginPath(); for (const p of rim) ctx.lineTo(...p); ctx.closePath(); ctx.clip();
  pen.fill([P(e, 0.08, h), P(w - e, 0.08, h), P(w - e, 0.08, 18), P(e, 0.08, 18)], '#2d5a52'); pen.fill([P(e, 0.08, h), P(e, d - 0.08, h), P(e, d - 0.08, 18), P(e, 0.08, 18)], '#1f443d'); ctx.restore(); pen.fill(rim, 'rgba(0,0,0,0)', '#8cc4b4', 1.3);
  wheel(0.22, d - 0.04); wheel(0.76, d - 0.04); return pen;
}
/** A rubber glove out of a barrel, the right spanner in it: its wrist at the bottom, 40 by 78. */
export function glove() {
  const { c, ctx } = fineCanvas(40, 78), x = 18; ctx.lineCap = ctx.lineJoin = 'round';
  for (const [col, w] of [['#2b3132', 7], ['#899c9b', 4.8], ['#fffcec', 1.8]] as const) line(ctx, [[x - 9, 36], [x + 12, 10]], col, w); for (const [u, v, s] of [[x + 14, 8, 1], [x - 11, 38, 0.8]] as const) { dot(ctx, u, v, 6.6 * s, 6.6 * s, '#2b3132'); dot(ctx, u, v, 5.3 * s, 5.3 * s, '#b9c4c2'); } ctx.fillStyle = '#2b3132'; ctx.save(); ctx.translate(x + 16, 5.4); ctx.rotate(0.68); ctx.fillRect(-1.9, -5, 3.8, 7); ctx.restore();
  ctx.fillStyle = '#1d4a42'; ctx.fillRect(x - 7.4, 44, 14.8, 34); ctx.fillStyle = ((): CanvasGradient => { const g = ctx.createLinearGradient(x - 7, 0, x + 7, 0); g.addColorStop(0, '#8cc4b4'); g.addColorStop(0.5, '#3c7268'); g.addColorStop(1, '#1f4a43'); return g; })(); ctx.fillRect(x - 6.2, 44, 12.4, 34);
  for (let v = 52; v < 77; v += 7) {
    line(ctx, [[x - 6,v], [x + 5,v + 2]], '#123632', 2);
    line(ctx, [[x - 6,v - 1], [x + 4,v + 1]], '#7bbbad', 1.2);
  }
  const Y = ['#ffe58a', '#e8b02c', '#a8740f']; dot(ctx, x, 45, 9.4, 4.4, '#5a3a08'); dot(ctx, x, 44.6, 8.4, 3.6, '#f0c04a'); dot(ctx, x, 31, 9.6, 11.6, '#5a3a08'); dot(ctx, x, 31, 8.5, 10.5, ball(ctx, x, 30, 11, Y));
  for (const [u, v] of [[-6.6, 25], [-2, 21.6], [3, 20.6], [7.4, 22.6]] as const) { dot(ctx, x + u, v, 3.5, 4.6, '#5a3a08', 0.5); dot(ctx, x + u, v, 2.6, 3.7, ball(ctx, x + u, v, 4, Y), 0.5); } dot(ctx, x + 8.6, 32.6, 3.3, 5.4, '#5a3a08', -0.5); dot(ctx, x + 8.6, 32.6, 2.4, 4.5, ball(ctx, x + 8.6, 32, 5, Y), -0.5); return c;
}
/** A steering wheel, its middle at (x, y), turned by `a`. Three sorts. */
export function steering(ctx: Ctx, x: number, y: number, a: number, sort: number) {
  const r = 16, [dark, mid, hi] = [['#15120f', '#3b342c', '#8d8272'], ['#5a4a28', '#eadfc0', '#fffbe8'], ['#3f0c06', '#b8301c', '#ff9a80']][sort]; ctx.fillStyle = 'rgba(20,8,0,.4)'; ctx.save(); ctx.translate(2.4, 3.6); ctx.beginPath(); ctx.arc(x, y, r + 2, 0, 7); ctx.arc(x, y, r - 3, 0, 7, true); ctx.fill(); ctx.restore();
  ctx.lineCap = 'round'; for (const [col, w] of [['#1b2021', 5.4], ['#98a3a1', 3.4], ['#e7efec', 1]] as const) for (let i = 0; i < 3; i++) { const q = a + Math.PI / 2 + (i * Math.PI * 2) / 3; line(ctx, [[x, y], [x + Math.cos(q) * r, y + Math.sin(q) * r]], col, w); }
  for (const [col, w, d] of [[dark, 6, 0], [mid, 4, 0], [hi, 1.1, -0.9]] as const) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(x + d, y + d, r, 0, 7); ctx.stroke(); }
  for (let i = 0; i < 12; i++) { const q = a + (i / 12) * Math.PI * 2; ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.arc(x + Math.cos(q) * (r - 1.6), y + Math.sin(q) * (r - 1.6), 0.9, 0, 7); ctx.fill(); }
  dot(ctx, x, y, 6, 6, '#1b2021'); dot(ctx, x, y, 5, 5, sort === 2 ? '#dbe4e2' : '#d6aa52'); ctx.save(); ctx.translate(x, y); ctx.rotate(a); trefoil(ctx, 0, 0, 3.8, '#3a1810'); ctx.restore();
}
/** What it says over them, and the three hooks: `w` by `h` px of wall. */
export function signOut(ctx: Ctx, w: number, h: number) {
  ctx.fillStyle = 'rgba(20,8,0,.45)'; ctx.fillRect(3, 4, w - 4, 17); ctx.fillStyle = '#2a1c0e'; ctx.fillRect(1, 1, w - 4, 17); ctx.fillStyle = '#f0b41f'; ctx.fillRect(2.2, 2.2, w - 6.4, 14.6); fit(ctx, 'SIGN OUT BEFORE DRIVING.', w / 2 - 1, 10.2, 10.5, '#2a1408', w - 16);
  for (let i = 0; i < 3; i++) { const x = w * (0.17 + i * 0.33); ctx.fillStyle = '#4a300e'; rounded(ctx, x - 4, h - 47, 8, 12, 2); ctx.fill(); ctx.fillStyle = '#b88a3c'; rounded(ctx, x - 3, h - 46, 6, 10, 1.6); ctx.fill(); }
}
/** A robot the size of a footstool, all but its head: on two small tracks. */
export const ROBOT = { w: 0.42, d: 0.4, neck: [0.2, 0.2, 31] } as const;
export function robot() {
  const { w, d, neck } = ROBOT, pen = new Pen([w, d], 64, 0), { ctx } = pen; pen.shadow([0.02, 0.02, 0, w, d, 0], 0.55);
  for (const v of [0.02, d - 0.13]) { const t: Space = [0.01, v, 0, w - 0.01, v + 0.11, 9]; pen.box(t, IRON); pen.side(t, 'front', (c, W, H) => { c.fillStyle = '#14191a'; c.fillRect(0, 0, W, H); for (let x = 3.6; x < W; x += 5.6) { dot(c, x, H / 2, 2.4, 2.8, '#7d8a87'); dot(c, x, H / 2, 0.9, 1, '#14191a'); } }); }
  const body: Space = [0.05, 0.05, 8, w - 0.05, d - 0.05, 29]; pen.box(body, MUSTARD, 'rgba(50,26,4,.85)');
  pen.side(body, 'front', (c, W, H) => { c.fillStyle = down(c, 0, H, '#ffe794', '#d79a32', '#734918'); c.fillRect(0, 0, W, H);
    c.fillStyle = '#252a26'; c.fillRect(4, H - 8, W - 8, 5);
    for (const x of [5, 9, 13]) { c.fillStyle = x < 12 ? '#89ee74' : '#605c37'; c.fillRect(x, H - 7, 2.5, 3); }
    c.fillStyle = 'rgba(60,30,4,.5)'; c.fillRect(2, H * 0.52, W - 4, 1.2); trefoil(c, W / 2, H * 0.28, 4, '#3a1810'); for (const x of [2.6, W - 2.6]) for (const y of [2.6, H - 2.6]) rivet(c, x, y, 0.9, '#ffe6a8'); const r = rng(5); for (let i = 0; i < 12; i++) { c.fillStyle = `rgba(140,66,20,${0.2 + r() * 0.3})`; c.fillRect(r() * W, r() * H, 1 + r() * 3, 1 + r() * 2); } });
  pen.side(body, 'right', (c, W, H) => { for (let i = 0; i < 3; i++) { c.fillStyle = 'rgba(50,24,2,.7)'; c.fillRect(W * 0.2, 5 + i * 4, W * 0.6, 1.8); } });
  const [x, y] = pen.P(...neck); void y; line(ctx, [[x, pen.P(0.2, 0.2, 29)[1]], [x, pen.P(0.2, 0.2, 38)[1]]], '#2b3333', 4.4); line(ctx, [[x - 0.7, pen.P(0.2, 0.2, 29)[1]], [x - 0.7, pen.P(0.2, 0.2, 38)[1]]], '#98a3a1', 1.6); return pen;
}
/** Its head, 40 by 30: one large eye on each side of nothing much. `shut`: it blinks; `k`: where it looks, -1 to 1. */
export function robotHead(k: number, shut = false) {
  const { c, ctx } = fineCanvas(40, 30); line(ctx, [[30, 8], [33, 1.6]], '#2b3333', 1.4); dot(ctx, 33, 2, 1.8, 1.8, '#e0523a');
  ctx.fillStyle = '#2c1a06'; rounded(ctx, 3, 6, 34, 21, 7); ctx.fill(); ctx.fillStyle = down(ctx, 6, 27, '#ffe08a', '#d39c32', '#8a5c14'); rounded(ctx, 4.2, 7.2, 31.6, 18.6, 6); ctx.fill(); for (const a of [7, 33]) {
    dot(ctx, a, 16, 1.9, 1.9, '#613706'); dot(ctx, a - 0.4, 15.5, 1, 1, '#fff3b6');
  }
  dot(ctx, 20, 16.6, 9.6, 9.6, '#1b2021'); dot(ctx, 20, 16.6, 8.2, 8.2, down(ctx, 8, 24, '#fff3c5', '#647777', '#161e24'));
  line(ctx, [[9, 9], [12, 8.5], [25, 8.5]], '#ffed9e', 1.2);
  if (shut) { dot(ctx, 20, 16.6, 7.2, 7.2, '#c08c2c'); line(ctx, [[13.6, 17.4], [26.4, 17.4]], '#3a1810', 1.4); return c; }
  dot(ctx, 20, 16.6, 7.2, 7.2, ball(ctx, 20, 16.6, 7.4, ['#f6fff2', '#9fe7cf', '#1f7f74'])); dot(ctx, 20 + k * 3, 17, 4.2, 4.2, '#021f2a'); dot(ctx, 18.6 + k * 3, 15, 1.8, 1.8, '#fff'); return c;
}
/** A boot, and what grows in it: 34 by 44. `up`: how far it has opened. */
export function boot(up: number) {
  const { c, ctx } = fineCanvas(34, 44); dot(ctx, 17, 40, 14, 3.4, 'rgba(10,6,2,.45)'); ctx.beginPath(); ctx.moveTo(7, 18); ctx.lineTo(19, 18); ctx.lineTo(19.6, 28); ctx.quadraticCurveTo(30, 29, 30.6, 36); ctx.lineTo(30.6, 40); ctx.lineTo(6.6, 40); ctx.closePath(); ctx.fillStyle = ((): CanvasGradient => { const g = ctx.createLinearGradient(6, 0, 30, 0); g.addColorStop(0, '#a9683a'); g.addColorStop(0.5, '#7d4622'); g.addColorStop(1, '#4b260e'); return g; })(); ctx.fill(); ctx.strokeStyle = '#2a1206'; ctx.lineWidth = 1.3; ctx.stroke(); ctx.fillStyle = '#1b130c'; ctx.fillRect(6.4, 38.4, 24.6, 3); for (const y of [22, 25.4, 28.8]) line(ctx, [[14, y], [19.4, y - 1]], '#f2e2b8', 1.1); dot(ctx, 13, 18, 6.4, 2.6, '#2a1206'); dot(ctx, 13, 18.2, 5.4, 1.9, '#5b3a1c');
  line(ctx, [[8, 21], [8, 36], [28, 36]], '#d08d52', 1.2);
  line(ctx, [[21, 29], [19, 34], [19, 37]], '#4e240d', 1.3);
  const light = ctx.createRadialGradient(13, 11, 1, 13, 11, 13);
  light.addColorStop(0, '#cbff6088'); light.addColorStop(1, '#adff3a00');
  dot(ctx, 13, 11, 13, 11, light);
  const top = 14 - up * 5; line(ctx, [[13, 18], [13.6, top]], '#abda47', 2.4); for (const s of [-1, 1]) { ctx.save(); ctx.translate(13.5, top + 0.6); ctx.rotate(s * (1.13 - up * 0.39)); dot(ctx, 0, -4 - up, 3.3 + up * 0.5, 5.3 + up, '#2f6a2a'); dot(ctx, -0.3, -4.2 - up, 2.6 + up * 0.5, 4.5 + up, s < 0 ? '#d3ff58' : '#88e037');
    line(ctx, [[0, 0], [0, -7 - up]], '#fff7a8', 1.1); ctx.restore(); } return c;
}

// ---------- the Company Store ----------

/** A fish that was bought this morning, as far as it is out of the ice. */
export function head(wink: boolean) {
  const { c, ctx } = fineCanvas(30, 30), x = 15; ctx.beginPath(); ctx.moveTo(4, 29); ctx.quadraticCurveTo(2, 15, 10, 6.4); ctx.quadraticCurveTo(15, 1.6, 20, 6.4); ctx.quadraticCurveTo(28, 15, 26, 29); ctx.closePath(); ctx.fillStyle = ball(ctx, x - 1, 15, 15, ['#d8f6a2', '#6fb64a', '#2c6a3c']); ctx.fill(); ctx.strokeStyle = '#163a22'; ctx.lineWidth = 1.3; ctx.stroke(); dot(ctx, x, 7.6, 4.2, 2.2, '#1c4a2a'); dot(ctx, x, 7, 3.4, 1.4, '#f2a48c');
  for (const [s, shut] of [[-1, false], [1, wink]] as const) { const u = x + s * 6; if (shut) { dot(ctx, u, 15, 3.8, 3.6, '#4f9440'); line(ctx, [[u - 3, 15.4], [u, 16.8], [u + 3, 15]], '#12301c', 1.4); } else { dot(ctx, u, 15, 4.1, 4.1, '#163a22'); dot(ctx, u, 15, 3.3, 3.3, '#fffbe0'); dot(ctx, u + 0.4, 15.4, 1.7, 1.9, '#14120c'); dot(ctx, u - 0.3, 14.4, 0.7, 0.7, '#fff'); } } line(ctx, [[8, 23], [11, 25.6], [14, 23]], 'rgba(20,60,30,.6)', 1); line(ctx, [[16, 24], [19, 26.4], [22, 24]], 'rgba(20,60,30,.6)', 1);
  const r = rng(4); for (let i = 0; i < 16; i++) { ctx.fillStyle = ['#ffffff', '#d3efee', '#a9d6d8'][i % 3]; ctx.save(); ctx.translate(3 + r() * 24, 25.6 + r() * 4); ctx.rotate(r() * 3); ctx.fillRect(-2.4, -1.8, 4.8, 3.6); ctx.restore(); } return c;
}
/** A number, out of the counter. */
export function slip(n: number) {
  const { c, ctx } = fineCanvas(46, 44); ctx.fillStyle = 'rgba(40,14,4,.4)'; ctx.fillRect(4, 4, 40, 39); ctx.fillStyle = down(ctx, 0, 40, '#fffaf0', '#f0dfb8'); ctx.beginPath(); ctx.moveTo(2, 41); for (let i = 0; i <= 10; i++) ctx.lineTo(2 + i * 4, i % 2 ? 1.4 : 3.6); ctx.lineTo(42, 41); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#a63a26'; ctx.lineWidth = 0.9; ctx.stroke(); text(ctx, 'YOUR NUMBER', 22, 10, 6, '#a63a26'); text(ctx, String(n), 22, 22.6, 19, '#942814'); text(ctx, 'NOW SERVING: 7', 22, 35, 5.6, INK); return c;
}
/** The drawer of the till, `k` of the way out (0 to 1), in front of it. */
export const DRAWER = { w: 0.3, d: 0.44 } as const;
export function drawer(k: number) {
  const pen = new Pen([DRAWER.w, DRAWER.d], 14, 0, 6), out = Math.max(0.03, DRAWER.w * k), at: Space = [0, 0, 1, out, DRAWER.d, 11]; pen.box(at, ['#3a2208', '#b98537', '#8a5a1e'], 'rgba(50,26,4,.9)'); const r = rng(8);
  pen.top([0, 0.03, 0, out - 0.03, DRAWER.d - 0.03, 0], 10.4, (c, W, H) => { c.fillStyle = '#21130a'; c.fillRect(0, 0, W, H); for (let i = 0; i < 26; i++) { const x = r() * W, y = r() * H; dot(c, x, y, 3, 3, '#5a3a10'); dot(c, x - 0.3, y - 0.5, 2.4, 2.4, ['#fbe3a6', '#e0b050', '#c4963e'][i % 3]); } });
  pen.side(at, 'right', (c, W, H) => { c.fillStyle = down(c, 0, H, '#f4dc98', '#c4963e', '#7a4f1c'); c.fillRect(0, 0, W, H); dot(c, W / 2, H / 2 + 1, 5, 3, '#5a3a10');
    dot(c, W / 2, H / 2, 4.5, 2.5, down(c, 2, 8, '#fff2af', '#bb8734', '#5e330e')); }); return pen;
}
/** Sunglasses, black, and the brass stand they are on. `on`: somebody has them. */
export function stand(on: boolean) {
  const { c, ctx } = fineCanvas(60, 54), x = 30; dot(ctx, x, 49, 15, 4.6, '#3a1810'); dot(ctx, x, 47.6, 14, 4, '#c4963e'); dot(ctx, x - 2, 46.8, 9, 2.2, '#fbe3a6'); line(ctx, [[x, 47], [x, 20]], '#5a3a10', 4.4); line(ctx, [[x, 47], [x, 20]], '#d6aa52', 2.8); dot(ctx, x, 19, 5.4, 4.4, '#5a3a10'); dot(ctx, x, 18.4, 4.4, 3.4, '#e0b050');
  ctx.fillStyle = PAPER; rounded(ctx, x - 14, 31, 28, 11, 2); ctx.fill(); ctx.strokeStyle = '#a63a26'; ctx.lineWidth = 1.1; ctx.stroke(); fit(ctx, 'TRY ME', x, 37.2, 7.4, INK, 24); if (on) return c;
  ctx.lineJoin = 'round'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + s * 2.6, 9); ctx.lineTo(x + s * 19, 7.4); ctx.quadraticCurveTo(x + s * 20, 20, x + s * 11.5, 21); ctx.quadraticCurveTo(x + s * 3.4, 20.6, x + s * 2.6, 9); ctx.closePath(); ctx.fillStyle = down(ctx, 7, 21, '#64818c', '#0c1922', '#060707'); ctx.fill(); ctx.strokeStyle = '#050607'; ctx.lineWidth = 2.6; ctx.stroke(); line(ctx, [[x + s * 7, 11], [x + s * 10.6, 17]], 'rgba(238,252,255,.94)', 1.6); line(ctx, [[x + s * 19, 8.4], [x + s * 24, 12]], '#050607', 2.6); } line(ctx, [[x - 4, 9], [x + 4, 9]], '#050607', 3); return c;
}
/** What it says underneath, for whoever has them on: `w` by `h` px. */
export const truth = (words: readonly string[], size: number) => (ctx: Ctx, w: number, h: number) => { ctx.fillStyle = '#0c0c0c'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#f4f2ea'; ctx.fillRect(1.4, 1.4, w - 2.8, h - 2.8); words.forEach((s, i) => fit(ctx, s, w / 2, h / 2 + (i - (words.length - 1) / 2) * size * 1.12 + size * 0.06, size, '#0c0c0c', w - 9)); };
/** The last snack cake, and the glass over it: 52 by 50, its middle at the bottom. `red`: it has been asked. */
export function cake(red: boolean) {
  const { c, ctx } = fineCanvas(56, 56), x = 28; dot(ctx, x, 46, 22, 8, '#3a1810'); dot(ctx, x, 44.4, 21, 7.4, '#c4963e'); dot(ctx, x, 43.4, 18, 5.8, '#f4dc98');
  dot(ctx, x, 43, 16, 4, '#874819'); dot(ctx, x, 42, 15, 3.4, '#b47c32');
  ctx.save(); ctx.translate(x, 36); ctx.rotate(-0.12); ctx.fillStyle = '#6a3a0c'; rounded(ctx, -14.6, -6.6, 29.2, 14, 7); ctx.fill(); ctx.fillStyle = down(ctx, -6, 7, '#ffe9a0', '#f0b548', '#b87418'); rounded(ctx, -13.6, -5.6, 27.2, 12, 6); ctx.fill(); for (const u of [-7, 0, 7]) { dot(ctx, u, 3.6, 1.8, 1.2, '#fffbe8'); } dot(ctx, -6, -3, 5, 1.2, 'rgba(255,255,240,.6)'); ctx.restore();
  ctx.beginPath(); ctx.moveTo(x - 19, 44); ctx.lineTo(x - 19, 24); ctx.bezierCurveTo(x - 19, 2, x + 19, 2, x + 19, 24); ctx.lineTo(x + 19, 44); ctx.ellipse(x, 44, 19, 6.4, 0, 0, Math.PI); ctx.fillStyle = red ? 'rgba(255,120,90,.26)' : 'rgba(190,240,236,.2)'; ctx.fill(); ctx.strokeStyle = 'rgba(232,255,250,.75)'; ctx.lineWidth = 1.3; ctx.stroke(); line(ctx, [[x - 14, 38], [x - 14, 24], [x - 10, 15]], 'rgba(255,255,255,.75)', 2); dot(ctx, x, 7.6, 3.4, 3.4, '#5a3a10'); dot(ctx, x, 7, 2.6, 2.6, red ? '#ff4a30' : '#e0b050'); return c;
}

/** The needle of the scales, straight up, and its foot at the bottom. */
export function pointer() { const { c, ctx } = fineCanvas(6, 12); line(ctx, [[3, 10], [3, 1.8]], '#d24a34', 1.6); dot(ctx, 3, 10, 1.6, 1.6, '#3a1810'); return c; }
/** Every fourth lamp round the platform, alight: `n` of four such pictures; -1: all of them, out. `rx`, `ry`: how large their ring is. */
export function ring(n: number, rx: number, ry: number) {
  const { c, ctx } = fineCanvas(rx * 2 + 36, ry * 2 + 36), x = rx + 18, y = ry + 18; if (n < 0) { for (let i = 0; i < 32; i++) { const a = (i * Math.PI) / 16, u = x + rx * Math.cos(a), v = y + ry * Math.sin(a); dot(ctx, u, v, 3.2, 2.9, '#2a1408'); dot(ctx, u, v, 2.3, 2, '#7a4a1c'); } return c; } for (let i = n; i < 32; i += 4) { const a = (i * Math.PI) / 16, u = x + rx * Math.cos(a), v = y + ry * Math.sin(a), g = ctx.createRadialGradient(u, v, 0.5, u, v, 17); g.addColorStop(0, '#ffe08a'); g.addColorStop(0.22, 'rgba(255,186,70,.75)'); g.addColorStop(1, 'rgba(255,140,30,0)'); dot(ctx, u, v, 17, 17, g); dot(ctx, u, v, 3.2, 2.9, '#fffbe0'); } return c;
}
/** The T of STORE, when it is out: over the sign's own lettering (store/room.ts), `w` by `h` px of it. */
export function dark(ctx: Ctx, w: number, h: number) {
  const x = w / 2 + 21, y = h / 2 - 7, all = 'COMPANY STORE', before = 'COMPANY S'; text(ctx, '', 0, 0, 25, '#7a2a1c'); const wide = (s: string) => ctx.measureText(s).width, at = x - wide(all) / 2 + wide(before), t = wide('T');
  ctx.save(); ctx.beginPath(); ctx.rect(at - 0.2, y - 17, t + 0.4, 32); ctx.clip(); ctx.fillStyle = '#a03a26'; ctx.fillRect(at - 1, y - 16, t + 2, 29); text(ctx, 'T', at + 0.9, y + 1, 25, 'rgba(50,10,4,.55)', 'left'); text(ctx, 'T', at, y, 25, '#6e2417', 'left'); ctx.restore();
}

// ---------- the Residential Wing ----------

/** One of the lamps between the doors, when it is out: over the lit one on the wall. */
export const bulkhead = (ctx: Ctx, w: number, h: number) => { cageLamp(ctx, w / 2, h / 2, false, 1.12); ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = 'rgba(32,22,10,.76)'; ctx.fillRect(0, 0, w, h); ctx.globalCompositeOperation = 'source-over'; };

/** Two eyes behind the slats over a door, `w` by `h` px: where they look, -1 to 1, or shut. */
export const eyes = (k: number, shut = false) => (ctx: Ctx, w: number, h: number) => {
  const x = w / 2 + k * 15, y = h / 2; ctx.save(); rounded(ctx, 5, 5, w - 10, h - 10, 8); ctx.clip(); for (const s of [-1, 1]) { if (shut) { ctx.fillStyle = '#8a6a1c'; ctx.fillRect(x + s * 8 - 4, y - 0.4, 8, 1.1); continue; } const g = ctx.createRadialGradient(x + s * 8, y, 1, x + s * 8, y, 8); g.addColorStop(0, 'rgba(216,255,110,.8)'); g.addColorStop(1, 'rgba(216,255,110,0)'); dot(ctx, x + s * 8, y, 8, 8, g); dot(ctx, x + s * 8, y, 4.9, 4.3, '#e9ff9c'); dot(ctx, x + s * 8 + k * 2, y, 1.6, 3.2, '#1a2408'); }
  for (let v = 6; v < h - 5; v += 3.4) { ctx.fillStyle = 'rgba(30,35,31,.72)'; ctx.fillRect(5, v, w - 10, 0.9); } ctx.restore();
};

// ---------- everybody's own room ----------

/** The valve's wheel while it turns, over the one on the wall: a whole spoke's way in so many steps. */
export const VALVE = { w: 46, h: 40, steps: 5 } as const;
export function valve(ctx: Ctx, x: number, y: number, turn: number) { dot(ctx, x, y + 1, 14, 14, '#2c1a14');
  dot(ctx, x, y, 13, 13, down(ctx, y - 13, y + 13, '#fff2c3', '#98602c', '#362418'));
  for (const u of [-8, 8]) for (const v of [-8, 8]) rivet(ctx, x + u, y + v, 1.5, '#f2cd85');
  dot(ctx, x, y, 9.8, 9.8, '#452a21'); wheelOf(ctx, x, y, turn); }
/** The rug is round, and two tiles wide: this is how far its edge goes, from its middle, flat (70 px to a tile), and from where on it can be lifted. */
const RUG = { r: 66, from: 30, w: 232, h: 168 } as const;
/** A canvas over the whole rug, as it lies there: x to our right, y toward us. */
function onRug(draw: (ctx: Ctx) => void) { const { c, ctx } = fineCanvas(RUG.w, RUG.h); ctx.translate(RUG.w / 2, RUG.h / 2); ctx.scale((HW * Math.SQRT2) / 70, (HH * Math.SQRT2) / 70); draw(ctx); return c; }
const nearer = (ctx: Ctx, y: number, r: number, from: number, farther = false) => { ctx.beginPath(); ctx.rect(-90, farther ? from - 200 : from, 180, 200); ctx.clip(); ctx.beginPath(); ctx.arc(0, y, r, 0, 7); };
/** The part of it that one takes hold of. */
export const underEdge = () => onRug((ctx) => { ctx.save(); nearer(ctx, 0, RUG.r, RUG.from); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore(); });
/** Its near edge turned back, `k` of the way (0 to 1), and one of four things under it. */
export const lifted = (k: number, sort: number) => onRug((ctx) => {
  const { r } = RUG, q = r - k * (r - 14), rand = rng(7 + sort); if (k <= 0) return;
  // The floor, where the light hasn't been.
  ctx.save(); nearer(ctx, 0, r + 1.5, q); ctx.clip(); ctx.fillStyle = '#4e4a30'; ctx.fillRect(-90, -90, 180, 180); ctx.strokeStyle = 'rgba(20,18,8,.5)'; ctx.lineWidth = 1.2; for (let i = -6; i < 7; i++) for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(i * 24.75 - 90, -90 * s); ctx.lineTo(i * 24.75 + 90, 90 * s); ctx.stroke(); }
  for (let i = 0; i < 240; i++) { ctx.fillStyle = `rgba(${i % 2 ? '214,204,166' : '30,24,10'},${rand() * 0.3})`; ctx.fillRect(rand() * 140 - 70, rand() * 80 - 10, 1 + rand() * 3, 1); } const y = 42;
  if (sort === 0) for (const [u, v, s] of [[-17, y - 2, 7.5], [3, y + 3, 9], [20, y - 4, 6]] as const) { for (let i = 0; i < 34; i++) { const a = rand() * 7; line(ctx, [[u, v], [u + Math.cos(a) * s * (0.6 + rand() * 0.7), v + Math.sin(a) * s * (0.6 + rand() * 0.6)]], `rgba(${200 + rand() * 40},${190 + rand() * 40},${164 + rand() * 40},.55)`, 0.9); } for (const e of [-1, 1]) { dot(ctx, u + e * s * 0.28, v - 1, 1.5, 1.7, '#17130b'); dot(ctx, u + e * s * 0.28 - 0.5, v - 1.6, 0.5, 0.5, '#fff'); } }
  if (sort === 1) { dot(ctx, 1, y + 1, 11, 11, 'rgba(244,236,206,.34)'); dot(ctx, 1, y + 1, 8.6, 8.6, '#4a1008'); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; dot(ctx, Math.cos(a) * 7.6, y + Math.sin(a) * 7.6, 1.5, 1.5, '#d6aa52'); } dot(ctx, 0, y, 7.2, 7.2, '#c2402c'); trefoil(ctx, 0, y, 5.2, '#fbeecb'); }
  if (sort === 2) { ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r - 9, 0, 7); ctx.clip(); ctx.fillStyle = '#7d5a1c'; ctx.fillRect(-90, -90, 180, 180); dot(ctx, 0, 0, r - 13, r - 13, '#143a24'); dot(ctx, 0, 0, r - 17, r - 17, '#ad9258'); dot(ctx, 0, 0, r - 19, r - 19, '#143d2a'); trefoil(ctx, 0, 0, r * 0.5, '#b6ec3a'); ctx.restore(); }
  if (sort === 3) { ctx.save(); ctx.translate(0, y); ctx.rotate(-0.08); ctx.fillStyle = 'rgba(10,8,2,.5)'; ctx.fillRect(-24, -9, 50, 20); ctx.fillStyle = PAPER; ctx.fillRect(-26, -11, 50, 20); fit(ctx, 'PUT THIS BACK.', -1, -4.6, 8, INK, 44); fit(ctx, 'MANAGEMENT', -1, 4, 6.6, '#a63a26', 34); ctx.restore(); }
  const shade = ctx.createLinearGradient(0, q, 0, q + 26); shade.addColorStop(0, 'rgba(0,0,0,.6)'); shade.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = shade; ctx.fillRect(-90, q, 180, 26); ctx.restore();
  // Its other side, over what is left lying.
  ctx.save(); nearer(ctx, 2 * q, r, q, true); ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.65)'; ctx.shadowBlur = 9; ctx.shadowOffsetY = -2; ctx.fillStyle = '#a98d5c'; ctx.fill(); ctx.restore(); ctx.save(); ctx.clip(); ctx.fillStyle = down(ctx, q - 30, q, '#705235', '#b29360', '#e2c896', '#5b3b1b'); ctx.fillRect(-90, q - 120, 180, 120); ctx.strokeStyle = 'rgba(70,46,16,.34)'; ctx.lineWidth = 0.8; for (let i = -90; i < 90; i += 3) { ctx.beginPath(); ctx.moveTo(i, q); ctx.lineTo(i, q - 120); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-90, q - 60 + i); ctx.lineTo(90, q - 60 + i); ctx.stroke(); } ctx.restore();
  ctx.beginPath(); ctx.arc(0, 2 * q, r - 2, 0, 7); ctx.strokeStyle = '#5b431c'; ctx.lineWidth = 4; ctx.stroke(); ctx.strokeStyle = '#c4a666'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore(); line(ctx, [[-Math.sqrt(Math.max(0, r * r - q * q)), q], [Math.sqrt(Math.max(0, r * r - q * q)), q]], 'rgba(255,240,200,.5)', 1.4);
});

/** One sock: 30 by 30. */
export function sock() {
  const { c, ctx } = fineCanvas(30, 30), shape = new Path2D('M8 3 L17 4 L16.4 14 Q17 17 22 19 Q27 21.4 25.4 25.4 Q23.6 28.4 17 27 Q8.6 25 7.6 18 Z'); ctx.save(); ctx.translate(1.4, 1.6); ctx.fillStyle = 'rgba(20,10,2,.4)'; ctx.fill(shape); ctx.restore(); ctx.save(); ctx.clip(shape); ctx.fillStyle = down(ctx, 3, 28, '#fff2cf', '#c5ad87', '#ffefca', '#957858'); ctx.fillRect(0, 0, 30, 30); ctx.fillStyle = '#c2402c'; for (const y of [6.6, 11.6, 16.6]) ctx.fillRect(4, y, 24, 2.5); dot(ctx, 25, 25, 6, 5, '#c2402c'); dot(ctx, 9, 21.6, 4.4, 4.6, '#c2402c'); ctx.restore(); ctx.strokeStyle = '#5a2a18'; ctx.lineWidth = 1.2; ctx.stroke(shape); dot(ctx, 23.4, 22.6, 1.9, 1.5, '#5a2a18'); return c;
}
/** A book with its cover to us, 38 by 48: one of four sorts. */
export function book(sort: number) {
  const { c, ctx } = fineCanvas(38, 48), [hi, mid, lo] = [['#d4583e', '#a63a26', '#6a1e12'], ['#4d8f80', '#2f6c61', '#17403a'], ['#e8b84a', '#b9822a', '#6f4a12'], ['#7f74a8', '#584d80', '#342b52']][sort % 4]; ctx.fillStyle = 'rgba(10,6,2,.45)'; rounded(ctx, 5, 5, 31, 41, 2); ctx.fill(); ctx.fillStyle = '#f2e6c8'; ctx.fillRect(5, 3.4, 29, 40); ctx.fillStyle = '#c9b98f'; for (let y = 5; y < 42; y += 2.4) ctx.fillRect(31, y, 3, 0.8);
  const g = ctx.createLinearGradient(2, 0, 32, 0); g.addColorStop(0, lo); g.addColorStop(0.14, mid); g.addColorStop(0.2, lo); g.addColorStop(0.26, hi); g.addColorStop(1, mid); ctx.fillStyle = g; rounded(ctx, 2, 2, 30, 41, 2); ctx.fill(); ctx.strokeStyle = 'rgba(20,8,2,.8)'; ctx.lineWidth = 1.1; ctx.stroke(); ctx.strokeStyle = 'rgba(251,227,166,.8)'; ctx.lineWidth = 0.9; ctx.strokeRect(10, 5.4, 19, 34); trefoil(ctx, 19.5, 27, 6.4, '#f6dfa8'); ctx.fillStyle = '#f6dfa8'; ctx.fillRect(12.6, 10, 14, 1.8); ctx.fillRect(14.6, 13.6, 10, 1.4); return c;
}
