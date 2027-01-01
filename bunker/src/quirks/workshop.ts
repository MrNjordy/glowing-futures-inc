import Phaser from 'phaser';
import type { BunkerScene, Lamp } from '../BunkerScene';
import type { Workbench } from '../crafting/bench';
import type { Door } from '../doors';
import { ANVIL, BARREL, SHADE, barrel, hammer } from '../crafting/furniture';
import { fineCanvas } from '../fine';
import { WORKSHOP_DOOR } from '../homes/plan';
import { upright } from '../homes/stands';
import { HW, iso } from '../iso';
import { Idle, type Pic, Quirks, ease, hold, redress, still } from './kit';
import { beep, bump, clang, creak, engine, jingle, rattle, rolls, snip } from './sounds';
import { CART, MENDER, ROBOT, boot, cart, glove, mender, needle, robot, robotHead, signOut, steering } from './things';

// The Workshop (crafting/workshop.ts): something in the barrel, an anvil that sets off the tools, a lamp that swings, a cart that comes in by itself;
// three steering wheels, a small robot with a boot, and a bear who sees to his own leg.

const BARREL_SAYS = ['Something rattled back.', 'This time it rattled first.', 'The right spanner. Nobody had asked.'], ANVIL_SAYS = ['Nothing was made. It felt useful.', 'The tools agree.', 'The anvil didn’t notice.'];
const LAMP_SAYS = ['The shadows are working overtime.', 'It was hanging still for eleven years.', 'Please don’t push the sun.'], WHEEL_SAYS = ['It nearly started. There is no car.', 'You’ve gone nowhere, in good time.', 'Somebody has been here. The seat was warm. There is no seat.'];
const ROBOT_SAYS = ['“Mine.”', 'It has moved in front of the boot.', '“Green. Mine.”', 'It has counted the leaves. Still two.'], MENDER_SAYS = ['He’s nearly done. He has been since day 12.', 'It doesn’t hurt. He’s a bear.', 'Left leg: pending.'];

/** Where the small things are: corners nearest the back of the room. The world has a copy of what can't be walked through (world/core/furniture.ts). */
const AT = { robot: { x: 7.45, y: 0.1 }, bear: { x: 0.08, y: 5.12 }, wheels: { x: 6.25, up: 168 } } as const;
/** The cart: where its tail is when it is out of sight, and when it has run into the stop; its middle, across the rails; and how near somebody may be.
 * In seconds: the door opens, it rolls in, stays and rolls out again. */
const RUN = { from: -1.35, to: 1.42, y: WORKSHOP_DOOR.at - CART.d / 2, clear: 0.34, door: 0.8, in: 1.9, stays: 1.5, out: 2.3 } as const, IN = RUN.door + RUN.in, OUT = IN + RUN.stays, GONE = OUT + RUN.out;
const WHEELS = { w: 190, h: 74, turns: 10 } as const;

export class WorkshopQuirks extends Quirks {
  private rods!: Pic; private hand!: Pic; private glow!: Pic; private mallet!: Pic;
  /** How far the lamp hangs from straight down, and how fast that changes. */
  private swing = { a: 0, v: 0, creaked: 0 }; private home: { x: number; lx: number; px: number };
  private carts: { behind: Pic; before: Pic; pen: { ox: number; oy: number } }; private gx: number = RUN.from; private stop: number = RUN.to; private door?: Door;
  private wheels: Pic[] = []; private spins = [0, 0, 0]; private robotAt = { x: 0, y: 0 }; private head!: Pic; private boot!: Pic; private seen = 0;
  private arm!: Pic; private bear!: Pic[];
  private idle = new Idle(7, [26, 48], () => this.act('cart'));

  /** `barrel`: as it stands, its rods in it. `lamp`: the one on the cord: its shade, its glow and its light. */
  constructor(scene: BunkerScene, private o: { barrel: Pic[]; barrelAt: { x: number; y: number }; anvilAt: { x: number; y: number }; anvil: Pic[]; lamp: { shade: Pic; glow: Pic; light: Lamp }; bench: Workbench }) {
    super(scene); const { shade, light } = o.lamp; this.home = { x: shade.x, lx: light.light.x, px: light.pool.x };
    this.inBarrel(); this.onAnvil(); this.underLamp(); this.carts = this.onRails(); this.onWall(); this.inCorner(); this.onCrate();
  }

  // ---------- the barrel ----------
  private inBarrel() {
    const { barrel: [shape], barrelAt: at } = this.o, { depth: d } = shape, mid = { x: at.x + BARREL.w / 2, y: at.y + BARREL.d / 2 }, c = iso(mid.x, mid.y), put = (name: string, part: 'rods' | 'front', depth: number) => this.add(this.paint(name, () => barrel(part).c), shape.x, shape.y, depth).setOrigin(0, 0);
    this.rods = put('rods', 'rods', d + 0.001); this.hand = this.add(this.paint('glove', glove), c.x + 5, c.y, d + 0.002).setOrigin(0.45, 1).setVisible(false); put('front', 'front', d + 0.003);
    this.glow = this.add('glow', c.x, c.y - 62, d + 0.004, false).setTint(0x8dff5a).setBlendMode('ADD').setScale(0.42, 0.5).setAlpha(0);
    let n = 0; this.use('Red barrel', { shapes: [shape, this.rods], outline: [shape, this.rods], reach: 0.5, spot: this.near({ x: 6.82, y: 5.2 }, { x: 7.45, y: 4.58 }, { x: 6.9, y: 4.66 }), available: () => !this.on.has('rummage') && !this.on.has('hand'), prompt: () => 'E · Rummage', verb: () => 'Rummage', use: () => {
      const v = this.heard(mid), third = n++ % 3 === 2, say = () => this.say('Red barrel', BARREL_SAYS, mid, 132); rattle(v);
      if (third) this.on.start('hand', 4.6, [0.75, () => { beep(v * 0.5, true); this.puff({ at: { x: c.x, y: c.y - 54 }, n: 8, what: 'soft', tint: 0xb7ff69, glows: true, wide: 16, up: 26, size: [0.2, 0.7], much: 0.4, depth: d + 0.005 }); }], [1.3, say]);
      else this.on.start('rummage', 2, [n % 3 === 1 ? 1.05 : 0.01, () => rattle(v, 1.25)], [1.25, say]);
    } });
  }
  // ---------- the anvil ----------
  private onAnvil() {
    const { anvil: shapes, anvilAt: at } = this.o, mid = { x: at.x + ANVIL.w / 2, y: at.y + ANVIL.d / 2 }, c = iso(mid.x, mid.y), d = Math.max(...shapes.map((i) => i.depth));
    this.mallet = this.add(this.paint('hammer', () => { const { c, ctx } = fineCanvas(74, 36); ctx.translate(10, 18); ctx.scale(0.5, 0.5); hammer(ctx); return c; }), c.x + 62, c.y - 76, d + 0.01).setOrigin(0.92, 0.5).setVisible(false);
    this.use('Anvil', { shapes, reach: 0.5, spot: this.near({ x: 4.28, y: 3.8 }, { x: 4.95, y: 4.42 }, { x: 5.62, y: 3.8 }, { x: 4.95, y: 3.18 }), available: () => !this.on.has('strike'), prompt: () => 'E · Strike it', verb: () => 'Strike', use: () => {
      this.on.start('strike', 2.3, [0.4, () => {
        const v = this.heard(mid), at = { x: c.x + 4, y: c.y - 66 }; clang(v); jingle(this.heard({ x: 2, y: 0.5 }) * 0.9);
        this.puff({ at, n: 16, what: 'spark', tint: 0xffd476, glows: true, wide: 130, up: 120, pull: 420, life: 0.55, size: [1.18, 0.22], much: 1, depth: d + 0.02 }); this.puff({ at, n: 3, what: 'soft', tint: 0xffb040, glows: true, wide: 12, up: 8, life: 0.28, size: [0.9, 1.7], much: 0.7, depth: d + 0.015 });
      }], [1, () => this.say('Anvil', ANVIL_SAYS, mid, 104)]);
    } });
  }
  // ---------- the lamp on its cord ----------
  private underLamp() {
    const { shade } = this.o.lamp;
    this.use('Hanging lamp', { shapes: [shade], reach: 0.48, spot: () => ({ x: 4.2, y: 1.95 }), prompt: () => 'E · Push it', verb: () => 'Push', use: () => { if (still()) this.on.start('dim', 1.2); else this.swing.v += this.swing.v < 0 ? -1.25 : 1.25; creak(1); this.say('Hanging lamp', LAMP_SAYS, { x: 4.9, y: 1.35 }, 262); } });
  }
  private hang(dt: number) {
    const s = this.swing, { shade, glow, light } = this.o.lamp, cord = SHADE.y; if (!s.a && !s.v) { light.base = 0.55 * (1 - 0.7 * hold(this.on.at('dim'), 0, 0.3, 0.7, 1.2)); return; }
    for (let left = Math.min(dt, 0.1); left > 0; left -= 0.016) { const h = Math.min(left, 0.016), was = s.v; s.v += (-9.4 * s.a - 0.42 * s.v) * h; s.a = Phaser.Math.Clamp(s.a + s.v * h, -0.5, 0.5); if (was > 0 !== s.v > 0 && Math.abs(s.a) > 0.07) creak(Math.abs(s.a) * 1.6); }
    if (Math.abs(s.a) < 0.004 && Math.abs(s.v) < 0.012) s.a = s.v = 0;
    const x = Math.sin(s.a) * cord, up = (1 - Math.cos(s.a)) * cord, y = iso(4.9, 1.35).y - 158; shade.setPosition(this.home.x + x, y - up).setRotation(-s.a); glow.setPosition(this.home.x + x, y - up + 2); light.light.x = this.home.lx + x * 2.4; light.pool.x = this.home.px + x * 2.4;
  }
  // ---------- the cart ----------
  /** Two of the same: what of it is still out in the dark is behind the wall, and the door shows it. */
  private onRails() {
    const pen = cart(), key = this.paint('cart', () => pen.c);
    const one = (depth: number) => this.add(key, 0, 0, depth).setOrigin(0, 0).setVisible(false); return { behind: one(-5000.5), before: one(0), pen };
  }
  /** The door opens for it as it does for anybody. (The room has its doors only once it is built.) */
  private opens() {
    if (this.door) return; const d = this.door = (this.scene as unknown as { doors: Door[] }).doors.find((q) => q.link.to === 'mine'); if (!d) return;
    const near = d.isNear.bind(d); d.isNear = (p) => near(p) || (this.on.has('cart') && this.on.at('cart') < GONE - 0.25);
  }
  /** As far as it may go: to the stop, or to somebody's shins. */
  private limit() { let to: number = RUN.to; for (const p of this.all()) if (Math.abs(p.y - WORKSHOP_DOOR.at) < 0.75 && p.x > this.gx + CART.w - 0.2 && p.x < 3.2) to = Math.min(to, p.x - RUN.clear - CART.w); return to; }
  private roll() {
    const t = this.on.at('cart') - RUN.door, { behind, before, pen } = this.carts; if (t < 0) { this.gx = RUN.from; behind.setVisible(false); before.setVisible(false); return; }
    // (Somebody has stepped in front of it: it has come far enough.)
    if (t < RUN.in) { this.stop = Math.max(this.gx, Math.min(this.stop, this.limit())); const k = t / RUN.in; this.gx = Math.min(this.stop, RUN.from + (RUN.to - RUN.from) * k * (1.35 - 0.35 * k)); }
    else { const back = ease((t - RUN.in - RUN.stays) / RUN.out), recoil = 0.07 * Math.exp(-(t - RUN.in) * 5) * Math.sin((t - RUN.in) * 13); this.gx = this.stop - Math.abs(recoil) + (RUN.from - this.stop) * back; }
    const p = iso(this.gx, RUN.y), x = p.x - pen.ox, y = p.y - pen.oy, edge = -(WORKSHOP_DOOR.at + 0.56) * HW, cut = Math.max(0, edge - x);
    behind.setPosition(x, y).setVisible(this.gx < 0.4); before.setPosition(x, y).setVisible(this.gx + CART.w > 0).setDepth(Math.max(0, this.gx + CART.w / 2) + WORKSHOP_DOOR.at).setCrop(cut, 0, 1e4, 1e4);
  }
  // ---------- on the wall: the wheels ----------
  private onWall() {
    const { x, up } = AT.wheels, { w, h } = WHEELS; this.add(this.onto('sign-out', 'ne', w, h, signOut), iso(x, 0).x, iso(x, 0).y - up, -4946).setName('ne');
    this.wheels = [0, 1, 2].map((i) => { const gx = x + ((0.17 + i * 0.33 - 0.5) * w) / 70, p = iso(gx, 0); return this.add(this.wheel(i, 0), p.x, p.y - up + 20, -4945).setName('ne'); });
    this.use('Steering wheels', { shapes: this.wheels, reach: 0.5, spot: () => ({ x: AT.wheels.x, y: 1.85 }), available: () => !this.on.has('drive'), prompt: () => 'E · Drive', verb: () => 'Drive', use: () => { engine(1); this.on.start('drive', 2.6, [1.5, () => this.say('Steering wheels', WHEEL_SAYS, { x: AT.wheels.x, y: 0 }, 214)]); } });
  }
  private wheel(i: number, step: number) { const n = WHEELS.turns, k = ((step % n) + n) % n; return this.onto(`wheel-${i}-${k}`, 'ne', 46, 46, (ctx, w, h) => steering(ctx, w / 2, h / 2, (k / n) * ((Math.PI * 2) / 3), i)); }
  // ---------- in the corner: the robot ----------
  private inCorner() {
    const { x, y } = AT.robot, pen = robot(), p = iso(x, y), shapes = upright(this.scene, this.paint('robot', () => pen.c), { x: p.x - pen.ox, y: p.y - pen.oy }, x, y, [ROBOT.w, ROBOT.d]), d = shapes[0].depth, neck = iso(x + ROBOT.neck[0], y + ROBOT.neck[1]);
    this.scene.solids.push({ x0: x, y0: y, x1: x + ROBOT.w, y1: y + ROBOT.d }); this.robotAt = { x: neck.x, y: neck.y - ROBOT.neck[2] - 7 }; this.head = this.add(this.eye(0), this.robotAt.x, this.robotAt.y, d + 0.002).setOrigin(0.5, 0.9);
    const b = iso(x + 0.1, y + 0.62); this.boot = this.add(this.paint('boot-0', () => boot(0)), b.x, b.y + 4, d + 0.28).setOrigin(0.5, 0.94); for (const i of [1, 2]) this.paint(`boot-${i}`, () => boot(i / 2));
    this.use('Small robot', { shapes: [...shapes, this.head, this.boot], reach: 0.6, spot: this.near({ x: 7.66, y: 1.12 }, { x: 7.4, y: 1.3 }), available: () => !this.on.has('robot'), prompt: () => 'E · Admire the plant', verb: () => 'Admire', use: () => { beep(1, (this.seen++ % 2) === 1); this.on.start('robot', 3.2, [0.5, () => this.say('Small robot', ROBOT_SAYS, { x: x + 0.2, y: y + 0.2 }, 92)]); } });
  }
  private eye(k: number, shut = false) { return this.paint(`eye-${shut ? 'shut' : k}`, () => robotHead(k / 2, shut)); }
  /** Its eye follows whoever is nearest, its head comes up to see who it is, and now and then it blinks. */
  private watch(time: number) {
    const { x, y } = AT.robot, t = this.on.at('robot'), up = hold(t, 0, 0.25, 2.5, 3.1), all = this.all().map((p) => ({ dx: p.x - x - (p.y - y), far: Math.hypot(p.x - x, p.y - y) })).sort((a, b) => a.far - b.far)[0], k = all.far < 4.5 ? Phaser.Math.Clamp(Math.round(all.dx), -2, 2) : 0;
    this.head.setTexture(this.eye(k, time % 4300 < 130)).setPosition(this.robotAt.x, this.robotAt.y - up * 6).setRotation(still() ? 0 : up * 0.16 * Math.sin(t * 5)); this.boot.setTexture(this.paint(`boot-${Math.round(up * 2)}`, () => boot(up)));
  }
  // ---------- on his crate: the bear ----------
  private onCrate() {
    const { x, y } = AT.bear, [open, shut] = [mender(), mender(true)], p = iso(x, y), at = { x: p.x - open.pen.ox, y: p.y - open.pen.oy }, { w, d } = MENDER; this.paint('mender-shut', () => shut.pen.c);
    this.bear = upright(this.scene, this.paint('mender', () => open.pen.c), at, x, y, [w, d]); this.scene.solids.push({ x0: x, y0: y, x1: x + w, y1: y + d });
    this.arm = this.add(this.paint('needle', needle), at.x + open.paw[0], at.y + open.paw[1], this.bear[0].depth + 0.002).setOrigin(6 / 44, 8 / 44);
    this.use('Teddy bear', { shapes: [...this.bear, this.arm], reach: 0.55, spot: this.near({ x: x + w + 0.62, y: y + 0.08 }, { x: x + w + 0.5, y: y + 0.42 }), available: () => !this.on.has('sew'), prompt: () => 'E · Hold the thread', verb: () => 'Hold', use: () => { snip(1); this.on.start('sew', 2.4, [0.8, () => snip(1)], [1.6, () => snip(1)], [0.5, () => this.say('Teddy bear', MENDER_SAYS, { x: x + 0.25, y: y + 0.4 }, 108)]); } });
  }

  /** What the room does by itself. False: not now. */
  act(what: string) {
    if (what !== 'cart' || this.on.has('cart') || still() || this.scene.arriving) return false; this.gx = RUN.from; this.stop = RUN.to; if (this.limit() < 0.3) return false; this.opens();
    const v = () => this.heard({ x: 1, y: WORKSHOP_DOOR.at });
    this.on.start('cart', GONE, [RUN.door, () => { if (this.door?.clear) rolls(v() * 0.8, RUN.in); else this.on.stop('cart'); }], [OUT, () => rolls(v() * 0.8, RUN.out)], [IN, () => {
      bump(v()); const x = this.gx + CART.w, p = iso(x, WORKSHOP_DOOR.at); this.puff({ at: { x: p.x, y: p.y - 12 }, n: 7, what: 'soft', tint: 0xeac393, wide: 46, up: 21, size: [0.2, 1.28], much: 0.35, depth: x + WORKSHOP_DOOR.at });
    }]); return true;
  }

  override update(dt: number, time = 0) {
    super.update(dt); this.idle.update(dt); this.hang(dt); this.roll(); this.watch(time);
    { const t = this.on.at('rummage'), h = this.on.at('hand'), a = still() ? 0 : (t >= 0 && t < 0.45 ? 1 : 0) + (t > 1.05 && t < 1.5 ? 1.5 : 0) + (h >= 0 && h < 0.6 ? 1.2 : 0), { barrel: [s] } = this.o, q = (t < 0 ? h : t) * 70; this.rods.setPosition(s.x + Math.sin(q) * 1.5 * a, s.y + Math.sin(q * 1.7) * 1.2 * a - (a ? 1.2 : 0)); const up = hold(h, 0.7, 1.15, 3.7, 4.3); this.hand.setVisible(up > 0).setPosition(this.hand.x, iso(7.45, 5.2).y + 22 - up * 62 + (still() ? 0 : Math.sin(h * 6) * 1.2 * up)); this.glow.setAlpha(0.5 * up); }
    { const t = this.on.at('strike'), swing = t < 0.28 ? ease(t / 0.28) * 1.15 : t < 0.4 ? 1.15 * (1 - ((t - 0.28) / 0.12) ** 2) : 0.34 * Math.sin(Math.min(1, (t - 0.4) / 0.5) * Math.PI); this.mallet.setVisible(t >= 0 && t < 1.15).setRotation(still() ? 0 : swing).setAlpha(Math.min(1, t * 9, (1.15 - t) * 4)); this.o.bench.shake(still() || t < 0.42 || t > 1.7 ? 0 : Math.floor((t - 0.42) / 0.075) % 4 === 3 ? 0 : Math.floor((t - 0.42) / 0.075) % 2 ? 1 : -1); }
    { const t = this.on.at('drive'); for (const i of [0, 1, 2]) { const a = t < 0 || still() ? 0 : Math.round(Math.sin(Math.min(1, t / 2.5) * Math.PI * 2 + i * 0.25) * (7 + i * 2) * (1 - Math.min(1, t / 2.5) * 0.5)); if (a !== this.spins[i]) { this.spins[i] = a; this.wheels[i].setTexture(this.wheel(i, a)); } } }
    { const t = this.on.at('sew'), q = t >= 0 ? Math.abs(Math.sin(t * 3.9)) : still() ? 0 : Math.max(0, Math.sin(time / 1700)) ** 6 * 0.5; this.arm.setRotation(-0.1 - q * 0.5); const key = this.paint(time % 5200 < 140 ? 'mender-shut' : 'mender', () => mender().pen.c); redress(this.bear, key); }
  }
}
