import Phaser from 'phaser';
import { C, decal, text } from './decor';
import { HH, HW, iso } from './iso';
import { type Pt, box, canvas, poly, put, rng, standing } from './draw';
import { cutWest } from './doors';
import { audio, environment, pensionSound, soundOn } from './sound';
import type { BunkerScene } from './BunkerScene';
import { type RoomContent, doorOn } from './rooms';
import { SavingsCounter } from './savings';
import { Aside } from './aside';
import { garland } from './christmas';
import { CHRISTMAS } from './season';
import { type Ornament, SHELF_TOP, paintArmchair, paintBear, paintBench, paintCalendar, paintGrey, paintLocked, paintOrnament, paintPins, paintPlant, paintRegister, paintRota, paintSavings, paintShelf, paintSuit, paintSteam, paintTea } from './pensionThings';

// The Pension Office: a quiet, cosy old savings office, warm and a little sleepy. Worn
// herringbone wood under a long faded green runner; dark wood panelling below, faded
// mustard wallpaper with a small atom pattern above (peeling here and there, neatly taped
// back; bare bunker steel where a panel is missing), the gold stripe between. Green-shaded
// bank lamps and wall lamps. A false window with a sunny landscape painted on it, lit from
// behind, its paint flaking to show a glowing green ruined skyline underneath.
//
// The landmark: the brass seniority clock on the back wall, showing time served, marked
// DAY 0 · 1x to DAY 28 · 3x, its pendulum swinging slowly (a soft tick with the sound on):
// PATIENCE IS PAID. Walls of small numbered brass drawers either side, one a little open
// with a bottle cap showing. In front of the clock stands the savings counter
// (src/savings.ts). The furniture is drawn in src/pensionThings.ts: it keeps to the walls and the
// front right corner, clear of the runner, the staff's stop on it and Doris's way to the desk.
// The vault's door, a heavy square bank door (src/doors.ts), is in the left wall.

const FT = 70, U = 100;
const W = 11, H = 9, WALL_H = 280; // snug
const CLOCK = { gx: 5.5, tiles: 2.8, dial: 186, r: 66, pivot: 112, len: 38 };
/** The drawer banks, right up against the clock's case either side. */
const DRAWERS = [[0.55, 4.0], [7.0, 10.45]] as const;
/** Brass picture lamps on the drawer banks' crowns (ne, along the wall) and a wall lamp (nw). */
const SCONCES = { ne: [3.55, 7.45], nw: [7.75], up: 196, crown: 256 };
const WINDOW = { gy: 1.9, tiles: 2.3, lo: 96, hi: 222 };
const RUNNER = { gy: 5.6, half: 0.62 };

/** The waiting bench (the bear has its far end), the armchairs, the tea table on its rug, the plant. */
const BENCH = { gx: 8.0, gy: 0.12, w: 2.0, h: 0.5 };
const CHAIR_A = { gx: 6.35, gy: 7.75, w: 0.85, h: 0.9 }, CHAIR_B = { gx: 7.87, gy: 7.0, w: 0.9, h: 0.85 };
// (Tile centres 7.5,7.5 and 7.5,8.5 stay free: he finds his way along those.)
const TEA = { gx: 8.02, gy: 8.25, w: 0.6 };
const PLANT = { gx: 9.95, gy: 7.85, w: 0.6 };
/** The desk, and what lies on it (its top is 52 px up). */
const DESK = { gx: 0.12, gy: 7.15, w: 0.85, h: 1.8, top: 52 };
/** The shelf under the window; the five things along it, left of the window's far side first. */
const SHELF = { gx: 0.08, gy: 0.65, w: 0.5, h: 2.5 };
const ORNAMENTS: { id: Ornament; name: string; line: string }[] = [
  { id: 'radio', name: 'Radio', line: 'Light music. Mostly light.' },
  { id: 'jug', name: 'Jug', line: 'Empty. It rings nicely.' },
  { id: 'gnome', name: 'Gnome', line: 'He has seen the garden.' },
  { id: 'brick', name: 'Brick', line: 'Part of the original outside.' },
  { id: 'bottle', name: 'Bottle', line: 'Vintage. Still fizzing.' },
];
/** The order on the dusting rota, and the note each one gives: in order, it's a tune. */
const ROTA: Ornament[] = ['gnome', 'radio', 'bottle', 'jug', 'brick'];
const NOTES: Record<Ornament, number> = { gnome: 392, radio: 494, bottle: 587, jug: 659, brick: 784 };
/** The locked drawer and the hairpins beside it (along the clock's wall, px up it); the open one. */
const LOCKED = { gx: 2.48, up: 98 }, PINS = { gx: 3.08, up: 92 }, OPEN = { gx: 8.52, up: 118 };
const CALENDAR = { gy: 8.45, up: 152 }, SUIT = { gy: 3.72, up: 108 };

const BEAR_SAYS = ['He was told it wouldn’t be long.', 'Ticket number 2. They are still serving number 1.', 'He had a full beard when he arrived. It was brown.'];
const TEA_SAYS = ['Still warm. Nobody has made any since spring.', 'Glow-leaf blend. You can read by it.', 'One biscuit left. It has seniority.'];
const REGISTER_SAYS = ['Birthdays, in Doris’s best handwriting. One candle. It is shared.', 'Next birthday: Len. He has asked for daylight. Noted.'];
const CALENDAR_SAYS = ['23 October. It has been a long one.', 'The rest of the year is still on the pad.'];
const LOCK_SAYS = ['A hairpin bends.', 'Another hairpin bends. Nearly, probably.', 'Click. Inside: more hairpins.'];

export class Pension implements RoomContent {
  private dustMotes: Phaser.GameObjects.Image[] = [];
  private vaultCentre = { x: 0, y: 0 };
  private vaultGlint!: Phaser.GameObjects.Image;
  private pendulum!: Phaser.GameObjects.Image;
  private lastSide = 0;
  private counter!: SavingsCounter;
  private aside!: Aside;
  private steam: Phaser.GameObjects.Image[] = [];
  private pot = { x: 0, y: 0 };
  private leaves!: Phaser.GameObjects.Image;
  private ornaments = new Map<Ornament, { img: Phaser.GameObjects.Image; y: number; hop: number }>();
  /** How much of the rota has been done, in order. */
  private dusted = 0;
  private grey!: Phaser.GameObjects.Image;
  private daylight!: Phaser.GameObjects.Image;
  /** The painting: seconds left of the other view, and of a flicker. */
  private outage = 0;
  private flicker = 0;
  private lock!: Phaser.GameObjects.Image;
  private lockOpen = 0;
  private picks = 0;

  *build(scene: BunkerScene): Generator<void, void> {
    const rand = rng(83), room = scene.room, vd = doorOn(room.id, 'west')!;
    this.aside = new Aside(scene);
    put(scene, 'penFloor', paintFloor(rng(5)));
    scene.add.image(iso(0, H).x, 0, 'penFloor').setOrigin(0, 0).setDepth(-10000).setPipeline('Light2D');
    yield;

    // The false window's painting, lit from behind (unlit: it glows).
    decal(scene, 'penView', 'nw', WINDOW.tiles, WINDOW.hi - WINDOW.lo, (ctx, w, h) => paintView(ctx, w, h, rng(29)));
    scene.onWall('penView', 'nw', WINDOW.gy, (WINDOW.lo + WINDOW.hi) / 2).setDepth(-4999).resetPipeline();
    // And what it covers, which nobody is meant to see.
    decal(scene, 'penGrey', 'nw', WINDOW.tiles, WINDOW.hi - WINDOW.lo, (ctx, w, h) => paintGrey(ctx, w, h, rng(31)));
    this.grey = scene.onWall('penGrey', 'nw', WINDOW.gy, (WINDOW.lo + WINDOW.hi) / 2).setDepth(-4998.9).setVisible(false);
    this.grey.resetPipeline();

    yield;
    decal(scene, 'penWallNE', 'ne', W, WALL_H, (ctx, w, h) => {
      paintWall(ctx, w, h, rand, []);
      for (const [a, b] of DRAWERS) drawerBank(ctx, a * FT, b * FT, h, rand, a > 5);
      paintClock(ctx, CLOCK.gx * FT, h, rand);
      for (const gx of SCONCES.ne) pictureLamp(ctx, gx * FT, h - SCONCES.crown);
      // Christmas, along the drawers' crowns. The clock doesn't take part.
      if (CHRISTMAS) for (const [a, b] of DRAWERS) { ctx.save(); ctx.translate(a * FT, h - 252); garland(ctx, (b - a) * FT, 2); ctx.restore(); }
    });
    yield;
    decal(scene, 'penWallNW', 'nw', H, WALL_H, (ctx, w, h) => {
      paintWall(ctx, w, h, rand, [H - 3.4]); // (flat x, in tiles: a panel missing at gy 3.4)
      // The false window's frame: it's a window, honestly.
      const cx = (H - WINDOW.gy) * FT, hw = WINDOW.tiles * FT / 2, y0 = h - WINDOW.hi, y1 = h - WINDOW.lo;
      ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = '#000'; ctx.fillRect(cx - hw, y0, hw * 2, y1 - y0); ctx.restore();
      const left = cx-hw-10, right = cx+hw+10;
      poly(ctx,[[left-9,y0-20],[right-9,y0-20],[right,y0-10],[left,y0-10]],'#aa7040');
      poly(ctx,[[left-9,y0-20],[left,y0-10],[left,y1+9],[left-9,y1-1]],'#321a0b');
      ctx.fillStyle='#532c17'; ctx.fillRect(left,y0-10,right-left,10);
      ctx.fillRect(left,y0,10,y1-y0); ctx.fillRect(right-10,y0,10,y1-y0);
      ctx.fillStyle='#d69953'; ctx.fillRect(left,y0-10,right-left,2);
      ctx.fillRect(left+1,y0-8,2,y1-y0+8); ctx.fillRect(right-9,y0,2,y1-y0);
      ctx.fillStyle='#28160d'; ctx.fillRect(left+7,y0-3,right-left-14,3);
      ctx.fillRect(left+7,y0,3,y1-y0);
      poly(ctx,[[left-5,y1],[right,y1],[right+8,y1+9],[left+3,y1+9]],'#b77c40');
      ctx.fillStyle='#442110'; ctx.fillRect(left+3,y1+9,right-left+5,8);
      ctx.fillStyle='#efb65f'; ctx.fillRect(left+3,y1+9,right-left+5,2);
      ctx.fillStyle='#291709'; ctx.fillRect(cx-53,y1+19,106,16);
      ctx.fillStyle='#efdab0'; ctx.fillRect(cx-51,y1+20,102,12);
      text(ctx,'SCENIC VIEW · DO NOT OPEN',cx,y1+26,5.7,'#422313');
      // The vault's doorway: cut, then its frame, thick square steel with bolts.
      cutWest(ctx, room, h, vd.h);
      vaultFrame(ctx, (H - vd.at) * FT, vd.half * FT, h, vd.h!, rand);
      for (const gy of SCONCES.nw) sconce(ctx, (H - gy) * FT, h - SCONCES.up);
    });
    yield;
    scene.add.image(0, -WALL_H, 'penWallNE').setOrigin(0, 0).setDepth(-5000).setPipeline('Light2D');
    scene.add.image(iso(0, H).x, -WALL_H, 'penWallNW').setOrigin(0, 0).setDepth(-5000).setPipeline('Light2D');

    // Floating dust catches the sconce and the light from the false window.
    // Reuse the existing soft glow. No emitters or per-frame textures.
    for (let i = 0; i < 14; i++) {
      this.dustMotes.push(scene.add.image(0,0,'glow').setDepth(-4938).setTint(0xffebad)
        .setBlendMode(Phaser.BlendModes.ADD).setScale(.024 + i % 3 * .006).setAlpha(0));
    }
    const door = iso(0,vd.at);
    this.vaultGlint = scene.add.image(door.x,door.y - vd.h! - 42,'glow')
      .setDepth(-4939).setTint(0xffde8e).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
    this.vaultCentre = { x: this.vaultGlint.x, y: this.vaultGlint.y };

    // The clock's pendulum, behind the glass of its case.
    put(scene, 'penPendulum', paintPendulum());
    const pv = iso(CLOCK.gx, 0);
    this.pendulum = scene.add.image(pv.x, pv.y - CLOCK.pivot, 'penPendulum').setOrigin(0.5, 0.03).setDepth(-4949).setPipeline('Light2D');

    yield;
    // A writing desk with a green bank lamp, at the front of the left wall.
    const desk = paintDesk(rng(2));
    put(scene, 'penDesk', desk.c);
    // (Nobody can get behind it, so it's drawn before anyone in front.)
    scene.prop('penDesk', DESK.gx, DESK.gy, DESK.w, DESK.h, { dy: 12, depth: DESK.gx + DESK.gy + 0.7 });
    yield;
    const lampAt = iso(0.55, 7.5);
    scene.addLamp({ x: lampAt.x, y: lampAt.y - 90 }, lampAt, 0xffd890, { radius: 280, intensity: 0.72, pool: 1.25, poolAlpha: 0.09, halo: false, steady: true });
    scene.add.image(lampAt.x + 4, lampAt.y - 82, 'glow').setTint(0xa8ff8a).setBlendMode(Phaser.BlendModes.ADD).setScale(0.22, 0.1).setAlpha(0.55).setDepth(5000);

    this.counter = new SavingsCounter(scene);
    yield;

    this.seating(scene);
    yield;
    this.window(scene);
    yield;
    this.paperwork(scene);
    yield;

    // Light: the wall lamps' green shades, warm under; one warm light on the clock; the
    // window's daylight that isn't.
    for (const gx of SCONCES.ne) { const p = iso(gx, 0), f = iso(gx, 1.4); scene.addLamp({ x: p.x, y: p.y - SCONCES.crown }, f, 0xffcf88, { radius: 340, intensity: 1.15, pool: 1.2, poolAlpha: 0.1, halo: false, steady: true }); }
    for (const gy of SCONCES.nw) { const p = iso(0, gy), f = iso(1.6, gy); scene.addLamp({ x: p.x, y: p.y - SCONCES.up }, f, 0xffcf88, { radius: 320, intensity: 1.0, pool: 1.1, poolAlpha: 0.1, halo: false, steady: true }); }
    for (const [p, up] of [...SCONCES.ne.map((g) => [iso(g, 0), SCONCES.crown + 8] as const), ...SCONCES.nw.map((g) => [iso(0, g), SCONCES.up - 6] as const)])
      scene.add.image(p.x, p.y - up, 'glow').setTint(0xffe2a0).setBlendMode(Phaser.BlendModes.ADD).setScale(0.18, 0.12).setAlpha(0.7).setDepth(-4940);
    const ck = iso(CLOCK.gx, 2.2);
    scene.addLamp({ x: ck.x, y: ck.y - 260 }, ck, 0xffd9a0, { radius: 420, intensity: 1.25, pool: 1.9, poolAlpha: 0.08, halo: false, steady: true });
    const wn = iso(1.5, WINDOW.gy);
    scene.addLamp({ x: wn.x, y: wn.y - 150 }, wn, 0xfff2cc, { radius: 300, intensity: 0.8, pool: 1.2, poolAlpha: 0.08, halo: false, steady: true });
    const wg = iso(0, WINDOW.gy);
    this.daylight = scene.add.image(wg.x + 10, wg.y - 160, 'glow').setTint(0xfff0c0).setBlendMode(Phaser.BlendModes.ADD).setScale(0.9, 0.7).setAlpha(0.22).setDepth(-4940);
    // A gold glow from the vault, through its door.
    const vg = iso(0.6, vd.at);
    scene.addLamp({ x: vg.x, y: vg.y - 90 }, vg, 0xf0b050, { radius: 220, intensity: 0.9, pool: 0.9, poolAlpha: 0.1, halo: false, pulse: true });
    // The east way through, from the corridor: a warm fill so he's easy to see coming in.
    const ef = iso(9.4, 6.4);
    scene.addLamp({ x: ef.x, y: ef.y - 220 }, ef, 0xffe0b0, { radius: 420, intensity: 0.7, pool: 1.5, poolAlpha: 0.05, halo: false, steady: true });
  }

  /** The bench and its bear, the armchairs, the tea, the plant. */
  private seating(scene: BunkerScene) {
    const { aside } = this;
    put(scene, 'penBench', paintBench(BENCH.w, BENCH.h));
    const bench = scene.prop('penBench', BENCH.gx, BENCH.gy, BENCH.w, BENCH.h, { dy: 10, depth: BENCH.gx });
    scene.addSeats('Bench', [bench], { x: 8.6, y: 1.05 }, [0.42, 1.02].map((u) => ({
      x: BENCH.gx + u, y: 0.42, z: 27, face: 'SW' as const, knees: { x: 0, y: 0.34 }, depth: BENCH.gx + u + 1.1, shins: BENCH.gx + u + 1.09 })));
    put(scene, 'penBear', paintBear());
    const bp = iso(BENCH.gx + 1.66, 0.4);
    const bear = scene.add.image(bp.x, bp.y - 24, 'penBear').setOrigin(27 / 56, 66 / 74).setDepth(BENCH.gx + 2.15).setPipeline('Light2D');
    this.says(scene, 'Ticket number 2', [bear], { x: 9.8, y: 1.05 }, 'Say hello', BEAR_SAYS, { gx: BENCH.gx + 1.66, gy: 0.4, up: 100 });

    const chair = (key: string, c: typeof CHAIR_A, turned: boolean, spot: Pt) => {
      put(scene, key, paintArmchair(turned)); put(scene, key + 'Arm', paintArmchair(turned, true));
      const img = scene.prop(key, c.gx, c.gy, c.w, c.h, { dy: 10 }), deep = img.depth;
      const over = scene.add.image(img.x, img.y, key + 'Arm').setOrigin(0.5, 1).setDepth(deep + 0.02).setPipeline('Light2D').setVisible(false);
      scene.addSeats('Armchair', [img], { x: spot[0], y: spot[1] }, [{
        x: c.gx + (turned ? 0.45 : 0.42), y: c.gy + (turned ? 0.42 : 0.45), z: 28, face: turned ? 'SW' : 'SE',
        knees: turned ? { x: 0, y: 0.34 } : { x: 0.34, y: 0 }, depth: deep + 0.01, shins: deep + 0.009, over }]);
    };
    chair('penChairA', CHAIR_A, false, [7.5, 8.15]);
    chair('penChairB', CHAIR_B, true, [7.4, 7.4]);

    put(scene, 'penTea', paintTea(TEA.w));
    const tea = scene.prop('penTea', TEA.gx, TEA.gy, TEA.w, TEA.w, { dy: 10 }), t = iso(TEA.gx + TEA.w / 2, TEA.gy + TEA.w / 2);
    this.pot = { x: t.x + 16, y: t.y - 64 };
    put(scene, 'penSteam', paintSteam());
    for (let i = 0; i < 3; i++) this.steam.push(scene.add.image(this.pot.x, this.pot.y, 'penSteam').setOrigin(.5,1).setBlendMode(Phaser.BlendModes.ADD).setDepth(tea.depth + 0.01).setAlpha(0));
    this.says(scene, 'Tea', [tea], { x: 9.05, y: 8.5 }, 'Have some tea', TEA_SAYS, { gx: TEA.gx + 0.3, gy: TEA.gy + 0.3, up: 92 });
    // Their light: soft, and warm enough to read the paper by.
    const l = iso(7.7, 7.9);
    scene.addLamp({ x: l.x, y: l.y - 200 }, l, 0xffd49a, { radius: 330, intensity: 0.6, pool: 1.4, poolAlpha: 0.07, halo: false, steady: true });

    // And one on the bench, so nobody waits in the dark.
    const w = iso(9.0, 1.3);
    scene.addLamp({ x: w.x, y: w.y - 200 }, w, 0xffdca8, { radius: 300, intensity: 0.7, pool: 1.2, poolAlpha: 0.06, halo: false, steady: true });

    put(scene, 'penPlant', paintPlant(rng(17)));
    const plant = scene.prop('penPlant', PLANT.gx, PLANT.gy, PLANT.w, PLANT.w, { dy: 0 });
    this.leaves = scene.add.image(plant.x, plant.y - 74, 'glow').setTint(0x9dff6a).setBlendMode(Phaser.BlendModes.ADD).setScale(0.5, 0.45).setAlpha(0.16).setDepth(plant.depth + 0.01);
  }

  /** The shelf under the sunny window. Dusted in the rota's order, its things show what the painting is for. */
  private window(scene: BunkerScene) {
    put(scene, 'penShelf', paintShelf(SHELF.w, SHELF.h));
    scene.prop('penShelf', SHELF.gx, SHELF.gy, SHELF.w, SHELF.h, { dy: 10, depth: 0.7 });
    ORNAMENTS.forEach((o, i) => {
      const gy = SHELF.gy + 0.25 + i * 0.5, p = iso(SHELF.gx + 0.28, gy), key = 'pen-' + o.id;
      put(scene, key, paintOrnament(o.id));
      const img = scene.add.image(p.x, p.y - SHELF_TOP, key).setOrigin(0.5, 44 / 48).setDepth(0.71 + i * 0.01).setPipeline('Light2D');
      this.ornaments.set(o.id, { img, y: img.y, hop: 0 });
      scene.interact.add({
        name: o.name, kind: 'object', shapes: [img], reach: 0.6, spot: () => ({ x: 1.05, y: gy }),
        prompt: () => 'E · Dust it', verb: () => 'Dust', quiet: () => this.aside.speaks(o.id), use: () => this.dust(o, gy),
      });
    });
  }

  private dust(o: (typeof ORNAMENTS)[number], gy: number) {
    this.ornaments.get(o.id)!.hop = 0.3;
    note(NOTES[o.id]);
    if (this.outage > 0) return;
    this.dusted = ROTA[this.dusted] === o.id ? this.dusted + 1 : ROTA[0] === o.id ? 1 : 0;
    if (this.dusted === ROTA.length) {
      this.dusted = 0; this.outage = 7;
      pensionSound()?.outage();
      this.aside.say('view', 'Scenic view will resume shortly.', 0, WINDOW.gy, WINDOW.hi + 22);
      return;
    }
    // Each one in its turn, and the daylight thinks about it.
    if (this.dusted) this.flicker = 0.28;
    this.aside.say(o.id, o.line, SHELF.gx + 0.28, gy, SHELF_TOP + 58);
  }

  /** The desk's register and rota, the calendar over it; the drawers; the suit. */
  private paperwork(scene: BunkerScene) {
    const deskDepth = DESK.gx + DESK.gy + 0.7;
    put(scene, 'penRegister', paintRegister());
    // (standing()'s origin: its far corner is at fh * HW + pad across, tall + pad down.)
    const rp = iso(DESK.gx + 0.16, DESK.gy + 0.52), register = scene.add.image(rp.x - 0.95 * HW - 8, rp.y - DESK.top - 38, 'penRegister').setOrigin(0, 0).setDepth(deskDepth + 0.01).setPipeline('Light2D');
    this.says(scene, 'Birthday register', [register], { x: 1.35, y: 7.75 }, 'Read the register', REGISTER_SAYS, { gx: 0.5, gy: 7.95, up: DESK.top + 40 });
    put(scene, 'penRota', paintRota());
    const op = iso(DESK.gx + 0.5, DESK.gy + 1.58), rota = scene.add.image(op.x, op.y - DESK.top, 'penRota').setOrigin(0.5, 46 / 52).setDepth(deskDepth + 0.02).setPipeline('Light2D');
    this.says(scene, 'Dusting rota', [rota], { x: 1.35, y: 8.65 }, 'Read the rota', ['Window shelf, in this order: gnome, radio, bottle, jug, brick. We have asked twice.'], { gx: 0.6, gy: 8.7, up: DESK.top + 54 });
    decal(scene, 'penCalendar', 'nw', 0.8, 78, paintCalendar);
    const calendar = scene.onWall('penCalendar', 'nw', CALENDAR.gy, CALENDAR.up);
    this.says(scene, 'Calendar', [calendar], { x: 1.35, y: 8.2 }, 'Check the date', CALENDAR_SAYS, { gx: 0, gy: CALENDAR.gy, up: CALENDAR.up + 50 });

    decal(scene, 'penSuit', 'nw', 0.8, 134, paintSuit);
    scene.onWall('penSuit', 'nw', SUIT.gy, SUIT.up);

    // The locked drawer. The third hairpin does it; it shuts itself again.
    for (const open of [false, true]) decal(scene, open ? 'penLockOpen' : 'penLock', 'ne', 40 / FT, 38, (ctx, w) => paintLocked(ctx, w, open));
    decal(scene, 'penPins', 'ne', 44 / FT, 34, paintPins);
    this.lock = scene.onWall('penLock', 'ne', LOCKED.gx, LOCKED.up);
    const pins = scene.onWall('penPins', 'ne', PINS.gx, PINS.up);
    scene.interact.add({
      name: 'Drawer 1045', kind: 'object', shapes: [this.lock, pins], reach: 0.9, spot: () => ({ x: 2.7, y: 0.75 }),
      available: () => this.lockOpen <= 0, prompt: () => 'E · Try a hairpin', verb: () => 'Try', quiet: () => this.aside.speaks('lock'),
      use: () => {
        const n = this.picks++ % LOCK_SAYS.length;
        pensionSound()?.pin(n === 2);
        if (n === 2) { this.lockOpen = 5; this.lock.setTexture('penLockOpen'); note(1318, 0.12); } else note(233, 0.1);
        this.aside.say('lock', LOCK_SAYS[n], LOCKED.gx, 0, LOCKED.up + 40);
      },
    });
    decal(scene, 'penSavings', 'ne', 40 / FT, 36, (ctx, w) => paintSavings(ctx, w));
    const cap = scene.onWall('penSavings', 'ne', OPEN.gx, OPEN.up);
    this.says(scene, 'Drawer 4136', [cap], { x: 7.65, y: 0.65 }, 'Look inside', ['One bottle cap. Somebody’s entire retirement.'], { gx: OPEN.gx, gy: 0, up: OPEN.up + 40 }, 0.7);
  }

  /** A thing with something to say, one line after another. */
  private says(scene: BunkerScene, name: string, shapes: Phaser.GameObjects.Image[], spot: { x: number; y: number }, prompt: string, lines: string[], at: { gx: number; gy: number; up: number }, reach = 0.8) {
    let n = 0;
    scene.interact.add({
      name, kind: 'object', shapes, reach, spot: () => spot, prompt: () => 'E · ' + prompt, quiet: () => this.aside.speaks(name),
      use: () => {
        if (lines === TEA_SAYS) pensionSound()?.tea();
        if (name === 'Birthday register' || name === 'Dusting rota' || name === 'Calendar')
          pensionSound()?.paper(at.gx, at.gy);
        this.aside.say(name, lines[n++ % lines.length], at.gx, at.gy, at.up);
      },
    });
  }

  update(dt: number, time: number) {
    this.counter?.update(dt);
    this.aside.update(dt);
    for (let i = 0; i < this.dustMotes.length; i++) {
      const lamp = i < 8;
      const phase = (time / (5300 + i % 5 * 720) + i * .618) % 1;
      const drift = Math.sin(time / 1600 + i * 4) * 7;
      const gy = lamp ? SCONCES.nw[0] : WINDOW.gy;
      const x = -gy * HW + (i % 4 - 1.5) * (lamp ? 10 : 25) + drift + phase * 18;
      const y = gy * HH - (lamp ? SCONCES.up : WINDOW.hi) + 12 + phase * 100;
      this.dustMotes[i].setPosition(x,y).setAlpha(Math.sin(phase * Math.PI) * (lamp ? .82 : .56));
    }
    // A short pass of reflected light across the polished nameplate.
    const pass = Math.min(1, (time % 9400) / 1700);
    const offset = (pass - .5) * 86;
    this.vaultGlint.setPosition(this.vaultCentre.x + offset,
      this.vaultCentre.y - offset * HH / HW)
      .setScale(.075,.16).setAngle(-18).setAlpha(.78 * Math.sin(pass * Math.PI));

    // The tea's steam, three wisps in turn; the plant, breathing.
    this.steam.forEach((s, i) => {
      const k = (time / 3600 + i / 3) % 1;
      s.setPosition(this.pot.x + Math.sin(k * 7 + i) * 4, this.pot.y - k * 25)
        .setScale(.55 + k * .6, .45 + k * .5).setFlipX(i === 1).setAlpha(Math.sin(k * Math.PI) * .52);
    });
    this.leaves.setAlpha(0.15 + 0.05 * Math.sin(time / 1400));
    for (const o of this.ornaments.values()) if (o.hop > 0) { o.hop = Math.max(0, o.hop - dt); o.img.y = o.y - Math.sin((o.hop / 0.3) * Math.PI) * 7; }
    if (this.lockOpen > 0 && (this.lockOpen -= dt) <= 0) this.lock.setTexture('penLock');
    // The painting: a blink for each one right; all five, two blinks and it's gone for a while.
    this.flicker = Math.max(0, this.flicker - dt); this.outage = Math.max(0, this.outage - dt);
    const o = this.outage, off = this.flicker > 0.1 || (o > 0 && !(o > 6.45 && o < 6.75) && !(o > 0.25 && o < 0.5));
    if (this.grey.visible !== off) { this.grey.setVisible(off); this.daylight.setTint(off ? 0x9aa8a0 : 0xfff0c0).setAlpha(off ? 0.1 : 0.22); }
    // Two seconds a swing; a tick at each end.
    const s = Math.sin((time / 1000) * Math.PI);
    this.pendulum.setRotation(s * 0.11);
    const side = s > 0.995 ? 1 : s < -0.995 ? -1 : 0;
    if (side && side !== this.lastSide) tick(side);
    if (side) this.lastSide = side;
  }
}

/** A soft wooden tick. */
function tick(side: number) {
  if (!soundOn()) return;
  const a = audio(); if (!a) return;
  const t = a.currentTime, o = a.createOscillator(), g = a.createGain(), f = a.createBiquadFilter();
  // A low, rounded tick, well under the notes from the shelf.
  o.type = 'triangle'; o.frequency.value = side > 0 ? 580 : 510;
  f.type = 'lowpass'; f.frequency.value = 900;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.005, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
  o.connect(f).connect(g).connect(environment(a)); o.start(t); o.stop(t + 0.08);
}

/** One soft bell note. */
function note(f: number, len = 0.7) {
  if (!soundOn()) return;
  const a = audio(); if (!a) return;
  const t = a.currentTime, o = a.createOscillator(), g = a.createGain();
  o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(environment(a)); o.start(t); o.stop(t + len + 0.02);
}

// ---------- floor ----------

function paintFloor(rand: () => number) {
  const { c, ctx } = canvas((W + H) * HW, (W + H) * HH);
  ctx.setTransform(HW / U, HH / U, -HW / U, HH / U, H * HW, 0);
  // Worn herringbone: columns of short planks, slanting one way then the other.
  ctx.fillStyle = '#6a4426'; ctx.fillRect(0, 0, W * U, H * U);
  const cw = 34, pw = 12;
  for (let col = 0; col * cw < W * U; col++) {
    ctx.save(); ctx.beginPath(); ctx.rect(col * cw, 0, cw, H * U); ctx.clip();
    const dir = col % 2 ? 1 : -1;
    for (let k = -40; k * pw < H * U + 60; k++) {
      const y = k * pw * 1.42, v = rand() * 22 - 11, worn = Math.abs((y / U) - RUNNER.gy) < 2.6 ? 10 : 0;
      ctx.fillStyle = `rgb(${120 + v + worn},${78 + v * 0.8 + worn * 0.8},${44 + v * 0.5 + worn * 0.4})`;
      ctx.beginPath(); ctx.moveTo(col * cw, y); ctx.lineTo(col * cw + cw, y + dir * cw); ctx.lineTo(col * cw + cw, y + dir * cw + pw * 1.42 - 1.2); ctx.lineTo(col * cw, y + pw * 1.42 - 1.2); ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = 'rgba(40,22,10,0.5)'; ctx.fillRect(col * cw, 0, 1, H * U);
  }
  // Wax gone dull where people walk, scuffs, the odd dark knot.
  for (let n = 0; n < 900; n++) { ctx.fillStyle = `rgba(230,200,150,${rand() * 0.05})`; ctx.fillRect(rand() * W * U, rand() * H * U, 3 + rand() * 24, 1); }
  for (let n = 0; n < 60; n++) { ctx.fillStyle = 'rgba(40,20,8,0.35)'; ctx.beginPath(); ctx.ellipse(rand() * W * U, rand() * H * U, 2 + rand() * 2, 1.2, 0, 0, Math.PI * 2); ctx.fill(); }
  // The long faded green runner, the vault's door to the corridor.
  const y0 = (RUNNER.gy - RUNNER.half) * U, y1 = (RUNNER.gy + RUNNER.half) * U, x0 = 0.35 * U, x1 = W * U;
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x0 + 4, y0 + 4, x1 - x0, y1 - y0);
  ctx.fillStyle = '#4c6a4a'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  ctx.fillStyle = '#3a5438'; ctx.fillRect(x0, y0 + 8, x1 - x0, 6); ctx.fillRect(x0, y1 - 14, x1 - x0, 6);
  ctx.fillStyle = '#a8904a'; ctx.fillRect(x0, y0 + 16, x1 - x0, 2); ctx.fillRect(x0, y1 - 18, x1 - x0, 2);
  for (let x = x0 + 30; x < x1 - 20; x += 60) { ctx.fillStyle = 'rgba(168,144,74,0.5)'; ctx.beginPath(); ctx.moveTo(x, (y0 + y1) / 2 - 12); ctx.lineTo(x + 12, (y0 + y1) / 2); ctx.lineTo(x, (y0 + y1) / 2 + 12); ctx.lineTo(x - 12, (y0 + y1) / 2); ctx.fill(); }
  const fade = ctx.createLinearGradient(0, y0, 0, y1); fade.addColorStop(0, 'rgba(200,200,160,0)'); fade.addColorStop(0.5, 'rgba(200,200,160,0.2)'); fade.addColorStop(1, 'rgba(200,200,160,0)');
  ctx.fillStyle = fade; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  for (let x = x0; x < x0 + 14; x += 3) { ctx.fillStyle = '#a89a70'; ctx.fillRect(x - 10, y0 + rand() * (y1 - y0), 8, 1); } // its fringe
  for (let y = y0 + 2; y < y1; y += 4) { ctx.fillStyle = '#b8a880'; ctx.fillRect(x0 - 8 - rand() * 4, y, 8, 1.2); }
  // A braided rug under the armchairs, wound round and round out of old uniforms.
  const rx = 7.72 * U, ry = 8.02 * U, rings = ['#5a2a1c', '#a34a30', '#c79a55', '#3f6a58', '#d8c79a', '#8a3a26', '#2f5548', '#c79a55'];
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(rx + 4, ry + 4, 152, 90, 0, 0, Math.PI * 2); ctx.fill();
  rings.forEach((col, i) => { const k = 1 - i / rings.length; ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(rx, ry, 70 + 80 * k, 8 + 80 * k, 0, 0, Math.PI * 2); ctx.fill(); });
  // Alternating light and dark strands follow each coil.
  for (let i=0;i<rings.length;i++) {
    const k=1-(i+.5)/rings.length;
    for (const side of [-1,1]) {
      ctx.beginPath(); ctx.ellipse(rx,ry,70+80*k+side*2,8+80*k+side*2,0,0,Math.PI*2);
      ctx.setLineDash([5,4]); ctx.lineDashOffset=side*2; ctx.lineWidth=2.5;
      ctx.strokeStyle=side>0?'rgba(35,13,6,.38)':'rgba(255,225,154,.36)'; ctx.stroke();
    }
  }
  ctx.setLineDash([]); ctx.lineDashOffset=0;
  // Skirting shadows.
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(0, 0, W * U, 12); ctx.fillRect(0, 0, 12, H * U);
  return c;
}

// ---------- walls ----------

function paintWall(ctx: CanvasRenderingContext2D, w: number, h: number, rand: () => number, bare: number[]) {
  const dado = 112;
  // Faded mustard wallpaper with a small atom pattern.
  const g = ctx.createLinearGradient(0, 0, 0, h - dado); g.addColorStop(0, '#9c8540'); g.addColorStop(1, '#b89c52');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h - dado);
  ctx.strokeStyle = 'rgba(110,84,30,0.45)'; ctx.fillStyle = 'rgba(110,84,30,0.55)'; ctx.lineWidth = 0.8;
  for (let y = 14; y < h - dado - 6; y += 26) for (let x = (y / 26) % 2 ? 6 : 19; x < w; x += 26) {
    ctx.beginPath(); ctx.arc(x, y, 1.4, 0, Math.PI * 2); ctx.fill();
    for (const a of [0, 1.05, 2.1]) { ctx.beginPath(); ctx.ellipse(x, y, 6, 2.2, a, 0, Math.PI * 2); ctx.stroke(); }
  }
  // Stripes of fading, water stains.
  for (let x = 0; x < w; x += 52) { ctx.fillStyle = 'rgba(255,240,200,0.04)'; ctx.fillRect(x, 0, 1.5, h - dado); }
  for (let n = 0; n < w / 160; n++) { const x = rand() * w, s = ctx.createLinearGradient(0, 0, 0, 120); s.addColorStop(0, 'rgba(90,64,24,0.25)'); s.addColorStop(1, 'rgba(90,64,24,0)'); ctx.fillStyle = s; ctx.fillRect(x, 0, 18 + rand() * 30, 80 + rand() * 50); }
  // Peeling corners, neatly taped back.
  for (let n = 0; n < w / 240; n++) {
    const x = 40 + rand() * (w - 80), y = 40 + rand() * (h - dado - 100);
    ctx.fillStyle = '#5a5a50'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 26, y); ctx.lineTo(x, y + 30); ctx.fill();
    ctx.fillStyle = '#e0d2a8'; ctx.beginPath(); ctx.moveTo(x + 26, y); ctx.lineTo(x + 12, y + 20); ctx.lineTo(x, y + 30); ctx.fill();
    ctx.save(); ctx.translate(x + 15, y + 12); ctx.rotate(-0.7); ctx.fillStyle = 'rgba(240,232,200,0.75)'; ctx.fillRect(-12, -3.5, 24, 7); ctx.restore();
  }
  // The gold stripe, the panelling under it, the skirting.
  ctx.fillStyle = C.gold; ctx.fillRect(0, h - dado - 10, w, 10); ctx.fillStyle = 'rgba(255,240,200,0.4)'; ctx.fillRect(0, h - dado - 10, w, 2);
  ctx.fillStyle = '#3e2414'; ctx.fillRect(0, h - dado, w, dado);
  const pw = 70;
  for (let x = 0; x < w; x += pw) {
    const missing = bare.some((b) => Math.abs(b * FT - (x + pw / 2)) < pw / 2);
    if (missing) {
      ctx.fillStyle = '#4a5654'; ctx.fillRect(x + 6, h - dado + 8, pw - 12, dado - 26);
      for (let yy = h - dado + 14; yy < h - 20; yy += 16) for (const xx of [x + 11, x + pw - 11]) { ctx.fillStyle = '#2a3230'; ctx.beginPath(); ctx.arc(xx, yy, 2, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = 'rgba(130,62,22,0.35)'; ctx.fillRect(x + 20, h - dado + 30, 14, 30);
      ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(x + 6, h - dado + 8, pw - 12, 4);
      continue;
    }
    ctx.fillStyle = '#4e2e1a'; ctx.fillRect(x + 8, h - dado + 10, pw - 16, dado - 30);
    ctx.fillStyle = 'rgba(255,200,140,0.12)'; ctx.fillRect(x + 8, h - dado + 10, pw - 16, 2); ctx.fillRect(x + 8, h - dado + 10, 2, dado - 30);
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x + 8, h - 22, pw - 16, 2);
    for (let n = 0; n < 4; n++) { ctx.fillStyle = 'rgba(30,14,6,0.35)'; ctx.fillRect(x + 12 + rand() * (pw - 24), h - dado + 14, 1, dado - 38); }
  }
  ctx.fillStyle = '#24140a'; ctx.fillRect(0, h - 14, w, 14);
  ctx.fillStyle = '#5a3a20'; ctx.fillRect(0, 0, w, 9); ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(0, 9, w, 3);
}

/** A brass picture lamp on a drawer bank's crown: a short arm, a long green shade pointing down. */
function pictureLamp(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = '#b8892e'; ctx.fillRect(x - 3, y + 6, 6, 10); ctx.fillRect(x - 1.5, y - 2, 3, 10);
  ctx.fillStyle='#1b3425'; ctx.fillRect(x-24,y-2,48,7);
  ctx.fillStyle = '#1e6a36'; ctx.beginPath(); ctx.moveTo(x - 24, y + 2); ctx.quadraticCurveTo(x, y - 12, x + 24, y + 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle='#407552'; ctx.fillRect(x-24,y-2,48,3);
  ctx.fillStyle='#142a20'; ctx.fillRect(x+17,y-2,7,6);
  ctx.fillStyle = 'rgba(200,255,190,0.4)'; ctx.fillRect(x - 15, y - 4, 12, 2);
  ctx.fillStyle = '#fff0b8'; ctx.fillRect(x - 21, y + 1, 42, 2.5);
}

/** A green-shaded wall lamp. */
function sconce(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save(); ctx.translate(x,y);
  // The plate stays on the wall. A bent arm carries the glass out over the desk.
  ctx.fillStyle='rgba(31,15,6,.42)'; ctx.fillRect(-13,-13,18,35);
  ctx.fillStyle='#543318'; ctx.fillRect(-12,-15,16,34);
  ctx.fillStyle='#d7a052'; ctx.fillRect(-10,-14,12,30);
  ctx.fillStyle='#67471e'; ctx.fillRect(-8,-11,8,24);
  ctx.fillStyle='#ffdc7b'; ctx.fillRect(-6,-7,5,14);
  poly(ctx,[[-6,2],[7,11],[10,8],[-5,-4]],'#854811');
  poly(ctx,[[-5,-4],[10,8],[12,6],[-2,-7]],'#ffe298');
  ctx.translate(7,5); ctx.transform(1,.34,0,1,0,0);
  const spill=ctx.createLinearGradient(0,0,0,93);
  spill.addColorStop(0,'rgba(255,234,142,.46)'); spill.addColorStop(1,'rgba(255,211,84,0)');
  poly(ctx,[[-16,0],[16,0],[52,93],[-28,93]],'rgba(255,219,120,.025)');
  ctx.fillStyle=spill; ctx.fill();
  const glass=ctx.createLinearGradient(-20,0,20,0);
  glass.addColorStop(0,'#082b20'); glass.addColorStop(.32,'#66b877');
  glass.addColorStop(.58,'#277052'); glass.addColorStop(1,'#102e26');
  ctx.beginPath(); ctx.moveTo(-21,0); ctx.quadraticCurveTo(-19,-18,-8,-20);
  ctx.lineTo(9,-20); ctx.quadraticCurveTo(18,-18,21,0); ctx.closePath();
  ctx.fillStyle=glass; ctx.fill(); ctx.strokeStyle='#142b21'; ctx.lineWidth=1.5; ctx.stroke();
  ctx.fillStyle='#ffd376'; ctx.fillRect(-7,-23,14,4);
  ctx.fillStyle='#b1e899'; ctx.fillRect(-10,-15,3,9);
  for (const [r,dy,col] of [[22,0,'#5c3617'],[21,1,'#e7ac50'],[18,2,'#fff4b6'],[8,4,'#ffffee']] as const) {
    ctx.beginPath(); ctx.ellipse(0,dy,r,4,0,0,Math.PI*2); ctx.fillStyle=col; ctx.fill();
  }
  ctx.restore();
}

/** Walnut cabinets with deep brass drawer fronts and hooded pulls. */
function drawerBank(ctx: CanvasRenderingContext2D, x0: number, x1: number, h: number, rand: () => number, withOpen: boolean) {
  const top = h - 236, bot = h - 14, cw = (x1 - x0 - 12) / Math.round((x1 - x0 - 12) / 30), rh = 24;
  const span = x1 - x0;
  const timber = ctx.createLinearGradient(x1,0,x1+14,0);
  timber.addColorStop(0,'#281509'); timber.addColorStop(.6,'#673b1e'); timber.addColorStop(1,'#3e2011');
  // In wall coordinates the back edge runs up and right. Leave the front
  // in place so both interactive drawers still register with their openings.
  ctx.fillStyle = 'rgba(31,12,4,.5)'; ctx.fillRect(x0+6,top-3,span+12,bot-top+10);
  poly(ctx,[[x1,top],[x1+14,top-16],[x1+14,bot-16],[x1,bot]],'#251306');
  ctx.fillStyle=timber; ctx.fillRect(x1+1,top,12,bot-top-22);
  ctx.fillStyle='#281409'; ctx.fillRect(x0,top,span,bot-top);
  for (const x of [x0,x1-6]) {
    ctx.fillStyle='#8a4f23'; ctx.fillRect(x,top,6,bot-top);
    ctx.fillStyle='#d2924e'; ctx.fillRect(x+1,top,1.5,bot-top);
    ctx.fillStyle='#351a0b'; ctx.fillRect(x+4,top,2,bot-top);
  }
  const crown = top-10;
  poly(ctx,[[x0-4,crown],[x0+10,crown-16],[x1+18,crown-16],[x1+4,crown]],'#a86b38');
  poly(ctx,[[x1+4,crown],[x1+18,crown-16],[x1+18,crown-3],[x1+4,crown+13]],'#3f1e0e');
  ctx.fillStyle='#613317'; ctx.fillRect(x0-4,crown,span+8,13);
  ctx.fillStyle='#ebaf60'; ctx.fillRect(x0-4,crown,span+8,2);
  ctx.fillStyle='#321909'; ctx.fillRect(x0-4,crown+9,span+8,4);
  const mid = (x0+x1)/2;
  ctx.fillStyle='#351907'; ctx.fillRect(mid-51,top-28,102,18);
  ctx.fillStyle='#c78b3a'; ctx.fillRect(mid-50,top-28,100,16);
  ctx.fillStyle='#fff0c9'; ctx.fillRect(mid-48,top-26,96,12);
  text(ctx,'PERSONAL ACCOUNTS',mid,top-19.5,7.4,C.teal);
  let n = withOpen ? 4101 : 1001, row = 0;
  const brass = ctx.createLinearGradient(0,0,0,rh);
  brass.addColorStop(0,'rgba(255,226,142,.46)'); brass.addColorStop(.45,'rgba(255,215,128,0)');
  brass.addColorStop(1,'rgba(57,23,8,.46)');
  for (let y = top + 6; y + rh <= bot - 26; y += rh, row++) {
    let col = 0;
    for (let x = x0 + 6; x + cw <= x1 - 5; x += cw, col++, n++) {
      const v = rand() * 14 - 7;
      // The open drawer and cap are painted by the interactive foreground decal.
      if (withOpen && col === 3 && row === 4) continue;
      ctx.fillStyle = `rgb(${168 + v},${124 + v},${56 + v})`; ctx.fillRect(x + 1, y + 1, cw - 2, rh - 2);
      ctx.save(); ctx.translate(x,y); ctx.fillStyle=brass; ctx.fillRect(1,1,cw-2,rh-2); ctx.restore();
      const end = x+cw-1, mid = x+cw/2;
      poly(ctx,[[x+1,y+4],[x+4,y+1],[end,y+1],[end-3,y+4]],'#dec080');
      poly(ctx,[[end-3,y+4],[end,y+1],[end,y+rh-4],[end-3,y+rh-1]],'#593517');
      ctx.fillStyle='#f1cd83'; ctx.fillRect(x+1,y+4,1,15);
      ctx.fillStyle='#613811'; ctx.fillRect(mid-9,y+5,16,8);
      ctx.fillStyle='#eed7a2'; ctx.fillRect(mid-8,y+6,14,6);
      text(ctx,String(n),mid-1,y+9,4.1,'#311c0b');
      ctx.fillStyle='#38210e'; ctx.fillRect(mid-7,y+16,12,5);
      poly(ctx,[[mid-8,y+17],[mid-5,y+14],[mid+6,y+14],[mid+4,y+17]],'#ffdc83');
      ctx.fillStyle='#b87d2d'; ctx.fillRect(mid-8,y+17,12,2);

    }
  }
  // Projecting bottom rail with a narrow brass lip and a shadow below.
  poly(ctx,[[x0,bot-44],[x1,bot-44],[x1-6,bot-37],[x0-6,bot-37]],'#a76b32');
  ctx.fillStyle='#51280e'; ctx.fillRect(x0-6,bot-37,span,9);
  ctx.fillStyle='#f2ba62'; ctx.fillRect(x0-6,bot-37,span,1.5);
  poly(ctx,[[x1-6,bot-37],[x1,bot-44],[x1,bot-35],[x1-6,bot-28]],'#2e170b');
  // A kick plate.
  ctx.fillStyle='#351c0e'; ctx.fillRect(x0,bot-26,span,26);
  ctx.fillStyle='#754121'; ctx.fillRect(x0-3,bot-25,span+6,7);
  ctx.fillStyle='#c7853a'; ctx.fillRect(x0-3,bot-25,span+6,1.5);
  ctx.fillStyle='#1b1009'; ctx.fillRect(x0+5,bot-15,span-10,12);
  ctx.fillStyle='#522b14'; ctx.fillRect(x0+7,bot-13,span-14,10);
}

/** The seniority clock: a tall brass-and-walnut wall case, its great dial, the pendulum's glass. */
function paintClock(ctx: CanvasRenderingContext2D, cx: number, h: number, rand: () => number) {
  const hw = CLOCK.tiles * FT / 2, top = h - 272, bot = h - 18, dy = h - CLOCK.dial, r = CLOCK.r;
  // The case.
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(cx - hw + 6, top + 6, hw * 2, bot - top);
  ctx.fillStyle = '#3a1e0e'; ctx.fillRect(cx - hw, top + 10, hw * 2, bot - top - 10);
  ctx.fillStyle = '#4e2a14'; ctx.fillRect(cx - hw + 8, top + 18, hw * 2 - 16, bot - top - 26);
  ctx.fillStyle = '#b8892e'; for (const x of [cx - hw, cx + hw - 6]) ctx.fillRect(x, top + 10, 6, bot - top - 10);
  // The crown and its plate.
  ctx.fillStyle = '#b8892e'; ctx.beginPath(); ctx.moveTo(cx - hw - 6, top + 12); ctx.lineTo(cx - hw + 20, top); ctx.lineTo(cx + hw - 20, top); ctx.lineTo(cx + hw + 6, top + 12); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8c870'; ctx.fillRect(cx - hw - 6, top + 10, hw * 2 + 12, 3);
  // The dial: a brass bezel, cream face, the scale of time served.
  const bz = ctx.createRadialGradient(cx - r * 0.4, dy - r * 0.5, 4, cx, dy, r + 14);
  bz.addColorStop(0, '#ffe6a0'); bz.addColorStop(0.5, '#d4a040'); bz.addColorStop(1, '#7a5418');
  ctx.fillStyle = bz; ctx.beginPath(); ctx.arc(cx, dy, r + 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5a3a14'; ctx.beginPath(); ctx.arc(cx, dy, r + 2, 0, Math.PI * 2); ctx.fill();
  const face = ctx.createRadialGradient(cx, dy - 20, 4, cx, dy, r);
  face.addColorStop(0, '#fbf3dc'); face.addColorStop(1, '#e2d2a8');
  ctx.fillStyle = face; ctx.beginPath(); ctx.arc(cx, dy, r, 0, Math.PI * 2); ctx.fill();
  // The scale: from DAY 0 (lower left) round over the top to DAY 28 (lower right).
  const marks: [string, string][] = [['DAY 0', '1x'], ['DAY 3', '1.5x'], ['DAY 7', '2x'], ['DAY 14', '2.5x'], ['DAY 28', '3x']];
  const a0 = Math.PI * 0.8, a1 = Math.PI * 2.2, ang = (k: number) => a0 + (k / (marks.length - 1)) * (a1 - a0);
  ctx.strokeStyle = C.teal; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(cx, dy, r - 8, a0, a1); ctx.stroke();
  // Its filling-in band, green to gold.
  const band = ctx.createLinearGradient(cx - r, dy, cx + r, dy); band.addColorStop(0, '#5aa05a'); band.addColorStop(1, C.gold);
  ctx.strokeStyle = band; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, dy, r - 3.5, a0, a1); ctx.stroke();
  for (let k = 0; k <= 28; k++) { const a = a0 + (k / 28) * (a1 - a0); ctx.strokeStyle = C.teal; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * (r - 8), dy + Math.sin(a) * (r - 8)); ctx.lineTo(cx + Math.cos(a) * (r - 12), dy + Math.sin(a) * (r - 12)); ctx.stroke(); }
  marks.forEach(([d, m], k) => {
    const a = ang(k), x = cx + Math.cos(a) * (r - 8), y = dy + Math.sin(a) * (r - 8);
    ctx.fillStyle = C.red; ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
    const tx = cx + Math.cos(a) * (r - 27), ty = dy + Math.sin(a) * (r - 27);
    text(ctx, d, tx, ty - 5, 5.6, C.teal); text(ctx, m, tx, ty + 5.5, 7, '#8a4a10');
  });
  text(ctx, 'TIME SERVED', cx, dy + 24, 7, C.teal);
  text(ctx, 'SENIORITY', cx, dy + 35, 4.6, '#8a6a3a');
  // The hand, just past DAY 0: everyone starts somewhere.
  const ha = a0 + 0.14;
  ctx.strokeStyle = '#1a120a'; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx - Math.cos(ha) * 10, dy - Math.sin(ha) * 10); ctx.lineTo(cx + Math.cos(ha) * (r - 12), dy + Math.sin(ha) * (r - 12)); ctx.stroke();
  ctx.fillStyle = '#b8892e'; ctx.beginPath(); ctx.arc(cx, dy, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.ellipse(cx - r * 0.35, dy - r * 0.45, r * 0.4, r * 0.2, -0.5, 0, Math.PI * 2); ctx.fill();
  // The pendulum's window: dark inside, glass over.
  const wy0 = h - CLOCK.pivot + 4, wy1 = bot - 40;
  ctx.fillStyle = '#b8892e'; ctx.fillRect(cx - 36, wy0 - 4, 72, wy1 - wy0 + 8);
  ctx.fillStyle = '#1a0e06'; ctx.fillRect(cx - 32, wy0, 64, wy1 - wy0);
  ctx.fillStyle = 'rgba(255,240,200,0.07)'; ctx.fillRect(cx - 32, wy0, 64, wy1 - wy0);
  // The plate, at the foot of the case.
  const py = bot - 22;
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(cx - 62 + 2, py - 9 + 2, 124, 18);
  const pg = ctx.createLinearGradient(0, py - 9, 0, py + 9); pg.addColorStop(0, '#f2cf78'); pg.addColorStop(1, '#a87a28');
  ctx.fillStyle = pg; ctx.fillRect(cx - 62, py - 9, 124, 18);
  ctx.strokeStyle = '#6a4a18'; ctx.lineWidth = 1; ctx.strokeRect(cx - 59.5, py - 6.5, 119, 13);
  text(ctx, 'PATIENCE IS PAID.', cx, py + 0.5, 7, '#3a2410');
  void rand;
}

function paintPendulum() {
  const { c, ctx } = canvas(40, CLOCK.len + 22);
  ctx.fillStyle = '#8a6420'; ctx.fillRect(19, 0, 2.4, CLOCK.len);
  const g = ctx.createRadialGradient(16, CLOCK.len + 4, 2, 20, CLOCK.len + 8, 14);
  g.addColorStop(0, '#fff0b0'); g.addColorStop(0.5, '#d8a440'); g.addColorStop(1, '#6a4410');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(20, CLOCK.len + 8, 12, 0, Math.PI * 2); ctx.fill();
  return c;
}

/** The thick square steel frame round the vault's doorway, bolted. */
function vaultFrame(ctx: CanvasRenderingContext2D, cx: number, half: number, floor: number, h: number, rand: () => number) {
  const t = 26, x0 = cx - half - t, x1 = cx + half + t, y0 = floor - h - t;
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(x0 + 5, y0 + 5, x1 - x0, floor - y0);
  ctx.fillStyle = '#3c4a48';
  ctx.fillRect(x0, y0, x1 - x0, t); ctx.fillRect(x0, y0, t, floor - y0); ctx.fillRect(x1 - t, y0, t, floor - y0);
  ctx.fillStyle = '#5a6a66'; ctx.fillRect(x0, y0, x1 - x0, 3); ctx.fillRect(x0, y0, 3, floor - y0);
  // The inner bevel: the wall is that thick.
  ctx.fillStyle = '#26302e'; ctx.fillRect(cx - half, floor - h, 8, h); ctx.fillRect(cx - half, floor - h, half * 2, 8);
  for (let y = y0 + 12; y < floor - 8; y += 22) for (const x of [x0 + 9, x0 + t - 9, x1 - t + 9, x1 - 9]) { ctx.fillStyle = '#1a2220'; ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#8a9a94'; ctx.fillRect(x - 1, y - 1.6, 1.4, 1.2); }
  for (let x = x0 + 30; x < x1 - 30; x += 24) { ctx.fillStyle = '#1a2220'; ctx.beginPath(); ctx.arc(x, y0 + t / 2, 2.6, 0, Math.PI * 2); ctx.fill(); }
  // A gold band and its sign.
  ctx.fillStyle = C.gold; ctx.fillRect(x0, y0 - 6, x1 - x0, 6);
  ctx.save(); ctx.translate(cx,y0-16);
  ctx.fillStyle='rgba(38,16,6,.55)'; ctx.fillRect(-56,-12,111,29);
  poly(ctx,[[-60,-21],[42,-21],[52,-10],[-50,-10]],'#c98b37');
  poly(ctx,[[-60,-21],[-50,-10],[-50,12],[-60,1]],'#663413');
  const rim=ctx.createLinearGradient(-50,0,51,0);
  rim.addColorStop(0,'#9d5c1d'); rim.addColorStop(.28,'#ffe7a0');
  rim.addColorStop(.6,'#b97824'); rim.addColorStop(1,'#ffd873');
  ctx.fillStyle=rim; ctx.fillRect(-50,-11,102,23);
  ctx.fillStyle='#091c16'; ctx.fillRect(-48,-9,98,19);
  ctx.fillStyle='#245548'; ctx.fillRect(-46,-7,94,16);
  ctx.fillStyle='#16392f'; ctx.fillRect(-46,0,94,9);
  for (const u of [-42,43]) {
    ctx.beginPath(); ctx.arc(u,1,4,0,Math.PI*2); ctx.fillStyle='#091b18'; ctx.fill();
    ctx.beginPath(); ctx.arc(u,0,3,0,Math.PI*2); ctx.fillStyle='#ffbf41'; ctx.fill();
    ctx.fillStyle='#fff8ae'; ctx.fillRect(u-1.5,-2,2,2);
  }
  text(ctx,'THE VAULT',1,2,13,'#091712');
  text(ctx,'THE VAULT',0,.5,13,'#ffdf83'); ctx.restore();
  // The hinge side's welded patch.
  ctx.fillStyle = 'rgba(160,120,60,0.3)'; ctx.fillRect(x0 + 4, floor - 60 - rand() * 40, t - 8, 24);
}

/** A small writing desk, its green bank lamp and a blotter. */
function paintDesk(rand: () => number) {
  const fw = 0.85, fh = 1.8, s = standing(fw, fh, 130, 10), { ctx, P } = s;
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); for (const p of [P(0, 0), P(fw + 0.1, 0), P(fw + 0.1, fh + 0.1), P(0, fh + 0.1)]) ctx.lineTo(...p); ctx.fill();
  for (const [u, v] of [[0.06, 0.08], [fw - 0.1, 0.08], [fw - 0.1, fh - 0.1], [0.06, fh - 0.1]]) box(ctx, P, u, v, u + 0.06, v + 0.06, 0, 46, ['#4a2a14', '#3a1e0e', '#2a1408']);
  box(ctx, P, 0.04, 0.6, fw, fh - 0.04, 20, 46, ['#5a341a', '#4a2a14', '#3a1e0e']);
  box(ctx, P, 0, 0, fw, fh, 46, 52, ['#6a4022', '#4e2e16', '#3e2210']);
  poly(ctx, [P(0.18, 0.5, 52), P(0.72, 0.5, 52), P(0.72, 1.3, 52), P(0.18, 1.3, 52)], '#2e4a32');
  for (const v of [.62,1.19]) {
    poly(ctx,[P(fw,v,44),P(fw,v+.54,44),P(fw,v+.54,22),P(fw,v,22)],'#281309');
    poly(ctx,[P(fw,v+.02,42),P(fw,v+.52,42),P(fw,v+.52,24),P(fw,v+.02,24)],'#764325');
    for (let i=0;i<8;i++) {
      const t=v+.04+rand()*.22, z=25+rand()*15;
      poly(ctx,[P(fw,t,z),P(fw,t+.22,z),P(fw,t+.22,z+1)],'rgba(244,184,106,.3)');
    }
    const [x,y]=P(fw,v+.27,34);
    ctx.fillStyle='#321708'; ctx.beginPath(); ctx.arc(x,y+1,4,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='#edb859'; ctx.beginPath(); ctx.arc(x,y,3,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='#fff1bb'; ctx.fillRect(x-1,y-2,2,2);
  }
  poly(ctx,[P(0,fh,52),P(fw,fh,52),P(fw,0,52),P(fw,0,50),P(fw,fh,50),P(0,fh,50)],'#b8753d');
  // The bank lamp: brass stem, the long green glass shade.
  const [lx, ly] = P(0.45, 0.35, 52);
  ctx.save(); ctx.translate(lx,ly);
  for (const [y,r,col] of [[2,11,'#351a0b'],[0,10,'#c28731'],[-2,8,'#ffdc87'],[-3,6,'#915d1c']] as const) {
    ctx.fillStyle=col; ctx.beginPath(); ctx.ellipse(0,y,r,r*.42,0,0,Math.PI*2); ctx.fill();
  }
  ctx.fillStyle='#794819'; ctx.fillRect(-2,-32,5,30);
  ctx.fillStyle='#ffdc7d'; ctx.fillRect(-1,-32,2,29);
  ctx.translate(0,-30); ctx.rotate(-.19);
  const shade=ctx.createLinearGradient(0,-11,0,3);
  shade.addColorStop(0,'#113725'); shade.addColorStop(.3,'#4ca06e'); shade.addColorStop(1,'#0b422f');
  ctx.beginPath(); ctx.roundRect(-21,-10,42,14,6); ctx.fillStyle=shade; ctx.fill();
  ctx.fillStyle='#7fd699'; ctx.fillRect(-14,-7,18,1.5);
  ctx.fillStyle='#b67e32'; ctx.fillRect(-21,2,42,3);
  ctx.fillStyle='#fff4bd'; ctx.beginPath(); ctx.ellipse(0,4,18,2.5,0,0,Math.PI*2); ctx.fill();
  for(const u of [-21,21]) {
    ctx.fillStyle='#f7c866'; ctx.beginPath(); ctx.arc(u,-2,2.3,0,Math.PI*2); ctx.fill();
  }
  ctx.restore();
  return s;
}

/** The false window: a sunny painted landscape over a glowing green ruined skyline, flaking. */
function paintView(ctx: CanvasRenderingContext2D, w: number, h: number, rand: () => number) {
  // Underneath: the real view, or a painting of it. Dark sky, green glow, broken towers.
  const sky = ctx.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#0e1a12'); sky.addColorStop(0.7, '#2e5a24'); sky.addColorStop(1, '#8aff5a');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
  for (let x = 0; x < w;) {
    const bw = 10 + rand() * 18, bh = h * (0.25 + rand() * 0.45);
    ctx.fillStyle = '#0a120c'; ctx.beginPath(); ctx.moveTo(x, h); ctx.lineTo(x, h - bh); ctx.lineTo(x + bw * 0.4, h - bh - rand() * 8); ctx.lineTo(x + bw * 0.7, h - bh + 6); ctx.lineTo(x + bw, h - bh * 0.8); ctx.lineTo(x + bw, h); ctx.fill();
    for (let n = 0; n < 3; n++) { ctx.fillStyle = 'rgba(160,255,120,0.5)'; ctx.fillRect(x + 2 + rand() * (bw - 4), h - bh * rand() * 0.9, 1.5, 1.5); }
    x += bw + rand() * 4;
  }
  // On top: the painting. Blue sky, a sun, green hills, a white fence.
  const top = canvas(w, h), t = top.ctx;
  const bs = t.createLinearGradient(0, 0, 0, h * 0.6); bs.addColorStop(0, '#7ab8e0'); bs.addColorStop(1, '#d8eef0');
  t.fillStyle = bs; t.fillRect(0, 0, w, h);
  t.fillStyle = '#ffe68a'; t.beginPath(); t.arc(w * 0.72, h * 0.24, 14, 0, Math.PI * 2); t.fill();
  t.fillStyle = 'rgba(255,255,255,0.85)'; for (const [x, y] of [[0.2, 0.2], [0.45, 0.14]]) { t.beginPath(); t.ellipse(w * x, h * y, 16, 5, 0, 0, Math.PI * 2); t.fill(); t.beginPath(); t.ellipse(w * x + 8, h * y - 3, 9, 5, 0, 0, Math.PI * 2); t.fill(); }
  t.fillStyle = '#6aa84a'; t.beginPath(); t.moveTo(0, h * 0.62); t.quadraticCurveTo(w * 0.3, h * 0.42, w * 0.6, h * 0.6); t.quadraticCurveTo(w * 0.8, h * 0.5, w, h * 0.56); t.lineTo(w, h); t.lineTo(0, h); t.fill();
  t.fillStyle = '#4e8a36'; t.beginPath(); t.moveTo(0, h * 0.8); t.quadraticCurveTo(w * 0.5, h * 0.62, w, h * 0.78); t.lineTo(w, h); t.lineTo(0, h); t.fill();
  t.fillStyle = '#f4f0e0'; for (let x = 4; x < w * 0.55; x += 9) t.fillRect(x, h * 0.78, 2, 10); t.fillRect(2, h * 0.8, w * 0.55, 2);
  t.fillStyle = '#c84a3a'; t.fillRect(w * 0.18, h * 0.5, 16, 10); t.beginPath(); t.moveTo(w * 0.18 - 2, h * 0.5); t.lineTo(w * 0.18 + 8, h * 0.43); t.lineTo(w * 0.18 + 18, h * 0.5); t.fill();
  t.fillStyle='#fff4d3'; t.fillRect(w*.18+2,h*.5+2,4,4);
  t.fillStyle='#663d28'; t.fillRect(w*.18+9,h*.5+2,4,8);
  t.strokeStyle='#803d27'; t.lineWidth=2; t.beginPath(); t.moveTo(w*.18-2,h*.5);
  t.lineTo(w*.18+8,h*.43); t.lineTo(w*.18+18,h*.5); t.stroke();
  // Its paint flaking off: ragged holes.
  t.globalCompositeOperation = 'destination-out';
  for (const [fx, fy, fr] of [[0.82, 0.62, 16], [0.3, 0.32, 10], [0.62, 0.86, 12], [0.1, 0.72, 7], [0.92, 0.2, 9]] as const) {
    t.beginPath(); const n = 11;
    for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, rr = fr * (0.55 + rand() * 0.7); t.lineTo(w * fx + Math.cos(a) * rr * 1.5, h * fy + Math.sin(a) * rr); }
    t.closePath(); t.globalCompositeOperation='source-over';
    t.strokeStyle='#fff0b9'; t.lineWidth=3; t.stroke();
    t.strokeStyle='#61533b'; t.lineWidth=1.5; t.stroke();
    t.globalCompositeOperation='destination-out'; t.fill();
  }
  ctx.drawImage(top.c, 0, 0);
  // Lit from behind: a warm bloom over it all.
  const bl = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w * 0.7); bl.addColorStop(0, 'rgba(255,250,220,0.25)'); bl.addColorStop(1, 'rgba(255,250,220,0)');
  ctx.fillStyle = bl; ctx.fillRect(0, 0, w, h);
}
