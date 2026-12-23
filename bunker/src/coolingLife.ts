import { tunnelSound } from './sound';
import Phaser from 'phaser';
import { Aside } from './aside';
import { decal } from './decor';
import { put } from './draw';
import { HH, HW, iso } from './iso';
import { FT } from './works';
import type { BunkerScene } from './BunkerScene';
import { COLA, COSY, ICE, WATER, paintColas, paintCosy, paintDays, paintEye, paintGauge, paintIce, paintLunch, paintRecycler, paintTag } from './coolingThings';

// The Cooling Tunnel's furniture: where it stands (tiles), what can be used, and what the tunnel does by
// itself, one small thing at a time (`idling`): the hot pipe lets off steam and the gauges jump,
// something in the ice opens an eye, coloured light gets out round the hatch until somebody notices.
// Each has a clock of its own and `pose` sets everything from it, so it always ends where it began.
// The drawings are in src/coolingThings.ts, the pipes and the hatch in src/cooling.ts.
//
// Keep clear: the staff's way along gy 1.5 and up to the north door at gx 1.5, both doorways, the
// arrival spots (world/core/spots.ts), and the whole front edge east of the ice.

export type Works = { hatch: Phaser.GameObjects.Image; at: { gx: number; gy: number; w: number; h: number }; hot: number; cold: number; pipesFrom: number; leak: number; gauges: { gx: number; up: number; at: number }[]; /** One knock on the hatch. */ thump: () => void };

const TAP = { gx: 2.62, gy: 0.03 }, BLOCK = { gx: 0.06, gy: 2.24 }, COSY_AT = { gx: 5.98, gy: 0.52, z: 58 }, COLAS = { gx: 11.75, gy: 0.5, z: 62 }, LUNCH = { gx: 9.75, gy: 0.54, z: 163 };

const WATER_SAYS = ['One day less. No. As you were.', 'Meanwhile it runs on a bottle cap. It’s doing its best.', 'They’ve confirmed our reminder. The one from 1961.'];
const ICE_SAYS = ['It blinked. Put that down as condensation.', 'Very quiet. Best neighbour we’ve had.', 'It’s friendly. So was last time.'];
const COSY_SAYS = ['Boiling at one end, freezing at the other. He gave it ten out of ten.', 'He’s done the sum. It comes to pleasant.', 'He’d like to stay until the average changes.'];
const HATCH_SAYS = ['“Nobody down here,” said several people.', '“We’re sealed!” Then somebody laughed.', 'You knocked. It knocked back. That’s not asking.'];
const COLA_SAYS = ['Frozen on. Ready by spring.', 'It moved a little. That was the pipe.', 'Best served with a hammer.'];

const IDLE = ['steam', 'blink', 'party'] as const;
/** How long each lasts, in seconds. */
const LAST = { steam: 3, blink: 4.2, party: 5.4, days: 3.4, tap: 3, pat: 1.8, knock: 3, tug: 1.3 };
/** When it's hit: his two knocks, then its three. */
const BEATS = [0.1, 0.45, 1.3, 1.62, 1.94];
type Pic = Phaser.GameObjects.Image; type Clock = keyof typeof LAST;
const ease = (k: number) => { const q = Phaser.Math.Clamp(k, 0, 1); return q * q * (3 - 2 * q); };
/** 0, up to 1 between `a` and `b`, back to 0 between `c` and `d`. */
const hold = (t: number, a: number, b: number, c: number, d: number) => (t < 0 ? 0 : ease((t - a) / (b - a)) * (1 - ease((t - c) / (d - c))));
const PARTY = [0xff5ab4, 0x7dff8a, 0xffc24a, 0x5ac8ff];

export class CoolingLife {
  private aside: Aside;
  /** Seconds since each began; not in it: not happening. */
  private on = new Map<Clock, number>();
  private days!: Pic; private eye!: Pic; private bear!: Pic; private colas!: Pic; private leak!: Phaser.GameObjects.Graphics; private dials: { img: Pic; at: number }[] = [];
  private puffs: { img: Pic; t: number; life: number; x: number; y: number; rise: number; drift: number; size: number }[] = []; private nextPuff = 0;
  private bearAt = { x: 0, y: 0 }; private colaX = 0; private moved = false;
  private wait = 5; private last = ''; private bag: string[] = [];

  constructor(private scene: BunkerScene, private works: Works) { this.aside = new Aside(scene); }

  *build(): Generator<void, void> {
    const { scene, works } = this, object = 'object' as const, lit = (img: Pic) => img.setPipeline('Light2D');
    const say = (who: string, lines: string[], gx: number, gy: number, up: number) => { let n = 0; return () => this.aside.say(who, lines[n++ % lines.length], gx, gy, up); };
    const quiet = (who: string) => () => this.aside.speaks(who);
    /** On a pipe: it belongs to the wall behind it, and comes and goes with it. */
    const onPipe = (key: string, gx: number, gy: number, z: number, depth: number) => { const p = iso(gx, gy); return lit(scene.add.image(p.x, p.y - z, key).setDepth(depth).setName('ne')); };

    // The recycler, where both pipes begin.
    const tank = paintRecycler(), at = iso(TAP.gx, TAP.gy); put(scene, 'coolWater', tank.c); for (let k = 0; k <= 4; k++) put(scene, 'coolDays' + k, paintDays(k / 4));
    const body = lit(scene.add.image(at.x, at.y, 'coolWater').setOrigin((WATER.h * HW + WATER.pad) / tank.c.width, (WATER.tall + WATER.pad) / tank.c.height).setDepth(TAP.gx + 0.5).setName('ne'));
    scene.solids.push({ x0: TAP.gx, y0: 0, x1: works.pipesFrom, y1: TAP.gy + WATER.h }); // (as far as the pipes: no gap to get stuck in)
    const d = iso(TAP.gx + WATER.days.x, TAP.gy + WATER.h - 0.02); this.days = lit(scene.add.image(d.x, d.y - WATER.days.z, 'coolDays0').setDepth(TAP.gx + 0.51).setName('ne'));
    const soon = say('water', WATER_SAYS, TAP.gx + 0.4, 0.2, 186);
    scene.interact.add({ name: 'Water recycler', kind: object, shapes: [body, this.days], outline: [body], reach: 0.8, spot: () => ({ x: 3.4, y: 1.4 }), available: () => !this.on.has('days'), quiet: quiet('water'), prompt: () => 'E · Check the date', verb: () => 'Check', use: () => { this.on.set('days', 0); soon(); } });
    yield;

    // The ice.
    const ice = paintIce(); put(scene, 'coolIce', ice.c); for (const k of [-1, 0, 1]) put(scene, 'coolEye' + k, paintEye(k));
    const block = scene.prop('coolIce', BLOCK.gx, BLOCK.gy, ICE.w, ICE.h, { dy: ICE.pad }), e = iso(BLOCK.gx + ICE.eye.u - 0.04, BLOCK.gy + ICE.eye.v);
    this.eye = scene.add.image(e.x, e.y - ICE.eye.z, 'coolEye0').setDepth(block.depth + 0.002).setVisible(false);
    const hush = say('ice', ICE_SAYS, BLOCK.gx + 0.4, BLOCK.gy + 0.3, 118);
    scene.interact.add({ name: 'Do not defrost', kind: object, shapes: [block], reach: 0.8, spot: () => ({ x: 1.35, y: 2.35 }), available: () => !this.on.has('tap'), quiet: quiet('ice'), prompt: () => 'E · Tap the ice', verb: () => 'Tap', use: () => { this.on.delete('blink'); this.on.set('tap', 0); hush(); } });
    yield;

    // The bear, half in each climate.
    put(scene, 'coolCosy', paintCosy()); this.bear = onPipe('coolCosy', COSY_AT.gx, COSY_AT.gy, COSY_AT.z, COSY_AT.gx + 0.85).setOrigin(0.5, 1); this.bearAt = { x: this.bear.x, y: this.bear.y };
    put(scene, 'coolAverage', paintTag([['ON AVERAGE,', 9, '#7a2412'], ['COMFORTABLE.', 9]], 66, 30)); const tag = onPipe('coolAverage', COSY_AT.gx + 1.02, 0.54, works.hot, COSY_AT.gx + 1.6);
    const purr = say('bear', COSY_SAYS, COSY_AT.gx, 0.5, 158);
    scene.interact.add({ name: 'Comfortable bear', kind: object, shapes: [this.bear, tag], outline: [this.bear], reach: 0.8, spot: () => ({ x: 6.4, y: 1.3 }), available: () => !this.on.has('pat'), quiet: quiet('bear'), prompt: () => 'E · Take his temperature', verb: () => 'Ask', use: () => { this.on.set('pat', 0); this.vent(COSY_AT.gx, 0.5, 144, 3, 0.55); purr(); } });
    yield;

    // Refreshments: cold, very cold; and lunch.
    put(scene, 'coolColas', paintColas()); this.colas = onPipe('coolColas', COLAS.gx, COLAS.gy, COLAS.z, COLAS.gx + 0.85).setOrigin(0.5, 50 / COLA.h); this.colaX = this.colas.x;
    const stuck = say('cola', COLA_SAYS, COLAS.gx, 0.5, 118);
    scene.interact.add({ name: 'Cold Glow-Cola', kind: object, shapes: [this.colas], reach: 0.8, spot: () => ({ x: 12.2, y: 1.35 }), available: () => !this.on.has('tug'), quiet: quiet('cola'), prompt: () => 'E · Take one', verb: () => 'Take', use: () => { this.on.set('tug', 0); stuck(); } });
    put(scene, 'coolLunch', paintLunch()); onPipe('coolLunch', LUNCH.gx, LUNCH.gy, LUNCH.z, LUNCH.gx + 0.72).setOrigin(0.5, 48 / 84);
    for (let k = 0; k <= 6; k++) decal(scene, 'coolGauge' + k, 'ne', 28 / FT, 28, paintGauge(k / 6)); this.dials = works.gauges.map((g) => ({ img: scene.onWall('coolGauge' + Math.round(g.at * 6), 'ne', g.gx, g.up), at: g.at }));
    yield;

    // The hatch, and the light that isn't there.
    this.leak = scene.add.graphics().setDepth(-8590).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    const denied = say('hatch', HATCH_SAYS, works.at.gx, works.at.gy, 74);
    scene.interact.add({ name: 'Lower Levels', kind: object, shapes: [works.hatch], reach: 0.8, spot: () => ({ x: 7.4, y: 1.7 }), available: () => !this.on.has('knock'), quiet: quiet('hatch'), prompt: () => 'E · Knock', verb: () => 'Knock', use: () => { this.on.delete('party'); this.on.set('knock', 0); denied(); } });
    for (let k = 0; k < 22; k++) this.puffs.push({ img: scene.add.image(0, 0, 'glow').setTint(0xeef6fa).setVisible(false), t: 9, life: 1, x: 0, y: 0, rise: 0, drift: 0, size: 1 });
    this.pose();
  }

  /** Nothing going on, neither by itself nor by him. */
  get idle() { return !this.on.size; }
  private at(what: Clock) { return this.on.get(what) ?? -1; }
  private vent(gx: number, gy: number, z: number, n: number, size: number) {
    const p = iso(gx, gy); for (let k = 0; k < n; k++) { const f = this.puffs[this.nextPuff++ % this.puffs.length]; Object.assign(f, { t: -k * 0.11, life: 1.5, x: p.x, y: p.y - z, rise: 58 + (k % 4) * 9, drift: 10 + (k % 3) * 12, size }); f.img.setDepth(gx + 1.2).setVisible(false); }
  }

  /** Start one of the things the tunnel does by itself. False if it can't just now. */
  act(what: string) {
    if (!(IDLE as readonly string[]).includes(what) || this.on.has(what as Clock) || (what === 'blink' && this.on.has('tap')) || (what === 'party' && this.on.has('knock'))) return false;
    this.on.set(what as Clock, 0); this.last = what; if (what === 'steam') this.vent(this.works.leak, 0.5, this.works.hot + 16, 15, 1.7);
    return true;
  }
  /** One small thing at a time, well apart, never the same twice running. */
  private idling(dt: number) {
    if (!this.idle || (this.wait -= dt) > 0) return;
    if (!this.bag.length) this.bag = Phaser.Utils.Array.Shuffle([...IDLE]);
    if (this.bag[0] === this.last) this.bag.push(this.bag.shift()!);
    this.wait = this.act(this.bag.shift()!) ? 8 + Math.random() * 7 : 1;
  }

  update(dt: number) {
    this.aside.update(dt); this.idling(dt);
    const sound = tunnelSound('cooling');
    for (const [k, t] of [...this.on]) {
      const n = t + dt; if (n >= LAST[k]) this.on.delete(k); else this.on.set(k, n);
      if (k !== 'knock' && k !== 'party') sound?.cross(k,t,n);
      if (k === 'knock') for (const b of BEATS) if (t < b && n >= b) this.works.thump();
    }
    sound?.motion(this.on);
    for (const p of this.puffs) { if (p.t > p.life) continue; p.t += dt; const k = p.t / p.life; p.img.setVisible(k > 0 && k < 1); if (k > 0) p.img.setPosition(p.x + p.drift * k, p.y - p.rise * k).setScale(p.size * (0.1 + 0.5 * k)).setAlpha(0.9 * Math.min(1, k * 8) * (1 - k)); }
    this.pose();
  }

  /** Everything where its clock says it is. */
  private pose() {
    const swap = (img: Pic, key: string) => { if (img.texture.key !== key) img.setTexture(key); };
    // The days: one less, a moment's hope, and back.
    swap(this.days, 'coolDays' + Math.round(4 * hold(this.at('days'), 0.2, 0.6, 1.9, 2.4)));

    // The eye: open, left, right, at him, shut.
    const b = this.at('blink'), t = this.at('tap'), open = Math.max(hold(b, 0.2, 0.6, 3.5, 3.8) * (b > 2.6 && b < 2.72 ? 0.1 : 1), hold(t, 0.35, 0.5, 2.4, 2.6));
    swap(this.eye, 'coolEye' + (b >= 0 ? (b < 1 ? 0 : b < 1.8 ? -1 : 1) : 1)); this.eye.setVisible(open > 0.03).setScale(1, Math.max(0.05, open));

    // The gauges, all at once.
    const s = this.at('steam'), jump = hold(s, 0.05, 0.3, 1.3, 2.7); this.dials.forEach((g, k) => swap(g.img, 'coolGauge' + Phaser.Math.Clamp(Math.round((g.at + (0.95 - g.at) * jump) * 6 + (jump > 0.3 ? Math.sin(s * 24 + k * 2) * 0.8 : 0)), 0, 6)));

    // The bear and the bottles, touched. (Only while it lasts: their wall also comes and goes.)
    const p = this.at('pat'), g = this.at('tug');
    if (p >= 0 || g >= 0 || this.moved) {
      const squash = 0.05 * hold(p, 0, 0.15, 0.3, 1.6) * Math.cos(p * 14); this.bear.setPosition(this.bearAt.x, this.bearAt.y).setScale(1 + squash, 1 - squash);
      this.colas.setX(this.colaX + (g >= 0 ? Math.sin(g * 40) * 1.8 * (1 - g / LAST.tug) : 0)); this.moved = p >= 0 || g >= 0;
    }

    // The light round the hatch: to a beat, and off at once, as if somebody had looked up.
    const f = this.at('party'); this.leak.setVisible(f >= 0 && f < 4.6); if (f < 0 || f >= 4.6) return;
    const beat = Math.floor(f * 2.2), fade = Math.min(1, f / 0.8) * (0.45 + 0.55 * (1 - ((f * 2.2) % 1))), { gx, gy, w, h } = this.works.at, x0 = gx - w / 2, y0 = gy - h / 2, x1 = gx + w / 2, y1 = gy + h / 2;
    this.leak.clear(); ([[x0, y0, x1, y0], [x1, y0, x1, y1], [x1, y1, x0, y1], [x0, y1, x0, y0]] as const).forEach(([a, b0, c, d], k) => {
      const q = iso(a, b0), r = iso(c, d), col = PARTY[(beat + k) % PARTY.length]; for (const [wide, al] of [[44, 0.12], [22, 0.28], [7, 0.95]]) this.leak.lineStyle(wide, col, al * fade).lineBetween(q.x, q.y, r.x, r.y);
    });
  }
}
