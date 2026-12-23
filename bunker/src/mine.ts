import { fineCanvas } from './fine';
import { mineSound } from './sound';
import Phaser from 'phaser';
import logoUrl from '../../website/assets/logo.webp';
import { Aside } from './aside';
import { companyFeed } from './company';
import { C, decal, text } from './decor';
import { HH, HW, iso } from './iso';
import { type Pt, canvas, poly, put, rng, standing } from './draw';
import { Elevator, cutLift } from './elevator';
import type { BunkerScene } from './BunkerScene';
import { ShiftConsole } from './console';
import { BENCH, CARTFUL, PLINTH, Puffs, SCALE, STACKS, paintBench, paintBottle, paintCartful, paintClutter, paintNeedle, paintPegs, paintPlatform, paintScale, paintStack, paintTools } from './mineStores';
import { MINE_OUTLINE as OUTLINE } from './roomData';
import type { RoomContent } from './rooms';
import { BarDoor } from './barDoor';
import { shared } from './net/seam';
import { CAGE, CART, CRATE, HILL, MOLE, ROCK, SORTER, SPARE, beltZ, paintAppealBear, paintAsteroid, paintBars, paintBelt, paintBoard, paintCage, paintCanary, paintCap, paintCase, paintCrank, paintCrate, paintHalfCart, paintHill, paintMole, paintMug, paintNotBin, paintSorter, paintSpanner, paintSpare } from './mineThings';

// Mine Shaft No. 1, down the elevator: a cave cut into the rock, nothing like the Lobby.
// The floor is packed earth and stone with worn plank walkways and a rail track across
// the front, going out by the timbered gate in the left wall into the Rail Tunnel; a
// walkway leads off the front to the Reactor Room. Rough rock walls, held up
// with heavy timber sets and steel props, pipes and cables along them, faint green veins
// glowing in the rock; the gold stripe only on a few steel plates. It's dark: work lamps
// in old enamel shades and wire cages hang high on their cords, each with its pool of
// warm light right under it; the veins add green, dust hangs in the air, and a soft light
// goes where he goes, so he's always easy to see.
//
// The landmark, at the back: the old deep borer that dug the place, half buried in the
// rock face, our badge on its side, its bit still slowly turning, bottle caps glinting
// in the rock round it (a few big ones half dug out) and a heap of loose ones under the
// bit, just dug up. In the middle stands the Shift Console (src/console.ts), where a shift
// is reported for.
//
// The rest is drawn in src/mineThings.ts. Beside the heap, the cap sorter, which has found
// something that isn't a cap. On the left wall, who is supervisor now, and half a cart to sit
// in. On the back wall, the canary, and by the elevator a crowbar behind glass. On the right,
// an asteroid with a hole in it. At the front, some spare tunnel, and three molehills.
// src/mineStores.ts has the stores: the cases of caps, the loaded cart, the scale that weighs him
// in caps, and the workers' corner with its bottle. And every so often the room does something
// by itself, one thing at a time (`idling`): the borer coughs up a few caps, a lamp swings, the
// sorter wakes to sort one cap, the mole steals one, the canary dims, the console lets off steam.
// The bottle fizzes, the mole peeks, the canary hops, the scale twitches or the asteroid pulses.
// The staff's way stays clear: (14.5, 0) to (14.5, 5.6) to (10.9, 5.6), then along the rails
// (gy 9.95) or out at the front (gx 10.9); so do the arrival spots (world/core/spots.ts).

const FT = 70, K = HH / HW, SX = HW / FT;
const WALL_H = 280;
const U = 100; // floor drawing units per tile
const W = 18, H = 13;

const NE_LEN = 16.8, NW_LEN = 11.3;
/** The rail track, along gx, and the tunnel it comes out of in the left wall. */
const RAIL = { gy: 9.95, gauge: 0.6, tunnel: { half: 0.8, h: 150 } };
/** The deep borer: its body comes out of the back wall at `gx` and lies along gy. */
const BORER = { gx: 7.4, r: 108, zc: 92, body: 2.3, collar: 0.2, bit: 2.3 };
const ELEV = 14.5;
/** The borer's sign, close in by its side: further out it caught whoever walked past. */
const STAKE = 9.0;
/** Plank walkways, as runs from one point to the next (tiles). */
const WALKS: [number, number][][] = [
  [[ELEV, 0.25], [ELEV, 5.6], [4.4, 5.6]],
  [[10.9, 5.6], [10.9, 12.9]],
  [[2.2, 7.4], [4.4, 7.4], [4.4, 5.6]],
];
/** The work lamps (where they hang, tiles, and how high the bulb is, px), each on its cord from the rock overhead. */
const LAMPS: [number, number, number][] = [[3.6, 3.0, 236], [11.6, 2.6, 244], [15.8, 5.0, 238], [5.4, 8.2, 230], [9.4, 7.0, 246], [14.6, 9.8, 236]];
/** The walls' rock, timber and steel, lifted this much so they read in the dark. */
const WALL_LIFT = 0.5;
/** The heap of caps under the bit (tiles). */
const HEAP = { gx: 7.45, gy: 4.2 };
const WARM = 0xffb867;

/** Where things stand (tiles). What they measure is in src/mineThings.ts. */
const SORT = { gx: 2.9, gy: 3.4 }, SEAT = { gx: 0.15, gy: 5.15 }, STONE = { gx: 16.3, gy: 4.1 }, STACK = { gx: 5.0, gy: 11.15 }, BOX = { gx: 11.6, gy: 0.15 };
const BOARD = { gy: 4.22, up: 133, w: 1.4, h: 100 }, CANARY = { gx: 4.4, gy: 0.3, up: 138 }, CASE = { gx: 12.25, up: 128, w: 1.12, h: 98 };
const HILLS = [{ x: 12.8, y: 11.3 }, { x: 15.0, y: 11.45 }, { x: 13.1, y: 7.95 }];
const RIDE = { hop: 0.3, on: 0.95, inside: 3.1, verdict: 3.7, out: 4.3, end: 5.2 }; // the bear's round, seconds
const FALL = { up: 0.7, drop: 3.6, end: 4.3 }; // and gravity's

const WOES = ['ONE BEAR, UNDER APPEAL', 'A NOISE. DO NOT ASK.', 'THE LAST ONE’S TEA', 'THREE MOLEHILLS', 'SOMEBODY ELSE’S KEYS', 'A STRONGLY WORDED LETTER'];
const SORT_SAYS = ['Not a cap. Thank you for your patience.', 'Still not a cap. The machine is very sure.', 'He has asked to speak to another machine.', 'Appeal heard. Appeal returned.'];
const BOARD_SAYS = ['Acting supervisor. The last one was acting too.', 'The problems stay. The supervisors change.', 'Take the shift and your name goes up here. So does the rest.'];
const BIRD_SAYS = ['It doesn’t sing. It glows. That’s the good sign.', 'It blinked. That’s all. It only blinked.', 'Still glowing. Carry on.'];
const FALL_SAYS = ['Please hold on to something heavier than you.', 'The glass is fine. It’s everything else.', 'Gravity will resume shortly.'];
const STONE_SAYS = ['Our drill crew did this. They asked for Friday off.', 'It was on its way here. Now it’s on display.', 'You can see right through it. That was the idea.'];
const MOLE_SAYS = ['One cap. It’s been counted, and it’s gone.', 'It has never said what they’re for.', 'It gave you a receipt. The receipt is dirt.'];
/** The stores: three stacks of cases, the cart, the scale (its post; the platform is in front of it), the bench. */
const CASES = [{ gx: 9.5, gy: 0.1 }, { gx: 11.85, gy: 3.85 }, { gx: 8.45, gy: 11.1 }], LOAD = { gx: 3.2, gy: 10.98 }, POST = { gx: 3.4, gy: 7.0 }, REST = { gx: 0.1, gy: 7.1 };
const CLUTTER = [[1.9, 8.75], [15.9, 8.5], [13.0, 6.55], [9.75, 8.9], [13.7, 0.9]];
// Compare the actual frame boundaries so a skipped frame still fires once.
const crossed = (before: number, now: number, at: number) => before < at && now >= at;
const COUGH = { hold: 0.9, end: 2.4 }, DOZE = 2.7, HEIST = { roll: 0.9, there: 3.2, look: 5.2, down: 5.6, gone: 6.6, end: 7.1 }, SWING = 5;
const CASE_SAYS = ['Probably caps. Counted twice, differently.', 'Nobody has opened the bottom one. Nobody will say why.', 'The label is a legal requirement. So is the doubt.'];
const SCALE_SAYS = ['You weigh 8,412 caps. The boots are extra.', 'Still 8,412. The scale remembers you.', 'Minus lunch, 8,397. Lunch has been noted.'];
const DRINK_SAYS = ['For cleaning the borer. The borer has stopped asking.', 'It was full on Monday. It is still Monday.', '96 proof. Proof of what, it doesn’t say.'];
const IDLE = ['cough', 'lamp', 'heist', 'doze', 'dim', 'steam', 'fizz', 'peek', 'hop', 'weigh', 'pulse'] as const;
type Pic = Phaser.GameObjects.Image;

export class Mine implements RoomContent {
  private scene!: BunkerScene;
  private bit!: Phaser.Textures.CanvasTexture;
  private bitCv!: ReturnType<typeof standing>;
  private turn = 0;
  private veins: Phaser.GameObjects.Image[] = [];
  private glints: { img: Phaser.GameObjects.Image; t: number; next: number }[] = [];
  private redraw = 0;
  private desk!: ShiftConsole;

  private aside!: Aside;
  private sort = -1;           // seconds since the crank was turned; under 0: still
  private bear!: Pic; private crank!: Pic; private belt!: Pic; private lamps: Pic[] = [];
  private riders: { img: Pic; at: number; row: number }[] = [];
  private bird!: Pic; private birdGlow!: Pic;
  private afterglow = 1; private flare = 0; private dark = 0;
  private loose: { img: Pic; x: number; y: number; up: number; turn: number; lag: number }[] = [];
  private fall = -1;           // seconds since gravity stopped; under 0: it's on
  private caseGlow!: Pic;
  private beam!: Pic; private look = 0;
  private mole!: Pic; private lip!: Pic; private fee!: Pic;
  private hill = 0; private paid = -1; private restless = 12; private from = { x: 0, y: 0 }; private stood = 0;

  private puffs!: Puffs;
  private rocks?: BarDoor;
  private rig: { img: Pic; x: number }[] = [];
  private spat: { img: Pic; to: { x: number; y: number }; at: number }[] = [];
  private hung: { cord: Pic; shade: Pic; lamp: ReturnType<BunkerScene['addLamp']>; x: number }[] = [];
  private needle!: Pic; private lean = 0.35; private push = 0;
  private fume!: Pic; private sniff = 0;
  private stolen!: Pic; private lootFrom = { x: 0, y: 0 };
  private coughT = -1; private dozeT = -1; private heistT = -1; private swingT = -1; private swung = 0;
  private peek = 0; private hop = 0; private pulse = 0; private fizz = 0;
  private wait = 4; private last = ''; private bag: string[] = [];

  static preload(scene: Phaser.Scene) { scene.load.image('mineLogo', logoUrl); }

  *build(scene: BunkerScene): Generator<void, void> {
    this.scene = scene;
    const rand = rng(41);
    const logo = scene.textures.exists('mineLogo') ? scene.textures.get('mineLogo').getSourceImage() as HTMLImageElement : null;

    // The floor.
    put(scene, 'mineFloor', paintFloor(rng(5)));
    scene.add.image(iso(0, H).x, 0, 'mineFloor').setOrigin(0, 0).setDepth(-10000).setPipeline('Light2D');

    const nwOrigin = { x: iso(0, NW_LEN).x, y: -WALL_H };
    yield;

    // The walls: rock, timber, steel, pipes, cables, and the veins (drawn again, glowing, on top).
    const veinsNE: Vein[] = [], veinsNW: Vein[] = [], caps: { x: number; y: number }[] = [], capsLater: ((ctx: CanvasRenderingContext2D) => void)[] = [];
    decal(scene, 'mineWallNE', 'ne', NE_LEN, WALL_H, (ctx, w, h) => {
      paintRock(ctx, w, h, rand, veinsNE);
      crater(ctx, BORER.gx * FT, h - BORER.zc, BORER.r + 26, rand, caps, capsLater);
      frontNE(ctx, w, h, rand);
      jaggedTop(ctx, w, rand);
      lift(ctx);
      cutLift(ctx, ELEV, h);
    });
    yield;
    decal(scene, 'mineWallNW', 'nw', NW_LEN, WALL_H, (ctx, w, h) => {
      paintRock(ctx, w, h, rand, veinsNW);
      const tu = (NW_LEN - RAIL.gy) * FT;
      for (const gy of [2.6, 6.0]) timberSet(ctx, (NW_LEN - gy) * FT, h, rand);
      plate(ctx, (NW_LEN - 4.3) * FT, h - 150, 54, 64, rand, true);
      steelProp(ctx, (NW_LEN - 7.9) * FT, h, rand);
      pipes(ctx, w, h, rand, [[0, NW_LEN]]);
      cables(ctx, [[NW_LEN - 6.0, NW_LEN - 2.6]], h, rand);
      jaggedTop(ctx, w, rand);
      lift(ctx);
      ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.fillRect(tu - RAIL.tunnel.half * FT, h - RAIL.tunnel.h, RAIL.tunnel.half * 2 * FT, RAIL.tunnel.h); ctx.restore();
      portal(ctx, tu, h, rand);
    });
    scene.add.image(0, -WALL_H, 'mineWallNE').setOrigin(0, 0).setDepth(-5000).setPipeline('Light2D');
    yield;
    // The caps in the rock, on their own layer: their metal reads in the dark (dimmed, not lit by the lamps).
    decal(scene, 'mineCapsNE', 'ne', NE_LEN, WALL_H, (ctx, w, h) => {
      capsLater.forEach((f) => f(ctx));
      // Not over the timber, steel and pipes in front of the rock (nor glinting there).
      const m = canvas(w, h, true); frontNE(m.ctx, w, h, rng(3));
      ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.drawImage(m.c, 0, 0); ctx.restore();
      const d = m.ctx.getImageData(0, 0, m.c.width, m.c.height).data;
      for (let i = caps.length - 1; i >= 0; i--) { const { x, y } = caps[i]; if (d[(Math.round(y) * m.c.width + Math.round(x)) * 4 + 3] > 0) caps.splice(i, 1); }
    });
    scene.add.image(0, -WALL_H, 'mineCapsNE').setOrigin(0, 0).setDepth(-4995).setTint(0xb4a690);
    scene.add.image(nwOrigin.x, nwOrigin.y, 'mineWallNW').setOrigin(0, 0).setDepth(-5000).setPipeline('Light2D');
    yield;
    decal(scene, 'mineVeinsNE', 'ne', NE_LEN, WALL_H, (ctx) => glowVeins(ctx, veinsNE));
    yield;
    decal(scene, 'mineVeinsNW', 'nw', NW_LEN, WALL_H, (ctx) => glowVeins(ctx, veinsNW));
    this.veins.push(
      scene.add.image(0, -WALL_H, 'mineVeinsNE').setOrigin(0, 0).setDepth(-4990).setBlendMode(Phaser.BlendModes.ADD),
      scene.add.image(nwOrigin.x, nwOrigin.y, 'mineVeinsNW').setOrigin(0, 0).setDepth(-4990).setBlendMode(Phaser.BlendModes.ADD),
    );
    // Caps in the rock round the borer catch the light now and then.
    const glint = (x: number, y: number, depth: number) => {
      const img = scene.add.image(x, y, 'glow').setTint(0xfff6d0).setBlendMode(Phaser.BlendModes.ADD).setScale(0.05).setAlpha(0).setDepth(depth);
      this.glints.push({ img, t: 0, next: Math.random() * 4 });
    };
    for (const c of caps) { const p = iso(c.x / FT, 0); glint(p.x, p.y - (WALL_H - c.y), -4980); }
    // And the heap of loose ones under the bit, just dug up.
    yield;
    const heap = paintHeap(rng(23));
    put(scene, 'mineHeap', heap.c);
    const hp = iso(HEAP.gx, HEAP.gy);
    scene.add.image(hp.x, hp.y, 'mineHeap').setOrigin(heap.ox / heap.c.width, heap.oy / heap.c.height).setDepth(-8600).setPipeline('Light2D');
    for (const g of heap.shine) glint(hp.x + g.x - heap.ox, hp.y + g.y - heap.oy, -8590);

    yield;
    // The deep borer: its body (drawn once) and its bit (turning, drawn as it goes).
    const body = paintBorerBody(logo, rng(13));
    put(scene, 'mineBorer', body.c);
    const at = iso(BORER.gx, 0);
    const ox = BORER_BOX.ox, oy = BORER_BOX.oy;
    const hull = scene.add.image(at.x, at.y, 'mineBorer').setOrigin(ox / body.c.width, oy / body.c.height).setDepth(BORER.gx + 1.2).setPipeline('Light2D');
    yield;
    this.bitCv = borerCanvas();
    this.bit = scene.textures.createCanvas('mineBit', this.bitCv.c.width, this.bitCv.c.height)!;
    const bit = scene.add.image(at.x, at.y, 'mineBit').setOrigin(ox / this.bitCv.c.width, oy / this.bitCv.c.height).setDepth(BORER.gx + BORER.body + 1.0).setPipeline('Light2D');
    this.drawBit(); this.rig = [hull, bit].map((img) => ({ img, x: img.x }));
    const rb = BORER.r / FT;
    scene.solids.push({ x0: BORER.gx - rb, y0: 0, x1: BORER.gx + rb, y1: BORER.body + BORER.collar }, { x0: BORER.gx - 0.75, y0: BORER.body, x1: BORER.gx + 0.75, y1: BORER.body + BORER.bit - 0.3 });
    // Its sign, on a stake by the bit.
    const sign = paintSign();
    put(scene, 'mineSign', sign.c);
    const sp = iso(STAKE, 2.9);
    scene.add.image(sp.x, sp.y, 'mineSign').setOrigin(SIGN.ox / sign.c.width, SIGN.oy / sign.c.height).setDepth(STAKE + 2.9).setPipeline('Light2D');
    scene.solids.push({ x0: STAKE - 0.1, y0: 2.8, x1: STAKE + 0.1, y1: 3.0 });

    yield;
    // Rock left where the cave was cut: at the end of the back wall, in the corners.
    const piles: [number, number, number, number, number][] = [[16.15, 0.05, 1.3, 1.0, 120], [0.05, 10.75, 0.8, 0.6, 70], [1.7, 11.35, 1.3, 0.75, 60], [16.55, 6.6, 1.0, 1.0, 95], [0.05, 0.05, 1.0, 1.1, 150]];
    for (const [i, [gx, gy, fw, fh, tall]] of piles.entries()) {
      const s = paintRocks(fw, fh, tall, rng(70 + i));
      put(scene, `mineRocks${i}`, s.c);
      const pile = scene.prop(`mineRocks${i}`, gx, gy, fw, fh, { dy: 14 });
      if (i === 4 && !shared) this.rocks = new BarDoor(scene, pile); // just rocks
      yield;
    }

    // The elevator, the same car as upstairs.
    new Elevator(scene, ELEV);
    yield;
    this.desk = new ShiftConsole(scene);
    yield;
    yield* this.furnish(scene);

    yield;
    // Light: work lamps hanging on their cords from the rock overhead, pools of warm
    // light under them, dust drifting through.
    const bulbs = LAMPS.map(([gx, gy, z]) => { const p = iso(gx, gy); return { x: p.x, y: p.y - z }; });
    put(scene, 'mineCord', cord());
    put(scene, 'mineShade', paintShade().c);
    put(scene, 'mineCage', paintShade(true).c);
    LAMPS.forEach(([gx, gy], i) => {
      const b = bulbs[i], f = iso(gx, gy);
      // Every other one an enamel shade, the rest a bare bulb in a wire cage.
      const hang = scene.add.image(b.x, b.y - SHADE.top + 2, 'mineCord').setOrigin(0.5, 1).setDepth(4899);
      const shade = scene.add.image(b.x, b.y, i % 2 ? 'mineCage' : 'mineShade').setOrigin(SHADE.ox / SHADE.w, SHADE.bulb / SHADE.h).setDepth(4900);
      this.hung.push({ cord: hang, shade, lamp: scene.addLamp({ x: b.x, y: b.y }, f, WARM, { radius: 330, intensity: 1.6, pool: 1.3, poolAlpha: 0.21 }), x: b.x });
    });
    // The veins' green: by the borer, and along the left wall.
    const v1 = iso(3.0, 1.0), v2 = iso(1.0, 5.2);
    scene.addLamp({ x: v1.x, y: v1.y - 120 }, v1, 0x7dff5a, { radius: 420, intensity: 0.5, pool: 1.6, poolAlpha: 0.07, halo: false, pulse: true });
    scene.addLamp({ x: v2.x, y: v2.y - 120 }, v2, 0x7dff5a, { radius: 380, intensity: 0.42, pool: 1.4, poolAlpha: 0.06, halo: false, pulse: true });
    // Dust in the air, all over, slow.
    const mid = iso(9, 6.5);
    scene.add.particles(mid.x, mid.y - 120, 'mote', {
      x: { min: -700, max: 700 }, y: { min: -260, max: 260 }, lifespan: 9000, speedY: { min: -3, max: 3 }, speedX: { min: -4, max: 4 },
      alpha: { start: 0, end: 0.34, ease: (t: number) => Math.sin(t * Math.PI) }, scale: { min: 0.3, max: 0.8 },
      frequency: 60, tint: [0xd8c0a0, 0xb8a080], blendMode: Phaser.BlendModes.ADD,
    }).setDepth(4600);
  }

  private *furnish(scene: BunkerScene): Generator<void, void> {
    this.aside = new Aside(scene);
    const say = (who: string, lines: string[], gx: number, gy: number, up: number) => { let n = 0; return () => this.aside.say(who, lines[n++ % lines.length], gx, gy, up); };
    const add = Phaser.BlendModes.ADD, lit = (img: Pic) => img.setPipeline('Light2D');

    // The cap sorter, its belt, its crank, and the bear in its second bin.
    put(scene, 'mineSorter', paintSorter().c); put(scene, 'mineNotBin', paintNotBin()); put(scene, 'mineBear', paintAppealBear());
    for (let k = 0; k < 4; k++) put(scene, 'mineBelt' + k, paintBelt(k));
    for (let k = 0; k < 8; k++) put(scene, 'mineCrank' + k, paintCrank(k));
    for (const g of [0, 1]) put(scene, 'mineCap' + g, paintCap(!!g));
    const sorter = scene.prop('mineSorter', SORT.gx, SORT.gy, SORTER.w, SORTER.h, { dy: SORTER.pad }), deep = sorter.depth;
    this.belt = lit(scene.add.image(sorter.x, sorter.y, 'mineBelt0').setOrigin(0.5, 1).setDepth(deep + 0.001));
    const c = iso(SORT.gx + SORTER.crank.u, SORT.gy + SORTER.body.d); this.crank = lit(scene.add.image(c.x, c.y - SORTER.crank.z, 'mineCrank0').setDepth(deep + 0.002));
    this.bear = lit(scene.add.image(0, 0, 'mineBear').setOrigin(0.5, 1).setDepth(deep + 0.01));
    lit(scene.add.image(sorter.x, sorter.y, 'mineNotBin').setOrigin(0.5, 1).setDepth(deep + 0.02));
    for (let k = 0; k < 9; k++) this.riders.push({ img: lit(scene.add.image(0, 0, 'mineCap' + (k % 2)).setDepth(deep + 0.005 + k * 0.0001).setVisible(false)), at: k * 0.24 + (k > 3 ? 0.75 : 0), row: 0.32 + (k % 3) * 0.1 });
    this.lamps = SORTER.lamps.map((u, k) => { const p = iso(SORT.gx + u, SORT.gy + 0.42); return scene.add.image(p.x, p.y - SORTER.body.tall - 9, 'glow').setTint(k ? 0xff5a3a : 0xa0ff6a).setBlendMode(add).setScale(0.42).setAlpha(0).setDepth(deep + 0.03); });
    this.seatBear();
    const verdict = say('sorter', SORT_SAYS, SORT.gx + 0.9, SORT.gy + 0.4, 136); this.verdict = verdict;
    scene.interact.add({
      name: 'Cap sorter', kind: 'object', shapes: [sorter, this.bear], reach: 0.9, spot: () => ({ x: 3.4, y: 5.5 }), available: () => this.sort < 0, quiet: () => this.aside.speaks('sorter'),
      promptAt: () => ({ x: sorter.x - 40, y: sorter.y - 252 }), tagAt: () => ({ x: sorter.x - 40, y: sorter.y - 230 }), outline: [sorter],
      prompt: () => 'E · Turn the crank', verb: () => 'Crank', use: () => { this.sort = 0; mineSound()?.crank(); },
    });
    yield;

    // Who is in charge, in chalk. The same reading as the console's.
    let shown = '', worry = WOES[0], nth = 0;
    const write = (who: string, epoch: number) => {
      worry = WOES[epoch % WOES.length]; const key = 'mineBoard:' + who + epoch; if (key === shown) return;
      decal(scene, key, 'nw', BOARD.w, BOARD.h, (ctx, w, h) => paintBoard(ctx, w, h, who, worry)); shown = key;
    };
    write('To be confirmed', 0);
    const board = scene.onWall(shown, 'nw', BOARD.gy, BOARD.up);
    const stop = companyFeed((d) => { const old = shown; write(d.worker ? d.who : 'Nobody yet', d.epoch); if (old !== shown) { board.setTexture(shown); scene.textures.remove(old); } });
    scene.life.addEventListener('abort', stop, { once: true });
    scene.interact.add({
      name: 'Supervisor', kind: 'object', shapes: [board], reach: 0.8, spot: () => ({ x: 1.5, y: 4.3 }), quiet: () => this.aside.speaks('board'),
      prompt: () => 'E · Read the board', verb: () => 'Read', use: () => this.aside.say('board', BOARD_SAYS[nth++ % BOARD_SAYS.length], 0.2, BOARD.gy, BOARD.up + 58),
    });
    yield;

    // Half a cart.
    put(scene, 'mineCart', paintHalfCart().c); put(scene, 'mineCartEnd', paintHalfCart(true).c);
    const cart = scene.prop('mineCart', SEAT.gx, SEAT.gy, CART.w, CART.h, { dy: CART.pad });
    const end = lit(scene.add.image(cart.x, cart.y, 'mineCartEnd').setOrigin(0.5, 1).setDepth(cart.depth + 0.05).setVisible(false));
    scene.addSeats('Half a cart', [cart], { x: 1.6, y: 5.9 }, [0.45, 1.05].map((v, k) => ({
      x: SEAT.gx + 0.45, y: SEAT.gy + v, z: CART.seat, face: 'SE' as const, knees: { x: 0.34, y: 0 }, depth: cart.depth + 0.02 + k * 0.01, shins: cart.depth + 0.019 + k * 0.01, over: end })));
    yield;

    // The canary.
    put(scene, 'mineBirdCage', paintCage()); put(scene, 'mineBars', paintBars()); put(scene, 'mineBird1', paintCanary(true)); put(scene, 'mineBird0', paintCanary(false));
    const q = iso(CANARY.gx, CANARY.gy), ox = CAGE.x / CAGE.w, oy = CAGE.y / CAGE.h, z = q.y - CANARY.up, at = CANARY.gx + CANARY.gy;
    const cage = lit(scene.add.image(q.x, z, 'mineBirdCage').setOrigin(ox, oy).setDepth(at));
    this.birdGlow = scene.add.image(q.x, z - 2, 'glow').setTint(0xc8ff5a).setBlendMode(add).setDepth(at + 0.001);
    this.bird = scene.add.image(q.x, z + 10, 'mineBird1').setOrigin(0.5, 1).setDepth(at + 0.002);
    const bars = lit(scene.add.image(q.x, z, 'mineBars').setOrigin(ox, oy).setDepth(at + 0.003));
    let asked = 0; const chirp = say('bird', BIRD_SAYS, CANARY.gx, CANARY.gy, CANARY.up + 46);
    scene.interact.add({
      name: 'Canary', kind: 'object', shapes: [cage, bars, this.bird], outline: [cage, bars], reach: 0.9, spot: () => ({ x: 4.5, y: 1.5 }), quiet: () => this.aside.speaks('bird'),
      prompt: () => 'E · Ask the canary', verb: () => 'Ask', use: () => { if (asked++ % 3 === 1) this.dark = 1.5; else this.flare = 2.5; chirp(); },
    });
    yield;

    // The crowbar, what stands under it, and what isn't tied down.
    decal(scene, 'mineCrowbar', 'ne', CASE.w, CASE.h, paintCase);
    const glass = scene.onWall('mineCrowbar', 'ne', CASE.gx, CASE.up);
    this.caseGlow = scene.add.image(glass.x, glass.y + 18, 'glow').setTint(0xff8a5a).setBlendMode(add).setScale(1.1, 0.8).setAlpha(0.1).setDepth(-4940);
    put(scene, 'mineCrate', paintCrate().c); put(scene, 'mineMug', paintMug()); put(scene, 'mineSpanner', paintSpanner());
    const crate = scene.prop('mineCrate', BOX.gx, BOX.gy, CRATE.w, CRATE.h, { dy: 8 }), top = iso(BOX.gx + 0.25, BOX.gy + 0.25);
    const drift = (img: Pic, up: number, turn: number, lag: number) => this.loose.push({ img, x: img.x, y: img.y, up, turn, lag });
    drift(crate, 34, 0.12, 0.1);
    drift(lit(scene.add.image(top.x - 5, top.y - CRATE.tall - 6, 'mineMug').setDepth(crate.depth + 0.01)), 66, 0.7, 0);
    const lying = (key: string, gx: number, gy: number, up: number, turn: number, lag: number, scale = 1) => { const p = iso(gx, gy); drift(lit(scene.add.image(p.x, p.y - 4, key).setScale(scale).setDepth(gx + gy)), up, turn, lag); };
    lying('mineSpanner', 11.0, 1.75, 52, -1.1, 0.15);
    for (const [k, [gx, gy]] of [[12.3, 0.75], [11.9, 1.3], [10.9, 1.5], [12.8, 1.2], [6.9, 4.9], [7.5, 4.95], [8.1, 4.6], [7.2, 4.45], [7.8, 4.3], [6.7, 4.5]].entries()) lying('mineCap' + (k % 2), gx, gy, 40 + (k * 23) % 50, 2 + (k % 3), (k * 0.07) % 0.3, k < 4 ? 0.85 : 1);
    const warn = say('case', FALL_SAYS, CASE.gx, 0.1, CASE.up + 56);
    scene.interact.add({
      name: 'Crowbar', kind: 'object', shapes: [glass], reach: 0.9, spot: () => ({ x: 11.6, y: 1.5 }), available: () => this.fall < 0, quiet: () => this.aside.speaks('case'),
      prompt: () => 'E · Tap the glass', verb: () => 'Tap', use: () => { this.fall = 0; mineSound()?.glass(); warn(); },
    });
    yield;

    // The asteroid.
    put(scene, 'mineStone', paintAsteroid().c); const stone = scene.prop('mineStone', STONE.gx, STONE.gy, ROCK.w, ROCK.h, { dy: ROCK.pad }), hole = iso(STONE.gx + ROCK.w / 2, STONE.gy + ROCK.h / 2);
    this.beam = scene.add.image(hole.x - 2, hole.y - ROCK.z - 1, 'glow').setTint(0xc8ff7a).setBlendMode(add).setDepth(stone.depth + 0.01);
    const boast = say('stone', STONE_SAYS, STONE.gx + 0.5, STONE.gy + 0.5, 116);
    scene.interact.add({
      name: 'Asteroid', kind: 'object', shapes: [stone], reach: 0.9, spot: () => ({ x: 15.6, y: 5.4 }), quiet: () => this.aside.speaks('stone'),
      prompt: () => 'E · Look through it', verb: () => 'Look', use: () => { this.look = 3; boast(); },
    });
    yield;

    // The molehills, and whose they are.
    put(scene, 'mineHill', paintHill()); put(scene, 'mineLip', paintHill(true)); put(scene, 'mineMole', paintMole());
    for (const h of HILLS) { const p = iso(h.x, h.y); lit(scene.add.image(p.x, p.y, 'mineHill').setOrigin(HILL.x / HILL.w, HILL.y / HILL.h).setDepth(-8500)); }
    this.mole = lit(scene.add.image(0, 0, 'mineMole').setOrigin(0.5, 0)); this.lip = lit(scene.add.image(0, 0, 'mineLip').setOrigin(HILL.x / HILL.w, HILL.y / HILL.h));
    this.fee = scene.add.image(0, 0, 'mineCap1').setVisible(false); this.settle(0); this.rise(MOLE.helmet);
    let n = 0;
    scene.interact.add({
      name: 'Small helmet', kind: 'object', shapes: [this.mole], reach: 0.9, spot: () => ({ x: HILLS[this.hill].x, y: HILLS[this.hill].y - 0.7 }), available: () => this.paid < 0, quiet: () => this.aside.speaks('mole'),
      prompt: () => 'E · Offer a cap', verb: () => 'Offer', use: () => { const h = HILLS[this.hill]; this.paid = 0; this.from = { ...scene.here }; this.aside.say('mole', MOLE_SAYS[n++ % MOLE_SAYS.length], h.x, h.y - 0.7, 104); },
    });

    put(scene, 'mineSpare', paintSpare().c); scene.prop('mineSpare', STACK.gx, STACK.gy, SPARE.w, SPARE.h, { dy: SPARE.pad });
    yield;
    yield* this.store(scene, say);
  }

  /** The stores, the scale and the workers' corner. */
  private *store(scene: BunkerScene, say: (who: string, lines: string[], gx: number, gy: number, up: number) => () => void): Generator<void, void> {
    const lit = (img: Pic) => img.setPipeline('Light2D'), stacks: Pic[] = [];
    for (const [k, { gx, gy }] of CASES.entries()) { const { w, h, pad } = STACKS[k]; put(scene, 'mineStack' + k, paintStack(k).c); stacks.push(scene.prop('mineStack' + k, gx, gy, w, h, { dy: pad })); yield; }
    const doubt = say('cases', CASE_SAYS, CASES[1].gx + 0.5, CASES[1].gy + 0.4, 92);
    scene.interact.add({
      name: 'Caps, probably', kind: 'object', shapes: [stacks[1]], reach: 0.9, spot: () => ({ x: 12.5, y: 5.2 }), quiet: () => this.aside.speaks('cases'),
      prompt: () => 'E · Check the case', verb: () => 'Check', use: doubt,
    });
    put(scene, 'mineCartful', paintCartful().c); scene.prop('mineCartful', LOAD.gx, LOAD.gy, CARTFUL.w, CARTFUL.h, { dy: CARTFUL.pad });
    scene.solids.push({ x0: 4.3, y0: 11.7, x1: STACK.gx + SPARE.w, y1: H }); // the ledge behind the cart and the timber: no way in, so no floor
    yield;

    // The scale: he stands on it, and it says so. Its needle is on top of its face.
    put(scene, 'minePlatform', paintPlatform().c); put(scene, 'mineScale', paintScale().c); put(scene, 'mineNeedle', paintNeedle());
    const step = scene.prop('minePlatform', POST.gx + PLINTH.dx, POST.gy + SCALE.h, PLINTH.w, PLINTH.h, { dy: PLINTH.pad, solid: false, depth: -8450 });
    const post = scene.prop('mineScale', POST.gx, POST.gy, SCALE.w, SCALE.h, { dy: SCALE.pad }), eye = iso(POST.gx + SCALE.w / 2, POST.gy + SCALE.h / 2);
    this.needle = lit(scene.add.image(eye.x, eye.y - SCALE.dial, 'mineNeedle').setOrigin(0.5, 0.82).setDepth(post.depth + 0.001));
    const weigh = say('scale', SCALE_SAYS, POST.gx + 0.3, POST.gy + 0.25, SCALE.dial + 34);
    scene.interact.add({
      name: 'Cap scale', kind: 'object', shapes: [post, step], outline: [post], reach: 0.7, spot: () => ({ x: 3.7, y: 8.1 }), quiet: () => this.aside.speaks('scale'),
      prompt: () => 'E · Weigh yourself', verb: () => 'Weigh', use: () => { this.push += 9; mineSound()?.scale(); weigh(); },
    });
    yield;

    // The workers' corner: what hangs, what stands under it, and what cleans the borer.
    decal(scene, 'minePegs', 'nw', 1.75, 92, paintPegs); scene.onWall('minePegs', 'nw', 7.8, 116);
    put(scene, 'mineBench', paintBench().c); put(scene, 'mineBottle', paintBottle());
    const bench = scene.prop('mineBench', REST.gx, REST.gy, BENCH.w, BENCH.h, { dy: BENCH.pad }), b = iso(REST.gx + 0.27, REST.gy + 0.98);
    const bottle = lit(scene.add.image(b.x, b.y - BENCH.seat + 3, 'mineBottle').setOrigin(0.5, 1).setDepth(bench.depth + 0.01));
    this.fume = scene.add.image(b.x, b.y - BENCH.seat - 18, 'glow').setTint(0xb8ff6a).setBlendMode(Phaser.BlendModes.ADD).setDepth(bench.depth + 0.02);
    const label = say('bottle', DRINK_SAYS, REST.gx + 0.27, REST.gy + 0.98, 84);
    scene.interact.add({
      name: 'Something strong', kind: 'object', shapes: [bottle, bench], outline: [bottle], reach: 0.8, spot: () => ({ x: 1.3, y: 7.9 }), quiet: () => this.aside.speaks('bottle'),
      prompt: () => 'E · Sniff the bottle', verb: () => 'Sniff', use: () => { this.sniff = 2.4; mineSound()?.bottle(false); label(); },
    });
    yield;

    // Tools on the back wall; planks, cable and a bucket about the floor.
    decal(scene, 'mineTools', 'ne', 1.25, 84, paintTools); scene.onWall('mineTools', 'ne', 11.0, 152);
    for (const [k, [gx, gy]] of CLUTTER.entries()) { const s = paintClutter(k), p = iso(gx, gy); put(scene, 'mineClutter' + k, s); lit(scene.add.image(p.x, p.y, 'mineClutter' + k).setDepth(-8550)); }
    this.puffs = new Puffs(scene);
    for (let k = 0; k < 6; k++) this.spat.push({ img: lit(scene.add.image(0, 0, 'mineCap' + (k % 2)).setVisible(false)), to: iso(HEAP.gx - 0.5 + k * 0.24, HEAP.gy + 0.35 + (k % 3) * 0.16), at: COUGH.hold + k * 0.09 });
    this.stolen = lit(scene.add.image(0, 0, 'mineCap1').setVisible(false));
  }

  /** Start one of the things the room does by itself. False if it can't just now. */
  act(what: string) {
    if (what === 'fizz') {
      if (this.sniff || this.fizz) return false;
      this.fizz = 2.3;
      for (let i = 0; i < 5; i++) {
        this.puffs.add(this.fume.x, this.fume.y - 24, this.fume.depth + 0.001,
          { wait: i * 0.21, rise: 27 + i * 4, drift: 5 - i * 3, tint: 0xc6ff73, size: 0.32, life: 1.4 });
      }
    } else if (what === 'peek') {
      if (this.paid >= 0 || this.heistT >= 0 || this.scene.interact.approaching(this.mole)) return false;
      this.peek = 2.6;
    } else if (what === 'hop') {
      if (this.dark || this.flare) return false;
      this.hop = 1.4;
    } else if (what === 'weigh') {
      if (Math.hypot(this.scene.here.x - 3.7, this.scene.here.y - 8.05) < 1.4) return false;
      this.push += 11; // A brief reading on an empty scale.
    } else if (what === 'pulse') {
      if (this.look) return false;
      this.pulse = 2.8;
    } else if (what === 'cough') this.coughT = 0;
    else if (what === 'steam') {
      this.desk.twitch();
      const c = this.desk.chimney;
      // A short whistle of vapour, then the weaker after-breath.
      for (let k = 0; k < 8; k++) {
        const tail = k >= 5;
        this.puffs.add(c.x, c.y, c.depth, { wait: 0.16 + k * 0.125 + (tail ? 0.23 : 0),
          rise: (tail ? 46 : 80) + k * 2, size: tail ? 0.68 : 0.96, life: 2.25, drift: 21 + Math.sin(k * 2) * 13 });
      }
    }
    else if (what === 'dim') { if (this.flare || this.dark) return false; this.dark = 1.1; }
    else if (what === 'doze') { if (this.sort >= 0) return false; this.dozeT = 0; }
    else if (what === 'lamp') { this.swingT = 0; this.swung = Math.floor(Math.random() * this.hung.length); }
    else if (what === 'heist') {
      const h = HILLS[this.hill], me = this.scene.here;
      if (this.paid >= 0 || Math.hypot(me.x - h.x, me.y - h.y) < 2 || this.scene.interact.approaching(this.mole)) return false;
      this.heistT = 0; this.lootFrom = { x: 8.35, y: 4.75 };
    } else return false;
    const sound = mineSound();
    if (what === 'lamp') sound?.lamp(LAMPS[this.swung][0], LAMPS[this.swung][1]);
    if (what === 'steam') sound?.steam();
    if (what === 'fizz') sound?.bottle(true);
    if (what === 'weigh') sound?.scale();
    if (what === 'peek') sound?.dig(HILLS[this.hill].x, HILLS[this.hill].y);
    this.last = what; return true;
  }
  private get idle() { return Math.max(this.coughT, this.dozeT, this.heistT, this.swingT) < 0; }

  /** One small thing at a time, well apart, never the same twice running. */
  private idling(dt: number) {
    if (this.idle && this.fall < 0 && (this.wait -= dt) <= 0) {
      if (!this.bag.length) this.bag = Phaser.Utils.Array.Shuffle([...IDLE]);
      if (this.bag[0] === this.last) this.bag.push(this.bag.shift()!);
      this.wait = this.act(this.bag.shift()!) ? 4.5 + Math.random() * 4 : 1;
    }
    this.puffs.update(dt); this.coughing(dt); this.dozing(dt); this.stealing(dt); this.swinging(dt);
    // The scale: a heap of caps, and him if he's on it.
    const me = this.scene.here, on = Math.abs(me.x - 3.7) < 0.6 && Math.abs(me.y - 8.05) < 0.55;
    this.push += ((on ? 1.75 : 0.35) - this.lean) * 90 * dt - this.push * 5 * dt; this.lean += this.push * dt; this.needle.setRotation(-2.3 + this.lean * 2);
    this.fizz = Math.max(0, this.fizz - dt);
    this.sniff = Math.max(0, this.sniff - dt);
    const froth = Math.sin(Math.PI * this.fizz / 2.3) * (0.64 + 0.2 * Math.sin(this.fizz * 12));
    const k = Math.max(froth, Math.min(1, this.sniff));
    this.fume.setAlpha(0.12 + 0.55 * k).setScale(0.1 + 0.22 * k, 0.12 + 0.34 * k);
  }
  /** The borer holds its breath, shakes, and coughs up a few caps. */
  private coughing(dt: number) {
    if (this.coughT < 0) return;
    const before = this.coughT, t = this.coughT += dt, over = t > COUGH.end, shake = over ? 0 : t < COUGH.hold ? t / COUGH.hold * 1.6 : Math.max(0, 1 - (t - COUGH.hold) / 0.5) * 4, from = iso(BORER.gx, BORER.body + BORER.bit - 0.45);
    if (crossed(before, t, COUGH.hold)) mineSound()?.cough();
    for (const r of this.rig) r.img.setX(r.x + Math.sin(t * 70) * shake);
    if (t >= COUGH.hold && t - dt < COUGH.hold) for (let k = 0; k < 8; k++) this.puffs.add(from.x + (Math.random() - 0.5) * 50, from.y - 14 - Math.random() * 40, 12.2, { rise: 34, size: 1.5, life: 1.9, tint: 0xc8ac86, drift: (Math.random() - 0.5) * 60 });
    for (const [n, c] of this.spat.entries()) {
      if (crossed(before, t, c.at + 0.6)) mineSound()?.cap(HEAP.gx, HEAP.gy, 0.013);
      const q = (t - c.at) / 0.6, k = Math.min(1, q), y0 = from.y - 48;
      const bounce = Math.max(0, Math.min(1, (q - 1) * 2.5));
      const hop = Math.abs(Math.sin(bounce * Math.PI * 2)) * (1 - bounce) * 10;
      c.img.setVisible(q > 0 && !over).setDepth(12.1).setAlpha(Math.min(1, (COUGH.end - t) / 0.3)).setRotation(k * (3 + n) + bounce * 1.3).setPosition(from.x + (c.to.x - from.x) * k, y0 + (c.to.y - y0) * k * k - Math.sin(k * Math.PI) * 30 - hop);
    }
    if (over) this.coughT = -1;
  }
  /** The sorter wakes, finds one cap, approves it, and goes back to sleep. */
  private dozing(dt: number) {
    if (this.dozeT < 0) return;
    const img = this.riders[0].img;
    if (this.sort >= 0) { this.dozeT = -1; return; } // (he has turned the crank: that comes first)
    const before = this.dozeT, t = this.dozeT += dt, k = (t - 0.35) / 1.4, { belt } = SORTER;
    if (crossed(before, t, 2.35)) mineSound()?.accept();
    if (t > DOZE) { this.dozeT = -1; this.belt.setTexture('mineBelt0'); img.setVisible(false); this.lamps[0].setAlpha(0); return; }
    if (t < 2) this.belt.setTexture('mineBelt' + Math.floor(t * 12) % 4);
    if (k > 0 && k < 1) { const u = belt.from - 0.06 - k * (belt.from - belt.to - 0.08), p = this.onSorter(u, 0.42, beltZ(u) + 5); img.setPosition(p.x, p.y).setVisible(true).setRotation(0); }
    else if (t > 2 && t < 2.35) { const q = (t - 2) / 0.35, p = this.onSorter(0.32, 0.88 + q * 0.26, 34 - q * q * 4 + Math.sin(q * Math.PI) * 9); img.setPosition(p.x, p.y).setVisible(true).setRotation(q * 3); }
    else img.setVisible(false);
    this.lamps[0].setAlpha(t > 2 ? 0.95 * Math.min(1, (t - 2) * 12, (DOZE - t) / 0.4) : 0);
  }
  /** A cap leaves the heap by itself, rolls to the mole's hill, and is taken in. */
  private stealing(dt: number) {
    if (this.heistT < 0) return;
    const before = this.heistT, t = this.heistT += dt, h = HILLS[this.hill], p = iso(h.x, h.y), ease = (k: number) => { const q = Phaser.Math.Clamp(k, 0, 1); return q * q * (3 - 2 * q); }, all = MOLE.h - 4, hat = MOLE.helmet;
    if (t > HEIST.end || this.paid >= 0) { this.heistT = -1; this.stolen.setVisible(false).setScale(1).setRotation(0); this.mole.setFlipX(false); this.restless = 14 + Math.random() * 10; return; }
    this.rise(t < HEIST.look ? hat + (all - hat) * ease(t / 0.4) : t < HEIST.gone ? all * (1 - ease((t - HEIST.look) / 0.35)) : hat * ease((t - HEIST.gone) / 0.4));
    this.mole.setFlipX(t < HEIST.look && Math.floor(t * 1.6) % 2 === 1); // (left, right, nobody)
    const progress = Phaser.Math.Clamp((t - HEIST.roll) / (HEIST.there - HEIST.roll), 0, 1);
    const k = progress * (1.45 - 0.45 * progress), gx = this.lootFrom.x + (h.x - this.lootFrom.x) * k, gy = this.lootFrom.y + (h.y - this.lootFrom.y) * k, q = iso(gx, gy), up = ease((t - HEIST.there) / 0.25);
    // Follow the cap across the floor, then the mole back underground.
    const roll = (s: number) => Math.max(0, (s - HEIST.roll) / (HEIST.there - HEIST.roll));
    if (crossed(before, t, HEIST.there)) mineSound()?.cap(h.x, h.y);
    else if (progress < 1 && Math.floor(roll(before) * 9) < Math.floor(progress * 9)) mineSound()?.cap(gx, gy, 0.009);
    if (crossed(before, t, HEIST.look)) mineSound()?.dig(h.x, h.y);
    this.stolen.setScale(1, 1 - 0.35 * Math.sin(k * 17) ** 2 * (1 - up)).setVisible(t > HEIST.roll && t < HEIST.look + 0.12).setPosition(q.x + 13 * up, q.y - 5 - Math.abs(Math.sin(k * 26)) * 3 * (1 - k) - 11 * up).setRotation(k * 34).setDepth(k < 1 ? gx + gy : h.x + h.y + 0.005);
    if (t >= HEIST.look && t - dt < HEIST.look) for (let n = 0; n < 4; n++) this.puffs.add(p.x + (n - 1.5) * 12, p.y - 4, h.x + h.y + 0.02, { rise: 14, size: 0.35, life: 0.8, tint: 0xa88c68 });
  }
  /** Something heavy moves upstairs: a lamp swings, flickers, and dust comes down. */
  private swinging(dt: number) {
    if (this.swingT < 0) return;
    const t = this.swingT += dt, l = this.hung[this.swung], over = t > SWING, d = over ? 0 : Math.sin(t * 3.4) * 20 * (1 - t / SWING) ** 1.6 * Math.min(1, t * 4);
    l.shade.setX(l.x + d).setRotation(-d / 170); l.cord.setX(l.x + d * 0.93).setRotation(-d * 0.93 / 170); l.lamp.halo?.setX(l.x + d); l.lamp.pool.setX(l.x + d * 1.6); l.lamp.light.x = l.x + d * 1.6;
    if (t < 0.9 && Math.sin(t * 40) > 0.3) l.lamp.dip = 0.03;
    if (t < 1.6 && (t <= dt || Math.floor(t * 9) !== Math.floor((t - dt) * 9))) {
      this.puffs.add(l.x + d + (Math.random() - 0.5) * 54, l.shade.y - 58, 4890,
        { rise: -132 - Math.random() * 54, drift: -d, size: 0.18 + Math.random() * 0.2, life: 1.9, tint: 0xffd998 });
    }
    if (over) this.swingT = -1;
  }

  private verdict = () => {};
  /** A point on the sorter, on the screen: `u`, `v` tiles from its back corner, `z` px up. */
  private onSorter(u: number, v: number, z: number) { const p = iso(SORT.gx + u, SORT.gy + v); return { x: p.x, y: p.y - z }; }
  private seatBear() { const p = this.onSorter(1.1, 1.13, 9); this.bear.setPosition(p.x, p.y).setVisible(true).setScale(1).setRotation(0).setAlpha(1); }

  /** One round: the caps ride up and are caps, the bear rides up and is not. */
  private sorting(dt: number) {
    if (this.sort < 0) return;
    const before = this.sort, t = this.sort += dt, { belt } = SORTER;
    if (crossed(before, t, RIDE.verdict)) mineSound()?.reject();
    if (crossed(before, t, RIDE.out)) mineSound()?.bear();
    if (t > RIDE.end) { this.sort = -1; for (const r of this.riders) r.img.setVisible(false); for (const l of this.lamps) l.setAlpha(0); this.seatBear(); return; }
    if (t < RIDE.verdict) { this.belt.setTexture('mineBelt' + Math.floor(t * 17) % 4); this.crank.setTexture('mineCrank' + Math.floor(t * 11) % 8); }
    let yes = 0;
    for (const r of this.riders) {
      if (crossed(before, t, r.at + 1.35 * 1.5)) mineSound()?.cap(3.2, 4.4, 0.012);
      const k = (t - r.at) / 1.35, img = r.img;
      if (k < 0 || k > 1.5) { img.setVisible(false); continue; }
      if (k < 1) { const u = belt.from - 0.06 - k * (belt.from - belt.to - 0.08), p = this.onSorter(u, r.row, beltZ(u) + 5); img.setPosition(p.x, p.y).setVisible(true).setRotation(0); }
      else if (k < 1.2) img.setVisible(false);
      else { const q = (k - 1.2) / 0.3, p = this.onSorter(0.32, 0.88 + q * 0.26, 34 - q * q * 4 + Math.sin(q * Math.PI) * 9); img.setPosition(p.x, p.y).setVisible(true).setRotation(q * 3); yes = 1; }
    }
    this.lamps[0].setAlpha(yes * 0.9);
    const no = t > RIDE.verdict - 0.35 && t < RIDE.out + 0.5; this.lamps[1].setAlpha(no && Math.floor(t * 9) % 2 ? 1 : 0);
    // The bear: out of his bin, up the belt with the rest, and back where he was.
    const b = this.bear, bin = this.onSorter(1.1, 1.13, 9), foot = this.onSorter(belt.from - 0.2, 0.42, beltZ(belt.from - 0.2));
    if (t < RIDE.hop) b.setPosition(bin.x, bin.y - Math.sin(t / RIDE.hop * Math.PI) * 4);
    else if (t < RIDE.on) { const k = (t - RIDE.hop) / (RIDE.on - RIDE.hop); b.setPosition(bin.x + (foot.x - bin.x) * k, bin.y + (foot.y - bin.y) * k - Math.sin(k * Math.PI) * 62).setRotation(Math.sin(k * Math.PI) * 0.25); }
    else if (t < RIDE.inside) { const k = (t - RIDE.on) / (RIDE.inside - RIDE.on), u = belt.from - 0.2 - k * (belt.from - belt.to - 0.26), p = this.onSorter(u, 0.42, beltZ(u)), thin = k > 0.86 ? 1 - (k - 0.86) / 0.14 : 1; b.setPosition(p.x, p.y + Math.sin(t * 22) * 0.7).setRotation(-0.05).setScale(0.35 + 0.65 * thin, 0.5 + 0.5 * thin).setAlpha(Math.min(1, thin * 2)); }
    else if (t < RIDE.verdict) b.setVisible(false);
    else if (t < RIDE.out) { const k = (t - RIDE.verdict) / (RIDE.out - RIDE.verdict), p = this.onSorter(1.1, 0.88 + 0.25 * k, 50 - 41 * k * k); b.setVisible(true).setAlpha(1).setPosition(p.x, p.y).setRotation(0).setScale(0.6 + 0.4 * k); if (t + dt >= RIDE.out) this.verdict(); }
    else { const k = (t - RIDE.out) / (RIDE.end - RIDE.out), s = Math.sin(k * 14) * 0.13 * (1 - k); this.seatBear(); b.setScale(1 + s, 1 - s); }
  }

  private glowing(dt: number, time: number) {
    this.flare = Math.max(0, this.flare - dt); this.dark = Math.max(0, this.dark - dt);
    const on = this.dark ? 0 : 1, k = 0.5 + 0.07 * Math.sin(time / 800) + 0.5 * Math.min(1, this.flare), key = 'mineBird' + on;
    if (this.bird.texture.key !== key) this.bird.setTexture(key);
    this.afterglow = Phaser.Math.Clamp(this.afterglow + dt * (on ? 3.5 : -6), 0, 1);
    this.hop = this.dark || this.flare ? 0 : Math.max(0, this.hop - dt);
    const step = this.hop / 1.4, arc = Math.abs(Math.sin(step * Math.PI * 2));
    const perch = iso(CANARY.gx, CANARY.gy);
    const x = perch.x + 9 * Math.sin(Math.PI * step) ** 2, y = perch.y - CANARY.up - 8 * arc;
    this.bird.setPosition(x, y + 10); this.birdGlow.setPosition(x, y - 2);
    this.birdGlow.setAlpha(this.afterglow * k).setScale(0.45 + this.afterglow * (0.25 + k * 0.35)); this.bird.setFlipX(Math.sin(time / 2300) > 0.4).setScale(1, 1 + 0.02 * Math.sin(time / 260));
  }

  /** Whatever isn't tied down goes up, turns over, and remembers itself. */
  private floating(dt: number) {
    if (this.fall < 0) return;
    if (crossed(this.fall, this.fall + dt, FALL.drop + 0.1)) mineSound()?.land();
    this.fall += dt; const over = this.fall > FALL.end;
    for (const l of this.loose) {
      const t = this.fall - l.lag, rise = Phaser.Math.Clamp(t / FALL.up, 0, 1), k = 1 - (1 - rise) ** 3, d = Phaser.Math.Clamp((t - FALL.drop + 0.3) / 0.4, 0, 1);
      const up = over ? 0 : (k * l.up + Math.sin(t * 2.2 + l.up) * 4 * k) * (1 - d * d); // (dropped, not lowered)
      l.img.setPosition(l.x, l.y - up).setRotation(over ? 0 : Math.sin(Math.min(1, Math.max(0, t) / FALL.drop) * Math.PI) * l.turn * (1 - d));
    }
    this.caseGlow.setAlpha(over ? 0.1 : 0.45 + 0.15 * Math.sin(this.fall * 9));
    if (over) this.fall = -1;
  }

  /** The mole's hat sits on hill `n`. */
  private settle(n: number) {
    this.hill = n; const h = HILLS[n], p = iso(h.x, h.y), d = h.x + h.y;
    this.mole.setPosition(p.x, p.y).setDepth(d); this.lip.setPosition(p.x, p.y).setDepth(d + 0.01); this.fee.setDepth(d + 0.005);
  }
  /** Show `px` of the mole above ground. */
  private rise(px: number) { const p = iso(HILLS[this.hill].x, HILLS[this.hill].y); this.mole.setVisible(px > 1).setCrop(0, 0, MOLE.w, px).setY(p.y + 3 - px); }
  private digging(dt: number, time: number) {
    const all = MOLE.h - 4, ease = (k: number) => { const q = Phaser.Math.Clamp(k, 0, 1); return q * q * (3 - 2 * q); }, hat = MOLE.helmet;
    if (this.peek > 0) {
      // Show the lenses, check both ways and quietly sink back.
      this.peek = this.paid >= 0 || this.heistT >= 0 || this.scene.interact.approaching(this.mole) ? 0 : Math.max(0, this.peek - dt);
      this.mole.setFlipX(this.peek > 0.5 && this.peek < 1.55);
      if (this.peek > 0) {
        this.rise(hat + 21 * ease(Math.min(this.peek, 2.6 - this.peek) / 0.56));
        return;
      }
    }
    if (this.heistT >= 0 && this.paid < 0) return; // (busy with something else: `stealing`)
    if (this.paid < 0) {
      this.rise(hat + 1.5 * Math.sin(time / 600));
      // Now and then it moves by itself, if nobody is near or on his way over.
      const me = this.scene.here, h = HILLS[this.hill], far = Math.hypot(me.x - h.x, me.y - h.y) > 3;
      if (!far || this.scene.interact.approaching(this.mole)) this.restless = Math.max(this.restless, 4); else if ((this.restless -= dt) <= 0) { this.restless = 14 + Math.random() * 10; this.paid = 2.6; this.stood = hat; mineSound()?.dig(h.x, h.y); }
      return;
    }
    const before = this.paid, t = this.paid += dt, hill = HILLS[this.hill], p = iso(hill.x, hill.y);
    if (crossed(before, t, 1.05)) mineSound()?.cap(hill.x, hill.y);
    if (crossed(before, t, 2.6)) mineSound()?.dig(hill.x, hill.y);
    if (t < 2.6) { // up, and the cap changes hands
      this.stood = all; this.rise(hat + (all - hat) * ease(t / 0.45)); const k = Phaser.Math.Clamp((t - 0.55) / 0.5, 0, 1), f = iso(this.from.x, this.from.y);
      this.fee.setVisible(t > 0.55 && t < 2.6).setPosition(f.x + (p.x + 13 - f.x) * k, f.y - 34 + (p.y - 16 - f.y + 34) * k - Math.sin(k * Math.PI) * 34).setRotation(k * 5);
    } else if (t < 3.1) { this.fee.setVisible(false); this.rise(this.stood * (1 - ease((t - 2.6) / 0.4))); }
    else if (t < 3.9) this.rise(0);
    else if (t < 4.4) { if (t - dt < 3.9) this.settle((this.hill + 1) % HILLS.length); this.rise(hat * ease((t - 3.9) / 0.4)); }
    else { this.paid = -1; this.restless = 14 + Math.random() * 10; }
  }

  rad(p: { x: number; y: number }) {
    // Higher by the veins and the borer.
    const d = Math.min(Math.hypot(p.x - BORER.gx, p.y - 1.2), Math.hypot(p.x - 1, p.y - 5));
    return 0.21 + 0.9 / (d * d + 2) + Math.random() * 0.04;
  }

  update(dt: number, time: number) {
    this.desk.update(dt); this.rocks?.update(dt);
    this.aside.update(dt); this.sorting(dt); this.glowing(dt, time); this.floating(dt); this.digging(dt, time); this.idling(dt);
    this.look = Math.max(0, this.look - dt);
    this.pulse = this.look ? 0 : Math.max(0, this.pulse - dt);
    const flash = Math.sin(Math.PI * this.pulse / 2.8) ** 2 * (0.7 + 0.3 * Math.cos(this.pulse * 7));
    const light = Math.max(flash, Math.min(1, this.look));
    this.beam.setAlpha(0.3 + 0.05 * Math.sin(time / 700) + 0.35 * light).setScale(0.3 + 0.2 * light);
    const power = this.coughT >= 0 ? (this.coughT < COUGH.hold ? 0.15 : 1.4) : this.desk.busy ? 1.5 : 1;
    mineSound()?.drive(power, this.sort >= 0 ? this.sort < RIDE.verdict : this.dozeT >= 0 && this.dozeT < 2,
      this.fall >= 0 && this.fall < FALL.drop);
    this.turn += dt * (this.coughT >= 0 ? (this.coughT < COUGH.hold ? 0.05 : 1.6) : this.desk.busy ? 2.6 : 0.55); // (harder for a moment, for whoever has just taken the shift)
    if ((this.redraw -= dt) <= 0) { this.redraw = 1 / 30; this.drawBit(); }
    const pulse = 0.55 + 0.25 * Math.sin(time / 900) + 0.08 * Math.sin(time / 210);
    for (const v of this.veins) v.setAlpha(pulse);
    for (const g of this.glints) {
      g.next -= dt;
      if (g.next <= 0 && g.t <= 0) { g.t = 0.5; g.next = 2 + Math.random() * 6; }
      if (g.t > 0) { g.t -= dt; const k = Math.sin((1 - g.t / 0.5) * Math.PI); g.img.setAlpha(0.9 * k).setScale(0.03 + 0.05 * k, 0.02 + 0.03 * k); } else g.img.setAlpha(0);
    }
  }

  private drawBit() {
    const { ctx, c } = this.bitCv;
    ctx.clearRect(0, 0, c.width, c.height);
    paintBit(ctx, this.bitCv.P, this.turn);
    const t = this.bit.getContext(); t.clearRect(0, 0, c.width, c.height); t.drawImage(c, 0, 0); this.bit.refresh();
  }
}

// ---------- floor ----------

function paintFloor(rand: () => number) {
  const { c, ctx } = canvas((W + H) * HW, (W + H) * HH);
  ctx.setTransform(HW / U, HH / U, -HW / U, HH / U, H * HW, 0);
  ctx.beginPath(); OUTLINE.forEach(([x, y]) => ctx.lineTo(x * U, y * U)); ctx.closePath(); ctx.clip();
  // Packed earth, darker and lighter patches, grey stone showing through.
  ctx.fillStyle = '#4a3d31'; ctx.fillRect(0, 0, W * U, H * U);
  for (let n = 0; n < 140; n++) {
    const x = rand() * W * U, y = rand() * H * U, r = 40 + rand() * 160;
    const col = [[60, 48, 38], [88, 72, 56], [70, 68, 62], [52, 44, 36]][Math.floor(rand() * 4)];
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${col.join(',')},${0.35 + rand() * 0.3})`); g.addColorStop(1, `rgba(${col.join(',')},0)`);
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let n = 0; n < 34; n++) slab(ctx, rand() * W * U, rand() * H * U, 18 + rand() * 40, rand);
  for (let n = 0; n < 2600; n++) { // gravel
    const x = rand() * W * U, y = rand() * H * U, r = 1.2 + rand() * 3.2;
    ctx.fillStyle = `rgba(${rand() < 0.5 ? '30,24,18' : '130,118,100'},${0.3 + rand() * 0.4})`;
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.8, rand() * 3, 0, Math.PI * 2); ctx.fill();
  }
  // Boot-worn tracks along the walkways and the rails.
  ctx.lineCap = 'round';
  for (const run of WALKS) { ctx.strokeStyle = 'rgba(30,22,16,0.28)'; ctx.lineWidth = 150; ctx.beginPath(); run.forEach(([x, y]) => ctx.lineTo(x * U, y * U)); ctx.stroke(); }
  // Darker along the foot of the walls.
  const shade = (x0: number, y0: number, x1: number, y1: number) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, 'rgba(10,8,6,0.55)'); g.addColorStop(1, 'rgba(10,8,6,0)'); return g; };
  ctx.fillStyle = shade(0, 0, 0, 120); ctx.fillRect(0, 0, W * U, 120);
  ctx.fillStyle = shade(0, 0, 120, 0); ctx.fillRect(0, 0, 120, H * U);
  rails(ctx, RAIL.gy, W, rand);
  // Plank walkways, laid across the way they go, some loose, one or two missing.
  for (const run of WALKS) for (let i = 0; i + 1 < run.length; i++) walkway(ctx, run[i], run[i + 1], rand);
  // Stones along the cut edges at the front.
  OUTLINE.forEach(([ax, ay], i) => {
    const [bx, by] = OUTLINE[(i + 1) % OUTLINE.length];
    if ((by - ay) - (bx - ax) <= 0.001 && !(ax === 0 && bx === 0)) { /* back edges */ }
    const nx = by - ay, ny = -(bx - ax);
    if (nx + ny <= 0.001) return;
    const len = Math.hypot(bx - ax, by - ay);
    for (let t = 0; t < len; t += 0.18) {
      const k = t / len, x = (ax + (bx - ax) * k) * U - (nx / len) * (10 + rand() * 18), y = (ay + (by - ay) * k) * U - (ny / len) * (10 + rand() * 18);
      slab(ctx, x, y, 8 + rand() * 14, rand, true);
    }
  });
  return c;
}

/** A rail track along gx at `gy`, `len` tiles of it: sleepers, then the two rails, a little rust. */
export function rails(ctx: CanvasRenderingContext2D, gy: number, len: number, rand: () => number) {
  const r0 = (gy - RAIL.gauge / 2) * U, r1 = (gy + RAIL.gauge / 2) * U;
  for (let x = 6; x < len * U; x += 44 + rand() * 6) {
    const j = (rand() - 0.5) * 6, wd = 18 + rand() * 4;
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x + 3, r0 - 22 + j + 3, wd, r1 - r0 + 44);
    ctx.fillStyle = rand() < 0.15 ? '#5a4632' : '#3e2e20'; ctx.fillRect(x, r0 - 22 + j, wd, r1 - r0 + 44);
    ctx.fillStyle = 'rgba(255,230,190,0.08)'; ctx.fillRect(x, r0 - 22 + j, 3, r1 - r0 + 44);
  }
  for (const y of [r0, r1]) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, y - 1, len * U, 9);
    ctx.fillStyle = '#4a4440'; ctx.fillRect(0, y - 4, len * U, 8);
    ctx.fillStyle = '#b8b0a0'; ctx.fillRect(0, y - 4, len * U, 2.5);
    for (let x = 0; x < len * U; x += 6) if (rand() < 0.25) { ctx.fillStyle = `rgba(140,66,24,${0.3 + rand() * 0.4})`; ctx.fillRect(x, y - 2, 5, 4); }
    for (let x = 0; x < len * U; x += 300) { ctx.fillStyle = '#2a2622'; ctx.fillRect(x, y - 5, 4, 10); }
  }
}

export function slab(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rand: () => number, dark = false) {
  const n = 6 + Math.floor(rand() * 3), pts: Pt[] = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, rr = r * (0.7 + rand() * 0.45); pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
  const v = dark ? 50 + rand() * 20 : 76 + rand() * 30;
  poly(ctx, pts.map(([px, py]) => [px + 3, py + 3] as Pt), 'rgba(0,0,0,0.35)');
  poly(ctx, pts, `rgb(${v},${v - 4},${v - 10})`);
  ctx.strokeStyle = 'rgba(255,240,220,0.12)'; ctx.lineWidth = 2; ctx.beginPath(); pts.slice(n / 2).forEach(([px, py]) => ctx.lineTo(px, py)); ctx.stroke();
}

function walkway(ctx: CanvasRenderingContext2D, a: [number, number], b: [number, number], rand: () => number) {
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) * U, ux = dx / Math.hypot(dx, dy), uy = dy / Math.hypot(dx, dy);
  ctx.save(); ctx.translate(a[0] * U, a[1] * U); ctx.transform(ux, uy, -uy, ux, 0, 0);
  const half = 44;
  for (let s = -half; s < len + half; s += 24 + rand() * 3) {
    if (rand() < 0.04) continue; // one gone
    const wd = 20 + rand() * 3, j = (rand() - 0.5) * 8, rot = (rand() - 0.5) * 0.06;
    ctx.save(); ctx.translate(s, j); ctx.rotate(rot);
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(3, -half + 3, wd, half * 2);
    const v = [[120, 88, 56], [104, 76, 48], [134, 100, 64], [96, 72, 48]][Math.floor(rand() * 4)];
    ctx.fillStyle = `rgb(${v.join(',')})`; ctx.fillRect(0, -half, wd, half * 2);
    for (let k = 0; k < 4; k++) { ctx.fillStyle = 'rgba(40,26,14,0.3)'; ctx.fillRect(1 + rand() * (wd - 2), -half, 1, half * 2); }
    ctx.fillStyle = 'rgba(255,230,190,0.1)'; ctx.fillRect(0, -half, 2, half * 2);
    ctx.fillStyle = 'rgba(30,20,12,0.5)'; ctx.fillRect(0, -half, wd, 3); ctx.fillRect(0, half - 3, wd, 3);
    ctx.fillStyle = '#2a2620'; for (const y of [-half + 8, half - 8]) { ctx.beginPath(); ctx.arc(wd / 2, y, 2, 0, Math.PI * 2); ctx.fill(); }
    // Mud worn into the middle.
    const dirt = ctx.createLinearGradient(0, -half, 0, half);
    dirt.addColorStop(0, '#24140650'); dirt.addColorStop(0.5 + (rand() - 0.5) * 0.12, '#efb9771c'); dirt.addColorStop(1, '#24140668');
    ctx.fillStyle = dirt; ctx.fillRect(0, -half, wd, half * 2);
    ctx.fillStyle = '#f4ca8899'; ctx.fillRect(1, -half + 7, 1, 19);
    ctx.fillStyle = '#25120766'; ctx.fillRect(wd - 1.5, -half, 1.5, half * 2);
    ctx.restore();
  }
  ctx.restore();
}

// ---------- walls ----------

export type Vein = Pt[];

export function paintRock(ctx: CanvasRenderingContext2D, w: number, h: number, rand: () => number, veins: Vein[]) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#1d1814'); g.addColorStop(0.5, '#2e2620'); g.addColorStop(1, '#3a3028');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  // Rough faces of rock, each lit from above.
  const tones = ['#3b332c', '#453b32', '#2f2823', '#4d433a', '#36302b', '#403a34'];
  for (let n = 0; n < (w * h) / 700; n++) {
    const x = rand() * w, y = rand() * h, r = 12 + rand() * 30, m = 5 + Math.floor(rand() * 3), pts: Pt[] = [];
    for (let i = 0; i < m; i++) { const a = (i / m) * Math.PI * 2 + rand() * 0.5, rr = r * (0.6 + rand() * 0.5); pts.push([x + Math.cos(a) * rr * 1.3, y + Math.sin(a) * rr * 0.8]); }
    poly(ctx, pts, tones[Math.floor(rand() * tones.length)]);
    ctx.strokeStyle = 'rgba(255,235,210,0.09)'; ctx.lineWidth = 1.5; ctx.beginPath();
    pts.filter(([, py]) => py < y).forEach(([px, py]) => ctx.lineTo(px, py)); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1.2; ctx.beginPath();
    pts.filter(([, py]) => py >= y).forEach(([px, py]) => ctx.lineTo(px, py)); ctx.stroke();
  }
  // Strata, sloping a little, and cracks.
  for (let n = 0; n < 6; n++) {
    const y = 40 + rand() * (h - 60), s = (rand() - 0.5) * 0.08;
    ctx.fillStyle = 'rgba(120,100,80,0.07)'; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y + s * w); ctx.lineTo(w, y + s * w + 10 + rand() * 12); ctx.lineTo(0, y + 12); ctx.fill();
  }
  for (let n = 0; n < w / 40; n++) {
    let x = rand() * w, y = rand() * h; ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1 + rand(); ctx.beginPath(); ctx.moveTo(x, y);
    for (let k = 0; k < 6; k++) { x += (rand() - 0.5) * 22; y += 6 + rand() * 12; ctx.lineTo(x, y); } ctx.stroke();
  }
  // Veins of something green, faint in the rock (their glow goes on top).
  for (let n = 0; n < w / 210; n++) {
    let x = rand() * w, y = 40 + rand() * (h - 90); const v: Pt[] = [[x, y]];
    for (let k = 0; k < 9; k++) { x += 8 + rand() * 18; y += (rand() - 0.5) * 22; v.push([x, y]); }
    veins.push(v);
    ctx.strokeStyle = '#3d5a2a'; ctx.lineWidth = 2.2; ctx.beginPath(); v.forEach(([px, py]) => ctx.lineTo(px, py)); ctx.stroke();
  }
  // Dust and earth gathered at the foot.
  const foot = ctx.createLinearGradient(0, h - 40, 0, h);
  foot.addColorStop(0, 'rgba(70,56,42,0)'); foot.addColorStop(1, 'rgba(70,56,42,0.8)');
  ctx.fillStyle = foot; ctx.fillRect(0, h - 40, w, 40);
}

export function glowVeins(ctx: CanvasRenderingContext2D, veins: Vein[]) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const v of veins) {
    ctx.shadowColor = '#7dff5a'; ctx.shadowBlur = 10;
    ctx.strokeStyle = 'rgba(110,230,80,0.55)'; ctx.lineWidth = 2.4; ctx.beginPath(); v.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.stroke();
    ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(200,255,170,0.7)'; ctx.lineWidth = 0.9; ctx.beginPath(); v.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.stroke();
  }
}

/** The broken rock round where the borer comes out, and bottle caps stuck in it. */
function crater(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, rand: () => number, caps: { x: number; y: number }[], later: ((ctx: CanvasRenderingContext2D) => void)[]) {
  const g = ctx.createRadialGradient(cx, cy, r * 0.6, cx, cy, r * 1.25);
  g.addColorStop(0, 'rgba(8,6,4,0.9)'); g.addColorStop(0.55, 'rgba(20,15,10,0.6)'); g.addColorStop(1, 'rgba(20,15,10,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r * 1.25, 0, Math.PI * 2); ctx.fill();
  for (let n = 0; n < 18; n++) { // cracks going out
    const a = rand() * Math.PI * 2; let x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y);
    for (let k = 0; k < 4; k++) { x += Math.cos(a) * (8 + rand() * 14) + (rand() - 0.5) * 8; y += Math.sin(a) * (8 + rand() * 14) + (rand() - 0.5) * 8; ctx.lineTo(x, y); } ctx.stroke();
  }
  for (let n = 0; n < 30; n++) { // loose rock round the rim
    const a = rand() * Math.PI * 2, d = r * (0.95 + rand() * 0.3), x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
    const v = 55 + rand() * 30; ctx.fillStyle = `rgb(${v},${v - 6},${v - 12})`; ctx.beginPath(); ctx.ellipse(x, y, 4 + rand() * 7, 3 + rand() * 5, rand() * 3, 0, Math.PI * 2); ctx.fill();
  }
  // The caps: in the rock round it, out to a fair way, gold and silver.
  for (let n = 0; n < 30; n++) {
    const a = Math.PI + rand() * Math.PI * 1.15 - 0.1, d = r * (1.05 + rand() * 1.1), x = cx + Math.cos(a) * d * 1.4, y = cy + Math.sin(a) * d * 0.85;
    if (y > ctx.canvas.height - 8 || y < 30) continue;
    const cr = 4.2 + rand() * 2, gold = rand() < 0.5, tilt = rand() * Math.PI, sq = 0.75 + rand() * 0.25;
    later.push((c) => bottleCap(c, x, y, cr, gold, tilt, sq));
    caps.push({ x: x - cr * 0.3, y: y - cr * 0.35 });
  }
  // A few big ones close by, half dug out: tilted out of the rock, the rock still over their lower half.
  for (const [ax, ay, cr, gold] of [[-1.55, -0.45, 12, true], [1.05, -1.05, 10, false], [-0.6, -1.25, 11, false], [1.7, -0.4, 12.5, true], [-1.95, 0.2, 10, false]] as const) {
    const x = cx + ax * r, y = cy + ay * r;
    const clods = Array.from({ length: 5 }, (_, k) => [52 + rand() * 26, x - cr + k * cr * 0.5, y + cr * 0.45 + rand() * 3, 4 + rand() * 4, 3 + rand() * 2.5, rand() * 3]);
    later.push((c) => {
      c.fillStyle = 'rgba(0,0,0,0.6)'; c.beginPath(); c.ellipse(x + 1, y + 2, cr * 1.25, cr * 0.95, 0, 0, Math.PI * 2); c.fill(); // the hole it sits in
      bottleCap(c, x, y, cr, gold, ax * 0.4, 0.62);
      for (const [v, ex, ey, rx, ry, rot] of clods) { // rock still over the bottom of it
        c.fillStyle = `rgb(${v * 0.8},${(v - 6) * 0.8},${(v - 12) * 0.8})`; c.beginPath(); c.ellipse(ex, ey, rx, ry, rot, 0, Math.PI * 2); c.fill();
      }
    });
    caps.push({ x: x - cr * 0.35, y: y - cr * 0.4 });
  }
}

/**
 * A bottle cap, crimped: the fluted skirt (dark at the folds, bright on them), the flat top
 * with its rim and a highlight. `tilt` turns it, `squash` < 1 shows it at an angle.
 */
export function bottleCap(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, gold: boolean, tilt: number, squash = 1) {
  const [hi, mid, lo, deep] = gold ? ['#ffe9a0', '#d9a83c', '#8f6418', '#3e2806'] : ['#f2f2ea', '#b6b7ae', '#6c6d66', '#2c2d28'];
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.scale(1, squash);
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.arc(0.8, 1.8, r, 0, Math.PI * 2); ctx.fill();
  // The skirt: a scalloped edge, 21 crimps, each a groove with the light on one side of it.
  const n = 21;
  ctx.fillStyle = lo; ctx.beginPath();
  for (let k = 0; k < n * 4; k++) { const t = (k / (n * 4)) * Math.PI * 2; ctx.lineTo(Math.cos(t) * r * (k % 4 === 0 ? 0.92 : 1), Math.sin(t) * r * (k % 4 === 0 ? 0.92 : 1)); }
  ctx.closePath(); ctx.fill();
  const sk = ctx.createLinearGradient(-r, -r, r, r); sk.addColorStop(0, hi); sk.addColorStop(0.5, mid); sk.addColorStop(1, deep);
  ctx.fillStyle = sk; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.arc(0, 0, r * 0.95, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
  ctx.lineWidth = Math.max(0.6, r * 0.09); ctx.lineCap = 'round';
  for (let k = 0; k < n; k++) {
    const t = (k / n) * Math.PI * 2, c = Math.cos(t), s2 = Math.sin(t);
    ctx.strokeStyle = deep; ctx.beginPath(); ctx.moveTo(c * r * 0.76, s2 * r * 0.76); ctx.lineTo(c * r * 0.95, s2 * r * 0.95); ctx.stroke();
  }
  // The top: flat and round, a pressed rim, the light across it.
  const g = ctx.createLinearGradient(-r * 0.7, -r * 0.7, r * 0.7, r * 0.7); g.addColorStop(0, hi); g.addColorStop(0.55, mid); g.addColorStop(1, lo);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = lo; ctx.lineWidth = Math.max(0.6, r * 0.07); ctx.beginPath(); ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc(0, 0, r * 0.6, Math.PI * 1.05, Math.PI * 1.6); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.ellipse(-r * 0.25, -r * 0.28, r * 0.24, r * 0.12, -0.7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

/** Brighten what's painted so far (rock, timber, steel): drawn onto itself, added. */
export function lift(ctx: CanvasRenderingContext2D) {
  const c = ctx.canvas, copy = fineCanvas(c.width, c.height);
  copy.ctx.drawImage(c, 0, 0);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = WALL_LIFT; ctx.drawImage(copy.c, 0, 0); ctx.restore();
}

/** The loose caps heaped under the bit, on the floor: a low mound of them, a few rolled off. */
export function paintHeap(rand: () => number) {
  const w = 240, h = 130, ox = w / 2, oy = h * 0.62, { c, ctx } = canvas(w, h), shine: { x: number; y: number }[] = [];
  const sh = ctx.createRadialGradient(ox, oy, 4, ox, oy, 90); sh.addColorStop(0, 'rgba(0,0,0,0.45)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save(); ctx.translate(ox, oy); ctx.scale(1, 0.55); ctx.translate(-ox, -oy); ctx.fillStyle = sh; ctx.fillRect(0, 0, w, h * 2); ctx.restore();
  // Back to front, so the nearer ones lie over the farther; higher in the middle.
  const pts: { x: number; y: number; z: number; r: number }[] = [];
  for (let n = 0; n < 70; n++) {
    const a = rand() * Math.PI * 2, d = Math.sqrt(rand()), x = Math.cos(a) * d * 46, y = Math.sin(a) * d * 21;
    pts.push({ x, y, z: (1 - d * d) * 24 + rand() * 3, r: 6.4 + rand() * 1.6 });
  }
  for (let n = 0; n < 9; n++) { const a = rand() * Math.PI * 2, d = 1.05 + rand() * 0.7; pts.push({ x: Math.cos(a) * d * 64, y: Math.sin(a) * d * 30, z: 0, r: 6.4 }); } // rolled away
  pts.sort((p, q) => p.y - q.y);
  for (const p of pts) {
    const x = ox + p.x, y = oy + p.y - p.z;
    bottleCap(ctx, x, y, p.r, rand() < 0.55, rand() * Math.PI, 0.55 + rand() * 0.3);
    if (rand() < 0.12) shine.push({ x: x - p.r * 0.3, y: y - p.r * 0.2 });
  }
  // A few clods of earth that came out with them.
  for (let n = 0; n < 9; n++) { const v = 60 + rand() * 25; ctx.fillStyle = `rgb(${v},${v - 10},${v - 20})`; ctx.beginPath(); ctx.ellipse(ox + (rand() - 0.5) * 120, oy + (rand() - 0.5) * 50, 3 + rand() * 4, 2 + rand() * 2, 0, 0, Math.PI * 2); ctx.fill(); }
  return { c, ox, oy, shine };
}

/** A work lamp's end: an enamel shade with the bulb under it, or a bare bulb in a wire cage. */
export const SHADE = { w: 48, h: 46, ox: 24, bulb: 30, top: 14 };
export function paintShade(cage = false) {
  const { c, ctx } = canvas(SHADE.w, SHADE.h), cx = SHADE.ox, by = SHADE.bulb;
  // The holder and its collar.
  ctx.fillStyle = '#1a1612'; ctx.fillRect(cx - 4, SHADE.top - 10, 8, 12);
  ctx.fillStyle = '#5a564e'; ctx.fillRect(cx - 4, SHADE.top - 10, 2, 12);
  if (!cage) {
    // Green enamel outside, chipped; white inside, lit by the bulb.
    ctx.fillStyle = '#26443a'; ctx.beginPath(); ctx.moveTo(cx - 6, SHADE.top); ctx.lineTo(cx + 6, SHADE.top); ctx.lineTo(cx + 21, by - 3); ctx.lineTo(cx - 21, by - 3); ctx.closePath(); ctx.fill();
    const g = ctx.createLinearGradient(cx - 20, 0, cx + 20, 0); g.addColorStop(0, 'rgba(255,255,255,0.16)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,0.3)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx - 6, SHADE.top); ctx.lineTo(cx + 6, SHADE.top); ctx.lineTo(cx + 21, by - 3); ctx.lineTo(cx - 21, by - 3); ctx.closePath(); ctx.fill();
    for (const [x, y] of [[cx - 12, by - 9], [cx + 8, by - 12], [cx + 15, by - 6]]) { ctx.fillStyle = '#d8d2c0'; ctx.fillRect(x, y, 2.5, 2); ctx.fillStyle = '#3a2a1a'; ctx.fillRect(x + 0.5, y + 0.5, 1.5, 1); }
    ctx.fillStyle = '#efe6cc'; ctx.beginPath(); ctx.ellipse(cx, by - 2, 21, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff6d8'; ctx.beginPath(); ctx.ellipse(cx, by - 2.5, 15, 2.8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1a2a24'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(cx, by - 2, 21, 4.5, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#fff2c8'; ctx.beginPath(); ctx.ellipse(cx, by + 1.5, 5, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    // A bare bulb, a wire cage round it, a little hood on top.
    ctx.fillStyle = '#3a3630'; ctx.beginPath(); ctx.ellipse(cx, SHADE.top + 2, 9, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff2c8'; ctx.beginPath(); ctx.ellipse(cx, by - 4, 7, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fffbea'; ctx.beginPath(); ctx.ellipse(cx - 2, by - 7, 2.5, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2a2620'; ctx.lineWidth = 1.6;
    for (const k of [-1, -0.4, 0.4, 1]) { ctx.beginPath(); ctx.moveTo(cx + k * 8, SHADE.top + 3); ctx.quadraticCurveTo(cx + k * 13, by - 4, cx + k * 3, by + 7); ctx.stroke(); }
    for (const [y, rx] of [[by - 10, 11], [by + 1, 9]]) { ctx.beginPath(); ctx.ellipse(cx, y, rx, 2.4, 0, 0, Math.PI * 2); ctx.stroke(); }
    ctx.fillStyle = '#2a2620'; ctx.beginPath(); ctx.arc(cx, by + 7, 2.2, 0, Math.PI * 2); ctx.fill();
  }
  return { c };
}

/** What stands in front of the back wall's rock: timber sets, a steel prop, plates, pipes, cables. */
function frontNE(ctx: CanvasRenderingContext2D, w: number, h: number, rand: () => number) {
  for (const u of [1.6, 4.4, 10.6, 12.4]) timberSet(ctx, u * FT, h, rand);
  steelProp(ctx, 16.2 * FT, h, rand);
  plate(ctx, 2.9 * FT, h - 150, 54, 64, rand, true);
  plate(ctx, (ELEV - 1.55) * FT, h - 268, 3.1 * FT, 268, rand, true);
  pipes(ctx, w, h, rand, [[0, 5.6], [9.2, 13.0], [15.9, NE_LEN]]);
  cables(ctx, [[0.2, 1.6], [1.6, 4.4], [10.6, 12.4]], h, rand);
}

/** A timber set: two heavy posts and a cap across them, iron straps, a bit of wear. */
export function timberSet(ctx: CanvasRenderingContext2D, x: number, h: number, rand: () => number, tall = 238) {
  const top = h - tall, span = 62;
  const wood = (x0: number, y0: number, w: number, hh: number, vertical: boolean) => {
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(x0 + 4, y0 + 3, w, hh);
    ctx.fillStyle = '#5e4128'; ctx.fillRect(x0, y0, w, hh);
    for (let k = 0; k < (vertical ? w : hh) / 2.5; k++) {
      ctx.fillStyle = rand() < 0.5 ? 'rgba(30,18,8,0.3)' : 'rgba(180,140,90,0.12)';
      if (vertical) ctx.fillRect(x0 + rand() * w, y0, 1, hh); else ctx.fillRect(x0, y0 + rand() * hh, w, 1);
    }
    ctx.fillStyle = 'rgba(255,220,170,0.12)'; if (vertical) ctx.fillRect(x0, y0, 3, hh); else ctx.fillRect(x0, y0, w, 3);
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; if (vertical) ctx.fillRect(x0 + w - 3, y0, 3, hh); else ctx.fillRect(x0, y0 + hh - 3, w, 3);
  };
  for (const s of [-1, 1]) wood(x + s * span - 9, top + 10, 18, h - top - 10, true);
  wood(x - span - 16, top, span * 2 + 32, 20, false);
  for (const s of [-1, 1]) { // straps where they meet, and one lower down
    for (const y of [top + 6, top + 120]) { ctx.fillStyle = '#2a2826'; ctx.fillRect(x + s * span - 11, y, 22, 6); ctx.fillStyle = '#6a6460'; ctx.fillRect(x + s * span - 11, y, 22, 1.5); ctx.fillStyle = '#1a1816'; ctx.beginPath(); ctx.arc(x + s * span, y + 3, 1.8, 0, Math.PI * 2); ctx.fill(); }
  }
  // Wedges packed in over the cap.
  for (let k = 0; k < 5; k++) { ctx.fillStyle = '#4a3420'; ctx.fillRect(x - span + k * 30 + rand() * 6, top - 6, 16, 6); }
}

/** A steel prop: an I-beam, riveted, rust at its foot. */
function steelProp(ctx: CanvasRenderingContext2D, x: number, h: number, rand: () => number) {
  const top = h - 250;
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(x - 8, top, 20, h - top);
  const steel = ctx.createLinearGradient(x - 10,0,x + 10,0);
  steel.addColorStop(0,'#97a398'); steel.addColorStop(0.35,'#262b27');
  steel.addColorStop(0.73,'#666d64'); steel.addColorStop(1,'#191e1a');
  ctx.fillStyle = steel; ctx.fillRect(x - 10, top, 20, h - top);
  ctx.fillStyle = '#6a706a'; ctx.fillRect(x - 10, top, 4, h - top); ctx.fillRect(x + 6, top, 4, h - top);
  ctx.fillStyle = '#3a3e3a'; ctx.fillRect(x - 2, top, 4, h - top);
  for (let y = top + 10; y < h; y += 22) { ctx.fillStyle = '#2a2c2a'; ctx.beginPath(); ctx.arc(x - 8, y, 1.6, 0, Math.PI * 2); ctx.arc(x + 8, y, 1.6, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#3a3e3a'; ctx.fillRect(x - 16, h - 8, 32, 8); ctx.fillRect(x - 16, top, 32, 6);
  for (let n = 0; n < 40; n++) { ctx.fillStyle = `rgba(140,66,24,${0.3 + rand() * 0.4})`; ctx.fillRect(x - 10 + rand() * 20, h - rand() ** 2 * 50, 2, 2); }
}

/** A riveted steel plate bolted to the rock; `stripe`: with the gold band every room has. */
function plate(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, hh: number, rand: () => number, stripe: boolean) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x + 4, y + 4, w, hh);
  ctx.fillStyle = '#2b5a52'; ctx.fillRect(x, y, w, hh);
  const g = ctx.createLinearGradient(x, y, x + w, y + hh); g.addColorStop(0, 'rgba(255,255,255,0.07)'); g.addColorStop(1, 'rgba(0,0,0,0.25)');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, hh);
  ctx.fillStyle = '#81aa918c'; ctx.fillRect(x,y,w,2); ctx.fillRect(x,y,2,hh);
  ctx.fillStyle = '#101d19b0'; ctx.fillRect(x+w-3,y,3,hh); ctx.fillRect(x,y+hh-4,w,4);
  if (stripe) { const sy = y + hh - 162 > y + 6 ? y + hh - 162 : y + hh * 0.42; ctx.fillStyle = C.gold; ctx.fillRect(x, sy, w, 14); ctx.fillStyle = 'rgba(255,240,200,0.35)'; ctx.fillRect(x, sy, w, 2); }
  for (let px = x + 6; px < x + w - 2; px += 14) for (const py of [y + 6, y + hh - 6]) { ctx.fillStyle = '#0f221e'; ctx.beginPath(); ctx.arc(px, py, 1.9, 0, Math.PI * 2); ctx.fill(); }
  for (let py = y + 20; py < y + hh - 10; py += 16) for (const px of [x + 6, x + w - 6]) { ctx.fillStyle = '#0f221e'; ctx.beginPath(); ctx.arc(px, py, 1.9, 0, Math.PI * 2); ctx.fill(); }
  for (let n = 0; n < w * hh / 120; n++) { ctx.fillStyle = `rgba(140,66,24,${0.2 + rand() * 0.4})`; ctx.fillRect(x + rand() * w, y + hh - rand() ** 2 * hh, 1 + rand() * 3, 1 + rand() * 3); }
}

/** A pipe run along the wall, on brackets, in pieces. */
export function pipes(ctx: CanvasRenderingContext2D, w: number, h: number, rand: () => number, runs: [number, number][]) {
  void w;
  const y = h - 206;
  for (const [a, b] of runs) {
    const x0 = a * FT, x1 = b * FT;
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(x0, y + 4, x1 - x0, 12);
    ctx.fillStyle = '#4a524c'; ctx.fillRect(x0, y, x1 - x0, 12);
    ctx.fillStyle = '#7a847c'; ctx.fillRect(x0, y + 2, x1 - x0, 2.5);
    ctx.fillStyle = '#2e3430'; ctx.fillRect(x0, y + 10, x1 - x0, 2);
    for (let x = x0 + 30; x < x1; x += 110) { ctx.fillStyle = '#2a2c2a'; ctx.fillRect(x, y - 3, 8, 18); ctx.fillStyle = `rgba(140,66,24,${0.3 + rand() * 0.3})`; ctx.fillRect(x, y + 10, 8, 4 + rand() * 10); }
  }
  // A thinner one below, with a valve wheel.
  const y2 = h - 186;
  ctx.fillStyle = '#5a4a30'; ctx.fillRect(runs[0][0] * FT, y2, (runs[0][1] - runs[0][0]) * FT, 6);
  const vx = (runs[0][0] + (runs[0][1] - runs[0][0]) * 0.6) * FT;
  ctx.strokeStyle = C.red; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(vx, y2 + 3, 8, 0, Math.PI * 2); ctx.stroke();
}

/** Cables slung between the timber sets. */
export function cables(ctx: CanvasRenderingContext2D, spans: [number, number][], h: number, rand: () => number) {
  for (const [a, b] of spans) for (const [y, sag, col] of [[h - 228, 14, '#141210'], [h - 222, 22, '#2a1c14']] as const) {
    ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(a * FT, y); ctx.quadraticCurveTo((a + b) / 2 * FT, y + sag + rand() * 6, b * FT, y); ctx.stroke();
  }
}

/** The top of a rock wall isn't straight. */
export function jaggedTop(ctx: CanvasRenderingContext2D, w: number, rand: () => number) {
  ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath(); ctx.moveTo(0, 0);
  let y = 6;
  for (let x = 0; x <= w; x += 10) { y = Math.max(0, Math.min(16, y + (rand() - 0.5) * 8)); ctx.lineTo(x, y); }
  ctx.lineTo(w, 0); ctx.closePath(); ctx.fill(); ctx.restore();
}

/** The timbered portal round the rail tunnel. */
function portal(ctx: CanvasRenderingContext2D, cx: number, h: number, rand: () => number) {
  const half = RAIL.tunnel.half * FT, top = h - RAIL.tunnel.h;
  const post = (x: number) => { ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x + 4, top, 20, RAIL.tunnel.h); ctx.fillStyle = '#5e4128'; ctx.fillRect(x, top, 20, RAIL.tunnel.h); ctx.fillStyle = 'rgba(255,220,170,0.12)'; ctx.fillRect(x, top, 3, RAIL.tunnel.h); };
  post(cx - half - 20); post(cx + half);
  ctx.fillStyle = '#4e3620'; ctx.fillRect(cx - half - 30, top - 22, half * 2 + 60, 24);
  ctx.fillStyle = 'rgba(255,220,170,0.12)'; ctx.fillRect(cx - half - 30, top - 22, half * 2 + 60, 3);
  for (const side of [-1,1]) {
    const x = cx + side * (half + 10);
    ctx.fillStyle = '#312111'; ctx.fillRect(x-11,top-17,22,33);
    ctx.fillStyle = '#50574c'; ctx.fillRect(x-10,top-16,20,29);
    ctx.fillStyle = '#91917b'; ctx.fillRect(x-10,top-16,20,2);
    for (const y of [top-10,top+6]) {
      ctx.fillStyle = '#151c17'; ctx.fillRect(x-3,y-2,6,6);
      ctx.fillStyle = '#b1a377'; ctx.fillRect(x-2,y-2,4,3);
    }
    ctx.fillStyle = '#33210eb0'; ctx.fillRect(x+5,top+16,5,h-top-16);
    ctx.fillStyle = '#cd905e66'; ctx.fillRect(x-9,top+16,2,h-top-16);
  }
  ctx.fillStyle = '#281a0b'; ctx.fillRect(cx-39, top-16,82,18);
  ctx.fillStyle = '#e8dcbc'; ctx.fillRect(cx - 40, top - 18, 80, 16);
  text(ctx, 'HAULAGE · No. 3 DRIFT', cx, top - 9.5, 7, C.teal);
  for (let n = 0; n < 20; n++) { ctx.fillStyle = `rgba(30,18,8,${0.3 + rand() * 0.3})`; ctx.fillRect(cx - half - 20 + rand() * (half * 2 + 40), top + rand() * 10, 2, 2); }
}

/** A lamp's cord, going up into the dark. */
export function cord() {
  const { c, ctx } = canvas(4, 170), g = ctx.createLinearGradient(0, 0, 0, 170);
  g.addColorStop(0, 'rgba(20,16,12,0)'); g.addColorStop(0.6, 'rgba(20,16,12,0.85)'); g.addColorStop(1, 'rgba(20,16,12,1)');
  ctx.fillStyle = g; ctx.fillRect(1, 0, 2, 170);
  return c;
}

// ---------- the deep borer ----------

// One canvas frame for its body and its bit, so they line up: (u, v, z) round its axis,
// u across it (tiles), v out of the wall along it (tiles), z up (px).
const BORER_BOX = (() => {
  const rb = BORER.r / FT, len = BORER.body + BORER.collar + BORER.bit, pad = 30;
  const w = (rb * 2 + len) * HW + pad * 2, h = (rb * 2 + len) * HH + BORER.zc + BORER.r + 70 + pad * 2;
  return { w, h, ox: (rb + len) * HW + pad, oy: BORER.zc + BORER.r + 70 + rb * HH + pad };
})();
function borerCanvas() {
  const { c, ctx } = fineCanvas(BORER_BOX.w, BORER_BOX.h);
  const P = (u: number, v: number, z = 0): Pt => [BORER_BOX.ox + (u - v) * HW, BORER_BOX.oy + (u + v) * HH - z];
  return { c, ctx, P };
}
/** A point on the round of it: `r` px from the axis at angle `a` (0 = toward +u, π/2 = up), `v` along. */
const ring = (P: (u: number, v: number, z?: number) => Pt, r: number, a: number, v: number): Pt => P((Math.cos(a) * r) / FT, v, Math.max(0, BORER.zc + Math.sin(a) * r));
/** Visible from the camera: the top and the +u side of the round. */
const seen = (a: number) => Math.cos(a - Math.PI * 0.3) > -0.25;

function disc(ctx: CanvasRenderingContext2D, P: (u: number, v: number, z?: number) => Pt, r: number, v: number, light: string, dark: string) {
  const pts: Pt[] = []; for (let i = 0; i < 40; i++) pts.push(ring(P, r, (i / 40) * Math.PI * 2, v));
  const a = ring(P, r, Math.PI * 0.62, v), b = ring(P, r, -Math.PI * 0.4, v);
  const g = ctx.createLinearGradient(a[0], a[1], b[0], b[1]); g.addColorStop(0, light); g.addColorStop(1, dark);
  ctx.fillStyle = g; ctx.beginPath(); pts.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.closePath(); ctx.fill();
}

function paintBorerBody(logo: CanvasImageSource | null, rand: () => number) {
  const s = borerCanvas(), { ctx, P } = s, R = BORER.r, L = BORER.body;
  // Its shadow on the floor.
  const sh = ctx.createRadialGradient(...P(0.4, L / 2 + 0.4), 10, ...P(0.4, L / 2 + 0.4), 170);
  sh.addColorStop(0, 'rgba(0,0,0,0.55)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = sh; ctx.fillRect(0, 0, s.c.width, s.c.height);
  // Rubble heaped where it comes out of the rock: the far side first, under the body.
  const rubble = (side: number) => { for (let n = 0; n < 17; n++) { const u = side * (R / FT) * (0.7 + rand() * 0.5), v = rand() * 0.6, z = rand() * 24; rock(ctx, P(u, v, z), 6 + rand() * 13, rand); } };
  rubble(-1);
  // The body: worn mustard paint, teal bands with rivets.
  const bands = [0.3, 1.15, 2.0];
  for (let v = 0; v <= L; v += 0.015) {
    const band = bands.some((b) => Math.abs(v - b) < 0.07);
    disc(ctx, P, band ? R + 3 : R, v, band ? '#3a7468' : '#d6a446', band ? '#10302a' : '#5a3c12');
  }
  for (const b of bands) for (let a = -1.4; a < 3.2; a += 0.22) if (seen(a)) {
    const [x, y] = ring(P, R + 3, a, b); ctx.fillStyle = '#0c201c'; ctx.beginPath(); ctx.arc(x + 0.6, y + 0.6, 2.4, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#8ab8ae'; ctx.beginPath(); ctx.arc(x, y, 1.6, 0, Math.PI * 2); ctx.fill();
  }
  // Its end cap and collar, where the bit turns.
  for (let v = L; v <= L + BORER.collar; v += 0.012) disc(ctx, P, R + 8, v, '#7a8078', '#262a28');
  for (let a = -1.4; a < 3.2; a += 0.3) if (seen(a)) { const [x, y] = ring(P, R + 8, a, L + BORER.collar); ctx.fillStyle = '#16100a'; ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill(); }
  disc(ctx, P, R - 6, L + BORER.collar + 0.001, '#4a4e4a', '#1e201e');
  // Rust, scrapes and dents on the paint.
  for (let n = 0; n < 900; n++) {
    const a = -1.3 + rand() * 4.4, v = 0.05 + rand() * (L - 0.1);
    if (!seen(a) || bands.some((b) => Math.abs(v - b) < 0.08)) continue;
    const [x, y] = ring(P, R, a, v);
    ctx.fillStyle = rand() < 0.7 ? `rgba(120,56,20,${0.2 + rand() * 0.45})` : `rgba(255,240,200,${0.08 + rand() * 0.1})`;
    ctx.fillRect(x, y, 1 + rand() * 4, 1 + rand() * 2.5);
  }
  for (let n = 0; n < 9; n++) { // runs of rust down its side
    const a = 0.1 + rand() * 1.2, v = 0.2 + rand() * (L - 0.4); let [x, y] = ring(P, R, a, v);
    ctx.strokeStyle = 'rgba(110,50,18,0.45)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); for (let k = 0; k < 6; k++) { y += 6; x += (rand() - 0.5) * 2; ctx.lineTo(x, y); } ctx.stroke();
  }
  // Our badge on its side, with its name plate under it.
  const a = 0.32, v1 = 1.95, [bx, by] = ring(P, R + 1, a, v1);
  ctx.save(); ctx.setTransform(SX, -SX * K, 0, 1, bx, by);
  ctx.fillStyle = '#1a3a34'; ctx.beginPath(); ctx.arc(30, 8, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(30, 8, 27, 0, Math.PI * 2); ctx.fill();
  if (logo) { ctx.save(); ctx.beginPath(); ctx.arc(30, 8, 25, 0, Math.PI * 2); ctx.clip(); ctx.drawImage(logo, 5, -17, 50, 50); ctx.restore(); }
  else { ctx.fillStyle = C.teal; ctx.beginPath(); ctx.arc(30, 8, 25, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#2a1e12'; ctx.fillRect(-6, 44, 72, 16); ctx.fillStyle = '#efe2c0'; ctx.fillRect(-4, 46, 68, 12);
  text(ctx, 'DEEP BORER · No. 1', 30, 52.5, 6.5, C.teal);
  ctx.restore();
  // The exhaust stack on top, sooty, and a hose going back into the rock.
  const [ex, ey] = ring(P, R, Math.PI / 2, 0.7);
  ctx.fillStyle = '#2a2826'; ctx.fillRect(ex - 7, ey - 56, 14, 58); ctx.fillStyle = '#5a5650'; ctx.fillRect(ex - 7, ey - 56, 4, 58);
  ctx.fillStyle = '#1a1816'; ctx.fillRect(ex - 10, ey - 60, 20, 7);
  const soot = ctx.createRadialGradient(ex, ey - 64, 0, ex, ey - 64, 22); soot.addColorStop(0, 'rgba(20,18,16,0.5)'); soot.addColorStop(1, 'rgba(20,18,16,0)'); ctx.fillStyle = soot; ctx.fillRect(ex - 22, ey - 86, 44, 44);
  const [hx, hy] = ring(P, R, Math.PI * 0.8, 1.4), [hx2, hy2] = P(-R / FT - 0.4, 0, 120);
  ctx.strokeStyle = '#141210'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo(hx - 30, hy - 50, hx2, hy2); ctx.stroke();
  ctx.strokeStyle = '#3a3632'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(hx, hy - 2); ctx.quadraticCurveTo(hx - 30, hy - 52, hx2, hy2 - 2); ctx.stroke();
  // And on the near side, over its foot.
  rubble(1);
  return s;
}

/** The bit: a long cone with two spiral flutes and teeth round its base, turned by `t`. */
function paintBit(ctx: CanvasRenderingContext2D, P: (u: number, v: number, z?: number) => Pt, t: number) {
  const v0 = BORER.body + BORER.collar, len = BORER.bit, R0 = BORER.r - 10;
  const rad = (v: number) => R0 * (1 - (v - v0) / len) ** 1.15;
  for (let v = v0; v <= v0 + len; v += 0.02) {
    // Banded where the flutes have worn it bright.
    const k = (v - v0) / len, bright = Math.sin((v - v0) * 9 + t * 2) > 0.6;
    disc(ctx, P, Math.max(1, rad(v)), v, bright ? '#c8ccc2' : '#9a9e96', k > 0.9 ? '#3a3e3a' : '#22261f');
  }
  // Flutes: two helices, drawn where they face the camera.
  for (const off of [0, Math.PI]) {
    let last: Pt | null = null, lastSeen = false;
    for (let v = v0; v <= v0 + len - 0.04; v += 0.01) {
      const a = off + t + (v - v0) * 5.5, r = rad(v), p = ring(P, r + 1, a, v), ok = seen(a);
      if (last && ok && lastSeen) {
        ctx.strokeStyle = '#0c0e0c'; ctx.lineWidth = Math.max(1.5, 11 * r / R0); ctx.beginPath(); ctx.moveTo(...last); ctx.lineTo(...p); ctx.stroke();
        const q = ring(P, r + 1, a - 0.16, v);
        ctx.strokeStyle = 'rgba(245,248,236,0.85)'; ctx.lineWidth = Math.max(1, 3 * r / R0); ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.lineTo(q[0] + (p[0] - last[0]), q[1] + (p[1] - last[1])); ctx.stroke();
      }
      last = p; lastSeen = ok;
    }
  }
  // Teeth round the base, turning with it.
  for (let i = 0; i < 12; i++) {
    const a = t + (i / 12) * Math.PI * 2;
    if (!seen(a)) continue;
    const p = ring(P, R0 + 6, a, v0 + 0.04), q = ring(P, R0 + 6, a, v0 + 0.16);
    ctx.fillStyle = '#d8d4c4'; ctx.beginPath(); ctx.moveTo(...p); ctx.lineTo(...q); ctx.lineTo(...ring(P, R0 - 4, a + 0.12, v0 + 0.1)); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#2a2622'; ctx.lineWidth = 1; ctx.stroke();
  }
  // The tip, polished by the rock.
  const tip = P(0, v0 + len, BORER.zc);
  ctx.fillStyle = 'rgba(255,255,240,0.6)'; ctx.beginPath(); ctx.arc(tip[0], tip[1], 2.2, 0, Math.PI * 2); ctx.fill();
}

function rock(ctx: CanvasRenderingContext2D, [x, y]: Pt, r: number, rand: () => number) {
  const n = 7, pts: Pt[] = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + rand() * 0.4, rr = r * (0.7 + rand() * 0.4); pts.push([x + Math.cos(a) * rr * 1.2, y + Math.sin(a) * rr * 0.8]); }
  poly(ctx, pts.map(([px, py]) => [px + 3, py + 4] as Pt), 'rgba(0,0,0,0.4)');
  const v = 50 + rand() * 34, g = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
  g.addColorStop(0, `rgb(${v + 30},${v + 24},${v + 16})`); g.addColorStop(1, `rgb(${v - 20},${v - 24},${v - 28})`);
  ctx.fillStyle = g; ctx.beginPath(); pts.forEach(([px, py]) => ctx.lineTo(px, py)); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1; ctx.stroke();
}

/** A heap of rock on a footprint fw × fh tiles, `tall` px at its highest. */
export function paintRocks(fw: number, fh: number, tall: number, rand: () => number) {
  const s = standing(fw, fh, tall, 14), { ctx, P } = s;
  const sh = ctx.createRadialGradient(...P(fw / 2, fh / 2), 4, ...P(fw / 2, fh / 2), (fw + fh) * 40);
  sh.addColorStop(0, 'rgba(0,0,0,0.5)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = sh; ctx.fillRect(0, 0, s.c.width, s.c.height);
  // Biggest at the back, built up, smaller ones spilling to the front.
  for (let n = 0; n < 26; n++) {
    const k = n / 26, u = fw * (0.15 + rand() * 0.7), v = fh * (0.1 + k * 0.8), z = (1 - k) * tall * (0.3 + rand() * 0.5);
    rock(ctx, P(u, v, z), (1 - k * 0.6) * Math.min(tall * 0.35, 30) + rand() * 8, rand);
  }
  return s;
}

// The borer's sign, on a stake.
const SIGN = { w: 92, h: 120, ox: 46, oy: 112 };
function paintSign() {
  const { c, ctx } = fineCanvas(SIGN.w, SIGN.h);
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(SIGN.ox + 6, SIGN.oy, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4a3420'; ctx.fillRect(SIGN.ox - 3, 40, 6, SIGN.oy - 40);
  ctx.save(); ctx.translate(SIGN.ox, 38); ctx.rotate(-0.04);
  ctx.fillStyle = '#2a1e12'; ctx.fillRect(-42, -30, 84, 44);
  ctx.fillStyle = '#d8ccaa'; ctx.fillRect(-40, -28, 80, 40);
  text(ctx, 'BORER No. 1', 0, -18, 10, C.teal);
  text(ctx, 'RUNNING SINCE 1957', 0, -6, 6.5, C.teal);
  text(ctx, 'PLEASE DO NOT FEED', 0, 4.5, 6.5, C.red);
  ctx.restore();
  return { c };
}
