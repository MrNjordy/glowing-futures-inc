import Phaser from 'phaser';
import { C } from './decor';
import { LOW, SWAP } from './doors';
import { HH, iso } from './iso';
import { type RoomId, doorsOf, placeOf } from './rooms';
import { sharpness } from './sharp';
import type { BunkerScene } from './BunkerScene';

// What he sees of the floor beyond the room he's in. Only his own room is alive; each room
// next door is a still picture of itself, taken once by the graphics card (`takeStill`),
// laid where it stands on the floor's plan, dimmed and a little blue. Walls that would
// stand between him, or his room, and the camera are left out of its picture: a low edge
// is drawn in their place. When he walks through, the two rooms swap: the new one lights
// up and its walls rise, the old one's picture dims and its walls sink.

const DIM = { r: 0x7c, g: 0x8c, b: 0xaa };
const PAD = 44;

/** A picture: its texture, and where its corner goes in its room's world px. */
export type Still = { key: string; x: number; y: number; scale: number };
type Walls = { nw: boolean; ne: boolean };

/** Which of `id`'s two back walls would hide `from`, or him in it, and so are dropped. */
export function droppedWalls(id: RoomId, from: RoomId): Walls {
  const n = placeOf(id)!, r = placeOf(from)!, N = n.room!, R = r.room!;
  const dx = n.at!.x - r.at!.x, dy = n.at!.y - r.at!.y;
  const east = dx >= R.w - 0.01, south = dy >= R.h - 0.01;
  return {
    // Its back-left wall, if that room is east of his, or stands in front of it part way along.
    nw: (east && dy < R.h && dy + N.h > 0) || (south && dx > 0.75 && dx < R.w),
    ne: (south && dx < R.w && dx + N.w > 0) || (east && dy > 0.75 && dy < R.h),
  };
}

/** The low edges left where a dropped wall stood, open at its doorways; hidden until needed. */
export function buildLowWalls(scene: BunkerScene) {
  const { w, h, id } = scene.room;
  const edge = (wall: 'nw' | 'ne', len: number) => {
    const g = scene.add.graphics().setDepth(-4990).setVisible(false);
    const P = (a: number, z: number) => { const p = wall === 'nw' ? iso(0, a) : iso(a, 0); return new Phaser.Math.Vector2(p.x, p.y - z); };
    const gaps = doorsOf(id).filter((d) => d.side === (wall === 'nw' ? 'west' : 'north')).sort((a, b) => a.at - b.at);
    let a = 0;
    for (const d of [...gaps, { at: len, half: 0 }]) {
      const b = d.at - d.half;
      if (b > a) {
        g.fillStyle(0x24332f).fillPoints([P(a, 0), P(b, 0), P(b, LOW), P(a, LOW)], true);
        g.fillStyle(Phaser.Display.Color.HexStringToColor(C.gold).color, 0.75).fillPoints([P(a, LOW), P(b, LOW), P(b, LOW - 2.5), P(a, LOW - 2.5)], true);
      }
      a = d.at + d.half;
    }
    return g;
  };
  // (An uneven room's back walls stop short of its corners.)
  const line = scene.room.look.outline;
  return { nw: edge('nw', line ? Math.max(...line.filter((q) => q[0] === 0).map((q) => q[1])) : h), ne: edge('ne', line ? Math.max(...line.filter((q) => q[1] === 0).map((q) => q[0])) : w) };
}

type Obj = Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.Visible & Phaser.GameObjects.Components.Depth & Phaser.GameObjects.Components.Transform;

/** Everything that is, or hangs on, one of a room's back walls. */
export function wallParts(scene: BunkerScene, wall: 'nw' | 'ne'): Obj[] {
  const low = new Set<unknown>(Object.values(scene.low)), between = new Set<unknown>(scene.between.map((b) => b.obj));
  return (scene.children.list as Obj[]).filter((o) => {
    if (low.has(o) || between.has(o)) return false;
    if (o.name === 'nw' || o.name === 'ne') return o.name === wall;
    if (o.depth < -5100 || o.depth > -4800) return false;
    const b = (o as unknown as { getCenter?: () => { x: number } }).getCenter?.() ?? o;
    return (b.x < 0) === (wall === 'nw');
  });
}

const stillKey = (id: RoomId) => `still:${id}`;
/** Only part of a room: one of its back walls, or what stands on its floor. */
type Only = 'nw' | 'ne' | 'props';
const sinkKey = (id: RoomId, wall: Only) => `sink:${id}:${wall}`;
export function dropStill(game: Phaser.Game, id: RoomId) { for (const k of [stillKey(id), sinkKey(id, 'nw'), sinkKey(id, 'ne'), sinkKey(id, 'props')]) if (game.textures.exists(k)) game.textures.remove(k); }

/** The part of the world a room's picture covers. */
function area(scene: BunkerScene) {
  const { w, h, wallH } = scene.room, x = iso(0, h).x - PAD, y = -wallH - PAD;
  return { x, y, w: iso(w, 0).x + PAD - x, h: iso(w, h).y + PAD - y };
}

/**
 * Take a room's picture, lit, without him in it, into a texture: as `from` would see it
 * (some of its walls dropped, the doors between the two left out), or only one of its
 * walls, to sink, or the things on its floor, to stand in front of it (`only`). Drawn straight to a texture by the graphics card, never read back.
 */
export function takeStill(scene: BunkerScene, from: RoomId, only?: Only): Still {
  const r = scene.game.renderer as Phaser.Renderer.WebGL.WebGLRenderer, key = only ? sinkKey(scene.room.id, only) : stillKey(scene.room.id);
  const a = area(scene), s = Math.min(1, 2048 / a.w, 2048 / a.h, Math.max(0.4, scene.zoomNow() * 1.1) * Math.max(1, sharpness() * (only ? 0.7 : 1))); // (a wall on its way down needn't be so sharp)
  const W = Math.ceil(a.w * s), H = Math.ceil(a.h * s), drop = droppedWalls(scene.room.id, from);
  let tex = scene.textures.exists(key) ? scene.textures.get(key) as Phaser.Textures.DynamicTexture : undefined;
  if (tex && (tex.width !== W || tex.height !== H)) { scene.textures.remove(key); tex = undefined; }
  tex ??= scene.textures.addDynamicTexture(key, W, H)!;

  // What's in it.
  const was = new Map<Obj, boolean>(), set = (o: Obj, v: boolean) => { if (!was.has(o)) was.set(o, o.visible); o.setVisible(v); };
  if (only) {
    const not = new Set<unknown>([...scene.himself(), ...scene.between.map((b) => b.obj)]);
    const keep = new Set(only !== 'props' ? wallParts(scene, only)
      : (scene.children.list as Obj[]).filter((o) => o.depth > 0 && o.depth < 3500 && o.name !== 'nw' && o.name !== 'ne' && !not.has(o)));
    for (const o of scene.children.list as Obj[]) if (!keep.has(o)) set(o, false);
  } else {
    for (const o of scene.himself()) set(o as Obj, false);
    for (const b of scene.between) if (b.to === from) set(b.obj as unknown as Obj, false);
    for (const wall of ['nw', 'ne'] as const) if (drop[wall]) { for (const o of wallParts(scene, wall)) set(o, false); set(scene.low[wall] as unknown as Obj, true); }
  }
  const follow = scene.follow, lit = follow?.intensity ?? 0;
  if (follow) follow.intensity = 0;

  // Through a camera the size of the picture: the renderer believes, for a moment, that
  // the picture is the screen.
  const cam = new Phaser.Cameras.Scene2D.Camera(0, 0, W, H);
  cam.setScene(scene, false);
  cam.setZoom(s).centerOn(a.x + a.w / 2, a.y + a.h / 2);
  const size = { width: r.width, height: r.height, drawingBufferHeight: r.drawingBufferHeight };
  const target = (tex as unknown as { renderTarget: Phaser.Renderer.WebGL.RenderTarget }).renderTarget;
  const fake = r as unknown as { width: number; height: number; drawingBufferHeight: number; setProjectionMatrix(w: number, h: number): void; resetProjectionMatrix(): void };
  scene.sys.displayList.depthSort();
  (cam as unknown as { preRender(): void }).preRender();
  r.flush();
  Object.assign(fake, { width: W, height: H, drawingBufferHeight: H });
  fake.setProjectionMatrix(W, H);
  target.clear(); // (it may hold an older picture)
  target.bind(true);
  r.gl.enable(r.gl.SCISSOR_TEST);
  r.render(scene, scene.children.list.filter((o) => (o as Obj).visible), cam);
  r.flush();
  target.unbind(true);
  Object.assign(fake, size);
  fake.resetProjectionMatrix(); // (the picture is stored bottom up: shown with flipY)
  r.gl.enable(r.gl.SCISSOR_TEST);
  r.resetScissor();
  r.gl.viewport(0, 0, r.width, r.height);
  cam.destroy();

  if (follow) follow.intensity = lit;
  was.forEach((v, o) => o.setVisible(v));
  const still = { key, x: a.x, y: a.y, scale: 1 / s };
  if (!only) scene.lastStill = still;
  return still;
}

type View = { id: RoomId; img: Phaser.GameObjects.Image; lit: number; toLit: number; alpha: number; toAlpha: number; brief?: string };
type Slide = { parts: { o: Obj; y: number }[]; mask: Phaser.Display.Masks.GeometryMask; shape: Phaser.GameObjects.Graphics; t: number; down: boolean; travel: number; done: () => void };

/** The rooms next door, as the room he's in shows them. */
export class Neighbours {
  private views: View[] = [];
  private slides: Slide[] = [];
  constructor(private scene: BunkerScene) {}

  get busy() { return this.slides.length > 0 || this.views.some((v) => v.lit !== v.toLit || v.alpha !== v.toAlpha); }
  shown(id: RoomId) { return this.views.find((v) => v.id === id); }

  /** Lay a room's picture where it stands. `lit`: how lit it starts (it dims from there); `alpha` likewise. */
  show(id: RoomId, still: Still, o: { lit?: number; alpha?: number; gone?: boolean } = {}) {
    this.remove(id);
    const me = placeOf(this.scene.room.id)!.at!, at = placeOf(id)!.at!, p = iso(at.x - me.x, at.y - me.y);
    // Behind his room, or just over its floor if it's in front (never over him).
    const front = at.x >= me.x + this.scene.room.w - 0.01 || at.y >= me.y + this.scene.room.h - 0.01;
    const img = this.scene.add.image(p.x + still.x, p.y + still.y, still.key).setOrigin(0, 0).setFlipY(true).setScale(still.scale).setDepth(front ? -3000 : -20000);
    this.scene.flat(img);
    const v = { id, img, lit: o.lit ?? 0, toLit: 0, alpha: o.alpha ?? 0, toAlpha: o.gone ? 0 : 1 };
    this.views.push(v); this.paint(v);
  }
  /** His own room as it looked from next door, over it all, fading: it lights up. */
  lightUp(still: Still) {
    const img = this.scene.add.image(still.x, still.y, still.key).setOrigin(0, 0).setFlipY(true).setScale(still.scale).setDepth(8000);
    this.scene.flat(img);
    const v = { id: '', img, lit: 0, toLit: 0, alpha: 1, toAlpha: 0 };
    this.views.push(v); this.paint(v);
  }
  /** What stands on the floor of the room he just left: in front of its sinking walls, while they sink. */
  standing(id: RoomId, still: Still) {
    const me = placeOf(this.scene.room.id)!.at!, q = placeOf(id)!.at!, p = iso(q.x - me.x, q.y - me.y);
    const img = this.scene.add.image(p.x + still.x, p.y + still.y, still.key).setOrigin(0, 0).setFlipY(true).setScale(still.scale).setDepth(8055);
    this.scene.flat(img);
    const v = { id: '', img, lit: 1, toLit: 0, alpha: 1, toAlpha: 1, brief: still.key };
    this.views.push(v); this.paint(v);
  }
  remove(id: RoomId) { this.views = this.views.filter((v) => v.id !== id || (v.img.destroy(), false)); }
  clear() {
    for (const v of this.views) { v.img.destroy(); if (v.brief) this.scene.textures.remove(v.brief); }
    for (const s of this.slides) this.end(s);
    this.views = []; this.slides = [];
  }

  /** His room's own wall, rising from its low edge to its full height. */
  rise(wall: 'nw' | 'ne') {
    this.slide(wallParts(this.scene, wall), wall, { x: 0, y: 0 }, this.scene.room.w, this.scene.room.h, this.scene.room.wallH, false, () => {});
  }
  /** A wall of the room he just left, sinking out of the way (in front of this room, never of him). */
  sink(id: RoomId, wall: 'nw' | 'ne', still: Still) {
    const me = placeOf(this.scene.room.id)!.at!, q = placeOf(id)!, off = { x: q.at!.x - me.x, y: q.at!.y - me.y }, p = iso(off.x, off.y);
    const img = this.scene.add.image(p.x + still.x, p.y + still.y, still.key).setOrigin(0, 0).setFlipY(true).setScale(still.scale).setDepth(8050);
    this.scene.flat(img);
    this.slide([img as unknown as Obj], wall, off, q.room!.w, q.room!.h, q.room!.wallH, true, () => { img.destroy(); this.scene.textures.remove(still.key); });
  }
  private slide(list: Obj[], wall: 'nw' | 'ne', off: { x: number; y: number }, w: number, h: number, wallH: number, down: boolean, done: () => void) {
    // Seen only above its foot, so it goes into the floor.
    const a = iso(off.x, off.y), b = wall === 'nw' ? iso(off.x, off.y + h) : iso(off.x + w, off.y), up = wallH + 200;
    const shape = this.scene.make.graphics({}, false), V = (x: number, y: number) => new Phaser.Math.Vector2(x, y);
    shape.fillStyle(0xffffff).fillPoints([V(a.x, a.y), V(b.x, b.y), V(b.x, b.y - up), V(a.x, a.y - up)], true);
    const mask = shape.createGeometryMask();
    const s: Slide = { parts: list.map((o) => ({ o, y: o.y })), mask, shape, t: 0, down, travel: wallH - LOW, done };
    for (const { o } of s.parts) (o as unknown as Phaser.GameObjects.Image).setMask(mask);
    this.slides.push(s); this.step(s);
  }
  private step(s: Slide) {
    const k = Phaser.Math.Easing.Sine.InOut(Math.min(1, s.t / SWAP)), d = (s.down ? k : 1 - k) * s.travel;
    for (const p of s.parts) p.o.y = p.y + d;
  }
  private end(s: Slide) {
    for (const p of s.parts) { if (!p.o.scene) continue; p.o.y = p.y; (p.o as unknown as Phaser.GameObjects.Image).clearMask(); }
    s.mask.destroy(); s.shape.destroy(); s.done();
  }

  private paint(v: View) {
    const f = (c: number) => Math.round(c + (255 - c) * v.lit);
    v.img.setTint(Phaser.Display.Color.GetColor(f(DIM.r), f(DIM.g), f(DIM.b))).setAlpha(v.alpha).setVisible(v.alpha > 0);
  }
  update(dt: number) {
    const to = (a: number, b: number) => a + Phaser.Math.Clamp(b - a, -dt / SWAP, dt / SWAP);
    for (const v of this.views) {
      if (v.lit === v.toLit && v.alpha === v.toAlpha) continue;
      v.lit = to(v.lit, v.toLit); v.alpha = to(v.alpha, v.toAlpha); this.paint(v);
    }
    for (const v of this.views) if (v.brief && v.lit === 0) { v.img.destroy(); this.scene.textures.remove(v.brief); }
    this.views = this.views.filter((v) => !(v.brief && v.lit === 0));
    this.views = this.views.filter((v) => v.toAlpha > 0 || v.alpha > 0 || (v.img.destroy(), false));
    for (const s of this.slides) { s.t += dt; this.step(s); if (s.t >= SWAP) this.end(s); }
    this.slides = this.slides.filter((s) => s.t < SWAP);
  }
}

/** Whether a spot next door (in his room's tiles) is hidden behind his own room's walls. */
export function behindWall(scene: BunkerScene, g: { gx: number; gy: number }) {
  const { w, h, wallH, id } = scene.room;
  const hides = (d: number, at: number, len: number, side: 'west' | 'north') => {
    const up = 2 * d * HH;
    if (d <= 0 || at + d < 0 || at + d > len || up > wallH) return false;
    return !doorsOf(id).some((o) => o.side === side && Math.abs(at + d - o.at) < o.half && up < (o.h ?? 150));
  };
  return hides(-g.gx, g.gy, h, 'west') || hides(-g.gy, g.gx, w, 'north');
}
