import { fineTexture } from './fine';
import { reactorSound } from './sound';
import Phaser from 'phaser';
import { Aside } from './aside';
import { decal } from './decor';
import { canvas, put } from './draw';
import { iso } from './iso';
import type { BunkerScene } from './BunkerScene';
import { BIRD, CASK, CELL, CRANE, DESK, DRUMS, PUMPS, ROD, RODS, SEAT, SHOWER, SUIT, TURBINE, drawClock, paintArm, paintBird, paintBirdStand, paintBow, paintButton, paintCask, paintCell, paintCellBear, paintCellFront, paintCellRoom, paintDepth, paintDesk, paintDrop, paintDrums, paintJib, paintLongRod, paintMast, paintMess, paintPumps, paintRods, paintSeat, paintShower, paintStand, paintSuit, paintSuitSign, paintTray, paintTurbine, paintWheel, sliced } from './reactorThings';

// The Reactor Room's furniture: where it stands (tiles), what can be used, and what the room does by
// itself, one small thing at a time (`idling`): the bird presses its button, the crane dips a rod, the
// turbine lets off steam, something swims past, the arms see to the bear's bow, the lights dim. Every
// one of them has a clock of its own and sets its things' places from it, so it always ends where it began.
// The drawings are in src/reactorThings.ts, the pool and No. 2 in src/reactor.ts.
//
// Keep clear: the staff's way, (10.9, 0) to (10.9, 4) to (3, 4) to (3, 5.5) to the west door; the
// controls' spot (12.9, 3.4); the arrival spots (world/core/spots.ts).

const TURB = { gx: 1.9, gy: 0.2 }, HOT = { gx: 7.0, gy: 0.15 }, WET = { gx: 0.05, gy: 1.75 }, WARM = { gx: 0.15, gy: 8.9 }, HEAVY = { gx: 0.15, gy: 6.95 }, NIGHT = { gx: 13.1, gy: 5.9 };
const PUMP = { gx: 0.15, gy: 12.1 }, MAST = { gx: 4.2, gy: 11.3 }, FRESH = { gx: 6.0, gy: 12.95 }, SPENT = { gx: 13.6, gy: 12.6 }, BARRELS = [{ gx: 0.15, gy: 0.15 }, { gx: 13.9, gy: 8.2 }], MESS = [[3.1, 11.2], [11.4, 6.6], [6.4, 3.0]];
/** The wall's things stand against it, so one depth does for each: nobody gets behind them. */
const DEEP = { turbine: 3.3, cell: 7.9, shower: 2.3, bench: 9.4, suit: 8.15, pumps: 13.65 };

const TURB_SAYS = ['It’s been humming since 1957. Same note.', 'Warm. Pleased to be asked.', 'Management hums along. On Fridays, in harmony.'];
const CELL_SAYS = ['He takes it black. And green.', 'Sample 14 is stable, polite and slightly luminous.', 'Tested daily. He has passed nothing and failed nothing.'];
const WET_SAYS = ['Rinsed. Please smile before you repeat.', 'You are now as clean as the water.', 'The green comes off. Mostly onto the towel.'];
const SUIT_SAYS = ['Fully charged. And that was your walk.', 'It got as far as standing up. Same as yesterday.', 'Built to outlast everything except a trip to the canteen.'];
const DESK_SAYS = ['Nothing happened. That’s how you know it worked.', 'See you in 108 minutes.', 'The bird has never been late. No pressure.'];
const POOL_SAYS = ['He was here before the reactor. We built round him.', 'Please don’t wave. He waves back.', 'He does his lengths after lunch.'];
const TWO_SAYS = ['Reserved. It hasn’t said by whom.', 'Hollow. Plenty of room for a future in there.', 'Nobody home yet. The light’s been left on.'];

const IDLE = ['bird', 'crane', 'steam', 'swim', 'bow', 'dim'] as const;
/** How long each lasts, in seconds. */
const LAST = { tea: 4.8, bow: 4.2, wash: 3.4, suit: 5.6, bird: 3.8, hand: 1.6, crane: 6, steam: 2.6, swim: 6.5, dim: 2.4, knock: 0.5 };
type Pic = Phaser.GameObjects.Image; type Clock = keyof typeof LAST;
const ease = (k: number) => { const q = Phaser.Math.Clamp(k, 0, 1); return q * q * (3 - 2 * q); };
/** 0, up to 1 between `a` and `b`, back to 0 between `c` and `d`. */
const hold = (t: number, a: number, b: number, c: number, d: number) => (t < 0 ? 0 : ease((t - a) / (b - a)) * (1 - ease((t - c) / (d - c))));

export class ReactorLife {
  private aside: Aside;
  /** Seconds since each began; not in it: not happening. */
  private on = new Map<Clock, number>();
  private wheel!: Pic; private hull!: Pic; private turned = 0; private rev = 0;
  private arms: Pic[] = []; private bow!: Pic; private bear!: Pic;
  private drops: { img: Pic; x: number; y: number; at: number }[] = [];
  private suit!: Pic; private eyes: Pic[] = []; private meter!: Phaser.GameObjects.Rectangle;
  private bird!: Pic; private button!: Pic; private clock!: Phaser.Textures.CanvasTexture; private left = 64 * 60 + 12; private shown = ''; private flap = 0;
  private rod!: Pic; private wetRod!: Pic; private cable!: Phaser.GameObjects.Graphics; private tip = { x: 0, y: 0 };
  private swimmer!: Phaser.GameObjects.Graphics;
  private puffs: { img: Pic; t: number; life: number; x: number; y: number; rise: number; drift: number; size: number }[] = []; private nextPuff = 0;
  private lamps: { l: ReturnType<BunkerScene['addLamp']>; base: number; pool: number }[] = [];
  private wait = 4; private last = ''; private bag: string[] = [];
  private pool: { x: number; y: number };

  /** How much the core has just been given (0 to 1), and how dark it is because of it. */
  get surge() { return Math.max(hold(this.at('crane'), 1.4, 2.4, 3.6, 5), 0.7 * hold(this.at('dim'), 0, 0.3, 1.4, 2.4)); }
  get dark() { return hold(this.at('dim'), 0, 0.25, 1.3, 2.3); }

  constructor(private scene: BunkerScene, private pit: { gx: number; gy: number; r: number }, private water: Pic, private two: Pic) {
    this.aside = new Aside(scene); this.pool = iso(pit.gx, pit.gy);
  }

  *build(): Generator<void, void> {
    const { scene } = this, ADD = Phaser.BlendModes.ADD, lit = (img: Pic) => img.setPipeline('Light2D');
    const say = (who: string, lines: string[], gx: number, gy: number, up: number) => { let n = 0; return () => this.aside.say(who, lines[n++ % lines.length], gx, gy, up); };
    const quiet = (who: string) => () => this.aside.speaks(who), object = 'object' as const;
    const still = (key: string, s: { c: HTMLCanvasElement }, gx: number, gy: number, w: number, h: number, pad: number, depth?: number) => { put(scene, key, s.c); return scene.prop(key, gx, gy, w, h, { dy: pad, depth }); };

    // The turbine, its flywheel, and the drums in the corner.
    still('reactorDrums0', paintDrums(0), BARRELS[0].gx, BARRELS[0].gy, DRUMS[0].w, DRUMS[0].h, 10);
    this.hull = still('reactorTurbine', paintTurbine(), TURB.gx, TURB.gy, TURBINE.w, TURBINE.h, TURBINE.pad, DEEP.turbine); yield;
    for (let k = 0; k < 8; k++) put(scene, 'reactorFly' + k, paintWheel(k));
    const hub = iso(TURB.gx + TURBINE.wheel.u, TURB.gy + TURBINE.v); this.wheel = lit(scene.add.image(hub.x, hub.y - TURBINE.z, 'reactorFly0').setDepth(DEEP.turbine + 0.01));
    const hum = say('turbine', TURB_SAYS, TURB.gx + 2.4, TURB.gy + 0.6, 122);
    scene.interact.add({ name: 'Turbine No. 1', kind: object, shapes: [this.hull, this.wheel], outline: [this.hull], reach: 1.1, spot: () => ({ x: 4.0, y: 2.3 }), quiet: quiet('turbine'), prompt: () => 'E · Pat the turbine', verb: () => 'Pat', use: () => { this.rev = 1; reactorSound()?.pat(); hum(); } });
    yield;

    // The hot cell: what's in it is drawn on its front, behind the glass.
    const cell = still('reactorCell', paintCell(), HOT.gx, HOT.gy, CELL.w, CELL.h, CELL.pad, DEEP.cell), room = paintCellRoom(), front = paintCellFront(), { win } = CELL;
    put(scene, 'reactorCellRoom', room.c); put(scene, 'reactorCellFront', front.c); put(scene, 'reactorCellBear', paintCellBear()); put(scene, 'reactorBow', paintBow()); put(scene, 'reactorArm', paintArm()); put(scene, 'reactorArmCup', paintArm(true));
    let q = this.cellAt(win.x, win.y); scene.add.image(q.x, q.y, 'reactorCellRoom').setOrigin(0, room.oy).setDepth(DEEP.cell + 0.001);
    q = this.cellAt(CELL.bear.x, CELL.bear.z); this.bear = scene.add.image(q.x, q.y, 'reactorCellBear').setOrigin(0.5, 1).setDepth(DEEP.cell + 0.003);
    scene.add.image(q.x, q.y - 22, 'glow').setTint(0xb8ff6a).setBlendMode(ADD).setScale(0.36).setAlpha(0.3).setDepth(DEEP.cell + 0.002);
    this.bow = scene.add.image(q.x, q.y - 24, 'reactorBow').setDepth(DEEP.cell + 0.004);
    this.arms = ['reactorArm', 'reactorArmCup'].map((key, k) => scene.add.image(0, 0, key).setOrigin(22 / 48, 78 / 96).setDepth(DEEP.cell + 0.005 + k * 0.001));
    q = this.cellAt(0, 0); const glass = lit(scene.add.image(q.x, q.y, 'reactorCellFront').setOrigin(0, front.oy).setDepth(DEEP.cell + 0.01));
    const f = iso(HOT.gx + 1.15, HOT.gy + CELL.h + 0.5); scene.add.image(f.x, f.y, 'glow').setTint(0xe8f070).setBlendMode(ADD).setScale(0.85, 0.5).setAlpha(0.16).setDepth(-8390);
    const verdict = say('cell', CELL_SAYS, HOT.gx + 1.1, HOT.gy + 0.5, 150);
    scene.interact.add({ name: 'Hot cell', kind: object, shapes: [cell, glass], outline: [cell], reach: 1, spot: () => ({ x: 7.4, y: 1.9 }), available: () => !this.on.has('tea'), quiet: quiet('cell'), prompt: () => 'E · Work the arms', verb: () => 'Arms', use: () => { this.on.delete('bow'); this.on.set('tea', 0); verdict(); } });
    yield;

    // The rinse shower: a tray on the floor, its wall behind him, the head over him.
    put(scene, 'reactorShower', paintShower().c); put(scene, 'reactorTray', paintTray().c); put(scene, 'reactorDrop', paintDrop());
    const tray = scene.prop('reactorTray', 0.35, WET.gy, 1.2, 1.3, { dy: 8, solid: false, depth: -8450 }), wall = scene.prop('reactorShower', WET.gx, WET.gy, SHOWER.w, SHOWER.h, { dy: SHOWER.pad, solid: false, depth: DEEP.shower });
    scene.solids.push({ x0: WET.gx, y0: WET.gy, x1: WET.gx + SHOWER.back, y1: WET.gy + SHOWER.h });
    for (let k = 0; k < 26; k++) { const a = k * 2.4, r = 0.32 * Math.sqrt((k + 0.5) / 26), gx = 1.1 + Math.cos(a) * r, gy = 2.4 + Math.sin(a) * r, p = iso(gx, gy); this.drops.push({ img: scene.add.image(p.x, p.y, 'reactorDrop').setOrigin(0.5, 1).setDepth(k % 2 ? 3.9 : 3.0).setVisible(false), x: p.x, y: p.y, at: (k * 0.37) % 1 }); }
    const rinse = say('shower', WET_SAYS, 1.1, 2.4, 190);
    scene.interact.add({ name: 'Rinse shower', kind: object, shapes: [wall, tray], reach: 0.45, spot: () => ({ x: 1.1, y: 2.4 }), available: () => !this.on.has('wash'), quiet: quiet('shower'), prompt: () => 'E · Pull the chain', verb: () => 'Rinse', use: () => { this.on.set('wash', 0); rinse(); } });
    yield;

    // The heavy suit on its stand, and what its battery is good for.
    const stand = still('reactorStand', paintStand(), HEAVY.gx, HEAVY.gy, SUIT.w, SUIT.h, SUIT.pad, DEEP.suit), s = iso(HEAVY.gx + 0.56, HEAVY.gy + 0.55); put(scene, 'reactorSuit', paintSuit());
    this.suit = lit(scene.add.image(s.x, s.y - 4, 'reactorSuit').setOrigin(0.5, 1).setDepth(DEEP.suit + 0.01)); const top = s.y - 4 - SUIT.ch;
    this.meter = scene.add.rectangle(s.x - SUIT.cw / 2 + SUIT.meter.x + 1, top + SUIT.meter.y + 1, SUIT.meter.w - 2, SUIT.meter.h - 2, 0x9dff7a).setOrigin(0, 0).setDepth(DEEP.suit + 0.02);
    for (const x of [0, -9, 9]) this.eyes.push(scene.add.image(s.x + x, top + SUIT.visor.y, 'glow').setTint(0xffd060).setBlendMode(ADD).setScale(x ? 0.13 : 0.34, x ? 0.11 : 0.2).setAlpha(0).setDepth(DEEP.suit + 0.02));
    decal(scene, 'reactorSuitSign', 'nw', 1.2, 58, paintSuitSign); const plaque = scene.onWall('reactorSuitSign', 'nw', 8.75, 112);
    const boast = say('suit', SUIT_SAYS, HEAVY.gx + 0.5, HEAVY.gy + 0.5, 178);
    scene.interact.add({ name: 'Heavy suit', kind: object, shapes: [this.suit, stand, plaque], outline: [this.suit], reach: 1, spot: () => ({ x: 1.9, y: 7.6 }), available: () => !this.on.has('suit'), quiet: quiet('suit'), prompt: () => 'E · Switch it on', verb: () => 'Switch', use: () => { this.on.set('suit', 0); boast(); } });
    yield;

    // The warm bench: a seat with a view of the pool.
    const bench = still('reactorSeat', paintSeat(), WARM.gx, WARM.gy, SEAT.w, SEAT.h, SEAT.pad, DEEP.bench);
    scene.addSeats('Warm bench', [bench], { x: 1.5, y: 9.9 }, [0.6, 1.6].map((v, k) => ({ x: WARM.gx + 0.4, y: WARM.gy + v, z: SEAT.z, face: 'SE' as const, openBench: true, knees: { x: 0.34, y: 0 }, depth: DEEP.bench + 0.02 + k * 0.01, shins: DEEP.bench + 0.019 + k * 0.01 })));
    const w = iso(WARM.gx + 0.9, WARM.gy + 1.1); scene.add.image(w.x, w.y, 'glow').setTint(0xff8a4a).setBlendMode(ADD).setScale(0.75, 0.55).setAlpha(0.16).setDepth(-8390);
    yield;

    // The night desk: the bird, the button, the clock.
    const { bird, button, clock } = DESK, desk = sliced(scene, 'reactorDesk', paintDesk(), NIGHT.gx, NIGHT.gy, DESK.w, DESK.h, DESK.pad);
    const onDesk = (u: number, v: number, z: number) => { const p = iso(NIGHT.gx + u, NIGHT.gy + v); return { x: p.x, y: p.y - z, d: NIGHT.gx + NIGHT.gy + u - v + 1.05 }; };
    put(scene, 'reactorBirdStand', paintBirdStand()); put(scene, 'reactorBird', paintBird()); put(scene, 'reactorButton0', paintButton()); put(scene, 'reactorButton1', paintButton(true));
    const face = canvas(clock.w * 0.79, clock.h + clock.w * 0.561); this.clock = scene.textures.exists('reactorClock') ? scene.textures.get('reactorClock') as Phaser.Textures.CanvasTexture : fineTexture(scene, 'reactorClock', face.c.width, face.c.height);
    let o = onDesk(clock.u, clock.v, clock.z); scene.add.image(o.x, o.y, 'reactorClock').setOrigin(0, clock.h / face.c.height).setDepth(NIGHT.gx + NIGHT.gy + DESK.w + 0.25); this.tell();
    o = onDesk(button.u, button.v, DESK.top + 9); this.button = lit(scene.add.image(o.x, o.y, 'reactorButton0').setOrigin(0.5, 10 / 16).setDepth(o.d + 0.02));
    o = onDesk(bird.u, bird.v, DESK.top); const perch = lit(scene.add.image(o.x, o.y, 'reactorBirdStand').setOrigin(0.5, 24 / 30).setDepth(o.d + 0.28)); this.bird = lit(scene.add.image(o.x, o.y - 21, 'reactorBird').setOrigin(BIRD.x / BIRD.w, BIRD.y / BIRD.h).setDepth(o.d + 0.29));
    const noted = say('desk', DESK_SAYS, NIGHT.gx + 0.8, NIGHT.gy + 0.4, 122);
    scene.interact.add({ name: 'Night desk', kind: object, shapes: [...desk, perch, this.bird], outline: desk, reach: 0.9, spot: () => ({ x: 13.7, y: 7.4 }), available: () => !this.on.has('hand'), quiet: quiet('desk'), prompt: () => 'E · Press the button', verb: () => 'Press', use: () => { this.on.delete('bird'); this.on.set('hand', 0); this.reset(); noted(); } });
    yield;

    // The pool's other plate, who it's about, and No. 2.
    put(scene, 'reactorDepth', paintDepth()); const e = iso(this.pit.gx + this.pit.r, this.pit.gy + 0.15), plate = scene.textures.get('reactorDepth').getSourceImage(), depth = [0, 1, 2, 3].map((k) => lit(scene.add.image(e.x, e.y - 36, 'reactorDepth').setCrop(Math.round((k * plate.width) / 4), 0, Math.round(plate.width / 4), plate.height).setDepth(18.35 + (1.5 - k) * 0.457))); // (nearer at its near end, like the railing it hangs on)
    this.swimmer = scene.add.graphics().setDepth(-8785).setVisible(false);
    const pointed = say('pool', POOL_SAYS, this.pit.gx + this.pit.r, this.pit.gy + 0.15, 136);
    scene.interact.add({ name: 'The pool', kind: object, shapes: [...depth, this.water], outline: depth, reach: 0.9, spot: () => ({ x: 10.6, y: 7.2 }), quiet: quiet('pool'), prompt: () => 'E · Look in', verb: () => 'Look', promptAt: () => ({ x: e.x, y: e.y - 128 }), tagAt: () => ({ x: e.x, y: e.y - 106 }), use: () => { if (!this.on.has('swim')) this.on.set('swim', 0); pointed(); } });
    const knock = say('two', TWO_SAYS, 12.1, 10.9, 92);
    scene.interact.add({ name: 'Reactor No. 2', kind: object, shapes: [this.two], reach: 0.8, spot: () => ({ x: 11.4, y: 12.6 }), quiet: quiet('two'), prompt: () => 'E · Knock', verb: () => 'Knock', use: () => { this.on.set('knock', 0); knock(); } });
    yield;

    // The crane: its mast, its arm over the core, the rod on its cable (what's under water, drawn dimmer).
    still('reactorMast', paintMast(), MAST.gx, MAST.gy, CRANE.w, CRANE.h, CRANE.pad);
    const m = iso(MAST.gx + 0.3, MAST.gy + 0.3); this.tip = { x: this.pool.x, y: this.pool.y - 216 }; const jib = paintJib(this.tip.x - m.x, this.tip.y - (m.y - CRANE.z)); put(scene, 'reactorJib', jib.c); put(scene, 'reactorRodLong', paintLongRod());
    const mid = this.pit.gx + this.pit.gy; lit(scene.add.image(m.x, m.y - CRANE.z, 'reactorJib').setOrigin(jib.ox, jib.oy).setDepth(mid + 0.6));
    this.cable = scene.add.graphics().setDepth(mid - 0.02); this.rod = scene.add.image(0, 0, 'reactorRodLong').setOrigin(0.5, 0).setDepth(mid); this.wetRod = scene.add.image(0, 0, 'reactorRodLong').setOrigin(0.5, 0).setDepth(-8782).setTint(0x9dffc0).setAlpha(0.7);
    yield;

    // The rest is only to look at.
    still('reactorPumps', paintPumps(), PUMP.gx, PUMP.gy, PUMPS.w, PUMPS.h, PUMPS.pad, DEEP.pumps); yield;
    sliced(scene, 'reactorRods', paintRods(), FRESH.gx, FRESH.gy, RODS.w, RODS.h, RODS.pad); const r = iso(FRESH.gx + 1.55, FRESH.gy + 0.4); scene.add.image(r.x, r.y - 24, 'glow').setTint(0x9dffb0).setBlendMode(ADD).setScale(1.1, 0.7).setAlpha(0.2).setDepth(FRESH.gx + FRESH.gy + 3.6);
    still('reactorCask', paintCask(), SPENT.gx, SPENT.gy, CASK.w, CASK.h, CASK.pad); still('reactorDrums1', paintDrums(1), BARRELS[1].gx, BARRELS[1].gy, DRUMS[1].w, DRUMS[1].h, 10);
    MESS.forEach(([gx, gy], k) => { const p = iso(gx, gy); put(scene, 'reactorMess' + k, paintMess(k)); const img = scene.add.image(p.x, p.y, 'reactorMess' + k).setDepth(-8550); if (k) lit(img); });

    const { c, ctx } = canvas(64, 64); for (const [x, y, n] of [[32, 32, 30], [20, 38, 18], [44, 26, 19]]) { const g = ctx.createRadialGradient(x, y, 1, x, y, n); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64); } put(scene, 'reactorPuff', c);
    for (let k = 0; k < 18; k++) this.puffs.push({ img: scene.add.image(0, 0, 'reactorPuff').setVisible(false), t: 9, life: 1, x: 0, y: 0, rise: 0, drift: 0, size: 1 });
    this.pose(0);
  }

  /** The room's lamps, once they're all up: they dim together. */
  takeLamps(all: ReturnType<BunkerScene['addLamp']>[]) { this.lamps = all.map((l) => ({ l, base: l.base, pool: l.poolAlpha })); }

  private at(what: Clock) { return this.on.get(what) ?? -1; }
  /** A point on the hot cell's front: units along it, px up. */
  private cellAt(x: number, z: number) { const p = iso(HOT.gx + x / 70, HOT.gy + CELL.h); return { x: p.x, y: p.y - z }; }
  private puff(x: number, y: number, depth: number, o: { rise: number; drift: number; size: number; life: number; wait?: number }) { const p = this.puffs[this.nextPuff++ % this.puffs.length]; Object.assign(p, { x, y, t: -(o.wait ?? 0) }, o); p.img.setDepth(depth).setVisible(false); }
  private reset() { this.left = 108 * 60; this.flap = 0.45; }
  private tell() {
    const n = Math.ceil(this.left), s = this.flap > 0 ? String(Math.floor(Math.random() * 1e5)).padStart(5, '8') : String(Math.floor(n / 60)).padStart(3, '0') + String(n % 60).padStart(2, '0'); if (s === this.shown) return;
    this.shown = s; drawClock(this.clock.getContext(), s); this.clock.refresh();
  }

  /** Start one of the things the room does by itself. False if it can't just now. */
  act(what: string) {
    if (!(IDLE as readonly string[]).includes(what) || this.on.has(what as Clock)) return false;
    if ((what === 'bow' && this.on.has('tea')) || (what === 'bird' && this.on.has('hand'))) return false;
    this.on.set(what as Clock, 0); this.last = what;
    if (what === 'steam') { const p = iso(TURB.gx + TURBINE.vent.u, TURB.gy + TURBINE.vent.v); for (let k = 0; k < 9; k++) this.puff(p.x, p.y - TURBINE.vent.z, DEEP.turbine + 0.05, { wait: 0.35 + k * 0.12, rise: 70 + k * 3, drift: 14 + (k % 3) * 9, size: 1.35, life: 1.9 }); }
    return true;
  }
  /** Nothing going on, neither by itself nor by him. */
  get idle() { return !this.on.size; }

  /** One small thing at a time, well apart, never the same twice running. */
  private idling(dt: number) {
    if (!this.idle || this.rev > 0 || (this.wait -= dt) > 0) return;
    if (!this.bag.length) this.bag = Phaser.Utils.Array.Shuffle([...IDLE]);
    if (this.bag[0] === this.last) this.bag.push(this.bag.shift()!);
    this.wait = this.act(this.bag.shift()!) ? 6 + Math.random() * 6 : 1;
  }

  update(dt: number, time: number) {
    this.aside.update(dt); this.idling(dt);
    const sound = reactorSound();
    for (const [k, t] of [...this.on]) {
      const n = t + dt; if (n >= LAST[k]) this.on.delete(k); else this.on.set(k, n);
      sound?.cross(k, t, n);
      if (k === 'bird' && t < 1.75 && n >= 1.75) this.reset();
      if (k === 'wash' && Math.floor(t * 5) !== Math.floor(n * 5) && n < 2.8) { const p = iso(1.1, 2.4); this.puff(p.x + (Math.random() - 0.5) * 50, p.y - 6, 3.95, { rise: 26, drift: 12, size: 0.7, life: 1.1 }); }
    }
    this.rev = Math.max(0, this.rev - dt / 3.5); this.turned += dt * (3.2 + 16 * ease(this.rev * 1.6));
    this.left -= dt; if (this.left <= 0) this.reset(); this.flap = Math.max(0, this.flap - dt); this.tell();
    for (const p of this.puffs) { if (p.t > p.life) continue; p.t += dt; const k = p.t / p.life; p.img.setVisible(k > 0 && k < 1); if (k > 0) p.img.setPosition(p.x + p.drift * k, p.y - p.rise * k * (1.7 - 0.7 * k)).setScale(p.size * (0.25 + k)).setAlpha(Math.min(1, k * 9) * (1 - k)); }
    sound?.motion(ease(this.rev * 1.6), this.dark, this.surge, this.on);
    this.pose(time);
  }

  /** Everything where its clock says it is. */
  private pose(time: number) {
    // The turbine: turning, shaking a little when it lets off steam.
    const frame = 'reactorFly' + (Math.floor(this.turned * 2) % 8), shake = hold(this.at('steam'), 0, 0.3, 1.2, 1.8) * Math.sin(time / 9) * 1.1, hub = iso(TURB.gx + TURBINE.wheel.u, TURB.gy + TURBINE.v);
    if (this.wheel.texture.key !== frame) this.wheel.setTexture(frame);
    this.hull.setX(iso(TURB.gx + TURBINE.w / 2, TURB.gy + TURBINE.h / 2).x + shake); this.wheel.setX(hub.x + shake);

    // The hot cell: left arm, right arm (with the tea), the bow, the bear.
    const tea = this.at('tea'), bow = this.at('bow'), b = CELL.bear, pat = hold(tea, 0.2, 1, 3.4, 4.4), sip = hold(tea, 0.5, 1.4, 2.7, 3.8), fix = hold(bow, 0.8, 1.7, 3, 4);
    this.arm(0, 38 + (b.x - 6 - 38) * pat + (b.x - 9 - 38) * fix, 80 + (103 + 4 * Math.sin(tea * 9) - 80) * pat + (74 - 80) * fix);
    this.arm(1, 119 - (119 - b.x - 20) * sip, 70 + 11 * sip);
    this.bow.setRotation(bow < 0 ? 0 : 0.75 * ease(bow / 0.35) * (1 - ease((bow - 1.9) / 0.9)) + (bow > 1.9 && bow < 3 ? 0.08 * Math.sin(bow * 22) : 0));
    this.bear.setScale(1, 1 - 0.035 * pat * (0.5 + 0.5 * Math.sin(tea * 9)));

    // The water.
    const wash = this.at('wash'), fall = SHOWER.head.z - 6;
    for (const d of this.drops) { const k = (wash * 2.6 + d.at) % 1, on = wash > 0.1 + d.at * 0.25 && wash < LAST.wash - 0.35 - d.at * 0.2; d.img.setVisible(on).setPosition(d.x, d.y - fall * (1 - k * (0.6 + 0.4 * k))); }

    // The suit: up, bright, and flat again.
    const s = this.at('suit'), up = hold(s, 0, 0.5, 2.3, 2.9), foot = iso(HEAVY.gx + 0.56, HEAVY.gy + 0.55), charge = s < 0 ? 1 : s < 3.2 ? 1 - 0.96 * ease((s - 0.4) / 1.8) : 0.04 + 0.96 * ease((s - 3.2) / 2.3);
    this.suit.setY(foot.y - 4 - 3 * up); const dy = this.suit.y - SUIT.ch, dying = s > 1.7 && s < 2.9 && Math.sin(s * 40) > 0 ? 0.35 : 1;
    this.eyes.forEach((g, k) => g.setY(dy + SUIT.visor.y).setAlpha(up * dying * (k ? 0.8 : 0.95)));
    this.meter.setY(dy + SUIT.meter.y + 1).setScale(charge, 1).setFillStyle(charge > 0.5 ? 0x9dff7a : charge > 0.2 ? 0xf0b040 : 0xe8482c);

    // The bird: a nod now and then; down on the button; or stopped, looking at who did its job.
    const t = this.at('bird'), hand = this.at('hand'), nod = 0.07 * Math.sin(time / 420);
    this.bird.setRotation(t >= 0 ? (t < 1.75 ? Math.sin(t * 7.2) * 0.12 * t * (1 - ease((t - 1.3) / 0.4)) + 1.23 * ease((t - 1.35) / 0.4) : 1.23 * (1 - ease((t - 2) / 0.45)) + Math.sin((t - 2) * 7) * 0.26 * ease((t - 2.1) / 0.3) * (1 - ease((t - 2.3) / 1.4))) : hand >= 0 ? -0.2 * hold(hand, 0, 0.15, 1.1, 1.6) : nod);
    const down = (t > 1.7 && t < 2.1) || (hand >= 0 && hand < 0.3), key = 'reactorButton' + (down ? 1 : 0); if (this.button.texture.key !== key) this.button.setTexture(key);

    // The crane: the rod down into the water and up again.
    const dip = hold(this.at('crane'), 0.2, 2.2, 3.6, 5.8), sway = Math.sin(time / 1500) * 2 * (1 - dip), x = this.pool.x + sway, y = this.pool.y - 158 + 112 * dip, surface = this.pool.y - 10, dry = Phaser.Math.Clamp(surface - y, 0, ROD.h);
    this.rod.setPosition(x, y).setCrop(0, 0, ROD.w, dry); this.wetRod.setPosition(x, y).setVisible(dry < ROD.h).setCrop(0, dry, ROD.w, ROD.h - dry);
    this.cable.clear().lineStyle(4, 0x1c2624).lineBetween(this.tip.x, this.tip.y, x, y + 2).lineStyle(1.4, 0x9ab0a8).lineBetween(this.tip.x - 0.6, this.tip.y, x - 0.6, y + 2);

    this.swim(this.at('swim'));
    const k = this.at('knock'), q = iso(12.1, 10.9); this.two.setY(q.y + (k < 0 ? 0 : Math.abs(Math.sin(k * 25)) * -1.6 * (1 - k / LAST.knock)));
    for (const { l, base, pool } of this.lamps) { const f = 1 - 0.62 * this.dark * (0.9 + 0.1 * Math.sin(time / 23)); l.base = base * f; l.poolAlpha = pool * f; }
  }

  /** An arm, its claw at `x` along the front and `z` up; above the window it's out of sight. */
  private arm(k: number, x: number, z: number) { const p = this.cellAt(x, z), y0 = Math.max(0, z + 78 - (CELL.win.y + CELL.win.h + 2)); this.arms[k].setPosition(p.x, p.y).setCrop(0, y0, 48, 96 - y0); }

  /** Something long, with a jagged back, once round the far side of the core, deep down. */
  private swim(t: number) {
    const g = this.swimmer; g.setVisible(t >= 0); if (t < 0) { g.clear().setAlpha(1); return; }
    const head = Math.PI * 0.8 + (t / LAST.swim) * (Math.PI * 1.35 + 1.3), long = 1.35, n = 24, cx = this.pool.x, cy = this.pool.y + 14;
    const at = (s: number, off: number) => { const a = head - s * long, r = 1 + 0.035 * Math.sin(s * 9 - t * 5) + off / 118; return new Phaser.Math.Vector2(cx + Math.cos(a) * 128 * r, cy + Math.sin(a) * 80 * r); };
    const wide = (s: number) => (s < 0.12 ? 6 + 5 * Math.sqrt(s / 0.12) : s < 0.24 ? 11 - 3 * ease((s - 0.12) / 0.12) : 8 + 9 * Math.sin(Math.PI * Math.min(1, (s - 0.24) / 0.7)) ** 0.9 - 7.6 * ease((s - 0.55) / 0.45));
    const out: Phaser.Math.Vector2[] = [], back: Phaser.Math.Vector2[] = [];
    for (let k = 0; k <= n; k++) { const s = k / n, w = Math.max(0.4, wide(s)), jag = s > 0.2 && s < 0.92 && k % 2 ? 13 * Math.sin(Math.PI * (s - 0.16) / 0.8) : 0; out.push(at(s - (jag ? -0.012 : 0), w + jag)); back.unshift(at(s, -w)); }
    g.clear().fillStyle(0x06302a, 1).fillPoints([...out, ...back], true).setAlpha(0.62 * Math.min(1, t / 1.3, (LAST.swim - t) / 1.3));
  }
}
