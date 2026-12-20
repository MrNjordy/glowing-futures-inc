import { C, decal, text } from './decor';
import { HH, HW, iso } from './iso';
import { type Pt, canvas, put } from './draw';
import type { BunkerScene } from './BunkerScene';

// Drawing helpers shared by the rooms of the Works (rail, hydro, reactor, cooling).

export const FT = 70, U = 100;
export type Ctx = CanvasRenderingContext2D;

/** A room's floor, drawn flat at 100 units a tile and laid on the grid. `lit`: by the room's lamps. */
export function layFloor(scene: BunkerScene, key: string, W: number, H: number, draw: (ctx: Ctx) => void, depth = -10000, lit = true) {
  const { c, ctx } = canvas((W + H) * HW, (W + H) * HH);
  ctx.setTransform(HW / U, HH / U, -HW / U, HH / U, H * HW, 0);
  ctx.beginPath(); ctx.rect(0, 0, W * U, H * U); ctx.clip();
  draw(ctx); put(scene, key, c);
  const img = scene.add.image(iso(0, H).x, 0, key).setOrigin(0, 0).setDepth(depth);
  return lit ? img.setPipeline('Light2D') : img;
}

/** One of a room's back walls, drawn flat (`len` tiles long, 70 px a tile), standing in its place. */
export function raiseWall(scene: BunkerScene, key: string, wall: 'ne' | 'nw', len: number, h: number, draw: (ctx: Ctx, w: number, h: number) => void, o: { depth?: number; lit?: boolean } = {}) {
  decal(scene, key, wall, len, h, draw);
  const img = scene.add.image(wall === 'ne' ? 0 : iso(0, len).x, -h, key).setOrigin(0, 0).setDepth(o.depth ?? -5000);
  return o.lit === false ? img : img.setPipeline('Light2D');
}

/** Something long lying along gx, cut in slices so each sorts on its own against him. `s` is drawn by `standing(fw, fh, tall, pad)`.
 *  `wall`: it's fixed to that wall, so it sinks and rises with it. */
export function longProp(scene: BunkerScene, key: string, s: { c: HTMLCanvasElement }, gx: number, gy: number, fw: number, fh: number, tall: number, pad: number, wall?: 'ne') {
  put(scene, key, s.c);
  const { width: w, height: h } = s.c, ox = fh * HW + pad, oy = tall + pad, at = iso(gx, gy), n = Math.ceil(fw / 0.5);
  for (let k = 0; k < n; k++) {
    const u0 = (k * fw) / n, u1 = ((k + 1) * fw) / n;
    const x0 = k ? Math.round(ox + (u0 - fh / 2) * HW) : 0, x1 = k < n - 1 ? Math.round(ox + (u1 - fh / 2) * HW) : w;
    scene.add.image(at.x, at.y, key).setOrigin(ox / w, oy / h).setCrop(x0, 0, x1 - x0, h).setDepth(gx + (u0 + u1) / 2 + gy + fh / 2).setPipeline('Light2D').setName(wall ?? '');
  }
  scene.solids.push({ x0: gx, y0: gy, x1: gx + fw, y1: gy + fh });
}

/** A pipe seen side on, from (x0, y) to (x1, y), `d` thick: shaded round, with flanges. */
export function sidePipe(ctx: Ctx, x0: number, x1: number, y: number, d: number, [dark, mid, hi]: [string, string, string], every = 150) {
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x0, y + d * 0.35, x1 - x0, d * 0.9);
  const g = ctx.createLinearGradient(0, y - d / 2, 0, y + d / 2);
  g.addColorStop(0, mid); g.addColorStop(0.25, hi); g.addColorStop(0.55, mid); g.addColorStop(1, dark);
  ctx.fillStyle = g; ctx.fillRect(x0, y - d / 2, x1 - x0, d);
  for (let x = x0 + every * 0.4; x < x1 - 6; x += every) flange(ctx, x, y, d, dark, hi);
}
function flange(ctx: Ctx, x: number, y: number, d: number, dark: string, hi: string) {
  ctx.fillStyle = dark; ctx.fillRect(x - 5, y - d / 2 - 4, 10, d + 8); ctx.fillStyle = hi; ctx.fillRect(x - 5, y - d / 2 - 4, 2.5, d + 8);
}
/** The same, going down the wall at `x`. */
export function downPipe(ctx: Ctx, x: number, y0: number, y1: number, d: number, [dark, mid, hi]: [string, string, string], every = 120) {
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x - d / 2 + 5, y0, d, y1 - y0);
  const g = ctx.createLinearGradient(x - d / 2, 0, x + d / 2, 0);
  g.addColorStop(0, mid); g.addColorStop(0.28, hi); g.addColorStop(0.6, mid); g.addColorStop(1, dark);
  ctx.fillStyle = g; ctx.fillRect(x - d / 2, y0, d, y1 - y0);
  for (let y = y0 + every * 0.5; y < y1 - 6; y += every) { ctx.fillStyle = dark; ctx.fillRect(x - d / 2 - 4, y - 5, d + 8, 10); ctx.fillStyle = hi; ctx.fillRect(x - d / 2 - 4, y - 5, d + 8, 2.5); }
}

export function valve(ctx: Ctx, x: number, y: number, r: number, col: string = C.red) {
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = r * 0.28; ctx.beginPath(); ctx.arc(x + 2, y + 3, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = r * 0.2; for (let k = 0; k < 3; k++) { const a = (k * Math.PI) / 3 + 0.3; ctx.beginPath(); ctx.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r); ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); ctx.stroke(); }
  ctx.fillStyle = '#2a2420'; ctx.beginPath(); ctx.arc(x, y, r * 0.24, 0, Math.PI * 2); ctx.fill();
}

export function gauge(ctx: Ctx, x: number, y: number, r: number, at: number) {
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.arc(x + 2, y + 3, r + 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b8892e'; ctx.beginPath(); ctx.arc(x, y, r + 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2ead2'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = C.red; ctx.lineWidth = r * 0.18; ctx.beginPath(); ctx.arc(x, y, r * 0.78, -0.5, 0.4); ctx.stroke();
  ctx.fillStyle = '#12302c'; for (let k = 0; k <= 6; k++) { const a = Math.PI * 0.85 + (k / 6) * Math.PI * 1.3; ctx.fillRect(x + Math.cos(a) * r * 0.78 - 0.8, y + Math.sin(a) * r * 0.78 - 0.8, 1.6, 1.6); }
  const a = Math.PI * 0.85 + at * Math.PI * 1.3; ctx.strokeStyle = '#1a1a18'; ctx.lineWidth = r * 0.12; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7); ctx.stroke();
}

/** An enamel sign: dark edge, gold rule, its lines of words. */
export function signPlate(ctx: Ctx, x: number, y: number, w: number, h: number, lines: [string, number, string?][], o: { ground?: string; ink?: string } = {}) {
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x + 4, y + 4, w, h);
  ctx.fillStyle = '#2a1e12'; ctx.fillRect(x, y, w, h); ctx.fillStyle = o.ground ?? '#efe2c0'; ctx.fillRect(x + 3, y + 3, w - 6, h - 6);
  ctx.strokeStyle = C.gold; ctx.lineWidth = 1.6; ctx.strokeRect(x + 6, y + 6, w - 12, h - 12);
  const all = lines.reduce((a, l) => a + l[1] * 1.35, 0); let at = y + h / 2 - all / 2;
  for (const [s, size, col] of lines) { text(ctx, s, x + w / 2, at + size * 0.72, size, col ?? o.ink ?? C.teal); at += size * 1.35; }
}

export function splat(ctx: Ctx, x: number, y: number, r: number, col: string, rand: () => number) {
  ctx.fillStyle = col; ctx.beginPath();
  const n = 14; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, rr = r * (0.75 + (i % n ? rand() : 0.5) * 0.4); ctx.lineTo(x + Math.cos(a) * rr * 1.3, y + Math.sin(a) * rr * 0.85); }
  ctx.fill();
}
export const quad = (ctx: Ctx, pts: Pt[], col: string | CanvasGradient) => { ctx.fillStyle = col; ctx.beginPath(); for (const p of pts) ctx.lineTo(...p); ctx.closePath(); ctx.fill(); };
