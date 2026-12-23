import { fineCanvas } from './fine';
import { bear, bevel, bolt, metal } from './tunnelFinish';
import { C, text } from './decor';
import { box, canvas, onFront, poly, rng, standing } from './draw';
import { HH, HW } from './iso';
import { type Ctx, type Proj, dot, line, plate, rivets, shade } from './mineThings';
import { FT, gauge } from './works';

// What the Cooling Tunnel is furnished with, all drawn in code: the water recycler and its empty slot,
// the ice and what's in it, the bear between the two pipes, the frozen Glow-Colas, the lunch tins.
// Positions and behaviour are in src/coolingLife.ts.

type Tones = [string, string, string];
const STEEL: Tones = ['#b8c8c6', '#6f8a8c', '#465c60'];
/** Draw on a face that looks along +gx: x along it from its near end at 70 a tile, y down from the floor line. */
function onSide(ctx: Ctx, P: Proj, u: number, v1: number, draw: () => void) { const [x, y] = P(u, v1, 0); ctx.save(); ctx.transform(HW / FT, -HH / FT, 0, 1, x, y); draw(); ctx.restore(); }

// ---------- the water recycler ----------

export const WATER = { w: 0.78, h: 0.28, tall: 166, pad: 10, days: { x: 0.39, z: 58 } };
export function paintRecycler() {
  const { w, h, tall, pad } = WATER, s = standing(w, h, tall, pad), { ctx, P } = s, W = w * FT, m = W / 2;
  shade(ctx, P, 0, 0, w, h); box(ctx, P, 0, 0, w, h, 0, 8, ['#3c4a50', '#2a363b', '#1c2529']); box(ctx, P, 0.02, 0, w - 0.02, h - 0.02, 8, tall, STEEL);
  onFront(ctx, P, h - 0.02, () => {
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(2, -tall, W - 4, 2); rivets(ctx, 6, W - 6, -tall + 5, 10.5); rivets(ctx, 6, W - 6, -13, 10.5);
    ctx.fillStyle = C.teal; ctx.fillRect(5, -tall + 11, W - 10, 14); plate(ctx, 'WATER RECYCLER', m, -tall + 18.6, 8, '#f0d9a0', W - 16);
    bevel(ctx, 5, -tall + 11, W - 10, 14, false);
    bevel(ctx, 2, -tall, W - 4, tall - 9, false);
    // The slot: made for a chip, holding a bottle cap and some tape.
    ctx.fillStyle = '#2a363b'; ctx.fillRect(9, -136, W - 18, 32); ctx.fillStyle = '#0c1214'; ctx.fillRect(12, -133, W - 24, 26);
    ctx.fillStyle = '#c8983a'; for (let x = 15; x < W - 15; x += 4) { ctx.fillRect(x, -133, 2, 4); ctx.fillRect(x, -111, 2, 4); }
    line(ctx, [[14, -120], [20, -124], [m - 6, -120]], '#d8553a', 1.6); line(ctx, [[W - 14, -118], [W - 20, -114], [m + 6, -119]], '#5aa8dc', 1.6);
    dot(ctx, m, -120, 7, 7, '#5e3e12'); dot(ctx, m, -120.4, 6, 6, '#e0a838'); dot(ctx, m - 1.6, -122, 2.4, 2, '#ffe9b0'); ctx.save(); ctx.translate(m, -119); ctx.rotate(-0.3); ctx.fillStyle = 'rgba(240,232,204,.85)'; ctx.fillRect(-13, -2.4, 26, 4.8); ctx.restore();
    bevel(ctx, 9, -136, W - 18, 32);
    // The notice, and the days on their little window (drawn on top: `paintDays`).
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(6, -98, W - 10, 56); ctx.fillStyle = '#f6ecd0'; ctx.fillRect(4, -100, W - 8, 56); ctx.strokeStyle = C.red; ctx.lineWidth = 1.4; ctx.strokeRect(6, -98, W - 12, 52);
    plate(ctx, 'WATER CHIP', m, -90, 11, C.teal, W - 16); plate(ctx, 'ON ORDER.', m, -79, 10, C.red, W - 16); plate(ctx, 'DELIVERY:', m, -69, 7.6, C.teal, W - 18); plate(ctx, 'DAYS', m, -50, 7, C.teal, W - 18);
    bevel(ctx, 4, -100, W - 8, 56);
    ctx.fillStyle = '#243c42'; ctx.fillRect(6, -41, W - 12, 21);
    bevel(ctx, 6, -41, W - 12, 21, false);
    gauge(ctx, 14, -30, 6.4, 0.12); gauge(ctx, W - 14, -30, 6.4, 0.7); dot(ctx, m, -30, 3.4, 3.4, '#2a363b');
  });
  onSide(ctx, P, w - 0.02, h - 0.02, () => {
    for (const z of [20, 108]) for (let i = 0; i < 7; i++) {
      ctx.fillStyle = '#22353c'; ctx.fillRect(3, -z - i * 5, 12, 3);
      ctx.fillStyle = '#9daead'; ctx.fillRect(3, -z - i * 5 + 3, 12, 1);
    }
  });
  return s;
}
/** The days left, sheared like the front they're on; `k`: how far the last digit has turned over to 149 (0 to 1). */
export function paintDays(k: number) {
  const { c, ctx } = fineCanvas(32, 38); ctx.transform(HW / FT, HH / FT, 0, 1, 16, 19); ctx.fillStyle = '#10201c'; ctx.fillRect(-15, -6.6, 30, 13.2);
  const old = '150', now = '149'; for (let i = 0; i < 3; i++) { const x = -10 + i * 10, turn = old[i] === now[i] ? 0 : k; ctx.save(); ctx.beginPath(); ctx.rect(x - 4.6, -5.6, 9.2, 11.2); ctx.clip(); ctx.fillStyle = '#f6ecd0'; ctx.fillRect(x - 4.6, -5.6, 9.2, 11.2); text(ctx, old[i], x, 0.6 - turn * 12, 9.6, C.teal); if (turn) text(ctx, now[i], x, 12.6 - turn * 12, 9.6, C.teal); ctx.restore(); }
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(-15, -0.4, 30, 0.8); return c;
}

// ---------- the ice ----------

export const ICE = { w: 0.64, h: 0.66, tall: 88, pad: 14, eye: { u: 0.64, v: 0.4, z: 62 } };
/** A clear block on a pallet, something with too many arms in the middle of it, and advice on two sides. */
export function paintIce() {
  const { w, h, tall, pad } = ICE, s = standing(w, h, tall, pad), { ctx, P } = s, rand = rng(83), z0 = 8;
  shade(ctx, P, 0, 0, w, h); for (const v of [0.02, h / 2 - 0.05, h - 0.12]) box(ctx, P, 0, v, w, v + 0.1, 0, 4, ['#a87a4c', '#805634', '#5c3d24']); box(ctx, P, 0, 0, w, h, 4, z0, ['#b8885a', '#8a5c34', '#5c3d24']);
  const A = 0.04, B = w - 0.04, D = h - 0.04;
  poly(ctx, [P(A, D, z0), P(B, D, z0), P(B, D, tall), P(A, D, tall)], '#8fc8dc'); poly(ctx, [P(B, A, z0), P(B, D, z0), P(B, D, tall), P(B, A, tall)], '#6aa8c4'); poly(ctx, [P(A, A, tall), P(B, A, tall), P(B, D, tall), P(A, D, tall)], '#dff4fb');
  // The guest: a lump, a lot of limbs, all of it out of focus.
  ctx.save(); ctx.beginPath(); for (const p of [P(A, D, z0), P(B, D, z0), P(B, A, z0), P(B, A, tall), P(B, D, tall), P(A, D, tall)]) ctx.lineTo(...p); ctx.clip(); ctx.filter = 'blur(1.6px)';
  const [cx, cy] = P(B, D, 48), ink = 'rgba(14,44,62,.72)'; dot(ctx, cx + 3, cy - 6, 17, 20, ink); dot(ctx, cx - 9, cy - 1, 12, 13, ink);
  for (const [a, b, c2, d] of [[-10, 4, -30, -16], [-14, 10, -32, 14], [6, 12, 2, 36], [14, 6, 30, 22], [14, -12, 31, -26], [-4, 12, -16, 34], [2, -22, -10, -36]]) { ctx.strokeStyle = ink; ctx.lineCap = 'round'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(cx + a, cy + b); ctx.quadraticCurveTo(cx + a * 1.9, cy + b * 0.4, cx + c2, cy + d); ctx.stroke(); }
  ctx.filter = 'none'; ctx.restore();
  // Two refraction planes over the silhouette and a pocket of clearer ice near the eye.
  for (const face of [false, true]) {
    const glass = () => {
      const width = (face ? D - A : B - A) * FT;
      ctx.fillStyle = metal(ctx, 0, -tall, width, 55, face
        ? ['#21799880', '#99ddee24', '#06456480'] : ['#fcffff99', '#76cbea33', '#cbf7ff70']);
      ctx.fillRect(0, -tall, width, tall - z0);
      poly(ctx, [[2, -86], [14, -86], [width - 3, -39], [width - 3, -25]], '#e2faff35');
      for (let i = 0; i < 17; i++) {
        const u = 3 + rand() * (width - 6), v = -82 + rand() * 44, r = 0.5 + rand() * 1.5;
        dot(ctx, u, v, r, r * 1.4, '#18485d66');
        dot(ctx, u - 0.2, v - 0.6, r * 0.7, r, '#edffffcc');
      }
      line(ctx, [[width - 6, -88], [width - 12, -77], [width - 10, -74], [width - 13, -67]], '#eaffffc9', 1.2);
      line(ctx, [[width - 12, -77], [width - 20, -74]], '#dcffffaf');
    };
    if (face) onSide(ctx, P, B, D, glass); else onFront(ctx, P, D, glass);
  }
  poly(ctx, [P(A, A, tall), P(B, A, tall), P(B, D, tall), P(0.42, 0.34, tall)], '#98d2e5');
  line(ctx, [P(A, A, tall), P(0.28, 0.37, tall), P(0.25, D, tall)], '#fff', 1.6);
  // Frost at the edges, cracks, a shine; then the advice.
  for (let n = 0; n < 420; n++) { const side = rand() < 0.5, k = rand(), e = rand() ** 2.4, z = rand() < 0.5 ? z0 + rand() * (tall - z0) : rand() < 0.5 ? z0 + e * 16 : tall - e * 14, t = rand() < 0.5 ? e * 0.3 : 1 - e * 0.3, [x, y] = side ? P(A + (B - A) * (rand() < 0.6 ? t : k), D, z) : P(B, A + (D - A) * (rand() < 0.6 ? t : k), z); dot(ctx, x, y, 0.6 + rand() * 1.5, 0.6 + rand() * 1.5, `rgba(244,252,255,${0.15 + rand() * 0.4})`); }
  line(ctx, [P(A + 0.05, D, tall - 8), P(A + 0.16, D, tall - 26), P(A + 0.12, D, tall - 34)], 'rgba(255,255,255,.8)', 1.2); line(ctx, [P(B, A + 0.14, 60), P(B, A + 0.05, 42)], 'rgba(255,255,255,.55)', 1.1);
  line(ctx, [P(A, D, tall), P(B, D, tall), P(B, A, tall)], '#f6fdff', 2); line(ctx, [P(B, D, z0), P(B, D, tall)], 'rgba(255,255,255,.75)', 1.6);
  for (const [draw, a, b] of [[(f: () => void) => onFront(ctx, P, D, f), 'DO NOT', 'DEFROST.'], [(f: () => void) => onSide(ctx, P, B, D, f), 'SEE', 'LAST TIME.']] as [(f: () => void) => void, string, string][]) draw(() => { ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(6, -33, 35, 22); ctx.fillStyle = '#f6ecd0'; ctx.fillRect(5, -35, 35, 22); ctx.strokeStyle = C.red; ctx.lineWidth = 1; ctx.strokeRect(6.4, -33.6, 32.2, 19.2); plate(ctx, a, 22.5, -28.4, 8.6, C.teal, 28); plate(ctx, b, 22.5, -18.8, 8.6, C.red, 29); });
  return s;
}
/** The one eye: amber, a slot for a pupil, `look` from -1 to 1. */
export function paintEye(look: number) { const { c, ctx } = canvas(26, 20); dot(ctx, 13, 10, 11, 8, 'rgba(6,24,34,.9)'); const g = ctx.createRadialGradient(13 + look * 3, 10, 1, 13, 10, 10); g.addColorStop(0, '#fff2a0'); g.addColorStop(0.6, '#ffb42e'); g.addColorStop(1, '#a84e10'); dot(ctx, 13, 10, 9, 6.4, g); dot(ctx, 13 + look * 4.4, 10, 1.8, 5.6, '#180c04'); dot(ctx, 10 + look * 4, 7.4, 1.4, 1.2, '#fff');
  dot(ctx, 13, 10, 11, 8, metal(ctx, 4, 3, 13, 13, ['#abf1ffb3', '#80c9e322', '#20547670']));
  line(ctx, [[5, 5], [9, 8], [12, 14]], '#defaff91', 1.4);
  line(ctx, [[17, 4], [22, 10]], '#e8ffffaa', 1);
  return c; }

// ---------- the bear ----------

export const COSY = { w: 58, h: 84 };
/** Sitting on the cold pipe, leaning on the hot one: scarlet and dripping above, blue and iced below. He sits 22 px above his bottom edge. */
export function paintCosy() {
  const { w, h } = COSY, { c, ctx } = fineCanvas(w, h), x = w / 2;
  bear(ctx, x, true);
  for (const [dx, dy] of [[-15, 15], [14, 24], [-12, 28]]) { ctx.fillStyle = '#c8f0ff'; ctx.beginPath(); ctx.moveTo(x + dx, dy - 5); ctx.quadraticCurveTo(x + dx + 4, dy + 1, x + dx, dy + 2.6); ctx.quadraticCurveTo(x + dx - 4, dy + 1, x + dx, dy - 5); ctx.fill(); }
  for (const [dx, l] of [[-16, 6], [-11, 9], [-6, 5], [5, 7], [10, 10], [15, 5]]) { ctx.fillStyle = '#eefaff'; ctx.beginPath(); ctx.moveTo(x + dx - 2, 73); ctx.lineTo(x + dx + 2, 73); ctx.lineTo(x + dx, 73 + l); ctx.fill(); }
  for (let k = 0, rand = rng(5); k < 34; k++) dot(ctx, x - 16 + rand() * 32, 56 + rand() * 20, 0.6 + rand(), 0.6 + rand(), 'rgba(250,254,255,.75)');
  return c;
}
/** An enamel tag on a pipe, its lines of words. Flat; `lane` shears it. */
export function paintTag(lines: [string, number, string?][], w: number, h: number) {
  const { c, ctx } = fineCanvas(w * HW / FT + 2, h + 4 + w * HH / FT); ctx.transform(HW / FT, HH / FT, 0, 1, 0, 0);
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(2, 3, w - 2, h - 1); ctx.fillStyle = '#2a1e12'; ctx.fillRect(0, 0, w - 2, h - 2); ctx.fillStyle = '#f2e7c8'; ctx.fillRect(1.6, 1.6, w - 5.2, h - 5.2);
  bevel(ctx, 1, 1, w - 4, h - 4);
  const all = lines.reduce((a, l) => a + l[1] * 1.25, 0); let at = (h - 2) / 2 - all / 2; for (const [s, z, col] of lines) { plate(ctx, s, w / 2 - 1, at + z * 0.7, z, col ?? C.teal, w - 9); at += z * 1.25; } return c;
}

// ---------- on the pipes ----------

export const COLA = { w: 62, h: 62 };
/** Three bottles, set in a drift of ice. Upright: the drift hides the pipe's curve. */
export function paintColas() {
  const { w, h } = COLA, { c, ctx } = fineCanvas(w, h), rand = rng(19), K = HH / HW;
  [12, 30, 48].forEach((x, k) => {
    const y = 34 + (x - 30) * K, tilt = [-0.12, 0.05, 0.16][k]; ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
    ctx.fillStyle = '#143a24'; ctx.beginPath(); ctx.moveTo(-3, -30); ctx.lineTo(3, -30); ctx.lineTo(3.4, -20); ctx.quadraticCurveTo(7.4, -15, 7.4, -9); ctx.lineTo(7.4, 10); ctx.lineTo(-7.4, 10); ctx.lineTo(-7.4, -9); ctx.quadraticCurveTo(-7.4, -15, -3.4, -20); ctx.fill();
    const g = ctx.createLinearGradient(-6, 0, 6, 0); g.addColorStop(0, '#58c850'); g.addColorStop(0.35, '#c8ff8a'); g.addColorStop(1, '#3a9a48'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-1.9, -28); ctx.lineTo(1.9, -28); ctx.lineTo(2.3, -19.6); ctx.quadraticCurveTo(6.2, -14.4, 6.2, -9); ctx.lineTo(6.2, 9); ctx.lineTo(-6.2, 9); ctx.lineTo(-6.2, -9); ctx.quadraticCurveTo(-6.2, -14.4, -2.3, -19.6); ctx.fill();
    ctx.fillStyle = '#f2f4e6'; ctx.fillRect(-6.2, -8, 12.4, 9); text(ctx, 'GLOW', 0, -3, 5, C.teal); ctx.fillStyle = C.red; ctx.fillRect(-6.2, 0, 12.4, 1.2);
    dot(ctx, 0, -30.4, 3.8, 2.2, '#5e3e12'); dot(ctx, 0, -31, 3.4, 1.8, '#f0b848'); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(-4.6, -13, 1.6, 20);
    ctx.fillStyle = metal(ctx, -6, 0, 12, 0, ['#214c3777', '#ffffff2e', '#003018aa']);
    ctx.fillRect(-6, -12, 12, 20);
    line(ctx, [[-1, -28], [-1, -20], [-4, -15]], '#efffde', 1.2);
    for (const u of [-2, 2]) dot(ctx, u, 4 + u, 1, 1.4, '#e2fffdcc'); ctx.restore();
  });
  for (let k = 0; k < 60; k++) { const x = rand() * w, y = 41 + (x - 30) * K + (rand() - 0.35) * 10; dot(ctx, x, Math.min(h - 3, y), 2 + rand() * 4, 1.6 + rand() * 3, rand() < 0.4 ? '#c4e2ee' : '#f2fbff'); }
  return c;
}
/** Somebody's lunch, warming: two tins, a mug, an egg in a pan. */
export function paintLunch() {
  const { c, ctx } = fineCanvas(84, 84), K = HH / HW, at = (x: number, draw: () => void) => { ctx.save(); ctx.translate(x, 18 + x * K); draw(); ctx.restore(); };
  const tin = (a: string, b: string, name: string) => () => { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(-9, 2, 21, 4); ctx.transform(1, K, 0, 1, 0, 0); poly(ctx, [[-10,-12], [-6,-18], [13,-18], [10,-12]], '#ded3ae');
    poly(ctx, [[10,-12], [13,-18], [13,-3], [10,4]], '#43261b');
    line(ctx, [[-4,-16], [-3,-19], [3,-19], [4,-16]], '#302820', 1.6);
    ctx.fillStyle = b; ctx.beginPath(); ctx.roundRect(-10, -12, 20, 16, 2.5); ctx.fill(); ctx.fillStyle = a; ctx.beginPath(); ctx.roundRect(-9, -11, 18, 7, 2); ctx.fill(); ctx.fillStyle = '#f2e7c8'; ctx.fillRect(-7, -3.4, 14, 6); bevel(ctx, -9, -11, 18, 7, false);
    bolt(ctx, 0, -5, 1.2); plate(ctx, name, 0, 0, 4.8, C.teal, 12); };
  at(13, tin('#d86a4a', '#9a3a24', 'LEN')); at(35, tin('#6fa898', '#38685c', 'BEANS'));
  at(54, () => { dot(ctx, 0, 1, 7, 3, 'rgba(0,0,0,.35)'); ctx.fillStyle = '#efe2c0'; ctx.fillRect(-5, -10, 10, 11); ctx.fillStyle = C.teal; ctx.fillRect(-5, -5, 10, 2);
    ctx.fillStyle = metal(ctx, -5, 0, 10, 0, ['#75412e77', '#fff9', '#3d241999']);
    ctx.fillRect(-5, -10, 10, 11); dot(ctx, 0, -10, 5, 2, '#c8b88e'); dot(ctx, 0, -9.8, 4, 1.4, '#5a3418'); ctx.strokeStyle = '#efe2c0'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(6, -5, 3, -1.4, 1.4); ctx.stroke(); });
  at(72, () => { line(ctx, [[4, -3], [11, -9]], '#1c2220', 3); dot(ctx, 0, 0, 11, 5.4, '#141a18'); dot(ctx, 0, -1, 10.8, 5, '#b7a580'); dot(ctx, 0, -1.4, 10, 4.6, '#38423e'); dot(ctx, -0.6, -1.8, 6.6, 3, '#fbf8ec'); dot(ctx, 0.4, -2.6, 2.6, 1.5, '#f6b02e'); });
  dot(ctx, 71, 66, 1.3, 0.8, '#fffebb');
  for (const x of [52, 57, 72]) {
    const y = 18 + x * K - (x < 60 ? 14 : 6);
    ctx.strokeStyle = '#fff7dd99'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + 5, y - 6, x - 6, y - 11, x + 1, y - 17); ctx.stroke();
  }
  return c;
}
/** A pressure gauge, flat, for the wall: `at` from 0 to 1. */
export const paintGauge = (at: number) => (ctx: Ctx, w: number, h: number) => {
  const x = w / 2 - 1, y = h / 2 - 1;
  dot(ctx, x + 2, y + 2, 12, 12, '#172226aa');
  dot(ctx, x, y, 12, 12, metal(ctx, 3, 3, 18, 18, ['#fff6ca', '#957e53', '#302a22']));
  gauge(ctx, x, y, 7.7, at);
  ctx.strokeStyle = metal(ctx, 2, 3, 18, 18, ['#ffe49e', '#945c23', '#402b15']);
  ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(x, y, 10.7, 0, 2 * Math.PI); ctx.stroke();
  bolt(ctx, x, y, 1.5);
  dot(ctx, x - 3, y - 4, 4, 1.6, '#ffffff88', -0.6);
};
