import type { BunkerScene } from '../BunkerScene';
import type { Point } from '../homes/pieces';
import type { Stand } from '../homes/stands';
import type { Entry } from '../interact';
import { iso } from '../iso';
import { Idle, type Pic, Quirks, ease, hold, still } from './kit';
import { flop, grille, groan, hiss, rustle, sucked, watered } from './sounds';
import { VALVE, book, lifted, lurks, sock, underEdge, valve } from './things';

// Everybody's own room (homes/room.ts): the valve and the vent on the wall, where the same teddy bear looks out now and then, and what some of the
// furniture does besides being furniture: the edge of the rug, a book from the shelf, and Kevin's Nephew, who likes to be watered.

const VALVE_SAYS = ['Somewhere above you, somebody has a cold shower.', 'The pipes disagree.', 'Left is hot. Right is also hot.'], SOCK_SAYS = ['One sock. The other one stays in there.', 'It wanted it back.', 'It isn’t yours. It isn’t anybody’s.'], GONE = ['“…”'];
const UNDER_RUG = ['Dust. The good kind.', 'A bottle cap. It’s glued down.', 'Another rug.', 'Management has been here before you.'], FERN = ['A fern. No further information.', 'He liked that. Allegedly.', 'He has grown. Nobody measured it.'];
/** What is on everybody's shelf, though it looks empty: one after another, and only then again. */
const BOOKS = ['Gardening Without Soil, Sun or Hope', 'Is It Ash or Snow? A Field Guide', 'Great Expectations, Revised Downwards', 'Mushrooms That Look Back', 'Windows: What Were They?', 'Your Second Head and You', 'Knitting With Lead', 'The Sun Also Glows',
  '1,001 Uses for a Bottle Cap', 'Shades of Concrete, Volume 9', 'Small Talk for Long Winters', 'The Joy of Cooking Beans', 'How to Retire Underground', 'Canned Food: A Love Story', 'Who Moved My Bunker?', 'Fifty Walks of Under Four Metres', 'A Brief History of Yesterday', 'Birds: An Introduction. Also an Obituary'];
/** On the long wall, in tiles along it and px above the floor: as painted in homes/room.ts, 70 px to a tile. */
export const ON_WALL = { valve: { x: 84 / 70, up: 108 }, vent: { x: 128 / 70, up: 134 } } as const;
/** How long each takes, in seconds: a book is out, the plant stretches, the rug is up. */
const LAST = { book: 4, fern: 3.4, rug: 3.8, valve: 3, sock: 5.6, bear: 6 } as const;

type Top = { s: Stand; from: number; img: Pic };
export class HomeQuirks extends Quirks {
  private wheel: Pic; private face: Pic; private sock: Pic; private lands: Point = { x: 2, y: 1 }; private bag: string[] = []; private many = 0;
  private book?: { s: Stand; img: Pic }; private rug?: { s: Stand; img: Pic; sort: number }; private fern?: Top;
  private peeps = new Idle(11, [30, 60], () => this.act('bear'));

  /** `free`: whether one can walk to a place and stand there. */
  constructor(scene: BunkerScene, private free: (p: Point) => boolean) {
    super(scene); const { valve: v, vent } = ON_WALL, at = (x: number, up: number) => { const p = iso(x, 0); return [p.x, p.y - up] as const; };
    this.wheel = this.add(this.turned(0), ...at(v.x, v.up), -4946).setName('ne').setVisible(false); this.face = this.add(this.looks(0), ...at(vent.x, vent.up), -4946).setName('ne').setVisible(false); this.sock = this.add(this.paint('sock', sock), 0, 0, 0).setVisible(false);
    const shape = (name: string, x: number, up: number, r: number) => this.add(this.onto(name, 'ne', r * 2, r * 2, (ctx, w, h) => { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(w / 2, h / 2, r - 1, 0, 7); ctx.fill(); }), ...at(x, up), -4949, false).setName('ne').setAlpha(0.001), none = { x: 99, y: 99 };
    this.use('Valve', { shapes: [shape('valve', v.x, v.up, 15)], reach: 0.3, spot: () => this.below(v.x) ?? none, available: () => !this.on.has('valve') && !!this.below(v.x), prompt: () => 'E · Turn it', verb: () => 'Turn', use: () => {
      groan(1); const p = at(v.x + 0.18, v.up), q = at(2.52, 108); this.on.start('valve', LAST.valve, [0.8, () => { hiss(1, 1.6); this.puff({ at: { x: p[0], y: p[1] }, n: 20, what: 'soft', tint: 0xfbfdf2, push: 39, wide: 21, up: 43, life: 1.4, size: [0.24, 2.2], much: 0.68, over: 1.1, depth: -4900 }); this.puff({ at: { x: q[0], y: q[1] }, n: 10, what: 'soft', tint: 0xc7e6ec, wide: 19, up: 46, life: 1.2, size: [0.16, 1.7], much: 0.6, over: 1, depth: -4900 }); }], [1.1, () => this.say('Valve', VALVE_SAYS, { x: v.x, y: 0 }, 150)]);
    } });
    this.use('Vent', { shapes: [shape('vent', vent.x, vent.up, 23)], reach: 0.3, spot: () => this.below(vent.x) ?? none, available: () => !this.on.has('sock') && !!this.below(vent.x), prompt: () => 'E · Look in', verb: () => 'Look', use: () => {
      if (this.on.has('bear') && this.on.at('bear') < LAST.bear - 1) { this.on.start('ducks', 1.2, [0.35, () => this.say('Bear', GONE, { x: vent.x, y: 0 }, 180)]); this.on.stop('bear'); return; }
      const p = this.below(vent.x)!, m = at(vent.x, vent.up); this.lands = { x: p.x + 0.42, y: p.y + 0.06 }; grille(1);
      this.puff({ at: { x: m[0], y: m[1] }, n: 20, what: 'soft', tint: 0xe6ba7e, wide: 46, up: 10, pull: 50, life: 1.4, size: [0.25, 1.2], much: 0.72, over: 0.25, depth: -4900 });
      this.on.start('sock', LAST.sock, [0.85, () => flop(1)], [1.1, () => this.say('Vent', SOCK_SAYS, { x: vent.x, y: 0 }, 180)], [LAST.sock - 0.75, () => sucked(1)], [LAST.sock - 0.1, () => grille(0.6)]);
    } });
  }
  /** In front of something on the long wall, or of whatever stands under it: a step further back than where one uses that. */
  private below(x: number): Point | undefined {
    for (let d = 0.31; d < 1.9; d += 0.16) if (this.free({ x, y: d })) { const back = { x, y: d + 0.34 }; return d > 0.5 && this.free(back) ? back : { x, y: d }; } return undefined;
  }
  private turned(step: number) { return this.onto(`valve-${step}`, 'ne', VALVE.w, VALVE.h, (ctx, w, h) => valve(ctx, w / 2, h / 2, (step / VALVE.steps) * (Math.PI / 3))); }
  private looks(up: number, shut = false) { const k = Math.round(up * 5); return this.onto(`bear-${k}${shut ? '-shut' : ''}`, 'ne', 34, 34, lurks(k / 5, shut)); }

  // ---------- the furniture that does something more ----------
  /** What else can be done with a piece, if anything. `by`: from where (tiles). */
  of(s: Stand, by: () => Point | undefined): Entry | undefined {
    const { what, x, y } = s.item, far = { x: 99, y: 99 }, c = iso(x + 1, y + 1);
    if (what === 'shelf') return this.use('Standing Shelf', { shapes: s.shapes, reach: 0.42, spot: () => by() ?? far, available: () => !this.on.has('book') && !!by(), prompt: () => 'E · Take a book', verb: () => 'Read', use: () => this.reads(s) });
    if (what === 'nephew') return this.use('Kevin’s Nephew', { shapes: s.shapes, reach: 0.42, spot: () => by() ?? far, available: () => !this.on.has('fern') && !!by(), prompt: () => 'E · Water him', verb: () => 'Water', use: () => this.waters(s) });
    if (what !== 'rug') return undefined;
    // (Only its near edge: a click on the rest of it goes on being a way to walk there.)
    const edge = this.add(this.paint('edge', underEdge), c.x, c.y, s.shapes[0].depth + 0.0004, false).setAlpha(0.001); this.edges.push({ s, edge });
    const spots = [[0.5, 2.24], [2.24, 0.5], [0.04, 1.96], [1.96, 0.04], [2.1, 2.1]].map(([u, v]) => ({ x: x + u, y: y + v })), at = () => { const open = spots.filter((p) => this.free(p)); return open.length ? this.near(...open)() : undefined; };
    return this.use('Trefoil Rug', { shapes: [edge], reach: 0.36, spot: () => at() ?? far, available: () => !this.on.has('rug') && !!at(), prompt: () => 'E · Lift the edge', verb: () => 'Lift', use: () => this.lifts(s) });
  }
  private edges: { s: Stand; edge: Pic }[] = [];

  private reads(s: Stand) {
    if (!this.bag.length) this.bag = [...BOOKS].sort(() => Math.random() - 0.5); const title = this.bag.pop()!, [x0, y0, x1, y1] = s.box, m = { x: (x0 + x1) / 2, y: (y0 + y1) / 2 }, p = iso(m.x, m.y); this.book?.img.destroy(); const sort = this.many++ % 4; rustle(1);
    this.book = { s, img: this.add(this.paint(`book-${sort}`, () => book(sort)), p.x, p.y, s.top + 0.3) }; this.on.start('book', LAST.book, [0.5, () => this.say(`Book ${title}`, [`“${title}”`], m, 226)], [LAST.book - 0.6, () => rustle(0.7)]);
  }
  private waters(s: Stand) {
    const [x0, y0, x1, y1] = s.box, m = { x: (x0 + x1) / 2, y: (y0 + y1) / 2 }, p = iso(m.x, m.y), [shape] = s.shapes, from = p.y - 22 - shape.y, img = this.add(shape.texture.key, p.x, p.y - 22, shape.depth + 0.001).setVisible(false); img.setOrigin((p.x - shape.x) / img.width, from / img.height); this.fern?.img.destroy(); this.fern = { s, from, img };
    watered(1); this.puff({ at: { x: p.x, y: p.y - 108 }, n: 16, what: 'spark', tint: 0x7fdcff, wide: 14, up: -14, pull: 330, life: 0.62, size: [1, 0.7], much: 0.95, over: 0.7, depth: shape.depth + 0.2 }); this.on.start('fern', LAST.fern, [1.4, () => this.say('Kevin’s Nephew', FERN, m, 124)]);
  }
  private lifts(s: Stand) {
    const sort = this.many++ % 4, { x, y } = s.item, c = iso(x + 1, y + 1); this.rug?.img.destroy(); this.rug = { s, sort, img: this.add(this.paint(`rug-${sort}-0`, () => lifted(0, sort)), c.x, c.y, s.shapes[0].depth + 0.0003).setVisible(false) };
    flop(0.8); this.on.start('rug', LAST.rug, [0.7, () => this.say('Trefoil Rug', [UNDER_RUG[sort]], { x: x + 1.5, y: y + 1.5 }, 84)], [LAST.rug - 0.3, () => flop(1)]);
  }

  /** What the room does by itself. False: not now. */
  act(what: string) { if (what !== 'bear' || this.on.has('bear') || this.on.has('sock') || this.on.has('ducks')) return false; this.on.start('bear', LAST.bear); return true; }

  override update(dt: number) {
    super.update(dt); this.peeps.update(dt); const { vent } = ON_WALL, v = iso(vent.x, 0);
    { const t = this.on.at('valve'); this.wheel.setVisible(t >= 0 && !still()); if (t >= 0) this.wheel.setTexture(this.turned(Math.round(ease(t / 2.4) * VALVE.steps * 7) % VALVE.steps)); }
    { const t = this.on.at('bear'), d = this.on.at('ducks'), up = d >= 0 ? 1 - ease(d / 0.2) : hold(t, 0, still() ? 0.01 : 1.1, LAST.bear - 0.8, LAST.bear); this.face.setVisible(up > 0.08).setTexture(this.looks(up, (t > 2 && t < 2.16) || (t > 3.9 && t < 4.06))); }
    { // The sock: out of the vent, down in front of him, and back again.
      const t = this.on.at('sock'), to = iso(this.lands.x, this.lands.y), out = Math.min(1, t / 0.85), back = Math.max(0, (t - (LAST.sock - 0.62)) / 0.5), k = back ? 1 - ease(back) : out, hop = 34 * Math.sin(Math.PI * k) * (back ? 0.5 : 1);
      this.sock.setVisible(t >= 0.04 && back < 1).setPosition(v.x + (to.x - v.x) * k, v.y - vent.up + (to.y - 10 - v.y + vent.up) * (back ? k : k * k) - hop).setRotation(still() ? 0 : (1 - k) * 5).setScale(0.5 + 0.5 * k).setDepth(k > 0.25 ? this.lands.x + this.lands.y : -4899);
    }
    if (this.book) { const t = this.on.at('book'), { s, img } = this.book; if (t < 0 || !s.shapes[0].active) { img.destroy(); this.book = undefined; } else { const up = hold(t, 0, 0.5, LAST.book - 0.55, LAST.book), m = s.box, p = iso((m[0] + m[2]) / 2, (m[1] + m[3]) / 2); img.setPosition(p.x, p.y - 122 - up * 54 + (still() ? 0 : Math.sin(t * 2.6) * 2 * up)).setScale(0.45 + 0.6 * up).setRotation(still() ? 0 : Math.sin(t * 1.7) * 0.07 * up).setAlpha(Math.min(1, up * 5)).setVisible(s.shapes[0].visible); } }
    if (this.rug) { const t = this.on.at('rug'), { s, img, sort } = this.rug; if (t < 0 || !s.shapes[0].active) { img.destroy(); this.rug = undefined; } else { const k = Math.round(hold(t, 0, 0.45, LAST.rug - 0.4, LAST.rug) * 5); img.setVisible(k > 0 && s.shapes[0].visible).setTexture(this.paint(`rug-${sort}-${k}`, () => lifted(k / 5, sort))); } }
    if (this.fern) {
      // His pot stays where it is; the rest of him is drawn from its rim up, as long as he likes.
      const t = this.on.at('fern'), { s, img, from } = this.fern, [shape] = s.shapes, over = t < 0 || !shape.active; if (over) { img.destroy(); if (shape.active) shape.setCrop(); this.fern = undefined; }
      else { const k = hold(t, 0.5, 1.5, 2.5, LAST.fern), sway = still() ? 0 : Math.sin(t * 6) * 0.05 * k; shape.setCrop(0, from, 1e4, 1e4); img.setVisible(shape.visible).setCrop(0, 0, 1e4, from).setScale(1, 1 + 0.42 * k).setRotation(sway); }
    }
    if (this.edges.length) this.edges = this.edges.filter(({ s, edge }) => { if (s.shapes[0].active) { edge.setVisible(s.shapes[0].visible); return true; } edge.destroy(); return false; });
  }
}
