import Phaser from 'phaser';
import type { BunkerScene } from '../BunkerScene';
import { put } from '../draw';
import { iso } from '../iso';
import { shared } from '../net/seam';
import { isNoticeOpen } from '../posters';
import { isSmall, isTouch, isUpright } from '../screen';
import { panel as service } from '../site';
import { KINDS, coreAt, decide, type Cast, type Kind } from './catches';
import { BEAT, OCCUPANT, ODDS, ROUND, SAYS } from './numbers';
import { each, pace } from './on';
import { setupHandbook, type Source } from './book';
import { Glow, type Pool } from './glow';
import { Others, dressCatch, hangs } from './others';
import { Panel } from './panel';
import { APART } from './places';
import { Round, type Happening } from './round';
import { Sounds } from './sounds';
import { MACHINE_AT, MID } from './places';
import { STOOLS, type Spot, type Stand, standAt } from './stands';
import { BUCKET, FLOAT, GAUGE, MACHINE, STOOL, drawLine, drawNeedle, drawRod, paintBracket, paintBucket, paintCatch, paintDrip, paintFloat, paintGauge, paintMachine, paintStool, thinking, type P2 } from './things';

// The Company Angling Club, at the pool's railing (where there is one: src/fishing/on.ts). Where the gear
// stands, and what moves: it hands the button to the round (round.ts), and gives what happens there to the
// drawings (things.ts), the sounds (sounds.ts) and the page (panel.ts).
//
// Two stools, or anywhere along the railing: where that is and which way the rod points is in stands.ts.
// In the shared bunker the server has the last word on every cast (src/net/angler.ts), and others.ts draws everybody else's.

/** The water, this far above the floor (px). */
export const WATER = 17;
/** The core's gauge: on the far railing, between the crane's arm and the second stool. */
function gaugePost(): Spot {
  // paintRail in reactor.ts divides the far half into nine spans. Clamp to post six.
  const angle = Math.PI + 6 * Math.PI / 9, r = 2.57 / Math.SQRT2;
  return {
    gx: MID.x + r * (Math.sin(angle) + Math.cos(angle)),
    gy: MID.y + r * (Math.sin(angle) - Math.cos(angle)),
    z: 62 + GAUGE.clampY - GAUGE.at.y,
  };
}
export const DEPTH = { rod: 15.2, laid: 14.4, float: -8770, under: -8784, ring: -8772 };

/** The kinds he has seen since the page opened. Not kept. */
const known = new Set<Kind>();
/** What he has caught in the test on his own: his handbook's, until the page closes. */
const alone: { book: Source['book']; changed?: () => void } = { book: {} };
export const up = (p: Spot, z = p.z ?? 0): P2 => { const q = iso(p.gx, p.gy); return { x: q.x, y: q.y - z }; };
export const mix = (a: P2, b: P2, k: number): P2 => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
export const ease = (k: number) => { const q = Phaser.Math.Clamp(k, 0, 1); return q * q * (3 - 2 * q); };
/** 0, up to 1 between `a` and `b`, back to 0 between `c` and `d`. */
const hold = (t: number, a: number, b: number, c: number, d: number) => ease((t - a) / (b - a)) * (1 - ease((t - c) / (d - c)));

/** Half as wide as he is (as in src/BunkerScene.ts). */
const ROOM = 0.28;

export class Railing {
  private round: Round; private panel!: Panel; private sounds = new Sounds();
  private rod!: Phaser.GameObjects.Graphics; private under!: Phaser.GameObjects.Graphics; private dial!: Phaser.GameObjects.Graphics;
  private float!: Phaser.GameObjects.Image; private fish!: Phaser.GameObjects.Image; private lamps: Phaser.GameObjects.Image[] = []; private screen!: Phaser.GameObjects.Image;
  private rings: { img: Phaser.GameObjects.Image; t: number; size: number }[] = []; private drips: { img: Phaser.GameObjects.Image; t: number; x: number; y: number; vx: number; vy: number }[] = [];
  private target: P2 = { x: 0, y: 0 }; private tip: P2 = { x: 0, y: 0 }; private bend = 0; private turned = 0; private dart = 0; private shine = 0; private needle = 0; private drip = 0;
  private zoomed = false;
  /** Where he's fishing now, if he is; where he stood up to it by himself; and that he's asked to get up. */
  private on?: Stand; private stood?: Stand; private rising = false;
  /** Where he last was: things settle there. */
  private place: Stand = STOOLS[0].stand;
  private laid: { rod: Phaser.GameObjects.Graphics; float: Phaser.GameObjects.Image }[] = []; private scan!: Phaser.GameObjects.Image;
  /** Whether he has asked for less movement. */
  private still = matchMedia('(prefers-reduced-motion: reduce)');
  /** How much of the pool's bubbles there is: they stop when he passes. */
  bubbles = 1;

  /** The core, as its gauge shows it: the needle, and where it was drawn last. */
  private core!: Phaser.GameObjects.Graphics; private heat = -1; private turn = 0;
  private glow: Glow;

  /** `swim`: has the pool's swimmer come by, false if he's out already. */
  constructor(private scene: BunkerScene, swim: () => boolean, pool: Pool) {
    this.glow = new Glow(scene, pool);
    const fish = this.fishing;
    if (!fish) { this.round = new Round(known, swim, () => this.settle()); setupHandbook(alone, () => scene.room.id === 'reactor' && scene.sys.isActive()); return; }
    const r = this.round = new Round({ has: (k) => !!fish.book[k], add: () => known } , () => { const comes = swim(); if (comes) fish.swims(); return comes; }, () => { fish.cast(); return undefined; }, fish);
    this.others = new Others(scene, { ring: (p, size) => this.ring(p, size), splash: (p, n) => this.splash(p, n), still: this.still });
    const hears = fish.hears = {
      line: (c: Cast) => r.given(c), on: (kind: Kind, cm: number) => r.revealed(kind, cm), card: () => r.sure(), swim: () => { swim(); },
      over: (rod: boolean) => { r.stop(); this.panel.clear(); this.fish.setVisible(false); if (rod) { this.stood = undefined; this.rising = !!scene.sat; } },
    };
    fish.look();
    scene.life.addEventListener('abort', () => { if (fish.hears === hears) { fish.take(false); fish.hears = undefined; } }, { once: true });
  }
  /** In the shared bunker: his line to the server, and everybody else's rods. */
  private fishing = shared?.fish; private others?: Others;
  /** Whether somebody else stands here already, rod in hand. */
  private taken(p: { x: number; y: number }) { for (const a of this.scene.crew.anglers?.() ?? []) if (a.seat === undefined && Math.hypot(a.at.x - p.x, a.at.y - p.y) < APART + 0.05) return true; return false; }

  /** What a cast brings: the core as it is now, and the odds (`?fishing=each`: the next one on the list). */
  private settle() { return each ? decide(Math.random, { kind: KINDS[this.turn++ % KINDS.length] }) : decide(Math.random, { core: this.now.now, odds: ODDS[pace()] }); }
  private get now() { return coreAt(this.fishing?.utc ?? Date.now(), ROUND[pace()]); }

  *build(): Generator<void, void> {
    const { scene } = this, lit = (img: Phaser.GameObjects.Image) => img.setPipeline('Light2D'), ADD = Phaser.BlendModes.ADD;
    const stand = (key: string, c: HTMLCanvasElement, at: { gx: number; gy: number }, o: { w: number; h: number; pad: number }) => { put(scene, key, c); return scene.prop(key, at.gx, at.gy, o.w, o.h, { dy: o.pad }); };
    stand('fishMachine', paintMachine().c, MACHINE_AT, MACHINE); yield;
    const deep = MACHINE_AT.gx + MACHINE_AT.gy + (MACHINE.w + MACHINE.h) / 2, on = (u: number, v: number, z: number) => up({ gx: MACHINE_AT.gx + u, gy: MACHINE_AT.gy + v, z });
    for (const k of [-1, 0, 1]) { const p = on(MACHINE.lamp.u + k * MACHINE.lamp.apart, MACHINE.lamp.v, MACHINE.lamp.z - 4); this.lamps.push(scene.add.image(p.x, p.y, 'glow').setTint(0xffb060).setBlendMode(ADD).setScale(0.22).setAlpha(0).setDepth(deep + 0.02)); }
    const s = on(MACHINE.screen.u, MACHINE.back, MACHINE.screen.z); this.screen = scene.add.image(s.x, s.y, 'glow').setTint(0x7dff9a).setBlendMode(ADD).setScale(0.2).setAlpha(0.2).setDepth(deep + 0.02);
    this.dial = scene.add.graphics().setDepth(deep + 0.02);
    const post = gaugePost(), g = up(post), far = post.gx + post.gy + 0.6; put(scene, 'fishGauge', paintGauge());
    lit(scene.add.image(g.x, g.y, 'fishGauge').setOrigin(GAUGE.at.x / GAUGE.w, GAUGE.at.y / GAUGE.h).setDepth(far)); this.core = scene.add.graphics().setPosition(g.x, g.y).setDepth(far + 0.01);
    put(scene, 'fishBracket', paintBracket()); put(scene, 'fishFloat', paintFloat()); put(scene, 'fishDrip', paintDrip());

    // The two places to sit, each with its rod in the bracket.
    const stoolArt = paintStool().c, bucketArt = paintBucket().c;
    for (const [k, s] of STOOLS.entries()) {
      const stool = stand(k ? 'fishStool2' : 'fishStool', stoolArt, s.stool, STOOL).setFlipX(s.mirrored), bucket = stand(k ? 'fishBucket2' : 'fishBucket', bucketArt, s.bucket, BUCKET);
      const b = up(s.bracket, 62); lit(scene.add.image(b.x, b.y, 'fishBracket').setOrigin(0.5, 0.9).setFlipX(s.mirrored).setDepth(DEPTH.laid - 0.02));
      const tip = up(s.laid.tip), rod = scene.add.graphics().setDepth(DEPTH.laid); drawLine(rod, tip, { x: tip.x, y: tip.y + 46 - FLOAT.h / 2 }, 0); drawRod(rod, up(s.laid.butt), tip, 0, 0.4);
      this.laid.push({ rod, float: scene.add.image(tip.x, tip.y + 44, 'fishFloat').setDepth(DEPTH.laid + 0.01) });
      scene.addSeats('Angling Club stool', [stool, bucket], s.spot, [s.seat]);
    }
    yield;
    this.float = scene.add.image(0, 0, 'fishFloat'); this.rod = scene.add.graphics(); this.under = scene.add.graphics().setDepth(DEPTH.under);
    this.fish = scene.add.image(0, 0, 'fishFloat').setVisible(false).setDepth(DEPTH.rod + 0.02);
    for (let k = 0; k < 7; k++) this.rings.push({ img: scene.add.image(0, 0, 'ring').setTint(0xe8fff0).setVisible(false).setDepth(DEPTH.ring), t: 9, size: 1 });
    for (let k = 0; k < 14; k++) this.drips.push({ img: scene.add.image(0, 0, 'fishDrip').setVisible(false).setDepth(DEPTH.rod + 0.01), t: 9, x: 0, y: 0, vx: 0, vy: 0 });
    this.scan = scene.add.image(0, 0, 'glow').setTint(0x7dff9a).setBlendMode(ADD).setVisible(false).setDepth(9000);
    yield;
    // Standing: anywhere he comes up to the railing. Nothing there to light up, only the prompt over his head.
    const here = () => { const s = at(); return s && !this.taken(s.him) ? s : undefined; }, at = () => standAt(scene.here, (p) => scene.solids.some((s) => Math.hypot(p.x - Phaser.Math.Clamp(p.x, s.x0, s.x1), p.y - Phaser.Math.Clamp(p.y, s.y0, s.y1)) < ROOM));
    scene.interact.add({
      name: 'Angling Club', kind: 'object', shapes: [], reach: 0.1, spot: () => scene.here, available: () => !this.on && !this.stood && !scene.sat && !!here(),
      prompt: () => 'E · Fish here', verb: () => 'Fish', promptAt: () => up({ gx: scene.here.x, gy: scene.here.y, z: 150 }),
      use: () => { const s = here(); if (!s) return; scene.releaseMovement(); scene.place(scene.here, s.face); scene.pull(s.him); this.stood = s; },
    });
    this.panel = new Panel(scene.hud, scene.life, {
      press: () => { if (this.on && !this.busy()) this.round.press(); }, release: () => this.round.release(),
      up: () => { this.stood = undefined; this.rising = !!scene.sat; }, busy: () => this.busy(),
    });
    scene.life.addEventListener('abort', () => this.sounds.quiet(), { once: true }); // (he may leave by the map, still fishing)
    this.pose(0, 0);
  }

  /** Something is open over the game (the map, a notice, a terminal): the fish wait too. */
  private busy() { return isNoticeOpen() || service.open || !!shared?.frozen; }

  update(dt: number, time: number) {
    const { scene } = this, stool = STOOLS.findIndex((s) => s.seat === scene.sat);
    if (this.rising) { if (scene.sat) scene.interact.useNear(); else this.rising = false; }
    if (scene.sat || scene.figure?.walking) this.stood = undefined; // (any step ends it)
    const on = STOOLS[stool]?.stand ?? this.stood;
    if (on !== this.on) {
      this.on = on; this.panel.show(!!on, stool < 0 ? 'Pack up' : 'Stand up'); this.round.stop(); this.fish.setVisible(false); this.dart = this.bend = 0; this.fishing?.take(!!on);
      if (on) { this.place = on; this.tip = up(on.tip); this.target = up(on.out, WATER); this.sounds.sit(stool >= 0); } else { this.sounds.up(); this.sounds.quiet(); }
    }
    this.others?.update(dt, time, scene.crew.anglers?.() ?? []);
    this.laid.forEach((l, k) => { const free = k !== stool && !this.others?.on(k); l.rod.setVisible(free); l.float.setVisible(free); });
    const sat = !!on, core = this.now;
    // (Its needle goes over slowly, and swings back when a round begins again.)
    const heat = this.heat < 0 ? core.heat : this.heat + (core.heat - this.heat) * (1 - Math.exp(-dt * 2.5));
    if (Math.abs(heat - this.heat) > 0.0005) { this.heat = heat; drawNeedle(this.core, 0, 0, heat); }
    this.glow.update(core.heat);
    if (sat) this.panel.core(core.now, SAYS[core.now]);
    const r = this.round;
    if (this.busy()) { r.release(); if (sat) this.sounds.motion(dt, { reeling: false, tension: 0, out: r.out, slipping: false, passing: 0, working: false }); return; }
    if (sat) { for (const h of r.tick(dt)) this.happened(h); this.panel.update(dt, r, isTouch()); }
    this.pose(dt, time);
    if (sat) this.sounds.motion(dt, { reeling: r.phase === 'reel', tension: r.tension, out: r.out, slipping: r.slipping, passing: this.passing, working: r.phase === 'inspect' });
  }

  /** How close he is, the one who's never caught (0 to 1). */
  private get passing() { return this.round.phase === 'occupant' ? hold(this.round.t, 0.8, 2.4, 3.6, 5.6) : 0; }

  private happened(h: Happening) {
    const r = this.round, c = r.cast;
    this.sounds.happened(h, c?.kind);
    if (h === 'cast') { this.panel.clear(); this.fish.setVisible(false); const { out } = this.place; this.target = up({ gx: out.gx + (Math.random() - 0.5) * 0.5, gy: out.gy + (Math.random() - 0.5) * 0.5 }, WATER); }
    if (h === 'plop' || h === 'nibble' || h === 'early') this.ring(this.target, h === 'plop' ? 1 : 0.45);
    if (h === 'nibble') this.dipT = 0;
    if (h === 'plop') this.splash(this.target, 5);
    if (h === 'bite') { this.ring(this.target, 1.1); this.splash(this.target, 4); }
    if (h === 'late') for (let k = 0; k < 3; k++) this.ring({ x: this.target.x + (k - 1) * 9, y: this.target.y + (k % 2) * 5 }, 0.28 + 0.1 * k, -k * 0.13);
    if (h === 'pull') this.ring(this.lineEnd(), 0.8);
    if (h === 'landed' && c) {
      dressCatch(this.scene, this.fish, c.kind!, c.cm!);
      const p = up(this.place.in, WATER); this.ring(p, 1.5); this.splash(p, 9);
    }
    if (h === 'stamp' && c && !this.fishing) { const [n, best] = alone.book[c.kind!] ?? [0, 0]; alone.book = { ...alone.book, [c.kind!]: [n + 1, Math.max(best, Math.round(c.cm! * 10))] }; alone.changed?.(); }
    if (h === 'stamp' && c) { this.panel.inspected({ kind: c.kind!, cm: c.cm!, back: this.fishing?.full, more: this.fishing && shared?.offer(c.kind!, c.cm!) }); this.shine = 1; }
    if (h === 'passed') { this.panel.occupied(); this.sounds.happened('stamp'); this.shine = 1; }
  }

  private ring(p: P2, size: number, t = 0) { const q = this.rings.reduce((a, b) => (b.t > a.t ? b : a)); q.t = t; q.size = size; q.img.setPosition(p.x, p.y); }
  private splash(p: P2, n: number) {
    if (this.still.matches) return;
    for (const d of [...this.drips].sort((a, b) => b.t - a.t).slice(0, n)) { const a = -Math.PI * (0.2 + 0.6 * Math.random()), v = 70 + 90 * Math.random(); Object.assign(d, { t: 0, x: p.x, y: p.y, vx: Math.cos(a) * v * 0.6, vy: Math.sin(a) * v }); }
  }

  /** Where the line goes into the water: nearer as it comes in, and to the side when it's pulled there. */
  private lineEnd(): P2 {
    const r = this.round, p = r.phase === 'reel' ? mix(up(this.place.in, WATER), this.target, r.out) : this.target;
    return { x: p.x + 40 * this.dart, y: p.y - 15 * this.dart };
  }

  /** Everything where the round says it is. */
  private pose(dt: number, time: number) {
    const r = this.round, s = this.place, sat = !!this.on, calm = this.still.matches, t = r.t, p = r.phase, near = (k: number) => (dt ? 1 - Math.exp(-dt * k) : 1), wave = calm ? 0 : Math.sin(time / 520);
    // How much the rod bends, and where its tip is.
    const pass = p === 'occupant' ? hold(t, 1.5, 3.3, 3.9, 4.15) : 0;
    const want = !sat ? 0 : p === 'bite' ? 0.62 + (calm ? 0 : 0.1 * Math.sin(time / 38)) : p === 'reel' ? 0.16 + 0.78 * r.tension + (calm || !r.pull ? 0 : 0.05 * Math.sin(time / 31)) : p === 'occupant' ? 1.25 * pass : p === 'wait' && r.settling > 0 ? -0.1 : 0.03;
    this.bend += (want - this.bend) * near(p === 'occupant' && t > 3.9 ? 16 : 11);
    this.dart += ((p === 'reel' && r.pull ? r.pull.side * Math.sin(Math.PI * Math.min(1, r.pulled / r.pull.seconds)) : 0) - this.dart) * near(9);
    const butt = up(s.butt), base = up(s.tip), end = this.lineEnd(), wet = p !== 'ready' && p !== 'cast' && p !== 'land' && p !== 'inspect' && p !== 'card';
    let tip = mix(base, { x: end.x * 0.55 + base.x * 0.45, y: end.y - 26 }, 0.62 * Math.max(-0.2, this.bend));
    if (p === 'cast') { const back = hold(t, 0, 0.2, 0.24, 0.42), ahead = Phaser.Math.Clamp((this.target.x - up({ gx: s.him.x, gy: s.him.y }).x) / 90, -1, 1); tip = { x: base.x + ahead * (26 * hold(t, 0.28, 0.42, 0.5, 0.7) - 92 * back), y: base.y - 26 * back + 34 * hold(t, 0.28, 0.42, 0.5, 0.7) }; }
    if (p === 'land') tip = { x: base.x, y: base.y + 26 * (1 - ease(t / 0.4)) };
    this.tip = dt && sat && p !== 'cast' ? mix(this.tip, tip, near(18)) : tip;

    // The float: on the water, in the air, or hanging from the tip.
    const hang = { x: this.tip.x + 3 * wave, y: this.tip.y + 44 }, f = this.float; let at = hang, sag = 3, shown = true, tilt = 0.05 * wave;
    if (p === 'cast') { const k = ease((t - 0.26) / (BEAT.flight - 0.26)); at = mix(hang, this.target, k); at = { x: at.x, y: at.y - 74 * Math.sin(Math.PI * k) }; sag = 18 * k; tilt = 0.5 * Math.sin(Math.PI * k); }
    else if (wet) {
      at = { x: end.x, y: end.y + 1.6 * wave }; sag = 26; tilt = calm ? 0 : 0.09 * Math.sin(time / 830);
      if (p === 'wait' && r.settling > 0) { const k = Math.sin(Math.PI * (1 - r.settling / BEAT.settle)); at.y -= 30 * k; sag = 6; }
      if (p === 'occupant') { at.x += (calm ? 18 : 58) * hold(t, 0.7, 3.4, 4.1, 5.8); at.y += 6 * pass; tilt = 0.35 * hold(t, 0.9, 2, 3.6, 4.4); sag = 26 * (1 - pass) + 26 * hold(t, 4.05, 4.3, 5, 6); }
      if (p === 'bite') { shown = false; sag = 0; }
      if (p === 'reel') { sag = 24 * (1 - Math.min(1, r.tension * 2.2)); at.y += 7; tilt = 0.3 * this.dart; }
    } else if (p === 'land' || p === 'inspect' || p === 'card') { at = hang; }
    const dip = p === 'wait' ? this.nibble(dt) : 0; at = { x: at.x, y: at.y + dip * 7 };
    const water = wet, sub = p === 'reel' ? 0.3 : dip * 0.3;
    f.setVisible(sat && shown).setPosition(at.x, at.y).setRotation(tilt).setDepth(water ? DEPTH.float : s.rod + 0.01).setAlpha(1);
    // In the water only its top half shows, less when something has hold of it.
    if (water) f.setCrop(0, 0, FLOAT.w, FLOAT.h * (0.62 - sub)); else f.setCrop();
    this.under.clear();
    if (water && !calm) this.shadow(at, time);

    this.turned += dt * (p === 'reel' ? (r.slipping ? -26 : r.held ? 9 : 0) : 0);
    this.rod.clear().setDepth(s.rod);
    if (sat) { drawLine(this.rod, this.tip, { x: at.x, y: at.y + (water ? (p === 'bite' ? 4 : -8) : -FLOAT.h / 2 + 2) }, sag); drawRod(this.rod, butt, this.tip, Math.max(0, this.bend), this.turned); }

    this.landing(dt, time);
    this.bubbles = p === 'occupant' ? 1 - hold(t, 0, 0.5, OCCUPANT.seconds - 0.6, OCCUPANT.seconds) : 1;
    for (const q of this.rings) { if (q.t > 1) { q.img.setVisible(false); continue; } q.t += dt * 0.95; const k = Math.max(0, q.t); q.img.setVisible(q.t > 0 && q.t < 1).setScale(q.size * (0.12 + 0.75 * k), q.size * (0.08 + 0.5 * k)).setAlpha(0.8 * (1 - k)); }
    for (const d of this.drips) { if (d.t > 0.6) { d.img.setVisible(false); continue; } d.t += dt; d.vy += 420 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.img.setVisible(true).setPosition(d.x, d.y).setAlpha(1 - d.t / 0.6); }
  }

  private dipT = 9;
  /** A nibble: the float ducks twice, quickly. */
  private nibble(dt: number) { this.dipT += dt; const k = this.dipT; return k < 0.34 ? Math.abs(Math.sin((k / 0.34) * Math.PI * 2)) : 0; }

  /** Something under the float: it comes up to it just before a bite, and goes where the line goes. */
  private shadow(at: P2, time: number) {
    const r = this.round, c = r.cast; if (!c || r.phase === 'occupant') return;
    const k = r.phase === 'wait' ? ease((r.soFar - (c.wait - 1.5)) / 1.5) : 1; if (k <= 0) return;
    const long = Math.min(30, 9 + c.shadow * 0.3), x = at.x + 70 * (1 - k) + 5 * Math.sin(time / 160), y = at.y + 20 + 26 * (1 - k);
    // A soft penumbra at depth, with the tail flexing independently of the float.
    const tail = long * .22 * Math.sin(time / 103), tip = x + long * 1.42;
    this.under.fillStyle(0x105546, .13 * k).fillEllipse(x, y + 2, long * 2.45, long * .92)
      .fillStyle(0x093e37, .22 * k).fillEllipse(x, y, long * 2.05, long * .68)
      .fillStyle(0x042923, .27 * k).fillEllipse(x - .14 * long, y, long * 1.64, long * .52)
      .fillTriangle(x - long * .48, y, x + long * .88, y + tail * .25, x + long * .04, y + long * .46)
      .fillTriangle(x + long * .6, y, tip, y + tail - long * .39, tip - long * .15, y + tail + long * .39);
  }

  /** Out of the water, over to the machine, and what the machine makes of it. */
  private landing(dt: number, time: number) {
    const r = this.round, p = r.phase, { cradle, dial, back } = MACHINE, on = (u: number, v: number, z: number) => up({ gx: MACHINE_AT.gx + u, gy: MACHINE_AT.gy + v, z });
    const s = this.place, calm = this.still.matches; let scan = 0;
    if (this.fish.visible) {
      const out = { x: this.tip.x, y: this.tip.y + 52 }, hung = hangs(r.cast?.kind) + (calm ? 0 : 0.06 * Math.sin(time / 420));
      const tray = on(cradle.u, cradle.v, cradle.z), long = this.fish.displayWidth, there = !s.tray ? out : { x: tray.x - long * 0.5 + long * this.fish.originX, y: tray.y - 4 - this.fish.displayHeight * (0.62 - this.fish.originY) };
      if (p === 'land') {
        const k = r.t / BEAT.land, a = ease(k / 0.42), b = ease((k - 0.42) / 0.58), q = mix(mix(up(s.in, WATER), out, a), there, b);
        this.fish.setPosition(q.x, q.y - (s.tray ? 40 : 14) * Math.sin(Math.PI * b)).setRotation(s.tray ? (calm ? 0 : 1.2 * a * (1 - b)) : hung * a).setDepth(s.catch);
        if (dt && (this.drip -= dt) <= 0) { this.drip = 0.07; this.splash({ x: q.x, y: q.y + 8 }, 1); }
      } else if (p === 'inspect' || p === 'card') {
        this.fish.setPosition(there.x, there.y).setRotation(s.tray ? 0 : hung).setDepth(s.tray ? MACHINE_AT.gx + MACHINE_AT.gy + (MACHINE.w + MACHINE.h) / 2 + 0.01 : s.catch);
        // (Out of the machine's reach it's looked at from there: a green light on it.)
        if (!s.tray && p === 'inspect') {
          const m = this.fish.getCenter(), travel = calm ? 0 : Math.sin(r.t * 5.2);
          // A narrow pass of light across the hanging catch. Keep its outline visible.
          this.scan.setPosition(m.x!, m.y! + travel * long * .3).setScale(long / 160, long / (calm ? 170 : 400));
          scan = calm ? .27 : .34 + .08 * Math.cos(r.t * 5.2);
        }
      }
      else this.fish.setVisible(false);
    }
    this.scan.setVisible(scan > 0).setAlpha(scan);
    // The needle looks for the answer, and finds it. The tubes light up while it does.
    const busy = p === 'inspect', full = r.fresh ? BEAT.inspect : BEAT.again, to = busy ? 0.5 + 0.46 * Math.sin(r.t * 5.2) * (1 - 0.7 * (r.t / full)) : p === 'card' && this.on ? 0.72 : 0.04;
    this.needle += (to - this.needle) * (dt ? 1 - Math.exp(-dt * 8) : 1); this.shine = Math.max(0, this.shine - dt * 0.9);
    this.lamps.forEach((l, k) => l.setAlpha(busy ? 0.75 * (calm ? 0.8 : thinking(r.t + k * 1.7)) : 0.1 + 0.7 * this.shine)); this.screen.setAlpha(busy ? (calm ? .38 : .38 + .1 * Math.cos(r.t * 5.2)) : .14 + .32 * this.shine);
    // (Drawn on the column's front, which runs down to the right: HH for every HW.)
    const c = on(dial.u, back, dial.z), a = Math.PI * (0.95 + 1.1 * this.needle), x = Math.cos(a) * dial.r * 0.72 * 0.79, y = Math.sin(a) * dial.r * 0.72 + x * 0.71;
    this.dial.clear().lineStyle(2.2, 0x1a1a18).lineBetween(c.x, c.y, c.x + x, c.y + y).fillStyle(0xc8432b).fillCircle(c.x, c.y, 2.6);
  }

  /**
   * The camera, a little closer and between him and the float while he fishes. It moves `at` and the zoom
   * itself and says so (true). Afterwards it only lets the zoom go back. With reduced motion it leaves both alone.
   */
  view(dt: number, at: P2): boolean {
    const { scene } = this, cam = scene.cameras.main, usual = scene.zoomNow();
    if (!this.on || this.still.matches || this.busy()) {
      if (this.zoomed) { const z = cam.zoom + (usual - cam.zoom) * (dt ? 1 - Math.exp(-dt * 5) : 1), done = Math.abs(z - usual) < 0.002; cam.setZoom(done ? usual : z); this.zoomed = !done; }
      return false;
    }
    this.zoomed = true;
    const small = isSmall(), upright = small && isUpright(), k = dt ? 1 - Math.exp(-dt * 3) : 1, him = iso(this.place.him.x, this.place.him.y), to = usual * (upright ? 1.12 : small ? 1.15 : 1.3), z = cam.zoom + (to - cam.zoom) * k;
    cam.setZoom(z);
    const float = iso(this.place.out.gx, this.place.out.gy), x = him.x + (float.x - him.x) * (upright ? 0.42 : 0.56), y = (him.y + float.y) / 2 - 68 + (upright ? -8 : small ? 14 : 58) / z;
    at.x += (x - at.x) * k; at.y += (y - at.y) * k; cam.centerOn(at.x, at.y);
    return true;
  }
}
