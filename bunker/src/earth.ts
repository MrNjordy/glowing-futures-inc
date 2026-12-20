import type Phaser from 'phaser';
import { KEEP, type Pt, canvas, put, rng } from './draw';
import { iso } from './iso';
import { bottleCap } from './mine';
import { PLACES, type Place, placeOf } from './rooms';
import type { BunkerScene } from './BunkerScene';

// The earth a floor is dug into: dark rock between and round its rooms, with a few pipes
// running from one room to another, roots, bottle caps and the odd bone buried in it. Very
// dim, so the rooms stand out, and fading to black further out.
//
// Cheap on purpose: one picture per floor, painted once from the layout (so it follows the
// rooms when they're moved), at under half size, laid under everything. It's the same
// picture in the same place whichever room he's in, so nothing shows as he walks through.

const SCALE = 0.45;      // painted this much smaller than the world
const MARGIN = 640;      // world px of earth round the rooms
const NEAR = 50;         // full strength this close to a room, gone at MARGIN
type P2 = { x: number; y: number };
const at = (p: Place) => p.at!, room = (p: Place) => p.room!;

/** A room as it stands on the screen: its floor and its two back walls, going round (world px of the floor's plan). */
function shapeOf(p: Place): P2[] {
  const { x, y } = at(p), { w, h, wallH } = room(p), q = (gx: number, gy: number, z = 0) => { const s = iso(x + gx, y + gy); return { x: s.x, y: s.y - z }; };
  return [q(0, h), q(0, h, wallH), q(0, 0, wallH), q(w, 0, wallH), q(w, 0), q(w, h)];
}
/** How far a point is from a shape (0 inside it). */
function far(s: P2[], x: number, y: number) {
  let d = Infinity, inside = false;
  for (let i = 0, j = s.length - 1; i < s.length; j = i++) {
    const a = s[j], b = s[i], dx = b.x - a.x, dy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy)));
    d = Math.min(d, Math.hypot(x - a.x - dx * t, y - a.y - dy * t));
    if (a.y > y !== b.y > y && x < a.x + ((y - a.y) / dy) * dx) inside = !inside;
  }
  return inside ? 0 : d;
}

/** Lay the earth under a room (nothing, for a room that's on no plan). */
export function layEarth(scene: BunkerScene): Phaser.GameObjects.Image | undefined {
  const me = placeOf(scene.room.id);
  if (!me?.at) return undefined;
  const places = PLACES.filter((p) => p.floor === me.floor && p.room && p.at), shapes = places.map(shapeOf), all = shapes.flat();
  const x0 = Math.min(...all.map((q) => q.x)) - MARGIN, x1 = Math.max(...all.map((q) => q.x)) + MARGIN;
  const y0 = Math.min(...all.map((q) => q.y)) - MARGIN, y1 = Math.max(...all.map((q) => q.y)) + MARGIN;
  const s = Math.min(SCALE, 4000 / (x1 - x0), 4000 / (y1 - y0)), key = `earth:${me.floor}`;
  if (!scene.textures.exists(key)) { put(scene, key, paint(places, shapes, { x0, y0, w: x1 - x0, h: y1 - y0, s }, me.floor)); KEEP.add(key); }
  // Only this floor's is kept (once the last floor's rooms have gone).
  scene.time.delayedCall(3000, () => { for (const k of scene.textures.getTextureKeys()) if (k.startsWith('earth:') && k !== key) { scene.textures.remove(k); KEEP.delete(k); } });
  const o = iso(me.at.x, me.at.y);
  return scene.add.image(x0 - o.x, y0 - o.y, key).setOrigin(0, 0).setScale(1 / s).setDepth(-30000);
}

function paint(places: Place[], shapes: P2[][], b: { x0: number; y0: number; w: number; h: number; s: number }, floor: number) {
  const rand = rng(977 + floor * 31), { c, ctx } = canvas(b.w * b.s, b.h * b.s);
  ctx.fillStyle = ctx.createPattern(rockTile(rand), 'repeat')!; ctx.fillRect(0, 0, c.width, c.height);
  ctx.setTransform(b.s, 0, 0, b.s, -b.x0 * b.s, -b.y0 * b.s); // from here, in world px of the plan
  const gap = (x: number, y: number) => Math.min(...shapes.map((q) => far(q, x, y)));
  /** Spots in the earth: `n` of them, between `lo` and `hi` px from the nearest room, `apart` from each other. */
  const spots = (n: number, lo: number, hi: number, apart: number) => {
    const out: P2[] = [];
    for (let k = 0; k < n * 60 && out.length < n; k++) {
      const q = { x: b.x0 + rand() * b.w, y: b.y0 + rand() * b.h }, d = gap(q.x, q.y);
      if (d > lo && d < hi && out.every((o) => Math.hypot(o.x - q.x, o.y - q.y) > apart)) out.push(q);
    }
    return out;
  };
  // Big soft patches, lighter and darker, and beds of stone running through, so it doesn't repeat.
  for (let n = 0; n < 60; n++) {
    const x = b.x0 + rand() * b.w, y = b.y0 + rand() * b.h, r = 160 + rand() * 420, col = [[96, 74, 52], [12, 10, 9], [70, 72, 66], [12, 10, 9]][n % 4];
    const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},0.4)`); g.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let n = 0; n < 16; n++) {
    let x = b.x0, y = b.y0 + ((n + rand()) / 16) * b.h; const t = 10 + rand() * 26;
    ctx.strokeStyle = n % 2 ? 'rgba(128,104,76,0.2)' : 'rgba(0,0,0,0.35)'; ctx.lineWidth = t; ctx.beginPath(); ctx.moveTo(x, y);
    while (x < b.x0 + b.w) { x += 90 + rand() * 90; y += (rand() - 0.5) * 70; ctx.lineTo(x, y); } ctx.stroke();
  }
  for (const q of spots(90, 10, 560, 60)) boulder(ctx, q.x, q.y, 16 + rand() * 46, rand);
  for (const q of spots(34, 12, 420, 130)) root(ctx, q.x, q.y, Math.PI / 2 + (rand() - 0.5) * 1.5, 7 + rand() * 6, 130 + rand() * 170, rand);
  for (const run of pipeRuns(places)) { pipe(ctx, run.map(([x, y]) => [x, y]), 17, ['#14100d', '#5c4c3c', '#8e7a60']); pipe(ctx, run.map(([x, y]) => [x + 0.5, y + 0.5]), 8, ['#100e0c', '#3e5a52', '#6a8c80']); }
  for (const q of spots(44, 18, 420, 70)) bottleCap(ctx, q.x, q.y, 10 + rand() * 7, rand() < 0.55, rand() * Math.PI, 0.6 + rand() * 0.4);
  spots(9, 40, 330, 260).forEach((q, i) => bone(ctx, q.x, q.y, rand() * Math.PI, i));

  // Very dim, all of it; where rooms stand, a little darker still (it shows under the ones too far off to see).
  ctx.fillStyle = 'rgba(7,9,8,0.56)'; ctx.fillRect(b.x0, b.y0, b.w, b.h);
  for (const p of places) {
    const { x, y } = at(p), { w, h } = room(p); ctx.fillStyle = 'rgba(4,6,5,0.3)'; ctx.beginPath();
    for (const [gx, gy] of [[0, 0], [w, 0], [w, h], [0, h]]) { const q = iso(x + gx, y + gy); ctx.lineTo(q.x, q.y); } ctx.fill();
  }
  // Fading out, by how far from a room: worked out small, drawn large.
  const m = 24, f = canvas(b.w / m, b.h / m), d = f.ctx.createImageData(f.c.width, f.c.height);
  for (let j = 0; j < f.c.height; j++) for (let i = 0; i < f.c.width; i++) {
    const k = Math.max(0, Math.min(1, 1 - (gap(b.x0 + (i + 0.5) * m, b.y0 + (j + 0.5) * m) - NEAR) / (MARGIN * 0.82 - NEAR)));
    d.data[(j * f.c.width + i) * 4 + 3] = 255 * k * k * (3 - 2 * k);
  }
  f.ctx.putImageData(d, 0, 0);
  ctx.globalCompositeOperation = 'destination-in'; ctx.drawImage(f.c, b.x0, b.y0, f.c.width * m, f.c.height * m);
  return c;
}

/** A square of broken rock that repeats. */
function rockTile(rand: () => number) {
  const n = 512, { c, ctx } = canvas(n, n);
  ctx.fillStyle = '#2c241c'; ctx.fillRect(0, 0, n, n);
  const tones = ['#33291f', '#3c3126', '#261f19', '#40362b', '#2d2721', '#37312a'];
  for (let k = 0; k < 620; k++) {
    const x = rand() * n, y = rand() * n, r = 7 + rand() * 20, m = 5 + Math.floor(rand() * 3), pts: Pt[] = [];
    for (let i = 0; i < m; i++) { const a = (i / m) * Math.PI * 2, rr = r * (0.6 + rand() * 0.5); pts.push([Math.cos(a) * rr * 1.2, Math.sin(a) * rr * 0.8]); }
    const tone = tones[Math.floor(rand() * tones.length)];
    for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) {
      if (x + ox < -40 || x + ox > n + 40 || y + oy < -40 || y + oy > n + 40) continue;
      ctx.fillStyle = tone; ctx.beginPath(); pts.forEach(([a, q]) => ctx.lineTo(x + ox + a, y + oy + q)); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,230,200,0.07)'; ctx.lineWidth = 1; ctx.beginPath(); pts.filter(([, q]) => q < 0).forEach(([a, q]) => ctx.lineTo(x + ox + a, y + oy + q)); ctx.stroke();
    }
  }
  return c;
}

function boulder(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rand: () => number) {
  const n = 7, pts: Pt[] = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, rr = r * (0.7 + rand() * 0.4); pts.push([x + Math.cos(a) * rr * 1.2, y + Math.sin(a) * rr * 0.8]); }
  const draw = (dx: number, dy: number, col: string) => { ctx.fillStyle = col; ctx.beginPath(); pts.forEach(([a, b]) => ctx.lineTo(a + dx, b + dy)); ctx.closePath(); ctx.fill(); };
  draw(4, 6, 'rgba(0,0,0,0.45)'); const v = 52 + rand() * 26; draw(0, 0, `rgb(${v},${v - 6},${v - 14})`);
  ctx.strokeStyle = 'rgba(255,235,205,0.16)'; ctx.lineWidth = 3; ctx.beginPath(); pts.filter(([, b]) => b < y).forEach(([a, b]) => ctx.lineTo(a, b)); ctx.stroke();
}

function root(ctx: CanvasRenderingContext2D, x: number, y: number, dir: number, w: number, len: number, rand: () => number) {
  ctx.lineCap = 'round';
  for (let t = 0; t < len; t += 16) {
    const nx = x + Math.cos(dir) * 16, ny = y + Math.sin(dir) * 16, k = w * (1 - t / len) + 1;
    ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = k + 3; ctx.beginPath(); ctx.moveTo(x + 2, y + 2); ctx.lineTo(nx + 2, ny + 2); ctx.stroke();
    ctx.strokeStyle = '#7a5c3e'; ctx.lineWidth = k; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(nx, ny); ctx.stroke();
    if (w > 3 && rand() < 0.24) root(ctx, nx, ny, dir + (rand() < 0.5 ? -1 : 1) * (0.5 + rand() * 0.6), k * 0.55, (len - t) * 0.6, rand);
    x = nx; y = ny; dir += (rand() - 0.5) * 0.6;
  }
}

/** A long bone, a rib or two, an old boot: nobody's, as far as the company knows. */
function bone(ctx: CanvasRenderingContext2D, x: number, y: number, a: number, kind: number) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.lineCap = 'round';
  const stroke = (col: string, w: number, f: () => void) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); f(); ctx.stroke(); };
  if (kind % 3 === 0) {
    for (const [col, o] of [['rgba(0,0,0,0.5)', 3], ['#cfc4a4', 0]] as const) {
      stroke(col, 10, () => { ctx.moveTo(-30, o); ctx.lineTo(30, o); });
      ctx.fillStyle = col; for (const s of [-1, 1]) for (const t of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 35, t * 6 + o, 8.5, 0, Math.PI * 2); ctx.fill(); }
    }
  } else if (kind % 3 === 1) {
    for (let k = 0; k < 4; k++) stroke('#c4b998', 6 - k, () => ctx.arc(k * 17 - 26, 0, 40 - k * 4, -1.1, 1.1));
  } else {
    ctx.fillStyle = '#5a4230'; ctx.beginPath(); ctx.moveTo(-14, -34); ctx.lineTo(10, -34); ctx.lineTo(12, 4); ctx.quadraticCurveTo(38, 8, 38, 24); ctx.lineTo(-14, 24); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2a1e14'; ctx.fillRect(-16, 22, 55, 7); stroke('#cfc4a4', 2, () => { for (let k = 0; k < 4; k++) { ctx.moveTo(0, -26 + k * 9); ctx.lineTo(12, -23 + k * 9); } });
  }
  ctx.restore();
}

// ---------- pipes from room to room ----------

/** Where the pipes run (tiles of the plan), from under one room to under another, clear of the rest. */
function pipeRuns(places: Place[]): [number, number][][] {
  const box = (p: Place) => ({ x0: at(p).x, y0: at(p).y, x1: at(p).x + room(p).w, y1: at(p).y + room(p).h }), out: [number, number][][] = [];
  const clear = (run: [number, number][], a: Place, b: Place) => run.slice(1).every((q, i) => places.every((p) => {
    if (p === a || p === b) return true;
    const o = box(p), s = run[i]; return Math.max(q[0], s[0]) < o.x0 - 0.5 || Math.min(q[0], s[0]) > o.x1 + 0.5 || Math.max(q[1], s[1]) < o.y0 - 0.5 || Math.min(q[1], s[1]) > o.y1 + 0.5;
  }));
  places.forEach((p, i) => places.slice(i + 1).forEach((q) => {
    const a = box(p), b = box(q), near = Math.max(a.x0, b.x0) - Math.min(a.x1, b.x1) < 2.5 && Math.max(a.y0, b.y0) - Math.min(a.y1, b.y1) < 8;
    if (!near) return;
    const tries: [number, number][][] = [], lo = Math.max(a.x0, b.x0), hi = Math.min(a.x1, b.x1), [up, dn] = a.y0 < b.y0 ? [a, b] : [b, a];
    if (hi - lo > 2 && dn.y0 - up.y1 > 2) { const x = (lo + hi) / 2; tries.push([[x, up.y1 - 1], [x, dn.y0 + 1]]); }     // straight down
    const y = Math.max(a.y1, b.y1) + 1.3, l = a.x0 < b.x0 ? a : b, r = l === a ? b : a;
    tries.push([[l.x1 - 4, l.y1 - 1], [l.x1 - 4, y], [r.x0 + 4, y], [r.x0 + 4, r.y1 - 1]]);                               // round the front
    for (const x of [Math.max(a.x1, b.x1) + 1.5, Math.min(a.x0, b.x0) - 1.5]) tries.push([[x > a.x0 ? a.x1 - 1 : a.x0 + 1, (a.y0 + a.y1) / 2], [x, (a.y0 + a.y1) / 2], [x, (b.y0 + b.y1) / 2], [x > b.x0 ? b.x1 - 1 : b.x0 + 1, (b.y0 + b.y1) / 2]]); // round a side
    const run = tries.find((t) => clear(t, p, q)); if (run) out.push(run);
  }));
  return out;
}

function pipe(ctx: CanvasRenderingContext2D, run: [number, number][], w: number, [dark, mid, hi]: [string, string, string]) {
  const pts = run.map(([x, y]) => iso(x, y)); ctx.lineJoin = 'round'; ctx.lineCap = 'butt';
  for (const [col, lw, dy] of [['rgba(0,0,0,0.5)', w + 6, 7], [dark, w + 3, 0], [mid, w, 0], [hi, w * 0.28, -w * 0.22]] as const) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); pts.forEach((p) => ctx.lineTo(p.x, p.y + dy)); ctx.stroke(); }
  // Flanges along it and at its bends.
  pts.slice(1).forEach((b, i) => {
    const a = pts[i], d = Math.hypot(b.x - a.x, b.y - a.y), ux = (b.x - a.x) / d, uy = (b.y - a.y) / d;
    for (let t = 46; t < d; t += 150) { const x = a.x + ux * t, y = a.y + uy * t; ctx.strokeStyle = dark; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(x - uy * w * 0.8, y + ux * w * 0.8); ctx.lineTo(x + uy * w * 0.8, y - ux * w * 0.8); ctx.stroke(); ctx.strokeStyle = hi; ctx.lineWidth = 4; ctx.stroke(); }
  });
}
