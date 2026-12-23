import { fineTexture } from './fine';
import { tunnelSound } from './sound';
import Phaser from 'phaser';
import { Aside } from './aside';
import { decal } from './decor';
import { canvas, put } from './draw';
import { HH, HW, iso } from './iso';
import { FT } from './works';
import type { BunkerScene } from './BunkerScene';
import { BENCH, BOARD, BOOT, EIGHT, PROP, TRAINS, drawBoard, paintBoot, paintEight, paintEyes, paintGap, paintLoad, paintPegs, paintProp, paintWait } from './railThings';

// The Rail Tunnel's furniture: where it stands (tiles), what can be used, and what the tunnel does by
// itself, one small thing at a time (`idling`): Cart 8 gets up and moves along, the departures board
// changes its mind, the rock shivers and the bear holds it up. Each has a clock of its own and `pose`
// sets everything from it, so it always ends where it began. The drawings are in src/railThings.ts.
//
// Keep clear: the staff's way along gy 1.5 to 1.6, both doorways, the arrival spots
// (world/core/spots.ts), and the whole front edge. The Hydroponics door swings in as far as gx 1.6.

const WAIT = { gx: 1.72, gy: 0.06 }, TIMES = { gx: 1.3, up: 134 }, TUB = { gx: 6.2, gy: 0.1 }, BEAR = { gx: 9.086, z: 62 }, LOAD = { gx: 8.02, up: 82 }, PEGS = { gx: 3.6, up: 142 };

const BOARD_SAYS = ['The 09:57 is running late. Since 1957.', 'Please listen for announcements. There won’t be any.', 'Tickets are valid until something else is.'];
const SEVEN_SAYS = ['It has right of way. It isn’t using it.', 'It moved. Nobody saw anything.', 'Pushed. Your enthusiasm has been noted by the cart.'];
const EIGHT_SAYS = ['“I’m a cart.”', '“Still a cart.”', '“Carts don’t take questions.”', '“Next stop: over there.”'];
const BEAR_SAYS = ['He’s been asked to stay on.', 'Eleven tonnes. He says it’s mostly paperwork.', 'He gets Sundays off. The tunnel is closed on Sundays.'];

const IDLE = ['shuffle', 'flip', 'tremor'] as const;
/** How long each lasts, in seconds. */
const LAST = { shuffle: 5.4, flip: 1.5, tremor: 3.4, push: 5, peek: 3, lift: 1.8 };
type Pic = Phaser.GameObjects.Image; type Clock = keyof typeof LAST;
const ease = (k: number) => { const q = Phaser.Math.Clamp(k, 0, 1); return q * q * (3 - 2 * q); };
/** 0, up to 1 between `a` and `b`, back to 0 between `c` and `d`. */
const hold = (t: number, a: number, b: number, c: number, d: number) => (t < 0 ? 0 : ease((t - a) / (b - a)) * (1 - ease((t - c) / (d - c))));

export class RailLife {
  private aside: Aside;
  /** Seconds since each began; not in it: not happening. */
  private on = new Map<Clock, number>();
  private board!: Phaser.Textures.CanvasTexture; private train = 0; private next = 1; private settled = true;
  private tub!: Pic; private eyes!: Pic; private boots: Pic[] = []; private at0 = { x: 0, y: 0 };
  private bear!: Pic; private bearY = 0; private strain = 0; private sevenAt: { x: number; y: number };
  private grit: { img: Pic; t: number; life: number; x: number; y: number; fall: number; drift: number; puff: boolean }[] = []; private nextGrit = 0;
  private wait = 5; private last = ''; private bag: string[] = [];

  constructor(private scene: BunkerScene, private seven: Pic) { this.aside = new Aside(scene); this.sevenAt = { x: seven.x, y: seven.y }; }

  *build(): Generator<void, void> {
    const { scene } = this, object = 'object' as const, lit = (img: Pic) => img.setPipeline('Light2D');
    const say = (who: string, lines: string[], gx: number, gy: number, up: number) => { let n = 0; return () => this.aside.say(who, lines[n++ % lines.length], gx, gy, up); };
    const quiet = (who: string) => () => this.aside.speaks(who);

    // The bench.
    put(scene, 'railWait', paintWait().c); const bench = scene.prop('railWait', WAIT.gx, WAIT.gy, BENCH.w, BENCH.h, { dy: BENCH.pad }), d = bench.depth;
    scene.addSeats('Waiting bench', [bench], { x: 2.45, y: 1.0 }, [0.36, 0.99].map((u, k) => ({ x: WAIT.gx + u, y: WAIT.gy + 0.2, z: BENCH.seat, face: 'SW' as const, knees: { x: 0, y: 0.3 }, depth: d + 0.02 + k * 0.01, shins: d + 0.019 + k * 0.01 })));

    // The departures board.
    const size = canvas(BOARD.tiles * HW, BOARD.h + BOARD.tiles * HH).c; if (scene.textures.exists('railBoard')) scene.textures.remove('railBoard');
    this.board = fineTexture(scene, 'railBoard', size.width, size.height); this.tell(1);
    const board = scene.onWall('railBoard', 'ne', TIMES.gx, TIMES.up), late = say('board', BOARD_SAYS, TIMES.gx, 0, 196);
    scene.interact.add({ name: 'Departures', kind: object, shapes: [board], reach: 0.9, spot: () => ({ x: 1.4, y: 1.0 }), available: () => !this.on.has('flip'), quiet: quiet('board'), prompt: () => 'E · Ask again', verb: () => 'Ask', use: () => { this.start('flip'); late(); } });
    yield;

    // Cart 7, which was here already.
    const shoved = say('seven', SEVEN_SAYS, 4.9, 0.6, 132);
    scene.interact.add({ name: 'Cart 7', kind: object, shapes: [this.seven], reach: 0.9, spot: () => ({ x: 4.6, y: 1.55 }), available: () => !this.on.has('push'), quiet: quiet('seven'), prompt: () => 'E · Push', verb: () => 'Push', use: () => { this.on.set('push', 0); shoved(); } });

    // Cart 8, and who's in it.
    const tub = paintEight(); put(scene, 'railEight', tub.c); put(scene, 'railEyes', paintEyes()); put(scene, 'railBoot', paintBoot());
    const o = iso(TUB.gx, TUB.gy), deep = TUB.gx + TUB.gy + (EIGHT.w + EIGHT.h) / 2; this.at0 = o;
    scene.solids.push({ x0: TUB.gx, y0: TUB.gy, x1: TUB.gx + EIGHT.w, y1: TUB.gy + EIGHT.h });
    const f = iso(TUB.gx + EIGHT.w / 2, TUB.gy + EIGHT.h / 2); scene.add.image(f.x, f.y + 2, 'railShadow').setDepth(-8400);
    this.boots = [0, 1].map((k) => lit(scene.add.image(0, 0, 'railBoot').setOrigin(0.5, 1).setDepth(deep - 0.004 + k * 0.001)));
    this.tub = lit(scene.add.image(0, 0, 'railEight').setOrigin((EIGHT.h * HW + EIGHT.pad) / tub.c.width, (EIGHT.tall + EIGHT.pad) / tub.c.height).setDepth(deep));
    this.eyes = scene.add.image(0, 0, 'railEyes').setDepth(deep + 0.002).setAlpha(0);
    const claims = say('eight', EIGHT_SAYS, TUB.gx + 0.4, TUB.gy + 0.4, 100);
    scene.interact.add({ name: 'Cart 8', kind: object, shapes: [this.tub, ...this.boots], outline: [this.tub], reach: 0.9, spot: () => ({ x: 6.5, y: 1.5 }), available: () => !this.on.has('peek'), quiet: quiet('eight'), prompt: () => 'E · Knock', verb: () => 'Knock', use: () => { this.on.set('peek', 0); claims(); } });
    yield;

    // The bear, in for a stretch of post that isn't there any more.
    decal(scene, 'railGap', 'ne', 0.9, 104, paintGap); scene.onWall('railGap', 'ne', BEAR.gx, BEAR.z + PROP.h / 2 - 2).setDepth(-4960);
    decal(scene, 'railLoad', 'ne', 66 / FT, 38, paintLoad); const plaque = scene.onWall('railLoad', 'ne', LOAD.gx, LOAD.up);
    put(scene, 'railProp', paintProp()); const b = iso(BEAR.gx, 0); this.bearY = b.y - BEAR.z; this.bear = lit(scene.add.image(b.x, this.bearY, 'railProp').setOrigin(0.5, 1).setDepth(-4940));
    const thanked = say('bear', BEAR_SAYS, BEAR.gx, 0, 172);
    scene.interact.add({ name: 'Load-bearing bear', kind: object, shapes: [this.bear, plaque], outline: [this.bear], reach: 0.9, spot: () => ({ x: 8.7, y: 0.8 }), available: () => !this.on.has('lift'), quiet: quiet('bear'), prompt: () => 'E · Tickle him', verb: () => 'Tickle', use: () => { this.on.set('lift', 0); this.shed(BEAR.gx, 5); thanked(); } });

    decal(scene, 'railPegs', 'ne', 90 / FT, 64, paintPegs); scene.onWall('railPegs', 'ne', PEGS.gx, PEGS.up);
    const { c, ctx } = canvas(48, 48), g = ctx.createRadialGradient(24, 24, 1, 24, 24, 23); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, 48, 48); put(scene, 'railDust', c);
    // Dense flecks in the core, fine powder along the edge of the plume.
    const chip = canvas(10, 12);
    chip.ctx.fillStyle = '#fff'; chip.ctx.fillRect(3, 4, 3, 4);
    chip.ctx.fillStyle = '#8b7560'; chip.ctx.fillRect(4, 7, 3, 2);
    chip.ctx.fillStyle = '#fffa'; chip.ctx.fillRect(0, 1, 1, 2); chip.ctx.fillRect(8, 6, 1, 1);
    put(scene, 'railGrit', chip.c);
    for (let k = 0; k < 34; k++) this.grit.push({ img: scene.add.image(0, 0, 'mote').setVisible(false), t: 9, life: 1, x: 0, y: 0, fall: 0, drift: 0, puff: false });
    this.pose();
  }

  /** How hard the rock is shivering (0 to 1): the lamp swings with it. */
  get shiver() { return hold(this.at('tremor'), 0, 0.3, 1.6, 3.3); }
  /** Nothing going on, neither by itself nor by him. */
  get idle() { return !this.on.size; }
  private at(what: Clock) { return this.on.get(what) ?? -1; }
  private start(what: Clock) { this.on.set(what, 0); if (what === 'flip') { this.settled = false; this.train = this.next; this.next = (this.next + 1) % TRAINS.length; } }
  private tell(k: number) { drawBoard(this.board.getContext(), TRAINS[this.train], k); this.board.refresh(); }

  /** Dust and grit from the roof at `gx`. */
  private shed(gx: number, n: number) {
    for (let k = 0; k < n; k++) {
      const p = iso(gx + (Math.random() - 0.5) * 0.7, 0.05 + Math.random() * 0.35), g = this.grit[this.nextGrit++ % this.grit.length], puff = k % 2 === 0;
      Object.assign(g, { t: -Math.random() * 0.5, life: puff ? 1.5 : 0.75 + Math.random() * 0.2, x: p.x, y: p.y - 176, fall: puff ? 52 : 172, drift: (Math.random() - 0.5) * 16, puff });
      g.img.setTexture(puff ? 'railDust' : 'railGrit').setTint(puff ? 0xe5c79a : 0xf0d6a9).setDepth(gx + 0.6).setVisible(false);
    }
  }

  /** Start one of the things the tunnel does by itself. False if it can't just now. */
  act(what: string) {
    if (!(IDLE as readonly string[]).includes(what) || this.on.has(what as Clock) || (what === 'shuffle' && (this.on.has('peek') || this.on.has('push')))) return false;
    this.start(what as Clock); this.last = what;
    if (what === 'tremor') for (const gx of [1.2, 3.4, 5.8, 8.9]) this.shed(gx, 7);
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
    const sound = tunnelSound('rail');
    for (const [k, t] of [...this.on]) {
      const n = t + dt; if (n >= LAST[k]) this.on.delete(k); else this.on.set(k, n);
      sound?.cross(k,t,n);
    }
    sound?.motion(this.on,this.shiver);
    if (!this.settled) { const t = this.at('flip'); this.tell(t < 0 ? 1 : t / LAST.flip); this.settled = t < 0; }
    for (const g of this.grit) {
      if (g.t > g.life) continue; g.t += dt; const k = g.t / g.life; g.img.setVisible(k > 0 && k < 1); if (k <= 0) continue;
      g.img.setPosition(g.x + g.drift * k + (g.puff ? Math.sin(k * 5 + g.x) * k * 9 : 0), g.y + g.fall * (g.puff ? k : k * k)).setScale(g.puff ? 0.35 + k * 1.55 : 0.8 + 0.25 * Math.sin(g.x)).setAlpha(g.puff ? Math.min(1, k * 7) * (1 - k * k) : Math.max(0, Math.min(1, (1 - k) * 7)));
    }
    this.pose();
  }

  /** Everything where its clock says it is. */
  private pose() {
    const shake = this.shiver * Math.sin(this.at('tremor') * 46);
    // Cart 7: he leans on it, nothing; then it rolls off a little, and back.
    const p = this.at('push'), roll = 0.24 * hold(p, 1.7, 2.7, 3.2, 4.8), lean = p >= 0 && p < 1 ? Math.sin(p * 30) * (1 - p) : 0;
    this.seven.setPosition(this.sevenAt.x + roll * HW + lean + shake * 0.7, this.sevenAt.y + roll * HH);

    // Cart 8: up on its boots, a few steps along, a few steps back, down.
    const s = this.at('shuffle'), q = this.at('peek'), up = Math.max(hold(s, 0, 0.5, 4.7, 5.3), 0.45 * hold(q, 0.05, 0.3, 2.3, 2.9)), along = 0.26 * hold(s, 0.7, 2, 3, 4.4), walking = (s > 0.7 && s < 2) || (s > 3 && s < 4.4), step = walking ? Math.sin(s * 15) : 0;
    const x = this.at0.x + along * HW + shake * 0.7, y = this.at0.y + along * HH, z = EIGHT.sit + 19 * up + Math.abs(step) * 1.6;
    this.tub.setPosition(x, y - z).setRotation(step * 0.02);
    this.boots.forEach((b, k) => { const g = { x: 0.3 + k * 0.28, y: EIGHT.h - 0.12 }; b.setPosition(x + (g.x - g.y) * HW, y + (g.x + g.y) * HH - Math.max(0, k ? step : -step) * 4); });
    const { slot } = EIGHT, look = q >= 0 ? hold(q, 0.25, 0.4, 2.5, 2.7) * (q > 1.3 && q < 1.42 ? 0 : 1) : hold(s, 0.35, 0.5, 4.6, 4.8) * (s > 2.4 && s < 2.52 ? 0 : 1);
    this.eyes.setPosition(x + (slot.u - EIGHT.h) * HW + (s > 0 ? Math.sin(s * 2.2) * 1.6 : 0), y + (slot.u + EIGHT.h) * HH - z - slot.z + 1).setAlpha(look);

    // The bear: braced against the shiver, or trying not to laugh. (Only while it lasts: his wall also comes and goes.)
    const l = this.at('lift'), strain = 3 * hold(l, 0, 0.2, 0.9, 1.7) * (0.6 + 0.4 * Math.sin(l * 26)) + this.shiver * (2 + shake);
    if (strain || this.strain) { this.bear.setY(this.bearY).setScale(1 + strain * 0.012, 1 - strain * 0.016); this.strain = strain; }
  }
}
