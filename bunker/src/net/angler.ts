import type { ClientMessage, FromServer, Rod } from '../../../world/protocol';
import type { Cast, Kind } from '../fishing/catches';

// This page's side of fishing in the shared bunker (world/core/angling.ts has the other): the rod he has in his hands,
// what he asks the world about a cast, and what he has caught. One thing is asked at a time, and what has no answer when
// the line goes is asked again when it's back: the world answers the same cast the same way, and counts a catch once.

type Bare = ClientMessage extends infer M ? (M extends { type: `fish.${string}` } ? Omit<M, 'seq' | 'visit'> : never) : never;
type Told = Extract<FromServer, { type: `fish.${string}` }>;
/** How many, and the biggest in millimetres. */
export type Caught = readonly [n: number, best: number];
export type Hears = {
  /** What the cast he asked for is like, what is on the line, and that it's his. */
  line(c: Cast): void; on(kind: Kind, cm: number): void; card(): void;
  /** Nothing comes of this cast. `rod`: he can't have a rod here at all. */
  over(rod: boolean): void;
  /** Somebody else's float has company: the occupant passes. */
  swim(): void;
};
const SOON = 500; // ms until something is said again that came too early

export class Angler {
  /** What he has caught, once the world has said. `kept`: it is still there the next time he comes. */
  book: Partial<Record<Kind, Caught>> = {};
  kept?: boolean;
  /** The last one landed went back in the water: he has as many as he can have. */
  full = false;
  /** The last one landed, by its number in his inventory, if it is there. */
  last?: number;
  hears?: Hears;
  /** What he has caught is different. */
  changed?: () => void;
  #rod = false; #said?: number;            // he has one, and what it was said under
  #cast = 0;
  #asks: { m: Bare; seq?: number; after: number }[] = [];
  #told = -Infinity;                       // when it last heard that he has none
  #looks = false; #looked = false;         // the book is wanted, and asked for
  constructor(private o: { /** Undefined: it can't be sent now. Otherwise its number. */ send(m: Bare): number | undefined; now(): number; /** The world's calendar, ms. */ utc(): number }) {}

  get utc() { return this.o.utc(); }

  /** He takes up a rod, or puts it down. */
  take(on: boolean) {
    if (on === this.#rod) return;
    if (!on && this.#said !== undefined) this.o.send({ type: 'fish.rod', on: false });
    this.#rod = on; this.#said = undefined; this.#asks = [];
  }
  cast() { this.#ask({ type: 'fish.cast', cast: ++this.#cast }); }
  struck() { this.#ask({ type: 'fish.strike', cast: this.#cast }); }
  landed() { this.#ask({ type: 'fish.land', cast: this.#cast }); }
  /** (These two have no answer: said, or not.) */
  lost() { this.o.send({ type: 'fish.miss', cast: this.#cast }); }
  swims() { this.o.send({ type: 'fish.swim', cast: this.#cast }); }
  /** He wants to see what he has caught. */
  look() { this.#looks = true; }

  #ask(m: Bare) { this.#asks.push({ m, after: 0 }); this.#next(); }
  #next() {
    const [a] = this.#asks;
    if (a && a.seq === undefined && this.#said !== undefined && this.o.now() >= a.after) a.seq = this.o.send(a.m);
  }

  /** Once a frame, when the world has been told where he stands or sits: before that it would give nobody a rod. `shown`: his, as the room sees it. */
  tick(shown?: Rod) {
    // (A page that starts again has no rod, whatever the one before it had.)
    if (shown && !this.#rod && this.o.now() > this.#told + 1000) { this.#told = this.o.now(); this.o.send({ type: 'fish.rod', on: false }); }
    if (this.#looks && !this.#looked) this.#looked = this.o.send({ type: 'fish.book' }) !== undefined;
    if (this.#rod && this.#said === undefined) this.#said = this.o.send({ type: 'fish.rod', on: true });
    this.#next();
  }

  hear(m: Told) {
    if (m.type === 'fish.book') { this.book = m.all; this.kept = m.kept; this.changed?.(); return; }
    if (m.type === 'fish.card') { this.book = { ...this.book, [m.kind]: [m.n, m.best] }; this.full = m.put === 'back'; this.last = m.id; this.changed?.(); }
    const [a] = this.#asks, about = { 'fish.line': 'fish.cast', 'fish.on': 'fish.strike', 'fish.card': 'fish.land' }[m.type];
    if (!a || a.m.type !== about || !('cast' in a.m) || a.m.cast !== m.cast) return; // (said twice, or he has gone on)
    this.#asks.shift(); this.#next();
    if (m.cast !== this.#cast) return;
    if (m.type === 'fish.line') { const { wait, bite, reel, shadow, pulls, occupant } = m; this.hears?.line({ wait, bite, reel, shadow, pulls, occupant }); }
    else if (m.type === 'fish.on') this.hears?.on(m.kind, m.cm); else this.hears?.card();
  }
  /** Whether that no was about this. */
  refused(seq: number, why: string) {
    if (seq === this.#said) { this.#rod = false; this.#said = undefined; this.#asks = []; this.hears?.over(true); return true; }
    const [a] = this.#asks;
    if (a?.seq !== seq) return false;
    if (why === 'too-fast') { a.seq = undefined; a.after = this.o.now() + SOON; return true; }
    // The world has him without a rod after all, or at another cast: he takes it up anew.
    this.o.send({ type: 'fish.rod', on: false }); this.#said = undefined; this.#asks = []; this.hears?.over(false);
    return true;
  }

  /** The line went. Everything stands still; what was asked is asked again. */
  down() { for (const a of this.#asks) a.seq = undefined; if (!this.kept) this.#looked = false; }
  /** Back. `same`: where he was, and as he was. Otherwise the world has him without a rod, and may not know him any more. */
  back(same: boolean) {
    if (same) return;
    this.#looked = false; this.#asks = []; this.#said = undefined;
    if (this.#rod) this.hears?.over(false);
  }
  passing() { this.hears?.swim(); }
}
