// Pretend sign-in, for tests on one machine: made-up employees anyone can be. No password,
// no wallet, nobody real. The real sign-in (wallets.ts) hands the gateway the same thing: who it is.
import { choices } from '../../bunker/src/employeeData';
import type { Look } from '../protocol';

/** `kept`: the look is the one kept with their wallet, so what the browser says about it doesn't count. `name`: what their employee is called, if
 * that is kept there too. It goes on their door if they say so (core/homes.ts). */
export type Identity = { key: string; permanent: boolean; look: Look; kept?: true; name?: string };
type Issued = { ticket: string; permanent: boolean; look: Look };
export interface Tickets {
  /** Undefined: no such employee. */
  issue(as?: string): Issued | undefined | Promise<Issued | undefined>;
  /** Once. */
  redeem(ticket: string): Identity | undefined;
  /** Whether the browser with this pass may still go on as them, with a secret from before. Left out: always. */
  still?(who: Identity, pass?: string): boolean;
  /** Whether that pass is somebody's now. Left out: nobody signs in here. */
  known?(pass: string): boolean;
}
/** Unguessable names, and what is kept of them. Handed in, so nothing here needs Node. */
export type Secrets = { make(): string; hash(secret: string): string };

/** A whole look: every trait the creator has, the ones not named at their first choice. */
const look = (traits: Record<string, number>): Look => Object.fromEntries(Object.keys(choices).map((k) => [k, traits[k] ?? 0]));
const MOCKS: Record<string, Omit<Identity, 'key'>> = {
  alice: { permanent: true, name: 'Alice', look: look({ skin: 1, hair: 2, colour: 3, fabric: 2, trim: 1, glasses: 3, outfit: 3, boots: 3 }) },
  bob: { permanent: true, name: 'Bob', look: look({ skin: 4, hair: 7, facial: 2, fabric: 1, trim: 0, glasses: 1, outfit: 1, build: 2 }) },
  carol: { permanent: false, look: look({ skin: 2, hair: 4, colour: 6, fabric: 4, trim: 4, glasses: 3, hat: 2 }) },
  dave: { permanent: false, look: look({ skin: 0, hair: 6, colour: 5, fabric: 5, trim: 3, glasses: 2, hat: 1, age: 2 }) },
};
const keyOf = (as: string) => 'mock-' + as;
/** The key of a made-up employee who is remembered. Undefined: there is no such one, or nothing of theirs is kept. */
export const remembered = (as: string) => (Object.prototype.hasOwnProperty.call(MOCKS, as) && MOCKS[as].permanent ? keyOf(as) : undefined);
const LASTS = 60_000;
// Unused tickets are kept for a minute, and nobody's take up another's room: each employee has their latest few (a
// request sent again doesn't spoil the one before), and the visitors, who can't be told apart, their latest many.
// Past that the oldest goes. Nobody is ever refused one for how many others asked.

const EACH = 4, VISITORS = 256;
export const VISITOR = 'visitor-';
/** Whoever has no look of their own. */
export const UNIFORM = look({ fabric: 6 });

export class MockTickets implements Tickets {
  #out = new Map<string, { who: Identity; until: number }>(); // the oldest first
  constructor(private secrets: Secrets, private now: () => number) {}

  issue(as?: string) {
    const now = this.now();
    for (const [hash, t] of this.#out) if (now >= t.until) this.#out.delete(hash);
    if (as !== undefined && !Object.prototype.hasOwnProperty.call(MOCKS, as)) return undefined;
    // Without a name: a visitor nobody has met, and nobody will meet again.
    const mock = as === undefined ? { permanent: false, look: UNIFORM } : MOCKS[as];
    const who: Identity = { ...mock, key: as === undefined ? VISITOR + this.secrets.make() : keyOf(as) }, ticket = this.secrets.make();
    const rivals = [...this.#out].filter(([, t]) => (as === undefined ? t.who.key.startsWith(VISITOR) : t.who.key === who.key));
    for (const [hash] of rivals.slice(0, Math.max(0, rivals.length + 1 - (as === undefined ? VISITORS : EACH)))) this.#out.delete(hash);
    this.#out.set(this.secrets.hash(ticket), { who, until: now + LASTS });
    return { ticket, permanent: who.permanent, look: { ...who.look } };
  }

  /** How many are out. */
  get waiting() { return this.#out.size; }

  redeem(ticket: string) {
    const hash = this.secrets.hash(ticket), t = this.#out.get(hash);
    this.#out.delete(hash);
    return t && this.now() < t.until ? t.who : undefined;
  }
}
