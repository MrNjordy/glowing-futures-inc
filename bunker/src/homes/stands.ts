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
import { posterKey, type Poster, openNotice } from '../posters';
import type { Seat } from '../seats';
import { FT } from '../works';
import { BED, CHAIR, LAMP, type Look, TANK, artOf, paint } from './art';
import { CABINET, MUSHROOM, PORTHOLE, SOFA, panes, wayOf } from './crafted';
import { ARMCHAIR, DIAL, STOOL } from './goods';
import { lid, locker, roll, shutter, tick } from './noises';
import { FRONT, type Point, type Standing, type Turn, boxOf, inRoom, isLit, piece, placesOn, roomFor, seatOf, sizeOf, solidOf } from './pieces';

// One piece of furniture, standing in somebody's room: its picture, sorted among whoever walks there, and what it does. It is made and
// taken away again as the world says (room.ts). Pictures are painted when they are first needed and kept for as long as the room is open.

export type Item = Pieces[number];
const FACE = ['SW', 'SE', 'NE', 'NW'] as const;
const SLICE = HW / 2; // px: something long is cut in slices, each sorted by the floor under it
const WALLS = -4938;   // the depth of what hangs on the walls: before them and their lamps, behind everything that stands on the floor
const SITS: Partial<Record<Item['what'], number>> = { chair: CHAIR.z, stool: STOOL.z, armchair: ARMCHAIR.z, sofa: SOFA.z };
/** How far whoever sits in an armchair leans, once its back is all the way over; and how long that takes, seconds, there and up again. */
const LEAN = { most: 0.19, back: 3.2, up: 1.1 } as const;
/** The catches that glow by themselves: a Geiger counter near one of these ticks faster. */
export const GLOWS: readonly Kind[] = ['bream', 'lampfish', 'constellation'];

let textures: Phaser.Textures.TextureManager | undefined;
/** The game's pictures: known once there is a room. */
export const seeTextures = (t: Phaser.Textures.TextureManager) => { textures = t; };
/** One of our posters, as it hangs on walls, if it has loaded. */
export const posterOf = (id: string) => { const key = posterKey({ id } as Poster); return textures?.exists(key) ? textures.get(key).getSourceImage() as CanvasImageSource : undefined; };
/** What a piece shows, where that can be chosen, or whether it is lit, or open. */
export const lookOf = (it: { what: Item['what']; look?: string; off?: boolean; open?: boolean }): Look => { const { looks, lamp, opens } = piece(it.what); return looks ? it.look ?? looks[0] : lamp && !it.off ? 'lit' : opens && it.open ? 'open' : ''; };
/** How a lit one lights the room: the middle of it, px above the floor, and its colour. */
const SHINES: Partial<Record<Item['what'], { z: number; tint: number; lamp: number; radius: number; much: number }>> = { lamp: { z: LAMP.z, tint: 0xffa638, lamp: 0xffc061, radius: 300, much: 0.95 }, mushroom: { z: MUSHROOM.z, tint: 0xffc23a, lamp: 0xffd488, radius: 240, much: 0.5 }, cabinet: { z: CABINET.z, tint: 0x3dff62, lamp: 0x8dffa0, radius: 240, much: 0.8 } };
/** The Mushroom Lamp looks at whoever comes this near (tiles), and goes on for a moment after they have gone (seconds). */
const LOOKS = { near: 3.2, after: 1.6, each: 0.07 } as const;
/** How long something is half open, and how far a sofa rolls: three centimetres (px). */
const AJAR = 0.13, ROLLS = 2.2;

/** The picture of a piece, painted once for this room. */
export function picture(scene: BunkerScene, what: Item['what'], turn: Turn, look: Look = '', plate = false) {
  const key = `${scene.sys.settings.key}:${what}:${turn}:${look}${plate ? ':plate' : ''}`;
  if (!scene.textures.exists(key)) { put(scene, key, paint(what, turn, look, what === 'frame' ? posterOf(look) : undefined, plate).c); mine(scene, key); }
  return key;
}
/** The soft brass light around a piece with the maker's plate: its own outline, blurred, and a little of it on the floor. `wide`: how far it goes, px. `much`: how
 * strong, and how much that comes and goes. For its looks alone: no lamp, so it counts as none of the lamps that may be lit. */
const SHIMMER = { wide: 24, tint: '#ff9a2a', much: 0.46, sways: 0.08 } as const;
function shimmer(scene: BunkerScene, what: Item['what'], turn: Turn, look: Look) {
  // (The Mushroom Lamp looks around: one outline will do for all of that.)
  const from = picture(scene, what, turn, what === 'mushroom' ? '' : look, true), key = `${from}:shimmer`; if (scene.textures.exists(key)) return key;
  const pic = scene.textures.get(from).getSourceImage() as HTMLCanvasElement, { width: w, height: h } = pic, { wide } = SHIMMER, c = document.createElement('canvas'), ctx = c.getContext('2d')!, W = w + wide * 2, H = h + wide * 2, k = 0.5;
  // Soft as it is, half as fine will do. Only the shadow of the picture is drawn: the picture itself is far off to the left. (Blur and offset count in the canvas's own dots.)
  c.width = Math.ceil(W * k); c.height = Math.ceil(H * k); ctx.scale(k, k); ctx.shadowColor = SHIMMER.tint; ctx.shadowOffsetX = W * 2 * k;
  for (const blur of [wide * 0.9, wide * 0.4]) { ctx.shadowBlur = blur * k; ctx.drawImage(pic, wide - W * 2, wide, w, h); }
  put(scene, key, c); mine(scene, key); return key;
}
/** Painted after the room was built: nobody else would throw it away. */
function mine(scene: BunkerScene, key: string) { scene.life.addEventListener('abort', () => { if (scene.textures.exists(key)) scene.textures.remove(key); }); }
/** Where the corner of a piece's picture goes: its own corner nearest the back of the room is at (x, y). */
export function cornerOf({ what, x, y, turn }: Standing) { const [, d] = sizeOf(what, turn), p = iso(x, y); return { x: p.x - d * HW - 14, y: p.y - artOf(what).tall - 14 }; }

/** How long a fish looks in the tank, px: a bigger catch is always the longer, though not to scale. In a tank for several, all of them less. */
const long = (cm: number, several = false) => (several ? 11 : 14) + (several ? 19 : 32) * Phaser.Math.Clamp(Math.log(cm / 4) / Math.log(155 / 4), 0, 1);
export const says = (kind: Kind, cm: number) => `${CATCHES[kind].name} · ${cm.toFixed(1)} cm`;
/** The largest of them, and how many more there are. */
const lives = (fish: NonNullable<Item['fish']>) => { const [f] = [...fish].sort((a, b) => b.cm - a.cm); return `${says(f.kind as Kind, f.cm)}${fish.length > 1 ? `, and ${fish.length - 1} more` : ''}`; };

/** The picture of something that stands at (x, y), w by d tiles, its corner at `at`: something long is cut in slices, each sorted by the floor under it. */
export function upright(scene: BunkerScene, key: string, at: Point, x: number, y: number, [w, d]: readonly [number, number]) {
  const add = (depth: number) => { const i = scene.add.image(at.x, at.y, key).setOrigin(0, 0).setPipeline('Light2D').setDepth(depth); scene.flat(i); return i; }, wide = (w + d) * HW + 28, all: Phaser.GameObjects.Image[] = [];
  if (w + d <= 1.5) return [add(x + y + (w + d) / 2)];
  for (let from = 0; from < wide; from += SLICE) {
    // The floor under this slice, from its far edge to its near one: sorted by the middle of that.
    const c = Phaser.Math.Clamp((from + SLICE / 2 - 14) / HW - d, -d + 0.01, w - 0.01), far = Math.max(0, c) + Math.max(0, -c), near = Math.min(w, d + c) + Math.min(d, w - c);
    all.push(add(x + y + (far + near) / 2).setCrop(from, 0, Math.min(SLICE, wide - from), 1e4));
  }
  return all;
}

/** `by`: the nearest place to him from where it can be used. `own`: it's his. `tank`, `frame`: he sees to what is in it. `glow`: how close to it something glows, 0 to 1. */
export type Uses = {
  by: (s: Stand) => Point | undefined; own: () => boolean; tank: (id: number) => void; frame: (id: number) => void; glow: (s: Stand) => number;
  /** What else a piece can do, in somebody's own room (quirks/home.ts). */
  odd?: (s: Stand, by: () => Point | undefined) => Entry | undefined;
  /** In the Company Store it can be looked at, tried and bought instead: what the numbers of its places are there, how high it stands (px), what hangs
   * away from the walls, and what happens then. */
  shop?: { seat: number; up: number; free?: boolean; open: (s: Stand) => void };
};
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export class Stand {
  readonly solid?: { x0: number; y0: number; x1: number; y1: number };
  readonly shapes: Phaser.GameObjects.Image[] = [];
  seats: Seat[] = [];
  private entry?: Entry;
  private more: Phaser.GameObjects.Image[] = [];
  private over?: Phaser.GameObjects.Image;
  private light?: { lamp: Lamp; glow: Phaser.GameObjects.Image };
  private swims: { img: Phaser.GameObjects.Image; keys: [string, string]; range: number; at: Phaser.Math.Vector2; way: Phaser.Math.Vector2; pace: number; from: number }[] = [];
  /** Half open, for so much longer. */
  private ajar = 0;
  /** Which way its head looks, which way it wants to, and since when nobody is near. */
  private head = 0; private wants = 0; private alone = 99; private nod = 0;
  /** How far it has rolled, and how fast. */
  private rolled = { x: 0, v: 0, sat: 0 };
  private look: Look = '';
  private t = Math.random() * 20;
  private leans = 0;
  /** Around one with the maker's plate. */
  private shine?: Phaser.GameObjects.Image;
  private counter?: { needle: Phaser.GameObjects.Graphics; at: number; kick: number };

  private up: number;

  constructor(private scene: BunkerScene, public item: Item, private o: Uses) {
    const { what, turn, x, y } = item, art = artOf(what), size = sizeOf(what, turn), at = cornerOf(item), hangs = !!piece(what).wall && !o.shop?.free, mid = x + y + (size[0] + size[1]) / 2, solid = solidOf(item);
    this.up = o.shop?.up ?? 0; at.y -= this.up;
    const key = picture(scene, what, turn, this.look = piece(what).looks ? lookOf(item) : '', item.plate);
    const add = (depth: number, k = key) => { const i = scene.add.image(at.x, at.y, k).setOrigin(0, 0).setPipeline('Light2D').setDepth(depth); scene.flat(i); return i; };
    if (hangs) this.shapes.push(add(WALLS + mid / 100));
    else if (piece(what).flat) this.shapes.push(add(-9000 + mid / 1000));
    else if (piece(what).wall) this.shapes.push(add(mid));
    else this.shapes.push(...upright(scene, key, at, x, y, size));
    if (solid) { const [x0, y0, x1, y1] = solid; this.solid = { x0, y0, x1, y1 }; }
    if (item.plate) { const { wide } = SHIMMER; this.shine = scene.add.image(at.x - wide, at.y - wide, shimmer(scene, what, turn, this.look)).setOrigin(0, 0).setScale(2).setBlendMode('ADD').setAlpha(SHIMMER.much).setDepth(Math.min(...this.shapes.map((i) => i.depth)) - 0.01); scene.flat(this.shine); }
    if (what === 'armchair') this.over = add(mid + 0.07, picture(scene, what, turn, 'over')).setVisible(false);
    if (what === 'geiger') { this.counter = { needle: scene.add.graphics().setDepth(this.shapes[0].depth + 0.001), at: 0, kick: 0 }; scene.flat(this.counter.needle); }
    if (art.looks?.includes('over') && turn > 1 && what === 'chair') this.over = add(mid + 0.04, picture(scene, what, turn, 'over')).setVisible(false);
    if (what === 'bunk' && (turn === 0 || turn === 3)) this.over = add(mid + 0.96, picture(scene, what, turn, 'over')).setVisible(false);
    if (what === 'tank' && turn > 1) this.more.push(add(mid + 0.004, picture(scene, what, turn, 'over')));
    if (what === 'mushroom') this.head = this.wants = wayOf(FRONT[turn].x, FRONT[turn].y);
    this.uses(mid); this.state(item, true);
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
        if (what === 'sofa') return this.place(p, i, away);
        return { ...p, n: this.o.shop ? this.o.shop.seat + i : seatOf(id, i), face: FACE[turn], z: SITS[what]! + this.up, knees: { x: f.x * 0.3, y: f.y * 0.3 }, depth: mid + (away ? 0.02 : 0.05), shins: mid + (away ? -0.02 : 0.06), over: this.over };
      });
      this.entry = scene.addSeats(spec.name, this.shapes, by, this.seats, near);
      if (this.entry) { this.entry.reach = 0.42; if (this.o.shop) this.sell(this.entry); }
    } else if (this.o.shop) this.entry = scene.interact.add({ name: spec.name, kind: 'object', shapes: this.shapes, reach: 0.42, spot: by, available: near, prompt: () => `E · ${spec.name}`, verb: () => 'Look', use: () => this.o.shop!.open(this) });
    else if (spec.lamp) this.entry = scene.interact.add({
      name: spec.name, kind: 'object', shapes: this.shapes, reach: 0.42, spot: by, available: near,
      prompt: () => (this.item.off ? 'E · Switch it on' : 'E · Switch it off'), verb: () => (this.item.off ? 'On' : 'Off'), use: () => shared!.homes.lamp(id, !!this.item.off),
    });
    else if (spec.opens) this.entry = scene.interact.add({
      name: spec.name, kind: 'object', shapes: this.shapes, reach: 0.42, spot: by, available: near,
      prompt: () => (this.item.open ? 'E · Shut it' : 'E · Open it'), verb: () => (this.item.open ? 'Shut' : 'Open'), use: () => shared!.homes.open(id, !this.item.open),
    });
    else if (spec.tank) this.entry = scene.interact.add({
      name: spec.name, kind: 'object', shapes: this.shapes, reach: 0.42, spot: by, available: near,
      prompt: () => (this.o.own() ? (this.item.fish ? 'E · See to the fish' : 'E · Put in a fish') : this.item.fish ? lives(this.item.fish) : 'Nobody lives here yet'),
      verb: () => 'Fish', use: () => { if (this.o.own()) this.o.tank(id); },
    });
    else if (spec.bottles) this.entry = scene.interact.add({ name: spec.name, kind: 'object', shapes: this.shapes, reach: 0.42, spot: by, available: near, prompt: () => 'E · Take a bottle', verb: () => 'Take', use: () => shared!.homes.bottle(id) });
    else if (what === 'frame') this.entry = scene.interact.add({
      name: spec.name, kind: 'object', shapes: this.shapes, reach: 0.42, spot: by, available: () => near() && (this.o.own() || !!this.poster()), prompt: () => (this.o.own() ? 'E · Choose a poster' : 'E · Read poster'), verb: () => (this.o.own() ? 'Choose' : 'Read'),
      use: () => { const p = this.poster(); if (this.o.own()) this.o.frame(id); else if (p) openNotice(p); },
    });
    else if (what === 'window') this.entry = scene.interact.add({
      name: spec.name, kind: 'object', shapes: this.shapes, reach: 0.42, spot: by, available: () => near() && this.o.own(), prompt: () => (lookOf(this.item) === 'real' ? 'E · Back to the meadow' : 'E · The real view'), verb: () => 'View',
      use: () => shared!.homes.dress(id, lookOf(this.item) === 'real' ? 'meadow' : 'real'),
    });
    else if (what === 'geiger') this.entry = scene.interact.add({ name: spec.name, kind: 'object', shapes: this.shapes, reach: 0.42, spot: by, available: near, prompt: () => 'This is normal.', verb: () => 'Look', use: () => {} });
    else this.entry = this.o.odd?.(this, () => this.o.by(this));
  }
  /** The poster in it. */
  poster() { const look = lookOf(this.item); return this.scene.posters().find((p) => p.id === look); }
  /** In the store one looks at it first, and from there sits down. */
  private sell(e: Entry) {
    const { scene } = this, sit = e.use, on = () => !!scene.sat && this.seats.includes(scene.sat), stand = e.prompt, verb = e.verb!;
    this.try = sit; e.available = () => on() || (!scene.sitting && !!this.o.by(this)); e.prompt = () => (on() ? stand() : `E · ${e.name}`); e.verb = () => (on() ? verb() : 'Look'); e.use = () => { if (on()) sit(); else this.o.shop!.open(this); };
  }
  /** Sit down on it, if nobody does. */
  try?: () => void;

  /** One of the two places on a sofa: in front of its slices that are behind him, with the arm or the back that is in front of him over him alone. */
  private place(p: Point, i: number, away: boolean): Seat {
    const { scene, item } = this, { turn, id, x, y } = item, [w, d] = sizeOf(item.what, turn), f = FRONT[turn], c = p.x - x - (p.y - y), wide = 0.36, slice = (q: number) => { const far = Math.max(0, q) + Math.max(0, -q), near = Math.min(w, d + q) + Math.min(d, w - q); return x + y + (far + near) / 2; };
    const depth = Math.max(slice(Math.min(w - 0.01, c + wide)), slice(Math.max(0.01 - d, c - wide))) + 0.02, at = cornerOf(item), over = scene.add.image(at.x, at.y, picture(scene, item.what, turn, 'over', item.plate)).setOrigin(0, 0).setPipeline('Light2D').setDepth(depth + 0.012).setVisible(false), mid = (c + d) * HW + 14; over.setCrop(mid - 44, 0, 88, 1e4); scene.flat(over); this.rides.push(over); this.more.push(over);
    return { ...p, n: seatOf(id, i), face: FACE[turn], z: SITS[item.what]!, knees: { x: f.x * 0.3, y: f.y * 0.3 }, depth, shins: away ? x + y + 0.02 : depth + 0.008, over };
  }
  /** What goes with it as it rolls, and is shown only while somebody sits there. */
  private rides: Phaser.GameObjects.Image[] = [];

  /** What may change while it stands where it is. `first`: it has just been put there, so nothing moves. */
  state(item: Item, first = false) {
    const { scene } = this, had = this.item; this.item = item;
    const lit = isLit(item); if (piece(item.what).opens && !first && !had.open !== !item.open) this.swing(!!item.open);
    if (SHINES[item.what] && !this.light !== !lit) {
      if (!lit) { this.light?.glow.destroy(); if (this.light) scene.dropLamp(this.light.lamp); this.light = undefined; }
      else {
        const [w, d] = sizeOf(item.what, item.turn), f = iso(item.x + w / 2, item.y + d / 2), S = SHINES[item.what]!, at = { x: f.x, y: f.y - S.z };
        const glow = scene.add.image(at.x, at.y + 6, 'glow').setTint(S.tint).setBlendMode('ADD').setScale(0.95, 0.85).setAlpha(0.34).setDepth(item.x + item.y + 0.52);
        const lamp = scene.addLamp(at, { x: f.x, y: f.y + 8 }, S.lamp, { radius: S.radius, intensity: S.much, pool: 1.3, poolAlpha: 0.15, halo: false, steady: true });
        scene.flat(glow); scene.flat(lamp.pool); this.light = { lamp, glow };
      }
    }
    if (item.what === 'mushroom') this.show(this.face()); else if (item.what !== 'bunk' && item.what !== 'armchair' && !this.ajar) this.show(lookOf(item));
    if (piece(item.what).tank && (first || JSON.stringify(had.fish) !== JSON.stringify(item.fish))) this.fish();
  }
  /** A lid, a door or a shutter: half way first. */
  private swing(open: boolean) { const near = this.heard(); ({ locker, cabinet: shutter } as Partial<Record<Item['what'], typeof lid>>)[this.item.what]?.(near, open); if (this.item.what === 'crate') lid(near, open); if (!still()) { this.ajar = AJAR; this.show('ajar'); } }
  /** How near he is to hear it: 1 beside it. */
  private heard() { const m = this.scene.here, b = boxOf(this.item); return 1 / (1 + 0.1 * ((m.x - (b[0] + b[2]) / 2) ** 2 + (m.y - (b[1] + b[3]) / 2) ** 2)); }
  private face() { return `${this.item.off ? '' : 'lit'}@${Math.round(this.head) % MUSHROOM.ways}`; }
  private show(look: Look) {
    if (look === this.look) return;
    this.look = look; const key = picture(this.scene, this.item.what, this.item.turn, look, this.item.plate); this.shine?.setTexture(shimmer(this.scene, this.item.what, this.item.turn, look));
    for (const s of this.shapes) { const c = s.isCropped ? (s as unknown as { _crop: { x: number; width: number } })._crop : undefined, from = c?.x, w = c?.width; s.setTexture(key); if (from !== undefined) s.setCrop(from, 0, w!, 1e4); }
  }

  /** Whoever lives in it: one along the glass on our side, several each in a lane of their own, the largest in the middle. They look the way they swim. */
  private fish() {
    const { scene, item } = this; for (const f of this.swims) f.img.destroy(); this.swims = [];
    const many = roomFor(item.what) > 1, all = [...(item.fish ?? [])].sort((a, b) => b.cm - a.cm), bowl = item.what === 'aquarium' ? panes(item.turn) : undefined;
    all.forEach((fish, i) => {
      // (A round window: with two of them toward us, they share them.)
      const pane = bowl?.[i % bowl.length], small = pane ? pane.r / PORTHOLE.r : 1, kind = fish.kind as Kind, l = long(fish.cm, many) * small, k = l / (PLATE.w * 0.86), rise = pane?.rise ?? (item.turn % 2 ? -HH / FT : HH / FT), run = pane?.run ?? HW / FT, w = PLATE.w * k, h = PLATE.h * k;
      const keys = ([1, -1] as const).map((way) => {
        const key = `${scene.sys.settings.key}:fish:${kind}:${l.toFixed(1)}:${rise ? (rise < 0 ? 1 : 0) : 'bowl'}:${way}`;
        if (!scene.textures.exists(key)) {
          const { c, ctx } = fineCanvas(w * run + 2, h + w * Math.abs(rise) + 2), pic = paintCatch(kind);
          ctx.setTransform(run, rise, 0, 1, 1, 1 + (rise < 0 ? w * -rise : 0)); if (way < 0) { ctx.translate(w, 0); ctx.scale(-1, 1); } ctx.drawImage(pic, 0, 0, w, h); put(scene, key, c); mine(scene, key);
        }
        return key;
      }) as [string, string];
      const img = scene.add.image(0, 0, keys[0]).setDepth(this.shapes[0].depth + 0.002 + (all.length - i) * 0.0001).setAlpha(0.94); scene.flat(img);
      if (pane) {
        // Across a round window: a lane is as long as the glass is wide there.
        const c = iso(item.x, item.y), lane = Math.floor(i / bowl!.length), up = [0, -13.5, 11.5, -11, 14][lane] * small, half = h / 2, r = pane.r - 1.5, range = Math.max(0, Math.sqrt(Math.max(0, r * r - (Math.abs(up) + half * 0.55) ** 2)) - l / 2);
        this.swims.push({ img, keys, range, at: new Phaser.Math.Vector2(c.x + pane.x, c.y + pane.y + up), way: new Phaser.Math.Vector2(pane.run, pane.rise), pace: [0.34, 0.47, 0.41, 0.53, 0.38][i], from: i * 2.3 }); return;
      }
      const [u0, v0, z0, u1, v1, z1] = TANK.water, front = item.turn < 2, a = inRoom(item, front ? [u0, v1 - 0.1] : [u1, v0 + 0.1]), b = inRoom(item, front ? [u1, v1 - 0.1] : [u0, v0 + 0.1]);
      // (From the left of the glass to its right, as we see it.)
      const p = iso(a.x, a.y), q = iso(b.x, b.y), span = Math.max(0, (u1 - u0) * FT - l - 7) / 2, way = new Phaser.Math.Vector2(q.x - p.x, q.y - p.y).scale(1 / ((u1 - u0) * FT));
      this.swims.push({ img, keys, range: span, at: new Phaser.Math.Vector2((p.x + q.x) / 2, (p.y + q.y) / 2 - (z0 + z1) / 2 - 3), way, pace: 0.42, from: 0 });
    });
    this.update(0);
  }

  update(dt: number) {
    this.t += dt;
    for (const f of this.swims) {
      const a = this.t * f.pace + f.from, s = Math.sin(a) * f.range, right = Math.cos(a) > 0;
      f.img.setTexture(f.keys[right ? 1 : 0]).setPosition(f.at.x + f.way.x * s, f.at.y + f.way.y * s + Math.sin(this.t * 1.3 + f.from) * (this.swims.length > 1 ? 1.2 : 2));
    }
    if (this.ajar && (this.ajar -= dt) <= 0) { this.ajar = 0; this.show(lookOf(this.item)); }
    if (this.light) this.light.glow.setAlpha(0.33 + 0.02 * Math.sin(this.t * 7));
    if (this.shine && !still()) this.shine.setAlpha(SHIMMER.much + SHIMMER.sways * Math.sin(this.t * 1.5));
    const { what } = this.item, sat = () => this.seats.some((s) => this.scene.sat === s || shared!.taken(s.n!));
    if (what === 'bunk') this.show(sat() ? 'used' : '');
    if (what === 'armchair') this.lean(dt, sat());
    if (what === 'mushroom') this.turnHead(dt);
    if (what === 'sofa') this.roll(dt);
    if (this.counter) this.count(dt);
  }
  /** Back it goes, slowly, and whoever is in it too. */
  private lean(dt: number, sat: boolean) {
    const want = sat ? 1 : 0; if (this.leans === want) return;
    this.leans = still() ? want : Phaser.Math.Clamp(this.leans + (sat ? dt / LEAN.back : -dt / LEAN.up), 0, 1);
    const k = this.leans * this.leans * (3 - 2 * this.leans), step = Math.round(k * ARMCHAIR.steps), { turn } = this.item, side = turn === 0 || turn === 3 ? 1 : -1;
    this.show(step ? String(step) : ''); this.over?.setTexture(picture(this.scene, 'armchair', turn, `over${step || ''}`)); for (const s of this.seats) s.lean = side * LEAN.most * k;
  }
  /** Round to whoever is nearest, a step at a time, and back to the front once they have gone. */
  private turnHead(dt: number) {
    const b = boxOf(this.item), x = (b[0] + b[2]) / 2, y = (b[1] + b[3]) / 2, n = MUSHROOM.ways; let best: Point | undefined, far: number = LOOKS.near;
    for (const p of [this.scene.here, ...shared!.people()]) { const d = Math.hypot(p.x - x, p.y - y); if (d < far) { far = d; best = p; } }
    if (best) { this.alone = 0; this.wants = wayOf(best.x - x, best.y - y); } else if ((this.alone += dt) > LOOKS.after) { const f = FRONT[this.item.turn]; this.wants = wayOf(f.x, f.y); }
    if (this.head === this.wants || (this.nod -= dt) > 0) return;
    this.nod = LOOKS.each; const way = ((this.wants - this.head + n * 1.5) % n) - n / 2; this.head = still() ? this.wants : (this.head + Math.sign(way) + n) % n; this.show(this.face());
  }
  /** Somebody sits down, and off it goes: three centimetres, and back once everybody is up. */
  private roll(dt: number) {
    const r = this.rolled, sat = this.seats.filter((s) => this.scene.sat === s || shared!.taken(s.n!)).length; if (sat > r.sat) { roll(this.heard()); r.v += 16; } r.sat = sat;
    const want = sat ? ROLLS : 0; if (r.x === want && !r.v) return;
    if (still()) { r.x = want; r.v = 0; } else { r.v += ((want - r.x) * 120 - r.v * 13) * Math.min(dt, 0.03); r.x += r.v * Math.min(dt, 0.03); if (Math.abs(want - r.x) < 0.02 && Math.abs(r.v) < 0.2) { r.x = want; r.v = 0; } }
    const at = cornerOf(this.item), side = this.item.turn % 2 ? -1 : 1, dx = r.x * 0.815, dy = r.x * 0.579 * side; for (const i of [...this.shapes, ...this.rides]) i.setPosition(at.x + dx, at.y - this.up + dy); this.shine?.setPosition(at.x + dx - SHIMMER.wide, at.y - this.up + dy - SHIMMER.wide);
  }
  /** The needle, and a tick now and then: more of both, the closer something glows. */
  private count(dt: number) {
    const c = this.counter!, k = this.o.glow(this), g = c.needle; if (Math.random() < dt * (0.6 + 11 * k * k)) { c.kick = Math.min(1, c.kick + 0.35); const m = this.scene.here, b = boxOf(this.item); if (g.visible) tick(1 / (1 + 0.14 * ((m.x - (b[0] + b[2]) / 2) ** 2 + (m.y - (b[1] + b[3]) / 2) ** 2))); }
    c.kick *= Math.exp(-dt * 9); const want = Math.min(1, 0.08 + 0.78 * k + (still() ? 0 : 0.2 * c.kick)); c.at += (want - c.at) * (1 - Math.exp(-dt * 14));
    const a = Math.PI * (1.2 + 0.6 * c.at), at = (r: number) => { const p = inRoom(this.item, [0.5 + (Math.cos(a) * r) / FT, 0.055]), q = iso(p.x, p.y); return { x: q.x, y: q.y - this.up - DIAL.z + Math.sin(a) * r }; }, p = at(0), q = at(DIAL.r - 2);
    g.clear().lineStyle(2.4, 0x2a1608, 1).lineBetween(p.x, p.y, q.x, q.y).lineStyle(1.1, 0xd8402a, 1).lineBetween(p.x, p.y, q.x, q.y).fillStyle(0x2a1608, 1).fillCircle(p.x, p.y, 2.2);
  }

  /** Not shown where it stands: it is in his hand (arrange.ts). */
  lift(on: boolean) { for (const i of [...this.shapes, ...this.more.filter((m) => !this.rides.includes(m)), ...this.swims.map((f) => f.img)]) i.setVisible(!on); this.light?.glow.setVisible(!on); this.shine?.setVisible(!on); this.counter?.needle.setVisible(!on); }

  /** Gone. Somebody drawn on it is on their feet first. */
  clear() {
    const { scene } = this;
    if (this.entry) scene.interact.remove(this.entry);
    scene.dropSeats(this.seats); if (this.light) { this.light.glow.destroy(); scene.dropLamp(this.light.lamp); }
    for (const f of this.swims) f.img.destroy(); this.counter?.needle.destroy(); this.shine?.destroy();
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
