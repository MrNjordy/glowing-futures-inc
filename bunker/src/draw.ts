import Phaser from 'phaser';
import { HH, HW } from './iso';
import { fineCanvas } from './fine';
import { forReading } from './sharp';

// Small drawing helpers shared by the rooms' code-drawn furniture.

// A fixed seed: the wear lands in the same places every visit.
export function rng(seed: number) { let s = seed; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }

export function canvas(w: number, h: number, read = false) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w); c.height = Math.ceil(h);
  return { c, ctx: c.getContext('2d', read ? forReading : undefined)! };
}
/** Textures made once for the whole game, kept when a room is left (the rest a room draws goes with it). */
export const KEEP = new Set<string>();

export function put(scene: Phaser.Scene, key: string, c: HTMLCanvasElement) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  scene.textures.addCanvas(key, c);
}
export type Pt = readonly [number, number];
export function standing(fw: number, fh: number, tall: number, pad: number) {
  const { c, ctx } = fineCanvas((fw + fh) * HW + pad * 2, (fw + fh) * HH + tall + pad * 2);
  const ox = fh * HW + pad, oy = tall + pad;
  const P = (u: number, v: number, z = 0): Pt => [ox + (u - v) * HW, oy + (u + v) * HH - z];
  return { c, ctx, P };
}
export function poly(ctx: CanvasRenderingContext2D, pts: Pt[], fill: string) {
  ctx.fillStyle = fill; ctx.beginPath(); for (const [x, y] of pts) ctx.lineTo(x, y); ctx.closePath(); ctx.fill();
}
/** A box from (u0, v0, z0) to (u1, v1, z1): its top, its +v face (lit) and its +u face (shaded). */
export function box(ctx: CanvasRenderingContext2D, P: (u: number, v: number, z?: number) => Pt, u0: number, v0: number, u1: number, v1: number, z0: number, z1: number, col: [string, string, string]) {
  poly(ctx, [P(u0, v1, z0), P(u1, v1, z0), P(u1, v1, z1), P(u0, v1, z1)], col[1]);
  poly(ctx, [P(u1, v0, z0), P(u1, v1, z0), P(u1, v1, z1), P(u1, v0, z1)], col[2]);
  poly(ctx, [P(u0, v0, z1), P(u1, v0, z1), P(u1, v1, z1), P(u0, v1, z1)], col[0]);
}
/** Draw on a face that looks toward him (v = const): x along it at 70 units a tile, y down from the floor line. */
export function onFront(ctx: CanvasRenderingContext2D, P: (u: number, v: number, z?: number) => Pt, v: number, draw: () => void) {
  const [x, y] = P(0, v, 0);
  ctx.save(); ctx.transform(HW / 70, HH / 70, 0, 1, x, y); draw(); ctx.restore();
}
