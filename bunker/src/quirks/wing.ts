import type { BunkerScene, Lamp } from '../BunkerScene';
import { HOME_LAMP } from '../homes/paint';
import { DOORS, ON, doorAt } from '../homes/plan';
import { upright } from '../homes/stands';
import { iso } from '../iso';
import { Clocks, Idle, type Pic, Quirks, redress, still } from './kit';
import { hiss, knock, murmur, relay, sits } from './sounds';
import { WAITS, bulkhead, eyes, waits } from './things';

// The Residential Wing (homes/wing.ts): somebody knocks back behind the vacant doors, somebody else looks out of the vents over them and keeps up with
// whoever walks by, the lamps go out one by one and think better of it, the grates let off steam, and a bear waits for a room.

const KNOCKS = ['Somebody knocked back.', '“Vacant.”', 'Three knocks. You only knocked twice.', '“There’s nobody in here.”', 'It knocked first.'], GARY = ['“Gary?”', '“Gary. Is that you, Gary?”', '“…Gary?”', '“You’re not Gary.”'];
const BEAR_SAYS = ['He’s next. He has been next since spring.', 'His number is 4,211. They’re on 12.', 'He’d take a drawer.'];
/** His corner nearest the back of the room, between the first two doors. The world has a copy of what can't be walked through (world/core/furniture.ts). */
const BEAR = { x: 3.8, y: 0.07 } as const;
/** The grates: where each is, and how long it needs until it has steam again. */
const GRATES = [...Array.from({ length: DOORS.each }, (_, i) => doorAt(i)), ON.at], GRATE = { half: 0.52, from: 0.1, to: 0.8, again: 5 } as const;
/** The lamps: so long after one another they go out, and come back; so long it is dark in between. */
const OUT = { each: 0.15, dark: 0.9 } as const;

type Post = { x: number; glow: Pic; dead: Pic };
export class WingQuirks extends Quirks {
  private posts: Post[]; private off: boolean[]; private eyes: Pic; private seen = -1; private open = 0; private grates = new Clocks(); private bear: Pic[] = [];
  private lamps = new Idle(22, [40, 70], () => this.act('lamps')); private peep = new Idle(5, [9, 20], () => this.act('eyes'));

  /** `posts`: where the lamps between the doors are, and how each glows. `lights`: the real ones, and where. `up`: how high those lamps, and the vents, are.
   * `first`: the first stretch, where the bear is. `dark`: over which doors there is no light, so that there is room for somebody. */
  constructor(scene: BunkerScene, private o: { posts: readonly number[]; glows: readonly Pic[]; lights: readonly { x: number; lamp: Lamp }[]; up: { lamp: number; vent: number }; first: boolean; dark: (i: number) => boolean }) {
    super(scene); const key = this.onto('dead', 'ne', 40, 60, bulkhead); this.posts = o.posts.map((x, i) => { const p = iso(x, 0); return { x, glow: o.glows[i], dead: this.add(key, p.x, p.y - o.up.lamp, -4945).setName('ne').setVisible(false) }; }); this.off = o.posts.map(() => false);
    this.eyes = this.add(this.look(0), 0, 0, -4947, false).setName('ne').setVisible(false); for (const k of [-1, 0, 1]) this.look(k); this.look(0, true);
    if (o.first) this.waiting();
  }

  // ---------- a vacant door ----------
  /** He knocks at door `i`, and somebody answers. `last`: the last vacant one of this stretch, where they are waiting for somebody else. */
  knock(i: number, last: boolean) {
    if (this.on.has('knock')) return; const at = { x: doorAt(i), y: 0 }, v = this.heard({ x: at.x, y: 0.75 }), n = last ? 2 : 2 + (i % 2), dust = (many: number) => { const p = iso(at.x, 0); this.puff({ at: { x: p.x, y: p.y - 66 }, n: many, what: 'soft', tint: 0xe8d6a8, wide: 26, up: -6, pull: 26, life: 0.9, size: [0.12, 0.5], much: 0.32, depth: -4930 }); };
    knock(v, 2); dust(3); this.on.start('knock', 3.2, [1.15, () => { if (last) murmur(v); else { knock(v, n, true); dust(4); } }], [last ? 1.35 : 1.15 + n * 0.24, () => this.say(last ? 'Gary' : 'Vacant', last ? GARY : KNOCKS, at, 176)]);
  }
  get knocking() { return this.on.has('knock'); }

  // ---------- the vents ----------
  private look(k: number, shut = false) { return this.onto(`eyes-${shut ? 'shut' : k}`, 'ne', HOME_LAMP.w, HOME_LAMP.h, eyes(k, shut)); }
  /** They are behind whichever dark vent is nearest to him, a little late, and they blink. */
  private watch(dt: number, time: number) {
    const t = this.on.at('eyes'), { here } = this.scene; let best = -1; if (t >= 0) for (let i = 0; i < DOORS.each; i++) if (this.o.dark(i) && (best < 0 || Math.abs(doorAt(i) - here.x) < Math.abs(doorAt(best) - here.x))) best = i;
    if (best >= 0 && Math.abs(doorAt(best) - here.x) > 3) best = -1;
    if (best === this.seen && best >= 0) this.open = Math.min(1, this.open + dt * 3.2); else { this.open = Math.max(0, this.open - dt * 5); if (!this.open) this.seen = best; }
    const on = this.open > 0.25 && this.seen >= 0; this.eyes.setVisible(on); if (!on) return;
    const x = doorAt(this.seen), p = iso(x, 0), away = here.x - x; this.eyes.setPosition(p.x, p.y - this.o.up.vent).setAlpha(Math.min(1, this.open * 1.4)).setTexture(this.look(away < -0.45 ? -1 : away > 0.45 ? 1 : 0, this.open < 0.6 || time % 3100 < 110));
  }

  // ---------- the lamps ----------
  private dim() {
    const t = this.on.at('lamps'), all = this.posts.length; this.posts.forEach((p, i) => {
      const from = i * OUT.each, off = t >= from && t < all * OUT.each + OUT.dark + i * OUT.each; if (off !== this.off[i]) { this.off[i] = off; if (t >= 0) relay(this.heard({ x: p.x, y: 0.5 }), !off); } p.dead.setVisible(off); if (off) p.glow.setAlpha(0);
    });
    for (const { x, lamp } of this.o.lights) { const near = this.posts.filter((p) => Math.abs(p.x - x) < 1.2), lit = near.filter((p) => !this.off[this.posts.indexOf(p)]).length / near.length, to = 0.77 * (0.16 + 0.84 * lit); lamp.base += (to - lamp.base) * 0.35; lamp.pool.setAlpha(lamp.poolAlpha * lit); }
  }

  // ---------- the grates ----------
  private steam() {
    for (const [i, x] of GRATES.entries()) {
      if (this.grates.has(`${i}`) || !this.all().some((p) => Math.abs(p.x - x) < GRATE.half && p.y > GRATE.from && p.y < GRATE.to)) continue;
      this.grates.start(`${i}`, GRATE.again); hiss(this.heard({ x, y: 0.4 })); for (const side of [-1, 0, 1]) for (const [n, depth] of [[8, x + 0.1], [3, x + 1.4]] as const) this.puff({ at: iso(x + side * 0.26, 0.4), n, what: 'soft', tint: n > 3 ? 0xfff4da : 0xbfe2e5, wide: 22, up: 68, life: 1.7, size: [0.34, 2.85], much: n > 3 ? 0.72 : 0.38, over: 0.8, depth });
    }
  }

  // ---------- the bear on his suitcase ----------
  private waiting() {
    const { x, y } = BEAR, { w, d } = WAITS, open = waits(), p = iso(x, y); this.paint('bear-shut', () => waits('shut').c); this.paint('bear-hat', () => waits('hat').c); this.bear = upright(this.scene, this.paint('bear', () => open.c), { x: p.x - open.ox, y: p.y - open.oy }, x, y, [w, d]); this.scene.solids.push({ x0: x, y0: y, x1: x + w, y1: y + d });
    this.use('Teddy bear', { shapes: this.bear, reach: 0.5, spot: () => ({ x: x + w / 2, y: 1.02 }), available: () => !this.on.has('hat'), prompt: () => 'E · Wait with him', verb: () => 'Wait', use: () => { this.on.start('hat', 3, [0.1, () => sits(0.5)], [0.5, () => this.say('Teddy bear', BEAR_SAYS, { x: x + w / 2, y: y + d / 2 }, 106)], [1.9, () => sits(0.35)]); } });
  }

  /** What the corridor does by itself. False: not now. */
  act(what: string) {
    if (this.scene.arriving || this.on.has(what)) return false;
    if (what === 'lamps') { if (still()) return false; this.on.start('lamps', this.posts.length * OUT.each * 2 + OUT.dark + 0.1); return true; }
    if (what === 'eyes') { this.on.start('eyes', 14); return true; }
    return false;
  }

  override update(dt: number, time = 0) {
    super.update(dt); this.grates.update(dt); this.lamps.update(dt); this.peep.update(dt); this.dim(); this.watch(dt, time); this.steam();
    if (this.bear.length) { const t = this.on.at('hat'); redress(this.bear, this.paint(t > 0.15 && t < 1.95 ? 'bear-hat' : time % 5600 < 150 ? 'bear-shut' : 'bear', () => waits().c)); }
  }
}
