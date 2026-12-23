import { fineCanvas } from './fine';
import { bear, bevel, bolt, metal } from './tunnelFinish';
import { C, text } from './decor';
import { type Pt, box, canvas, onFront, poly, rng, standing } from './draw';
import { HH, HW } from './iso';
import { type Ctx, type Proj, WOOD, dot, line, plate, rivets, shade, wear } from './mineThings';
import { FT } from './works';

// What the Rail Tunnel is furnished with, all drawn in code: the waiting bench, the departures board,
// Cart 8 and its boots, the load-bearing bear, the tools on their pegs. Positions and behaviour are in
// src/railLife.ts.

export const BENCH = { w: 1.35, h: 0.42, seat: 24, pad: 10 };
/** Two planks on two sawn-off sleepers. */
export function paintWait() {
  const { w, h, seat, pad } = BENCH, s = standing(w, h, seat + 8, pad), { ctx, P } = s, rand = rng(41);
  shade(ctx, P, 0, 0, w, h);
  for (const u of [0.12, w - 0.34]) box(ctx, P, u, 0.05, u + 0.22, h - 0.05, 0, seat - 5, ['#6a4a2c', '#4e3620', '#38260f']);
  for (const [a, b] of [[0, h / 2 - 0.012], [h / 2 + 0.012, h]]) { box(ctx, P, 0, a, w, b, seat - 5, seat, WOOD); for (let k = 0; k < 3; k++) { const v = a + (b - a) * (0.25 + k * 0.25); line(ctx, [P(0.05 + rand() * 0.2, v, seat), P(w - 0.05 - rand() * 0.3, v, seat)], 'rgba(60,34,14,.45)', 1); } }
  for (const v of [h / 2 - 0.012, h]) {
    line(ctx, [P(0, v, seat), P(w, v, seat)], '#f6cf8b', 1.4);
    line(ctx, [P(0, v, seat - 5), P(w, v, seat - 5)], '#382010', 1.6);
  }
  for (const u of [0.23, w - 0.23]) {
    box(ctx, P, u - 0.12, h - 0.06, u + 0.12, h - 0.03, 11, 18, ['#9c9478','#545552','#313230']);
    bolt(ctx, ...P(u, h - 0.03, 14));
  }
  onFront(ctx, P, h, () => {
    ctx.fillStyle = '#372213'; ctx.fillRect(w * 35 - 26, -seat + 4, 52, 15);
    ctx.fillStyle = '#efe2c0'; ctx.fillRect(w * 35 - 25, -seat + 6.5, 50, 10); plate(ctx, 'PASSENGERS, IF ANY', w * 35, -seat + 12, 6.6, C.teal, 46); bevel(ctx, w * 35 - 25, -seat + 6.5, 50, 10, false); });
  for (const u of [0.23, w - 0.23]) for (const v of [0.1, h - 0.1]) bolt(ctx, ...P(u, v, seat));
  wear(ctx, rand, 120); return s;
}

// ---------- the departures board ----------

export const BOARD = { tiles: 1.5, h: 74 };
/** Where to, and how that's going. */
export const TRAINS: [string, string][] = [
  ['THE SURFACE', 'CANCELLED'], ['MINE SHAFT', 'PLEASE WALK'], ['HYDROPONICS', 'THAT DOOR'], ['FRONT CARRIAGE', 'FULL'], ['REAR CARRIAGE', 'ALSO FULL'],
  ['YESTERDAY', 'ON TIME'], ['HERE', 'ARRIVED'], ['LOWER LEVELS', 'DO NOT ASK'],
];
const LETTERS = 'ABCDEFGHIKLMNOPRSTUVWY';
/** Drawn afresh as it flips: `k` from 0 to 1, its letters settling from the left. The canvas is the board sheared onto the wall. */
export function drawBoard(ctx: Ctx, [to, how]: [string, string], k: number) {
  const w = BOARD.tiles * FT, { h } = BOARD;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height); ctx.setTransform(HW / FT, HH / FT, 0, 1, 0, 0);
  ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(3, 4, w - 3, h - 4);
  ctx.fillStyle = '#5c3d24'; ctx.fillRect(0, 0, w - 3, h - 4); ctx.fillStyle = '#a87a4c'; ctx.fillRect(0, 0, w - 3, 2); ctx.fillStyle = '#17211e'; ctx.fillRect(4, 4, w - 11, h - 12);
  ctx.fillStyle = C.gold; ctx.fillRect(4, 4, w - 11, 15); text(ctx, 'DEPARTURES', w / 2 - 1, 12, 11, C.teal);
  bevel(ctx, 1, 1, w - 5, h - 6, false);
  bevel(ctx, 4, 4, w - 11, 15, false);
  for (const x of [6, w - 15]) {
    ctx.fillStyle = '#b48244'; ctx.fillRect(x, h - 11, 6, 8);
    bolt(ctx, x + 3, h - 7);
  }
  const row = (s: string, y: number, n: number, col: string) => {
    const step = (w - 17) / n, from = Math.floor((n - s.length) / 2);
    for (let i = 0; i < n; i++) {
      const x = 7 + i * step, set = k >= 1 || i / n < k * 1.35 - 0.35, c = set ? s[i - from] ?? '' : LETTERS[Math.floor(Math.random() * LETTERS.length)];
      ctx.fillStyle = '#26332f'; ctx.fillRect(x + 0.4, y - 9, step - 0.8, 18); ctx.fillStyle = '#1c2724'; ctx.fillRect(x + 0.4, y, step - 0.8, 9);
      ctx.fillStyle = '#81938c'; ctx.fillRect(x + 1, y - 9, step - 2, 1);
      if (c && c !== ' ') text(ctx, c, x + step / 2, y + 0.8, 11, set ? col : '#a8a48c'); ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(x, y - 0.4, step, 0.9);
    }
  };
  row(to, 30, 14, '#f6ecd0'); row(how, 52, 11, how === 'ON TIME' || how === 'ARRIVED' ? '#a8f07a' : '#ff9a62');
  for (const x of [2, w - 5]) for (const y of [2, h - 6]) dot(ctx, x, y, 1.4, 1.4, '#e8c890');
}

// ---------- Cart 8 ----------

export const EIGHT = { w: 0.85, h: 0.58, tall: 60, pad: 10, sit: 5, slot: { u: 0.42, z: 43 } };
/** A tub with a lid and a slot to see out of. Its wheels are painted on. It stands on its lower rim. */
export function paintEight() {
  const { w, h, tall, pad, slot } = EIGHT, s = standing(w, h, tall, pad), { ctx, P } = s, rand = rng(57), z1 = 50;
  poly(ctx, [P(0.07, h - 0.04, 0), P(w - 0.07, h - 0.04, 0), P(w, h, z1), P(0, h, z1)], '#4f7a70');
  poly(ctx, [P(w - 0.07, 0.05, 0), P(w - 0.07, h - 0.04, 0), P(w, h, z1), P(w, 0, z1)], '#35584f');
  poly(ctx, [P(0, 0, z1), P(w, 0, z1), P(w, h, z1), P(0, h, z1)], '#24443c');
  box(ctx, P, 0.03, 0.03, w - 0.03, h - 0.03, z1, z1 + 5, ['#6f9d90', '#456e63', '#2e5048']); { const [x, y] = P(w / 2, h / 2, z1 + 5); dot(ctx, x, y + 1, 8, 4.4, '#1c332d'); dot(ctx, x, y - 1.5, 7, 3.8, '#c8983a'); dot(ctx, x - 1.5, y - 2.4, 3, 1.4, '#ffe0a0'); }
  line(ctx, [P(0, h, z1), P(w, h, z1), P(w, 0, z1)], '#24443c', 5); line(ctx, [P(0, h, z1 + 1.6), P(w, h, z1 + 1.6), P(w, 0, z1 + 1.6)], C.gold, 1.8);
  for (const u of [0.11, w - 0.11]) for (const v of [0.1, h - 0.1]) bolt(ctx, ...P(u, v, 55));
  for (const u of [0.17, 0.23, 0.29]) {
    line(ctx, [P(u, 0.11, 55), P(u, 0.35, 55)], '#abd1b6', 2);
    line(ctx, [P(u, 0.11, 56), P(u, 0.35, 56)], '#355046', 1.6);
  }
  onFront(ctx, P, h, () => {
    ctx.fillStyle = '#1c332d'; ctx.fillRect(slot.u * FT - 18, -slot.z - 6.4, 36, 14.4); ctx.fillStyle = '#0c0f0e'; ctx.fillRect(slot.u * FT - 16, -slot.z - 4.8, 32, 11.2);
    ctx.fillStyle = '#efe2c0'; ctx.fillRect(6, -32, w * FT - 12, 19); text(ctx, 'CART 8', w * 35, -25.6, 9.6, C.teal); plate(ctx, 'SELF-PROPELLED', w * 35, -16.8, 6, C.red, 43);
    for (const x of [14, w * FT - 14]) { dot(ctx, x, -7, 6, 6, '#1e1c1a'); dot(ctx, x, -7, 4.6, 4.6, '#c8c0ac'); dot(ctx, x, -7, 1.6, 1.6, '#1e1c1a'); }
    bevel(ctx, 6, -32, w * FT - 12, 19, false);
    line(ctx, [[12, -35], [47, -35]], '#97c3ad', 1.4);
    rivets(ctx, 5, w * FT - 5, -z1 + 3.4, 10);
  });
  for (const v of [0.13, h - 0.13]) {
    const a = P(w - 0.06, v, 5), b = P(w, v, 48);
    line(ctx, [a, b], '#203f36', 4); line(ctx, [a, b], '#659889', 1.4);
    bolt(ctx, ...P(w, v, 42));
  }
  line(ctx, [P(0.04, 0.04, 55), P(w - 0.04, 0.04, 55)], '#afceab', 1.5);
  wear(ctx, rand, 200); return s;
}
/** The two eyes in the slot. */
export function paintEyes() {
  const { c, ctx } = fineCanvas(26, 28);
  ctx.transform(HW / FT, HH / FT, 0, 1, 13, 14);
  for (const x of [-7, 7]) {
    dot(ctx, x, 0, 6.2, 5, '#21170f');
    dot(ctx, x, 0, 5.6, 4.5, metal(ctx, 0, -4, 0, 8, ['#806451', '#fff3cc', '#dab389']));
    dot(ctx, x - 1, 0, 3.2, 3.9, '#815328');
    dot(ctx, x - 1, 0, 2.2, 3.4, '#170f09');
    dot(ctx, x - 2, -1, 1, 1, '#fff');
    line(ctx, [[x - 5, -3.4], [x + 5, -3.4 + Math.sign(x)]], '#402618', 1.7);
  }
  return c;
}
/** One of whoever's boots, with a stretch of teal trouser. It stands on its sole. */
export const BOOT = { w: 22, h: 30 };
export function paintBoot() {
  const { c, ctx } = fineCanvas(BOOT.w, BOOT.h); ctx.fillStyle = '#143a34'; ctx.fillRect(4, 0, 10, 18); ctx.fillStyle = '#27685d'; ctx.fillRect(5, 0, 7, 18);
  const leather = metal(ctx, 2, 0, 18, 0, ['#391e12', '#aa5b2b', '#683217', '#331d12']);
  ctx.fillStyle = leather; ctx.beginPath(); ctx.roundRect(2, 11, 12, 16, 2); ctx.fill();
  line(ctx, [[3, 12], [13, 12]], '#422218', 3);
  dot(ctx, 13, 23, 8, 5, leather);
  line(ctx, [[3, 26], [10, 27], [19, 26]], '#201714', 4);
  line(ctx, [[3, 24.5], [10, 25.5], [20, 24.5]], '#d49654', 1.2);
  for (const u of [4, 7, 13, 16, 19]) ctx.fillRect(u - 1, 27, 2, 3);
  for (const y of [15, 17.5, 20]) line(ctx, [[8, y - 1], [13, y]], '#e0b577', 1.1);
  dot(ctx, 16, 21, 3.2, 1.2, '#d88c4d');
  return c;
}

// ---------- the bear ----------

export const PROP = { w: 60, h: 92, stump: 70 };
/** The gap in the post he stands in: its two broken ends, and dark rock behind. Flat, for the wall: `h` is the whole decal's height. */
export function paintGap(ctx: Ctx, w: number, h: number) {
  const x = w / 2, g = ctx.createRadialGradient(x, h / 2, 6, x, h / 2, 44); g.addColorStop(0, '#2c211b'); g.addColorStop(0.6, '#33271f'); g.addColorStop(1, 'rgba(51,39,31,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  // A board above his paws and one under his feet: it's a job, not a climb.
  for (const y of [9, h - 14]) { ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(x - 21, y + 3, 46, 7); ctx.fillStyle = '#805634'; ctx.fillRect(x - 23, y, 46, 7); ctx.fillStyle = '#b8885a'; ctx.fillRect(x - 23, y, 46, 2); }
  for (const [y, d] of [[6, 1], [h - 6, -1]]) { ctx.fillStyle = '#5e4128'; ctx.beginPath(); ctx.moveTo(x - 9, y - 12 * d); ctx.lineTo(x + 9, y - 12 * d); ctx.lineTo(x + 9, y + 6 * d); ctx.lineTo(x + 5, y + 1 * d); ctx.lineTo(x + 1, y + 10 * d); ctx.lineTo(x - 3, y + 2 * d); ctx.lineTo(x - 7, y + 8 * d); ctx.lineTo(x - 9, y); ctx.fill(); line(ctx, [[x + 1, y + 9 * d], [x - 1, y - 2 * d]], '#c89a64', 1.4); line(ctx, [[x - 7, y + 7 * d], [x - 6, y - 2 * d]], '#c89a64', 1.2); }
}
/** Arms up, hard hat on, a whole tunnel on his paws. He stands on his bottom edge. */
export function paintProp() {
  const { w, h } = PROP, { c, ctx } = fineCanvas(w, h), x = w / 2;
  bear(ctx, x, false);
  return c;
}
export function paintLoad(ctx: Ctx, w: number, h: number) {
  ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(3, 3, w - 3, h - 3); ctx.fillStyle = '#2a1e12'; ctx.fillRect(0, 0, w - 3, h - 3); ctx.fillStyle = C.gold; ctx.fillRect(2, 2, w - 7, h - 7);
  bevel(ctx, 2, 2, w - 7, h - 7);
  plate(ctx, 'LOAD-BEARING', w / 2 - 1, 12, 11, '#2a1a08', w - 14); plate(ctx, 'DO NOT REMOVE', w / 2 - 1, 25, 7.6, '#7a2412', w - 18);
}

// ---------- on pegs ----------

/** A rail of pegs: a pick, a shovel, a lantern, and the shape of whatever used to be there. */
export function paintPegs(ctx: Ctx, w: number, h: number) {
  ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(3, 9, w - 3, 8); ctx.fillStyle = '#805634'; ctx.fillRect(0, 5, w - 3, 8); ctx.fillStyle = '#a87a4c'; ctx.fillRect(0, 5, w - 3, 2);
  bevel(ctx, 1, 5, w - 5, 8, false);
  const hang = (x: number, draw: () => void) => { dot(ctx, x, 9, 2.4, 2.4, '#2a2018'); ctx.save(); ctx.translate(x, 9); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.shadowColor = '#100907ad'; ctx.shadowOffsetX = 2; ctx.shadowOffsetY = 3;
    draw(); ctx.restore(); bolt(ctx, x, 9, 2.3); };
  hang(13, () => { line(ctx, [[2, 4], [2, 50]], 'rgba(0,0,0,.35)', 5); line(ctx, [[0, 2], [0, 48]], '#8a5c34', 4); line(ctx, [[-1, 3], [-1, 46]], '#c08c58', 1.2); line(ctx, [[-12, 10], [-5, 4.6], [5, 4.6], [12, 10]], '#2a302e', 5); line(ctx, [[-11, 8.6], [-5, 3.8], [5, 3.8], [11, 8.6]], '#a8b4ae', 1.6); });
  hang(35, () => { line(ctx, [[2, 4], [2, 34]], 'rgba(0,0,0,.35)', 5); line(ctx, [[-5, 2], [5, 2]], '#8a5c34', 4); line(ctx, [[0, 2], [0, 34]], '#8a5c34', 3.6); ctx.fillStyle = '#39423f'; ctx.beginPath(); ctx.moveTo(-8, 32); ctx.lineTo(8, 32); ctx.lineTo(7, 46); ctx.quadraticCurveTo(0, 55, -7, 46); ctx.fill(); ctx.fillStyle = '#7f8c86'; ctx.fillRect(-6.4, 33, 3, 13); });
  hang(56, () => { line(ctx, [[-6, 12], [0, 1], [6, 12]], '#2a2018', 1.6); ctx.fillStyle = '#7a2a18'; ctx.fillRect(-6, 11, 12, 4); ctx.fillRect(-7.5, 29, 15, 5); ctx.fillStyle = '#ffd27a'; ctx.fillRect(-5.4, 15, 10.8, 14); dot(ctx, 0, 23, 2.4, 4.4, '#fff6d0'); for (const x of [-5.4, 0, 5.4]) line(ctx, [[x, 15], [x, 29]], 'rgba(60,24,12,.75)', 1); });
  line(ctx, [[29, 43], [35, 45], [35, 56]], '#b6c3bb', 1.6);
  line(ctx, [[29, 55], [35, 59], [41, 55]], '#a9afa8', 1.4);
  for (const y of [20, 38]) bevel(ctx, 50, y, 12, 4, false);
  hang(75, () => { ctx.setLineDash([2.4, 2.4]); ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(0, 14, 8, 0.6, Math.PI * 2 + 0.1); ctx.stroke(); ctx.strokeRect(-3, 22, 6, 22); ctx.setLineDash([]); });
}
