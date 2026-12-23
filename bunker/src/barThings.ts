import { C } from './decor';
import { type Pt, box, canvas, onFront, poly, rng, standing } from './draw';
import { fineCanvas } from './fine';
import { HH, HW } from './iso';
import { DARK, STEEL, WOOD, dot, line, plate, rivets, shade, wear } from './mineThings';
import { bottleCap } from './mine';
import { type Ctx } from './works';

// What Rock Bottom is furnished with, all drawn in code. Where it stands and what it does is in
// src/barLife.ts. Nothing here was bought: the bar is an old borer blade, the ball is bottle caps.

const BRASS: [string, string, string] = ['#f0c466', '#b98528', '#7c5518'];
export const PINK = '#ff6ab4', MINT = '#7ff0c0', AMBER = '#ffc45a', VIOLET = '#a08cff';
const glow = (ctx: Ctx, col: string, blur: number, draw: () => void) => { ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = blur; draw(); draw(); ctx.restore(); };

// ---------- the bar and what's behind it ----------

export const BAR = { w: 5.3, h: 0.55, tall: 44, pad: 12 };
export function paintBar() {
  const { w, h, tall, pad } = BAR, s = standing(w, h, tall + 4, pad), { ctx, P } = s, rand = rng(71);
  shade(ctx, P, 0, 0, w, h); box(ctx, P, 0, 0.04, w, h - 0.04, 0, tall - 6, STEEL);
  onFront(ctx, P, h - 0.04, () => {
    const W = w * 70;
    // The blade: its teeth still along the bottom, the hazard paint nearly gone.
    for (let x = 0; x < W - 12; x += 24) { ctx.fillStyle = '#1a2a27'; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 12, -12); ctx.lineTo(x + 24, 0); ctx.fill(); ctx.fillStyle = '#89b3a8'; ctx.fillRect(x + 11, -11, 1.6, 9); }
    ctx.save(); ctx.beginPath(); ctx.rect(0, -36, W, 7); ctx.clip(); for (let x = -10; x < W; x += 20) { ctx.fillStyle = 'rgba(240,168,58,.75)'; ctx.beginPath(); ctx.moveTo(x, -29); ctx.lineTo(x + 10, -29); ctx.lineTo(x + 17, -36); ctx.lineTo(x + 7, -36); ctx.fill(); } ctx.restore();
    rivets(ctx, 8, W - 8, -25, 26);
    ctx.fillStyle = '#efe2c0'; ctx.fillRect(W / 2 - 66, -22, 132, 13); plate(ctx, 'BORER BLADE NO. 2 · DO NOT LEAN', W / 2, -15, 8, C.teal, 124);
  });
  box(ctx, P, -0.03, -0.02, w + 0.03, h + 0.03, tall - 6, tall, WOOD);
  for (let k = 0; k < 9; k++) { const v = 0.05 + rand() * (h - 0.1), a = rand() * 3; line(ctx, [P(a, v, tall), P(a + 0.5 + rand(), v, tall)], k % 2 ? 'rgba(50,26,10,.4)' : 'rgba(255,220,170,.22)', 1); }
  line(ctx, [P(0, h + 0.03, tall), P(w + 0.03, h + 0.03, tall), P(w + 0.03, 0, tall)], '#e0b078', 1.2);
  for (const [u, v] of [[1.1, 0.2], [2.7, 0.35], [3.5, 0.22]]) { const [x, y] = P(u, v, tall); ctx.strokeStyle = 'rgba(50,24,10,.4)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(x, y, 7, 4.6, 0, 0, Math.PI * 2); ctx.stroke(); }
  // Two beer taps made from valves.
  for (const [u, col] of [[2.35, C.red], [2.6, C.gold]] as const) { box(ctx, P, u, 0.12, u + 0.09, 0.22, tall, tall + 1, BRASS); const [x, y] = P(u + 0.05, 0.17, tall); ctx.fillStyle = BRASS[1]; ctx.fillRect(x - 2.5, y - 20, 5, 20); ctx.fillRect(x - 9, y - 17, 8, 3.5); ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y - 22, 7, 5, 0, 0, Math.PI * 2); ctx.stroke(); }
  line(ctx,[P(0,h,tall-7),P(w,h,tall-7)],'#291a11',3);
  line(ctx,[P(0,h,tall-5),P(w,h,tall-5)],'#c88946',1.5);
  for(const u of [.06,1.62,3.65,w-.06]) {
    line(ctx,[P(u,h,2),P(u,h,34)],'#16382e',4);
    line(ctx,[P(u-.02,h,2),P(u-.02,h,34)],'#7caa89',1.3);
    stud(ctx,...P(u,h,28));
  }
  for(const u of [.55,2.36,4.33]) {
    const [x,y]=P(u,.3,tall);
    dot(ctx,x,y,25,5,'rgba(255,205,110,.17)',.61);
  }
  wear(ctx, rand, 260); return s;
}

export const SHELF = { w: 4.7, h: 0.28, tall: 104, pad: 10 };
export function paintShelf() {
  const { w, h, tall, pad } = SHELF, s = standing(w, h, tall, pad), { ctx, P } = s, rand = rng(83);
  box(ctx, P, 0, 0, w, h, 0, 40, WOOD);
  for (const u of [0, w / 2 - 0.04, w - 0.08]) box(ctx, P, u, 0, u + 0.08, h, 40, tall, WOOD);
  poly(ctx, [P(0.08, 0.02, 42), P(w - 0.08, 0.02, 42), P(w - 0.08, 0.02, tall), P(0.08, 0.02, tall)], '#33211a');
  const cols = ['#69c8a0', '#e8884a', '#d85a7a', '#e8c050', '#8a7ae0', '#5aa0c8'];
  for (const z of [40, 72]) {
    box(ctx, P, 0, 0, w, h, z - 3, z, WOOD);
    for (let u = 0.16; u < w - 0.15; u += 0.135 + rand() * 0.05) {
      if (Math.abs(u - w / 2) < 0.1) continue;
      const [x, y] = P(u, h * 0.62, z), hh = 14 + rand() * 9, col = cols[Math.floor(rand() * 6)];
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(x - 2, y - hh + 2, 8, hh); ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x - 4, y - hh, 7.5, hh, 2); ctx.fill(); ctx.fillRect(x - 1.8, y - hh - 6, 3.2, 7);
      ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(x - 3, y - hh + 2, 1.4, hh - 5); ctx.fillStyle = '#efe2c0'; ctx.fillRect(x - 3.4, y - hh * 0.62, 6.4, 4.4); dot(ctx, x, y - hh - 6.5, 2.4, 1.4, '#c8b080');
      rim(ctx,x,y-1,3.6,1.2,'#fbd693',.85);
      dot(ctx,x-1,y-hh+1,1.8,1,'#fff3d1');
    }
  }
  for(const z of [40,72,104]) {
    line(ctx,[P(0,h,z),P(w,h,z)],'#ffca7f',1.8);
    line(ctx,[P(0,h,z-4),P(w,h,z-4)],'#462415',2);
  }
  box(ctx, P, -0.03, 0, w + 0.03, h + 0.02, tall - 3, tall, WOOD); wear(ctx, rand, 160); return s;
}

export const STOOL = { r: 0.17, seat: 26, w: 40, h: 46 };
export function paintStool() {
  const { c, ctx } = fineCanvas(STOOL.w, STOOL.h), x = 20, y = 38;
  dot(ctx, x + 2, y + 2, 15, 6, 'rgba(0,0,0,.45)'); dot(ctx, x, y, 11, 5, '#2a2622'); dot(ctx, x, y - 1.5, 10, 4.2, '#6a645c');
  ctx.fillStyle = '#3a3630'; ctx.fillRect(x - 2.6, y - 24, 5.2, 23); ctx.fillStyle = '#a09a90'; ctx.fillRect(x - 1.6, y - 24, 1.5, 23);
  dot(ctx, x, y - 24, 13.5, 7, '#5a1c22'); ctx.fillStyle = '#5a1c22'; ctx.fillRect(x - 13.5, y - 27, 27, 3.5); dot(ctx, x, y - 27, 13.5, 7, '#b43a44'); dot(ctx, x - 2, y - 28.5, 9, 4, '#d2606a'); ctx.strokeStyle = '#e0b050'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(x, y - 24.6, 13.5, 7, 0, 0.1, Math.PI - 0.1); ctx.stroke();
  rim(ctx,x,y-9,10,4,'#29170f',2.7); rim(ctx,x,y-10,10,4,'#dda859',1.6);
  rim(ctx,x,y-2,10,4,'#bda877');
  dot(ctx,x,y-27,13,6.7,band(ctx,x-12,y-31,21,10,'#ffb096','#b83f44','#6b1929'));
  line(ctx,[[10,10],[14,8],[19,8]],'#ffd1a3',1.2); stud(ctx,x,y-27,1.4);
  return c;
}

/** A pint, near enough. */
/** What's poured: a short, heavy tumbler of something that gives off its own light. */
export function paintShot(col: string, hi: string, dark: string) {
  const { c, ctx } = fineCanvas(26, 26), x = 13;
  dot(ctx, x + 2, 23, 9, 2.6, 'rgba(0,0,0,.4)');
  const wall = (y0: number, y1: number, A: number) => { ctx.beginPath(); ctx.ellipse(x, y0, A, 2.8, 0, Math.PI, 0); ctx.lineTo(x + A - 1.2, y1); ctx.ellipse(x, y1, A - 1.2, 2.4, 0, 0, Math.PI); ctx.closePath(); };
  wall(6, 21, 8.4); ctx.fillStyle = 'rgba(214,240,240,.5)'; ctx.fill();
  glow(ctx, col, 8, () => { wall(11, 18.4, 7.2); ctx.fillStyle = band(ctx, x - 7, 0, 14, 0, dark, col, hi, col, dark); ctx.fill(); });
  dot(ctx, x, 11, 7.2, 2.4, hi); dot(ctx, x + 1.4, 11.3, 4.4, 1.2, col); for (const [u, v, r] of [[-3, 15, 1], [2, 17, 0.8], [4, 14, 0.9], [-1, 13.6, 0.7]]) dot(ctx, x + u, v, r, r, '#fffbe0');
  ctx.strokeStyle = 'rgba(240,255,250,.9)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(x, 6, 8.4, 2.8, 0, 0, Math.PI * 2); ctx.stroke();
  line(ctx, [[x - 6.4, 8], [x - 5.6, 20]], 'rgba(255,255,255,.85)', 1.4); rim(ctx, x, 21, 7, 2.2, '#f6fff6', 1.6); return c;
}
export function paintGlass(col: string, froth: string) {
  const { c, ctx } = fineCanvas(18, 24); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(5, 20, 11, 3);
  ctx.fillStyle = 'rgba(225,245,240,.55)'; ctx.fillRect(3, 3, 11, 19); ctx.fillStyle = col; ctx.fillRect(4.2, 7, 8.6, 14); ctx.fillStyle = froth; ctx.fillRect(4.2, 5, 8.6, 3.4); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(5, 6, 1.6, 14);
  dot(ctx,8.5,6,5.4,2.1,froth); rim(ctx,8.5,20,5,1.6,'#fafff0');
  line(ctx,[[5,8],[5,18]],'#fff5d6',1); line(ctx,[[11,9],[11,19]],'#36122166',1.6);
  ctx.strokeStyle = 'rgba(230,250,245,.8)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(14.3, 13, 3.2, -1.5, 1.5); ctx.stroke(); return c;
}

/** The bear, face down on the bar with a beer mat over his eyes. `breath` 0 to 1. */
export function paintBarBear() {
  const { c, ctx } = fineCanvas(64, 40), fur = (x: number, y: number, r: number) => { const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.6, 1, x, y, r * 1.2); g.addColorStop(0, '#e6b074'); g.addColorStop(1, '#9a6032'); return g; };
  dot(ctx, 33, 34, 27, 5, 'rgba(0,0,0,.4)');
  dot(ctx, 42, 24, 17, 12.5, '#5a3014'); dot(ctx, 42, 23.6, 16, 11.6, fur(41, 22, 15)); dot(ctx, 56, 30, 6, 4.6, '#5a3014'); dot(ctx, 56, 29.7, 5, 3.8, '#d8a468');
  for (const [x, y] of [[9, 14], [25, 11]]) { dot(ctx, x, y, 5.6, 5.4, '#5a3014'); dot(ctx, x, y, 4.6, 4.4, '#bf8445'); dot(ctx, x, y + 0.6, 2.4, 2.3, '#6e3820'); }
  dot(ctx, 18, 23, 14.6, 12, '#5a3014'); dot(ctx, 18, 22.6, 13.6, 11, fur(17, 21, 14)); dot(ctx, 16, 28.6, 6.6, 4.4, '#f6d8a4'); dot(ctx, 15.4, 26.4, 2.7, 1.9, '#28180e'); line(ctx, [[13, 31], [16, 31.6], [18.4, 30.6]], '#5a3014', 1.1);
  dot(ctx, 31, 33, 7, 3.6, '#5a3014'); dot(ctx, 31, 32.6, 6, 2.9, '#c88c50');
  ctx.save(); ctx.translate(18, 17.4); ctx.rotate(-0.12); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(-10, -4, 22, 9.5); ctx.fillStyle = '#efe2c0'; ctx.fillRect(-11, -5.5, 22, 9.5); ctx.strokeStyle = C.red; ctx.lineWidth = 1; ctx.strokeRect(-9.8, -4.3, 19.6, 7.1); plate(ctx, 'CLOSED', 0, -0.5, 6, C.red, 17); ctx.restore();
  for(const x of [28,31,34]) dot(ctx,x,34,1,1.4,'#ffe0ac');
  for(const x of [36,41,45]) line(ctx,[[x,15],[x+2,14]],'#f1b56e',1);
  dot(ctx,14,27,1.2,.7,'#fff1d0');
  return c;
}

// ---------- the jukebox ----------

export const JUKE = { w: 0.7, h: 0.95, tall: 98, pad: 12 };
/** `lit`: only its lights, to lay over it and pulse. */
export function paintJuke(lit = false) {
  const { w, h, tall, pad } = JUKE, s = standing(w, h, tall + 8, pad), { ctx, P } = s, rand = rng(29);
  // It looks along +gx, at the dance floor.
  const [x, y] = P(w, h, 0), face = (draw: () => void) => { ctx.save(); ctx.transform(HW / 70, -HH / 70, 0, 1, x, y); draw(); ctx.restore(); }, L = h * 70;
  if (!lit) {
    shade(ctx, P, 0, 0, w, h); box(ctx, P, 0, 0, w, h, 0, tall - 14, ['#7a3a52', '#5a2438', '#8a3450']); box(ctx, P, 0.05, 0.12, w, h - 0.12, tall - 14, tall, ['#a8506e', '#6a2c44', '#8a3450']);
    face(() => {
      ctx.fillStyle = '#2a0e1a'; ctx.beginPath(); ctx.roundRect(5, -tall + 12, L - 10, tall - 20, 12); ctx.fill();
      ctx.fillStyle = '#efe2c0'; ctx.fillRect(12, -48, L - 24, 13); plate(ctx, 'BUTTONS: DECORATIVE', L / 2, -44.6, 5, C.teal, L - 28); plate(ctx, 'THUMP HERE', L / 2, -38.6, 6.4, C.red, L - 28);
      for (let k = 0; k < 6; k++) { ctx.fillStyle = k % 2 ? '#d8c890' : '#c05a50'; ctx.fillRect(13 + k * 7, -32, 5, 4); }
      ctx.fillStyle = '#17090f'; ctx.fillRect(12, -25, L - 24, 17); for (let k = 0; k < 9; k++) { ctx.fillStyle = '#b98528'; ctx.fillRect(14 + k * 4.6, -25, 1.6, 17); }
      dot(ctx, L * 0.5, -54, 7, 3, 'rgba(255,255,255,.12)'); // the dent
    });
    onFront(ctx,P,h,()=>{
      ctx.fillStyle=band(ctx,0,-76,47,60,'#381529','#993558','#481731');
      ctx.fillRect(4,-78,41,72);
      for(const x of [4,43]) {
        line(ctx,[[x,-77],[x,-7]],'#f6bd7d',2);
        for(const y of [-75,-9]) stud(ctx,x,y);
      }
      for(let i=0;i<5;i++) line(ctx,[[10,-16-i*4],[37,-16-i*4]],'#2d1020',2);
      dot(ctx,24,-54,14,14,'#321123'); dot(ctx,24,-54,11,11,'#c37647');
      dot(ctx,24,-54,9,9,'#311021'); dot(ctx,24,-54,3,3,MINT);
      rim(ctx,24,-54,12,12,'#ffdb97');
    });
    line(ctx,[P(0,h-.12,tall),P(w,h-.12,tall),P(w,.12,tall)],'#ffc0ae',2);
    line(ctx,[P(0,h,4),P(w,h,4),P(w,0,4)],'#b78048',3);
    wear(ctx, rand, 90); return s;
  }
  face(() => {
    glow(ctx, PINK, 8, () => { ctx.strokeStyle = PINK; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(8, -tall + 15, L - 16, 46, 14); ctx.stroke(); });
    glow(ctx, AMBER, 6, () => { ctx.fillStyle = AMBER; for (const u of [13, L - 16]) ctx.fillRect(u, -tall + 27, 3.2, 26); });
    ctx.fillStyle = '#ffe6b8'; ctx.beginPath(); ctx.ellipse(L / 2, -tall + 40, 12, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#2a1018'; ctx.beginPath(); ctx.ellipse(L / 2, -tall + 40, 10, 10, 0, 0, Math.PI * 2); ctx.fill(); dot(ctx, L / 2, -tall + 40, 3.4, 3.4, MINT);
  });
  return s;
}

// ---------- the ball ----------

export const BALL = { d: 58 };
export function paintBall() {
  const { c, ctx } = fineCanvas(BALL.d + 8, BALL.d + 8), m = c.width / 2, r = BALL.d / 2, rand = rng(61);
  dot(ctx, m, m, r, r, '#3a2a18');
  for (let b = -3; b <= 3; b++) { const y = Math.sin(b * 0.42) * r * 0.93, rr = Math.cos(b * 0.42) * r * 0.93, n = Math.max(3, Math.round(rr / 4.6)); for (let k = 0; k < n; k++) { const a = -1.35 + (2.7 * (k + (b % 2 ? 0.5 : 0.25))) / n, x = Math.sin(a) * rr; bottleCap(ctx, m + x, m + y, 5.4 * (0.5 + 0.5 * Math.cos(a)) + 0.8, rand() < 0.65, rand() * 3, 1); } }
  const g = ctx.createRadialGradient(m - 10, m - 12, 2, m, m, r); g.addColorStop(0, 'rgba(255,250,220,.45)'); g.addColorStop(0.5, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(20,8,20,.55)'); dot(ctx, m, m, r, r, g);
  rim(ctx,m,m,r-1,r-1,'#643859',2);
  for(const [x,y] of [[20,16],[45,27],[28,39]]) {
    line(ctx,[[x-4,y],[x+4,y]],'#ffebbc',1);
    line(ctx,[[x,y-4],[x,y+4]],'#fffce5',1.4);
  }
  return c;
}
/** One square of the dance floor, `size` tiles, white: tinted and lit by src/barLife.ts. */
export function paintSquare(size: number) {
  const { c, ctx } = canvas(size * HW * 2, size * HH * 2), w = c.width, h = c.height, e = 3;
  const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); g.addColorStop(0, '#ffffff'); g.addColorStop(1, 'rgba(255,255,255,.45)');
  poly(ctx, [[w / 2, e], [w - e, h / 2], [w / 2, h - e], [e, h / 2]], '#fff'); ctx.globalCompositeOperation = 'source-in'; ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation='source-over';
  line(ctx,[[e,h/2],[w/2,e],[w-e,h/2]],'rgba(255,255,255,.85)',2);
  line(ctx,[[e,h/2],[w/2,h-e],[w-e,h/2]],'#443d50',2);
  poly(ctx,[[w*.24,h*.39],[w*.5,h*.14],[w*.7,h*.34],[w*.32,h*.56]],'rgba(255,255,255,.29)'); return c;
}

// ---------- the mole's table ----------

export const TABLE = { w: 0.9, h: 0.8, tall: 26, pad: 12 };
export function paintTable() {
  const { w, h, tall, pad } = TABLE, s = standing(w, h, tall + 14, pad), { ctx, P } = s, rand = rng(37);
  shade(ctx, P, 0, 0, w, h); box(ctx, P, 0.3, 0.25, w - 0.3, h - 0.25, 0, tall - 5, DARK); box(ctx, P, 0, 0, w, h, tall - 5, tall, WOOD);
  onFront(ctx, P, h, () => { ctx.fillStyle = '#efe2c0'; ctx.fillRect(8, -tall + 5, 46, 11); plate(ctx, 'TAB · SINCE 1961', 31, -tall + 11, 7, C.red, 42); });
  // Caps counted out in little heaps, and a ledger.
  for (const [u, v, n] of [[0.18, 0.56, 4], [0.36, 0.62, 3], [0.72, 0.3, 5]] as const) for (let k = 0; k < n; k++) { const [x, y] = P(u, v, tall + k * 2.4); bottleCap(ctx, x, y, 5, k % 2 === 0, rand() * 3, 0.6); }
  poly(ctx, [P(0.4, 0.2, tall + 1), P(0.66, 0.2, tall + 1), P(0.66, 0.5, tall + 1), P(0.4, 0.5, tall + 1)], '#f4e9cc'); for (let k = 0; k < 4; k++) line(ctx, [P(0.43, 0.26 + k * 0.06, tall + 1), P(0.62, 0.26 + k * 0.06, tall + 1)], 'rgba(60,40,30,.7)', 0.9);
  line(ctx,[P(0,h,tall),P(w,h,tall),P(w,0,tall)],'#f8c986',1.8);
  for(const u of [.04,w-.04]) stud(ctx,...P(u,h,tall-3),1.45);
  line(ctx,[P(.38,.2,tall+1),P(.38,.5,tall+1)],'#762f2a',2);
  wear(ctx, rand, 50); return s;
}

function band(ctx: Ctx, x: number, y: number, w: number, h: number, ...cols: string[]) {
  const g=ctx.createLinearGradient(x,y,x+w,y+h);
  cols.forEach((c,i)=>g.addColorStop(i/(cols.length-1),c));
  return g;
}
function stud(ctx: Ctx, x: number, y: number, r=1.8) {
  dot(ctx,x+.5,y+1,r+.6,r+.6,'#30190e');
  dot(ctx,x,y,r,r,'#ba843e'); dot(ctx,x-.4*r,y-.45*r,.56*r,.36*r,'#fff2b0');
}
function rim(ctx: Ctx, x:number, y:number, a:number, b:number, col:string, width=1.2) {
  ctx.strokeStyle=col; ctx.lineWidth=width; ctx.beginPath();
  ctx.ellipse(x,y,a,b,0,.12,Math.PI-.12); ctx.stroke();
}
function frame(ctx:Ctx,w:number,h:number,light:string) {
  ctx.fillStyle='#26130e'; ctx.fillRect(2,h-2,w,5); ctx.fillRect(w-1,2,4,h);
  line(ctx,[[1,h-2],[1,1],[w-1,1]],light,2);
  line(ctx,[[2,h-1],[w-1,h-1],[w-1,3]],'#86542d',2);
  for(const x of [4,w-4]) for(const y of [4,h-4]) stud(ctx,x,y,1.45);
}
function plaque(ctx:Ctx,width:number,height:number,rows:[string,number,string?][],light:string) {
  const w=width-6,h=height-6;
  ctx.save(); ctx.shadowColor='#140a08'; ctx.shadowBlur=4; ctx.shadowOffsetY=5;
  ctx.fillStyle='#472713'; ctx.fillRect(0,0,w,h); ctx.restore();
  ctx.fillStyle=band(ctx,0,0,w,h,light,'#fff5d8','#eed7aa'); ctx.fillRect(3,3,w-6,h-6);
  ctx.strokeStyle='#9e682b'; ctx.lineWidth=1; ctx.strokeRect(5,5,w-10,h-10);
  frame(ctx,w,h,light);
  const scale=(h-12)/rows.reduce((sum,r)=>sum+r[1],0);
  let y=6;
  for(const [word,size,col] of rows) {
    const row=size*scale;
    plate(ctx,word,w/2,y+row*.52,row*.79,col??C.teal,w-14);
    y+=row;
  }
}

export const NEON = { tiles: 3.6, h: 74 };
export function paintNeon(ctx: Ctx, w: number) {
  ctx.fillStyle='rgba(9,4,12,.63)'; ctx.fillRect(6,7,w-6,67);
  ctx.fillStyle=band(ctx,0,0,w,69,'#4c2539','#1e1920','#321a2c'); ctx.fillRect(0,1,w-6,67);
  frame(ctx,w-6,68,'#ffac96');
  for(const x of [10,w-16]) line(ctx,[[x,11],[x,56]],'#ab6465',2);
  const word = (s: string, y: number, size: number, col: string) => { glow(ctx, col, 12, () => plate(ctx, s, w / 2, y, size, col,w-38)); plate(ctx, s, w / 2, y, size, 'rgba(255,255,255,.55)',w-38); };
  ctx.save(); ctx.translate(-3,0);
  word('ROCK BOTTOM', 24, 34, PINK); word('IT’S ALL UP FROM HERE.', 54, 15, MINT); ctx.restore();
}
export const PLANS = { tiles: 1.35, h: 78 };
export function paintPlan(ctx: Ctx, w: number, h: number) {
  plaque(ctx,w,h,[['EMERGENCY PLAN', 10.5, C.red], ['1. SIT.', 9.5], ['2. ORDER.', 9.5], ['3. STAY UNTIL', 8], ['IT PASSES.', 8]], '#ffdf98');
}
export const PHOTO = { tiles: 1.9, h: 100 };
/** The staff photo: a ballroom full of people in 1921, and `you` in the middle of the front row. */
export function paintPhoto(ctx: Ctx, w: number, h: number, you?: HTMLCanvasElement) {
  const W = w - 5, B = h - 5, foot = B - 21, rand = rng(19), mid = W / 2;
  ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(5, 5, W, B); ctx.fillStyle = '#4e3018'; ctx.fillRect(0, 0, W, B); ctx.fillStyle = '#a8843c'; ctx.fillRect(3, 3, W - 6, B - 6);
  ctx.save(); ctx.beginPath(); ctx.rect(5, 5, W - 10, foot - 5); ctx.clip();
  const g = ctx.createRadialGradient(mid, 30, 8, mid, 34, W * 0.62); g.addColorStop(0, '#ead8b0'); g.addColorStop(1, '#8c7450'); ctx.fillStyle = g; ctx.fillRect(5, 5, W, foot);
  // Lamps along the back, and streamers.
  for (let k = 0; k < 5; k++) dot(ctx, 14 + k * (W - 28) / 4, 13, 3.4, 3.4, '#fff4d4'); for (let k = 0; k < 4; k++) { ctx.strokeStyle = 'rgba(90,66,40,.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(14 + k * (W - 28) / 4, 10); ctx.quadraticCurveTo(14 + (k + 0.5) * (W - 28) / 4, 20, 14 + (k + 1) * (W - 28) / 4, 10); ctx.stroke(); }
  const who = (x: number, y: number, r: number) => { const suit = ['#3c2c1e', '#4e3a28', '#6e563c', '#c8b088'][Math.floor(rand() * 4)], hair = ['#2e2016', '#5a4028', '#86683e'][Math.floor(rand() * 3)]; dot(ctx, x, y + r * 2.5, r * 1.4, r * 1.8, suit); if (suit !== '#c8b088') { ctx.fillStyle = '#e8d8b4'; ctx.beginPath(); ctx.moveTo(x - r * 0.4, y + r); ctx.lineTo(x + r * 0.4, y + r); ctx.lineTo(x, y + r * 2.1); ctx.fill(); } dot(ctx, x, y - r * 0.25, r * 1.08, r * 1.08, hair); dot(ctx, x, y + r * 0.15, r * 0.88, r * 0.9, '#e2caa0'); ctx.fillStyle = '#4a3422'; ctx.fillRect(x - r * 0.42, y, 1, 1); ctx.fillRect(x + r * 0.24, y, 1, 1); };
  for (let k = 0; k < 9; k++) who(11 + k * (W - 22) / 8, 27 + rand() * 2, 4.4); for (let k = 0; k < 8; k++) who(18 + k * (W - 36) / 7, 38 + rand() * 2, 5); for (const x of [-46, -29, 29, 46]) who(mid + x, 52 + rand() * 2, 5.8);
  if (you) { const hh = 58; ctx.fillStyle = 'rgba(40,26,14,.35)'; ctx.beginPath(); ctx.ellipse(mid, foot - 2, 15, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.drawImage(you, mid - hh * you.width / you.height / 2, foot + 5 - hh, hh * you.width / you.height, hh); } else who(mid, 52, 5.8);
  const v = ctx.createRadialGradient(mid, 40, 30, mid, 40, W * 0.66); v.addColorStop(0, 'rgba(50,30,14,0)'); v.addColorStop(1, 'rgba(50,30,14,.55)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, h); ctx.restore();
  ctx.fillStyle = '#efe2c0'; ctx.fillRect(5, foot, W - 10, B - foot - 5); plate(ctx, 'STAFF PARTY · JULY 1921', mid, foot + 8.6, 11, '#3c2816', W - 20);
  frame(ctx,W,B,'#ffc89c');
  poly(ctx,[[7,6],[42,6],[16,foot-3],[7,foot-3]],'rgba(255,237,210,.14)');
  line(ctx,[[48,6],[22,foot-3]],'rgba(255,244,216,.22)',1.5);
}
/** Browned like an old photo, whatever colours it had. */
export function sepia(c: HTMLCanvasElement) {
  const out = canvas(c.width, c.height), { ctx } = out; ctx.drawImage(c, 0, 0); ctx.globalCompositeOperation = 'color'; ctx.fillStyle = '#a8845a'; ctx.fillRect(0, 0, c.width, c.height); ctx.globalCompositeOperation = 'destination-in'; ctx.drawImage(c, 0, 0); return out.c;
}
export const HOUSE = { tiles: 1.5, h: 50 };
export function paintHouse(ctx: Ctx, w: number, h: number) { plaque(ctx,w,h,[['HOUSE RULES', 7, C.teal], ['1. THERE IS NO BAR.', 9.4, C.red], ['2. SEE RULE 1.', 9.4, C.red]], '#ffbea1'); }
/** Something small with one horn, folded from the foil out of a bottle cap. */
export function paintUnicorn() {
  const { c, ctx } = fineCanvas(26, 28), F = ['#f4f8f8', '#b4c0c4', '#7c8a92', '#d8e2e4'], f = (col: number, ...p: Pt[]) => poly(ctx, p, F[col]);
  dot(ctx, 13, 25, 10, 2.6, 'rgba(0,0,0,.45)');
  f(2, [7, 16], [9, 16], [8, 25], [6.6, 25]); f(2, [15, 16], [17, 15], [16.4, 25], [15, 25]); f(1, [5, 15], [7.4, 15], [5.6, 25], [4.2, 25]); f(3, [16.6, 14], [19, 13], [19.4, 25], [18, 25]);
  f(3, [4, 12], [12, 11], [10, 18], [5, 17]); f(1, [12, 11], [19, 12], [17.6, 17.4], [10, 18]); f(0, [4, 12], [12, 11], [19, 12], [11, 14]);
  f(0, [15, 12], [18.4, 5], [20.4, 7], [19, 13.4]); f(1, [18.4, 5], [21, 4.4], [25, 9], [22.8, 10.2], [20, 8]); f(3, [18.4, 5], [19.4, 2.4], [20.6, 4.8]); f(0, [20.8, 4.8], [24, 0], [22.4, 5.8]); f(2, [4, 12], [1, 17], [3, 18], [5, 15]);
  f(1,[11,14],[16,13],[10,18]); f(2,[16,12],[18,7],[18,13]);
  line(ctx,[[4,12],[11,14],[19,12]],'#ffefbe',.9);
  line(ctx,[[19,6],[23,9]],'#ffe2e8',1);
  return c;
}

export const HATS = { tiles: 1.5, h: 56, pegs: 5, free: 2 };
/** A board of pegs with hard hats, one empty. `mine`: only the hat that goes on the empty one. */
export function paintHats(ctx: Ctx, w: number, mine = false) {
  const hat = (x:number,col:string) => {
    dot(ctx,x+1,30,10,7,'rgba(13,5,3,.7)');
    dot(ctx,x,27,9,10,band(ctx,x-9,0,18,0,'#6a361e',col,col,'#623424'));
    rim(ctx,x,28,9,3,'#472313',3); rim(ctx,x,27,9,3,col,2.5);
    line(ctx,[[x-1,18],[x-2,24]],'#ffe2a0',2);
    dot(ctx,x-4,22,2.3,1.5,'#fff1b6',-.6); stud(ctx,x,26,2.8);
    line(ctx,[[x-9,28],[x-3,30]],'#ffdfa0',1);
  };
  const at = (k: number) => (w * (k + 0.5)) / HATS.pegs;
  if (mine) { hat(at(HATS.free), '#58c0a0'); return; }
  ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(3, 9, w - 3, 11); ctx.fillStyle = '#6e4a2a'; ctx.fillRect(0, 6, w - 3, 11); ctx.fillStyle = '#94673c'; ctx.fillRect(0, 6, w - 3, 2.4);
  for (let k = 0; k < HATS.pegs; k++) { ctx.fillStyle = '#c89a3c'; ctx.fillRect(at(k) - 1.6, 9, 3.2, 9); if (k !== HATS.free) hat(at(k), ['#e8b040', '#d8703a', '', '#e8b040', '#d8d0b8'][k]); }
  for(const x of [4,w-7]) stud(ctx,x,11);
  for(const x of [18,w-18]) line(ctx,[[x,14],[x,42]],'#bf853d',1.4);
  ctx.fillStyle='#412310'; ctx.fillRect(9,40,w-18,16);
  ctx.fillStyle='#fff1ce'; ctx.fillRect(9,39,w-20,14);
  plate(ctx,'HATS. JUST HATS.',w/2,46,10,C.teal,w-25);
}
export const ARCH = { tiles: 1.2, h: 134 };
/** The way out: a hole in the rock with the bottom of a stair in it, and daylight's poor cousin at the top. */
export function paintArch(ctx: Ctx, w: number, h: number) {
  ctx.beginPath(); ctx.moveTo(4, h); ctx.lineTo(4, 34); ctx.quadraticCurveTo(w / 2, -14, w - 4, 34); ctx.lineTo(w - 4, h); ctx.closePath(); ctx.fillStyle = '#0c0806'; ctx.fill(); ctx.save(); ctx.clip();
  for (let k = 0; k < 7; k++) { const y = h - 34 - k * 13; ctx.fillStyle = `rgb(${92 - k * 7},${78 - k * 6},${62 - k * 5})`; ctx.fillRect(8 + k * 2, y, w - 16 - k * 4, 5); ctx.fillStyle = `rgb(${54 - k * 4},${44 - k * 4},${36 - k * 3})`; ctx.fillRect(8 + k * 2, y + 5, w - 16 - k * 4, 8); }
  const g = ctx.createLinearGradient(0, 0, 0, 60); g.addColorStop(0, 'rgba(255,190,110,.5)'); g.addColorStop(1, 'rgba(255,190,110,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, 60); ctx.restore();
  ctx.strokeStyle = '#6e4a2a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(4, h); ctx.lineTo(4, 34); ctx.quadraticCurveTo(w / 2, -14, w - 4, 34); ctx.lineTo(w - 4, h); ctx.stroke();
  ctx.strokeStyle='#e8a864'; ctx.lineWidth=1.6; ctx.stroke();
  for(const x of [5,w-5]) {
    line(ctx,[[x,35],[x,h-4]],'#382012',5);
    line(ctx,[[x-2,35],[x-2,h-4]],'#daa467',2);
    for(const y of [36,76,115]) stud(ctx,x,y,2.4);
  }
  poly(ctx,[[w/2-7,5],[w/2+7,5],[w/2+4,19],[w/2-4,19]],'#985630');
  stud(ctx,w/2,11,2.6);
}
export const PASSED = { tiles: 1.5, h: 52 };
export function paintPassed(ctx: Ctx, w: number, h: number) { plaque(ctx,w,h,[['THIS ROOM HAS', 6.6, C.teal], ['PASSED INSPECTION.', 9, C.teal], ['THERE WAS NO INSPECTION.', 8, '#942f24']], '#ffe296'); }

// ---------- tables ----------

export const DRUM = { r: 0.36, tall: 32, w: 60, h: 92 };
/** An old cable drum on its side, a candle in a bottle, and what somebody left. */
export function paintDrum(seed: number) {
  const { c, ctx } = fineCanvas(DRUM.w, DRUM.h), x = 30, y = 72, rand = rng(seed);
  dot(ctx, x + 2, y + 2, 28, 15, 'rgba(0,0,0,.45)'); dot(ctx, x, y - 1, 24, 13, '#4e3620'); dot(ctx, x, y - 4, 24, 13, '#7a5232');
  ctx.fillStyle = '#5c3d24'; ctx.fillRect(x - 13, y - 28, 26, 24); for (let k = 0; k < 6; k++) { ctx.fillStyle = k % 2 ? '#6e4a2c' : '#4e3420'; ctx.fillRect(x - 13 + k * 4.4, y - 28, 3.6, 25); }
  dot(ctx, x, y - 27, 28, 15, '#4e3620'); ctx.fillStyle = '#4e3620'; ctx.fillRect(x - 28, y - 32, 56, 5); dot(ctx, x, y - 32, 28, 15, '#a87a4c'); dot(ctx, x, y - 32, 25, 13, '#b88a58');
  ctx.save(); ctx.beginPath(); ctx.ellipse(x, y - 32, 27, 14.4, 0, 0, Math.PI * 2); ctx.clip(); for (let k = 0; k < 6; k++) line(ctx, [[x - 30, y - 48 + k * 7], [x + 30, y - 40 + k * 7]], 'rgba(60,32,12,.4)', 1.1); ctx.restore();
  for (let k = 0; k < 5; k++) { const a = rand() * 6; dot(ctx, x + Math.cos(a) * 22, y - 32 + Math.sin(a) * 11, 1.4, 1, '#3a2412'); }
  rim(ctx,x,y-32,27,15,'#ffd384',1.6);
  rim(ctx,x,y-5,23,13,'#a27243',1.6);
  dot(ctx,x,y-32,12,4,'rgba(50,26,13,.55)');
  const pool=ctx.createRadialGradient(x,y-37,0,x,y-37,22);
  pool.addColorStop(0,'#ffcb6cb0'); pool.addColorStop(1,'rgba(255,166,69,0)');
  dot(ctx,x,y-37,22,12,pool);
  ctx.fillStyle = '#2f6c4a'; ctx.beginPath(); ctx.roundRect(x - 4, y - 48, 8, 15, 2.4); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(x - 2.8, y - 46, 1.4, 11); ctx.fillStyle = '#f4e8cc'; ctx.fillRect(x - 1.8, y - 56, 3.6, 9); dot(ctx, x + 3.5, y - 46, 1.6, 3, '#f4e8cc');
  glow(ctx, '#ffb040', 9, () => dot(ctx, x, y - 60, 2.2, 4.2, '#ffe9a0'));
  if (seed % 2) { ctx.drawImage(paintShot('#8af05a', '#e6ffc8', '#2c7a24'), x + 4, y - 51, 19, 19); } else for (let k = 0; k < 3; k++) bottleCap(ctx, x - 14 + k * 5, y - 29 + (k % 2) * 3, 3.6, k !== 1, rand() * 3, 0.6);
  return c;
}

export const KEGS = { w: 0.6, h: 1.5, tall: 44, pad: 10 };
export function paintKegs() {
  const { w, h, tall, pad } = KEGS, s = standing(w, h, tall, pad), { ctx, P } = s; shade(ctx, P, 0, 0, w, h);
  for (const v of [0.36, 1.1]) { const [x, y] = P(w / 2, v, 0), g = ctx.createLinearGradient(x - 20, 0, x + 20, 0); for (const [k, col] of [[0, '#5a6a68'], [0.3, '#c8d8d2'], [0.6, '#7f908c'], [1, '#36423f']] as const) g.addColorStop(k, col); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, 19, 10, 0, 0, Math.PI); ctx.lineTo(x - 19, y - 32); ctx.lineTo(x + 19, y - 32); ctx.closePath(); ctx.fill(); dot(ctx, x, y - 32, 19, 10, '#a8b8b2'); dot(ctx, x, y - 32, 15, 7.4, '#5a6a66'); dot(ctx, x, y - 33, 4, 2.4, BRASS[1]); for (const z of [9, 24]) { ctx.strokeStyle = '#3a4844'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y - z, 19, 10, 0, 0.1, Math.PI - 0.1); ctx.stroke(); } ctx.fillStyle = '#efe2c0'; ctx.fillRect(x - 13, y - 11, 26, 9); plate(ctx, 'GRAVEL', x, y - 6.2, 6.6, C.teal, 23);
    for(const z of [10,25]) rim(ctx,x,y-z,19,10,'#dbe1bc');
    rim(ctx,x,y-33,18,10,'#fff2c0',1.6);
    stud(ctx,x,y-34,2.8); line(ctx,[[x-12,y-24],[x-12,y-18]],'#f9ead4',1.3);
  }
  wear(ctx,rng(157),52);
  return s;
}

// ---------- the boss's box: what's inside, the table by its door, then the box itself ----------

/** `door`: where its one doorway is, in tiles along its front, and how high. */
export const BOOTH = { w: 2.25, h: 2, tall: 138, pad: 14, seat: 25, door: { a: 0.36, b: 1.2, z: 110 } };
const WALNUT: [string, string, string] = ['#5e4230', '#4a3224', '#382519'], BOTTLE = '#22403a';
export function paintBoothBack() {
  const { w, h, tall, pad } = BOOTH, s = standing(w, h, tall, pad), { ctx, P } = s;
  poly(ctx, [P(0, 0), P(w, 0), P(w, h), P(0, h)], '#1a1512'); poly(ctx, [P(0, 0), P(w, 0), P(w, 0, 130), P(0, 0, 130)], '#1c1613'); poly(ctx, [P(0, 0), P(0, h), P(0, h, 130), P(0, 0, 130)], '#15100e');
  box(ctx, P, 0.05, 0.05, w - 0.05, 0.28, 0, 66, ['#33584f', BOTTLE, '#1a302c']); box(ctx, P, 0.05, 0.28, w - 0.05, 0.9, 0, 25, ['#2c4e46', '#1e3a34', '#172c28']);
  onFront(ctx, P, 0.28, () => { for (let x = 16; x < w * 70 - 8; x += 24) dot(ctx, x, -44, 1.8, 1.8, '#a8843c'); });
  for(let u=.25;u<w-.1;u+=.34) {
    line(ctx,[P(u,.28,63),P(u,.28,26),P(u,.9,25)],'#112e28',1.8);
    line(ctx,[P(u+.03,.28,62),P(u+.03,.28,26)],'#486c58',1);
  }
  line(ctx,[P(.05,.9,25),P(w-.05,.9,25)],'#b59055',2);
  return s;
}
export function paintBoothTable() {
  const { w, h, tall, pad } = BOOTH, s = standing(w, h, tall, pad), { ctx, P } = s;
  // A little light on the floor inside: enough for the table, not for whoever is behind it.
  const [lx, ly] = P(0.5, 1.6, 10), g = ctx.createRadialGradient(lx, ly, 2, lx, ly, 62); g.addColorStop(0, 'rgba(255,190,100,.34)'); g.addColorStop(1, 'rgba(255,170,80,0)'); ctx.fillStyle = g; ctx.fillRect(lx - 62, ly - 62, 124, 124);
  box(ctx, P, 0.3, 1.42, 0.42, 1.54, 0, 30, DARK); box(ctx, P, 0.04, 1.24, 0.72, 1.7, 30, 34, ['#7a5232', '#553621', '#3c2516']); line(ctx, [P(0.04, 1.7, 34), P(0.72, 1.7, 34), P(0.72, 1.24, 34)], '#b98f48', 1.3);
  const [cx,cy]=P(.27,1.52,34);
  dot(ctx,cx,cy,10,5,'#402619'); dot(ctx,cx,cy-1,9,4,'#c18c50');
  line(ctx,[P(.04,1.7,31),P(.72,1.7,31)],'#45251a',1.4);
  const [x, y] = P(0.58, 1.36, 34); ctx.fillStyle = BRASS[1]; ctx.fillRect(x - 3.4, y - 4, 7, 4); glow(ctx, '#ffb050', 7, () => dot(ctx, x, y - 8, 2, 3.8, '#ffe2a0')); return s;
}
export function paintBoothShell() {
  const { w, h, tall, pad, door } = BOOTH, s = standing(w, h, tall, pad), { ctx, P } = s, rand = rng(97), z = 130, W = w * 70, dx = door.a * 70, dw = (door.b - door.a) * 70;
  shade(ctx, P, 0, 0, w, h); poly(ctx, [P(0, 0), P(w, 0), P(w, h), P(0, h)], '#0b0807'); box(ctx, P, 0, 0, w, h, 0, z, WALNUT); box(ctx, P, -0.03, -0.03, w + 0.03, h + 0.03, z, z + 6, ['#6e4e38', '#8a6236', '#4a3222']);
  for(let u=.23;u<w;u+=.26) {
    line(ctx,[P(u,0,z+6),P(u,h,z+6)],'#422618',1.4);
    line(ctx,[P(u+.02,0,z+6),P(u+.02,h,z+6)],'#936442',1);
  }
  for(const v of [.12,h-.12]) line(ctx,[P(.1,v,z+6),P(w-.1,v,z+6)],'#bf9050',2);
  line(ctx,[P(0,h,z+6),P(w,h,z+6),P(w,0,z+6)],'#e9b970',2);
  line(ctx,[P(0,h,z-2),P(w,h,z-2),P(w,0,z-2)],'#271811',4);
  // Its side: panels, and a pane of glass one can't see through.
  const [sx, sy] = P(w, h, 0); ctx.save(); ctx.transform(HW / 70, -HH / 70, 0, 1, sx, sy);
  for (const x of [8, 52, 96]) for (const [y0, hh] of [[-58, 48], [-122, 54]]) { ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = 2; ctx.strokeRect(x, y0, 36, hh); ctx.strokeStyle = 'rgba(210,160,100,.22)'; ctx.lineWidth = 1; ctx.strokeRect(x + 1.6, y0 + 1.6, 36, hh); }
  { ctx.fillStyle = '#8a6a34'; ctx.fillRect(50, -118, 40, 44); const g = ctx.createRadialGradient(70, -88, 2, 70, -96, 30); g.addColorStop(0, '#d8a860'); g.addColorStop(1, '#5c5236'); ctx.fillStyle = g; ctx.fillRect(53, -115, 34, 38); ctx.fillStyle = 'rgba(255,240,200,.14)'; for (let k = 0; k < 30; k++) ctx.fillRect(53 + rand() * 32, -115 + rand() * 36, 2.4, 1.6); ctx.fillStyle = '#8a6a34'; ctx.fillRect(69, -115, 2, 38); } ctx.restore();
  onFront(ctx, P, h, () => {
    for (const [x, ww] of [[6, dx - 16], [dx + dw + 12, W - dx - dw - 20]]) for (const [y0, hh] of [[-58, 48], [-122, 54]]) { ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = 2; ctx.strokeRect(x, y0, ww, hh); ctx.strokeStyle = 'rgba(210,160,100,.25)'; ctx.lineWidth = 1; ctx.strokeRect(x + 1.6, y0 + 1.6, ww, hh); }
    ctx.fillStyle = '#80602f'; ctx.beginPath(); ctx.roundRect(dx - 5, -door.z - 5, dw + 10, door.z + 5, [16, 16, 0, 0]); ctx.fill();
    // The dial by the door, stuck between the two.
    const x = dx + dw + 14, ww = W - dx - dw - 24; ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(x + 2, -99, ww, 25); ctx.fillStyle = '#b98f48'; ctx.fillRect(x, -101, ww, 25); ctx.fillStyle = '#f0e6cc'; ctx.fillRect(x + 3, -98, ww / 2 - 3, 19); ctx.fillStyle = '#94402f'; ctx.fillRect(x + ww / 2, -98, ww / 2 - 3, 19); plate(ctx, 'VACANT', x + ww * 0.27, -88, 7, C.teal, ww / 2 - 7); plate(ctx, 'ENGAGED', x + ww * 0.74, -88, 7, '#f0e6cc', ww / 2 - 7); ctx.fillStyle = '#2a1c12'; ctx.fillRect(x + ww / 2 - 1.2, -102, 2.4, 27);
    ctx.fillStyle = '#efe2c0'; ctx.fillRect(x + 8, -52, ww - 16, 14); plate(ctx, 'RESERVED', x + ww / 2, -44.6, 8.5, C.teal, ww - 22);
    // The doorway itself: a hole.
    ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath(); ctx.roundRect(dx, -door.z, dw, door.z + 2, [12, 12, 0, 0]); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
    // And a heavy curtain, not quite closed.
    for (let k = 0; k < 3; k++) { ctx.fillStyle = k % 2 ? '#2c5148' : '#1f3c35'; ctx.fillRect(dx + dw - 20 + k * 6.8, -door.z + 5, 7, door.z - 9); } ctx.fillStyle = '#a8843c'; ctx.fillRect(dx, -door.z + 4, dw, 2.4);
    for(let k=0;k<3;k++) {
      const u=dx+dw-20+k*6.8;
      ctx.fillStyle=band(ctx,u,0,7,0,'#102621','#417364','#152c28'); ctx.fillRect(u,-door.z+7,7,door.z-11);
    }
    line(ctx,[[dx-4,-7],[dx-4,-door.z+12]],'#f4c678',2);
    for(const y of [-10,-91]) stud(ctx,dx-4,y);
    line(ctx,[[x,-101],[x+ww,-101]],'#ffdc92',1.5);
    for(const u of [x+2,x+ww-2]) stud(ctx,u,-78,1.2);
  });
  wear(ctx, rand, 80); return s;
}

export const CRATES = { w: 1.25, h: 0.55, tall: 70, pad: 10 };
/** Eleven crates of gravel, says the manifest. These are the ones in front. */
export function paintCrates() {
  const { w, h, tall, pad } = CRATES, s = standing(w, h, tall, pad), { ctx, P } = s, rand = rng(59);
  shade(ctx, P, 0, 0, w, h);
  const crate = (u: number, z: number, word: string) => {
    box(ctx, P, u, 0.03, u + 0.58, h, z, z + 32, WOOD);
    onFront(ctx, P, h, () => { const x = u * 70, y = -z; ctx.fillStyle = 'rgba(30,16,6,.55)'; for (const k of [10, 21]) ctx.fillRect(x, y - k, 40.6, 1.4); ctx.strokeStyle = '#5c3d24'; ctx.lineWidth = 2.4; ctx.strokeRect(x + 1.2, y - 30.8, 38.2, 29.6); plate(ctx, word, x + 20, y - 15.4, 10, '#2a1608', 33); });
    line(ctx,[P(u,h,z+32),P(u+.58,h,z+32),P(u+.58,.03,z+32)],'#f4c381',1.5);
    for(const v of [.18,.36]) line(ctx,[P(u,v,z+32),P(u+.58,v,z+32)],'#674322',1);
    for(const a of [u+.06,u+.52]) for(const b of [z+4,z+27]) stud(ctx,...P(a,h,b),1.2);
  };
  crate(0.02, 0, 'GRAVEL'); crate(0.65, 0, 'GRAVEL'); crate(0.3, 32, 'FRAGILE'); wear(ctx, rand, 130); return s;
}
export const STEPS = { w: 0.7, h: 1.2, tall: 32, pad: 10 };
export function paintSteps() {
  const { w, h, tall, pad } = STEPS, s = standing(w, h, tall, pad), { ctx, P } = s, rand = rng(23), stone: [string, string, string] = ['#a89a86', '#6c6052', '#857866'];
  shade(ctx, P, 0, 0, w, h); box(ctx, P, 0, 0, w, h, 0, 16, stone); box(ctx, P, 0, 0, w / 2, h, 16, 32, stone);
  for(const [u,z] of [[w,16],[w/2,32]]) {
    line(ctx,[P(u,0,z-3),P(u,h,z-3)],'#493326',3);
    for(const v of [.1,.55,1.1]) stud(ctx,...P(u,v,z-2),1.2);
    line(ctx,[P(u-.08,.3,z),P(u-.08,.8,z)],'#e8cfa8',1.3);
  }
  for (const [u, z] of [[w, 16], [w / 2, 32]]) line(ctx, [P(u, 0, z), P(u, h, z)], '#e8c060', 2); wear(ctx, rand, 90); return s;
}

// ---------- the den ----------

export const TANK = { w: 0.95, h: 0.8, tall: 96, pad: 14 };
/** The brass tank. Its glass is at `eye`, in px from the picture's own corner. */
export function paintTank() {
  const { w, h, tall, pad } = TANK, s = standing(w, h, tall, pad), { ctx, P } = s, rand = rng(47), [x, y] = P(w / 2, h / 2, 0);
  shade(ctx, P, 0, 0, w, h); for (const [u, v] of [[0.1, 0.65], [0.8, 0.65], [0.8, 0.1]]) box(ctx, P, u, v, u + 0.08, v + 0.08, 0, 14, DARK);
  const g = ctx.createLinearGradient(x - 40, 0, x + 40, 0); for (const [k, c] of [[0, '#7c5518'], [0.25, '#f6d27a'], [0.45, '#c8912e'], [0.8, '#8a6020'], [1, '#5a3c10']] as const) g.addColorStop(k, c);
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 38, y - 14); ctx.ellipse(x, y - 12, 38, 16, 0, Math.PI, 0, true); ctx.lineTo(x + 38, y - 66); ctx.ellipse(x, y - 66, 38, 26, 0, 0, Math.PI, true); ctx.closePath(); ctx.fill();
  for (const yy of [-18, -62]) { ctx.strokeStyle = '#5a3c10'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(x, y + yy, 38, 15, 0, 0.05, Math.PI - 0.05); ctx.stroke(); ctx.strokeStyle = '#f8dc90'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(x, y + yy - 2, 38, 15, 0, 0.05, Math.PI - 0.05); ctx.stroke(); }
  ctx.fillStyle = '#5a3c10'; ctx.fillRect(x - 5, y - 100, 10, 12); ctx.strokeStyle = C.red; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y - 101, 11, 5, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#efe2c0'; ctx.fillRect(x - 29, y - 46, 40, 25); plate(ctx, 'FRESH AIR', x - 9, y - 40.6, 7.2, C.red, 37); plate(ctx, 'PRE-INCIDENT', x - 9, y - 33, 6, C.teal, 37); plate(ctx, 'ONE PUFF EACH', x - 9, y - 25.6, 6, C.teal, 37);
  dot(ctx, x + 24, y - 34, 9, 10, '#5a3c10'); dot(ctx, x + 24, y - 34, 7, 8, '#bfe8f8');
  for(const z of [-18,-62]) for(const u of [-32,-16,0,16,32])
    stud(ctx,x+u,y+z+15*Math.sqrt(1-(u/38)**2),1.7);
  dot(ctx,x+24,y-34,6.6,7.6,band(ctx,x+19,y-40,10,13,'#144153','#5bb5bf','#d7fff8'));
  dot(ctx,x+22,y-37,2,1.4,'#fff9d6',-.7);
  rim(ctx,x+24,y-34,9,10,'#fff2ad',1.6);
  dot(ctx,x-34,y-20,6,5,'#452a15'); stud(ctx,x-34,y-20,4.5);
  dot(ctx,x-16,y-77,14,4,'#fff3bb88',-.52);
  line(ctx,[[x-10,y-102],[x+10,y-102]],'#912e20',2); stud(ctx,x,y-102,2.6);
  ctx.strokeStyle='#533015'; ctx.lineWidth=1.5; ctx.strokeRect(x-30,y-47.5,42,27.5);
  wear(ctx, rand, 60); return { ...s, eye: { x: x + 24, y: y - 34 }, tap: { x: x - 34, y: y - 20 } };
}
export const CUSHION = { w: 78, h: 44, seat: 12 };
export function paintCushion(col: string, dark: string, hi: string) {
  const { c, ctx } = fineCanvas(CUSHION.w, CUSHION.h), x = CUSHION.w / 2;
  dot(ctx, x + 2, 30, 35, 13, 'rgba(0,0,0,.45)'); dot(ctx, x, 25, 34, 14, dark); dot(ctx,x,19,33,14,band(ctx,x-17,5,23,27,hi,col,dark));
  rim(ctx,x,19,32,14,hi);
  for(let k=0;k<12;k++) {
    const a=k*Math.PI/6,u=Math.cos(a),v=Math.sin(a);
    line(ctx,[[x+u*6,18+v*3],[x+u*17,18+v*7]],dark,1);
    line(ctx,[[x+u*24,19+v*10],[x+u*29,19+v*12]],hi,1.3);
  }
  dot(ctx,x,19,7,4,dark); stud(ctx,x,18,3);
  for (const s of [-1, 1]) { line(ctx, [[x + s * 32, 22], [x + s * 36, 29]], C.gold, 2); dot(ctx, x + s * 36, 30, 2.4, 3, C.gold); }
  ctx.strokeStyle = C.gold; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.ellipse(x, 22, 34, 13, 0, 0.1, Math.PI - 0.1); ctx.stroke(); return c;
}
export const DRAPE = { tiles: 1.3, h: 128 };
export function paintDrape(ctx: Ctx, w: number, h: number) {
  ctx.fillStyle = '#0c0806'; ctx.fillRect(6, 12, w - 12, h - 12);
  for (let x = 4; x < w - 4; x += 9) { const g = ctx.createLinearGradient(x, 0, x + 9, 0); g.addColorStop(0, '#4a1530'); g.addColorStop(0.45, '#a83a62'); g.addColorStop(1, '#5c1c3a'); ctx.fillStyle = g; const open = Math.abs(x - w / 2) < 9 ? 26 : 5; ctx.fillRect(x, 8, 9.4, h - 8 - open);
    rim(ctx,x+4.5,h-open-5,4.5,2,'#e8a55a',1.6);
    line(ctx,[[x+3,14],[x+3,54]],'rgba(255,190,112,.22)',1.5); }
  ctx.fillStyle = '#b98528'; ctx.fillRect(0, 5, w, 5);
  line(ctx,[[1,5],[w-1,5]],'#ffe6a0',1.5);
  for(let x=5;x<w;x+=10) stud(ctx,x,9,3);
}
/** Cloths hung over the rock, corner to corner: blankets, a banner, what was once a flag. */
/** `gap`: a stretch left open, from and to in px. */
export function paintCloths(ctx: Ctx, w: number, h: number, seed: number, gap?: [number, number]) {
  const rand = rng(seed), cols = [['#7a2f52', '#d8925a'], ['#2f5f6a', '#e8c878'], ['#8a5a2a', '#f0dca8'], ['#553a78', '#d890b8']];
  for (let x = 0, k = seed; x < w; k++) { const ww = 74 + rand() * 34, [a, b] = cols[k % 4], y1 = h - 26 - rand() * 12; ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(x + 4, 34, ww - 4, y1 - 28); ctx.fillStyle = a; ctx.fillRect(x + 1, 30, ww - 3, y1 - 30);
    ctx.fillStyle = b; for (const y of [42, 47, y1 - 16, y1 - 11]) ctx.fillRect(x + 1, y, ww - 3, 2.4); for (let u = x + 14; u < x + ww - 8; u += 18) for (let v = 66; v < y1 - 24; v += 22) { ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.moveTo(u, v - 7); ctx.lineTo(u + 6, v); ctx.lineTo(u, v + 7); ctx.lineTo(u - 6, v); ctx.fill(); ctx.globalAlpha = 1; }
    for (let u = x + 3; u < x + ww - 3; u += 5) ctx.fillRect(u, y1, 1.6, 6); for (let u = x + 8; u < x + ww; u += 17) { const g = ctx.createLinearGradient(u, 0, u + 12, 0); g.addColorStop(0, 'rgba(0,0,0,.26)'); g.addColorStop(1, 'rgba(255,230,190,.07)'); ctx.fillStyle = g; ctx.fillRect(u, 30, 12, y1 - 30); ctx.fillStyle = b; }
    for(let u=x+2;u<x+ww-3;u+=16) {
      ctx.fillStyle=band(ctx,u,0,16,0,'#1c0a185e','#ffc89926','#230c1b77');
      ctx.fillRect(u,30,Math.min(16,x+ww-u-2),y1-30);
    }
    line(ctx,[[x+2,34],[x+2,y1],[x+ww-3,y1]],b,1.3);
    for(const u of [x+6,x+ww-7]) stud(ctx,u,33);
    x += ww; }
  if (gap) { ctx.clearRect(gap[0], 0, gap[1] - gap[0], h); for (const e of [0, 1]) { const x = gap[e], d = e ? 1 : -1; ctx.fillStyle = '#7a3048'; ctx.beginPath(); ctx.moveTo(x - d * 14, 26); ctx.lineTo(x + d * 12, 26); ctx.lineTo(x + d * 12, h - 26); ctx.lineTo(x, h - 26); ctx.quadraticCurveTo(x + d * 10, h * 0.62, x - d * 14, 26); ctx.fill(); ctx.fillStyle = C.gold; ctx.fillRect(x - 3 + d * 5, h * 0.62, 11, 4);
    ctx.beginPath(); ctx.moveTo(x-d*13,27); ctx.quadraticCurveTo(x+d*10,h*.62,x,h-26);
    ctx.strokeStyle='#f6bc77'; ctx.lineWidth=2; ctx.stroke(); stud(ctx,x+d*6,h*.62+1,3); } }
}
/** The long cloth looped along the top of them: it stays up whatever the walls do. */
export function paintSwag(ctx: Ctx, w: number) {
  for (let x = -20; x < w; x += 88) { ctx.save(); ctx.shadowColor='#200c18'; ctx.shadowBlur=5; ctx.shadowOffsetY=5;
    ctx.fillStyle=band(ctx,x,23,0,27,'#64223d','#db6a69','#95334e','#54172f'); ctx.beginPath(); ctx.moveTo(x, 22); ctx.quadraticCurveTo(x + 44, 40, x + 88, 22); ctx.quadraticCurveTo(x + 44, 78, x, 22); ctx.fill(); ctx.strokeStyle = '#e8b860'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, 23); ctx.quadraticCurveTo(x + 44, 77, x + 88, 23); ctx.stroke(); ctx.restore();
    ctx.strokeStyle='#ffb480'; ctx.lineWidth=1.4; ctx.beginPath(); ctx.moveTo(x,23);
    ctx.quadraticCurveTo(x+44,59,x+88,23); ctx.stroke(); stud(ctx,x+2,24,3.6); }
}
export const LANTERN = { w: 36, h: 130 };
export function paintLantern(col: string) {
  const { c, ctx } = fineCanvas(LANTERN.w, LANTERN.h), x = 18, y = 104; line(ctx, [[x, 0], [x, y - 20]], '#2a1c14', 1.6); ctx.fillStyle = '#c8952e'; ctx.beginPath(); ctx.moveTo(x - 9, y - 12); ctx.lineTo(x, y - 23); ctx.lineTo(x + 9, y - 12); ctx.fill();
  const g = ctx.createRadialGradient(x, y, 1, x, y, 14); g.addColorStop(0, '#fff6d8'); g.addColorStop(0.5, col); g.addColorStop(1, '#4a2a18'); dot(ctx, x, y, 12, 13, g); for (const u of [-6, 0, 6]) line(ctx, [[x + u * 0.5, y - 12], [x + u * 1.5, y], [x + u * 0.5, y + 12]], '#8a6420', 1.3); ctx.fillStyle = '#c8952e'; ctx.fillRect(x - 5, y + 11, 10, 3); dot(ctx, x, y + 17, 1.6, 3.4, '#c8952e');
  poly(ctx,[[x-9,y-12],[x,y-23],[x-2,y-12]],'#ffdf8a');
  for(const z of [-12,12]) { rim(ctx,x,y+z,8,2,'#633717',3); rim(ctx,x,y+z-1,8,2,'#ffdc7d'); }
  dot(ctx,x-4,y-4,1.8,5,'#fffbc4',.2);
  for(let z=5;z<84;z+=8) dot(ctx,x,z,1,2,'#b98a57');
  return c;
}
export function paintPillow(a: string, b: string, turn: number) {
  const { c, ctx } = fineCanvas(46, 42); ctx.translate(23, 21); ctx.rotate(turn); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.roundRect(-14, -10, 32, 26, 8); ctx.fill(); ctx.fillStyle=band(ctx,-9,-13,15,26,b,a,a,'#361d30');
  ctx.beginPath(); ctx.moveTo(-17,-14);
  ctx.quadraticCurveTo(0,-11,17,-14); ctx.quadraticCurveTo(14,0,17,14);
  ctx.quadraticCurveTo(0,11,-17,14); ctx.quadraticCurveTo(-14,0,-17,-14); ctx.fill(); ctx.strokeStyle = b; ctx.lineWidth = 2; ctx.stroke(); for (const k of [-6, 0, 6]) { ctx.beginPath(); ctx.moveTo(k, -11); ctx.lineTo(k, 11); ctx.stroke(); } for(const x of [-1,1]) for(const y of [-1,1])
    line(ctx,[[x*16,y*13],[x*9,y*6]],'#44213599',1.5);
  stud(ctx,0,0,2); return c;
}
export const TRAY = { w: 64, h: 62 };
/** A brass tray on a crate: a teapot, two glasses, a plate that had biscuits. */
export function paintTray() {
  const { c, ctx } = fineCanvas(TRAY.w, TRAY.h), x = 32, y = 44; dot(ctx, x + 2, y + 2, 27, 13, 'rgba(0,0,0,.45)'); ctx.fillStyle = '#5c3d24'; ctx.fillRect(x - 17, y - 14, 34, 16); dot(ctx, x, y + 2, 17, 7, '#5c3d24');
  dot(ctx, x, y - 14, 27, 13, '#7c5518'); dot(ctx, x, y - 16, 27, 13, '#d8a53c'); dot(ctx, x, y - 16, 23, 10.6, '#b98528'); dot(ctx, x - 4, y - 18, 12, 4, 'rgba(255,240,180,.35)');
  rim(ctx,x,y-16,27,13,'#ffdc80',1.8);
  for(const u of [-12,-6,0,6,12]) line(ctx,[[x+u,y-1],[x+u,y+5]],'#8a5734',1.6);
  dot(ctx,x-6,y-18,10,3,'#592e17aa');
  dot(ctx,x-7,y-24,8.5,7.4,band(ctx,x-13,y-28,9,12,'#89d3b7','#397569','#15322e')); dot(ctx, x - 9, y - 27, 4, 2.6, '#7fb8ac'); dot(ctx, x - 7, y - 32, 2, 2, C.gold); line(ctx, [[x + 1, y - 23], [x + 6, y - 29]], '#3f7a70', 3); ctx.strokeStyle = '#3f7a70'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x - 16, y - 24, 4, 1, 5.2); ctx.stroke();
  for (const [u, v] of [[10, -14], [17, -19]]) { ctx.fillStyle = 'rgba(230,245,235,.6)'; ctx.fillRect(x + u - 3, y + v - 8, 6, 8); ctx.fillStyle = '#c8702c'; ctx.fillRect(x + u - 2.4, y + v - 5.4, 4.8, 5); } for(const [u,v] of [[10,-14],[17,-19]]) {
    rim(ctx,x+u,y+v-8,3,1,'#ffefd9'); dot(ctx,x+u,y+v-5,2.6,1,'#f8ad53');
  }
  rim(ctx,x-7,y-30,5,1,'#fbd48a');
  dot(ctx,x+1,y-9,6,3,'#875523'); dot(ctx, x + 1, y - 10, 6, 2.8, '#efe2c0'); dot(ctx, x + 2, y - 10.4, 1.4, 0.8, '#a8703a'); return c;
}
export const JARS = { w: 1.46, d: 0.32, tall: 44, pad: 8 };
/** Air by the year, in round jars on a deep shelf: it stands out from the wall, so it's drawn as a thing, not a picture. */
export function paintJars() {
  const { w, d, tall, pad } = JARS, { c, ctx, P } = standing(w, d, tall, pad), R = 0.112 * Math.SQRT2, a = R * HW, b = R * HH;
  // Its shadow on the wall, two brackets, the board.
  poly(ctx, [P(0.06, 0, 0), P(w, 0, 0), P(w, 0, -9), P(0.06, 0, -9)], 'rgba(10,4,8,.4)');
  for (const u of [0.2, w - 0.24]) { poly(ctx, [P(u, 0, 2), P(u, d - 0.04, 2), P(u, 0, -10)], '#4a2c1a'); line(ctx, [P(u, 0, -10), P(u, d - 0.04, 2)], '#c08a4c', 1.4); }
  box(ctx, P, 0, 0, w, d, 1, 7, ['#a8713f', '#7a4b28', '#54301a']);
  line(ctx, [P(0, d, 7), P(w, d, 7), P(w, 0, 7)], '#ffcf8c', 1.3); for (const u of [0.1, w - 0.1]) stud(ctx, ...P(u, d, 4), 1.2);
  const side = (x: number, y0: number, y1: number, A: number, B: number) => { ctx.beginPath(); ctx.ellipse(x, y0, A, B, 0, Math.PI, 0); ctx.lineTo(x + A, y1); ctx.ellipse(x, y1, A, B, 0, 0, Math.PI); ctx.closePath(); };
  ([['1953', '#bff0c0'], ['1954', '#bfe6ff'], ['1955', '#ffe6a8'], ['1956', '#ffb9a0']] as const).forEach(([year, air], k) => {
    const [x, y] = P(0.2 + k * 0.352, d / 2, 7), top = y - 25;
    dot(ctx, x + 3, y + 1, a + 2, b + 1, 'rgba(20,8,6,.45)');
    // The glass: dark at both edges, the air in it lit from inside, a thick foot.
    side(x, top, y, a, b); ctx.fillStyle = band(ctx, x - a, 0, a * 2, 0, '#3f6f78', air, '#f4fff4', air, '#2f5a66'); ctx.globalAlpha = 0.82; ctx.fill(); ctx.globalAlpha = 1;
    const lit = ctx.createRadialGradient(x, y - 14, 0, x, y - 14, 11); lit.addColorStop(0, '#ffffffc0'); lit.addColorStop(1, '#ffffff00'); dot(ctx, x, y - 14, a - 1, 11, lit);
    rim(ctx, x, y - 1, a - 0.6, b, '#1f4650', 2.2); rim(ctx, x, y - 2.4, a - 1.4, b, '#d8fff6', 1);
    // The label, bent round it.
    ctx.beginPath(); ctx.ellipse(x, y - 15, a + 0.2, b, 0, Math.PI, 0, true); ctx.lineTo(x + a + 0.2, y - 5); ctx.ellipse(x, y - 5, a + 0.2, b, 0, 0, Math.PI); ctx.closePath();
    ctx.fillStyle = band(ctx, x - a, 0, a * 2, 0, '#b89c6c', '#fff6dc', '#f2e2ba', '#a08452'); ctx.fill(); plate(ctx, year, x, y - 5 + b * 0.35, 8.4, k === 3 ? '#942f24' : C.teal, a * 1.8);
    line(ctx, [[x - a + 2.4, top + 3], [x - a + 2.4, y - 14]], 'rgba(255,255,255,.95)', 1.6); line(ctx, [[x + a - 1.8, top + 4], [x + a - 1.8, y - 14]], 'rgba(255,255,255,.4)', 1);
    // The lid: brass, screwed right down, a knob on it.
    side(x, top - 4, top, a + 0.8, b + 0.4); ctx.fillStyle = band(ctx, x - a, 0, a * 2, 0, '#6a4214', '#e8b455', '#fff0b0', '#b07a28', '#5a3810'); ctx.fill();
    for (let t = -3; t <= 3; t++) line(ctx, [[x + t * 2.3, top - 3 + b * 0.8], [x + t * 2.3, top + b * 0.8]], 'rgba(70,38,10,.55)', 0.7);
    dot(ctx, x, top - 4, a + 0.8, b + 0.4, band(ctx, x - a, top - 9, a * 2, 9, '#fff0b8', '#d9a246', '#8e5c1e')); dot(ctx, x, top - 6, 2.6, 2, '#8e5c1e'); dot(ctx, x - 0.4, top - 7, 2.2, 1.6, '#ffe9a8');
  });
  return { c, ctx, P };
}
export const RULE = { tiles: 1.7, h: 46 };
export function paintRule(ctx: Ctx, w: number, h: number) { plaque(ctx,w,h,[['WHAT IS BREATHED HERE', 9.5, C.teal], ['STAYS HERE', 11, C.red]], '#ffbfaa'); }
/** What fresh air looks like, from memory: sky all along the wall, one cloud too many. */
export function paintSky(ctx: Ctx, w: number, h: number) {
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6cc0ee'); g.addColorStop(0.7, '#cfeef4'); g.addColorStop(1, '#ffe9b8'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  const sun=ctx.createRadialGradient(w*.49,h*.4,5,w*.49,h*.4,68);
  sun.addColorStop(0,'#fffbd7'); sun.addColorStop(1,'rgba(255,225,155,0)');
  ctx.fillStyle=sun; ctx.fillRect(0,0,w,h);
  for(let i=0;i<3;i++) {
    ctx.fillStyle=['#96bad0','#7aaead','#609986'][i]; ctx.beginPath(); ctx.moveTo(0,h);
    for(let x=0;x<=w+4;x+=4) ctx.lineTo(x,h-52+i*15+Math.sin(x*.038+i*4)*10+Math.cos(x*.011+i)*8);
    ctx.lineTo(w,h); ctx.fill();
  }
  const puff = (x: number, y: number, k: number) => { for (const [a, b, r] of [[-20, 2, 11], [-6, -5, 15], [11, -2, 13], [24, 4, 9]]) dot(ctx, x + a * k, y + b * k, r * k * 1.15, r * k * 0.8, band(ctx,x,y-14,0,25,'#fffdf4','#fff9e8','#b8d7e7')); };
  puff(w * 0.2, h * 0.3, 1); puff(w * 0.55, h * 0.48, 1.3); puff(w * 0.86, h * 0.24, 0.9);
  for (const [x, y] of [[0.38, 0.2], [0.43, 0.26], [0.72, 0.17]]) line(ctx, [[w * x - 7, h * y - 3], [w * x, h * y], [w * x + 7, h * y - 3]] as Pt[], '#3a5a68', 1.8);
  for (let x = 0; x < w; x += 5) { ctx.fillStyle = x % 10 ? '#7ec070' : '#5aa25a'; ctx.beginPath(); ctx.moveTo(x, h); ctx.lineTo(x + 3, h - 14 - ((x * 7) % 11)); ctx.lineTo(x + 6, h); ctx.fill(); }
}

/** A label sewn along the front edge of the den's rug, lying flat (px along +gx, 100 a tile). */
export const LABEL = { w: 128, h: 30 };
export function paintLabel() {
  const { w, h } = LABEL, a = HW / 100, b = HH / 100, { c, ctx } = fineCanvas((w + h) * a + 4, (w + h) * b + 4); ctx.setTransform(a, b, -a, b, h * a + 2, 2);
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(2, 3, w - 2, h - 3); ctx.fillStyle=band(ctx,0,0,w,0,'#ceac80','#fff6ce','#f4d4a1','#fff2c8'); ctx.fillRect(0,0,w-2,h-3);
  line(ctx,[[0,h-2],[w-2,h-2],[w-2,1]],'#a67a4a',2); ctx.strokeStyle = '#a8433a'; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.4; ctx.strokeRect(3, 3, w - 8, h - 9); ctx.setLineDash([]); plate(ctx, 'THE RUG STAYS', w / 2 - 1, h / 2 - 0.5, 17, '#6a2430', w - 18);
  return c;
}
