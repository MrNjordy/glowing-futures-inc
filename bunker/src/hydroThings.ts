import { fineCanvas } from './fine';
import { C, text } from './decor';
import { type Pt, box, canvas, onFront, poly, rng, standing } from './draw';
import { HH, HW } from './iso';

// What Hydroponics is furnished with, all drawn in code: the film of a cornfield and what shows
// it, the seedlings who watch it, the straw bale, the potting bench and its briefcase, the
// mushrooms, the tomato on its way out, and the bear. Positions and behaviour are in src/hydro.ts.
// The leaves and tomatoes at the top are the big plant's too.

type Ctx = CanvasRenderingContext2D;
type Proj = (u: number, v: number, z?: number) => Pt;
const BRASS: [string, string, string] = ['#e8c878', '#b8842e', '#8a6420'], WOOD: [string, string, string] = ['#a9794a', '#8a5e36', '#6a4526'];

function line(ctx: Ctx, pts: Pt[], col: string, width = 1) {
  ctx.strokeStyle = col; ctx.lineWidth = width; ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath(); for (const p of pts) ctx.lineTo(...p); ctx.stroke();
}
const dot = (ctx: Ctx, x: number, y: number, rx: number, ry: number, col: string | CanvasGradient, turn = 0) => { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2); ctx.fill(); };
function shade(ctx: Ctx, P: Proj, w: number, h: number) {
  ctx.save(); ctx.shadowBlur = 6; ctx.shadowColor = 'rgba(0,20,10,.6)';
  poly(ctx, [P(0, 0), P(w + 0.05, 0), P(w + 0.05, h + 0.05), P(0, h + 0.05)], 'rgba(0,20,10,.35)'); ctx.restore();
}

// Fit the stamp to its plate before the isometric projection narrows the face.
function stamp(ctx: Ctx, words: string, x: number, y: number, width: number, size: number, ink: string) {
  ctx.save();
  ctx.font = `${size}px Impact, "Arial Narrow", sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = ink;
  ctx.translate(x, y); ctx.scale(width / ctx.measureText(words).width, 1);
  ctx.fillText(words, 0, 0);
  ctx.restore();
}

// ---------- leaves and tomatoes ----------

export const GREENS = ['#3f8a3e', '#57a84a', '#2f6e38', '#78c058', '#4a9644'];
export function leaf(ctx: Ctx, x: number, y: number, a: number, l: number, w: number, col: string) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(l * 0.4, -w, l, 0); ctx.quadraticCurveTo(l * 0.4, w, 0, 0); ctx.fill();
  ctx.strokeStyle = 'rgba(220,255,180,0.3)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(1, 0); ctx.lineTo(l * 0.85, 0); ctx.stroke(); ctx.restore();
}
export function tomato(ctx: Ctx, x: number, y: number, r: number) {
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r); g.addColorStop(0, '#fff0b0'); g.addColorStop(0.35, '#ff9a4a'); g.addColorStop(0.8, '#ee4a2a'); g.addColorStop(1, '#b02a1a');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, r * 1.08, r * 0.96, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.ellipse(x - r * 0.38, y - r * 0.42, r * 0.24, r * 0.13, -0.6, 0, Math.PI * 2); ctx.fill();
  for (let k = 0; k < 5; k++) leaf(ctx, x, y - r * 0.82, (k / 5) * Math.PI * 2 + 0.3, r * 0.62, r * 0.14, '#4f9a44');
}

// ---------- the film ----------

/** The picture on the wall, flat px (70 a tile), and the screen's border round it. */
export const FILM = { w: 231, h: 132, edge: 7 };
export type Reel = { mode: 'play' | 'stuck' | 'burn' | 'white' | 'leader'; t: number; clock: number };
let field: { sky: HTMLCanvasElement; rows: HTMLCanvasElement[] } | undefined;
/** The sunset, and three rows of corn that sway: drawn once. */
function paintField() {
  const { w, h } = FILM, rand = rng(1957), sky = canvas(w, h), s = sky.ctx;
  const g = s.createLinearGradient(0, 0, 0, h * 0.66); g.addColorStop(0, '#6a4a7a'); g.addColorStop(0.4, '#e07a4a'); g.addColorStop(0.8, '#ffc45a'); g.addColorStop(1, '#fff0a8');
  s.fillStyle = g; s.fillRect(0, 0, w, h);
  const sun = s.createRadialGradient(w * 0.6, h * 0.55, 4, w * 0.6, h * 0.55, 70); sun.addColorStop(0, '#fffbe0'); sun.addColorStop(0.28, '#ffe890'); sun.addColorStop(0.3, 'rgba(255,220,120,.55)'); sun.addColorStop(1, 'rgba(255,190,90,0)');
  s.fillStyle = sun; s.fillRect(0, 0, w, h);
  for (const [x, y, l] of [[20, 20, 60], [96, 32, 80], [168, 14, 50], [40, 48, 44]]) dot(s, x + l / 2, y, l / 2, 2.6, 'rgba(255,220,170,.5)');
  // A barn, a windmill, and a cooling tower nobody has mentioned.
  s.fillStyle = '#6a2e26'; s.fillRect(34, 60, 24, 20); poly(s, [[31, 61], [46, 49], [61, 61]], '#4a1e1c');
  poly(s, [[84, 80], [88, 50], [90, 50], [94, 80]], '#54302c'); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + 0.3; line(s, [[89, 50], [89 + Math.cos(a) * 10, 50 + Math.sin(a) * 10]], '#54302c', 2); }
  s.fillStyle = '#7a5a5a'; s.beginPath(); s.moveTo(190, 80); s.quadraticCurveTo(200, 62, 195, 44); s.lineTo(217, 44); s.quadraticCurveTo(212, 62, 222, 80); s.fill(); dot(s, 206, 36, 13, 6, 'rgba(200,255,140,.6)'); dot(s, 214, 28, 9, 5, 'rgba(200,255,140,.4)');
  s.fillStyle = '#b87a24'; s.fillRect(0, 77, w, h);
  const rows = [0, 1, 2].map((r) => {
    const { c, ctx } = canvas(w + 24, h), base = [94, 114, 142][r], tall = [22, 36, 58][r], step = [6, 10, 17][r], cols = [['#d89a30', '#a86e20'], ['#c88a28', '#7a8a30'], ['#8a7a24', '#4a6a28']][r];
    for (let x = -4; x < w + 28; x += step) {
      const px = x + rand() * 3, up = tall * (0.85 + rand() * 0.3);
      line(ctx, [[px, base], [px, base - up]], cols[1], 1 + r * 0.8);
      for (let k = 0; k < 4; k++) leaf(ctx, px, base - up * (0.2 + k * 0.2), k % 2 ? -0.7 : Math.PI + 0.7, tall * 0.42, 1.2 + r, cols[k % 2]);
      dot(ctx, px + 1 + r, base - up * 0.62, 1.2 + r, 3 + r * 2.2, '#ffd860'); line(ctx, [[px, base - up], [px - 2 - r, base - up - 3 - r * 2]], '#f4c860', 1 + r * 0.4); line(ctx, [[px, base - up], [px + 2 + r, base - up - 3 - r * 2]], '#f4c860', 1 + r * 0.4);
    }
    ctx.fillStyle = cols[1]; ctx.fillRect(0, base - 2, w + 24, h);
    return c;
  });
  return { sky: sky.c, rows };
}

/** The screen as it is now, leant onto the left wall. Its top left corner is at (0, `down`). */
export const FILM_DOWN = Math.ceil((FILM.w + FILM.edge * 2) * HH / 70);
export function paintFilm(ctx: Ctx, reel: Reel) {
  const { w, h, edge } = FILM, { mode, t, clock } = reel;
  field ??= paintField();
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.setTransform(HW / 70, -HH / 70, 0, 1, 0, FILM_DOWN);
  ctx.fillStyle = '#16201c'; ctx.fillRect(0, 0, w + edge * 2, h + edge * 2);
  ctx.fillStyle = '#b8842e'; ctx.fillRect(0, 0, w + edge * 2, 4); ctx.fillStyle = '#f2d48a'; ctx.fillRect(0, 0, w + edge * 2, 1.2); ctx.fillStyle = '#b8842e'; ctx.fillRect(0, h + edge * 2 - 4, w + edge * 2, 4);
  ctx.save(); ctx.translate(edge, edge); ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip();
  const title = mode === 'play' && clock % 34 > 30;
  if (mode === 'leader' || mode === 'white') {
    ctx.fillStyle = mode === 'white' ? '#fff8e0' : '#d8cca8'; ctx.fillRect(0, 0, w, h);
    if (mode === 'leader') {
      const n = 3 - Math.floor(t), a = (t % 1) * Math.PI * 2 - Math.PI / 2;
      ctx.fillStyle = 'rgba(60,50,40,.3)'; ctx.beginPath(); ctx.moveTo(w / 2, h / 2); ctx.arc(w / 2, h / 2, 160, -Math.PI / 2, a); ctx.fill();
      line(ctx, [[0, h / 2], [w, h / 2]], '#3a3028', 1.4); line(ctx, [[w / 2, 0], [w / 2, h]], '#3a3028', 1.4);
      for (const r of [44, 52]) { ctx.strokeStyle = '#3a3028'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(w / 2, h / 2, r, 0, 7); ctx.stroke(); }
      text(ctx, String(Math.max(1, n)), w / 2, h / 2 + 4, 56, '#2a221c');
    }
  } else if (title) {
    ctx.fillStyle = '#1c1812'; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = '#e8d8a8'; ctx.lineWidth = 1.5; ctx.strokeRect(10, 10, w - 20, h - 20);
    text(ctx, 'YOU TOO', w / 2, 48, 24, '#f4e6bc'); text(ctx, 'CAN BE TALL', w / 2, 78, 24, '#f4e6bc'); text(ctx, 'A FILM FOR CROPS', w / 2, 106, 10, '#c8b888');
  } else {
    const jump = mode === 'stuck' ? (Math.floor(clock * 14) % 2 ? 7 : -5) : Math.sin(clock * 21) * 0.5;
    ctx.drawImage(field.sky, 0, jump); const still = mode === 'play' ? clock : 0;
    field.rows.forEach((r, k) => ctx.drawImage(r, -12 + Math.sin(still * 1.3 + k * 1.1) * (1.5 + k * 2), jump));
    if (mode === 'stuck') { ctx.fillStyle = '#16100c'; ctx.fillRect(0, jump > 0 ? jump - 6 : h + jump, w, 6); }
    if (mode === 'burn') { // it goes brown, then there's a hole in it
      const r = 6 + t * t * 62, hole = (k: number, col: string) => { ctx.fillStyle = col; ctx.beginPath(); for (let a = 0; a < 26; a++) { const q = r * k * (0.86 + 0.16 * Math.sin(a * 2.4) + 0.1 * Math.sin(a * 5.1)); ctx.lineTo(w * 0.56 + Math.cos(a / 26 * Math.PI * 2) * q, h * 0.5 + Math.sin(a / 26 * Math.PI * 2) * q); } ctx.closePath(); ctx.fill(); };
      hole(1.5, 'rgba(90,40,10,.45)'); hole(1.24, '#5a2a10'); hole(1.1, '#ff9a30'); hole(1, '#fff8e0');
    }
  }
  // Old film: a scratch and some dust, never in the same place.
  const n = Math.floor(clock * 8), at = (k: number) => ((n * 7919 + k * 104729) % 997) / 997;
  ctx.fillStyle = 'rgba(255,250,230,.35)'; ctx.fillRect(at(1) * w, 0, 1, h); ctx.fillStyle = 'rgba(30,20,10,.5)'; for (let k = 2; k < 6; k++) ctx.fillRect(at(k) * w, at(k + 9) * h, 2, 2);
  ctx.restore();
}

/** Where things are on the projector: the lens (u, z), and its two reels on the front. */
export const PROJECTOR = { w: 0.6, h: 0.6, lens: 74, reels: [[0.16, 101], [0.45, 101]] as const };
export function paintProjector() {
  const { w, h } = PROJECTOR, s = standing(w, h, 124, 12), { ctx, P } = s;
  shade(ctx, P, w, h);
  // Chrome legs, with the front pair in front of the film cans.
  function legs(v: number) {
    for (const u of [0.04, w - 0.06]) {
      dot(ctx, ...P(u, v, 2), 4, 3, '#1b302e');
      box(ctx, P, u, v, u + 0.05, v + 0.05, 3, 54, ['#afcbbd', '#80a298', '#324b47']);
      line(ctx, [P(u, v + 0.05, 5), P(u, v + 0.05, 49)], '#c5e0ce');
    }
  }
  legs(0.04);
  box(ctx, P, 0.03, 0.03, w - 0.03, h - 0.03, 16, 20, ['#8fb0a4', '#5a7c70', '#435f56']);
  for (let k = 0; k < 3; k++) { const [x, y] = P(0.3, 0.32, 21 + k * 5); dot(ctx, x, y + 2, 17, 11, '#6a4a18'); dot(ctx, x, y, 17, 11, k === 2 ? '#d8a848' : '#b8842e'); }
  { const [x, y] = P(0.3, 0.32, 31);
    dot(ctx, x, y, 16, 10, '#ffda79'); dot(ctx, x, y, 14, 8, '#d49c36');
    stamp(ctx, 'CORN', x - 8, y + 3, 12, 6, '#321905');
  }
  legs(h - 0.06);
  box(ctx, P, 0, 0, w, h, 50, 54, ['#a9c4b8', '#6a8c80', '#4c6a60']);
  // The machine: a green steel body, its lens at the wall's end, vents, a red lamp.
  box(ctx, P, 0.06, 0.16, w - 0.04, h - 0.12, 54, 88, ['#5f8c80', '#3f6c60', '#2c5048']);
  line(ctx, [P(0.06, h - 0.12, 88), P(w - 0.04, h - 0.12, 88), P(w - 0.04, 0.16, 88)], '#b8d9bd', 1.6);
  for (let i = 0; i < 5; i++) {
    const z = 62 + i * 4;
    line(ctx, [P(w - 0.04, 0.23, z), P(w - 0.04, 0.41, z)], '#132e2a', 2);
    line(ctx, [P(w - 0.04, 0.23, z - 1), P(w - 0.04, 0.41, z - 1)], '#52796b');
  }
  onFront(ctx, P, h - 0.12, () => {
    ctx.fillStyle = '#172f29'; ctx.fillRect(5, -85, 34, 16);
    ctx.fillStyle = '#e7b454'; ctx.fillRect(5, -86, 34, 15);
    ctx.fillStyle = '#fff6d4'; ctx.fillRect(6, -85, 32, 12.5);
    stamp(ctx, 'MORALE', 24, -76.5, 26, 9.5, '#821e13');
    for (let k = 0; k < 3; k++) {
      ctx.fillStyle = '#8fb39e'; ctx.fillRect(8, -66 + k * 3, 17, 2);
      ctx.fillStyle = '#132820'; ctx.fillRect(8, -67 + k * 3, 17, 2);
    }
    dot(ctx, 32, -62, 4, 4, '#142e29'); dot(ctx, 32, -62, 2.8, 2.8, '#ff5032');
    dot(ctx, 31, -63, 1, 1, '#ffe59a');
  });
  const [lx, ly] = P(0.06, 0.33, 72);
  for (let k = 4; k <= 10; k++) dot(ctx, lx - k, ly - k * 0.7, 6, 7, k === 3 || k === 9 ? '#f2ce78' : '#1e3432');
  dot(ctx, lx - 11, ly - 7.6, 5, 6, '#ffdc72'); dot(ctx, lx - 12, ly - 8, 3.6, 4.8, '#fffde0');
  for (const [u] of PROJECTOR.reels) { const a = P(u, 0.34, 88), b = P(u, 0.34, 100); line(ctx, [a, b], '#24302c', 4); }
  return s;
}
/** One film reel on the slant of the machine's side, turned `k` thirds of the way round to looking the same. */
export function paintReel(k: number) {
  const { c, ctx } = fineCanvas(34, 42); ctx.translate(17, 21); ctx.transform(HW / 70, HH / 70, 0, 1, 0, 0);
  dot(ctx, 1.5, 1, 14.5, 14.5, '#141c1a'); dot(ctx, 0, 0, 14, 14, '#c8d4cc'); const steel = ctx.createLinearGradient(-8, -12, 8, 12);
  steel.addColorStop(0, '#fff9d8'); steel.addColorStop(0.48, '#91aba3'); steel.addColorStop(1, '#46635e');
  dot(ctx, 0, 0, 12.6, 12.6, steel);
  for (let i = 0; i < 3; i++) { const a = (i + k / 4) * Math.PI * 2 / 3; dot(ctx, Math.cos(a) * 7, Math.sin(a) * 7, 3.7, 3.7, '#20302a'); }
  dot(ctx, 0, 0, 3.6, 3.6, '#213833'); dot(ctx, 0, 0, 2.4, 2.4, '#ffd46a'); return c;
}

// ---------- the audience ----------

/** One corn seedling in a tin, looking at the screen. */
export function paintSeedling(rand: () => number, k: number) {
  const w = 0.36, h = 0.36, s = standing(w, h, 50, 12), { ctx, P } = s, [x, y] = P(w / 2, h / 2, 0);
  dot(ctx, x + 2, y + 2, 15, 9, 'rgba(0,20,10,.4)');
  const g = ctx.createLinearGradient(x - 12, 0, x + 12, 0); g.addColorStop(0, '#d8926a'); g.addColorStop(0.35, '#e8ac80'); g.addColorStop(1, '#8a4a30');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 12, y - 17); ctx.lineTo(x - 9, y); ctx.ellipse(x, y, 9, 5.5, 0, Math.PI, 0, true); ctx.lineTo(x + 12, y - 17); ctx.fill();
  dot(ctx, x, y - 17, 13.4, 8, '#e8ac80'); dot(ctx, x, y - 17, 11, 6.2, '#3c2c20');
  const up = 15 + (k * 7) % 11 + rand() * 3, tip: Pt = [x - 6, y - 18 - up]; // (they lean toward the picture)
  ctx.strokeStyle = '#5a9a40'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y - 17); ctx.quadraticCurveTo(x, y - 18 - up * 0.6, ...tip); ctx.stroke();
  for (const [t, a, l] of [[0.35, Math.PI + 0.5, 16], [0.5, -0.6, 15], [0.8, Math.PI + 0.9, 14], [1, -Math.PI / 2 - 0.7, 13], [0.95, -0.9, 12]]) leaf(ctx, x + (tip[0] - x) * t * t, y - 17 - up * t, a, l, 3.6, GREENS[(k + Math.round(t * 9)) % 5]);
  return s;
}

/** Half of the straw bale (it's two, end to end along gy, so whoever passes sorts in depth). */
export function paintBale(w: number, h: number, rand: () => number) {
  const s = standing(w, h, 34, 12), { ctx, P } = s, z = 26;
  shade(ctx, P, w, h);
  box(ctx, P, 0, 0, w, h, 0, z, ['#e8c868', '#cfa644', '#a88030']);
  const straw = ['#fbe69a', '#b88c34', '#e0b850', '#8f6c28', '#f4d880'];
  for (let n = 0; n < 190; n++) {
    const f = rand(), l = 0.05 + rand() * 0.13, c = straw[Math.floor(rand() * 5)];
    if (f < 0.4) { const u = rand() * w, v = rand() * (h - l); line(ctx, [P(u, v, z), P(u + (rand() - 0.5) * 0.05, v + l, z)], c, 1.1); }
    else if (f < 0.75) { const v = rand() * (h - l), q = rand() * z; line(ctx, [P(w, v, q), P(w, v + l, Math.max(0, Math.min(z, q + (rand() - 0.5) * 5)))], c, 1.1); }
    else { const u = rand() * (w - 0.08), q = rand() * z; line(ctx, [P(u, h, q), P(u + 0.08, h, Math.max(0, Math.min(z, q + (rand() - 0.5) * 6)))], c, 1.1); }
  }
  for (const v of [h * 0.28, h * 0.72]) line(ctx, [P(0, v, z), P(w, v, z), P(w, v, 0)], '#a03c28', 1.8);
  for (let n = 0; n < 9; n++) { const [x, y] = P(rand() * w, h, 0); line(ctx, [[x, y], [x + rand() * 8 - 5, y + rand() * 6]], straw[n % 5], 1.1); }
  return s;
}

// ---------- the potting bench and its briefcase ----------

export const BENCH_TOP = 44;
export function paintPotting(w: number, h: number, rand: () => number) {
  const s = standing(w, h, 92, 12), { ctx, P } = s, z = BENCH_TOP;
  shade(ctx, P, w, h);
  for (const [u, v] of [[0.03, 0.03], [w - 0.12, 0.03]]) box(ctx, P, u, v, u + 0.09, v + 0.09, 0, z, WOOD);
  box(ctx, P, 0.04, 0.05, w - 0.04, h - 0.06, 10, 14, WOOD);
  // Under it: pots that have been stacked, and a sack.
  for (const [u, n] of [[0.3, 4], [0.62, 2]]) for (let k = 0; k < n; k++) { const [x, y] = P(u, 0.42, 14 + k * 4.5); poly(ctx, [[x - 10, y - 9], [x + 10, y - 9], [x + 7, y + 3], [x - 7, y + 3]], k % 2 ? '#c87a54' : '#b86a46'); dot(ctx, x, y - 9, 10, 4.6, '#dc946c'); }
  { const [x, y] = P(1.45, 0.42, 14); ctx.fillStyle = '#c8b488'; ctx.beginPath(); ctx.roundRect(x - 23, y - 22, 46, 27, 8); ctx.fill(); ctx.fillStyle = 'rgba(80,60,30,.3)'; ctx.fillRect(x + 12, y - 20, 9, 23); ctx.save(); ctx.transform(1, 0.1, 0, 1, x, y); text(ctx, 'SOIL', 0, -12, 9, '#4a3a20'); text(ctx, 'MOSTLY', 0, -3.5, 6, C.red); ctx.restore(); }
  for (const [u, v] of [[0.03, h - 0.12], [w - 0.12, h - 0.12]]) box(ctx, P, u, v, u + 0.09, v + 0.09, 0, z, WOOD);
  box(ctx, P, 0, 0, w, h, z - 5, z, ['#b98a56', '#94683c', '#6e4a28']);
  for (let v = 0.19; v < h; v += 0.19) line(ctx, [P(0, v, z), P(w, v, z)], 'rgba(70,42,20,.5)', 1);
  box(ctx, P, 0, 0, w, 0.05, z, z + 13, ['#c89a64', '#a4764a', '#6e4a28']); // a board at the back
  for (let n = 0; n < 26; n++) { const [x, y] = P(rand() * w, 0.1 + rand() * (h - 0.15), z); dot(ctx, x, y, 1 + rand() * 3, 0.7 + rand() * 1.6, 'rgba(50,32,20,.55)'); }
  // On it: a tray of sprouts, a watering can, a counter that ticks for the greens.
  box(ctx, P, 0.1, 0.12, 0.66, 0.44, z, z + 7, ['#3c2c20', '#3f6c60', '#2c5048']);
  for (let a = 0; a < 5; a++) for (let b = 0; b < 3; b++) { const [x, y] = P(0.17 + a * 0.105, 0.17 + b * 0.1, z + 7); line(ctx, [[x, y], [x, y - 5]], '#78c058', 1.2); for (const q of [-0.5, Math.PI + 0.5]) leaf(ctx, x, y - 5, q, 5.5, 2, '#a8e070'); }
  { const [x, y] = P(1.76, 0.26, z); dot(ctx, x + 1, y + 1, 14, 7, 'rgba(0,0,0,.3)');
    const g = ctx.createLinearGradient(x - 12, 0, x + 12, 0); g.addColorStop(0, '#5fa090'); g.addColorStop(0.35, '#a8dccc'); g.addColorStop(1, '#2f6c61');
    line(ctx, [[x - 9, y - 5], [x - 22, y - 20]], '#3f7c70', 4); dot(ctx, x - 23, y - 21, 5.4, 3.4, '#2f6c61', 0.75);
    ctx.strokeStyle = '#3f7c70'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(x + 9, y - 15, 9, -1.9, 1.5); ctx.stroke();
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 11, y - 20); ctx.lineTo(x - 12, y - 1); ctx.ellipse(x, y - 1, 12, 5.4, 0, Math.PI, 0, true); ctx.lineTo(x + 11, y - 20); ctx.fill(); dot(ctx, x, y - 20, 11, 4.8, '#24504a'); }
  { box(ctx, P, 0.2, 0.52, 0.42, 0.68, z, z + 13, ['#f0c860', '#d8a030', '#a87820']); const [x, y] = P(0.31, 0.68, z + 7); dot(ctx, x, y, 3.8, 4.2, '#f8f0d8'); line(ctx, [[x, y + 1.5], [x + 2.2, y - 2.4]], C.red, 1.1); line(ctx, [P(0.24, 0.6, z + 15), P(0.38, 0.6, z + 15)], '#24302c', 2.6); }
  return s;
}

/** The briefcase: shut, or open with nothing left in it. It stands on the bench. */
export const CASE = { w: 0.78, h: 0.4 };
export function paintBriefcase(open: boolean) {
  const { w, h } = CASE, s = standing(w, h, 58, 8), { ctx, P } = s, HIDE: [string, string, string] = ['#a85a38', '#8a4228', '#64301e'];
  poly(ctx, [P(-0.03, 0), P(w + 0.05, 0), P(w + 0.05, h + 0.05), P(-0.03, h + 0.05)], 'rgba(0,0,0,.28)');
  if (open) { // the lid, up behind
    box(ctx, P, 0, 0, w, 0.08, 12, 44, HIDE);
    onFront(ctx, P, 0.08, () => { ctx.fillStyle = '#f2e0b0'; ctx.fillRect(4, -41, w * 70 - 8, 26); stamp(ctx, 'INSTANT GARDEN', w * 35, -33, 44, 8, C.teal); stamp(ctx, 'JUST ADD WASTELAND', w * 35, -23, 44, 6, C.red); });
    box(ctx, P, 0, 0, w, h, 0, 13, HIDE); poly(ctx, [P(0.04, 0.05, 13), P(w - 0.04, 0.05, 13), P(w - 0.04, h - 0.04, 13), P(0.04, h - 0.04, 13)], '#4a7a36');
  } else {
    box(ctx, P, 0, 0, w, h, 0, 25, HIDE);
    line(ctx, [P(0, h, 14), P(w, h, 14), P(w, 0, 14)], '#3a1a10', 1.2);
    const [x, y] = P(w / 2, h / 2, 25); ctx.strokeStyle = '#3a1a10'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y - 1, 9, 7, 0.6, Math.PI, 0); ctx.stroke();
    line(ctx, [P(0, h, 25), P(w, h, 25), P(w, 0, 25)], '#d78951', 1.4);
    line(ctx, [P(w, h, 24), P(w, h, 1)], '#492518', 1.4);
    for (const u of [0.24, 0.54]) dot(ctx, ...P(u, 0.2, 25), 2, 1.5, '#ffd078');
    leaf(ctx, ...P(w, 0.12, 14), 0.3, 11, 3.4, '#78c058'); leaf(ctx, ...P(0.1, h, 14), 2.2, 9, 3, '#57a84a'); // (something would like to be let out)
  }
  onFront(ctx, P, h, () => {
    if (!open) {
      ctx.fillStyle = '#36190f'; ctx.fillRect(7, -24, 41, 24);
      ctx.fillStyle = '#edb652'; ctx.fillRect(8, -24, 39, 23);
      ctx.fillStyle = '#fff5cf'; ctx.fillRect(9, -23, 37, 21);
      stamp(ctx, 'INSTANT', w * 35, -17, 34, 10, '#103630');
      stamp(ctx, 'GARDEN', w * 35, -7, 34, 10, '#103630');
    }
    for (const u of [2, w * 70 - 6]) {
      const y = open ? -11 : -16;
      ctx.fillStyle = '#683714'; ctx.fillRect(u, y, 5, 10);
      ctx.fillStyle = '#e8b04b'; ctx.fillRect(u, y, 4, 8);
      ctx.fillStyle = '#fff1a8'; ctx.fillRect(u, y + 1, 4, 2);
    }
  });
  return s;
}
/** What comes out of it: lawn, fence, tree, flowers, a birdbath. It stands on its bottom edge. */
export function paintGarden() {
  const { c, ctx } = fineCanvas(190, 160), x = 95, y = 138, rand = rng(12);
  // A roll of turf on the sloping bench. Only the ground tilts, not the plants.
  const ground = (dx: number) => y - 22 + dx * 0.39;
  ctx.save(); ctx.translate(x, ground(0)); ctx.transform(1, 0.39, 0, 1, 0, 0);
  dot(ctx, 0, 6, 84, 17, '#472e1c');
  dot(ctx, 0, 3, 84, 17, '#326330');
  const grass = ctx.createLinearGradient(0, -17, 0, 17);
  grass.addColorStop(0, '#35612e'); grass.addColorStop(0.7, '#86c94d'); grass.addColorStop(1, '#58963d');
  dot(ctx, 0, 0, 84, 17, grass);
  for (let k = 0; k < 120; k++) {
    const a = rand() * 7, r = Math.sqrt(rand()), px = Math.cos(a) * r * 80, py = Math.sin(a) * r * 16;
    line(ctx, [[px, py], [px + rand() * 3 - 1.5, py - 3 - rand() * 4]], GREENS[k % 5], 1.3);
  }
  for (const u of [-70, -62, -44, -40, -18, 12, 18, 42, 64]) {
    const v = 17 * Math.sqrt(1 - (u / 84) ** 2);
    line(ctx, [[u, v], [u - 1, v + 5], [u + 1, v + 8]], '#9b773c', 1.2);
    leaf(ctx, u, v - 1, 1.9, 6, 4, '#68ac42');
  }
  dot(ctx, 36, 1, 16, 5, '#35672c'); dot(ctx, -13, 7, 10, 3, '#427732');
  ctx.restore();
  // A clipped hedge hides the open lid between the pickets.
  for (let u = -20; u <= 44; u += 8) {
    const v = ground(u) - 23;
    dot(ctx, x + u, v, 11, 15, '#254f2d');
    dot(ctx, x + u, v - 6, 10, 10, u % 3 ? '#407633' : '#58983e');
    leaf(ctx, x + u - 4, v - 10, -0.5, 8, 3, '#90c94d');
  }
  for (let k = 0; k < 11; k++) { const px = x - 74 + k * 14.8, py = ground(px - x) - 14 * Math.sqrt(Math.max(0, 1 - ((px - x) / 82) ** 2)); poly(ctx, [[px - 4, py], [px - 4, py - 19], [px, py - 25], [px + 4, py - 19], [px + 4, py]], k % 2 ? '#fffaf0' : '#efe6d2'); }
  line(ctx, [-74, -40, 0, 40, 74].map((u): Pt => [x + u, ground(u) - 11 - 14 * Math.sqrt(1 - (u / 82) ** 2)]), '#d7c5a1', 3);
  // A tree with three apples, one of them glowing.
  poly(ctx, [[x + 26, y - 6], [x + 29, y - 62], [x + 37, y - 62], [x + 42, y - 6]], '#7a5030');
  line(ctx, [[x + 30, y - 10], [x + 32, y - 49]], '#ae7140', 3);
  for (const [dx, dy, r, k] of [[33, -84, 31, 0], [12, -74, 20, 2], [55, -74, 21, 1], [30, -106, 21, 3], [44, -97, 19, 4]]) {
    const crown = ctx.createRadialGradient(x + dx - 5, y + dy - 9, 1, x + dx, y + dy, r);
    crown.addColorStop(0, GREENS[k]); crown.addColorStop(1, '#24582f');
    dot(ctx, x + dx, y + dy, r, r * 0.88, crown);
  }
  for (let k = 0; k < 60; k++) { const a = rand() * 7, r = Math.sqrt(rand()) * 34; leaf(ctx, x + 33 + Math.cos(a) * r, y - 86 + Math.sin(a) * r * 0.9, rand() * 7, 9, 3.4, GREENS[k % 5]); }
  const apple = ctx.createRadialGradient(x + 48, y - 66, 3, x + 48, y - 66, 18);
  apple.addColorStop(0, '#c7ff65'); apple.addColorStop(1, 'rgba(164,255,64,0)');
  dot(ctx, x + 48, y - 66, 18, 18, apple);
  for (const [dx, dy, col] of [[16, -72, '#e8452c'], [48, -66, '#c8ff7a'], [37, -100, '#e8452c']] as const) { dot(ctx, x + dx, y + dy, 5.4, 5.2, col); dot(ctx, x + dx - 1.6, y + dy - 1.8, 1.6, 1.2, 'rgba(255,255,255,.8)'); }
  // Sunflowers, taller than is reasonable, and tulips.
  for (const [dx, h] of [[-62, 66], [-44, 84], [-24, 58]]) { line(ctx, [[x + dx, ground(dx) + 4], [x + dx + 2, y - 8 - h]], '#3f8a3e', 3.4); for (const a of [-0.6, Math.PI + 0.6]) leaf(ctx, x + dx + 1, (ground(dx) + y - 8 - h) / 2, a, 17, 5, '#57a84a'); for (let k = 0; k < 14; k++) leaf(ctx, x + dx + 2, y - 8 - h, k * Math.PI / 7, 15, 3.6, k % 2 ? '#ffd23a' : '#ffb020'); dot(ctx, x + dx + 2, y - 8 - h, 6.4, 6.4, '#6a3c1c'); }
  for (const [dx, col] of [[-6, '#ff7a9a'], [4, '#fff0a0'], [60, '#ff7a9a'], [70, '#e8452c']] as const) { line(ctx, [[x + dx, ground(dx) + 4], [x + dx, ground(dx) - 13]], '#3f8a3e', 2); dot(ctx, x + dx, ground(dx) - 15, 4, 5.4, col); }
  ctx.save(); ctx.translate(0, ground(-14) - y + 10);
  dot(ctx, x - 14, y - 3, 7, 3, '#b8c4bc'); ctx.fillStyle = '#d8e0d8'; ctx.fillRect(x - 17, y - 19, 6, 16); dot(ctx, x - 14, y - 20, 13, 5, '#e8f0ea'); dot(ctx, x - 14, y - 21, 10, 3.4, '#8ce0e8'); ctx.restore();
  return c;
}

// ---------- the mushrooms ----------

/** Where each grows in its bed: along it, across it, how big. Back ones first. */
export const MUSHROOMS = [[0.36, 0.24, 1], [0.94, 0.2, 1.22], [1.56, 0.24, 1.02], [0.64, 0.46, 0.78], [1.26, 0.48, 0.86], [0.22, 0.52, 0.62], [1.78, 0.52, 0.7]] as const;
export const BED = 32;
export function paintBed(w: number, h: number, rand: () => number) {
  const s = standing(w, h, 60, 12), { ctx, P } = s;
  shade(ctx, P, w, h);
  box(ctx, P, 0, 0, w, h, 0, BED, ['#5a4028', '#7a5636', '#553a24']);
  for (const z of [11, 21]) line(ctx, [P(0, h, z), P(w, h, z), P(w, 0, z)], '#3a2616', 1.4);
  for (const u of [0, w - 0.07]) box(ctx, P, u, h - 0.05, u + 0.07, h + 0.02, 0, BED + 3, BRASS);
  poly(ctx, [P(0.06, 0.06, BED), P(w - 0.06, 0.06, BED), P(w - 0.06, h - 0.07, BED), P(0.06, h - 0.07, BED)], '#2c2018');
  for (let n = 0; n < 90; n++) { const [x, y] = P(0.1 + rand() * (w - 0.2), 0.1 + rand() * (h - 0.2), BED); dot(ctx, x, y, 1 + rand() * 4, 0.7 + rand() * 2.2, rand() < 0.45 ? 'rgba(110,150,70,.6)' : 'rgba(80,56,38,.8)'); }
  for (let n = 0; n < 40; n++) { const [x, y] = P(rand() * w, h, rand() ** 2 * 20); dot(ctx, x, y, 1.5 + rand() * 4, 1.2 + rand() * 3, `rgba(80,128,66,${0.25 + rand() * 0.4})`); }
  onFront(ctx, P, h, () => {
    const m = w * 35; ctx.fillStyle = '#2a1e12'; ctx.fillRect(m - 58, -30, 116, 27); ctx.fillStyle = '#f2e7c8'; ctx.fillRect(m - 56, -28, 112, 23);
    text(ctx, 'DO NOT EAT.', m, -21.5, 9.5, C.red); text(ctx, 'DO NOT LET THEM EAT.', m, -10.8, 8.6, C.teal);
  });
  return s;
}
/** One mushroom, looking `turn` (-3 left … 3 right). It stands on its bottom edge. */
export const TURNS = [-3, -2, -1, 0, 1, 2, 3];
export function paintMushroom(turn: number) {
  const { c, ctx } = fineCanvas(60, 66), x = 30, y = 62, q = turn / 3;
  dot(ctx, x, y, 11, 3.6, 'rgba(0,0,0,.4)');
  const g = ctx.createLinearGradient(x - 10, 0, x + 10, 0); g.addColorStop(0, '#fff6de'); g.addColorStop(0.6, '#ecdcb8'); g.addColorStop(1, '#a8906a');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 7, y - 34); ctx.quadraticCurveTo(x - 7, y - 14, x - 10, y - 1); ctx.quadraticCurveTo(x, y + 4, x + 10, y - 1); ctx.quadraticCurveTo(x + 7, y - 14, x + 7, y - 34); ctx.fill();
  dot(ctx, x, y - 32, 21, 7.4, '#8a5a70'); dot(ctx, x, y - 32.6, 17, 5, '#5c3a4c');
  // Two small dark marks. They are probably only marks.
  for (const s of [-1, 1]) dot(ctx, x + q * 5.6 + s * 3.1 * (1 - Math.abs(q) * 0.25), y - 18, 1.5, 2.1, '#2c1c1c');
  const cap = ctx.createRadialGradient(x - 8, y - 50, 3, x, y - 40, 28); cap.addColorStop(0, '#f0b8ff'); cap.addColorStop(0.5, '#b468d8'); cap.addColorStop(1, '#6a3490');
  ctx.fillStyle = cap; ctx.beginPath(); ctx.moveTo(x - 24, y - 33); ctx.bezierCurveTo(x - 25, y - 66, x + 25, y - 66, x + 24, y - 33); ctx.quadraticCurveTo(x, y - 25, x - 24, y - 33); ctx.fill();
  ctx.save(); ctx.clip();
  for (const [a, h, r] of [[-1.15, 43, 4], [-0.45, 50, 4.6], [0.2, 40, 5], [0.8, 48, 4], [1.5, 41, 3.8], [-1.9, 48, 3.6]]) { const t = a + q * 0.8, d = Math.cos(t); if (d > 0) dot(ctx, x + Math.sin(t) * 22, y - h, r * (0.3 + 0.7 * d), r * 0.85, '#e4ffb0'); }
  ctx.restore(); return c;
}

// ---------- the tomato on its way out ----------

export function paintTruck(w: number, h: number) {
  const s = standing(w, h, 92, 14), { ctx, P } = s, [x, y] = P(0.48, 0.46, 16);
  dot(ctx, ...P(w / 2, h / 2), 46, 27, 'rgba(0,20,10,.4)');
  // The frame, behind it; the plate it sits on; the wheels.
  for (const v of [0.12, 0.72]) { const pts = [P(0.02, v, 6), P(0.02, v, 82), P(-0.08, v, 90)]; line(ctx, pts, '#5a1c12', 6); line(ctx, pts, '#d84a30', 3.6); }
  for (const z of [30, 54, 78]) line(ctx, [P(0.02, 0.12, z), P(0.02, 0.72, z)], '#b83a24', 3.4);
  box(ctx, P, 0.02, 0.08, 0.86, 0.8, 4, 9, ['#8c9c94', '#5c6c64', '#414e48']);
  for (const u of [0.1]) { const [wx, wy] = P(u, 0.86, 9); dot(ctx, wx, wy, 7.5, 10.5, '#18201c'); dot(ctx, wx, wy, 3.4, 5, '#c8d0c8'); }
  tomato(ctx, x, y - 22, 33);
  // Tensioned webbing, caught under the truck plate, with two brass slide buckles.
  for (const side of [-1, 1]) {
    ctx.save(); ctx.translate(x, y - 22); ctx.scale(side, 1);
    ctx.beginPath(); ctx.moveTo(10, -29); ctx.bezierCurveTo(24, -20, 25, 13, 13, 29);
    ctx.lineTo(11, 32);
    ctx.strokeStyle = '#692912'; ctx.lineWidth = 7; ctx.stroke();
    const web = ctx.createLinearGradient(0, -30, 0, 30);
    web.addColorStop(0, '#fbe399'); web.addColorStop(0.55, '#ce932e'); web.addColorStop(1, '#80501c');
    ctx.strokeStyle = web; ctx.lineWidth = 4.6; ctx.stroke();
    ctx.translate(20, -9); ctx.rotate(-0.15);
    ctx.fillStyle = '#35291b'; ctx.fillRect(-5, -4, 10, 8);
    ctx.strokeStyle = '#ffdb80'; ctx.lineWidth = 1.4; ctx.strokeRect(-4, -3, 8, 6);
    ctx.fillStyle = '#c28a38'; ctx.fillRect(-2, -2, 4, 4);
    ctx.restore();
  }
  ctx.save(); ctx.translate(x + 1, y - 10); ctx.rotate(0.055);
  ctx.fillStyle = '#672516'; ctx.fillRect(-27, -10, 56, 23);
  ctx.fillStyle = '#fff4cf'; ctx.fillRect(-28, -11, 56, 22);
  ctx.fillStyle = '#962417'; ctx.fillRect(-27, 0, 54, 10);
  stamp(ctx, 'LUNCH, TUESDAY', 0, -5, 50, 9, '#142f27');
  stamp(ctx, 'TWO-PERSON LIFT', 0, 5.5, 50, 8.5, '#fff5d9');
  ctx.restore();
  return s;
}

// ---------- the bear ----------

/** Planted up to his neck among the lettuces, with a sprout of his own. It stands on its bottom edge. */
export function paintPlantedBear(blink = false) {
  const { c, ctx } = fineCanvas(50, 56), x = 25, y = 46;
  dot(ctx, x, y + 1, 21, 7, '#2c2018'); dot(ctx, x, y - 2, 16, 6, '#a86f3a');
  for (const s of [-1, 1]) { dot(ctx, x + s * 12, y - 28, 6, 6, '#5a3014'); dot(ctx, x + s * 12, y - 28, 5.2, 5.2, '#bf8445'); dot(ctx, x + s * 12, y - 27.5, 2.8, 2.8, '#632f1a'); }
  const g = ctx.createRadialGradient(x - 6, y - 24, 2, x, y - 16, 20); g.addColorStop(0, '#e2ab6c'); g.addColorStop(1, '#a86f3a');
  dot(ctx, x, y - 16, 16.6, 14.6, '#5a3014'); dot(ctx, x, y - 16.4, 15.6, 13.6, g); dot(ctx, x, y - 11, 7, 5, '#f0cc98'); dot(ctx, x, y - 13.4, 2.6, 1.9, '#28180e');
  for (const s of [-1, 1]) {
    const eye = x + s * 6.4;
    if (blink) line(ctx, [[eye - 2, y - 19], [eye, y - 18], [eye + 2, y - 19]], '#392213', 1.5);
    else { dot(ctx, eye, y - 18.6, 2, 2.4, '#1a0f08'); dot(ctx, eye - 0.7, y - 19.5, 0.7, 0.7, '#fff'); }
  }
  line(ctx, [[x - 2.4, y - 8.6], [x, y - 9.4], [x + 2.4, y - 8.6]], '#5a3014', 1.1); // (he's being patient)
  for (let k = 0; k < 13; k++) dot(ctx, x - 19 + k * 3.2, y + 1 + (k % 3), 3.4, 2.6, k % 2 ? '#3c2c20' : '#4a3626');
  line(ctx, [[x, y - 29], [x, y - 36]], '#5a9a40', 2); leaf(ctx, x, y - 36, -0.5, 12, 4, '#a8e070'); leaf(ctx, x, y - 36, Math.PI + 0.5, 12, 4, '#78c058');
  return c;
}
