// What everybody has caught at the Reactor Room's pool: which kinds, how many of each, and the biggest. Nothing about when,
// where or with whom. A permanent employee's is stored in their row; a session employee's goes when they do.
import { KINDS } from '../../bunker/src/fishing/catches';
import type { Kind } from '../../bunker/src/fishing/numbers';
import { record, whole } from './notes';

/** How many, and the biggest in millimetres. */
export type Caught = readonly [n: number, best: number];
export type Basket = Partial<Record<Kind, Caught>>;

/** Nothing damaged is taken for a basket, or for an empty one. */
export const basket = (v: unknown): v is Basket => record(v) && Object.keys(v).length > 0 && Object.entries(v).every(([kind, c]) =>
  KINDS.includes(kind as Kind) && Array.isArray(c) && c.length === 2 && c.every((n) => whole(n) && n > 0));

export class Creel {
  #all: Map<string, Basket>;
  constructor(saved: Iterable<readonly [string, Basket]> = []) { this.#all = new Map([...saved].map(([key, b]) => [key, { ...b }])); }

  of(key: string): Basket { return { ...this.#all.get(key) }; }

  /** One more. `first`: of that kind. */
  add(key: string, kind: Kind, mm: number) {
    const mine = this.#all.get(key) ?? {}, [n, best] = mine[kind] ?? [0, 0], now: Caught = [Math.min(n + 1, Number.MAX_SAFE_INTEGER), Math.max(best, mm)];
    this.#all.set(key, { ...mine, [kind]: now });
    return { n: now[0], best: now[1], first: !n };
  }

  forget(key: string) { this.#all.delete(key); }
  save(mine: (key: string) => boolean): [string, Basket][] { return [...this.#all].filter(([key]) => mine(key)).map(([key, b]) => [key, { ...b }]); }
}
