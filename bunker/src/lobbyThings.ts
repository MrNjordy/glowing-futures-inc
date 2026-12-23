import { spruce } from './christmas';
import { C, text } from './decor';
import { type Pt, box, onFront, poly, standing } from './draw';
import { HH, HW } from './iso';

// The Lobby's small furniture, all drawn in code, so it looks the same with and without
// the bought pack: the lounge's TV, stand and table, the bin, the waiting bench and its
// planters, the surface kit by the cap door and the Lost Property cabinet.

type Ctx = CanvasRenderingContext2D;
type P3 = (u: number, v: number, z?: number) => Pt;
type Col = [string, string, string];
const FT = 70;
const WOOD: Col = ['#a8703e', '#7a4a26', '#56321a'], DARK: Col = ['#6a4022', '#4e2c16', '#371e0e'], TEAL: Col = ['#4f8f80', '#2f6c61', '#1d4a42'];

/** Draw on a face that looks along +u (u = const): x from its left end (v1), 70 a tile, y down from z1. */
function onSide(ctx: Ctx, P: P3, u: number, v1: number, z1: number, draw: () => void) {
  const [x, y] = P(u, v1, z1);
  ctx.save(); ctx.transform(HW / FT, -HH / FT, 0, 1, x, y); draw(); ctx.restore();
}
const ink = 'rgba(37,17,10,.65)', gleam = 'rgba(255,222,158,.55)';
function line(ctx: Ctx, a: Pt, b: Pt, col: string, width = 1) {
  ctx.strokeStyle = col; ctx.lineWidth = width; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke();
}

/** Rounded corners in projection. The lamp catches the front lip and fades across the return. */
function cabinet(ctx: Ctx, P: P3, u: number, v: number, U: number, V: number, z: number, Z: number, col: Col) {
  const r = Math.min(4, (U - u) * 14, (V - v) * 14);
  const face = (points: Pt[], colour: string, lit: boolean) => {
    const [a, b, c, d] = points;
    ctx.beginPath(); ctx.moveTo((a[0] + d[0]) / 2, (a[1] + d[1]) / 2);
    for (let i = 0; i < 4; i++) ctx.arcTo(...points[i], ...points[(i + 1) % 4], Math.min(r, lit ? r : (Z - z) * .36));
    ctx.closePath(); ctx.fillStyle = colour; ctx.fill();
    const g = ctx.createLinearGradient(...a, ...c);
    g.addColorStop(0, lit ? 'rgba(255,211,144,.28)' : 'rgba(255,186,112,.13)');
    g.addColorStop(.5, 'rgba(64,24,13,0)'); g.addColorStop(1, 'rgba(35,12,6,.29)');
    ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = ink; ctx.stroke();
  };
  const a = P(u, v, Z), b = P(U, v, Z), c = P(U, V, Z), d = P(u, V, Z);
  face([d, c, P(U, V, z), P(u, V, z)], col[1], false);
  face([c, b, P(U, v, z), P(U, V, z)], col[2], false);
  face([a, b, c, d], col[0], true);
  const at = (t: number, k = .95) => P(u + t * (U - u), v + k * (V - v), Z);
  line(ctx, at(.07), at(.87), gleam, 1.3);
  if (col === WOOD) {
    for (const [t, k] of [[.13,.36],[.49,.21],[.56,.72],[.28,.67]]) {
      line(ctx, at(t,k), at(t+.16,k), 'rgba(79,34,16,.29)');
    }
    line(ctx, at(.18), at(.23), '#ffda97', 1.5);
  }
}

function shadow(ctx: Ctx, P: P3, w: number, h: number, feet = [.06,w-.06]) {
  ctx.save(); ctx.shadowBlur = 6; ctx.shadowColor = 'rgba(13,18,14,.7)'; ctx.shadowOffsetY = 2;
  poly(ctx, [P(0,0), P(w+.04,0), P(w+.04,h+.04), P(0,h+.04)], 'rgba(17,16,12,.26)');
  ctx.restore();
  for (const u of feet) for (const v of [.06,h-.06]) dot(ctx,...P(u,v),5,2.6,'rgba(16,12,9,.36)');
}

const round = (ctx: Ctx, x: number, y: number, w: number, h: number, r: number, col: string) => { ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); };
const dot = (ctx: Ctx, x: number, y: number, rx: number, ry: number, col: string) => { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); };

/** The TV's low stand: four short legs, a shelf with two old papers, a top. */
export function paintStand(w: number, h: number) {
  const s = standing(w, h, 40, 10), { ctx, P } = s;
  shadow(ctx, P, w, h);
  for (const [u, v] of [[0.04, 0.05], [w - 0.09, 0.05], [0.04, h - 0.1], [w - 0.09, h - 0.1]]) box(ctx, P, u, v, u + 0.05, v + 0.05, 0, 24, DARK);
  cabinet(ctx, P, 0.03, 0.04, w - 0.03, h - 0.04, 7, 10, DARK);
  box(ctx, P, 0.1, 0.25, w - 0.08, 0.6, 10, 13, ['#e8dcc0', '#cbbb94', '#a89870']);
  cabinet(ctx, P, 0, 0, w, h, 22, 27, WOOD);
  return s;
}

/** The TV's wooden case, facing +u. `screen` is laid on the glass, 40×36. */
export const TV = { w: 0.42, h: 0.78, tall: 50 };
export function paintTV(screen: HTMLCanvasElement) {
  const { w, h, tall } = TV, s = standing(w, h, tall + 26, 8), { ctx, P } = s;
  for (const v of [0.08, h - 0.13]) box(ctx, P, 0.06, v, w - 0.06, v + 0.05, 0, 4, DARK);
  cabinet(ctx, P, 0, 0, w, h, 4, tall, WOOD);
  onSide(ctx, P, w, h, tall, () => {
    const L = h * FT;
    round(ctx, 1, 1, L - 2, tall - 6, 6, '#c18245');
    round(ctx, 2, 2, L - 4, tall - 8, 5, '#63331e');
    round(ctx, 3, 4, 38, tall - 12, 8, '#d1a464');
    round(ctx, 4, 4, 36, tall - 13, 7, '#1c1712');
    ctx.save(); ctx.beginPath(); ctx.roundRect(6, 6, 32, tall - 17, 6); ctx.clip();
    ctx.drawImage(screen, 6, 6, 32, tall - 17);
    ctx.fillStyle = 'rgba(255,255,255,0.13)'; ctx.beginPath(); ctx.moveTo(6, 6); ctx.lineTo(20, 6); ctx.lineTo(9, 26); ctx.lineTo(6, 26); ctx.fill();
    ctx.restore();
    for (const y of [10, 20]) { dot(ctx, 46.5, y, 3.4, 3.4, '#2a1a0e'); dot(ctx, 46.5, y, 2.4, 2.4, '#e2b45a'); line(ctx, [45,y-1], [47,y], '#fff1c1'); }
    ctx.fillStyle = '#2a1a0e'; for (let y = 27; y < 40; y += 3) ctx.fillRect(43, y, 7, 1.4);
  });
  // The aerial: two rods, one bent, with a cap on its end.
  const [x, y] = P(w / 2, h / 2, tall);
  dot(ctx, x, y, 5, 3, '#2a2a28'); ctx.strokeStyle = '#c8ccc6'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 13, y - 21); ctx.moveTo(x, y); ctx.lineTo(x + 8, y - 12); ctx.lineTo(x + 17, y - 15); ctx.stroke();
  dot(ctx, x - 13, y - 21, 2.2, 2.2, C.gold);
  return s;
}

/** The coffee table: a magazine, the radio, and two Glow-Colas behind a small card. */
export function paintTable(w: number, h: number) {
  const s = standing(w, h, 62, 10), { ctx, P } = s, z = 23;
  shadow(ctx, P, w, h);
  for (const [u, v] of [[0.05, 0.05], [w - 0.11, 0.05], [0.05, h - 0.11], [w - 0.11, h - 0.11]]) box(ctx, P, u, v, u + 0.06, v + 0.06, 0, z - 4, DARK);
  cabinet(ctx, P, 0, 0, w, h, z - 5, z, WOOD);
  dot(ctx, ...P(.23,.15,z), 15, 7, 'rgba(41,14,5,.42)');
  // The radio at the back: a red case, a cloth front, one dial.
  cabinet(ctx, P, 0.06, 0.07, 0.38, 0.22, z, z + 16, ['#a8402e', '#7a2c22', '#581e18']);
  onFront(ctx, P, 0.22, () => { ctx.translate(0.06 * FT, -z - 16); round(ctx, 2, 3, 12, 10, 2, '#d8c496'); for (let y = 5; y <= 11; y += 2) line(ctx,[4,y],[12,y],'#845534'); dot(ctx,18,9,3,3,ink); dot(ctx, 18, 8, 2.6, 2.6, '#efe2c0'); });
  // The magazine, a little skewed.
  poly(ctx, [P(0.08, 0.34, z), P(0.3, 0.3, z), P(0.34, 0.56, z), P(0.12, 0.6, z)], '#e8dcc0');
  poly(ctx, [P(0.08, 0.34, z), P(0.3, 0.3, z), P(0.31, 0.38, z), P(0.09, 0.42, z)], C.red);
  // One red, one blue.
  for (const [u, v, a, b] of [[0.55, 0.2, '#ff5a48', '#8e1c16'], [0.74, 0.2, '#5ab4ff', '#174a90']] as const) {
    const [x, y] = P(u, v, z), g = ctx.createLinearGradient(x - 4, 0, x + 4, 0); g.addColorStop(0, a); g.addColorStop(1, b);
    dot(ctx, x, y, 6, 3.4, 'rgba(20,8,4,0.45)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 4.4, y); ctx.lineTo(x - 4.4, y - 14); ctx.quadraticCurveTo(x - 4, y - 18, x - 1.8, y - 20); ctx.lineTo(x - 1.8, y - 26); ctx.lineTo(x + 1.8, y - 26); ctx.lineTo(x + 1.8, y - 20); ctx.quadraticCurveTo(x + 4, y - 18, x + 4.4, y - 14); ctx.lineTo(x + 4.4, y); ctx.closePath(); ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = ink; ctx.stroke();
    ctx.fillStyle = '#f2e6c6'; ctx.fillRect(x - 4.4, y - 12, 8.8, 5); ctx.fillStyle = C.gold; ctx.fillRect(x - 2.6, y - 28, 5.2, 2.6);
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(x - 3.2, y - 17, 1.2, 14);
  }
  // Their card, folded, in front.
  box(ctx, P, 0.46, 0.47, 0.86, 0.5, z, z + 12, ['#fff6dc', '#f2e6c6', '#c8b88e']);
  onFront(ctx, P, 0.5, () => { text(ctx, 'CHOOSE', 0.66 * FT, -z - 8.6, 4.6, C.red); text(ctx, 'RESPONSIBLY', 0.66 * FT, -z - 3.4, 4, '#2a1a10'); });
  return s;
}

/** The bin: green enamel, a gold band, a swing lid, a crushed cup beside it that missed. */
export function paintBin(f: number) {
  const s = standing(f, f, 60, 12), { ctx, P } = s, [x, y] = P(f / 2, f / 2), rx = 14, ry = 9, h = 38;
  dot(ctx, x + 1, y + 2, rx + 3, ry + 2, 'rgba(0,0,0,0.3)');
  const g = ctx.createLinearGradient(x - rx, 0, x + rx, 0); g.addColorStop(0, '#5d9c8c'); g.addColorStop(0.4, '#37776a'); g.addColorStop(1, '#17392f');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, rx * 0.9, ry * 0.9, 0, 0, Math.PI); ctx.lineTo(x - rx, y - h); ctx.ellipse(x, y - h, rx, ry, 0, Math.PI, 0, true); ctx.closePath(); ctx.fill();
  ctx.lineWidth = 1.4; ctx.strokeStyle = '#192e29'; ctx.stroke();
  line(ctx,[x-9,y-h+15],[x-8,y-3],'rgba(205,255,223,.35)',2);
  ctx.strokeStyle = C.gold; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y - h + 9, rx * 0.985, ry * 0.95, 0, 0.05, Math.PI - 0.05); ctx.stroke();
  dot(ctx, x, y - h, rx, ry, '#79b3a3'); dot(ctx, x, y - h - 1, rx - 3, ry - 2.4, '#13231f');
  poly(ctx, [[x - 10, y - h - 2], [x + 9, y - h - 7], [x + 11, y - h - 4], [x - 8, y - h + 2]], '#4f8f80');
  text(ctx, 'THANK YOU', x, y - 15, 4.6, '#f2e6c6');
  return s;
}

/** The waiting bench: no back, low, so nobody disappears behind it. */
export function paintWaitingBench(w: number, h: number) {
  const s = standing(w, h, 40, 10), { ctx, P } = s;
  shadow(ctx, P, w, h, [.2,w/2,w-.2]);
  for (const u of [0.16, w / 2 - 0.04, w - 0.24]) box(ctx, P, u, 0.06, u + 0.08, h - 0.06, 0, 19, ['#5a6a66', '#46544f', '#2e3835']);
  for (let k = 0; k < 3; k++) { const v = (k * h) / 3; cabinet(ctx, P, 0, v, w, v + h / 3 - 0.03, 19, 24, WOOD); }
  for (const u of [.19, w/2, w-.2]) for (const v of [.055,.35]) {
    const [x,y] = P(u,v,24);
    dot(ctx,x,y,1.7,1.2,ink); dot(ctx,x-.3,y-.4,1,.7,'#efcc81');
  }
  box(ctx, P, w * 0.62, 0.05, w * 0.62 + 0.24, 0.33, 24, 25, ['#f2ead2', '#cbbb94', '#a89870']); // somebody's paper
  return s;
}

/** A low planter: ferns, one of them glowing a little. */
export function paintPlanter(f: number, rand: () => number, festive = false) {
  const s = standing(f, f, festive ? 244 : 62, festive ? 52 : 22), { ctx, P } = s, z = 24;
  shadow(ctx, P, f, f);
  cabinet(ctx, P, 0, 0, f, f, 0, z, TEAL); cabinet(ctx, P, -0.02, -0.02, f + 0.02, f + 0.02, z - 5, z, ['#f6c766', C.gold, '#a8781c']);
  poly(ctx, [P(0.05, 0.05, z), P(f - 0.05, 0.05, z), P(f - 0.05, f - 0.05, z), P(0.05, f - 0.05, z)], '#3c2918');
  const [x, y] = P(f / 2, f / 2, z);
  if (festive) { spruce(ctx, x, y); return s; }
  dot(ctx,x,y,10,6,'#221c11');
  for (let i = 0; i < 17; i++) {
    const a = (i / 17) * Math.PI * 2 + rand() * 0.4, out = 12 + rand() * 10, up = 9 + rand() * 13, tx = x + Math.cos(a) * out, ty = y - up + Math.sin(a) * 9;
    const mx = (x + tx) / 2, my = y - up * 1.4, bend = tx < x ? -4 : 4;
    ctx.beginPath(); ctx.moveTo(x,y); ctx.quadraticCurveTo(mx-bend,my-4,tx,ty);
    ctx.quadraticCurveTo(mx+bend,my+5,x,y);
    ctx.fillStyle = i % 6 === 0 ? '#aeeb65' : ['#326638','#478643','#639c48'][i % 3];
    ctx.fill(); ctx.strokeStyle = 'rgba(24,63,34,.65)'; ctx.lineWidth = .9; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x,y); ctx.quadraticCurveTo(mx,my,tx,ty);
    ctx.strokeStyle = 'rgba(217,255,126,.54)'; ctx.stroke();
  }
  return s;
}

/** By the cap door: a low bench with two pairs of boots under it, a helmet and a Geiger counter on it. */
export function paintSurfaceKit(w: number, h: number) {
  const s = standing(w, h, 66, 10), { ctx, P } = s, z = 25;
  shadow(ctx, P, w, h);
  box(ctx, P, 0.03, 0, w - 0.03, 0.08, 0, z - 4, ['#2a4d45', '#1b362f', '#142923']);
  const boot = (u: number) => { const [x, y] = P(u, h - 0.1, 0); round(ctx, x - 4, y - 16, 8, 15, 2, '#33453f'); round(ctx, x - 4, y - 6, 13, 6, 3, '#33453f'); ctx.fillStyle = '#0f1614'; ctx.fillRect(x - 4, y - 1, 13, 1.8); ctx.fillStyle = '#7fa598'; ctx.fillRect(x - 4, y - 15, 8, 2); ctx.fillRect(x + 4, y - 5, 4, 1.2); };
  for (const u of [0.28, 0.5, 0.92, 1.14]) boot(u);
  for (const u of [0.05, w - 0.13]) box(ctx, P, u, 0.04, u + 0.08, h - 0.04, 0, z - 4, DARK);
  cabinet(ctx, P, 0, 0, w, h, z - 4, z, WOOD);
  // The helmet: a yellow hood with a dark window.
  { const [x, y] = P(0.42, h / 2, z); dot(ctx, x, y, 14, 7, 'rgba(20,8,4,0.4)');
    const shell = ctx.createRadialGradient(x-6,y-19,2,x,y-12,17);
    shell.addColorStop(0,'#fff1a1'); shell.addColorStop(.55,'#f0ac29'); shell.addColorStop(1,'#974518');
    ctx.fillStyle = shell; ctx.beginPath(); ctx.moveTo(x - 13, y); ctx.lineTo(x - 12, y - 15); ctx.quadraticCurveTo(x, y - 34, x + 12, y - 15); ctx.lineTo(x + 13, y); ctx.quadraticCurveTo(x, y + 6, x - 13, y); ctx.fill();
    ctx.closePath(); ctx.lineWidth = 1.6; ctx.strokeStyle = ink; ctx.stroke();
    round(ctx,x-10,y-20,19,14,6,'#643919');
    round(ctx, x - 8, y - 19, 15, 11, 4, '#1c2a28'); ctx.fillStyle = 'rgba(200,255,122,0.5)'; ctx.fillRect(x - 6, y - 17, 5, 2); dot(ctx, x, y - 2, 5, 4, '#252325');
    dot(ctx,x-1,y-3,3,2,'#76857b'); line(ctx,[x+1,y-16],[x-3,y-11],'#7aba9b',1.6);
  }
  // The Geiger counter: a teal box with a dial, a handle and its probe.
  dot(ctx,...P(1.19,.22,z),15,7,'rgba(36,14,4,.5)');
  cabinet(ctx, P, 1.02, 0.1, 1.36, 0.32, z, z + 14, ['#6aa594', '#3f7d70', '#2a5a50']);
  onFront(ctx, P, 0.32, () => { dot(ctx, 1.13 * FT, -z - 7, 6.4, 6.4, C.teal); dot(ctx, 1.13 * FT, -z - 7, 5, 5, '#f2ead2'); ctx.strokeStyle = C.red; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(1.13 * FT, -z - 5); ctx.lineTo(1.13 * FT + 3, -z - 10); ctx.stroke(); dot(ctx, 1.28 * FT, -z - 7, 2, 2, C.glow); });
  { const [x, y] = P(1.19, 0.2, z + 14); ctx.strokeStyle = '#2a2a28'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 7, y - 1); ctx.lineTo(x - 7, y - 6); ctx.lineTo(x + 7, y - 6); ctx.lineTo(x + 7, y + 1); ctx.stroke(); }
  return s;
}

/** Lost Property: two open shelves against the left wall. On the lower one, a bear with a
 *  luggage tag and, beside it, a jar somebody hopes to swap. */
export const LOST = { w: 0.42, h: 1.05, tall: 84 };
export function paintLostProperty() {
  const { w, h, tall } = LOST, s = standing(w, h, tall + 18, 10), { ctx, P } = s, L = h * FT;
  shadow(ctx, P, w, h);
  cabinet(ctx, P, 0, 0, w, h, 0, tall, WOOD);
  onSide(ctx, P, w, h, tall, () => {
    round(ctx, 3, 3, L - 6, 12, 2, C.teal); text(ctx, 'LOST PROPERTY', L / 2, 9.4, 8, C.gold);
    for (const y of [18, 50]) { round(ctx, 4, y, L - 8, 29, 1, '#24140a'); ctx.fillStyle = '#c08a52'; ctx.fillRect(4, y + 28, L - 8, 2); }
    for (const y of [18,50]) {
      round(ctx,7,y+4,L-14,23,3,'#492819');
      line(ctx,[7,y+28],[L-8,y+28],gleam,1.5);
    }
    // Above: a hat, a lone boot, an umbrella.
    dot(ctx, 19, 44, 12, 3, '#54483a'); round(ctx, 12, 32, 14, 11, 4, '#6b5b48'); ctx.fillStyle = C.red; ctx.fillRect(12, 40, 14, 2.5);
    round(ctx, 37, 28, 7, 16, 2, '#3f7d70'); round(ctx, 37, 40, 13, 6, 3, '#3f7d70');
    line(ctx,[15,33],[23,33],gleam,2); line(ctx,[37,29],[44,29],C.gold,2);
    line(ctx,[38,45],[49,45],ink,2);
    poly(ctx,[[55,46],[56,30],[65,33]],'#80b9ad');
    line(ctx,[56,44],[61,29],C.teal);
    ctx.strokeStyle = C.gold; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(60,31);
    ctx.bezierCurveTo(66,19,57,20,57,25); ctx.stroke();
    // Below: the bear.
    const fur = '#b57a42', b = (x: number, y: number, r: number, c = fur) => dot(ctx, x, y, r, r, c);
    dot(ctx, 21, 71, 9, 8, fur); b(14, 77, 3.6); b(28, 77, 3.6); b(12, 69, 3); b(30, 69, 3);
    b(14,55,4); b(28,55,4); b(14,55,2,'#67321d'); b(28,55,2,'#67321d');
    b(21,61,9,'#65341f'); b(21,60,8.5,'#dc9952');
    dot(ctx,21,63,5,3.6,'#ffe0aa');
    for (const x of [17,25]) { b(x,59,1.6,'#26170e'); b(x-.4,58.5,.5,'#fff'); }
    b(21,62,1.6,'#28180e');
    line(ctx,[15,68],[27,68],C.red,2.7); b(14,76,2,'#ebbb82'); b(28,76,2,'#ebbb82');
    ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(24, 67); ctx.lineTo(32, 71); ctx.stroke(); round(ctx, 30, 69, 9, 6, 1, '#f2e6c6');
    b(32,72,1.1,ink); line(ctx,[35,71],[37,71],'#8b5929');
    // And the jar.
    round(ctx,47,57,17,21,4,'#30634e'); line(ctx,[49,76],[62,76],C.paleTeal,2);
    round(ctx, 48, 58, 15, 19, 3, 'rgba(170,220,190,0.55)'); round(ctx, 49, 55, 13, 4, 1, C.gold); round(ctx, 54, 62, 4, 13, 2, '#e8b48e'); round(ctx, 54.6, 62.4, 2.8, 3, 1, '#f6d8c0');
    ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(50, 61, 1.4, 13);
  });
  return s;
}

/** Beside the cap door, where he reads it before going out. */
export function paintThumbSign(ctx: Ctx, fw: number) {
  const w = 122, h = 82; ctx.scale(fw / w, fw / w);
  ctx.fillStyle = '#4a2a16'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#efe6cf'; ctx.fillRect(2, 2, w - 4, h - 4);
  ctx.fillStyle = C.red; ctx.fillRect(2, 2, w - 4, 15); text(ctx, 'BEFORE GOING OUT', w / 2, 10.5, 9.5, '#fff6dc');
  // A flared stem and scalloped cap, separated from the thumb by dark sky.
  round(ctx,5,20,53,57,3,'#123830');
  poly(ctx,[[10,67],[17,57],[19,40],[24,40],[26,57],[32,67]],'#92cf55');
  dot(ctx,21,65,13,3,C.glow); dot(ctx,21,49,10,2.6,C.glow);
  dot(ctx,21,38,12,6,'#6da840');
  dot(ctx,13,36,6,6,C.glow); dot(ctx,28,35,7,6,C.glow); dot(ctx,21,32,9,8,C.glow);
  dot(ctx,19,29,5,3,'#f2ffad');
  // A bent thumb, folded fingers and a uniform cuff.
  ctx.beginPath(); ctx.moveTo(36,71); ctx.lineTo(31,55);
  ctx.quadraticCurveTo(40,44,37,33); ctx.bezierCurveTo(35,23,46,21,48,34);
  ctx.lineTo(49,45); ctx.quadraticCurveTo(56,47,55,58);
  ctx.lineTo(53,71); ctx.closePath(); ctx.fillStyle = '#f2b57e'; ctx.fill();
  ctx.strokeStyle = '#622f1b'; ctx.lineWidth = 1.6; ctx.stroke();
  round(ctx,39,28,6,9,3,'#fff0ce');
  for (let i = 0; i < 3; i++) {
    round(ctx,28+i,46+7*i,18-i,10,5,'#85442a');
    round(ctx,29+i,47+7*i,15-i,7,3.5,'#ffca90');
  }
  round(ctx,33,69,22,7,2,C.midTeal); line(ctx,[34,70],[54,70],C.gold,2);
  const x0 = 88;
  text(ctx, 'HOLD UP', x0, 28, 12, '#22433c'); text(ctx, 'A THUMB', x0, 41, 12, '#22433c');
  text(ctx, 'CLOUD BIGGER?', x0, 54, 8.6, '#22433c'); text(ctx, 'STAY IN', x0, 69, 16, C.red);
  for (const [x, y] of [[5, 5], [w - 5, 5], [5, h - 5], [w - 5, h - 5]]) dot(ctx, x, y, 1.4, 1.4, '#7a5a34');
}
