import { openChat, talking } from './dorisChat';
import type { Atmosphere } from './atmosphere';
import Phaser from 'phaser';
import { C, text } from './decor';
import { type Pt, box, poly, put, rng, standing } from './draw';
import { HH, HW, iso } from './iso';
import { type Built, Castmember, DORIS } from './cast';
import type { BunkerScene } from './BunkerScene';
import { desk as DORIS_AT, startRounds, type DorisRounds } from './doris';
import { walkKey } from './dorisView';
import { audio, environment, lobbySound } from './sound';
import { placeSpeech } from './screen';
import { shared, type Desk } from './net/seam';

// The Lobby's reception: a curved 1950s desk on the left of the room, between the left
// doorway and the rug, facing the rug; Doris Atwell, Director of Morale, behind it; Kevin
// the fern beside it. All drawn in code.

const K = HH / HW, FT = 70, SX = HW / FT;
/** The desk's corner and size, in tiles: u along gx (its depth), v along gy (its length). */
const DESK = { gx: 3.3, gy: 7.1, fw: 1.05, fh: 2.6, z: 36, pad: 24, tall: 200 };
const front = (v: number) => 0.62 + 0.4 * Math.sin((Math.PI * v) / DESK.fh); // the curved front
const back = (v: number) => front(v) - 0.52;
const KEVIN = { gx: 3.45, gy: 9.85, f: 0.7, pad: 28 };

const LINES = [
  'Welcome home. The surface sends its regards.',
  'Please take a number. We are currently serving number four.',
  'Your morale looks lovely today. I have made a note of it.',
  'The ticking is perfectly normal. It means the room likes you.',
  'Do sit down. The chairs have been tested on Chet.',
  'That is Kevin. He is our most senior fern.',
];

const shade = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16), f = (x: number) => Math.max(0, Math.min(255, Math.round(x * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
};

/** Text on a face that looks along +u (towards the rug): it reads along -v. */
function onUFace(ctx: CanvasRenderingContext2D, P: (u: number, v: number, z?: number) => Pt, u: number, vLeft: number, zTop: number, draw: () => void) {
  const [x, y] = P(u, vLeft, zTop);
  ctx.save(); ctx.setTransform(SX, -SX * K, 0, 1, x, y); draw(); ctx.restore();
}

function paintDesk(rand: () => number) {
  const s = standing(DESK.fw, DESK.fh, DESK.tall, DESK.pad), { ctx, P } = s, Z = DESK.z, N = 48;
  // Its shadow on the floor.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  for (let i = 0; i <= N; i++) { const v = (i / N) * DESK.fh; ctx.lineTo(...P(front(v) + 0.08, v + 0.06)); }
  for (let i = N; i >= 0; i--) { const v = (i / N) * DESK.fh; ctx.lineTo(...P(back(v), v)); }
  ctx.fill();
  // The curved front, in strips, each lit by which way it faces.
  for (let i = 0; i < N; i++) {
    const v0 = (i / N) * DESK.fh, v1 = ((i + 1) / N) * DESK.fh, u0 = front(v0), u1 = front(v1);
    const slope = (u1 - u0) / (v1 - v0), lit = 0.86 - 0.22 * slope / Math.hypot(1, slope);
    const band = (z0: number, z1: number, col: string, k = 1, du = 0) =>
      poly(ctx, [P(u0 + du, v0, z0), P(u1 + du, v1, z0), P(u1 + du, v1, z1), P(u0 + du, v0, z1)], shade(col, lit * k));
    band(0, 4, '#1a2724', 1, -0.04);                 // the kick plinth, set back
    band(4, Z - 3, '#2f7a6c');                        // teal front
    if (i % 4 === 0) band(6, Z - 5, '#285f55', 1);    // fluting
    band(Z - 8, Z - 3, '#143f38', 1);
    band(Z - 8, Z - 7, '#77aea0');
    band(19, 21, '#4c3014');
    band(20, 24, C.gold, 1.05);                       // the gold stripe
    band(23, 24, '#ffe9a6');
    band(9, 10, '#c9d3d0', 1.15);                     // chrome
    band(Z - 3, Z, '#d6dfdc', 1.2);                   // chrome trim under the top
  }
  // The near end.
  const vE = DESK.fh;
  poly(ctx, [P(back(vE), vE, 4), P(front(vE), vE, 4), P(front(vE), vE, Z), P(back(vE), vE, Z)], '#3a8a7b');
  poly(ctx, [P(back(vE), vE, 20), P(front(vE), vE, 20), P(front(vE), vE, 24), P(back(vE), vE, 24)], '#f6b850');
  poly(ctx, [P(back(vE), vE, 0), P(front(vE) - 0.04, vE, 0), P(front(vE) - 0.04, vE, 4), P(back(vE), vE, 4)], '#1f2e2b');
  // Rust and scuffs along the base, where mops and boots meet it.
  for (let n = 0; n < 60; n++) {
    const v = rand() * DESK.fh, [x, y] = P(front(v), v, 4 + rand() * rand() * 10);
    ctx.fillStyle = rand() < 0.6 ? 'rgba(140,66,24,0.75)' : 'rgba(90,40,16,0.6)';
    ctx.beginPath(); ctx.ellipse(x, y, 0.8 + rand() * 2.2, 0.6 + rand() * 1.4, 0, 0, Math.PI * 2); ctx.fill();
  }
  for (let n = 0; n < 8; n++) { // the odd chip in the paint, showing steel
    const v = rand() * DESK.fh, [x, y] = P(front(v), v, 12 + rand() * 18);
    ctx.fillStyle = 'rgba(190,200,196,0.55)'; ctx.fillRect(x, y, 1.5 + rand() * 2, 1 + rand());
  }
  // The top: worn wood with a dark edge, lighter where hands rest.
  // Leave full-depth shelves under the switchboard and both standards. Scoop
  // the middle back to Doris's waist, keeping a margin under the papers.
  const inner: Pt[] = [];
  for (let i = 0; i <= N; i++) {
    const v = i / N * DESK.fh;
    const t = Math.max(0, Math.min(1, (v - .77) / .58, (2.12 - v) / .48));
    inner.push(P(.04 + .30 * t * t * (3 - 2*t), v, Z + 4));
  }
  const top: Pt[] = [];
  for (let i = 0; i <= N; i++) {
    const v = i / N * DESK.fh;
    top.push(P(front(v) + .04, v, Z + 4));
  }
  for (let i = N; i >= 0; i--) top.push(inner[i]);
  for (let i = 0; i < N; i++) {
    const v0 = (i / N) * DESK.fh, v1 = ((i + 1) / N) * DESK.fh;
    poly(ctx, [P(front(v0) + 0.04, v0, Z), P(front(v1) + 0.04, v1, Z), P(front(v1) + 0.04, v1, Z + 4), P(front(v0) + 0.04, v0, Z + 4)], '#5a361c');
  }
  poly(ctx, top, '#93603a');
  ctx.strokeStyle = '#582e19'; ctx.lineWidth = 1.5;
  ctx.beginPath(); for (const p of inner) ctx.lineTo(...p); ctx.stroke();
  ctx.save(); ctx.beginPath(); for (const [x, y] of top) ctx.lineTo(x, y); ctx.closePath(); ctx.clip();
  for (let n = 0; n < 34; n++) { // grain along its length
    const u = 0.15 + rand() * 0.85, v = rand() * DESK.fh, [x, y] = P(u, v, Z + 4);
    ctx.strokeStyle = rand() < 0.5 ? 'rgba(70,40,20,0.35)' : 'rgba(190,130,80,0.25)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 30 - rand() * 30, y + (30 + rand() * 30) * K); ctx.stroke();
  }
  const [wx, wy] = P(0.7, 1.3, Z + 4); // worn pale where she leans
  const g = ctx.createRadialGradient(wx, wy, 2, wx, wy, 40);
  g.addColorStop(0, 'rgba(215,170,120,0.35)'); g.addColorStop(1, 'rgba(215,170,120,0)');
  ctx.fillStyle = g; ctx.fillRect(wx - 40, wy - 40, 80, 80);
  ctx.restore();
  ctx.strokeStyle = 'rgba(225,232,230,0.8)'; ctx.lineWidth = 1.2; // chrome edge on the top
  ctx.beginPath(); for (let i = 0; i <= N; i++) { const v = (i / N) * DESK.fh; ctx.lineTo(...P(front(v) + 0.04, v, Z + 4)); } ctx.stroke();

  const T = Z + 4; // things on the desk stand on its top
  // A stepped enamel lightbox on chrome standards, bolted through the worktop.
  const contact = (u: number, v: number, rx: number, ry: number) => {
    const [x,y] = P(u,v,T);
    ctx.fillStyle = 'rgba(36,15,6,.49)'; ctx.beginPath();
    ctx.ellipse(x+1,y+1,rx,ry,-.2,0,Math.PI*2); ctx.fill();
  };
  for (const v of [.45,2.15]) {
    const [x,y] = P(.16,v,T), [,head] = P(.16,v,160);
    contact(.16,v,7,4);
    const steel = ctx.createLinearGradient(x-2.5,0,x+2.5,0);
    steel.addColorStop(0,'#354f49'); steel.addColorStop(.32,'#fff2c9'); steel.addColorStop(1,'#576960');
    ctx.fillStyle = steel; ctx.fillRect(x-2.5,head,5,y-head);
    for (const h of [0,4,y-head-4]) {
      ctx.fillStyle = '#49301a'; ctx.beginPath(); ctx.ellipse(x,y-h,6,3,0,0,Math.PI*2); ctx.fill();
      ctx.fillStyle = C.gold; ctx.beginPath(); ctx.ellipse(x,y-h-1,5,2,0,0,Math.PI*2); ctx.fill();
    }
  }
  onUFace(ctx,P,.16,2.52,191,() => {
    const w = 2.44 * FT, m = w/2;
    const panel = (x: number,y: number,width: number,h: number,r: number,col: string | CanvasGradient) => {
      ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x,y,width,h,r); ctx.fill();
    };
    const brass = ctx.createLinearGradient(0,-4,0,39);
    brass.addColorStop(0,'#fff1b2'); brass.addColorStop(.36,'#ca7c24');
    brass.addColorStop(.7,'#ffe199'); brass.addColorStop(1,'#a7601f');
    panel(-2,1,w+6,38,10,'#271b14');
    panel(-2,-2,w+4,38,10,brass);
    panel(0,0,w,34,8,'#092924');
    panel(3,3,w-6,28,6,'#236457');
    panel(4,5,w-8,25,5,C.teal);
    for (const side of [-1,1]) {
      const x = m + side*(m-14);
      for (const j of [-1,0,1]) panel(x-(j ? 5 : 8),16+j*5,j ? 10 : 16,2,1,brass);
    }
    ctx.save(); ctx.shadowColor = '#ffc559'; ctx.shadowBlur = 4;
    text(ctx,'RECEPTION',m,18,22,'#fff2c4'); ctx.restore();
    // The company atom, with a small backlit crown above the lettering.
    for (const [r,col] of [[12,'#392316'],[11,'#ffc557'],[9,C.teal]] as const) {
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(m,-6,r,0,Math.PI*2); ctx.fill();
    }
    ctx.strokeStyle = '#ffe8a2'; ctx.lineWidth = 1;
    for (const a of [0,Math.PI/3,-Math.PI/3]) {
      ctx.beginPath(); ctx.ellipse(m,-6,7,2.7,a,0,Math.PI*2); ctx.stroke();
    }
    ctx.fillStyle = C.glow; ctx.beginPath(); ctx.arc(m,-6,2,0,Math.PI*2); ctx.fill();
  });
  // On the desk, back to front: the switchboard, the Geiger counter, papers, the bell and
  // the ticket dispenser.
  box(ctx,P,.1,.18,.46,.77,T-.5,T+1,['#4e2a14','#311c13','#301812']);
  box(ctx, P, 0.12, 0.2, 0.42, 0.74, T, T + 20, ['#4a3a2c', '#3e3025', '#2c221a']);
  onUFace(ctx, P, 0.42, 0.72, T + 19, () => {
    ctx.fillStyle = '#aa733d'; ctx.beginPath(); ctx.roundRect(0,0,36,19,2); ctx.fill();
    ctx.fillStyle = '#1c1612'; ctx.beginPath(); ctx.roundRect(1,1,34,17,2); ctx.fill();
    const jacks: [number, number][] = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) {
      const x = 4 + c * 5.5, y = 5 + r * 5;
      ctx.fillStyle = '#d6b060'; ctx.beginPath(); ctx.arc(x, y, 1.4, 0, Math.PI * 2); ctx.fill();
      jacks.push([x, y]);
    }
    ctx.fillStyle = '#e8d84a'; ctx.fillRect(4, 19, 2, 2); ctx.fillStyle = '#cf4a2c'; ctx.fillRect(9, 19, 2, 2); // lamps
    // Cables: plugged from jack to jack, drooping over the front.
    const cols = ['#c8432b', '#1d1d1d', '#e0a838', '#2f6c61', '#c8432b'];
    [[0, 9], [3, 14], [5, 7], [10, 16], [12, 2]].forEach(([a, b], i) => {
      const [x0, y0] = jacks[a], [x1, y1] = jacks[b];
      ctx.strokeStyle = cols[i]; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.bezierCurveTo(x0, y0 + 10 + i * 1.5, x1, y1 + 10 + i * 1.5, x1, y1); ctx.stroke();
    });
  });
  // The Geiger counter: a yellow case, a dial, a handle, the probe beside it.
  contact(.64,1.14,16,10);
  box(ctx, P, 0.46, 0.96, 0.74, 1.26, T, T + 12, ['#e8b83a', '#d9a42a', '#a87818']);
  onUFace(ctx, P, 0.74, 1.24, T + 11, () => {
    ctx.fillStyle = '#f4ecd4'; ctx.beginPath(); ctx.arc(10, 5, 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(10, 7); ctx.lineTo(13, 2.5); ctx.stroke();
    ctx.fillStyle = '#222'; ctx.fillRect(4, 8.5, 3, 1.5); ctx.fillRect(14, 8.5, 3, 1.5);
  });
  { const [a, b] = [P(0.55, 1.0, T + 12), P(0.55, 1.22, T + 12)];
    ctx.strokeStyle = '#2a2a2a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo((a[0] + b[0]) / 2, a[1] - 7, b[0], b[1]); ctx.stroke(); }
  { const [a, b] = [P(0.66, 1.3, T + 1.5), P(0.8, 1.42, T + 1.5)];
    ctx.strokeStyle = '#3a3a36'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.bezierCurveTo(a[0] - 6, a[1] - 2, a[0] - 4, a[1] - 9, ...P(0.6, 1.24, T + 4)); ctx.stroke(); }
  contact(.58,1.7,19,11);
  // Papers: a stack, a little skewed, with a clip.
  for (let n = 0; n < 5; n++) {
    const d = (rand() - 0.5) * 0.04, z = T + n * 0.9;
    poly(ctx, [P(0.38 + d, 1.46, z), P(0.74 + d, 1.48, z), P(0.74 - d, 1.86, z), P(0.38 - d, 1.84, z)], n === 4 ? '#f4efe2' : n % 2 ? '#e6dfcd' : '#d9d0bc');
  }
  for (let l = 0; l < 4; l++) { const [a, b] = [P(0.44, 1.56 + l * 0.07, T + 4.6), P(0.68, 1.57 + l * 0.07, T + 4.6)];
    ctx.strokeStyle = 'rgba(60,60,70,0.4)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
  { const [x, y] = P(0.4, 1.52, T + 5); ctx.fillStyle = '#b8c2c0'; ctx.fillRect(x - 1, y - 3, 5, 3); }
  contact(.72,2.12,11,5);
  // The brass bell.
  { const [x, y] = P(0.72, 2.12, T);
    ctx.fillStyle = '#3a2414'; ctx.beginPath(); ctx.ellipse(x, y, 9, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2a1a0e'; ctx.fillRect(x - 9, y - 2, 18, 2);
    const bg = ctx.createLinearGradient(x - 7, 0, x + 7, 0);
    bg.addColorStop(0, '#f4d27a'); bg.addColorStop(0.5, '#d6a43a'); bg.addColorStop(1, '#8a6018');
    ctx.fillStyle = bg; ctx.beginPath(); ctx.ellipse(x, y - 3, 7, 3.5, 0, 0, Math.PI); ctx.lineTo(x - 7, y - 3); ctx.arc(x, y - 3, 7, Math.PI, 0); ctx.fill();
    ctx.fillStyle = 'rgba(255,250,220,0.8)'; ctx.fillRect(x - 4, y - 8, 2, 3);
    ctx.fillStyle = '#c99a3a'; ctx.fillRect(x - 1, y - 12, 2, 3); ctx.beginPath(); ctx.ellipse(x, y - 12, 2.5, 1.3, 0, 0, Math.PI * 2); ctx.fill(); }
  // The ticket dispenser and its card.
  // A small bracket projects from the curve under the ticket machine.
  box(ctx,P,.52,2.28,.94,2.54,T-5,T-1,['#774226','#472416','#452314']);
  box(ctx,P,.52,2.28,.94,2.54,T-1,T,['#9b643b','#e5af60','#bb8241']);
  contact(.81,2.4,9,6);
  box(ctx, P, 0.72, 2.3, 0.9, 2.5, T, T + 16, ['#e05a3e', '#c8432b', '#8e2c1e']);
  onUFace(ctx,P,.9,2.5,T+16,() => {
    ctx.fillStyle = '#58251b'; ctx.beginPath(); ctx.roundRect(1,4,12,5,2); ctx.fill();
    ctx.fillStyle = '#ff9572'; ctx.fillRect(1,1,11,1);
  });
  { const [x, y] = P(0.9, 2.42, T + 9); ctx.fillStyle = '#f4efe2'; ctx.fillRect(x - 1, y - 1, 5, 7); ctx.fillStyle = '#c8432b'; ctx.fillRect(x, y + 1, 3, 1); }
  { const [x0, y0] = P(0.8, 2.4, T + 16), [x1, y1] = P(0.8, 2.4, T + 24);
    ctx.strokeStyle = '#9aa7a4'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
  onUFace(ctx, P, 0.8, 2.72, T + 52, () => {
    const w = 46, h = 30;
    ctx.fillStyle = '#5a3a1c'; ctx.fillRect(-1, -1, w + 2, h + 2);
    ctx.fillStyle = '#f2ead2'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(160,120,60,0.18)'; ctx.fillRect(0, h - 8, w, 8); // yellowed
    text(ctx, 'PLEASE TAKE', w / 2, 8, 7.5, C.teal);
    text(ctx, 'A NUMBER', w / 2, 17, 7.5, C.teal);
    ctx.fillStyle = C.red; ctx.fillRect(8, 23, w - 16, 2);
  });
  return s;
}

/** Kevin: a fern in a small enamel pot, with his name on a tag. */
function paintKevin(rand: () => number) {
  const F = KEVIN.f, pad = KEVIN.pad, s = standing(F, F, 120, pad), { ctx, P } = s;
  const [cx, cy] = P(F / 2, F / 2), rx = 0.24 * HW * Math.SQRT2, ry = 0.24 * HH * Math.SQRT2, ph = 32;
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(cx, cy + 2, rx * 1.15, ry * 1.15, 0, 0, Math.PI * 2); ctx.fill();
  const g = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0);
  g.addColorStop(0, '#e6dcc0'); g.addColorStop(0.5, '#cfc3a2'); g.addColorStop(1, '#8a8068');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy, rx * 0.82, ry * 0.82, 0, 0, Math.PI); ctx.lineTo(cx - rx, cy - ph); ctx.ellipse(cx, cy - ph, rx, ry, 0, Math.PI, 0, true); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2f6c61'; ctx.fillRect(cx - rx * 0.95, cy - ph + 5, rx * 1.9, 4);
  for (let n = 0; n < 6; n++) { ctx.fillStyle = 'rgba(110,70,30,0.55)'; ctx.fillRect(cx - rx * 0.7 + rand() * rx * 1.4, cy - ph + 12 + rand() * 16, 1.5, 1.5); }
  ctx.fillStyle = '#3e2a1a'; ctx.beginPath(); ctx.ellipse(cx, cy - ph, rx * 0.88, ry * 0.88, 0, 0, Math.PI * 2); ctx.fill();
  // Fronds: long, arching, with paired leaflets; a couple browning at the tips.
  const fronds = Array.from({ length: 16 }, (_, i) => ({ a: (i / 16) * Math.PI * 2 + rand() * 0.3, len: 34 + rand() * 30, up: 22 + rand() * 36 }))
    .sort((p, q) => Math.sin(p.a) - Math.sin(q.a));
  fronds.forEach((f, i) => {
    const x0 = cx, y0 = cy - ph - 2, tx = x0 + Math.cos(f.a) * f.len, ty = y0 - f.up * 0.4 + Math.max(0, Math.sin(f.a)) * 10 + 8;
    const mx = x0 + Math.cos(f.a) * f.len * 0.45, my = y0 - f.up;
    const old = i % 7 === 3, col = old ? '#8a8a3a' : ['#3f8a3c', '#4f9a46', '#367a34'][i % 3];
    ctx.strokeStyle = '#2e5a26'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(mx, my, tx, ty); ctx.stroke();
    for (let k = 1; k < 12; k++) {
      const t = k / 12, x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * mx + t * t * tx, y = (1 - t) ** 2 * y0 + 2 * (1 - t) * t * my + t * t * ty;
      const dx = 2 * (1 - t) * (mx - x0) + 2 * t * (tx - mx), dy = 2 * (1 - t) * (my - y0) + 2 * t * (ty - my), l = Math.hypot(dx, dy);
      const nx = -dy / l, ny = dx / l, w = 6 * (1 - t * 0.7);
      ctx.fillStyle = old && t > 0.6 ? '#9a7a3a' : col;
      for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x + nx * w * 0.6 * sd, y + ny * w * 0.6 * sd + 1, w * 0.55, 1.6, Math.atan2(ny * sd, nx * sd) + 0.5 * sd, 0, Math.PI * 2); ctx.fill(); }
    }
  });
  // His name tag, on a string round the pot.
  const tx = cx + rx * 0.2, ty = cy - ph + 16;
  ctx.strokeStyle = '#d8c89a'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(tx - 8, ty - 9); ctx.lineTo(tx, ty - 2); ctx.lineTo(tx + 8, ty - 9); ctx.stroke();
  ctx.save(); ctx.translate(tx, ty); ctx.rotate(-0.06);
  ctx.fillStyle = '#5a3a1c'; ctx.fillRect(-15, -3, 30, 12);
  ctx.fillStyle = '#f4ecd4'; ctx.fillRect(-14, -2, 28, 10);
  text(ctx, 'KEVIN', 0, 3.5, 7.5, C.teal);
  ctx.restore();
  return s;
}

/** The desk, Doris and Kevin; what she says. */
export class Reception {
  private doris: Castmember;
  private rounds?: DorisRounds | Desk;   // the shared bunker's, or this page's own
  private bell?: Phaser.GameObjects.Image;
  private ringing = 0;
  private bubble = document.createElement('div');
  private bag: string[] = [];
  private extra: string | null = null;   // a line kept ready for the next time he talks to her
  private shown = 0;      // seconds left on the bubble
  private feet = iso(DORIS_AT.x, DORIS_AT.y);

  constructor(private scene: BunkerScene, built: Built, air?: Atmosphere) {
    const rand = rng(31);
    const desk = paintDesk(rand);
    put(scene, 'lobbyDesk', desk.c);
    // Cut along its length (gy), each piece sorted on its own, so he can stand at either end.
    const w = desk.c.width, h = desk.c.height, ox = DESK.fh * HW + DESK.pad, oy = DESK.tall + DESK.pad;
    const at = iso(DESK.gx, DESK.gy), n = 7;
    for (let k = 0; k < n; k++) {
      const v0 = (k * DESK.fh) / n, v1 = ((k + 1) * DESK.fh) / n;
      const xr = k === 0 ? w : Math.round(ox + (0.5 - v0) * HW), xl = k === n - 1 ? 0 : Math.round(ox + (0.5 - v1) * HW);
      scene.add.image(at.x, at.y, 'lobbyDesk').setOrigin(ox / w, oy / h).setCrop(xl, 0, xr - xl, h)
        .setDepth(DESK.gx + 0.25 + DESK.gy + (v0 + v1) / 2).setPipeline('Light2D');
    }
    if (air) {
      // Same origins and shear as the painted lightbox and the two pilot bulbs.
      const centre = iso(DESK.gx+.16, DESK.gy+DESK.fh/2);
      scene.add.image(centre.x,centre.y-173,'glow').setDepth(DESK.gx+DESK.gy+1.85)
        .setBlendMode(Phaser.BlendModes.ADD).setTint(0xffd98a).setAlpha(.19)
        .setDisplaySize(154,38).setRotation(-Math.atan(K));
      const board = iso(DESK.gx+.42,DESK.gy+.72);
      for (const [i,colour] of [0xffda55,0xff5733].entries()) {
        const offset = (5+i*5)*SX;
        const light = scene.add.image(board.x+offset,board.y-DESK.z-3-offset*K,'glow')
          .setDepth(DESK.gx+DESK.gy+1.1).setTint(colour).setBlendMode(Phaser.BlendModes.ADD)
          .setDisplaySize(12,12).setAlpha(.06);
        air.every(.8+i*1.4, 2+i, 5+i, () => {
          lobbySound()?.relay();
          scene.tweens.add({targets:light,alpha:.9,duration:140,hold:210,yoyo:true,ease:'Sine.inOut'});
        });
      }
    }
    // He can't walk into it, nor round behind it to her.
    scene.solids.push({ x0: DESK.gx, y0: DESK.gy, x1: DESK.gx + 0.68, y1: DESK.gy + DESK.fh });
    scene.solids.push({ x0: DESK.gx, y0: DESK.gy + 0.55, x1: DESK.gx + 1.02, y1: DESK.gy + DESK.fh - 0.55 });
    scene.solids.push({ x0: DESK.gx - 1.4, y0: DESK.gy + 0.4, x1: DESK.gx, y1: DESK.gy + DESK.fh - 0.4 });

    put(scene, 'lobbyKevin', paintKevin(rand).c);
    scene.prop('lobbyKevin', KEVIN.gx, KEVIN.gy, KEVIN.f, KEVIN.f, { dy: KEVIN.pad });

    // Doris: drawn just behind every piece of the desk, so only her upper half shows.
    this.doris = new Castmember(scene, built, this.feet.x, this.feet.y, DESK.gx + DESK.gy + 0.1, 0.42);

    // Her speech bubble: a page element, like the prompt.
    this.bubble.className = 'speech left'; this.bubble.hidden = true;
    scene.hud.append(this.bubble);

    // She's someone to talk to: her name always up, on the floor below the desk front
    // (never over her); lit when he comes to the desk or the cursor finds her.
    const mid = DESK.fh / 2, plate = iso(DESK.gx + front(mid) + 0.08, DESK.gy + mid);
    scene.interact.add({
      available: () => !this.rounds || !!this.rounds.home,
      name: 'Doris', kind: 'character', shapes: [this.doris.body, this.doris.head],
      spot: () => ({ x: DESK.gx + 1.45, y: DESK.gy + mid }), reach: 1.25,
      tagAt: () => ({ x: plate.x, y: plate.y + 12 }),
      // To the left of her head, the bubble's side; hidden while she talks.
      promptAt: () => { const t = this.doris.top, z = this.scene.cameras.main.zoom; return { x: t.x - 26 - 105 / z, y: t.y + 18 }; },
      prompt: () => (this.shown > 0 ? '' : 'E · Talk to Doris'),
      use: () => {
        if (shared) { shared.doris.request(); return; } // she has one listener at a time: the panel opens once it's him (src/net/crew.ts)
        this.say();
        openChat(scene, this.bubble.textContent!, DORIS_AT);
        if (talking(scene)) this.bubble.hidden = true;
      },
    });

    // In the shared bunker the world runs her rounds, and none ever start in this page.
    const theirs = shared?.desk;
    if (!theirs && !scene.textures.exists(walkKey)) return;
    const own = theirs ? undefined : startRounds(scene.game);
    const rounds = this.rounds = theirs ?? own!;
    const hide = () => {
      this.doris.body.setVisible(false);
      this.doris.head.setVisible(false);
      this.bubble.hidden = true;
      this.shown = 0;
      this.bell?.setVisible(false);
    };
    scene.crew.doris.desk = {
      busy: () => talking(scene) || this.shown > 0 || scene.interact.approaching(this.doris.body) ||
        scene.interact.approaching(this.doris.head),
      hide,
    };
    // Use the painted bell itself as the touch target, matching its position on the curved desk.
    const [bx, by] = desk.P(.72, 2.12, DESK.z + 4);
    const bell = document.createElement('canvas');
    bell.width = 20; bell.height = 20;
    bell.getContext('2d')!.drawImage(desk.c, Math.round(bx)-10, Math.round(by)-15, 20,20, 0,0,20,20);
    put(scene, 'receptionBell', bell);
    const icon = this.bell = scene.add.image(at.x+Math.round(bx)-ox, at.y+Math.round(by)-oy-5, 'receptionBell')
      .setDepth(DESK.gx+DESK.gy+2.65).setPipeline('Light2D');
    const chime = () => {
      this.ringing = .65;
      const ctx = audio();
      if (!ctx) return;
      for (const hz of [1150, 2305]) {
        const tone = ctx.createOscillator(), gain = ctx.createGain(), now = ctx.currentTime;
        tone.frequency.value = hz;
        gain.gain.setValueAtTime(.045, now);
        gain.gain.exponentialRampToValueAtTime(.0001, now+.75);
        tone.connect(gain).connect(environment(ctx));
        tone.start(now); tone.stop(now+.8);
      }
    };
    scene.interact.add({
      name: 'Reception bell', kind: 'object', shapes: [icon],
      available: () => rounds.home === false,
      spot: () => ({ x: 4.9, y: 9.15 }), reach: 1.6,
      prompt: () => theirs ? theirs.prompt : own!.recalled ? 'Doris is on her way' : 'E · Ring for Doris',
      use: () => { if (theirs) theirs.ring(chime); else if (own!.ring()) chime(); },
    });
    hide();

  }

  /** A line to say next time, before the others (news from the board). */
  queueLine(line: string) { this.extra = line; }

  /** One line at a time, in random order, none again until she's said them all. */
  private say() {
    if (this.extra) {
      this.bubble.textContent = this.extra; this.extra = null;
      this.bubble.hidden = false; this.shown = 6.5;
      return;
    }
    if (!this.bag.length) {
      const last = this.bubble.textContent;
      this.bag = Phaser.Utils.Array.Shuffle([...LINES]);
      if (this.bag[this.bag.length - 1] === last) this.bag.unshift(this.bag.pop()!); // not the same line twice in a row
    }
    this.bubble.textContent = this.bag.pop()!;
    this.bubble.hidden = false;
    this.shown = 6.5;
  }

  update(dt: number, me: { x: number; y: number }) {
    if (this.rounds) {
      const home = !!this.rounds.home;
      this.doris.body.setVisible(home);
      this.doris.head.setVisible(home);
      this.ringing = Math.max(0, this.ringing-dt);
      this.bell?.setVisible(this.rounds.home === false).setScale(1 + .16*Math.sin(this.ringing*26)*this.ringing);
      if (!home) {
        this.bubble.hidden = true;
        return;
      }
    }
    const who = shared ? shared.desk.visitor(me) : me;
    const close = Math.hypot(who.x - DORIS_AT.x, who.y - DORIS_AT.y) < 5;
    this.doris.lookAt(close ? iso(who.x, who.y) : null);
    const previous = this.doris.body.frame.name;
    this.doris.update(dt, this.shown > 0);
    if (previous !== this.doris.body.frame.name && Number(this.doris.body.frame.name) === 2) lobbySound()?.paper();
    if (this.shown > 0) {
      this.shown -= dt;
      if (this.shown <= 0 || Math.hypot(me.x - DORIS_AT.x, me.y - DORIS_AT.y) > 3.2) { this.shown = 0; this.bubble.hidden = true; }
    }
    // Keep the bubble on her as the camera moves.
    const cam = this.scene.cameras.main, wv = cam.worldView, z = cam.zoom, t = this.doris.top;
    // The bubble to the left of her head, below the sign, its tail pointing back to her.
    placeSpeech(this.bubble, (t.x - 18 - wv.x) * z, (t.y + 30 - wv.y) * z);
  }
}
