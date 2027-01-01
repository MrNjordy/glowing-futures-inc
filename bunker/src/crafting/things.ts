import { rng } from '../draw';
import { fineCanvas } from '../fine';
import { down, rivet, trefoil } from '../homes/paint';
import type { Ctx } from '../works';
import type { Material } from './numbers';

// What lies around in the four rooms, after the picture in docs/crafting: a bundle of planks, a heap of scrap, panes of glass with a cloth around
// them, a clump of glow-moss, and a recipe. One picture of each, for the floor, the inventory and the workbench. Only pictures in here.

export type Salvaged = Material | 'recipe';
export const SIZE = { w: 128, h: 100 } as const;

type P = readonly [x: number, y: number];
const add = (...ps: P[]): P => [ps.reduce((n, p) => n + p[0], 0), ps.reduce((n, p) => n + p[1], 0)];
const poly = (ctx: Ctx, pts: readonly P[], fill: string | CanvasGradient, edge = 'rgba(38,18,6,.85)', width = 1.5) => { ctx.beginPath(); for (const [x, y] of pts) ctx.lineTo(x, y); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); if (width) { ctx.strokeStyle = edge; ctx.lineWidth = width; ctx.lineJoin = 'round'; ctx.stroke(); } };
const blob = (ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient, turn = 0) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, turn, 0, 7); ctx.fillStyle = fill; ctx.fill(); };
const curve = (ctx: Ctx, d: string, col: string, width: number) => { ctx.strokeStyle = col; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(new Path2D(d)); };
/** With a dark edge, and a light along it. */
const cord = (ctx: Ctx, d: string, [dark, mid, hi]: readonly string[], width: number) => { curve(ctx, d, dark, width + 1.8); curve(ctx, d, mid, width); ctx.save(); ctx.translate(-width * 0.14, -width * 0.2); curve(ctx, d, hi, width * 0.3); ctx.restore(); };
const shadow = (ctx: Ctx, x: number, y: number, rx: number, ry: number) => { const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, 'rgba(16,10,4,.5)'); g.addColorStop(0.7, 'rgba(16,10,4,.28)'); g.addColorStop(1, 'rgba(16,10,4,0)'); ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx); blob(ctx, 0, 0, rx, rx, g); ctx.restore(); };

/** A slab, its near end to the left: where its far left corner is, how long, how wide, how thick. */
function slab(ctx: Ctx, at: P, len: number, wide: number, thick: number, paint: (face: 'top' | 'end' | 'side', pts: P[]) => void, lean = 0) {
  const a: P = [0.93 * len, (-0.36 + lean) * len], w: P = [0.7 * wide, 0.5 * wide], t: P = [0, thick];
  paint('end', [at, add(at, w), add(at, w, t), add(at, t)]); paint('side', [add(at, w), add(at, w, a), add(at, w, a, t), add(at, w, t)]); paint('top', [at, add(at, a), add(at, a, w), add(at, w)]);
}

const WOOD = { top: ['#eab368', '#c98a42'], end: ['#d9a25a', '#a8692c'], side: ['#b87632', '#8a5220'] } as const;
function planks(ctx: Ctx) {
  shadow(ctx, 65, 76, 56, 17);
  const r = rng(8), beam = (at: P, len: number, wide: number, lean: number, paint = false) => slab(ctx, at, len, wide, 11, (face, pts) => {
    const ys = pts.map((p) => p[1]); poly(ctx, pts, down(ctx, Math.min(...ys), Math.max(...ys), ...WOOD[face])); ctx.save(); ctx.beginPath(); for (const [x, y] of pts) ctx.lineTo(x, y); ctx.clip();
    const [o, u, , v] = pts;
    ctx.strokeStyle = '#ffe5a5ae'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(...o); ctx.lineTo(...u); ctx.stroke();
    if (face === 'end') for (let i = 1; i < 4; i++) { ctx.strokeStyle = 'rgba(92,46,12,.6)'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.ellipse((pts[0][0] + pts[2][0]) / 2, (pts[0][1] + pts[2][1]) / 2, i * 2.6, i * 1.4, 0.6, 0, 7); ctx.stroke(); }
    else for (let i = 0; i < 16; i++) { const k = r(), s = r() * 0.8, l = 0.1 + r() * 0.35, at = (f: number): P => [o[0] + (u[0] - o[0]) * f + (v[0] - o[0]) * k, o[1] + (u[1] - o[1]) * f + (v[1] - o[1]) * k]; curve(ctx, `M${at(s).join()} L${at(Math.min(1, s + l)).join()}`, r() < 0.7 ? 'rgba(96,46,10,.42)' : 'rgba(255,232,180,.5)', 0.9); }
    if (paint && face !== 'end') { ctx.globalAlpha = 0.72; for (let i = 0; i < 9; i++) { const s = 0.16 + r() * 0.26, k = r(); blob(ctx, o[0] + (u[0] - o[0]) * s + (v[0] - o[0]) * k, o[1] + (u[1] - o[1]) * s + (v[1] - o[1]) * k, 3 + r() * 6, 1.6 + r() * 2, '#5d9183', -0.35); } }
    ctx.restore();
  }, lean);
  beam([30, 69], 78, 20, 0.02); beam([8, 60], 92, 24, 0.0, true); beam([12, 42], 96, 24, -0.01);
  // The rope, twice around, its knot, and the nail somebody left in.
  const ROPE = ['#6d4a1e', '#d9b273', '#fbe5b4'];
  cord(ctx, 'M54 27 Q68 34 71 42 L72 64 Q72 70 75 71', ROPE, 3.2); cord(ctx, 'M73 20 Q86 26 89 34 L91 56', ROPE, 3.2);
  cord(ctx, 'M70 33 Q55 26 57 35 Q60 42 71 35 Q86 24 87 33 Q86 40 72 35', ROPE, 2.6); cord(ctx, 'M71 36 Q66 44 62 46', ROPE, 2.4); cord(ctx, 'M73 36 Q80 43 79 50', ROPE, 2.4); blob(ctx, 71.5, 34.5, 4.2, 3.6, '#8a602a'); blob(ctx, 71, 34, 3.2, 2.7, '#e5c081');
  curve(ctx, 'M85 23 L83 10', '#2f3334', 4); curve(ctx, 'M85 22 L83.2 11', '#8d989a', 2.2); blob(ctx, 83, 9, 5, 2.6, '#2b3030', -0.14); blob(ctx, 82.8, 8.4, 4, 1.8, '#a9b4b4', -0.14);
}

function scrap(ctx: Ctx) {
  shadow(ctx, 66, 78, 56, 16);
  // A plate, bent, with two holes, most of its paint still on.
  const plate = new Path2D('M10 68 Q24 62 29 46 Q34 24 54 12 L62 8 L108 21 L101 42 Q86 34 74 42 Q60 52 55 66 Q52 78 38 82 Z'); ctx.fillStyle = '#7b4522'; ctx.save(); ctx.translate(1, 3.4); ctx.fill(plate); ctx.strokeStyle = 'rgba(30,14,6,.9)'; ctx.lineWidth = 1.6; ctx.stroke(plate); ctx.restore();
  const g = ctx.createLinearGradient(20, 76, 92, 14); g.addColorStop(0, '#2c5a54'); g.addColorStop(0.4, '#3f7a70'); g.addColorStop(0.62, '#74ada0'); g.addColorStop(1, '#3a6f66'); ctx.fillStyle = g; ctx.fill(plate); ctx.save(); ctx.clip(plate); const r = rng(21);
  for (let i = 0; i < 46; i++) { const e = r(), x = 10 + r() * 98, y = 8 + r() * 74; ctx.globalAlpha = 0.35 + r() * 0.5; blob(ctx, x, y, 1 + r() * 4.5, 0.8 + r() * 2.2, e < 0.55 ? '#a2602c' : e < 0.8 ? '#7c4320' : '#8fc4b6', r() * 3); } ctx.globalAlpha = 1; ctx.strokeStyle = 'rgba(166,96,44,.8)'; ctx.lineWidth = 3; ctx.stroke(plate); ctx.restore(); ctx.strokeStyle = 'rgba(30,14,6,.9)'; ctx.lineWidth = 1.5; ctx.stroke(plate);
  for (const x of [72, 90]) { blob(ctx, x, 17.5 + (x - 72) * 0.27, 4.6, 3.6, '#2a130a', 0.3); blob(ctx, x + 0.9, 18.6 + (x - 72) * 0.27, 3.6, 2.5, '#b99a6a', 0.3); }
  // A coil of copper wire, held by a bit of tin.
  const ring = (x: number, y: number, k: number) => `M${x - 19 * k} ${y} A${19 * k} ${13 * k} 0 1 1 ${x + 19 * k} ${y} A${19 * k} ${13 * k} 0 1 1 ${x - 19 * k} ${y}`;
  for (const [x, y, k] of [[101, 60, 1], [100, 56.5, 1.02], [102, 53, 0.98], [100.5, 50, 0.96]] as const) cord(ctx, ring(x, y, k), ['#55210c', '#c0622f', '#ffc192'], 2.6);
  poly(ctx, [[108, 36], [114, 37], [113, 47], [107, 46]], '#aeb6b0', 'rgba(30,26,20,.9)', 1.2);
  // A wheel out of something, and the bolt that held it.
  ctx.save(); ctx.translate(55, 62); ctx.scale(1, 0.94); const teeth = (dy: number, fill: string | CanvasGradient) => { ctx.beginPath(); for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, R = i % 4 < 2 ? 21 : 16.4; ctx.lineTo(Math.cos(a) * R, Math.sin(a) * R + dy); } ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = 'rgba(30,18,8,.9)'; ctx.lineWidth = 1.5; ctx.stroke(); };
  teeth(3.4, '#4f3820'); teeth(0, down(ctx, -20, 20, '#c9ac7e', '#94754a', '#6b5130')); ctx.strokeStyle = 'rgba(48,30,12,.55)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(0, 0, 12.6, 0, 7); ctx.stroke(); blob(ctx, 0, 0, 7.4, 7.4, '#2a1a0c'); blob(ctx, 1, 1.6, 6, 5.4, '#4d7a70'); ctx.restore();
  ctx.save(); ctx.translate(78, 79); ctx.rotate(-0.42); ctx.fillStyle = down(ctx, -4.6, 4.6, '#d6cdb6', '#8f8468', '#544b38'); ctx.fillRect(0, -4.6, 19, 9.2); ctx.strokeStyle = 'rgba(32,24,12,.9)'; ctx.lineWidth = 1.3; ctx.strokeRect(0, -4.6, 19, 9.2); for (let x = 2.6; x < 18; x += 2.7) { ctx.beginPath(); ctx.moveTo(x, -4.6); ctx.lineTo(x + 1.4, 4.6); ctx.stroke(); } poly(ctx, [[18, -8], [24, -9.6], [30, -6], [30.6, 4], [25, 8.6], [18.6, 6.6]], down(ctx, -9, 9, '#dfd8c4', '#9a8f74', '#5d543f'), 'rgba(32,24,12,.9)', 1.4); ctx.restore();
}

function glass(ctx: Ctx) {
  shadow(ctx, 64, 79, 54, 15);
  const r = rng(5), pane = (pts: P[], thick: number) => {
    // Broken off: its edge is darker than its face, and catches the light in places.
    const low = pts.map(([x, y]): P => [x, y + thick]), ys = pts.map((p) => p[1]), y0 = Math.min(...ys), y1 = Math.max(...ys); poly(ctx, [...low], '#1f7f74', 'rgba(8,54,50,.9)', 1.5);
    for (let i = 0; i < pts.length; i++) { const j = (i + 1) % pts.length; if (pts[i][0] > pts[j][0]) poly(ctx, [pts[i], pts[j], low[j], low[i]], i % 2 ? 'rgba(74,190,172,.95)' : 'rgba(42,150,136,.95)', 'rgba(210,255,242,.55)', 0.8); }
    const g = ctx.createLinearGradient(pts[0][0], y1, pts[2][0], y0); g.addColorStop(0, 'rgba(88,196,178,.94)'); g.addColorStop(0.37, '#5abfab'); g.addColorStop(0.42, '#e0fffd');
    g.addColorStop(0.48, '#a5e3d4'); g.addColorStop(0.54, '#edffff'); g.addColorStop(0.58, '#91d9ce'); g.addColorStop(1, 'rgba(94,200,184,.94)'); poly(ctx, pts, g, 'rgba(226,255,246,.95)', 1.5);
    ctx.save(); ctx.beginPath(); for (const [x, y] of pts) ctx.lineTo(x, y); ctx.clip(); for (let i = 0; i < 6; i++) { const x = pts[0][0] + r() * 90, y = y0 + r() * (y1 - y0); curve(ctx, `M${x} ${y} l${8 + r() * 18} ${-4 - r() * 8}`, `rgba(255,255,255,${0.25 + r() * 0.45})`, 0.8 + r() * 1.6); blob(ctx, x + 9, y + 4, 1.2, 0.9, 'rgba(255,255,255,.6)'); } ctx.restore();
  };
  pane([[18, 68], [46, 54], [104, 57], [112, 62], [94, 80], [40, 82]], 7); pane([[12, 52], [40, 38], [108, 40], [116, 45], [88, 62], [34, 64]], 7); pane([[10, 34], [56, 12], [98, 8], [108, 21], [92, 32], [36, 47]], 7);
  // A cloth around them, tied, and mended more than once.
  const band = (pts: P[]) => { poly(ctx, pts, down(ctx, 10, 90, '#efe0bb', '#dcc697', '#bfa46f'), 'rgba(74,48,20,.85)', 1.4); };
  band([[50, 14], [66, 10], [83, 38], [79, 62], [78, 89], [61, 90], [64, 60], [67, 41]]); band([[76, 39], [110, 33], [113, 43], [99, 46], [80, 47]]); band([[72, 44], [82, 43], [101, 58], [94, 66], [84, 58]]); blob(ctx, 75, 42, 8.2, 7, 'rgba(74,48,20,.85)'); blob(ctx, 74.6, 41.4, 7, 5.9, '#ead6a8'); curve(ctx, 'M70 39 Q75 43 79 40 M70 44 Q75 45 79 45', 'rgba(110,74,34,.6)', 1);
  for (const [x, y] of [[61, 20], [65, 27], [70, 66], [69, 73], [70, 80]] as const) curve(ctx, `M${x - 3.4} ${y + 1} l7 -1.6 M${x - 0.6} ${y - 2.6} l1.4 5`, '#a8321f', 1.2);
}

function moss(ctx: Ctx, lit = 1) {
  shadow(ctx, 64, 76, 56, 17); const r = rng(13);
  for (let i = 0; i < 60; i++) { const a = r() * 6.283, d = Math.sqrt(r()); blob(ctx, 64 + Math.cos(a) * d * 52, 72 + Math.sin(a) * d * 12, 2 + r() * 4.4, 1.6 + r() * 2.8, ['#2f1a0c', '#4a2c16', '#6a4423'][Math.floor(r() * 3)]); }
  const glow = ctx.createRadialGradient(64, 54, 6, 64, 54, 62); glow.addColorStop(0, `rgba(202,255,80,${0.64 * lit})`); glow.addColorStop(1, 'rgba(190,255,40,0)'); ctx.save(); ctx.translate(0, 14); ctx.scale(1, 0.74); blob(ctx, 64, 54, 62, 62, glow); ctx.restore();
  const sprig = (x: number, y: number, h: number, way: number) => { curve(ctx, `M${x} ${y} q${way * 2} ${-h * 0.6} ${way * 5} ${-h}`, '#3f6b18', 2); for (const [dx, dy, t] of [[way * 5 + 5, -h - 1, -0.5], [way * 5 - 5, -h + 1, 0.6], [way * 2 + 4, -h * 0.55, -0.3]] as const) { blob(ctx, x + dx, y + dy, 5.4, 3, '#33570f', t); blob(ctx, x + dx, y + dy - 0.5, 4.5, 2.2, '#8ec43a', t); } };
  sprig(70, 32, 15, 1); sprig(14, 62, 14, -1); sprig(110, 56, 15, 1);
  for (const [x, y, R] of [[46, 46, 21], [80, 42, 23], [30, 60, 19], [104, 60, 14], [63, 60, 22], [88, 68, 16], [45, 73, 11]] as const) {
    blob(ctx, x, y + 1.6, R + 1.2, R * 0.78 + 1, '#2c4f0c'); blob(ctx, x, y, R, R * 0.76, '#84b21e'); ctx.save(); ctx.beginPath(); ctx.ellipse(x, y, R, R * 0.76, 0, 0, 7); ctx.clip();
    for (let i = 0; i < R * 9; i++) { const a = r() * 6.283, d = Math.sqrt(r()), px = Math.cos(a) * d, py = Math.sin(a) * d, up = 0.5 - py * 0.42 - px * 0.16 + (r() - 0.5) * 0.3; blob(ctx, x + px * R, y + py * R * 0.76, 1.3, 1, up > 0.78 ? '#f2ff9a' : up > 0.58 ? '#cdee48' : up > 0.38 ? '#9cca2a' : '#52800f'); } ctx.restore();
  }
  sprig(112, 76, 12, 1);
}

function recipe(ctx: Ctx) {
  shadow(ctx, 66, 62, 52, 20);
  // A company sheet, folded twice, face up. Foreshortened like the floor it lies on.
  ctx.save(); ctx.transform(0.86, -0.33, 0.62, 0.52, 14, 55); const W = 78, H = 62;
  ctx.fillStyle = 'rgba(60,34,10,.6)'; ctx.fillRect(1.6, 3, W, H); ctx.fillStyle = down(ctx, 0, H, '#fdf2d3', '#f3e0b4', '#e6cc95'); ctx.fillRect(0, 0, W, H); ctx.fillStyle = 'rgba(128,84,34,.16)'; ctx.fillRect(W / 3, 0, W / 3, H); for (const x of [W / 3, (W * 2) / 3]) { ctx.fillStyle = 'rgba(112,72,28,.45)'; ctx.fillRect(x, 0, 0.9, H); }
  ctx.fillStyle = down(ctx, H / 2 - 4, H / 2 + 4, '#92531600', '#8e501951', '#fffce1');
  ctx.fillRect(0, H / 2 - 4, W, 8);
  ctx.fillStyle = '#aa7632'; ctx.fill(new Path2D(`M${W - 16} ${H} L${W} ${H - 16} V${H} Z`));
  ctx.strokeStyle = '#1f5344'; ctx.lineWidth = 2; ctx.strokeRect(4, 4, W - 8, H - 8); ctx.fillStyle = '#1f5344'; ctx.fillRect(8, 8, W - 16, 9); ctx.fillStyle = '#fdf2d3'; ctx.fillRect(22, 11, W - 44, 3);
  ctx.strokeStyle = '#8a3d12'; ctx.lineWidth = 2; ctx.strokeRect(12, 24, 24, 20); ctx.beginPath(); ctx.moveTo(12, 24); ctx.lineTo(18, 20); ctx.lineTo(42, 20); ctx.lineTo(36, 24); ctx.moveTo(42, 20); ctx.lineTo(42, 40); ctx.lineTo(36, 44); ctx.stroke(); ctx.fillStyle = 'rgba(54,32,12,.72)'; for (let i = 0; i < 5; i++) ctx.fillRect(47, 23 + i * 5.4, i % 2 ? 16 : 22, 2);
  ctx.save(); ctx.translate(W - 17, H - 13); trefoil(ctx, 0, 0, 7, '#d9811a'); ctx.restore(); ctx.strokeStyle = 'rgba(70,40,12,.85)'; ctx.lineWidth = 1.4; ctx.strokeRect(0, 0, W, H); ctx.restore();
  // One corner up.
  poly(ctx, [[118, 61], [106, 55], [112, 66]], '#fff8e2', 'rgba(70,40,12,.8)', 1.2); rivet(ctx, 50, 44, 2.6, '#d8402a');
}

const PAINT: Record<Salvaged, (ctx: Ctx) => void> = { planks, scrap, glass, moss, recipe };
/** `px`: how wide it is to be. */
export function paintSalvage(what: Salvaged, px: number = SIZE.w) {
  const k = px / SIZE.w, { c, ctx } = fineCanvas(px, SIZE.h * k); ctx.scale(k, k); PAINT[what](ctx); return c;
}

/** The glint on whatever can be picked up: a star with four points. */
export const GLINT = 34;
export function paintGlint() {
  const { c, ctx } = fineCanvas(GLINT, GLINT), m = GLINT / 2, g = ctx.createRadialGradient(m, m, 0, m, m, m * 0.62); g.addColorStop(0, 'rgba(255,232,123,.98)'); g.addColorStop(1, 'rgba(255,214,90,0)'); blob(ctx, m, m, m * 0.62, m * 0.62, g);
  for (const [R, t, fill] of [[m * 0.5, Math.PI / 4, 'rgba(255,226,130,.7)'], [m * 0.98, 0, '#fffbe6']] as const) { ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = t + (i * Math.PI) / 4, d = i % 2 ? R * 0.19 : R; ctx.lineTo(m + Math.cos(a) * d, m + Math.sin(a) * d); } ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
  return c;
}
