import { fineCanvas } from './fine';
import { C, text } from './decor';
import { type Pt, box, canvas, poly, standing } from './draw';
import { HH, HW } from './iso';
import { bottleCap } from './mine';

// What the Vault is furnished with, all drawn in code: the glass case of retired caps, the old
// terminal, the viewing bench, and the safe-deposit box somebody lives in. Few things, in dark
// steel and brass, like the columns.

type Ctx = CanvasRenderingContext2D;
type Proj = (u: number, v: number, z?: number) => Pt;
const STEEL: [string, string, string] = ['#33413f', '#24302f', '#18211f'], BRASS: [string, string, string] = ['#e0b45a', '#b8892e', '#8a6420'];

/** Reflected light across a curved or brushed surface. */
export function sheen(ctx: Ctx, x: number, y: number, dx: number, dy: number, ...colors: string[]) {
  const g = ctx.createLinearGradient(x, y, x + dx, y + dy);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}

function line(ctx: Ctx, pts: Pt[], col: string, width = 1) {
  ctx.strokeStyle = col; ctx.lineWidth = width; ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath(); for (const p of pts) ctx.lineTo(...p); ctx.stroke();
}
const dot = (ctx: Ctx, x: number, y: number, rx: number, ry: number, col: string) => { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); };
function shade(ctx: Ctx, P: Proj, w: number, h: number) {
  ctx.save(); ctx.shadowBlur = 7; ctx.shadowColor = 'rgba(0,0,0,.7)';
  poly(ctx, [P(0, 0), P(w + 0.06, 0), P(w + 0.06, h + 0.06), P(0, h + 0.06)], 'rgba(0,0,0,.4)'); ctx.restore();
}
/** Draw on a face that looks right (u = const), from its left end at v: x along it at 70 a tile, y down from the floor line. */
function onSide(ctx: Ctx, P: Proj, u: number, v: number, draw: () => void) {
  const [x, y] = P(u, v, 0);
  ctx.save(); ctx.transform(HW / 70, -HH / 70, 0, 1, x, y); draw(); ctx.restore();
}

// ---------- the retired caps ----------

/** A long glass case on a steel plinth: three steps of caps, every stack the same height, one place kept free. */
export function paintCase(w: number, h: number) {
  const s = standing(w, h, 104, 10), { ctx, P } = s, floor = 32, top = 98;
  shade(ctx, P, w, h);
  box(ctx, P, 0, 0, w, h, 0, 4, BRASS);
  box(ctx, P, 0.03, 0.03, w - 0.03, h - 0.03, 4, floor - 3, STEEL);
  box(ctx, P, 0, 0, w, h, floor - 3, floor, BRASS);
  poly(ctx, [P(0.05, 0.05, floor), P(w - 0.05, 0.05, floor), P(w - 0.05, h - 0.05, floor), P(0.05, h - 0.05, floor)], '#12302c');
  // The back edges of the glass, then what's inside.
  for (const [u, v] of [[0.03, 0.03], [w - 0.03, 0.03], [0.03, h - 0.03]] as const) line(ctx, [P(u, v, floor), P(u, v, top)], '#8a6420', 2);
  const steps = [[0.08, 0.32, 24], [0.32, 0.56, 12], [0.56, 0.82, 0]] as const;
  for (const [i, [a, b, up]] of steps.entries()) {
    if (up) box(ctx, P, a, 0.1, b, h - 0.1, floor, floor + up, ['#24564c', '#1b443c', '#143630']);
    for (let k = 0; k < 8; k++) {
      const v = 0.24 + k * 0.246, [x, y] = P((a + b) / 2, v, floor + up);
      if (i === 2 && k === 5) { dot(ctx, x, y, 6.5, 4, '#0c201d'); continue; } // (his place is kept)
      dot(ctx, x + 1.5, y + 1, 8, 4.6, 'rgba(0,0,0,.45)');
      const gold = sheen(ctx, x - 7, y, 14, 0, '#64370f', '#f7d574', '#ac671a', '#603514');
      for (let n = 0; n < 6; n++) {
        const yy = y - n * 2.6;
        ctx.fillStyle = gold; ctx.fillRect(x - 6.6, yy - 2.6, 13.2, 2.6);
        ctx.fillStyle = '#ffe9a985'; for (let r = -6; r <= 6; r += 3) ctx.fillRect(x + r, yy - 2.6, 1, 1.9);
      }
      bottleCap(ctx, x, y - 6 * 2.6, 6.6, true, 0.4, 0.6);
    }
  }
  // The glass: barely there, a light across each side; the brass that holds it.
  poly(ctx, [P(0.03, h - 0.03, floor), P(w - 0.03, h - 0.03, floor), P(w - 0.03, h - 0.03, top), P(0.03, h - 0.03, top)], 'rgba(170,225,215,.09)');
  poly(ctx, [P(w - 0.03, h - 0.03, floor), P(w - 0.03, 0.03, floor), P(w - 0.03, 0.03, top), P(w - 0.03, h - 0.03, top)], 'rgba(170,225,215,.06)');
  poly(ctx, [P(0.03, 0.03, top), P(w - 0.03, 0.03, top), P(w - 0.03, h - 0.03, top), P(0.03, h - 0.03, top)], 'rgba(190,235,225,.10)');
  for (const [v, d] of [[1.62, 0.16], [1.36, 0.06], [0.5, 0.1]] as const) poly(ctx, [P(w - 0.03, v, top - 3), P(w - 0.03, v - d, top - 3), P(w - 0.03, v - d + 0.34, floor + 2), P(w - 0.03, v + 0.34, floor + 2)], 'rgba(235,255,250,.13)');
  for (const [u, v] of [[w - 0.03, 0.03], [w - 0.03, h - 0.03], [0.03, h - 0.03]] as const) line(ctx, [P(u, v, floor), P(u, v, top)], '#c8983a', 2.4);
  const rim = [P(0.02, 0.02, top), P(w - 0.02, 0.02, top), P(w - 0.02, h - 0.02, top), P(0.02, h - 0.02, top), P(0.02, 0.02, top)];
  line(ctx, rim, '#8a6420', 4); line(ctx, rim, '#e8bc5a', 2);
  line(ctx, rim.slice(1, 4), '#fff1b0', 0.9);
  for (const v of [0.03, h - 0.03]) line(ctx, [P(w - 0.03, v, floor), P(w - 0.03, v, top)], '#ffe4a0', 0.9);
  // Its plate. Keep both lines clear of the pool of gold light.
  onSide(ctx, P, w - 0.03, h, () => {
    const mid = h * 35;
    ctx.fillStyle = '#100f09'; ctx.fillRect(4, -29, 2 * mid - 8, 25);
    ctx.fillStyle = sheen(ctx, 5, -27, 132, 12, '#c58a34', '#ffe69a', '#e1a748', '#ffda7a');
    ctx.fillRect(5, -28, 2 * mid - 10, 23);
    text(ctx, 'RETIRED CAPS', mid, -21, 12, '#100d06');
    text(ctx, 'THANK YOU FOR YOUR SERVICE', mid, -10.5, 8, '#100d06');
  });
  return s;
}

// ---------- the terminal ----------

/** Where its screen is on it: from (u, v) leftmost, `z` its top; w×h flat px. */
export const SCREEN = { u: 0.6, v: 0.79, z: 91, w: 48, h: 36 };

export function paintTerminal(w: number, h: number) {
  const s = standing(w, h, 104, 10), { ctx, P } = s;
  shade(ctx, P, w, h);
  box(ctx, P, 0, 0, w, h, 0, 4, BRASS);
  box(ctx, P, 0.04, 0.04, w - 0.04, h - 0.04, 4, 42, STEEL);
  onSide(ctx, P, w - 0.04, h, () => {
    ctx.fillStyle = sheen(ctx, 0, -40, 12, 35, '#101b1b', '#3a514b', '#152422');
    ctx.fillRect(4, -41, 55, 36);
    ctx.strokeStyle = '#658279'; ctx.strokeRect(6, -39, 51, 32);
  });
  // A desk of keys, tipped toward whoever is using it.
  box(ctx, P, 0, 0, w, h, 42, 46, BRASS);
  poly(ctx, [P(0.04, 0.04, 46), P(w - 0.02, 0.04, 46), P(w - 0.02, h - 0.04, 46), P(0.04, h - 0.04, 46)], '#1a2624');
  for (let a = 0; a < 2; a++) for (let k = 0; k < 9; k++) { const [x, y] = P(0.66 + a * 0.075, 0.12 + k * 0.082, 47); dot(ctx, x, y + 0.8, 2.3, 1.5, '#0a100f'); dot(ctx, x, y, 2.1, 1.3, k === 3 && a ? C.red : '#e6dcc0'); }
  // The head: an old rounded set, vents on its side, a warning on it.
  box(ctx, P, 0.06, 0.06, 0.6, h - 0.06, 46, 99, ['#4f7a70', '#33584f', '#264740']);
  box(ctx, P, 0.06, 0.06, 0.6, h - 0.06, 96, 99, ['#5f8c80', '#c0902e', '#a87a28']);
  line(ctx, [P(0.06, h - 0.06, 99), P(0.6, h - 0.06, 99), P(0.6, 0.06, 99)], '#ffdf8a', 1.4);
  line(ctx, [P(0.06, h - 0.06, 95), P(0.6, h - 0.06, 95)], '#122a25', 2);
  for (let z = 58; z < 84; z += 5) line(ctx, [P(0.14, h - 0.06, z - 1), P(0.4, h - 0.06, z - 1)], '#769a90', 1.4);
  for (let z = 58; z < 84; z += 5) line(ctx, [P(0.14, h - 0.06, z), P(0.4, h - 0.06, z)], '#14211e', 1.6);
  onSide(ctx, P, 0.6, h, () => {
    ctx.fillStyle = '#0c1614'; ctx.beginPath(); ctx.roundRect(5, -94, 53, 41, 6); ctx.fill();
    ctx.strokeStyle = sheen(ctx, 0, -95, 0, 43, '#0a1818', '#456b5c', '#96bf99');
    ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#d8a848'; ctx.fillRect(15, -51.5, 30, 4); ctx.fillStyle = C.glow; ctx.fillRect(50, -51, 3, 3);
  });
  // A trefoil on its front, below.
  onSide(ctx, P, w - 0.04, h, () => {
    ctx.translate(31, -23); ctx.fillStyle = '#e0a838'; ctx.beginPath(); ctx.arc(0, 0, 12, 0, 7); ctx.fill(); ctx.fillStyle = '#1a1a14';
    for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + Math.PI + k * Math.PI * 2 / 3; ctx.beginPath(); ctx.arc(0, 0, 9.5, a - 0.52, a + 0.52); ctx.arc(0, 0, 3.4, a + 0.52, a - 0.52, true); ctx.fill(); }
    ctx.beginPath(); ctx.arc(0, 0, 2, 0, 7); ctx.fill();
  });
  return s;
}

/** A flat drawing leant onto a face that looks right. Its left top corner is at (0, `down`). */
export function leanRight(flat: HTMLCanvasElement) {
  const down = flat.width * HH / 70, { c, ctx } = fineCanvas(flat.width * HW / 70, flat.height + down);
  ctx.setTransform(HW / 70, -HH / 70, 0, 1, 0, down); ctx.drawImage(flat, 0, 0);
  ctx.setTransform(1, 0, 0, 1, 0, 0); // (it's drawn on again as it is)
  return { c, down };
}

// ---------- the bench ----------

/** Half of the viewing bench (it's two, side by side, so whoever passes sorts in depth): steel, brass, a worn green pad. */
export function paintBenchHalf(w: number, h: number) {
  const s = standing(w, h, 32, 10), { ctx, P } = s;
  shade(ctx, P, w - 0.06, h);
  box(ctx, P, 0.12, 0.05, w - 0.12, h - 0.03, 0, 14, ['#4a5c58', '#3a4a47', '#2a3634']);
  box(ctx, P, 0, 0, w, h, 14, 18, BRASS);
  box(ctx, P, 0.03, 0.02, w - 0.03, h - 0.02, 18, 24, ['#3f7a62', '#2b5a48', '#1f4437']);
  line(ctx, [P(0.05, h - 0.02, 24), P(w - 0.04, h - 0.02, 24), P(w - 0.03, 0.04, 24)], '#8cc4a0', 1);
  // Rolled leather edges and a recessed seam, following the seat plane.
  const [x, y] = P(0, 0, 24);
  ctx.save(); ctx.transform(HW, HH, -HW, HH, x, y);
  ctx.fillStyle = sheen(ctx, 0, 0.02, 0, h - 0.04, '#15382e', '#51876b', '#437b60', '#659574', '#214637');
  ctx.fillRect(0.03, 0.02, w - 0.06, h - 0.04);
  ctx.lineWidth = 0.016; ctx.strokeStyle = '#254c3c'; ctx.strokeRect(0.08, 0.065, w - 0.16, h - 0.13);
  ctx.restore();
  line(ctx, [P(0, h, 17), P(w, h, 17)], '#ffdc7a');
  line(ctx, [P(0.12, h - 0.03, 12), P(w - 0.12, h - 0.03, 12)], '#101d1c', 3);
  return s;
}

// ---------- the box somebody lives in ----------

/** One deposit box: not quite shut, a light on inside; or open, and the bear in it with his book and torch. */
export function paintLodger(ctx: Ctx, w: number, h: number, open: boolean) {
  ctx.fillStyle = '#12201d'; ctx.fillRect(0, 0, w, h);
  if (!open) {
    ctx.fillStyle = '#ffd070'; ctx.fillRect(w - 5, 3, 3, h - 6);
    ctx.fillStyle = sheen(ctx, 0, 0, 8, h, '#94afa2', '#486961'); ctx.fillRect(2, 2, w - 8, h - 4); ctx.fillStyle = 'rgba(225,250,240,.35)'; ctx.fillRect(2, 2, w - 8, 1.5); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(2, h - 4, w - 8, 2);
    ctx.fillStyle = '#d8b060'; ctx.fillRect(4, 5, 25, 12); text(ctx, '1957', 16, 11, 10, '#2a1a08'); dot(ctx, w - 13, h / 2, 3.4, 3.4, '#d8b060'); ctx.fillStyle = '#1a1208'; ctx.fillRect(w - 13.7, h / 2 - 0.5, 1.4, 3);
    return;
  }
  const g = ctx.createRadialGradient(w * 0.62, h * 0.55, 2, w * 0.62, h * 0.55, w * 0.62); g.addColorStop(0, '#ffe9a0'); g.addColorStop(0.5, '#c08a38'); g.addColorStop(1, '#3a2410');
  ctx.fillStyle = g; ctx.fillRect(3, 3, w - 6, h - 6);
  // The door, swung back on its left.
  ctx.fillStyle = '#4c6a63'; ctx.fillRect(0, 0, 7, h); ctx.fillStyle = '#8fb0a6'; ctx.fillRect(5.5, 0, 1.5, h);
  const x = w * 0.54, y = h - 5;
  dot(ctx, x, y - 8, 14, 10, '#703514');
  // A dark silhouette and cream muzzle keep the face readable through the wall projection.
  for (const side of [-1, 1]) {
    const ear = x + side * 11;
    dot(ctx, ear, 10, 6, 6, '#391c10'); dot(ctx, ear, 10, 4.6, 4.6, '#eea250');
    dot(ctx, ear, 10, 2.8, 2.8, '#703514');
  }
  dot(ctx, x, 20, 15, 13, '#391c10');
  ctx.fillStyle = sheen(ctx, x, 8, -5, 22, '#ffcc72', '#ce7539', '#88441e');
  ctx.beginPath(); ctx.ellipse(x, 20, 13.5, 11.8, 0, 0, 7); ctx.fill();
  dot(ctx, x, 25, 7, 5, '#ffe2a3'); dot(ctx, x, 23.5, 3, 2, '#241509');
  line(ctx, [[x - 2, 18], [x + 2, 18]], '#321809', 2);
  for (const side of [-1, 1]) {
    const eye = x + side * 6;
    dot(ctx, eye, 18, 5.3, 5.3, '#412212'); dot(ctx, eye, 18, 4, 4, '#ffde8c');
    dot(ctx, eye, 18.6, 2.5, 2.7, '#180e07'); dot(ctx, eye + 0.7, 17.5, 0.9, 0.9, '#fff');
  }
  // His book, and the torch hung over it.
  poly(ctx, [[x - 12, y - 11], [x, y - 8], [x, y + 1], [x - 12, y - 2]], '#f6ecd0'); poly(ctx, [[x + 12, y - 11], [x, y - 8], [x, y + 1], [x + 12, y - 2]], '#e4d6b0');
  for (let k = 0; k < 3; k++) for (const s of [-1, 1]) line(ctx, [[x + s * 10, y - 8 + k * 2.6], [x + s * 2, y - 6 + k * 2.6]], 'rgba(70,50,30,.6)', 0.7);
  for (const s of [-1, 1]) dot(ctx, x + s * 11.5, y - 4, 3.2, 3.6, '#cf9150');
  ctx.fillStyle = '#b3321c'; ctx.fillRect(w - 8, 3, 5, 9); ctx.fillStyle = '#d8d8d0'; ctx.fillRect(w - 9, 11, 7, 3);
}
