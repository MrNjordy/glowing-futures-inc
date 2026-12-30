import type { Rod } from '../../../world/protocol';
import type { Dir } from '../actorTypes';

// Where everyone else is: people, the staff, Doris and the cat. The world says so five times a
// second; they're shown a quarter of a second in the past, always between two places they
// really were, never guessed ahead. Time is the world's own (its ticks), so every page shows
// the same moment.
//
// Somebody who leaves by their own door is gone at once. The staff, Doris and the cat keep to
// the tick on screen for that too, so every page sees them come and go together.
//
// On a frame's own tick everyone is just as that frame has them, whatever has come since. Between
// two, someone who has moved is walking from the first instant after the one to the very tick of
// the other. Doris too: she's away from her desk from that instant, and back on the tick that says so.

const HZ = 30;              // ticks a second
export const DELAY = 0.25;  // s behind the newest frame
const APART = 0.5;          // s between two frames, or behind: too far to glide over
const WINDOW = 15;          // frames the clock is judged by
const JUMP = 8;             // tiles between two frames: more than a held-up line can bring at once (SAVED_UP in world/core/presence.ts)

/** What only some of them have: staff and Doris `busy`, Doris at her desk (`home`), the cat's picture, somebody sitting their `seat`, and fishing their `rod`. */
type More = { busy?: boolean; home?: boolean; left?: boolean; frame?: number; seat?: number; rod?: Rod };
type Seen = { id: string; kind?: string; x: number; y: number; facing?: Dir; moving?: boolean } & More;
type Sample = { tick: number; x: number; y: number; facing: Dir; moving: boolean; cast: boolean; gone?: true; /** How they came here, tiles a tick. */ vx: number; vy: number } & More;
export type Shown = { x: number; y: number; facing: Dir; moving: boolean; /** Tiles a second. */ speed: number } & More;

// The cat's 32 pictures for each way it faces: 8 to 19 are its walk, a step every so many
// tiles; 20 to 26 a nap and waking from it; from 27 a wash (src/catRoutine.ts).
const VIEW = 32, STEPS = 12, STRIDE = 1.1, walks = (pose: number) => pose >= 8 && pose < 20;
/** Its legs between two frames: by how far it has gone, so they never skip. */
function paws(a: Sample, b: Sample, k: number, far: number): More {
  const p = a.frame! % VIEW, q = b.frame! % VIEW, turn = (n: number) => 8 + (((Math.floor(n) % STEPS) + STEPS) % STEPS), with_ = (s: Sample, pose: number) => ({ left: s.left, frame: s.frame! - (s.frame! % VIEW) + pose });
  if (far > 0.01 && walks(q)) return with_(b, turn(q - 8 - (far * (1 - k) * STEPS) / STRIDE + 0.5));
  if (far > 0.01 && walks(p)) return with_(a, turn(p - 8 + (far * k * STEPS) / STRIDE));
  if (p >= 20 && q >= 20 && (p < 27) === (q < 27)) return with_(a, Math.round(p + (q - p) * k));
  return with_(a, p);
}

export class Timeline {
  private paths = new Map<string, Sample[]>();
  private early = new Set<string>(); // here when we came: shown at once
  private fresh = true;
  private leads: number[] = [];
  private clock?: number;     // s of the world's time, on screen
  private last = 0;
  private newest = 0;
  /** Frames drawn, and those that had to wait for news. */
  readonly count = { drawn: 0, held: 0 };

  /** The tick on screen. */
  get tick() { return (this.clock ?? 0) * HZ; }

  /** A frame, and when it came (ms). */
  frame(tick: number, now: number, people: Iterable<Seen>) {
    this.leads.push(tick / HZ - now / 1000);
    if (this.leads.length > WINDOW) this.leads.shift();
    this.newest = tick;
    const here = new Set<string>();
    for (const { id, kind, x, y, facing = 'S', moving = false, busy, home, left, frame, seat, rod } of people) {
      here.add(id);
      const path = this.paths.get(id) ?? [];
      if (!path.length) { this.paths.set(id, path); if (this.fresh) this.early.add(id); }
      const was = path[path.length - 1], since = was && !was.gone && tick - was.tick <= 6 ? tick - was.tick : 0;
      path.push({ tick, x, y, vx: since && (x - was.x) / since, vy: since && (y - was.y) / since, facing, moving, cast: kind !== undefined && kind !== 'human', busy, home, left, frame, seat, rod });
      if (path.length > 30) path.shift(); // (nobody is looking)
    }
    this.fresh = false;
    for (const [id, path] of this.paths) if (!here.has(id)) {
      const z = path[path.length - 1];
      if (!z.cast || (z.gone && path.length === 1)) { this.paths.delete(id); this.early.delete(id); continue; }
      if (z.gone) continue;
      // Out of the room between two frames: on through the doorway until then, as they were going.
      const on = z.moving ? Math.min(6, tick - z.tick) : 0;
      path.push({ ...z, tick, x: z.x + z.vx * on, y: z.y + z.vy * on, gone: true });
    }
  }

  /** The last place somebody was known to be. */
  end(id: string) { const p = this.paths.get(id); return p && { x: p[p.length - 1].x, y: p[p.length - 1].y }; }

  /** Another room: nobody from the last one. */
  clear() { this.paths.clear(); this.early.clear(); this.fresh = true; }
  /** The line was lost, or the page was hidden: from the newest on, without catching up. */
  snap() { this.clock = undefined; this.leads.length = 0; for (const [id, p] of this.paths) { p.splice(0, p.length - 1); this.early.add(id); } }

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
    const [a, b] = path, more = { busy: a.busy, home: a.home, left: a.left, frame: a.frame, seat: a.seat, rod: a.rod };
    if (a.gone || (a.cast && t < a.tick && !this.early.has(id))) return undefined;
    // (As fast as they came here, so that a step isn't broken off on that tick.)
    if (!b || t <= a.tick) return { x: a.x, y: a.y, facing: a.facing, moving: a.moving, speed: a.moving ? Math.hypot(a.vx, a.vy) * HZ : 0, ...more };
    const time = (b.tick - a.tick) / HZ, far = Math.hypot(b.x - a.x, b.y - a.y), speed = far / time;
    // (`a` until then: a long silence, or a jump.)
    if (time > APART || far > JUMP) return { x: a.x, y: a.y, facing: a.facing, moving: false, speed: 0, ...more };
    const k = (t - a.tick) / (b.tick - a.tick), going = far > 0.01;
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, facing: going ? b.facing : a.facing, moving: going || (a.moving && b.moving), speed, ...more, home: a.home && b.home, seat: going && b.seat !== a.seat ? undefined : a.seat, ...(a.frame !== undefined && b.frame !== undefined && paws(a, b, k, far)) };
  }
}
