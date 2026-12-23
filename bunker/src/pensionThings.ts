import { fineCanvas } from './fine';
import { C, text } from './decor';
import { type Pt, canvas, poly, standing } from './draw';
import { HH, HW } from './iso';

// What the Pension Office is furnished with, all drawn in code: the waiting bench and the
// bear who has been on it longest, two armchairs and a tea table, the shelf under the
// sunny window and the five things on it, the birthday register and the dusting rota, the
// calendar, the locked drawer, the retirement wear and the plant.

type Ctx = CanvasRenderingContext2D;
type Proj = (u: number, v: number, z?: number) => Pt;
type Three = [string, string, string];
const ink = 'rgba(37,17,10,.65)';
const WOOD: Three = ['#7a4c26', '#5a361a', '#3e2210'], BRASS: Three = ['#e0b862', '#b8842e', '#7a5418'];
const GREEN: Three = ['#4f8a5c', '#33664a', '#1f4432'];

const round = (ctx: Ctx, x: number, y: number, w: number, h: number, r: number, col: string | CanvasGradient) => { ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); };
const dot = (ctx: Ctx, x: number, y: number, rx: number, ry: number, col: string | CanvasGradient) => { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); };
function line(ctx: Ctx, pts: Pt[], col: string, width = 1) {
  ctx.strokeStyle = col; ctx.lineWidth = width; ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath(); for (const p of pts) ctx.lineTo(...p); ctx.stroke();
}
const across = (ctx: Ctx, x0: number, x1: number, ...cols: string[]) => { const g = ctx.createLinearGradient(x0, 0, x1, 0); cols.forEach((c, i) => g.addColorStop(i / (cols.length - 1), c)); return g; };

// A soft roll of light across the padding, and a darker welt at the edge.
function face(ctx: Ctx, q: Pt[], r: number, col: string) {
  const wash = ctx.createLinearGradient(...q[0], ...q[2]);
  wash.addColorStop(0, 'rgba(255,206,124,.06)');
  wash.addColorStop(.27, 'rgba(255,221,160,.25)');
  wash.addColorStop(.72, 'rgba(66,26,14,.09)');
  wash.addColorStop(1, 'rgba(36,12,6,.38)');
  r = Math.min(r, ...q.map((p, i) => Math.hypot(p[0] - q[(i + 1) % 4][0], p[1] - q[(i + 1) % 4][1]) * 0.22)); // (a thin face: no spikes)
  ctx.beginPath(); ctx.moveTo((q[0][0] + q[3][0]) / 2, (q[0][1] + q[3][1]) / 2);
  q.forEach((p, i) => ctx.arcTo(...p, ...q[(i + 1) % 4], r));
  ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.fillStyle = wash; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 1; ctx.stroke();
}
/** A softened box: its two near faces, its top, and the light along the top's near edges. */
function block(ctx: Ctx, P: Proj, u0: number, v0: number, u1: number, v1: number, z0: number, z1: number, col: Three, r = 2, shine = 'rgba(255,232,180,.4)') {
  face(ctx, [P(u0, v1, z1), P(u1, v1, z1), P(u1, v1, z0), P(u0, v1, z0)], r, col[1]);
  face(ctx, [P(u1, v1, z1), P(u1, v0, z1), P(u1, v0, z0), P(u1, v1, z0)], r, col[2]);
  face(ctx, [P(u0, v0, z1), P(u1, v0, z1), P(u1, v1, z1), P(u0, v1, z1)], r, col[0]);
  line(ctx, [P(u0 + 0.04, v1, z1), P(u1 - 0.02, v1, z1), P(u1, v0 + 0.04, z1)], shine, 1.1);
}
function shade(ctx: Ctx, P: Proj, w: number, h: number) {
  ctx.save(); ctx.shadowBlur = 6; ctx.shadowColor = 'rgba(12,6,2,.7)';
  poly(ctx, [P(0, 0), P(w + 0.05, 0), P(w + 0.05, h + 0.05), P(0, h + 0.05)], 'rgba(12,6,2,.35)'); ctx.restore();
}
/** Draw on a face that looks right (u = const), from its left end at v: x along it at 70 a tile, y down from the floor line. */
function onSide(ctx: Ctx, P: Proj, u: number, v: number, draw: () => void) {
  const [x, y] = P(u, v, 0);
  ctx.save(); ctx.transform(HW / 70, -HH / 70, 0, 1, x, y); draw(); ctx.restore();
}

// ---------- somewhere to wait ----------

/** The waiting bench: walnut, brass feet, a long green cushion worn in two places. */
export function paintBench(w: number, h: number) {
  const s = standing(w, h, 40, 10), { ctx, P } = s;
  shade(ctx, P, w, h);
  for (const u of [0.08, w - 0.18]) for (const v of [0.04, h - 0.12]) block(ctx, P, u, v, u + 0.08, v + 0.08, 0, 16, BRASS, 1);
  block(ctx, P, 0, 0, w, h, 14, 20, WOOD);
  block(ctx, P, 0.03, 0.02, w - 0.03, h - 0.02, 20, 27, GREEN, 4, '#a9d0a0');
  ctx.save(); ctx.setLineDash([2, 2]);
  line(ctx, [P(0.1, 0.08, 27), P(w - 0.1, 0.08, 27), P(w - 0.1, h - 0.08, 27), P(0.1, h - 0.08, 27), P(0.1, 0.08, 27)], 'rgba(232,240,190,.5)', 0.8);
  ctx.restore();
  for (const u of [0.42, 1.02]) {
    const [x, y] = P(u, h / 2, 27);
    const wear = ctx.createRadialGradient(x, y, 1, x, y, 15);
    wear.addColorStop(0, 'rgba(245,223,137,.32)'); wear.addColorStop(1, 'rgba(245,223,137,0)');
    dot(ctx, x, y, 15, 9, wear);
  }
  for (const u of [.22, .72, 1.24, 1.72]) {
    const [x,y] = P(u, h/2, 27);
    dot(ctx,x,y+1,3,2,'#aed38c'); dot(ctx,x,y,3,1.9,'#234737');
    dot(ctx,x-.4,y-.4,1.3,.9,'#67945a');
  }
  line(ctx,[P(.05,h,22),P(w-.05,h,22)],'#203a2c',1.5);
  dot(ctx,...P(1.66,.28,27),20,8,'rgba(30,15,4,.48)');
  return s.c;
}

/** The bear on the end of it: a long white beard, a ticket, a cobweb. 56×74, his seat at y 66. */
export function paintBear() {
  const { c, ctx } = fineCanvas(56, 74), x = 27, fur = '#a86f3a', light = '#cf9150';
  for (const s of [-1, 1]) { dot(ctx, x + s * 12, 13, 6, 6, fur); dot(ctx, x + s * 12, 13.5, 3.2, 3.2, '#632f1a'); }
  dot(ctx, x, 50, 16, 16, '#5a3014'); dot(ctx, x, 49.5, 15, 15, fur);
  for (const s of [-1, 1]) { dot(ctx, x + s * 10, 64, 7, 6.5, '#5a3014'); dot(ctx, x + s * 10, 63.5, 6.2, 5.8, light); dot(ctx, x + s * 10, 64, 3.4, 3.2, '#e6b57a'); }
  dot(ctx, x, 23.5, 16.5, 14.8, '#5a3014'); dot(ctx, x, 23, 15.6, 14, across(ctx,11,43,'#9a5028','#e7ad65','#b76a35'));
  dot(ctx, x, 28, 7, 5, '#ffe0aa');
  // Asleep, more or less.
  for (const s of [-1, 1]) { ctx.strokeStyle = '#26170e'; ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x + s * 6.5, 20, 2.6, 0.2, Math.PI - 0.2); ctx.stroke(); line(ctx, [[x + s * 4, 14.5], [x + s * 9, 13.5]], '#f4efe2', 2.4); }
  // The beard, down to his lap.
  ctx.beginPath(); ctx.moveTo(x - 10, 27); ctx.quadraticCurveTo(x - 13, 44, x - 3, 58); ctx.quadraticCurveTo(x, 62, x + 3, 58); ctx.quadraticCurveTo(x + 13, 44, x + 10, 27); ctx.quadraticCurveTo(x, 34, x - 10, 27);
  ctx.fillStyle = '#f4efe2'; ctx.fill(); ctx.strokeStyle = 'rgba(90,70,50,.6)'; ctx.lineWidth = 1; ctx.stroke();
  for (const side of [-1,1]) {
    for (let i=0; i<3; i++) {
      const bx=x+side*(8-i*2.6), by=34+i*6;
      dot(ctx,bx,by+1,3.6,8,'#c9bdaa'); dot(ctx,bx,by,3.4,7.4,'#fff8df');
    }
    dot(ctx,x+side*4,30,4.7,2.6,'#ffe9c3');
    line(ctx,[[x+side*9,12],[x+side*11,10]],'#ffe1a3',1.4);
  }
  dot(ctx,x,47,3.2,12,'#fff9e6');
  for (const s of [-1,1]) {
    line(ctx,[[x+s*3,35],[x+s*5,41],[x+s*3,48]],'#d8c8aa',1.1);
  }
  dot(ctx, x, 26, 2.6, 2, '#28180e');
  // His paw, and the ticket in it.
  ctx.save(); ctx.translate(x + 17, 44); ctx.rotate(0.12);
  round(ctx, -8, -12, 18, 21, 1.5, '#6a3a1a'); round(ctx, -7, -11, 16, 19, 1, '#f6ecd0'); ctx.fillStyle = C.red; ctx.fillRect(-7, -11, 16, 5);
  text(ctx, '2', 1, 2, 13, '#3a2412'); ctx.restore();
  dot(ctx, x + 14, 52, 5, 4.4, light);
  // The web, from his ear.
  for (const p of [[2, 3], [1, 14], [4, 25]] as Pt[]) line(ctx, [[x - 14, 9], p], 'rgba(240,240,230,.6)', 0.7);
  line(ctx, [[8, 5], [6, 12], [8, 18]], 'rgba(240,240,230,.6)', 0.7); line(ctx, [[4, 4], [3, 13], [5, 23]], 'rgba(240,240,230,.5)', 0.7);
  return c;
}

/** An old wing armchair. `turned`: it looks down-left; otherwise down-right. `arm`: only its near arm (drawn over whoever sits). */
export function paintArmchair(turned: boolean, arm = false) {
  const D = 0.85, W = 0.9, s = turned ? standing(W, D, 78, 10) : standing(D, W, 78, 10), { ctx } = s;
  // a: from its back to its front; b: across it, far arm to near arm.
  const P: Proj = s.P;
  const point = (a: number, b: number, z: number) => turned ? P(b,a,z) : P(a,b,z);
  const leather = (top: string, front: string, side: string): Three => turned ? [top,front,side] : [top,side,front];
  const col = leather('#cf8748','#a7522b','#74361f');
  const at = (a0: number, b0: number, a1: number, b1: number, z0: number, z1: number, c: Three, r = 4) => turned ? block(ctx, P, b0, a0, b1, a1, z0, z1, c, r) : block(ctx, P, a0, b0, a1, b1, z0, z1, c, r);
  // The seated overlay and the empty chair share the entire rolled arm.
  const roll = (b: number) => {
    at(.14,b,D,b+.17,8,37,col,5);
    at(.12,b,D,b+.17,32,42,leather('#de9951','#b55c2f','#934324'),5);
    line(ctx,[point(.2,b+.17,40),point(.79,b+.17,40)],'#f6bb73',1.3);
    line(ctx,[point(.2,b+.17,14),point(.79,b+.17,14)],'#542412',1.6);
    const [x,y]=point(D,b+.085,37);
    dot(ctx,x,y,5.4,6.7,'#522619');
    dot(ctx,x,y-.4,4.5,5.6,across(ctx,x-5,x+5,'#b35828','#f3b469','#9b4725'));
    for (const z of [16,22,28]) {
      const [sx,sy]=point(D,b+.085,z);
      dot(ctx,sx,sy,1.7,1.7,'#522619'); dot(ctx,sx-.3,sy-.4,1.1,1.1,'#ffd37c');
    }
  };
  const near = () => roll(W-.17);
  if (arm) { near(); return s.c; }
  shade(ctx, P, turned ? W : D, turned ? D : W);
  for (const a of [0.06, D - 0.12]) for (const b of [0.05, W - 0.11]) at(a, b, a + 0.06, b + 0.06, 0, 9, BRASS, 1);
  at(0, 0, 0.2, W, 8, 70, col, 7);
  at(.15,.06,.24,W-.06,25,66,leather('#eda760','#b75b30','#71331d'),7);
  roll(0);
  at(0.16, 0.17, D - 0.02, W - 0.17, 8, 20, [col[0], col[1], col[2]], 2);
  at(0.18, 0.17, D, W - 0.17, 20, 28, leather('#e5a05b','#b66133','#80391a'), 5);
  line(ctx,[point(.25,.18,28),point(.25,.7,28)],'rgba(75,27,14,.4)',3);
  line(ctx,[point(D,.2,26),point(D,.7,26)],'#ffcf82',1.3);
  // Its buttons, a crocheted antimacassar, a mend.
  const back = (b: number, z: number): Pt => point(.24,b,z);
  for (const [b, z] of [[0.3, 46], [0.6, 46], [0.45, 38]]) { const [x, y] = back(b, z); for (const side of [-1,1]) line(ctx, [back(b-.09,z+side*5),[x,y],back(b+.09,z-side*5)],'rgba(73,24,10,.38)',1.3);
    dot(ctx,x,y+1,3,2.7,'#eea567'); dot(ctx, x, y, 2, 1.8, '#5a3416'); dot(ctx, x - 0.4, y - 0.6, 0.9, 0.8, '#e6bc7c'); }
  poly(ctx, [back(0.2, 70), back(0.7, 70), back(0.7, 56), back(0.45, 51), back(0.2, 56)], '#efe6cf');
  for (const b of [0.28, 0.45, 0.62]) { const [x, y] = back(b, 60); dot(ctx, x, y, 1.6, 1.6, '#b7a884'); }
  for (let i=0; i<7; i++) {
    const [x,y]=back(.24+i*.07,53+Math.abs(i-3)*1.2);
    dot(ctx,x,y,2.4,2.6,'#fff1cd'); dot(ctx,x,y,1,1,'#a47c50');
  }
  near();
  const m = (a: number, b: number): Pt => turned ? P(b, a, 28.4) : P(a, b, 28.4);
  poly(ctx, [m(0.6, 0.24), m(0.76, 0.24), m(0.76, 0.4), m(0.6, 0.4)], '#3f7d70'); line(ctx, [m(0.6, 0.24), m(0.76, 0.24), m(0.76, 0.4), m(0.6, 0.4), m(0.6, 0.24)], '#f4ca86', 0.8);
  for (const u of [.62,.68,.74]) line(ctx,[m(u,.21),m(u,.27)],'#ffe5aa',1);
  return s.c;
}

export function paintSteam() {
  const {c,ctx}=canvas(24,34);
  const mist=ctx.createLinearGradient(0,0,0,34);
  mist.addColorStop(0,'rgba(239,255,210,0)'); mist.addColorStop(.5,'#f1ffdb'); mist.addColorStop(1,'rgba(200,255,165,0)');
  ctx.beginPath(); ctx.moveTo(11,34); ctx.bezierCurveTo(26,17,-3,16,14,0);
  ctx.bezierCurveTo(5,15,28,19,11,34); ctx.fillStyle=mist; ctx.fill();
  return c;
}

/** The tea table: round walnut top on one leg; an enamel pot with a trefoil, two cups, a biscuit. */
export function paintTea(w: number) {
  const s = standing(w, w, 80, 10), { ctx, P } = s, [x, y] = P(w / 2, w / 2);
  dot(ctx, x + 2, y + 1, 30, 17, 'rgba(12,6,2,.4)');
  dot(ctx, x, y - 2, 16, 9, '#2a1509'); dot(ctx, x, y - 4, 15, 8, '#6a4022'); round(ctx, x - 4, y - 36, 8, 33, 2, across(ctx, x - 4, x + 4, '#8a5a30', '#4a2a14'));
  dot(ctx, x, y - 34, 32, 21, '#2a1509'); dot(ctx, x, y - 38, 32, 21, '#4e2c14'); dot(ctx, x, y - 40, 32, 21, '#8a5a30'); dot(ctx, x, y - 40, 27, 17, '#f1e8d0');
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; dot(ctx, x + Math.cos(a) * 27, y - 40 + Math.sin(a) * 17, 3, 2.2, '#f1e8d0'); }
  for (let i=0;i<18;i++) {
    const a=i*Math.PI/9;
    dot(ctx,x+Math.cos(a)*27,y-40+Math.sin(a)*17,1,.85,'#b3956a');
  }
  // The pot.
  const px = x - 5, py = y - 54;
  dot(ctx, px + 1, py + 13, 15, 6, 'rgba(60,34,14,.4)');
  line(ctx, [[px - 11, py - 4], [px - 19, py - 3], [px - 18, py + 6], [px - 10, py + 7]], '#1d4c44', 3);
  line(ctx, [[px + 10, py + 4], [px + 17, py - 1], [px + 21, py - 8]], '#1d4c44', 5); line(ctx, [[px + 10, py + 3], [px + 17, py - 2], [px + 21, py - 8]], '#4f9a8a', 2.4);
  const g = ctx.createRadialGradient(px - 5, py - 5, 2, px, py + 1, 16); g.addColorStop(0, '#9ad0bc'); g.addColorStop(0.5, '#3f8a7a'); g.addColorStop(1, '#1d4c44');
  dot(ctx, px, py + 1, 14, 13, g); dot(ctx, px, py - 9, 8, 3.4, '#1d4c44'); dot(ctx, px, py - 10.4, 7, 2.8, '#4f9a8a'); dot(ctx, px, py - 14, 2.6, 2.4, C.gold);
  dot(ctx, px, py + 2, 6, 6, '#f2c94c');
  for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + k * Math.PI * 2 / 3; ctx.fillStyle = '#2a1a0a'; ctx.beginPath(); ctx.moveTo(px, py + 2); ctx.arc(px, py + 2, 4.8, a - 0.5, a + 0.5); ctx.fill(); }
  dot(ctx, px, py + 2, 1.4, 1.4, '#f2c94c');
  for (const [cx, cy] of [[x + 17, y - 38], [x + 2, y - 28]] as Pt[]) { dot(ctx,cx+5,cy-3,3,3,'#8d724c'); dot(ctx,cx+5,cy-3,2,2,'#fff5ce'); dot(ctx, cx, cy + 2, 8, 4, '#958261'); dot(ctx, cx, cy + 1, 7.4, 3.6, '#fffaf0'); round(ctx, cx - 5, cy - 6, 10, 7, 3, '#fffaf0'); dot(ctx, cx, cy - 6, 5, 2, '#d8cba8'); dot(ctx, cx, cy - 5.8, 4, 1.4, '#68b833'); }
  dot(ctx, x - 19, y - 34, 4.4, 2.8, '#8a5a24'); dot(ctx, x - 19, y - 35, 4.4, 2.8, '#dca858');
  return s.c;
}

// ---------- the sunny window ----------

/** The shelf under it: a low cabinet with a scalloped apron. */
export const SHELF_TOP = 46;
export function paintShelf(w: number, h: number) {
  const s = standing(w, h, 60, 10), { ctx, P } = s;
  shade(ctx, P, w, h);
  for (const v of [0.04, h - 0.12]) block(ctx, P, w - 0.1, v, w - 0.02, v + 0.08, 0, 10, BRASS, 1);
  block(ctx, P, 0, 0, w - 0.03, h, 8, SHELF_TOP - 5, ['#6a4022', '#4e2e16', '#5a361a']);
  onSide(ctx, P, w - 0.03, h, () => {
    const n = 3, pw = (h * 70) / n;
    for (let i = 0; i < n; i++) { round(ctx, i * pw + 5, -36, pw - 10, 23, 2, '#3a1f0e'); round(ctx, i * pw + 7, -34, pw - 14, 19, 2, '#74461f'); ctx.fillStyle = 'rgba(255,215,150,.25)'; ctx.fillRect(i * pw + 8, -34, pw - 16, 1.4); dot(ctx, i * pw + pw / 2, -25, 2.6, 2.6, '#e0b862'); }
  });
  onSide(ctx,P,w-.03,h,()=>{
    const span=h*70/3;
    for(let i=0;i<3;i++) {
      const x=span*(i+.5);
      round(ctx,x-7,-29,14,9,3,'#452210');
      round(ctx,x-6,-29,12,6,2,across(ctx,x-6,x+6,'#985d1c','#ffe196','#b3732b'));
      line(ctx,[[x-4,-24],[x+4,-24]],'#653217',1.6);
    }
  });
  block(ctx, P, 0, -0.03, w + 0.03, h + 0.04, SHELF_TOP - 5, SHELF_TOP, ['#8a5a30', '#5e381b', '#6e4422']);
  line(ctx,[P(w+.03,h,SHELF_TOP),P(w+.03,0,SHELF_TOP)],'#dda269',1.5);
  return s.c;
}

/** The five things on it, each 40×48, standing at (20, 44). */
export type Ornament = 'radio' | 'jug' | 'gnome' | 'brick' | 'bottle';
export function paintOrnament(what: Ornament) {
  const { c, ctx } = fineCanvas(40, 48);
  dot(ctx, 21, 43.5, 14, 4, 'rgba(12,6,2,.45)');
  if (what === 'radio') {
    dot(ctx,35,2,1.8,1.8,'#ffe082');
    line(ctx, [[29, 16], [35, 2]], '#d8c48c', 1.4);
    round(ctx, 5, 14, 30, 29, 6, '#3a120c'); round(ctx, 6, 15, 28, 26, 5, across(ctx, 6, 34, '#e0644a', '#b83c28', '#7a2016'));
    round(ctx, 9, 18, 22, 11, 2, '#f1dfae'); for (let x = 12; x < 30; x += 3.4) line(ctx, [[x, 20], [x, 27]], '#a87a3a', 1.2);
    line(ctx,[[8,20],[10,16],[28,16]],'#ff9a63',1.4);
    line(ctx,[[22,19],[22,28]],'#96311d',1.6);
    dot(ctx, 13, 35, 3.4, 3.4, '#f1dfae'); dot(ctx, 27, 35, 3.4, 3.4, '#f1dfae'); line(ctx, [[27, 35], [28.6, 33]], '#3a120c', 1.2); round(ctx, 18, 33, 5, 4, 1, '#ffd070');
  } else if (what === 'jug') {
    ctx.strokeStyle = '#16463f'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(30, 25, 6, 8, 0, -1.6, 1.6); ctx.stroke(); ctx.strokeStyle = '#4fa596'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(11, 9); ctx.quadraticCurveTo(15, 16, 9, 24); ctx.quadraticCurveTo(4, 42, 14, 43); ctx.lineTo(26, 43); ctx.quadraticCurveTo(35, 41, 30, 24); ctx.quadraticCurveTo(25, 16, 28, 9); ctx.closePath();
    ctx.fillStyle = across(ctx, 7, 33, '#9ad6c6', '#4fa596', '#1f5a50'); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 1.2; ctx.stroke();
    dot(ctx, 19.5, 9, 9, 3, '#123c36'); line(ctx, [[8, 30], [31.5, 30]], '#f1e6c6', 2.4); line(ctx, [[8, 34], [32, 34]], '#f1e6c6', 1.2);
    line(ctx,[[10,26],[13,19],[14,13]],'#c1f1dd',1.6);
    line(ctx,[[10,9],[15,11],[25,11]],'#efffdc',1.4);
  } else if (what === 'gnome') {
    round(ctx, 12, 38, 7, 6, 2, '#3a2412'); round(ctx, 21, 38, 7, 6, 2, '#3a2412');
    round(ctx, 10, 25, 20, 16, 6, across(ctx, 10, 30, '#5fa08e', '#2f6a5c', '#1f4a40')); ctx.fillStyle = '#3a2412'; ctx.fillRect(10, 34, 20, 3); ctx.fillStyle = C.gold; ctx.fillRect(18, 33.4, 5, 4);
    dot(ctx, 20, 20, 8, 7, '#f0b98a');
    ctx.fillStyle = '#f8f3e6'; ctx.beginPath(); ctx.moveTo(11, 20); ctx.quadraticCurveTo(11, 34, 20, 37); ctx.quadraticCurveTo(29, 34, 29, 20); ctx.quadraticCurveTo(20, 27, 11, 20); ctx.fill();
    dot(ctx, 17, 18.6, 1.2, 1.4, '#26170e'); dot(ctx, 23, 18.6, 1.2, 1.4, '#26170e'); dot(ctx, 20, 22, 2.6, 2.2, '#dc8a62');
    ctx.fillStyle = across(ctx, 10, 30, '#f0705a', '#c8432b', '#8a2a1a'); ctx.beginPath(); ctx.moveTo(10, 17); ctx.quadraticCurveTo(15, 4, 24, 1); ctx.quadraticCurveTo(25, 8, 30, 17); ctx.quadraticCurveTo(20, 13, 10, 17); ctx.fill();
    for (const x of [10,30]) dot(ctx,x,33,3,3,'#e59b6e');
    line(ctx,[[13,14],[17,8],[22,4]],'#ff9765',1.5);
    line(ctx,[[16,27],[18,32]],'#d7c6a6',1.4);
  } else if (what === 'brick') {
    // Somebody has been polishing it.
    poly(ctx, [[3, 28], [14, 20], [37, 26], [27, 35]], '#d88a68'); poly(ctx, [[3, 28], [27, 35], [27, 45], [3, 38]], '#b05a3c'); poly(ctx, [[27, 35], [37, 26], [37, 36], [27, 45]], '#7a3622');
    line(ctx, [[3, 28], [27, 35], [37, 26]], '#f0b494', 1.2); for (const [x, y] of [[11, 26], [19, 29], [27, 28]] as Pt[]) dot(ctx, x, y, 3, 1.7, '#7a3622');
    line(ctx,[[4,28],[14,21],[31,25]],'#ffd4a4',1.3);
    round(ctx, 8, 33.5, 12, 5, 1, '#e8c870'); line(ctx, [[10, 35.6], [18, 36.6]], '#5a3a14', 1);
  } else {
    ctx.save(); ctx.shadowBlur = 8; ctx.shadowColor = 'rgba(140,255,90,.55)';
    ctx.beginPath(); ctx.moveTo(16, 8); ctx.lineTo(16, 16); ctx.quadraticCurveTo(10, 21, 10, 28); ctx.lineTo(11, 43); ctx.lineTo(29, 43); ctx.lineTo(30, 28); ctx.quadraticCurveTo(30, 21, 24, 16); ctx.lineTo(24, 8); ctx.closePath();
    ctx.fillStyle = across(ctx, 10, 30, '#c8ff8a', '#5fb83e', '#2a6a24'); ctx.fill(); ctx.restore(); ctx.strokeStyle = '#1f4a1c'; ctx.lineWidth = 1.1; ctx.stroke();
    line(ctx,[[12,39],[16,41],[26,41]],'#a6ee57',1.4);
    line(ctx,[[18,11],[18,17],[14,21]],'#dfffa2',1.5);
    round(ctx, 14.5, 4, 11, 5, 1.5, '#d8a440'); round(ctx, 10.5, 26, 19, 11, 1, '#f1e6c6'); ctx.fillStyle = C.red; ctx.fillRect(10.5, 30, 19, 3.4); line(ctx, [[14, 22], [13, 25]], '#f2ffe0', 1.8);
  }
  return c;
}

/** What the painting covers, for a moment: the same hill, the same fence, the same house, some time later. */
export function paintGrey(ctx: Ctx, w: number, h: number, rand: () => number) {
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5e635e'); g.addColorStop(1, '#a9ab9f'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  dot(ctx, w * 0.72, h * 0.24, 14, 14, '#c6c7ba'); dot(ctx, w * 0.72, h * 0.27, 26, 4, 'rgba(94,99,94,.8)');
  for (let x = w * 0.3; x < w;) { const bw = 9 + rand() * 14, bh = h * (0.2 + rand() * 0.32); poly(ctx, [[x, h * 0.62], [x, h * 0.62 - bh], [x + bw * 0.4, h * 0.6 - bh], [x + bw * 0.6, h * 0.7 - bh], [x + bw, h * 0.66 - bh], [x + bw, h * 0.62]], '#6f746d'); x += bw + 3 + rand() * 8; }
  ctx.fillStyle = '#7b7d72'; ctx.beginPath(); ctx.moveTo(0, h * 0.62); ctx.quadraticCurveTo(w * 0.3, h * 0.42, w * 0.6, h * 0.6); ctx.quadraticCurveTo(w * 0.8, h * 0.5, w, h * 0.56); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.fill();
  ctx.fillStyle = '#5f6158'; ctx.beginPath(); ctx.moveTo(0, h * 0.8); ctx.quadraticCurveTo(w * 0.5, h * 0.62, w, h * 0.78); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.fill();
  poly(ctx, [[w * 0.18, h * 0.58], [w * 0.18, h * 0.5], [w * 0.18 + 6, h * 0.47], [w * 0.18 + 9, h * 0.53], [w * 0.18 + 16, h * 0.51], [w * 0.18 + 16, h * 0.58]], '#3e403a');
  for (let x = 4, i = 0; x < w * 0.55; x += 9, i++) if (i % 4 !== 2) line(ctx, [[x + 1, h * 0.78 + 10], [x + 1 + (i % 3 - 1) * 3, h * 0.78 + (i % 2) * 3]], '#d2d2c6', 2);
  for (const x of [.38,.53,.83]) {
    const u=w*x;
    poly(ctx,[[u,h*.52],[u,h*.34],[u+4,h*.31],[u+6,h*.38],[u+13,h*.32],[u+13,h*.53]],'#505852');
    for (const y of [49,55,61]) line(ctx,[[u+3,y],[u+4,y]],'#a0a58c',2);
  }
  for (const x of [8,36,63]) line(ctx,[[x,h*.8],[x+14,h*.84]],'#b3b7a8',2);
  line(ctx,[[w*.19,h*.53],[w*.19+4,h*.53]],'#b4c9a0',2);
  for (const x of [0.66, 0.86]) { line(ctx, [[w * x, h * 0.9], [w * x + 2, h * 0.58], [w * x - 7, h * 0.46]], '#33352f', 2.4); line(ctx, [[w * x + 2, h * 0.64], [w * x + 10, h * 0.52]], '#33352f', 1.6); }
}

// ---------- the writing desk ----------

/** Doris's birthday register, open, and the one candle in its bun. It lies on the desk, which looks right. */
export function paintRegister() {
  const s = standing(0.6, 0.95, 30, 8), { ctx, P } = s;
  block(ctx, P, 0.04, 0.04, 0.54, 0.66, 0, 2, ['#a83426', '#7a2018', '#5a1610'], 1);
  block(ctx, P, 0.07, 0.07, 0.51, 0.63, 2, 5, ['#d8c79f', '#987845', '#bfa77f'], 1);
  line(ctx, [P(0.07, 0.35, 5), P(0.51, 0.35, 5)], 'rgba(120,90,40,.7)', 1.4);
  for (const v of [0.12, 0.4]) for (let i = 0; i < 5; i++) line(ctx, [P(0.13 + i * 0.075, v, 5), P(0.13 + i * 0.075, v + 0.12 + (i * 7 % 3) * 0.03, 5)], i ? '#314249' : C.red, 1);
  line(ctx,[P(.28,.35,6),P(.55,.35,6),P(.6,.35,2)],C.red,2);
  const [x, y] = P(0.32, 0.8, 0);
  dot(ctx, x + 1, y + 1, 9, 5, 'rgba(12,6,2,.4)'); dot(ctx, x, y, 9, 5, '#fffaf0'); poly(ctx, [[x - 6, y - 7], [x + 6, y - 7], [x + 4, y + 1], [x - 4, y + 1]], '#c8432b'); dot(ctx, x, y - 8, 7.4, 4.6, '#f0c0b0'); dot(ctx, x - 1, y - 9.4, 5, 2.6, '#fbe2d6');
  round(ctx, x - 1.4, y - 20, 3.2, 11, 1, '#87c9bf'); line(ctx, [[x - 1.2, y - 13], [x + 1.2, y - 15]], C.red, 1); line(ctx, [[x, y - 20], [x, y - 22]], '#3a2412', 1);
  return s.c;
}

/** The dusting rota: a card on a little easel, looking right. 40×52, standing at (20, 46). */
export function paintRota() {
  const { c, ctx } = fineCanvas(40, 52);
  // The foot follows the desktop, with a triangular support behind the card.
  poly(ctx,[[0,42],[24,27],[39,31],[10,51],[0,48]],'rgba(32,13,5,.62)');
  poly(ctx,[[1,41],[21,27],[30,32],[7,48]],'#bb8545');
  poly(ctx,[[7,48],[30,32],[30,36],[7,52]],'#412411');
  poly(ctx,[[1,41],[7,48],[7,52],[1,45]],'#774222');
  poly(ctx,[[1,41],[5,17],[7,47]],'#442313');
  line(ctx,[[2,41],[5,19]],'#e4aa57',1.5);
  ctx.save(); ctx.transform(.64,-.43,.07,1,4,17);
  round(ctx,0,0,38,30,2,'#48270e'); round(ctx,1,1,36,28,1,'#efd3a0');
  round(ctx,1,1,36,10,1,C.teal); text(ctx,'DUSTING',19,6.5,8.4,'#fff6dc');
  for (let i=0;i<5;i++) {
    ctx.fillStyle=C.red; ctx.fillRect(4,12+i*3.2,2,2);
    ctx.fillStyle='#604a30'; ctx.fillRect(9,12+i*3.2,13+i*5%10,1.4);
  }
  ctx.restore();
  line(ctx,[[7,47],[30,31]],'#ffce76',1.6);
  return c;
}

/** The wall calendar, open at the day it has been for a while. 56×78. */
export function paintCalendar(ctx: Ctx, w: number, h: number) {
  // Rigid walnut back, red tin head and a thick pad curling away at the foot.
  round(ctx,0,1,w-4,h-6,3,'rgba(29,12,4,.55)');
  round(ctx,2,3,w-5,h-6,2,'#512512');
  poly(ctx,[[3,4],[43,4],[55,16],[55,75],[14,75],[3,64]],'#92663b');
  for (let i=0;i<5;i++) {
    round(ctx,4+i*2,7+i*2,42,58,2,i%2?'#bd995e':'#f1d79e');
  }
  round(ctx,11,11,44,63,2,'#fff2cc');
  round(ctx,12,12,42,14,1,'#559597');
  dot(ctx,44,18,4,4,'#ffdc74');
  poly(ctx,[[12,24],[22,18],[38,23],[53,20],[53,26],[12,26]],'#558043');
  round(ctx,11,26,44,12,1,'#9c2b1c');
  text(ctx,'OCTOBER',33,32,8.6,'#fff6dc');
  text(ctx,'23',32,52,24,'#281809');
  poly(ctx,[[10,65],[54,62],[54,73],[14,77]],'#cfac71');
  poly(ctx,[[11,63],[53,61],[55,65],[49,72],[16,77]],'#ffe5ac');
  poly(ctx,[[35,74],[47,64],[55,65],[49,72]],'#845735');
  poly(ctx,[[35,74],[46,61],[55,65]],'#fffdf2');
  line(ctx,[[13,65],[27,66],[40,64]],'#deb97d',1.4);
  poly(ctx,[[1,1],[45,1],[55,11],[11,11]],'#f2a153');
  poly(ctx,[[1,1],[11,11],[11,17],[1,7]],'#732312');
  round(ctx,11,10,44,6,1,'#9c3120');
  line(ctx,[[11,10],[54,10]],'#ffd693',1.4);
  for (const u of [18,46]) {
    line(ctx,[[u-5,4],[u,9],[u,17]],'#402218',4);
    line(ctx,[[u-5,3],[u,8],[u,15]],'#ffdb91',1.8);
  }
}

// ---------- the drawers ----------

/** One brass drawer front, 40×34, its number on it. */
function front(ctx: Ctx, x: number, y: number, w: number, h: number, n: string) {
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#e2b45a'); g.addColorStop(1, '#94692a');
  round(ctx, x - 1, y - 1, w + 2, h + 2, 2, '#2a1509'); round(ctx, x, y, w, h, 1.5, g); ctx.fillStyle = 'rgba(255,240,190,.5)'; ctx.fillRect(x + 1, y + 0.6, w - 2, 1);
  poly(ctx,[[x+w-5,y+1],[x+w,y+1],[x+w,y+h-4],[x+w-5,y+h]],'#613311');
  line(ctx,[[x+1,y+h-2],[x+1,y+1],[x+w-5,y+1]],'#ffda82',1.6);
  round(ctx,x+2,y+2,w-5,11,1,'#583419');
  round(ctx,x+3,y+3,w-6,9,1,'#fff0be');
  text(ctx,n,x+w/2,y+7.8,9,'#251607');
  if (h<=20) {
    round(ctx,x+w/2-7,y+14,14,4,1,'#392112');
    line(ctx,[[x+w/2-6,y+14],[x+w/2+6,y+14]],'#fff1a7',1.5);
  }
}
/** The one drawer that is locked; or, `open`, what was in it. 40×38. */
export function paintLocked(ctx: Ctx, w: number, open: boolean) {
  if (!open) {
    round(ctx,2,2,w-4,35,2,'#30180b');
    front(ctx, 3, 2, w - 6, 32, '1045');
    ctx.save(); ctx.translate(0,3);
    ctx.strokeStyle = '#d8dccf'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(w / 2, 19, 4, Math.PI, 0); ctx.stroke();
    round(ctx, w / 2 - 7, 18.5, 14, 11, 2, '#22332f'); round(ctx, w / 2 - 6, 19.3, 12, 9, 1.5, across(ctx,14,26,'#819994','#eef9e7','#657976')); dot(ctx, w / 2, 23, 1.4, 1.4, '#14100a'); ctx.fillStyle = '#14100a'; ctx.fillRect(w / 2 - 0.6, 23, 1.2, 3.4);
    for (const [x, y] of [[8, 24], [30, 14], [31, 26]]) line(ctx, [[x, y], [x + 3, y - 2]], 'rgba(255,246,214,.7)', 0.8);  // somebody has tried
    ctx.restore(); return;
  }
  round(ctx, 4, 3, w - 8, 14, 1, '#0e0804'); poly(ctx, [[5, 6], [w - 5, 6], [w - 2, 17], [2, 17]], '#4a2e16');
  for (let i = 0; i < 9; i++) { const x = 7 + (i * 11) % 25, y = 9 + (i * 5) % 7; line(ctx, [[x, y], [x + 5, y - 2], [x + 6, y], [x + 1, y + 2]], i % 2 ? '#e8e2cc' : '#a9aa9a', 1); }
  front(ctx, 2, 16, w - 4, 20, '1045');
}
/** The box of hairpins on its little brass ledge, all of them bent. 44×34. */
export function paintPins(ctx: Ctx, w: number, h: number) {
  round(ctx, 1, h - 7, w - 2, 5, 1, '#5a3a14'); round(ctx, 1, h - 8, w - 2, 4, 1, '#e0b04c');
  poly(ctx,[[2,11],[9,5],[43,5],[43,21],[37,27],[2,27]],'#153931');
  poly(ctx,[[3,11],[9,5],[43,5],[37,11]],'#873822');
  line(ctx,[[7,7],[41,7]],'#ffc487',1.5);
  round(ctx,2,h-24,w-8,16,2,'#143630'); round(ctx,3,h-23,w-10,13,1,'#fff3cc');
  ctx.fillStyle=C.red; ctx.fillRect(3,h-23,w-10,3); text(ctx,'HAIRPINS',w/2-2,h-15,7.6,'#162e28');
  for (let i = 0; i < 7; i++) { const x = 6 + i * 4.4, t = h - 28 - (i * 7) % 5; line(ctx, [[x, h - 24], [x + (i % 3 - 1) * 2, t], [x + 3, t - 1], [x + 4 - (i % 2) * 4, h - 24]], i % 2 ? '#f0ead6' : '#8d9088', 1.1); }
  line(ctx, [[3, h - 9], [7, h - 12], [6, h - 9]], '#e8e2cc', 1.1);
}
/** The drawer that's a little open, and somebody's savings. 40×36. */
export function paintSavings(ctx: Ctx, w: number) {
  round(ctx, 4, 2, w - 8, 14, 1, '#0e0804'); poly(ctx, [[5, 5], [w - 5, 5], [w - 2, 17], [2, 17]], '#5a3a1e');
  for (const edge of [4,w-4]) line(ctx,[[edge,4],[edge+(edge<10?-2:2),16]],'#ffce70',2);
  const x = w / 2; for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; dot(ctx, x + Math.cos(a) * 9, 11 + Math.sin(a) * 4.6, 1.3, 1.1, '#9a7428'); }
  dot(ctx, x, 11, 9, 4.6, '#d8a440'); dot(ctx, x, 10, 7, 3.2, '#ffe08a'); dot(ctx, x, 10, 4.6, 2.3, C.red);
  front(ctx, 2, 16, w - 4, 19, '4136');
}

// ---------- the corners ----------

/** Retirement wear: a hazard suit on a brass hook, pressed, its boots under it. 56×134. */
export function paintSuit(ctx: Ctx, w: number, _h: number) {
  const x = w / 2;
  poly(ctx,[[0,1],[52,1],[56,6],[56,23],[4,23],[0,18]],'#563717');
  round(ctx,3,4,w-3,18,2,'#143630');
  round(ctx,4,5,w-5,16,1,'#fff4d4');
  text(ctx,'RETIREMENT',x+1,9,8.2,C.teal); text(ctx,'WEAR',x+1,17,7.6,C.red);
  line(ctx,[[2,2],[51,2]],'#ffe69b',2);
  line(ctx,[[x-4,23],[x-4,30],[x+2,33]],'#543113',5);
  line(ctx,[[x-4,23],[x-4,30],[x+2,33]],'#f7bd4a',2);

  // The plaque follows the wall. Cancel most of the wall shear for the
  // hanging suit, so the weight drops vertically and the hood looks out.
  ctx.save(); ctx.translate(x,75); ctx.transform(1,.43,0,.92,0,0); ctx.translate(-x,-75);
  const fabric = (u: number, radius: number) => across(ctx,u-radius,u+radius,
    '#71340e','#c17a1e','#ffda59','#edac24','#85400d');
  round(ctx,4,43,39,48,14,'rgba(21,11,6,.6)');
  for (const side of [-1,1]) {
    const u=x+side*8;
    round(ctx,u-12,81,17,43,6,'rgba(26,11,4,.5)');
    round(ctx,u-8,78,16,41,7,'#42220b');
    round(ctx,u-7,80,14,37,6,fabric(u,7));
    dot(ctx,u,104,7.4,6,fabric(u,8));
    line(ctx,[[u-5,101],[u+1,99],[u+5,100]],'#914511',1.8);
    line(ctx,[[u-4,103],[u+1,101]],'#ffe780',1.4);
    round(ctx,u-7,109,15,14,4,'#15201c');
    round(ctx,u-6,110,13,10,3,across(ctx,u-6,u+7,'#172321','#586459','#14211e'));
    dot(ctx,u+2,123,9,5,'#0a1211');
    dot(ctx,u+2,120,9,5.5,across(ctx,u-7,u+11,'#132321','#66796d','#23342f'));
    line(ctx,[[u,117],[u+5,117]],'#adb9a0',1.6);
  }
  // Elbows turn in under the shoulder. Cuffs hang clear of the hips.
  for (const side of [-1,1]) {
    const u=x+side*19;
    ctx.save(); ctx.translate(u,52); ctx.rotate(-side*.18);
    round(ctx,-8,-6,16,30,8,'#45210e');
    round(ctx,-7,-5,14,28,7,fabric(0,8));
    ctx.translate(0,17); ctx.rotate(side*.47);
    round(ctx,-7,-5,14,23,6,'#4b2b12');
    round(ctx,-6,-4,12,20,5,fabric(0,7));
    line(ctx,[[-5,-1],[-1,2],[5,1]],'#a25512',1.6);
    line(ctx,[[-4,4],[3,5]],'#ffe683',1.6);
    round(ctx,-6,11,13,8,3,'#26322b');
    line(ctx,[[-5,13],[5,13]],'#c7aa59',2);
    dot(ctx,0,18,5,2,'#101816'); ctx.restore();
  }
  ctx.beginPath(); ctx.moveTo(14,51); ctx.quadraticCurveTo(26,38,43,50);
  ctx.bezierCurveTo(47,60,39,67,43,77); ctx.quadraticCurveTo(48,91,31,91);
  ctx.lineTo(20,90); ctx.quadraticCurveTo(9,89,13,76); ctx.quadraticCurveTo(17,69,14,62);
  ctx.closePath(); ctx.fillStyle=fabric(28,17); ctx.fill(); ctx.strokeStyle='#703609'; ctx.lineWidth=1.4; ctx.stroke();
  line(ctx,[[31,52],[32,70],[30,86]],'#693613',3);
  line(ctx,[[32,52],[33,70],[31,86]],'#fff2a1',1);
  round(ctx,13,72,31,6,2,'#39281b'); round(ctx,27,72,9,6,1,'#f7c967'); round(ctx,29,73,5,3,1,'#463219');
  for (const u of [16,33]) {
    round(ctx,u,79,10,10,2,'#754114'); round(ctx,u+1,80,8,7,1,'#cd8520');
    round(ctx,u,79,10,4,1,'#ffcf59'); dot(ctx,u+5,82,1,1,'#634416');
  }
  // Curved glass, a deep rubber gasket and two round respirator filters.
  dot(ctx,26,49,17,8,'#62350f');
  const hood=ctx.createRadialGradient(22,30,1,28,39,19);
  hood.addColorStop(0,'#fff397'); hood.addColorStop(.56,'#efae26'); hood.addColorStop(1,'#864312');
  dot(ctx,28,39,17,16,'#442508'); dot(ctx,28,38,16,15,hood);
  dot(ctx,32,39,14,11,'#10221d'); dot(ctx,33,38,12,9,across(ctx,21,45,'#19302e','#51988e','#102422'));
  line(ctx,[[25,39],[28,34],[34,32]],'#cefff3',2.1);
  line(ctx,[[31,39],[34,36]],'#87ccb9',1.4);
  for (const u of [20,41]) {
    dot(ctx,u,48,5.5,5.5,'#152521'); dot(ctx,u+1,47,4,4,'#85928a');
    for(const y of [46,48]) line(ctx,[[u-1,y],[u+3,y]],'#253930',1.2);
  }
  dot(ctx,36,61,5,5,'#24180c');
  for(let k=0;k<3;k++) {
    const a=k*Math.PI*2/3;
    ctx.beginPath(); ctx.moveTo(36,61); ctx.arc(36,61,4,a-.52,a+.52); ctx.fillStyle='#ffe05c'; ctx.fill();
  }
  // A carnation in the buttonhole. It is a party, after all.
  line(ctx, [[x - 8, 62], [x - 7, 67]], '#3f7a3a', 1.4); dot(ctx, x - 8, 59, 3.6, 3.4, '#e4564a'); dot(ctx, x - 8.6, 58.2, 1.6, 1.4, '#ffb0a0');
  ctx.restore();
}

/** The plant: a brass-banded pot, and leaves doing better than they should. 96×128, standing at (48, 118). */
export function paintPlant(rand: () => number) {
  const { c, ctx } = fineCanvas(96, 128), x = 48, y = 118;
  dot(ctx, x + 2, y - 2, 24, 10, 'rgba(12,6,2,.45)');
  const leaf = (a: number, len: number, col: string, vein: string) => {
    // Keep even the outer leaves inside the pot's texture.
    len = Math.min(len, 46 / Math.abs(Math.sin(a)));
    ctx.save(); ctx.translate(x, y - 36); ctx.rotate(a);
    line(ctx, [[0, 0], [0, -len * 0.5]], '#2a5a2a', 2.4);
    ctx.beginPath(); ctx.moveTo(0, -len * 0.35); ctx.quadraticCurveTo(-len * 0.24, -len * 0.66, 0, -len); ctx.quadraticCurveTo(len * 0.24, -len * 0.66, 0, -len * 0.35);
    ctx.fillStyle = across(ctx,-len*.12,len*.12,col,vein,col,col); ctx.fill(); ctx.strokeStyle = 'rgba(12,36,16,.7)'; ctx.lineWidth = 1; ctx.stroke(); line(ctx, [[0, -len * 0.38], [0, -len * 0.92]], vein, 1.2); ctx.restore();
  };
  for (let i = 0; i < 7; i++) leaf(-1.2 + i * 0.4, 52 + rand() * 18, i % 2 ? '#2a6a38' : '#347a40', '#7ac85a');
  for (let i = 0; i < 5; i++) leaf(-0.9 + i * 0.45 + rand() * 0.1, 40 + rand() * 14, i % 2 ? '#4a9a4a' : '#5cb050', '#d0ff9a');
  ctx.beginPath(); ctx.moveTo(x - 19, y - 38); ctx.lineTo(x + 19, y - 38); ctx.lineTo(x + 14, y); ctx.quadraticCurveTo(x, y + 6, x - 14, y); ctx.closePath(); ctx.fillStyle = across(ctx, x - 19, x + 19, '#6fae9e', '#2f6a5c', '#1a4038'); ctx.fill(); ctx.strokeStyle = ink; ctx.stroke();
  dot(ctx, x, y - 38, 19, 7, '#b8842e'); dot(ctx, x, y - 38, 16, 5.4, '#2a180c');
  for (let i = 0; i < 3; i++) leaf(-0.5 + i * 0.5, 30, '#4a9a4a', '#d0ff9a');
  line(ctx,[[x-15,y-5],[x,y-3],[x+15,y-5]],'#ebb448',2);
  round(ctx,x-17,y-27,34,20,2,'#17352b'); round(ctx,x-16,y-26,32,18,1,'#fff3d2');
  text(ctx,'DO NOT',x,y-21,8.4,'#a82a18'); text(ctx,'WATER',x,y-12.5,8.4,C.teal);
  return c;
}
