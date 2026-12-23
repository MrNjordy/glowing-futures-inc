import type Phaser from 'phaser';
import type { Fine } from './fine';

// Every picture the game paints was in memory three times: on the graphics card, where it's
// drawn from; as the canvas it was painted on; and as an array of its dots that Phaser makes and
// this game never reads. A phone that runs short takes the graphics away or closes the page.
//
// So the array is never made, and a big picture's canvas is let go once the card has it. Nothing
// is forced: a canvas that anything still holds stays as it was, and if something asks for one
// that's gone (its outline, a tap on it), it's read back from the card. So a picture can't go
// blank for being asked for, and one that's painted again keeps its canvas from then on.
// Pictures made to be painted again (`repainted`, and Phaser's `createCanvas`) are left alone.

/** The switch: false, and every picture is kept three times, as it was. (?spare=1 does that for one visit.) */
const LET_GO = true;
/** Canvases that will be painted again after the game has them. */
export const repainted = new WeakSet<HTMLCanvasElement>();
const BIG = 1 << 18; // dots, 1 MB: smaller ones add up to little, and are asked for most

declare class WeakRef<T extends object> { constructor(it: T); deref(): T | undefined; } // (not in the project's ES2020)

type Gl = WebGLRenderingContext;
type Wrapper = { webGLTexture: WebGLTexture; pixels: unknown };
type Source = Phaser.Textures.TextureSource & { glTexture: Wrapper };
type Away = { w: number; h: number; fine?: Fine['fine']; read(x: number, y: number, w: number, h: number): ImageData; have(): HTMLCanvasElement | undefined };

const away = new WeakMap<object, Away>();
/** Its size in dots. (A fine canvas says it's smaller than it is.) */
const real = (c: HTMLCanvasElement, name: 'width' | 'height') => Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, name)!.get!.call(c) as number;
let gl: Gl | undefined;

/** Part of a picture, from the graphics card. */
function fetch(gl: Gl, from: Wrapper, x: number, y: number, w: number, h: number) {
  const dots = new Uint8Array(w * h * 4), had = gl.getParameter(gl.FRAMEBUFFER_BINDING) as WebGLFramebuffer | null, fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, from.webGLTexture, 0);
  gl.readPixels(x, y, w, h, gl.RGBA, gl.UNSIGNED_BYTE, dots);
  gl.bindFramebuffer(gl.FRAMEBUFFER, had); gl.deleteFramebuffer(fb);
  // The card holds each colour times its alpha; a canvas takes it without.
  for (let i = 0; i < dots.length; i += 4) {
    const a = dots[i + 3];
    if (a && a < 255) for (let k = i; k < i + 3; k++) dots[k] = Math.min(255, Math.round((dots[k] * 255) / a));
  }
  return new ImageData(new Uint8ClampedArray(dots.buffer), w, h);
}

/** Something that's looked up each time it's asked for, until it's given a value of its own. */
function lookUp(o: object, name: string, get: () => unknown) {
  Object.defineProperty(o, name, { configurable: true, enumerable: true, get, set: (value) => Object.defineProperty(o, name, { configurable: true, enumerable: true, writable: true, value }) });
}

/** Let go of a picture's canvas, now that the graphics card has it. */
export function letGo(tex: Phaser.Textures.CanvasTexture) {
  const s = tex.source[0] as Source, c = s?.image as Fine, card = gl;
  if (!card || !(c instanceof HTMLCanvasElement) || away.has(s)) return;
  const w = real(c, 'width'), h = real(c, 'height'), { fine } = c, from = s.glTexture;
  if (w * h < BIG) return;
  let held = new WeakRef<HTMLCanvasElement>(c), pen = new WeakRef(tex.context), kept: HTMLCanvasElement | undefined;
  const have = () => kept ?? held.deref() ?? pen.deref()?.canvas;
  const read = (x: number, y: number, rw: number, rh: number) => fetch(card, from, x, y, rw, rh);
  const whole = () => {
    let p = have();
    if (!p) {
      let ctx: CanvasRenderingContext2D;
      if (fine) ({ c: p, ctx } = fine.again());
      else { p = document.createElement('canvas'); p.width = w; p.height = h; ctx = p.getContext('2d', { willReadFrequently: true })!; }
      ctx.putImageData(read(0, 0, w, h), 0, 0);
      held = new WeakRef(p); pen = new WeakRef(ctx);
    }
    return p;
  };
  lookUp(s, 'image', whole); lookUp(s, 'source', whole);
  // Asked for by whoever paints on it: it stays.
  lookUp(tex, 'canvas', () => (kept = whole())); lookUp(tex, 'context', () => (kept = whole()).getContext('2d'));
  from.pixels = null;
  away.set(s, { w, h, fine, read, have });
  // Thrown away: not to be fetched one last time for that.
  const end = s.destroy;
  s.destroy = function () { away.delete(s); s.image = document.createElement('canvas'); end.call(s); };
}

/** One frame of a picture that has been let go, alone, without fetching the rest. Undefined if it's still here. */
export function pieceOf(f: Phaser.Textures.Frame) {
  const a = away.get(f.source);
  if (!a || a.fine || a.have()) return;
  const c = document.createElement('canvas'); c.width = f.cutWidth; c.height = f.cutHeight;
  c.getContext('2d', { willReadFrequently: true })!.putImageData(a.read(f.cutX, f.cutY, f.cutWidth, f.cutHeight), 0, 0);
  return c;
}

/** Once, when the game is ready, before its first room. */
export function setupSpare(game: Phaser.Game) {
  const r = game.renderer as Phaser.Renderer.WebGL.WebGLRenderer, { textures } = game;
  if (!LET_GO || !r.gl || !('WeakRef' in window) || new URLSearchParams(location.search).has('spare')) return;
  gl = r.gl;
  let blank = false; // (Phaser's own way of making one to paint on)
  const create = textures.createCanvas, add = textures.addCanvas, alpha = textures.getPixelAlpha;
  textures.createCanvas = function (this: typeof textures, ...a) { blank = true; try { return create.apply(this, a); } finally { blank = false; } };
  textures.addCanvas = function (this: typeof textures, key, c, skip) {
    const ctx = c.getContext('2d', { willReadFrequently: true }) as unknown as { getImageData?: () => null };
    ctx.getImageData = () => null; // the array of its dots
    let tex; try { tex = add.call(this, key, c, skip); } finally { delete ctx.getImageData; }
    if (tex && !blank && !repainted.has(c)) letGo(tex);
    return tex;
  } as typeof add;
  // Whether a point of a picture is solid: that one dot is all it takes.
  textures.getPixelAlpha = function (this: typeof textures, x, y, key, frame) {
    const f = this.getFrame(key, frame), a = f && away.get(f.source);
    if (!a || a.have()) return alpha.call(this, x, y, key, frame);
    const px = x - f.x + f.cutX, py = y - f.y + f.cutY, { kx, ky } = a.fine ?? { kx: 1, ky: 1 };
    if (px < f.cutX || py < f.cutY || px >= f.cutX + f.cutWidth || py >= f.cutY + f.cutHeight) return null as unknown as number;
    return a.read(Math.min(a.w - 1, Math.floor((Math.floor(px) + 0.5) * kx)), Math.min(a.h - 1, Math.floor((Math.floor(py) + 0.5) * ky)), 1, 1).data[3];
  };
}
