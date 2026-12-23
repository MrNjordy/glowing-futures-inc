import { fineCanvas } from './fine';
import type Phaser from 'phaser';
import { C, text } from './decor';
import { type Pt, box, canvas, onFront, poly, put, rng, standing } from './draw';
import { drum, pipe } from './feeder';
import { HH, HW, iso } from './iso';
import { type Ctx, gauge } from './works';
import type { BunkerScene } from './BunkerScene';

// What the Reactor Room is furnished with, all drawn in code: the turbine, the hot cell and the bear
// in it, the rinse shower, the warm bench, the heavy suit, the night desk and its bird, the pumps, the
// fuel crane, the rods, the cask, the drums. Positions and behaviour are in src/reactor.ts.

type P3 = (u: number, v: number, z?: number) => Pt;
type Tones = [string, string, string]; // dark, middle, light (as `drum` takes them)
const STEEL: Tones = ['#1c3a33', '#4a7a6d', '#a8d0c0'], IRON: Tones = ['#161f1c', '#3a4844', '#7d918a'], BRASS: Tones = ['#5e3e12', '#b8842e', '#f2d48a'], YELLOW: Tones = ['#7a5210', '#d8a02c', '#ffe08a'], LEAD: Tones = ['#2a3336', '#66757a', '#aebdc0'], RUST: Tones = ['#5a2814', '#a8522c', '#e09468'];
/** The same tones as `box` takes them: top, lit side, shaded side. */
const sides = ([d, m, h]: Tones): Tones => [h, m, d];
const FT = 70;

const dot = (ctx: Ctx, x: number, y: number, rx: number, ry: number, col: string | CanvasGradient, turn = 0) => { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2); ctx.fill(); };
function line(ctx: Ctx, pts: Pt[], col: string, w = 1) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); for (const p of pts) ctx.lineTo(...p); ctx.stroke(); }
/** Lettering that never runs off its plate. */
function fit(ctx: Ctx, s: string, x: number, y: number, size: number, col: string, max: number) { text(ctx, '', 0, 0, size, col); text(ctx, s, x, y, Math.min(size, size * max / ctx.measureText(s).width), col); }
// Keep the cap height on small plates, including when the wider fallback font loads.
function lettering(ctx: Ctx, label: string, x: number, y: number, size: number, colour: string, width: number) {
  ctx.save();
  text(ctx, '', 0, 0, size, colour);
  ctx.fillText(label, x, y, width);
  ctx.restore();
}
export function stud(ctx: Ctx, [x, y]: Pt, r = 2) {
  dot(ctx, x, y + 0.7, r + 0.6, r, '#15231f');
  dot(ctx, x - 0.3, y, r * 0.78, r * 0.68, '#a6baa1');
}
/** Colours across a turned part. Reflections are painted into the texture once. */
export function finish(ctx: Ctx, a: Pt, b: Pt, ...tones: string[]) {
  const g = ctx.createLinearGradient(...a, ...b);
  tones.forEach((tone, i) => g.addColorStop(i / (tones.length - 1), tone));
  return g;
}

/** Raised wheel with a dark wall socket, spindle, enamel rim and worn hand grips. */
export function handwheel(ctx: Ctx, x: number, y: number, r: number, colour = C.red, side = 1) {
  ctx.save(); ctx.translate(x, y);
  const [light, shade] = colour === C.gold ? ['#fff1ae', '#785021']
    : colour === C.red ? ['#ffb287', '#632119'] : ['#c0eaff', '#153859'];
  dot(ctx, side * r * .34, -r * .47, r * 1.16, r * 1.12, 'rgba(3,17,13,.32)');
  dot(ctx, side * r * .26, -r * .34, r * .64, r * .64, '#172b25');
  dot(ctx, side * r * .23, -r * .27, r * .54, r * .54, '#637a68');
  line(ctx, [[side * r * .25, -r * .3], [0, 0]], '#342e20', r * .66);
  const ring = (offset: number, stroke: string | CanvasGradient, width: number) => {
    ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.beginPath();
    ctx.arc(offset * side, -offset, r, 0, Math.PI * 2); ctx.stroke();
  };
  ring(r * .12, '#211b13', r * .36);
  ring(r * .075, shade, r * .3);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3 + .26, u = Math.cos(a) * r, v = Math.sin(a) * r;
    line(ctx, [[0, -1], [u, v - 1]], '#271c16', r * .26);
    line(ctx, [[0, 0], [u, v]], colour, r * .18);
    line(ctx, [[u * .34, v * .34 + .6], [u * .89, v * .89 + .6]], light, r * .046);
  }
  ring(0, finish(ctx, [-r, -r], [r, r], shade, colour, light, colour, shade), r * .27);
  ring(0, colour, r * .13);
  dot(ctx, 0, 0, r * .36, r * .36, '#291d12');
  dot(ctx, 0, 0, r * .29, r * .29, '#e4a747'); stud(ctx, [0, 0], r * .17);
  ctx.restore();
}

/** Rolled brass rim and glass over an existing dial face. */
export function bezel(ctx: Ctx, x: number, y: number, r: number) {
  ctx.save(); ctx.translate(x, y);
  const arc = (radius: number, a: number, b: number, stroke: string | CanvasGradient, width: number) => {
    ctx.beginPath(); ctx.arc(0, 0, radius, a, b); ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke();
  };
  arc(r + 1, 0, 7, '#33261a', 5);
  arc(r + 2, 0, 7, finish(ctx, [-r, -r], [r, r], '#754323', '#f8ce7e', '#724317', '#e8b759', '#fff2b2'), 3.5);
  arc(r * .93, 3, 6.12, 'rgba(60,37,12,.24)', r * .12);
  arc(r * .85, 3.55, 4.35, 'rgba(255,255,248,.79)', r * .083);
  arc(r * .89, .62, 1.99, 'rgba(167,245,189,.55)', r * .075);
  ctx.restore();
}

// Break the hard edge of a casting. The lower lip catches the light from the floor.
export function casting(ctx: Ctx, P: P3, a: number, b: number, u: number, v: number, z: number, top: number, colours: Tones) {
  box(ctx, P, a, b, u, v, z, top, colours);
  const glaze = (pts: Pt[], g: CanvasGradient) => {
    ctx.beginPath(); for (const p of pts) ctx.lineTo(...p); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
  };
  const A = P(a, v, top), B = P(u, v, top), D = P(u, b, top);
  glaze([P(a, b, top), A, B, D], finish(ctx, A, D, '#19241966', '#ffffff1a', '#26362e44'));
  for (const [p, foot] of [[A, P(a, v, z)], [D, P(u, b, z)]]) {
    glaze([p, B, P(u, v, z), foot], finish(ctx, p, foot, '#06120f55', '#172d2410', '#8ff29833'));
  }
  line(ctx, [A, B, D], 'rgba(245,255,214,.55)', 1.5);
  line(ctx, [P(a, v, z), P(u, v, z), P(u, b, z)], '#0e1c19aa', 1.8);
  line(ctx, [B, P(u, v, z)], '#15251f88', 1.3);
}

// A rolled seam follows the visible half of a cylinder. Painting a second
// complete drum here would hide the upper half of the one beneath it.
function band(ctx: Ctx, x: number, y: number, r: number, width: number, colour: string) {
  const ry = r * HH / HW;
  for (const [off, thick, col] of [[1, width + 2, '#16251cbd'], [0, width, colour], [-width * .36, 1.2, '#fff5ccaa']] as const) {
    ctx.beginPath(); ctx.ellipse(x, y + off, r, ry, 0, 0, Math.PI);
    ctx.strokeStyle = col; ctx.lineWidth = thick; ctx.stroke();
  }
}

function sign(ctx: Ctx, x: number, y: number, w: number, h: number, lines: [string, number, string?][], ground = '#f2e7c8') {
  ctx.fillStyle = '#08130f88'; ctx.fillRect(x + 2, y - 2, w, h + 4);
  ctx.fillStyle = '#25241b'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = finish(ctx, [x, y], [x + w, y], '#785224', '#ffdc89', '#a28044', '#ecd891');
  ctx.fillRect(x + 1, y + 1, w - 2, h - 3);
  ctx.fillStyle = finish(ctx, [x, y], [x, y + h], '#b7a27a', ground, '#fff4d5', ground, '#c6c392');
  ctx.fillRect(x + 2, y + 2, w - 4, h - 5);
  for (const u of [x + 4, x + w - 4]) dot(ctx, u, y + h / 2, 1.2, 1.2, '#6b5032');
  const all = lines.reduce((a, l) => a + l[1] * 1.1, 0); let at = y + h / 2 - all / 2; for (const [s, z, col] of lines) { lettering(ctx, s, x + w / 2, at + z * 0.55, z, col ?? '#102f2a', w - 12); at += z * 1.1; }
}
function shade(ctx: Ctx, P: P3, u0: number, v0: number, u1: number, v1: number) { ctx.save(); ctx.shadowBlur = 9; ctx.shadowColor = 'rgba(2,12,8,.7)'; poly(ctx, [P(u0, v0), P(u1 + 0.05, v0), P(u1 + 0.05, v1 + 0.05), P(u0, v1 + 0.05)], 'rgba(2,14,9,.5)'); ctx.restore(); }
/** Draw on a face that looks along +gx: x along it from its near end at 70 a tile, y down from the floor line. */
function onSide(ctx: Ctx, P: P3, u: number, v1: number, draw: () => void) { const [x, y] = P(u, v1, 0); ctx.save(); ctx.transform(HW / FT, -HH / FT, 0, 1, x, y); draw(); ctx.restore(); }
function hazard(ctx: Ctx, x: number, y: number, w: number, h: number) { ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.fillStyle = '#1c1c18'; ctx.fillRect(x, y, w, h); ctx.fillStyle = C.gold; for (let k = x - h; k < x + w; k += h * 2) { ctx.beginPath(); ctx.moveTo(k, y + h); ctx.lineTo(k + h, y + h); ctx.lineTo(k + h * 2, y); ctx.lineTo(k + h, y); ctx.fill(); } ctx.restore(); }
function trefoil(ctx: Ctx, x: number, y: number, r: number, ground: string, ink = '#1c1c18') { dot(ctx, x, y, r, r, ground); ctx.fillStyle = ink; for (let k = 0; k < 3; k++) { const a = Math.PI / 2 + (k * Math.PI * 2) / 3 + Math.PI; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r * 0.86, a - 0.52, a + 0.52); ctx.fill(); } dot(ctx, x, y, r * 0.3, r * 0.3, ground); dot(ctx, x, y, r * 0.18, r * 0.18, ink); }
/** Rust and scrapes, only where something is drawn already. */
function wear(ctx: Ctx, seed: number, n: number) { const rand = rng(seed), { width: w, height: h } = ctx.canvas; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-atop'; for (let k = 0; k < n; k++) { ctx.fillStyle = rand() < 0.6 ? `rgba(120,64,26,${0.1 + rand() * 0.25})` : `rgba(225,255,238,${rand() * 0.16})`; ctx.fillRect(rand() * w, rand() * h, 1 + rand() * 3, 1 + rand() * 4); } ctx.restore(); }
const rgb = (h: string) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
const mix = (a: string, b: string, k: number) => { const p = rgb(a), q = rgb(b); return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * k)).join()})`; };

/** A round body lying along gx, seen from the front: light along its top, the floor's green under it. */
function tube(ctx: Ctx, P: P3, u0: number, u1: number, vc: number, zc: number, r0: number, r1: number, [d, m, h]: Tones) {
  const n = 26, at = (u: number, r: number, a: number) => P(u, vc + r * Math.cos(a), zc + r * FT * Math.sin(a));
  for (let k = 0; k < n; k++) {
    const a = -0.95 + (k / n) * 3.5, b = a + 3.5 / n + 0.03, t = k / n, c = t < 0.12 ? mix('#5fdc7c', d, 0.45 + t * 4) : t < 0.55 ? mix(d, m, (t - 0.12) / 0.43) : t < 0.72 ? mix(m, h, (t - 0.55) / 0.17) : mix(h, m, (t - 0.72) / 0.28);
    poly(ctx, [at(u0, r0, a), at(u1, r1, a), at(u1, r1, b), at(u0, r0, b)], c);
  }
}
/** Its end, looking along +gx. */
function face(ctx: Ctx, P: P3, u: number, vc: number, zc: number, r: number, col: string) { const pts: Pt[] = []; for (let a = 0; a < 6.28; a += 0.2) pts.push(P(u, vc + r * Math.cos(a), zc + r * FT * Math.sin(a))); poly(ctx, pts, col); }

/** Something drawn flat on a front (v = const), `w` units by `h` px, on a canvas of its own: (0, 0) is its lower left corner, y down. */
export function flat(w: number, h: number, draw: (ctx: Ctx) => void) { const { c, ctx } = fineCanvas(w * HW / FT, h + w * HH / FT); ctx.setTransform(HW / FT, HH / FT, 0, 1, 0, h); draw(ctx); return { c, oy: h / c.height }; }

/** Something longer than it's deep, standing free: cut in slices so each sorts on its own against him. */
export function sliced(scene: BunkerScene, key: string, s: { c: HTMLCanvasElement }, gx: number, gy: number, fw: number, fh: number, pad: number) {
  put(scene, key, s.c); const { width: w, height: h } = s.c, at = iso(gx, gy), ox = fh * HW + pad, oy = h - pad - (fw + fh) * HH, n = Math.ceil(fw / 0.4), out: Phaser.GameObjects.Image[] = [];
  for (let k = 0; k < n; k++) {
    const x0 = k ? Math.round(ox + ((k * fw) / n - fh / 2) * HW) : 0, x1 = k < n - 1 ? Math.round(ox + (((k + 1) * fw) / n - fh / 2) * HW) : w;
    out.push(scene.add.image(at.x, at.y, key).setOrigin(ox / w, oy / h).setCrop(x0, 0, x1 - x0, h).setDepth(gx + ((k + 0.5) * fw) / n + gy + fh / 2).setPipeline('Light2D'));
  }
  scene.solids.push({ x0: gx, y0: gy, x1: gx + fw, y1: gy + fh }); return out;
}

// ---------- the turbine ----------

export const TURBINE = { w: 3.9, h: 1.3, tall: 150, pad: 12, v: 0.64, z: 56, wheel: { u: 3.66, r: 0.55 }, vent: { u: 0.98, v: 0.4, z: 132 } };
export function paintTurbine() {
  const T = TURBINE, s = standing(T.w, T.h, T.tall, T.pad), { ctx } = s, P = s.P as P3, v = T.v, z = T.z;
  shade(ctx, P, 0, 0, T.w, T.h);
  casting(ctx, P, 0, 0.06, T.w, T.h - 0.06, 0, 13, sides(IRON)); onFront(ctx, P, T.h - 0.06, () => hazard(ctx, 2, -11, T.w * FT - 4, 8));
  for (const u of [0.3, 1.5, 2.1, 3.05]) casting(ctx, P, u, 0.24, u + 0.16, 1.08, 13, 34, sides(IRON));
  // Steam in, from the wall's pipes; and the relief valve on top.
  pipe(ctx, [P(0.72, 0.0, 142), P(0.72, 0.42, 142), P(0.72, 0.42, 92)], 17);
  tube(ctx, P, 0.02, 0.3, v, z, 0.24, 0.24, BRASS);
  // The casing, ring by ring, wide then narrowing.
  tube(ctx, P, 0.3, 1.62, v, z, 0.58, 0.58, STEEL); tube(ctx, P, 1.62, 2.02, v, z, 0.58, 0.4, STEEL);
  for (const u of [0.3, 0.62, 0.94, 1.26, 1.56]) { tube(ctx, P, u, u + 0.08, v, z, 0.62, 0.62, IRON); for (let k = 0; k < 7; k++) { const a = -0.5 + k * 0.42; dot(ctx, ...P(u + 0.04, v + 0.62 * Math.cos(a), z + 0.62 * FT * Math.sin(a)), 1.7, 1.7, '#cfe4da'); } }
  // The generator: finned, with a brass collar at each end.
  tube(ctx, P, 2.02, 2.12, v, z, 0.48, 0.48, BRASS); tube(ctx, P, 2.12, 3.14, v, z, 0.5, 0.5, RUST);
  for (let u = 2.2; u < 3.1; u += 0.1) tube(ctx, P, u, u + 0.035, v, z, 0.53, 0.53, ['#3c1a0c', '#7c3a1e', '#c0704a']);
  tube(ctx, P, 3.14, 3.24, v, z, 0.48, 0.48, BRASS); face(ctx, P, 3.24, v, z, 0.48, '#7a5a26'); face(ctx, P, 3.24, v, z, 0.36, '#33271a');
  tube(ctx, P, 3.24, 3.58, v, z, 0.1, 0.1, LEAD);
  drum(ctx, P, T.vent.u, T.vent.v, 0.12, 92, 116, BRASS); drum(ctx, P, T.vent.u, T.vent.v, 0.07, 116, T.vent.z, IRON, '#0c1210');
  // Two copper impulse lines into the gauge backs.
  for (const [u, end] of [[0.52, 0.91], [1.18, 1.4]]) {
    const path = [P(u, 1.09, 80), P(u, 1.28, 72), P(end, 1.28, 68), P(end, 1.28, 46)];
    line(ctx, path, '#1c241e', 5); line(ctx, path, '#c39051', 2.5);
  }
  // Its name, bolted to the front of it, and a gauge.
  onFront(ctx, P, v + 0.62, () => {
    sign(ctx, 119, -81, 118, 42, [['TURBINE No. 1', 16, C.red], ['PLEASE HUM ALONG', 13]]);
    gauge(ctx, 64, -52, 14, 0.55); gauge(ctx, 98, -46, 9, 0.35);
  });
  onFront(ctx, P, v + .62, () => { bezel(ctx, 64, -52, 14); bezel(ctx, 98, -46, 9); });
  for (const u of [.34, 1.55, 2.18]) {
    const [x, y] = P(u, 1.13, 17);
    line(ctx, [[x - 5, y], [x + 5, y + 7]], '#162921', 5);
    stud(ctx, [x, y], 3);
  }
  wear(ctx, 211, 260); return s;
}
/** The flywheel at its end, `k` of 8 on the way to the next spoke. */
export function paintWheel(k: number) {
  const T = TURBINE, s = standing(T.w, T.h, T.tall, T.pad), { ctx } = s, P = s.P as P3, { u, r } = T.wheel, v = T.v, z = T.z, at = (q: number, a: number, du = 0) => P(u + du, v + q * Math.cos(a), z + q * FT * Math.sin(a));
  const ring = (q: number, w: number, col: string, du = 0) => { const pts: Pt[] = []; for (let a = 0; a <= 6.4; a += 0.16) pts.push(at(q, a, du)); line(ctx, pts, col, w); };
  ring(r, 13, '#141c19', -0.08); ring(r, 11, '#5a1c10', -0.03); ring(r, 10, '#b8432a'); ring(r + 0.045, 1.6, '#ffb090'); ring(r - 0.09, 1.4, '#6a2212');
  for (let i = 0; i < 6; i++) { const a = -((i + k / 8) * Math.PI) / 3; line(ctx, [at(0.08, a), at(r - 0.08, a)], '#4e180e', 9); line(ctx, [at(0.08, a), at(r - 0.08, a)], '#c8553a', 5); }
  dot(ctx, ...at(0, 0), 10, 13, '#5e3e12'); dot(ctx, ...at(0, 0, 0.03), 7, 9.5, '#e8c878');
  stud(ctx, at(0, 0, .06), 4);
  for (let i = 0; i < 6; i++) stud(ctx, at(r, (i - k / 8) * Math.PI / 3), 2);
  const [x, y] = at(0, 0), out = fineCanvas(96, 118); out.ctx.drawImage(s.c, Math.round(48 - x), Math.round(59 - y)); return out.c; // (only the wheel, its hub in the middle)
}

// ---------- the hot cell ----------

/** In units on its front (70 a tile): the window, and where the bear sits in it. */
export const CELL = { w: 2.3, h: 0.95, tall: 132, pad: 12, win: { x: 20, y: 46, w: 121, h: 66 }, bear: { x: 74, z: 49 } };
export function paintCell() {
  const { w, h, tall, pad } = CELL, s = standing(w, h, tall, pad), { ctx } = s, P = s.P as P3;
  shade(ctx, P, 0, 0, w, h); casting(ctx, P, 0, 0, w, h, 0, tall, sides(LEAD));
  line(ctx, [P(0, h, tall), P(w, h, tall), P(w, 0, tall)], '#dcebe8', 2);
  // Vent slots in the two motor housings.
  for (const u of [0.35, 1.25]) {
    casting(ctx, P, u - 0.04, 0.26, u + 0.44, 0.74, tall, tall + 3, sides(IRON));
    casting(ctx, P, u, 0.3, u + 0.4, 0.7, tall + 3, tall + 9, sides(YELLOW));
    for (let k = 0.1; k < 0.35; k += 0.075)
      line(ctx, [P(u + k, 0.39, tall + 9), P(u + k, 0.61, tall + 9)], '#624014', 2);
  }
  onSide(ctx, P, w, h, () => { ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 2; ctx.strokeRect(9, -tall + 14, 49, tall - 26); for (const y of [-104, -34]) { ctx.fillStyle = '#1c2628'; ctx.fillRect(6, y, 12, 14); } dot(ctx, 48, -68, 5, 9, '#d8a02c'); trefoil(ctx, 33, -92, 11, '#f2c040'); });
  onSide(ctx, P, w, h, () => {
    for (const y of [-104, -34]) {
      ctx.fillStyle = finish(ctx, [0, y], [0, y + 15], '#142727', '#9eb4a4', '#35433c');
      ctx.fillRect(5, y, 15, 13); stud(ctx, [12, y + 7]);
    }
    for (let y = -61; y < -38; y += 5) {
      line(ctx, [[23, y], [44, y]], '#121e1e', 3);
      line(ctx, [[23, y + 1.5], [44, y + 1.5]], '#68867c');
    }
  });
  wear(ctx, 71, 120); return s;
}
/** Inside: white tiles, very well lit. */
export const paintCellRoom = () => flat(CELL.win.w, CELL.win.h, (ctx) => {
  const { w, h } = CELL.win, g = ctx.createRadialGradient(w * 0.45, -14, 4, w * 0.45, -14, 90); g.addColorStop(0, '#d8ffb0'); g.addColorStop(0.45, '#86d878'); g.addColorStop(1, '#1e5a3a'); ctx.fillStyle = g; ctx.fillRect(0, -h, w, h);
  ctx.strokeStyle = 'rgba(10,60,40,.28)'; ctx.lineWidth = 1; for (let x = 11; x < w; x += 15) { ctx.beginPath(); ctx.moveTo(x, -h); ctx.lineTo(x, -13); ctx.stroke(); } for (let y = -h + 10; y < -13; y += 14) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
  ctx.fillStyle = 'rgba(16,70,46,.75)'; ctx.fillRect(0, -13, w, 13); ctx.fillStyle = '#b8f0a0'; ctx.fillRect(0, -13, w, 1.6); dot(ctx, 54, -4, 24, 3.4, 'rgba(8,40,26,.5)');
});
/** The front, over the window: lead round thick yellow glass, the grips the arms are worked by, what it says. */
export const paintCellFront = () => flat(CELL.w * FT, CELL.tall, (ctx) => {
  const { win, tall } = CELL, W = CELL.w * FT, x = win.x, y = -win.y - win.h;
  const steel = ctx.createLinearGradient(0, -tall, 0, 0);
  steel.addColorStop(0, '#344346'); steel.addColorStop(0.65, '#687b79'); steel.addColorStop(1, '#47675a');
  ctx.fillStyle = steel; ctx.fillRect(0, -tall, W, tall); ctx.fillStyle = 'rgba(225,250,245,.2)'; ctx.fillRect(0, -tall, W, 3);
  ctx.fillStyle = '#2a3336'; ctx.fillRect(x - 9, y - 7, win.w + 18, win.h + 14); ctx.fillStyle = '#d8a02c'; ctx.fillRect(x - 6, y - 4, win.w + 12, win.h + 8); ctx.fillStyle = '#7a5210'; ctx.fillRect(x - 2, y - 1, win.w + 4, win.h + 2);
  ctx.fillStyle = finish(ctx, [0, y - 5], [0, y + win.h + 5], '#956735', '#ffe2a2', '#8d622a', '#c38b38', '#fdd587');
  ctx.fillRect(x - 5, y - 4, win.w + 10, win.h + 8);
  ctx.clearRect(x, y, win.w, win.h); ctx.fillStyle = 'rgba(255,214,70,.17)'; ctx.fillRect(x, y, win.w, win.h);
  ctx.fillStyle = finish(ctx, [0, y], [0, y + win.h], '#24190da6', '#67360805', '#dcffb300', '#c5f79d35');
  ctx.fillRect(x, y, win.w, win.h);
  ctx.fillStyle = 'rgba(255,255,255,.2)'; for (const [a, b] of [[14, 13], [34, 5]]) { ctx.beginPath(); ctx.moveTo(x + a, y); ctx.lineTo(x + a + b, y); ctx.lineTo(x + a + b - 13, y + win.h); ctx.lineTo(x + a - 13 > x ? x + a - 13 : x, y + win.h); ctx.fill(); }
  for (let k = 0; k < 8; k++) for (const q of [y - 2, y + win.h + 2]) dot(ctx, x + 2 + k * 16.7, q, 1.6, 1.6, '#4a300c');
  for (const u of [6, W - 6]) for (const v of [-123, -76, -9]) stud(ctx, [u, v]);
  line(ctx, [[x, y + win.h + 4], [x + win.w, y + win.h + 4]], '#ffdd87', 1.8);
  fit(ctx, 'HOT CELL', W / 2, -tall + 9, 11, '#f2e7c8', 70);
  sign(ctx, 27, -38, 107, 33, [['SAMPLE 14', 13, C.red], ['DECLINED TO COMMENT', 11]]);
  for (const a of [18, 144]) { ctx.fillStyle = '#1b2325'; ctx.fillRect(a - 7, -38, 14, 10); line(ctx, [[a, -32], [a + 1, -17]], '#aebdc0', 5); dot(ctx, a + 1, -14, 6, 5, '#181c1c'); dot(ctx, a, -15.5, 3, 1.6, '#56646a'); }
  ctx.fillStyle = '#2a3336'; ctx.fillRect(0, -4, W, 4);
});
/** The bear: brown once, a little green now. His bow is on top, on its own. */
export function paintCellBear() {
  const { c, ctx } = fineCanvas(48, 50), L = '#ccbf6c', D = '#4f371d', x = 24;
  const F = finish(ctx, [11, 8], [33, 32], '#725027', '#bd9346', '#82602d', '#504022', '#8d9e42');
  for (const s of [-1, 1]) { dot(ctx, x + s * 12, 43, 8, 5.5, D); dot(ctx, x + s * 13, 42, 6, 4.4, L); dot(ctx, x + s * 13, 34, 4.4, 7.5, F, s * -0.5); dot(ctx, x + s * 10, 6.5, 5.2, 5.2, D); dot(ctx, x + s * 10, 7, 3, 3, L); }
  dot(ctx, x, 35, 12, 11, D); dot(ctx, x, 34.5, 11, 10.4, F); dot(ctx, x, 37, 7, 7.4, L); dot(ctx, x, 15, 14.5, 12, D); dot(ctx, x, 14.5, 13.5, 11.2, F); dot(ctx, x, 19, 6.4, 5, '#e4e49a'); dot(ctx, x, 16.6, 2.4, 1.7, '#2a1c10');
  for (let i = 0; i < 15; i++) {
    const a = Math.PI * i / 14;
    dot(ctx, x + 12.5 * Math.cos(a), 14 - 10 * Math.sin(a), 1.3, 1.3, i % 3 ? '#956e33' : '#d0a455');
  }
  line(ctx, [[20, 39], [24, 41], [28, 39]], '#927038', 1.1);
  // A repaired ear, worn paw pads and reflected light under the muzzle.
  for (const u of [-12, -10, -8]) line(ctx, [[x + u, 3], [x + u + 1, 6]], '#ebcf88', 1);
  for (const side of [-1, 1]) dot(ctx, x + side * 13, 42, 3.6, 2.7, '#937133');
  dot(ctx, x, 22.6, 3.5, 1, '#c6f097');
  for (const s of [-1, 1]) { dot(ctx, x + s * 5.6, 12.6, 1.9, 2.1, '#1c1408'); dot(ctx, x + s * 5.6 - 0.6, 11.9, 0.7, 0.7, '#fff'); } line(ctx, [[x - 2.6, 20.6], [x + 2.6, 20.6]], '#2a1c10', 1.2);
  return c;
}
export function paintBow() { const { c, ctx } = canvas(22, 12); ctx.fillStyle = '#7a1c10'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(11, 6); ctx.lineTo(11 + s * 10, 0.6); ctx.lineTo(11 + s * 10, 11.4); ctx.fill(); } ctx.fillStyle = '#dc4a30'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(11, 6); ctx.lineTo(11 + s * 9, 1.8); ctx.lineTo(11 + s * 9, 9.4); ctx.fill(); } dot(ctx, 11, 6, 2.6, 3, '#ffb090'); return c; }
/** One mechanical arm, hung from above: its elbow bends out to one side, its claw ends at (22, 78). */
export function paintArm(cup = false) {
  const { c, ctx } = canvas(48, 96), pts: Pt[] = [[22, 0], [22, 26], [32, 46], [22, 64]];
  line(ctx, pts, '#141c1c', 9); line(ctx, pts, '#8a9a9c', 6); line(ctx, pts.map(([x, y]) => [x - 1.4, y] as const), '#e4f0ee', 1.6);
  for (const [x, y] of [[22, 26], [32, 46], [22, 64]]) { dot(ctx, x, y, 6, 6, '#4a300c'); dot(ctx, x, y, 4.4, 4.4, '#e0a838'); dot(ctx, x, y, 1.6, 1.6, '#4a300c'); }
  for (const s of [-1, 1]) line(ctx, [[22, 67], [22 + s * 6, 72], [22 + s * 3, 79]], '#1c2626', 3.4);
  if (cup) { dot(ctx, 28.5, 84.5, 3.4, 3, '#b8a888'); dot(ctx, 28.2, 84.5, 1.6, 1.4, '#3a5a40'); ctx.fillStyle = '#f6eed6'; ctx.beginPath(); ctx.moveTo(14.5, 79); ctx.lineTo(28.5, 79); ctx.lineTo(26, 90); ctx.lineTo(17, 90); ctx.fill(); dot(ctx, 21.5, 79, 7, 2.2, '#c8bc98'); dot(ctx, 21.5, 79.2, 5.6, 1.5, '#7adf5a'); ctx.fillStyle = C.red; ctx.fillRect(16.2, 84, 11, 1.8); }
  return c;
}

// ---------- the rinse shower ----------

export const SHOWER = { back: 0.3, w: 1.5, h: 1.3, tall: 176, pad: 10, head: { u: 1.05, v: 0.65, z: 148 } };
export function paintShower() {
  const S = SHOWER, s = standing(S.w, S.h, S.tall, S.pad), { ctx } = s, P = s.P as P3, { head } = S;
  casting(ctx, P, 0.04, 0, S.back, S.h, 0, 126, ['#eef4e4', '#b0c4b4', '#cfe0d0']);
  onSide(ctx, P, S.back, S.h, () => {
    const W = S.h * FT, tile = 13;
    ctx.fillStyle = '#5f897d'; ctx.fillRect(0, -126, W, 126);
    const rand = rng(479);
    for (let u = 0; u < W; u += tile) for (let v = -117; v < 0; v += tile) {
      ctx.fillStyle = rand() > .22 ? '#b5d6c6' : '#9fbfb0';
      ctx.fillRect(u + 1, v, 12, 12);
      ctx.fillStyle = '#e0f5d9'; ctx.fillRect(u + 2, v + 10, 10, 1.6);
      ctx.fillStyle = '#35534355'; ctx.fillRect(u + 1, v, 1.4, 11);
    }
    ctx.fillStyle = finish(ctx, [0, -126], [0, 0], '#1c443c42', '#ffffff05', '#34745055', '#1a382ccc');
    ctx.fillRect(0, -126, W, 126);
    ctx.fillStyle = finish(ctx, [0, -126], [0, -117], '#533918', '#e6b357', '#fff1bc', '#5e4119');
    ctx.fillRect(0, -126, W, 9);
    for (const u of [3, W - 4]) {
      ctx.fillStyle = finish(ctx, [u - 3, 0], [u + 3, 0], '#38554c', '#dfe3bd', '#395449');
      ctx.fillRect(u - 3, -118, 6, 118);
      for (const v of [-109, -59, -13]) stud(ctx, [u, v], 1.5);
    }
    sign(ctx, 10, -116, W - 20, 56, [['RINSE.', 14, C.red], ['SMILE.', 14], ['REPEAT.', 14]]);
    pipe(ctx, [[30, -5], [30, -40], [61, -40], [61, -5]], 7);
    for (const [x, col] of [[30, C.red], [61, '#3676ac']] as const) {
      for (const v of [-22, -13]) line(ctx, [[x - 5, v], [x + 5, v]], '#364b42', 4);
      handwheel(ctx, x, -40, 10, col, -1);
    }
  });
  pipe(ctx, [P(0.24, head.v, 118), P(0.24, head.v, 170), P(head.u, head.v, 170), P(head.u, head.v, head.z + 6)], 9);
  for (const [u, z] of [[.24, 128], [.24, 161], [head.u, 157]]) drum(ctx, P, u, head.v, .092, z, z + 5, BRASS);
  const [x, y] = P(head.u, head.v, head.z - 2);
  dot(ctx, x, y, 17, 11, '#382811');
  dot(ctx, x, y - 3, 16, 10, finish(ctx, [x - 16, y], [x + 16, y], '#5d411e', '#ffe8a5', '#ae7736', '#45301c'));
  dot(ctx, x, y - 9, 8, 5, '#916629');
  dot(ctx, x, y + 3, 16, 9, '#ecc06c'); dot(ctx, x, y + 3, 14.4, 8, '#3d3925');
  for (const r of [5, 11]) for (let k = 0; k < r; k++) {
    const a = k * 2 * Math.PI / r;
    dot(ctx, x + r * Math.cos(a), y + 3 + r * .53 * Math.sin(a), 1.1, .85, '#f5e1aa');
  }
  for (let z = 164; z > 94; z -= 5) {
    const [u, v] = P(.92, head.v, z);
    dot(ctx, u, v, 1.8, 3.4, '#43361f'); dot(ctx, u - .3, v, 1, 2.1, '#f7dfa6');
  }
  const [hx, hy] = P(.92, head.v, 94);
  const handle: Pt[] = [[hx, hy], [hx - 7, hy + 10], [hx + 7, hy + 10], [hx, hy]];
  line(ctx, handle, '#482014', 5); line(ctx, handle, '#e64d2a', 3);
  line(ctx, [[hx - 5, hy + 11], [hx + 4, hy + 11]], '#ffb381', 1.1);
  wear(ctx, 31, 90); return s;
}
/** The tray he stands in: lies on the floor. */
export function paintTray() {
  const s = standing(1.2, 1.3, 10, 8), { ctx } = s, P = s.P as P3; casting(ctx, P, 0, 0, 1.2, 1.3, 0, 6, ['#dfeadc', '#9db3a2', '#6f887a']); poly(ctx, [P(0.08, 0.08, 6), P(1.12, 0.08, 6), P(1.12, 1.22, 6), P(0.08, 1.22, 6)], '#7fb09c'); poly(ctx, [P(0.08, 0.14, 5), P(1.06, 0.14, 5), P(1.06, 1.22, 5), P(0.08, 1.22, 5)], '#9ccdb6');
  const edge = [P(.08, .08, 6), P(1.12, .08, 6), P(1.12, 1.22, 6), P(.08, 1.22, 6)];
  ctx.beginPath(); for (const p of edge) ctx.lineTo(...p); ctx.closePath();
  ctx.fillStyle = finish(ctx, edge[0], edge[2], '#36554c', '#6da58e', '#9bd1ae', '#508572'); ctx.fill();
  line(ctx, [edge[3], edge[0], edge[1]], '#44645b', 4);
  line(ctx, [edge[1], edge[2], edge[3]], '#daefcd', 3.5);
  for (const v of [0.25, 0.4, 0.9, 1.05]) {
    line(ctx, [P(0.22, v, 5), P(0.96, v, 5)], '#648f82', 3);
    line(ctx, [P(0.22, v, 6), P(0.96, v, 6)], '#c6efdc', 1.6);
  }
  const [x, y] = P(0.7, 0.65, 5); dot(ctx, x, y, 13, 9, '#284238');
  dot(ctx, x, y - 1, 12, 8, finish(ctx, [x - 12, y], [x + 12, y], '#667b6c', '#f6edc3', '#466556'));
  dot(ctx, x, y - 1, 9, 6, '#486358'); for (let k = -2; k < 3; k++) line(ctx, [[x + k * 3.6, y - 4], [x + k * 3.6, y + 4]], '#14241e', 1.5); hazardEdge(ctx, P); return s;
}
function hazardEdge(ctx: Ctx, P: P3) { onFront(ctx, P, 1.3, () => hazard(ctx, 0, -6, 84, 6)); }
export function paintDrop() { const { c, ctx } = canvas(4, 26), g = ctx.createLinearGradient(0, 0, 0, 26); g.addColorStop(0, 'rgba(220,255,245,0)'); g.addColorStop(1, 'rgba(230,255,250,.95)'); ctx.fillStyle = g; ctx.fillRect(1, 0, 2, 26); return c; }

// ---------- the warm bench ----------

export const SEAT = { w: 0.62, h: 2.2, tall: 40, pad: 10, z: 26 };
export function paintSeat() {
  const s = standing(SEAT.w, SEAT.h, SEAT.tall, SEAT.pad), { ctx } = s, P = s.P as P3, z = SEAT.z; shade(ctx, P, 0, 0, SEAT.w, SEAT.h);
  // Three hot pipes under the slats, and what holds it up.
  poly(ctx, [P(0.5, 0.04), P(0.5, SEAT.h - 0.04), P(0.5, SEAT.h - 0.04, z - 4), P(0.5, 0.04, z - 4)], '#2a120a');
  for (const h of [5, 12, 19]) { const at = (o: number): Pt[] => [P(0.54, 0.08, h + o), P(0.54, SEAT.h - 0.08, h + o)]; line(ctx, at(0), '#6e2410', 7); line(ctx, at(0), '#d8522a', 4.6); line(ctx, at(1.4), '#ffc080', 1.5); }
  for (const v of [0.02, 1.04, SEAT.h - 0.16]) casting(ctx, P, 0.06, v, SEAT.w, v + 0.14, 0, z - 4, sides(IRON));
  for (const v of [.08, 1.11, 2.11]) {
    casting(ctx, P, .025, v - .09, .62, v + .09, 0, 4, sides(IRON));
    stud(ctx, P(.62, v, 11), 2.7);
  }
  for (let k = 0; k < 4; k++) casting(ctx, P, 0.02 + k * 0.155, 0, 0.145 + k * 0.155, SEAT.h, z - 5, z, ['#c08a54', '#7e5230', '#93623a']);
  for (let k = 0; k < 4; k++) {
    const u = 0.08 + k * 0.155;
    const grain = rng(911 + k);
    for (let i = 0; i < 13; i++) {
      const a = u + (grain() - .5) * .09, b = grain() * 1.7;
      line(ctx, [P(a, b, z), P(a + .01, b + .2, z), P(a, b + .39, z)], i % 3 ? '#633a1d60' : '#ffe8a581', .85);
    }
    line(ctx, [P(u + 0.05, 0, z), P(u + 0.05, SEAT.h, z)], '#ebb474', 1.4);
    line(ctx, [P(u, 0.3 + k * 0.12, z), P(u - 0.02, 1.4 + k * 0.13, z)], '#966135', 1);
    for (const v of [0.1, 1.11, 2.11]) stud(ctx, P(u, v, z), 1.4);
  }
  onSide(ctx, P, SEAT.w, SEAT.h, () => sign(ctx, 9, -z + 2, 68, 22, [['WARM SEATS', 13, C.red]]));
  wear(ctx, 17, 40); return s;
}

// ---------- the heavy suit ----------

export const SUIT = { w: 1.0, h: 1.1, tall: 166, pad: 10, cw: 124, ch: 152, visor: { x: 62, y: 39 }, meter: { x: 48, y: 68, w: 28, h: 7 } };
/** The stand: a low platform, a frame with a lamp on it, the charging lead. */
export function paintStand() {
  const s = standing(SUIT.w, SUIT.h, SUIT.tall, SUIT.pad), { ctx } = s, P = s.P as P3; shade(ctx, P, 0, 0, 1, 1.1);
  casting(ctx, P, 0, 0, 1, 1.1, 0, 11, sides(IRON)); onFront(ctx, P, 1.1, () => hazard(ctx, 0, -10, 70, 8)); onSide(ctx, P, 1, 1.1, () => hazard(ctx, 0, -10, 77, 8));
  for (const v of [0.08, 0.92]) casting(ctx, P, 0.06, v, 0.18, v + 0.1, 11, 156, sides(YELLOW)); casting(ctx, P, 0.06, 0.08, 0.18, 1.02, 148, 160, sides(YELLOW));
  return s;
}
/** A hanging lead apron over waxed canvas. The empty sleeves pull the yoke down. */
export function paintSuit() {
  const { c, ctx } = fineCanvas(SUIT.cw, SUIT.ch);
  const ink = '#101715', edge = '#94ca8a';
  const roll = (a: number, b: number, ...tones: string[]) => {
    const g = ctx.createLinearGradient(a, 0, b, 0);
    tones.forEach((tone, i) => g.addColorStop(i / (tones.length - 1), tone));
    return g;
  };
  const canvasCoat = (a: number, b: number) => roll(a, b, '#473622', '#b78840', '#897039', '#514629', '#26281b');
  const lead = (a: number, b: number) => roll(a, b, '#252f2c', '#68756a', '#48524c', '#343f39', '#1a241f');
  function panel(d: string, fill: string | CanvasGradient, width = 2) {
    const p = new Path2D(d);
    ctx.fillStyle = fill; ctx.fill(p);
    if (width) { ctx.strokeStyle = ink; ctx.lineWidth = width; ctx.stroke(p); }
  }
  function seam(d: string, colour: string, width = 1) {
    ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.stroke(new Path2D(d));
  }
  ctx.lineJoin = ctx.lineCap = 'round';
  // Low air pack, bunched knees, turned-out boots with separate welt and sole.
  panel('M30 69V32Q27 21 39 21H87Q99 19 97 34V79Z', lead(25, 99));
  panel('M32 86H91L95 112L91 117L94 131L68 134L61 108L55 136L28 132L26 119L30 115L26 109Z', canvasCoat(23, 97));
  for (const side of [-1, 1]) {
    ctx.save(); ctx.translate(61, side < 0 ? 1 : -2); ctx.scale(side, 1);
    panel('M5 116L31 113L32 129Q46 132 45 141L44 145Q28 151 6 146L4 140L7 130Z', lead(-2, 46));
    panel('M5 139Q24 144 45 139V145Q31 151 6 146Z', '#171c18', 1);
    seam('M7 142Q28 147 44 141M9 121L25 119M21 132Q32 128 39 135', edge, 1.4);
    seam('M10 129L28 124L15 124M12 113L28 110M12 118L29 115', ink, 2.5);
    seam('M12 110L23 108', '#ddb967', 2);
    ctx.restore();
  }
  // One dropped shoulder, lined rubber gauntlets and curled fingers.
  for (const side of [-1, 1]) {
    ctx.save(); ctx.translate(61, side < 0 ? 0 : 4); ctx.scale(side, 1);
    panel('M14 37Q39 33 48 49L53 64L50 70L54 76L51 80L52 91L32 94L28 69Z', canvasCoat(25, 55));
    panel('M27 51L42 59L50 57L42 64L36 63L45 69L34 67L48 77L33 72Z', '#392f20', 0);
    seam('M32 44Q44 43 48 58M37 65L48 70M40 77L49 79', '#e0b665', 1.5);
    seam('M30 52Q39 61 50 59M35 81L46 74', ink, 1.4);
    panel('M31 80L54 83L50 100Q54 109 48 118L41 120L37 116L37 110Q31 112 32 106L36 98Z', lead(31, 54));
    seam('M34 85L52 88M38 99L48 97M37 110L40 105M41 116L42 110M45 116L47 109', ink, 2);
    seam('M35 87L50 90M39 118L45 118L49 114', edge, 1.3);
    ctx.restore();
  }
  // Weighted wrap with a lapped edge, broad webbing and a tarnished buckle.
  panel('M35 42Q61 34 91 47L89 72L86 82L92 106Q64 115 30 105L36 79L31 62Z', lead(28, 93));
  panel('M34 53L80 59L77 81L81 108Q54 112 30 105L36 79Z', lead(23, 84), 1.4);
  seam('M34 103Q53 109 78 106L75 87M37 61L40 77', '#abb48d', 1.3);
  seam('M34 105Q54 113 91 106', edge, 1.6);
  panel('M34 77Q61 84 87 78L88 86Q63 93 34 85Z', '#4e3520');
  seam('M36 79Q56 85 85 80', '#bc9155', 1.5);
  panel('M48 80L62 81V90L47 89Z', '#bb9456', 1.4);
  seam('M51 84L59 85', ink, 3);
  trefoil(ctx, 48, 97, 7, '#deb34f');
  seam('M63 93L72 91M61 96L69 94M67 102L74 100', '#212d28', 1.8);
  // Deep hood and the folded skirt of the neck seal.
  panel('M40 41L42 25Q44 8 62 8Q81 7 84 27L85 44L96 54Q72 71 28 52Z', canvasCoat(34, 91));
  seam('M44 29Q46 10 62 11M39 46L33 51L47 55', '#f3cd80', 2);
  seam('M56 11L57 23M74 15L78 27M42 46L37 51M43 53Q57 61 84 54', '#3b3223', 2);
  seam('M30 53Q61 70 94 54', ink, 5);
  seam('M31 54Q65 70 92 55', '#819681', 1.6);
  const { x, y } = SUIT.visor;
  ctx.save(); ctx.translate(x, y);
  panel('M-21 -11Q-4 -18 19 -12L21 9Q7 18 -20 12Z', roll(-21, 21, '#704e26', '#e7c580', '#765025', '#b3904f'), 2.4);
  panel('M-17 -8Q0 -13 15 -9L16 7Q1 12 -16 9Z', roll(-18, 16, '#16322a', '#091412', '#08110e'), 3);
  seam('M-14 -6Q-5 -9 12 -7M-12 -3L-14 2', '#8eac94', 1.4);
  seam('M-13 7Q0 9 14 5', '#458c65', 2);
  for (const u of [-19, 18]) for (const v of [-9, 9]) dot(ctx, u, v, 1.2, 1.2, ink);
  ctx.restore();
  // Corrugated air line from a single brass coupling to the hip.
  const hose = 'M80 49C101 56 97 96 83 96L80 94';
  seam(hose, ink, 9); seam(hose, '#535644', 5);
  ctx.lineCap = 'butt'; ctx.setLineDash([1.4, 2.4]); seam(hose, '#9b916c', 5);
  ctx.setLineDash([]); ctx.lineCap = 'round';
  dot(ctx, 81, 50, 6, 7, ink); dot(ctx, 81, 49, 4, 5, '#b18842'); dot(ctx, 82, 49, 2, 3, ink);
  const { x: mx, y: my, w, h } = SUIT.meter;
  ctx.fillStyle = ink; ctx.fillRect(mx - 3, my - 3, w + 6, h + 6);
  ctx.fillStyle = '#1c2c22'; ctx.fillRect(mx, my, w, h);
  seam('M46 74V66H76M38 96L40 92M70 17L72 20M23 52L20 56', '#b3ac87', 1.3);
  seam('M28 134L34 132M30 136L33 135M83 128L88 127M35 117L39 116M41 102L44 103M64 105L69 104', '#acac8b', 1.2);
  seam('M23 55L26 53M21 59L25 57M99 60L102 63M72 23L76 21M64 14L67 13', '#674320', 1.6);
  seam('M17 92L21 91M102 96L105 97M38 69L41 71M66 99L70 98', '#87957a', 1.5);
  wear(ctx, 97, 760); return c;
}
export const paintSuitSign = (ctx: Ctx, w: number, h: number) => { sign(ctx, 0, 0, w - 3, h - 4, [['BATTERY LASTS', 12], ['200 YEARS', 16, C.red], ['20 MINUTES IF WORN', 11]]); };

// ---------- the night desk ----------

export const DESK = { w: 1.7, h: 0.8, tall: 96, pad: 10, top: 46, clock: { u: 0.86, v: 0.3, z: 51, w: 50, h: 25 }, bird: { u: 0.36, v: 0.6 }, button: { u: 0.6, v: 0.36 } };
export function paintDesk() {
  const D = DESK, s = standing(D.w, D.h, D.tall, D.pad), { ctx } = s, P = s.P as P3, z = D.top; shade(ctx, P, 0, 0, D.w, D.h);
  casting(ctx, P, 0.05, 0.05, D.w - 0.05, D.h - 0.05, 0, z - 4, sides(STEEL)); casting(ctx, P, 0, 0, D.w, D.h, z - 4, z, ['#8c6a44', '#5e4026', '#4a321e']);
  onFront(ctx, P, D.h - 0.05, () => { sign(ctx, 5, -z + 5, 87, 39, [['PRESS EVERY', 10], ['108 MINUTES', 12, C.red], ['NOBODY REMEMBERS WHY', 9.5]]); for (const y of [-z + 8, -z + 24]) { ctx.fillStyle = '#386258'; ctx.fillRect(94, y, 18, 14); ctx.strokeStyle = '#16302a'; ctx.lineWidth = 1.4; ctx.strokeRect(94, y, 18, 14); ctx.fillStyle = '#e8c878'; ctx.fillRect(100, y + 5, 6, 2.4); } });
  line(ctx, [P(0, D.h, z), P(D.w, D.h, z), P(D.w, 0, z)], '#e0b677', 1.6);
  for (const h of [12, 17, 22, 27]) line(ctx, [P(D.w - 0.05, 0.2, h), P(D.w - 0.05, 0.6, h)], '#102e26', 2);
  for (let i = 0; i < 6; i++)
    line(ctx, [P(.12, .12 + i * .11, z), P(1.63, .12 + i * .11, z)], '#5238206b', 1.1);
  dot(ctx, ...P(.38, .54, z), 16, 9, '#331d1270');
  dot(ctx, ...P(1.18, .31, z), 30, 12, '#291d12aa', .48);
  // The clock's case, on its feet; the log and a mug; the button on its box.
  casting(ctx, P, D.clock.u - 0.05, 0.06, D.w - 0.08, D.clock.v, z, z + 38, ['#dfe6d6', '#3a4844', '#1c2624']);
  onFront(ctx, P, D.clock.v, () => {
    ctx.fillStyle = finish(ctx, [0, -z - 38], [0, -z], '#b6aa79', '#243830', '#55715e', '#181e18');
    ctx.fillRect(57, -z - 37, 56, 34);
    for (const u of [59, 111]) stud(ctx, [u, -z - 34], 1.6);
  });
  for (let u = 0.98; u < 1.5; u += 0.09)
    line(ctx, [P(u, 0.12, z + 38), P(u, 0.24, z + 38)], '#465953', 2);
  dot(ctx, ...P(1.5, 0.55, z), 11, 6, '#593e28');
  poly(ctx, [P(0.95, 0.46, z + 1), P(1.28, 0.46, z + 1), P(1.28, 0.72, z + 1), P(0.95, 0.72, z + 1)], '#f4ecd2'); for (let k = 0; k < 4; k++) line(ctx, [P(0.99, 0.5 + k * 0.05, z + 1), P(1.22, 0.5 + k * 0.05, z + 1)], '#8a9a94', 0.9); line(ctx, [P(1.16, 0.74, z + 2), P(1.34, 0.58, z + 2)], '#c8432b', 1.8);
  dot(ctx, ...P(1.61, 0.55, z + 9), 5, 5, '#e8dcc0');
  dot(ctx, ...P(1.61, 0.55, z + 9), 2.5, 2.5, '#493622');
  drum(ctx, P, 1.5, 0.55, 0.08, z, z + 13, ['#a89a78', '#e8dcc0', '#fffaf0'], '#6ad04a');
  drum(ctx, P, D.button.u, D.button.v, 0.13, z, z + 9, IRON);
  wear(ctx, 53, 60); return s;
}
export function paintButton(down = false) { const { c, ctx } = fineCanvas(20, 16), y = down ? 9 : 6; dot(ctx, 10, 10, 8, 5.4, '#4a120a'); ctx.fillStyle = '#a02c1a'; ctx.fillRect(2.4, y, 15.2, 10 - y); dot(ctx, 10, 10, 7.6, 5, '#a02c1a'); dot(ctx, 10, y, 7.6, 5, '#ee5a3c'); dot(ctx, 8, y - 1.4, 3, 1.4, 'rgba(255,230,215,.8)'); return c; }
/** The bird's stand, and the bird: glass and brass, its hinge at (14, 34). */
export function paintBirdStand() { const { c, ctx } = fineCanvas(26, 30); dot(ctx, 13, 25, 11, 4.4, '#4a300c'); dot(ctx, 13, 23.6, 10.4, 4, '#d8a848'); for (const s of [-1, 1]) line(ctx, [[13 + s * 6, 23], [13 + s * 3, 3]], '#8a5e1c', 2.6); return c; }
export const BIRD = { w: 34, h: 60, x: 14, y: 36 };
export function paintBird() {
  const { c, ctx } = fineCanvas(BIRD.w, BIRD.h), x = 14; line(ctx, [[x, 14], [x, 48]], '#5e8c80', 4.6); line(ctx, [[x - 0.8, 14], [x - 0.8, 48]], '#d8fff0', 1.8);
  dot(ctx, x, 50, 8, 8.4, '#7a1c10'); dot(ctx, x, 50, 7, 7.4, finish(ctx, [8, 46], [20, 55], '#ffb57a', '#dd4226', '#732215')); dot(ctx, x - 2.4, 47, 2, 2.6, 'rgba(255,240,230,.85)');
  dot(ctx, x, 12, 7, 6.6, '#5e3e12'); dot(ctx, x, 12, 6.1, 5.8, '#e8c878'); ctx.fillStyle = '#c8842c'; ctx.beginPath(); ctx.moveTo(x + 5, 9.4); ctx.lineTo(x + 17, 13); ctx.lineTo(x + 5, 15); ctx.fill(); dot(ctx, x + 2.4, 10.6, 1.5, 1.6, '#14100a');
  ctx.fillStyle = '#16201c'; ctx.fillRect(x - 8, 4.6, 16, 2.4); ctx.fillRect(x - 5, -1, 10, 6); ctx.fillStyle = C.red; ctx.fillRect(x - 5, 3, 10, 1.8); dot(ctx, x, 36, 2.6, 2.6, '#5e3e12'); return c;
}
/** The clock's face: minutes and seconds, on flaps. */
export function drawClock(ctx: Ctx, s: string) {
  const { w, h } = DESK.clock; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height); ctx.setTransform(HW / FT, HH / FT, 0, 1, 0, h); ctx.fillStyle = '#0c1210'; ctx.fillRect(0, -h, w, h);
  const x = [2, 11, 20, 32.5, 41.5]; [...s.replace(':', '')].forEach((d, k) => { ctx.fillStyle = k < 3 ? finish(ctx, [0, -h], [0, 0], '#4d5d55', '#101712', '#364338') : finish(ctx, [0, -h], [0, 0], '#b34126', '#52130e', '#842a19'); ctx.fillRect(x[k], -h + 3, 8, h - 6); text(ctx, d, x[k] + 4, -h / 2 + 0.8, 13.5, '#fff4d8'); ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(x[k], -h / 2 - 0.5, 8, 1); }); for (const y of [-9, -16]) dot(ctx, 30.2, y, 1.1, 1.3, '#fff4d8'); ctx.restore();
}

// ---------- the pool's other plate ----------

export function paintDepth() {
  const w = 128, h = 40, { c, ctx } = fineCanvas(w * HW / FT, h + w * HH / FT); ctx.setTransform(HW / FT, -HH / FT, 0, 1, 0, w * HH / FT);
  ctx.fillStyle = '#2a1e12'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#efe2c0'; ctx.fillRect(3, 3, w - 6, h - 6); ctx.strokeStyle = C.red; ctx.lineWidth = 1.6; ctx.strokeRect(6, 6, w - 12, h - 12); fit(ctx, 'DEPTH: 12 M', w / 2, 14.5, 12, C.teal, w - 20); fit(ctx, 'OCCUPANT: 9 M', w / 2, 27.5, 12, C.red, w - 20); return c;
}

// ---------- only to look at ----------

export const PUMPS = { w: 1.5, h: 1.75, tall: 122, pad: 12 };
export function paintPumps() {
  const s = standing(PUMPS.w, PUMPS.h, PUMPS.tall, PUMPS.pad), { ctx } = s, P = s.P as P3; shade(ctx, P, 0, 0, PUMPS.w, PUMPS.h); casting(ctx, P, 0, 0, PUMPS.w, PUMPS.h, 0, 15, sides(IRON));
  pipe(ctx, [P(0.02, 0.45, 100), P(0.35, 0.45, 100), P(0.35, 0.45, 30)], 14); pipe(ctx, [P(0.02, 1.3, 100), P(0.35, 1.3, 100), P(0.35, 1.3, 30)], 14);
  for (const v of [0.45, 1.28]) {
    for (const h of [45, 84]) {
      drum(ctx, P, .35, v, .14, h, h + 6, IRON);
      band(ctx, ...P(.35, v, h + 3), 11, 3, '#9b8352');
    }
    pipe(ctx, [P(0.35, v, 26), P(0.9, v, 26)], 15); drum(ctx, P, 0.92, v, 0.37, 15, 34, STEEL); drum(ctx, P, 0.92, v, 0.4, 34, 39, BRASS); drum(ctx, P, 0.92, v, 0.23, 39, 50, IRON); drum(ctx, P, 0.92, v, 0.31, 50, 88, RUST);
    const [x, y] = P(0.92, v, 0); for (let k = -4; k < 5; k++) line(ctx, [[x + k * 5, y - 52 + Math.sqrt(1 - (k / 5) ** 2) * 16], [x + k * 5, y - 86 + Math.sqrt(1 - (k / 5) ** 2) * 16]], 'rgba(40,14,6,.55)', 1.6);
    drum(ctx, P, 0.92, v, 0.33, 88, 92, IRON); drum(ctx, P, 0.92, v, 0.18, 92, 99, IRON);
    band(ctx, x, y - 38, 30, 3, '#ad8641');
    band(ctx, x, y - 53, 24, 3, '#582e17');
    band(ctx, x, y - 87, 24, 4, '#48574c');
    dot(ctx, x, y - 99, 10, 7, '#1d2d28');
    for (const i of [-1, 0, 1]) line(ctx, [[x - 6, y - 99 + i * 3], [x + 6, y - 99 + i * 3]], '#829b8f', 1.4);
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4;
      stud(ctx, [x + 22 * Math.cos(a), y - 92 + 15 * Math.sin(a)], 1.6);
    }
  }
  onFront(ctx, P, PUMPS.h, () => { sign(ctx, 5, -40, 94, 35, [['COOLANT', 14, '#225422'], ['NOT LEMONADE', 11.5]]); }); wear(ctx, 83, 150); return s;
}

export const CRANE = { w: 0.6, h: 0.6, tall: 214, pad: 10, z: 198 };
export function paintMast() {
  const s = standing(CRANE.w, CRANE.h, CRANE.tall, CRANE.pad), { ctx } = s, P = s.P as P3; shade(ctx, P, 0, 0, 0.6, 0.6); casting(ctx, P, 0, 0, 0.6, 0.6, 0, 14, sides(IRON)); casting(ctx, P, 0.13, 0.13, 0.47, 0.47, 14, 186, sides(YELLOW));
  onFront(ctx, P, 0.47, () => { hazard(ctx, 9, -34, 24, 18); ctx.fillStyle = 'rgba(70,40,6,.55)'; for (let y = -172; y < -44; y += 20) { ctx.beginPath(); ctx.moveTo(12, y + 14); ctx.lineTo(21, y); ctx.lineTo(30, y + 14); ctx.fill(); } }); onSide(ctx, P, 0.47, 0.47, () => { for (let y = -170; y < -20; y += 13) { ctx.fillStyle = '#e8c878'; ctx.fillRect(4, y, 16, 2.6); } });
  for (const u of [.09, .51]) for (const v of [.09, .51]) stud(ctx, P(u, v, 14), 2.5);
  for (const u of [.145, .45]) line(ctx, [P(u, .47, 37), P(u, .47, 171)], '#6e4a19', 2);
  onSide(ctx, P, .47, .47, () => {
    for (const x of [4, 20]) line(ctx, [[x, -173], [x, -37]], '#443013', 3);
    for (let y = -170; y < -38; y += 13) line(ctx, [[4, y + 2], [20, y + 2]], '#241911', 1.4);
  });
  for (const h of [35, 172]) {
    casting(ctx, P, 0.1, 0.1, 0.5, 0.5, h, h + 7, sides(IRON));
    for (const u of [0.16, 0.44]) stud(ctx, P(u, 0.5, h + 3));
  }
  drum(ctx, P, 0.3, 0.3, 0.26, 186, 200, IRON); drum(ctx, P, 0.3, 0.3, 0.12, 200, 210, YELLOW); wear(ctx, 29, 70); return s;
}
/** The arm, from the mast's head to over the core: `dx`, `dy` on the screen. */
export function paintJib(dx: number, dy: number) {
  const pad = 26, { c, ctx } = canvas(dx + pad * 2 + 20, Math.abs(dy) + pad * 2), x0 = pad + 20, y0 = dy < 0 ? c.height - pad : pad, at = (k: number, up = 0): Pt => [x0 + dx * k, y0 + dy * k - up], tip = 5, deep = 15, up = (k: number) => deep + (tip - deep) * k;
  line(ctx, [at(-0.06, 7), at(0, 7)], '#1c2624', 24); line(ctx, [at(0, 0), at(1, 0)], '#5e3e12', 7); line(ctx, [at(0, 0.8), at(1, 0.8)], '#d8a02c', 4.6); line(ctx, [at(0, deep), at(1, tip)], '#5e3e12', 5); line(ctx, [at(0, deep + 0.8), at(1, tip + 0.8)], '#ffe08a', 2.6);
  for (let k = 0; k < 14; k++) line(ctx, [at(k / 14, k % 2 ? up(k / 14) : 0), at((k + 1) / 14, k % 2 ? 0 : up((k + 1) / 14))], '#a8741c', 2.4);
  line(ctx, [at(0, -3), at(1, -3)], '#332610', 2);
  for (const k of [.16, .48, .8]) {
    line(ctx, [at(k, -3), at(k, up(k))], '#503513', 4);
    line(ctx, [at(k, -2), at(k, up(k))], '#e2ac48', 2);
  }
  for (let k = 0; k < 14; k += 2) stud(ctx, at(k / 14), 1.6);
  dot(ctx, ...at(1, 1), 8, 8, '#1c2624'); dot(ctx, ...at(1, 1), 4, 4, '#e8c878'); return { c, ox: x0 / c.width, oy: y0 / c.height };
}
export const ROD = { w: 18, h: 66 };
export function paintLongRod() { const { c, ctx } = canvas(ROD.w, ROD.h), g = ctx.createLinearGradient(0, 14, 0, 66); g.addColorStop(0, '#f4ffe0'); g.addColorStop(0.5, '#c8ff8a'); g.addColorStop(1, '#58d878'); ctx.fillStyle = '#23302b'; ctx.fillRect(3, 6, 12, 8); ctx.fillStyle = '#e8c878'; ctx.fillRect(6, 0, 6, 7); for (const x of [3.5, 7.6, 11.7]) { ctx.fillStyle = g; ctx.fillRect(x, 14, 3, 48); } for (const y of [26, 42, 60]) { ctx.fillStyle = finish(ctx, [2, y], [16, y], '#22312b', '#d6cd96', '#465a4f'); ctx.fillRect(2.5, y, 13, 3.4); } return c; }

export const RODS = { w: 3.1, h: 0.8, tall: 50, pad: 10 };
export function paintRods() {
  const s = standing(RODS.w, RODS.h, RODS.tall, RODS.pad), { ctx } = s, P = s.P as P3; shade(ctx, P, 0, 0, RODS.w, RODS.h); casting(ctx, P, 0, 0, RODS.w, RODS.h, 0, 16, sides(STEEL)); poly(ctx, [P(0.06, 0.06, 16), P(3.04, 0.06, 16), P(3.04, 0.74, 16), P(0.06, 0.74, 16)], '#0e2219');
  const rods = (z: number, vs: number[]) => { for (const v of vs) { line(ctx, [P(0.16, v, z), P(2.94, v, z)], '#1c4a30', 9); line(ctx, [P(0.16, v, z + 1), P(2.94, v, z + 1)], '#8cf07a', 6); line(ctx, [P(0.16, v, z + 2.6), P(2.94, v, z + 2.6)], '#f4ffdc', 2.2); for (const u of [0.16, 1.55, 2.94]) {
    const [x, y] = P(u, v, z + 1);
    dot(ctx, x, y, 5.3, 5.9, '#332611');
    dot(ctx, x, y - 1, 4.4, 5.4, finish(ctx, [x - 5, y], [x + 5, y], '#6c4214', '#ffe2a0', '#967530'));
    if (u > 2) dot(ctx, x + 1, y, 2.5, 3.4, '#c9ff84');
  } } };
  rods(20, [0.16, 0.33, 0.5, 0.66]); rods(28, [0.25, 0.42, 0.58]); for (const u of [0.55, 2.4]) { casting(ctx, P, u, 0, u + 0.1, 0.06, 16, 36, sides(YELLOW)); casting(ctx, P, u, 0, u + 0.1, RODS.h, 34, 38, sides(YELLOW)); casting(ctx, P, u, 0.74, u + 0.1, RODS.h, 0, 38, sides(YELLOW)); }
  for (const u of [0.6, 2.45]) {
    line(ctx, [P(u, 0.06, 38), P(u, 0.74, 38)], '#ffecaa', 2);
    for (const z of [8, 30]) stud(ctx, P(u, RODS.h, z));
  }
  onFront(ctx, P, RODS.h, () => { sign(ctx, 59, -26, 98, 24, [['FRESH TODAY', 14, C.red]]); }); wear(ctx, 61, 70); return s;
}

export const CASK = { w: 1.2, h: 1.2, tall: 76, pad: 10 };
export function paintCask() {
  const s = standing(1.2, 1.2, CASK.tall, CASK.pad), { ctx } = s, P = s.P as P3; shade(ctx, P, 0, 0, 1.2, 1.2); casting(ctx, P, 0.02, 0.02, 1.18, 1.18, 4, 24, sides(IRON)); for (const [u, v] of [[0.2, 1.18], [1, 1.18], [1.18, 0.2]]) dot(ctx, ...P(u, v, 5), 5, 5, '#0c100e');
  drum(ctx, P, 0.6, 0.6, 0.46, 24, 58, LEAD); for (const z of [31, 40, 49]) band(ctx, ...P(.6, .6, z), 36, 4, '#54685f'); drum(ctx, P, 0.6, 0.6, 0.42, 58, 64, YELLOW); drum(ctx, P, 0.6, 0.6, 0.3, 64, 68, LEAD); for (let k = 0; k < 10; k++) { const a = k * 0.628; stud(ctx, P(0.6 + 0.37 * Math.cos(a), 0.6 + 0.37 * Math.sin(a), 65), 2.1); }
  onSide(ctx, P, 1.18, 1.18, () => {
    for (const x of [11, 62]) {
      ctx.fillStyle = '#12201d'; ctx.fillRect(x - 5, -21, 15, 15);
      ctx.fillStyle = '#547169'; ctx.fillRect(x - 3, -17, 11, 10);
      stud(ctx, [x + 2, -12], 2);
    }
    hazard(ctx, 24, -19, 31, 9);
  });
  const [x, y] = P(0.6, 0.6, 66); dot(ctx, x, y - 2, 20, 14, '#35463d');
  dot(ctx, x, y - 3, 17, 12, '#849990');
  for (const t of [-1, 1]) {
    line(ctx, [[x + t * 26, y - 6], [x + t * 23, y - 15], [x + t * 18, y - 11]], '#27332f', 5);
    line(ctx, [[x + t * 26, y - 7], [x + t * 23, y - 15], [x + t * 18, y - 11]], '#c3b387', 2);
  }
  trefoil(ctx, x, y - 2, 9, '#f2c040'); onFront(ctx, P, 1.18, () => sign(ctx, 2, -31, 79, 29, [['SPENT FUEL', 11, C.red], ['STILL QUITE KEEN', 9.5]])); wear(ctx, 41, 70); return s;
}

type Barrel = [u: number, v: number, z: number, col: 0 | 1 | 2, says?: string];
export const DRUMS: { w: number; h: number; tall: number; all: Barrel[] }[] = [
  { w: 1.75, h: 1.05, tall: 118, all: [[0.34, 0.3, 0, 1], [0.95, 0.3, 0, 0], [0.6, 0.32, 48, 0], [0.36, 0.76, 0, 2], [0.98, 0.76, 0, 0], [1.46, 0.5, 0, 1]] },
  { w: 0.95, h: 0.95, tall: 58, all: [[0.3, 0.3, 0, 2], [0.68, 0.64, 0, 0, 'LABEL TO FOLLOW']] },
];
export function paintDrums(k: number) {
  const { w, h, tall, all } = DRUMS[k], s = standing(w, h, tall, 10), { ctx } = s, P = s.P as P3, T: Tones[] = [YELLOW, STEEL, RUST]; shade(ctx, P, 0, 0, w, h);
  for (const [u, v, z, c, says] of all) {
    const [x, y] = P(u, v, z), [dark, mid, hi] = T[c];
    drum(ctx, P, u, v, .27, z, z + 46, T[c], dark);
    for (const q of [2, 15, 31, 45]) band(ctx, x, y - q, 21, 2.8, mid);
    dot(ctx, x, y - 47, 22, 15.3, finish(ctx, [x - 22, y], [x + 22, y], dark, hi, mid, dark));
    dot(ctx, x, y - 47, 19.5, 13.5, dark);
    dot(ctx, x, y - 46, 18.5, 12, finish(ctx, [x, y - 58], [x, y - 34], dark, mid, hi));
    for (const n of [-15, -12, 14]) {
      line(ctx, [[x + n, y - 32], [x + n + 1, y - 24 + n % 5]], '#632a185e', 2);
    }
    stud(ctx, [x - 10, y - 45], 2.5); dot(ctx, x + 8, y - 49, 3, 2.4, '#23271e');
    if (says) {
      ctx.fillStyle = '#302913'; ctx.fillRect(x - 21, y - 24, 42, 25);
      ctx.fillStyle = '#fff1ce'; ctx.fillRect(x - 20, y - 23, 40, 23);
      lettering(ctx, 'LABEL', x, y - 17, 10, C.red, 37);
      lettering(ctx, 'TO FOLLOW', x, y - 6, 9, '#102f2a', 37);
    } else trefoil(ctx, x, y - 8, 8, c === 0 ? '#ffe08a' : '#f2c040');
  }
  wear(ctx, 7 + k, 80); return s;
}
/** Flat on the floor: a puddle that glows, a coil of hose, a dropped glove. */
export function paintMess(k: number) {
  const { c, ctx } = canvas(110, 78), x = 55, y = 39;
  if (k === 0) { const g = ctx.createRadialGradient(x, y, 4, x, y, 46); g.addColorStop(0, 'rgba(225,255,170,.95)'); g.addColorStop(1, 'rgba(100,230,110,.75)'); for (const [a, b, rx, ry] of [[0, 0, 34, 17], [-22, 8, 17, 9], [24, -8, 15, 8], [38, 9, 5, 3]]) dot(ctx, x + a, y + b, rx, ry, g); dot(ctx, x - 10, y - 5, 9, 2.6, 'rgba(255,255,255,.7)', -0.2); }
  else if (k === 1) { for (const [col, w] of [['#101a16', 7], ['#a8522c', 4.6], ['#e8a070', 1.4]] as const) { ctx.strokeStyle = col; ctx.lineWidth = w; for (const r of [14, 21, 28]) { ctx.beginPath(); ctx.ellipse(x, y - (28 - r) * 0.2, r, r * 0.7, 0, 0, 7); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(x + 27, y + 4); ctx.quadraticCurveTo(x + 40, y + 18, x + 50, y + 8); ctx.stroke(); } }
  else { dot(ctx, x, y + 3, 15, 7, 'rgba(0,0,0,.35)'); for (const a of [-0.7, -0.35, 0, 0.35]) dot(ctx, x + 11 + Math.cos(a) * 5, y + Math.sin(a) * 14, 7.5, 2.8, '#d8a02c', a * 0.7); dot(ctx, x, y, 12, 7.5, '#e8b440'); ctx.fillStyle = '#c8432b'; ctx.fillRect(x - 19, y - 6, 10, 12); }
  return c;
}
