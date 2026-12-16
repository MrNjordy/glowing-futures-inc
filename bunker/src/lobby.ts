import Phaser from 'phaser';
import logoUrl from '../../website/assets/logo.webp';
import { C, decal, text } from './decor';
import { HH, HW, iso } from './iso';
import type { BunkerScene } from './BunkerScene';

// The Lobby (?room=lobby): the main hall, empty for now but for its big door to the
// surface. Everything here is drawn in code at load: the walls (taller than the
// Dormitory's), the wear on them and on the floor, the door, its frame and the tunnel
// behind it. Only the floor slabs are the pack's (or their placeholder), recoloured like
// the Dormitory's. The door's badge is the company logo from the website.

const FT = 70;                 // flat px per tile, as for the wall decals
const K = HH / HW;             // iso slope
const SX = HW / FT;            // flat px -> screen px along a wall
const WALL_H = 300;

/** The door: a giant crimped bottle cap in the back-right wall (gy = 0). */
const DOOR = {
  x: 5,          // centre, in tiles along the wall
  r: 100,        // radius to the tips of the teeth, flat px (about twice his height across)
  teeth: 21,
  travel: 3.35,  // how far it rolls aside, in tiles
  thick: 0.3,    // how far it stands out of the wall, in tiles
  time: 2.6,     // seconds to roll open or shut
};
const DOOR_CY = DOOR.r + 3;        // its centre's height above the floor (it stands on its track)
const HOLE = DOOR.r * 0.88;        // the opening it covers
const TUNNEL = 1.6;                // tiles from the opening to the surface hatch

// A fixed seed: the wear lands in the same places every visit.
function rng(seed: number) { let s = seed; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w); c.height = Math.ceil(h);
  return { c, ctx: c.getContext('2d')! };
}
function put(scene: Phaser.Scene, key: string, c: HTMLCanvasElement) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  scene.textures.addCanvas(key, c);
}

/** A point on the back-right wall: `gx` along it, `up` px above the floor. */
const neWall = (gx: number, up: number) => { const p = iso(gx, 0); return { x: p.x, y: p.y - up }; };
/** A point on the back-left wall. */
const nwWall = (gy: number, up: number) => { const p = iso(0, gy); return { x: p.x, y: p.y - up }; };

// ---------- walls ----------

const TEAL_LOWER = '#3f7d70', TRIM = '#2a4d45', RUST = '#8a4a1e', RUST_DARK = '#5a2e12';

/** Teal wainscot, gold stripe, cream upper wall, then the age: rust, scuffs, chips, dirt. */
function paintWall(ctx: CanvasRenderingContext2D, w: number, h: number, rand: () => number) {
  const floor = h, wains = 124;
  ctx.fillStyle = C.wallCream; ctx.fillRect(0, 0, w, h);
  // Paint grain and a little soot under the ceiling.
  for (let n = 0; n < w * 3; n++) {
    ctx.fillStyle = rand() < 0.5 ? 'rgba(90,70,40,0.05)' : 'rgba(255,255,240,0.05)';
    ctx.fillRect(rand() * w, rand() * h, 1 + rand() * 2, 1 + rand() * 2);
  }
  const soot = ctx.createLinearGradient(0, 0, 0, 70);
  soot.addColorStop(0, 'rgba(60,45,25,0.22)'); soot.addColorStop(1, 'rgba(60,45,25,0)');
  ctx.fillStyle = soot; ctx.fillRect(0, 0, w, 70);
  // Upper wall: big painted panels.
  ctx.fillStyle = 'rgba(80,65,40,0.14)';
  for (let x = FT * 2; x < w; x += FT * 2) ctx.fillRect(x, 16, 1.5, floor - wains - 30);
  // Cornice.
  ctx.fillStyle = TRIM; ctx.fillRect(0, 0, w, 12);
  ctx.fillStyle = C.gold; ctx.fillRect(0, 12, w, 3);
  // Wainscot, stripe, trims.
  ctx.fillStyle = TEAL_LOWER; ctx.fillRect(0, floor - wains, w, wains);
  ctx.fillStyle = TRIM; ctx.fillRect(0, floor - wains - 20, w, 6);
  ctx.fillStyle = C.gold; ctx.fillRect(0, floor - wains - 14, w, 14);
  ctx.fillStyle = 'rgba(255,240,200,0.35)'; ctx.fillRect(0, floor - wains - 14, w, 2);
  ctx.fillStyle = TRIM; ctx.fillRect(0, floor - 10, w, 10);
  // Wainscot panels: seams and bolts, each bolt with a little rust round it.
  for (let x = FT; x < w; x += FT) {
    ctx.fillStyle = 'rgba(10,30,25,0.45)'; ctx.fillRect(x - 1, floor - wains, 2, wains - 10);
    ctx.fillStyle = 'rgba(160,210,195,0.25)'; ctx.fillRect(x + 1, floor - wains, 1, wains - 10);
    for (const y of [floor - wains + 10, floor - 22]) bolt(ctx, x, y, 2.6, rand);
  }
  // Scuffs from trolleys and boots, chips showing the grey metal under the paint.
  for (let n = 0; n < w / 22; n++) {
    const x = rand() * w, y = floor - 18 - rand() * 70, len = 8 + rand() * 30;
    ctx.strokeStyle = `rgba(200,225,215,${0.12 + rand() * 0.15})`; ctx.lineWidth = 1 + rand() * 1.5;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y + (rand() - 0.5) * 4); ctx.stroke();
  }
  for (let n = 0; n < w / 45; n++) chip(ctx, rand() * w, floor - 14 - rand() * (wains - 20), 2 + rand() * 5, rand);
  for (let n = 0; n < w / 90; n++) chip(ctx, rand() * w, 30 + rand() * (floor - wains - 60), 1.5 + rand() * 3, rand, true);
  // Rust creeping up from the floor, with a few runs.
  for (let x = 0; x < w; x += 2) {
    const hgt = 6 + Math.abs(Math.sin(x * 0.031) * 14 + Math.sin(x * 0.11) * 6) + rand() * 4;
    const g = ctx.createLinearGradient(0, floor, 0, floor - hgt);
    g.addColorStop(0, 'rgba(110,52,18,0.75)'); g.addColorStop(1, 'rgba(140,70,25,0)');
    ctx.fillStyle = g; ctx.fillRect(x, floor - hgt, 2, hgt);
  }
  for (let n = 0; n < w / 60; n++) streak(ctx, rand() * w, floor - 10, -(10 + rand() * 30), rand);
}

function bolt(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rand: () => number) {
  const halo = ctx.createRadialGradient(x, y + 1, 0, x, y + 1, r * 3.2);
  halo.addColorStop(0, 'rgba(120,55,20,0.55)'); halo.addColorStop(1, 'rgba(120,55,20,0)');
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(x, y + 1, r * 3.2, 0, Math.PI * 2); ctx.fill();
  if (rand() < 0.5) streak(ctx, x, y + r, 6 + rand() * 12, rand);
  ctx.fillStyle = '#56605a'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#9aa29c'; ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.45, 0, Math.PI * 2); ctx.fill();
}
/** A rust run down (len > 0) or up (len < 0) the wall. */
function streak(ctx: CanvasRenderingContext2D, x: number, y: number, len: number, rand: () => number) {
  const g = ctx.createLinearGradient(0, y, 0, y + len);
  g.addColorStop(0, 'rgba(120,55,20,0.5)'); g.addColorStop(1, 'rgba(120,55,20,0)');
  ctx.fillStyle = g; ctx.fillRect(x - 1, Math.min(y, y + len), 1.5 + rand() * 1.5, Math.abs(len));
}
function chip(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rand: () => number, light = false) {
  ctx.fillStyle = light ? 'rgba(150,140,120,0.5)' : '#7c8580';
  ctx.beginPath();
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2, rr = r * (0.6 + rand() * 0.6); ctx.lineTo(x + Math.cos(a) * rr * 1.4, y + Math.sin(a) * rr); }
  ctx.fill();
  if (!light) { ctx.fillStyle = 'rgba(120,55,20,0.6)'; ctx.fillRect(x - r * 0.4, y, r * 0.8, r * 0.5); }
}

/** A cylinder along the wall from x0 to x1, centred at height y (flat px). */
function pipe(ctx: CanvasRenderingContext2D, x0: number, x1: number, y: number, d: number, col: [string, string, string]) {
  const g = ctx.createLinearGradient(0, y - d / 2, 0, y + d / 2);
  g.addColorStop(0, col[0]); g.addColorStop(0.35, col[1]); g.addColorStop(1, col[2]);
  ctx.fillStyle = 'rgba(40,30,20,0.25)'; ctx.fillRect(x0, y + d / 2, x1 - x0, 3); // its shadow on the wall
  ctx.fillStyle = g; ctx.fillRect(x0, y - d / 2, x1 - x0, d);
}
/** The same, running up and down. */
function vpipe(ctx: CanvasRenderingContext2D, x: number, y0: number, y1: number, d: number, col: [string, string, string]) {
  const g = ctx.createLinearGradient(x - d / 2, 0, x + d / 2, 0);
  g.addColorStop(0, col[2]); g.addColorStop(0.4, col[1]); g.addColorStop(1, col[0]);
  ctx.fillStyle = 'rgba(40,30,20,0.25)'; ctx.fillRect(x + d / 2, y0, 3, y1 - y0);
  ctx.fillStyle = g; ctx.fillRect(x - d / 2, y0, d, y1 - y0);
}

/** Pipes along the back-left wall, patched where they've given trouble over the years. */
function paintPipes(ctx: CanvasRenderingContext2D, w: number, h: number, rand: () => number) {
  const steel: [string, string, string] = ['#7d8f88', '#b9c6c0', '#4c5a55'];
  const copper: [string, string, string] = ['#8a5a32', '#d89a62', '#5a3418'];
  const ys = [h - 176, h - 156];
  pipe(ctx, 0, w, ys[0], 14, steel);
  pipe(ctx, 0, w, ys[1], 10, copper);
  // Brackets.
  for (let x = 40; x < w; x += FT * 1.5) {
    ctx.fillStyle = '#3c4642'; ctx.fillRect(x - 3, ys[0] - 10, 6, 34);
    ctx.fillStyle = '#6c7672'; ctx.fillRect(x - 3, ys[0] - 10, 6, 2);
    bolt(ctx, x, ys[0] + 20, 1.8, rand);
  }
  // A sleeve patch with clamps (and the rust it never quite stopped).
  const patch = (x: number, y: number, d: number, len: number, col: string) => {
    ctx.fillStyle = col; ctx.fillRect(x, y - d / 2 - 2, len, d + 4);
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(x, y - d / 2 - 1, len, 2);
    for (const cx of [x + 2, x + len - 5]) { ctx.fillStyle = '#2e3431'; ctx.fillRect(cx, y - d / 2 - 4, 3, d + 8); }
    streak(ctx, x + len * 0.4, y + d / 2 + 2, 16 + rand() * 18, rand);
    streak(ctx, x + len * 0.7, y + d / 2 + 2, 10 + rand() * 12, rand);
  };
  patch(w * 0.18, ys[0], 14, 34, '#a8a08a');
  patch(w * 0.63, ys[0], 14, 26, '#8f9a7a');
  // A taped repair on the copper line: cream tape, wound round and round.
  const tx = w * 0.42;
  ctx.fillStyle = '#e6dcb8'; ctx.fillRect(tx, ys[1] - 7, 30, 14);
  ctx.strokeStyle = 'rgba(120,100,60,0.5)'; ctx.lineWidth = 1;
  for (let x = tx + 3; x < tx + 30; x += 4) { ctx.beginPath(); ctx.moveTo(x, ys[1] - 7); ctx.lineTo(x - 3, ys[1] + 7); ctx.stroke(); }
  streak(ctx, tx + 14, ys[1] + 7, 22, rand);
  // A valve wheel and a down pipe into the floor near the front.
  const vx = w * 0.86;
  vpipe(ctx, vx, ys[0], h - 6, 12, steel);
  ctx.strokeStyle = C.red; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(vx, h - 70, 11, 0, Math.PI * 2); ctx.stroke();
  for (let a = 0; a < 4; a++) { ctx.beginPath(); ctx.moveTo(vx, h - 70); ctx.lineTo(vx + Math.cos(a * Math.PI / 2 + 0.4) * 11, h - 70 + Math.sin(a * Math.PI / 2 + 0.4) * 11); ctx.stroke(); }
  ctx.fillStyle = '#3a2a1a'; ctx.beginPath(); ctx.arc(vx, h - 70, 3, 0, Math.PI * 2); ctx.fill();
}

/** A warm wall light: a brass back plate and a frosted shade, drawn on the wall. */
function sconce(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = '#6a4a22'; ctx.beginPath(); ctx.ellipse(x, y + 6, 9, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = C.gold; ctx.beginPath(); ctx.ellipse(x, y + 5, 7, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3d6'; ctx.beginPath(); ctx.moveTo(x - 14, y + 2); ctx.lineTo(x + 14, y + 2); ctx.lineTo(x + 9, y - 14); ctx.lineTo(x - 9, y - 14); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(240,168,58,0.5)'; ctx.fillRect(x - 14, y, 28, 2);
}

/** The door's frame: a heavy teal ring with rust, rivets and hazard-striped feet. */
function paintFrame(ctx: CanvasRenderingContext2D, cx: number, cy: number, rand: () => number, floor: number) {
  const R1 = DOOR.r + 32;
  // Side pillars down to the floor.
  for (const s of [-1, 1]) {
    const x = cx + s * (R1 - 18);
    ctx.fillStyle = '#244a43'; ctx.fillRect(x - 18, cy, 36, floor - cy);
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(x - 18, cy, 3, floor - cy);
    for (let y = floor - 40; y > floor - 64; y -= 8) { ctx.fillStyle = y % 16 ? C.gold : '#1d1a14'; ctx.fillRect(x - 18, y, 36, 8); } // hazard bands
  }
  // The ring.
  const ring = ctx.createRadialGradient(cx - 20, cy - 30, HOLE, cx, cy, R1);
  ring.addColorStop(0, '#5fa392'); ring.addColorStop(0.5, '#2f6c61'); ring.addColorStop(1, '#1d4a42');
  ctx.fillStyle = ring; ctx.beginPath(); ctx.arc(cx, cy, R1, 0, Math.PI * 2); ctx.moveTo(cx + HOLE, cy); ctx.arc(cx, cy, HOLE, 0, Math.PI * 2); ctx.fill('evenodd');
  ctx.strokeStyle = '#0f2622'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, R1 - 1, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#13110e'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(cx, cy, DOOR.r + 4, 0, Math.PI * 2); ctx.stroke(); // the seat it closes into
  // Rust: blooms round the lower half and runs down from rivets.
  for (let n = 0; n < 26; n++) {
    const a = Math.PI * (0.05 + rand() * 0.9), rr = HOLE + 8 + rand() * (R1 - HOLE - 12);
    const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr, s = 4 + rand() * 9;
    const g = ctx.createRadialGradient(x, y, 0, x, y, s);
    g.addColorStop(0, 'rgba(140,62,20,0.7)'); g.addColorStop(1, 'rgba(140,62,20,0)');
    ctx.fillStyle = g; ctx.fillRect(x - s, y - s, s * 2, s * 2);
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + 0.1, rr = R1 - 12;
    bolt(ctx, cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 3.2, rand);
  }
  // Warning beacon housings at the ring's top corners.
  for (const s of [-1, 1]) {
    const x = cx + s * (R1 - 4), y = cy - R1 + 26;
    ctx.fillStyle = '#1d1a14'; ctx.fillRect(x - 9, y, 18, 8);
    ctx.fillStyle = '#c86a1a'; ctx.beginPath(); ctx.arc(x, y, 8, Math.PI, 0); ctx.fill();
    ctx.fillStyle = 'rgba(255,220,150,0.7)'; ctx.beginPath(); ctx.arc(x - 3, y - 3, 2.5, 0, Math.PI * 2); ctx.fill();
  }
  // The plaque over it.
  const py = cy - R1 - 36;
  ctx.fillStyle = '#2a1e12'; ctx.fillRect(cx - 92, py, 184, 30);
  ctx.fillStyle = C.teal; ctx.fillRect(cx - 89, py + 3, 178, 24);
  ctx.strokeStyle = C.gold; ctx.lineWidth = 1.5; ctx.strokeRect(cx - 86, py + 6, 172, 18);
  text(ctx, 'SURFACE ACCESS', cx, py + 12.5, 10, C.gold);
  text(ctx, 'THE FUTURE IS BRIGHT · WEAR A HAT', cx, py + 21, 5.5, C.cream);
  for (const s of [-1, 1]) bolt(ctx, cx + s * 84, py + 15, 2, rand);
}

// ---------- floor wear ----------

function paintFloor(scene: Phaser.Scene, W: number, H: number) {
  const rand = rng(99);
  const { c, ctx } = canvas((W + H) * HW, (W + H) * HH);
  const P = (gx: number, gy: number) => { const p = iso(gx, gy); return [p.x + H * HW, p.y] as const; };
  const tile = (i: number, j: number) => { ctx.beginPath(); for (const [u, v] of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]) ctx.lineTo(...P(u, v)); ctx.closePath(); };
  const cream = (i: number, j: number) => (i + j) % 2 === 0;

  // Mismatched tiles: replacements from another batch over the years, and one concrete patch.
  const creams = ['#e8d49a', '#e3c9a6', '#d9cfa0'], teals = ['#5d8a6c', '#3f7a74', '#4a8a86'];
  const swaps = [[2, 9], [9, 3], [11, 8], [4, 6], [7, 10], [12, 4], [1, 4], [10, 11], [13, 6]];
  for (const [n, [i, j]] of swaps.entries()) {
    const col = cream(i, j) ? creams[n % 3] : teals[n % 3];
    tile(i, j); ctx.fillStyle = col; ctx.globalAlpha = 0.8; ctx.fill(); ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(60,50,35,0.6)'; ctx.lineWidth = 1.2; ctx.stroke();
  }
  tile(12, 9); ctx.fillStyle = '#9b968a'; ctx.globalAlpha = 0.9; ctx.fill(); ctx.globalAlpha = 1;
  for (let n = 0; n < 60; n++) { const [x, y] = P(12 + rand(), 9 + rand()); ctx.fillStyle = `rgba(60,55,45,${rand() * 0.4})`; ctx.fillRect(x, y, 1.5, 1.5); }

  // Cracks.
  const crack = (i: number, j: number) => {
    const [x, y] = P(i + 0.2 + rand() * 0.6, j + 0.2 + rand() * 0.6);
    const a0 = rand() * Math.PI * 2;
    for (const dir of [0, Math.PI]) {
      let px = x, py = y, a = a0 + dir;
      for (let k = 0; k < 5; k++) {
        a += (rand() - 0.5) * 1.2;
        const nx = px + Math.cos(a) * (5 + rand() * 8), ny = py + Math.sin(a) * (4 + rand() * 6) * 0.8;
        ctx.strokeStyle = 'rgba(255,245,220,0.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(px + 0.8, py + 0.8); ctx.lineTo(nx + 0.8, ny + 0.8); ctx.stroke();
        ctx.strokeStyle = 'rgba(40,30,20,0.85)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(nx, ny); ctx.stroke();
        px = nx; py = ny;
      }
    }
  };
  for (const [i, j] of [[3, 2], [8, 5], [6, 9], [11, 2], [2, 6], [9, 8], [5, 4]]) crack(i, j);

  // The path worn in from the door: dull and a little grubby down the middle, polished
  // along it where boots slide, with scuffs either side.
  const route = [[DOOR.x, 0.5], [DOOR.x + 0.6, 2.4], [6.6, 4.8], [7.4, 7.6], [7.8, 11.8]] as const;
  const stroke = (width: number, col: string, blur: number) => {
    ctx.save(); ctx.filter = `blur(${blur}px)`; ctx.strokeStyle = col; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); for (const [gx, gy] of route) ctx.lineTo(...P(gx, gy)); ctx.stroke(); ctx.restore();
  };
  stroke(100, 'rgba(95,72,40,0.2)', 14);
  stroke(52, 'rgba(80,60,30,0.2)', 8);
  stroke(22, 'rgba(255,245,225,0.12)', 5);
  for (let n = 0; n < 160; n++) {
    const t = rand() * (route.length - 1), k = Math.floor(t), f = t - k;
    const gx = route[k][0] + (route[k + 1][0] - route[k][0]) * f + (rand() - 0.5) * 1.1;
    const gy = route[k][1] + (route[k + 1][1] - route[k][1]) * f + (rand() - 0.5) * 1.1;
    const [x, y] = P(gx, gy);
    ctx.strokeStyle = `rgba(50,35,20,${0.08 + rand() * 0.14})`; ctx.lineWidth = 1 + rand() * 1.5;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rand() - 0.5) * 12, y + (rand() - 0.5) * 5); ctx.stroke();
  }

  // Rust stains along the wall bases, and dirt in the corner.
  const base = (a: [number, number], b: [number, number], out: [number, number]) => {
    for (let t = 0; t < 1; t += 0.004) {
      const gx = a[0] + (b[0] - a[0]) * t, gy = a[1] + (b[1] - a[1]) * t, d = 0.08 + Math.abs(Math.sin(t * 37) * 0.18) + rand() * 0.06;
      const [x0, y0] = P(gx, gy), [x1, y1] = P(gx + out[0] * d, gy + out[1] * d);
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, 'rgba(120,55,20,0.45)'); g.addColorStop(1, 'rgba(120,55,20,0)');
      ctx.strokeStyle = g; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    }
  };
  base([0, 0], [W, 0], [0, 1]);
  base([0, 0], [0, H], [1, 0]);
  const [cx0, cy0] = P(0, 0), corner = ctx.createRadialGradient(cx0, cy0, 0, cx0, cy0, 90);
  corner.addColorStop(0, 'rgba(50,38,22,0.35)'); corner.addColorStop(1, 'rgba(50,38,22,0)');
  ctx.fillStyle = corner; ctx.fillRect(cx0 - 90, cy0, 180, 90);

  // The door's track: two grooves in a hazard-striped steel plate, from where it stands
  // shut to where it rolls aside.
  const x0 = DOOR.x - 1.7, x1 = DOOR.x + DOOR.travel + 1.6;
  ctx.beginPath(); for (const [gx, gy] of [[x0, 0], [x1, 0], [x1, 0.62], [x0, 0.62]]) ctx.lineTo(...P(gx, gy)); ctx.closePath();
  ctx.fillStyle = '#5b625e'; ctx.fill();
  ctx.save(); ctx.clip();
  for (let gx = x0 - 1; gx < x1 + 1; gx += 0.18) {
    ctx.beginPath(); for (const [u, v] of [[gx, 0.44], [gx + 0.09, 0.44], [gx + 0.17, 0.62], [gx + 0.08, 0.62]]) ctx.lineTo(...P(u, v)); ctx.closePath();
    ctx.fillStyle = Math.round(gx / 0.18) % 2 ? C.gold : '#1d1a14'; ctx.fill();
  }
  ctx.restore();
  for (const gy of [0.12, 0.3]) {
    ctx.strokeStyle = '#181a19'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(...P(x0 + 0.1, gy)); ctx.lineTo(...P(x1 - 0.1, gy)); ctx.stroke();
    ctx.strokeStyle = 'rgba(220,230,225,0.45)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(...P(x0 + 0.1, gy + 0.03)); ctx.lineTo(...P(x1 - 0.1, gy + 0.03)); ctx.stroke();
  }
  for (let gx = x0 + 0.2; gx < x1; gx += 0.6) for (const gy of [0.04, 0.38]) {
    const [x, y] = P(gx, gy); ctx.fillStyle = '#2c302e'; ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(130,60,20,0.35)'; ctx.beginPath(); ctx.arc(x, y + 1, 4, 0, Math.PI * 2); ctx.fill();
  }
  // Scattered scuffs and old stains everywhere else.
  for (let n = 0; n < 90; n++) {
    const [x, y] = P(rand() * W, rand() * H);
    ctx.fillStyle = `rgba(70,50,25,${0.04 + rand() * 0.08})`;
    ctx.beginPath(); ctx.ellipse(x, y, 3 + rand() * 12, 2 + rand() * 6, 0, 0, Math.PI * 2); ctx.fill();
  }
  put(scene, 'lobbyFloorWear', c);
}

// ---------- the door ----------

/** The cap's outline: round, with a soft wave for the 21 crimps. */
const capEdge = (a: number) => DOOR.r * (0.95 + 0.05 * Math.cos(a * DOOR.teeth));

/** The flat face of the door, seen straight on: crimped rim, worn silver, the badge. */
function paintDoorFace(logo: CanvasImageSource | null) {
  const r = DOOR.r, s = r * 2 + 4, { c, ctx } = canvas(s, s), m = s / 2;
  const rand = rng(21);
  // The crimped skirt of a bottle cap: 21 soft rounded flutes pressed into the metal, the
  // edge gently wavy. Each flute is lit on the side toward the top-left: soft bands, not
  // teeth.
  const edge = capEdge;
  const N = DOOR.teeth * 24;
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1.2) / N) * Math.PI * 2, am = (a0 + a1) / 2;
    const slope = -Math.sin(am * DOOR.teeth);                     // which way this bit of flute leans
    const facing = Math.cos(am + Math.PI * 0.75);                 // toward the light (top-left)
    const l = Phaser.Math.Clamp(178 + slope * facing * 34 + slope * 10 + facing * 26, 120, 232);
    ctx.fillStyle = `rgb(${l * 0.97},${l},${l * 0.98})`;
    ctx.beginPath(); ctx.moveTo(m, m); ctx.lineTo(m + Math.cos(a0) * edge(a0), m + Math.sin(a0) * edge(a0)); ctx.lineTo(m + Math.cos(a1) * edge(a1), m + Math.sin(a1) * edge(a1)); ctx.closePath(); ctx.fill();
  }
  // A crisp rolled edge round the skirt.
  ctx.strokeStyle = 'rgba(55,60,58,0.8)'; ctx.lineWidth = 2; ctx.beginPath();
  for (let i = 0; i <= 420; i++) { const a = (i / 420) * Math.PI * 2; ctx.lineTo(m + Math.cos(a) * (edge(a) - 1), m + Math.sin(a) * (edge(a) - 1)); }
  ctx.stroke();
  // The flat top, brushed and worn, with a raised lip.
  const top = ctx.createRadialGradient(m - r * 0.3, m - r * 0.35, r * 0.1, m, m, r * 0.82);
  top.addColorStop(0, '#e9ece8'); top.addColorStop(0.6, '#b9bfba'); top.addColorStop(1, '#8e9590');
  ctx.fillStyle = top; ctx.beginPath(); ctx.arc(m, m, r * 0.8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(m, m, r * 0.8, Math.PI * 0.9, Math.PI * 1.75); ctx.stroke();
  ctx.strokeStyle = 'rgba(40,45,42,0.55)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(m, m, r * 0.8, Math.PI * -0.1, Math.PI * 0.75); ctx.stroke();
  for (let n = 0; n < 70; n++) { // scratches round the face
    const a = rand() * Math.PI * 2, rr = r * (0.3 + rand() * 0.5), len = 0.1 + rand() * 0.35;
    ctx.strokeStyle = rand() < 0.5 ? 'rgba(255,255,255,0.35)' : 'rgba(50,55,52,0.25)'; ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.arc(m, m, rr, a, a + len); ctx.stroke();
  }
  // Bolts round the lip, with rust under each, and rust where the rim meets the floor.
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2, x = m + Math.cos(a) * r * 0.72, y = m + Math.sin(a) * r * 0.72;
    bolt(ctx, x, y, 2.8, rand);
  }
  for (let n = 0; n < 30; n++) {
    const a = Math.PI * (0.15 + rand() * 0.7), rr = r * (0.55 + rand() * 0.4), x = m + Math.cos(a) * rr, y = m + Math.sin(a) * rr, sz = 3 + rand() * 8;
    const g = ctx.createRadialGradient(x, y, 0, x, y, sz); g.addColorStop(0, 'rgba(135,60,22,0.55)'); g.addColorStop(1, 'rgba(135,60,22,0)');
    ctx.fillStyle = g; ctx.fillRect(x - sz, y - sz, sz * 2, sz * 2);
  }
  // The badge: the company logo without its own crimped edge, in a gold ring.
  const br = r * 0.5;
  ctx.fillStyle = '#2a1e12'; ctx.beginPath(); ctx.arc(m, m, br + 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(m, m, br + 4, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(m, m, br, 0, Math.PI * 2); ctx.clip();
  if (logo) {
    const lw = br * 2 / 0.78; // the logo's inner circle is about 78% of its width
    ctx.drawImage(logo, m - lw / 2, m - lw / 2, lw, lw);
    ctx.fillStyle = 'rgba(70,60,40,0.12)'; ctx.fillRect(m - br, m - br, br * 2, br * 2); // a little dulled
  } else {
    ctx.fillStyle = C.teal; ctx.fillRect(m - br, m - br, br * 2, br * 2);
    text(ctx, 'GLOWING', m, m - 8, 11, C.gold); text(ctx, 'FUTURES', m, m + 6, 11, C.gold);
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,240,200,0.6)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(m, m, br + 4, Math.PI, Math.PI * 1.6); ctx.stroke();
  return c;
}

/** The crimped outline alone, in steel: stacked behind the face, it's the cap's deep skirt. */
function paintDoorEdge() {
  const r = DOOR.r, s = r * 2 + 4, { c, ctx } = canvas(s, s), m = s / 2;
  // Fluted like the face, so the side shows the crimps running back to the wall.
  const N = DOOR.teeth * 12;
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1.3) / N) * Math.PI * 2, l = 120 + 26 * Math.cos(((a0 + a1) / 2) * DOOR.teeth);
    ctx.fillStyle = `rgb(${l * 0.96},${l},${l * 0.97})`;
    ctx.beginPath(); ctx.moveTo(m, m); ctx.lineTo(m + Math.cos(a0) * capEdge(a0), m + Math.sin(a0) * capEdge(a0)); ctx.lineTo(m + Math.cos(a1) * capEdge(a1), m + Math.sin(a1) * capEdge(a1)); ctx.closePath(); ctx.fill();
  }
  return c;
}

export class LobbyDoor {
  open = 0;             // 0 shut .. 1 aside
  opening = false;      // where it's heading
  private tex: Phaser.Textures.CanvasTexture;
  readonly img: Phaser.GameObjects.Image;
  private face: HTMLCanvasElement;
  private edge: HTMLCanvasElement;
  private ox: number; private oy: number;
  private drawnAt = NaN;
  readonly solid = { x0: DOOR.x - 1.45, y0: 0, x1: DOOR.x + 1.45, y1: 0.36 };

  constructor(scene: BunkerScene, logo: CanvasImageSource | null) {
    this.face = paintDoorFace(logo);
    this.edge = paintDoorEdge();
    const r = DOOR.r, m = 6, dx = HW * DOOR.thick, dy = HH * DOOR.thick;
    const w = 2 * r * SX + dx + 2 * m, h = 2 * r * Math.hypot(1, SX * K) + dy + 2 * m;
    this.ox = m + dx + r * SX; this.oy = m + r * Math.hypot(1, SX * K);
    this.tex = scene.textures.createCanvas('lobbyDoor', Math.ceil(w), Math.ceil(h))!;
    this.img = scene.add.image(0, 0, 'lobbyDoor').setOrigin(this.ox / this.tex.width, this.oy / this.tex.height).setDepth(-4900).setPipeline('Light2D');
    this.img.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.toggle());
    scene.solids.push(this.solid);
    this.place();
  }

  toggle() { this.opening = !this.opening; }
  get moving() { return this.opening ? this.open < 1 : this.open > 0; }
  /** Where along the wall its centre is now (eased: it gathers speed, then settles). */
  get gx() { const t = this.open; return DOOR.x + DOOR.travel * t * t * (3 - 2 * t); }

  update(dt: number) {
    if (this.moving) this.open = Phaser.Math.Clamp(this.open + (this.opening ? dt : -dt) / DOOR.time, 0, 1);
    this.place();
  }

  private place() {
    const gx = this.gx, judder = this.moving ? Math.sin(this.open * 90) * 0.8 : 0;
    const back = neWall(gx, DOOR_CY);
    this.img.setPosition(back.x, back.y + judder);
    this.solid.x0 = gx - 1.45; this.solid.x1 = gx + 1.45;
    // It turns as it rolls: one turn per circumference along the track.
    const angle = ((gx - DOOR.x) * FT) / DOOR.r;
    if (angle === this.drawnAt) return;
    this.drawnAt = angle;
    const ctx = this.tex.getContext(), r = DOOR.r + 2;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, this.tex.width, this.tex.height);
    // Back to front: the edge stacked from the wall out, then the face.
    const steps = 14;
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * DOOR.thick;
      ctx.setTransform(1, 0, 0, 1, this.ox - HW * t, this.oy + HH * t);
      ctx.transform(SX, SX * K, 0, 1, 0, 0);
      ctx.rotate(angle);
      ctx.globalAlpha = 1;
      if (i < steps) {
        ctx.drawImage(this.edge, -r, -r);
        ctx.fillStyle = `rgba(0,0,0,${0.35 - (i / steps) * 0.25})`; // darker toward the wall
        ctx.globalCompositeOperation = 'source-atop'; ctx.fillRect(-r, -r, r * 2, r * 2); ctx.globalCompositeOperation = 'source-over';
      } else ctx.drawImage(this.face, -r, -r);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.tex.refresh();
  }
}

// ---------- the room ----------

export class Lobby {
  readonly door: LobbyDoor;
  private scene: BunkerScene;
  private beams: Phaser.GameObjects.Image[] = [];
  private beaconLight: Phaser.GameObjects.Light;
  private spin = 0;
  private dust: Phaser.GameObjects.Particles.ParticleEmitter;
  private green: Phaser.GameObjects.Light;
  private greenGlow: Phaser.GameObjects.Image;
  private greenPool: Phaser.GameObjects.Image;
  private sign: { glow: Phaser.GameObjects.Image; light: Phaser.GameObjects.Light; off: number; next: number };

  static preload(scene: Phaser.Scene) {
    scene.load.image('lobbyLogo', logoUrl);
  }

  constructor(scene: BunkerScene) {
    this.scene = scene;
    const { w: W, h: H } = scene.room;
    const rand = rng(7);
    const doorU = DOOR.x * FT;

    // Floor wear, over the slabs.
    paintFloor(scene, W, H);
    scene.add.image(iso(0, H).x, 0, 'lobbyFloorWear').setOrigin(0, 0).setDepth(-9950).setPipeline('Light2D');

    // The tunnel behind the door: a short dark tube, the surface hatch at its end letting
    // in a faint green glow. Drawn in screen space: in this view a tube going straight
    // back shifts up and right as it goes, without getting smaller.
    const t = canvas(260, 300), tx = 84, ty = 184;
    const ring = (d: number) => { t.ctx.setTransform(1, 0, 0, 1, tx + HW * d, ty - HH * d); t.ctx.transform(SX, SX * K, 0, 1, 0, 0); };
    // Everything stays inside the opening (the wall only covers its own height).
    t.ctx.save(); t.ctx.setTransform(1, 0, 0, 1, tx, ty); t.ctx.transform(SX, SX * K, 0, 1, 0, 0);
    t.ctx.beginPath(); t.ctx.arc(0, 0, HOLE + 1, 0, Math.PI * 2); t.ctx.clip();
    ring(TUNNEL);
    const hatch = t.ctx.createRadialGradient(0, 0, 0, 0, 0, HOLE + 6);
    hatch.addColorStop(0, 'rgba(190,255,150,0.95)'); hatch.addColorStop(0.5, '#4f8f48'); hatch.addColorStop(1, '#1b2f1c');
    t.ctx.fillStyle = hatch; t.ctx.beginPath(); t.ctx.arc(0, 0, HOLE + 6, 0, Math.PI * 2); t.ctx.fill();
    for (let d = TUNNEL; d >= 0; d -= 0.02) {
      ring(d);
      const k = (d / TUNNEL) ** 2, rib = Math.abs(((d + 0.05) % 0.4)) < 0.03;
      const col = rib ? [58, 74, 62] : [14 + 30 * k, 20 + 52 * k, 17 + 30 * k];
      t.ctx.strokeStyle = `rgb(${col.join(',')})`; t.ctx.lineWidth = 4;
      t.ctx.beginPath(); t.ctx.arc(0, 0, HOLE + 4, 0, Math.PI * 2); t.ctx.stroke();
    }
    t.ctx.restore();
    put(scene, 'lobbyTunnel', t.c);
    const holeAt = neWall(DOOR.x, DOOR_CY);
    scene.add.image(holeAt.x, holeAt.y, 'lobbyTunnel').setOrigin(tx / 260, ty / 300).setDepth(-5001);

    // Walls.
    decal(scene, 'lobbyWallNE', 'ne', W, WALL_H, (ctx, w, h) => {
      paintWall(ctx, w, h, rand);
      // The opening, then its frame.
      ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(doorU, h - DOOR_CY, HOLE, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      paintFrame(ctx, doorU, h - DOOR_CY, rand, h);
      sconce(ctx, 1.6 * FT, h - 205); sconce(ctx, 12.2 * FT, h - 205);
    });
    decal(scene, 'lobbyWallNW', 'nw', H, WALL_H, (ctx, w, h) => {
      paintWall(ctx, w, h, rand);
      paintPipes(ctx, w, h, rand);
      sconce(ctx, (H - 2.4) * FT, h - 222); sconce(ctx, (H - 9.6) * FT, h - 222);
    });
    scene.add.image(0, -WALL_H, 'lobbyWallNE').setOrigin(0, 0).setDepth(-5000).setPipeline('Light2D');
    scene.add.image(iso(0, H).x, -WALL_H, 'lobbyWallNW').setOrigin(0, 0).setDepth(-5000).setPipeline('Light2D');
    // The tops of the walls, so they read as thick.
    const cap = scene.add.graphics().setDepth(-4999), th = 0.12;
    const pt = (gx: number, gy: number) => { const p = iso(gx, gy); return new Phaser.Math.Vector2(p.x, p.y - WALL_H); };
    cap.fillStyle(0x1d3a34).fillPoints([pt(0, 0), pt(W, 0), pt(W, -th), pt(-th, -th)], true);
    cap.fillStyle(0x24463f).fillPoints([pt(0, 0), pt(-th, -th), pt(-th, H), pt(0, H)], true);

    // The welcome sign over the pipes, with marquee bulbs: lit, and an unlit copy under it
    // for when it stutters.
    const signGy = 6.2, signUp = 262;
    const drawSign = (lit: boolean) => (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      if (!lit) {
        ctx.fillStyle = '#2a1e12'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = C.teal; ctx.fillRect(3, 3, w - 6, h - 6);
        ctx.strokeStyle = C.gold; ctx.lineWidth = 2; ctx.strokeRect(7, 7, w - 14, h - 14);
      }
      for (let i = 0; i < 22; i++) {
        const along = i / 21, x = 10 + along * (w - 20);
        for (const y of [11, h - 11]) {
          const dead = i === 15 && y !== 11; // one bulb has gone and nobody has a ladder
          ctx.fillStyle = lit ? (dead ? 'rgba(0,0,0,0)' : '#ffd890') : '#7a6a48';
          ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill();
        }
      }
      text(ctx, 'WELCOME HOME', w / 2, h / 2 - 3, 19, lit ? '#ffe2a8' : '#a08a5c');
      text(ctx, 'GLOWING FUTURES INC. · SHELTER BLOCK C', w / 2, h / 2 + 13, 6.5, lit ? '#ffcf7a' : '#8a7a58');
    };
    decal(scene, 'lobbySign', 'nw', 2.6, 64, drawSign(false));
    decal(scene, 'lobbySignGlow', 'nw', 2.6, 64, drawSign(true));
    const sp = nwWall(signGy, signUp);
    scene.add.image(sp.x, sp.y, 'lobbySign').setDepth(-4950).setPipeline('Light2D');
    const glow = scene.add.image(sp.x, sp.y, 'lobbySignGlow').setDepth(-4949).setBlendMode(Phaser.BlendModes.ADD);
    const signFloor = iso(1.4, signGy);
    this.sign = { glow, light: scene.lights.addLight(signFloor.x, signFloor.y - 120, 330, 0xffc070, 0.55), off: 0, next: 3 + Math.random() * 5 };

    // Light: warm and even. Wall sconces and two enamel pendants, none of them strong
    // enough to wash the floor out; the green only by the door.
    const warm = 0xffb870;
    for (const gx of [1.6, 12.2]) scene.addLamp(neWall(gx, 210), iso(gx, 2.2), warm, { radius: 540, intensity: 0.85, pool: 1.5, poolAlpha: 0.07, motes: false, steady: true });
    for (const gy of [2.4, 9.6]) scene.addLamp(nwWall(gy, 226), iso(2.2, gy), warm, { radius: 540, intensity: 0.85, pool: 1.5, poolAlpha: 0.07, motes: false, steady: true });
    for (const [gx, gy] of [[5.4, 6.2], [10.2, 6.6]]) {
      const c = iso(gx, gy), bulb = 200;
      scene.add.graphics().setDepth(4700).lineStyle(1.5, 0x2a2620, 0.9).lineBetween(c.x, c.y - bulb - 10, c.x, c.y - WALL_H)
        .fillStyle(0x3a352c).fillEllipse(c.x, c.y - WALL_H, 14, 6)
        // A cream enamel shade with a teal band.
        .fillStyle(0xe6dcc0).fillTriangle(c.x - 22, c.y - bulb + 2, c.x + 22, c.y - bulb + 2, c.x, c.y - bulb - 16)
        .fillStyle(0x2f6c61).fillRect(c.x - 22, c.y - bulb, 44, 3)
        .fillStyle(0xfff0c8).fillEllipse(c.x, c.y - bulb + 3, 16, 5);
      scene.addLamp({ x: c.x, y: c.y - bulb + 6 }, c, 0xffc890, { radius: 660, intensity: 0.68, pool: 2.2, poolAlpha: 0.05, steady: true });
    }

    // The surface glow: barely there while it's shut, then green through the opening.
    const front = iso(DOOR.x, 1.2);
    this.green = scene.lights.addLight(front.x, front.y - 40, 360, 0x8cff3a, 0.12);
    this.greenGlow = scene.add.image(holeAt.x + 30, holeAt.y - 10, 'glow').setTint(0x9cff60).setBlendMode(Phaser.BlendModes.ADD).setScale(1.1, 1.3).setAlpha(0).setDepth(-4995);
    this.greenPool = scene.add.image(front.x, front.y, 'glow').setTint(0x8cff3a).setBlendMode(Phaser.BlendModes.ADD).setScale(2, 1.2).setAlpha(0.03).setDepth(-8000);

    // Warning beacons: they spin while the door moves.
    const R1 = DOOR.r + 32;
    for (const s of [-1, 1]) {
      const b = neWall(DOOR.x + (s * (R1 - 4)) / FT, DOOR_CY + R1 - 22);
      this.beams.push(scene.add.image(b.x, b.y, 'glow').setTint(0xff9a2a).setBlendMode(Phaser.BlendModes.ADD).setScale(1.5, 0.16).setAlpha(0).setDepth(-4890));
      this.beams.push(scene.add.image(b.x, b.y, 'glow').setTint(0xffc060).setBlendMode(Phaser.BlendModes.ADD).setScale(0.2).setAlpha(0).setDepth(-4889));
    }
    const top = neWall(DOOR.x, DOOR_CY + R1);
    this.beaconLight = scene.lights.addLight(top.x, top.y + 80, 380, 0xff9a2a, 0);
    // Dust shaken loose from the frame.
    this.dust = scene.add.particles(top.x, top.y, 'mote', {
      x: { min: -110, max: 110 }, y: { min: 0, max: 40 }, lifespan: 1800, speedY: { min: 15, max: 45 }, speedX: { min: -8, max: 8 },
      gravityY: 30, alpha: { start: 0.8, end: 0 }, scale: { min: 0.5, max: 1.2 }, frequency: 35, tint: [0xd8c8a8, 0xb8a888, 0x9a8a70],
      emitting: false,
    }).setDepth(-4880);

    this.door = new LobbyDoor(scene, scene.textures.exists('lobbyLogo') ? scene.textures.get('lobbyLogo').getSourceImage() as HTMLImageElement : null);
  }

  /** Standing in front of the door (shut or rolled aside). */
  near(p: { x: number; y: number }) {
    return p.y < 2.6 && p.x > DOOR.x - 2.2 && p.x < this.door.gx + 2.2;
  }
  /** Where the prompt goes: over the door. */
  promptAt() { return neWall(this.door.gx, DOOR_CY + DOOR.r + 14); }
  /** The RAD reading: a little more with the door open, the closer you are. */
  rad(p: { x: number; y: number }) {
    const d2 = (p.x - DOOR.x) ** 2 + p.y ** 2;
    return 0.12 + this.door.open * 2.4 / (d2 + 3) + Math.random() * 0.03;
  }

  update(dt: number, time: number) {
    const d = this.door, was = d.moving;
    d.update(dt);
    // Beacons spin while it moves and for a moment after.
    this.spin = d.moving ? 1 : Math.max(0, this.spin - dt * 1.5);
    if (d.moving && !this.dust.emitting) this.dust.start();
    if (!d.moving && was) this.dust.stop();
    const a = time / 150;
    this.beams.forEach((b, i) => {
      if (i % 2 === 0) b.setRotation(a + i).setAlpha(0.55 * this.spin);
      else b.setAlpha(this.spin * (0.5 + 0.5 * Math.abs(Math.sin(a + i))));
    });
    this.beaconLight.intensity = this.spin * (0.5 + 0.6 * Math.abs(Math.sin(a)));
    const o = d.open;
    this.green.intensity = 0.12 + 1.1 * o;
    this.greenGlow.setAlpha(0.45 * o);
    this.greenPool.setAlpha(0.03 + 0.16 * o);

    // The welcome sign stutters now and then.
    const s = this.sign;
    s.next -= dt;
    if (s.next <= 0 && s.off <= 0) { s.off = 0.3 + Math.random() * 0.7; s.next = 4 + Math.random() * 8; }
    s.off -= dt;
    const on = s.off > 0 ? (Math.random() < 0.35 ? 0.6 : 0.05) : 0.92 + 0.08 * Math.sin(time / 90);
    s.glow.setAlpha(on);
    s.light.intensity = 0.55 * on;
  }
}
