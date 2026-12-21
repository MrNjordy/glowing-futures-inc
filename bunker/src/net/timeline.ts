import type { Dir } from '../actorTypes';

// Where the others are. The world says so five times a second; they're shown a quarter of a
// second in the past, always between two places they really were, never guessed ahead. Time
// is the world's own (its ticks), so every page shows the same moment.

const HZ = 30;              // ticks a second
export const DELAY = 0.25;  // s behind the newest frame
const APART = 0.5;          // s between two frames, or behind: too far to glide over
const WINDOW = 15;          // frames the clock is judged by
const JUMP = 2.5;           // tiles between two frames: more than a held-up line can bring at once

type Sample = { tick: number; x: number; y: number; facing: Dir; moving: boolean };
export type Shown = { x: number; y: number; facing: Dir; moving: boolean; /** Tiles a second. */ speed: number };

export class Timeline {
  private paths = new Map<string, Sample[]>();
  private leads: number[] = [];
  private clock?: number;     // s of the world's time, on screen
  private last = 0;
  private newest = 0;
  /** Frames drawn, and those that had to wait for news. */
  readonly count = { drawn: 0, held: 0 };

  /** The tick on screen. */
  get tick() { return (this.clock ?? 0) * HZ; }

  /** A frame, and when it came (ms). */
  frame(tick: number, now: number, people: Iterable<Omit<Sample, 'tick'> & { id: string }>) {
    this.leads.push(tick / HZ - now / 1000);
    if (this.leads.length > WINDOW) this.leads.shift();
    this.newest = tick;
    const here = new Set<string>();
    for (const { id, x, y, facing, moving } of people) {
      here.add(id);
      const path = this.paths.get(id) ?? [];
      if (!path.length) this.paths.set(id, path);
      path.push({ tick, x, y, facing, moving });
      if (path.length > 30) path.shift(); // (nobody is looking)
    }
    for (const id of this.paths.keys()) if (!here.has(id)) this.paths.delete(id);
  }

  /** The last place somebody was known to be. */
  end(id: string) { const p = this.paths.get(id); return p && { x: p[p.length - 1].x, y: p[p.length - 1].y }; }

  /** Another room: nobody from the last one. */
  clear() { this.paths.clear(); }
  /** The line was lost, or the page was hidden: from the newest on, without catching up. */
  snap() { this.clock = undefined; this.leads.length = 0; for (const p of this.paths.values()) p.splice(0, p.length - 1); }

  /** Time goes by (ms), a little faster or slower when it has drifted from the world's, never back. */
  advance(now: number) {
    const dt = Math.max(0, now - this.last) / 1000;
    this.last = now;
    if (!this.leads.length) return;
    const target = now / 1000 + Math.max(...this.leads) - DELAY;
    if (this.clock === undefined || target - this.clock > APART) { this.clock = target; return; }
    this.clock += dt * Math.max(0.9, Math.min(1.1, 1 + (target - this.clock) * 2));
    this.count.drawn++;
    if (this.tick > this.newest) this.count.held++;
  }

  where(id: string): Shown | undefined {
    const path = this.paths.get(id);
    if (!path?.length) return undefined;
    const t = this.tick;
    while (path.length > 1 && path[1].tick <= t) path.shift();
    const [a, b] = path;
    if (!b || t <= a.tick) return { x: a.x, y: a.y, facing: a.facing, moving: a.moving && !b, speed: 0 };
    const time = (b.tick - a.tick) / HZ, far = Math.hypot(b.x - a.x, b.y - a.y), speed = far / time;
    // (`a` until then: a long silence, or a jump.)
    if (time > APART || far > JUMP) return { x: a.x, y: a.y, facing: a.facing, moving: false, speed: 0 };
    const k = (t - a.tick) / (b.tick - a.tick), going = far > 0.01;
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, facing: going ? b.facing : a.facing, moving: going || (a.moving && b.moving), speed };
  }
}
