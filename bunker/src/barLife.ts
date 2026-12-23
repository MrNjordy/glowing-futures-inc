import { smallPrint } from './barPrint';
import { counterCue } from './barAudio';
import Phaser from 'phaser';
import type { BunkerScene } from './BunkerScene';
import { Aside } from './aside';
import { FLOOR } from './bar';
import { ARCH, BAR, BOOTH, CRATES, DRUM, HATS, HOUSE, KEGS, JUKE, NEON, PASSED, PHOTO, PLANS, SHELF, STEPS, STOOL, TABLE, paintArch, paintBall, paintBar, paintBarBear, paintBoothBack, paintBoothShell, paintBoothTable, paintCrates, paintDrum, paintGlass, paintShot, paintHats, paintHouse, paintUnicorn, sepia, paintJuke, paintKegs, paintNeon, paintPassed, paintPhoto, paintPlan, paintShelf, paintSquare, paintSteps, paintStool, paintTable } from './barThings';
import { Jukebox } from './barMusic';
import { GUS, aboutBoss, besideBoss, hush, mabelSays, noteDrink, secret } from './barSecret';
import { decal } from './decor';
import { canvas, put } from './draw';
import { Dweller, buildDweller, facing, paintUniform, preloadEmployee } from './dweller';
import { type Employee, type Trait, keys } from './employeeData';
import { HW, iso } from './iso';
import { MOLE, paintCap, paintMole } from './mineThings';
import { useEmployee } from './polish';
import { staffLook } from './season';
import { slip } from './world';
import { longProp } from './works';

// Rock Bottom's furniture, its two regulars and the mole: where they are (tiles), what can be used,
// and what goes on by itself, one small thing at a time (`idling`): a cap drops off the ball and the
// mole puts it on its tab, Gus polishes a glass until it's dirtier, the old borer rumbles and
// everybody holds their drink. Each has a clock of its own and `pose` sets everything from it, so it
// always ends where it began. The drawings are in src/barThings.ts, the words in src/barSecret.ts.

const COUNTER = { gx: 2.7, gy: 1.25 }, BACK = { gx: 3, gy: 0.02 }, BOX = { gx: 0.1, gy: 0.2 }, TAB = { gx: 7.9, gy: 4.3 }, STAIR = { gx: 0, gy: 5.9 };
const GUS_AT = { x: 4.6, y: 0.8 }, STOOLS = [3.4, 5.4, 6.35], MABEL = 7.3, ROW = 2.15, END = { x: 8.33, y: 1.5 }, MOLE_AT = { x: 8.35, y: 4.0 }, KEG = { gx: 8.85, gy: 0.06 }, BOX_SEAT = { gx: 9.6, gy: 0.02 }, BALL_AT = { x: 4.7, y: 5.4, z: 215 }, BEAR = { x: 3.1, y: 1.52 }, FOIL = { x: 7.78, y: 1.6 };
const ORDER = { x: 4.5, y: 2.5 }, RACK = { gy: 4.8, up: 112 };

/** The tables: old cable drums, two stools each, on the far side so that one sees who's there. */
export const DRUMS = [[1.9, 3.95], [10.75, 4.6], [9.6, 6.7]] as const;

const hire = (id: number, name: string, job: string, traits: Partial<Employee['traits']>): Employee => ({ version: 1, id: 'b0c00000-0000-4000-8000-' + String(id).padStart(12, '0'), name, job, traits: Object.fromEntries(keys.map((k) => [k, traits[k] ?? 0])) as Record<Trait, number> });
/** They work here too, officially: Gus is the Mine's foreman, Mabel the quartermaster. */
const REGULARS = {
  gus: staffLook(hire(11, 'Gus Tully', 'Mine foreman', { outfit: 1, fabric: 3, trim: 1, skin: 2, build: 2, hair: 7, facial: 1, age: 2, glasses: 3, brow: 1, eyes: 2, nose: 2, mood: 0, idle: 1 })),
  mabel: staffLook(hire(12, 'Mabel Fenwick', 'Quartermaster', { outfit: 1, fabric: 4, trim: 1, skin: 0, hair: 2, colour: 5, age: 2, glasses: 1, eyes: 1, nose: 1, mood: 1, idle: 0 })),
};
const crewed = useEmployee && !new URLSearchParams(location.search).has('quiet');
export function preloadRegulars(scene: BunkerScene) { if (crewed) for (const p of Object.values(REGULARS)) preloadEmployee(scene, p); }

const JUKE_SAYS = ['It plays what it likes. You’ve changed what it likes.', 'Engineering calls this percussive maintenance.', 'One thump per customer. Nobody’s counting.'];
const MOLE_SAYS = ['It’s paying off its tab. It’s up to 1974.', 'It has never said what it’s drinking.', 'It counts them twice. So does Mabel.'];
const BEAR_SAYS = ['He had last orders. All of them.', 'He’s resting his eyes. Since Tuesday.', 'He’s holding the bar down.'];
const DRINKS = [['#22c8f4', '#d0fbff', '#0a5a94'], ['#8af05a', '#e6ffc8', '#2c7a24'], ['#c06cf4', '#f6e2ff', '#5a2490']] as const, FEELS = ['bang', 'rad', 'heart'] as const, FUMES = 11;

const IDLE = ['cap', 'polish', 'rumble', 'sip'] as const;
/** How long each lasts, in seconds. */
const LAST = { cap: 5.6, polish: 5, rumble: 3.6, sip: 4.2, pour: 5.4, thump: 1.2, mole: 2.2, bear: 2.4, hang: 2.2 };
type Pic = Phaser.GameObjects.Image; type Clock = keyof typeof LAST; type P2 = { x: number; y: number };
const ease = (k: number) => { const q = Phaser.Math.Clamp(k, 0, 1); return q * q * (3 - 2 * q); };
/** 0, up to 1 between `a` and `b`, back to 0 between `c` and `d`. */
const hold = (t: number, a: number, b: number, c: number, d: number) => (t < 0 ? 0 : ease((t - a) / (b - a)) * (1 - ease((t - c) / (d - c))));
/** The dance floor's colours, one set for each tune. */
const SETS = [[0xff5aa8, 0x7a6cff, 0xffc45a, 0x4ae0b0], [0x5ab8ff, 0xb07aff, 0x5af0d0, 0xf08ad0], [0xff8a4a, 0xffd85a, 0xff5a6a, 0xc8ff7a]];

export class BarLife {
  private aside: Aside; private music: Jukebox;
  /** Seconds since each began; not in it: not happening. */
  private on = new Map<Clock, number>();
  private gus?: Dweller; private mabel?: Dweller;
  private ball!: Pic; private beam!: Pic; private cord!: Pic; private squares: Pic[] = []; private lights!: Pic; private juke!: Pic; private jukeAt!: P2; private neon!: Pic;
  private mole!: Pic; private bear!: Pic; private cap!: Pic; private hat!: Pic; private glasses: Pic[] = []; private rag!: Pic; private fumes: Pic[] = [];
  private toast!: Pic; private shell!: Pic; private booth?: { x: number }; private hosted = false; private drink = 0; private poured = 0; private drunk = false; private at: P2 = ORDER; private wait = 6; private last = ''; private bag: string[] = []; private greeted = false; private dusk = 0;

  constructor(private scene: BunkerScene) {
    this.aside = new Aside(scene); const gone = new AbortController(); this.music = new Jukebox(gone.signal); scene.events.once('shutdown', () => gone.abort());
  }

  *build(): Generator<void, void> {
    const { scene } = this, object = 'object' as const, lit = (img: Pic) => img.setPipeline('Light2D');
    const say = (who: string, lines: string[], gx: number, gy: number, up: number) => { let n = 0; return () => this.aside.say(who, lines[n++ % lines.length], gx, gy, up); };
    const quiet = (who: string) => () => this.aside.speaks(who);
    /** Where he is if he's sitting at the bar: he can order, and be talked to, without getting up. */
    const here = (spot: P2) => () => (this.atBar ? scene.here : spot);

    // Behind the bar, the bar, and nobody but Gus back there.
    longProp(scene, 'barShelf', paintShelf(), BACK.gx, BACK.gy, SHELF.w, SHELF.h, SHELF.tall, SHELF.pad);
    longProp(scene, 'barCounter', paintBar(), COUNTER.gx, COUNTER.gy, BAR.w, BAR.h, BAR.tall + 4, BAR.pad);
    scene.solids.push({ x0: COUNTER.gx, y0: 0, x1: COUNTER.gx + BAR.w, y1: COUNTER.gy + BAR.h });
    yield;

    // Gus and Mabel. (Gus first: sitting at the bar, E is for ordering.)
    for (const who of ['gus', 'mabel'] as const) if (crewed) {
      const p = REGULARS[who]; yield* paintUniform(scene, p);
      const meta = buildDweller(scene, 'hybrid', p); if (!meta) continue;
      const d = this[who] = new Dweller(scene, meta); for (const s of [...d.sprites, d.shadow, d.bubble]) scene.flat(s);
      d.onPart = (s) => scene.flat(s); d.setScale(98 / d.heightAt(1)); d.walking = false; const at = who === 'gus' ? GUS_AT : { x: MABEL, y: ROW }, f = iso(at.x, at.y); d.place(f.x, f.y, at.x + at.y);
      if (who === 'mabel') { d.seat = { x: at.x, y: at.y, z: STOOL.seat, face: 'SW', knees: { x: 0, y: 0.26 }, depth: at.x + at.y + 0.05, shins: at.x + at.y + 0.06 }; d.facing = 'SW'; }
      yield;
    }
    const face = (d: Dweller | undefined) => (d ? [d.body, ...(d.head ? [d.head] : [])] : []);
    if (this.gus) scene.interact.add({ name: 'Gus', kind: 'character', shapes: face(this.gus), reach: 0.75, spot: here(ORDER), available: () => !this.on.has('pour'), quiet: quiet('gus'), prompt: () => 'E · Order', verb: () => 'Order', use: () => this.order(), tagAt: () => ({ x: this.gus!.body.x, y: this.gus!.body.y - 108 }) });
    if (this.mabel) scene.interact.add({ name: 'Mabel', kind: 'character', shapes: face(this.mabel), reach: 0.7, spot: () => ({ x: 7.4, y: 3.3 }), quiet: quiet('mabel'), prompt: () => 'E · Talk to Mabel', verb: () => 'Talk', use: () => this.aside.say('mabel', 'Mabel · “' + mabelSays() + '”', MABEL, ROW, 128), tagAt: () => ({ x: this.mabel!.body.x, y: this.mabel!.body.y - 108 }) });

    const g = paintCrates(); put(scene, 'barCrates', g.c); scene.prop('barCrates', 1.25, 0.06, CRATES.w, CRATES.h, { dy: CRATES.pad });
    // Stools.
    put(scene, 'barStool', paintStool());
    const stool = (x: number, y: number) => { const f = iso(x, y); scene.solids.push({ x0: x - 0.15, y0: y - 0.15, x1: x + 0.15, y1: y + 0.15 }); return lit(scene.add.image(f.x, f.y + 8, 'barStool').setOrigin(0.5, 1).setDepth(x + y)); };
    /** A stool, and him on it, his knees toward whatever it stands at. */
    const seat = (x: number, y: number, face: 'NE' | 'NW' | 'SE' | 'SW', spot: P2) => { const [kx, ky] = { NE: [0, -0.2], NW: [-0.2, 0], SE: [0.26, 0], SW: [0, 0.26] }[face], back = face[0] === 'N'; scene.addSeats('Stool', [stool(x, y)], spot, [{ x, y, z: STOOL.seat, face, knees: { x: kx, y: ky }, depth: x + y + 0.05, shins: x + y + (back ? -0.01 : 0.06) }]); };
    for (const x of STOOLS) seat(x, ROW, 'NE', { x: x + 0.1, y: 3.3 });
    stool(MABEL, ROW); seat(END.x, END.y, 'NW', { x: 8.5, y: 2.5 });
    const kegs = paintKegs(); put(scene, 'barKegs', kegs.c); scene.prop('barKegs', KEG.gx, KEG.gy, KEGS.w, KEGS.h, { dy: KEGS.pad });
    scene.solids.push({ x0: COUNTER.gx + BAR.w, y0: 0, x1: BOX_SEAT.gx, y1: 1.35 }); // (no way in between them)
    DRUMS.forEach(([x, y], k) => {
      put(scene, 'barDrum' + k, paintDrum(11 + k)); const f = iso(x, y); lit(scene.add.image(f.x, f.y + DRUM.h - 72, 'barDrum' + k).setOrigin(0.5, 1).setDepth(x + y + 0.1)); scene.solids.push({ x0: x - 0.3, y0: y - 0.3, x1: x + 0.3, y1: y + 0.3 });
      seat(x - 0.68, y, 'SE', { x: x - 0.68, y: y + 0.6 }); seat(x, y - 0.68, 'SW', { x: x + 0.65, y: y - 0.7 });
    });
    yield;

    // The boss's box. One can't say whether the boss is in.
    const back = paintBoothBack(), mid = paintBoothTable(), o = iso(BOX_SEAT.gx, BOX_SEAT.gy), hung = (key: string, c: HTMLCanvasElement, depth: number) => { put(scene, key, c); return lit(scene.add.image(o.x, o.y, key).setOrigin((BOOTH.h * HW + BOOTH.pad) / c.width, (BOOTH.tall + BOOTH.pad) / c.height).setDepth(depth)); };
    hung('barBooth', back.c, 10.6); hung('barBoothTable', mid.c, 10.8); const shell = this.shell = hung('barBoothShell', paintBoothShell().c, 11); scene.solids.push({ x0: BOX_SEAT.gx, y0: 0, x1: BOX_SEAT.gx + BOOTH.w, y1: BOX_SEAT.gy + BOOTH.h });
    put(scene, 'barBoss', paintGlass('#c03a4a', '#ffd0c8')); this.toast = scene.add.image(0, 0, 'barBoss').setOrigin(0.5, 1).setDepth(10.85);
    const by = { x: 10.4, y: 2.6 };
    scene.interact.add({ name: 'Reserved', kind: object, shapes: [shell], reach: 0.7, spot: () => by, available: () => !secret.vouched, quiet: quiet('gus'), prompt: () => 'E · Look', verb: () => 'Look', use: () => { this.aside.say('gus', 'Gus · “' + aboutBoss() + '”', GUS_AT.x, GUS_AT.y, 122); if (this.idle) this.act('sip'); } });
    const place = [1.1].map((u) => ({ x: BOX_SEAT.gx + u, y: 0.62, z: BOOTH.seat, face: 'SW' as const, knees: { x: 0, y: 0.3 }, depth: 10.7, shins: 10.71 }));
    scene.addSeats('The boss’s table', [shell], by, place, () => secret.vouched); this.booth = place[0];

    // Drinks, and the one Gus polishes.
    DRINKS.forEach(([a, b, d], k) => { put(scene, 'barGlass' + k, paintShot(a, b, d)); this.glasses.push(scene.add.image(0, 0, 'barGlass' + k).setOrigin(0.5, 1).setScale(1.3).setVisible(false)); });
    for (let i = 0; i < FUMES; i++) this.fumes.push(scene.add.image(0, 0, 'glow').setAlpha(0).setVisible(false));
    put(scene, 'barRag', paintGlass('rgba(200,220,210,.3)', 'rgba(255,255,255,.2)')); this.rag = scene.add.image(0, 0, 'barRag').setOrigin(0.5, 1).setDepth(GUS_AT.x + GUS_AT.y + 0.1).setVisible(false);
    yield;

    // The bear, off duty.
    put(scene, 'barBear', paintBarBear()); const b = iso(BEAR.x, BEAR.y); this.bear = lit(scene.add.image(b.x, b.y - BAR.tall + 8, 'barBear').setOrigin(0.5, 1).setDepth(BEAR.x + BEAR.y + 0.4));
    const rests = say('bear', BEAR_SAYS, BEAR.x, BEAR.y, 104);
    scene.interact.add({ name: 'Bear', kind: object, shapes: [this.bear], reach: 0.7, spot: () => ({ x: 2.35, y: 2.45 }), available: () => !this.on.has('bear'), quiet: quiet('bear'), prompt: () => 'E · Wake him', verb: () => 'Wake', use: () => { this.start('bear'); rests(); } });

    // Somebody left this by the end stool.
    put(scene, 'barFoil', paintUnicorn()); const u = iso(FOIL.x, FOIL.y), foil = lit(scene.add.image(u.x, u.y - BAR.tall + 3, 'barFoil').setOrigin(0.5, 1).setDepth(FOIL.x + FOIL.y + 0.3)), folded = say('foil', ['Folded from the foil out of a bottle cap.', 'Nobody saw who left it.'], FOIL.x, FOIL.y, 92);
    scene.interact.add({ name: 'Foil', kind: object, shapes: [foil], reach: 0.5, spot: () => ({ x: 8.1, y: 2.9 }), quiet: quiet('foil'), prompt: () => 'E · Look', verb: () => 'Look', use: folded });

    // The jukebox.
    const j = paintJuke(), jx = (JUKE.h * HW + JUKE.pad) / j.c.width, jy = (JUKE.tall + 8 + JUKE.pad) / j.c.height; put(scene, 'barJuke', j.c); put(scene, 'barJukeLit', paintJuke(true).c);
    this.jukeAt = iso(BOX.gx, BOX.gy); const deep = BOX.gx + BOX.gy + (JUKE.w + JUKE.h) / 2;
    this.juke = lit(scene.add.image(0, 0, 'barJuke').setOrigin(jx, jy).setDepth(deep)); this.lights = scene.add.image(0, 0, 'barJukeLit').setOrigin(jx, jy).setDepth(deep + 0.001);
    scene.solids.push({ x0: BOX.gx, y0: BOX.gy, x1: BOX.gx + JUKE.w, y1: BOX.gy + JUKE.h + 0.05 });
    const plays = say('juke', JUKE_SAYS, 0.6, 0.8, 142);
    scene.interact.add({ name: 'Jukebox', kind: object, shapes: [this.juke], reach: 0.8, spot: () => ({ x: 1.5, y: 1.5 }), available: () => !this.on.has('thump'), quiet: quiet('juke'), prompt: () => 'E · Thump', verb: () => 'Thump', use: () => { this.start('thump'); this.music.play(this.music.tune + 1); plays(); } });
    yield;

    // The dance floor, and the ball over it.
    put(scene, 'barSquare', paintSquare(FLOOR.size));
    for (let u = 0; u < FLOOR.n; u++) for (let v = 0; v < FLOOR.n; v++) { const p = iso(FLOOR.x + (u + 0.5) * FLOOR.size, FLOOR.y + (v + 0.5) * FLOOR.size); this.squares.push(scene.add.image(p.x, p.y, 'barSquare').setDepth(-9000).setBlendMode(Phaser.BlendModes.ADD)); }
    put(scene, 'barBall', paintBall()); const m = iso(BALL_AT.x, BALL_AT.y);
    this.cord = scene.add.image(m.x, m.y - BALL_AT.z - 24, 'mote').setOrigin(0.5, 1).setDisplaySize(2, 120).setTint(0x2a1c14).setDepth(4899);
    this.beam = scene.add.image(m.x, m.y - BALL_AT.z, 'glow').setBlendMode(Phaser.BlendModes.ADD).setTint(0xffd8f0).setScale(0.62).setAlpha(0.35).setDepth(4900);
    this.ball = scene.add.image(m.x, m.y - BALL_AT.z, 'barBall').setDepth(4901);
    scene.interact.add({ name: 'Dance floor', kind: object, shapes: [this.ball], reach: 1.35, spot: () => ({ x: BALL_AT.x, y: BALL_AT.y }), prompt: () => (scene.dancing ? 'E · Stop' : 'E · Dance'), verb: () => (scene.dancing ? 'Stop' : 'Dance'), promptAt: () => ({ x: m.x, y: m.y - 128 }), use: () => { scene.dancing = scene.dancing ? 0 : 0.001; } });

    // The mole and its tab.
    const t = paintTable(); put(scene, 'barTable', t.c); const table = scene.prop('barTable', TAB.gx, TAB.gy, TABLE.w, TABLE.h, { dy: TABLE.pad, solid: false }); scene.solids.push({ x0: 7.8, y0: 3.7, x1: 8.9, y1: 5.15 });
    put(scene, 'barMole', paintMole()); this.mole = lit(scene.add.image(0, 0, 'barMole').setOrigin(0.5, 1).setDepth(MOLE_AT.x + MOLE_AT.y));
    put(scene, 'barCap', paintCap(true)); this.cap = scene.add.image(0, 0, 'barCap').setVisible(false);
    const owes = say('mole', MOLE_SAYS, MOLE_AT.x, MOLE_AT.y, 104);
    scene.interact.add({ name: 'The mole', kind: 'character', shapes: [this.mole, table], reach: 0.8, spot: () => ({ x: 7.4, y: 5.5 }), available: () => !this.on.has('mole'), quiet: quiet('mole'), prompt: () => 'E · Ask about the tab', verb: () => 'Ask', use: () => { this.start('mole'); owes(); }, tagAt: () => ({ x: this.mole.x, y: this.mole.y - MOLE.h - 12 }) });

    // On the walls: the sign, the plan, the photo, the hats, the way out.
    decal(scene, 'barNeon', 'ne', NEON.tiles, NEON.h, paintNeon); this.neon = scene.onWall('barNeon', 'ne', 5.35, 148).setPipeline('MultiPipeline').setDepth(-4940);
    decal(scene, 'barPlan', 'ne', PLANS.tiles, PLANS.h, paintPlan); const plan = scene.onWall('barPlan', 'ne', 8.55, 132);
    const reads = say('plan', ['Rehearsed nightly.', 'Step three has never failed.'], 8.55, 0, 182);
    scene.interact.add({ name: 'Emergency plan', kind: object, shapes: [plan], reach: 0.8, spot: () => ({ x: 9.1, y: 2.45 }), quiet: quiet('plan'), prompt: () => 'E · Read', verb: () => 'Read', use: reads });
    const you = portrait(scene); decal(scene, 'barPhoto', 'nw', PHOTO.tiles, PHOTO.h, (ctx, w, h) => paintPhoto(ctx, w, h, you)); const photo = scene.onWall('barPhoto', 'nw', 2.2, 126), sees = say('photo', ['Staff party, July 1921. A good turnout.', 'Everybody looks well.'], 0, 2.2, 190); // (Nobody says he's in it.)
    scene.interact.add({ name: 'Staff photo', kind: object, shapes: [photo], reach: 0.7, spot: () => ({ x: 0.9, y: 2.5 }), quiet: quiet('photo'), prompt: () => 'E · Look', verb: () => 'Look', use: sees });
    decal(scene, 'barHouse', 'nw', HOUSE.tiles, HOUSE.h, paintHouse); scene.onWall('barHouse', 'nw', RACK.gy, 166);
    decal(scene, 'barHats', 'nw', HATS.tiles, HATS.h, (ctx, w) => paintHats(ctx, w)); decal(scene, 'barHat', 'nw', HATS.tiles, HATS.h, (ctx, w) => paintHats(ctx, w, true));
    const hats = scene.onWall('barHats', 'nw', RACK.gy, RACK.up); this.hat = scene.onWall('barHat', 'nw', RACK.gy, RACK.up).setDepth(-4949).setVisible(false);
    scene.interact.add({ name: 'Hats', kind: object, shapes: [hats], reach: 0.8, spot: () => ({ x: 0.9, y: 4.6 }), available: () => !this.on.has('hang'), quiet: () => this.aside.speaks('gus') || this.aside.speaks('mabel'), prompt: () => (secret.vouched ? 'E · Hang yours up' : 'E · Look'), verb: () => (secret.vouched ? 'Hang' : 'Look'), use: () => this.hats() });
    decal(scene, 'barArch', 'nw', ARCH.tiles, ARCH.h, paintArch); const arch = scene.onWall('barArch', 'nw', STAIR.gy + 0.6, ARCH.h / 2);
    decal(scene, 'barPassed', 'nw', PASSED.tiles, PASSED.h, paintPassed); scene.onWall('barPassed', 'nw', STAIR.gy + 0.6, 162);
    const st = paintSteps(); put(scene, 'barSteps', st.c); const steps = scene.prop('barSteps', STAIR.gx, STAIR.gy, STEPS.w, STEPS.h, { dy: STEPS.pad });
    scene.interact.add({ name: 'Back to work', kind: object, shapes: [steps, arch], outline: [steps], reach: 0.8, spot: () => ({ x: 1.3, y: 6.5 }), prompt: () => 'E · Go up', verb: () => 'Go up', use: () => slip('mine') });
    this.readPrint=smallPrint(scene,[
      [0,2.2,88,92,'STAFF PARTY · JULY 1921'],
      [0,4.8,166,78,'HOUSE RULES\n1. THERE IS NO BAR.\n2. SEE RULE 1.'],
      [0,4.8,94,60,'HATS. JUST HATS.'],
      [0,6.5,162,78,'THIS ROOM HAS PASSED INSPECTION.\nTHERE WAS NO INSPECTION.'],
      [5.35,0,148,192,'ROCK BOTTOM\nIT’S ALL UP FROM HERE.'],
      [8.55,0,132,70,'EMERGENCY PLAN\n1. SIT.\n2. ORDER.\n3. STAY UNTIL IT PASSES.'],
      [.8,.68,41,15,'BUTTONS: DECORATIVE\nTHUMP HERE'],
      [1.85,.61,47,48,'FRAGILE'], [1.85,.61,15,56,'GRAVEL'],
      [3.1,1.52,59,16,'CLOSED'], [5.35,1.76,15,106,'BORER BLADE NO. 2 · DO NOT LEAN'],
      [4.6,2.94,0,114,'GRAVEL · THIS WAY UP'],
      [8.35,5.1,15,42,'TAB · SINCE 1961'],
      [9.15,1.16,6,24,'GRAVEL'], [9.15,.42,6,24,'GRAVEL'],
      [11.37,2.02,88,46,'VACANT     ENGAGED'], [11.37,2.02,45,38,'RESERVED'],
    ]);
    this.pose(0);
  }

  /** Sitting at the bar itself, not at a table. */
  private get atBar() { const s = this.scene.me?.seat; return this.scene.sitting && !!s && s.x < 8.6 && s.y <= ROW && s.x > COUNTER.gx; }
  /** Nothing going on, neither by itself nor by him. */
  get idle() { return !this.on.size; }
  private t(what: Clock) { return this.on.get(what) ?? -1; }
  private start(what: Clock) { this.on.set(what, 0); }

  private order() {
    this.drink = this.poured++ % 3; this.drunk = false; this.at = { ...this.scene.here }; this.on.delete('polish'); this.start('pour');
    const sat = this.scene.me?.seat; if (!sat) this.scene.place(this.at, 'NE'); if (sat) this.at = { x: sat.x, y: sat.y };
    this.aside.say('gus', 'Gus · “' + GUS[this.drink] + '”', GUS_AT.x, GUS_AT.y, 122);
  }
  /** The hats: only hats, until Mabel has said he's all right. */
  private hats() {
    if (secret.vouched) { this.start('hang'); return; }
    const [who, line] = hush();
    if (who === 'gus') this.aside.say('gus', 'Gus · “' + line + '”', GUS_AT.x, GUS_AT.y, 122); else this.aside.say('mabel', 'Mabel · “' + line + '”', MABEL, ROW, 128);
  }

  /** Start one of the things the bar does by itself. False if it can't just now. */
  act(what: string) {
    if (!(IDLE as readonly string[]).includes(what) || this.on.has(what as Clock) || (what === 'polish' && (this.on.has('pour') || !this.gus)) || (what === 'cap' && this.on.has('mole'))) return false;
    this.start(what as Clock); this.last = what;
    if (what === 'rumble') { this.gus?.emote('bang'); this.aside.say('gus', 'Gus · “Hold your drinks.”', GUS_AT.x, GUS_AT.y, 122); }
    return true;
  }
  /** One small thing at a time, well apart, never the same twice running. */
  private idling(dt: number) {
    if (!this.idle || (this.wait -= dt) > 0) return;
    if (!this.bag.length) this.bag = Phaser.Utils.Array.Shuffle([...IDLE]);
    if (this.bag[0] === this.last) this.bag.push(this.bag.shift()!);
    this.wait = this.act(this.bag.shift()!) ? 8 + Math.random() * 7 : 1;
  }

  update(dt: number, time: number) {
    this.aside.update(dt); this.music.update(); this.idling(dt);
    const had = this.t('hang');
    for (const [k, t] of [...this.on]) { const n = t + dt; counterCue(k, t, n); if (n >= LAST[k]) this.on.delete(k); else this.on.set(k, n); }
    const me = this.scene.here;
    // His hat is on its peg, the rack swings in, and he's through: if he's still standing there.
    if (had >= 0 && had < 1.3 && this.t('hang') >= 1.3 && Math.hypot(me.x - 0.9, me.y - 4.6) < 1.3) slip('den');
    // He drinks it, if he waited for it.
    if (!this.drunk && this.t('pour') >= 3.9) { this.drunk = true; if (this.holding) { noteDrink(); this.scene.me?.emote(FEELS[this.drink]); } }
    if (!this.greeted && Math.hypot(me.x - ORDER.x, me.y - ORDER.y) < 2.4) { this.greeted = true; this.gus?.emote('heart'); }
    // In the booth, for the first time.
    const inBooth = !!this.booth && this.scene.me?.seat === this.booth; if (inBooth && !this.hosted) { const line = besideBoss(); if (line) this.aside.say('gus', 'Gus · “' + line + '”', GUS_AT.x, GUS_AT.y, 122); } this.hosted = inBooth;
    const look = (d: Dweller | undefined, at: P2) => { if (!d) return; const a = iso(at.x, at.y), b = iso(me.x, me.y); d.facing = Math.hypot(me.x - at.x, me.y - at.y) < 4 ? facing(b.x - a.x, b.y - a.y) : 'S'; };
    look(this.gus, GUS_AT); const p = this.t('pour'); if (this.gus && p >= 0 && p < 1.1) this.gus.facing = 'NE'; if (this.gus && this.on.has('polish')) this.gus.facing = 'S';
    this.gus?.update(dt); this.mabel?.update(dt);
    this.pose(time / 1000);
  }
  /** Whether he's still where he ordered. */
  private get holding() { const h = this.scene.here, s = this.scene.me?.seat, q = s ?? h; return Math.hypot(q.x - this.at.x, q.y - this.at.y) < 0.35; }

  private readPrint?: () => void;
  /** Everything where its clock says it is. */
  private pose(time: number) {
    this.readPrint?.();
    const r = this.t('rumble'), shake = hold(r, 0, 0.3, 2, 3.5) * Math.sin(r * 47) * 1.6, beat = 0.5 + 0.5 * Math.sin(time * 6.8), { scene } = this;
    // The jukebox, and its thump.
    const th = this.t('thump'), knock = th >= 0 ? Math.sin(th * 34) * 3.4 * (1 - ease(th / 0.7)) : 0, dark = th >= 0 && th < 0.45;
    this.juke.setPosition(this.jukeAt.x + knock + shake, this.jukeAt.y); this.lights.setPosition(this.juke.x, this.juke.y).setAlpha(dark ? 0.1 : 0.62 + 0.38 * beat);
    this.neon.setTint(Math.sin(time * 1.7) > 0.985 || Math.sin(time * 0.61) > 0.996 ? 0x857a88 : 0xffffff);
    // The floor: a slow drift of colour; brighter under his feet; all of it when he dances.
    const set = SETS[this.music.tune], me = scene.here; this.dusk += ((scene.dancing ? 1 : 0) - this.dusk) * 0.08;
    this.squares.forEach((q, i) => {
      const u = Math.floor(i / FLOOR.n), v = i % FLOOR.n, x = FLOOR.x + (u + 0.5) * FLOOR.size, y = FLOOR.y + (v + 0.5) * FLOOR.size, step = Math.floor(time / 0.92);
      const near = Math.max(0, 1 - Math.hypot(me.x - x, me.y - y) / 0.85);
      q.setTint(set[(u + v * 3 + step) % 4]).setAlpha(dark ? 0.06 : Math.min(0.85, 0.3 + 0.1 * Math.sin(time * 2 + u * 1.7 + v * 2.3) + near * 0.45 + this.dusk * (0.12 + 0.2 * beat * ((u + v + step) % 2))));
    });
    // The ball, and the cap that comes off it: down, along the floor, up to the mole.
    const m = iso(BALL_AT.x, BALL_AT.y), sway = Math.sin(time * 0.9) * 2 + shake; this.ball.setPosition(m.x + sway, m.y - BALL_AT.z).setRotation(Math.sin(time * 0.5) * 0.12); this.beam.setPosition(this.ball.x, this.ball.y).setAlpha(dark ? 0.1 : 0.28 + 0.16 * beat);
    const c = this.t('cap'), to = { x: 7.55, y: 5.35 };
    if (c >= 0 && c < 5.1) {
      const f = Math.min(1, c / 0.62), roll = ease((c - 0.6) / 2.4), up = ease((c - 4.1) / 0.8), g = iso(BALL_AT.x + (to.x - BALL_AT.x) * roll, BALL_AT.y + (to.y - BALL_AT.y) * roll), e = iso(8.2, 4.6);
      const z = c < 0.62 ? (BALL_AT.z - 20) * (1 - f * f) : 22 * Math.abs(Math.sin((c - 0.62) * 5)) * Math.max(0, 1 - (c - 0.62) / 1.2);
      this.cap.setVisible(true).setPosition(g.x + (e.x - g.x) * up, g.y - 5 - z + (e.y - TABLE.tall - g.y) * up - Math.sin(up * Math.PI) * 26).setRotation(c < 3 ? c * 9 : 27).setDepth(up > 0 ? 13.4 : BALL_AT.x + BALL_AT.y + 1.8 * roll);
    } else this.cap.setVisible(false);
    // The mole: ducks when asked, leans over for a cap.
    const q = iso(MOLE_AT.x, MOLE_AT.y), a = this.t('mole'), lean = hold(c, 3, 3.8, 4.9, 5.5); this.mole.setPosition(q.x - 8 * lean + shake, q.y - 14 + 20 * hold(a, 0, 0.25, 1, 1.5) + 3 * lean + Math.sin(time * 2.1) * 0.7).setRotation(-0.16 * lean);
    // The bear breathes, and turns over in his sleep.
    const w = this.t('bear'), s = iso(BEAR.x, BEAR.y), breath = Math.sin(time * 1.8); this.bear.setPosition(s.x + shake * 0.7 + (w >= 0 ? Math.sin(w * 16) * 2.4 * (1 - ease(w / 0.8)) : 0), s.y - BAR.tall + 8).setScale(1 + breath * 0.012, 1 - breath * 0.02 + 0.08 * hold(w, 0, 0.3, 0.8, 2.2));
    // Gus polishes; Gus pours.
    const z = this.t('polish'); if (this.gus && z >= 0) { const rub = Math.sin(z * 12); this.rag.setVisible(true).setPosition(this.gus.body.x + rub * 3, this.gus.body.y - 38 + Math.cos(z * 12) * 1.5).setRotation(rub * 0.1).setTint(Phaser.Display.Color.GetColor(255 - z * 26, 255 - z * 32, 255 - z * 40)); } else this.rag.setVisible(false);
    const p = this.t('pour');
    this.glasses.forEach((g, k) => {
      const show = k === this.drink && p >= 1.1 && p < 5.1; g.setVisible(show); if (!show) return;
      const slide = ease((p - 1.2) / 0.8), gx = GUS_AT.x + (this.at.x - GUS_AT.x) * slide, b = iso(Math.min(gx, 7.8), 1.62), up = this.holding ? hold(p, 2.7, 3.3, 4, 4.5) : 0, d = scene.me, h = d ? { x: d.body.x + (d.facing === 'NW' ? -21 : 21), y: d.sprites[d.sprites.length - 1].y + 4 } : b;
      g.setPosition(b.x + (h.x - b.x) * up + shake * 0.5, b.y - BAR.tall + 2 + (h.y - b.y + BAR.tall) * up).setRotation(-0.5 * hold(p, 3.2, 3.5, 3.9, 4.2) * up).setDepth(up > 0.02 ? this.at.x + this.at.y - 0.12 : gx + 1.9).setAlpha(1 - ease((p - 4.7) / 0.4));
    });
    // It fumes, more so once it's on the counter, and leaves a little behind.
    const from = this.glasses[this.drink], fuming = p >= 1.2 && p < 5.1, tint = Phaser.Display.Color.HexStringToColor(DRINKS[this.drink][0]).color;
    this.fumes.forEach((f, i) => {
      const k = (time * 0.55 + i / FUMES) % 1; f.setVisible(fuming); if (!fuming) return;
      f.setPosition(from.x + Math.sin(k * 5 + i * 2.1) * (1.5 + k * 9), from.y - 23 - k * 58).setScale(0.07 + k * 0.13).setTint(i % 3 ? tint : 0xffffff).setAlpha(0.95 * Math.sin(Math.min(1, k * 1.6 + 0.12) * Math.PI * 0.5) * (1 - k) * from.alpha).setDepth(from.depth + 0.01);
    });
    // With him in it, the box goes thin, so that he can be seen. Nobody else in there can.
    const thin = this.hosted ? 0.1 : 1; this.shell.setAlpha(Math.abs(this.shell.alpha - thin) < 0.01 ? thin : this.shell.alpha + (thin - this.shell.alpha) * 0.12);
    // There's a drink. Now and then it's lifted.
    const sp = this.t('sip'), lift = hold(sp, 0.6, 1.3, 2.4, 3.2), n = iso(BOX_SEAT.gx + 0.27, BOX_SEAT.gy + 1.52); this.toast.setPosition(n.x - 3 * lift + shake * 0.5, n.y - 33 - 13 * lift).setRotation(-0.5 * hold(sp, 1.3, 1.6, 2.1, 2.4));
    // His hat, on the empty peg for as long as it takes.
    this.hat.setVisible(this.t('hang') >= 0.15);
  }
}

/** Him, facing front, as he looks today, browned: for the staff photo. Nothing if he can't be drawn. */
function portrait(scene: BunkerScene) {
  const meta = buildDweller(scene, 'hybrid'); if (!meta) return undefined;
  const d = new Dweller(scene, meta); d.walking = false; d.place(0, 0, 0); d.update(0);
  const seen = d.sprites.filter((s) => s.visible), box = seen.map((s) => ({ s, k: Math.abs(s.scaleX), x: s.x - s.displayOriginX * Math.abs(s.scaleX), y: s.y - s.displayOriginY * s.scaleY }));
  const x0 = Math.min(...box.map((b) => b.x)), y0 = Math.min(...box.map((b) => b.y)), x1 = Math.max(...box.map((b) => b.x + b.s.frame.realWidth * b.k)), y1 = Math.max(...box.map((b) => b.y + b.s.frame.realHeight * b.s.scaleY)), z = 2 / box[0].k, { c, ctx } = canvas((x1 - x0) * z, (y1 - y0) * z);
  for (const { s, k, x, y } of box) { const f = s.frame; ctx.drawImage(f.source.image as CanvasImageSource, f.cutX, f.cutY, f.cutWidth, f.cutHeight, (x - x0 + f.x * k) * z, (y - y0 + f.y * s.scaleY) * z, f.cutWidth * k * z, f.cutHeight * s.scaleY * z); }
  for (const o of [...d.sprites, d.shadow, d.bubble]) o.destroy();
  // Only him, without the empty space round him.
  const { data, width: w, height: h } = ctx.getImageData(0, 0, c.width, c.height); let l = w, t = h, r = 0, b = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > 40) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
  if (r <= l || b <= t) return undefined;
  const out = canvas(r - l + 1, b - t + 1); out.ctx.drawImage(c, -l, -t); return sepia(out.c);
}
