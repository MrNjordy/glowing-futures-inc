import { HH, HW } from './iso';
import Phaser from 'phaser';
import { C, text } from './decor';
import { type Pt, box, canvas, onFront, poly, put, rng, standing } from './draw';
import { bottleCap } from './mine';
import { type Ctx, type Proj, dot, line, plate, rivets, shade, wear } from './mineThings';

// The Mine Shaft's stores, all drawn in code: cases of caps, a loaded cart, the scale that weighs
// in caps, the workers' corner and its bottle, tools and clutter, and puffs of steam and dust.
// Positions and behaviour are in src/mine.ts.

type Tones = [string, string, string];
const PINE: Tones = ['#b08452', '#86603a', '#5e4026'], OLD: Tones = ['#8e6e4a', '#6a4e32', '#483320'], IRON: Tones = ['#66716d', '#3f4a47', '#262e2c'], DARK: Tones = ['#3c4643', '#262e2c', '#171c1b'];

/** Caps heaped over a rectangle, back to front, `rise` px higher in the middle. */
function heap(ctx: Ctx, P: Proj, [u0, v0, u1, v1]: number[], z: number, rise: number, n: number, rand: () => number, r = 6) {
  const all = Array.from({ length: n }, () => [rand(), rand()]).sort((a, b) => a[0] + a[1] - b[0] - b[1]);
  for (const [a, b] of all) { const [x, y] = P(u0 + (u1 - u0) * a, v0 + (v1 - v0) * b, z + rise * (1 - (2 * a - 1) ** 2) * (1 - (2 * b - 1) ** 2)); bottleCap(ctx, x, y, r * (0.9 + rand() * 0.25), rand() < 0.55, rand() * 3, 0.55 + rand() * 0.3); }
}

// ---------- the cases ----------

type Case = { u: number; v: number; z: number; w: number; h: number; t?: number; says?: string; open?: boolean; old?: boolean };
/** Each stack: the ground it covers and its cases, farthest and lowest first. */
export const STACKS: { w: number; h: number; tall: number; pad: number; cases: Case[] }[] = [
  { w: 1.85, h: 0.78, tall: 118, pad: 12, cases: [
    { u: 0, v: 0.05, z: 0, w: 0.6, h: 0.62, says: 'CAPS' }, { u: 0.62, v: 0.02, z: 0, w: 0.6, h: 0.66, says: 'CAPS', old: true }, { u: 1.25, v: 0.1, z: 0, w: 0.6, h: 0.62, says: 'CAPS', open: true },
    { u: 0.04, v: 0.04, z: 34, w: 0.6, h: 0.62, says: 'CAPS', old: true }, { u: 0.66, v: 0.06, z: 34, w: 0.58, h: 0.6, says: 'MORE CAPS' }, { u: 0.3, v: 0.05, z: 68, w: 0.6, h: 0.6, says: 'CAPS' }] },
  { w: 1.3, h: 0.85, tall: 92, pad: 12, cases: [
    { u: 0, v: 0.04, z: 0, w: 0.63, h: 0.78, says: 'CAPS', old: true }, { u: 0.66, v: 0.02, z: 0, w: 0.64, h: 0.8, says: 'CAPS' }, { u: 0.1, v: 0.1, z: 34, w: 1.02, h: 0.64, t: 30, says: 'CAPS (PROBABLY)', open: true }] },
  { w: 1.25, h: 0.8, tall: 74, pad: 12, cases: [
    { u: 0, v: 0.05, z: 0, w: 0.6, h: 0.7, says: 'CAPS' }, { u: 0.64, v: 0.08, z: 0, w: 0.6, h: 0.7, says: 'CAPS', open: true, old: true }, { u: 0.06, v: 0.1, z: 34, w: 0.5, h: 0.52, t: 22, says: 'NOT FRAGILE' }] },
];
export function paintStack(k: number) {
  const { w, h, tall, pad, cases } = STACKS[k], s = standing(w, h, tall, pad), { ctx, P } = s, rand = rng(211 + k * 17);
  shade(ctx, P, 0, 0, w, h);
  for (const { u, v, z, w: cw, h: ch, t = 34, says, open, old } of cases) {
    const tones = old ? OLD : PINE, u1 = u + cw, v1 = v + ch, top = z + t;
    if (z) line(ctx, [P(u, v1, z), P(u1, v1, z), P(u1, v, z)], '#21100588', 5);
    box(ctx, P, u, v, u1, v1, z, top, tones);
    for (let i = 0; i < 8; i++) {
      const a = v + ch * (i + 0.5) / 8;
      line(ctx, [P(u + cw * 0.06, a, top), P(u + cw * (0.65 + 0.25 * Math.sin(i * 8)), a, top)], i % 2 ? '#f6c78244' : '#45230855', 0.85);
    }
    line(ctx, [P(u1, v1, z + 1), P(u1, v, z + 1)], '#25150588', 2);
    // Boards, and the battens nailed over them.
    for (let q = 1; q < 3; q++) line(ctx, [P(u, v1, z + t * q / 3), P(u1, v1, z + t * q / 3), P(u1, v, z + t * q / 3)], 'rgba(34,18,8,.6)', 1.2);
    for (const e of [u + 0.035, u1 - 0.035]) { line(ctx, [P(e, v1, z + 2), P(e, v1, top - 2)], old ? '#8a6a46' : '#a87c4e', 4); dot(ctx, ...P(e, v1, z + 6), 0.9, 0.9, '#20160c'); dot(ctx, ...P(e, v1, top - 6), 0.9, 0.9, '#20160c'); }
    if (open) { poly(ctx, [P(u + 0.05, v + 0.05, top), P(u1 - 0.05, v + 0.05, top), P(u1 - 0.05, v1 - 0.05, top), P(u + 0.05, v1 - 0.05, top)], '#1a110a'); heap(ctx, P, [u + 0.12, v + 0.12, u1 - 0.1, v1 - 0.12], top, 9, Math.round(cw * ch * 95), rand); }
    else for (let q = 1; q < 4; q++) line(ctx, [P(u, v + ch * q / 4, top), P(u1, v + ch * q / 4, top)], 'rgba(34,18,8,.45)', 1.1);
    line(ctx, [P(u, v1, top), P(u1, v1, top), P(u1, v, top)], 'rgba(255,220,165,.5)', 1.3);
    if (says) onFront(ctx, P, v1, () => {
      const x = (u + cw / 2) * 70, y = -(z + t / 2), width = cw * 70 - 10;
      const lines = says.split(' '), height = lines.length > 1 ? t - 4 : 16;
      ctx.fillStyle = '#25130688'; ctx.fillRect(x - width / 2, y - height / 2 + 1, width + 1, height + 1);
      ctx.fillStyle = old ? '#bc9461' : '#d7af76'; ctx.fillRect(x - width / 2, y - height / 2, width, height);
      lines.forEach((word, i) => plate(ctx, word, x, y + (i - (lines.length - 1) / 2) * height / lines.length,
        lines.length > 1 ? height * 0.46 : 13, '#2c190e', width - 3));
    });
  }
  if (k === 1) { const [x, y] = P(1.2, 0.42, 34); dot(ctx, x, y, 5, 3, '#22180e'); }
  wear(ctx, rand, 260); return s;
}

// ---------- the loaded cart ----------

export const CARTFUL = { w: 1.4, h: 0.78, tall: 112, pad: 14 };
export function paintCartful() {
  const { w, h, tall, pad } = CARTFUL, s = standing(w, h, tall, pad), { ctx, P } = s, rand = rng(91), z0 = 13, z1 = 50;
  shade(ctx, P, 0, 0, w, h);
  dot(ctx, ...P(w - 0.12, 0.3, 9), 8, 10, '#121614', 0.3);
  box(ctx, P, 0.08, 0.08, w - 0.08, h - 0.08, 7, z0, DARK);
  poly(ctx, [P(0.12, h - 0.06, z0), P(w - 0.12, h - 0.06, z0), P(w, h, z1), P(0, h, z1)], '#3a6e63'); poly(ctx, [P(w - 0.12, 0.06, z0), P(w - 0.12, h - 0.06, z0), P(w, h, z1), P(w, 0, z1)], '#234a42');
  poly(ctx, [P(0, 0, z1), P(w, 0, z1), P(w, h, z1), P(0, h, z1)], '#14100c');
  heap(ctx, P, [0.1, 0.1, w - 0.1, h * 0.72], z1, 22, 74, rand);
  // The shovel, left in it by somebody who meant to come back.
  const [x, y] = P(0.62, 0.36, z1 + 16); for (const [c, q] of [['#20140a', 6.4], ['#9a7044', 4], ['#d0a068', 1.2]] as const) line(ctx, [[x, y], [x + 15, y - 50]], c, q);
  for (const [c, q] of [['#20140a', 6], ['#8a6038', 3.4]] as const) line(ctx, [[x + 7, y - 53], [x + 23, y - 48]], c, q); poly(ctx, [[x - 6, y - 9], [x + 9, y - 5], [x + 5, y + 8], [x - 8, y + 5]], '#7c8782'); line(ctx, [[x - 6, y - 9], [x + 9, y - 5]], '#c4ccc4', 1.6);
  heap(ctx, P, [0.12, h * 0.55, w - 0.12, h - 0.1], z1, 9, 34, rand);
  for (const [a, b] of [[P(0, h, z1), P(w, h, z1)], [P(w, h, z1), P(w, 0, z1)]]) { line(ctx, [a, b], '#10201c', 5); line(ctx, [a, b], '#7fb3a6', 2.4); }
  onFront(ctx, P, h - 0.02, () => { rivets(ctx, 14, 86, -20, 12); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(26, -43, 46, 17); text(ctx, 'FULL', 49, -34, 14, C.gold); });
  for (const u of [0.32, w - 0.34]) { const [wx, wy] = P(u, h - 0.02, 9); dot(ctx, wx, wy, 8.4, 10.4, '#121614'); dot(ctx, wx - 0.6, wy, 6.4, 8.2, '#69736d'); dot(ctx, wx - 0.8, wy, 2.4, 3.2, '#d0c8a8'); }
  box(ctx, P, w - 0.2, h + 0.02, w - 0.02, h + 0.12, 0, 7, PINE); // a wedge, so that it stays
  wear(ctx, rand, 260); return s;
}

// ---------- the scale ----------

/** The post with its dial (`dial` px up); the platform he steps on is `PLINTH`, `dx` tiles over and in front. */
export const SCALE = { w: 0.6, h: 0.5, tall: 170, pad: 14, dial: 134 };
export const PLINTH = { w: 1.4, h: 1.15, dx: -0.4, tall: 8, pad: 6 };
export function paintPlatform() {
  const { w, h, tall, pad } = PLINTH, s = standing(w, h, tall, pad), { ctx, P } = s, rand = rng(37);
  poly(ctx, [P(0, 0), P(w + 0.05, 0), P(w + 0.05, h + 0.05), P(0, h + 0.05)], 'rgba(0,0,0,.4)');
  box(ctx, P, 0, 0, w, h, 0, 6, IRON); poly(ctx, [P(0.07, 0.07, 6), P(w - 0.07, 0.07, 6), P(w - 0.07, h - 0.07, 6), P(0.07, h - 0.07, 6)], '#525d59');
  for (let a = 0.16; a < w - 0.1; a += 0.13) for (let b = 0.16; b < h - 0.1; b += 0.13) { const [x, y] = P(a, b, 6); line(ctx, [[x - 2, y], [x + 2, y + (Math.round((a + b) / 0.13) % 2 ? 1.4 : -1.4)]], 'rgba(205,215,205,.35)', 1.1); }
  line(ctx, [P(0, h, 6), P(w, h, 6), P(w, 0, 6)], '#c49a4a', 1.8);
  heap(ctx, P, [w - 0.42, 0.08, w - 0.08, 0.5], 6, 13, 26, rand, 5.6); wear(ctx, rand, 90); return s;
}
export function paintScale() {
  const { w, h, tall, pad, dial } = SCALE, s = standing(w, h, tall, pad), { ctx, P } = s, rand = rng(29), [x, y] = P(w / 2, h / 2, dial);
  shade(ctx, P, 0, 0, w, h); box(ctx, P, 0, 0, w, h, 0, 12, DARK); box(ctx, P, 0.12, 0.1, w - 0.12, h - 0.1, 12, dial - 18, IRON);
  line(ctx, [P(0.12, h - 0.1, dial - 18), P(0.12, h - 0.1, 12)], '#8f9b95', 1.2);
  for (const z of [18, dial - 30]) {
    box(ctx, P, 0.1, 0.08, w - 0.1, h - 0.08, z, z + 5, DARK);
    line(ctx, [P(0.1, h - 0.08, z + 5), P(w - 0.1, h - 0.08, z + 5)], '#ccab71', 1.5);
  }
  line(ctx, [P(0.19, h - 0.1, 24), P(0.19, h - 0.1, dial - 32)], '#9ca99b55', 3);
  // Its face: caps, in thousands.
  dot(ctx, x + 2, y + 3, 32, 32, 'rgba(0,0,0,.45)'); dot(ctx, x, y, 31, 31, '#4a3410'); dot(ctx, x - 0.6, y - 1, 29.6, 29.6, '#c49a4a'); dot(ctx, x, y, 26, 26, '#2a2014');
  const g = ctx.createRadialGradient(x - 8, y - 10, 2, x, y, 28); g.addColorStop(0, '#fffaea'); g.addColorStop(1, '#d6c79c'); dot(ctx, x, y, 25, 25, g);
  for (let k = 0; k <= 20; k++) { const a = -Math.PI / 2 - 2.3 + k * 0.23, long = k % 5 === 0, q = long ? 17.5 : 20; line(ctx, [[x + Math.cos(a) * q, y + Math.sin(a) * q], [x + Math.cos(a) * 23, y + Math.sin(a) * 23]], k > 16 ? '#b8351c' : '#33291a', long ? 1.7 : 0.9); }
  text(ctx, 'CAPS', x, y + 11.5, 8, C.red); wear(ctx, rand, 130); return s;
}
/** The needle, pointing up; it turns round a point 82% of the way down. */
export function paintNeedle() { const { c, ctx } = canvas(12, 34); poly(ctx, [[6, 3], [8, 27], [4, 27]], '#a02c18'); dot(ctx, 6, 28, 3.6, 3.6, '#2a2014'); dot(ctx, 5.4, 27.3, 1.3, 1.3, '#d8b468'); return c; }

// ---------- the workers' corner ----------

// Keep the rail in the wall plane. Undo the wall shear locally around
// each peg so the gear can hang vertically with round rims and lenses.
function hanging(ctx: Ctx, x: number, y: number, side: number, draw: () => void) {
  ctx.save();
  ctx.translate(x, y);
  ctx.transform(70 / HW, side * HH / HW, 0, 1, 0, 0);
  ctx.shadowColor = '#100903ba'; ctx.shadowOffsetX = -side * 3; ctx.shadowOffsetY = 5; ctx.shadowBlur = 3;
  draw();
  ctx.restore();
}

function rack(ctx: Ctx, w: number) {
  ctx.fillStyle = '#160b05b0'; ctx.fillRect(1, 10, w - 1, 18);
  ctx.fillStyle = '#472910'; ctx.fillRect(0, 5, w - 2, 18);
  const wood = ctx.createLinearGradient(0, 5, 0, 21);
  wood.addColorStop(0, '#e8b46d'); wood.addColorStop(0.18, '#a66c39'); wood.addColorStop(1, '#654023');
  ctx.fillStyle = wood; ctx.fillRect(0, 5, w - 3, 15);
  const rand = rng(83);
  for (let k = 0; k < 15; k++) {
    ctx.fillStyle = '#43270c66'; ctx.fillRect(rand() * (w - 34), 8 + rand() * 11, 7 + rand() * 23, 1);
  }
  for (const x of [5, w - 9]) {
    ctx.fillStyle = '#262925'; ctx.fillRect(x - 3, 4, 7, 19);
    ctx.fillStyle = '#778176'; ctx.fillRect(x - 3, 4, 2, 16);
    for (const y of [8, 16]) dot(ctx, x + 0.5, y, 1.6, 1.6, '#c2ac73');
  }
}

export function paintPegs(ctx: Ctx, w: number) {
  rack(ctx, w);
  const at = [16, 40, 64, 89, 109];
  for (const [i, x] of at.entries()) {
    dot(ctx, x, 14, 4, 4, '#301807');
    line(ctx, [[x, 13], [x + 4, 19], [x + 4, 24]], '#241a10', 4);
    line(ctx, [[x, 12], [x + 4, 18]], '#d3a65c', 2);
    if (i % 2) {
      hanging(ctx, x + 3, 18, 1, () => {
        ctx.strokeStyle = '#a37b3d'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(0, 8, 6, Math.PI, 0); ctx.stroke();
        ctx.fillStyle = '#2b2116'; ctx.fillRect(-7, 9, 14, 25);
        ctx.shadowColor = 'transparent';
        const glass = ctx.createRadialGradient(-1, 21, 1, 0, 21, 11);
        glass.addColorStop(0, '#fffedc'); glass.addColorStop(0.5, '#efea74'); glass.addColorStop(1, '#628337');
        ctx.fillStyle = glass; ctx.fillRect(-6, 13, 12, 17);
        for (const y of [11, 30]) {
          dot(ctx, 0, y + 3, 8, 3.4, '#412914'); dot(ctx, 0, y, 8, 3, '#b57b33');
          dot(ctx, -2, y - 1, 4, 1, '#ffe0a2');
        }
        for (const dx of [-4, 4]) line(ctx, [[dx, 13], [dx, 29]], '#5c401d', 1.4);
        line(ctx, [[-2, 16], [-2, 24]], '#fffbe3', 1.5);
        dot(ctx, 0, 8, 5, 2, '#453a26');
      });
      continue;
    }
    hanging(ctx, x + 3, i === 4 ? 27 : 32, 1, () => {
      if (i === 4) ctx.scale(0.6, 0.6);
      const teal = i === 2;
      const enamel = ctx.createRadialGradient(-5, -6, 1, 0, 0, 13);
      enamel.addColorStop(0, teal ? '#c3f0d4' : '#fff1a7');
      enamel.addColorStop(0.5, teal ? '#368b80' : '#eb9d23');
      enamel.addColorStop(1, teal ? '#12332d' : '#6a300d');
      dot(ctx, 0, 4, 13, 5, '#28190d'); ctx.shadowColor = 'transparent';
      dot(ctx, 0, 2, 13, 5, enamel);
      dot(ctx, 0, -1, 11, 10, enamel);
      line(ctx, [[-10, 0], [0, 2], [10, 0]], '#372617', 2.5);
      dot(ctx, 0, 4, 12, 2.7, teal ? '#328475' : '#d48a22');
      line(ctx, [[-10, 4], [-5, 5], [2, 5]], teal ? '#89cab2' : '#ffdc76', 1.4);
      dot(ctx, 2, -1, 4.8, 5, '#2a251a'); dot(ctx, 2, -1.6, 3.7, 3.7, '#b99452');
      dot(ctx, 2, -1.7, 2.8, 2.8, '#fff5c8'); dot(ctx, 1, -3, 1.2, 1.2, '#fff');
    });
  }
  for (const [x, s] of [[16, 'DAYS'], [64, 'ALSO DAYS'], [109, 'M.']] as const) {
    const q = s.length > 5 ? 32 : s.length > 2 ? 23 : 14, y = s === 'M.' ? 41 : 53;
    ctx.fillStyle = '#281b0eac'; ctx.fillRect(x - q / 2 + 2, y + 2, q, 12);
    ctx.fillStyle = '#ead9ae'; ctx.fillRect(x - q / 2, y, q, 11);
    plate(ctx, s, x, y + 5.7, 8, '#1a352a', q - 3);
  }
}
export const BENCH = { w: 0.5, h: 1.4, seat: 25, tall: 46, pad: 12 };
export function paintBench() {
  const { w, h, seat, tall, pad } = BENCH, s = standing(w, h, tall, pad), { ctx, P } = s, rand = rng(53);
  shade(ctx, P, 0, 0, w, h); for (const v of [0.08, h - 0.2]) box(ctx, P, 0.05, v, w - 0.05, v + 0.12, 0, seat - 4, OLD);
  // Under it, one pair of boots.
  for (const v of [0.56, 0.74]) { const [x, y] = P(w - 0.16, v, 0); ctx.fillStyle = '#241812'; ctx.beginPath(); ctx.roundRect(x - 5, y - 15, 9, 15, 2); ctx.fill(); dot(ctx, x + 3, y - 2, 8, 3.8, '#241812'); dot(ctx, x + 2, y - 3, 6.4, 2.6, '#6a4630'); }
  box(ctx, P, 0, 0, w, h, seat - 4, seat, PINE); line(ctx, [P(w * 0.5, 0, seat), P(w * 0.5, h, seat)], 'rgba(40,22,10,.6)', 1.2); line(ctx, [P(0, h, seat), P(w, h, seat), P(w, 0, seat)], '#d4a870', 1.2);
  for (let i = 0; i < 14; i++) {
    const u = (i + 1) * 0.033, v = (i * 0.37) % 0.94;
    line(ctx, [P(u, v, seat), P(u, v + 0.34, seat)], i % 3 ? '#542c1766' : '#ffd29477', 0.85);
  }
  for (const u of [0.06, 0.44]) for (const v of [0.11, 1.24]) dot(ctx, ...P(u,v,seat), 1.4,1,'#402614');
  const [bx, by] = P(0.27, 0.98, seat);
  dot(ctx, bx + 4, by + 1, 16, 5.5, '#271305aa', -0.15);
  // A tin plate, and one cap somebody is saving.
  const [x, y] = P(0.24, 0.42, seat); dot(ctx, x, y + 1, 11, 6.6, 'rgba(0,0,0,.4)'); dot(ctx, x, y - 0.6, 10.4, 6.2, '#9aa59d'); dot(ctx, x, y - 0.6, 7.4, 4.2, '#737e77'); bottleCap(ctx, x + 1, y - 2, 5, true, 0.4, 0.6);
  wear(ctx, rand, 90); return s;
}
/** Something strong. It stands on its bottom edge. */
export function paintBottle() {
  const { c, ctx } = canvas(30, 50), x = 15, body = () => { ctx.beginPath(); ctx.moveTo(x - 4, 9); ctx.lineTo(x - 4, 17); ctx.quadraticCurveTo(x - 12, 20, x - 12, 28); ctx.lineTo(x - 12, 44); ctx.quadraticCurveTo(x - 12, 49, x - 6, 49); ctx.lineTo(x + 6, 49); ctx.quadraticCurveTo(x + 12, 49, x + 12, 44); ctx.lineTo(x + 12, 28); ctx.quadraticCurveTo(x + 12, 20, x + 4, 17); ctx.lineTo(x + 4, 9); ctx.closePath(); };
  // Thick olive glass, an uneven cork and a rolled lip.
  const band = (a: number, b: number, colours: string[]) => {
    const g = ctx.createLinearGradient(a, 0, b, 0);
    colours.forEach((v, i) => g.addColorStop(i / (colours.length - 1), v));
    return g;
  };
  dot(ctx, x, 47.2, 14.8, 2.8, '#150f09b0');
  ctx.fillStyle = band(11, 19, ['#583019', '#ecbb77', '#986133', '#40200c']);
  ctx.fillRect(11.5, 3, 7, 7); dot(ctx, 15, 3, 3.6, 1.45, '#d39f65');
  dot(ctx, 14, 3, 0.85, 0.55, '#94562d');
  body(); ctx.fillStyle = band(3, 27, ['#10221a','#678446','#a3bb60','#516e2c','#1d411c','#122b1b','#71903a']);
  ctx.fill(); ctx.save(); ctx.clip();
  // A meniscus above the paper, and light caught in the heavy foot.
  ctx.fillStyle = band(3, 27, ['#142711','#71a924','#c7eb4a','#94b524','#426e0f','#233c0e','#86ac2e']);
  ctx.fillRect(3, 26, 24, 22);
  dot(ctx, 15, 26, 12, 2.7, '#cceb56'); dot(ctx, 15, 25.6, 10, 1.8, '#91b32a');
  dot(ctx, 15, 46, 12, 3, '#263909'); dot(ctx, 14.6, 45.5, 9, 1.8, '#bbd939');
  for (const [a,b] of [[10,27],[19,24],[21,28],[18,43],[8,43]]) dot(ctx,a,b,0.8,0.85,'#f5ffaa');
  ctx.fillStyle = '#25160499'; ctx.fillRect(5, 30, 20, 13);
  ctx.fillStyle = band(5, 25, ['#9c713a','#fff2bb','#f4dda0','#e9c986','#97652d']);
  ctx.fillRect(5, 29, 20, 12.5);
  for (const y of [30, 40]) { ctx.fillStyle = '#a03219'; ctx.fillRect(5, y, 20, 1); }
  plate(ctx, 'STRONG', 15, 35.6, 8, '#7b2014', 18);
  line(ctx, [[6, 28], [7, 24], [10.8, 20]], '#ffffd8cd', 2);
  line(ctx, [[5, 31], [5, 42]], '#ecffcb91', 1.5);
  line(ctx, [[23, 23], [25, 28], [25, 40]], '#c7fa7755', 1);
  ctx.restore(); body(); ctx.strokeStyle = '#102113'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = band(10,20,['#203819','#a9c374','#314d21','#172714']); ctx.fillRect(11, 9, 8, 8);
  dot(ctx, 15, 10, 6, 3, '#0c2214'); dot(ctx, 15, 9, 5.7, 2.3, '#70934c');
  dot(ctx, 15, 8.5, 3.8, 1.25, '#483015'); dot(ctx, 12, 9.4, 1.7, 0.8, '#fff8bc');
  line(ctx, [[12.6, 13], [12.6, 16]], '#faffe0a8', 1.3);
  return c;
}

// ---------- tools, clutter ----------

export function paintTools(ctx: Ctx, w: number, h: number) {
  rack(ctx, w);
  for (const [i, x] of [16, 41, 64].entries()) {
    hanging(ctx, x, 15, -1, () => {
      const end = h - (i === 1 ? 41 : i ? 38 : 23);
      const oak = ctx.createLinearGradient(-3, 0, 3, 0);
      oak.addColorStop(0, '#573415'); oak.addColorStop(0.32, '#e2ab60'); oak.addColorStop(1, '#603814');
      ctx.fillStyle = oak; ctx.fillRect(-3, -5, 6, end + 5);
      const steel = ctx.createLinearGradient(-10, -3, 9, 4);
      steel.addColorStop(0, '#363d3b'); steel.addColorStop(0.3, '#c9cec1');
      steel.addColorStop(0.6, '#77827e'); steel.addColorStop(1, '#282e2d');
      if (i === 0) {
        ctx.beginPath(); ctx.moveTo(-12, 6); ctx.quadraticCurveTo(-6, -12, 12, 1);
        ctx.lineTo(12, 5); ctx.quadraticCurveTo(0, -1, -12, 6);
        ctx.fillStyle = steel; ctx.fill(); ctx.shadowColor = 'transparent';
        line(ctx, [[-10, 2], [-5, -2], [0, -3], [8, 0]], '#d9e0ce', 1.4);
        ctx.fillStyle = '#464c44'; ctx.fillRect(-3.5, -6, 7, 9);
      } else if (i === 1) {
        ctx.translate(0, end);
        ctx.fillStyle = steel; ctx.beginPath(); ctx.moveTo(-9, -3); ctx.lineTo(9, -3);
        ctx.quadraticCurveTo(11, 10, 0, 18); ctx.quadraticCurveTo(-11, 10, -9, -3); ctx.fill();
        ctx.shadowColor = 'transparent';
        poly(ctx, [[-8, -2], [0, 1], [0, 15], [-6, 10]], '#a5afa6');
        line(ctx, [[0, -5], [0, 9]], '#414e49', 3);
        line(ctx, [[-1, -5], [-1, 8]], '#d7dfc8', 1.2);
        ctx.translate(0, -end);
      } else {
        ctx.fillStyle = '#202721'; ctx.fillRect(-10, -5, 20, 12);
        ctx.fillStyle = steel; ctx.fillRect(-10, -6, 20, 10);
        ctx.shadowColor = 'transparent';
        poly(ctx, [[-10, -6], [-7, -9], [12, -9], [10, -6]], '#bdc5b8');
        ctx.fillStyle = '#48534e'; ctx.fillRect(-2, -6, 5, 10);
      }
      ctx.shadowColor = 'transparent';
      line(ctx, [[-4, 8], [4, 8]], '#241c11', 5);
      line(ctx, [[-4, 7], [4, 7]], '#edb456', 2);
      if (i !== 1) for (let j = 0; j < 4; j++) {
        line(ctx, [[-2.6, end - j * 3], [2.6, end - j * 3 - 1]], '#472a17', 2);
      }
    });
  }
  ctx.fillStyle = '#efe2be'; ctx.fillRect(w - 13, 28, 11, 9);
  text(ctx, '?', w - 7.4, 33, 7.4, C.red);
}
/** Things about the floor, flat: planks, cable, planks, a chain, a bucket. Each on its own middle. */
export function paintClutter(k: number) {
  const { c, ctx } = canvas(130, 84), rand = rng(301 + k * 7), x = 65, y = 44;
  if (k === 0 || k === 2) for (const [dx, dy, turn, len] of k ? [[-6, 5, 0.62, 74], [9, -5, 0.5, 62]] : [[0, 6, -0.6, 86], [-4, -5, -0.74, 70], [12, 2, 0.35, 56]]) {
    ctx.save(); ctx.translate(x + dx, y + dy); ctx.rotate(turn); ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(-len / 2 + 1, -3, len, 11); ctx.fillStyle = '#4e3620'; ctx.fillRect(-len / 2, -5, len, 10); ctx.fillStyle = '#86623e'; ctx.fillRect(-len / 2, -5, len, 7.6);
    for (let q = 0; q < 6; q++) { ctx.fillStyle = 'rgba(44,24,10,.4)'; ctx.fillRect(-len / 2 + rand() * len * 0.6, -4 + rand() * 6, 10 + rand() * 18, 0.9); } for (const e of [-1, 1]) dot(ctx, e * (len / 2 - 5), -1.4, 1.1, 1.1, '#1c120a'); ctx.restore();
  } else if (k === 1) for (const [col, lw, dy] of [['rgba(0,0,0,.45)', 6, 2.4], ['#191512', 5, 0], ['#5c4c3c', 1.5, -1.2]] as const) {
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; for (let q = 0; q < 4; q++) { ctx.beginPath(); ctx.ellipse(x + (q % 2) * 2, y - q * 3 + dy, 30 - q * 2.4, 16 - q * 1.4, 0, 0, 7); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(x + 28, y + dy); ctx.quadraticCurveTo(x + 46, y + 14 + dy, x + 58, y + 4 + dy); ctx.stroke();
  } else if (k === 3) { const pts: Pt[] = Array.from({ length: 13 }, (_, q) => [x - 48 + q * 8, y + Math.sin(q * 0.8) * 9]); for (const [q, [a, b]] of pts.entries()) { ctx.strokeStyle = '#141817'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.ellipse(a, b, q % 2 ? 5.4 : 5, q % 2 ? 1.8 : 3.2, Math.cos(q * 0.8) * 0.6, 0, 7); ctx.stroke(); ctx.strokeStyle = '#7e8984'; ctx.lineWidth = 1.5; ctx.stroke(); } }
  else for (let q = 0; q < 11; q++) { const a = rand() * 7, d = Math.sqrt(rand()), v = 78 + rand() * 40; dot(ctx, x + Math.cos(a) * d * 34 + 1, y + Math.sin(a) * d * 15 + 2, 6, 4, 'rgba(0,0,0,.35)'); dot(ctx, x + Math.cos(a) * d * 34, y + Math.sin(a) * d * 15, 3 + rand() * 4, 2.4 + rand() * 2.4, `rgb(${v},${v - 10},${v - 22})`); }
  return c;
}

// ---------- steam and dust ----------

type Puff = { img: Phaser.GameObjects.Image; t: number; x: number; y: number; wait: number; rise: number; size: number; life: number; drift: number };
/** Soft puffs that rise (or fall: `rise` under 0) and fade. A fixed few, used again. */
export class Puffs {
  private all: Puff[] = [];
  private next = 0;
  constructor(scene: Phaser.Scene) {
    const { c, ctx } = canvas(64, 64), g = ctx.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(255,255,255,.8)'); g.addColorStop(0.5, 'rgba(255,255,255,.34)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64); // Break the circular edge into overlapping wisps, once per room.
    ctx.globalAlpha = 0.48;
    for (const [x, y, r] of [[20, 29, 17], [42, 25, 20], [34, 43, 18]]) {
      ctx.save(); ctx.translate(x, y); ctx.scale(r / 32, r / 32); ctx.translate(-32, -32); ctx.fillRect(0, 0, 64, 64); ctx.restore();
    }
    put(scene, 'minePuff', c);
    for (let k = 0; k < 24; k++) this.all.push({ img: scene.add.image(0, 0, 'minePuff').setVisible(false), t: 9, x: 0, y: 0, wait: 0, rise: 0, size: 1, life: 1, drift: 0 });
  }
  add(x: number, y: number, depth: number, o: { rise: number; size: number; life: number; wait?: number; tint?: number; drift?: number }) {
    const p = this.all[this.next++ % this.all.length]; Object.assign(p, { t: 0, x, y, wait: 0, drift: 8 }, o); p.img.setTint(o.tint ?? 0xd8dccf).setDepth(depth).setVisible(false);
  }
  update(dt: number) {
    for (const p of this.all) {
      if (p.t > p.life) continue;
      if ((p.wait -= dt) > 0) continue;
      const k = (p.t += dt) / p.life; if (k >= 1) { p.t = 9 + p.life; p.img.setVisible(false); continue; }
      const falling = p.rise < 0, curl = Math.sin(k * 7 + p.x) * k * 10;
      const width = p.size * (falling ? 0.5 + k : 0.22 + k * 1.15);
      p.img.setVisible(true).setPosition(p.x + p.drift * k + curl, p.y - p.rise * (falling ? k ** 1.4 : k * (1.8 - 0.8 * k)))
        .setScale(width, falling ? width * 0.72 : p.size * (0.48 + k * 0.7))
        .setAlpha((falling ? 0.64 : 0.59) * Math.min(1, k * 11) * (1 - k));
    }
  }
}
