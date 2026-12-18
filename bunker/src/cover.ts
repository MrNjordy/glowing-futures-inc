import Phaser from 'phaser';
import { iso } from './iso';

// Nothing may ever hide him: anything tall that comes between him and the camera goes
// see-through while he's behind it, and comes back when he isn't. Checked a few times a
// second against what's actually drawn there (a small copy of each picture's outline), not
// against boxes, so a thing only fades when it really covers him.

type Img = Phaser.GameObjects.Image | Phaser.GameObjects.Sprite;
const SMALL = 4;
const THIN = 0.4;

export class Cover {
  private outlines = new WeakMap<Phaser.Textures.Texture, { w: number; h: number; d: Uint8ClampedArray } | null>();
  private faded = new Map<Img, { own: number; k: number; on: boolean }>();
  private next = 0;

  constructor(private scene: Phaser.Scene, private skip: () => Set<unknown>) {}

  update(dt: number, at: { x: number; y: number }, busy: boolean) {
    this.next -= dt;
    if (this.next <= 0) { this.next = 0.1; this.look(at, busy); }
    const step = 1 - Math.exp(-dt * 10);
    for (const [o, f] of this.faded) {
      f.k += ((f.on ? 1 : 0) - f.k) * step;
      if (!o.scene || (!f.on && f.k < 0.02)) { if (o.scene) o.setAlpha(f.own); this.faded.delete(o); continue; }
      o.setAlpha(f.own * (1 - f.k * (1 - THIN)));
    }
  }

  private look(at: { x: number; y: number }, busy: boolean) {
    const p = iso(at.x, at.y), depth = at.x + at.y, skip = this.skip(), over = new Set<string>();
    const list: Img[] = [];
    if (!busy) for (const o of this.scene.children.list as Img[]) {
      if (o.depth <= depth || o.depth > 3500 || !o.visible || skip.has(o) || o.blendMode !== Phaser.BlendModes.NORMAL) continue;
      if (o.type !== 'Image' && o.type !== 'Sprite') continue;
      if ((this.faded.get(o)?.own ?? o.alpha) < 0.5) continue;
      const x0 = o.x - o.displayOriginX * o.scaleX, y0 = o.y - o.displayOriginY * o.scaleY;
      if (x0 > p.x + 20 || x0 + o.displayWidth < p.x - 20 || y0 > p.y - 15 || y0 + o.displayHeight < p.y - 95) continue;
      list.push(o);
      // How much of him it covers.
      let n = 0;
      for (const dy of [-88, -66, -44, -22]) for (const dx of [-15, 0, 15]) if (this.solid(o, p.x + dx, p.y + dy)) n++;
      if (n >= 2) over.add(o.texture.key);
    }
    // Long things are cut in slices: they fade whole.
    for (const f of this.faded.values()) f.on = false;
    if (over.size) for (const o of this.scene.children.list as Img[]) if (o.texture && over.has(o.texture.key) && o.depth > 0 && o.blendMode === Phaser.BlendModes.NORMAL && !skip.has(o)) {
      const f = this.faded.get(o);
      if (f) f.on = true; else if (o.alpha >= 0.5) this.faded.set(o, { own: o.alpha, k: 0, on: true });
    }
  }

  private solid(o: Img, wx: number, wy: number) {
    const t = this.outline(o.texture); if (!t) return false;
    const f = o.frame;
    let x = (wx - o.x) / o.scaleX + o.displayOriginX; const y = (wy - o.y) / o.scaleY + o.displayOriginY;
    if (o.flipX) x = f.cutWidth - x;
    if (x < 0 || y < 0 || x >= f.cutWidth || y >= f.cutHeight) return false;
    if (o.isCropped) { const c = (o as unknown as { _crop: { x: number; width: number } })._crop; if (x < c.x || x >= c.x + c.width) return false; }
    return t.d[(Math.floor((y + f.cutY) / SMALL) * t.w + Math.floor((x + f.cutX) / SMALL)) * 4 + 3] > 130;
  }

  private outline(t: Phaser.Textures.Texture) {
    let v = this.outlines.get(t);
    if (v === undefined) {
      const src = t.getSourceImage() as HTMLCanvasElement | HTMLImageElement;
      if (!src?.width || !(src instanceof HTMLCanvasElement || src instanceof HTMLImageElement)) v = null;
      else {
        const c = document.createElement('canvas'); c.width = Math.ceil(src.width / SMALL); c.height = Math.ceil(src.height / SMALL);
        const x = c.getContext('2d', { willReadFrequently: true })!;
        x.drawImage(src, 0, 0, src.width / SMALL, src.height / SMALL);
        v = { w: c.width, h: c.height, d: x.getImageData(0, 0, c.width, c.height).data };
      }
      this.outlines.set(t, v);
    }
    return v;
  }
}
