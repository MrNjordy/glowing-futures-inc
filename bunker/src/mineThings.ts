import { fineCanvas } from './fine';
import { C, text } from './decor';
import { type Pt, box, canvas, onFront, poly, rng, standing } from './draw';
import { HH, HW } from './iso';
import { bottleCap } from './mine';

// What the Mine Shaft is furnished with, all drawn in code: the cap sorter and the bear it keeps
// rejecting, the supervisor's board, half a cart to sit in, the canary, the crowbar behind glass,
// the asteroid, the mole and its hills, and the spare tunnel. Positions and behaviour are in
// src/mine.ts.

export type Ctx = CanvasRenderingContext2D;
export type Proj = (u: number, v: number, z?: number) => Pt;
type Tones = [string, string, string];
export const STEEL: Tones = ['#5f978b', '#386e63', '#234a42'], DARK: Tones = ['#4a5652', '#2c3734', '#1b2321'], WOOD: Tones = ['#a87a4c', '#805634', '#5c3d24'], MUSTARD: Tones = ['#e8bc5c', '#c08e34', '#835c1c'];

export const dot = (ctx: Ctx, x: number, y: number, rx: number, ry: number, col: string | CanvasGradient, turn = 0) => { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2); ctx.fill(); };
export function line(ctx: Ctx, pts: Pt[], col: string, width = 1) {
  ctx.strokeStyle = col; ctx.lineWidth = width; ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath(); for (const p of pts) ctx.lineTo(...p); ctx.stroke();
}
/** Lettering that never runs off its plate: smaller if it would be wider than `max`. */
export function plate(ctx: Ctx, s: string, x: number, y: number, size: number, col: string, max: number) {
  text(ctx, '', 0, 0, size, col); text(ctx, s, x, y, Math.min(size, size * max / ctx.measureText(s).width), col);
}
export function shade(ctx: Ctx, P: Proj, u0: number, v0: number, u1: number, v1: number) {
  ctx.save(); ctx.shadowBlur = 9; ctx.shadowOffsetY = 3; ctx.shadowOffsetX = 2; ctx.shadowColor = 'rgba(18,9,3,.72)';
  poly(ctx, [P(u0, v0), P(u1 + 0.05, v0), P(u1 + 0.05, v1 + 0.05), P(u0, v1 + 0.05)], 'rgba(18,10,4,.51)'); ctx.restore();
}
/** Draw on a face that looks along +gx (u = const): x along it from its near end at 70 a tile, y down from the floor line. */
function onSide(ctx: Ctx, P: Proj, u: number, v1: number, draw: () => void) {
  const [x, y] = P(u, v1, 0);
  ctx.save(); ctx.transform(HW / 70, -HH / 70, 0, 1, x, y); draw(); ctx.restore();
}
/** Rust and scrapes, only where something is drawn already. */
export function wear(ctx: Ctx, rand: () => number, n: number) {
  const { width: w, height: h } = ctx.canvas; ctx.save(); ctx.globalCompositeOperation = 'source-atop';
  for (let k = 0; k < n; k++) { ctx.fillStyle = rand() < 0.7 ? `rgba(130,66,24,${0.12 + rand() * 0.3})` : `rgba(255,240,205,${rand() * 0.16})`; ctx.fillRect(rand() * w, rand() * h, 1 + rand() * 3, 1 + rand() * 2); }
  ctx.restore();
}
export const rivets = (ctx: Ctx, x0: number, x1: number, y: number, step = 12) => { for (let x = x0; x <= x1; x += step) { dot(ctx, x, y + 0.6, 1.5, 1.5, '#10201c'); dot(ctx, x - 0.3, y, 1, 1, '#9cc8bb'); } };

// ---------- the cap sorter ----------

/** In tiles from its own back corner: the machine, the belt up to it, and its two bins. */
export const SORTER = { w: 2.8, h: 1.4, body: { w: 1.4, d: 0.86, tall: 104 }, belt: { v0: 0.2, v1: 0.64, from: 2.74, to: 1.4, z0: 15, z1: 70 }, caps: [0.02, 0.92, 0.6, 1.38], not: [0.7, 0.92, 1.5, 1.38], bin: 27, pad: 14, tall: 128, crank: { u: 0.29, z: 50 }, lamps: [0.36, 1.04] } as const;
/** How high the belt is at `u`. */
export const beltZ = (u: number) => { const b = SORTER.belt; return b.z0 + ((b.from - u) / (b.from - b.to)) * (b.z1 - b.z0); };
const sorterBox = () => standing(SORTER.w, SORTER.h, SORTER.tall, SORTER.pad);

export function paintSorter() {
  const s = sorterBox(), { ctx, P } = s, { body, belt } = SORTER, rand = rng(57);
  shade(ctx, P, 0, 0, body.w, SORTER.h); shade(ctx, P, body.w, belt.v0, belt.from, belt.v1);
  // The belt's frame: legs, two long sides, the drum at its foot. (The belt itself: paintBelt.)
  for (const u of [1.75, 2.3]) for (const v of [belt.v0, belt.v1 - 0.05]) box(ctx, P, u, v, u + 0.06, v + 0.05, 0, beltZ(u) - 4, DARK);
  poly(ctx, [P(belt.from, belt.v1, belt.z0 - 9), P(belt.to, belt.v1, belt.z1 - 9), P(belt.to, belt.v1, belt.z1 + 4), P(belt.from, belt.v1, belt.z0 + 4)], MUSTARD[1]);
  poly(ctx, [P(belt.from, belt.v0, belt.z0 - 9), P(belt.from, belt.v1, belt.z0 - 9), P(belt.from, belt.v1, belt.z0 + 2), P(belt.from, belt.v0, belt.z0 + 2)], MUSTARD[2]);
  line(ctx, [P(belt.from, belt.v1, belt.z0 + 4), P(belt.to, belt.v1, belt.z1 + 4)], '#ffe09a', 1.4);
  for (let k = 0; k < 7; k++) { const u = belt.from - 0.1 - k * 0.2; dot(ctx, ...P(u, belt.v1, beltZ(u) - 3), 2.6, 3.4, '#241a0c'); dot(ctx, ...P(u, belt.v1, beltZ(u) - 3.5), 1.2, 1.6, '#d8c89a'); }
  // The machine: a plinth, a riveted body, the mouth the belt goes into.
  box(ctx, P, 0.03, 0.03, body.w - 0.03, body.d - 0.02, 0, 8, DARK);
  box(ctx, P, 0, 0, body.w, body.d, 8, body.tall, STEEL);
  line(ctx, [P(0, body.d, body.tall), P(body.w, body.d, body.tall), P(body.w, 0, body.tall)], '#afc9ab', 2);
  for (const u of SORTER.lamps) {
    const [x, y] = P(u, 0.42, body.tall);
    dot(ctx, x + 4, y + 2, 11, 5, '#17271866', 0.3);
  }
  onSide(ctx, P, body.w, body.d, () => {
    ctx.fillStyle = MUSTARD[1]; ctx.fillRect(8, -102, 44, 40); ctx.fillStyle = '#0a0f0d'; ctx.fillRect(12, -98, 36, 33);
    for (let k = 0; k < 6; k++) { ctx.fillStyle = k % 2 ? '#22201a' : '#36322a'; ctx.fillRect(12 + k * 6, -98, 6, 11 + (k % 3) * 2); } // rubber flaps
    for (let y = -54; y < -14; y += 6) { ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(14, y, 32, 2.4); }
  });
  onFront(ctx, P, body.d, () => {
    const w = body.w * 70;
    ctx.fillStyle = '#20180e'; ctx.fillRect(4, -101, w - 8, 22); ctx.fillStyle = C.cream; ctx.fillRect(6, -99, w - 12, 18); plate(ctx, 'CAP SORTER', w / 2, -89.3, 14.5, '#143a31', w - 16);
    ctx.fillStyle = C.gold; ctx.fillRect(0, -76, w, 3); rivets(ctx, 6, w - 4, -70);
    ctx.fillStyle = '#142a25'; ctx.beginPath(); ctx.arc(SORTER.crank.u * 70, -SORTER.crank.z, 15, 0, 7); ctx.fill();
    for (const [u0, , u1] of [SORTER.caps, SORTER.not]) { const m = (Math.max(u0, 0.06) + Math.min(u1, 1.34)) * 35; ctx.fillStyle = '#0c1412'; ctx.beginPath(); ctx.moveTo(m - 14, -34); ctx.lineTo(m + 14, -34); ctx.lineTo(m + 18, -14); ctx.lineTo(m - 18, -14); ctx.fill(); } // the chutes
    for (const [x, y] of [[47, -61]]) { dot(ctx, x, y, 7.5, 7.5, '#20180e'); dot(ctx, x, y, 6, 6, '#f2e7c8'); line(ctx, [[x, y + 1], [x + (x > 70 ? 3.6 : -3), y - 3]], C.red, 1.2); }
  });
  // On its roof, two lamps in cages: yes and no.
  for (const [k, u] of SORTER.lamps.entries()) {
    const [x, y] = P(u, 0.42, body.tall); dot(ctx, x, y, 11, 6.5, '#182622'); dot(ctx, x, y - 2, 9, 5, '#46605a');
    ctx.fillStyle = k ? '#7a2a1c' : '#3c6a2c'; ctx.beginPath(); ctx.roundRect(x - 6.5, y - 18, 13, 17, [7, 7, 3, 3]); ctx.fill(); dot(ctx, x - 2, y - 13, 1.8, 3.4, 'rgba(255,255,255,.5)');
  }
  bin(ctx, P, SORTER.caps, false); bin(ctx, P, SORTER.not, false);
  // What it has let through so far.
  for (let k = 0; k < 26; k++) { const [x, y] = P(0.12 + rand() * 0.38, 1.02 + rand() * 0.26, SORTER.bin - 3 + (k / 26) * 9); bottleCap(ctx, x, y, 5.6, rand() < 0.55, rand() * 3, 0.55 + rand() * 0.25); }
  bin(ctx, P, SORTER.caps, true);
  wear(ctx, rand, 420); return s;
}
/** A bin: its inside, or (`near`) the two sides that face him, with its label. */
function bin(ctx: Ctx, P: Proj, [u0, v0, u1, v1]: readonly [number, number, number, number], near: boolean) {
  const z = SORTER.bin, not = u0 > 0.5;
  if (!near) { poly(ctx, [P(u0, v0, z), P(u1, v0, z), P(u1, v1, z), P(u0, v1, z)], '#15100a'); poly(ctx, [P(u0, v0, 6), P(u1, v0, 6), P(u1, v0, z + 2), P(u0, v0, z + 2)], '#3e2a18'); return; }
  poly(ctx, [P(u0, v1, 0), P(u1, v1, 0), P(u1, v1, z), P(u0, v1, z)], WOOD[1]); poly(ctx, [P(u1, v0, 0), P(u1, v1, 0), P(u1, v1, z), P(u1, v0, z)], WOOD[2]);
  line(ctx, [P(u0, v1, z), P(u1, v1, z), P(u1, v0, z)], '#cc9c68', 2);
  onFront(ctx, P, v1, () => {
    const x = u0 * 70, w = (u1 - u0) * 70; ctx.fillStyle = 'rgba(40,22,10,.6)'; ctx.fillRect(x, -14, w, 1.4);
    ctx.fillStyle = '#f4e4c4'; ctx.fillRect(x + 4, -23, w - 8, 17); plate(ctx, not ? 'NOT A CAP' : 'CAPS', x + w / 2, -14, 12, not ? C.red : C.teal, w - 13);
  });
}
/** The near side of the NOT A CAP bin alone, to go in front of whoever is in it. */
export function paintNotBin() { const s = sorterBox(); bin(s.ctx, s.P, SORTER.not, true); return s.c; }
/** The belt, `k` quarters of a slat along. */
export function paintBelt(k: number) {
  const s = sorterBox(), { ctx, P } = s, { v0, v1, from, to } = SORTER.belt, at = (u: number, v: number, up = 0) => P(u, v, beltZ(u) + up);
  poly(ctx, [at(from, v0), at(to, v0), at(to, v1), at(from, v1)], '#24211e');
  for (let u = from - (k / 4) * 0.16; u > to; u -= 0.16) poly(ctx, [at(u, v0), at(Math.max(to, u - 0.05), v0), at(Math.max(to, u - 0.05), v1), at(u, v1)], '#4c453c');
  line(ctx, [at(from, v0, 3), at(to, v0, 3)], MUSTARD[2], 3.4); line(ctx, [at(from, v0, 4), at(to, v0, 4)], MUSTARD[0], 1.2);
  return s.c;
}
/** The crank on its front, turned `k` eighths. */
export function paintCrank(k: number) {
  const { c, ctx } = fineCanvas(44, 56); ctx.translate(22, 28); ctx.transform(HW / 70, HH / 70, 0, 1, 0, 0);
  const a = (k / 8) * Math.PI * 2 - 0.7;
  dot(ctx, 1, 2, 13, 13, 'rgba(0,0,0,.45)'); ctx.strokeStyle = '#8e2c1c'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, 11, 0, 7); ctx.stroke(); ctx.strokeStyle = '#e4583a'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(0, -0.6, 11, 0, 7); ctx.stroke();
  for (let q = 0; q < 4; q++) line(ctx, [[0, 0], [Math.cos(a + q * Math.PI / 2) * 10, Math.sin(a + q * Math.PI / 2) * 10]], '#c8452c', 2.6);
  dot(ctx, 0, 0, 3.4, 3.4, '#f0c860'); const hx = Math.cos(a) * 11, hy = Math.sin(a) * 11; dot(ctx, hx, hy + 1, 4.8, 4.8, '#20180e'); dot(ctx, hx, hy, 4, 4, '#f2e0b4');
  return c;
}
export function paintCap(gold: boolean) { const { c, ctx } = canvas(20, 18); bottleCap(ctx, 10, 9, 7, gold, 0.3, 0.7); return c; }

/** The bear: sitting up, patient, with his paperwork. He stands on his bottom edge. */
export function paintAppealBear() {
  const { c, ctx } = fineCanvas(56, 68), x = 28, fur = (cx: number, cy: number, r: number) => { const g = ctx.createRadialGradient(cx - r * 0.4, cy - r * 0.5, 1, cx, cy, r * 1.1); g.addColorStop(0, '#e6b074'); g.addColorStop(1, '#a86c38'); return g; };
  for (const s of [-1, 1]) { dot(ctx, x + s * 12, 11, 6.6, 6.6, '#5a3014'); dot(ctx, x + s * 12, 11, 5.6, 5.6, '#bf8445'); dot(ctx, x + s * 12, 11.6, 3, 3, '#6e3820'); }
  dot(ctx, x, 49, 16, 16, '#5a3014'); dot(ctx, x, 48.6, 15, 15, fur(x, 48, 15)); dot(ctx, x, 51, 9, 10, '#efca94');
  for (const s of [-1, 1]) { dot(ctx, x + s * 11, 61, 7, 6.2, '#5a3014'); dot(ctx, x + s * 11, 60.6, 6, 5.3, '#c88c50'); dot(ctx, x + s * 11, 61, 3.2, 2.8, '#efca94'); }
  dot(ctx, x, 22, 17, 15, '#5a3014'); dot(ctx, x, 21.6, 16, 14, fur(x, 21, 16)); dot(ctx, x, 27, 7.4, 5.4, '#f6d8a4'); dot(ctx, x, 24.4, 2.9, 2.1, '#28180e');
  for (const s of [-1, 1]) { dot(ctx, x + s * 6.6, 19.4, 2.1, 2.5, '#1a0f08'); dot(ctx, x + s * 6.6 - 0.7, 18.5, 0.8, 0.8, '#fff'); line(ctx, [[x + s * 4, 14.6], [x + s * 9, 15.8]], '#5a3014', 1.4); }
  line(ctx, [[x - 2.6, 30.4], [x, 29.4], [x + 2.6, 30.4]], '#5a3014', 1.2);
  // The form, held up in both paws.
  ctx.save(); ctx.translate(x, 46); ctx.rotate(-0.07); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(-14, -8, 30, 18); ctx.fillStyle = '#fbf4de'; ctx.fillRect(-15, -9.5, 30, 18); plate(ctx, 'APPEAL', 0, -3.6, 8, C.red, 25); ctx.fillStyle = '#8a8270'; for (const y of [2, 5]) ctx.fillRect(-11, y, y > 3 ? 14 : 22, 1.2); ctx.restore();
  for (const s of [-1, 1]) { dot(ctx, x + s * 15, 45, 5, 5.6, '#5a3014'); dot(ctx, x + s * 15, 44.6, 4.2, 4.8, '#c88c50'); }
  return c;
}

// ---------- on the walls ----------

/** The supervisor's chalkboard, flat. `who` is on shift; `woe` is what comes with it. */
export function paintBoard(ctx: Ctx, w: number, h: number, who: string, woe: string) {
  const rand = rng(77), fit = (s: string, y: number, size: number, col: string) => { text(ctx, '', 0, 0, size, col); const over = ctx.measureText(s).width / (w - 20); text(ctx, s, w / 2, y, over > 1 ? size / over : size, col); };
  ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(4, 5, w - 4, h - 5); ctx.fillStyle = '#4a3018'; ctx.fillRect(0, 0, w - 3, h - 4); ctx.fillStyle = '#a4743e'; ctx.fillRect(1.5, 1.5, w - 6, h - 7);
  const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#2c4a42'); g.addColorStop(1, '#183029'); ctx.fillStyle = g; ctx.fillRect(6, 6, w - 15, h - 16);
  for (let k = 0; k < 26; k++) { ctx.fillStyle = `rgba(230,240,225,${rand() * 0.06})`; ctx.fillRect(6 + rand() * (w - 50), 6 + rand() * (h - 24), 10 + rand() * 30, 2 + rand() * 7); }
  line(ctx,[[2,h-7],[2,2],[w-6,2]],'#e6b470',2);
  line(ctx,[[6,h-12],[6,6],[w-10,6]],'#1a1511b0',3);
  line(ctx,[[w-6,3],[w-6,h-7],[4,h-7]],'#543318',3);
  for (const a of [3.5,w-6.5]) for (const b of [3.5,h-8]) {
    dot(ctx,a,b,1.7,1.7,'#321f12'); dot(ctx,a-0.4,b-0.5,1,1,'#d4af6d');
  }
  fit('ACTING SUPERVISOR', 16, 10.5, '#f4d88a'); fit(who.toUpperCase(), 36, 19, '#fbfaf0');
  ctx.strokeStyle = 'rgba(250,250,240,.55)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(14, 50); ctx.quadraticCurveTo(w / 2, 48, w - 17, 51); ctx.stroke();
  fit('INHERITS:', 61, 9.5, '#a8d4c4'); fit(woe, 76, 12, '#ffb49a');
  ctx.fillStyle = '#20190ec0'; ctx.fillRect(4,h-8,w-6,7);
  ctx.fillStyle = '#d6a35d'; ctx.fillRect(2,h-12,w-7,4);
  ctx.fillStyle = '#6e4a26'; ctx.fillRect(3, h - 10, w - 9, 5); ctx.fillStyle = '#fbfaf0'; ctx.fillRect(w * 0.6, h - 13, 13, 3); ctx.fillStyle = '#c8b48a'; ctx.fillRect(w * 0.2, h - 15, 16, 5);
}

/** The canary's cage and its sign, hanging from a chain. (Its middle: `CAGE`.) The bird is separate. */
export const CAGE = { w: 84, h: 142, x: 42, y: 76 };
export function paintCage() {
  const { c, ctx } = fineCanvas(CAGE.w, CAGE.h), { x, y } = CAGE;
  for (let k = 0; k < 7; k++) { ctx.strokeStyle = k % 2 ? '#8a8474' : '#57523f'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.ellipse(x, 3 + k * 5.6, k % 2 ? 1.2 : 2.4, 3.6, 0, 0, 7); ctx.stroke(); }
  // Dark inside, so all of it can be clicked, not only its bars.
  ctx.fillStyle = 'rgba(12,16,10,.62)'; ctx.beginPath(); ctx.moveTo(x - 24, y + 25); ctx.lineTo(x - 24, y - 8); ctx.quadraticCurveTo(x - 23, y - 32, x, y - 36); ctx.quadraticCurveTo(x + 23, y - 32, x + 24, y - 8); ctx.lineTo(x + 24, y + 25); ctx.fill();
  dot(ctx, x, y + 27, 24, 7.6, '#6a4818'); dot(ctx, x, y + 24, 24, 7.6, '#d8a848'); dot(ctx, x, y + 24, 20, 5.6, '#3a2c18');
  for (const dx of [-19,-12,12,19]) {
    line(ctx,[[x+dx,y+22],[x+dx,y-12],[x+dx*0.4,y-30]],'#826434',1.3);
  }
  line(ctx, [[x - 17, y + 9], [x + 17, y + 9]], '#8a5e36', 2.6); // his perch
  for (const [dx, s] of [[-15, 0], [16, 0]]) line(ctx, [[x + dx * 0.6, y + 25 + s], [x + dx * 0.6, y + 41]], '#57523f', 1.4);
  ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(x - 32, y + 42, 68, 21); ctx.fillStyle = '#4a3018'; ctx.fillRect(x - 35, y + 39, 70, 22); ctx.fillStyle = '#f2e4bc'; ctx.fillRect(x - 33, y + 41, 66, 18); plate(ctx, 'IF DARK, LEAVE', x, y + 50.6, 11, C.red, 60);
  line(ctx,[[x-33,y+41],[x+32,y+41]],'#fffbe2',1.8);
  line(ctx,[[x-33,y+59],[x+32,y+59]],'#a17d47',1.8);
  for (const dx of [-31,31]) dot(ctx,x+dx,y+50,1.4,1.4,'#735127');
  return c;
}
/** The bars that go in front of him. */
export function paintBars() {
  const { c, ctx } = fineCanvas(CAGE.w, CAGE.h), { x, y } = CAGE;
  for (const k of [-1, -0.66, -0.3, 0.3, 0.66, 1]) { ctx.strokeStyle = '#7a5a20'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(x + k * 24, y + 25 + (1 - k * k) * 6); ctx.lineTo(x + k * 24, y - 8); ctx.quadraticCurveTo(x + k * 23, y - 32, x, y - 36); ctx.stroke(); ctx.strokeStyle = '#f0cc78'; ctx.lineWidth = 0.9; ctx.stroke(); }
  ctx.strokeStyle = '#d8a848'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.ellipse(x, y - 6, 24, 6, 0, 0, Math.PI); ctx.stroke(); dot(ctx, x, y - 37, 4, 3, '#d8a848');
  for (const dy of [24,28]) {
    ctx.beginPath(); ctx.ellipse(x,y+dy,24,6,0,0,Math.PI);
    ctx.strokeStyle = dy === 24 ? '#ffe098' : '#986522'; ctx.lineWidth = 1.8; ctx.stroke();
  }
  return c;
}
/** The canary: lit, or not. It stands on its bottom edge. */
export function paintCanary(lit: boolean) {
  const { c, ctx } = canvas(34, 34), g = ctx.createRadialGradient(13, 12, 1, 17, 17, 15), [a, b, d] = lit ? ['#fdffd0', '#d4ff5a', '#7cc428'] : ['#6c7458', '#4c5440', '#2e3428'];
  g.addColorStop(0, a); g.addColorStop(0.5, b); g.addColorStop(1, d);
  poly(ctx, [[22, 20], [33, 27], [30, 30], [19, 25]], d); dot(ctx, 17, 20, 9.5, 8.6, g); dot(ctx, 12, 11.5, 7, 6.8, g); dot(ctx, 20, 20, 6, 4.4, d, 0.5); dot(ctx, 19.4, 19.2, 5.4, 3.4, b, 0.5);
  poly(ctx, [[6.4, 10], [1, 13], [6.6, 14.4]], lit ? '#ff9a3a' : '#5c4a34'); dot(ctx, 10, 10, 1.5, 1.8, '#141a0c'); if (lit) dot(ctx, 9.5, 9.3, 0.6, 0.6, '#fff');
  for (const x of [14.5, 19]) line(ctx, [[x, 27], [x, 33]], lit ? '#e88a30' : '#4a3c2c', 1.5);
  return c;
}

/** The crowbar's case, flat. */
export function paintCase(ctx: Ctx, w: number, h: number) {
  ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(4, 5, w - 4, h - 5);
  ctx.fillStyle = '#7e2114'; ctx.fillRect(0, 0, w - 3, h - 4); ctx.fillStyle = '#d64a30'; ctx.fillRect(1.5, 1.5, w - 6, h - 7);
  ctx.fillStyle = '#f6ecd0'; ctx.fillRect(6, 6, w - 15, 34); text(ctx, 'IN CASE OF', (w - 3) / 2, 14.4, 10.5, C.teal); text(ctx, 'PHYSICS', (w - 3) / 2, 29.6, 15.5, C.red);
  const y = 44, hh = h - 54, g = ctx.createLinearGradient(0, y, w, y + hh); g.addColorStop(0, '#54746c'); g.addColorStop(1, '#203630'); ctx.fillStyle = g; ctx.fillRect(6, y, w - 15, hh);
  // The crowbar, on two hooks.
  const m = y + hh * 0.56; ctx.save(); ctx.translate(w / 2 - 1, m); ctx.rotate(-0.2);
  for (const [col, lw, dy] of [['rgba(0,0,0,.45)', 6, 2.6], ['#5c1a10', 6, 0], ['#e8583c', 4, -0.4], ['#ffb098', 1.2, -1.6]] as const) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(-28, 3 + dy); ctx.lineTo(-22, dy); ctx.lineTo(18, dy); ctx.quadraticCurveTo(28, dy, 27, -8 + dy); ctx.quadraticCurveTo(25, -13 + dy, 20, -10 + dy); ctx.stroke(); }
  ctx.restore(); ctx.fillStyle = '#d8a848'; for (const x of [w * 0.3, w * 0.62]) ctx.fillRect(x, m + 1, 4, 8);
  line(ctx,[[2,h-7],[2,2],[w-6,2]],'#ffa578',2);
  line(ctx,[[w-5,3],[w-5,h-6],[3,h-6]],'#702212',3);
  line(ctx,[[7,h-12],[7,y+1],[w-10,y+1]],'#15231ecc',3);
  for (const b of [y+9,h-20]) {
    ctx.fillStyle='#421f14'; ctx.fillRect(0,b,6,10);
    ctx.fillStyle='#dfb366'; ctx.fillRect(1,b,3,8);
  }
  dot(ctx,w-6,m,3.7,4.2,'#412417'); dot(ctx,w-7,m-1,2.5,3,'#dcaa54');
  // The glass.
  ctx.save(); ctx.beginPath(); ctx.rect(6, y, w - 15, hh); ctx.clip(); ctx.fillStyle = 'rgba(210,240,230,.16)'; ctx.fillRect(6, y, w, hh); ctx.fillStyle = 'rgba(255,255,255,.24)'; ctx.beginPath(); ctx.moveTo(14, y); ctx.lineTo(26, y); ctx.lineTo(10, y + hh); ctx.lineTo(-2, y + hh); ctx.fill(); ctx.beginPath(); ctx.moveTo(32, y); ctx.lineTo(36, y); ctx.lineTo(20, y + hh); ctx.lineTo(16, y + hh); ctx.fill(); ctx.restore();
}
/** What stands under it: a crate, and the loose things that go up with it. */
export const CRATE = { w: 0.5, h: 0.5, tall: 30 };
export function paintCrate() {
  const { w, h, tall } = CRATE, s = standing(w, h, tall, 8), { ctx, P } = s;
  shade(ctx,P,0,0,w,h);
  box(ctx, P, 0, 0, w, h, 0, tall, WOOD);
  for (const v of [0.16,0.33]) line(ctx,[P(0,v,tall),P(w,v,tall)],'#5d361f',1);
  for (const u of [0.05,0.45]) for (const v of [0.05,0.45]) dot(ctx,...P(u,v,tall),1.3,1,'#452714');
  for (const v of [0.05,0.45]) {
    line(ctx,[P(w,v,1),P(w,v,tall-2)],'#482815',4);
    line(ctx,[P(w,v,2),P(w,v,tall-1)],'#94633b',2);
  }
  for (const z of [10, 20]) line(ctx, [P(0, h, z), P(w, h, z), P(w, 0, z)], 'rgba(40,22,10,.7)', 1.3);
  line(ctx, [P(0.05, h, 4), P(w - 0.05, h, tall - 4)], '#5c3d24', 4); line(ctx, [P(0.05, h, 5), P(w - 0.05, h, tall - 3)], '#b88a5a', 2); line(ctx, [P(0, h, tall), P(w, h, tall), P(w, 0, tall)], '#cc9c68', 1.4); return s;
}
export function paintMug() {
  const { c, ctx } = fineCanvas(24, 22); ctx.strokeStyle = '#d8ceb0'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(17, 11, 4.4, -1.5, 1.6); ctx.stroke();
  const g = ctx.createLinearGradient(4, 0, 17, 0); g.addColorStop(0, '#927e5f'); g.addColorStop(0.28,'#fff8e4'); g.addColorStop(0.7,'#d0c197'); g.addColorStop(1, '#64533a'); ctx.fillStyle = g; ctx.fillRect(4, 5, 13, 13); dot(ctx, 10.5, 18, 6.5, 2.6, g); dot(ctx, 10.5, 5, 6.5, 2.6, '#fff8e4'); dot(ctx, 10.5, 5.2, 5, 1.8, '#86c83c'); ctx.strokeStyle = C.red; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(10.5,10,6,2,0,0,Math.PI); ctx.stroke();
  line(ctx,[[7,8],[7,16]],'#fff9e67d',1.5);
  dot(ctx,9,5,2,0.7,'#e6ffa8'); return c;
}
export function paintSpanner() {
  const { c, ctx } = fineCanvas(36, 34); ctx.translate(6, -1); ctx.rotate(0.6); line(ctx, [[8, 9], [26, 9]], '#2a302e', 5.4); line(ctx, [[8, 8.4], [26, 8.4]], '#8e988f', 3); for (const x of [6, 28]) { ctx.strokeStyle = '#2a302e'; ctx.lineWidth = 5.4; ctx.beginPath(); ctx.arc(x, 8.6, 3.6, x < 10 ? 0.8 : -2.4, x < 10 ? 5.4 : 2.4); ctx.stroke(); ctx.strokeStyle = '#8e988f'; ctx.lineWidth = 3; ctx.stroke(); } return c;
}

// ---------- half a cart ----------

export const CART = { w: 0.85, h: 1.55, seat: 26, pad: 12, tall: 66 };
/** The bench; or (`near`) only its near end, which goes in front of whoever is sitting. */
export function paintHalfCart(near = false) {
  const { w, h, seat, pad, tall } = CART, s = standing(w, h, tall, pad), { ctx, P } = s, rand = rng(31);
  const end = (v: number) => {
    poly(ctx, [P(0.04, v, 12), P(w, v, 12), P(w + 0.02, v, 40), P(0, v, 60)], MUSTARD[1]); poly(ctx, [P(w, v - 0.07, 12), P(w, v, 12), P(w + 0.02, v, 40), P(w + 0.02, v - 0.07, 40)], MUSTARD[2]);
    poly(ctx, [P(0, v - 0.07, 60), P(w + 0.02, v - 0.07, 40), P(w + 0.02, v, 40), P(0, v, 60)], '#ffe2a0');
    onFront(ctx, P, v, () => { rivets(ctx, 8, 52, -18, 11); text(ctx, 'CART', 29, -38, 11, '#4a3210'); text(ctx, '3½', 29, -27, 10, '#4a3210'); });
  };
  if (near) { end(h); wear(ctx, rand, 160); return s; }
  shade(ctx, P, 0, 0, w, h);
  for (const v of [0.28, h - 0.3]) { dot(ctx, ...P(0.66, v, 9), 9, 11, '#121614', 0.3); }
  box(ctx, P, 0, 0, 0.12, h, 12, 60, MUSTARD); end(0.07);
  box(ctx, P, 0.1, 0.07, w, h - 0.05, 10, seat - 5, MUSTARD);
  // A plank seat, and a blanket nobody has claimed.
  box(ctx, P, 0.1, 0.07, w + 0.02, h - 0.07, seat - 5, seat, WOOD); for (const u of [0.34, 0.58]) line(ctx, [P(u, 0.07, seat), P(u, h - 0.07, seat)], 'rgba(50,28,12,.7)', 1.3);
  box(ctx, P, 0.1, 0.1, 0.17, h - 0.1, seat, 52, ['#c8593c', '#a83e28', '#8e3020']); for (let v = 0.2; v < h - 0.1; v += 0.24) line(ctx, [P(0.17, v, seat + 2), P(0.17, v, 50)], '#e8a878', 1.6);
  for (const v of [0.3, h - 0.32]) { const [x, y] = P(w, v, 9); dot(ctx, x, y, 7.6, 10.4, '#161a18'); dot(ctx, x + 0.6, y, 5.6, 8, '#6c746c'); dot(ctx, x + 0.8, y, 2.2, 3.2, '#d8d0b0'); }
  wear(ctx, rand, 220); end(h); return s;
}

// ---------- the asteroid ----------

export const ROCK = { w: 1.05, h: 1, tall: 118, pad: 14, z: 73 };
/** Its stand, the rock with the neat hole through it. */
export function paintAsteroid() {
  const { w, h, tall, pad, z } = ROCK, s = standing(w, h, tall, pad), { ctx, P } = s, rand = rng(98), [x, y] = P(w / 2, h / 2, z);
  shade(ctx, P, 0, 0, w, h); box(ctx, P, 0, 0, w, h, 0, 32, STEEL); box(ctx, P, 0.06, 0.06, w - 0.06, h - 0.06, 32, 35, ['#b88636', '#94641e', '#6e4812']);
  onFront(ctx, P, h, () => { ctx.fillStyle = '#20180e'; ctx.fillRect(4, -30, w * 70 - 8, 27); ctx.fillStyle = C.cream; ctx.fillRect(5.5, -28.5, w * 70 - 11, 24); plate(ctx, 'ASTEROID', w * 35, -21.4, 11, C.red, w * 70 - 18); plate(ctx, 'DRILLED IN TIME', w * 35, -9.6, 9, C.teal, w * 70 - 16); });
  for (const u of [-1, 1]) line(ctx, [P(w / 2 + u * 0.22, h / 2, 35), P(w / 2 + u * 0.3, h / 2, 54)], '#d8a848', 5);
  // The rock: lumps, a scorched side, craters.
  const edge: Pt[] = []; for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2, r = 36 * (0.9 + rand() * 0.2); edge.push([x + Math.cos(a) * r * 1.12, y + Math.sin(a) * r]); }
  const g = ctx.createRadialGradient(x - 14, y - 18, 3, x, y, 44); g.addColorStop(0, '#c0a894'); g.addColorStop(0.45, '#7e6a60'); g.addColorStop(1, '#362a2c'); poly(ctx, edge, '#1c1416');
  ctx.save(); ctx.beginPath(); edge.forEach(([px, py]) => ctx.lineTo(x + (px - x) * 0.965, y + (py - y) * 0.965)); ctx.closePath(); ctx.fillStyle = g; ctx.fill(); ctx.clip();
  for (let k = 0; k < 70; k++) { const px = x + (rand() - 0.5) * 84, py = y + (rand() - 0.5) * 76, r = 2 + rand() * 8; dot(ctx, px, py, r, r * 0.7, rand() < 0.5 ? 'rgba(30,20,22,.2)' : 'rgba(230,205,180,.12)', rand() * 3); }
  for (const [dx, dy, r] of [[-25, 6, 7], [-13, -23, 6], [23, -20, 5], [27, 13, 6], [-9, 25, 6], [12, 27, 4]]) { dot(ctx, x + dx, y + dy + 1.4, r * 1.15, r * 0.95, 'rgba(240,215,190,.35)'); dot(ctx, x + dx, y + dy, r, r * 0.8, '#40322f'); }
  for (let k = 0; k < 5; k++) { let px = x + 12 + rand() * 22, py = y - 30 + k * 13; const pts: Pt[] = [[px, py]]; for (let q = 0; q < 4; q++) pts.push([px += 4 + rand() * 4, py += (rand() - 0.4) * 9]); line(ctx, pts, '#ff8a3a', 1.5); }
  ctx.restore();
  // The hole: perfectly round, right through, daylight of some kind at the far end.
  dot(ctx, x, y, 14.6, 14.6, '#d8c4b0'); dot(ctx, x, y, 13, 13, '#120c0e'); const d = ctx.createRadialGradient(x - 3, y - 2, 1, x - 2, y - 1, 9); d.addColorStop(0, '#f6ffc8'); d.addColorStop(0.6, '#a8f05a'); d.addColorStop(1, '#3c7a2a'); dot(ctx, x - 2.4, y - 1.6, 8, 8, d);
  for (const r of [9.8, 11.6]) { ctx.strokeStyle = 'rgba(150,120,104,.6)'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(x - 1.4, y - 1, r, 0.3, 2.6); ctx.stroke(); }
  return s;
}

// ---------- the mole ----------

/** A molehill seen from the front; `lip`: only its near edge, in front of the mole. The hole is at (`HILL.x`, `HILL.y`). */
export const HILL = { w: 92, h: 48, x: 46, y: 22 };
export function paintHill(lip = false) {
  const { c, ctx } = canvas(HILL.w, HILL.h), { x, y } = HILL, rand = rng(lip ? 9 : 5);
  const clod = (px: number, py: number, r: number) => { const v = 66 + rand() * 34; dot(ctx, px + 1, py + 1.4, r, r * 0.7, 'rgba(0,0,0,.35)'); dot(ctx, px, py, r, r * 0.7, `rgb(${v + 14},${v - 8},${v - 28})`, rand() * 3); dot(ctx, px - r * 0.3, py - r * 0.25, r * 0.45, r * 0.25, `rgba(255,220,170,.2)`); };
  if (!lip) { dot(ctx, x, y + 5, 44, 18, 'rgba(0,0,0,.35)'); dot(ctx, x, y + 3, 36, 15, '#5a4230'); for (let k = 0; k < 60; k++) { const a = rand() * 7, r = 0.62 + rand() * 0.36; clod(x + Math.cos(a) * 36 * r, y + 3 + Math.sin(a) * 15 * r, 3 + rand() * 4); } dot(ctx,x,y+1,23,10,'#321b0e');
    dot(ctx,x,y,21,9,'#110b08');
    ctx.beginPath(); ctx.ellipse(x,y,22,10,0,Math.PI,Math.PI*2);
    ctx.strokeStyle='#ce9560'; ctx.lineWidth=1.3; ctx.stroke(); }
  else for (let k = 0; k <= 16; k++) { const a = 0.1 + (k / 16) * (Math.PI - 0.2); clod(x + Math.cos(a) * 21, y + 2 + Math.sin(a) * 9, 4 + rand() * 2.4); }
  return c;
}
/** The mole, helmet and all. How much of it shows is up to src/mine.ts: `helmet` px of it is only the hat. */
export const MOLE = { w: 48, h: 62, helmet: 19 };
export function paintMole() {
  const { c, ctx } = fineCanvas(MOLE.w, MOLE.h), x = 24;
  // A broad digging coat, with a pale bib and bristly cheeks.
  const round = (a: number, b: number, r: number, light: string, mid: string, dark: string) => {
    const g = ctx.createRadialGradient(a-r*0.36,b-r*0.46,0,a,b,r);
    g.addColorStop(0,light); g.addColorStop(0.55,mid); g.addColorStop(1,dark);
    return g;
  };
  dot(ctx,x,49,19,26,round(x,44,22,'#ad8060','#664239','#261c21'));
  dot(ctx,x,51,10,14,round(x,48,14,'#e6bf89','#ac7853','#4a2920'));
  dot(ctx,x,30,19.5,17,round(x,30,19,'#966650','#704735','#382225'));
  for (const s of [-1,1]) {
    for (let j = 0; j < 4; j++) {
      line(ctx,[[x+s*14,31+j*2],[x+s*(21-j*0.6),29+j*3]],j%2 ? '#d19c6c' : '#573426',1.25);
    }
    const a = x + s * 13;
    dot(ctx, a, 53, 8.5, 7, '#4c2b20');
    dot(ctx, a, 52, 7.6, 6, round(a, 51, 8, '#ffd9af', '#d68a71', '#853e31'));
    for (const d of [-4, 0, 4]) {
      const u = a + d, v = 49 + Math.abs(d) * 0.4;
      dot(ctx, u, v, 2.5, 3.5, '#a25945');
      dot(ctx, u - 0.2, v - 0.6, 2.2, 3, '#f5b999');
      dot(ctx, u, v - 1.5, 1.3, 1.5, '#ffe2bf');
    }
  }
  // Respirator slipped down under his chin. Keep the brass goggles.
  dot(ctx, x, 46, 10.5, 5.6, '#2d443b');
  dot(ctx, x, 47, 5.8, 4.6, '#bf904f');
  dot(ctx, x, 47, 4.6, 3.6, '#39514b');
  for (const dx of [-2, 0, 2]) line(ctx, [[x+dx,46],[x+dx,48]], '#9bb4a2', 0.9);
  for (const side of [-1, 1]) {
    const a = x + side * 8;
    dot(ctx, a, 27, 8, 8, '#482c1c');
    dot(ctx, a, 26.5, 7.2, 7.3, '#dbab5e');
    dot(ctx, a, 26.6, 5.9, 6.2, round(a, 27, 7, '#ffe7b4', '#be875a', '#623e30'));
    dot(ctx, a - side * 0.75, 27, 3.9, 4.8, '#301c16');
    dot(ctx, a - side * 0.75 - 1.2, 25.2, 1.7, 1.7, '#fff9da');
    dot(ctx, a + 1.3, 28.5, 0.75, 0.75, '#f8cb90');
    dot(ctx, x + side * 11.6, 34, 4.2, 2.6, '#d88064');
  }
  dot(ctx, x, 36, 11, 8, round(x, 36, 11, '#fff2ce', '#f4c899', '#bd754f'));
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(x, 36); ctx.quadraticCurveTo(x + side * 2.5, 40.5, x + side * 5.5, 37);
    ctx.strokeStyle = '#6d3420'; ctx.lineWidth = 1.4; ctx.stroke();
    for (let j = 0; j < 2; j++) line(ctx, [[x + side * 8, 35 + j * 2], [x + side * 21, 33 + j * 6]], '#ffe4b7ca', 1);
  }
  dot(ctx, x, 33.8, 5.4, 3.8, '#803c35');
  dot(ctx, x, 33, 5, 3.4, round(x, 33, 5, '#ffdfc9', '#ee9385', '#b14748'));
  dot(ctx, x - 1.6, 32, 1.4, 0.7, '#ffe1ca');
  // Rolled brim, raised centre rib, leather strap and reflector.
  dot(ctx,x,17,21.6,4.4,'#271a11');
  ctx.beginPath(); ctx.moveTo(6,16); ctx.bezierCurveTo(6,-4,42,-4,42,16);
  ctx.fillStyle = round(23,15,19,'#ffec99','#e99b25','#864211'); ctx.fill();
  line(ctx,[[22,2],[21,13]],'#965817',3); line(ctx,[[24,2],[24,13]],'#ffcf63',2.5);
  line(ctx,[[7,12],[41,12]],'#53311a',3.6);
  dot(ctx,x,15.8,21,3.4,'#a45915'); dot(ctx,x-1,14.8,20,2.6,'#f5b53b');
  line(ctx,[[6,15],[16,14]],'#fff1ad',1.4);
  for (const a of [10,15,34,38]) dot(ctx,a,11.5,1,1,'#e2ba76');
  dot(ctx,x,11,7.5,7.5,'#372415'); dot(ctx,x,10,6.6,6.6,round(x,10,7,'#f9e2a2','#8f8972','#242822'));
  dot(ctx,x,10,5,5,'#473213'); dot(ctx,x,10,4.2,4.2,round(x,10,5,'#ffffff','#fff6b5','#f7a22b'));
  dot(ctx,x-1,9,1.9,1.9,'#fff');
  return c;
}

// ---------- the spare tunnel ----------

export const SPARE = { w: 2.2, h: 0.75, tall: 40, pad: 12 };
export function paintSpare() {
  const { w, h, tall, pad } = SPARE, s = standing(w, h, tall, pad), { ctx, P } = s, rand = rng(63);
  shade(ctx, P, 0, 0, w, h); for (const u of [0.25, w - 0.4]) box(ctx, P, u, 0, u + 0.14, h, 0, 5, DARK);
  // Two beams, three beams, straps, and what it is.
  for (const [z, vs] of [[5, [0.02, 0.27, 0.52]], [19, [0.14, 0.4]]] as const) for (const v of vs) {
    const t = rand() * 0.06; box(ctx, P, t, v, w - rand() * 0.08, v + 0.22, z, z + 13, WOOD);
    for (let k = 0; k < 8; k++) { const u = 0.1 + rand() * 1.5; line(ctx, [P(u, v + 0.22, z + 2 + rand() * 9), P(u + 0.3 + rand() * 0.3, v + 0.22, z + 2 + rand() * 9)], 'rgba(50,28,12,.35)', 1); }
    const [x, y] = P(w - 0.04, v + 0.11, z + 6.5); dot(ctx, x, y, 3.6, 4.4, 'rgba(230,190,130,.35)'); dot(ctx, x, y, 1.6, 2, 'rgba(60,34,14,.6)');
  }
  for (const u of [0.38, w - 0.42]) { line(ctx, [P(u, h, 4), P(u, h - 0.02, 18), P(u, 0.62, 32), P(u, 0.14, 32)], '#23201c', 4); line(ctx, [P(u, h, 4), P(u, h - 0.02, 18), P(u, 0.62, 32), P(u, 0.14, 32)], '#8a8478', 1.4); }
  ctx.save(); const [x, y] = P(0, h, 0); ctx.transform(HW / 70, HH / 70, 0, 1, x, y); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(41, -19, 76, 18); ctx.fillStyle = '#f2e4bc'; ctx.fillRect(39, -21, 76, 18); plate(ctx, 'SPARE TUNNEL', 77, -11.6, 13, C.teal, 68); ctx.restore();
  wear(ctx, rand, 120); return s;
}
