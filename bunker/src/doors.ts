import { fineCanvas, fineTexture } from './fine';
import Phaser from 'phaser';
import { C, decal, text } from './decor';
import { HH, HW, iso } from './iso';
import { KEEP, type Pt, canvas, poly, put, standing } from './draw';
import type { DoorLook } from './roomData';
import { type DoorSpot, type Link, type RoomSpec, type Side, atDoor, doorOn, doorsOf, linksOf, pastDoor, placeOf } from './rooms';
import type { BunkerScene } from './BunkerScene';

// The doorways, the same in every room. Where they are and where they lead is the layout's
// business (PLAN in src/roomData.ts); a room only paints its own frame round the ones in its
// back walls (with `doorSign` and `cutWest`). The rest is here.
//
// Where two rooms meet there is one real door, in the wall of the room on the east or south
// side of it, in its own style (`look`): it opens as he gets close and closes behind him.
// From that room it's seen whole, set in its wall. From the other side that wall has
// dropped to a low edge so it can't hide him, and the door is cut low with it. Where the two
// walls don't touch, a short passage joins them.
//
// A doorway is usable like everything else: lit and tagged with where it goes; E or a click
// walks him through. One to somewhere not built yet has a trestle across it.

const FT = 70, K = HH / HW;
/** A back-left doorway's opening height, px, unless the layout says otherwise. */
export const DOOR_H = 150;
/** How high a wall that's dropped out of the way still stands, px, and a door cut with it. */
export const LOW = 14, LOW_DOOR = 30;
/** How long it takes for everything that changes as he walks from one room into the next, s. */
export const SWAP = 0.5;

/** What's painted over a doorway: the layout's sign, else the name of where it leads. */
export function doorSign(id: string, side: Side) {
  const d = doorOn(id, side);
  return d ? (d.sign ?? placeOf(d.to)?.name ?? '').toUpperCase() : '';
}

/** Cut a north doorway's opening out of the back-right wall's flat canvas (`floor`: its height). */
export function cutNorth(ctx: CanvasRenderingContext2D, room: RoomSpec, floor: number) {
  const d = doorOn(room.id, 'north'); if (!d) return;
  const h = d.h ?? DOOR_H;
  ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = '#000';
  ctx.fillRect((d.at - d.half) * FT, floor - h, d.half * 2 * FT, h); ctx.restore();
}

/** Cut a west doorway's opening out of the back-left wall's flat canvas (`floor`: its height). */
export function cutWest(ctx: CanvasRenderingContext2D, room: RoomSpec, floor: number, height?: number) {
  const d = doorOn(room.id, 'west'); if (!d) return;
  const h = height ?? d.h ?? DOOR_H;
  const cx = (room.h - d.at) * FT;
  ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = '#000';
  ctx.fillRect(cx - d.half * FT, floor - h, d.half * 2 * FT, h); ctx.restore();
}

/** A plain doorway frame: two jambs and a lintel carrying the sign (flat, on the back-left wall, or the back-right one: `side`). */
export function paintDoorFrame(ctx: CanvasRenderingContext2D, room: RoomSpec, floor: number,
  o: { jamb: string; lintel: string; ink: string; trim?: string; h?: number; side?: 'west' | 'north' }) {
  const side = o.side ?? 'west', d = doorOn(room.id, side); if (!d) return;
  const cx = (side === 'west' ? room.h - d.at : d.at) * FT, half = d.half * FT, top = floor - (o.h ?? d.h ?? DOOR_H);
  for (const s of [-1, 1]) {
    const x = cx + s * (half + 8);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x - 8 + 3, top - 16, 16, floor - top + 16);
    ctx.fillStyle = o.jamb; ctx.fillRect(x - 8, top - 16, 16, floor - top + 16);
    ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(x - 8, top - 16, 2, floor - top + 16);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(cx - half - 16, top - 28 + 3, 2 * half + 32, 26);
  ctx.fillStyle = o.lintel; ctx.fillRect(cx - half - 18, top - 28, 2 * half + 36, 26);
  if (o.trim) { ctx.strokeStyle = o.trim; ctx.lineWidth = 1.2; ctx.strokeRect(cx - half - 13.5, top - 23.5, 2 * half + 27, 17); }
  text(ctx, doorSign(room.id, side), cx, top - 15, 7, o.ink);
}

// ---------- the doors ----------

const SLIDES = new Set<DoorLook>(['steel', 'timber', 'lead', 'shop']);
type Leaf = { face: HTMLCanvasElement; edge: string; thick: number; swings: boolean; near: number; time: number };

/** A door's art, flat: `w` × `h` px. */
function paintLeaf(look: DoorLook, w: number, h: number): Leaf {
  const { c, ctx } = fineCanvas(w, h);
  if (look === 'steel') {
    // Half of the pair: grey-teal plate, a gold band, hazard stripes at the foot, a porthole.
    ctx.fillStyle = '#4f7a72'; ctx.fillRect(0, 0, w, h);
    const g = ctx.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(255,255,255,0.14)'); g.addColorStop(1, 'rgba(0,20,16,0.2)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#22433c'; ctx.lineWidth = 3; ctx.strokeRect(1.5, 1.5, w - 3, h - 3);
    for (let y = 8; y < h - 4; y += 16) for (const x of [6, w - 6]) { ctx.fillStyle = '#2a423d'; ctx.beginPath(); ctx.arc(x, y, 1.7, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = C.gold; ctx.fillRect(3, h - 74, w - 6, 8);
    for (let x = -24; x < w; x += 16) { ctx.save(); ctx.beginPath(); ctx.rect(3, h - 20, w - 6, 16); ctx.clip(); poly(ctx, [[x, h - 4], [x + 8, h - 4], [x + 24, h - 20], [x + 16, h - 20]], C.gold); ctx.restore(); }
    ctx.fillStyle = '#22433c'; ctx.beginPath(); ctx.arc(w / 2, h - 104, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#9fc4b4'; ctx.beginPath(); ctx.arc(w / 2, h - 104, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(w / 2 - 5, h - 110, 5, 3);
    ctx.fillStyle = 'rgba(130,62,22,0.4)'; ctx.fillRect(w * 0.3, h - 36, 4, 14); ctx.fillRect(w * 0.7, h - 60, 3, 20);
    return { face: c, edge: '#35564f', thick: 0.12, swings: false, near: 2.3, time: 0.4 };
  }
  if (look === 'office') {
    // Dark wood, a brass kick plate and handle, frosted glass with its lettering.
    ctx.fillStyle = '#5a341a'; ctx.fillRect(0, 0, w, h);
    for (let n = 0; n < 40; n++) { ctx.fillStyle = `rgba(30,14,6,${0.1 + (n % 5) * 0.04})`; ctx.fillRect((n * 37) % w, (n * 53) % h, 1, 24); }
    ctx.fillStyle = 'rgba(255,210,150,0.2)'; ctx.fillRect(0, 0, w, 2); ctx.fillRect(0, 0, 2, h);
    ctx.fillStyle = '#3a1e0e'; ctx.fillRect(11, 10, w - 22, h * 0.48);
    const g = ctx.createLinearGradient(0, 10, w, h * 0.5); g.addColorStop(0, '#e6e8cc'); g.addColorStop(0.5, '#c4ccae'); g.addColorStop(1, '#dde0c0');
    ctx.fillStyle = g; ctx.fillRect(14, 13, w - 28, h * 0.48 - 6);
    text(ctx, 'PENSION', w / 2, h * 0.22, 13, '#5a3a14'); text(ctx, 'OFFICE', w / 2, h * 0.33, 13, '#5a3a14');
    text(ctx, 'PLEASE BE SEATED', w / 2, h * 0.43, 6, '#7a5a2a');
    ctx.fillStyle = '#4a2812'; ctx.fillRect(14, h * 0.6, w - 28, h * 0.22); ctx.fillStyle = 'rgba(255,210,150,0.15)'; ctx.fillRect(14, h * 0.6, w - 28, 2);
    ctx.fillStyle = '#b8892e'; ctx.fillRect(4, h - 14, w - 8, 11);
    ctx.fillStyle = '#e8c870'; ctx.beginPath(); ctx.arc(12, h * 0.56, 4.5, 0, Math.PI * 2); ctx.fill();
    return { face: c, edge: '#3a2010', thick: 0.1, swings: true, near: 2.4, time: 0.38 };
  }
  if (look === 'timber') {
    for (let x = 0, k = 0; x < w; x += w / 4, k++) { // four planks, iron straps, a lamp-black number
      ctx.fillStyle = ['#7a5632', '#6a4a2a', '#805c38', '#6e4e2e'][k % 4]; ctx.fillRect(x, 0, w / 4 - 1, h);
      for (let n = 0; n < 9; n++) { ctx.fillStyle = 'rgba(30,18,8,0.3)'; ctx.fillRect(x + 1 + ((n * 7) % (w / 4 - 3)), (n * 47) % h, 1, 40); }
      ctx.fillStyle = 'rgba(255,220,170,0.15)'; ctx.fillRect(x, 0, 1.5, h);
    }
    for (const y of [h * 0.14, h * 0.5, h * 0.84]) {
      ctx.fillStyle = '#2e2c2a'; ctx.fillRect(0, y, w, 11); ctx.fillStyle = '#6e6862'; ctx.fillRect(0, y, w, 2);
      for (let x = 6; x < w; x += 14) { ctx.fillStyle = '#8a847c'; ctx.beginPath(); ctx.arc(x, y + 6, 1.8, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.save(); ctx.strokeStyle = '#4a3420'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(4, h * 0.8); ctx.lineTo(w - 4, h * 0.2); ctx.stroke(); ctx.restore();
    ctx.fillStyle = C.gold; ctx.fillRect(0, h * 0.66, w, 7);
    return { face: c, edge: '#4a3420', thick: 0.12, swings: false, near: 2.3, time: 0.42 };
  }
  if (look === 'glass') {
    // Cream-painted iron, four misted panes, drips down them, green at the corners.
    ctx.fillStyle = '#d8d2b8'; ctx.fillRect(0, 0, w, h);
    for (const [x, y, pw, ph] of [[10, 10, w / 2 - 14, h * 0.36], [w / 2 + 4, 10, w / 2 - 14, h * 0.36], [10, h * 0.36 + 18, w / 2 - 14, h * 0.3], [w / 2 + 4, h * 0.36 + 18, w / 2 - 14, h * 0.3]]) {
      const g = ctx.createLinearGradient(x, y, x + pw, y + ph); g.addColorStop(0, '#d9c8ee'); g.addColorStop(0.5, '#bfe0cc'); g.addColorStop(1, '#a88fd0');
      ctx.fillStyle = g; ctx.fillRect(x, y, pw, ph);
      for (let n = 0; n < 7; n++) { ctx.fillStyle = 'rgba(70,110,90,0.35)'; ctx.fillRect(x + ((n * 13) % (pw - 2)), y + ((n * 29) % (ph * 0.6)), 1.4, ph * 0.35); }
      ctx.strokeStyle = '#8f9a80'; ctx.lineWidth = 2; ctx.strokeRect(x, y, pw, ph);
    }
    ctx.fillStyle = '#4d7a4a'; ctx.fillRect(4, h - 34, w - 8, 30); ctx.fillStyle = C.gold; ctx.fillRect(4, h - 44, w - 8, 8);
    text(ctx, 'KEEP SHUT. THEY GROW.', w / 2, h - 18, 7, '#f2ead2');
    for (let n = 0; n < 24; n++) { ctx.fillStyle = `rgba(80,130,60,${0.2 + (n % 4) * 0.1})`; ctx.beginPath(); ctx.arc(n % 2 ? (n * 5) % 24 : w - ((n * 7) % 26), h - ((n * 11) % 50), 2 + (n % 3), 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#b8892e'; ctx.fillRect(w - 13, h * 0.5, 5, 18);
    return { face: c, edge: '#8f8a72', thick: 0.1, swings: true, near: 2.4, time: 0.38 };
  }
  if (look === 'lead') {
    // Half of the pair: a thick grey-green slab, yellow and black edge, our atom.
    ctx.fillStyle = '#6f7c74'; ctx.fillRect(0, 0, w, h);
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(0,10,6,0.35)'); g.addColorStop(1, 'rgba(160,255,150,0.22)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#36423c'; ctx.lineWidth = 4; ctx.strokeRect(2, 2, w - 4, h - 4); ctx.strokeRect(9, 12, w - 18, h * 0.3); ctx.strokeRect(9, h * 0.62, w - 18, h * 0.28);
    for (let y = 6; y < h; y += 14) { ctx.fillStyle = '#2c3630'; ctx.beginPath(); ctx.arc(5, y, 1.6, 0, Math.PI * 2); ctx.arc(w - 5, y, 1.6, 0, Math.PI * 2); ctx.fill(); }
    ctx.save(); ctx.beginPath(); ctx.rect(4, h * 0.42, w - 8, 22); ctx.clip(); ctx.fillStyle = '#1c1c18'; ctx.fillRect(0, h * 0.42, w, 22);
    for (let x = -24; x < w; x += 18) poly(ctx, [[x, h * 0.42 + 22], [x + 9, h * 0.42 + 22], [x + 25, h * 0.42], [x + 16, h * 0.42]], C.gold); ctx.restore();
    ctx.strokeStyle = C.glow; ctx.lineWidth = 2; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.ellipse(w / 2, h * 0.21, 15, 5.5, (k * Math.PI) / 3, 0, Math.PI * 2); ctx.stroke(); }
    return { face: c, edge: '#4a554e', thick: 0.26, swings: false, near: 2.6, time: 0.5 };
  }
  if (look === 'shop') {
    // Half of the pair (the Company Store's): red enamel round a tall pane with the lights on behind it, a brass push bar.
    ctx.fillStyle = '#a63a26'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = 'rgba(255,220,180,0.25)'; ctx.fillRect(0, 0, w, 2); ctx.fillRect(0, 0, 2, h);
    ctx.fillStyle = '#5a1c12'; ctx.fillRect(7, 9, w - 14, h - 46);
    const g = ctx.createLinearGradient(0, 11, w, h - 40); g.addColorStop(0, '#fff3cd'); g.addColorStop(0.55, '#f6d998'); g.addColorStop(1, '#e3b566');
    ctx.fillStyle = g; ctx.fillRect(9, 11, w - 18, h - 50);
    poly(ctx, [[w * 0.3, 11], [w * 0.52, 11], [w * 0.3, h - 39], [w * 0.14, h - 39]], 'rgba(255,255,255,0.3)');
    ctx.fillStyle = '#7a531a'; ctx.fillRect(9, h * 0.52 + 2, w - 18, 6); ctx.fillStyle = '#e8c870'; ctx.fillRect(9, h * 0.52, w - 18, 5);
    ctx.fillStyle = '#b8892e'; ctx.fillRect(5, h - 24, w - 10, 18); ctx.fillStyle = 'rgba(255,240,190,0.5)'; ctx.fillRect(5, h - 24, w - 10, 2);
    return { face: c, edge: '#7a2a1a', thick: 0.1, swings: false, near: 3.2, time: 0.45 };
  }
  if (look === 'hatch') {
    ctx.fillStyle = '#7d9096'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#40525a'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, w - 6, h - 6);
    ctx.strokeStyle = '#a8bcc2'; ctx.lineWidth = 2; ctx.strokeRect(13, 13, w - 26, h - 26);
    ctx.strokeStyle = C.red; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(w / 2, h * 0.45, 21, 0, Math.PI * 2); ctx.stroke();
    for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 4; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(w / 2 - Math.cos(a) * 21, h * 0.45 - Math.sin(a) * 21); ctx.lineTo(w / 2 + Math.cos(a) * 21, h * 0.45 + Math.sin(a) * 21); ctx.stroke(); }
    ctx.fillStyle = C.gold; ctx.fillRect(8, h * 0.74, w - 16, 8);
    for (let n = 0; n < 130; n++) { // frost, in from the edges
      const e = n % 4, t = ((n * 37) % 100) / 100, q = ((n * 53) % 100) / 100, d = q * q * 30;
      const x = e === 0 ? d : e === 1 ? w - d : t * w, y = e === 2 ? d : e === 3 ? h - d : t * h;
      ctx.fillStyle = `rgba(235,248,255,${0.5 - q * 0.35})`; ctx.beginPath(); ctx.arc(x, y, 2 + (n % 3) * 1.6, 0, Math.PI * 2); ctx.fill();
    }
    return { face: c, edge: '#4a5c64', thick: 0.2, swings: true, near: 2.5, time: 0.45 };
  }
  // The vault's: a steel slab, a raised square, rivets, the six-spoked wheel, a maker's plate.
  ctx.fillStyle = '#3e4c48'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#4a5853'; ctx.fillRect(13, 13, w - 26, h - 26);
  ctx.strokeStyle = '#687872'; ctx.lineWidth = 2; ctx.strokeRect(13, 13, w - 26, h - 26);
  const rivet = (x: number, y: number) => { ctx.fillStyle = '#1e2624'; ctx.beginPath(); ctx.arc(x, y, 2.3, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#8a9a94'; ctx.fillRect(x - 1, y - 1.5, 1.3, 1.1); };
  for (let k = 0; k <= 8; k++) { const x = 7 + (k / 8) * (w - 14), y = 7 + (k / 8) * (h - 14); rivet(x, 7); rivet(x, h - 7); rivet(7, y); rivet(w - 7, y); }
  const wx = w / 2, wy = h * 0.46, r = 34;
  ctx.strokeStyle = '#8a6a2a'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(wx, wy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#e0b860'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(wx, wy, r - 1.5, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3, at = (q: number): Pt => [wx + Math.cos(a) * q, wy + Math.sin(a) * q];
    ctx.strokeStyle = '#a07a30'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(...at(r + 12)); ctx.stroke();
    ctx.fillStyle = '#d8b050'; ctx.beginPath(); ctx.arc(...at(r + 13), 4.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#d8b050'; ctx.beginPath(); ctx.arc(wx, wy, 10, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#6a4a18'; ctx.beginPath(); ctx.arc(wx, wy, 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b8892e'; ctx.fillRect(wx - 40, h - 36, 80, 14); text(ctx, 'GLOWING FUTURES INC.', wx, h - 28.5, 5.4, '#2a1a08');
  return { face: c, edge: '#2c3634', thick: 0.34, swings: true, near: 3.1, time: 0.55 };
}

/** How far open each door is, whichever side he sees it from: 0 shut .. 1 open. */
const opened = new Map<string, number>();

/** The door on the way to a room next door, as seen from this one. */
export class Door {
  readonly img: Phaser.GameObjects.Image;
  /** Whole, in this room's own wall; else it's in the next room's wall, cut low. */
  readonly whole: boolean;
  /** Where its wall stands: tiles out from this room's side. */
  readonly plane: number;
  private tex: Phaser.Textures.CanvasTexture;
  private leaf: Leaf;
  private key: string;
  private ox: number; private oy: number;
  private h: number; private half: number; private hung: 'west' | 'north';
  private drawn = -1;
  /** Its height, from how it stood in the room he's come from (0) to how it stands here (1). */
  private settled = 1;
  private hinge: { x: number; y: number };

  constructor(scene: BunkerScene, readonly link: Link) {
    const { door, back, gap } = link;
    this.whole = door.side === 'west' || door.side === 'north';
    this.hung = this.whole ? (door.side as 'west' | 'north') : (back.side as 'west' | 'north');
    const owner: DoorSpot = this.whole ? door : back, look = owner.look ?? 'steel';
    this.key = `${this.whole ? scene.room.id : link.to}:${owner.side}:${owner.at}`;
    this.plane = this.whole ? 0 : gap;
    this.half = owner.half; this.h = owner.h ?? DOOR_H;
    const len = SLIDES.has(look) ? owner.half : owner.half * 2;
    this.leaf = paintLeaf(look, Math.round(len * FT), this.h);
    // Hinged on the side away from the camera, so the open door is never between it and him.
    this.hinge = atDoor(scene.room, door, this.plane, -owner.half);
    const r = (owner.half * 2 + 0.5), w = Math.ceil(r * 2 * HW), tall = Math.ceil(this.h + r * 2 * HH + 4);
    this.ox = w / 2; this.oy = this.h + Math.ceil(r * HH) + 2;
    const name = `door:${scene.room.id}:${this.key}`, p = iso(this.hinge.x, this.hinge.y);
    this.tex = fineTexture(scene, name, w, tall);
    this.img = scene.add.image(p.x, p.y, name).setOrigin(this.ox / w, this.oy / tall).setPipeline('Light2D');
    this.place();
  }

  get open() { return opened.get(this.key) ?? 0; }
  /** Open enough to walk through. */
  get clear() { return this.open > 0.55; }

  /** He's just come through it: it rises, or sinks, with its wall. */
  settle() { this.settled = 0; this.drawn = -1; this.place(); }
  /** `near`: he's close, and the room behind it is ready. */
  update(dt: number, near: boolean) {
    if (this.settled < 1) { this.settled = Math.min(1, this.settled + dt / SWAP); this.drawn = -1; }
    const k = this.open, to = Phaser.Math.Clamp(k + (near ? dt : -dt) / this.leaf.time, 0, 1);
    if (to !== k) opened.set(this.key, to);
    this.place();
  }
  /** Whether `p` (tiles) is close enough for it to open. */
  isNear(p: { x: number; y: number }) { return Math.hypot(p.x - this.mid.x, p.y - this.mid.y) < this.leaf.near; }
  private get mid() { const a = this.hung === 'west' ? { x: 0, y: this.half } : { x: this.half, y: 0 }; return { x: this.hinge.x + a.x, y: this.hinge.y + a.y }; }

  /** Draw it as it stands now (only when it has moved). */
  private place() {
    const k = this.open;
    if (k === this.drawn) return;
    this.drawn = k;
    const e = k * k * (3 - 2 * k), { leaf, h } = this, ctx = this.tex.getContext();
    const s = Phaser.Math.Easing.Sine.InOut(this.settled), cut = LOW_DOOR + (h - LOW_DOOR) * (this.whole ? s : 1 - s), along = this.hung === 'west' ? { x: 0, y: 1 } : { x: 1, y: 0 }, into = { x: along.y, y: along.x };
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, this.tex.width, this.tex.height);
    /** Draw on a standing plane through `at`, running left to right on the screen along `d` (tiles from the hinge). */
    const plane = (at: { x: number; y: number }, d: { x: number; y: number }) => {
      const a = iso(at.x, at.y), u = iso(d.x, d.y);
      ctx.setTransform(u.x / FT, u.y / FT, 0, 1, this.ox + a.x, this.oy + a.y - h);
    };
    const layers = 7;
    const slab = (at: { x: number; y: number }, d: { x: number; y: number }, n: { x: number; y: number }, w: number, clip?: [number, number]) => {
      for (let i = 0; i <= layers; i++) {
        const t = (i / layers - 0.5) * leaf.thick;
        ctx.save();
        plane({ x: at.x + n.x * t, y: at.y + n.y * t }, d);
        ctx.beginPath(); ctx.rect(clip ? clip[0] : 0, h - cut, clip ? clip[1] - clip[0] : w, cut); ctx.clip();
        if (i < layers) { ctx.fillStyle = leaf.edge; ctx.fillRect(0, 0, w, h); ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(0, h - cut, w, 2); }
        else { ctx.drawImage(leaf.face, 0, 0); ctx.fillStyle = 'rgba(255,240,200,0.35)'; ctx.fillRect(0, h - cut, w, 1.5); }
        ctx.restore();
      }
    };
    if (leaf.swings) {
      const a = e * 1.5, dir = { x: along.x * Math.cos(a) + into.x * Math.sin(a), y: along.y * Math.cos(a) + into.y * Math.sin(a) };
      const L = leaf.face.width / FT, flip = iso(dir.x, dir.y).x < 0, n = { x: -dir.y, y: dir.x };
      const s = n.x + n.y > 0 ? 1 : -1;
      slab(flip ? { x: dir.x * L, y: dir.y * L } : { x: 0, y: 0 }, flip ? { x: -dir.x, y: -dir.y } : dir, { x: n.x * s, y: n.y * s }, leaf.face.width);
    } else {
      // Two plates sliding apart into the wall, seen only through the opening.
      const w = leaf.face.width, full = w * 2, off = e * w * 0.93;
      const left = this.hung === 'west' ? { x: 0, y: full / FT } : { x: 0, y: 0 }, d = this.hung === 'west' ? { x: 0, y: -1 } : { x: 1, y: 0 };
      for (const s of [-1, 1]) {
        const x = s < 0 ? -off : w + off, at = { x: left.x + (d.x * x) / FT, y: left.y + (d.y * x) / FT };
        slab(at, d, into, w, [Math.max(0, -x), Math.min(w, full - x)]);
      }
    }
    this.tex.refresh();
    // In the wall while it's shut (or slides); standing out from it as it swings.
    // (While the rooms swap, over the pictures that fade, under him.)
    this.img.setDepth(this.settled < 1 ? 8060 : !this.whole ? -2900 : leaf.swings && k > 0 ? this.hinge.x + this.hinge.y : -4945);
  }
}

// ---------- passages and closed ways ----------

/** The short passage between two walls that don't touch: a floor, the wall on its far side, a low edge on the near one. */
function paintPassage(scene: BunkerScene, l: Link, whole: boolean) {
  const { door: d, back, gap } = l, room = scene.room, half = Math.min(d.half, back.half), h = d.side === 'south' ? LOW : (whole ? d.h : back.h) ?? DOOR_H; // (going south, its far wall would stand alone: that one's cut low too)
  const corners = [atDoor(room, d, 0, -half), atDoor(room, d, gap, -half), atDoor(room, d, gap, half), atDoor(room, d, 0, half)];
  const at = corners.map((q) => iso(q.x, q.y)), x0 = Math.min(...at.map((q) => q.x)) - 4, y0 = Math.min(...at.map((q) => q.y)) - h - 4;
  const { c, ctx } = fineCanvas(Math.max(...at.map((q) => q.x)) + 4 - x0, Math.max(...at.map((q) => q.y)) + 26 - y0);
  const P = (i: number, z = 0): Pt => [at[i].x - x0, at[i].y - z - y0];
  poly(ctx, [P(0), P(1), P(2), P(3)], '#2c3634');
  ctx.save(); ctx.beginPath(); for (const i of [0, 1, 2, 3]) ctx.lineTo(...P(i)); ctx.clip();
  for (let k = 1; k < 6; k++) { // ribs across it
    const f = k / 6, m = (a: Pt, b: Pt): Pt => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    ctx.strokeStyle = k % 2 ? 'rgba(0,0,0,0.35)' : 'rgba(184,137,46,0.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(...m(P(0), P(1))); ctx.lineTo(...m(P(3), P(2))); ctx.stroke();
  }
  ctx.restore();
  poly(ctx, [P(0), P(1), P(1, h), P(0, h)], '#26312f');
  if (h > 90) for (let z = 14; z < h; z += 22) { const a = P(0, z), b = P(1, z); ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke(); }
  if (h > 90) poly(ctx, [P(0, 78), P(1, 78), P(1, 86), P(0, 86)], C.gold);
  poly(ctx, [P(3, 0), P(2, 0), P(2, -20), P(3, -20)], '#101414');
  ctx.strokeStyle = 'rgba(224,122,38,0.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(...P(3)); ctx.lineTo(...P(2)); ctx.stroke();
  const key = `pass:${room.id}:${d.side}:${d.at}`;
  put(scene, key, c);
  return scene.add.image(x0, y0, key).setOrigin(0, 0).setDepth(whole ? -5002 : -2950).setPipeline('Light2D');
}

/** Past an open-side doorway that leads nowhere yet, the floor going on out of the room into the dark. */
function eastStub(scene: BunkerScene, d: DoorSpot, floor: string) {
  const room = scene.room, W = room.w, len = 1.4, a = d.at - d.half, b = d.at + d.half;
  const o = iso(W, a), c = canvas((len + b - a) * HW + 4, (len + b - a) * HH + 30);
  const ox = (b - a) * HW + 2, Q = (gx: number, gy: number, z = 0): Pt => { const p = iso(gx, gy); return [p.x - o.x + ox, p.y - o.y + 4 - z]; };
  const g = c.ctx.createLinearGradient(...Q(W, d.at), ...Q(W + len, d.at)); g.addColorStop(0, floor); g.addColorStop(1, 'rgba(5,7,6,0)');
  c.ctx.fillStyle = g; c.ctx.beginPath(); for (const p of [Q(W, a), Q(W + len, a), Q(W + len, b), Q(W, b)]) c.ctx.lineTo(...p); c.ctx.fill();
  // Its side walls' feet, so it reads as a way through, not the floor's edge.
  for (const y of [a, b]) {
    const s = c.ctx.createLinearGradient(...Q(W, y), ...Q(W + len, y)); s.addColorStop(0, 'rgba(0,0,0,0.6)'); s.addColorStop(1, 'rgba(0,0,0,0)');
    c.ctx.strokeStyle = s; c.ctx.lineWidth = 5; c.ctx.beginPath(); c.ctx.moveTo(...Q(W, y)); c.ctx.lineTo(...Q(W + len, y)); c.ctx.stroke();
  }
  const key = `${room.id}EastStub`;
  put(scene, key, c.c);
  return scene.add.image(o.x - ox, o.y - 4, key).setOrigin(0, 0).setDepth(-9890);
}

/** The sign across a closed doorway: a striped trestle across it (along gy), its board on top. */
function paintClosed() {
  const s = standing(0.3, 1.0, 100, 10), { ctx, P } = s, u = 0.15;
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(...P(u, 0.5), 40, 16, -0.6, 0, Math.PI * 2); ctx.fill();
  // Two A-frame legs and the striped bar.
  for (const v of [0.08, 0.92]) for (const du of [-0.12, 0.12]) { ctx.strokeStyle = '#6a4a24'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(...P(u + du, v)); ctx.lineTo(...P(u, v, 44)); ctx.stroke(); }
  for (let i = 0; i < 8; i++) { const v0 = i / 8, v1 = (i + 1) / 8; poly(ctx, [P(u, v0, 36), P(u, v1, 36), P(u, v1, 45), P(u, v0, 45)], i % 2 ? '#1d1a14' : C.gold); }
  ctx.strokeStyle = '#6a4a24'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(...P(u, 0.5, 44)); ctx.lineTo(...P(u, 0.5, 52)); ctx.stroke();
  // The board on top, facing out of the doorway's room (its +u face).
  const [bx, by] = P(u, 0.5, 74);
  ctx.save(); ctx.setTransform(1, -K, 0, 1, bx, by);
  ctx.fillStyle = '#2a1e12'; ctx.fillRect(-34, -24, 68, 48); ctx.fillStyle = '#efe2c0'; ctx.fillRect(-32, -22, 64, 44);
  text(ctx, 'UNDER', 0, -12, 8, C.red); text(ctx, 'CONSTRUCTION.', 0, -1, 8, C.red); text(ctx, 'MIND THE PAINT.', 0, 11, 6.5, C.teal);
  ctx.fillStyle = 'rgba(47,108,97,0.75)'; ctx.fillRect(16, 16, 10, 3); ctx.fillRect(23, 14, 2, 7); // a smear of fresh paint
  ctx.restore();
  // A paint pot left by it.
  const [px, py] = P(u + 0.1, 1.0);
  ctx.fillStyle = '#3a6a60'; ctx.fillRect(px - 6, py - 12, 12, 12); ctx.fillStyle = '#5aa090'; ctx.beginPath(); ctx.ellipse(px, py - 12, 6, 2.5, 0, 0, Math.PI * 2); ctx.fill();
  return s;
}

// ---------- setting them up ----------

/** A doorway's outline, for its glow and the cursor: the whole frame on a back wall, a low strip on an open side. */
function outlineOf(scene: BunkerScene, d: DoorSpot) {
  const back = d.side === 'west' || d.side === 'north', wall = d.side === 'west' || d.side === 'east' ? 'nw' : 'ne';
  const h = back ? (d.h ?? DOOR_H) + 32 : 44, key = `sil:${scene.room.id}:${d.side}:${d.at}`;
  decal(scene, key, wall, d.half * 2 + (back ? 0.55 : 0), h, (ctx, w) => { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); });
  const p = atDoor(scene.room, d, 0), s = iso(p.x, p.y);
  return scene.add.image(s.x, s.y - h / 2, key).setAlpha(0.001).setDepth(back ? -4949 : -2890);
}

/** The room's doorways: doors, passages, and each as a place to go, lit and tagged. */
export function setupDoors(scene: BunkerScene, o: { eastFloor?: string } = {}): Door[] {
  const room = scene.room, links = linksOf(room.id), doors: Door[] = [];
  for (const d of doorsOf(room.id)) {
    const place = placeOf(d.to), link = links.find((l) => l.door === d), inside = atDoor(room, d, -0.6);
    if (!place) continue;
    const shape = !link && d.side === 'east' ? eastStub(scene, d, o.eastFloor ?? '#3a3f3c') : outlineOf(scene, d);
    if (!link) {
      // Closed: the sign across it (and it's solid).
      if (!scene.textures.exists('closedSign')) { put(scene, 'closedSign', paintClosed().c); KEEP.add('closedSign'); }
      const a = atDoor(room, d, -0.35), sign = scene.prop('closedSign', a.x - 0.15, a.y - 0.5, 0.3, 1.0, { dy: 10, solid: false });
      const c1 = atDoor(room, d, 0, -d.half), c2 = atDoor(room, d, -0.62, d.half);
      scene.solids.push({ x0: Math.min(c1.x, c2.x), y0: Math.min(c1.y, c2.y), x1: Math.max(c1.x, c2.x), y1: Math.max(c1.y, c2.y) });
      scene.interact.add({
        name: place.name, kind: 'object', shapes: [shape, sign], outline: [shape, sign], reach: 1.0,
        spot: () => inside, prompt: () => 'UNDER CONSTRUCTION · MIND THE PAINT', use: () => {},
      });
      continue;
    }
    const door = new Door(scene, link);
    doors.push(door);
    if (link.gap > 0.05) scene.between.push({ to: link.to, obj: paintPassage(scene, link, door.whole) });
    scene.between.push({ to: link.to, obj: door.img });
    scene.interact.add({
      name: place.name, kind: 'object', shapes: [shape], outline: [shape], reach: 0.85,
      spot: () => inside, prompt: () => `E · To the ${place.name}`.replace('the The', 'The'), verb: () => 'Go',
      use: () => scene.goThrough(link),
    });
  }
  return doors;
}

/** In a doorway's way through: how far out he is there, if `p` is in it. */
export function inDoorway(room: RoomSpec, l: Link, p: { x: number; y: number }, r: number) {
  const { out, along } = pastDoor(room, l.door, p);
  return Math.abs(along) <= Math.min(l.door.half, l.back.half) - r * 0.7 && out > -1 && out < l.gap + 1 ? out : undefined;
}
