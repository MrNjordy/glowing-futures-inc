import type Phaser from 'phaser';
import type { BunkerScene } from '../BunkerScene';
import { decal, text } from '../decor';
import { cutNorth, cutWest, paintDoorFrame } from '../doors';
import { put, rng } from '../draw';
import { fineCanvas } from '../fine';
import { down, footOfWalls, rivet, rounded, trefoil } from '../homes/paint';
import { BETWEEN, STORE, STORE_DOORS, wing } from '../homes/plan';
import { StoreQuirks } from '../quirks/store';
import { iso } from '../iso';
import type { RoomContent } from '../rooms';
import { shared } from '../net/seam';
import { openInventory } from '../homes/inventory';
import { type PieceId, POSTERS, type Point, type Turn, piece, sizeOf } from '../homes/pieces';
import { type Item, Stand, upright } from '../homes/stands';
import type { Pen } from '../homes/model';
import { across } from '../homes/way';
import { type Ctx, FT, layFloor, raiseWall } from '../works';
import { COUNTER, MODEL, ROUND, board, counter, easel, model, platform, plinth, ticket, upgrade } from './furniture';
import { COSTS, dayOf, twoOf } from './prices';
import { openGoods } from './sheet';

// The Company Store: a small, bright shop between the Lobby and the Residential Wing, with a way to each. Only the shared bunker has it.
// The goods stand there as they would in one's own room (src/homes/stands.ts), each with its price: one walks up to a piece to see what it
// does and to buy it (sheet.ts), and may sit on what is for sitting. The round platform has the day's two, the same for everybody. The
// counter buys fish, and the store's own pieces back. Where anything stands is said once, here; the server has a copy of what can't be walked through (world/core).

const { w: W, h: H, wallH: WALL_H } = STORE;
const CREAM = '#f1e3c2', TEAL = '#2f6c61', RED = '#a63a26', BRASS = '#c4963e';
/** The teal goes this high, with the red band and the brass rail on top of it. */
const LOW = 74;
/** The lamps that hang from the ceiling, over the floor near the back walls, and how high. */
const LAMPS = [[2.4, 1.5], [5.8, 1.5], [1.4, 5.8]] as const, HANG = 152;
const WARM = 0xffd79a;

/** What the stool and the plant stand on: its corner, how large, and how high, px. */
const PLINTHS = { stool: { x: 7.3, y: 2.7, w: 1, d: 1, z: 12 }, nephew: { x: 7.35, y: 4.9, w: 0.8, d: 0.8, z: 28 } } as const;
/** Where the day's two stand on the platform, their middles; the second is round the other way. And from where one looks at them: whoever sits down goes from the first. */
const DAILY: readonly { at: Point; turn: Turn; from: readonly Point[] }[] = [
  { at: { x: 4.05, y: 4.35 }, turn: 0, from: [{ x: 3.4, y: 5 }, { x: 2.83, y: 4.4 }, { x: 3.9, y: 5.58 }] },
  { at: { x: 5.15, y: 3.25 }, turn: 1, from: [{ x: 6.16, y: 3.1 }, { x: 5.8, y: 2.6 }, { x: 5.2, y: 2.1 }] },
];
/** Three frames, where no lamp hangs in front of them: where each begins, along the wall. */
const FRAMES = [1.55, 2.75, 5] as const;
/** The places to sit, by their numbers in this room (world/core/seats.ts has from where). */
const SEAT: Partial<Record<PieceId, number>> = { stool: 0, armchair: 1 };

const WING = wing(1);

export class Store implements RoomContent {
  private lit: Phaser.GameObjects.Image[] = [];
  private dust?: Phaser.GameObjects.Graphics;
  private scene!: BunkerScene;
  private goods: Stand[] = [];
  /** The day's two, and whatever came with them. */
  private today: { day: number; stands: Stand[]; more: Phaser.GameObjects.Image[] } = { day: -1, stands: [], more: [] };
  private look = 0;
  private on!: Phaser.GameObjects.Image;
  quirks!: StoreQuirks;

  *build(scene: BunkerScene): Generator<void, void> {
    this.scene = scene; const { id } = scene.room, key = (s: string) => `${id}:${s}`;
    layFloor(scene, key('floor'), W, H, (ctx) => { checks(ctx, rng(23)); footOfWalls(ctx, W, H); });
    yield;
    raiseWall(scene, key('ne'), 'ne', W, WALL_H, (ctx, w, h) => {
      wall(ctx, w, h, rng(11)); sign(ctx, 3.1 * FT, 50);
      cutNorth(ctx, scene.room, h); paintDoorFrame(ctx, scene.room, h, { jamb: RED, lintel: '#5a1c12', ink: '#f6dfa8', trim: BRASS, side: 'north' });
    });
    yield;
    raiseWall(scene, key('nw'), 'nw', H, WALL_H, (ctx, w, h) => {
      wall(ctx, w, h, rng(12)); board(ctx, (H - 5.5) * FT, 74);
      cutWest(ctx, scene.room, h); paintDoorFrame(ctx, scene.room, h, { jamb: RED, lintel: '#5a1c12', ink: '#f6dfa8', trim: BRASS });
    });
    // It goes on past the corner as far as the Residential Wing's own: between the two one would look out at the Lobby. (In here only once the wing is
    // drawn next door: without that, it would stand there alone. Asleep it is always there, for this room's picture as the wing shows it.)
    decal(scene, key('on'), 'nw', BETWEEN, WALL_H, (ctx, w, h) => { wall(ctx, w, h, rng(13)); post(ctx, w - 9, h); });
    { const p = iso(0, 0), q = iso(0, -BETWEEN); this.on = scene.add.image(p.x, q.y - WALL_H, key('on')).setOrigin(0, 0).setDepth(-5001).setPipeline('Light2D').setName('nw'); scene.events.on('sleep', () => this.on.setAlpha(1)); }
    yield;
    // The lamps go with the wall they hang in front of, when it is out of the way.
    put(scene, key('lamp'), lamp());
    put(scene, key('beam'), beam());
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.dust = scene.add.graphics().setDepth(3398);
    }
    for (const [gx, gy] of LAMPS) {
      const f = iso(gx, gy), wallOf = gx > gy ? 'ne' : 'nw';
      scene.add.image(f.x, f.y - HANG - 6, key('beam')).setOrigin(0.5, 0).setDepth(3399).setName(wallOf).setBlendMode('ADD');
      scene.add.image(f.x, f.y - HANG, key('lamp')).setOrigin(0.5, 1).setDepth(3400).setName(wallOf);
      this.lit.push(scene.add.image(f.x, f.y - HANG + 2, 'glow').setTint(WARM).setBlendMode('ADD').setScale(0.5, 0.3).setAlpha(0.75).setDepth(3401).setName(wallOf));
      scene.addLamp({ x: f.x, y: f.y - HANG }, f, 0xffd9a0, { radius: 320, intensity: 0.43, pool: 1.32, poolAlpha: 0.08, halo: false, steady: true });
    }
    // The middle, where the day's two stand, and the open corner.
    for (const [gx, gy, much] of [[4.6, 3.8, 0.4], [7.4, 5, 0.34]] as const) { const f = iso(gx, gy); scene.addLamp(f, f, 0xffe2b4, { radius: 400, intensity: much, pool: 2, poolAlpha: 0.05, halo: false, steady: true }); }
    yield;
    this.quirks = new StoreQuirks(scene, { counter: this.furnish(), frames: FRAMES }); this.daily();
  }

  /** Something of the shop's own, painted once: its corner nearest the back of the room at (x, y). */
  private stand(name: string, pen: Pen, x: number, y: number, up = 0) {
    const { scene } = this, k = `${scene.room.id}:${name}`; if (!scene.textures.exists(k)) put(scene, k, pen.c); const p = iso(x, y); return upright(scene, k, { x: p.x - pen.ox, y: p.y - pen.oy - up }, x, y, pen.turn % 2 ? [pen.size[1], pen.size[0]] : pen.size);
  }
  /** The price, on a card that stands there. */
  private price(caps: number, x: number, y: number, z: number, depth = x + y + 0.02) {
    const { scene } = this, k = `${scene.room.id}:ticket:${caps}`; if (!scene.textures.exists(k)) put(scene, k, ticket(caps)); const p = iso(x, y), i = scene.add.image(p.x, p.y - z, k).setOrigin(0.5, 1).setDepth(depth); scene.flat(i); return i;
  }
  /** Something for sale. `from`: where one stands to look at it. */
  private sale(n: number, what: PieceId, x: number, y: number, turn: Turn, up: number, from: readonly Point[], o: { free?: boolean; look?: string } = {}) {
    const { scene } = this, places = SEAT[what] === undefined ? from : from.slice(0, 1), far = (p: Point) => Math.hypot(p.x - scene.here.x, p.y - scene.here.y), item = { id: 9000 + n, what, x, y, turn, ...(o.look && { look: o.look }) } as Item;
    return new Stand(scene, item, { by: () => places.reduce((a, p) => (far(p) < far(a) ? p : a)), own: () => false, tank: () => {}, frame: () => {}, glow: () => 0, shop: { seat: SEAT[what] ?? 0, up, free: o.free, open: (s) => openGoods(what as keyof typeof COSTS, s.try) } });
  }
  /** Whether he lives in the larger room already. */
  private has() { return shared!.homes.things?.as === 'standard'; }
  private furnish() {
    const { scene } = this, id = scene.room.id, solid = (x: number, y: number, w: number, d: number) => scene.solids.push({ x0: x, y0: y, x1: x + w, y1: y + d });
    // The platform is flat enough to be drawn under everybody. In the way it is as round as six boxes make it.
    { const { c, y } = platform(), p = iso(ROUND.x, ROUND.y), rows = 6, r = ROUND.r - 0.02; put(scene, `${id}:round`, c); scene.flat(scene.add.image(p.x, p.y - ROUND.z, `${id}:round`).setOrigin(0.5, y).setDepth(-8700).setPipeline('Light2D'));
      for (let i = 0; i < rows; i++) { const a = -r + (2 * r * i) / rows, b = a + (2 * r) / rows, m = (a + b) / 2, half = Math.sqrt(r * r - m * m); solid(ROUND.x - half, ROUND.y + a, half * 2, b - a); } }
    for (const [name, p] of Object.entries(PLINTHS)) { const all = this.stand('plinth-' + name, plinth(p.w, p.d, p.z), p.x, p.y); if (p.z < 17) for (const i of all) i.setDepth(-8690); solid(p.x, p.y, p.w, p.d); }
    const till = this.stand('counter', counter(), COUNTER.x, COUNTER.y); solid(COUNTER.x, COUNTER.y, COUNTER.w, COUNTER.d);
    const small = this.stand('model', model(), MODEL.x, MODEL.y); solid(MODEL.x, MODEL.y, MODEL.w, MODEL.d);
    const near = (all: readonly Point[]) => () => all.reduce((a, p) => (Math.hypot(p.x - scene.here.x, p.y - scene.here.y) < Math.hypot(a.x - scene.here.x, a.y - scene.here.y) ? p : a));
    scene.interact.add({ name: 'Counter', kind: 'object', shapes: till, reach: 0.7, spot: () => ({ x: 2.72, y: 4.38 }), prompt: () => 'E · Sell', verb: () => 'Sell', use: () => { if (shared!.homes.number === undefined) openGoods('counter'); else openInventory(undefined, true); } });
    scene.interact.add({ name: 'Standard Residence', kind: 'object', shapes: small, reach: 0.42, spot: near([{ x: 4.1, y: 5.68 }, { x: 4.8, y: 5.68 }, { x: 5.68, y: 6.4 }]), prompt: () => (this.has() ? 'E · Standard Residence' : 'E · Upgrade my room'), verb: () => 'Look', use: () => openGoods('standard') });
    // Its card: the price, or for whoever has that room already, that it is theirs. Each sees their own.
    { const p = iso(MODEL.x + MODEL.w - 0.1, MODEL.y + MODEL.d + 0.02), { homes } = shared!; for (const had of [false, true]) put(scene, `${id}:upgrade:${had}`, upgrade(had ? undefined : COSTS.standard));
      const card = scene.add.image(p.x - 8, p.y - 6, `${id}:upgrade:${this.has()}`).setOrigin(0.5, 1).setDepth(MODEL.x + MODEL.w + MODEL.y + MODEL.d + 0.02), now = () => card.setTexture(`${id}:upgrade:${this.has()}`); scene.flat(card);
      homes.hears.add(now); scene.life.addEventListener('abort', () => homes.hears.delete(now)); homes.look(); }
    // Always there: three frames, the stool, the plant.
    const day = dayOf(shared!.fish.utc); FRAMES.forEach((x, i) => this.goods.push(this.sale(i, 'frame', x, 0, 0, 0, [{ x: x + 0.5, y: 0.62 }], { look: POSTERS[(((day * 3 + i) % POSTERS.length) + POSTERS.length) % POSTERS.length] })));
    this.price(COSTS.frame, 2.65, 0, 12, -4930);
    { const p = PLINTHS.stool; this.goods.push(this.sale(3, 'stool', p.x + 0.25, p.y + 0.25, 0, p.z, [{ x: 7.8, y: 4.02 }])); this.price(COSTS.stool, p.x + p.w, p.y + p.d, -6); }
    { const p = PLINTHS.nephew; this.goods.push(this.sale(4, 'nephew', p.x + 0.15, p.y + 0.15, 0, p.z, [{ x: 7.04, y: 5.3 }, { x: 7.75, y: 6.02 }, { x: 8.46, y: 5.3 }, { x: 7.75, y: 4.58 }])); this.price(COSTS.nephew, p.x + p.w, p.y + p.d, 3); }
    return till;
  }
  /** The day's two on the platform: others at midnight, by the world's calendar. Whoever sat there is on their feet. */
  private daily() {
    const day = dayOf(shared!.fish.utc), { today } = this; if (today.day === day) return;
    for (const s of today.stands) s.clear(); for (const i of today.more) i.destroy();
    this.today = { day, stands: [], more: [] };
    twoOf(day).forEach((what, i) => {
      const { at, turn, from } = DAILY[i], [w, d] = sizeOf(what, turn), x = at.x - w / 2, y = at.y - d / 2, hangs = !!piece(what).wall;
      if (hangs) this.today.more.push(...this.stand(`easel-${what}-${turn}`, easel(piece(what).size, turn as 0 | 1, 62), x, y, ROUND.z));
      this.today.stands.push(this.sale(10 + i, what, x, y, turn, ROUND.z, from, { free: hangs }));
      const a = turn ? 0.62 : -0.62; this.today.more.push(this.price(COSTS[what], ROUND.x + a + 0.42, ROUND.y - a + 0.42, ROUND.z - 6));
    });
  }

  path(from: Point, to: Point, free: (x: number, y: number) => boolean) { return across(W, H, from, to, free); }

  update(dt: number, time: number) {
    this.quirks.update(dt, time);
    this.on.setAlpha(this.scene.beside.some((b) => b.id === WING) ? Math.min(1, this.on.alpha + dt * 2.5) : 0);
    for (const s of [...this.goods, ...this.today.stands]) s.update(dt);
    if ((this.look -= dt) < 0) { this.look = 1; this.daily(); }
    const dust = this.dust;
    if (!dust) return;
    dust.clear();
    this.lit.forEach((g, i) => {
      g.setAlpha(0.65 + 0.035 * Math.sin(time / 1350 + i * 2.1));
      if (!g.visible) return;
      // Dust catches the light only as it crosses a shade's pool.
      for (let n = 0; n < 7; n++) {
        const phase = n * 19 + i * 73;
        const t = (time / (5600 + 470 * n) + phase * 0.137) % 1;
        const x = Math.sin(phase + time / 2600) * (14 + t * 25);
        dust.fillStyle(0xffedba, 0.52 * Math.sin(Math.PI * t)).fillCircle(g.x + x, g.y + 10 + 108 * t, 0.8 + n % 3 * 0.27);
      }
    });
  }
}

/** Cream and red lino, half a tile each, in a teal border with a brass line. */
function checks(ctx: Ctx, rand: () => number) {
  const D = 50, EDGE = 34;
  for (let i = 0; i < W * 2; i++) for (let j = 0; j < H * 2; j++) {
    const x = i * D, y = j * D, v = rand() * 14 - 7;
    ctx.fillStyle = (i + j) % 2 ? `rgb(${207 + v},${189 + v},${156 + v})` : `rgb(${131 + v},${58 + v * 0.6},${45 + v * 0.5})`; ctx.fillRect(x, y, D, D);
    ctx.fillStyle = 'rgba(255,248,220,.2)'; ctx.fillRect(x + 1, y + 1, D - 2, 1.4); ctx.fillRect(x + 1, y + 1, 1.4, D - 2);
    ctx.strokeStyle = 'rgba(60,24,12,.32)'; ctx.lineWidth = 1.1; ctx.strokeRect(x, y, D, D);
  }
  const w = W * 100, h = H * 100;
  ctx.strokeStyle = TEAL; ctx.lineWidth = EDGE; ctx.strokeRect(EDGE / 2, EDGE / 2, w - EDGE, h - EDGE);
  ctx.strokeStyle = BRASS; ctx.lineWidth = 3; ctx.strokeRect(EDGE + 2, EDGE + 2, w - EDGE * 2 - 4, h - EDGE * 2 - 4);
  // Dull edges and broken reflections in the wax. Baked once, under every object.
  const fade = ctx.createRadialGradient(435, 340, 195, 435, 340, 560);
  fade.addColorStop(0, '#24171500'); fade.addColorStop(1, '#0c1e23a8');
  ctx.fillStyle = fade; ctx.fillRect(0, 0, w, h);
  for (const [u, v] of [...LAMPS, [ROUND.x, ROUND.y], [7.8, 3.2], [7.75, 5.3]]) {
    ctx.save(); ctx.translate(u * 100, v * 100); ctx.rotate(Math.PI / 4);
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 145);
    glow.addColorStop(0, '#ffda8455'); glow.addColorStop(1, '#ffb65100');
    ctx.fillStyle = glow; ctx.fillRect(-145, -145, 290, 290);
    for (let i = 0; i < 42; i++) {
      ctx.fillStyle = 'rgba(255,232,174,' + rand() * 0.16 + ')';
      ctx.fillRect(rand() * 156 - 78, rand() * 44 - 22, rand() * 19, 1.8);
    }
    ctx.restore();
  }
  // Worn where people walk: from the one doorway to the other.
  const { lobby, wing } = STORE_DOORS;
  ctx.save(); ctx.lineCap = 'round';
  for (const [wide, much] of [[150, 0.05], [90, 0.06], [40, 0.05]]) { ctx.strokeStyle = `rgba(255,240,205,${much})`; ctx.lineWidth = wide; ctx.beginPath(); ctx.moveTo(0, lobby.at * 100); ctx.quadraticCurveTo(wing.at * 88, lobby.at * 96, wing.at * 100, 0); ctx.stroke(); }
  ctx.restore();
  for (let n = 0; n < W * H * 26; n++) { ctx.fillStyle = rand() < 0.5 ? `rgba(40,16,8,${rand() * 0.12})` : `rgba(255,250,224,${rand() * 0.1})`; ctx.fillRect(rand() * w, rand() * h, 1 + rand() * 6, 1 + rand() * 2); }
}

/** Cream boards over teal, a red band and a brass rail between them. */
function wall(ctx: Ctx, w: number, h: number, rand: () => number) {
  const y = h - LOW;
  ctx.fillStyle = down(ctx, 0, y, '#c9ae7f', CREAM, '#f7ecd0', '#e4cd9f'); ctx.fillRect(0, 0, w, y);
  for (let x = 0; x < w; x += 23.33) { ctx.fillStyle = 'rgba(120,80,34,.24)'; ctx.fillRect(x, 0, 1.4, y); ctx.fillStyle = 'rgba(255,252,232,.5)'; ctx.fillRect(x + 1.4, 0, 1.2, y); }
  ctx.fillStyle = down(ctx, y, h, '#3f8474', TEAL, '#1f4d45'); ctx.fillRect(0, y, w, LOW);
  for (let x = 0; x < w; x += 70) { rounded(ctx, x + 8, y + 22, 54, LOW - 42, 4); ctx.strokeStyle = '#17403999'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = 'rgba(200,240,220,.12)'; ctx.fill(); }
  ctx.fillStyle = RED; ctx.fillRect(0, y - 4, w, 13); ctx.fillStyle = 'rgba(255,220,180,.35)'; ctx.fillRect(0, y - 4, w, 1.6);
  ctx.fillStyle = down(ctx, y - 9, y - 4, '#f4dc98', '#8a6424'); ctx.fillRect(0, y - 9, w, 5);
  ctx.fillStyle = down(ctx, h - 13, h, '#7a2a1a', '#3f130b'); ctx.fillRect(0, h - 13, w, 13);
  for (let n = 0; n < w / 6; n++) { ctx.fillStyle = `rgba(110,70,30,${rand() * 0.06})`; ctx.fillRect(rand() * w, rand() * y, 2 + rand() * 18, 1 + rand() * 8); }
  for (let x = 10; x < w; x += FT) rivet(ctx, x, y + 2, 1.9, '#ffda82');
  ctx.fillStyle = down(ctx, 0, 11, '#d9bf8c', '#9c7a48'); ctx.fillRect(0, 0, w, 10); ctx.fillStyle = 'rgba(60,32,10,.35)'; ctx.fillRect(0, 10, w, 2.5);
}

/** A steel strip over the joint, where somebody else's wall begins. */
function post(ctx: Ctx, x: number, h: number) { const g = ctx.createLinearGradient(x, 0, x + 9, 0); g.addColorStop(0, '#1f4038'); g.addColorStop(0.35, '#6f9a86'); g.addColorStop(1, '#23483d'); ctx.fillStyle = g; ctx.fillRect(x, 0, 9, h); for (let y = 16; y < h; y += 36) rivet(ctx, x + 4.5, y, 1.7, '#d9c48a'); }

/** COMPANY STORE, in red enamel, its middle at (x, y). */
function sign(ctx: Ctx, x: number, y: number) {
  const w = 262, h = 66, l = x - w / 2, t = y - h / 2;
  ctx.save(); ctx.shadowBlur = 22; ctx.shadowColor = '#ffb330';
  ctx.fillStyle = '#6a3619'; rounded(ctx, l, t + 4, w, h, 9); ctx.fill(); ctx.restore();
  ctx.fillStyle = 'rgba(60,28,8,.35)'; rounded(ctx, l + 3, t + 5, w, h, 9); ctx.fill();
  ctx.fillStyle = down(ctx, t, t + h, '#f4dc98', BRASS, '#7a571f'); rounded(ctx, l, t, w, h, 9); ctx.fill();
  ctx.fillStyle = down(ctx, t, t + h, '#c24a31', RED, '#7e2617'); rounded(ctx, l + 4, t + 4, w - 8, h - 8, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(255,232,190,.7)'; ctx.lineWidth = 1.3; rounded(ctx, l + 8, t + 8, w - 16, h - 16, 4); ctx.stroke();
  trefoil(ctx, l + 33, y - 1, 14, '#5a1c12', '#f6dfa8');
  ctx.save(); ctx.shadowBlur = 6; ctx.shadowColor = '#ffb742';
  text(ctx, 'COMPANY STORE', x + 21, y - 7, 25, '#fbeecb'); text(ctx, 'EVERYTHING YOU NEED. WITHIN REASON.', x + 21, y + 17, 8.4, '#f6dfa8');
  ctx.restore();
  for (let i = 0; i < 12; i++) {
    const a = l + 21 + i * 20;
    for (const b of [t + 3, t + h - 3]) {
      ctx.fillStyle = '#5b3018'; ctx.beginPath(); ctx.arc(a, b, 2.7, 0, 7); ctx.fill();
      ctx.save(); ctx.shadowColor = '#ffae32'; ctx.shadowBlur = 7;
      ctx.fillStyle = '#fff8bd'; ctx.beginPath(); ctx.arc(a, b, 1.95, 0, 7); ctx.fill(); ctx.restore();
    }
  }
  for (const a of [l + 9, l + w - 9]) for (const b of [t + 9, t + h - 9]) rivet(ctx, a, b, 1.6, '#f0d08c');
}

/** A lamp on its cord: teal enamel, cream inside. */
function lamp() {
  const w = 66, h = 92, x = w / 2, { c, ctx } = fineCanvas(w, h);
  ctx.fillStyle = '#2a1c14'; ctx.fillRect(x - 1, 0, 2, h - 30); ctx.fillStyle = down(ctx, h - 36, h - 28, '#f0d08c', '#8a6424'); ctx.fillRect(x - 5, h - 36, 10, 9);
  ctx.beginPath(); ctx.moveTo(x - 7, h - 28); ctx.quadraticCurveTo(x - 25, h - 24, x - 30, h - 7); ctx.lineTo(x + 30, h - 7); ctx.quadraticCurveTo(x + 25, h - 24, x + 7, h - 28); ctx.closePath();
  const g = ctx.createLinearGradient(x - 30, 0, x + 30, 0); g.addColorStop(0, '#5fa392'); g.addColorStop(0.4, TEAL); g.addColorStop(1, '#17403a'); ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = '#f3bf67'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, h - 9, 29, 6, 0, 0, Math.PI); ctx.stroke();
  ctx.fillStyle = down(ctx, h - 13, h, '#f6ac40', '#fffde2', '#ffcf71'); ctx.beginPath(); ctx.ellipse(x, h - 7, 30, 6, 0, 0, 7); ctx.fill(); ctx.strokeStyle = '#17403a'; ctx.lineWidth = 1.6; ctx.stroke();
  return c;
}

// Faded across the width as well as down so that no hard lines cross the player.
function beam() {
  const { c, ctx } = fineCanvas(190, 160);
  for (let y = 0; y < 160; y++) {
    const r = 30 + y * 0.4, g = ctx.createLinearGradient(95 - r, 0, 95 + r, 0);
    g.addColorStop(0, '#ffbd5900'); g.addColorStop(0.5, '#ffcd73'); g.addColorStop(1, '#ffbd5900');
    ctx.globalAlpha = 0.19 * (1 - y / 160) ** 1.5; ctx.fillStyle = g; ctx.fillRect(0, y, 190, 1);
  }
  return c;
}
