import { fineCanvas, fineTexture } from './fine';
import { lobbySound } from './sound';
import { CHRISTMAS } from './season';
import { garland } from './christmas';
import { lobbyPass, finishDeck, useEmployee } from './polish';
import Phaser from 'phaser';
import { Atmosphere } from './atmosphere';
import { isSmall } from './screen';
import { shared } from './net/seam';
import { CompanyBoard } from './board';
import { LOST, paintBin, paintLostProperty, paintPlanter, paintSurfaceKit, paintThumbSign, paintWaitingBench } from './lobbyThings';
import { Newsstand } from './newsstand';
import { openMap, paintMapFace } from './map';
import { placeSpeech } from './screen';
import { doorSign } from './doors';
import logoUrl from '../../website/assets/logo.webp';
import { Aside } from './aside';
import { BENCH, BENCH_SEATS } from './seats';
import { C, decal, makeGlowCola, text } from './decor';
import { HH, HW, iso } from './iso';
import { type Pt, box, canvas, poly, put, rng, standing } from './draw';
import { DORIS, winterDoris, buildCast, preloadDoris } from './cast';
import { Reception } from './reception';
import { walkKey } from './dorisView';
import { Elevator, cutLift } from './elevator';
import { WaitingCorner } from './waiting';
import type { BunkerScene } from './BunkerScene';
import { type RoomContent, type RoomLook, doorsOf } from './rooms';

// The Lobby, the main hall and the room the game opens in: a wide 20×12 rectangle round
// the giant cap door to the surface in the middle of the long back wall. Its own look:
// big grey-teal steel floor plates, a round rug with the company logo in line with
// the door, steel-teal walls and the brightest, whitest light in the bunker. Furniture
// stands along the walls and leaves the middle open. Each short side has a doorway for
// the corridors to come: a real one in the left wall, and on the open right-hand side
// (no wall drawn there) an exit marked on the floor.
//
// Everything is drawn in code at load and needs nothing from the bought pack (the small
// furniture is in src/lobbyThings.ts). The Glow-Cola machine, the posters and the notice board are the shared ones. The company logo is the door's badge and is
// woven into the rug.

const FT = 70;                 // flat px per tile, as for the wall decals
const K = HH / HW;             // iso slope
const SX = HW / FT;            // flat px -> screen px along a wall
const WALL_H = 300;

/** The door: a giant crimped bottle cap in the middle of the back-right wall (gy = 0). */
const DOOR = {
  x: 10,         // centre, in tiles along the wall
  r: 100,        // radius to the tips of the teeth, flat px (about twice his height across)
  teeth: 21,
  travel: 3.35,  // how far it rolls aside, in tiles
  thick: 0.3,    // how far it stands out of the wall, in tiles
  time: 2.6,     // seconds to roll open or shut
};
const DOOR_CY = DOOR.r + 3;        // its centre's height above the floor (it stands on its track)
const HOLE = DOOR.r * 0.88;        // the opening it covers
const TUNNEL = 1.6;                // tiles from the opening to the surface hatch

/** The doorway in the middle of the left wall (gx = 0), to the corridor for the dormitories. */
const SIDE = { gy: 6, half: 0.85, h: 150 };
/** The rug: round, in line with the door. */
const RUG = { x: DOOR.x, y: 6, r: 2.5 };
/** Where the room's even light comes from: two rows of lights near the ceiling, not drawn. */
const LIGHTS: [number, number][] = [[3.5, 4.8], [10, 4.8], [16.5, 4.8], [4.5, 9.6], [10, 9.6], [16.5, 9.6]];
const LIGHT_COLOUR = 0xfff1dc;     // warm white
/** The lamps you see: tube fittings on the walls, above the gold stripe and clear of the posters. */
const LAMPS = { ne: [2.4, 5.6, 14.3], nw: [2.2, 9.8], up: 256 };
const FLICKY = 3;                  // the one whose tube stutters (on the left wall, at the back)



/** A point on the back-right wall: `gx` along it, `up` px above the floor. */
const neWall = (gx: number, up: number) => { const p = iso(gx, 0); return { x: p.x, y: p.y - up }; };
/** A point on the back-left wall. */
const nwWall = (gy: number, up: number) => { const p = iso(0, gy); return { x: p.x, y: p.y - up }; };

type Walls = NonNullable<RoomLook['walls']>;

// ---------- walls ----------

const RUST = '#8a4a1e';

/**
 * The Lobby's walls: steel-teal panels riveted along their seams, a narrow cream band
 * under the cornice, the teal wainscot and the gold stripe every room has, then the age:
 * rust, scuffs, chips, dirt.
 */
function paintWall(ctx: CanvasRenderingContext2D, w: number, h: number, rand: () => number, pal: Walls) {
  const floor = h, wains = 124, band = 18, top = 12 + band + 3, bottom = floor - wains - 20;
  const seam = Math.round((top + bottom) / 2 + 8);
  ctx.fillStyle = pal.upper; ctx.fillRect(0, 0, w, h);
  // Each sheet a touch different: some newer, some duller.
  for (let x = 0; x < w; x += FT * 2) for (const [y0, y1] of [[top, seam], [seam, bottom]]) {
    const k = (rand() - 0.5) * 0.1;
    ctx.fillStyle = k > 0 ? `rgba(235,250,245,${k})` : `rgba(10,30,26,${-k})`; ctx.fillRect(x, y0, FT * 2, y1 - y0);
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, 'rgba(255,255,255,0.09)'); g.addColorStop(1, 'rgba(0,15,12,0.08)');
    ctx.fillStyle = g; ctx.fillRect(x, y0, FT * 2, y1 - y0);
  }
  for (let n = 0; n < w * 3; n++) { // grain
    ctx.fillStyle = rand() < 0.5 ? 'rgba(10,30,25,0.05)' : 'rgba(230,250,245,0.05)';
    ctx.fillRect(rand() * w, rand() * h, 1 + rand() * 2, 1 + rand() * 2);
  }
  // Seams, with rivets along them.
  ctx.fillStyle = 'rgba(12,30,26,0.55)'; ctx.fillRect(0, seam - 1, w, 2);
  ctx.fillStyle = 'rgba(200,232,222,0.22)'; ctx.fillRect(0, seam + 1, w, 1);
  for (let x = FT * 2; x < w; x += FT * 2) {
    ctx.fillStyle = 'rgba(12,30,26,0.55)'; ctx.fillRect(x - 1, top, 2, bottom - top);
    ctx.fillStyle = 'rgba(200,232,222,0.22)'; ctx.fillRect(x + 1, top, 1, bottom - top);
    for (let y = top + 9; y < bottom - 4; y += 17) { rivet(ctx, x - 6, y, rand); rivet(ctx, x + 6, y, rand); }
  }
  for (let x = 9; x < w; x += 17) rivet(ctx, x, seam - 6, rand);
  const soot = ctx.createLinearGradient(0, 0, 0, 80);
  soot.addColorStop(0, 'rgba(20,35,30,0.3)'); soot.addColorStop(1, 'rgba(20,35,30,0)');
  ctx.fillStyle = soot; ctx.fillRect(0, 0, w, 80);
  // Cornice, the cream band, a gold line.
  ctx.fillStyle = pal.trim; ctx.fillRect(0, 0, w, 12);
  ctx.fillStyle = pal.band; ctx.fillRect(0, 12, w, band);
  ctx.fillStyle = 'rgba(90,75,45,0.16)'; for (let x = 0; x < w; x += 3) if (rand() < 0.3) ctx.fillRect(x, 12 + rand() * band, 2, 2);
  ctx.fillStyle = C.gold; ctx.fillRect(0, 12 + band, w, 3);
  // Wainscot, stripe, trims.
  ctx.fillStyle = pal.lower; ctx.fillRect(0, floor - wains, w, wains);
  ctx.fillStyle = pal.trim; ctx.fillRect(0, floor - wains - 20, w, 6);
  ctx.fillStyle = C.gold; ctx.fillRect(0, floor - wains - 14, w, 14);
  ctx.fillStyle = 'rgba(255,240,200,0.35)'; ctx.fillRect(0, floor - wains - 14, w, 2);
  ctx.fillStyle = pal.trim; ctx.fillRect(0, floor - 10, w, 10);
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
  for (let n = 0; n < w / 90; n++) chip(ctx, rand() * w, top + 10 + rand() * (bottom - top - 20), 1.5 + rand() * 3, rand, true);
  // Rust creeping up from the floor, with a few runs.
  for (let x = 0; x < w; x += 2) {
    const hgt = 6 + Math.abs(Math.sin(x * 0.031) * 14 + Math.sin(x * 0.11) * 6) + rand() * 4;
    const g = ctx.createLinearGradient(0, floor, 0, floor - hgt);
    g.addColorStop(0, 'rgba(110,52,18,0.75)'); g.addColorStop(1, 'rgba(140,70,25,0)');
    ctx.fillStyle = g; ctx.fillRect(x, floor - hgt, 2, hgt);
  }
  for (let n = 0; n < w / 60; n++) streak(ctx, rand() * w, floor - 10, -(10 + rand() * 30), rand);
  // Rust weeping from a few of the upper rivets.
  for (let n = 0; n < w / 120; n++) streak(ctx, FT * 2 * Math.ceil(rand() * (w / FT / 2 - 1)) + (rand() < 0.5 ? -6 : 6), top + 12 + rand() * (bottom - top - 40), 12 + rand() * 26, rand);
}

/** A small panel rivet; now and then a rusty one. */
function rivet(ctx: CanvasRenderingContext2D, x: number, y: number, rand: () => number) {
  if (rand() < 0.12) {
    const g = ctx.createRadialGradient(x, y + 1, 0, x, y + 1, 6);
    g.addColorStop(0, 'rgba(125,58,20,0.55)'); g.addColorStop(1, 'rgba(125,58,20,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y + 1, 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#3a4f4a'; ctx.beginPath(); ctx.arc(x, y, 1.9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(205,225,218,0.75)'; ctx.beginPath(); ctx.arc(x - 0.5, y - 0.5, 0.8, 0, Math.PI * 2); ctx.fill();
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


/** Pipes along the back-left wall, over the doorway, patched where they've given trouble over the years. */
function paintPipes(ctx: CanvasRenderingContext2D, w: number, h: number, rand: () => number) {
  const steel: [string, string, string] = ['#7d8f88', '#b9c6c0', '#4c5a55'];
  const copper: [string, string, string] = ['#8a5a32', '#d89a62', '#5a3418'];
  const ys = [h - 214, h - 194];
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
  patch(w * 0.66, ys[0], 14, 26, '#8f9a7a');
  // A taped repair on the copper line: cream tape, wound round and round.
  const tx = w * 0.3;
  ctx.fillStyle = '#e6dcb8'; ctx.fillRect(tx, ys[1] - 7, 30, 14);
  ctx.strokeStyle = 'rgba(120,100,60,0.5)'; ctx.lineWidth = 1;
  for (let x = tx + 3; x < tx + 30; x += 4) { ctx.beginPath(); ctx.moveTo(x, ys[1] - 7); ctx.lineTo(x - 3, ys[1] + 7); ctx.stroke(); }
  streak(ctx, tx + 14, ys[1] + 7, 22, rand);
  // A valve wheel and a down pipe into the floor near the back corner.
  const vx = w * 0.86;
  vpipe(ctx, vx, ys[0], h - 6, 12, steel);
  ctx.strokeStyle = C.red; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(vx, h - 70, 11, 0, Math.PI * 2); ctx.stroke();
  for (let a = 0; a < 4; a++) { ctx.beginPath(); ctx.moveTo(vx, h - 70); ctx.lineTo(vx + Math.cos(a * Math.PI / 2 + 0.4) * 11, h - 70 + Math.sin(a * Math.PI / 2 + 0.4) * 11); ctx.stroke(); }
  ctx.fillStyle = '#3a2a1a'; ctx.beginPath(); ctx.arc(vx, h - 70, 3, 0, Math.PI * 2); ctx.fill();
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


/** A wall lamp: a teal enamel hood over a tube, on a brass back plate (the lit tube is a separate overlay). */
function wallLamp(ctx: CanvasRenderingContext2D, x: number, y: number, rand: () => number) {
  const g = ctx.createRadialGradient(x, y, 4, x, y, 60);
  g.addColorStop(0, 'rgba(255,236,200,0.22)'); g.addColorStop(1, 'rgba(255,236,200,0)');
  ctx.fillStyle = g; ctx.fillRect(x - 60, y - 60, 120, 120);       // the paint it has warmed and faded
  ctx.fillStyle = '#6a4a22'; ctx.fillRect(x - 32, y - 9, 64, 20);
  ctx.fillStyle = '#c9963c'; ctx.fillRect(x - 30, y - 7, 60, 16);
  for (const s of [-1, 1]) bolt(ctx, x + s * 26, y + 1, 1.8, rand);
  ctx.fillStyle = '#2f6c61'; ctx.beginPath(); ctx.moveTo(x - 28, y - 4); ctx.lineTo(x + 28, y - 4); ctx.lineTo(x + 24, y - 12); ctx.lineTo(x - 24, y - 12); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(x - 24, y - 12, 48, 2);
  ctx.fillStyle = '#e8e0cc'; ctx.fillRect(x - 27, y - 4, 54, 8);  // the tube, unlit
  streak(ctx, x - 18, y + 11, 10 + rand() * 12, rand);
}
/** The lit tube, drawn over the lamp. */
function paintTube(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const x = w / 2;
  ctx.fillStyle = '#fffaf0'; ctx.fillRect(x - 27, 0, 54, h);
  ctx.fillStyle = 'rgba(255,220,160,0.6)'; ctx.fillRect(x - 27, h - 2, 54, 2);
}

/** The left doorway's frame: teal jambs with hazard-striped feet and a lintel naming where it goes. */
function paintDoorway(ctx: CanvasRenderingContext2D, cx: number, floor: number, rand: () => number) {
  const half = SIDE.half * FT, top = floor - SIDE.h;
  for (const s of [-1, 1]) {
    const x = cx + s * (half + 9);
    ctx.fillStyle = '#244a43'; ctx.fillRect(x - 9, top - 18, 18, floor - top + 18);
    ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fillRect(x - 9, top - 18, 2, floor - top + 18);
    for (let y = floor - 36; y > floor - 60; y -= 8) { ctx.fillStyle = (floor - y) % 16 ? C.gold : '#1d1a14'; ctx.fillRect(x - 9, y, 18, 8); }
    for (const y of [top + 14, top + 70, floor - 72]) bolt(ctx, x, y, 2.4, rand);
    const g = ctx.createRadialGradient(x, floor - 8, 0, x, floor - 8, 18);
    g.addColorStop(0, 'rgba(130,58,20,0.7)'); g.addColorStop(1, 'rgba(130,58,20,0)');
    ctx.fillStyle = g; ctx.fillRect(x - 18, floor - 26, 36, 26);
  }
  ctx.fillStyle = '#1d3a34'; ctx.fillRect(cx - half - 18, top - 26, 2 * half + 36, 26);
  ctx.fillStyle = '#244a43'; ctx.fillRect(cx - half - 16, top - 24, 2 * half + 32, 22);
  ctx.strokeStyle = C.gold; ctx.lineWidth = 1.2; ctx.strokeRect(cx - half - 12, top - 21, 2 * half + 24, 16);
  text(ctx, doorSign('lobby', 'west'), cx + 4, top - 12.5, 7, C.gold);
  ctx.fillStyle = C.gold; ctx.beginPath(); ctx.moveTo(cx - half - 7, top - 13); ctx.lineTo(cx - half - 1, top - 17); ctx.lineTo(cx - half - 1, top - 9); ctx.fill();
  for (const s of [-1, 1]) bolt(ctx, cx + s * (half + 10), top - 13, 1.8, rand);
}

// ---------- floor ----------

const U = 100; // drawing units per tile on the floor canvases

/** Draw in floor coordinates (tiles × U) on a canvas whose (0, 0) tile point sits at (ox, oy). */
const onFloor = (ctx: CanvasRenderingContext2D, ox: number, oy: number) => ctx.setTransform(HW / U, HH / U, -HW / U, HH / U, ox, oy);

/** Diagonal hazard stripes over a floor rectangle (tiles). */
function hazard(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, alongX: boolean) {
  ctx.save();
  ctx.beginPath(); ctx.rect(x0 * U, y0 * U, (x1 - x0) * U, (y1 - y0) * U); ctx.clip();
  ctx.fillStyle = '#1d1a14'; ctx.fillRect(x0 * U, y0 * U, (x1 - x0) * U, (y1 - y0) * U);
  ctx.fillStyle = C.gold;
  const a = alongX ? x0 : y0, b = alongX ? x1 : y1;
  for (let t = a - 1; t < b + 1; t += 0.24) {
    ctx.beginPath();
    if (alongX) { ctx.moveTo(t * U, y0 * U); ctx.lineTo((t + 0.12) * U, y0 * U); ctx.lineTo((t + 0.12 + (y1 - y0)) * U, y1 * U); ctx.lineTo((t + (y1 - y0)) * U, y1 * U); }
    else { ctx.moveTo(x0 * U, t * U); ctx.lineTo(x0 * U, (t + 0.12) * U); ctx.lineTo(x1 * U, (t + 0.12 + (x1 - x0)) * U); ctx.lineTo(x1 * U, (t + (x1 - x0)) * U); }
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(30,25,15,0.25)'; for (let n = 0; n < 40; n++) ctx.fillRect((x0 + Math.random() * (x1 - x0)) * U, (y0 + Math.random() * (y1 - y0)) * U, 3, 2);
  ctx.restore();
}

/**
 * Big grey-teal steel plates (2×2 tiles), riveted at the corners: calm, so whatever
 * stands on them stands out. A few vents, light scuffs, two replaced plates, rust along
 * the walls, the door's track and the two exits.
 */
function* paintFloor(scene: Phaser.Scene, W: number, H: number): Generator<void, void> {
  const rand = rng(99);
  const { c, ctx } = canvas((W + H) * HW, (W + H) * HH);
  onFloor(ctx, H * HW, 0);
  const P = 2, s = P * U;
  const replaced = new Set(['1,4', '8,1']);
  for (let i = 0; i < W / P; i++) for (let j = 0; j < H / P; j++) {
    const x0 = i * s, y0 = j * s, fresh = replaced.has(`${i},${j}`);
    const k = 1 + (rand() - 0.5) * 0.07;
    const col = fresh ? [136, 160, 160] : [124 * k, 148 * k, 143 * k];
    ctx.fillStyle = `rgb(${col.map(Math.round).join(',')})`; ctx.fillRect(x0, y0, s, s);
    // Brushed grain along the plate, and a soft sheen across it.
    for (let n = 0; n < 90; n++) {
      ctx.fillStyle = rand() < 0.5 ? `rgba(255,255,255,${0.025 + rand() * 0.035})` : `rgba(15,35,30,${0.03 + rand() * 0.04})`;
      ctx.fillRect(x0 + rand() * s * 0.85, y0 + rand() * s, 14 + rand() * 40, 1.2);
    }
    const g = ctx.createLinearGradient(x0, y0, x0 + s, y0 + s);
    g.addColorStop(0, 'rgba(255,255,255,0.05)'); g.addColorStop(1, 'rgba(0,10,8,0.06)');
    ctx.fillStyle = g; ctx.fillRect(x0, y0, s, s);
    // The seam: a dark groove and a light lip.
    ctx.strokeStyle = 'rgba(18,32,29,0.8)'; ctx.lineWidth = 3.4; ctx.strokeRect(x0 + 1.7, y0 + 1.7, s - 3.4, s - 3.4);
    ctx.strokeStyle = 'rgba(225,240,235,0.28)'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(x0 + 4.5, y0 + s - 4); ctx.lineTo(x0 + 4.5, y0 + 4.5); ctx.lineTo(x0 + s - 4, y0 + 4.5); ctx.stroke();
    // Rivets at the corners (a replaced plate has more, and they're still bright).
    const at = [[14, 14], [s - 14, 14], [s - 14, s - 14], [14, s - 14]];
    if (fresh) at.push([s / 2, 14], [s - 14, s / 2], [s / 2, s - 14], [14, s / 2]);
    for (const [rx, ry] of at) {
      const x = x0 + rx, y = y0 + ry;
      if (!fresh && rand() < 0.35) {
        const r = ctx.createRadialGradient(x, y, 0, x, y, 13);
        r.addColorStop(0, 'rgba(125,60,22,0.5)'); r.addColorStop(1, 'rgba(125,60,22,0)');
        ctx.fillStyle = r; ctx.beginPath(); ctx.arc(x, y, 13, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#3b4a46'; ctx.beginPath(); ctx.arc(x, y, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = fresh ? '#e2ece8' : '#a9bcb6'; ctx.beginPath(); ctx.arc(x - 1.2, y - 1.2, 2.6, 0, Math.PI * 2); ctx.fill();
    }
    if (fresh) {
      // A weld bead round it, and the stores' stencil.
      ctx.strokeStyle = 'rgba(70,80,76,0.55)'; ctx.lineWidth = 2.2; ctx.setLineDash([3, 2]); ctx.strokeRect(x0 + 6, y0 + 6, s - 12, s - 12); ctx.setLineDash([]);
      text(ctx, 'REPL. 1187', x0 + s / 2, y0 + s / 2, 16, 'rgba(30,52,47,0.32)');
    }
  }
  yield;

  // Floor vents: dark slots, slats, screws, and the dust they gather.
  const vent = (gx: number, gy: number, w: number, h: number) => {
    const x0 = gx * U, y0 = gy * U, ww = w * U, hh = h * U, alongX = w >= h;
    const dust = ctx.createRadialGradient(x0 + ww / 2, y0 + hh / 2, 0, x0 + ww / 2, y0 + hh / 2, Math.max(ww, hh) * 0.75);
    dust.addColorStop(0, 'rgba(55,58,52,0.18)'); dust.addColorStop(1, 'rgba(55,58,52,0)');
    ctx.fillStyle = dust; ctx.fillRect(x0 - ww * 0.3, y0 - hh * 0.3, ww * 1.6, hh * 1.6);
    ctx.fillStyle = '#3f4c49'; ctx.fillRect(x0 - 5, y0 - 5, ww + 10, hh + 10);
    ctx.fillStyle = '#121817'; ctx.fillRect(x0, y0, ww, hh);
    for (let t = 7; t < (alongX ? ww : hh) - 4; t += 10) {
      ctx.fillStyle = '#5a6763';
      if (alongX) ctx.fillRect(x0 + t, y0 + 3, 4.5, hh - 6); else ctx.fillRect(x0 + 3, y0 + t, ww - 6, 4.5);
      ctx.fillStyle = 'rgba(210,225,220,0.4)';
      if (alongX) ctx.fillRect(x0 + t, y0 + 3, 1.3, hh - 6); else ctx.fillRect(x0 + 3, y0 + t, ww - 6, 1.3);
    }
    for (const [x, y] of [[x0 - 1, y0 - 1], [x0 + ww + 1, y0 - 1], [x0 + ww + 1, y0 + hh + 1], [x0 - 1, y0 + hh + 1]]) {
      ctx.fillStyle = '#2a3432'; ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
    }
  };
  vent(3.0, 1.45, 1.1, 0.5);
  vent(17.2, 9.7, 1.1, 0.5);
  vent(1.3, 9.0, 0.5, 1.1);

  // Light scuffs: heel marks and trolley arcs, more where people go.
  const scuff = (gx: number, gy: number, spread: number, n: number) => {
    for (let k = 0; k < n; k++) {
      const x = (gx + (rand() - 0.5) * spread) * U, y = (gy + (rand() - 0.5) * spread) * U, a = rand() * Math.PI * 2, len = 6 + rand() * 22;
      ctx.strokeStyle = rand() < 0.7 ? `rgba(30,40,36,${0.06 + rand() * 0.08})` : `rgba(240,250,245,${0.05 + rand() * 0.06})`;
      ctx.lineWidth = 1.5 + rand() * 2.5;
      ctx.beginPath(); ctx.arc(x, y, len, a, a + 0.4 + rand() * 0.6); ctx.stroke();
    }
  };
  scuff(DOOR.x, 1.4, 3.2, 50); scuff(1.2, SIDE.gy, 2, 30); scuff(W - 1.2, SIDE.gy, 2, 30); scuff(W / 2, H / 2, W, 90);

  // Rust stains along the wall bases (not across the doorway), and dirt in the corner.
  const base = (a: [number, number], b: [number, number], out: [number, number]) => {
    for (let t = 0; t < 1; t += 0.003) {
      const gx = a[0] + (b[0] - a[0]) * t, gy = a[1] + (b[1] - a[1]) * t, d = 0.08 + Math.abs(Math.sin(t * 37) * 0.18) + rand() * 0.06;
      if (out[0] && Math.abs(gy - SIDE.gy) < SIDE.half + 0.15) continue;
      const g = ctx.createLinearGradient(gx * U, gy * U, (gx + out[0] * d) * U, (gy + out[1] * d) * U);
      g.addColorStop(0, 'rgba(120,55,20,0.45)'); g.addColorStop(1, 'rgba(120,55,20,0)');
      ctx.strokeStyle = g; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(gx * U, gy * U); ctx.lineTo((gx + out[0] * d) * U, (gy + out[1] * d) * U); ctx.stroke();
    }
  };
  base([0, 0], [W, 0], [0, 1]);
  base([0, 0], [0, H], [1, 0]);
  const corner = ctx.createRadialGradient(0, 0, 0, 0, 0, 1.4 * U);
  corner.addColorStop(0, 'rgba(40,40,30,0.3)'); corner.addColorStop(1, 'rgba(40,40,30,0)');
  ctx.fillStyle = corner; ctx.fillRect(0, 0, 1.4 * U, 1.4 * U);

  yield;
  if (lobbyPass) finishDeck(ctx);
  yield;
  // The door's track: two grooves in a hazard-striped steel plate, from where it stands
  // shut to where it rolls aside.
  const x0 = DOOR.x - 1.7, x1 = DOOR.x + DOOR.travel + 1.6;
  ctx.fillStyle = '#5b625e'; ctx.fillRect(x0 * U, 0, (x1 - x0) * U, 0.62 * U);
  hazard(ctx, x0, 0.44, x1, 0.62, true);
  for (const gy of [0.12, 0.3]) {
    ctx.fillStyle = '#181a19'; ctx.fillRect((x0 + 0.1) * U, gy * U - 3, (x1 - x0 - 0.2) * U, 6);
    ctx.fillStyle = 'rgba(220,230,225,0.45)'; ctx.fillRect((x0 + 0.1) * U, (gy + 0.03) * U, (x1 - x0 - 0.2) * U, 1.5);
  }
  for (let gx = x0 + 0.2; gx < x1; gx += 0.6) for (const gy of [0.04, 0.38]) {
    ctx.fillStyle = 'rgba(130,60,20,0.35)'; ctx.beginPath(); ctx.arc(gx * U, gy * U + 1, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2c302e'; ctx.beginPath(); ctx.arc(gx * U, gy * U, 3, 0, Math.PI * 2); ctx.fill();
  }

  // The exits: a threshold plate in the left doorway; on the open right-hand side, where
  // no wall is drawn, a hazard strip, chevrons and the stencil saying where it goes.
  const y0 = SIDE.gy - SIDE.half, y1 = SIDE.gy + SIDE.half;
  ctx.fillStyle = '#5b625e'; ctx.fillRect(0, y0 * U, 0.42 * U, (y1 - y0) * U);
  hazard(ctx, 0.24, y0, 0.42, y1, false);
  const exit = (gy: number, y0: number, y1: number, words: string) => {
    hazard(ctx, W - 0.3, y0, W, y1, false);
    ctx.globalAlpha = 0.78;
    for (const cx of [W - 1.3, W - 0.8]) {
      ctx.fillStyle = C.gold; ctx.beginPath();
      ctx.moveTo((cx - 0.2) * U, (gy - 0.55) * U); ctx.lineTo(cx * U, (gy - 0.55) * U); ctx.lineTo((cx + 0.3) * U, gy * U);
      ctx.lineTo(cx * U, (gy + 0.55) * U); ctx.lineTo((cx - 0.2) * U, (gy + 0.55) * U); ctx.lineTo((cx + 0.1) * U, gy * U); ctx.closePath(); ctx.fill();
    }
    ctx.save(); ctx.translate((W - 1.95) * U, gy * U); ctx.rotate(-Math.PI / 2);
    text(ctx, words, 0, 0, 22, C.gold);
    ctx.restore();
    ctx.globalAlpha = 1;
    // The paint's been walked on: knock a little out of the chevrons and stencil.
    ctx.globalCompositeOperation = 'destination-out';
    for (let n = 0; n < 220; n++) { ctx.fillStyle = `rgba(0,0,0,${0.15 + rand() * 0.4})`; ctx.fillRect((W - 2.3 + rand() * 2.0) * U, (gy - 1.1 + rand() * 2.2) * U, 2 + rand() * 4, 2 + rand() * 3); }
    ctx.globalCompositeOperation = 'source-over';
  };
  exit(SIDE.gy, y0, y1, doorSign('lobby', 'east'));
  // (The shared bunker has another one on that side: src/homes/plan.ts.)
  for (const d of doorsOf('lobby').filter((q) => q.side === 'east').slice(1)) exit(d.at, d.at - d.half, d.at + d.half, d.sign ?? '');
  // ...and the floor shows through where it's gone.
  yield;
  put(scene, 'lobbyFloor', c);
}

/** The rug: dark teal with the company logo woven in the middle and a frayed gold edge. */
function paintRug(scene: Phaser.Scene, logo: CanvasImageSource | null) {
  const rand = rng(5), R = RUG.r * U, ext = (RUG.r + 0.4) * Math.SQRT2;
  const { c, ctx } = canvas(2 * ext * HW, 2 * ext * HH);
  onFloor(ctx, c.width / 2, c.height / 2);
  // The fringe, frayed: threads missing here and there, a few long and loose.
  for (let n = 0; n < 640; n++) {
    if (rand() < 0.1) continue;
    const a = (n / 640) * Math.PI * 2 + (rand() - 0.5) * 0.01, loose = rand() < 0.03;
    const len = loose ? 18 + rand() * 18 : 6 + rand() * 11, bend = loose ? (rand() - 0.5) * 0.25 : (rand() - 0.5) * 0.05;
    ctx.strokeStyle = rand() < 0.7 ? '#d2a04a' : '#e9dcb4'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * (R - 2), Math.sin(a) * (R - 2));
    ctx.quadraticCurveTo(Math.cos(a) * (R + len / 2), Math.sin(a) * (R + len / 2), Math.cos(a + bend) * (R + len), Math.sin(a + bend) * (R + len)); ctx.stroke();
  }
  // The body, with a woven ring texture.
  ctx.fillStyle = '#163c36'; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
  for (let r = 6; r < R; r += 4.5) { ctx.strokeStyle = `rgba(${rand() < 0.5 ? '0,0,0' : '120,190,170'},0.07)`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); }
  // The gold border, braided, and a thin cream ring inside it.
  ctx.strokeStyle = '#c99a42'; ctx.lineWidth = 0.24 * U; ctx.beginPath(); ctx.arc(0, 0, R - 0.12 * U, 0, Math.PI * 2); ctx.stroke();
  for (let n = 0; n < 160; n++) {
    const a = (n / 160) * Math.PI * 2, r0 = R - 0.23 * U, r1 = R - 0.01 * U;
    ctx.strokeStyle = 'rgba(90,60,20,0.45)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); ctx.lineTo(Math.cos(a + 0.02) * r1, Math.sin(a + 0.02) * r1); ctx.stroke();
  }
  ctx.strokeStyle = '#e6dcbf'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(0, 0, R - 0.36 * U, 0, Math.PI * 2); ctx.stroke();
  // The company logo, without its own crimped edge, turned to read upright from where
  // you look at the room; woven, so a little dulled and flecked.
  const lr = 1.7 * U;
  ctx.save(); ctx.rotate(-Math.PI / 4);
  ctx.beginPath(); ctx.arc(0, 0, lr, 0, Math.PI * 2); ctx.clip();
  if (logo) {
    const lw = (lr * 2) / 0.78; // the logo's inner circle is about 78% of its width
    ctx.drawImage(logo, -lw / 2, -lw / 2, lw, lw);
    ctx.fillStyle = 'rgba(22,60,54,0.18)'; ctx.fillRect(-lr, -lr, lr * 2, lr * 2);
    for (let n = 0; n < 1400; n++) { ctx.fillStyle = `rgba(${rand() < 0.5 ? '10,30,26' : '235,225,195'},${rand() * 0.16})`; ctx.fillRect((rand() - 0.5) * 2 * lr, (rand() - 0.5) * 2 * lr, 2.5, 1.5); }
  } else {
    text(ctx, 'GLOWING', 0, -22, 34, C.gold); text(ctx, 'FUTURES', 0, 22, 34, C.gold);
  }
  ctx.restore();
  ctx.strokeStyle = '#c99a42'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, lr + 3, 0, Math.PI * 2); ctx.stroke();
  // Age: a path worn pale across it from the door, specks, an old stain.
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.clip();
  ctx.filter = 'blur(10px)'; ctx.strokeStyle = 'rgba(205,215,195,0.13)'; ctx.lineWidth = 0.9 * U;
  ctx.beginPath(); ctx.moveTo(0.1 * U, -R); ctx.lineTo(-0.15 * U, R); ctx.stroke(); ctx.filter = 'none';
  for (let n = 0; n < 900; n++) { ctx.fillStyle = `rgba(${rand() < 0.6 ? '20,20,15' : '230,225,200'},${rand() * 0.12})`; ctx.fillRect((rand() - 0.5) * 2 * R, (rand() - 0.5) * 2 * R, 2, 2); }
  ctx.fillStyle = 'rgba(60,40,18,0.18)'; ctx.beginPath(); // an old spill, never quite out
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, r = 16 + rand() * 12; ctx.lineTo(1.25 * U + Math.cos(a) * r, 0.95 * U + Math.sin(a) * r); }
  ctx.fill();
  ctx.restore();
  put(scene, 'lobbyRug', c);
}

// ---------- furniture drawn in code ----------


/** A canvas for something standing on a footprint of fw × fh tiles and up to `tall` px high. */
function paintPlant(rand: () => number) {
  const F = 0.8, pad = 34, s = standing(F, F, 150, pad), { ctx, P } = s;
  const [cx, cy] = P(F / 2, F / 2), rx = 0.3 * HW * Math.SQRT2, ry = 0.3 * HH * Math.SQRT2, ph = 46;
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(cx, cy + 2, rx * 1.15, ry * 1.15, 0, 0, Math.PI * 2); ctx.fill();
  const g = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0);
  g.addColorStop(0, '#4f8f80'); g.addColorStop(0.45, '#2f6c61'); g.addColorStop(1, '#173a34');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy, rx * 0.86, ry * 0.86, 0, 0, Math.PI); ctx.lineTo(cx - rx, cy - ph); ctx.ellipse(cx, cy - ph, rx, ry, 0, Math.PI, 0, true); ctx.closePath(); ctx.fill();
  ctx.fillStyle = C.gold; ctx.fillRect(cx - rx * 0.97, cy - ph + 8, rx * 1.94, 5);
  for (let n = 0; n < 10; n++) { // chipped enamel, rust in the chips
    const x = cx - rx * 0.8 + rand() * rx * 1.6, y = cy - ph + 14 + rand() * (ph - 18);
    ctx.fillStyle = 'rgba(130,62,22,0.7)'; ctx.beginPath(); ctx.ellipse(x, y, 1.5 + rand() * 2.5, 1 + rand() * 2, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#4c3522'; ctx.beginPath(); ctx.ellipse(cx, cy - ph, rx * 0.9, ry * 0.9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#6aa594'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(cx, cy - ph, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
  // Leaves: long, arching out from the middle; the old ones lower and yellowing.
  const leaves = Array.from({ length: 19 }, (_, i) => ({ a: (i / 19) * Math.PI * 2 + rand() * 0.3, up: 40 + rand() * 75, out: 18 + rand() * 30, i }))
    .sort((p, q) => Math.sin(p.a) - Math.sin(q.a));
  for (const l of leaves) {
    const old = l.up < 58, x0 = cx, y0 = cy - ph - 4;
    const tx = x0 + Math.cos(l.a) * l.out * 1.4, ty = y0 - l.up + Math.max(0, Math.sin(l.a)) * 14;
    const mx = x0 + Math.cos(l.a) * l.out * 0.5, my = y0 - l.up * 0.95;
    const col = old ? (rand() < 0.5 ? '#9a9a3e' : '#5c8a3c') : ['#3f7d3a', '#4f9444', '#5ea24f'][l.i % 3];
    const w = 6 + rand() * 4, nx = -Math.sin(l.a) * w, ny = Math.cos(l.a) * w * 0.4;
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(mx + nx, my + ny - w * 0.3, tx, ty); ctx.quadraticCurveTo(mx - nx, my - ny + w * 0.3, x0, y0); ctx.fill();
    ctx.strokeStyle = 'rgba(20,50,20,0.45)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(mx, my, tx, ty); ctx.stroke();
    if (old && rand() < 0.6) { ctx.fillStyle = 'rgba(120,80,30,0.6)'; ctx.beginPath(); ctx.arc(tx, ty, 2, 0, Math.PI * 2); ctx.fill(); }
  }
  return s;
}

/** The map on the wall: a dark wood frame with a gold rule, the map behind glass, and a
 *  small brass picture lamp over it. Flat; `decal` hangs it on the wall. */
function paintWallMap(ctx: CanvasRenderingContext2D, w: number, h: number, rand: () => number) {
  const plate = 22, top = 22 + plate, bw = Math.round(1.7 * FT), bh = 92, k = (w - 14) / bw;
  // Its name plate over the frame, so it's seen from across the room.
  ctx.fillStyle = '#2a1e12'; ctx.fillRect(6, 23, w - 12, plate - 2);
  ctx.fillStyle = C.teal; ctx.fillRect(8, 25, w - 16, plate - 6);
  ctx.strokeStyle = C.gold; ctx.lineWidth = 1; ctx.strokeRect(10.5, 27.5, w - 21, plate - 11);
  text(ctx, 'SHELTER MAP · YOU ARE HERE', w / 2, 23 + plate / 2, 8.5, '#ffd890');
  // The frame and its gold rule.
  ctx.fillStyle = '#2a1a0e'; ctx.fillRect(0, top, w, h - top);
  ctx.fillStyle = '#4a2e18'; ctx.fillRect(2, top + 2, w - 4, h - top - 4);
  ctx.strokeStyle = C.gold; ctx.lineWidth = 1; ctx.strokeRect(5.5, top + 5.5, w - 11, h - top - 11);
  ctx.save(); ctx.translate(7, top + 7); ctx.scale(k, k);
  paintMapFace(ctx, bw, bh, 'lobby', rand);
  ctx.restore();
  // Glass: a faint sheen across a corner.
  ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.beginPath(); ctx.moveTo(7, top + 7); ctx.lineTo(w * 0.45, top + 7); ctx.lineTo(7, top + 40); ctx.closePath(); ctx.fill();
  // The picture lamp: a brass arm from the top of the frame and a long brass shade.
  const cx = w / 2;
  ctx.fillStyle = '#7a5a22'; ctx.fillRect(cx - 1.5, 8, 3, 16);
  ctx.fillRect(cx - 6, 22, 12, 3);
  const g = ctx.createLinearGradient(0, 2, 0, 11);
  g.addColorStop(0, '#f2d58a'); g.addColorStop(0.6, '#c99a3c'); g.addColorStop(1, '#7a5418');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx - 20, 2); ctx.lineTo(cx + 20, 2); ctx.lineTo(cx + 24, 11); ctx.lineTo(cx - 24, 11); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff2c8'; ctx.fillRect(cx - 22, 11, 44, 1.5);   // the bulb's edge showing under it
  for (let n = 0; n < 8; n++) { ctx.fillStyle = `rgba(140,70,24,${0.2 + rand() * 0.3})`; ctx.fillRect(rand() * w, top + (rand() < 0.5 ? 1 : h - top - 4), 2 + rand() * 4, 2); }
}

/** What the Glow-Cola machine says as the bottle drops. */
/** The advice by the door: where along the back wall. */
const THUMB = 14.3;
const FOUND = ['One bear, with luggage tag: “OWNER STILL LOOKING.” So is the bear.', 'One jar: “ONE FINGER. LIGHTLY USED. WILL SWAP.”', 'One umbrella. Somebody was an optimist.'];
const COLA_LINES = ['Clunk. One Glow-Cola, on the house.', 'Clunk. Refreshingly radioactive.', 'Clunk. Drink the glow. Glow responsibly.'];

// ---------- the door ----------

// Leave the rest of the door thickness to the recessed seal.
const CROWN_DEPTH = DOOR.thick * .72;
const SKIRT_DEPTH = DOOR.thick * .62;

/** Draw in the plane of the wall. A bottle cap has a smooth circular shoulder.
 * Only the loose edge of the metal flares out into separate crimps. */
function paintCrimps(ctx: CanvasRenderingContext2D, angle: number) {
  const { r, teeth } = DOOR, step = Math.PI * 2 / teeth;
  // Project the displacement towards the room back into wall coordinates.
  const dx = -FT * SKIRT_DEPTH, dy = 2 * HH * SKIRT_DEPTH;
  const point = (a: number, radius: number, depth: number): Pt =>
    [dx * depth + radius * Math.cos(a), dy * depth + radius * Math.sin(a)];
  // The dark seal stays behind the skirt even when its folds turn past the opening.
  ctx.beginPath(); ctx.arc(0,0,r*.915,0,Math.PI*2);
  ctx.fillStyle = '#292f29'; ctx.fill();
  ctx.beginPath(); ctx.arc(dx*.48,dy*.48,r*.91,0,Math.PI*2);
  ctx.fillStyle = '#454942'; ctx.fill();

  // A broad ridge on the rear lip pinches down to a short dimple at the shoulder.
  // Start on the far side so the overlapping folds at the silhouette sort correctly.
  const first = Math.round((Math.atan2(dy,dx) - angle) / step);
  for (let i = 0; i < teeth; i++) {
    const a = angle + (first + (i%2 ? -(i+1)/2 : i/2)) * step;
    const rim = (t: number, radius: number) => point(a + t*step,r*radius,.08);
    const neck = (t: number) => point(a + t*step,r*.825,.85);
    const lit = .8 + .2*Math.cos(a+Math.PI*.75);
    const steel = (l: number) => {
      const n = Math.round(l*lit);
      return `rgb(${n},${n+3},${n-6})`;
    };
    const silver = ctx.createLinearGradient(...rim(-.5,.96),...rim(.5,.96));
    silver.addColorStop(0,steel(42)); silver.addColorStop(.16,steel(81));
    silver.addColorStop(.28,steel(236)); silver.addColorStop(.4,steel(250));
    silver.addColorStop(.66,steel(158)); silver.addColorStop(.82,steel(64));
    silver.addColorStop(1,steel(34));
    ctx.beginPath(); ctx.moveTo(...neck(-.52)); ctx.lineTo(...rim(-.52,.92));
    ctx.bezierCurveTo(...rim(-.28,.92),...rim(-.31,1),...rim(-.16,1));
    ctx.quadraticCurveTo(...rim(0,1),...rim(.16,1));
    ctx.bezierCurveTo(...rim(.31,1),...rim(.28,.92),...rim(.52,.92));
    ctx.lineTo(...neck(.52)); ctx.closePath(); ctx.fillStyle = silver; ctx.fill();
    ctx.strokeStyle = '#353830'; ctx.lineWidth = 1.1; ctx.stroke();
    // The stamped crease widens at the open edge and fades under the rolled bead.
    ctx.beginPath(); ctx.moveTo(...rim(.23,.972));
    ctx.quadraticCurveTo(...point(a+.25*step,r*.94,.36),...neck(.1));
    ctx.lineTo(...rim(.4,.92)); ctx.closePath();
    ctx.fillStyle = 'rgba(26,24,16,.4)'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(...rim(-.25,.97));
    ctx.quadraticCurveTo(...rim(-.2,.997),...rim(.15,.99));
    ctx.lineWidth = 1.6; ctx.strokeStyle = steel(255); ctx.stroke();
  }
  // Recess below the crown and a slim reflected stripe along the rolled shoulder.
  for (const [depth, radius, col] of [[.76,.868,'#24261e'],[.89,.866,'#585e52'],[.99,.864,'#b7baa5'],[1.08,.855,'#44483f']] as const) {
    ctx.beginPath(); ctx.arc(dx*depth,dy*depth,r*radius,0,Math.PI*2);
    ctx.fillStyle = col; ctx.fill();
  }
}

/** A stamped crown with the print reaching almost out to the folded skirt. */
function paintDoorFace(logo: CanvasImageSource | null) {
  const r = DOOR.r, s = r*2 + 4, {c,ctx} = fineCanvas(s,s), m = s/2;
  const rand = rng(21);
  const lip = ctx.createLinearGradient(m-53,m-62,m+50,m+63);
  lip.addColorStop(0,'#fffbe6'); lip.addColorStop(.32,'#9ca8a4');
  lip.addColorStop(.68,'#e2e5db'); lip.addColorStop(1,'#535d58');
  ctx.beginPath(); ctx.arc(m,m,r*.85,0,Math.PI*2); ctx.fillStyle = lip; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#424740'; ctx.stroke();
  const shoulder = ctx.createRadialGradient(m-1,m-1,r*.79,m,m,r*.85);
  shoulder.addColorStop(0,'rgba(24,26,17,.32)');
  shoulder.addColorStop(.55,'rgba(255,252,212,.54)');
  shoulder.addColorStop(1,'rgba(28,25,18,.5)');
  ctx.fillStyle = shoulder; ctx.fill();
  const br = r * .793;
  ctx.fillStyle = '#2a1e12'; ctx.beginPath(); ctx.arc(m, m, br + 2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(m, m, br + 1, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(m, m, br, 0, Math.PI * 2); ctx.clip();
  if (logo) {
    const lw = br * 2 / .87; // retain the cream lettering inside the original crimp
    ctx.drawImage(logo, m - lw / 2, m - lw / 2, lw, lw);
    ctx.fillStyle = 'rgba(70,60,40,0.12)'; ctx.fillRect(m - br, m - br, br * 2, br * 2); // a little dulled
  } else {
    ctx.fillStyle = C.teal; ctx.fillRect(m - br, m - br, br * 2, br * 2);
    text(ctx, 'GLOWING', m, m - 8, 11, C.gold); text(ctx, 'FUTURES', m, m + 6, 11, C.gold);
  }
  // A broad reflection falls away into shade where the enamel curves over the lip.
  const varnish = ctx.createRadialGradient(m-24,m-32,4,m,m,br);
  varnish.addColorStop(0,'rgba(255,253,204,.26)'); varnish.addColorStop(.63,'rgba(255,251,220,0)');
  varnish.addColorStop(.88,'rgba(48,23,11,.09)');
  varnish.addColorStop(1,'rgba(48,23,11,.34)');
  ctx.fillStyle = varnish; ctx.fillRect(m-br,m-br,2*br,2*br);
  for (let i=0; i<36; i++) {
    const a = rand()*Math.PI*2, d = br-rand()*6;
    ctx.fillStyle = i%2 ? '#b4ada0' : '#784021';
    ctx.fillRect(m+d*Math.cos(a),m+d*Math.sin(a),rand()*3,1.3);
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,240,200,0.6)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(m, m, br + 1, Math.PI, Math.PI * 1.6); ctx.stroke();
  return c;
}

export class LobbyDoor {
  open = 0;             // 0 shut .. 1 aside
  opening = false;      // where it's heading
  private tex: Phaser.Textures.CanvasTexture;
  readonly img: Phaser.GameObjects.Image;
  private face: HTMLCanvasElement;
  private ox: number; private oy: number;
  private drawnAt = NaN;
  readonly solid = { x0: DOOR.x - 1.45, y0: 0, x1: DOOR.x + 1.45, y1: 0.36 };

  constructor(scene: BunkerScene, logo: CanvasImageSource | null) {
    this.face = paintDoorFace(logo);
    const r = DOOR.r, m = 6, dx = HW * DOOR.thick, dy = HH * DOOR.thick;
    const w = 2 * r * SX + dx + 2 * m, h = 2 * r * Math.hypot(1, SX * K) + dy + 2 * m;
    this.ox = m + dx + r * SX; this.oy = m + r * Math.hypot(1, SX * K);
    this.tex = fineTexture(scene, 'lobbyDoor', Math.ceil(w), Math.ceil(h));
    this.img = scene.add.image(0, 0, 'lobbyDoor').setOrigin(this.ox / this.tex.width, this.oy / this.tex.height).setDepth(-4900).setPipeline('Light2D');
    scene.solids.push(this.solid);
    this.place();
  }

  toggle() { this.opening = !this.opening; }
  private told = false;
  /** In the shared bunker: as the world has it. Coming in, it's found as it is. */
  follow(open: boolean | undefined) {
    if (open !== undefined) { this.opening = open; if (!this.told) this.open = open ? 1 : 0; }
    this.told = open !== undefined;
  }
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
    ctx.setTransform(SX, SX * K, 0, 1, this.ox, this.oy);
    paintCrimps(ctx, angle);
    ctx.setTransform(SX, SX * K, 0, 1, this.ox - HW * CROWN_DEPTH, this.oy + HH * CROWN_DEPTH);
    ctx.rotate(angle);
    ctx.drawImage(this.face, -r, -r);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.tex.refresh();
  }
}

// ---------- the room ----------

type Lamp = ReturnType<BunkerScene['addLamp']>;

export class Lobby implements RoomContent {
  door!: LobbyDoor;
  private reception!: Reception;
  private corner!: WaitingCorner;
  private scene!: BunkerScene;
  private aside!: Aside;
  private beams: Phaser.GameObjects.Image[] = [];
  private beaconLight!: Phaser.GameObjects.Light;
  private spin = 0;
  private air?: Atmosphere;
  private tree?: Phaser.GameObjects.Image;
  private dust!: Phaser.GameObjects.Particles.ParticleEmitter;
  private green!: Phaser.GameObjects.Light;
  private greenGlow!: Phaser.GameObjects.Image;
  private greenPool!: Phaser.GameObjects.Image;
  private sign!: { glow: Phaser.GameObjects.Image; light: Phaser.GameObjects.Light; off: number; next: number };
  private board!: CompanyBoard;
  private cola!: { glow: Phaser.GameObjects.Image; flash: number; bubble: HTMLDivElement; shown: number; n: number };
  private tube!: { light: Lamp; tube: Phaser.GameObjects.Image; halo: Phaser.GameObjects.Image; base: number; off: number; next: number };

  static preload(scene: Phaser.Scene) {
    preloadDoris(scene);
    // (In the shared bunker src/net/cast.ts asks for it, and no room waits for it.)
    if (!shared && useEmployee && !new URLSearchParams(location.search).has('quiet') && !scene.textures.exists(walkKey)) {
      scene.load.spritesheet(walkKey, 'sprites/doris-walk.webp', { frameWidth: 104, frameHeight: 184, endFrame: 199 });
    }
    scene.load.image('lobbyLogo', logoUrl);
  }

  *build(scene: BunkerScene): Generator<void, void> {
    this.scene = scene;
    this.aside = new Aside(scene);
    const { w: W, h: H } = scene.room;
    const pal = scene.room.look.walls!;
    const rand = rng(7);
    const doorU = DOOR.x * FT;
    const reduced = !shared && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const lightLoad = !shared && (isSmall() || reduced);
    this.air = shared || reduced ? undefined : new Atmosphere(scene, lightLoad);
    const air = this.air;
    if (air) {
      // The pipe painter measures from the far end of this wall.
      air.every(1.6, 13, 23, () => { lobbySound()?.steam(0, H*.34); air.plume(nwWall(H*.34 - 23/FT, 220), 'pipe', 1); });
      air.every(7, 17, 29, () => { lobbySound()?.steam(0, H*.82); air.plume(nwWall(H*.82 - 3/FT, 220), 'pipe', -1); });
      air.every(3.8, 10, 17, () => { lobbySound()?.steam(3.55, 1.7); air.plume(iso(3.55,1.7), 'vent', 1); });
      air.every(6.5, 11, 19, () => { lobbySound()?.steam(17.75, 9.95); air.plume(iso(17.75,9.95), 'vent', -1); });
      air.every(9.8, 13, 21, () => { lobbySound()?.steam(1.55, 9.55); air.plume(iso(1.55,9.55), 'vent', 1); });
      // A loose connection at the end of the stuttering fluorescent tube.
      air.every(17, 32, 67, () => { lobbySound()?.flicker(); air.shower(nwWall(LAMPS.nw[0] + .34, LAMPS.up-5), true); });
    }

    // The floor and the rug.
    yield* paintFloor(scene, W, H);
    scene.add.image(iso(0, H).x, 0, 'lobbyFloor').setOrigin(0, 0).setDepth(-10000).setPipeline('Light2D');
    yield;
    const logo = scene.textures.exists('lobbyLogo') ? scene.textures.get('lobbyLogo').getSourceImage() as HTMLImageElement : null;
    paintRug(scene, logo);
    const rugAt = iso(RUG.x, RUG.y);
    scene.add.image(rugAt.x, rugAt.y, 'lobbyRug').setDepth(-9000).setPipeline('Light2D');
    yield;

    // The tunnel behind the door: a short dark tube, the surface hatch at its end letting
    // in a faint green glow. Drawn in screen space: in this view a tube going straight
    // back shifts up and right as it goes, without getting smaller.
    const t = fineCanvas(260, 300), tx = 84, ty = 184;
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

    const sideU = (H - SIDE.gy) * FT, nwOrigin = { x: iso(0, H).x, y: -WALL_H };
    yield;

    const festive = CHRISTMAS && !shared;
    // Walls.
    decal(scene, 'lobbyWallNE', 'ne', W, WALL_H, (ctx, w, h) => {
      paintWall(ctx, w, h, rand, pal);
      // The opening, then its frame.
      ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(doorU, h - DOOR_CY, HOLE, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      paintFrame(ctx, doorU, h - DOOR_CY, rand, h);
      for (const gx of LAMPS.ne) wallLamp(ctx, gx * FT, h - LAMPS.up, rand);
      cutLift(ctx, scene.room.elevator!.at, h);
      if (festive) garland(ctx, w, 7);
    });
    yield;
    decal(scene, 'lobbyWallNW', 'nw', H, WALL_H, (ctx, w, h) => {
      paintWall(ctx, w, h, rand, pal);
      ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = '#000'; ctx.fillRect(sideU - SIDE.half * FT, h - SIDE.h, SIDE.half * FT * 2, SIDE.h); ctx.restore();
      paintDoorway(ctx, sideU, h, rand);
      paintPipes(ctx, w, h, rand);
      if (festive) garland(ctx, w, 4);
      for (const gy of LAMPS.nw) wallLamp(ctx, (H - gy) * FT, h - LAMPS.up, rand);
    });
    scene.add.image(0, -WALL_H, 'lobbyWallNE').setOrigin(0, 0).setDepth(-5000).setPipeline('Light2D');
    scene.add.image(nwOrigin.x, nwOrigin.y, 'lobbyWallNW').setOrigin(0, 0).setDepth(-5000).setPipeline('Light2D');
    // The tops of the walls, so they read as thick.
    yield;
    const th = 0.12, cap = (wall: 'nw' | 'ne') => scene.add.graphics().setDepth(-4999).setName(wall);
    const pt = (gx: number, gy: number) => { const p = iso(gx, gy); return new Phaser.Math.Vector2(p.x, p.y - WALL_H); };
    cap('ne').fillStyle(0x1d3a34).fillPoints([pt(0, 0), pt(W, 0), pt(W, -th), pt(-th, -th)], true);
    cap('nw').fillStyle(0x24463f).fillPoints([pt(0, 0), pt(-th, -th), pt(-th, H), pt(0, H)], true);

    // The welcome sign over the doorway and its pipes, with marquee bulbs: lit, and an unlit copy under it
    // for when it stutters.
    const signGy = SIDE.gy, signUp = 262;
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
    yield;

    // Light: the brightest room in the bunker, warm white and even. It comes from wide,
    // soft lights near the ceiling that aren't drawn (no hot spots, no pools on the
    // floor); what you see are the tube lamps on the walls, each washing its bit of wall.
    if (lobbyPass) {
      scene.lights.ambientColor.set(.895,.88,.83);
      const cola = iso(4.42,.8);
      const shimmer = scene.add.image(cola.x,cola.y-42,'glow').setTint(0x82ffda)
        .setBlendMode(Phaser.BlendModes.ADD).setDepth(4.99).setScale(.53,.71);
      scene.tweens.add({ targets: shimmer, alpha: {from:.12,to:.23}, duration:2400, yoyo:true, repeat:-1, ease:'Sine.inOut' });
      const pools = reduced ? [] : [[4.8,8.3],[10,1.5],[1.6,2]];
      for (const [x,y] of pools) {
        const f=iso(x,y);
        scene.add.particles(f.x,f.y-78,'mote',{x:{min:-78,max:78},y:{min:-60,max:45},speedY:{min:-13,max:-4},speedX:{min:-6,max:6},lifespan:4400,frequency:lightLoad ? 860 : 420,scale:{start:.55,end:.14},alpha:{start:.48,end:0},tint:0xffda94,blendMode:Phaser.BlendModes.ADD}).setDepth(25);
      }
    }
    const lights = LIGHTS.map(([gx, gy]) => {
      const f = iso(gx, gy);
      return scene.addLamp({ x: f.x, y: f.y - 200 }, f, LIGHT_COLOUR, { radius: lobbyPass ? 792 : 980, intensity: lobbyPass ? 0.39 : 0.36, poolAlpha: 0, halo: false, steady: true });
    });
    decal(scene, 'lobbyTubeNE', 'ne', 0.8, 8, paintTube);
    decal(scene, 'lobbyTubeNW', 'nw', 0.8, 8, paintTube);
    const walls = [...LAMPS.ne.map((at) => ['ne', at] as const), ...LAMPS.nw.map((at) => ['nw', at] as const)];
    walls.forEach(([wall, at], i) => {
      const p = wall === 'ne' ? neWall(at, LAMPS.up) : nwWall(at, LAMPS.up);
      const tube = scene.onWall(wall === 'ne' ? 'lobbyTubeNE' : 'lobbyTubeNW', wall, at, LAMPS.up - 1).setDepth(-4940);
      tube.resetPipeline(); // it's the light, so it isn't lit by the room
      const halo = scene.add.image(p.x, p.y + 4, 'glow').setTint(0xfff0d6).setBlendMode(Phaser.BlendModes.ADD).setScale(0.95, 0.5).setAlpha(0.38).setDepth(-4939);
      if (this.air && (i === 1 || i === 4)) {
        // Only a few grains catch the light just below each tube.
        scene.add.particles(p.x,p.y+33,'mote',{
          x: {min:-32,max:32}, y:{min:-18,max:18}, speedX:{min:-5,max:5}, speedY:{min:3,max:10},
          frequency: lightLoad ? 1400 : 680, lifespan: 3600, tint: 0xffebbc,
          scale: {min:.35,max:.68}, alpha: {start:0,end:.6,ease:(t: number) => Math.sin(Math.PI*t)},
          blendMode: Phaser.BlendModes.ADD,
        }).setDepth(-4938);
      }
      if (i === FLICKY) {
        // It dims the nearest of the room lights a little when it goes.
        const near = lights.reduce((m, l) => (Phaser.Math.Distance.Between(l.light.x, l.light.y, p.x, p.y) < Phaser.Math.Distance.Between(m.light.x, m.light.y, p.x, p.y) ? l : m));
        this.tube = { light: near, tube, halo, base: near.base, off: 0, next: 5 + Math.random() * 6 };
      }
    });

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
      gravityY: 30, alpha: { start: 0.8, end: 0 }, scale: { min: 0.5, max: 1.2 }, frequency: lightLoad ? 75 : 35, tint: [0xd8c8a8, 0xb8a888, 0x9a8a70],
      emitting: false,
    }).setDepth(-4880);

    yield;
    yield* this.furnish(scene, rand, festive);
    yield;
    this.door = new LobbyDoor(scene, logo);
    yield;
    this.reception = new Reception(scene, yield* buildCast(scene, festive ? winterDoris : DORIS), this.air);
    yield;
    this.corner = new WaitingCorner(scene, logo, this.aside);
    yield;
    this.board.onNewShift = (line) => this.reception.queueLine(line);
    new Newsstand(scene);
    yield;
    new Elevator(scene, scene.room.elevator!.at);

    // What can be used here (and so lights up): the door, Doris (src/reception.ts), the
    // TV (src/waiting.ts), the posters and notice board (the scene), and these.
    const door = this.door;
    scene.interact.add({
      name: 'Surface door', kind: 'object', shapes: [door.img], reach: 1.9,
      spot: () => ({ x: door.gx, y: 1.3 }),
      prompt: () => (door.opening ? 'E · Close door' : 'E · Open door'),
      use: () => (shared ? shared.openSurface(!door.opening) : door.toggle()),
      version: () => Math.round(door.gx * 6),
    });
  }

  /** Along the walls, leaving the middle and the door's track clear. */
  private *furnish(scene: BunkerScene, rand: () => number, festive: boolean): Generator<void, void> {
    const W = scene.room.w;
    // Wall-backed things: he's always in front of them, so they sit just behind him in depth.
    const back = (gx: number) => 0.2 + gx * 0.001;

    // Back wall, left of the door: the lounge (src/waiting.ts) with its lamp in the corner,
    // the Glow-Cola machine, a bin and the map.
    if (!scene.textures.exists('lobbyVending')) makeGlowCola(scene, 'lobbyVending', 'v', true);
    const machine = scene.prop('lobbyVending', 3.9, 0, 1.05, 0.75, { depth: back(3.9) });
    // Its bottle window glows green (not a light: the room has as many as it can take).
    const gw = iso(3.9 + 0.36, 0.8);
    const colaGlow = scene.add.image(gw.x, gw.y - 78, 'glow').setTint(0xa8f466).setBlendMode(Phaser.BlendModes.ADD).setScale(0.3, 0.42).setAlpha(0.3).setDepth(back(3.9) + 0.001);
    // E: a bottle drops, the window flashes, and the machine says so.
    const bubble = document.createElement('div');
    bubble.className = 'speech'; bubble.hidden = true;
    scene.hud.append(bubble);
    this.cola = { glow: colaGlow, flash: 0, bubble, shown: 0, n: 0 };
    scene.interact.add({
      name: 'Glow-Cola', kind: 'object', shapes: [machine], spot: () => ({ x: 4.42, y: 1.3 }), reach: 1.2,
      prompt: () => 'E · Get a Glow-Cola', quiet: () => this.cola.shown > 0,
      use: () => {
        const c = this.cola;
        lobbySound()?.bottle();
        c.flash = 1; c.shown = 3;
        c.bubble.textContent = COLA_LINES[c.n++ % COLA_LINES.length];
        c.bubble.hidden = false;
      },
    });
    put(scene, 'lobbyBin', paintBin(0.42).c);
    scene.prop('lobbyBin', 5.3, 0.12, 0.42, 0.42, { dy: 12, depth: back(5.35) });
    yield;

    // Back wall, right of the door, past where it rolls to: the surface kit on its bench (below),
    // then the elevator at the end (src/elevator.ts). The wall there stays bare. The Company Notice Board is on the left wall by
    // Reception, under the pipes, big enough to make out from the floor. It leaves the
    // Glow-Cola adverts to the lounge. Doris stops in front of it (src/doris.ts).
    scene.hangNoticeBoard('nw', 10.25, 114, { tiles: 1.7, not: 'glowcola' });
    yield;

    // Free-standing: the Production Office board right of the rug (src/board.ts) and The
    // Daily Glow at the front right (src/newsstand.ts); the space round the rug and the way
    // to both exits stay open. Long things are cut into slices along their length, each
    // sorted on its own, so he can walk behind one end and in front of the other.
    this.board = new CompanyBoard(scene);
    scene.interact.add({
      name: 'Shift board', kind: 'object', shapes: this.board.slices, reach: 1.5,
      spot: () => this.board.spot, tagAt: () => this.board.top, promptAt: () => ({ x: this.board.top.x, y: this.board.top.y - 24 }),
      prompt: () => 'E · Read the board',
      use: () => this.board.open(),
    });
    yield;
    // The map, big and framed on the back wall just left of the door, under its name
    // plate and a brass picture lamp (a glow, not a light: the room has as many lights as
    // it can take). The Glow-Cola advert hangs over the sofa, by the machine.
    const MAP = { gx: 7.0, up: 170, tiles: 1.75, h: 160 };
    decal(scene, 'lobbyMap', 'ne', MAP.tiles, MAP.h, (ctx, w, h) => paintWallMap(ctx, w, h, rand));
    const map = scene.onWall('lobbyMap', 'ne', MAP.gx, MAP.up);
    const lampAt = neWall(MAP.gx, MAP.up + MAP.h / 2 - 11);
    scene.add.image(lampAt.x, lampAt.y + 40, 'glow').setTint(0xffd890).setBlendMode(Phaser.BlendModes.ADD).setScale(0.7, 0.55).setAlpha(0.4).setDepth(-4940);
    scene.add.image(lampAt.x, lampAt.y, 'glow').setTint(0xfff0c0).setBlendMode(Phaser.BlendModes.ADD).setScale(0.26, 0.09).setAlpha(0.7).setDepth(-4939);
    scene.hangPoster('ne', 2.0, 158, 1.7, { fallback: 'posterGlowCola', want: 'glowcola', spot: { x: 2.9, y: 1.45 } });
    scene.interact.add({
      name: 'Map', kind: 'object', shapes: [map], reach: 1.3,
      spot: () => ({ x: MAP.gx, y: 0.85 }),
      prompt: () => 'E · Read the map',
      use: () => openMap('lobby'),
    });
    yield;

    // Between the cap door and the elevator, in the middle under the wall lamp: what to do
    // before going out. The door rolls over part of it when it opens.
    decal(scene, 'lobbyThumb', 'ne', 2.6, 122, paintThumbSign);
    const thumb = scene.onWall('lobbyThumb', 'ne', THUMB, 158), aside = this.aside;
    scene.interact.add({
      name: 'Surface advice', kind: 'object', shapes: [thumb], reach: 0.9, spot: () => ({ x: THUMB, y: 1.3 }),
      available: () => !!this.door && this.door.open < 0.05,
      prompt: () => 'E · Read the advice', quiet: () => aside.speaks('advice'),
      use: () => aside.say('advice', 'Before going out, hold up your thumb. If the cloud is bigger, stay in.', THUMB, 0, 226),
    });
    // Between where the door stops and the elevator: the surface kit.
    put(scene, 'lobbyKit', paintSurfaceKit(1.5, 0.42).c);
    scene.prop('lobbyKit', 15.0, 0.06, 1.5, 0.42, { dy: 10, depth: back(15) });

    // Lost Property, on the left wall behind Reception, between the doorway and the notice board.
    put(scene, 'lobbyLost', paintLostProperty().c);
    const lost = scene.prop('lobbyLost', 0.04, 7.95, LOST.w, LOST.h, { dy: 10, depth: 0.25 });
    let found = 0;
    scene.interact.add({
      name: 'Lost Property', kind: 'object', shapes: [lost], reach: 1.1, spot: () => ({ x: 1.4, y: 8.5 }),
      prompt: () => 'E · Look through it', verb: () => 'Look', quiet: () => aside.speaks('lost'),
      use: () => aside.say('lost', FOUND[found++ % FOUND.length], 0.4, 8.3, 104),
    });
    yield;

    // Along the open front edge, in line with the rug: a low bench facing the cap door, a
    // planter at each end. Low, so nobody is ever hidden by them.
    const bench = this.sliced('lobbyBench', paintWaitingBench(BENCH.w, BENCH.h), 10, BENCH.gx, BENCH.gy, BENCH.w, BENCH.h);
    scene.addSeats('Bench', bench, { x: 10, y: 10.8 }, BENCH_SEATS);
    [-1, 1].forEach((side, i) => {
      const tree = festive && side < 0; // behind the nearest sitter
      put(scene, `lobbyPlanter${i}`, paintPlanter(0.46, rng(31 + i), tree).c);
      const planter = scene.prop(`lobbyPlanter${i}`, RUG.x + side * (BENCH.w / 2 + 0.42) - 0.23, BENCH.gy, 0.46, 0.46, { dy: tree ? 52 : 22 });
      if (tree) this.tree = planter;
    });
  }

  /** Place a long thing (along gx) as slices half a tile wide, each with its own depth. */
  private sliced(key: string, s: { c: HTMLCanvasElement }, pad: number, gx: number, gy: number, fw: number, fh: number) {
    const scene = this.scene;
    if (!scene.textures.exists(key)) put(scene, key, s.c);
    const w = s.c.width, h = s.c.height, ox = fh * HW + pad, oy = h - pad - (fw + fh) * HH;
    const at = iso(gx, gy), n = Math.ceil(fw / 0.5), out: Phaser.GameObjects.Image[] = [];
    for (let k = 0; k < n; k++) {
      const u0 = (k * fw) / n, u1 = ((k + 1) * fw) / n;
      const x0 = k === 0 ? 0 : Math.round(ox + (u0 - fh / 2) * HW), x1 = k === n - 1 ? w : Math.round(ox + (u1 - fh / 2) * HW);
      out.push(scene.add.image(at.x, at.y, key).setOrigin(ox / w, oy / h).setCrop(x0, 0, x1 - x0, h)
        .setDepth(gx + (u0 + u1) / 2 + gy + fh / 2).setPipeline('Light2D'));
    }
    scene.solids.push({ x0: gx, y0: gy, x1: gx + fw, y1: gy + fh });
    return out;
  }

  /** The RAD reading: a little more with the door open, the closer you are. */
  rad(p: { x: number; y: number }) {
    const d2 = (p.x - DOOR.x) ** 2 + p.y ** 2;
    return 0.12 + this.door.open * 2.4 / (d2 + 3) + Math.random() * 0.03;
  }

  update(dt: number, time: number, me: { x: number; y: number }) {
    if (shared) this.door.follow(shared.surface);
    this.scene.crew.surfaceOpen = this.door.opening;
    if (this.tree) {
      const p = iso(me.x, me.y), tree = this.tree;
      const behind = me.x + me.y < tree.depth && Math.abs(p.x - tree.x) < 80 && p.y > tree.y - tree.height;
      tree.setAlpha(Phaser.Math.Linear(tree.alpha, behind ? .32 : 1, 1 - Math.exp(-12 * dt)));
    }
    this.reception.update(dt, me);
    this.corner.update(dt);
    this.aside.update(dt);
    this.board.update(dt);
    // The Glow-Cola machine after a bottle: its window flashes, its line fades.
    const c = this.cola;
    c.flash = Math.max(0, c.flash - dt * 1.6);
    c.glow.setAlpha(0.3 + 0.6 * c.flash);
    if (c.shown > 0 && (c.shown -= dt) <= 0) c.bubble.hidden = true;
    if (!c.bubble.hidden) {
      const cam = this.scene.cameras.main, wv = cam.worldView, z = cam.zoom, p = iso(4.95, 0.4);
      // Beside the machine, at the height of its window: clear of its tag and prompt above it.
      placeSpeech(c.bubble, (p.x + 6 - wv.x) * z, (p.y - 110 - wv.y) * z);
    }
    const d = this.door, was = d.moving;
    const previous = d.open;
    d.update(dt);
    lobbySound()?.gate(previous, d.open, d.gx);
    if (this.air) {
      if (previous === 0 && d.open > 0) {
        for (const side of [-1,1]) this.air.plume(neWall(DOOR.x+side*1.49,DOOR_CY+9),'seal',side);
      }
      if (previous > 0 && d.open === 0) {
        for (const side of [-1,1]) this.air.shower(neWall(DOOR.x+side*.42,6),false);
      }
      this.air.update(dt);
    }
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

    // One wall tube stutters now and then.
    const t = this.tube;
    t.next -= dt;
    if (t.next <= 0 && t.off <= 0) { lobbySound()?.flicker(); t.off = 0.2 + Math.random() * 0.5; t.next = 6 + Math.random() * 10; }
    t.off -= dt;
    const lit = t.off > 0 ? Math.random() < 0.45 : true;
    t.light.base = t.base * (lit ? 1 : 0.7);
    t.halo.setAlpha(lit ? 0.38 : 0.03);
    t.tube.setAlpha(lit ? 1 : 0.1);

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
