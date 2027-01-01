import { text } from '../decor';
import { rng } from '../draw';
import { fineCanvas } from '../fine';
import { type Part, Pen, type Space, type Tones, build } from '../homes/model';
import { down, rivet, rounded, trefoil } from '../homes/paint';
import { HH, HW } from '../iso';
import type { Ctx } from '../works';
import { BACK, PAYS } from './prices';

// What stands in the Company Store and isn't for sale: the counter with its till and scales, the round platform for the day's two, the
// plinths, the small model of the larger room, and the price on everything. Prices come from prices.ts, here too.

const CREAM = '#f1e3c2', TEAL = '#2f6c61', RED = '#a63a26', BRASS = '#c4963e', INK = '#3a1810';
const GOLD: Tones = ['#8a6424', '#d6aa52', '#fbe3a6'], WOOD: Tones = ['#c98f58', '#a56c3b', '#7a4a26'], GREEN: Tones = ['#4d8f80', TEAL, '#1f4d45'], IRON: Tones = ['#1b2322', '#4d5a58', '#aebbb7'];
const disc = (ctx: Ctx, x: number, y: number, rx: number, ry: number, col: string | CanvasGradient) => { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill(); };
export const priced = (n: number) => n.toLocaleString('en-US');

/** A bottle cap, as everything here is counted in. */
export function cap(ctx: Ctx, x: number, y: number, r: number) {
  ctx.beginPath(); for (let i = 0; i <= 42; i++) { const a = (i / 42) * Math.PI * 2, q = r * (i % 2 ? 0.9 : 1); ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } ctx.closePath();
  ctx.fillStyle = down(ctx, y - r, y + r, '#fbe3a6', BRASS, '#7a571f'); ctx.fill(); ctx.strokeStyle = '#5a3a10'; ctx.lineWidth = 0.7; ctx.stroke(); disc(ctx, x, y, r * 0.7, r * 0.7, '#e0b050'); trefoil(ctx, x, y, r * 0.52, '#5a3a10');
}

/** The price of something, on a card. */
export function ticket(price: number) {
  const words = priced(price), w = 48 + words.length * 8.6, h = 34, { c, ctx } = fineCanvas(w, h);
  ctx.fillStyle = 'rgba(48,20,6,.4)'; rounded(ctx, 5, 6, w - 8, h - 9, 5); ctx.fill();
  ctx.fillStyle = down(ctx, 2, h - 6, '#fff6dc', CREAM, '#dcc393'); rounded(ctx, 3, 2, w - 8, h - 9, 5); ctx.fill(); ctx.strokeStyle = RED; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.fillStyle = down(ctx, h - 8, h - 3, '#663715', '#ffdc85', '#8b4d14');
  rounded(ctx, 6, h - 8, w - 14, 5, 2); ctx.fill();
  cap(ctx, 15.5, 14.6, 8); text(ctx, words, (w + 20) / 2, 15.6, 18, INK); return c;
}
/** On the table with the model: that it makes one's own room larger, and the price; or, for whoever has it, that it is theirs. */
export function upgrade(price?: number) {
  const w = 128, h = 54, { c, ctx } = fineCanvas(w, h), x = (w - 2) / 2;
  ctx.fillStyle = 'rgba(48,20,6,.4)'; rounded(ctx, 5, 6, w - 8, h - 9, 6); ctx.fill();
  ctx.fillStyle = down(ctx, 2, h - 6, '#fff6dc', CREAM, '#dcc393'); rounded(ctx, 3, 2, w - 8, h - 9, 6); ctx.fill();
  ctx.save(); rounded(ctx, 3, 2, w - 8, h - 9, 6); ctx.clip(); ctx.fillStyle = price === undefined ? TEAL : RED; ctx.fillRect(3, 2, w - 8, 19); ctx.restore();
  ctx.strokeStyle = price === undefined ? TEAL : RED; ctx.lineWidth = 1.8; rounded(ctx, 3, 2, w - 8, h - 9, 6); ctx.stroke(); text(ctx, 'ROOM UPGRADE', x, 12.6, 13.5, '#fbeecb');
  if (price !== undefined) { const words = priced(price), half = words.length * 4.3; cap(ctx, x - half - 7, 33.4, 8); text(ctx, words, x + 10, 34.4, 18, INK); return c; }
  ctx.strokeStyle = '#2f8a4a'; ctx.lineWidth = 3.4; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(x - 39, 33.5); ctx.lineTo(x - 34, 38.5); ctx.lineTo(x - 25, 27.5); ctx.stroke(); text(ctx, 'YOURS', x + 10, 34.4, 18, INK); return c;
}

// ---------- the platform ----------

/** Round, low enough to be seen over from anywhere. Its middle and how wide it is, in tiles; how high it is, px. */
export const ROUND = { x: 4.6, y: 3.8, r: 1.38, z: 14 } as const;
export function platform() {
  const rx = ROUND.r * Math.SQRT2 * HW, ry = ROUND.r * Math.SQRT2 * HH, pad = 12, w = rx * 2 + pad * 2, h = ry * 2 + ROUND.z + pad * 2, x = w / 2, y = pad + ry, { c, ctx } = fineCanvas(w, h);
  ctx.save(); ctx.shadowColor = 'rgba(20,8,2,.6)'; ctx.shadowBlur = 10; disc(ctx, x, y + ROUND.z + 1, rx, ry, '#2a1008'); ctx.restore();
  const side = ctx.createLinearGradient(x - rx, 0, x + rx, 0); side.addColorStop(0, '#c24a31'); side.addColorStop(0.45, RED); side.addColorStop(1, '#5a1c12');
  ctx.fillStyle = side; ctx.beginPath(); ctx.ellipse(x, y + ROUND.z, rx, ry, 0, 0, Math.PI); ctx.lineTo(x - rx, y); ctx.ellipse(x, y, rx, ry, 0, Math.PI, 0, true); ctx.fill();
  // What it is, round its front edge.
  const words = 'TODAY ONLY   ·   TODAY ONLY'; ctx.save(); [...words].forEach((s, i) => { const a = ((i - (words.length - 1) / 2) / words.length) * 1.7, px = x + Math.sin(a) * rx, py = y + Math.cos(a) * ry + ROUND.z / 2 + 0.6; ctx.save(); ctx.translate(px, py); ctx.transform(1, -Math.tan(a) * (ry / rx), 0, 1, 0, 0); text(ctx, s, 0, 0, 10, '#f6dfa8'); ctx.restore(); }); ctx.restore();
  disc(ctx, x, y, rx, ry, BRASS); disc(ctx, x, y - 0.8, rx - 2.5, ry - 2, '#f4dc98'); disc(ctx, x, y, rx - 5, ry - 4, TEAL);
  ctx.save(); ctx.beginPath(); ctx.ellipse(x, y, rx - 5, ry - 4, 0, 0, 7); ctx.clip();
  for (let i = 0; i < 32; i += 2) { const a = (i / 32) * Math.PI * 2, b = ((i + 1) / 32) * Math.PI * 2; ctx.fillStyle = 'rgba(178,228,206,.16)'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * rx, y + Math.sin(a) * ry); ctx.lineTo(x + Math.cos(b) * rx, y + Math.sin(b) * ry); ctx.fill(); }
  const lit = ctx.createRadialGradient(x, y - 10, 10, x, y, rx); lit.addColorStop(0, 'rgba(255,240,196,.34)'); lit.addColorStop(1, 'rgba(10,30,26,.3)'); ctx.fillStyle = lit; ctx.fillRect(0, 0, w, h); ctx.restore();
  ctx.strokeStyle = '#1f4d45'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(x, y, rx - 5, ry - 4, 0, 0, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(246,223,168,.6)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.ellipse(x, y, rx - 14, ry - 10, 0, 0, 7); ctx.stroke();
  // Flush studs around the turntable, with two pools of light for today's pieces.
  for (let i = 0; i < 32; i++) {
    const a = i * Math.PI / 16;
    rivet(ctx, x + (rx - 9) * Math.cos(a), y + (ry - 7) * Math.sin(a), 1.65, '#ffe29c');
  }
  for (const centre of [x - 60, x + 60]) {
    const g = ctx.createRadialGradient(centre, y, 4, centre, y, 44);
    g.addColorStop(0, '#ffe5a082'); g.addColorStop(1, '#ffd78e00');
    disc(ctx, centre, y, 44, 40, g);
  }
  return { c, y: y / h }; // (its middle, down the picture)
}

/** Two brass posts and a rail, for what hangs on walls: they stand behind it. */
export function easel(size: readonly [number, number], turn: 0 | 1, up: number) {
  const pen = new Pen([size[0], 0], 150, turn), m = size[0] / 2, a = Math.min(0.34, size[0] * 0.32);
  for (const u of [m - a, m + a]) { const [x, y] = pen.P(u, 0, 0); disc(pen.ctx, x, y, 8, 5.4, '#5a3a10'); disc(pen.ctx, x, y - 1.6, 7.4, 4.8, BRASS); pen.bar([[u, 0, 1], [u, 0, up]], 3.4, GOLD); }
  pen.bar([[m - a, 0, 26], [m + a, 0, 26]], 2.4, GOLD); return pen;
}

// ---------- the plinths ----------

/** What the stool and the plant stand on: `z` px high. */
export function plinth(w: number, d: number, z: number) {
  const pen = new Pen([w, d], z, 0), at: Space = [0, 0, 0, w, d, z]; pen.shadow([0.02, 0.02, 0, w + 0.03, d + 0.03, 0], 0.5);
  pen.box(at, [CREAM, RED, '#7e2617']);
  for (const s of ['front', 'right'] as const) pen.side(at, s, (ctx, W, H) => { ctx.fillStyle = 'rgba(255,232,190,.45)'; ctx.fillRect(0, 0, W, 1.6); if (H > 20) { ctx.strokeStyle = 'rgba(255,226,170,.55)'; ctx.lineWidth = 1.2; rounded(ctx, 5, 6, W - 10, H - 12, 3); ctx.stroke(); } });
  pen.top(at, z, (ctx, W, H) => {
    ctx.fillStyle = down(ctx, 0, H, '#13322f', '#397666', '#153835'); ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = down(ctx, 0, H, '#fff4c9', '#c27723', '#ffdf86'); ctx.lineWidth = 2.4; ctx.strokeRect(1.4, 1.4, W - 2.8, H - 2.8); ctx.strokeStyle = '#caaf6e'; ctx.lineWidth = 2; ctx.strokeRect(6, 6, W - 12, H - 12); });
  return pen;
}

// ---------- the counter ----------

/** Along two sides of a corner of the room, w by d tiles; nobody goes behind it. */
export const COUNTER = { x: 0, y: 4.3, w: 2.4, d: 2.4 } as const;
/** What stands on it, and behind it: each where it is from that corner (tiles). Each can be drawn by itself, over the same one (quirks/store.ts). */
export const ON = { scales: [2.09, 1.5], till: [1.88, 0.36], bell: [2.12, 2.1], ice: [0.8, 1.58], top: 46, deep: 0.62 } as const;
/** A pen for something on the counter: as large as the counter itself. */
export const counterPen = () => new Pen([COUNTER.w, COUNTER.d], 112, 0);
const TOP = ON.top;
export function counter() {
  const { w, d } = COUNTER, pen = counterPen(), { deep } = ON, a = w - deep, r = rng(5);
  pen.shadow([0, 0.02, 0, w + 0.04, d + 0.03, 0], 0.5);
  /** One run of it: boards, a teal panel, a brass rail for one's foot, and the top. */
  const run = (at: Space): Part => ({ at, paint: (p) => {
    const [u0, v0, , u1, v1] = at; p.box([u0 + 0.02, v0 + 0.02, 0, u1 - 0.03, v1 - 0.03, TOP - 5], GREEN);
    for (const s of ['front', 'right'] as const) p.side([u0 + 0.02, v0 + 0.02, 0, u1 - 0.03, v1 - 0.03, TOP - 5], s, (ctx, W, H) => {
      ctx.fillStyle = down(ctx, 0, H, '#102621', '#35705e', '#184037'); ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#3f130b'; ctx.fillRect(0, H - 6, W, 6); ctx.fillStyle = RED; ctx.fillRect(0, 0, W, 5); ctx.fillStyle = 'rgba(255,220,180,.4)'; ctx.fillRect(0, 5, W, 1);
      const n = Math.max(1, Math.round(W / 44)), wide = W / n; for (let i = 0; i < n; i++) { rounded(ctx, i * wide + 5, 10, wide - 10, H - 21, 3); ctx.fillStyle = 'rgba(200,240,220,.1)'; ctx.fill(); ctx.strokeStyle = 'rgba(10,40,34,.7)'; ctx.lineWidth = 1.4; ctx.stroke(); }
      if (s === 'right') { ctx.fillStyle = down(ctx, H - 13, H - 9, '#fbe3a6', '#8a6424'); ctx.fillRect(0, H - 13, W, 3.6); }
    });
    p.box([u0, v0, TOP - 5, u1, v1, TOP], WOOD); p.top([u0, v0, 0, u1, v1, 0], TOP, (ctx, W, H) => {
      ctx.fillStyle = down(ctx, 0, H, '#8d4621', '#dd9a57', '#a96331', '#d68842'); ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#52220860'; ctx.lineWidth = 1;
      for (let y = 12; y < H; y += 12) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.bezierCurveTo(W/3, y-2, W/2, y+2, W, y); ctx.stroke();
      }
      for (let i = 0; i < W * H / 260; i++) { ctx.fillStyle = r() < 0.5 ? `rgba(70,28,4,${r() * 0.22})` : `rgba(255,206,140,${r() * 0.24})`; ctx.fillRect(r() * W, r() * H, 5 + r() * 26, 0.9); } ctx.strokeStyle = 'rgba(255,220,160,.5)'; ctx.lineWidth = 1.4; ctx.strokeRect(1, 1, W - 2, H - 2); });
  } });
  const parts: Part[] = [run([0, 0, 0, a, 0.6, TOP]), run([a, 0, 0, w, d, TOP]), { at: [0.35, 1.2, 0, 1.25, 1.95, 40], paint: crate }];
  build(pen, parts); scales(pen, ...ON.scales); till(pen, ...ON.till); bell(pen, ...ON.bell);
  return pen;
}
/** Where what was sold goes: a steel tub of ice, with a tail or two. */
export function crate(p: Pen) {
  const at: Space = [0.4, 1.25, 0, 1.2, 1.9, 24]; p.shadow(at, 0.4); p.box(at, ['#dfeee9', '#8fa8a2', '#647b76']);
  p.side(at, 'front', (ctx, W, H) => { ctx.fillStyle = 'rgba(20,40,40,.25)'; for (let x = 8; x < W - 4; x += 12) ctx.fillRect(x, 5, 2, H - 9); text(ctx, 'FISH', W / 2, H / 2, 11, '#1f3a38'); });
  p.top([0.45, 1.3, 0, 1.15, 1.85, 0], 24, (ctx, W, H) => { const r = rng(9); for (let i = 0; i < 90; i++) { ctx.fillStyle = ['#ffffff', '#d3efee', '#a9d6d8'][Math.floor(r() * 3)]; ctx.save(); ctx.translate(r() * W, r() * H); ctx.rotate(r() * 3); ctx.fillRect(-2.6, -2, 5.2, 4); ctx.restore(); } });
  for (const [u, v, col, t] of [[0.62, 1.5, '#5fb7a8', -0.2], [0.95, 1.62, '#e0862c', 0.35]] as const) {
    const [x, y] = p.P(u, v, 24), { ctx } = p; ctx.save(); ctx.translate(x, y); ctx.rotate(t); ctx.fillStyle = col; ctx.strokeStyle = 'rgba(20,30,30,.6)'; ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.moveTo(-3.4, 2); ctx.quadraticCurveTo(-1.6, -6, -1.4, -9); ctx.quadraticCurveTo(-7, -13, -7.4, -18); ctx.quadraticCurveTo(-1, -16, 0, -12.4); ctx.quadraticCurveTo(1, -16, 7.4, -18); ctx.quadraticCurveTo(7, -13, 1.4, -9); ctx.quadraticCurveTo(1.6, -6, 3.4, 2); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  }
}
function till(p: Pen, u: number, v: number) {
  const at: Space = [u, v, TOP, u + 0.44, v + 0.52, TOP + 15], back: Space = [u, v + 0.02, TOP + 15, u + 0.2, v + 0.5, TOP + 36]; p.shadow([u, v, 0, u, v, 0], 0);
  p.box(at, ['#e9c878', '#b98537', '#7a4f1c']); p.side(at, 'right', (ctx, W, H) => { ctx.fillStyle = '#5a3a10'; ctx.fillRect(4, 3, W - 8, H - 6); ctx.fillStyle = '#c4963e'; ctx.fillRect(5, 4, W - 10, H - 8); ctx.fillStyle = '#5a3a10'; ctx.fillRect(W / 2 - 4, H / 2 - 1, 8, 2); });
  p.box(back, ['#fbe3a6', '#c4963e', '#8a5f22']); p.side(back, 'right', (ctx, W, H) => { ctx.fillStyle = '#10201c'; rounded(ctx, 4, 3, W - 8, 9, 2); ctx.fill(); text(ctx, String(PAYS.common), W / 2, 8, 7.5, '#d9ff9a'); ctx.fillStyle = 'rgba(90,58,16,.5)'; ctx.fillRect(4, H - 6, W - 8, 1.4); });
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const [x, y] = p.P(u + 0.27 + j * 0.1, v + 0.08 + i * 0.12, TOP + 15); disc(p.ctx, x, y, 2.6, 1.9, '#5a3a10'); disc(p.ctx, x, y - 1.6, 2.4, 1.7, i === 3 && j ? '#d24a34' : '#fff6dc'); }
}
/** Where its dial is, from its middle on the counter: (u - 0.1, v), so high. */
export const DIAL_UP = TOP + 42;
export function scales(p: Pen, u: number, v: number, needle = true) {
  const { ctx } = p, at: Space = [u - 0.17, v - 0.2, TOP, u + 0.17, v + 0.2, TOP + 9]; p.box(at, ['#e64b29', '#ab2419', '#711316']);
  const [x, y] = p.P(u, v, TOP + 9); p.bar([[u - 0.1, v, TOP + 9], [u - 0.1, v, TOP + 34]], 3.6, IRON);
  const [cx, cy] = p.P(u - 0.1, v, DIAL_UP); disc(ctx, cx, cy, 15, 15, down(ctx, cy - 15, cy + 15, '#ff8052', '#bb2717', '#66110d'));
  disc(ctx, cx, cy, 13, 13, '#5a1c12'); disc(ctx, cx, cy, 11.4, 11.4, '#fff6dc'); ctx.strokeStyle = '#3a1810'; ctx.lineWidth = 1; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 8.4, cy + Math.sin(a) * 8.4); ctx.lineTo(cx + Math.cos(a) * 10.4, cy + Math.sin(a) * 10.4); ctx.stroke(); }
  if (needle) { ctx.strokeStyle = '#d24a34'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + 5, cy - 6.6); ctx.stroke(); } disc(ctx, cx, cy, 1.8, 1.8, '#3a1810');
  disc(ctx, x + 5, y - 5, 16, 8, '#5d6f6b'); disc(ctx, x + 5, y - 7, 16, 8, '#dfe9e4'); disc(ctx, x + 5, y - 6.4, 12.6, 5.8, down(ctx, y - 12, y, '#425054', '#c4cdc8', '#ffedcb'));
}
export function bell(p: Pen, u: number, v: number) { const [x, y] = p.P(u, v, TOP), { ctx } = p; disc(ctx, x, y, 7.5, 4.6, '#3a1810'); ctx.fillStyle = down(ctx, y - 10, y, '#fbe3a6', BRASS, '#7a571f'); ctx.beginPath(); ctx.ellipse(x, y - 1.4, 6.4, 7.4, 0, Math.PI, 0); ctx.ellipse(x, y - 1.4, 6.4, 3.4, 0, 0, Math.PI); ctx.fill(); disc(ctx, x, y - 9.4, 1.6, 1.3, '#5a3a10'); }

/** What the counter pays, in enamel on the wall behind it: its middle at (x, y). */
export function board(ctx: Ctx, x: number, y: number) {
  const w = 134, h = 106, l = x - w / 2, t = y - 60;
  ctx.fillStyle = 'rgba(60,28,8,.35)'; rounded(ctx, l + 3, t + 5, w, h, 6); ctx.fill(); ctx.fillStyle = down(ctx, t, t + h, '#f4dc98', BRASS, '#7a571f'); rounded(ctx, l, t, w, h, 6); ctx.fill();
  ctx.fillStyle = down(ctx, t, t + h, '#3f8474', TEAL, '#1f4d45'); rounded(ctx, l + 3.4, t + 3.4, w - 6.8, h - 6.8, 4); ctx.fill();
  for (const a of [l + 7, l + w - 7]) for (const b of [t + 7, t + h - 7]) rivet(ctx, a, b, 1.65, '#ffcb6b');
  text(ctx, 'WE BUY FISH', x, t + 18, 19, '#fbeecb'); ctx.fillStyle = '#f6dfa899'; ctx.fillRect(l + 14, t + 30, w - 28, 1.2);
  Object.entries(PAYS).forEach(([rarity, pays], i) => {
    const row = t + 41 + i * 12.6; ctx.save(); ctx.font = "400 12.5px 'Bebas Neue', Impact, sans-serif"; ctx.textBaseline = 'middle'; ctx.fillStyle = '#f6dfa8'; ctx.textAlign = 'left'; ctx.fillText(rarity.toUpperCase(), l + 15, row); ctx.textAlign = 'right'; ctx.fillText(priced(pays), l + w - 30, row); ctx.restore(); cap(ctx, l + w - 20, row - 0.6, 5);
  });
  // And what came from here goes back for part of its price.
  ctx.fillStyle = '#f6dfa899'; ctx.fillRect(l + 14, t + 86, w - 28, 1.2); ctx.save(); ctx.font = "400 12.5px 'Bebas Neue', Impact, sans-serif"; ctx.textBaseline = 'middle'; ctx.fillStyle = '#f6dfa8'; ctx.textAlign = 'left'; ctx.fillText('OUR FURNITURE', l + 15, t + 95, 58); ctx.textAlign = 'right'; ctx.fillText(BACK === 0.5 ? 'HALF PRICE' : `${Math.round(BACK * 100)}%`, l + w - 14, t + 95, 44); ctx.restore();
  for (const a of [l + 8, l + w - 8]) for (const b of [t + 8, t + h - 8]) rivet(ctx, a, b, 1.5, '#f0d08c');
}

// ---------- the model of the larger room ----------

/** On a table, w by d tiles. */
export const MODEL = { x: 3.6, y: 6, w: 1.75, d: 0.75 } as const;
export function model() {
  const { w, d } = MODEL, pen = new Pen([w, d], 96, 0), table = 30, k = 0.145; // (tiles of table to a tile of the model)
  pen.shadow([0.04, 0.04, 0, w, d, 0], 0.5);
  for (const u of [0.08, w - 0.08]) for (const v of [0.08, d - 0.08]) pen.bar([[u, v, 0], [u, v, table - 3]], 4.6, ['#3f1f0c', '#8a5a30', '#c98f58']);
  pen.box([0, 0, table - 5, w, d, table], WOOD); pen.top([0, 0, 0, w, d, 0], table, (ctx, W, H) => { ctx.fillStyle = 'rgba(120,20,10,.75)'; ctx.fillRect(6, 4, W - 12, H - 8); ctx.strokeStyle = '#f6dfa8'; ctx.lineWidth = 1; ctx.strokeRect(8, 6, W - 16, H - 12); });
  for (const v of [0.025, d - 0.025]) pen.bar([[0.03, v, table], [w - 0.03, v, table]], 2.1, GOLD);
  // The room itself, eight tiles by six, less a bit of the front so that it fits: what one would see through its ceiling.
  const x = 0.22, y = 0.06, W8 = 8 * k, H6 = 4.4 * k, z = table + 5, wall = 27, at = (a: number, b: number, up = 0): readonly [number, number, number] => [x + a * k, y + b * k, z + up];
  pen.box([x - 0.02, y - 0.02, table, x + W8, y + H6, z], ['#5b4030', '#7a5238', '#4a3020']);
  pen.top([x, y, 0, x + W8, y + H6, 0], z, (ctx, W, H) => { const s = W / 16; for (let i = 0; i < 16; i++) for (let j = 0; j * s < H; j++) { ctx.fillStyle = (i + j) % 2 ? '#a8b48c' : '#6f8f78'; ctx.fillRect(i * s, j * s, s, s); } });
  const quad = (a: readonly [number, number, number], b: readonly [number, number, number], col: string, low: string) => { pen.fill([pen.P(a[0], a[1], a[2] + wall), pen.P(b[0], b[1], b[2] + wall), pen.P(...b), pen.P(...a)], col, 'rgba(60,34,14,.6)', 0.8); pen.fill([pen.P(a[0], a[1], a[2] + 11), pen.P(b[0], b[1], b[2] + 11), pen.P(...b), pen.P(...a)], low); };
  quad(at(0, 4.4), at(0, 0), '#e4cd9f', '#4b7f6a'); quad(at(0, 0), at(8, 0), '#f1e0ba', '#5c927c');
  pen.fill([pen.P(...at(0, 2, 17)), pen.P(...at(0, 1, 17)), pen.P(...at(0, 1)), pen.P(...at(0, 2))], '#c98a34', '#5a3a10', 0.8); // the door
  pen.fill([pen.P(...at(4.4, 0, 22)), pen.P(...at(6.2, 0, 22)), pen.P(...at(6.2, 0, 13)), pen.P(...at(4.4, 0, 13))], '#9fd8ee', '#8a5a26', 1); pen.fill([pen.P(...at(4.4, 0, 17)), pen.P(...at(6.2, 0, 17)), pen.P(...at(6.2, 0, 13)), pen.P(...at(4.4, 0, 13))], '#7fbf58');
  const box = (a: number, b: number, w2: number, d2: number, tall: number, tones: Tones, from = 0) => pen.box([x + a * k, y + b * k, z + from, x + (a + w2) * k, y + (b + d2) * k, z + from + tall], tones, 'rgba(30,16,6,.5)');
  { const [px, py] = pen.P(...at(4.2, 2.6)); disc(pen.ctx, px, py, 11, 7.8, '#2f6c3a'); disc(pen.ctx, px, py, 8, 5.7, '#a8d83c'); }
  box(1.4, 0.1, 1, 0.5, 11, ['#6fa07f', '#33b3a6', '#2a8f86']); box(6.7, 0.1, 1, 1, 6, ['#a5512c', '#8a3f20', '#5c2612']); box(6.7, 0.1, 1, 0.3, 13, ['#a5512c', '#8a3f20', '#5c2612']);
  box(0.1, 2.7, 1, 1.7, 5, ['#7fa39a', '#4b6f66', '#35524b']); box(0.25, 2.8, 0.7, 0.5, 2, ['#fff6dc', '#e4d6b2', '#c4b48c'], 5); box(3.2, 0.1, 0.6, 0.4, 14, WOOD);
  { const [px, py] = pen.P(...at(0.4, 0.4)); pen.bar([at(0.4, 0.4), at(0.4, 0.4, 15)], 1.3, GOLD); disc(pen.ctx, px, py - 17, 4.4, 4, '#ffd77a'); disc(pen.ctx, px, py - 17, 2.4, 2.2, '#fff6dc'); }
  return pen;
}
