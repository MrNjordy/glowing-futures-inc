import Phaser from 'phaser';
import type { BunkerScene, Lamp } from '../BunkerScene';
import { put } from '../draw';
import { fineCanvas } from '../fine';
import type { Kind } from '../fishing/numbers';
import { CATCHES } from '../fishing/catches';
import { PLATE, paintCatch } from '../fishing/things';
import type { Entry } from '../interact';
import { HH, HW, iso } from '../iso';
import type { Pieces } from '../net/household';
import { shared } from '../net/seam';
import type { Seat } from '../seats';
import { FT } from '../works';
import { BED, CHAIR, LAMP, type Look, TANK, artOf, paint } from './art';
import { FRONT, type Point, type Standing, type Turn, boxOf, inRoom, piece, placesOn, seatOf, sizeOf, solidOf } from './pieces';

// One piece of furniture, standing in somebody's room: its picture, sorted among whoever walks there, and what it does. It is made and
// taken away again as the world says (room.ts). Pictures are painted when they are first needed and kept for as long as the room is open.

export type Item = Pieces[number];
const FACE = ['SW', 'SE', 'NE', 'NW'] as const;
const SLICE = HW / 2; // px: something long is cut in slices, each sorted by the floor under it

/** The picture of a piece, painted once for this room. */
export function picture(scene: BunkerScene, what: Item['what'], turn: Turn, look: Look = '') {
  const key = `${scene.sys.settings.key}:${what}:${turn}:${look}`;
  if (!scene.textures.exists(key)) { put(scene, key, paint(what, turn, look).c); mine(scene, key); }
  return key;
}
/** Painted after the room was built: nobody else would throw it away. */
function mine(scene: BunkerScene, key: string) { scene.life.addEventListener('abort', () => { if (scene.textures.exists(key)) scene.textures.remove(key); }); }
/** Where the corner of a piece's picture goes: its own corner nearest the back of the room is at (x, y). */
export function cornerOf({ what, x, y, turn }: Standing) { const [, d] = sizeOf(what, turn), p = iso(x, y); return { x: p.x - d * HW - 14, y: p.y - artOf(what).tall - 14 }; }

/** How long a fish looks in the tank, px: a bigger catch is always the longer, though not to scale. */
const long = (cm: number) => 14 + 32 * Phaser.Math.Clamp(Math.log(cm / 4) / Math.log(155 / 4), 0, 1);
export const says = (kind: Kind, cm: number) => `${CATCHES[kind].name} · ${cm.toFixed(1)} cm`;

export class Stand {
  readonly solid?: { x0: number; y0: number; x1: number; y1: number };
  readonly shapes: Phaser.GameObjects.Image[] = [];
  seats: Seat[] = [];
  private entry?: Entry;
  private more: Phaser.GameObjects.Image[] = [];
  private over?: Phaser.GameObjects.Image;
  private light?: { lamp: Lamp; glow: Phaser.GameObjects.Image };
  private swims?: { img: Phaser.GameObjects.Image; keys: [string, string]; range: number; at: Phaser.Math.Vector2; way: Phaser.Math.Vector2 };
  private look: Look = '';
  private t = Math.random() * 20;

  /** `by`: the nearest place to him from where it can be used. */
  constructor(private scene: BunkerScene, public item: Item, private o: { by: (s: Stand) => Point | undefined; own: () => boolean; tank: (id: number) => void }) {
    const { what, turn, x, y } = item, art = artOf(what), size = sizeOf(what, turn), at = cornerOf(item), mid = x + y + (size[0] + size[1]) / 2, solid = solidOf(item);
    const wide = (size[0] + size[1]) * HW + 28, key = picture(scene, what, turn);
    const add = (depth: number, k = key) => { const i = scene.add.image(at.x, at.y, k).setOrigin(0, 0).setPipeline('Light2D').setDepth(depth); scene.flat(i); return i; };
    if (piece(what).flat) this.shapes.push(add(-9000 + mid / 1000));
    else if (size[0] + size[1] <= 1.5) this.shapes.push(add(mid));
    else for (let from = 0; from < wide; from += SLICE) {
      // The floor under this slice, from its far edge to its near one: sorted by the middle of that.
      const c = Phaser.Math.Clamp((from + SLICE / 2 - 14) / HW - size[1], -size[1] + 0.01, size[0] - 0.01), far = Math.max(0, c) + Math.max(0, -c), near = Math.min(size[0], size[1] + c) + Math.min(size[1], size[0] - c);
      this.shapes.push(add(x + y + (far + near) / 2).setCrop(from, 0, Math.min(SLICE, wide - from), 1e4));
    }
    if (solid) { const [x0, y0, x1, y1] = solid; this.solid = { x0, y0, x1, y1 }; }
    if (art.looks?.includes('over') && turn > 1 && what === 'chair') this.over = add(mid + 0.04, picture(scene, what, turn, 'over')).setVisible(false);
    if (what === 'bunk' && (turn === 0 || turn === 3)) this.over = add(mid + 0.96, picture(scene, what, turn, 'over')).setVisible(false);
    if (what === 'tank' && turn > 1) this.more.push(add(mid + 0.004, picture(scene, what, turn, 'over')));
    this.uses(mid); this.state(item);
  }

  private uses(mid: number) {
    const { scene, item } = this, { what, turn, id } = item, spec = piece(what), by = () => this.o.by(this) ?? { x: 99, y: 99 }, near = () => !!this.o.by(this);
    const places = placesOn(what);
    if (places.length) {
      this.seats = places.map(({ at, lie }, i): Seat => {
        const p = inRoom(item, at), f = FRONT[turn], away = turn > 1;
        if (lie) {
          const neck = inRoom(item, [spec.size[0] - 0.56, at[1]]), n = iso(neck.x, neck.y), a = Math.atan2(HW, HH);
          return { ...p, n: seatOf(id, i), face: 'S', z: BED.top, knees: { x: 0, y: 0 }, depth: turn === 0 || turn === 3 ? mid + 0.92 : mid - 0.04, shins: mid, over: this.over, lie: { x: n.x, y: n.y - BED.z, angle: [Math.PI - a, a, -a, a - Math.PI][turn] } };
        }
        return { ...p, n: seatOf(id, i), face: FACE[turn], z: CHAIR.z, knees: { x: f.x * 0.3, y: f.y * 0.3 }, depth: mid + (away ? 0.02 : 0.05), shins: mid + (away ? -0.02 : 0.06), over: this.over };
      });
      this.entry = scene.addSeats(spec.name, this.shapes, by, this.seats, near);
      if (this.entry) this.entry.reach = 0.42;
    } else if (spec.lamp) this.entry = scene.interact.add({
      name: spec.name, kind: 'object', shapes: this.shapes, reach: 0.42, spot: by, available: near,
      prompt: () => (this.item.off ? 'E · Switch it on' : 'E · Switch it off'), verb: () => (this.item.off ? 'On' : 'Off'), use: () => shared!.homes.lamp(id, !!this.item.off),
    });
    else if (spec.tank) this.entry = scene.interact.add({
      name: spec.name, kind: 'object', shapes: this.shapes, reach: 0.42, spot: by, available: near,
      prompt: () => (this.o.own() ? (this.item.fish ? 'E · See to the fish' : 'E · Put in a fish') : this.item.fish ? says(this.item.fish.kind as Kind, this.item.fish.cm) : 'Nobody lives here yet'),
      verb: () => 'Fish', use: () => { if (this.o.own()) this.o.tank(id); },
    });
  }

  /** What may change while it stands where it is. */
  state(item: Item) {
    const { scene } = this, had = this.item; this.item = item;
    if (piece(item.what).lamp && (!this.light) !== !!item.off) {
      if (item.off) { this.light?.glow.destroy(); if (this.light) scene.dropLamp(this.light.lamp); this.light = undefined; }
      else {
        const [w, d] = sizeOf(item.what, item.turn), f = iso(item.x + w / 2, item.y + d / 2), at = { x: f.x, y: f.y - LAMP.z };
        const glow = scene.add.image(at.x, at.y + 6, 'glow').setTint(0xffa638).setBlendMode('ADD').setScale(0.95, 0.85).setAlpha(0.34).setDepth(item.x + item.y + 0.52);
        const lamp = scene.addLamp(at, { x: f.x, y: f.y + 8 }, 0xffc061, { radius: 300, intensity: 0.95, pool: 1.3, poolAlpha: 0.15, halo: false, steady: true });
        scene.flat(glow); scene.flat(lamp.pool); this.light = { lamp, glow };
      }
    }
    this.show(item.what === 'lamp' && !item.off ? 'lit' : this.look === 'used' ? 'used' : '');
    if (piece(item.what).tank && (!this.swims !== !item.fish || had.fish?.kind !== item.fish?.kind || had.fish?.cm !== item.fish?.cm)) this.fish();
  }
  private show(look: Look) {
    if (look === this.look) return;
    this.look = look; const key = picture(this.scene, this.item.what, this.item.turn, look);
    for (const s of this.shapes) { const c = s.isCropped ? (s as unknown as { _crop: { x: number; width: number } })._crop : undefined, from = c?.x, w = c?.width; s.setTexture(key); if (from !== undefined) s.setCrop(from, 0, w!, 1e4); }
  }

  /** The one that lives in it, drawn along the glass on our side, looking either way. */
  private fish() {
    const { scene, item } = this; this.swims?.img.destroy(); this.swims = undefined;
    if (!item.fish) return;
    const kind = item.fish.kind as Kind, l = long(item.fish.cm), k = l / (PLATE.w * 0.86), rise = item.turn % 2 ? -HH / FT : HH / FT, run = HW / FT, w = PLATE.w * k, h = PLATE.h * k;
    const keys = ([1, -1] as const).map((way) => {
      const key = `${scene.sys.settings.key}:fish:${kind}:${l.toFixed(1)}:${item.turn % 2}:${way}`;
      if (!scene.textures.exists(key)) {
        const { c, ctx } = fineCanvas(w * run + 2, h + w * Math.abs(rise) + 2), pic = paintCatch(kind);
        ctx.setTransform(run, rise, 0, 1, 1, 1 + (rise < 0 ? w * -rise : 0)); if (way < 0) { ctx.translate(w, 0); ctx.scale(-1, 1); } ctx.drawImage(pic, 0, 0, w, h); put(scene, key, c); mine(scene, key);
      }
      return key;
    }) as [string, string];
    const [u0, v0, z0, u1, v1, z1] = TANK.water, front = item.turn < 2, a = inRoom(item, front ? [u0, v1 - 0.1] : [u1, v0 + 0.1]), b = inRoom(item, front ? [u1, v1 - 0.1] : [u0, v0 + 0.1]);
    // (From the left of the glass to its right, as we see it.)
    const p = iso(a.x, a.y), q = iso(b.x, b.y), span = Math.max(0, (u1 - u0) * FT - l - 7) / 2, way = new Phaser.Math.Vector2(q.x - p.x, q.y - p.y).scale(1 / ((u1 - u0) * FT));
    const img = scene.add.image(0, 0, keys[0]).setDepth(this.shapes[0].depth + 0.002).setAlpha(0.94); scene.flat(img);
    this.swims = { img, keys, range: span, at: new Phaser.Math.Vector2((p.x + q.x) / 2, (p.y + q.y) / 2 - (z0 + z1) / 2 - 3), way }; this.update(0);
  }

  update(dt: number) {
    this.t += dt; const f = this.swims;
    if (f) {
      const a = this.t * 0.42, s = Math.sin(a) * f.range, right = Math.cos(a) > 0;
      f.img.setTexture(f.keys[right ? 1 : 0]).setPosition(f.at.x + f.way.x * s, f.at.y + f.way.y * s + Math.sin(this.t * 1.3) * 2);
    }
    if (this.light) this.light.glow.setAlpha(0.33 + 0.02 * Math.sin(this.t * 7));
    if (this.item.what === 'bunk') this.show(this.seats.some((s) => this.scene.sat === s || shared!.taken(s.n!)) ? 'used' : '');
  }

  /** Not shown where it stands: it is in his hand (arrange.ts). */
  lift(on: boolean) { for (const i of [...this.shapes, ...this.more, ...(this.swims ? [this.swims.img] : [])]) i.setVisible(!on); this.light?.glow.setVisible(!on); }

  /** Gone. Somebody drawn on it is on their feet first. */
  clear() {
    const { scene } = this;
    if (this.entry) scene.interact.remove(this.entry);
    scene.dropSeats(this.seats); if (this.light) { this.light.glow.destroy(); scene.dropLamp(this.light.lamp); }
    this.swims?.img.destroy();
    for (const i of [...this.shapes, ...this.more, ...(this.over ? [this.over] : [])]) i.destroy();
  }
  get box() { return boxOf(this.item); }
  /** How far to the front it is drawn, and whether it is drawn there (world px). */
  get top() { return this.shapes[0].depth; }
  covers(x: number, y: number) {
    const [s] = this.shapes, u = x - s.x, v = y - s.y, f = s.frame;
    return u >= 0 && v >= 0 && u < f.cutWidth && v < f.cutHeight && this.scene.textures.getPixelAlpha(Math.floor(u), Math.floor(v), s.texture.key) >= 140;
  }
}
