import { lobbySound } from './sound';
import Phaser from 'phaser';
import type { Aside } from './aside';
import { C, text } from './decor';
import { type Pt, canvas, poly, put, rng, standing } from './draw';
import { HH, HW, iso } from './iso';
import { TV, paintStand, paintTV, paintTable } from './lobbyThings';
import type { BunkerScene } from './BunkerScene';

// The Lobby's lounge, on the back-left wall beside the Glow-Cola machine, set like a
// stage: a rounded red leather sofa against the wall facing into the room, the old wooden
// TV on a low stand against the left wall showing the company test card, a red two-seater
// facing it across a small table with a magazine and the radio on it, a worn teal rug, and a standing lamp
// beside the sofa: the one warm pool of light in the room. It leaves the walk from the
// left doorway to the rug clear, and the door's track.
// The sofas, the lamp and the rug are drawn here; the table, TV and stand are in
// src/lobbyThings.ts. None of it needs the bought pack.

const FT = 70;
const SEAM = 'rgba(24,6,5,0.6)';
/** u along gx, v along gy. The sofa runs along gx and faces +gy, into the room. */
const SOFA = { gx: 0.8, gy: 0.15, depth: 0.85, len: 2.4, pad: 16, tall: 70 };
const RUG = { gx: 0.75, gy: 1.65, fw: 3.7, fh: 1.75 };
const LAMP = { gx: 0.3, gy: 0.3, f: 0.36, h: 118 };   // in the corner, by the sofa's end
const TABLE = { gx: 1.65, gy: 2.15, fw: 0.92, fh: 0.65 };
/** The two-seater, facing the TV (-gx), its back to us. */
const SEAT = { gx: 3.35, gy: 1.8, depth: 0.8, len: 1.5, pad: 16, tall: 70 };
const STAND = { gx: 0.05, gy: 1.95, fw: 0.5, fh: 0.9 };   // against the left wall

const CHOICES = ['You take the red one. It tastes of green.', 'You take the blue one. It also tastes of green.', 'You put them both back. Management noticed.'];

/** A rounded rectangle on a face that looks along +u (it runs along -v on screen). */
function faceU(ctx: CanvasRenderingContext2D, P: (u: number, v: number, z?: number) => Pt, u: number, v0: number, v1: number, z0: number, z1: number, fill: string | CanvasGradient, r = 5) {
  const [x, y] = P(u, v1, z1);
  ctx.save(); ctx.setTransform(HW / FT, -HH / FT, 0, 1, x, y);
  ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(0, 0, (v1 - v0) * FT, z1 - z0, r); ctx.fill();
  ctx.strokeStyle = SEAM; ctx.lineWidth = 1; ctx.stroke();
  ctx.restore();
}
/** The same on a face looking along +v (it runs along +u on screen). */
function faceV(ctx: CanvasRenderingContext2D, P: (u: number, v: number, z?: number) => Pt, v: number, u0: number, u1: number, z0: number, z1: number, fill: string | CanvasGradient, r = 5) {
  const [x, y] = P(u0, v, z1);
  ctx.save(); ctx.setTransform(HW / FT, HH / FT, 0, 1, x, y);
  ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(0, 0, (u1 - u0) * FT, z1 - z0, r); ctx.fill();
  ctx.strokeStyle = SEAM; ctx.lineWidth = 1; ctx.stroke();
  ctx.restore();
}
/** A soft, plump block: a top with rounded corners and its two visible faces. */
function plump(ctx: CanvasRenderingContext2D, P: (u: number, v: number, z?: number) => Pt, u0: number, v0: number, u1: number, v1: number, z0: number, z1: number, col: [string, string, string], r = 6) {
  faceV(ctx, P, v1, u0, u1, z0, z1, col[1], r);
  faceU(ctx, P, u1, v0, v1, z0, z1, col[2], r);
  // Round the actual outline so the cushion doesn't overhang its base like a board.
  ctx.save();
  const top = [P(u0,v0,z1), P(u1,v0,z1), P(u1,v1,z1), P(u0,v1,z1)];
  ctx.beginPath(); ctx.moveTo(...P(u0,(v0+v1)/2,z1));
  for (let i = 0; i < 4; i++) ctx.arcTo(...top[i], ...top[(i+1)%4], r * .65);
  ctx.closePath(); ctx.fillStyle = col[0]; ctx.fill();
  const sheen = ctx.createLinearGradient(...top[3], ...top[1]);
  sheen.addColorStop(0, 'rgba(255,165,117,.18)');
  sheen.addColorStop(.42, 'rgba(255,172,113,.04)');
  sheen.addColorStop(1, 'rgba(40,8,5,.26)');
  ctx.fillStyle = sheen; ctx.fill();
  // A dark seam round the top, and a light edge where it catches the lamp.
  ctx.lineWidth = 1; ctx.strokeStyle = SEAM; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,200,170,0.32)'; ctx.beginPath();
  ctx.moveTo(...P(u0+.07,v1,z1)); ctx.lineTo(...P(u1-.07,v1,z1)); ctx.stroke();
  ctx.restore();
}
function stitches(ctx: CanvasRenderingContext2D, pts: Pt[]) {
  ctx.save(); ctx.strokeStyle = 'rgba(240,200,170,0.55)'; ctx.lineWidth = 0.8; ctx.setLineDash([1.5, 1.5]);
  ctx.beginPath(); for (const [x, y] of pts) ctx.lineTo(x, y); ctx.closePath(); ctx.stroke(); ctx.restore();
}

/** Broad roll of leather over an arm or back. The end facing us has its own piping. */
function roll(ctx: CanvasRenderingContext2D, start: Pt, end: Pt, radius: number, dark = false) {
  const length = Math.hypot(end[0] - start[0], end[1] - start[1]);
  const nx = (end[1] - start[1]) / length * radius, ny = (start[0] - end[0]) / length * radius;
  const side = ny > 0 ? -1 : 1;
  const g = ctx.createLinearGradient(start[0] + side * nx, start[1] + side * ny, start[0] - side * nx, start[1] - side * ny);
  g.addColorStop(0, '#5c1e1a'); g.addColorStop(.2, dark ? '#a44134' : '#cf6046');
  g.addColorStop(.43, dark ? '#812c25' : '#a73c30'); g.addColorStop(1, '#411311');
  ctx.save(); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(...start); ctx.lineTo(...end);
  ctx.strokeStyle = '#371211'; ctx.lineWidth = 2 * radius + 2; ctx.stroke();
  ctx.strokeStyle = g; ctx.lineWidth = 2 * radius; ctx.stroke();
  const [x,y] = end;
  const cap = ctx.createRadialGradient(x-2,y-3,1,x,y,radius);
  cap.addColorStop(0, dark ? '#8a3429' : '#bc4c37'); cap.addColorStop(1,'#641f1a');
  ctx.beginPath(); ctx.ellipse(x,y,radius*.84,radius,0,0,Math.PI*2);
  ctx.fillStyle = cap; ctx.fill(); ctx.strokeStyle = SEAM; ctx.lineWidth = 1.3; ctx.stroke();
  ctx.beginPath(); ctx.arc(x,y,radius*.6,Math.PI,Math.PI*1.58);
  ctx.strokeStyle = 'rgba(255,190,138,.45)'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
}

/** The sofa: rounded, dark red worn leather, plump cushions, short wooden legs; it faces +v. */
function paintSofa(rand: () => number) {
  const D = SOFA.depth, L = SOFA.len, s = standing(L, D, SOFA.tall, SOFA.pad), { ctx, P } = s;
  // Its shadow, right under it, darkest under the legs.
  poly(ctx, [P(0.0, 0.0), P(L + 0.03, 0.0), P(L + 0.05, D + 0.06), P(0.02, D + 0.06)], 'rgba(0,0,0,0.32)');
  const leg = (u: number, v: number) => {
    const [x, y] = P(u, v, 0);
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.ellipse(x, y, 4, 2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3a2210'; ctx.beginPath(); ctx.moveTo(x - 2.5, y - 10); ctx.lineTo(x + 2.5, y - 10); ctx.lineTo(x + 1.2, y); ctx.lineTo(x - 1.2, y); ctx.fill();
    ctx.fillStyle = '#c9963c'; ctx.fillRect(x - 1.2, y - 1.5, 2.4, 1.5);
  };
  leg(0.12, 0.12); leg(L - 0.12, 0.12);
  // Each part its own tone, so they read apart: the back darkest, the arms mid, the seat
  // cushions lightest on top.
  const back: [string, string, string] = ['#4c1815', '#3a120f', '#2a0c0a'];
  const arm: [string, string, string] = ['#8a3128', '#5e201b', '#451714'];
  const seat: [string, string, string] = ['#9c3a2e', '#6e2520', '#521b18'];
  const base: [string, string, string] = ['#3e1411', '#30100d', '#240b09'];
  plump(ctx, P, 0.05, 0.0, L - 0.05, 0.3, 10, 57, back, 8);
  roll(ctx,P(.16,.15,55),P(L-.16,.15,55),8,true);
  plump(ctx, P, 0.0, 0.08, 0.36, D - 0.05, 10, 34, arm, 6);
  roll(ctx,P(.17,.18,35),P(.17,D-.08,35),10);
  plump(ctx, P, 0.3, 0.25, L - 0.3, D - 0.02, 10, 22, base, 4);
  const half = (L - 0.6) / 2;
  for (let k = 0; k < 2; k++) {
    const u0 = 0.33 + k * half, u1 = u0 + half - 0.03;
    // A back cushion, then the seat cushion in front of it.
    const mid = (u0 + u1) / 2;
    const pad = ctx.createLinearGradient(0,0,0,31);
    pad.addColorStop(0,'#b34c39'); pad.addColorStop(.38,'#913327'); pad.addColorStop(1,'#461411');
    faceV(ctx,P,.34,u0,u1,25,56,pad,8);
    for (const u of [mid-.17,mid+.17]) {
      const [x,y] = P(u,.34,44);
      const tuck = ctx.createRadialGradient(x,y,0,x,y,6);
      tuck.addColorStop(0,'#3b0e0c'); tuck.addColorStop(1,'rgba(61,14,12,0)');
      ctx.fillStyle = tuck; ctx.fillRect(x-6,y-6,12,12);
      ctx.fillStyle = '#c65b46'; ctx.beginPath(); ctx.arc(x,y+1,1.8,0,Math.PI*2); ctx.fill();
      ctx.fillStyle = '#461211'; ctx.beginPath(); ctx.arc(x,y,1.6,0,Math.PI*2); ctx.fill();
    }
    plump(ctx, P, u0, 0.36, u1, D, 17, 29, seat, 8);
    const [cx, cy] = P((u0 + u1) / 2, 0.62, 29), g = ctx.createRadialGradient(cx, cy, 1, cx, cy, 24);
    g.addColorStop(0, 'rgba(255,190,160,0.16)'); g.addColorStop(1, 'rgba(255,190,160,0)');
    ctx.fillStyle = g; ctx.fillRect(cx - 24, cy - 24, 48, 48);
    stitches(ctx, [P(u0 + 0.06, 0.42, 29), P(u1 - 0.06, 0.42, 29), P(u1 - 0.04, D - 0.05, 29), P(u0 + 0.04, D - 0.05, 29)]);
    if (k === 0) {
      // The neat patch, stitched on.
      const pts = [P(u0 + 0.25, 0.55, 29.2), P(u0 + 0.5, 0.55, 29.2), P(u0 + 0.5, 0.75, 29.2), P(u0 + 0.25, 0.75, 29.2)];
      poly(ctx, pts, '#7a3026'); stitches(ctx, pts);
    }
  }
  plump(ctx, P, L - 0.36, 0.08, L, D - 0.05, 10, 34, arm, 6);
  roll(ctx,P(L-.17,.18,35),P(L-.17,D-.08,35),10);
  leg(0.1, D - 0.1); leg(L - 0.1, D - 0.1);
  for (let n = 0; n < 40; n++) { // pale cracked leather on the arms and the seat fronts
    const v = 0.1 + rand() * (D - 0.15), u = rand() < 0.5 ? L - 0.3 + rand() * 0.25 : rand() * L, z = 12 + rand() * 20;
    const [x, y] = P(u, v, z);
    ctx.fillStyle = `rgba(230,170,140,${0.1 + rand() * 0.15})`; ctx.fillRect(x, y, 1 + rand() * 2.5, 0.8);
  }
  return s;
}

/** The two-seater: the same leather, facing -u; we see its back and its near arm. */
function paintLoveseat(rand: () => number, backOnly = false) {
  const D = SEAT.depth, L = SEAT.len, s = standing(D, L, SEAT.tall, SEAT.pad), { ctx, P } = s;
  if (!backOnly) poly(ctx, [P(0.0, 0.0), P(D + 0.05, 0.0), P(D + 0.05, L + 0.05), P(0.0, L + 0.05)], 'rgba(0,0,0,0.32)');
  const leg = (u: number, v: number) => { const [x, y] = P(u, v, 0); ctx.fillStyle = '#3a2210'; ctx.beginPath(); ctx.moveTo(x - 2.5, y - 9); ctx.lineTo(x + 2.5, y - 9); ctx.lineTo(x + 1.2, y); ctx.lineTo(x - 1.2, y); ctx.fill(); ctx.fillStyle = '#c9963c'; ctx.fillRect(x - 1.2, y - 1.5, 2.4, 1.5); };
  if (!backOnly) leg(0.1, 0.1);
  const R = ['#6a2420', '#521b18', '#3c1412'] as [string, string, string], Rd = ['#5a1e1a', '#461714', '#341110'] as [string, string, string];
  // Far arm, seat base, the two cushions, then the back (nearest us) and the near arm.
  if (!backOnly) { plump(ctx, P, 0.0, 0.0, D, 0.32, 10, 34, R, 6); roll(ctx,P(D-.17,.16,35),P(.09,.16,35),9); plump(ctx, P, 0.02, 0.3, D - 0.25, L - 0.3, 9, 22, Rd, 4); }
  const half = (L - 0.6) / 2;
  if (!backOnly) for (let k = 0; k < 2; k++) {
    const v0 = 0.32 + k * half, v1 = v0 + half - 0.03;
    plump(ctx, P, 0.0, v0, D - 0.28, v1, 20, 29, R, 8);
    stitches(ctx, [P(0.04, v0 + 0.04, 29), P(D - 0.32, v0 + 0.04, 29), P(D - 0.32, v1 - 0.04, 29), P(0.04, v1 - 0.04, 29)]);
  }
  plump(ctx, P, D - 0.3, 0.05, D, L - 0.05, 12, 54, Rd, 7);
  roll(ctx,P(D-.15,.15,53),P(D-.15,L-.15,53),8,true);
  // Buttoned back: two rows of buttons and the seams between the seats.
  for (let k = 0; k < 2; k++) for (const z of [24, 38]) for (let i = 0; i < 2; i++) {
    const [x, y] = P(D, 0.32 + k * half + (i + 0.5) * half / 2, z);
    ctx.fillStyle = 'rgba(238,129,92,.5)'; ctx.beginPath(); ctx.arc(x, y+1, 1.7, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#2a0c0a'; ctx.beginPath(); ctx.arc(x, y, 1.3, 0, Math.PI * 2); ctx.fill();
  }
  plump(ctx, P, 0.0, L - 0.32, D, L, 10, 34, R, 6);
  roll(ctx,P(D-.17,L-.16,35),P(.09,L-.16,35),9);
  if (backOnly) return s;
  leg(D - 0.1, 0.1); leg(0.1, L - 0.1); leg(D - 0.1, L - 0.1);
  for (let n = 0; n < 24; n++) {
    const u = rand() * D, v = L - 0.3 + rand() * 0.28, [x, y] = P(u, v, 14 + rand() * 18);
    ctx.fillStyle = `rgba(230,170,140,${0.1 + rand() * 0.15})`; ctx.fillRect(x, y, 1 + rand() * 2.5, 0.8);
  }
  return s;
}

/** The standing lamp: a brass pole, a three-legged foot and a warm cream cone shade. */
function paintLamp() {
  const F = LAMP.f, s = standing(F, F, LAMP.h + 20, 14), { ctx, P } = s;
  const [bx, by] = P(F / 2, F / 2), [tx, ty] = P(F / 2, F / 2, LAMP.h - 22);
  ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.ellipse(bx, by, 10, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#6a4a1a'; ctx.lineWidth = 2;
  for (const a of [0.4, 2.5, 4.6]) { ctx.beginPath(); ctx.moveTo(bx, by - 10); ctx.lineTo(bx + Math.cos(a) * 9, by + Math.sin(a) * 5); ctx.stroke(); }
  const g = ctx.createLinearGradient(bx - 2, 0, bx + 2, 0);
  g.addColorStop(0, '#f4d27a'); g.addColorStop(1, '#8a6018');
  ctx.strokeStyle = g; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(bx, by - 8); ctx.lineTo(tx, ty); ctx.stroke();
  // The shade, lit from inside: brighter at the rim.
  const sy = ty - 2, sg = ctx.createLinearGradient(0, sy - 18, 0, sy + 6);
  sg.addColorStop(0, '#e8d2a4'); sg.addColorStop(1, '#fff1cc');
  ctx.fillStyle = sg; ctx.beginPath(); ctx.moveTo(tx - 7, sy - 18); ctx.lineTo(tx + 7, sy - 18); ctx.lineTo(tx + 15, sy + 4); ctx.lineTo(tx - 15, sy + 4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff6dc'; ctx.beginPath(); ctx.ellipse(tx, sy + 4, 15, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = C.gold; ctx.fillRect(tx - 15, sy + 2, 30, 1.5);
  ctx.fillStyle = 'rgba(150,100,50,0.25)'; ctx.fillRect(tx + 3, sy - 12, 3, 4); // an old scorch mark
  return s;
}

/** The small rug: worn teal, a cream border, gold fringe at the ends, thin where feet go. */
function paintRug(rand: () => number) {
  const { fw, fh } = RUG, s = standing(fw, fh, 4, 10), { ctx, P } = s;
  const q = (u0: number, v0: number, u1: number, v1: number, col: string) => poly(ctx, [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)], col);
  q(0, 0, fw, fh, '#2f6c61');
  q(0.1, 0.1, fw - 0.1, fh - 0.1, C.cream);
  q(0.16, 0.16, fw - 0.16, fh - 0.16, '#255e54');
  // A row of diamonds down the middle.
  for (let k = 0; k < 5; k++) {
    const u = 0.45 + k * ((fw - 0.9) / 4), v = fh / 2;
    poly(ctx, [P(u - 0.18, v), P(u, v - 0.28), P(u + 0.18, v), P(u, v + 0.28)], k % 2 ? '#c99040' : '#3e8a7c');
  }
  // Fringe on the two short ends.
  ctx.strokeStyle = '#d8b060'; ctx.lineWidth = 1;
  for (let i = 0; i <= 26; i++) for (const u of [0, fw]) {
    const v = (i / 26) * fh, [x, y] = P(u, v), d = u ? 1 : -1;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + d * (3 + rand() * 3), y + d * (2 + rand() * 2)); ctx.stroke();
  }
  // Worn thin in front of the sofa and under the chairs.
  for (let n = 0; n < 90; n++) {
    const u = rand() < 0.6 ? rand() * 0.9 : rand() * fw, v = rand() * fh, [x, y] = P(u, v);
    ctx.fillStyle = `rgba(200,210,190,${0.06 + rand() * 0.1})`; ctx.beginPath(); ctx.ellipse(x, y, 2 + rand() * 6, 1 + rand() * 3, 0, 0, Math.PI * 2); ctx.fill();
  }
  return s;
}

/** The TV with the company test card on its screen: a few frames for the flicker. */
function makeTV(scene: Phaser.Scene, logo: HTMLImageElement | null) {
  // Three channels: the test card (frames 0-3), the stand-by card (4-7), and off (8).
  const frames = 9, all = Array.from({ length: frames }, (_, f) => {
    const card = canvas(40, 36), g = card.ctx;
    if (f === 8) {          // off: the dark glass
      g.fillStyle = '#1c2422'; g.fillRect(0, 0, 40, 36);
    } else if (f >= 4) {    // please stand by: the company teal, the logo, gold letters
      g.fillStyle = '#1f4a44'; g.fillRect(0, 0, 40, 36);
      g.strokeStyle = C.gold; g.lineWidth = 1; g.strokeRect(1.5, 1.5, 37, 33);
      if (logo) { g.save(); g.beginPath(); g.arc(20, 12, 7, 0, Math.PI * 2); g.clip(); g.drawImage(logo, 13, 5, 14, 14); g.restore(); }
      text(g, 'PLEASE', 20, 24, 5.2, '#f2e6c6'); text(g, 'STAND BY', 20, 30.5, 5.2, C.gold);
      g.fillStyle = 'rgba(255,255,255,0.16)'; g.fillRect(0, ((f - 4) * 9) % 36, 40, 4);
    } else {
      g.fillStyle = '#7d9a98'; g.fillRect(0, 0, 40, 36);
      g.strokeStyle = 'rgba(240,250,245,0.5)'; g.lineWidth = 1;
      for (let x = 4; x < 40; x += 6) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 36); g.stroke(); }
      for (let y = 3; y < 36; y += 6) { g.beginPath(); g.moveTo(0, y); g.lineTo(40, y); g.stroke(); }
      ['#f2f2f2', '#f0d040', '#40d0d0', '#40c040', '#d040d0', '#d04040', '#3040d0'].forEach((col, i) => { g.fillStyle = col; g.fillRect(2 + i * 5.2, 29, 5.2, 5); });
      g.fillStyle = C.teal; g.beginPath(); g.arc(20, 15, 11, 0, Math.PI * 2); g.fill();
      if (logo) { g.save(); g.beginPath(); g.arc(20, 15, 10, 0, Math.PI * 2); g.clip(); g.drawImage(logo, 7, 2, 26, 26); g.restore(); }
      g.strokeStyle = '#f2f2f2'; g.lineWidth = 1.2; g.beginPath(); g.arc(20, 15, 11, 0, Math.PI * 2); g.stroke();
      // The picture rolls and flutters: a bright bar in a different place on each frame.
      g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(0, (f * 11) % 36, 40, 5);
      g.fillStyle = `rgba(20,40,40,${0.06 * f})`; g.fillRect(0, 0, 40, 36);
    }
    return paintTV(card.c);
  });
  const w = all[0].c.width, h = all[0].c.height, { c, ctx } = canvas(w * frames, h);
  all.forEach((s, f) => ctx.drawImage(s.c, f * w, 0));
  put(scene, 'lobbyTV', c);
  const tex = scene.textures.get('lobbyTV');
  for (let f = 0; f < frames; f++) tex.add(f, 0, f * w, 0, w, h);
  const [ox, oy] = all[0].P(0, 0);
  return { ox: ox / w, oy: oy / h };
}

export class WaitingCorner {
  private tv: { img: Phaser.GameObjects.Image; glow: Phaser.GameObjects.Image; spill: Phaser.GameObjects.Image; next: number; channel: number };

  constructor(scene: BunkerScene, logo: HTMLImageElement | null, aside: Aside) {
    const rand = rng(57);
    // The rug first, flat on the floor (over the big floor, under everything standing).
    put(scene, 'lobbySmallRug', paintRug(rand).c);
    const r = iso(RUG.gx, RUG.gy);
    scene.add.image(r.x, r.y, 'lobbySmallRug').setOrigin((RUG.fh * HW + 10) / ((RUG.fw + RUG.fh) * HW + 20), (4 + 10) / ((RUG.fw + RUG.fh) * HH + 24))
      .setDepth(-8990).setPipeline('Light2D');

    // The sofa, cut along its length, so he can pass either end.
    const sofa = paintSofa(rand);
    put(scene, 'lobbySofa', sofa.c);
    const w = sofa.c.width, h = sofa.c.height, ox = SOFA.depth * HW + SOFA.pad, oy = SOFA.tall + SOFA.pad, at = iso(SOFA.gx, SOFA.gy), n = 5, slices: Phaser.GameObjects.Image[] = [];
    for (let k = 0; k < n; k++) {
      const u0 = (k * SOFA.len) / n, u1 = ((k + 1) * SOFA.len) / n;
      const xl = k === 0 ? 0 : Math.round(ox + (u0 - SOFA.depth / 2) * HW), xr = k === n - 1 ? w : Math.round(ox + (u1 - SOFA.depth / 2) * HW);
      slices.push(scene.add.image(at.x, at.y, 'lobbySofa').setOrigin(ox / w, oy / h).setCrop(xl, 0, xr - xl, h)
        .setDepth(SOFA.gx + (u0 + u1) / 2 + SOFA.gy + SOFA.depth / 2).setPipeline('Light2D'));
    }
    scene.addSeats('Sofa', slices, { x: 1.5, y: 1.45 }, [0.75, 1.62].map((u) => ({
      x: SOFA.gx + u, y: 0.62, z: 29, face: 'SW' as const, knees: { x: 0, y: 0.36 }, depth: SOFA.gx + u + 1.3, shins: SOFA.gx + u + 1.29 })));
    scene.solids.push({ x0: SOFA.gx, y0: SOFA.gy, x1: SOFA.gx + SOFA.len, y1: SOFA.gy + SOFA.depth });

    // The lamp beside it, and its soft warm pool (a real light, so it warms the sofa too).
    put(scene, 'lobbyLamp', paintLamp().c);
    scene.prop('lobbyLamp', LAMP.gx, LAMP.gy, LAMP.f, LAMP.f, { dy: 14 });
    const lf = iso(LAMP.gx + LAMP.f / 2, LAMP.gy + LAMP.f / 2);
    scene.addLamp({ x: lf.x, y: lf.y - LAMP.h }, { x: lf.x + 30, y: lf.y + 40 }, 0xffb45a,
      { radius: 260, intensity: 0.4, pool: 1.3, poolAlpha: 0.06, halo: false, steady: true });
    scene.add.image(lf.x, lf.y - LAMP.h + 4, 'glow').setTint(0xffc070).setBlendMode(Phaser.BlendModes.ADD).setScale(0.32, 0.22).setAlpha(0.55).setDepth(LAMP.gx + LAMP.gy + 1);

    // The two-seater facing the TV, cut along its length like the sofa.
    const seat = paintLoveseat(rand);
    put(scene, 'lobbyLoveseat', seat.c);
    {
      const w = seat.c.width, h = seat.c.height, ox = SEAT.len * HW + SEAT.pad, oy = SEAT.tall + SEAT.pad, at = iso(SEAT.gx, SEAT.gy), n = 3, slices: Phaser.GameObjects.Image[] = [];
      for (let k = 0; k < n; k++) {
        const v0 = (k * SEAT.len) / n, v1 = ((k + 1) * SEAT.len) / n;
        const xr = k === 0 ? w : Math.round(ox + (SEAT.depth / 2 - v0) * HW), xl = k === n - 1 ? 0 : Math.round(ox + (SEAT.depth / 2 - v1) * HW);
        slices.push(scene.add.image(at.x, at.y, 'lobbyLoveseat').setOrigin(ox / w, oy / h).setCrop(xl, 0, xr - xl, h)
          .setDepth(SEAT.gx + SEAT.depth / 2 + SEAT.gy + (v0 + v1) / 2).setPipeline('Light2D'));
      }
      // He looks at the TV: from here we see his head and shoulders over its back, which is drawn again in front of him.
      put(scene, 'lobbyLoveseatBack', paintLoveseat(rand, true).c);
      const deep = SEAT.gx + SEAT.depth / 2 + SEAT.gy + SEAT.len;
      const over = scene.add.image(at.x, at.y, 'lobbyLoveseatBack').setOrigin(ox / w, oy / h).setDepth(deep + 0.02).setPipeline('Light2D').setVisible(false);
      scene.addSeats('Two-seater', slices, { x: 3.75, y: 3.75 }, [1.0, 0.5].map((v) => ({
        x: SEAT.gx + 0.28, y: SEAT.gy + v, z: 29, face: 'NW' as const, knees: { x: -0.32, y: 0 }, depth: deep + 0.005 + v * 0.01, shins: deep + 0.005, over })));
      scene.solids.push({ x0: SEAT.gx, y0: SEAT.gy, x1: SEAT.gx + SEAT.depth, y1: SEAT.gy + SEAT.len });
    }
    // On the table: a magazine, the radio, and two Glow-Colas, one red and one blue.
    put(scene, 'lobbyTable', paintTable(TABLE.fw, TABLE.fh).c);
    const table = scene.prop('lobbyTable', TABLE.gx, TABLE.gy, TABLE.fw, TABLE.fh, { dy: 10 });
    let picked = 0;
    scene.interact.add({
      name: 'Two Glow-Colas', kind: 'object', shapes: [table], spot: () => ({ x: 2.1, y: 3.45 }), reach: 0.85,
      prompt: () => 'E · Choose one', verb: () => 'Choose', quiet: () => aside.speaks('colas'),
      use: () => aside.say('colas', CHOICES[picked++ % CHOICES.length], TABLE.gx + 0.7, TABLE.gy + 0.2, 62),
    });

    // The TV on its low stand against the left wall, facing the armchair and the sofa,
    // the company test card flickering on its screen and its light on the floor.
    put(scene, 'lobbyStand', paintStand(STAND.fw, STAND.fh).c);
    const stand = scene.prop('lobbyStand', STAND.gx, STAND.gy, STAND.fw, STAND.fh, { dy: 10 });
    const o = makeTV(scene, logo), tvAt = iso(STAND.gx + 0.05, STAND.gy + 0.06);
    const img = scene.add.image(tvAt.x, tvAt.y - 27, 'lobbyTV', 0).setOrigin(o.ox, o.oy).setDepth(stand.depth + 0.01).setPipeline('Light2D');
    const f = iso(STAND.gx + STAND.fw + 0.6, STAND.gy + STAND.fh / 2);
    const spill = scene.add.image(f.x, f.y, 'glow').setTint(0xbfe0ff).setBlendMode(Phaser.BlendModes.ADD).setScale(0.7, 0.4).setAlpha(0.18).setDepth(-8000);
    const face = iso(STAND.gx + 0.05 + TV.w, STAND.gy + 0.06 + TV.h * 0.6);
    const glow = scene.add.image(face.x, face.y - 27 - TV.tall * 0.55, 'glow').setTint(0xcfe8ff).setBlendMode(Phaser.BlendModes.ADD)
      .setScale(0.3, 0.24).setAlpha(0.3).setDepth(stand.depth + 0.02);
    this.tv = { img, glow, spill, next: 0, channel: 0 };
    // E: the next channel (the test card, please stand by, off).
    scene.interact.add({
      name: 'TV', kind: 'object', shapes: [img], spot: () => ({ x: 1.15, y: 3.15 }), reach: 1.3,
      prompt: () => (this.tv.channel === 2 ? 'E · Turn on the TV' : 'E · Change channel'), verb: () => (this.tv.channel === 2 ? 'Turn on' : 'Change'),
      use: () => { const t = this.tv; t.channel = (t.channel + 1) % 3; lobbySound()?.television(t.channel, true); t.next = 0; },
    });
  }

  update(dt: number) {
    const t = this.tv;
    lobbySound()?.television(t.channel);
    t.next -= dt;
    if (t.next > 0) return;
    t.next = 0.06 + Math.random() * 0.25;
    const a = t.channel === 2 ? 0 : 0.7 + Math.random() * 0.3;
    t.img.setFrame(t.channel === 2 ? 8 : t.channel * 4 + Math.floor(Math.random() * 4));
    t.spill.setAlpha(0.18 * a); t.glow.setAlpha(0.3 * a);
  }
}
