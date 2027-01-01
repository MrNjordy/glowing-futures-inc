import { makersPlate } from '../crafting/furniture';
import { text } from '../decor';
import { rng } from '../draw';
import { HH, HW } from '../iso';
import { type Ctx, FT } from '../works';
import type { Art } from './art';
import { type Flat, type Part, type Pen, type Side, type Space, type Tones } from './model';
import { down, rivet, rounded, trefoil } from './paint';
import { FRONT, type PieceId, type Turn } from './pieces';

// What the six pieces made at the workbench look like, from all four sides (art.ts has the list), after the pictures in docs/crafting. Old wood,
// teal steel, whatever lay around. What opens has a picture on the way too: `ajar`. The Mushroom Lamp's head looks any of sixteen ways.

const WOOD: Tones = ['#e3a960', '#c98740', '#a3652b'], DEEP: Tones = ['#c08344', '#a0642c', '#7b4a1f'], TEAL: Tones = ['#5f9488', '#3c7268', '#295650'], GOLD: Tones = ['#ffd24a', '#f0b41f', '#c78a10'], COPPER: Tones = ['#5f2814', '#b05a33', '#f0a678'];
const K = HH / HW;
type At = readonly [u: number, v: number, z: number];
const dot = (ctx: Ctx, x: number, y: number, rx: number, ry: number, col: string | CanvasGradient) => { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill(); };
const across = (ctx: Ctx, x0: number, x1: number, ...tones: string[]) => { const g = ctx.createLinearGradient(x0, 0, x1, 0); tones.forEach((t, i) => g.addColorStop(i / (tones.length - 1), t)); return g; };
const line = (ctx: Ctx, col: string, width: number, ...pts: (readonly number[])[]) => { ctx.strokeStyle = col; ctx.lineWidth = width; ctx.beginPath(); for (const p of pts) ctx.lineTo(p[0], p[1]); ctx.stroke(); };
/** How far something that opens is open. */
const openOf = (look: string) => (look === 'open' ? 1 : look === 'ajar' ? 0.5 : 0);

/** Paint on any flat face, by three of its corners: top left, top right and bottom left, as one looks at it. 70 px to a tile, like a side. */
function panel(pen: Pen, tl: At, tr: At, bl: At, draw: Flat) {
  const far = (a: At, b: At) => Math.hypot((b[0] - a[0]) * FT, (b[1] - a[1]) * FT, b[2] - a[2]), p = pen.P(...tl), q = pen.P(...tr), r = pen.P(...bl), w = far(tl, tr), h = far(tl, bl), { ctx } = pen;
  ctx.save(); ctx.transform((q[0] - p[0]) / w, (q[1] - p[1]) / w, (r[0] - p[0]) / h, (r[1] - p[1]) / h, p[0], p[1]); ctx.beginPath(); ctx.rect(-0.5, -0.5, w + 1, h + 1); ctx.clip(); draw(ctx, w, h); ctx.restore();
}
/** So many boards one above the other: grain, a seam under each, a nail at its ends. */
function boards(ctx: Ctx, w: number, h: number, n: number, seed: number, [hi, mid, lo]: Tones = WOOD, nails = 0) {
  const r = rng(seed), each = h / n;
  for (let i = 0; i < n; i++) {
    const y = i * each, k = r(); ctx.fillStyle = down(ctx, y, y + each, hi, mid, mid, lo); ctx.fillRect(0, y, w, each + 0.3); ctx.fillStyle = k < 0.5 ? `rgba(74,30,4,${0.04 + k * 0.24})` : `rgba(255,220,160,${(k - 0.5) * 0.3})`; ctx.fillRect(0, y, w, each);
    for (let g = 0; g < w / 7; g++) { ctx.fillStyle = r() < 0.62 ? `rgba(78,34,6,${0.1 + r() * 0.24})` : `rgba(255,230,178,${r() * 0.3})`; ctx.fillRect(r() * w - 8, y + 1 + r() * (each - 2), 6 + r() * w * 0.32, 0.7); }
    ctx.fillStyle = 'rgba(46,18,2,.72)'; ctx.fillRect(0, y + each - 1, w, 1); ctx.fillStyle = 'rgba(255,236,190,.42)'; ctx.fillRect(0, y + 0.1, w, 0.8);
    if (each > 9 && w > 26) {
      const knot = w * (0.24 + 0.48 * k), middle = y + each * 0.48;
      ctx.save(); ctx.translate(knot, middle); ctx.rotate(-0.06);
      dot(ctx, 0, 0, 3.6, 1.45, '#4924107a');
      ctx.strokeStyle = '#5525106b'; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.ellipse(0, 0, 8, 2.8, 0, 0, 7); ctx.stroke(); ctx.restore();
    }
    ctx.fillStyle = across(ctx, 0, w, '#32120352', '#ffe3a222', '#f6ca8000', '#3212034d');
    ctx.fillRect(0, y, w, each);
    if (nails) for (const x of [nails, w - nails]) dot(ctx, x, y + each / 2, 1, 1, 'rgba(50,22,6,.8)');
  }
}
/** The same, standing. */
const upright = (ctx: Ctx, w: number, h: number, n: number, seed: number, tones: Tones = WOOD, nails = 0) => { ctx.save(); ctx.translate(w, 0); ctx.rotate(Math.PI / 2); boards(ctx, h, w, n, seed, tones, nails); ctx.restore(); };
/** Painted steel that has seen some of it. */
function steel(ctx: Ctx, w: number, h: number, [hi, mid, lo]: Tones, seed: number) {
  ctx.fillStyle = down(ctx, 0, h, hi, mid, mid, lo); ctx.fillRect(0, 0, w, h); const r = rng(seed);
  ctx.fillStyle = across(ctx, 0, w, '#1b140f75', '#fff1b735', '#ffffff00', '#17161466');
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#ffefbe80'; ctx.fillRect(1, 0, w - 2, 1.5); ctx.fillRect(1, 1, 1, h - 3);
  ctx.fillStyle = '#18140e73'; ctx.fillRect(w - 2, 2, 2, h - 2); ctx.fillRect(0, h - 2, w, 2);
  for (let i = 0; i < (w * h) / 90; i++) { ctx.fillStyle = r() < 0.5 ? `rgba(20,14,6,${r() * 0.16})` : `rgba(255,244,206,${r() * 0.14})`; ctx.fillRect(r() * w, r() * h, 1 + r() * 7, 0.8 + r() * 1.6); }
  for (let i = 0; i < w / 9; i++) { const e = Math.floor(r() * 4), x = e === 0 ? 0 : e === 1 ? w - 2 : r() * w, y = e === 2 ? 0 : e === 3 ? h - 2 : r() * h; ctx.fillStyle = `rgba(150,82,34,${0.35 + r() * 0.4})`; ctx.fillRect(x, y, 1 + r() * 3.4, 1 + r() * 2.4); } // (rust, along its edges)
}
const bolts = (ctx: Ctx, w: number, h: number, inset: number, step: number, r = 1.3, col = '#c9b27a') => { const nx = Math.max(1, Math.round((w - inset * 2) / step)), ny = Math.max(1, Math.round((h - inset * 2) / step)); for (let i = 0; i <= nx; i++) for (const y of [inset, h - inset]) rivet(ctx, inset + ((w - inset * 2) * i) / nx, y, r, col); for (let i = 1; i < ny; i++) for (const x of [inset, w - inset]) rivet(ctx, x, inset + ((h - inset * 2) * i) / ny, r, col); };
/** A plank from one place to another on a flat face. */
function plank(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, w: number, seed: number, tones: Tones = WOOD) {
  const l = Math.hypot(x1 - x0, y1 - y0); ctx.save(); ctx.translate(x0, y0); ctx.rotate(Math.atan2(y1 - y0, x1 - x0)); ctx.fillStyle = 'rgba(16,10,2,.4)'; ctx.fillRect(1, -w / 2 + 1.6, l, w); ctx.translate(0, -w / 2); ctx.beginPath(); ctx.rect(0, 0, l, w); ctx.clip(); boards(ctx, l, w, 1, seed, tones); ctx.restore();
}
/** The side away from the light. */
const shade = (pen: Pen, side: Side, ctx: Ctx, w: number, h: number, much = 0.24) => { if (pen.looks(side) === 1) { ctx.fillStyle = `rgba(28,10,2,${much})`; ctx.fillRect(0, 0, w, h); } ctx.strokeStyle = 'rgba(30,14,4,.6)'; ctx.lineWidth = 1; ctx.strokeRect(0, 0, w, h); };
const patch = (ctx: Ctx, x: number, y: number, w: number, h: number, tones: readonly [string, string] = ['#a9a492', '#6f6b5e']) => { ctx.fillStyle = 'rgba(10,8,4,.4)'; ctx.fillRect(x + 1, y + 1.4, w, h); ctx.fillStyle = down(ctx, y, y + h, ...tones); ctx.fillRect(x, y, w, h); ctx.strokeStyle = 'rgba(30,24,12,.7)'; ctx.lineWidth = 0.8; ctx.strokeRect(x, y, w, h); for (const a of [x + 2.4, x + w - 2.4]) for (const b of [y + 2.4, y + h - 2.4]) rivet(ctx, a, b, 0.9, '#d8d0ba'); };

// ---------- the crate table ----------

const CRATE = { foot: 6, rim: 41, thick: 6, deep: 0.84 } as const;
export const crate: Art = {
  tall: 110, looks: ['', 'ajar', 'open'],
  draw(pen, look) {
    const a = [0, 32, 101][openOf(look) * 2] * (Math.PI / 180), body: Space = [0.06, 0.1, CRATE.foot, 1.44, 0.92, CRATE.rim], { ctx } = pen, front = pen.sees('front');
    pen.shadow([0.05, 0.08, 0, 1.46, 0.94, 0], 0.5);
    for (const u of [0.09, 1.25]) for (const v of [0.12, 0.76]) pen.box([u, v, 0, u + 0.16, v + 0.14, CRATE.foot + 1], DEEP);
    const post = (c: Ctx, x: number, h: number) => { c.save(); c.translate(x, 0); steel(c, 8, h, TEAL, 5); c.strokeStyle = 'rgba(10,26,22,.8)'; c.lineWidth = 0.9; c.strokeRect(0, 0, 8, h); for (const y of [0, h - 9]) { c.fillStyle = '#4c8a8a'; c.fillRect(-0.6, y, 9.2, 9); c.strokeRect(-0.6, y, 9.2, 9); rivet(c, 4, y + 4.5, 1.3); } c.restore(); };
    const box = () => {
      pen.side(body, 'front', (c, w, h) => { boards(c, w, h, 3, 11, WOOD);
        c.fillStyle = down(c, 0, 10, '#241409a8', '#24140900'); c.fillRect(0, 0, w, 10);
        text(c, 'DAY AFTER', w / 2, h * 0.64, 15.5, 'rgba(34,18,8,.9)'); post(c, 0, h); post(c, w - 8, h); shade(pen, 'front', c, w, h); });
      pen.side(body, 'back', (c, w, h) => { boards(c, w, h, 4, 12, TEAL); plank(c, 8, 3, w - 8, 3, 6, 1); plank(c, 8, h - 3, w - 8, h - 3, 6, 2); plank(c, 8, 5, w - 8, h - 5, 6.4, 3); plank(c, 8, h - 5, w - 8, 5, 6.4, 4); rivet(c, w / 2, h / 2, 1.3); post(c, 0, h); post(c, w - 8, h); shade(pen, 'back', c, w, h); });
      for (const s of ['left', 'right'] as const) pen.side(body, s, (c, w, h) => { boards(c, w, h, 4, 13, TEAL); plank(c, 8, 3, w - 8, 3, 6, 5); plank(c, 8, h - 3, w - 8, h - 3, 6, 6); plank(c, 11, 3, 11, h - 3, 6, 7); plank(c, w - 11, 3, w - 11, h - 3, 6, 8); post(c, 0, h); post(c, w - 8, h); shade(pen, s, c, w, h); });
      if (!a) return;
      // What is in it: straw, for whatever it was that needed straw.
      const [u0, v0, , u1, v1, z] = body, ring = (q: number, dz = 0) => [pen.P(u0 + q, v0 + q, z + dz), pen.P(u1 - q, v0 + q, z + dz), pen.P(u1 - q, v1 - q, z + dz), pen.P(u0 + q, v1 - q, z + dz)];
      pen.fill(ring(0), '#d79a52', 'rgba(50,20,4,.7)'); const hole = ring(0.07); pen.fill(hole, '#4a2a10', 'rgba(50,20,4,.8)', 1.2); ctx.save(); ctx.beginPath(); for (const p of hole) ctx.lineTo(...p); ctx.closePath(); ctx.clip();
      ctx.shadowColor = '#3b160ba8'; ctx.shadowOffsetY = 1.6;
      const r = rng(29); for (let i = 0; i < 330; i++) { const p = pen.P(u0 + 0.07 + r() * (u1 - u0 - 0.14), v0 + 0.09 + r() * (v1 - v0 - 0.14), z - 7 + r() * 7), t = r() * 6.3, l = 5 + r() * 7; ctx.strokeStyle = i < 90 ? '#8f6212' : ['#bf8435', '#ffdb7e', '#89511b', '#fff0b0'][i % 4]; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(...p); ctx.quadraticCurveTo(p[0] + Math.cos(t) * l, p[1] - 4 + Math.sin(t) * 3, p[0] + Math.cos(t + 1.2) * l, p[1] + Math.sin(t + 1.2) * l * 0.5); ctx.stroke(); }
      ctx.restore();
    };
    const lid = () => {
      // It turns about its back edge.
      const u0 = 0.04, u1 = 1.46, at = (u: number, along: number, up = 0): At => [u, 0.09 + Math.cos(a) * along - (Math.sin(a) * up) / FT, CRATE.rim + (Math.sin(a) * along * FT + Math.cos(a) * up)], D = CRATE.deep + 0.02, T = CRATE.thick, end = pen.sees('right') ? u1 : u0;
      const edge = (pts: At[], dark: number) => { pen.fill(pts.map((p) => pen.P(...p)), dark > 0 ? '#9a602a' : '#c58442', 'rgba(40,16,2,.75)', 0.9); };
      const ring = (c: Ctx, w: number, h: number) => { c.strokeStyle = 'rgba(104,40,10,.62)'; c.lineWidth = 1.8; for (const [s, e] of [[0.2, 2.6], [2.9, 4.4], [4.6, 6.2]]) { c.beginPath(); c.arc(w * 0.66, h * 0.44, 10.5, s, e); c.stroke(); } };
      const outer: Flat = (c, w, h) => { boards(c, w, h, 4, 14, WOOD); for (const x of [0, w - 11]) { c.save(); c.translate(x, 0); upright(c, 11, h, 1, 15 + x, WOOD); c.strokeStyle = 'rgba(60,24,4,.6)'; c.strokeRect(0, 0, 11, h); c.restore(); } ring(c, w, h); for (const x of [5.5, w - 5.5]) for (const y of [6, h - 6]) rivet(c, x, y, 1.4, '#8a5a24'); c.strokeStyle = 'rgba(40,16,2,.75)'; c.strokeRect(0, 0, w, h); };
      const inner: Flat = (c, w, h) => { boards(c, w, h, 4, 16, DEEP); for (const x of [w * 0.24, w * 0.76]) { plank(c, x, 5, x, h - 5, 8, x, WOOD); for (const y of [10, h - 10]) rivet(c, x, y, 1.1, '#6b4a1c'); } for (const x of [0, w - 9]) for (const y of [0]) { c.fillStyle = '#4c8a8a'; c.fillRect(x, y, 9, 8); rivet(c, x + 4.5, y + 4, 1.2); } c.strokeStyle = 'rgba(40,16,2,.8)'; c.strokeRect(0, 0, w, h); };
      const latch = (z0: At, z1: At) => { const p = pen.P(...z0), q = pen.P(...z1); for (const [col, w] of [['#4a0f0a', 9.5], ['#b62f22', 7.5], ['#ec6a50', 2]] as const) line(ctx, col, w, p, q); };
      const inside = front && Math.tan(a) > 1.12 || front && a > 1.5;
      if (inside) { panel(pen, at(u0, D), at(u1, D), at(u0, 0), inner); edge([at(u0, D), at(u1, D), at(u1, D, T), at(u0, D, T)], 0); }
      else { if (front) { edge([at(u0, D), at(u1, D), at(u1, D, T), at(u0, D, T)], pen.looks('front')); panel(pen, at(u0, 0, T), at(u1, 0, T), at(u0, D, T), outer); } else { edge(a > 0.7 ? [at(u0, D), at(u1, D), at(u1, D, T), at(u0, D, T)] : [at(u0, 0), at(u1, 0), at(u1, 0, T), at(u0, 0, T)], a > 0.7 ? 0 : pen.looks('back')); panel(pen, at(u1, D, T), at(u0, D, T), at(u1, 0, T), outer); } }
      edge([at(end, 0), at(end, D), at(end, D, T), at(end, 0, T)], pen.looks(end === u1 ? 'right' : 'left'));
      if (a > 1 || front) { const m = 0.75; if (front && a < 1) { latch(at(m, D + 0.02, T - 1), at(m, D + 0.02, a ? -2 : -4)); const p = pen.P(...at(m, D + 0.02, a ? -2 : -4)); rivet(ctx, p[0], p[1], 1.6, '#e0b46a'); } else latch(at(m, D + 0.03, 1), at(m, D + 0.03, T - 1)); }
      if (a && (a > 1 || !front)) for (const u of [0.42, 1.08]) { const p = pen.P(...at(u, 0.02, front ? 0 : T)), q = pen.P(...at(u + 0.15, 0.02, front ? 0 : T)); line(ctx, '#5a3a10', 6, p, q); line(ctx, '#c9963c', 4, p, q); line(ctx, '#ffe39a', 1, [p[0], p[1] - 1], [q[0], q[1] - 1]); }
    };
    if (front && a > 1) { lid(); box(); } else { box(); lid(); }
    if (a && front) { const p = pen.P(0.75, 0.93, CRATE.rim - 1), q = pen.P(0.75, 0.93, CRATE.rim - 6); for (const [col, w] of [['#4a0f0a', 9.5], ['#b62f22', 7.5], ['#ec6a50', 2]] as const) line(ctx, col, w, p, q); rivet(ctx, q[0], q[1], 1.6, '#e0b46a'); }
  },
};

// ---------- the mushroom lamp ----------

/** How many ways its head can look, and the one its front faces; the middle of its light, px above the floor. A look says which: `lit@3`. */
export const MUSHROOM = { ways: 16, z: 74 } as const;
export const wayOf = (x: number, y: number) => ((Math.round((Math.atan2(y, x) / (2 * Math.PI)) * MUSHROOM.ways) % MUSHROOM.ways) + MUSHROOM.ways) % MUSHROOM.ways;
const CAP = { r: 27, h: 21, z: 76, tilt: 0.7, low: 0.24 } as const;
export const mushroom: Art = {
  tall: 116, looks: ['', 'lit'],
  draw(pen, look) {
    const { ctx } = pen, [x, y] = pen.P(0.25, 0.25), lit = look.startsWith('lit'), f = FRONT[pen.turn], way = look.includes('@') ? Number(look.split('@')[1]) : wayOf(f.x, f.y), a = (way / MUSHROOM.ways) * 2 * Math.PI, rim = y - 33, R = 18.5, r = rng(91);
    pen.shadow([0.08, 0.08, 0, 0.44, 0.44, 0], 0.5, 8);
    // The bucket.
    const pail = new Path2D(); pail.ellipse(x, y - 1, 14, 14 * K, 0, 0, Math.PI); pail.lineTo(x - R, rim); pail.ellipse(x, rim, R, R * K, 0, Math.PI, 0, true); pail.closePath();
    ctx.fillStyle = across(ctx, x - R, x + R, ...(lit ? ['#082f38', '#276c78', '#195061', '#103849', '#082231'] : ['#1f4a44', '#4f8b80', '#3d776d', '#2b5a52', '#173a36'])); ctx.fill(pail); ctx.save(); ctx.clip(pail); for (let i = 0; i < 46; i++) { ctx.fillStyle = i % 3 ? `rgba(160,84,34,${r() * 0.5})` : `rgba(200,236,214,${r() * 0.25})`; ctx.fillRect(x - R + r() * R * 2, rim + (i % 2 ? r() * 7 : 30 + r() * 12), 1 + r() * 3, 1 + r() * 2); }
    ctx.fillStyle = down(ctx, rim + 7, rim + 18, '#101b21cb', '#101b2100'); ctx.fillRect(x - R, rim + 7, 2 * R, 11);
    for (const d of [0, 2.5]) {
      ctx.strokeStyle = d ? '#93c4b2' : '#0b282a'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.ellipse(x, y - 6 + d, 15, 6, 0, 0, Math.PI); ctx.stroke();
    }
    const face = pen.sees('front'), side = pen.turn === 0 || pen.turn === 3 ? -1 : 1, mx = x + side * 3.5, my = rim + 21;
    if (face) { if (!pen.brass) { ctx.save(); ctx.translate(mx, my); ctx.scale(0.92, 1); trefoil(ctx, 0, 0, 8, '#f2c02c'); ctx.restore(); } } else { ctx.save(); ctx.translate(mx, my); ctx.rotate(-0.16 * side); patch(ctx, -7.5, -6.5, 15, 12, ['#9aa08c', '#5f665a']); ctx.strokeStyle = '#d8d0ba'; ctx.lineWidth = 0.9; for (const s of [-1, 1]) for (let i = -5; i <= 5; i += 3.4) { ctx.beginPath(); ctx.moveTo(i, s * 6.2 - 2); ctx.lineTo(i + 1.4, s * 6.2 + 2); ctx.stroke(); } ctx.restore(); }
    ctx.restore(); ctx.strokeStyle = 'rgba(8,24,20,.8)'; ctx.lineWidth = 1.1; ctx.stroke(pail);
    ctx.strokeStyle = '#143530'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.ellipse(x, rim, R, R * K, 0, 0, 7); ctx.stroke(); ctx.strokeStyle = '#6fa294'; ctx.lineWidth = 1.7; ctx.stroke(); ctx.strokeStyle = lit ? '#ffe69c' : '#b0c9b1'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(x, rim, R, R * K, 0, 1.2, 2.9); ctx.stroke();
    dot(ctx, x, rim, R - 1.6, (R - 1.6) * K, '#24331a');
    const moss = (front: boolean) => { const q = rng(front ? 7 : 8); for (let i = 0; i < (front ? 44 : 90); i++) { const t = q() * Math.PI * (front ? 1 : 2), d = Math.sqrt(q()) * (R - 3), dy = Math.sin(t) * d * K; if (front && dy < 3) continue; dot(ctx, x + Math.cos(t) * d, rim - 2.6 + dy, 2.6 + q() * 1.6, 2 + q(), (lit ? ['#7ea01f', '#a9cb36', '#58781a', '#c9e457'] : ['#5f7d22', '#86a433', '#45601a', '#9cbc46'])[i % 4]); } };
    moss(false); for (const [dx, dy, h] of [[-12, 1, 10], [-8, -4, 12], [11, -3, 12], [13, 2, 8]]) { line(ctx, '#5c7a22', 1.1, [x + dx, rim + dy], [x + dx * 1.08, rim + dy - h]); dot(ctx, x + dx * 1.08, rim + dy - h, 3.1, 1.7, lit ? '#b6d94a' : '#8db23c'); dot(ctx, x + dx * 1.08, rim + dy - h - 0.7, 1.8, 0.8, '#d6ef88'); }
    // Its head: a dome on a tilt, its underside toward whoever it looks at. Drawn as one sees it from a little above, lower than the room is seen, or there would be no face to it.
    const sl = Math.sin(CAP.low), cl = Math.cos(CAP.low), st = Math.sin(CAP.tilt), ct = Math.cos(CAP.tilt), ca = Math.cos(a), sa = Math.sin(a), n = [-st * ca, -st * sa, ct], A = [ct * ca, ct * sa, st], B = [-sa, ca, 0], lean = ((ca - sa) / Math.SQRT2) * 4, cx = x + lean, cy = y - CAP.z;
    const see = (v: number[]) => [cx + (v[0] - v[1]) / Math.SQRT2, cy + ((v[0] + v[1]) / Math.SQRT2) * sl - v[2] * cl] as const, on = (t: number, q: number, k = 1) => { const c = Math.cos(q) * CAP.r * k, h = Math.sin(q) * CAP.h; return see([0, 1, 2].map((i) => n[i] * h + (A[i] * Math.cos(t) + B[i] * Math.sin(t)) * c)); };
    const toward = (v: number[]) => ((v[0] + v[1]) / Math.SQRT2) * cl + v[2] * sl, under = toward(n) < 0;
    const hull = round(Array.from({ length: 200 }, (_, i) => on((i % 25) * 0.2514, Math.floor(i / 25) * 0.21)));
    const stem = () => { const [tx, ty] = see([0, 0, 0]), bx = x - lean * 0.9, by = rim - 1, kx = bx - lean * 1.5; for (const [w0, w1, col] of [[7.4, 5.4, lit ? '#503b2c' : '#6f5a3a'], [6.4, 4.5, across(ctx, bx - 7, bx + 7, ...(lit ? ['#e6dbc1', '#bdaf90', '#70523a'] : ['#fff3d8', '#e6d2a6', '#a98e62']))]] as const) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(bx - w0, by + 2); ctx.quadraticCurveTo(kx - w1, (by + ty) / 2, tx - w1, ty); ctx.lineTo(tx + w1, ty); ctx.quadraticCurveTo(kx + w1, (by + ty) / 2, bx + w0, by + 2); ctx.closePath(); ctx.fill(); } };
    const cord = () => { const [px, py] = on(0, 0, 0.84); line(ctx, '#4a1008', 2.2, [px, py], [px, py + 25]); line(ctx, '#c2402c', 1.1, [px, py], [px, py + 25]); dot(ctx, px, py + 28, 4, 4, '#4a1008'); const g = ctx.createRadialGradient(px - 1.2, py + 26.6, 0.4, px, py + 28, 3.6); g.addColorStop(0, '#ffb49a'); g.addColorStop(0.4, '#d8402a'); g.addColorStop(1, '#7c1a10'); dot(ctx, px, py + 28, 3.3, 3.3, g); };
    const dome = () => {
      ctx.save(); if (lit) { ctx.shadowColor = 'rgba(255,174,58,.54)'; ctx.shadowBlur = 9; } const g = ctx.createRadialGradient(cx - 9, cy - 20, 3, cx, cy - 6, 36); g.addColorStop(0, '#f58a66'); g.addColorStop(0.4, '#d3492f'); g.addColorStop(0.8, '#a32d1d'); g.addColorStop(1, '#6e1810'); ctx.fillStyle = g; ctx.fill(hull); ctx.restore(); ctx.save(); ctx.clip(hull);
      const q = rng(44), many = 30; for (let i = 0; i < many; i++) {
        const h = Math.asin((i + 0.5) / many), t = i * 2.39996, big = 0.09 + q() * 0.12, N = [0, 1, 2].map((j) => (n[j] * Math.sin(h)) / CAP.h + ((A[j] * Math.cos(t) + B[j] * Math.sin(t)) * Math.cos(h)) / CAP.r); if (toward(N) * CAP.r < 0.12) continue;
        ctx.beginPath(); for (let e = 0; e < 10; e++) { const w = (e / 10) * 6.283, k = big * (0.78 + q() * 0.44); ctx.lineTo(...on(t + (Math.cos(w) * k) / Math.max(0.34, Math.cos(h)), h + Math.sin(w) * k)); } ctx.closePath(); ctx.fillStyle = i % 3 ? '#f6ddac' : '#e9c292'; ctx.fill();
      }
      ctx.fillStyle = down(ctx, cy - 30, cy + 22, 'rgba(255,236,200,.22)', 'rgba(60,8,4,0)', 'rgba(60,8,4,.4)'); ctx.fillRect(cx - 40, cy - 40, 80, 80); ctx.restore(); ctx.strokeStyle = '#4a120a'; ctx.lineWidth = 1.3; ctx.stroke(hull);
    };
    const gills = () => {
      const edge = new Path2D(); for (let i = 0; i < 40; i++) { const p = on((i / 40) * 6.2832, 0, 0.965); if (i) edge.lineTo(...p); else edge.moveTo(...p); } edge.closePath();
      const [mx0, my0] = see([0, 0, 0]), g = ctx.createRadialGradient(mx0, my0, 2, mx0, my0, CAP.r); for (const [at, c] of (lit ? [[0, '#fffbd0'], [0.55, '#ffcf69'], [1, '#db8226']] : [[0, '#8a7350'], [0.55, '#d9c393'], [1, '#f0dfb6']]) as [number, string][]) g.addColorStop(at, c);
      ctx.fillStyle = g; ctx.fill(edge); ctx.save(); ctx.clip(edge); for (let i = 0; i < 46; i++) line(ctx, lit ? 'rgba(176,122,8,.5)' : 'rgba(92,66,34,.55)', 0.9, on((i / 46) * 6.2832, 0, 0.16), on((i / 46) * 6.2832, 0, 1)); ctx.restore(); ctx.strokeStyle = lit ? '#fff3a8' : '#f2d8a4'; ctx.lineWidth = 1.5; ctx.stroke(edge);
    };
    if (under) { dome(); gills(); stem(); cord(); } else { stem(); cord(); dome(); }
    moss(true);
    // The handle hangs down in front, or there is only a bit of it to see on either side.
    const bail = (pts: readonly number[][]) => { for (const [col, w] of [['#17201d', 3.2], ['#87918a', 1.6]] as const) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); ctx.bezierCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1], pts[3][0], pts[3][1]); ctx.stroke(); } };
    if (face) {
      bail([[x - R + 1, rim + 4], [x - R - 1, rim + 22], [x - 12, rim + 37], [x, rim + 35]]); bail([[x + R - 1, rim + 4], [x + R + 1, rim + 22], [x + 12, rim + 37], [x, rim + 35]]);
      ctx.save(); ctx.translate(x - side * 1, rim + 35); ctx.rotate(0.12 * side); ctx.fillStyle = '#4a2408'; rounded(ctx, -10.5, -4, 21, 8, 3.4); ctx.fill(); ctx.fillStyle = down(ctx, -3, 3, '#ffc070', '#d8832a', '#94501a'); rounded(ctx, -9.5, -3, 19, 6, 2.8); ctx.fill(); ctx.restore();
    } else { bail([[x + side * (R - 1), rim + 4], [x + side * (R + 7), rim + 8], [x + side * (R + 7), rim + 22], [x + side * (R - 3), rim + 24]]); }
    for (const s of [-1, 1]) rivet(ctx, x + s * (R - 0.6), rim + 3.4, 1.8, '#9fb0a6');
  },
};
/** Round the outside of all of them. */
function round(pts: (readonly [number, number])[]) {
  const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (q: (readonly [number, number])[]) => { const o: (readonly [number, number])[] = []; for (const p of q) { while (o.length > 1 && (o[o.length - 1][0] - o[o.length - 2][0]) * (p[1] - o[o.length - 2][1]) - (o[o.length - 1][1] - o[o.length - 2][1]) * (p[0] - o[o.length - 2][0]) <= 0) o.pop(); o.push(p); } o.pop(); return o; };
  const all = [...half(s), ...half(s.reverse())], path = new Path2D(); all.forEach((p, i) => { const q = all[(i + 1) % all.length], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2] as const; if (i) path.quadraticCurveTo(p[0], p[1], ...m); else path.moveTo(...m); }); const [p, q] = all; path.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); path.closePath(); return path;
}

// ---------- the hazmat locker ----------

const LOCKER = { h: 120, u: [0.03, 0.47], v: [0.03, 0.47], door: 0.33 } as const;
/** From which corner its door swings, and which way, for each turn: where one can see it. */
const SWING: Record<Turn, { hinge: readonly [number, number]; to: readonly [number, number]; flip?: true }> = {
  0: { hinge: [LOCKER.u[1], LOCKER.v[1]], to: [LOCKER.door, 0.05] }, 1: { hinge: [LOCKER.u[1], LOCKER.v[1]], to: [-0.03, LOCKER.door] }, 2: { hinge: [LOCKER.u[0], LOCKER.v[1]], to: [0, LOCKER.door] }, 3: { hinge: [LOCKER.u[1], LOCKER.v[1]], to: [0, LOCKER.door], flip: true },
};
function lockerDoor(c: Ctx, w: number, h: number, handle: number) {
  steel(c, w, h, GOLD, 71);
  for (const [u, v, angle] of [[0.23, 0.28, -0.6], [0.7, 0.73, 0.44]]) {
    c.save(); c.translate(w * u, h * v); c.rotate(angle);
    dot(c, 0, 1.3, 5, 2.4, 'rgba(255,245,178,.65)');
    dot(c, 0, 0, 5, 2.4, down(c, -2, 2, '#925516', '#eaba40')); c.restore();
  }
  c.strokeStyle = 'rgba(90,50,0,.55)'; c.lineWidth = 1; rounded(c, 2.4, 2.4, w - 4.8, h - 4.8, 3); c.stroke(); c.strokeStyle = 'rgba(255,244,190,.5)'; rounded(c, 3.4, 3.4, w - 6.8, h - 6.8, 2.6); c.stroke();
  for (const y of [13, h - 27]) for (let i = 0; i < 4; i++) { c.fillStyle = '#6b4204'; rounded(c, w * 0.24, y + i * 3.9, w * 0.52, 2.3, 1.1); c.fill(); c.fillStyle = '#ffe27a'; rounded(c, w * 0.24, y + i * 3.9 + 1.7, w * 0.52, 0.9, 0.4); c.fill(); }
  const x = w / 2, y = h * 0.36; dot(c, x, y, 8.6, 9.4, '#3c2408'); dot(c, x, y, 7.8, 8.6, down(c, y - 9, y + 9, '#ffe7a0', '#c08a30', '#7a4c12')); dot(c, x, y, 5.4, 6, '#16302e'); dot(c, x, y, 4.6, 5.2, down(c, y - 5, y + 5, '#5d8f8c', '#1f4644')); c.fillStyle = 'rgba(230,255,248,.6)'; c.beginPath(); c.moveTo(x - 3, y + 1); c.lineTo(x + 1, y - 4); c.lineTo(x + 2.4, y - 3.4); c.lineTo(x - 2, y + 2.6); c.fill();
  for (const u of [-1, 1]) for (const v of [-1, 1]) rivet(c, x + u * 6, y + v * 6.5, 1, '#ffeb9f');
  for (const v of [h * 0.18, h * 0.76]) {
    const u = handle < w / 2 ? w - 4 : 1;
    c.fillStyle = down(c, v, v + 10, '#fff3bb', '#756347', '#d8b570', '#4f391c'); c.fillRect(u, v, 3, 10);
  }
  trefoil(c, x + 1, h * 0.58, 6, '#a82c1a'); c.fillStyle = '#12302c'; rounded(c, handle - 2.2, h * 0.5, 4.6, 17, 2.2); c.fill(); c.fillStyle = '#4f9a92'; rounded(c, handle - 1.4, h * 0.5 + 0.8, 2.8, 15, 1.4); c.fill();
}
export const locker: Art = {
  tall: 132, looks: ['', 'ajar', 'open'],
  draw(pen, look) {
    const k = openOf(look), [u0, u1] = LOCKER.u, [v0, v1] = LOCKER.v, body: Space = [u0, v0, 3, u1, v1, LOCKER.h], swing = SWING[pen.turn], behind = !pen.sees('front'); pen.shadow([u0 - 0.01, v0 - 0.01, 0, u1 + 0.02, v1 + 0.02, 0], 0.5);
    const door = () => {
      if (!k) return; const [hu, hv] = swing.hinge, part = k < 1 ? 0.72 : 1, end: readonly [number, number] = [hu + swing.to[0] * part, hv + swing.to[1] * part], z0 = 7, z1 = LOCKER.h - 4, paint: Flat = (c, w, h) => { lockerDoor(c, w, h, swing.flip ? 4.4 : w - 4.4); c.strokeStyle = 'rgba(60,32,0,.8)'; c.strokeRect(0, 0, w, h); };
      if (!behind) { const e = pen.P(end[0], end[1], 0), q = pen.P(hu, hv, 0); pen.ctx.save(); pen.ctx.shadowColor = 'rgba(4,10,4,.5)'; pen.ctx.shadowBlur = 6; line(pen.ctx, 'rgba(6,12,6,.3)', 4, q, e); pen.ctx.restore(); }
      if (swing.flip) panel(pen, [...end, z1], [hu, hv, z1], [...end, z0], paint); else panel(pen, [hu, hv, z1], [...end, z1], [hu, hv, z0], paint);
      const a = pen.P(end[0], end[1], z1), b = pen.P(end[0], end[1], z0); line(pen.ctx, '#8a5c08', 1.8, a, b);
    };
    if (behind) door();
    pen.box([u0 + 0.01, v0 + 0.01, 0, u1 - 0.01, v1 - 0.01, 4], ['#3a2c10', '#3a2c10', '#2a1f0a']);
    for (const s of ['left', 'right'] as const) pen.side(body, s, (c, w, h) => { steel(c, w, h, TEAL, 72); bolts(c, w, h, 4, 30, 1.3, '#9fb8a8'); c.strokeStyle = 'rgba(200,236,214,.25)'; c.strokeRect(6.5, 6.5, w - 13, h - 13); shade(pen, s, c, w, h); });
    pen.side(body, 'back', (c, w, h) => { steel(c, w, h, GOLD, 73); c.strokeStyle = 'rgba(90,50,0,.5)'; rounded(c, 3, 3, w - 6, h - 6, 3); c.stroke(); for (const x of [5.4, w - 5.4]) for (const y of [7, h - 7]) rivet(c, x, y, 1.5, '#e6cf90'); patch(c, w * 0.36, h * 0.34, w * 0.5, 25, ['#b5b0a0', '#77725f']); shade(pen, 'back', c, w, h); });
    pen.side(body, 'front', (c, w, h) => { if (k) { c.fillStyle = '#c9910f'; c.fillRect(0, 0, w, h); kept(c, 3, 4, w - 6, h - 9); } else { lockerDoor(c, w, h, 4.6); for (const y of [16, h - 24]) { c.fillStyle = '#5a3c06'; c.fillRect(w - 3.4, y, 3, 9); c.fillStyle = '#e6b02c'; c.fillRect(w - 3, y + 0.8, 1.6, 7); } } shade(pen, 'front', c, w, h, k ? 0.1 : 0.2); });
    const top: Space = [u0 - 0.008, v0 - 0.008, LOCKER.h, u1 + 0.008, v1 + 0.008, LOCKER.h + 2.4]; pen.box(top, ['#ffcf47', '#e0a51c', '#b57c0c']); pen.top(top, LOCKER.h + 2.4, (c, w, h) => { steel(c, w, h, ['#ffd75e', '#f5bd2c', '#e2a418'], 74); for (const x of [5, w - 5]) for (const y of [5, h - 5]) rivet(c, x, y, 1.4, '#f0dca0'); });
    pen.brass?.(pen); pen.brass = undefined; if (!behind) door();
  },
};
/** What hangs in it: one suit with its helmet on the hook above, and a cardigan over it. */
function kept(c: Ctx, x: number, y: number, w: number, h: number) {
  c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, w, h); c.clip(); c.fillStyle = across(c, 0, w, '#14211c', '#2b4038', '#1a2a24'); c.fillRect(0, 0, w, h); c.fillStyle = down(c, 0, 26, 'rgba(0,0,0,.6)', 'rgba(0,0,0,0)'); c.fillRect(0, 0, w, 26);
  const m = w / 2; line(c, '#8a938c', 1.4, [0, 9], [w, 9]); c.strokeStyle = '#caa45a'; c.lineWidth = 1.3; c.beginPath(); c.arc(m, 12, 2.6, Math.PI * 0.9, Math.PI * 2.2); c.stroke();
  const cloth = (d: string, ...t: string[]) => { const p = new Path2D(d); c.fillStyle = across(c, -10, 10, ...t); c.fill(p); c.strokeStyle = 'rgba(70,36,0,.75)'; c.lineWidth = 0.9; c.stroke(p); };
  const Y = ['#ffd850', '#f2b318', '#a86c06'], tall = (h - 4) / 116; c.save(); c.translate(m, 0); c.scale(1.04, tall);
  cloth('M-7 74 L-6 112 Q-3 115 -0.6 112 L0 84 L0.6 112 Q4 115 6.4 112 L7 74 Z', ...Y); cloth('M-8.6 35 Q-11.5 48 -10.6 66 L-7.6 67 L-7 50 L-7.4 78 L7.4 78 L7 50 L7.6 67 L10.6 66 Q11.5 48 8.6 35 Q0 30 -8.6 35 Z', ...Y);
  cloth('M-7.2 26 Q-7.6 15.6 0 15 Q7.6 15.6 7.2 26 Q7 34.6 0 35 Q-7 34.6 -7.2 26 Z', ...Y); dot(c, 0, 25, 5.6, 5, '#4a3206'); dot(c, 0, 25, 4.7, 4.2, down(c, 20, 30, '#6f8f8c', '#122624')); line(c, 'rgba(230,255,250,.75)', 1, [-2.6, 24], [-0.4, 21.8]);
  const red = new Path2D('M0.6 37 L5 35.6 Q10.6 37 11.4 46 L12 70 L8 71 L7.8 79 L0.8 79 Z'); c.fillStyle = across(c, 0, 12, '#ef6f58', '#c8402f', '#8a2218'); c.fill(red); c.save(); c.clip(red); c.strokeStyle = 'rgba(90,14,8,.4)'; c.lineWidth = 0.7; for (let i = 0; i < 12; i += 1.9) { c.beginPath(); c.moveTo(i, 34); c.lineTo(i, 80); c.stroke(); } c.restore(); c.strokeStyle = 'rgba(70,10,6,.8)'; c.lineWidth = 0.9; c.stroke(red); for (const b of [47, 56, 65, 74]) dot(c, 2.4, b, 0.9, 0.9, '#ffe9c0');
  line(c, 'rgba(110,66,0,.7)', 0.9, [-2.6, 38], [-2.6, 77]); c.restore(); c.restore();
}

// ---------- the mine cart sofa ----------

/** How high one sits on it. */
export const SOFA = { z: 33 } as const;
const CORD: Tones = ['#d9523c', '#ae3527', '#701a14'];
const ribs = (c: Ctx, w: number, h: number, step = 4) => { c.fillStyle = down(c, 0, h, '#e2654c', '#b93a2b', '#7c1f17'); c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += step) { c.fillStyle = 'rgba(70,10,6,.5)'; c.fillRect(x, 0, 1.3, h); c.fillStyle = 'rgba(255,190,150,.28)'; c.fillRect(x + 1.9, 0, 0.9, h); } };
export const sofa: Art = {
  tall: 92, looks: ['', 'over'],
  draw(pen, look) {
    const over = look === 'over', near = pen.sees('right') ? 'right' : 'left', away = !pen.sees('front'), L = 2; if (!over) pen.shadow([0.1, 0.06, 0, L - 0.1, 0.94, 0], 0.55);
    const wheel = (u: number, v: number): Part => ({ at: [u - 0.17, v - 0.03, 0, u + 0.17, v + 0.03, 23], paint: (p) => {
      // Standing on its edge, its hub toward the front or the back: it rolls along the sofa.
      const s = p.sees('front') ? 1 : -1, c = (dv: number) => p.P(u, v + dv * s, 11.5), A = p.P(u + 0.16, v), Z = p.P(u, v), ax = (A[0] - Z[0]) / 0.16 / FT, ay = (A[1] - Z[1]) / 0.16 / FT, draw = (o: readonly number[], r: number, col: string | CanvasGradient) => { const { ctx } = p; ctx.save(); ctx.transform(ax, ay, 0, 1, o[0], o[1]); dot(ctx, 0, 0, r, r, col); ctx.restore(); };
      for (let i = -0.045; i < 0.04; i += 0.012) draw(c(i), 11.5, '#2b241c'); const o = c(0.045); draw(o, 11.5, '#1d1812'); draw(o, 10.6, '#8d8373'); draw(o, 8.4, '#2a231a'); const { ctx } = p; ctx.save(); ctx.transform(ax, ay, 0, 1, o[0], o[1]); for (let i = 0; i < 6; i++) line(ctx, '#7c7262', 2.1, [0, 0], [Math.cos(i * 1.0472 + 0.3) * 9, Math.sin(i * 1.0472 + 0.3) * 9]); ctx.strokeStyle = 'rgba(255,240,208,.5)'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(0, 0, 10, 3.4, 5.2); ctx.stroke(); dot(ctx, 0, 0, 3.6, 3.6, '#3a3024'); dot(ctx, 0, 0, 2.7, 2.7, '#b7ab96'); dot(ctx, -0.8, -0.8, 1, 1, '#f4ead2'); ctx.restore();
    } });
    const plates = (s: Side, seed: number, more?: Flat): Flat => (c, w, h) => { steel(c, w, h, TEAL, seed); bolts(c, w, h, 3.6, 15, 1.1, '#b9c4ae'); more?.(c, w, h); shade(pen, s, c, w, h); };
    const sides = (at: Space, seed: number, tones: Tones, faces: Partial<Record<Side, Flat>>) => { pen.box(at, tones); for (const s of ['front', 'back', 'left', 'right'] as const) pen.side(at, s, faces[s] ?? plates(s, seed)); };
    const end = (which: 'left' | 'right'): Part => { const a = which === 'left' ? 0.07 : L - 0.15, at: Space = [a, 0.07, 15, a + 0.08, 0.93, 45]; return { at: [a - 0.02, 0.07, 15, a + 0.1, 0.93, 50], paint: () => {
      const seven: Flat = (c, w, h) => text(c, '7', w * 0.5, h * 0.52, 23, '#f1e6c6'); sides(at, 81, TEAL, { left: plates('left', 82, which === 'left' ? seven : undefined), right: plates('right', 83, which === 'right' ? seven : undefined) });
      const arm: Space = [a - 0.035, 0.05, 45, a + 0.115, 0.95, 51]; pen.box(arm, WOOD); pen.top(arm, 51, (c, w, h) => { upright(c, w, h, 1, 84, ['#f0bb74', '#dd9f55', '#c98740']); for (const y of [6, h - 6]) rivet(c, w / 2, y, 1.5, '#8a5a24'); });
    } }; };
    const back: Part = { at: [0.15, 0.07, 15, L - 0.15, 0.15, 58], paint: () => { const at: Space = [0.07, 0.07, 15, L - 0.07, 0.15, 57]; sides(at, 85, TEAL, { back: plates('back', 86, (c, w, h) => { c.strokeStyle = 'rgba(10,30,26,.5)'; c.strokeRect(8, 8, w - 16, h - 16); for (const x of [w * 0.34, w * 0.66]) { c.fillStyle = 'rgba(8,26,22,.35)'; c.fillRect(x, 8, 1, h - 16); } }) }); } };
    // The cushions: their section, from the foot of the front, over the top, to the foot of the back. (v, z)
    const stuffed = (u0: number, u1: number, section: readonly (readonly [number, number])[], faces: (c: Ctx, w: number, h: number, i: number) => void, step: number) => {
      const ends_ = (u: number, s: Side) => { if (pen.looks(s) < 2) pen.fill(section.map(([v, z]) => pen.P(u, v, z)), pen.looks(s) ? '#6a1913' : '#94291e', 'rgba(60,8,4,.8)', 1); };
      const strip = section.slice(1).map((b, i) => ({ a: section[i], b, i })), seen = strip.filter(({ a, b }) => { const dv = b[0] - a[0], dz = (b[1] - a[1]) / FT; return (pen.sees('front') ? 1 : -1) * dz - dv * 1.12 > 0.001; }); // (its outside is toward us)
      ends_(u0, 'left'); ends_(u1, 'right');
      for (const { a, b, i } of pen.sees('front') ? seen.reverse() : seen) { const [p, q] = pen.sees('front') ? [u0, u1] : [u1, u0], far = pen.sees('front') ? b : a, close = pen.sees('front') ? a : b; panel(pen, [p, far[0], far[1]], [q, far[0], far[1]], [p, close[0], close[1]], (c, w, h) => { ribs(c, w, h, step);
        c.fillStyle = across(c, 0, w, '#32070888', '#ffba8422', '#ffbb7a08', '#33080899');
        c.fillRect(0, 0, w, h);
        if (h > 14) {
          c.save(); c.strokeStyle = '#ffce96aa'; c.lineWidth = 1.2; c.setLineDash([3, 2]);
          rounded(c, 2, 2, w - 4, h - 4, 4); c.stroke(); c.restore();
        }
        faces(c, w, h, i); }); }
    };
    const pad = (u0: number, u1: number, seed: number) => () => stuffed(u0 + 0.008, u1 - 0.008, [[0.36, 33], [0.34, 66], [0.3, 73], [0.22, 75], [0.17, 71], [0.16, 33]], (c, w, h, i) => { if (!i) stitched(c, w * (seed % 2 ? 0.28 : 0.4), 4, 21, 18, seed % 2 ? 'plain' : 'plaid'); else { c.fillStyle = i < 3 ? 'rgba(255,196,156,.2)' : 'rgba(40,4,0,.14)'; c.fillRect(0, 0, w, h); } if (pen.looks(i < 3 ? 'front' : 'back') === 1) { c.fillStyle = 'rgba(40,4,0,.16)'; c.fillRect(0, 0, w, h); } }, 4);
    const seat = (u0: number, u1: number, seed: number) => () => stuffed(u0 + 0.006, u1 - 0.006, [[0.94, 24], [0.94, 31], [0.9, 35.5], [0.2, 35.5], [0.18, 24]], (c, w, h, i) => { if (i === 2) { c.fillStyle = down(c, 0, h, 'rgba(50,4,0,.5)', 'rgba(255,190,140,.16)', 'rgba(255,190,140,.12)'); c.fillRect(0, 0, w, h); if (seed === 2) stitched(c, w * 0.55, h * 0.55, 16, 14, 'plain'); } else if (pen.looks('front') === 1) { c.fillStyle = 'rgba(40,4,0,.16)'; c.fillRect(0, 0, w, h); } }, 4.4);
    const front: Part = { at: [0.15, 0.9, 15, L - 0.15, 0.96, 30], paint: () => { const at: Space = [0.07, 0.89, 15, L - 0.07, 0.95, 28]; sides(at, 87, TEAL, { front: (c, w, h) => { steel(c, w, h, TEAL, 88); for (let x = 5; x < w; x += 14.6) rivet(c, x, h - 4, 1.2, '#b9c4ae'); c.fillStyle = 'rgba(226,255,240,.35)'; c.fillRect(0, 0, w, 1.2); shade(pen, 'front', c, w, h); } }); } };
    const floor: Part = { at: [0.15, 0.15, 14, L - 0.15, 0.89, 24], paint: () => pen.box([0.1, 0.1, 14, L - 0.1, 0.9, 24], ['#24332e', '#1c2824', '#141d1a']) };
    // What comes in front of whoever sits there: the end nearest to us, and from behind, the back. Further off first.
    const far = near === 'right' ? 'left' : 'right', along = near === 'right' ? [[0.15, 1, 1], [1, L - 0.15, 2]] as const : [[1, L - 0.15, 2], [0.15, 1, 1]] as const, pads = () => { for (const [a, b, n] of along) pad(a, b, n)(); }, seats = () => { for (const [a, b, n] of along) seat(a, b, n)(); }, wheels = (v: number) => { for (const u of [0.34, L - 0.34]) wheel(u, v).paint(pen); };
    if (over) { if (away) { pads(); back.paint(pen); } end(near).paint(pen); return; }
    if (away) { wheels(0.9); front.paint(pen); end(far).paint(pen); floor.paint(pen); seats(); pads(); back.paint(pen); end(near).paint(pen); wheels(0.1); }
    else { wheels(0.1); floor.paint(pen); back.paint(pen); end(far).paint(pen); pads(); seats(); front.paint(pen); end(near).paint(pen); wheels(0.9); }
  },
};
function stitched(c: Ctx, x: number, y: number, w: number, h: number, kind: 'plain' | 'plaid') {
  c.save(); c.translate(x, y); c.rotate(0.05);
  c.fillStyle = '#410d0a9c'; c.fillRect(1.5, 2, w, h);
  c.fillStyle = kind === 'plain' ? '#eeb52a' : '#dccfa6'; c.fillRect(0, 0, w, h); if (kind === 'plaid') for (let i = 2; i < w; i += 5) { c.fillStyle = 'rgba(120,40,26,.5)'; c.fillRect(i, 0, 2, h); c.fillStyle = 'rgba(40,74,66,.5)'; if (i < h) c.fillRect(0, i, w, 1.8); }
  c.fillStyle = down(c, 0, h, '#fff2c55c', '#fdf1ca00', '#73381355'); c.fillRect(0, 0, w, h);
  for (const u of [3, w - 5]) {
    line(c, '#593921', 1.4, [u, -1], [u + 1.5, 3]); line(c, '#ffedae', 1, [u - 1, -1], [u + 0.5, 3]);
  }
  c.strokeStyle = kind === 'plain' ? '#7a4a06' : '#5a3a1c'; c.lineWidth = 0.9; c.setLineDash([2, 1.6]); c.strokeRect(0.9, 0.9, w - 1.8, h - 1.8); c.restore();
}

// ---------- the drinks cabinet ----------

/** Where its light comes from, px above the floor. */
export const CABINET = { z: 58 } as const;
/** Its outline from the side: straight up, over in a bow, flat on top. (v, z), from the front foot. */
const BOW = (() => { const f = 0.45, b = 0.05, z = 72, top = 112, all: [number, number][] = [[f, 8]]; for (let i = 0; i <= 7; i++) { const t = (i / 7) * (Math.PI / 2); all.push([0.19 + (f - 0.19) * Math.cos(t), z + (top - z) * Math.sin(t)]); } all.push([b, top]); return all; })();
const DRINKS = ['#5ad24a', '#c6e03a', '#f2a02c', '#e0483a', '#3a9ad0', '#38cfae', '#a2d83c', '#d8e23c', '#8a5ac8', '#e04a78', '#f07a30', '#f2922c'];
export const cabinet: Art = {
  tall: 120, looks: ['', 'ajar', 'open'],
  draw(pen, look) {
    const k = openOf(look), u0 = 0.05, u1 = 0.95, [f] = BOW[0], [b, top] = BOW[BOW.length - 1], all: Space = [u0, b, 0, u1, f, top], { ctx } = pen; pen.shadow([u0, b, 0, u1, f + 0.02, 0], 0.5);
    for (const u of [u0, u1 - 0.14]) for (const v of [b, f - 0.12]) pen.box([u, v, 0, u + 0.14, v + 0.12, 9], DEEP);
    const ends = (s: 'left' | 'right') => pen.side([u0, b, 8, u1, f, top], s, (c, w, h) => {
      // (On its left the front is to our right.)
      const X = (v: number) => (s === 'left' ? (v - b) * FT : (f - v) * FT), shape = new Path2D(); BOW.forEach(([v, z], i) => { const p = [X(v), top - z] as const; if (i) shape.lineTo(...p); else shape.moveTo(...p); }); shape.lineTo(X(b), h); shape.closePath();
      c.save(); c.clip(shape); boards(c, w, h, 7, 51, WOOD); for (const y of [h * 0.3, h * 0.62, h - 9]) { c.save(); c.translate(0, y); steel(c, w, 9, TEAL, 52); c.strokeStyle = 'rgba(8,24,20,.7)'; c.strokeRect(0, 0, w, 9); for (const x of [4, w - 4]) rivet(c, x, 4.5, 1.1); c.restore(); }
      const ay = h * 0.45; for (const x of [w * 0.35, w * 0.65]) { c.fillStyle = 'rgba(40,18,4,.82)'; c.fillRect(x - 1, ay, 2, 12); c.beginPath(); c.moveTo(x - 3.6, ay + 1); c.lineTo(x, ay - 5.4); c.lineTo(x + 3.6, ay + 1); c.fill(); } c.fillStyle = 'rgba(40,18,4,.82)'; c.fillRect(w * 0.22, ay + 12, w * 0.56, 1.7);
      c.restore(); c.save(); c.clip(shape); c.strokeStyle = '#16362f'; c.lineWidth = 8.4; c.stroke(shape); c.strokeStyle = '#3f766b'; c.lineWidth = 6.6; c.stroke(shape); for (let i = 1; i < BOW.length - 1; i += 2) { const [v, z] = BOW[i]; rivet(c, X(v) + (s === 'left' ? -2.4 : 2.4), top - z + 2.4, 1); } c.restore();
      c.save(); c.clip(shape); shade(pen, s, c, w, h, 0.22); c.restore(); c.strokeStyle = 'rgba(30,14,4,.8)'; c.lineWidth = 1; c.stroke(shape);
    });
    const strip = (i: number, draw: Flat) => { const [v, z] = BOW[i], [w, y] = BOW[i + 1]; panel(pen, [u0, w, y], [u1, w, y], [u0, v, z], draw); };
    if (pen.sees('front')) {
      // The front, from its foot up over the bow: the shutter, or what is behind it.
      const rows = [[0, 12], [1, 2], [2, 2], [3, 2], [4, 2]] as const, gone = k === 1 ? 5 : k ? 1 : 0;
      strip(0, (c, w, h) => { if (k === 1) { drinks(c, w, h); } else { boards(c, w, h, 11, 53, WOOD); if (k) { c.save(); c.beginPath(); c.rect(0, h * 0.5, w, h * 0.5); c.clip(); drinks(c, w, h); c.restore(); c.fillStyle = 'rgba(30,12,2,.8)'; c.fillRect(0, h * 0.5 - 1, w, 2); } c.fillStyle = '#5a3a10'; rounded(c, w / 2 - 9, (k ? h * 0.5 : h) - 9, 18, 5, 2); c.fill(); c.fillStyle = '#e6b452'; rounded(c, w / 2 - 8, (k ? h * 0.5 : h) - 8.4, 16, 2.8, 1.4); c.fill(); } for (const x of [0, w - 5]) { c.save(); c.translate(x, 0); upright(c, 5, h, 1, 54, WOOD); c.restore(); } boardsFoot(c, w, h); shade(pen, 'front', c, w, h, k ? 0.06 : 0.16); });
      for (const [i, n] of rows.slice(1)) strip(i, (c, w, h) => { if (i < gone) { c.fillStyle = ['', '#34bd49', '#2ba840', '#208c33', '#166b27'][i]; c.fillRect(0, -1, w, h + 2); } else boards(c, w, h, n, 55 + i, WOOD); });
      for (const i of [5, 6, 7]) strip(i, (c, w, h) => { boards(c, w, h, 1, 60 + i, WOOD, 4); });
      for (const u of [u0 + 0.03, u1 - 0.03]) { const edge = BOW.slice(0, -1).map(([v, z]) => pen.P(u, v, z)); line(ctx, '#5f3310', 5.6, ...edge); line(ctx, pen.turn ? '#b57a38' : '#d2944a', 3.8, ...edge); line(ctx, 'rgba(255,226,170,.5)', 0.8, ...edge.map(([x, y]) => [x - 1.2, y - 0.8])); }
    } else {
      pen.side([u0, b, 8, u1, b, top], 'back', (c, w, h) => {
        upright(c, w, h, 6, 56, DEEP); plank(c, 7, 24, w - 7, h - 16, 7, 57); plank(c, w - 7, 24, 7, h - 16, 7, 58); rivet(c, w / 2, (h + 8) / 2, 1.4);
        for (const [col, q] of [['#4a140a', 4.4], ['#b0402a', 2.8], ['#f09a7c', 0.9]] as const) { line(c, col, q, [w * 0.22, 15], [w - 24, 15]); line(c, col, q, [w - 7, 26], [w - 7, h - 22]); } patch(c, w - 24, 7, 15, 15, ['#93a79c', '#5a6e64']);
        for (const x of [0, w - 5]) { c.save(); c.translate(x, 0); steel(c, 5, h, TEAL, 59); c.restore(); } if (k) for (let i = 1; i < 6; i++) { c.save(); c.shadowColor = '#5dff6a'; c.shadowBlur = 6; c.fillStyle = '#a8ffae'; c.fillRect((w * i) / 6 - 0.6, h - 13, 1.4, 12); c.restore(); } shade(pen, 'back', c, w, h, 0.2);
      });
    }
    ends('left'); ends('right');
    strip(BOW.length - 2, (c, w, h) => { boards(c, w, h, 2, 61, ['#f0bb74', '#dd9f55', '#c98740'], 4); c.strokeStyle = 'rgba(40,16,2,.7)'; c.strokeRect(0, 0, w, h); });
    if (!pen.sees('front')) for (const i of [7, 6, 5]) if (BOW[i + 1][1] - BOW[i][1] < 12) strip(i, (c, w, h) => boards(c, w, h, 1, 60 + i, WOOD, 4));
    if (pen.sees('front')) { const p = pen.P(0.5, 0.33, 100); ctx.save(); ctx.translate(p[0], p[1]); ctx.transform(1, pen.turn ? -0.5 : 0.5, 0, 1, 0, 0); ctx.fillStyle = '#4a0f0a'; rounded(ctx, -6, -9, 12, 9, 3); ctx.fill(); ctx.fillStyle = '#c23b2a'; rounded(ctx, -5, -8, 10, 7.4, 2.4); ctx.fill(); ctx.strokeStyle = '#4a0f0a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 3, 4, 0.1, Math.PI - 0.1); ctx.stroke(); ctx.strokeStyle = '#d8543e'; ctx.lineWidth = 3; ctx.stroke(); rivet(ctx, -2.6, -5, 0.9); rivet(ctx, 2.6, -5, 0.9); ctx.restore(); }
  },
};
const boardsFoot = (c: Ctx, w: number, h: number) => { c.save(); c.translate(0, h - 5); boards(c, w, 5, 1, 62, WOOD); c.restore(); };
/** Three shelves in green light. */
function drinks(c: Ctx, w: number, h: number) {
  c.fillStyle = down(c, 0, h, '#0c6139', '#239449', '#083823'); c.fillRect(0, 0, w, h); const g = c.createRadialGradient(w / 2, h * 0.4, 4, w / 2, h * 0.5, w * 0.8); g.addColorStop(0, 'rgba(174,255,146,.52)'); g.addColorStop(1, 'rgba(60,220,90,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  for (let row = 0; row < 3; row++) {
    const y = ((row + 1) * (h - 6)) / 3;
    c.fillStyle = down(c, y - 25, y, '#041d1cbb', '#44ff8226', '#c3ff7690'); c.fillRect(0, y - 25, w, 25);
    c.fillStyle = '#5a3212'; c.fillRect(0, y, w, 3.6); c.fillStyle = '#eebc70'; c.fillRect(0, y, w, 1.8);
    for (let i = 0; i < 4; i++) { const x = 11.5 + i * ((w - 23) / 3), col = DRINKS[row * 4 + i]; c.fillStyle = 'rgba(6,44,14,.5)'; rounded(c, x - 4.2, y - 11, 9.4, 11.4, 2); c.fill(); c.fillStyle = across(c, x - 4, x + 4, '#ffffffaa', col, col, '#08232a'); rounded(c, x - 3.8, y - 11, 7.6, 11, 2); c.fill(); c.fillRect(x - 1.5, y - 15.4, 3, 5);
      c.fillStyle = row % 2 ? '#f5d48d' : '#fff6cb'; c.fillRect(x - 3.4, y - 7.8, 6.8, 4.6);
      c.fillStyle = '#421f1688'; c.fillRect(x - 3.5, y - 2, 7, 1.6);
      c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(x - 2.7, y - 9.6, 1.2, 8); c.fillStyle = '#eafcd8'; c.fillRect(x - 1.9, y - 17, 3.8, 2); dot(c, x + 0.4, y - 5.4, 1.5, 1.5, i % 2 ? '#9b3721' : '#185754'); }
  }
}

// ---------- the corner aquarium ----------

/** Its large window, px above the floor at the foot of its bow, and how much of it is water. */
export const PORTHOLE = { z: 45, r: 30.5 } as const;
/** The smaller one in each of its two straight sides. */
const SMALL = 21, SIDES = ['back', 'left'] as const;
/** Where it starts, in its own tiles (the corner its two straight sides make), and how far they go. */
const AT = 0.02, WIDE = 0.95;
/** A window toward us: where its middle is, from the corner nearest the back of the room of the floor it stands on (px), how much of it is water,
 * and how far over and down one goes on the screen for each px along it. */
export type Pane = { x: number; y: number; r: number; run: number; rise: number };
/** The ones one can look into, turned that way: the large one with its corner at the back, else whichever of the two small ones are on our side. Whoever
 * swims there is drawn in them by stands.ts. */
export function panes(turn: Turn): Pane[] {
  if (!turn) return [{ x: 0, y: 2 * 0.965 * Math.SQRT1_2 * HH - PORTHOLE.z, r: PORTHOLE.r, run: 1, rise: 0 }];
  const m = AT + WIDE / 2, lit = { x: (m - 1 + AT) * HW, y: (m + 1 - AT) * HH - PORTHOLE.z, r: SMALL, run: HW / FT, rise: HH / FT }, shade = { ...lit, x: -lit.x, rise: -lit.rise };
  return turn === 1 ? [lit] : turn === 2 ? [lit, shade] : [shade];
}
/** A round window: brass, glass, water with a light at the top and something growing at the bottom. */
function glass(ctx: Ctx, cx: number, my: number) {
  const W = PORTHOLE.r, ring = (q: number, col: string | CanvasGradient) => dot(ctx, cx, my, q, q, col); ring(W + 8.6, 'rgba(6,16,12,.55)'); ring(W + 7.6, '#4a2e0c'); ring(W + 6.8, down(ctx, my - W - 7, my + W + 7, '#ffe7a0', '#d39a3a', '#8a5a1c', '#c08a34')); ring(W + 1.4, '#3a240a');
  ctx.save(); ctx.beginPath(); ctx.arc(cx, my, W, 0, 7); ctx.clip(); ctx.fillStyle = down(ctx, my - W, my + W, '#65dbd2', '#096665', '#033e47', '#022732'); ctx.fillRect(cx - W, my - W, W * 2, W * 2);
  for (let i = -2; i < 3; i++) { ctx.fillStyle = 'rgba(190,255,230,.055)'; ctx.beginPath(); ctx.moveTo(cx + i * 7, my - W); ctx.lineTo(cx + i * 7 + 5, my - W); ctx.lineTo(cx + i * 17 + 9, my + W); ctx.lineTo(cx + i * 17 - 6, my + W); ctx.fill(); } ctx.fillStyle = 'rgba(214,255,240,.8)'; ctx.fillRect(cx - W, my - W + 6, W * 2, 1.1);
  const waterLight = ctx.createRadialGradient(cx, my - 27, 1, cx, my - 27, 25);
  waterLight.addColorStop(0, '#ddfff7e6'); waterLight.addColorStop(1, '#60fadd00');
  dot(ctx, cx, my - 27, 25, 25, waterLight);
  for (const sign of [-1, 1]) for (let i = 0; i < 4; i++) {
    const u = cx + sign * (21 + Math.sin(i * 2) * 3), v = my + 14 - i * 9;
    ctx.beginPath(); ctx.arc(u, v, 1.1 + (i % 2) * 0.8, 0, 7);
    ctx.strokeStyle = '#adfff5ba'; ctx.lineWidth = 0.7; ctx.stroke();
    dot(ctx, u - 0.5, v - 0.7, 0.6, 0.6, '#edfffd');
  }
  // Keep the middle dark and clear behind the swimmers.
  ctx.strokeStyle = 'rgba(207,255,248,.66)'; ctx.lineWidth = 1.8;
  for (const [start, end] of [[3.36, 3.98], [4.04, 4.15], [5.95, 6.5]]) {
    ctx.beginPath(); ctx.arc(cx, my, W - 3, start, end); ctx.stroke();
  }
  const q = rng(35); for (let i = 0; i < 90; i++) { const x = cx - W + q() * W * 2, d = Math.abs(x - cx) / W; dot(ctx, x, my + W - 2 - q() * (2 + 2 * (1 - d)) - d * d * 9, 2.9, 2.1, ['#6f9e2e', '#9cc63e', '#4f7a22', '#c3e25a'][i % 4]); }
  ctx.restore(); ctx.strokeStyle = 'rgba(4,30,26,.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, my, W, 0, 7); ctx.stroke(); ctx.strokeStyle = 'rgba(230,255,246,.55)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(cx, my, W - 3, 3.5, 4.4); ctx.stroke();
  for (const [a, b] of [[3.05, 4.3], [5.1, 5.7], [0.34, 1.18]]) {
    ctx.strokeStyle = '#fff0af'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(cx, my, W + 6.4, a, b); ctx.stroke();
  }
  for (let i = 0; i < 14; i++) { const t = (i / 14) * Math.PI * 2 + 0.2; rivet(ctx, cx + Math.cos(t) * (W + 4.2), my + Math.sin(t) * (W + 4.2), 1.25, '#ffe7ac'); }
}
export const aquarium: Art = {
  tall: 108,
  draw(pen) {
    // Two of its sides are straight, for a corner; the third is a bow. It is one thing, turned: its corner is at the back of its floor, at the left, toward
    // us or at the right, so that it goes into any corner of a room, and into each with another turn. `q`: how far round the bow, from its one end to the other.
    const { ctx, turn } = pen, H = 88, top = 97, R = WIDE, END = Math.PI / 2, bow = (q: number, z: number, r = R) => pen.P(AT + Math.cos(q) * r, AT + Math.sin(q) * r, z), N = 24, quarter = Array.from({ length: N + 1 }, (_, i) => (i / N) * END);
    ctx.save(); ctx.shadowBlur = 9; ctx.shadowColor = 'rgba(4,10,4,.5)'; pen.fill([pen.P(AT, AT), ...quarter.map((q) => bow(q, 0))], 'rgba(6,12,6,.4)'); ctx.restore();
    // As much of the bow as is toward us: all of it, the half at either end, or none.
    const [q0, q1] = [[0, END], [END / 2, END], [0, 0], [0, END / 2]][turn], seen = quarter.filter((q) => q >= q0 - 0.001 && q <= q1 + 0.001), around = (z0: number, z1: number, r: number) => [...seen.map((q) => bow(q, z0, r)), ...[...seen].reverse().map((q) => bow(q, z1, r))];
    const wrap = (z0: number, z1: number, r: number, tones: string[]) => { const pts = around(z0, z1, r), xs = pts.map((p) => p[0]); pen.fill(pts, across(ctx, Math.min(...xs), Math.max(...xs), ...tones), 'rgba(8,22,18,.75)', 1); };
    const cx = pen.ox, my = pen.oy + panes(0)[0].y;
    if (q1) {
      wrap(3, H, R, [['#35685f', '#4f8a7e', '#457d72', '#2f6157', '#1d463f'], ['#2f6157', '#1f4a42', '#15372f'], [], ['#28534b', '#3d7468', '#4f8a7e']][turn]);
      ctx.save(); ctx.beginPath(); for (const p of around(3, H, R)) ctx.lineTo(...p); ctx.clip(); const r = rng(33); for (let i = 0; i < 120; i++) { ctx.fillStyle = i % 3 ? `rgba(8,24,18,${r() * 0.3})` : `rgba(206,240,214,${r() * 0.2})`; ctx.fillRect(cx - 56 + r() * 112, my - 60 + r() * 130, 1 + r() * 6, 1 + r() * 1.5); } ctx.restore();
      for (const z of [H - 6, 8]) for (let i = 1; i < 12; i++) { const q = (i / 12) * END; if (q < q0 + 0.05 && q0 || q > q1 - 0.05 && turn === 3) continue; const p = bow(q, z); rivet(ctx, p[0], p[1], 1.2, '#b9c4ae'); } wrap(0, 5, R + 0.01, turn === 1 ? ['#1d463d', '#12302a'] : ['#274f47', '#3c7268', ...(turn ? [] : ['#1a3d37'])]);
    }
    if (!turn) {
      for (const [dx, tones] of [[-41, ['#a9a492', '#6f6b5e']], [29, ['#e0a63a', '#96621a']]] as const) patch(ctx, cx + dx, my + 23, 13, 12, tones);
      glass(ctx, cx, my); pipe(pen, cx - 46, my - 36, my + 34, 1);
    } else if (q1) {
      // The same from its end: the patch there, the large window's edge, and the pipe if it is at that one.
      const on = (q: number, z: number) => bow(Math.max(q0, Math.min(q1, q)), z), [a, b] = turn === 1 ? [1.17, 1.38] : [0.18, 0.4]; pen.fill([on(a, 4.5), on(b, 4.5), on(b, 16.5), on(a, 16.5)], turn === 1 ? '#7d7969' : '#c48a2c', 'rgba(30,24,12,.7)', 0.8);
      const round = (by: number, col: string) => pen.fill(Array.from({ length: 41 }, (_, i) => { const t = (i / 40) * Math.PI * 2; return on(END / 2 + Math.asin((Math.cos(t) * by) / (R * FT)), PORTHOLE.z + Math.sin(t) * by); }), col);
      round(PORTHOLE.r + 8.6, 'rgba(6,16,12,.55)'); round(PORTHOLE.r + 7.4, turn === 1 ? '#9a6a26' : '#d39a3a'); round(PORTHOLE.r + 1.4, '#3a240a'); round(PORTHOLE.r, '#0b6c6c');
      if (turn === 1) { const p = bow(1.454, 0); pipe(pen, p[0], p[1] - 70, p[1], 1); }
    }
    for (const side of SIDES) pen.side([AT, AT, 0, AT + WIDE, AT + WIDE, H], side, (c, w, h) => {
      const shade = pen.looks(side), x = side === 'left' ? 5 : w - 19; steel(c, w, h, TEAL, 37 + shade); bolts(c, w, h, 4.5, 15, 1.2, '#b9c4ae'); c.fillStyle = 'rgba(8,24,20,.35)'; c.fillRect(0, h - 8, w, 1);
      patch(c, x, h - 18, 14, 10, side === 'left' ? ['#a9a492', '#6f6b5e'] : ['#e0a63a', '#96621a']); if (shade) { c.fillStyle = 'rgba(28,10,2,.24)'; c.fillRect(0, 0, w, h); }
      c.save(); c.translate(w / 2, h - PORTHOLE.z); c.scale(SMALL / PORTHOLE.r, SMALL / PORTHOLE.r); glass(c, 0, 0); c.restore(); c.strokeStyle = 'rgba(8,22,18,.8)'; c.strokeRect(0, 0, w, h);
    });
    // Its wooden top, a light under it.
    const r = R + 0.035, k = AT - 0.035, lid = [pen.P(k, k, top), ...quarter.map((q) => bow(q, top, r))], EDGE = ['#c07c34', '#8f5823'];
    if (q1) { pen.fill(around(H, top, r), turn === 1 ? '#8f5823' : '#b3732f', 'rgba(50,20,4,.8)', 1); for (let i = 1; i < 10; i++) { const q = (i / 10) * END; if (q < q0 || q > q1) continue; const p = bow(q, H + 4.5, r); rivet(ctx, p[0], p[1], 1.2, '#e0b46a'); } }
    for (const side of SIDES) if (pen.sees(side)) { const q = side === 'left' ? END : 0; pen.fill([bow(q, top, r), pen.P(k, k, top), pen.P(k, k, H), bow(q, H, r)], EDGE[pen.looks(side)], 'rgba(50,20,4,.8)', 1); }
    ctx.save(); ctx.beginPath(); for (const p of lid) ctx.lineTo(...p); ctx.closePath(); ctx.clip(); pen.top([0, 0, 0, 1.04, 1.04, 0], top, (c, w, h) => { ctx.translate(-2, -2); boards(c, w + 4, h + 4, 6, 38, ['#eeb56c', '#d99a50', '#bd7a34']); }); ctx.restore(); ctx.strokeStyle = 'rgba(50,20,4,.85)'; ctx.lineWidth = 1.1; ctx.beginPath(); for (const p of lid) ctx.lineTo(...p); ctx.closePath(); ctx.stroke();
    const mid = pen.P(0.36, 0.36, top); for (const p of [lid[0], lid[1], lid[lid.length - 1], ...(turn === 2 ? [] : [lid[1 + N / 2]])]) rivet(ctx, p[0] + (mid[0] - p[0]) * 0.13, p[1] + (mid[1] - p[1]) * 0.13, 1.9, '#e0b46a');
  },
};
/** Copper, from the top to the floor, with a red valve half way. `s`: which way it goes in at the top. */
function pipe(pen: Pen, x: number, y0: number, y1: number, s: number) {
  const { ctx } = pen; for (const [col, w] of [[COPPER[0], 8], [COPPER[1], 6.2], [COPPER[2], 1.8]] as const) { const d = w < 3 ? -1.4 : 0; ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x + s * 10 + d, y0 + d); ctx.arcTo(x + d, y0 + d, x + d, y0 + 10, 7); ctx.lineTo(x + d, y1); ctx.stroke(); }
  for (const y of [y0 + 16, y1 - 20, y1 - 1]) { ctx.fillStyle = '#4a2410'; ctx.fillRect(x - 5.6, y - 2.6, 11.2, 5.6); ctx.fillStyle = across(ctx, x - 5, x + 5, '#f0c078', '#b0763a', '#6b3f16'); ctx.fillRect(x - 5, y - 2, 10, 4.2); }
  const y = (y0 + y1) / 2 + 1; for (const [col, w] of [['#4c100c', 4.6], ['#c0352a', 2.8]] as const) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.ellipse(x, y, 7, 8, 0, 0, 7); ctx.stroke(); for (let i = 0; i < 3; i++) { const a = i * 1.047 + 0.4; line(ctx, col, w * 0.62, [x - Math.cos(a) * 6.4, y - Math.sin(a) * 7.4], [x + Math.cos(a) * 6.4, y + Math.sin(a) * 7.4]); } } rivet(ctx, x, y, 2, '#e0b46a');
}

// ---------- the maker's plate ----------

/** Brass, on whatever its owner hammered together without a mistake (src/crafting/hammer.ts): on the end that is toward us, whichever way it stands. */
const onEnd = (pen: Pen, [u0, v0, z0, u1, v1, z1]: Space, along: number, z: number, w: number) => { for (const s of ['left', 'right'] as const) pen.side([u0, v0, z0, u1, v1, z1], s, (c, wide) => makersPlate(c, wide * (s === 'left' ? along : 1 - along), z1 - z, w)); };
export const PLATES: Partial<Record<PieceId, (pen: Pen) => void>> = {
  crate: (pen) => onEnd(pen, [0.06, 0.1, CRATE.foot, 1.44, 0.92, CRATE.rim], 0.5, 23.5, 25),
  locker: (pen) => onEnd(pen, [LOCKER.u[0], LOCKER.v[0], 3, LOCKER.u[1], LOCKER.v[1], LOCKER.h], 0.5, 88, 21),
  sofa: (pen) => onEnd(pen, [0.07, 0.07, 15, 1.93, 0.93, 45], 0.77, 33, 19),
  cabinet: (pen) => onEnd(pen, [0.05, 0.05, 8, 0.95, 0.45, 112], 0.5, 28, 19),
  // (A bucket has no ends. In front the plate takes the place of its trefoil.)
  mushroom: (pen) => { const [x, y] = pen.P(0.25, 0.25); if (pen.sees('front')) makersPlate(pen.ctx, x, y - 12.5, 21); else makersPlate(pen.ctx, x, y - 6, 17); },
  // In the middle of its wooden rim, on whichever side is toward us.
  aquarium: (pen) => {
    if (!pen.turn) { const q = 0.985 * Math.SQRT1_2 + 0.02, [x, y] = pen.P(q, q, 92.4); makersPlate(pen.ctx, x, y, 17); return; }
    const end = AT + WIDE + 0.035, at = [AT - 0.035, AT - 0.035, 88, end, end, 97] as const; for (const side of SIDES) if (pen.looks(side) === (pen.turn === 3 ? 1 : 0)) pen.side(at, side, (c, w) => makersPlate(c, w / 2, 4.6, 17));
  },
};
