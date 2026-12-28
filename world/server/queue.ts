// The line for a place in the bunker, once it is full: who waits, in what order, and which of them a
// free place is held for. It decides, and says nothing itself: the gateway does (`#attend`).
import type { Identity } from './tickets';

export const OFFER = 60_000;       // ms a place is held for somebody who hasn't said yes
export const LOADING = 45_000;     // ms more once they have, while their page starts again
export const KEPT = 120_000;       // ms somebody whose line is lost keeps their spot

export type Waiting<L> = {
  /** Their seat's name in the gateway: one spot for each employee, whichever tab. */
  readonly id: string;
  who: Identity;
  /** The secret that gives this spot back, hashed. */
  secret: string;
  line?: L;
  /** Where they came from as they joined it (gateway.ts, `From`). */
  from?: readonly string[];
  lostAt?: number;
  /** A place is held for them until then. */
  until?: number;
  /** They said yes: their page is on its way. */
  taking?: boolean;
  /** Not just now, they say. They keep their spot, and offers go to the next. */
  hold?: boolean;
  /** The number they were last told, or `offer`. */
  told?: number | 'offer';
};

export class Queue<L> {
  #all: Waiting<L>[] = [];
  get size() { return this.#all.length; }
  get all(): readonly Waiting<L>[] { return this.#all; }
  /** Those a place is held for. */
  get held() { return this.#all.filter((w) => w.until !== undefined).map((w) => w.id); }
  /** Whether anybody could be given a place now: then nobody else is. */
  get eager() { return this.#all.some(ready); }
  of(id: string) { return this.#all.find((w) => w.id === id); }
  by(secret: string) { return this.#all.find((w) => w.secret === secret); }
  add(w: Waiting<L>) { this.#all.push(w); return w; }
  remove(w: Waiting<L>) { this.#all = this.#all.filter((x) => x !== w); }

  /** Whose time is up: `missed` had a place held for them. */
  expire(now: number) {
    const missed = this.#all.filter((w) => w.until !== undefined && now >= w.until);
    const gone = this.#all.filter((w) => w.until === undefined && w.lostAt !== undefined && now - w.lostAt >= KEPT);
    for (const w of [...missed, ...gone]) this.remove(w);
    return missed;
  }
  /** `free` places, to the first who can have one. `owns`: they have a place already, in another tab, and need no other. */
  offer(free: number, now: number, owns: (id: string) => boolean) {
    for (const w of this.#all) if (ready(w) && (owns(w.id) || free-- > 0)) w.until = now + OFFER;
  }
  /** Each one's number: how many before them are waiting still, and one. */
  *numbers(): Generator<[Waiting<L>, number]> { let n = 0; for (const w of this.#all) if (w.until === undefined) yield [w, ++n]; }
  /** This server stood still: nobody's time ran. */
  later(ms: number) { for (const w of this.#all) { if (w.until !== undefined) w.until += ms; if (w.lostAt !== undefined) w.lostAt += ms; } }
}
const ready = (w: Waiting<unknown>) => !!w.line && !w.hold && w.until === undefined;
