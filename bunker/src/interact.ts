import Phaser from 'phaser';
import { isTouch } from './screen';
import { pieceOf } from './spare';
import { timed } from './timing';

// One rule for everything you can use, in every room:
//
// - Nothing shows a name tag until it's lit; then a small tag with its name. A
//   character's tag is placed so it never covers them, and nothing is drawn over it.
// - Lit means the cursor is on it, or he stands close enough to use it (phones have no
//   cursor). Of the ones close enough, only the nearest lights up, and only that one shows
//   its "E · …" prompt.
// - Lit things get a soft green glow round their real outline (not a box), fading in and
//   out quickly, and the cursor becomes a pointer over them.
// - Clicking one from across the room walks him there, then uses it. So does a tap; and by
//   touch, what's in reach is a round button under the right thumb ("Talk", "Read")
//   instead of the prompt.
//
// Rooms only say what can be used: `scene.interact.add({...})`. Anything that has no
// action is simply not added, so it never glows.

type Shape = Phaser.GameObjects.Image | Phaser.GameObjects.Sprite;
type Pt = { x: number; y: number };

export type Usable = {
  /** What its tag says. */
  name: string;
  /** Characters and objects light the same way; a character's tag sits on top of everything. */
  kind: 'character' | 'object';
  /** What glows and what the cursor finds (their drawn shapes, not boxes). */
  shapes: Shape[];
  /** Where he stands to use it, in tiles. */
  spot: () => Pt;
  /** How close to `spot` counts as close enough (tiles). */
  reach?: number;
  /** Stop short of a moving character instead of standing on their feet. */
  standOff?: number;
  available?: () => boolean;
  /** The prompt while it's the one lit ('' hides it, the action still works). */
  prompt: () => string;
  use: () => void;
  /** While it's speaking (a bubble of its own is up): no name tag and no prompt over it. E still works. */
  quiet?: () => boolean;
  /** What the round button says by touch (default: the prompt's first word). */
  verb?: () => string;
  /** Where the prompt and tag go, in world px (defaults: just above its shapes). */
  promptAt?: () => Pt;
  tagAt?: () => Pt;
  /** One outline to glow round instead of each shape's own (a hidden silhouette of the whole thing). */
  outline?: Shape[];
  /** Bumped by the owner when its drawing changes shape (a rolling door), so the glow follows. */
  version?: () => number;
};

export type Entry = Usable & { tag: HTMLDivElement; lit: number; glows: Map<Shape, { img: Phaser.GameObjects.Image; key: string }> };

const GREEN = '#c8ff7a';
const PAD = 10;            // room round a shape for its glow, in texture px
const REACH = 1.4;

export class Interact {
  private list: Entry[] = [];
  private hovered: Entry | null = null;
  private near: Entry | null = null;
  private pending: Entry | null = null;
  private promptEl = document.getElementById('prompt') as HTMLButtonElement;
  private actEl = document.getElementById('act') as HTMLButtonElement;
  private made = new Set<string>();

  constructor(
    private scene: Phaser.Scene,
    /** Walk him toward a point (tiles); false if there's no way there. */
    private walkTo: (p: Pt) => boolean,
    /** Whether an overlay (a notice, the board's view) is open: then nothing is lit. */
    private busy: () => boolean,
    /** Where its tags go on the page. */
    private layer: HTMLElement,
  ) {
    scene.events.once('shutdown', () => { for (const k of this.made) if (this.scene.textures.exists(k)) this.scene.textures.remove(k); });
  }

  /** He's leaving the room: nothing lit, no prompt, whatever he was heading for forgotten. */
  rest() {
    this.pending = this.hovered = this.near = null; this.promptEl.hidden = this.actEl.hidden = true;
    for (const e of this.list) { e.lit = 0; e.tag.hidden = true; for (const g of e.glows.values()) g.img.setVisible(false); }
  }

  add(u: Usable) {
    const tag = document.createElement('div');
    tag.className = `nametag ${u.kind}`;
    tag.textContent = u.name;
    tag.hidden = true;
    this.layer.append(tag);
    const e: Entry = { ...u, tag, lit: 0, glows: new Map() };
    for (const s of u.shapes) {
      s.setInteractive({ pixelPerfect: true, alphaTolerance: 140, useHandCursor: true }); // not its faint floor shadow
      s.on('pointerover', (p: Phaser.Input.Pointer) => { if (!p.wasTouch) this.hovered = e; });
      s.on('pointerout', () => { if (this.hovered === e) this.hovered = null; });
      s.on('pointerdown', (p: Phaser.Input.Pointer) => { if (!p.wasTouch) this.activate(e); }); // (a finger may be about to drag: see tap)
    }
    this.list.push(e);
    return e;
  }

  /** It's gone, and its tag and glow with it. (Its shapes are its owner's.) */
  remove(e: Entry) {
    this.list = this.list.filter((q) => q !== e); e.tag.remove(); for (const g of e.glows.values()) g.img.destroy(); e.glows.clear();
    if (this.near === e) this.near = null; if (this.hovered === e) this.hovered = null; if (this.pending === e) this.pending = null;
  }

  /** E, or a tap on the prompt: use the lit one in reach. */
  useNear() { if (this.near && !this.busy()) { this.pending = null; this.near.use(); } }
  /** He set off somewhere else: forget where he was heading. */
  cancel() { this.pending = null; }

  /** A walking character waits while the player approaches to talk. */
  approaching(shape: Shape) { return this.pending?.shapes.includes(shape) ?? false; }

  /** Whoever he's walking over to has moved on: after them. */
  follow(shape: Shape) { if (this.pending && this.approaching(shape)) this.activate(this.pending); }

  /** A tap at a world point: what's under it, or a thumb's width round it, is gone to and used. */
  tap(x: number, y: number) {
    const z = this.scene.cameras.main.zoom;
    for (const r of [0, 12, 24]) {
      let hit: Entry | null = null, top = -Infinity;
      for (let a = 0; a < (r ? 8 : 1); a++) for (const e of this.list) for (const s of e.shapes)
        if (s.depth > top && this.covers(s, x + (Math.cos(a * Math.PI / 4) * r) / z, y + (Math.sin(a * Math.PI / 4) * r) / z)) { hit = e; top = s.depth; }
      if (hit) { this.activate(hit); return; }
    }
  }
  private covers(s: Shape, x: number, y: number) {
    if (!s.visible || !s.alpha) return false;
    const q = s.getWorldTransformMatrix().applyInverse(x, y), fx = q.x + s.displayOriginX, fy = q.y + s.displayOriginY, f = s.frame;
    if (fx < 0 || fy < 0 || fx >= f.cutWidth || fy >= f.cutHeight) return false;
    if (s.isCropped) { const c = (s as unknown as { _crop: { x: number; width: number } })._crop; if (fx < c.x || fx >= c.x + c.width) return false; }
    return this.scene.textures.getPixelAlpha(Math.floor(s.flipX ? f.cutWidth - fx : fx), Math.floor(fy), s.texture.key, f.name) >= 140;
  }

  private dist(e: Entry, p: Pt) { const s = e.spot(); return Math.hypot(p.x - s.x, p.y - s.y); }

  private activate(e: Entry) {
    if (this.busy() || e.available?.() === false) return;
    const me = (this.scene as unknown as { here: Pt }).here;
    const distance = this.dist(e, me);
    if (distance <= (e.reach ?? REACH)) { this.pending = null; e.use(); return; }
    const spot = e.spot();
    const offset = (e.standOff ?? 0) / distance;
    const target = { x: spot.x + (me.x - spot.x) * offset, y: spot.y + (me.y - spot.y) * offset };
    this.pending = this.walkTo(target) ? e : null;
  }

  update(dt: number, me: Pt, walking: boolean) {
    const busy = this.busy();
    // The nearest in reach.
    let near: Entry | null = null, bd = Infinity;
    if (!busy) for (const e of this.list) {
      if (e.available?.() === false) {
        if (e === this.hovered) this.hovered = null;
        if (e === this.pending) this.pending = null;
        continue;
      }
      const d = this.dist(e, me);
      if (d <= (e.reach ?? REACH) && d < bd) { bd = d; near = e; }
    }
    this.near = near;
    // Walked over to something he clicked: use it now.
    if (this.pending) {
      if (this.dist(this.pending, me) <= (this.pending.reach ?? REACH) * 0.9 || (!walking && near === this.pending)) { const p = this.pending; this.pending = null; p.use(); }
      else if (!walking) this.pending = null;
    }
    const cam = this.scene.cameras.main, wv = cam.worldView, z = cam.zoom;
    const screen = (p: Pt) => ({ x: (p.x - wv.x) * z, y: (p.y - wv.y) * z });
    // Nothing of ours may lie over what somebody says: a tag or prompt that would touch a
    // speech bubble, whoever's, isn't shown while the bubble is up.
    const said = Array.from((this.scene as unknown as { hud: HTMLElement }).hud.querySelectorAll('.speech:not([hidden])')).map((b) => b.getBoundingClientRect());
    const covers = (el: HTMLElement) => {
      if (!said.length) return false;
      const r = el.getBoundingClientRect();
      return said.some((b) => r.left < b.right + 6 && r.right > b.left - 6 && r.top < b.bottom + 12 && r.bottom > b.top - 6);
    };
    const k = 1 - Math.exp(-dt * 14); // about a tenth of a second in or out
    for (const e of this.list) {
      const want = !busy && (e === near || e === this.hovered) ? 1 : 0;
      e.lit += (want - e.lit) * k;
      if (Math.abs(want - e.lit) < 0.01) e.lit = want;
      for (const s of e.outline ?? e.shapes) this.glow(e, s);
      // Its tag, while lit.
      const show = e.lit > 0.02 && e.shapes.some((s) => s.visible) && !e.quiet?.();
      e.tag.hidden = !show;
      if (show) {
        const t = screen(e.tagAt?.() ?? this.above(e, 14));
        e.tag.style.left = `${t.x}px`; e.tag.style.top = `${t.y}px`;
        e.tag.style.opacity = String(Math.min(1, e.lit * 1.4));
        e.tag.classList.toggle('lit', e.lit > 0.5);
        if (covers(e.tag)) e.tag.hidden = true;
      }
    }
    // The prompt: only for the one lit by being near.
    const label = near && !busy ? near.prompt() : '';
    const does = label.startsWith('E · '), thumb = isTouch(); // (else it only says something)
    const act = thumb && near && does ? near.verb?.() ?? label.slice(4).split(' ')[0] : '';
    this.actEl.hidden = !act;
    if (act && this.actEl.textContent !== act) this.actEl.textContent = act;
    this.promptEl.hidden = !label || (thumb && does) || !!near?.quiet?.();
    if (near && label) {
      this.promptEl.textContent = label;
      const p = screen(near.promptAt?.() ?? this.above(near, near.kind === 'object' ? 36 : 14));
      this.promptEl.style.left = `${p.x}px`; this.promptEl.style.top = `${p.y}px`;
      if (!this.promptEl.hidden && covers(this.promptEl)) this.promptEl.hidden = true;
    }
  }

  /** A point `up` px above the top middle of its shapes. */
  private above(e: Entry, up: number) {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity;
    for (const s of e.shapes) {
      const b = s.getBounds();
      x0 = Math.min(x0, b.x); x1 = Math.max(x1, b.right); y0 = Math.min(y0, b.y + this.topInset(s));
    }
    return { x: (x0 + x1) / 2, y: y0 - up };
  }

  /** Textures are drawn with room round them: how far down its first solid pixels start. */
  private insets = new Map<string, number>();
  private topInset(s: Shape) {
    const key = `${s.texture.key}:${s.frame.name}`;
    let v = this.insets.get(key);
    if (v === undefined) {
      const { c, ctx } = this.silhouette(s, 0);
      const d = ctx.getImageData(0, 0, c.width, c.height).data;
      let row = 0;
      outer: for (; row < c.height; row++) for (let x = 0; x < c.width; x++) if (d[(row * c.width + x) * 4 + 3] > 20) break outer;
      v = row; this.insets.set(key, v);
    }
    return v * Math.abs(s.scaleY);
  }

  /** The shape's current frame, alone on a canvas with `pad` px round it. */
  private silhouette(s: Shape, pad: number) {
    const f = s.frame, piece = pieceOf(f), src = piece ?? f.source.image as CanvasImageSource, x = piece ? 0 : f.cutX, y = piece ? 0 : f.cutY;
    const c = document.createElement('canvas');
    c.width = f.cutWidth + pad * 2; c.height = f.cutHeight + pad * 2;
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    if (this.sparing && !piece) {
      // On a phone the picture may live on the graphics card, and drawing from it here would
      // fetch all of it (every step of a colleague's walk): cut out just this piece there first.
      const cut = document.createElement('canvas'); cut.width = c.width; cut.height = c.height;
      const cx = cut.getContext('2d')!;
      cx.drawImage(src, f.cutX, f.cutY, f.cutWidth, f.cutHeight, pad, pad, f.cutWidth, f.cutHeight);
      ctx.putImageData(cx.getImageData(0, 0, c.width, c.height), 0, 0);
    } else ctx.drawImage(src, x, y, f.cutWidth, f.cutHeight, pad, pad, f.cutWidth, f.cutHeight);
    // Only what's solid: a faint shadow drawn on the floor round it isn't its outline.
    const d = ctx.getImageData(0, 0, c.width, c.height), a = d.data;
    for (let i = 3; i < a.length; i += 4) a[i] = a[i] > 140 ? 255 : 0;
    ctx.putImageData(d, 0, 0);
    return { c, ctx };
  }

  /** On a phone: draw fewer glows for people walking by. */
  sparing = false;
  private nextGlow = new WeakMap<Shape, number>();
  private readied = new Set<Entry>();
  /** Draw one thing's glow before it's needed (on a phone: else it holds him up as he walks over). False once they all are. */
  ready() {
    const e = this.list.find((q) => q.kind === 'object' && !this.readied.has(q));
    if (!e) return false;
    this.readied.add(e);
    for (const s of e.outline ?? e.shapes) this.drawGlow(this.glowKey(e, s), s);
    for (const s of e.shapes) this.topInset(s);
    return true;
  }
  private glowKey(e: Entry, s: Shape) { return `glow:${this.scene.sys.settings.key}:${s.texture.key}:${s.frame.name}:${e.version?.() ?? 0}`; }

  private drawGlow(key: string, s: Shape) {
    if (this.made.has(key)) return;
    // A fine green rim just outside the outline, and a soft haze beyond it.
    const { c: sil, ctx: sc } = this.silhouette(s, PAD);
    const solid = document.createElement('canvas'); solid.width = sil.width; solid.height = sil.height;
    const so = solid.getContext('2d')!;
    so.drawImage(sil, 0, 0); so.globalCompositeOperation = 'source-in'; so.fillStyle = GREEN; so.fillRect(0, 0, sil.width, sil.height);
    sc.clearRect(0, 0, sil.width, sil.height);
    sc.shadowColor = GREEN; sc.shadowBlur = 6;
    sc.globalAlpha = 0.75; sc.drawImage(solid, 0, 0);
    sc.shadowBlur = 0; sc.globalAlpha = 0.55;
    for (let a = 0; a < 8; a++) sc.drawImage(solid, Math.cos(a * Math.PI / 4) * 1.2, Math.sin(a * Math.PI / 4) * 1.2);
    sc.globalAlpha = 1;
    // Not over the thing itself: only round it.
    sc.globalCompositeOperation = 'destination-out';
    sc.drawImage(solid, 0, 0);
    if (this.scene.textures.exists(key)) this.scene.textures.remove(key);
    this.scene.textures.addCanvas(key, sil);
    this.made.add(key);
  }

  /** Keep a shape's glow on it: made once per frame drawn (and again if it changes shape). */
  private glow(e: Entry, s: Shape) {
    let g = e.glows.get(s);
    if (e.lit <= 0) { g?.img.setVisible(false); return; }
    let key = this.glowKey(e, s);
    // On a phone, someone walking by keeps the glow of their last step a moment, rather than having one drawn every frame.
    if (this.sparing && e.kind === 'character' && g && !this.made.has(key) && this.made.has(g.key) && performance.now() < (this.nextGlow.get(s) ?? 0)) key = g.key;
    if (!this.made.has(key)) {
      if (this.sparing) { const k = key; timed(`glow ${e.name}`, () => this.drawGlow(k, s)); this.nextGlow.set(s, performance.now() + 150); }
      else this.drawGlow(key, s);
      // Shapes that change (a rolling door) leave old glows behind: drop them.
      if (g && g.key !== key && /:\d+$/.test(g.key) && e.version) { this.scene.textures.remove(g.key); this.made.delete(g.key); }
    }
    if (!g) {
      g = { img: this.scene.add.image(0, 0, key).setBlendMode(Phaser.BlendModes.ADD), key };
      e.glows.set(s, g);
    }
    if (g.key !== key) { g.img.setTexture(key); g.key = key; }
    const f = s.frame;
    // A slice of something long (cut so it sorts in depth): its glow is cut the same way.
    if (s.isCropped) {
      const c = (s as unknown as { _crop: { x: number; width: number } })._crop;
      const x0 = c.x <= 0 ? 0 : c.x + PAD, x1 = c.x + c.width >= f.cutWidth ? f.cutWidth + PAD * 2 : c.x + c.width + PAD;
      const h = (c as { height?: number }).height ?? f.cutHeight; // (somebody sitting is cut at the hips)
      g.img.setCrop(x0, 0, x1 - x0, h >= f.cutHeight ? f.cutHeight + PAD * 2 : h + PAD);
    } else if (g.img.isCropped) {
      g.img.setCrop();
    }
    const own = !e.outline; // an outline-only shape is never drawn itself
    g.img.setVisible(own ? s.visible : true).setAlpha(e.lit * (own ? s.alpha : 1))
      .setPosition(s.x, s.y).setScale(s.scaleX, s.scaleY).setFlip(s.flipX, s.flipY).setRotation(s.rotation)
      .setOrigin((s.displayOriginX + PAD) / (f.cutWidth + PAD * 2), (s.displayOriginY + PAD) / (f.cutHeight + PAD * 2))
      .setDepth(s.depth + 0.0005);
  }
}
