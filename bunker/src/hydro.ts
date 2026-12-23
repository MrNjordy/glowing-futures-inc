import Phaser from 'phaser';
import { hydroSound } from './sound';
import { puddles } from './hydroAudio';
import { Aside } from './aside';
import { C, text } from './decor';
import { HH, HW, iso } from './iso';
import { type Pt, box, canvas, poly, put, rng, standing } from './draw';
import { FT, U, type Ctx, layFloor, longProp, raiseWall, sidePipe, downPipe, signPlate, splat, valve } from './works';
import type { BunkerScene } from './BunkerScene';
import { MixingTank } from './feeder';
import type { RoomContent } from './rooms';
import { BENCH_TOP, BED, CASE, FILM, FILM_DOWN, GREENS, MUSHROOMS, PROJECTOR, TURNS, type Reel, leaf, paintBale, paintBed, paintBriefcase, paintFilm, paintGarden, paintMushroom, paintPlantedBear, paintPotting, paintProjector, paintReel, paintSeedling, paintTruck, tomato } from './hydroThings';

// Hydroponics, the shelter's farm: humid and very much alive. Wet white tiles gone green at
// the joints, puddles, planting troughs with violet grow lamps on posts, pipes that drip,
// misted windows, mossy cream walls with the gold stripe.
//
// The landmark: one enormous tomato plant in the corner that has climbed the wall and the
// pipes, its tomatoes glowing. EMPLOYEE OF THE MONTH (PLANT DIVISION).
// By the way in from the Rail Tunnel stands the mixing tank (src/feeder.ts), for Hazard Pay.
//
// The rest is drawn in src/hydroThings.ts. At the far end, a film of a cornfield shown to a row
// of seedlings, with a straw bale to watch it from. Along the back wall, the potting bench with
// its briefcase, and the mushrooms. In the front corner, a tomato on its way out. One lettuce
// is a bear. The staff's way stays clear: (15.5, 2) to the east door (gy 1.5) and to the south
// door (gx 15.5); so do the arrival spots (world/core/spots.ts).

const W = 20, H = 9, WALL_H = 310, TILE = 118, STRIPE = 132;
/** The troughs: three rows, each in two, with a way through between. */
const ROWS = [2.75, 4.95, 7.15], RUNS = [4.1, 9.3], TROUGH = { w: 4.2, d: 0.85, h: 34, tall: 130 };
const LAMP_Z = 108;
/** The front row's west half made way for the film. */
const planted = (r: number, k: number) => !(r === 2 && k === 0);
const WINDOWS = [10.2, 13.6, 17.0], VALVES = [8.9, 12.95, 16.35];
const SCREEN = { gy: 8.6, up: 243 }; // the screen's left end along the left wall, and its top
const AWARD = { left: 6.15 * FT, up: 206, w: 214, h: 86 };
const SHOW = { gx: 5.2, gy: 6.7 }, BALE = { gx: 3.3, gy: 6.0, w: 0.5, half: 1.0 }, SEEDLINGS = { gx: 1.66, gy: 6.02, step: 0.4 };
const POTTING = { gx: 8.2, gy: 0.15, w: 2.0, h: 0.75 }, CASE_AT = { gx: 8.98, gy: 0.44 };
const SHROOMS = { gx: 12.3, gy: 0.2, w: 2.0, h: 0.75 }, TRUCK = { gx: 18.6, gy: 7.9, w: 1.0, h: 0.9 };
const BEAR = { r: 1, k: 1, u: 3.3, v: 0.58 }; // in this trough, this far along and across it
const GARDEN = 7; // seconds it stays out

const PLANT_SAYS = ['Employee of the month. Every month.', 'It doesn’t give speeches. It gives tomatoes.', 'It has been asked to stay off the ceiling.'];
const FIXED_SAYS = ['Percussive maintenance. Fully certified.', 'That’s it. Nobody breathe near it.', 'Fixed. The corn would like its money back.'];
const SHOWING_SAYS = ['Same sunset since 1957. Still the best one we have.', 'Please don’t tap it while it’s working.', 'The corn at the back can’t see.'];
const SHROOM_SAYS = ['They were facing the other way this morning.', 'They would like to know what you had for lunch.', 'Nobody has watered them. They have grown.'];
const BEAR_SAYS = ['Planted in spring. Nothing yet.', 'Water twice a week. Do not repot.', 'He says he’s a lettuce. We’re giving him time.'];
const GARDEN_SAYS = ['Contents may settle during the apocalypse.', 'Lawn included. Neighbours sold separately.', 'Best before: before.'];
type Tomato = { x: number; y: number; r: number };

type Image = Phaser.GameObjects.Image;
const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)];

export class Hydroponics implements RoomContent {
  private moments: ((dt: number) => void)[] = [];
  private lamps: { gx: number; gy: number; tube: Image; pool: Image }[] = [];
  private fruit: { img: Image; halo: Image; x: number; y: number; r: number }[] = [];
  private drips: { gx: number; gy: number; drop: Phaser.GameObjects.Image; ring: Phaser.GameObjects.Image; x: number; y: number; z: number; t: number }[] = [];
  private glows: Phaser.GameObjects.Image[] = [];
  private mist: { img: Phaser.GameObjects.Image; x: number; s: number }[] = [];

  private tank?: MixingTank;
  private aside!: Aside;
  private scene!: BunkerScene;
  private cheer = 0;           // seconds the plant still beams for
  private reel: Reel = { mode: 'play', t: 0, clock: 0 };
  private nextJam = 24;
  private frame = 0;           // seconds to the film's next picture
  private beam!: Phaser.GameObjects.Graphics;
  private lens!: Phaser.GameObjects.Image;
  private reels: Phaser.GameObjects.Image[] = [];
  private shrooms: { img: Phaser.GameObjects.Image; at: { x: number; y: number }; turn: number; lag: number }[] = [];
  private stare = 0;           // seconds they lean in for
  private case!: Phaser.GameObjects.Image;
  private garden!: Phaser.GameObjects.Image;
  private out = -1;            // seconds since the briefcase was opened; under 0: shut

  *build(scene: BunkerScene): Generator<void, void> {
    const rand = rng(401);
    this.scene = scene; this.aside = new Aside(scene);
    layFloor(scene, 'hydroFloor', W, H, (ctx) => paintFloor(ctx, rng(37)));
    yield;
    raiseWall(scene, 'hydroWallNE', 'ne', W, WALL_H, (ctx, w, h) => {
      paintWall(ctx, w, h, rand);
      for (const u of WINDOWS) windowPane(ctx, u * FT, h - 246, 2.3 * FT, 92, rand);
      pipesNE(ctx, w, h);
    });
    yield;
    raiseWall(scene, 'hydroWallNW', 'nw', H, WALL_H, (ctx, w, h) => {
      paintWall(ctx, w, h, rand);
      supplyPipes(ctx, w);
      // The screen's casing and shadow stay on the wall when the film changes.
      const left = (H - SCREEN.gy) * FT, top = h - SCREEN.up;
      const width = FILM.w + FILM.edge * 2, height = FILM.h + FILM.edge * 2;
      lift(ctx, left, top, width, height, 6);
      for (const u of [left + 12, left + width - 18]) {
        ctx.fillStyle = '#3b3426'; ctx.fillRect(u, top - 6, 7, 9);
        ctx.fillStyle = '#e2b55c'; ctx.fillRect(u + 1, top - 6, 3, 7);
        rivet(ctx, u + 3, top - 3);
      }
      ctx.fillStyle = '#624422'; ctx.fillRect(left, top + height, width, 3);
      ctx.fillStyle = '#e7b957'; ctx.fillRect(left, top + height, width, 1);
    });
    yield;

    // The tomato plant: the vine over both walls, then the heart of it in the corner.
    const onNE: Tomato[] = [], onNW: Tomato[] = [];
    raiseWall(scene, 'hydroVineNE', 'ne', W, WALL_H, (ctx, _w, h) => vines(ctx, rng(53), [[40, h - 40, 8.4 * FT, 60], [30, h - 90, 9.4 * FT, 34], [60, h - 20, 6.0 * FT, 130], [20, h - 150, 3.4 * FT, 20], [50, h - 60, 4.4 * FT, 190]], onNE), { depth: -4970 });
    yield;
    raiseWall(scene, 'hydroVineNW', 'nw', H, WALL_H, (ctx, w, h) => vines(ctx, rng(59), [[w - 30, h - 60, w - 5.0 * FT, 40], [w - 40, h - 30, w - 3.8 * FT, 130], [w - 20, h - 130, w - 2.6 * FT, 24]], onNW), { depth: -4970 });
    yield;
    const glow = (x: number, y: number, r: number, depth: number, a = 0.5) => { const halo = scene.add.image(x, y, 'glow').setTint(0xff7a3a).setBlendMode(Phaser.BlendModes.ADD).setScale(r / 38).setAlpha(a).setDepth(depth); this.glows.push(halo); return halo; };
    const T = 30, one = canvas(T * 3, T * 3); tomato(one.ctx, T * 1.5, T * 1.5, T); put(scene, 'hydroTomato', one.c); // (round, not slanted with the wall)
    const hang = (p: { x: number }, y: number, r: number, name: string) => {
      const img = scene.add.image(p.x, y, 'hydroTomato').setScale(r / T).setDepth(-4960).setName(name);
      const halo = glow(p.x, y, r, -4950);
      if (r >= 17) this.fruit.push({ img, halo, x: p.x, y, r });
    };
    // Cull after vine generation so the seeded foliage and all other fruit stay put.
    // Fruit is round in screen space, while the two frame edges are slanted.
    const clear = (t: Tomato, left: number, up: number, width: number, height: number) => {
      const dx = Math.max(left - t.x, t.x - left - width) * HW / FT;
      const dy = Math.max(WALL_H - up - t.y, t.y - (WALL_H - up + height));
      return dx > t.r * 1.08 + 3 || dy > (t.r + 1) * Math.hypot(1, HH / HW);
    };
    for (const t of onNE) {
      if (!clear(t, AWARD.left, AWARD.up, AWARD.w, AWARD.h)) continue;
      const p = iso(t.x / FT, 0), y = p.y - (WALL_H - t.y); hang(p, y, t.r, 'ne');
    }
    for (const t of onNW) {
      if (!clear(t, (H - SCREEN.gy) * FT, SCREEN.up, FILM.w + 2 * FILM.edge, FILM.h + 2 * FILM.edge)) continue;
      const p = iso(0, H - t.x / FT), y = p.y - (WALL_H - t.y); hang(p, y, t.r, 'nw');
    }
    yield;
    const plant = paintPlant(rng(61)); put(scene, 'hydroPlant', plant.s.c); put(scene, 'hydroPlantRed', plant.red);
    const img = scene.prop('hydroPlant', 0.35, 0.35, 2.3, 1.9, { dy: 62 });
    scene.add.image(img.x, img.y, 'hydroPlantRed').setOrigin(0.5, 1).setDepth(img.depth + 0.01);
    for (const t of plant.at) glow(img.x - plant.s.c.width / 2 + t.x, img.y - plant.s.c.height + t.y, t.r, img.depth + 0.02, 0.6);
    const praise = [...PLANT_SAYS]; let n = 0;
    scene.interact.add({
      name: 'Employee of the month', kind: 'object', shapes: [img], reach: 1.0, spot: () => ({ x: 3.3, y: 1.6 }), quiet: () => this.aside.speaks('plant'),
      promptAt: () => ({ x: img.x, y: img.y - 268 }), tagAt: () => ({ x: img.x, y: img.y - 246 }),
      prompt: () => 'E · Congratulate it', verb: () => 'Praise', use: () => { this.cheer = 3; hydroSound()?.praise(); this.aside.say('plant', praise[n++ % praise.length], 1.5, 1.3, 200); },
    });
    yield;
    // Its award, framed, on the wall beside it.
    raiseWall(scene, 'hydroAward', 'ne', W, WALL_H, (ctx, _w, h) => award(ctx, AWARD.left, h - AWARD.up), { depth: -4940 });
    yield;

    this.tank = new MixingTank(scene);
    yield;

    // The troughs, each full of something, with its grow lamp on posts over it.
    ROWS.forEach((gy, r) => RUNS.forEach((gx, k) => {
      if (!planted(r, k)) return;
      longProp(scene, `hydroTrough${r}${k}`, paintTrough(rng(70 + r * 2 + k), (r * 2 + k) % 3, r === BEAR.r && k === BEAR.k), gx, gy, TROUGH.w, TROUGH.d, TROUGH.tall, 12);
      const p = iso(gx + TROUGH.w / 2, gy + TROUGH.d / 2), lean = Math.atan(HH / HW);
      const tube = scene.add.image(p.x, p.y - LAMP_Z + 14, 'glow').setTint(0xc07aff).setBlendMode(Phaser.BlendModes.ADD).setScale(1.15, 0.16).setRotation(lean).setAlpha(0.42).setDepth(gx + TROUGH.w + gy);
      const pool = scene.add.image(p.x, p.y - 46, 'glow').setTint(0xa860ff).setBlendMode(Phaser.BlendModes.ADD).setScale(1.5, 0.75).setRotation(lean * 0.7).setAlpha(0.2).setDepth(gx + TROUGH.w + gy);
      this.lamps.push({ gx: gx + TROUGH.w / 2, gy: gy + TROUGH.d / 2, tube, pool });
    }));
    yield;
    yield* this.furnish(scene);
    for (const [gx, gy] of [[6.2, 3.3], [11.4, 3.3], [11.4, 6.6]]) { const p = iso(gx, gy); scene.addLamp({ x: p.x, y: p.y - 178 }, p, 0xb070ff, { radius: 430, intensity: 0.95, pool: 2.6, poolAlpha: 0.13, halo: false, steady: true }); }
    const t = iso(1.6, 1.5); scene.addLamp({ x: t.x, y: t.y - 90 }, t, 0xff9a50, { radius: 360, intensity: 1.0, pool: 1.6, poolAlpha: 0.2, halo: false, pulse: true });
    for (const [gx, gy] of [[17.0, 2.6], [16.4, 6.8]]) { const p = iso(gx, gy); scene.addLamp({ x: p.x, y: p.y - 200 }, p, 0xd8ffd8, { radius: 460, intensity: 0.42, pool: 2.2, poolAlpha: 0.05, halo: false, steady: true }); }

    // Drips from the pipes, and the mist.
    for (const [gx, gy, z] of [[8.6, 1.4, 250], [14.6, 2.3, 230], [2.9, 4.5, 240], [17.8, 5.4, 250], [13.9, 6.2, 220]]) {
      const p = iso(gx, gy);
      this.drips.push({ gx, gy, x: p.x, y: p.y, z, t: rand() * 3, drop: scene.add.image(p.x, p.y, 'mote').setTint(0xd8f4ff).setScale(0.8, 1.8).setAlpha(0).setDepth(gx + gy), ring: scene.add.image(p.x, p.y, 'ring').setTint(0xd8f4ff).setAlpha(0).setDepth(-8300) });
    }
    for (let k = 0; k < 8; k++) { const p = iso(2 + rand() * 16, 1 + rand() * 7); this.mist.push({ img: scene.add.image(p.x, p.y - 60, 'glow').setTint(k % 2 ? 0xd8c8ff : 0xd0f0dc).setScale(2.2, 0.9).setAlpha(0.06).setDepth(4700), x: p.x, s: rand() * 9 }); }
  }

  private *furnish(scene: BunkerScene): Generator<void, void> {
    const say = (who: string, lines: string[], gx: number, gy: number, up: number) => { let n = 0; return () => this.aside.say(who, lines[n++ % lines.length], gx, gy, up); };
    const add = Phaser.BlendModes.ADD;

    // The film, on the left wall, and the light it throws.
    const c = canvas((FILM.w + FILM.edge * 2) * HW / FT, FILM.h + FILM.edge * 2 + FILM_DOWN); paintFilm(c.ctx, this.reel); put(scene, 'hydroFilm', c.c);
    const at = iso(0, SCREEN.gy); scene.add.image(at.x, at.y - SCREEN.up, 'hydroFilm').setOrigin(0, FILM_DOWN / c.c.height).setDepth(-4945);
    const wash = iso(1.2, 6.9); scene.addLamp({ x: wash.x, y: wash.y - 120 }, wash, 0xffb860, { radius: 400, intensity: 0.75, pool: 2.0, poolAlpha: 0.14, halo: false, steady: true });
    yield;
    put(scene, 'hydroShow', paintProjector().c); for (let k = 0; k < 4; k++) put(scene, 'hydroReel' + k, paintReel(k));
    const show = scene.prop('hydroShow', SHOW.gx, SHOW.gy, PROJECTOR.w, PROJECTOR.h, { dy: 12 });
    this.reels = PROJECTOR.reels.map(([u, z]) => { const p = iso(SHOW.gx + u, SHOW.gy + 0.36); return scene.add.image(p.x, p.y - z, 'hydroReel0').setDepth(show.depth + 0.01).setPipeline('Light2D'); });
    const l = iso(SHOW.gx + 0.06, SHOW.gy + 0.33), lens = { x: l.x - 11, y: l.y - 80 };
    this.lens = scene.add.image(lens.x, lens.y, 'glow').setTint(0xffe8a0).setBlendMode(add).setScale(0.26).setDepth(show.depth + 0.02);
    const a = iso(0, SCREEN.gy - 0.1), b = iso(0, SCREEN.gy - 3.4), pt = (p: { x: number; y: number }, z: number) => new Phaser.Geom.Point(p.x, p.y - z);
    this.beam = scene.add.graphics().setDepth(4700).setBlendMode(add).fillStyle(0xffdc98, 1).fillPoints([new Phaser.Geom.Point(lens.x, lens.y), pt(a, SCREEN.up - 146), pt(a, SCREEN.up - 7), pt(b, SCREEN.up - 7), pt(b, SCREEN.up - 146)], true).setAlpha(0.09);
    const showing = say('film', SHOWING_SAYS, SHOW.gx + 0.3, SHOW.gy + 0.3, 128), fixed = say('film', FIXED_SAYS, SHOW.gx + 0.3, SHOW.gy + 0.3, 128);
    const jammed = () => ['stuck', 'burn', 'white'].includes(this.reel.mode);
    scene.interact.add({
      name: 'Projector', kind: 'object', shapes: [show], reach: 0.9, spot: () => ({ x: 6.3, y: 7.5 }), quiet: () => this.aside.speaks('film'),
      prompt: () => jammed() ? 'E · Give it a thump' : 'E · Tap the projector', verb: () => jammed() ? 'Thump' : 'Tap',
      use: () => { hydroSound()?.tap(jammed()); if (jammed()) { this.run('leader'); fixed(); } else { if (this.reel.mode === 'play') this.nextJam = Math.min(this.nextJam, 2.5); showing(); } },
    });
    // Those it's for, and somewhere to sit behind them.
    for (let k = 0; k < 5; k++) { put(scene, 'hydroSeedling' + k, paintSeedling(rng(300 + k), k).c); scene.prop('hydroSeedling' + k, SEEDLINGS.gx, SEEDLINGS.gy + k * SEEDLINGS.step, 0.36, 0.36, { dy: 12 }); }
    const bale = [0, 1].map((k) => { put(scene, 'hydroBale' + k, paintBale(BALE.w, BALE.half, rng(80 + k)).c); return scene.prop('hydroBale' + k, BALE.gx, BALE.gy + k * BALE.half, BALE.w, BALE.half, { dy: 12 }); });
    scene.addSeats('Straw bale', bale, { x: 4.5, y: 7.0 }, bale.map((h, k) => ({
      x: BALE.gx + 0.27, y: BALE.gy + (k + 0.5) * BALE.half, z: 26, face: 'NW' as const, knees: { x: -0.32, y: 0 }, depth: bale[1].depth + 0.02 + k * 0.01, shins: h.depth - 0.4 })));
    yield;

    // The potting bench, the briefcase on it, and what's in the briefcase.
    put(scene, 'hydroPotting', paintPotting(POTTING.w, POTTING.h, rng(91)).c);
    const bench = scene.prop('hydroPotting', POTTING.gx, POTTING.gy, POTTING.w, POTTING.h, { dy: 12 });
    put(scene, 'hydroCase', paintBriefcase(false).c); put(scene, 'hydroCaseOpen', paintBriefcase(true).c); put(scene, 'hydroGarden', paintGarden());
    const f = iso(CASE_AT.gx + CASE.w, CASE_AT.gy + CASE.h), m = iso(CASE_AT.gx + CASE.w / 2, CASE_AT.gy + CASE.h / 2);
    this.case = scene.add.image(m.x, f.y - BENCH_TOP + 8, 'hydroCase').setOrigin(0.5, 1).setDepth(bench.depth + 0.02).setPipeline('Light2D');
    this.garden = scene.add.image(m.x, m.y - BENCH_TOP + 4, 'hydroGarden').setOrigin(0.5, 0.9).setDepth(bench.depth + 0.03).setVisible(false);
    const label = say('garden', GARDEN_SAYS, CASE_AT.gx + CASE.w / 2, CASE_AT.gy, BENCH_TOP + 140);
    scene.interact.add({
      name: 'Briefcase', kind: 'object', shapes: [this.case], reach: 0.9, spot: () => ({ x: 9.4, y: 1.5 }), available: () => this.out < 0, quiet: () => this.aside.speaks('garden'),
      prompt: () => 'E · Open the briefcase', verb: () => 'Open', use: () => { this.out = 0; hydroSound()?.garden(true); this.case.setTexture('hydroCaseOpen'); label(); },
    });
    yield;

    // The mushrooms.
    put(scene, 'hydroBed', paintBed(SHROOMS.w, SHROOMS.h, rng(92)).c); for (const t of TURNS) put(scene, 'hydroShroom' + t, paintMushroom(t));
    const bed = scene.prop('hydroBed', SHROOMS.gx, SHROOMS.gy, SHROOMS.w, SHROOMS.h, { dy: 12 });
    MUSHROOMS.forEach(([u, v, k], n) => {
      const g = { x: SHROOMS.gx + u, y: SHROOMS.gy + v }, p = iso(g.x, g.y);
      this.shrooms.push({ img: scene.add.image(p.x, p.y - BED + 2, 'hydroShroom0').setOrigin(0.5, 62 / 66).setScale(k * 0.86).setDepth(bed.depth + 0.01 + n * 0.001).setPipeline('Light2D'), at: g, turn: 0, lag: 0.5 + ((n * 37) % 10) * 0.09 });
    });
    const s = iso(SHROOMS.gx + 1, SHROOMS.gy + 0.4); scene.add.image(s.x, s.y - 56, 'glow').setTint(0xc070ff).setBlendMode(add).setScale(0.95, 0.6).setAlpha(0.16).setDepth(bed.depth + 0.02);
    const mutter = say('shrooms', SHROOM_SAYS, SHROOMS.gx + 1, SHROOMS.gy, 112);
    scene.interact.add({
      name: 'Mushrooms', kind: 'object', shapes: [bed, ...this.shrooms.map((q) => q.img)], reach: 0.9, spot: () => ({ x: 13.4, y: 1.6 }), quiet: () => this.aside.speaks('shrooms'),
      prompt: () => 'E · Look closer', verb: () => 'Look', use: () => { this.stare = 4; hydroSound()?.mushrooms(); mutter(); },
    });
    yield;

    // One tomato, on its way to the Break Room.
    put(scene, 'hydroTruck', paintTruck(TRUCK.w, TRUCK.h).c); const truck = scene.prop('hydroTruck', TRUCK.gx, TRUCK.gy, TRUCK.w, TRUCK.h, { dy: 14 });
    const red = iso(TRUCK.gx + 0.48, TRUCK.gy + 0.46); scene.add.image(red.x, red.y - 38, 'glow').setTint(0xff7a3a).setBlendMode(add).setScale(0.75).setAlpha(0.3).setDepth(truck.depth + 0.01);

    // The one that isn't a lettuce.
    const gx = RUNS[BEAR.k] + BEAR.u, gy = ROWS[BEAR.r] + BEAR.v, p = iso(gx, gy); put(scene, 'hydroBear', paintPlantedBear());
    const bear = scene.add.image(p.x, p.y - TROUGH.h + 2, 'hydroBear').setOrigin(0.5, 47 / 56).setScale(0.9).setDepth(gx + ROWS[BEAR.r] + TROUGH.d / 2 + 0.3).setPipeline('Light2D');
    this.ambience(scene, bear);
    const inspect = say('bear', BEAR_SAYS, gx, gy, 84);
    scene.interact.add({
      name: 'Lettuce', kind: 'object', shapes: [bear], reach: 0.8, spot: () => ({ x: gx, y: 6.5 }), quiet: () => this.aside.speaks('bear'),
      prompt: () => 'E · Inspect the lettuce', verb: () => 'Look', use: () => { hydroSound()?.bear(); inspect(); },
    });
    yield;
  }

  // Each clock runs only while this room updates. Stagger the first occurrence so
  // visitors can catch something on a short walk. Always finish on the resting pose.
  private occasionally(min: number, max: number, duration: number, start: () => void, pose: (t: number) => void) {
    let elapsed = -2 - Math.random() * (min - 2);
    this.moments.push(dt => {
      const waiting = elapsed < 0;
      elapsed += dt;
      if (elapsed < 0) return;
      if (waiting) start();
      pose(Math.min(1, elapsed / duration));
      if (elapsed >= duration) elapsed = duration - min - Math.random() * (max - min);
    });
  }

  private ambience(scene: BunkerScene, bear: Image) {
    const idle = (key: string, depth: number) => scene.add.image(0, 0, key).setDepth(depth).setAlpha(0);
    const fade = (t: number) => Math.min(1, t * 6, (1 - t) * 4);
    put(scene, 'hydroBlink', paintPlantedBear(true));
    this.occasionally(10, 25, 0.17, () => bear.setTexture('hydroBlink'), t => {
      if (t === 1) bear.setTexture('hydroBear');
    });

    // Start below the crossbar and catch the bead on the sill.
    const bead = idle('mote', -4930).setTint(0xe5ffff);
    let pane = iso(0, 0);
    this.occasionally(8, 20, 2.2, () => {
      pane = iso(pick(WINDOWS) + (pick([0, 1, 2]) + 0.3 + Math.random() * 0.4) * 2.3 / 3, 0);
    }, t => {
      const slide = Math.max(0, (t - 0.2) / 0.8);
      bead.setPosition(pane.x, pane.y - 202 + 40 * slide * slide).setScale(0.85, 1 + slide).setAlpha(fade(t));
    });

    const steam = Array.from({ length: 4 }, () => idle('glow', -4930).setTint(0xe0fff6));
    let vent = iso(0, 0), side = 1;
    this.occasionally(20, 45, 1.8, () => {
      const valve = pick(VALVES); hydroSound()?.steam(valve);
      vent = iso(valve, 0); side = valve === VALVES[1] ? -1 : 1;
    }, t => {
      steam.forEach((puff, i) => {
        const u = Math.max(0, Math.min(1, (t - i * 0.09) / 0.73));
        puff.setPosition(vent.x + side * (9 + 17 * u + 6 * Math.sin(i + u * 5)), vent.y - 89 - 53 * u)
          .setScale(0.045 + u * 0.21, 0.055 + u * 0.26).setAlpha(fade(u) * (1 - u) * 0.62);
      });
    });

    let lamp = this.lamps[0];
    this.occasionally(30, 60, 0.48, () => { lamp = pick(this.lamps); hydroSound()?.lamp(lamp.gx, lamp.gy); }, t => {
      const power = t < 0.22 ? 0.12 : t < 0.42 ? 0.9 : t < 0.64 ? 0.37 : 1;
      lamp.tube.setAlpha(0.42 * power); lamp.pool.setAlpha(0.2 * power);
    });

    let fruit = this.fruit[0];
    if (fruit) this.occasionally(30, 60, 1.65, () => { fruit = pick(this.fruit); }, t => {
      // Swing around the stem. Its glow follows even during a congratulation.
      const a = 0.36 * Math.sin(5 * Math.PI * t) * (1 - t) ** 2;
      const x = fruit.x - fruit.r * Math.sin(a), y = fruit.y + fruit.r * (Math.cos(a) - 1);
      fruit.img.setPosition(x, y).setRotation(a); fruit.halo.setPosition(x, y);
    });

    const spores = Array.from({ length: 9 }, () => idle('mote', this.shrooms[0].img.depth + 0.03)
      .setTint(0xd6ff84).setBlendMode(Phaser.BlendModes.ADD));
    let cap = this.shrooms[0].img, sx = 0, sy = 0;
    let sneezeAt: { x: number; y: number } | undefined;
    this.occasionally(40, 80, 2.1, () => {
      const mushroom = pick(this.shrooms); cap = mushroom.img; sneezeAt = mushroom.at;
      sx = cap.x + Math.sin(cap.rotation) * 49 * cap.scaleX; sy = cap.y - 49 * cap.scaleX;
    }, t => {
      if (t >= 0.1 && sneezeAt) { hydroSound()?.sneeze(sneezeAt.x, sneezeAt.y); sneezeAt = undefined; }
      // A little dip, then a sneeze. Leave the gaze and the rooted base alone.
      const u = Math.max(0, (t - 0.1) / 0.9);
      cap.scaleY = cap.scaleX * (t < 0.1 ? 1 - 0.13 * Math.sin(t * 10 * Math.PI) : 1);
      spores.forEach((spore, i) => {
        const dx = (i - 4) * 7 * Math.sqrt(u) + 4 * Math.sin(i + 7 * u) * u;
        spore.setPosition(sx + dx, sy - (25 + (i * 13) % 28) * u - 9 * Math.sin(Math.PI * u))
          .setScale(0.7 + (i % 3) * 0.28).setAlpha(fade(u) * 0.86);
      });
    });

    const art = canvas(24, 16);
    leaf(art.ctx, 2, 8, 0, 20, 12, '#83ba43'); put(scene, 'hydroLooseLeaf', art.c);
    const loose = idle('hydroLooseLeaf', 3.5);
    let vine = iso(0, 0);
    this.occasionally(20, 40, 4.6, () => { const gx = 3.6 + Math.random() * 1.5; vine = iso(gx, 0); hydroSound()?.leaf(gx); }, t => {
      const fall = Math.min(1, t / 0.78), swing = fall * Math.PI * 5;
      loose.setPosition(vine.x + 18 * Math.sin(swing) - 31 * fall, vine.y - 171 + 193 * fall)
        .setRotation(0.35 + 0.85 * Math.sin(swing)).setScale(1, 0.7 + 0.28 * Math.cos(swing)).setAlpha(fade(t));
    });
  }

  private run(mode: Reel['mode']) { hydroSound()?.transition(mode); this.reel.mode = mode; this.reel.t = 0; this.frame = 0; }

  /** The film: it plays, sticks now and then, burns through, and starts again by itself if nobody helps. */
  private film(dt: number) {
    const r = this.reel, previous = r.mode, beat = Math.floor(r.t); r.t += dt; r.clock += dt;
    if (r.mode === 'play' && (this.nextJam -= dt) <= 0) { this.nextJam = 26 + Math.random() * 14; this.run('stuck'); }
    else if (r.mode === 'stuck' && r.t > 1.6) this.run('burn');
    else if (r.mode === 'burn' && r.t > 1.7) this.run('white');
    else if (r.mode === 'white' && r.t > 7) this.run('leader');
    else if (r.mode === 'leader' && r.t > 3) this.run('play');
    const sound = hydroSound();
    sound?.film(r.mode);
    if (r.mode === 'leader' && (previous !== 'leader' || beat !== Math.floor(r.t))) sound?.count();
    if ((this.frame -= dt) <= 0 && this.scene.textures.exists('hydroFilm')) {
      this.frame = 0.1;
      const t = this.scene.textures.get('hydroFilm') as Phaser.Textures.CanvasTexture; paintFilm(t.context, r); t.refresh();
      const flick = Math.random();
      this.beam.setAlpha((r.mode === 'white' ? 0.15 : 0.085) + flick * 0.02); this.lens.setAlpha(0.75 + flick * 0.25);
      if (r.mode === 'play' || r.mode === 'leader') for (const q of this.reels) q.setTexture('hydroReel' + (Math.floor(r.clock * 10) % 4));
    }
  }

  /** They turn to whoever is nearest, each in its own time. */
  private watch(dt: number) {
    this.stare = Math.max(0, this.stare - dt);
    const me = this.scene.here;
    for (const q of this.shrooms) {
      const to = (me.x - q.at.x) - (me.y - q.at.y), want = Phaser.Math.Clamp(to / 2.2, -1, 1);
      q.turn += (want - q.turn) * (1 - Math.exp(-dt * q.lag * (this.stare ? 5 : 1.4)));
      const key = 'hydroShroom' + Math.round(q.turn * 3); if (q.img.texture.key !== key) q.img.setTexture(key);
      q.img.setRotation(q.turn * (this.stare ? 0.24 : 0.13));
    }
  }

  /** Out springs the garden; a few seconds later it folds itself away. */
  private unfold(dt: number) {
    if (this.out < 0) return;
    if (this.out <= GARDEN && this.out + dt > GARDEN) hydroSound()?.fold();
    this.out += dt; const t = this.out;
    if (t > GARDEN + 0.5) { this.out = -1; hydroSound()?.garden(false); this.garden.setVisible(false); this.case.setTexture('hydroCase'); return; }
    const k = t < 0.55 ? Phaser.Math.Easing.Back.Out(t / 0.55, 2.4) : t > GARDEN ? 1 - Phaser.Math.Easing.Back.In((t - GARDEN) / 0.5, 1.4) : 1 + Math.sin(t * 5) * 0.006;
    this.garden.setVisible(k > 0.02).setScale(Math.max(0.01, k) * 0.96, Math.max(0.01, k));
  }

  rad(p: { x: number; y: number }) { return 0.15 + 0.5 / (Math.hypot(p.x - 1.5, p.y - 1.4) + 1) + Math.random() * 0.03; }

  update(dt: number, time: number) {
    this.tank?.update(dt, time);
    for (const advance of this.moments) advance(dt);
    this.aside.update(dt); this.film(dt); this.watch(dt); this.unfold(dt);
    this.cheer = Math.max(0, this.cheer - dt);
    const k = 1 + 0.16 * Math.sin(time / 1100) + Math.min(1, this.cheer) * (0.75 + 0.25 * Math.sin(time / 90));
    for (const g of this.glows) g.setAlpha(0.45 * k);
    for (const d of this.drips) {
      if (d.t < 0.55 && d.t + dt >= 0.55) hydroSound()?.drip(d.gx, d.gy);
      d.t += dt; const fall = Math.min(1, d.t / 0.55);
      d.drop.setAlpha(d.t < 0.55 ? 0.9 : 0).setY(d.y - d.z * (1 - fall * fall));
      const r = Math.max(0, d.t - 0.55); d.ring.setAlpha(r > 0 && r < 0.8 ? 0.55 * (1 - r / 0.8) : 0).setScale(0.05 + r * 0.34, (0.05 + r * 0.34) * 0.71);
      if (d.t > 2.2 + (d.x % 7) * 0.2) d.t = -Math.random() * 2;
      if (d.t < 0) d.drop.setAlpha(0);
    }
    for (const m of this.mist) m.img.x = m.x + Math.sin(time / 6000 + m.s) * 70;
  }
}

// ---------- floor and walls ----------

function paintFloor(ctx: Ctx, rand: () => number) {
  ctx.fillStyle = '#5d8a5e'; ctx.fillRect(0, 0, W * U, H * U); // the joints, gone green
  for (let x = 0; x < W * U; x += 50) for (let y = 0; y < H * U; y += 50) {
    const v = rand() * 16 - 8; ctx.fillStyle = rand() < 0.05 ? '#8fa890' : `rgb(${172 + v},${190 + v},${174 + v})`; const j = rand() < 0.25 ? 3 : 2;
    ctx.fillRect(x + j, y + j, 50 - j * 2, 50 - j * 2); ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fillRect(x + j, y + j, 50 - j * 2, 2);
    if (rand() < 0.05) { ctx.strokeStyle = 'rgba(50,80,56,0.6)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x + rand() * 50, y); ctx.lineTo(x + 25, y + 25); ctx.lineTo(x + rand() * 50, y + 50); ctx.stroke(); }
  }
  // Moss, thick by the walls and under the troughs, thinning out.
  for (let n = 0; n < 520; n++) { const edge = rand() < 0.5, k = rand() ** 2; const x = edge ? rand() * W * U : k * 150, y = edge ? k * 150 : rand() * H * U; ctx.fillStyle = `rgba(${70 + rand() * 40},${120 + rand() * 40},${60 + rand() * 20},${0.3 + rand() * 0.35})`; ctx.beginPath(); ctx.arc(x, y, 3 + rand() * 10, 0, Math.PI * 2); ctx.fill(); }
  for (const gy of ROWS) for (const gx of RUNS) for (let n = 0; n < 60; n++) { ctx.fillStyle = `rgba(80,128,66,${0.2 + rand() * 0.3})`; ctx.beginPath(); ctx.arc((gx - 0.1 + rand() * (TROUGH.w + 0.2)) * U, (gy + TROUGH.d + rand() ** 2 * 0.35) * U, 3 + rand() * 8, 0, Math.PI * 2); ctx.fill(); }
  // A drain down the middle aisle from the mixing tank, with its grating.
  ctx.fillStyle = '#31463c'; ctx.fillRect(3.4 * U, 4.2 * U, 13.6 * U, 30); for (let x = 3.4 * U; x < 16.95 * U; x += 13) { ctx.fillStyle = '#9fb3a6'; ctx.fillRect(x, 4.2 * U + 3, 6, 24); }
  // Puddles, holding a little of the violet.
  for (const [gx, gy, r] of puddles) {
    splat(ctx, gx * U, gy * U, r + 5, 'rgba(60,96,84,0.45)', rand); splat(ctx, gx * U, gy * U, r, 'rgba(126,134,172,0.75)', rand);
    ctx.fillStyle = 'rgba(206,170,255,0.5)'; ctx.beginPath(); ctx.ellipse(gx * U - r * 0.2, gy * U - r * 0.1, r * 0.7, r * 0.22, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.ellipse(gx * U + r * 0.3, gy * U - r * 0.25, r * 0.25, r * 0.06, -0.2, 0, Math.PI * 2); ctx.fill();
  }
  const g = ctx.createLinearGradient(0, 0, 0, 70); g.addColorStop(0, 'rgba(20,40,30,0.5)'); g.addColorStop(1, 'rgba(20,40,30,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W * U, 70);
}

// Hardware painted into the wall textures once, in wall coordinates.
function lift(ctx: Ctx, x: number, y: number, w: number, h: number, depth: number) {
  ctx.save();
  ctx.shadowBlur = depth; ctx.shadowColor = 'rgba(13,31,21,.5)';
  ctx.fillStyle = 'rgba(25,38,25,.4)'; ctx.fillRect(x + depth, y + depth * 1.5, w, h);
  ctx.restore();
  poly(ctx, [[x, y + h], [x + w, y + h], [x + w, y], [x + w + depth, y + depth],
    [x + w + depth, y + h + depth], [x + depth, y + h + depth]], '#453e2b');
}

function rivet(ctx: Ctx, x: number, y: number) {
  ctx.fillStyle = '#2b362d'; ctx.beginPath(); ctx.arc(x, y, 2.2, 0, 7); ctx.fill();
  ctx.fillStyle = '#efdb9c'; ctx.beginPath(); ctx.arc(x - 0.5, y - 0.6, 1.3, 0, 7); ctx.fill();
}

function supplyPipes(ctx: Ctx, w: number) {
  sidePipe(ctx, 0, w, 34, 18, ['#3c5c50', '#7fa596', '#c8dccf']); sidePipe(ctx, 0, w, 56, 9, ['#7a5420', '#c8923a', '#f2cc80'], 110);
  for (let x = 55; x < w - 8; x += 150) {
    ctx.fillStyle = '#324b41'; ctx.fillRect(x, 21, 11, 26);
    const band = ctx.createLinearGradient(0, 22, 0, 46);
    band.addColorStop(0, '#648174'); band.addColorStop(0.3, '#e8edce'); band.addColorStop(1, '#3b5e52');
    ctx.fillStyle = band; ctx.fillRect(x + 1, 22, 8, 24);
    rivet(ctx, x + 5, 38);
  }
}

function paintWall(ctx: Ctx, w: number, h: number, rand: () => number) {
  ctx.fillStyle = '#e2dcc0'; ctx.fillRect(0, 0, w, h);
  for (let n = 0; n < w / 5; n++) { ctx.fillStyle = `rgba(${rand() < 0.6 ? '120,140,90' : '255,250,230'},${rand() * 0.12})`; ctx.fillRect(rand() * w, rand() * (h - TILE), 10 + rand() * 60, 6 + rand() * 40); }
  // White tiles below, the gold stripe over them.
  ctx.fillStyle = '#5f8a62'; ctx.fillRect(0, h - TILE, w, TILE);
  for (let x = 0; x < w; x += 24) for (let y = 0; y < TILE - 12; y += 24) { const v = rand() * 14 - 7; ctx.fillStyle = `rgb(${212 + v},${222 + v},${212 + v})`; ctx.fillRect(x + 1, h - TILE + y + 1, 22, 22); ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(x + 1, h - TILE + y + 1, 22, 2); }
  ctx.fillStyle = C.gold; ctx.fillRect(0, h - STRIPE, w, 14); ctx.fillStyle = 'rgba(255,240,200,0.5)'; ctx.fillRect(0, h - STRIPE, w, 2);
  ctx.fillStyle = '#35604c'; ctx.fillRect(0, h - 12, w, 12); ctx.fillStyle = '#cfc6a4'; ctx.fillRect(0, 0, w, 9);
  // Glazed tile edges and the shadow under the brass rail.
  ctx.fillStyle = 'rgba(29,64,42,.15)';
  for (let x = 0; x < w; x += 24) ctx.fillRect(x + 21, h - TILE, 2, TILE - 12);
  for (let y = h - TILE + 21; y < h - 12; y += 24) ctx.fillRect(0, y, w, 2);
  ctx.fillStyle = '#996021'; ctx.fillRect(0, h - STRIPE + 11, w, 3);
  const lip = ctx.createLinearGradient(0, h - TILE, 0, h - TILE + 9);
  lip.addColorStop(0, 'rgba(38,45,20,.35)'); lip.addColorStop(1, 'rgba(38,45,20,0)');
  ctx.fillStyle = lip; ctx.fillRect(0, h - TILE, w, 9);
  ctx.fillStyle = '#799781'; ctx.fillRect(0, h - 12, w, 2);
  ctx.fillStyle = '#213b30'; ctx.fillRect(0, h - 4, w, 4);
  // Moss: climbing from the foot, hanging from the stripe and the top, in soft clumps.
  const clump = (x: number, y: number, r: number) => { for (let k = 0; k < 9; k++) { ctx.fillStyle = `rgba(${66 + rand() * 50},${112 + rand() * 50},${52 + rand() * 24},${0.35 + rand() * 0.35})`; ctx.beginPath(); ctx.arc(x + (rand() - 0.5) * r * 2, y + (rand() - 0.5) * r, 2 + rand() * r * 0.4, 0, Math.PI * 2); ctx.fill(); } };
  for (let n = 0; n < w / 22; n++) clump(rand() * w, h - 6 - rand() ** 2 * 70, 14 + rand() * 12);
  for (let n = 0; n < w / 46; n++) { const x = rand() * w; clump(x, h - STRIPE - 4, 12); clump(rand() * w, 12 + rand() * 26, 14); }
  for (let n = 0; n < w / 40; n++) { const x = rand() * w, l = 30 + rand() * 80, y = 8, g = ctx.createLinearGradient(0, y, 0, y + l); g.addColorStop(0, 'rgba(84,120,74,0.5)'); g.addColorStop(1, 'rgba(84,120,74,0)'); ctx.fillStyle = g; ctx.fillRect(x, y, 3 + rand() * 10, l); }
}

/** A long window of misted glass: pale green light behind, wiped in one place, dripping. */
function windowPane(ctx: Ctx, x: number, y: number, w: number, h: number, rand: () => number) {
  lift(ctx, x, y, w, h, 4);
  ctx.fillStyle = '#34584a'; ctx.fillRect(x, y, w, h);
  const g = ctx.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, '#d4efe0'); g.addColorStop(0.5, '#a9d6c0'); g.addColorStop(1, '#cdb8ec'); ctx.fillStyle = g; ctx.fillRect(x + 7, y + 7, w - 14, h - 14);
  ctx.save(); ctx.beginPath(); ctx.rect(x + 7, y + 7, w - 14, h - 14); ctx.clip();
  for (let n = 0; n < 5; n++) { const px = x + rand() * w, r = 20 + rand() * 22; ctx.fillStyle = 'rgba(60,120,80,0.3)'; for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.ellipse(px + (rand() - 0.5) * 30, y + h - 10 - rand() * 40, r * 0.5, 6, rand() * 3, 0, Math.PI * 2); ctx.fill(); } } // leaves, out of focus, behind it
  for (let n = 0; n < 26; n++) { const dx = x + 8 + rand() * (w - 16), dy = y + 8 + rand() * h * 0.5, l = 8 + rand() * 40; ctx.fillStyle = 'rgba(70,120,100,0.4)'; ctx.fillRect(dx, dy, 1.4, l); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(dx + 0.7, dy + l, 1.7, 0, Math.PI * 2); ctx.fill(); }
  // Recessed panes. The uprights cast narrow shadows across the damp glass.
  const shade = ctx.createLinearGradient(0, y + 7, 0, y + 28);
  shade.addColorStop(0, 'rgba(9,40,36,.52)'); shade.addColorStop(1, 'rgba(9,40,36,0)');
  ctx.fillStyle = shade; ctx.fillRect(x, y + 7, w, 21);
  for (const u of [29, 94, 108]) {
    poly(ctx, [[x + u, y], [x + u + 8, y], [x + u - 32, y + h], [x + u - 40, y + h]], 'rgba(245,255,240,.18)');
  }
  ctx.fillStyle = 'rgba(12,47,35,.26)';
  for (let k = 0; k < 3; k++) ctx.fillRect(x + w * k / 3 + (k ? 3 : 7), y, 5, h);
  ctx.fillRect(x, y + h * 0.36 + 4, w, 5);
  ctx.restore();
  for (const u of [x, x + w / 3 - 3, x + w * 2 / 3 - 3, x + w - 6]) {
    ctx.fillStyle = '#193e36'; ctx.fillRect(u, y, 6, h);
    ctx.fillStyle = '#507866'; ctx.fillRect(u, y, 4, h);
    ctx.fillStyle = '#9abca2'; ctx.fillRect(u, y, 1.4, h);
  }
  for (const v of [y, y + h * 0.36, y + h - 5]) {
    ctx.fillStyle = '#203f35'; ctx.fillRect(x, v, w, 5);
    ctx.fillStyle = '#648774'; ctx.fillRect(x, v, w, 3);
    ctx.fillStyle = '#bad1ac'; ctx.fillRect(x, v, w, 1);
  }
  for (const u of [x + 3, x + w - 3]) for (const v of [y + 3, y + h - 3]) rivet(ctx, u, v);
  lift(ctx, x - 6, y + h, w + 12, 7, 4);
  ctx.fillStyle = '#b5ac89'; ctx.fillRect(x - 6, y + h, w + 12, 7);
  ctx.fillStyle = '#fff3ce'; ctx.fillRect(x - 6, y + h, w + 12, 3);
}

function pipesNE(ctx: Ctx, w: number, h: number) {
  supplyPipes(ctx, w);
  for (const u of VALVES) {
    const x = u * FT, y = h - 84;
    ctx.fillStyle = 'rgba(21,47,30,.24)'; ctx.fillRect(x, 44, 12, h - 99);
    downPipe(ctx, x, 34, h - 60, 12, ['#3c5c50', '#7fa596', '#c8dccf']);
    const joint = ctx.createLinearGradient(x - 10, 0, x + 10, 0);
    joint.addColorStop(0, '#345849'); joint.addColorStop(0.35, '#bcd4be'); joint.addColorStop(1, '#26473f');
    ctx.fillStyle = joint; ctx.fillRect(x - 10, 24, 20, 21);
    ctx.fillStyle = '#25463d'; ctx.fillRect(x - 10, 43, 20, 3);
    rivet(ctx, x + 4, 34);
    for (const v of [y - 21, y + 16]) {
      ctx.fillStyle = '#543f24'; ctx.fillRect(x - 9, v, 18, 6);
      ctx.fillStyle = '#c49342'; ctx.fillRect(x - 9, v, 18, 4);
      ctx.fillStyle = '#ffe098'; ctx.fillRect(x - 7, v, 5, 4);
    }
    ctx.fillStyle = 'rgba(26,23,13,.36)'; ctx.beginPath(); ctx.arc(x + 4, y + 6, 14, 0, 7); ctx.fill();
    valve(ctx, x, y, 13);
    ctx.lineWidth = 1.6; ctx.strokeStyle = '#ffac6c';
    ctx.beginPath(); ctx.arc(x, y, 12, 3.4, 5.3); ctx.stroke();
    rivet(ctx, x, y);
  }
  const x = 13.5 * FT, y = h - 112, width = 2.5 * FT;
  lift(ctx, x, y, width, 44, 4);
  signPlate(ctx, x, y, width, 44, [['PLEASE DO NOT', 13], ['ENCOURAGE THEM', 13, C.red]]);
  ctx.fillStyle = '#fce5a0'; ctx.fillRect(x + 1, y, width - 2, 1.4);
  for (const u of [x + 6, x + width - 6]) for (const v of [y + 6, y + 38]) rivet(ctx, u, v);
}

/** The award, in a gilt frame with a rosette. */
function award(ctx: Ctx, x: number, y: number) {
  const { w, h } = AWARD;
  lift(ctx, x, y, w, h, 6);
  const g = ctx.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, '#ffe08a'); g.addColorStop(0.5, '#c8923a'); g.addColorStop(1, '#f4c860'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#f8f0d8'; ctx.fillRect(x + 8, y + 8, w - 16, h - 16);
  poly(ctx, [[x, y], [x + w, y], [x + w - 5, y + 5], [x + 5, y + 5]], '#ffdf89');
  poly(ctx, [[x, y + h], [x + 5, y + h - 5], [x + w - 5, y + h - 5], [x + w, y + h]], '#91601e');
  ctx.strokeStyle = '#76471a'; ctx.lineWidth = 2; ctx.strokeRect(x + 7, y + 7, w - 14, h - 14);
  ctx.fillStyle = 'rgba(81,51,18,.16)'; ctx.fillRect(x + 8, y + 8, w - 16, 4);
  ctx.fillRect(x + 8, y + 12, 4, h - 20);
  for (const u of [x + 4, x + w - 4]) for (const v of [y + 4, y + h - 4]) rivet(ctx, u, v);
  text(ctx, 'EMPLOYEE', x + 118, y + 25, 18, C.teal); text(ctx, 'OF THE MONTH', x + 118, y + 46, 18, C.teal); text(ctx, '(PLANT DIVISION)', x + 118, y + 66, 12.5, C.red);
  ctx.fillStyle = 'rgba(97,46,12,.26)'; ctx.beginPath(); ctx.arc(x + 35, y + 41, 17, 0, 7); ctx.fill();
  ctx.fillStyle = '#e5ad42'; ctx.beginPath(); ctx.arc(x + 32, y + 38, 17, 0, 7); ctx.fill();
  tomato(ctx, x + 32, y + 38, 14); ctx.fillStyle = C.red; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + 32 + s * 2, y + 54); ctx.lineTo(x + 32 + s * 13, y + 73); ctx.lineTo(x + 32 + s * 2, y + 69); ctx.fill(); }
}

// ---------- plants ----------

/** A tomato plant's leaf: a stalk of toothed leaflets. */
function spray(ctx: Ctx, x: number, y: number, a: number, l: number, rand: () => number) {
  const ux = Math.cos(a), uy = Math.sin(a);
  // One pooled shadow per spray, keeping individual leaf draws cheap.
  ctx.fillStyle = 'rgba(16,49,23,.13)';
  ctx.beginPath(); ctx.ellipse(x + ux * l * 0.56 + 3, y + uy * l * 0.56 + 5, l * 0.57, l * 0.28, a, 0, 7); ctx.fill();
  ctx.strokeStyle = '#3c7a3a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + ux * l, y + uy * l); ctx.stroke();
  for (let k = 1; k <= 3; k++) for (const s of [-1, 1]) leaf(ctx, x + ux * l * k * 0.27, y + uy * l * k * 0.27, a + s * (0.9 - k * 0.1), l * (0.62 - k * 0.07), l * 0.17, GREENS[Math.floor(rand() * 5)]);
  leaf(ctx, x + ux * l * 0.85, y + uy * l * 0.85, a, l * 0.5, l * 0.18, GREENS[Math.floor(rand() * 5)]);
}
/** Vines up a wall, each from (x0, y0) wandering to (x1, y1), in leaf, with tomatoes (listed in `out`, drawn later, unlit). */
function vines(ctx: Ctx, rand: () => number, runs: number[][], out: Tomato[]) {
  ctx.lineCap = 'round'; const leaves: (() => void)[] = [];
  for (const [x0, y0, x1, y1] of runs) {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 22); let px = x0, py = y0; const s = rand() * 9;
    for (let k = 1; k <= n; k++) {
      const t = k / n, up = Math.min(1, t * 1.5), x = x0 + (x1 - x0) * t + Math.sin(t * 9 + s) * 12, y = y0 + (y1 - y0) * (up * (2 - up)) + Math.sin(t * 13 + s) * 16, w = 13 * (1 - t) + 3;
      ctx.strokeStyle = 'rgba(16,36,20,0.4)'; ctx.lineWidth = w + 3; ctx.beginPath(); ctx.moveTo(px + 3, py + 4); ctx.lineTo(x + 3, y + 4); ctx.stroke();
      ctx.strokeStyle = '#4a7a36'; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke(); ctx.strokeStyle = 'rgba(170,220,110,0.5)'; ctx.lineWidth = w * 0.3; ctx.beginPath(); ctx.moveTo(px, py - w * 0.2); ctx.lineTo(x, y - w * 0.2); ctx.stroke();
      const a = rand() * Math.PI * 2, l = 24 + rand() * 20; leaves.push(() => spray(ctx, x, y, a, l, rand)); if (rand() < 0.75) leaves.push(() => spray(ctx, x, y, a + 2 + rand(), l * 0.85, rand));
      if (k % 4 === 2 && rand() < 0.85) { const r = 9 + rand() * 9 + (1 - t) * 6, q = { x: x + (rand() - 0.5) * 20, y: y + 14 + r, r }; if (out.every((o) => Math.hypot(o.x - q.x, o.y - q.y) > o.r + q.r + 4)) out.push(q); }
      px = x; py = y;
    }
  }
  leaves.forEach((f) => f());
}

/** The heart of it: a burst bathtub of a planter in the corner, stems thick as an arm, the biggest tomatoes. */
function paintPlant(rand: () => number) {
  const fw = 2.3, fh = 1.9, tall = 250, pad = 64, s = standing(fw, fh, tall, pad), { ctx, P } = s;
  const r2 = canvas(s.c.width, s.c.height), at: Tomato[] = [];
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(...P(fw / 2, fh / 2), 120, 66, 0.1, 0, Math.PI * 2); ctx.fill();
  box(ctx, P, 0.15, 0.15, fw - 0.15, fh - 0.15, 0, 46, ['#4a3626', '#e6dfc6', '#b8b094']);
  box(ctx, P, 0.1, 0.1, fw - 0.1, fh - 0.1, 40, 50, ['#4a3626', C.gold, '#b07a28']);
  for (let n = 0; n < 26; n++) { const [x, y] = P(0.2 + rand() * (fw - 0.4), fh - 0.15, rand() * 38); ctx.fillStyle = `rgba(80,128,66,${0.3 + rand() * 0.4})`; ctx.beginPath(); ctx.arc(x, y, 2 + rand() * 7, 0, Math.PI * 2); ctx.fill(); }
  const [cx, cy] = P(fw / 2, fh / 2, 46); ctx.strokeStyle = '#3a2a1c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(...P(1.5, fh - 0.15, 40)); ctx.lineTo(...P(1.6, fh - 0.15, 18)); ctx.lineTo(...P(1.5, fh - 0.15, 2)); ctx.stroke(); // the crack it's made
  ctx.lineCap = 'round'; const tips: Pt[] = [];
  for (const [dx, dy, w, bend] of [[-70, -170, 20, -50], [30, -205, 24, 30], [86, -150, 18, 60], [-20, -120, 22, -18], [-112, -92, 14, -50], [118, -78, 13, 50]]) {
    const q = (t: number): Pt => { const u = 1 - t; return [cx + 2 * u * t * bend + t * t * dx, cy + 2 * u * t * dy * 0.7 + t * t * dy]; };
    for (let t = 0; t < 1; t += 0.04) { const a = q(t), b = q(t + 0.05), l = w * (1 - t * 0.65); ctx.strokeStyle = '#2c5426'; ctx.lineWidth = l + 4; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke(); }
    for (let t = 0; t < 1; t += 0.04) { const a = q(t), b = q(t + 0.05), l = w * (1 - t * 0.65); ctx.strokeStyle = '#5a8e3e'; ctx.lineWidth = l; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke(); ctx.strokeStyle = 'rgba(190,232,130,0.5)'; ctx.lineWidth = l * 0.25; ctx.beginPath(); ctx.moveTo(a[0] - l * 0.2, a[1]); ctx.lineTo(b[0] - l * 0.2, b[1]); ctx.stroke(); if (t > 0.3) tips.push(a); }
  }
  for (const [x, y] of tips) for (let k = 0; k < 2; k++) spray(ctx, x, y, rand() * Math.PI * 2, 30 + rand() * 26, rand);
  for (const [dx, dy, r] of [[-64, -96, 30], [14, -70, 36], [84, -92, 27], [-18, -160, 24], [60, -150, 20], [-104, -44, 20], [122, -40, 18], [34, -26, 22], [-40, -30, 19]]) { const x = cx + dx, y = cy + dy; tomato(r2.ctx, x, y, r); at.push({ x, y, r }); }
  return { s, red: r2.c, at };
}

/** A trough of plants: 0 lettuces, 1 beans up strings, 2 a glowing sort of squash. */
function paintTrough(rand: () => number, kind: number, bear = false) {
  const { w, d, h, tall } = TROUGH, s = standing(w, d, tall, 12), { ctx, P } = s;
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; poly(ctx, [P(0, d, 0), P(w, d, 0), P(w, d + 0.1, 0), P(0, d + 0.1, 0)], 'rgba(0,0,0,0.3)');
  box(ctx, P, 0, 0, w, d, 0, h, ['#e8e2ca', '#d8d2b8', '#a39d84']);
  poly(ctx, [P(0, d, h - 9), P(w, d, h - 9), P(w, d, h - 4), P(0, d, h - 4)], C.gold);
  poly(ctx, [P(0.07, 0.08, h), P(w - 0.07, 0.08, h), P(w - 0.07, d - 0.08, h), P(0.07, d - 0.08, h)], '#3c2c20');
  for (let n = 0; n < 60; n++) { const [x, y] = P(rand() * w, d, rand() ** 2 * h * 0.7); ctx.fillStyle = `rgba(80,128,66,${0.2 + rand() * 0.4})`; ctx.beginPath(); ctx.arc(x, y, 1 + rand() * 4, 0, Math.PI * 2); ctx.fill(); }
  for (let u = 0.3; u < w - 0.1; u += 1.35) { const [x, y] = P(u, d, 15); ctx.save(); ctx.transform(1, HH / HW, 0, 1, x, y); ctx.fillStyle = '#f4ecd4'; ctx.fillRect(-2, -7, 44, 13); text(ctx, bear && u > 2.9 ? 'BEAR' : ['LETTUCE', 'BEANS', 'DO NOT LICK'][kind], 20, 0, kind === 2 ? 6 : 8, kind === 2 ? C.red : C.teal); ctx.restore(); }
  const spots: [number, number][] = []; for (let u = 0.28; u < w - 0.15; u += kind === 1 ? 0.3 : 0.4) for (const v of [0.24, 0.6]) spots.push([u + (rand() - 0.5) * 0.08, v]);
  if (bear) for (let k = spots.length; k--;) if (Math.abs(spots[k][0] - BEAR.u) < 0.3 && spots[k][1] > 0.4) spots.splice(k, 1); // (his place)
  for (const [u, v] of spots.sort((a, b) => a[0] + a[1] - b[0] - b[1])) {
    const [x, y] = P(u, v, h);
    if (kind === 0) for (let k = 0; k < 13; k++) { const a = -Math.PI + (k / 12) * Math.PI, l = 13 + rand() * 9; leaf(ctx, x, y, a, l, 6, ['#8fd060', '#6ab84e', '#a8e070', '#57a048'][k % 4]); }
    else if (kind === 1) { const t = 58 + rand() * 14; ctx.strokeStyle = 'rgba(240,232,200,0.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - t); ctx.stroke(); for (let k = 0; k < 9; k++) leaf(ctx, x, y - (k / 9) * t, rand() * Math.PI * 2, 10 + rand() * 8, 4.5, GREENS[k % 5]); }
    else { for (let k = 0; k < 7; k++) leaf(ctx, x, y - 4, -Math.PI + (k / 6) * Math.PI, 17 + rand() * 9, 8, GREENS[(k + 2) % 5]); if (rand() < 0.6) { const g = ctx.createRadialGradient(x - 2, y - 8, 1, x, y - 6, 9); g.addColorStop(0, '#fbffd0'); g.addColorStop(1, '#a8e040'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y - 5, 9, 7, 0, 0, Math.PI * 2); ctx.fill(); } }
  }
  // The grow lamp: violet tubes under a tin hood, on a post at each end.
  const mid = d / 2, tin: [string, string, string] = ['#7d9c90', '#54746a', '#3c5a50'];
  for (const u of [0.05, w - 0.12]) box(ctx, P, u, mid - 0.035, u + 0.07, mid + 0.035, h, LAMP_Z, tin);
  box(ctx, P, 0.08, mid - 0.1, w - 0.08, mid + 0.1, LAMP_Z - 4, LAMP_Z, ['#e0b0ff', '#f8e0ff', '#d8a8f8']);
  box(ctx, P, 0, mid - 0.13, w, mid + 0.13, LAMP_Z, LAMP_Z + 6, tin); poly(ctx, [P(0, mid + 0.13, LAMP_Z + 5), P(w, mid + 0.13, LAMP_Z + 5), P(w, mid + 0.13, LAMP_Z + 6), P(0, mid + 0.13, LAMP_Z + 6)], '#c0d8cc');
  return s;
}
