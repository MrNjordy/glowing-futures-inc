// Two people may walk through each other, as in a doorway: the world lets them. Drawn like that
// they'd be one person with two heads. So on this screen the others step aside, just enough to be
// seen beside whoever is there. It's only how they are drawn: where they are doesn't change, and
// the player is never moved.

type Point = { x: number; y: number };
export const NEAR = 0.7;   // tiles between two people who don't look like one
const EASE = 12;           // a second: how soon somebody is aside, and back
const ACROSS = { x: Math.SQRT1_2, y: -Math.SQRT1_2 }; // to the right on the screen

/** Which way somebody passes somebody else: settled as they meet, and kept until they've parted. */
type Way = { u: Point; side: 1 | -1 };

export class Aside {
  off: Point = { x: 0, y: 0 };
  private ways = new Map<string, Way>();
  private before = new Map<string, Point>(); // where each was from here, a moment ago

  /** Once a frame. `others`: whoever this one makes way for, as drawn, the player first.
   * `free`: whether somebody could stand there. Where to draw them. */
  step(dt: number, at: Point, others: Iterable<readonly [string, Point]>, free: (p: Point) => boolean): Point {
    const seen = new Set<string>(), all = [...others], p = { ...at };
    for (const [id, o] of all) {
      const real = { x: at.x - o.x, y: at.y - o.y }, was = this.before.get(id);
      seen.add(id); this.before.set(id, real);
      if (Math.hypot(real.x, real.y) >= NEAR) { this.ways.delete(id); if (Math.hypot(p.x - o.x, p.y - o.y) >= NEAR) continue; }
      let way = this.ways.get(id);
      if (!way) {
        // Square to the way one passes the other; side by side on the screen if neither does.
        const m = was ? { x: real.x - was.x, y: real.y - was.y } : { x: 0, y: 0 }, far = Math.hypot(m.x, m.y);
        const u = far > 0.005 ? { x: -m.y / far, y: m.x / far } : ACROSS, a = real.x * u.x + real.y * u.y;
        this.ways.set(id, way = { u, side: Math.abs(a) > 0.02 ? (a > 0 ? 1 : -1) : 1 });
      }
      const { u } = way, r = { x: p.x - o.x, y: p.y - o.y }, a = r.x * u.x + r.y * u.y, b = r.x * u.y - r.y * u.x;
      const to = (side: number, k = 1) => { const by = Math.max(-NEAR, Math.min(NEAR, side * Math.sqrt(Math.max(0, NEAR * NEAR - b * b)) - a)) * k; return { x: p.x + u.x * by, y: p.y + u.y * by }; };
      let q = to(way.side);
      // A wall, or a table: past the other side, or else as far as there's room.
      if (!free(q)) { if (free(to(-way.side))) { way.side = way.side === 1 ? -1 : 1; q = to(way.side); } else q = [0.7, 0.4].map((k) => to(way!.side, k)).find(free) ?? p; }
      p.x = q.x; p.y = q.y;
    }
    // Aside from one and onto the next: wherever round here there's most room, and there for as long as it's as good.
    const room = (q: Point) => Math.min(NEAR, ...all.map(([, o]) => Math.hypot(q.x - o.x, q.y - o.y)));
    if (room(p) < NEAR * 0.8) {
      const good = (q: Point) => room(q) - 0.15 * Math.hypot(q.x - at.x - this.off.x, q.y - at.y - this.off.y);
      let best = { ...p };
      for (let i = 0; i < 8; i++) { const q = { x: at.x + NEAR * Math.cos(i * Math.PI / 4), y: at.y + NEAR * Math.sin(i * Math.PI / 4) }; if (good(q) > good(best) && free(q)) best = q; }
      p.x = best.x; p.y = best.y;
    }
    for (const id of this.before.keys()) if (!seen.has(id)) { this.before.delete(id); this.ways.delete(id); }
    const k = 1 - Math.exp(-EASE * dt);
    this.off = { x: this.off.x + (p.x - at.x - this.off.x) * k, y: this.off.y + (p.y - at.y - this.off.y) * k };
    return { x: at.x + this.off.x, y: at.y + this.off.y };
  }
}
