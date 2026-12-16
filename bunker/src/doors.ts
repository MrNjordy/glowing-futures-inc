import Phaser from 'phaser';
import { C, decal, text } from './decor';
import { HH, HW, iso } from './iso';
import { type Pt, canvas, poly, put, standing } from './draw';
import { type DoorSpot, type RoomSpec, type Side, doorTo } from './rooms';
import type { BunkerScene } from './BunkerScene';

// The doorways between rooms on the same floor, the same in every room. A room has at
// most two: `west`, in its back-left wall, and `east`, on its open front-right side.
// Where each leads is the layout's business (PLACES in src/rooms.ts); a room only says
// where its doorways are, paints its own frame round a west one (with `doorSign`), and
// calls `cutWest` on its back-left wall. The rest is here: the passage seen through a
// west doorway, the floor going on past an east one, the sign across a closed one, and
// the doorway itself as something usable: lit and tagged with where it goes like
// everything else, E or a click walks him through. Walking through fades the room out
// and the next one in (src/world.ts), and he comes in at the doorway that leads back.

const FT = 70, K = HH / HW, SX = HW / FT;
/** A west doorway's opening height, px, unless the room says otherwise. */
export const DOOR_H = 150;

/** What's painted over a doorway: the layout's sign, else the name of where it leads. */
export function doorSign(id: string, side: Side) {
  const d = doorTo(id, side);
  return d ? (d.sign ?? d.place.name).toUpperCase() : '';
}

/** Cut a west doorway's opening out of the back-left wall's flat canvas (`floor`: its height). */
export function cutWest(ctx: CanvasRenderingContext2D, room: RoomSpec, floor: number, height?: number) {
  const d = room.doors?.west; if (!d) return;
  const h = height ?? d.h ?? DOOR_H;
  const cx = (room.h - d.at) * FT;
  ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = '#000';
  ctx.fillRect(cx - d.half * FT, floor - h, d.half * 2 * FT, h); ctx.restore();
}

/** A plain doorway frame: two jambs and a lintel carrying the sign (flat, on the back-left wall). */
export function paintDoorFrame(ctx: CanvasRenderingContext2D, room: RoomSpec, floor: number,
  o: { jamb: string; lintel: string; ink: string; trim?: string; h?: number }) {
  const d = room.doors?.west; if (!d) return;
  const cx = (room.h - d.at) * FT, half = d.half * FT, top = floor - (o.h ?? d.h ?? DOOR_H);
  for (const s of [-1, 1]) {
    const x = cx + s * (half + 8);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x - 8 + 3, top - 16, 16, floor - top + 16);
    ctx.fillStyle = o.jamb; ctx.fillRect(x - 8, top - 16, 16, floor - top + 16);
    ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(x - 8, top - 16, 2, floor - top + 16);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(cx - half - 16, top - 28 + 3, 2 * half + 32, 26);
  ctx.fillStyle = o.lintel; ctx.fillRect(cx - half - 18, top - 28, 2 * half + 36, 26);
  if (o.trim) { ctx.strokeStyle = o.trim; ctx.lineWidth = 1.2; ctx.strokeRect(cx - half - 13.5, top - 23.5, 2 * half + 27, 17); }
  text(ctx, doorSign(room.id, 'west'), cx, top - 15, 7, o.ink);
}

/** Behind a west doorway: the passage going off into the dark, seen only through the opening. */
export function westBeyond(scene: BunkerScene, o: { floor: string; wall: string; h?: number; stripe?: string }) {
  const room = scene.room, d = room.doors?.west; if (!d) return;
  const H = room.h, WALL = room.wallH, h = o.h ?? d.h ?? DOOR_H, u = (H - d.at) * FT, origin = { x: iso(0, H).x, y: -WALL };
  const cor = canvas(H * HW, WALL + H * HH), cc = cor.ctx;
  cc.setTransform(SX, -SX * K, 0, 1, 0, H * HH);
  cc.beginPath(); cc.rect(u - d.half * FT, WALL - h, d.half * FT * 2, h); cc.clip();
  cc.setTransform(1, 0, 0, 1, 0, 0);
  const Q = (gx: number, gy: number, z = 0): Pt => { const p = iso(gx, gy); return [p.x - origin.x, p.y - z - origin.y]; };
  const depth = 3.2, a = d.at - d.half, b = d.at + d.half;
  const fade = (from: Pt, to: Pt, near: string) => { const g = cc.createLinearGradient(from[0], from[1], to[0], to[1]); g.addColorStop(0, near); g.addColorStop(1, '#050706'); return g; };
  poly(cc, [Q(0, a), Q(0, b), Q(-depth, b), Q(-depth, a)], '#000');
  cc.fillStyle = fade(Q(0, d.at), Q(-depth, d.at), o.floor); cc.beginPath(); for (const p of [Q(0, a), Q(0, b), Q(-depth, b), Q(-depth, a)]) cc.lineTo(...p); cc.fill();
  cc.fillStyle = fade(Q(0, a, 60), Q(-depth, a, 60), o.wall); cc.beginPath(); for (const p of [Q(0, a), Q(-depth, a), Q(-depth, a, h + 40), Q(0, a, h + 40)]) cc.lineTo(...p); cc.fill();
  if (o.stripe) { cc.strokeStyle = o.stripe; cc.lineWidth = 3; cc.beginPath(); cc.moveTo(...Q(0, a, 64)); cc.lineTo(...Q(-depth, a, 64)); cc.stroke(); }
  const lamp = Q(-2.1, a, h - 30), lg = cc.createRadialGradient(lamp[0], lamp[1], 0, lamp[0], lamp[1], 60);
  lg.addColorStop(0, 'rgba(230,235,220,0.3)'); lg.addColorStop(1, 'rgba(230,235,220,0)'); cc.fillStyle = lg; cc.fillRect(lamp[0] - 60, lamp[1] - 60, 120, 120);
  put(scene, `${room.id}Beyond`, cor.c);
  scene.add.image(origin.x, origin.y, `${room.id}Beyond`).setOrigin(0, 0).setDepth(-5001);
}

/** Past an east doorway, the floor going on out of the room into the dark. */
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

/** A doorway as a place to go: lit and tagged with where it leads; walks him through when used. */
export function setupDoors(scene: BunkerScene, o: { eastFloor?: string } = {}) {
  const room = scene.room;
  for (const side of ['west', 'east'] as const) {
    const d = room.doors?.[side], to = doorTo(room.id, side);
    if (!d || !to) continue;
    const inside = side === 'west' ? { x: 0.6, y: d.at } : { x: room.w - 0.6, y: d.at };
    const out = side === 'west' ? { x: -0.6, y: d.at } : { x: room.w + 0.6, y: d.at };
    // What lights up: the whole doorway, frame and all (an outline only, drawn by nobody).
    let shape: Phaser.GameObjects.Image;
    if (side === 'west') {
      const h = (d.h ?? DOOR_H) + 32, key = `${room.id}DoorWestSil`;
      decal(scene, key, 'nw', d.half * 2 + 0.55, h, (ctx, w) => { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); });
      shape = scene.onWall(key, 'nw', d.at, h / 2).setAlpha(0.001).setDepth(-4949);
    } else shape = eastStub(scene, d, o.eastFloor ?? '#3a3f3c');
    if (!to.open) {
      // Closed: the sign across it (and it's solid).
      if (!scene.textures.exists('closedSign')) put(scene, 'closedSign', paintClosed().c);
      const at = side === 'west' ? { x: 0.2, y: d.at - 0.5 } : { x: room.w - 0.7, y: d.at - 0.5 };
      const sign = scene.prop('closedSign', at.x, at.y, 0.3, 1.0, { dy: 10, solid: false });
      scene.solids.push(side === 'west' ? { x0: 0, y0: d.at - d.half, x1: 0.62, y1: d.at + d.half } : { x0: room.w - 0.62, y0: d.at - d.half, x1: room.w, y1: d.at + d.half });
      scene.interact.add({
        name: to.place.name, kind: 'object', shapes: [shape, sign], outline: [shape, sign], reach: 1.0,
        spot: () => inside, prompt: () => 'UNDER CONSTRUCTION · MIND THE PAINT', use: () => {},
      });
      continue;
    }
    scene.passage(side, d);
    scene.interact.add({
      name: to.place.name, kind: 'object', shapes: [shape], outline: [shape], reach: 0.85,
      spot: () => inside, prompt: () => `E · To the ${to.place.name}`.replace('the The', 'The'),
      use: () => scene.walkThrough([inside, out]),
    });
  }
}
