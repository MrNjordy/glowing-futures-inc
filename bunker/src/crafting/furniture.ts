import { text } from '../decor';
import { rng } from '../draw';
import { type Flat, type Space, type Tones, Pen } from '../homes/model';
import { down, rivet, rounded, trefoil } from '../homes/paint';
import { type Ctx, FT } from '../works';

// What the workbench in the Workshop and the bathtub in Hydroponics look like, after the pictures in docs/crafting, and what is on the bench when one
// stands at it: the board with the tools, the strip with its lamps, the hammer. And the rest of the Workshop: the shelves, the recipes, an anvil, a
// barrel; and the maker's plate. Only pictures in here.

const WOOD: Tones = ['#dd9c50', '#c07c38', '#8f5524'], IRON: Tones = ['#5d6664', '#414a49', '#2b3333'], TEAL: Tones = ['#5f9488', '#3c7268', '#295650'], BRASS: Tones = ['#6e4a1a', '#c9963e', '#ffe39a'], STEEL = ['#2b3132', '#8f9a9a', '#dbe4e2'] as const, RED = ['#5f140c', '#c2311f', '#ff8a6a'] as const;
const path = (ctx: Ctx, d: string, [dark, mid, hi]: readonly string[], w: number) => { const p = new Path2D(d); ctx.lineCap = ctx.lineJoin = 'round'; for (const [col, width, off] of [[dark, w + 2, 0], [mid, w, 0], [hi, w * 0.28, -w * 0.2]] as const) { ctx.save(); ctx.translate(off, off); ctx.strokeStyle = col; ctx.lineWidth = width; ctx.stroke(p); ctx.restore(); } };
const dot = (ctx: Ctx, x: number, y: number, rx: number, ry: number, col: string | CanvasGradient) => { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill(); };
function planks(ctx: Ctx, w: number, h: number, each: number, seed: number, [hi, mid, lo]: Tones = WOOD) {
  const r = rng(seed); for (let y = 0; y < h; y += each) {
    ctx.fillStyle = down(ctx, y, y + each, hi, mid, lo); ctx.fillRect(0, y, w, each + 0.5); for (let i = 0; i < w / 9; i++) { ctx.fillStyle = r() < 0.6 ? `rgba(74,32,6,${0.1 + r() * 0.25})` : `rgba(255,228,170,${r() * 0.3})`; ctx.fillRect(r() * w - 8, y + 1 + r() * (each - 2), 8 + r() * w * 0.2, 0.9); }
    ctx.fillStyle = 'rgba(46,18,2,.6)'; ctx.fillRect(0, y + each - 1, w, 1);
  }
}

/** The board with the tools, as one looks at it: any size, drawn for 196 by 74. */
/** `sway`: how far they hang to one side, after a knock (quirks/workshop.ts). */
export function tools(ctx: Ctx, W: number, H: number, sway = 0) {
  ctx.save(); ctx.scale(W / 196, H / 74); const w = 196, h = 74;
  ctx.fillStyle = '#173a35'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = down(ctx, 0, h, '#4f8377', '#2f6258'); ctx.fillRect(1.5, 1.5, w - 3, h - 3); ctx.fillStyle = '#122f2b'; ctx.fillRect(5, 5, w - 10, h - 10); ctx.fillStyle = down(ctx, 6, h - 6, '#b98a52', '#d3a468', '#b5854c'); ctx.fillRect(6.5, 6.5, w - 13, h - 13);
  ctx.fillStyle = 'rgba(64,34,10,.62)'; for (let x = 11; x < w - 8; x += 6) for (let y = 11; y < h - 8; y += 6) ctx.fillRect(x, y, 1.3, 1.3); for (const [x, y] of [[3.4, 3.4], [w - 3.4, 3.4], [3.4, h - 3.4], [w - 3.4, h - 3.4], [w / 2, 3.2]]) rivet(ctx, x, y, 1.1, '#d8c38c');
  // Recessed pegboard and the little hooks behind the tools.
  ctx.fillStyle = down(ctx, 6, 24, '#361e0fb8', '#361e0f00'); ctx.fillRect(6, 6, w - 12, 18);
  for (const x of [18, 29, 38, 46, 62, 78, 94, 111, 166]) {
    dot(ctx, x, 12, 2, 2, '#422309'); dot(ctx, x, 11.6, 1.1, 1.1, '#ffdf99');
  }
  ctx.shadowColor = '#29180ab0'; ctx.shadowOffsetX = -1.5; ctx.shadowOffsetY = 3;
  ctx.transform(1, 0, sway, 1, -sway * 15, 0);
  const wrench = (x: number, y: number, l: number, s: number) => { path(ctx, `M${x} ${y} V${y + l}`, STEEL, 2.6 * s); for (const e of [y - 1, y + l + 1]) { dot(ctx, x, e, 4 * s, 4 * s, '#2b3132'); dot(ctx, x, e, 3.1 * s, 3.1 * s, '#aab4b3'); dot(ctx, x, e - (e < y ? 1.6 : -1.6) * s, 1.5 * s, 2 * s, '#3a2a14'); } };
  wrench(18, 17, 34, 1.1); wrench(29, 17, 27, 0.94); wrench(38, 17, 22, 0.8); wrench(46, 17, 17, 0.7);
  for (const [x, col] of [[62, RED], [78, ['#1a1e1e', '#3b4444', '#8a9694']]] as const) { path(ctx, `M${x - 1} 29 Q${x - 8} 41 ${x - 5} 56`, col, 3.2); path(ctx, `M${x + 1} 29 Q${x + 8} 41 ${x + 5} 56`, col, 3.2); path(ctx, `M${x - 2} 28 L${x - 2.6} 16 M${x + 2} 28 L${x + 2.6} 16`, STEEL, 2.8); dot(ctx, x, 28, 3.2, 3.2, '#2b3132'); dot(ctx, x, 28, 2.2, 2.2, '#c2cccb'); }
  path(ctx, 'M94 34 V58', STEEL, 2); path(ctx, 'M94 16 V31', ['#5a2a08', '#d9811a', '#ffcf7a'], 5); path(ctx, 'M111 26 V57', STEEL, 3.6); dot(ctx, 111, 20, 6.4, 6.4, '#2b3132'); dot(ctx, 111, 20, 5.3, 5.3, '#a4afae'); ctx.fillStyle = '#c29258'; ctx.fillRect(109, 11.5, 5, 7.4);
  for (const [x, c, t] of [[130, '#e0a63a', -0.16], [135, '#c2311f', 0.05], [139, '#3a8a7a', 0.22]] as const) { ctx.save(); ctx.translate(x, 40); ctx.rotate(t); ctx.fillStyle = '#3a2410'; ctx.fillRect(-1.8, -22, 3.6, 22); ctx.fillStyle = c; ctx.fillRect(-1.2, -18, 2.4, 18); ctx.fillStyle = '#f0d6a4'; ctx.fillRect(-1.2, -21, 2.4, 3.6); ctx.restore(); }
  ctx.fillStyle = '#12302b'; ctx.fillRect(126, 35, 18, 22); ctx.fillStyle = down(ctx, 36, 56, '#6ca295', '#2f6258'); ctx.fillRect(127, 36, 16, 20); ctx.lineWidth = 6; ctx.strokeStyle = '#4a3a22'; ctx.beginPath(); ctx.arc(166, 34, 8.6, 0, 7); ctx.stroke(); ctx.lineWidth = 4.4; ctx.strokeStyle = '#f1e4c4'; ctx.stroke();
  ctx.restore();
}
/** One of the strip's lamps, in its cage. `lit`: -1 struck (green), 0 dark, up to 1 at its brightest (amber). */
export function bulb(ctx: Ctx, x: number, y: number, r: number, lit: number) {
  const on = lit < 0 ? 1 : lit; if (on > 0.05) { const g = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 2.5); g.addColorStop(0, lit < 0 ? 'rgba(80,255,190,.5)' : `rgba(255,190,40,${0.75 * on})`); g.addColorStop(1, 'rgba(255,190,40,0)'); dot(ctx, x, y, r * 2.5, r * 2.5, g); }
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, 1, x, y, r); const mix = (a: number[], b: number[]) => `rgb(${a.map((n, i) => Math.round(n + (b[i] - n) * Math.max(0, lit))).join()})`;
  if (lit < 0) { g.addColorStop(0, '#dcfff0'); g.addColorStop(0.55, '#3fd6a0'); g.addColorStop(1, '#11684c'); } else { g.addColorStop(0, mix([150, 116, 78], [255, 250, 210])); g.addColorStop(0.55, mix([98, 70, 44], [255, 196, 42])); g.addColorStop(1, mix([52, 36, 24], [206, 112, 8])); }
  dot(ctx, x, y, r + 3, r + 3, down(ctx, y - r, y + r, '#efce8c', '#7d5422', '#301e12'));
  dot(ctx, x, y, r + 1.6, r + 1.6, '#1b1510'); dot(ctx, x, y, r, r, g); ctx.strokeStyle = on > 0.05 ? '#38170459' : '#1c140ccc'; ctx.lineWidth = Math.max(0.9, r * 0.12);
  for (const k of [0.42, 1]) { ctx.beginPath(); ctx.ellipse(x, y, r * k, r, 0, 0, 7); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.moveTo(x - r * 0.84, y - r * 0.5); ctx.lineTo(x + r * 0.84, y - r * 0.5); ctx.moveTo(x - r * 0.84, y + r * 0.5); ctx.lineTo(x + r * 0.84, y + r * 0.5); ctx.stroke();
}
/** The hammer, its head at (0, 0) and its handle to the right; about 120 long. */
export function hammer(ctx: Ctx) {
  ctx.fillStyle = '#2c1606'; rounded(ctx, 10, -8, 112, 16, 6); ctx.fill(); ctx.fillStyle = down(ctx, -7, 7, '#f0b968', '#c27a34', '#8a4f1c'); rounded(ctx, 10, -6.6, 72, 13.2, 3); ctx.fill(); ctx.fillStyle = down(ctx, -7, 7, '#ee5a3c', '#b82a18', '#741408'); rounded(ctx, 78, -6.6, 42.6, 13.2, 5); ctx.fill(); ctx.fillStyle = 'rgba(255,236,190,.55)'; ctx.fillRect(20, -5, 94, 1.8);
  for (let x = 82; x < 116; x += 5) {
    ctx.fillStyle = '#520c09a6'; ctx.fillRect(x, -6, 1.8, 12);
    ctx.fillStyle = '#ffb483ab'; ctx.fillRect(x + 2, -5, 1, 7);
  }
  ctx.fillStyle = down(ctx, -8, 8, '#ffe2a2', '#9e6428', '#563016');
  ctx.fillRect(73, -8, 6, 16);
  ctx.beginPath(); for (const [x, y] of [[-13, -27], [11, -30], [15, -25], [13, 10], [16, 23], [11, 29], [-12, 29], [-16, 23], [-13, 10], [-17, -22]]) ctx.lineTo(x, y); ctx.closePath(); const g = ctx.createLinearGradient(-16, 0, 16, 0); g.addColorStop(0, '#e4ecea'); g.addColorStop(0.2, '#b9cbce'); g.addColorStop(0.24, '#819099'); g.addColorStop(0.68, '#435163'); g.addColorStop(0.8, '#233242'); g.addColorStop(1, '#637681'); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#1b2021'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = 'rgba(20,26,26,.45)'; ctx.fillRect(-14, 10, 28, 2); ctx.fillRect(-14, -19, 28, 2);
}
/** A steel plate lying on the bench: a rivet near each corner. */
export const plate: Flat = (ctx, w, h) => { const steel = ctx.createLinearGradient(0, h, w, 0);
  for (const [t, colour] of [[0, '#273442'], [0.33, '#556572'], [0.56, '#99abae'], [0.72, '#68777d'], [1, '#25323b']] as const) steel.addColorStop(t, colour);
  ctx.fillStyle = steel; ctx.fillRect(0, 0, w, h); const r = rng(3); for (let i = 0; i < w * h / 60; i++) { ctx.fillStyle = r() < 0.5 ? `rgba(16,18,18,${r() * 0.22})` : `rgba(240,250,246,${r() * 0.16})`; ctx.fillRect(r() * w, r() * h, 2 + r() * 8, 0.8); } ctx.strokeStyle = '#222827'; ctx.lineWidth = Math.max(1, w * 0.016); ctx.strokeRect(0, 0, w, h); };

// ---------- the workbench ----------

const TOP = 47, BOARD = { z: 62, h: 70 } as const;
/** Where its lamp shines from: in its own tiles, and px above the floor. */
export const DESKLAMP = { u: 1.64, v: 0.44, z: 96 } as const;
export function workbench(sway = 0) {
  const W = 2, D = 0.76, pen = new Pen([W, D], 142, 0), { ctx } = pen;
  pen.shadow([0.04, 0.06, 0, W, D + 0.03, 0], 0.55);
  // The board stands on the back of it, on two posts.
  for (const u of [0.12, W - 0.14]) pen.box([u, 0, 0, u + 0.06, 0.05, BOARD.z + BOARD.h + 2], IRON);
  const board: Space = [0.02, 0, BOARD.z, W - 0.02, 0.05, BOARD.z + BOARD.h]; pen.box(board, TEAL); pen.side(board, 'front', (c, w, h) => tools(c, w, h, sway));
  // Underneath: legs, a shelf, four drawers that were something else.
  for (const u of [0.06, W - 0.16]) pen.box([u, 0.08, 0, u + 0.1, 0.18, TOP - 6], IRON); pen.box([0.1, 0.1, 9, W - 0.1, D - 0.06, 13], WOOD);
  for (const [i, [col, fill]] of ([[TEAL, '#a8793f'], [['#ffd24a', '#e0a526', '#a87410'], '#9aa5a4'], [['#e0523a', '#b8301c', '#7c180c'], '#c0622f'], [['#9aa85a', '#6f7f38', '#4a5722'], '#b39058']] as [Tones, string][]).entries()) {
    const u = 0.2 + i * 0.41, at: Space = [u, 0.22, 13, u + 0.36, D - 0.1, 30]; pen.box(at, col); pen.top([u + 0.03, 0.25, 0, u + 0.33, D - 0.13, 0], 30, (c, w, h) => { c.fillStyle = '#1b1510'; c.fillRect(0, 0, w, h); const r = rng(40 + i); for (let k = 0; k < 26; k++) { c.globalAlpha = 0.6 + r() * 0.4; dot(c, r() * w, r() * h, 1.6 + r() * 2.4, 1.4 + r() * 1.8, fill); } c.globalAlpha = 1; });
    pen.side(at, 'front', (c, w, h) => { c.fillStyle = down(c, 0, h, '#1d1008aa', '#ffffff09', '#110e0c66'); c.fillRect(0, 0, w, h);
      c.fillStyle = '#fff4c4a8'; c.fillRect(0, 0, w, 1.4);
      for (const x of [3, w - 3]) rivet(c, x, h / 2, 1.25, '#d8c095');
      c.fillStyle = '#24180c'; rounded(c, w / 2 - 7, h - 5, 14, 4, 2); c.fill();
      c.fillStyle = '#cba363'; c.fillRect(w / 2 - 6, h - 5, 12, 1.6); c.fillStyle = '#3a2a12'; c.fillRect(w / 2 - 6, h / 2 - 3, 12, 6.4); c.fillStyle = '#f1e2c2'; c.fillRect(w / 2 - 5, h / 2 - 2, 10, 4.4); });
  }
  for (const u of [0.06, W - 0.16]) { const leg: Space = [u, D - 0.14, 0, u + 0.1, D - 0.04, TOP - 6]; pen.box(leg, IRON); pen.side(leg, 'front', (c, w, h) => { rivet(c, w / 2, 5, 1.2, '#aab4b3'); rivet(c, w / 2, h - 5, 1.2, '#aab4b3'); }); }
  const slab: Space = [0, 0, TOP - 7, W, D, TOP]; pen.box(slab, WOOD, 'rgba(40,16,4,.8)'); pen.side(slab, 'front', (c, w, h) => planks(c, w, h, h, 5)); pen.top(slab, TOP, (c, w, h) => { planks(c, w, h, h / 4, 6, ['#e8ac60', '#cf8d45', '#b87636']); const pool = c.createRadialGradient(w * 0.64, h * 0.4, 4, w * 0.64, h * 0.4, w * 0.64);
    pool.addColorStop(0, '#fff1a6c7'); pool.addColorStop(0.56, '#ffb3384a'); pool.addColorStop(1, '#4c1d0cb0');
    c.fillStyle = pool; c.fillRect(0, 0, w, h);
    for (const u of [0.14, 0.88]) dot(c, w * u, h * 0.48, 19, 15, '#3b190b88');
    c.strokeStyle = 'rgba(110,56,16,.35)'; c.lineWidth = 1.6; c.beginPath(); c.arc(w * 0.9, h * 0.72, 6.4, 0.3, 6); c.stroke(); });
  // On it: the strip with the lamps, the plate and the hammer, the vice, the lamp.
  const strip: Space = [0.6, 0.1, TOP, 1.36, 0.17, TOP + 5]; pen.box(strip, IRON); for (let i = 0; i < 4; i++) { const [x, y] = pen.P(0.69 + i * 0.193, 0.135, TOP + 11); bulb(ctx, x, y, 5, 0.34); }
  pen.top([0.66, 0.28, 0, 1.24, 0.66, 0], TOP + 0.6, plate); for (const [u, v] of [[0.71, 0.32], [1.19, 0.32], [0.71, 0.62], [1.19, 0.62]]) { const [x, y] = pen.P(u, v, TOP + 1); rivet(ctx, x, y, 1.5, '#dbe4e2'); }
  { const [x, y] = pen.P(0.86, 0.45, TOP + 7); ctx.save(); ctx.translate(x, y); ctx.rotate(0.5); ctx.scale(0.3, 0.27); hammer(ctx); ctx.restore(); }
  { const [x, y] = pen.P(0.3, 0.5, TOP); ctx.save(); ctx.translate(x, y); ctx.lineJoin = 'round'; const block = (pts: [number, number][], col: string) => { ctx.beginPath(); for (const p of pts) ctx.lineTo(...p); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = '#3f0c06'; ctx.lineWidth = 1.3; ctx.stroke(); };
    block([[-15, -2], [4, 8], [17, 0], [-1, -10]], '#8f2113'); block([[-10, -6], [3, 1], [3, -12], [-10, -19]], '#cf3a25'); block([[3, 1], [13, -5], [13, -18], [3, -12]], '#932012'); block([[-10, -19], [3, -12], [13, -18], [0, -25]], '#f0674c'); block([[-17, -14], [-5, -8], [-5, -19], [-17, -25]], '#c2311f'); block([[-17, -25], [-5, -19], [-1, -22], [-13, -28]], '#f58a70'); path(ctx, 'M-16 -25 L-5 -19 M-8 -20 L3 -14', STEEL, 2.5);
    rivet(ctx, 8, -8, 2.4, '#c6ceca');
    path(ctx, 'M-19 -8 L-11 -12', STEEL, 3.4); path(ctx, 'M-21 -16 L-17 1', STEEL, 2.2); dot(ctx, -21, -17, 2.3, 2.3, '#c8d2d0'); dot(ctx, -17, 2, 2.3, 2.3, '#c8d2d0'); ctx.restore(); }
  { const [x, y] = pen.P(1.74, 0.42, TOP); dot(ctx, x, y + 1, 13, 8.2, '#12302b'); dot(ctx, x, y - 1.6, 12.4, 7.8, '#3c7268'); dot(ctx, x - 1, y - 2.8, 9.6, 5.6, '#6ca295'); const T = ['#12302b', '#4d8478', '#a6d6c6']; path(ctx, `M${x} ${y - 4} L${x + 9} ${y - 34} L${x - 3} ${y - 62}`, T, 3.4); dot(ctx, x + 9, y - 34, 3.6, 3.6, '#c9963e');
    ctx.save(); ctx.translate(x - 7, y - 60); ctx.rotate(0.5);
    const cone = down(ctx, 10, 62, '#fff6b98c', '#fff09b00');
    ctx.fillStyle = cone; ctx.fill(new Path2D('M-13 10 H13 L36 62 H-36 Z'));
    ctx.beginPath(); ctx.moveTo(-5, -8); ctx.lineTo(5, -8); ctx.quadraticCurveTo(8, 2, 16, 10); ctx.lineTo(-16, 10); ctx.quadraticCurveTo(-8, 2, -5, -8); ctx.closePath(); const g = ctx.createLinearGradient(-14, 0, 14, 0); g.addColorStop(0, '#8cc4b4'); g.addColorStop(0.4, '#437a6e'); g.addColorStop(1, '#1f4a43'); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#0f2a26'; ctx.lineWidth = 1.5; ctx.stroke(); dot(ctx, 0, 10, 16, 4.6, '#0f2a26'); dot(ctx, 0, 10.4, 14.4, 3.6, '#ffd766'); dot(ctx, 0, 10.6, 7, 2, '#fffbe0'); ctx.restore(); }
  return pen;
}
/** The yellow line on the floor in front of it, worn where people stand. */
export function marking(w: number, d: number) {
  const pen = new Pen([w, d], 2, 0), r = rng(17), t = 0.07;
  for (const at of [[0, 0, 0, t, d, 0], [w - t, 0, 0, w, d, 0], [0, d - t, 0, w, d, 0]] as Space[]) pen.top(at, 0, (c, W, H) => { c.fillStyle = '#e0a526'; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < W * H / 34; i++) { c.globalAlpha = r() * 0.8; c.fillRect(r() * W, r() * H, 1 + r() * 8, 1 + r() * 2); } });
  return pen;
}

// ---------- the rest of the Workshop ----------

/** The maker's plate: brass, a screw at each end, its middle at (x, y). On whatever was hammered together without a mistake. `dull`: not this time. */
export function makersPlate(ctx: Ctx, x: number, y: number, w: number, dull = false) {
  const h = w * 0.5, s = w / 60; ctx.save(); ctx.translate(x - w / 2, y - h / 2); if (!dull) {
    ctx.save(); ctx.shadowBlur = 5 * s; ctx.shadowColor = '#ffbe39';
    ctx.fillStyle = '#f9c350'; rounded(ctx, 0, 0, w, h, 4 * s); ctx.fill(); ctx.restore();
  }
  ctx.fillStyle = 'rgba(30,14,2,.75)'; rounded(ctx, 0.8 * s, 1.8 * s, w, h, 4 * s); ctx.fill();
  const g = ctx.createLinearGradient(0, 0, w, h); for (const [at, c] of (dull ? [[0, '#6c6a5e'], [1, '#4b4a42']] : [[0, '#fff0b4'], [0.3, '#e2b04a'], [0.52, '#ffe79a'], [0.75, '#c68f2e'], [1, '#8f6118']]) as [number, string][]) g.addColorStop(at, c); ctx.fillStyle = g; rounded(ctx, 0, 0, w, h, 4 * s); ctx.fill(); ctx.strokeStyle = dull ? '#2c2b26' : '#5a380a'; ctx.lineWidth = 1.6 * s; ctx.stroke();
  if (!dull) {
    ctx.strokeStyle = '#fff7bf'; ctx.lineWidth = 2 * s;
    rounded(ctx, 2 * s, 2 * s, w - 4 * s, h - 4 * s, 3 * s); ctx.stroke();
    trefoil(ctx, w / 2, h * 0.48, 10 * s, '#fff6c6');
  }
  const ink = dull ? '#35342e' : '#3b2007'; trefoil(ctx, w / 2, h * 0.42, 10 * s, ink); ctx.fillStyle = ink; ctx.fillRect(w * 0.24, h * 0.78, w * 0.52, 2 * s); for (const u of [0.11, 0.89]) { dot(ctx, w * u, h / 2, 3 * s, 3 * s, ink); dot(ctx, w * u - 0.5 * s, h / 2 - 0.5 * s, 2 * s, 2 * s, dull ? '#8a887a' : '#fff3c4'); } ctx.restore();
}

/** The shelves: how much floor, and how high. */
export const SHELVES = { w: 3, d: 0.55, h: 116 } as const;
const BAYS = [[0, 1], [1, 1], [0, 0], [1, 0]] as const, FLOORS = [8, 62] as const;
/** Four bays, one for each material. `bays`: its name, how many there are, and a picture of it. More of it lies there the more there is, up to five heaps. */
export function shelves(bays: readonly { name: string; n: number; pic: CanvasImageSource }[]) {
  const { w: W, d: D, h: H } = SHELVES, pen = new Pen([W, D], H + 30, 0), { ctx } = pen; pen.shadow([0.04, 0.04, 0, W, D + 0.03, 0], 0.55);
  for (const u of [0, W / 2 - 0.04, W - 0.08]) pen.box([u, 0, 0, u + 0.08, 0.07, H], IRON);
  const back: Space = [0.04, 0, 4, W - 0.04, 0.03, H - 6];
  pen.box(back, ['#3c2c1c', '#4a3724', '#2f2216']);
  pen.side(back, 'front', (c, w, h) => {
    planks(c, w, h, h / 7, 341, ['#795033', '#56321d', '#241c18']);
    for (const start of [0, h / 2]) {
      c.fillStyle = down(c, start, start + h / 2, '#110d0af2', '#16121288', '#fdb85528');
      c.fillRect(0, start, w, h / 2);
    }
    for (const x of [0, w / 2]) path(c, `M${x + 2} ${h - 4} l${w / 2 - 5} ${8 - h}`, ['#170e08', '#524d40', '#796952'], 4);
  });
  FLOORS.forEach((z, row) => {
    const board: Space = [0, 0, z - 5, W, D, z]; pen.box(board, WOOD, 'rgba(40,16,4,.8)'); pen.top(board, z, (c, w, h) => planks(c, w, h, h / 3, 21 + row));
    BAYS.forEach(([col, at], i) => {
      if (at !== row) return; const { n, pic } = bays[i], heaps = n < 1 ? 0 : n < 2 ? 1 : n < 4 ? 2 : n < 7 ? 3 : n < 12 ? 4 : 5, u0 = col * (W / 2);
      for (const [u, v] of ([[0.76, 0.34], [0.4, 0.34], [1.14, 0.34], [0.56, 0.16], [0.97, 0.16]] as const).slice(0, heaps).sort((a, b) => a[1] - b[1] || a[0] - b[0])) { const [x, y] = pen.P(u0 + u, v, z), s = 47; dot(ctx, x, y - 1, 21, 8, '#100d09aa'); ctx.drawImage(pic, x - s / 2, y - s * 0.78 * 0.78, s, s * 0.78); }
    });
    pen.side(board, 'front', (c, w, h) => { planks(c, w, h, h, 31 + row);
      c.fillStyle = '#ffe0a4'; c.fillRect(0, 0, w, 1.2);
      c.fillStyle = '#422612'; c.fillRect(0, h - 1.6, w, 1.6); });
  });
  for (const u of [0, W / 2 - 0.04, W - 0.08]) { const post: Space = [u, D - 0.07, 0, u + 0.08, D, H]; pen.box(post, IRON); pen.side(post, 'front', (c, w, h) => { c.fillStyle = '#86a4a3'; c.fillRect(0, 0, 1.4, h);
      for (const y of [6, h / 2, h - 6]) {
        c.fillStyle = '#182528'; c.fillRect(0, y - 4, w, 8);
        rivet(c, w / 2, y, 2, '#ddba73');
      } }); }
  pen.box([0, 0, H - 5, W, D, H], TEAL); pen.top([0, 0, 0, W, D, 0], H, (c, w, h) => { c.fillStyle = down(c, 0, h, '#1f423d', '#467a6e', '#74a595'); c.fillRect(0, 0, w, h);
    for (let x = 6; x < w - 5; x += 12) {
      c.fillStyle = '#204842'; c.fillRect(x, 4, 3.4, h - 8);
      c.fillStyle = '#91bfb0'; c.fillRect(x + 3, 4, 1, h - 8);
    } });
  for (const z of [H, FLOORS[1]]) {
    pen.side([0, 0, z - 7, W, D, z], 'front', (c, w, h) => {
      c.fillStyle = down(c, 0, h, '#92b8aa', '#2d5b52', '#142623'); c.fillRect(0, 0, w, h);
      for (const u of [w * 0.25, w * 0.75]) {
        c.shadowBlur = 8; c.shadowColor = '#ffc451'; c.fillStyle = '#ffdf92';
        c.fillRect(u - w * 0.15, h - 2.4, w * 0.3, 2);
      }
    });
  }
  // What belongs there, and how many of it there are.
  BAYS.forEach(([col, row], i) => { const u = col * (W / 2) + 0.25; pen.side([u, D - 0.02, FLOORS[row] - 13, u + 1.02, D, FLOORS[row] + 1], 'front', (c, w, h) => { c.fillStyle = '#2a1c0e'; c.fillRect(0, 0, w, h); c.fillStyle = '#f1e2c2'; c.fillRect(1, 1, w - 2, h - 2); text(c, `${bays[i].name.toUpperCase()}  ${bays[i].n}`, w / 2, h / 2 + 0.8, 8, '#4a2410'); }); });
  return pen;
}

/** The board with the recipes, on the left wall. `all`: each in its place, its picture and its name once he has it. */
export const RECIPE_BOARD = { w: 2.5, z: 48, h: 104 } as const;
export function recipeBoard(all: readonly ({ name: string; pic: CanvasImageSource } | undefined)[]) {
  const { w: W, z, h: H } = RECIPE_BOARD, pen = new Pen([W, 0], z + H + 2, 1);
  pen.side([0, 0, z, W, 0, z + H], 'front', (c, w, h) => {
    c.fillStyle = '#1c130a'; c.fillRect(0, 0, w, h); c.fillStyle = down(c, 0, h, '#c48a48', '#8a5a28'); c.fillRect(1.5, 1.5, w - 3, h - 3); c.fillStyle = '#3a2412'; c.fillRect(6, 6, w - 12, h - 12); c.fillStyle = down(c, 7, h - 7, '#b98a52', '#a5743f'); c.fillRect(7, 7, w - 14, h - 14);
    for (const x of [0, w]) for (const y of [0, h]) {
      c.save(); c.translate(x, y); c.scale(x ? -1 : 1, y ? -1 : 1);
      c.fillStyle = down(c, 0, 15, '#ffdf8c', '#b27a31', '#614218');
      c.fill(new Path2D('M0 0 H18 V6 H6 V18 H0 Z'));
      rivet(c, 3, 3, 1.6, '#fff3ca'); c.restore();
    }
    const r = rng(77); for (let i = 0; i < 420; i++) { c.fillStyle = r() < 0.6 ? `rgba(70,36,10,${r() * 0.3})` : `rgba(255,226,170,${r() * 0.24})`; c.fillRect(8 + r() * (w - 17), 8 + r() * (h - 17), 1 + r() * 1.6, 1 + r()); }
    c.fillStyle = down(c, 6, 16, '#30170588', '#30170500'); c.fillRect(6, 6, w - 12, 10);
    const cw = (w - 20) / 3, ch = (h - 18) / 2; all.forEach((it, i) => {
      const x = 10 + (i % 3) * cw + 3, y = 9 + Math.floor(i / 3) * ch + 2.4, sw = cw - 6, sh = ch - 5; c.save(); c.translate(x + sw / 2, y + sh / 2);
      if (!it) {
        c.fillStyle = '#40261155'; c.fillRect(-sw / 2 + 2, -sh / 2 + 2, sw - 4, sh - 4);
        c.strokeStyle = 'rgba(66,34,10,.62)'; c.lineWidth = 1.2; c.setLineDash([4, 3]); c.strokeRect(-sw / 2 + 2, -sh / 2 + 2, sw - 4, sh - 4); text(c, '?', 0, 1, 16, '#ffe1a4'); c.restore(); return; }
      c.rotate([-0.035, 0.02, 0.045, 0.03, -0.045, -0.015][i]); c.fillStyle = 'rgba(24,10,2,.45)'; c.fillRect(-sw / 2 + 1.4, -sh / 2 + 2, sw, sh); c.fillStyle = down(c, -sh / 2, sh / 2, '#fbf1d8', '#ecd9b0'); c.fillRect(-sw / 2, -sh / 2, sw, sh); c.strokeStyle = 'rgba(66,110,140,.28)'; c.lineWidth = 0.6; for (let k = -sw / 2 + 5; k < sw / 2; k += 6) { c.beginPath(); c.moveTo(k, -sh / 2); c.lineTo(k, sh / 2); c.stroke(); }
      const s = sh - 9; c.drawImage(it.pic, -s / 2, -sh / 2 + 1, s, s); text(c, it.name, 0, sh / 2 - 4, 5.2, '#5a2a10'); dot(c, 0, -sh / 2 + 1.6, 2.4, 2.4, '#5f140c'); dot(c, -0.5, -sh / 2 + 1, 1.6, 1.6, '#e8583c'); c.restore();
    });
    for (const [x, y] of [[3.6, 3.6], [w - 3.6, 3.6], [3.6, h - 3.6], [w - 3.6, h - 3.6]]) rivet(c, x, y, 1.4, '#e8c06a');
  }); return pen;
}

/** An anvil on a stump. */
export const ANVIL = { w: 0.7, d: 0.6 } as const;
export function anvil() {
  const { w: W, d: D } = ANVIL, pen = new Pen([W, D], 62, 0), { ctx } = pen, [x, y] = pen.P(W / 2, D / 2); pen.shadow([0.06, 0.06, 0, W - 0.04, D - 0.02, 0], 0.6);
  ctx.save(); ctx.translate(x, y);
  const shape = (d: string, fill: string | CanvasGradient, edge = '', width = 1) => {
    const p = new Path2D(d);
    ctx.fillStyle = fill; ctx.fill(p);
    if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = width; ctx.stroke(p); }
  };
  const sweep = (left: number, right: number, ...colors: string[]) => {
    const g = ctx.createLinearGradient(left, 0, right, 0);
    colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col));
    return g;
  };
  ctx.lineJoin = 'round';
  // A split hardwood round. Both iron hoops follow the curve of the end grain.
  dot(ctx, 0, 1, 29, 14, '#140d0abe');
  const stump = 'M-26 -27 Q-25 -12 -28 0 C-24 17 22 19 28 0 L25 -27 Z';
  shape(stump, sweep(-27, 27, '#45200f', '#c07735', '#965127', '#663018', '#2a1710'), '#28150b', 1.6);
  ctx.save(); ctx.clip(new Path2D(stump));
  const grain = rng(92);
  for (let i = 0; i < 47; i++) {
    const u = grain() * 54 - 27, v = grain() * 22 - 32;
    ctx.fillStyle = i % 3 ? '#220c0788' : '#ffc56577';
    ctx.beginPath(); ctx.moveTo(u, v); ctx.lineTo(u + grain() * 2, v + 4);
    ctx.lineTo(u * 1.1, v + 14 + grain() * 33); ctx.fill();
  }
  for (const offset of [0, 19]) {
    ctx.save(); ctx.translate(0, offset);
    shape('M-28 -25 C-21 -9 21 -9 28 -25 V-19 C21 -3 -21 -3 -28 -19 Z',
      sweep(-27, 27, '#1a1717', '#9a9183', '#44484a', '#15191b', '#464341'), '#1d1311', 1.2);
    shape('M-28 -25 C-21 -9 21 -9 28 -25 C21 -7 -21 -7 -28 -25', '#e5c994');
    for (const u of [-20, -5, 13, 24]) rivet(ctx, u, -10.1 - u * u / 85, 1.55, '#ddaf70');
    ctx.restore();
  }
  ctx.restore();
  dot(ctx, 0, -27, 26.6, 13.5, '#371b0f');
  dot(ctx, 0, -27.6, 25, 12.2, sweep(-25, 25, '#eab56a', '#c58442', '#845027'));
  for (const r of [9, 13, 17, 21, 23]) {
    ctx.beginPath(); ctx.ellipse(-1, -27, r, r * 0.46, 0, 0, 7);
    ctx.strokeStyle = '#73330e99'; ctx.lineWidth = 0.9; ctx.stroke();
  }
  shape('M-22 -22 L-12 -25 L-15 -22 L-6 -23 L-16 -21 L-15 -23 Z', '#4f2413');
  // The base is clamped to the stump. A deep shadow separates the waist from the horn.
  dot(ctx, 2, -27, 22, 9, '#211308ba');
  const iron = '#121923';
  shape('M-20 -29 L-8 -36 L18 -32 L21 -26 L9 -19 L-20 -25 Z', '#1b2126', '#110f0e', 1.4);
  shape('M-20 -29 L-8 -36 L18 -32 L8 -25 Z', '#78858c', '#b9ac89');
  shape('M8 -25 L18 -32 L21 -26 L9 -19 Z', '#323e49', iron);
  shape('M-19 -29 Q-7 -33 -11 -42 L-17 -48 L17 -47 Q6 -38 17 -31 L7 -24 Z',
    down(ctx, -46, -25, '#151920', '#35414b', '#8b979c', '#35444b'), iron, 1.4);
  shape('M7 -24 Q1 -35 5 -43 L22 -49 Q10 -39 17 -31 Z', '#18222b');
  shape('M-14 -30 Q-7 -34 -10 -41 Q-6 -35 -9 -31 L5 -26 Z', '#f3d2a688');
  for (const u of [-15, 12]) {
    const v = u < 0 ? -26 : -24;
    dot(ctx, u, v + 1, 3.6, 2.4, '#13191c');
    rivet(ctx, u, v, 2.35, '#f3ca88');
  }
  // Forged horn, stepped shoulder and the square hole in the heel.
  shape('M-36 -56 Q-25 -51 -15 -55 L-9 -48 L-13 -42 Q-28 -45 -36 -56',
    down(ctx, -56, -42, '#f4e4bc', '#8595a0', '#29323b', '#141920'), iron, 1.3);
  shape('M-36 -56 Q-23 -55 -11 -59 L-15 -53 Q-24 -51 -36 -56', '#dae7e6', '#39434b');
  shape('M-15 -54 L19 -47 L19 -39 L9 -39 Q-2 -40 -15 -45 Z',
    sweep(-15, 19, '#4f5e69', '#889394', '#435363', '#222e39'), iron, 1.5);
  shape('M19 -47 L31 -55 L30 -47 L19 -39 Z', '#24323f', iron, 1.4);
  shape('M-15 -54 L-15 -57 L18 -50 L31 -58 L31 -55 L19 -46 Z', '#818f95', iron);
  shape('M-15 -57 L-4 -64 L31 -58 L18 -50 Z',
    sweep(-15, 31, '#93acb9', '#fef5d8', '#b5c8cf', '#78909e', '#e1e3da'), '#1a242b', 1.3);
  shape('M-14 -57 L18 -51 L30 -58 L18 -49 Z', '#fff6da');
  shape('M15 -56 L20 -59 L25 -58 L20 -55 Z', '#121d25', '#fff1c5', 0.65);
  shape('M-7 -58 L0 -62 L-4 -58 M-2 -56 L7 -61 L1 -56 M8 -54 L13 -57 L10 -54', '#ffffff99');
  for (let i = 0; i < 22; i++) dot(ctx, grain() * 29 - 13, -51 + grain() * 6 + i % 3, 0.65, 0.48, '#19283288');
  ctx.restore();
  return pen;
}
/** A barrel with what may come in handy. */
export const BARREL = { w: 0.6, d: 0.6 } as const;
/** All of it; or in layers, so that something can come out of it: the `drum` with nothing in it, the `rods`, and what of the drum is in `front` of them. */
export function barrel(part?: 'drum' | 'rods' | 'front') {
  const { w: W, d: D } = BARREL, pen = new Pen([W, D], 104, 0), { ctx } = pen, [x, y] = pen.P(W / 2, D / 2); if (part !== 'front' && part !== 'rods') pen.shadow([0.04, 0.04, 0, W, D, 0], 0.55);
  const body = ctx.createLinearGradient(x - 24, 0, x + 24, 0); for (const [at, c] of [[0, '#7c180c'], [0.3, '#d9523c'], [0.6, '#a82c1a'], [1, '#4f0e07']] as const) body.addColorStop(at, c); const at = (z: number) => y - z;
  if (part !== 'rods') {
  ctx.beginPath(); ctx.ellipse(x, at(0), 24, 12, 0, 0, Math.PI); ctx.lineTo(x - 24, at(50)); ctx.ellipse(x, at(50), 24, 12, 0, Math.PI, 0, true); ctx.closePath(); ctx.fillStyle = body; ctx.fill(); ctx.strokeStyle = '#2c0804'; ctx.lineWidth = 1.3; ctx.stroke();
  ctx.save(); ctx.clip();
  const wear = rng(319);
  for (let i = 0; i < 38; i++) {
    ctx.fillStyle = i % 3 ? '#3b150b88' : '#ffcb9888';
    ctx.fillRect(x - 23 + wear() * 46, at(i % 2 ? 4 : 38) + wear() * 7, 1 + wear() * 3, 1.2);
  }
  ctx.restore();
  for (const z of [2, 17, 34, 49]) { ctx.strokeStyle = 'rgba(40,6,2,.7)'; ctx.lineWidth = 4.4; ctx.beginPath(); ctx.ellipse(x, at(z), 24, 12, 0, 0, Math.PI); ctx.stroke(); ctx.strokeStyle = '#f49c6b'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.ellipse(x, at(z) - 1.6, 24, 12, 0, 0.1, Math.PI); ctx.stroke(); }
  trefoil(ctx, x, at(13), 9, '#ffda52'); dot(ctx, x, at(50), 24, 12, down(ctx, at(50) - 12, at(50) + 12, '#ffe0a7', '#914021', '#f5a876'));
  dot(ctx, x, at(50), 21.6, 10.4, down(ctx, at(50) - 10, at(50) + 10, '#641509', '#110504', '#240906'));
  }
  if (part === 'front') { ctx.globalCompositeOperation = 'destination-out'; ctx.fillRect(0, 0, 1e3, at(50)); dot(ctx, x, at(50), 21.6, 10.4, '#000'); ctx.globalCompositeOperation = 'source-over'; }
  if (part === 'drum' || part === 'front') return pen;
  ctx.save(); ctx.beginPath(); ctx.rect(x - 40, at(110), 80, 60); ctx.ellipse(x, at(50), 21.6, 10.4, 0, 0, 7); ctx.clip(); path(ctx, `M${x - 9} ${at(40)} L${x - 17} ${at(92)}`, ['#3c1f08', '#c98a42', '#eab368'], 7); path(ctx, `M${x + 3} ${at(40)} L${x + 5} ${at(100)}`, STEEL, 3.4); path(ctx, `M${x + 11} ${at(40)} L${x + 22} ${at(84)}`, ['#55210c', '#c0622f', '#ffc192'], 4); path(ctx, `M${x - 2} ${at(38)} L${x - 5} ${at(78)} q-1 -9 7 -9 q7 1 5 9`, STEEL, 2.6); path(ctx, `M${x + 7} ${at(38)} L${x + 13} ${at(70)}`, ['#12302b', '#3c7268', '#8cc4b4'], 6); ctx.restore(); return pen;
}

// ---------- the bathtub ----------

export type Bed = 'empty' | 'planted' | 'ready';
const RIM = 41, LOW = 9;
/** Where each mound is, and how large what comes out of it: in the tub's own tiles. */
const MOUNDS = [[0.5, 0.25, 0.8], [0.42, 0.52, 1], [0.84, 0.34, 1.1], [0.8, 0.56, 0.7], [1.14, 0.24, 0.75], [1.22, 0.5, 1], [1.56, 0.3, 1.25], [1.62, 0.52, 0.7]] as const;
export function bathtub(bed: Bed) {
  const W = 2, D = 0.75, pen = new Pen([W, D], 96, 0), { ctx } = pen, N = 64;
  /** Round at its ends, pulled in by `k` tiles, at height z. */
  const ring = (k: number, z: number) => Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2, r = D / 2 - k, c = Math.cos(a), s = Math.sin(a), e = (n: number) => Math.sign(n) * Math.abs(n) ** 0.72; return pen.P((c > 0 ? W - D / 2 : D / 2) + e(c) * r, D / 2 + e(s) * r, z); });
  const fill = (pts: readonly (readonly number[])[], col: string | CanvasGradient, edge?: string, w = 1.4) => { ctx.beginPath(); for (const p of pts) ctx.lineTo(p[0], p[1]); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = w; ctx.stroke(); } };
  pen.shadow([0.1, 0.1, 0, W - 0.06, D, 0], 0.55);
  const feet = [[0.3, 0.14], [W - 0.34, 0.14], [0.3, D - 0.1], [W - 0.34, D - 0.1]] as const, foot = ([u, v]: readonly [number, number]) => { const [x, y] = pen.P(u, v, 0); path(ctx, `M${x} ${y - 16} Q${x - 5} ${y - 7} ${x} ${y - 2}`, BRASS, 5.4); dot(ctx, x, y - 0.6, 5.6, 3.2, '#4a3010'); dot(ctx, x, y - 1.6, 4.6, 2.5, '#d8a64c'); }; foot(feet[0]); foot(feet[1]);
  // The body, from its rim down to its narrower floor: painted in bands, so it's round.
  const x0 = pen.P(0, D)[0], x1 = pen.P(W, 0)[0], skin = ctx.createLinearGradient(x0, 0, x1, 0); for (const [at, col] of [[0, '#1f4f48'], [0.16, '#5f9a8c'], [0.42, '#3f7d71'], [0.62, '#33695f'], [1, '#173f39']] as const) skin.addColorStop(at, col);
  // What is painted on it stays on it: it's made on a sheet of its own first.
  const own = new Pen([W, D], 96, 0), on = own.ctx, r = rng(12), rim = ring(0, RIM);
  const coat = (pts: readonly (readonly number[])[], col: string | CanvasGradient, edge?: string) => { on.beginPath(); for (const p of pts) on.lineTo(p[0], p[1]); on.closePath(); on.fillStyle = col; on.fill(); if (edge) { on.strokeStyle = edge; on.lineWidth = 2; on.stroke(); } };
  for (let i = 0; i <= 18; i++) { const t = i / 18, z = LOW + (RIM - 3 - LOW) * t; coat(ring(0.13 * (1 - t) ** 2.4 + 0.03, z), i ? skin : '#10302b', i ? undefined : 'rgba(8,24,20,.9)'); }
  on.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 46; i++) { const u = 0.1 + r() * 1.8, [x, y] = pen.P(u, D - 0.04, 9 + r() * 24); dot(on, x, y, 0.8 + r() * 2.6, 0.7 + r() * 1.2, r() < 0.6 ? `rgba(168,96,44,${0.3 + r() * 0.5})` : 'rgba(190,230,214,.25)'); }
  own.side([0, 0, 0, W, D - 0.03, RIM], 'front', (c) => { c.save(); c.fillStyle = down(c, 0, 32, '#0c231fc9', '#58999411', '#1b252766'); c.fillRect(0, 0, FT * W, 32);
    c.fillStyle = '#163c35'; rounded(c, FT * 0.98 - 16, 6, 32, 22, 4); c.fill();
    c.strokeStyle = '#dca754'; c.lineWidth = 1.6; c.stroke();
    for (const s of [-1, 1]) rivet(c, FT * 0.98 + s * 12, 17, 1.4, '#e9ca87');
    trefoil(c, FT * 0.98, 17, 8.4, '#ffcf4a'); c.restore(); }); ctx.drawImage(own.c, 0, 0);
  for (const f of [feet[2], feet[3]]) foot(f);
  // The enamel rim, worn through in places, and the soil in it.
  const cream = ctx.createLinearGradient(x0, 0, x1, 0); cream.addColorStop(0, '#fff8e4'); cream.addColorStop(0.5, '#efe2c4'); cream.addColorStop(1, '#c9b48a'); fill(ring(0, RIM - 4), '#8d7a54', 'rgba(30,18,8,.85)', 1.6); fill(rim, cream, 'rgba(70,48,22,.75)', 1.2);
  const inner = ring(0.075, RIM), earth = ring(0.1, RIM - 5); fill(inner, '#7b694a', 'rgba(40,24,10,.9)', 1.3); ctx.save(); ctx.beginPath(); for (const p of inner) ctx.lineTo(...p); ctx.closePath(); ctx.clip(); fill(earth, '#3a2312'); for (let i = 0; i < 300; i++) { const [x, y] = pen.P(0.08 + r() * 1.84, 0.08 + r() * 0.6, RIM - 5); dot(ctx, x, y, 1 + r() * 2.4, 0.8 + r() * 1.5, ['#2a170a', '#4b2e18', '#5f3d22', '#36200f'][Math.floor(r() * 4)]); } ctx.restore();
  for (let i = 0; i < 20; i++) { const p = rim[Math.floor(r() * N)], q = inner[rim.indexOf(p)], k = 0.2 + r() * 0.6; dot(ctx, p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, 1 + r() * 2.2, 0.7 + r() * 1.1, `rgba(150,80,34,${0.45 + r() * 0.4})`); }
  // A spoon for a sign, with a mushroom stamped in it.
  { const [x, y] = pen.P(0.18, 0.36, RIM - 5); path(ctx, `M${x} ${y} L${x - 5} ${y - 18}`, STEEL, 2.4); ctx.save(); ctx.translate(x - 8, y - 28); ctx.rotate(-0.24); dot(ctx, 0, 0, 8.4, 11.6, '#2b3132'); dot(ctx, 0, 0, 7.2, 10.4, '#aab4b3'); dot(ctx, -1.4, -2, 4.6, 7, '#d2dbd9'); ctx.fillStyle = '#4a5353'; ctx.beginPath(); ctx.arc(0, 0, 4.4, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.fillRect(-1.3, 0, 2.6, 4.6); ctx.restore(); }
  if (bed !== 'empty') for (const [u, v, k] of [...MOUNDS].sort((a, b) => a[0] + a[1] - b[0] - b[1])) { const [x, y] = pen.P(u, v, RIM - 5); if (bed === 'ready') {
      dot(ctx, x + 2, y, 12 * k, 5 * k, '#17090099');
      shroom(ctx, x, y, k);
    } else {
    dot(ctx, x, y + 1, 11, 6, '#1d0f05'); dot(ctx, x, y - 1, 10, 5.6, '#54331b'); dot(ctx, x - 1.6, y - 2.4, 6.6, 3, '#6d4526'); ctx.strokeStyle = 'rgba(246,244,232,.95)'; ctx.lineWidth = 1; for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283 + u; ctx.beginPath(); ctx.moveTo(x, y - 3); ctx.quadraticCurveTo(x + Math.cos(a + 0.4) * 4, y - 3 + Math.sin(a + 0.4) * 2, x + Math.cos(a) * 8, y - 2 + Math.sin(a) * 4); ctx.stroke(); }
  } }
  // Its tap is a valve by now.
  { const [x, y] = pen.P(1.66, D, 29); path(ctx, `M${x - 7} ${y - 1} L${x + 2} ${y + 3}`, BRASS, 5); ctx.lineWidth = 3.6; ctx.strokeStyle = '#4f0e07'; ctx.beginPath(); ctx.ellipse(x + 4, y + 4, 6.6, 8, 0.2, 0, 7); ctx.stroke(); ctx.lineWidth = 2.2; ctx.strokeStyle = '#d8402a'; ctx.stroke(); for (let i = 0; i < 3; i++) { const a = i * 1.047; ctx.beginPath(); ctx.moveTo(x + 4 - Math.cos(a) * 6, y + 4 - Math.sin(a) * 7); ctx.lineTo(x + 4 + Math.cos(a) * 6, y + 4 + Math.sin(a) * 7); ctx.lineWidth = 1.4; ctx.stroke(); } dot(ctx, x + 4, y + 4, 2, 2.2, '#ffe39a'); }
  return pen;
}
/** Ready: red, with spots, and bright underneath. */
function shroom(ctx: Ctx, x: number, y: number, k: number) {
  const g = ctx.createRadialGradient(x, y - 14 * k, 1, x, y - 14 * k, 24 * k); g.addColorStop(0, 'rgba(255,204,65,.87)'); g.addColorStop(1, 'rgba(255,200,40,0)'); dot(ctx, x, y - 14 * k, 24 * k, 24 * k, g);
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.beginPath(); ctx.moveTo(-4.6, 1); ctx.quadraticCurveTo(-3, -8, -3, -17); ctx.lineTo(3, -17); ctx.quadraticCurveTo(3, -8, 4.6, 1); ctx.closePath(); ctx.fillStyle = down(ctx, -17, 1, '#fffbc8', '#ffe262', '#e8b43a'); ctx.fill(); ctx.strokeStyle = 'rgba(122,66,8,.8)'; ctx.lineWidth = 1; ctx.stroke();
  dot(ctx, 0, -16, 13, 4.6, '#7a420a'); dot(ctx, 0, -16.6, 12, 3.9, '#fff1ab');
  ctx.strokeStyle = '#cf7024'; ctx.lineWidth = 0.9;
  for (let i = -4; i <= 4; i++) {
    ctx.beginPath(); ctx.moveTo(i, -18); ctx.lineTo(i * 2.5, -13 - i * i * 0.13); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(-14, -16); ctx.bezierCurveTo(-14, -31, 14, -31, 14, -16); ctx.quadraticCurveTo(0, -20.6, -14, -16); ctx.closePath(); const c = ctx.createRadialGradient(-4, -26, 1, 0, -20, 17); c.addColorStop(0, '#ff9a72'); c.addColorStop(0.45, '#e04428'); c.addColorStop(1, '#8f1a0e'); ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = '#561008'; ctx.lineWidth = 1.2; ctx.stroke();
  for (const [a, b, r] of [[-6, -22, 1.9], [0, -25, 1.6], [6, -22.4, 2.1], [-1, -20.6, 1.3], [10, -18.6, 1.3], [-10.6, -18.4, 1.2]]) dot(ctx, a, b, r, r * 0.8, '#fbe6c0'); ctx.restore();
}
/** The lamp over it: an enamel shade on its cord, lit. `y`: how far down the picture the bulb is. */
export const SHADE = { w: 84, h: 150, y: 128 } as const;
export function shade(ctx: Ctx) {
  const m = SHADE.w / 2, y = SHADE.y; const cord = ctx.createLinearGradient(0, 0, 0, 70); cord.addColorStop(0, 'rgba(26,20,14,0)'); cord.addColorStop(1, 'rgba(26,20,14,1)'); ctx.fillStyle = cord; ctx.fillRect(m - 1.2, 0, 2.4, y - 30);
  ctx.fillStyle = '#1c3a35'; ctx.fillRect(m - 7, y - 36, 14, 12); ctx.fillStyle = '#4f8377'; ctx.fillRect(m - 6, y - 35, 7, 10); const body = new Path2D(`M${m - 8} ${y - 26} L${m + 8} ${y - 26} Q${m + 34} ${y - 22} ${m + 37} ${y - 2} L${m - 37} ${y - 2} Q${m - 34} ${y - 22} ${m - 8} ${y - 26} Z`), g = ctx.createLinearGradient(m - 36, 0, m + 36, 0); for (const [at, c] of [[0, '#b87a12'], [0.3, '#ffd65a'], [0.6, '#eab02c'], [1, '#94600c']] as const) g.addColorStop(at, c); ctx.fillStyle = g; ctx.fill(body); ctx.strokeStyle = '#3f2806'; ctx.lineWidth = 1.5; ctx.stroke(body);
  ctx.save(); ctx.clip(body);
  ctx.fillStyle = '#fff4ae85'; ctx.fill(new Path2D('M12 122 Q21 102 36 102 Q25 107 21 122 Z'));
  ctx.strokeStyle = '#93451c'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(m, y - 14, 34, 7, 0, 0, Math.PI); ctx.stroke();
  for (let u = -16; u <= 16; u += 4) {
    ctx.fillStyle = '#763f11'; ctx.fillRect(m + u, y - 22, 2, 5);
  }
  ctx.restore();
  for (const v of [y - 37, y - 33, y - 29]) {
    ctx.fillStyle = '#ba843b'; ctx.fillRect(m - 8, v, 16, 2.6);
    ctx.fillStyle = '#ffe4a0'; ctx.fillRect(m - 6, v, 7, 1);
  }
  dot(ctx, m, y - 2, 37, 7.4, '#3f2806'); dot(ctx, m, y - 1.8, 34.6, 6, '#fff0b0'); dot(ctx, m, y + 1, 11, 9, '#fffbe4'); ctx.strokeStyle = 'rgba(70,52,20,.9)'; ctx.lineWidth = 1.3; for (const k of [0.35, 1]) { ctx.beginPath(); ctx.ellipse(m, y + 1, 14 * k, 12, 0, 0, Math.PI); ctx.stroke(); }
}
