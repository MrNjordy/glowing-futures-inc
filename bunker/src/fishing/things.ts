import type Phaser from 'phaser';
import { C, text } from '../decor';
import { type Pt, canvas, onFront, poly, standing } from '../draw';
import { fineCanvas } from '../fine';
import { HH, HW } from '../iso';
import { bezel, casting, finish, stud } from '../reactorThings';
import { type Ctx, signPlate } from '../works';
import type { Kind } from './numbers';
import { SPECIMENS, drawSpecimen } from './specimens';

// What fishing looks like: the stool, the bucket, the inspection machine, the float, the rod and its line,
// and the five catches. Only pictures in here: where things stand and
// move is in railing.ts, the button, the gauge and the card in panel.ts, the rules in round.ts. A picture can be
// painted over freely as long as its size and the points given with it stay the same.

type Tones = [string, string, string]; // top, lit side, shaded side (as `casting` takes them)
const ENAMEL: Tones = ['#f4ecd2', '#dfd3b0', '#a99f80'], TEAL: Tones = ['#4f8a7b', '#2f6c61', '#1b443d'], IRON: Tones = ['#8ba096', '#4a5c54', '#25332d'], WOOD = '#79411d';
const dot = (ctx: Ctx, x: number, y: number, rx: number, ry: number, col: string | CanvasGradient, turn = 0) => { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2); ctx.fill(); };
function line(ctx: Ctx, pts: Pt[], col: string, w = 1) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); for (const p of pts) ctx.lineTo(...p); ctx.stroke(); }
/** A closed shape from an SVG path. */
function shape(ctx: Ctx, d: string, col: string | CanvasGradient, edge = '#13231f', w = 2.4) { const p = new Path2D(d); ctx.fillStyle = col; ctx.fill(p); if (w) { ctx.strokeStyle = edge; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.stroke(p); } }
function inside(ctx: Ctx, d: string, draw: () => void) { ctx.save(); ctx.clip(new Path2D(d)); draw(); ctx.restore(); }
function shade(ctx: Ctx, P: (u: number, v: number, z?: number) => Pt, w: number, h: number) { ctx.save(); ctx.shadowBlur = 8; ctx.shadowColor = 'rgba(2,12,8,.6)'; poly(ctx, [P(0, 0), P(w, 0), P(w, h), P(0, h)], 'rgba(2,14,9,.42)'); ctx.restore(); }

// ---------- at the railing ----------

/** Folding, canvas, bolted to the grating. `z`: how high he sits. */
export const STOOL = { w: 0.56, h: 0.56, tall: 34, pad: 8, z: 27 };
export function paintStool() {
  const s = standing(STOOL.w, STOOL.h, STOOL.tall, STOOL.pad), { ctx, P } = s, { w, h, z } = STOOL; shade(ctx, P, w, h);
  // Two crossed frames, a brass pin where they cross, a foot plate and a bolt at each corner.
  for (const v of [0.05, h - 0.05]) for (const [a, b] of [[0.04, w - 0.04], [w - 0.04, 0.04]]) { line(ctx, [P(a, v, 2), P(b, v, z - 3)], '#182420', 6); line(ctx, [P(a, v, 2.6), P(b, v, z - 2.4)], '#8fa59a', 3); }
  for (const v of [0.05, h - 0.05]) stud(ctx, P(w / 2, v, z / 2), 2.6);
  for (const u of [0.05, w - 0.05]) for (const v of [0.05, h - 0.05]) { dot(ctx, ...P(u, v, 1), 6, 4, '#25332d'); stud(ctx, P(u, v, 2), 1.7); }
  // Saddle canvas over the two rails, brass eyelets and an inset seam.
  casting(ctx, P, 0, 0, w, h, z - 5, z, ['#de7f3b','#a14b23','#643320']);
  const seam = (d: number) => [P(d,d,z),P(w-d,d,z),P(w-d,h-d,z),P(d,h-d,z),P(d,d,z)];
  const seat = ctx.createRadialGradient(...P(w/2,h/2,z),1,...P(w/2,h/2,z),28);
  seat.addColorStop(0,'#78320b80'); seat.addColorStop(1,'#ffe39960');
  ctx.beginPath(); for (const point of seam(0)) ctx.lineTo(...point); ctx.fillStyle=seat; ctx.fill();
  line(ctx,seam(.052),'#ffe3aa',1.2);
  for (const v of [.015,h-.015]) {
    line(ctx,[P(0,v,z),P(w,v,z)],WOOD,3.4);
    line(ctx,[P(0,v,z+1),P(w,v,z+1)],'#ffc574',1);
    for (const u of [.055,w-.055]) stud(ctx,P(u,v,z+1),1.6);
  }
  return s;
}

/** Dented, enamel, half full. */
export const BUCKET = { w: 0.32, h: 0.32, pad: 6, tall: 30 };
export function paintBucket() {
  const { w, h, pad, tall } = BUCKET, W = (w + h) * HW + pad * 2, H = (w + h) * HH + tall + pad * 2, { c, ctx } = fineCanvas(W, H), x = W / 2, foot = H - pad - 11, top = foot - tall + 6;
  dot(ctx, x, foot + 3, 16, 9, 'rgba(2,14,9,.45)');
  shape(ctx, `M${x - 17} ${top} L${x - 11.5} ${foot} Q${x} ${foot + 8} ${x + 11.5} ${foot} L${x + 17} ${top} Z`, finish(ctx, [x - 17, 0], [x + 17, 0], '#b9b39c', '#f7f2e0', '#e6dfc8', '#8f8a76'), '#26342f', 1.4);
  dot(ctx, x, top+1, 18, 10.8, '#1c3a33'); dot(ctx, x, top, 17.6, 10.2, '#fff4d6'); dot(ctx, x, top, 14.6, 7.6, '#1c3a34'); dot(ctx, x, top + 1.6, 12.6, 5.8, '#5fc8a4'); dot(ctx, x - 3, top + 0.6, 6, 1.6, 'rgba(240,255,248,.65)');
  ctx.beginPath(); ctx.ellipse(x,foot-10,12.7,7,0,.05,Math.PI-.05); ctx.strokeStyle='#a43624'; ctx.lineWidth=2.8; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(x,foot-1,11.5,6.6,0,0,Math.PI); ctx.strokeStyle='#4c615b'; ctx.lineWidth=2; ctx.stroke();
  // Dents, and where the enamel has gone.
  dot(ctx, x + 5, foot - 10, 4, 5, 'rgba(70,66,50,.28)'); dot(ctx, x - 7, foot - 6, 2.4, 1.8, '#5a4a38'); dot(ctx, x + 9, foot - 15, 1.6, 1.3, '#5a4a38');
  ctx.strokeStyle = '#25332d'; ctx.lineWidth = 2.8; ctx.beginPath(); ctx.ellipse(x, top + 1, 17.5, 15, 0, 0.12, Math.PI - 0.12); ctx.stroke();
  ctx.strokeStyle='#d1e7dc'; ctx.lineWidth=.95; ctx.stroke();
  for(const side of [-1,1]) stud(ctx,[x+side*16,top+2],1.9);
  return { c };
}

/** Expensive enough to run a hospital. `cradle`: the middle of the tray the catch drops into; `dial`, `lamp`, `screen`: what moves or lights up on it (all: tiles across, tiles deep, px up). */
export const MACHINE = { w: 0.8, h: 0.8, tall: 164, pad: 12, back: 0.3, cradle: { u: 0.4, v: 0.56, z: 60 }, dial: { u: 0.58, z: 101, r: 11.5 }, lamp: { u: 0.4, v: 0.15, z: 148, apart: 0.23 }, screen: { u: 0.22, z: 101 } };
export function paintMachine() {
  const { w, h, tall, pad, back, dial } = MACHINE, s = standing(w, h, tall, pad), { ctx, P } = s; shade(ctx, P, w, h);
  casting(ctx, P, 0, 0, w, h, 0, 8, IRON);
  casting(ctx, P, 0.03, 0.03, w - 0.03, h - 0.03, 8, 53, TEAL);
  casting(ctx,P,0,0,w,h,49,54,IRON);
  // The club's own notice, on its front.
  onFront(ctx, P, h - 0.03, () => {
    signPlate(ctx, 5, -51, 46, 42, [['COMPANY', 5.8], ['ANGLING CLUB', 6.8, C.red], ['EQUIPMENT PROVIDED.', 3.5], ['PLEASE RETURN THE', 3.5], ['LAKE IN GOOD ORDER.', 3.5]]);
  });
  // The cradle: a steel tray, deep enough for a boot.
  const { u, v } = MACHINE.cradle, at = (x: number, y: number, z: number) => P(u + x, v + y, z);
  poly(ctx, [at(-0.35, -0.2, 53), at(0.35, -0.2, 53), at(0.35, 0.2, 53), at(-0.35, 0.2, 53)], '#1c2b26');
  poly(ctx, [at(-0.3, -0.15, 54), at(0.3, -0.15, 54), at(0.3, 0.15, 54), at(-0.3, 0.15, 54)], '#7f958c');
  line(ctx, [at(-0.35, -0.2, 58), at(0.35, -0.2, 58), at(0.35, 0.2, 58), at(-0.35, 0.2, 58), at(-0.35, -0.2, 58)], '#d5e2d8', 2.6);
  for(const side of [-1,1]) {
    line(ctx,[at(side*.35,-.2,58),at(side*.35,.2,58)],'#ffda85',2.5);
    stud(ctx,at(side*.35,.2,58),1.8);
  }
  // The column behind it, with everything it has to say.
  casting(ctx, P, 0.03, 0.03, w - 0.03, back, 53, 128, ENAMEL); casting(ctx, P, 0, 0, w, back + 0.03, 126, 133, TEAL);
  // Vents set into the side facing the pool.
  for(const [near,far,bottom,count] of [[.11,.68,17,5],[.075,.245,74,7]]) {
    for(let i=0;i<count;i++) {
      const z=bottom+5*i;
      line(ctx,[P(w-.027,near,z-1),P(w-.027,far,z-1)],'#77a696',2.4);
      line(ctx,[P(w-.027,near,z),P(w-.027,far,z)],'#112a26',2);
    }
  }
  onFront(ctx, P, back, () => {
    const x = MACHINE.screen.u * 70;
    for (const u of [5,51]) for (const z of [68,121]) stud(ctx,[u,-z],1.25);
    ctx.fillStyle = '#1a2824'; ctx.fillRect(x - 12, -113, 24, 25); ctx.fillStyle = '#0d3a24'; ctx.fillRect(x - 9.4, -110.4, 18.8, 19.8);
    line(ctx, [[x - 8, -101], [x - 4, -101], [x - 2, -107], [x + 1, -95], [x + 3, -101], [x + 8, -101]], '#8dff9a', 1.3);
    for(let row=0;row<6;row++) line(ctx,[[x-9,-109+3*row],[x+9,-109+3*row]],'#9cffb42e',.8);
    line(ctx,[[8,-70],[27,-70]],'#433526',4);
    poly(ctx,[[10,-70],[25,-70],[23,-61],[8,-61]],'#fff0c8');
    line(ctx,[[12,-67],[21,-67]],'#8f7555',1);
    text(ctx, 'INSPECTION', 28, -120, 5.4, C.teal); for (let k = 0; k < 4; k++) dot(ctx, 7 + k * 7, -80, 2, 2, k === 1 ? C.red : '#c9a04a');
    dot(ctx, dial.u * 70, -dial.z, dial.r, dial.r, '#f7f0d8'); for (let k = 0; k <= 6; k++) { const a = Math.PI * (0.95 + (k / 6) * 1.1); dot(ctx, dial.u * 70 + Math.cos(a) * dial.r * 0.76, -dial.z + Math.sin(a) * dial.r * 0.76, 0.9, 0.9, C.teal); }
    bezel(ctx, dial.u * 70, -dial.z, dial.r);
  });
  // Three glass tubes on top, and the brass that feeds them.
  for (const k of [-1, 0, 1]) { const [x, y] = P(MACHINE.lamp.u + k * MACHINE.lamp.apart, MACHINE.lamp.v, 133); dot(ctx,x,y+1,7.3,5,'#142e29'); dot(ctx,x,y,7,4.4,'#d99d41');
    dot(ctx,x,y-1.7,5.6,3.4,'#65421f'); ctx.fillStyle = finish(ctx, [x - 6, 0], [x + 6, 0], '#7fb3a4aa', '#eafff6cc', '#6f9f92aa'); ctx.beginPath(); ctx.roundRect(x - 5.4, y - 23, 10.8, 23, [5.4, 5.4, 1, 1]); ctx.fill();
    line(ctx,[[x-3,y-6],[x-3,y-17]],'#f4fff6',1.2);
    line(ctx, [[x, y - 3], [x - 2, y - 9], [x + 2, y - 13], [x, y - 17]], '#c8643a', 1.3); }
  return s;
}

/** Red and cream. Its middle is where the water comes to. */
export const FLOAT = { w: 22, h: 34 };
export function paintFloat() {
  const { c, ctx } = fineCanvas(FLOAT.w, FLOAT.h), x = FLOAT.w / 2;
  line(ctx, [[x, 1.5], [x, 32]], '#2a1c12', 2.6); line(ctx, [[x, 1.5], [x, 9]], '#ffe08a', 1.4);
  const body = `M${x} 6 C${x + 9} 9 ${x + 9} 24 ${x} 28 C${x - 9} 24 ${x - 9} 9 ${x} 6 Z`;
  shape(ctx,body,finish(ctx,[4,0],[18,0],'#857f68','#fffbe2','#fff0be','#8e784c'),'#1a251d',2.4);
  inside(ctx,body,()=>{
    shape(ctx,'M1 4H21V15Q11 21 1 15Z',finish(ctx,[4,0],[18,0],'#aa2012','#ff6230','#db2c16','#821809'),'#3d2117',1.6);
    dot(ctx,8.5,12,1.35,2.5,'#ffefcb',.28);
  });
  return c;
}

/** The core's gauge, on the far railing: cool, steady and warm, a third of the dial each. `at`: the needle's foot, and how long it is. Only its needle moves. */
export const GAUGE = { w: 58, h: 74, clampY: 65, at: { x: 29, y: 28 }, r: 21, from: -Math.PI * 1.08, to: Math.PI * 0.08 };
export function paintGauge() {
  const { w, h, at, r, from, to } = GAUGE, { c, ctx } = fineCanvas(w, h), third = (to - from) / 3;
  const { x, y } = at;
  // Threaded stem with a locking nut, a turned brass rim and a recessed enamel face.
  // Split saddle over the upper rail. Its pitch follows the rail at the post.
  ctx.save();
  ctx.translate(x, GAUGE.clampY);
  dot(ctx, 0, 5, 4, 4, '#1b190dbb');
  ctx.transform(1, HH / HW / Math.sqrt(3), 0, 1, 0, 0);
  dot(ctx, 1, 1, 15, 3.5, '#35210cb0');
  shape(ctx, 'M-11 -5H10L12 -2V2L9 4H-9L-12 2V-2Z',
    finish(ctx,[0,-5],[0,6],'#fff0ac','#cf8e2d','#874916','#553219'), '#19251e', 1.6);
  line(ctx,[[-10,-3],[10,-3]],'#ffe5a1',1.2);
  for (const u of [-8,8]) stud(ctx,[u,0],1.9);
  ctx.restore();
  shape(ctx, 'M23 53H35V65L33 70H25L23 65Z',
    finish(ctx,[23,0],[35,0],'#604120','#ffe295','#b27b31','#503315'), '#172721', 1.6);
  line(ctx,[[24,65],[34,65]],'#65451d',1.4);
  shape(ctx, 'M20 53H38L36 60H22Z', finish(ctx,[20,53],[38,53],'#754817','#ffd581','#96591c'), '#13231f', 1.7);
  dot(ctx,x,y+2,27,27,'#13231f');
  dot(ctx,x,y,26,26,finish(ctx,[9,8],[47,49],'#fff4b4','#ad6621','#fed677','#72471f'));
  dot(ctx,x,y,23,23,'#21342d');
  dot(ctx,x,y,r,r,finish(ctx,[x,7],[x,49],'#cdb577','#fff8d6','#ebdaac'));
  const point = (a: number, radius: number): Pt => [x+Math.cos(a)*radius, y+Math.sin(a)*radius];
  for (const [k,col] of ['#4bb9d7','#84c54d','#ef6330'].entries()) {
    ctx.beginPath(); ctx.arc(x,y,15.6,from+third*k,from+third*(k+1));
    ctx.strokeStyle=col; ctx.lineWidth=8; ctx.lineCap='butt'; ctx.stroke();
  }
  for (let j=0;j<=12;j++) {
    const a=from+third*j/4, major=j%4===0;
    line(ctx,[point(a,major ? 10.8 : 16.5),point(a,19.4)],'#19332f',major ? 1.6 : .9);
  }
  for(const a of [-2.45,-.69,.68,2.46]) stud(ctx,point(a,24.5),1.25);
  shape(ctx,'M11 20Q17 8 33 9Q23 10 15 23Z','#ffffff60','#ffffff60',0);
  shape(ctx,'M8 40H50L53 43V54L50 57H8L5 54V43Z','#132d28','#16211c',2);
  line(ctx,[[8,41],[50,41]],'#f7d586',1.5);
  for(const u of [10,48]) stud(ctx,[u,48.5],1.7);
  text(ctx,'CORE',29,49,11.5,'#fff3cb');
  return c;
}
/** The tip reads the same three sectors as the face. The counterweight stays inside the glass. */
export function drawNeedle(g: Phaser.GameObjects.Graphics, x: number, y: number, heat: number) {
  const a = GAUGE.from + (GAUGE.to - GAUGE.from) * heat, r = GAUGE.r - 3;
  const u = Math.cos(a), v = Math.sin(a);
  g.clear().lineStyle(3, 0x19201a).lineBetween(x-u*5,y-v*5,x+u*r,y+v*r)
    .lineStyle(1.2,0xfff5cd).lineBetween(x,y,x+u*(r-2),y+v*(r-2))
    .fillStyle(0x142b27).fillCircle(x,y,4).fillStyle(0xe79a33).fillCircle(x,y,2.6)
    .fillStyle(0xffecaf).fillCircle(x-.7,y-.7,1);
}

/** The brass fork on the railing that the rod lies in. */
export function paintBracket() { const { c, ctx } = fineCanvas(16, 18); line(ctx, [[3, 2], [3, 8], [8, 11], [13, 8], [13, 2]], '#4a300c', 4.4); line(ctx, [[3, 2], [3, 8], [8, 11], [13, 8], [13, 2]], '#e4b65a', 2.4); line(ctx, [[8, 11], [8, 17]], '#c8923a', 3); return c; }

export type P2 = { x: number; y: number };
/** The rod, from its butt to its tip, bent by `bend` (0 to 1, down towards the water): wood, brass rings, a brass reel by the hand. */
export function drawRod(g: Phaser.GameObjects.Graphics, butt: P2, tip: P2, bend: number, turned: number) {
  const n = 14, mx = butt.x + (tip.x - butt.x) * 0.62, my = butt.y + (tip.y - butt.y) * (0.62 + 0.42 * bend) - 14 * bend;
  const at = (k: number): P2 => ({ x: (1 - k) ** 2 * butt.x + 2 * k * (1 - k) * mx + k * k * tip.x, y: (1 - k) ** 2 * butt.y + 2 * k * (1 - k) * my + k * k * tip.y });
  for (const [col, more] of [[0x23140a, 2.2], [0x9a5f2c, 0], [0xe0a462, -2.4]] as const) for (let k = 0; k < n; k++) {
    const a = at(k / n), b = at((k + 1) / n), w = 5.6 - 4 * (k / n) + more * (1 - 0.6 * (k / n));
    if (w > 0.3) g.lineStyle(w, col).lineBetween(a.x, a.y, b.x, b.y);
  }
  for (const k of [0.03, 0.2, 0.46, 0.7, 0.88, 1]) { const p = at(k); g.fillStyle(0x4a300c).fillCircle(p.x, p.y, 3.4 - 1.6 * k).fillStyle(0xf0c860).fillCircle(p.x, p.y - 0.4, 2.5 - 1.2 * k); }
  for (const k of [.05,.075,.1,.125,.15,.175]) {
    const p=at(k), q=at(k+.012);
    g.lineStyle(5.6,0x71381b).lineBetween(p.x,p.y,q.x,q.y);
  }
  const r = at(0.14), y = r.y + 7;
  g.fillStyle(0x3a260e).fillCircle(r.x, y, 7).fillStyle(0xd8a23c).fillCircle(r.x, y, 5.8).fillStyle(0x7a5420).fillCircle(r.x, y, 2.6);
  g.fillStyle(0x193f38).fillCircle(r.x,y,4.3);
  for(let i=0;i<5;i++){
    const a=turned+i*Math.PI*.4;
    g.fillStyle(0xffdf88).fillCircle(r.x+3*Math.cos(a),y+3*Math.sin(a),.85);
  }
  g.lineStyle(2, 0x3a260e).lineBetween(r.x, y, r.x + Math.cos(turned) * 9, y + Math.sin(turned) * 9).fillStyle(0xf6eed6).fillCircle(r.x + Math.cos(turned) * 9, y + Math.sin(turned) * 9, 2.3);
  return at(0.12);
}
/** The line, from the tip to the float: hanging by `sag` px, or straight. */
export function drawLine(g: Phaser.GameObjects.Graphics, a: P2, b: P2, sag: number) {
  const n = 12; let was = a; g.lineStyle(1.5, 0xf4fff0, 0.85);
  for (let k = 1; k <= n; k++) { const t = k / n, p = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t + sag * 4 * t * (1 - t) }; g.lineBetween(was.x, was.y, p.x, p.y); was = p; }
}

// ---------- the catches ----------

/** Every catch is drawn on a card this big, looking left. The hook goes in at `mouth`. */
export const PLATE = { w: 220, h: 140 };
// Hook coordinates are in the same local space as the ink, before fitting the plate.
// The original five and the matching boot share this palette. The other fourteen live in specimens.ts.
const portraits: Partial<Record<Kind, [
  x: number,
  y: number,
  scale: number,
  hookX: number,
  hookY: number
]>> = {
  perch: [104, 76, 1.63, -53, 8],
  wellington: [118, 75, 1.38, 1, -32],
  rightBoot: [102, 75, 1.38, -1, -32],
  lampfish: [110, 79, 1.53, -53, 8],
  committee: [112, 70, 1.43, -60, 5],
  director: [114, 72, 1.49, -16, 19],
};
// Reading a hook point is the first time its plate needs to be consulted.
function hook(kind: Kind): P2 {
  const [x,y,k,u,v] = portraits[kind] ?? SPECIMENS[kind]!.at;
  return { x: x+k*u, y: y+k*v };
}
export const MOUTH: Record<Kind,P2> = {
  get perch() { return hook('perch'); },
  get butterfin() { return hook('butterfin'); },
  get sardine() { return hook('sardine'); },
  get bream() { return hook('bream'); },
  get carp() { return hook('carp'); },
  get sprat() { return hook('sprat'); },
  get wellington() { return hook('wellington'); },
  get lampfish() { return hook('lampfish'); },
  get haddock() { return hook('haddock'); },
  get trout() { return hook('trout'); },
  get eel() { return hook('eel'); },
  get strainer() { return hook('strainer'); },
  get committee() { return hook('committee'); },
  get sole() { return hook('sole'); },
  get submarine() { return hook('submarine'); },
  get koi() { return hook('koi'); },
  get mackerel() { return hook('mackerel'); },
  get rightBoot() { return hook('rightBoot'); },
  get constellation() { return hook('constellation'); },
  get director() { return hook('director'); },
};
/** `sharp`: a canvas of its own, that many times as large, and not one of the game's. */
export function paintCatch(kind: Kind, sharp?: number) {
  const { c, ctx } = sharp ? canvas(PLATE.w * sharp, PLATE.h * sharp) : fineCanvas(PLATE.w, PLATE.h); if (sharp) ctx.scale(sharp, sharp);
  const plate = SPECIMENS[kind], [x, y, k] = portraits[kind] ?? plate!.at;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.lineCap = ctx.lineJoin = 'round';
  if (portraits[kind]) specimen(ctx, kind); else drawSpecimen(ctx, plate!);
  ctx.restore();
  return c;
}
type Paint = string | CanvasGradient;
function specimen(g: Ctx, kind: Kind) {
  const ink = '#142e29', cream = '#fff3ce', amber = '#ffbd47', black = '#111d1e';
  function at(x: number, y: number, s: number, fn: () => void, r = 0) { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); fn(); g.restore(); }
  function grad(x: number, y: number, u: number, v: number, ...colors: string[]) { const t = g.createLinearGradient(x, y, u, v); colors.forEach((c, i) => t.addColorStop(i / (colors.length - 1), c)); return t; }
  function paint(p: Path2D, c: Paint | null, b?: string, w = 2) {
    if (c) { g.fillStyle = c; g.fill(p); }
    if (b) { g.strokeStyle = b; g.lineWidth = w; g.stroke(p); }
  }
  function oval(x: number, y: number, a: number, b: number, c: Paint, d?: string, w = 2, r = 0) { const p = new Path2D; p.ellipse(x, y, a, b, r, 0, 7); paint(p, c, d, w); }
  function path(d: string, c: Paint | null, b?: string, w = 2) { paint(new Path2D(d), c, b, w); }
  function stroke(d: string, c: string, w: number) { path(d, null, c, w); }
  function label(t: string, x: number, y: number, f: string, c: string) { g.font = f; g.fillStyle = c; g.textAlign = 'center'; g.fillText(t, x, y); }
  function eye(x: number, y: number, r = 8) { oval(x, y, r, r, cream, ink, 2); oval(x - r * .24, y, r * .58, r * .63, black); oval(x - r * .41, y - r * .3, r * .17, r * .17, 'white'); }
  function fin(x: number, y: number, s: number, c: string, r = 0) { at(x, y, s, () => { path('M0 0 Q6 -15 32 -23 Q23 -6 28 1 L34 21 Q11 19 0 0', grad(4, -20, 20, 19, cream, c, '#833d29'), ink, 3); stroke('M5 0L24 -14 M6 1L25 3 M6 2L25 13', '#57382c88', 1.5); }, r); }
  if (kind === 'wellington' || kind === 'rightBoot') {
    const right = kind === 'rightBoot'; if (right) g.scale(-1, 1); // (the other of the pair)
    path('M-10 -42L39 -35L29 24L31 38H-47Q-66 12 -23 7Z', grad(-23, 0, 38, 12, '#8a4219', '#ffc544', '#dc8124', '#6d3418'), ink, 3);
    path('M-47 27Q-23 34 7 28L31 27V40H12L8 35Q-11 44 -46 38Z', '#3a3e36', ink, 3);
    for (let j = -41; j < 29; j += 9)
      stroke('M' + j + ' 36v4', ink, 4);
    oval(14, -38, 27, 10, '#b36827', ink, 3, .14);
    oval(14, -39, 22, 6, black, amber, 2, .14);
    stroke('M-10 -25L35 -19 M-12 -19L34 -13', '#7d391c', 3);
    stroke('M-41 17Q-38 13 -25 13 M-9 3L-5 -11', '#ffdf81', 4);
    path('M6 -7l17 3 -3 18 -17 -3Z', '#65502b', ink);
    if (right) { g.translate(26, 0); g.scale(-1, 1); }
    label(right ? 'R' : 'L', 13, 8, 'bold 14px Georgia', cream);
    return;
  }
  if (kind === 'committee') {
    fin(27, 2, .92, '#e17342');
    oval(5, 0, 37, 21, grad(0, -20, 0, 20, '#b74730', '#fd9566', '#ffe5ab'), ink, 3);
    for (const [x, y, r] of [[-18, -29, .16], [-18, 28, -.18], [-38, 0, 0]])
      at(x, y, 1, () => {
        path('M27 1Q13 -15 -6 -14C-30 -14 -30 15 -7 15Q15 16 27 1', grad(0, -14, 0, 14, '#f59950', '#ea6041', '#ffdb98'), ink, 3);
        eye(-8, -3, 7);
        stroke('M-22 5l10 1', ink, 2.5);
        stroke('M5 -6q5 7 0 13', '#a33627', 2);
      }, r);
    return;
  }
  if (kind === 'director') {
    fin(26, 1, .8, amber);
    path('M-21 -29Q1 -56 20 -36L15 -26', amber, ink, 3);
    oval(-3, 0, 40, 38, grad(0, -37, 0, 38, '#fff2a2', '#eea137', '#bf591b', '#ffe8a7'), ink, 3);
    oval(-9, 13, 26, 20, '#ffe3a7');
    eye(-27, -8);
    eye(-3, -10);
    stroke('M-35 -19q6 -4 12 0 M-10 -19q8 -6 15 -1', ink, 4);
    path('M-15 5C-28 -8 -41 20 -57 5Q-53 31 -16 15Q14 32 28 1C9 18 -2 -8 -15 5Z', '#392820', black, 3);
    stroke('M-20 19q4 2 8 0', ink, 2);
    stroke('M-20 7Q-31 13 -41 13 M-10 7Q0 14 10 12', '#906448', 2);
    return;
  }
  const lamp = kind === 'lampfish';
  fin(29, 3, 1, lamp ? '#5bbbba' : '#ee6129');
  if (!lamp)
    path('M-34 -14L-19 -37L-14 -27L-4 -40L1 -26L13 -35L24 -12Z', grad(0, -39, 0, -16, '#fdde63', '#63912e'), ink, 3);
  else {
    stroke('M-10 -15Q-21 -59 -51 -29', ink, 5);
    stroke('M-10 -15Q-21 -59 -51 -29', '#99e6ca', 2);
    g.save();
    g.shadowColor = '#ffcf29';
    g.shadowBlur = 10;
    oval(-51, -23, 12, 12, '#fffc8c', '#a1651b', 2);
    g.restore();
    path('M-63 -28L-56 -39H-46L-39 -28Z', '#b4622a', ink, 2);
  }
  path('M-55 4C-48 -31 -6 -30 34 -4L38 9C3 37 -44 40 -55 4Z', lamp ? grad(0, -23, 0, 30, '#638fad', '#293f60', '#1e5465', '#acf0c6') : grad(0, -23, 0, 30, '#437f3e', '#bee944', '#ffe678', '#fffcd3'), ink, 3);
  if (!lamp)
    for (let x of [-17, -3, 11, 24])
      path('M' + x + ' ' + (-22 + (x + 17) * .34) + 'l7 2 -3 23Z', '#305636');
  else
    for (let j = 0; j < 5; j++)
      oval(j * 10 - 12, 14 - j * 1.8, 2.6, 2.6, '#ffff82');
  eye(-36, 0, lamp ? 11 : 8);
  stroke('M-53 8q8 4 14 1 M-24 3Q-19 10 -26 18', ink, 2);
  fin(-16, 9, .55, lamp ? '#519bbc' : '#ed6929', .46);
}

/** Drops off a wet line. */
export function paintDrip() { const { c, ctx } = fineCanvas(6, 8); shape(ctx, 'M3 0 C5 4 6 5 5 6.6 C4 8.2 2 8.2 1 6.6 C0 5 1 4 3 0 Z', '#d8fff0', '#d8fff0', 0); return c; }

/** How bright the machine's tubes are while it thinks (`t`: seconds): a flicker, the same every time. */
export const thinking = (t: number) => { const n = Math.sin(Math.floor(t * 11) * 12.9898) * 43758.5453; return 0.35 + 0.65 * (n - Math.floor(n)); };
