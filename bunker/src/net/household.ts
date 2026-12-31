import type { ClientMessage, FrameActor, FromServer, HomeView, Refusal, Spot, Thing, WingView } from '../../../world/protocol';

// This page's side of the Residential Wing and of everybody's own room (world/core/homes.ts has the other): whose doors are along the
// wing, what stands in the room he is in, and what is in his own inventory. The world decides all of it. What he has just moved is shown
// where he put it at once; if the world says no it is back where it was, and he is told why.
//
// One thing is asked at a time. Something moved again before its turn came is only asked about once, for where it ended up.

type Bare = ClientMessage extends infer M ? (M extends { type: `home.${string}` | `things${string}` | 'homes' } ? Omit<M, 'seq' | 'visit'> : never) : never;
type Told = Extract<FromServer, { type: 'home' | 'wing' | 'things' | 'homes' | 'placed' | 'welcome' }>;
export type Pieces = HomeView['pieces'];
type Wish = { m: Bare; ids: number[]; seq?: number; no?: (why: Refusal) => void };
const SOON = 700; // ms until something is said again that came too early

export class Household {
  /** The number on his own door. A visitor has none, and no inventory. */
  number?: number;
  /** The room he is in, if it's somebody's: whose, and what stands there, what he has just moved included. */
  view?: HomeView;
  /** It's his own. */
  mine = false;
  /** The doors along the stretch he is in. */
  wing?: WingView;
  /** What is in his inventory, once he has asked. */
  things?: { all: Thing[]; fish: number; name: 'on' | 'off' | 'none' };
  /** Whose name is on a door, and the highest number there is. */
  list?: { last: number; names: { n: number; name: string }[] };
  /** Who hears that any of that is different. */
  readonly hears = new Set<() => void>();

  #said?: HomeView;               // the room, as the world has it
  #wishes: Wish[] = [];
  #after = 0;                     // nothing is asked before then
  #looks = false; #looked = false; // the inventory is wanted, and asked for on this line
  constructor(private o: { /** Undefined: it can't be sent now. Otherwise its number. */ send(m: Bare): number | undefined; now(): number }) {}

  /** A lamp, by anybody who is there. */
  lamp(id: number, on: boolean) { this.#ask({ type: 'home.lamp', id, on }, [id]); }
  /** A piece there; and with `and`, the two change places. `no`: the world wouldn't. */
  put(spot: Spot, and?: Spot, no?: (why: Refusal) => void) { this.#ask({ type: 'home.put', ...bare(spot), ...(and && { and: bare(and) }) }, and ? [spot.id, and.id] : [spot.id], no); }
  away(id: number, no?: (why: Refusal) => void) { this.#ask({ type: 'home.away', id }, [id], no); }
  /** That fish in that tank, or none. */
  fill(id: number, fish: number | null, no?: (why: Refusal) => void) { this.#ask({ type: 'home.fill', id, fish }, [id], no); }
  /** A fish back in the water. */
  free(id: number, no?: (why: Refusal) => void) { this.#ask({ type: 'things.free', id }, [-id], no); }
  name(on: boolean, no?: (why: Refusal) => void) { this.#ask({ type: 'home.name', on }, [0], no); }
  /** He wants to see his inventory. */
  look() { if (this.number === undefined) return; this.#looks = true; this.#looked = false; this.tick(); }
  directory() { this.o.send({ type: 'homes' }); }
  /** Something of his is still on its way to the world. */
  get waiting() { return this.#wishes.length > 0; }

  #ask(m: Bare, ids: number[], no?: Wish['no']) {
    // Not asked yet, and about the same things: only how it is to be in the end counts.
    this.#wishes = this.#wishes.filter((w) => w.seq !== undefined || w.m.type !== m.type || !w.ids.every((id) => ids.includes(id)));
    this.#wishes.push({ m, ids, no }); this.#draw(); this.tick();
  }

  /** Now and then: whatever is waiting for its turn. */
  tick() {
    const [w] = this.#wishes;
    if (w && w.seq === undefined && this.o.now() >= this.#after) w.seq = this.o.send(w.m);
    if (this.#looks && !this.#looked) this.#looked = this.o.send({ type: 'things' }) !== undefined;
  }

  hear(m: Told) {
    if (m.type === 'welcome') { this.number = m.home; if (m.home === undefined) this.things = undefined; }
    else if (m.type === 'placed') { this.#wishes = this.#wishes.filter((w) => !inside(w.m)); this.#said = m.home; this.wing = m.wing; this.mine = !!m.mine; }
    else if (m.type === 'home') this.#said = m.home;
    else if (m.type === 'wing') this.wing = m.wing;
    else if (m.type === 'things') { this.number = m.home; this.things = { all: m.all, fish: m.fish, name: m.name }; }
    else this.list = { last: m.last, names: m.names };
    this.#draw();
  }
  /** The world has dealt with everything up to this one. */
  dealt(ack: number) {
    const [w] = this.#wishes;
    if (w?.seq === undefined || ack < w.seq) return;
    this.#wishes.shift(); this.#draw(); this.tick();
  }
  /** Whether that no was about this. */
  refused(seq: number, why: Refusal) {
    const [w] = this.#wishes;
    if (w?.seq !== seq) return false;
    if (why === 'too-fast') { w.seq = undefined; this.#after = this.o.now() + SOON; return true; }
    // Whatever he did with the same things since was on top of this.
    this.#wishes = this.#wishes.filter((q) => q !== w && !q.ids.some((id) => w.ids.includes(id)));
    this.#draw(); w.no?.(why); this.tick();
    return true;
  }
  /** The line went. What was asked may have been done or not: the world says how it is when it's back. */
  down() { this.#wishes = []; this.#looked = false; this.#draw(); }

  /** The room as he should see it: as the world has it, with what he has asked since. */
  #draw() {
    let pieces = this.#said?.pieces;
    if (pieces) for (const { m } of this.#wishes) {
      if (m.type === 'home.put') for (const s of [m, ...(m.and ? [m.and] : [])]) {
        const had: Pieces[number] | undefined = pieces.find((p) => p.id === s.id), what: string | undefined = had?.what ?? this.things?.all.find((t) => t.id === s.id)?.what;
        if (what) pieces = [...pieces.filter((p) => p !== had), { ...had, ...bare(s), what: what as Pieces[number]['what'] }];
      }
      else if (m.type === 'home.away') pieces = pieces.filter((p) => p.id !== m.id);
      else if (m.type === 'home.lamp') pieces = pieces.map((p) => { if (p.id !== m.id) return p; const { off, ...on } = p; return m.on ? on : { ...on, off: true }; });
    }
    this.view = this.#said && { ...this.#said, pieces: pieces! };
    for (const f of [...this.hears]) f();
  }
}
const bare = ({ id, x, y, turn }: Spot): Spot => ({ id, x, y, turn });
const inside = (m: Bare) => m.type.startsWith('home.') && m.type !== 'home.name';
/** Whether that needs to be said of the stay in this room. */
export const ofVisit = inside;
/** Whoever is in the room, for where a piece may stand. */
export const standing = (actors: Iterable<FrameActor>) => [...actors].filter((a) => a.kind === 'human').map(({ x, y }) => ({ x, y }));
