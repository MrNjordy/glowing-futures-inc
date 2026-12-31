// Everybody's own room, and everything they own: furniture and fish, later also baits, parts and materials. One record for each
// thing, whatever it is, and a thing is in one place only: in their inventory, standing in their room, or in a tank there.
// Which place is written on the thing itself, so it can't be in two, and asking twice for the same does nothing twice.
//
// Only a permanent employee has a room. It is stored in their row. As long as nobody has touched anything in it, only its number
// is: everybody starts with the same six pieces, standing where the list says (bunker/src/homes/pieces.ts).
import { KINDS } from '../../bunker/src/fishing/catches';
import { SIZE, type Kind } from '../../bunker/src/fishing/numbers';
import { beside, IDS, isPiece, MOST, piece, placeOf, placesOn, solidOf, trouble, type Box, type PieceId, type Point, type Standing, type Turn } from '../../bunker/src/homes/pieces';
import { DOORS, doorOf, numbersIn, parse } from '../../bunker/src/homes/plan';
import type { HomeView, Refusal, Spot, Thing, WingView } from '../protocol';
import type { Basket } from './creel';
import { exactly, record, whole } from './notes';

/** `mm`: a fish, that long. `x`, `y`, `turn`: it stands in the room. `in`: it's in that tank. None of those: it's in the inventory. */
export type Item = { readonly id: number; readonly what: PieceId | Kind; readonly mm?: number; x?: number; y?: number; turn?: Turn; in?: number; off?: true };
/** `next`: the number the next thing gets. No number is ever used again. */
export type Things = { next: number; all: Item[] };
/** What is stored. `n`: the number on the door. `name`: written on it too, only while they want that. No `things`: nothing touched yet. */
export type Home = { n: number; name?: string; things?: Things };

const TOO_MANY = 20_000; // things of one employee. Nobody comes near it: more than that is damage

/** A name as the website keeps it (website/_worker.js): one short line, and nothing in it that turns the text round. */
export const proper = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 30 && v === v.trim() && !/[\u0000-\u001f\u007f-\u009f\u2028\u2029\u202a-\u202e\u2066-\u2069]/.test(v);
const isKind = (v: unknown): v is Kind => KINDS.includes(v as Kind);
const isFish = (i: Item) => i.mm !== undefined;
const stands = (i: Item): i is Item & Standing => i.x !== undefined;

/** The six everybody starts with. */
const starters = (): Things => {
  const all = IDS.flatMap((what) => { const at = piece(what).first; return at ? [{ what, x: at[0], y: at[1], turn: at[2] }] : []; }).map((i, k) => ({ id: k + 1, ...i }));
  return { next: all.length + 1, all };
};

/** Nothing damaged is taken for somebody's room, or for an empty one. */
export function home(v: unknown): v is Home {
  if (!record(v) || !Object.keys(v).every((k) => k === 'n' || k === 'name' || k === 'things') || !whole(v.n) || v.n < 1) return false;
  if ('name' in v && !proper(v.name)) return false;
  if (!('things' in v)) return true;
  const { things } = v;
  if (!record(things) || !exactly(things, ['next', 'all']) || !whole(things.next) || !Array.isArray(things.all) || things.all.length > TOO_MANY) return false;
  const all = new Map<unknown, unknown>(things.all.map((i) => [record(i) && i.id, i])), full = new Set<unknown>();
  if (all.size !== things.all.length) return false;
  return things.all.every((i: unknown) => {
    if (!record(i) || !whole(i.id) || i.id < 1 || i.id >= (things.next as number)) return false;
    if (isKind(i.what)) {
      if (!exactly(i, 'in' in i ? ['id', 'what', 'mm', 'in'] : ['id', 'what', 'mm']) || !whole(i.mm) || i.mm < 1) return false;
      if (!('in' in i)) return true;
      const tank = all.get(i.in) as Item | undefined;
      if (!tank || !isPiece(tank.what) || !piece(tank.what).tank || !stands(tank) || full.has(i.in)) return false;
      full.add(i.in);
      return true;
    }
    if (!isPiece(i.what)) return false;
    const names = ['id', 'what', ...('x' in i ? ['x', 'y', 'turn'] : []), ...('off' in i ? ['off'] : [])];
    return exactly(i, names) && (!('off' in i) || (i.off === true && !!piece(i.what).lamp))
      && (!('x' in i) || ([i.x, i.y].every((n) => typeof n === 'number' && n >= 0 && Number.isSafeInteger(n * 2)) && [0, 1, 2, 3].includes(i.turn as number)));
  });
}

/** A room for somebody who was here before there were any, with what they had caught by then as things: the biggest of each kind as
 * long as it was, the others at the usual length, because only the biggest was ever written down. */
export function movedIn(n: number, fish: Basket = {}): Home {
  const caught = Object.entries(fish) as [Kind, readonly [number, number]][];
  if (!caught.length) return { n };
  const things = starters();
  if (caught.reduce((sum, [, [many]]) => sum + many, 0) > TOO_MANY - things.all.length) throw new Error('More fish than anybody can have caught');
  for (const [what, [many, best]] of caught) for (let i = 0; i < many; i++) things.all.push({ id: things.next++, what, mm: i ? Math.min(best, Math.round(SIZE[what].usual * 10)) : best });
  return { n, things };
}

export class Homes {
  #all = new Map<string, Home>();
  #doors = new Map<number, string>(); // whose number it is
  constructor(saved: Iterable<readonly [string, Home]> = []) {
    for (const [key, h] of saved) { this.#all.set(key, structured(h)); this.#doors.set(h.n, key); }
  }
  get keys() { return [...this.#all.keys()]; }

  /** Somebody signed in: their room, a new one with the lowest free number if they have none. True: it is new. */
  open(key: string) {
    if (this.#all.has(key)) return false;
    let n = 1;
    while (this.#doors.has(n)) n++;
    this.#all.set(key, { n }); this.#doors.set(n, key);
    return true;
  }
  number(key: string) { return this.#all.get(key)?.n; }
  /** Whether there is such a room, or such a stretch of the wing. */
  has(id: string) { const at = parse(id); return !!at && (at.is === 'home' ? this.#doors.has(at.n) : at.n <= Math.max(1, doorOf(this.last).stretch)); }
  /** The highest number there is. */
  get last() { return Math.max(0, ...this.#doors.keys()); }

  // ---------- what can be seen ----------

  /** A room, for everybody in it. */
  view(n: number): HomeView | undefined {
    const h = this.#all.get(this.#doors.get(n) ?? '');
    if (!h) return undefined;
    const { all } = this.#things(h);
    return { n, ...(h.name !== undefined && { name: h.name }), pieces: all.filter(stands).map(({ id, what, x, y, turn, off }) => {
      const fish = all.find((i) => i.in === id);
      return { id, what, x, y, turn, ...(off && { off }), ...(fish && { fish: { kind: fish.what as Kind, cm: fish.mm! / 10 } }) };
    }) };
  }
  /** A stretch of the wing: the doors that are somebody's, and whether it goes on after it. `inside`: whether somebody is to be seen to be in. */
  wing(k: number, inside: (n: number) => boolean): WingView {
    return { k, more: this.last > k * DOORS.each, doors: numbersIn(k).flatMap((n) => { const h = this.#all.get(this.#doors.get(n) ?? ''); return h ? [{ n, ...(h.name !== undefined && { name: h.name }), ...(inside(n) && { in: true as const }) }] : []; }) };
  }
  /** For the directory: every name that is on a door, by the alphabet. */
  names(most: number) {
    return [...this.#all.values()].flatMap(({ n, name }) => (name === undefined ? [] : [{ n, name }])).sort((a, b) => a.name.localeCompare(b.name, 'en') || a.n - b.n).slice(0, most);
  }
  /** What is in their inventory, for them alone. */
  loose(key: string): Thing[] {
    const h = this.#all.get(key);
    return h ? this.#things(h).all.filter((i) => !stands(i) && i.in === undefined).map(({ id, what, mm }) => ({ id, what, ...(mm !== undefined && { cm: mm / 10 }) })) : [];
  }
  /** Fish they have, the ones in tanks too. */
  fish(key: string) { const h = this.#all.get(key); return h?.things ? h.things.all.filter(isFish).length : 0; }
  named(key: string) { return this.#all.get(key)?.name !== undefined; }

  /** What nobody can walk through in a room, and whether somebody there is beside that seat. Undefined: a room like any other. */
  ground(id: string): { solids: readonly Box[]; sits(seat: number, p: Point): boolean } | undefined {
    const at = parse(id);
    if (!at) return undefined;
    const h = at.is === 'home' ? this.#all.get(this.#doors.get(at.n) ?? '') : undefined, all = h ? this.#things(h).all.filter(stands) : [];
    return { solids: all.flatMap((s) => { const b = solidOf(s); return b ? [b] : []; }), sits: (seat, p) => { const { id: which, place } = placeOf(seat), s = all.find((i) => i.id === which); return !!s && place < placesOn(s.what).length && beside(s, p); } };
  }

  // ---------- what can be done ----------

  /** One more fish. False: they have as many as they can have, and it goes back in the water. */
  caught(key: string, what: Kind, mm: number) {
    const h = this.#all.get(key);
    if (!h || this.fish(key) >= MOST.fish) return false;
    const t = this.#touch(h);
    t.all.push({ id: t.next++, what, mm });
    return true;
  }
  /** A piece there, from the inventory or from where it stands; or two that stand, in one move, as they change places: both, or neither.
   * `people`: where everybody in the room stands. */
  put(key: string, to: readonly Spot[], people: readonly Point[]): Refusal | undefined {
    const h = this.#all.get(key);
    if (!h || new Set(to.map((s) => s.id)).size !== to.length) return 'invalid';
    const moves: (Standing & { id: number; was: Item })[] = [];
    for (const { id, x, y, turn } of to) {
      const was = this.#find(h, id);
      if (!was || !isPiece(was.what) || (to.length > 1 && !stands(was))) return 'invalid';
      moves.push({ id, x, y, turn, what: was.what, was });
    }
    if (moves.every(({ was, x, y, turn }) => was.x === x && was.y === y && was.turn === turn)) return undefined;
    const others = this.#things(h).all.filter(stands).filter((i) => !moves.some((m) => m.id === i.id));
    if (others.length + moves.length > MOST.placed) return 'full';
    for (const m of moves) {
      const why = trouble(m, [...others, ...moves.filter((o) => o !== m)], people);
      if (why) return why === 'somebody' ? 'busy' : why === 'shut' ? 'closed' : 'out-of-bounds';
    }
    for (const { id, x, y, turn, was } of moves) {
      const it = this.#own(h, id), fresh = !stands(was);
      Object.assign(it, { x, y, turn });
      if (fresh && piece(was.what as PieceId).lamp && !it.off && others.filter((i) => piece(i.what).lamp && !i.off).length >= MOST.lit) it.off = true;
    }
    return undefined;
  }
  /** Back into the inventory. A tank's fish goes there too. */
  away(key: string, id: number): Refusal | undefined {
    const h = this.#all.get(key), item = h && this.#find(h, id);
    if (!h || !item || !isPiece(item.what)) return 'invalid';
    if (!stands(item)) return undefined;
    const it = this.#own(h, id);
    delete it.x; delete it.y; delete it.turn;
    for (const i of h.things!.all) if (i.in === id) delete i.in;
    return undefined;
  }
  /** That fish into that tank, or none. The one that was in it goes back to the inventory. */
  fill(key: string, id: number, fish: number | null): Refusal | undefined {
    const h = this.#all.get(key), tank = h && this.#find(h, id), rules = tank && isPiece(tank.what) ? piece(tank.what).tank : undefined;
    if (!h || !tank || !rules || !stands(tank)) return 'invalid';
    const it = fish === null ? undefined : this.#find(h, fish);
    if (fish !== null && (!it || !isFish(it) || rules.not.includes(it.what as Kind))) return 'invalid';
    if (it && it.in !== undefined && it.in !== id) return 'invalid'; // (it's in another one)
    if (it ? it.in === id : !this.#things(h).all.some((i) => i.in === id)) return undefined;
    this.#touch(h);
    for (const i of h.things!.all) { if (i.in === id) delete i.in; if (i.id === fish) i.in = id; }
    return undefined;
  }
  /** A lamp on or off, by anybody who is there. `n`: the room's number. */
  light(n: number, id: number, on: boolean): Refusal | undefined {
    const h = this.#all.get(this.#doors.get(n) ?? ''), lamp = h && this.#find(h, id);
    if (!h || !lamp || !isPiece(lamp.what) || !piece(lamp.what).lamp || !stands(lamp)) return 'elsewhere';
    if (on === !lamp.off) return undefined;
    if (on && this.#things(h).all.filter((i) => stands(i) && isPiece(i.what) && piece(i.what).lamp && !i.off).length >= MOST.lit) return 'full';
    const it = this.#own(h, id);
    if (on) delete it.off; else it.off = true;
    return undefined;
  }
  /** A fish back in the water, for good. Only from the inventory. */
  free(key: string, id: number): Refusal | undefined {
    const h = this.#all.get(key), item = h && this.#find(h, id);
    if (!h) return 'invalid';
    if (!item) return id < this.#things(h).next ? undefined : 'invalid'; // (it has gone already)
    if (!isFish(item) || item.in !== undefined) return 'invalid';
    const t = this.#touch(h);
    t.all = t.all.filter((i) => i.id !== id);
    return undefined;
  }
  /** Their name on their door, or off it. True: that changed something. */
  name(key: string, name: string | undefined) {
    const h = this.#all.get(key);
    if (!h || h.name === name || (name !== undefined && !proper(name))) return false;
    if (name === undefined) delete h.name; else h.name = name;
    return true;
  }

  forget(key: string) { const h = this.#all.get(key); if (h) { this.#all.delete(key); this.#doors.delete(h.n); } }
  save(mine: (key: string) => boolean): [string, Home][] { return [...this.#all].filter(([key]) => mine(key)).map(([key, h]) => [key, structured(h)]); }

  // ----------

  #things(h: Home): Things { return h.things ?? FIRST; }
  #find(h: Home, id: number): Item | undefined { return this.#things(h).all.find((i) => i.id === id); }
  /** From here on it's no longer as everybody starts. */
  #touch(h: Home) { return h.things ??= starters(); }
  #own(h: Home, id: number) { return this.#touch(h).all.find((i) => i.id === id)!; }
}
const FIRST = starters();
const structured = <T>(value: T): T => JSON.parse(JSON.stringify(value));
