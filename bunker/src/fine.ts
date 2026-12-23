import type Phaser from 'phaser';
import { phone } from './sharp';
import { repainted } from './spare';

// Lettering is small in the rooms, and one dot to a px goes soft as soon as the camera or the
// screen makes it any bigger. A fine canvas holds more dots than it says: its size, everything
// painted on it and everything that reads it stay in the same px as always, so nothing drawn
// with it moves or changes size.

/** Dots to each px, along each side. (On a phone the rooms are drawn smaller: more would only shimmer.) */
export const FINE = phone ? 1.5 : 2;

export type Fine = HTMLCanvasElement & { fine?: { kx: number; ky: number; w: number; h: number; again(): { c: HTMLCanvasElement; ctx: CanvasRenderingContext2D } } };
const proto = CanvasRenderingContext2D.prototype;
const prop = (name: string) => Object.getOwnPropertyDescriptor(proto, name)!;

// Drawn onto something else, it's as big as it says.
const drawImage = proto.drawImage as (this: CanvasRenderingContext2D, ...a: unknown[]) => void;
proto.drawImage = function (this: CanvasRenderingContext2D, img: CanvasImageSource, ...a: number[]) {
  const f = (img as Fine).fine;
  if (!f) return drawImage.call(this, img, ...a);
  if (a.length === 2) return drawImage.call(this, img, a[0], a[1], f.w, f.h);
  if (a.length === 4) return drawImage.call(this, img, ...a);
  return drawImage.call(this, img, a[0] * f.kx, a[1] * f.ky, a[2] * f.kx, a[3] * f.ky, a[4], a[5], a[6], a[7]);
} as typeof proto.drawImage;

/** Another of the same size. (Outside `fineCanvas`: made in there, it would hold on to the first one, and src/spare.ts could never let that go.) */
function again(this: { w: number; h: number }) { return fineCanvas(this.w, this.h); }

export function fineCanvas(width: number, height: number): { c: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const w = Math.max(1, Math.ceil(width)), h = Math.max(1, Math.ceil(height)), c = document.createElement('canvas') as Fine;
  c.width = Math.round(w * FINE); c.height = Math.round(h * FINE);
  const kx = c.width / w, ky = c.height / h, ctx = c.getContext('2d')!;
  c.fine = { kx, ky, w, h, again };
  Object.defineProperty(c, 'width', { get: () => w }); Object.defineProperty(c, 'height', { get: () => h });
  ctx.scale(kx, ky);
  // What a canvas counts in its own dots, whatever its scale: placing from scratch, shadows, blur.
  const place = ctx.setTransform.bind(ctx) as (...a: number[]) => void;
  ctx.setTransform = ((a: number, b: number, d: number, e: number, x: number, y: number) => place(a * kx, b * ky, d * kx, e * ky, x * kx, y * ky)) as typeof ctx.setTransform;
  for (const [name, k] of [['shadowBlur', kx], ['shadowOffsetX', kx], ['shadowOffsetY', ky]] as const) {
    const own = prop(name);
    Object.defineProperty(ctx, name, { get: () => own.get!.call(ctx) / k, set: (v: number) => own.set!.call(ctx, v * k) });
  }
  const filter = prop('filter');
  if (filter) Object.defineProperty(ctx, 'filter', { get: () => filter.get!.call(ctx), set: (v: string) => filter.set!.call(ctx, v.replace(/([\d.]+)px/g, (_, n) => `${Number(n) * kx}px`)) });
  return { c: c as HTMLCanvasElement, ctx };
}

/** A picture that's painted again as it changes, as fine as the rest. */
export function fineTexture(scene: Phaser.Scene, key: string, w: number, h: number) {
  const { c } = fineCanvas(w, h);
  repainted.add(c);
  return scene.textures.addCanvas(key, c)!;
}
