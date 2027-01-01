// Everybody's own room, and everything they own: furniture and fish, later also baits and parts, what they have found, and the CAPS in their bunker
// account. One record for each thing, whatever it is, and a thing is in one place only: in their inventory, standing in their room, or in a
// tank there. Which place is written on the thing itself, so it can't be in two, and asking twice for the same does nothing twice.
//
// Materials are all alike, so they are only counted (`Craft`), in the same record as the pieces they become. What lies around the bunker for
// somebody isn't stored at all: it follows from the day and the number on their door (bunker/src/crafting/places.ts), and only which of it
// they have picked up is. It has its number for that day, so picking it up twice does nothing twice.
//
// The account is in the same record, so a fish and what was paid for it can never both be there, or neither. Nothing is paid in from outside
// or out of it, and it has nothing to do with a wallet: it goes up as a fish or a piece goes, and down as a piece comes.
//
// Only a permanent employee has a room. It is stored in their row. As long as nobody has touched anything in it, only its number
// is: everybody starts with the same six pieces, standing where the list says (bunker/src/homes/pieces.ts).
import { KINDS } from '../../bunker/src/fishing/catches';
import { SIZE, type Kind } from '../../bunker/src/fishing/numbers';
import { BED, enough, FOUND, isCrafted, knows, MATERIALS, RECIPES, type Crafted, type Material, type Stock } from '../../bunker/src/crafting/numbers';
import { findsOf, RECIPE, type Find } from '../../bunker/src/crafting/places';
import { beside, IDS, isLit, isPiece, MOST, piece, placeOf, placesOn, roomFor, solidOf, trouble, type PieceId, type Point, type Standing, type Turn } from '../../bunker/src/homes/pieces';
import { DOORS, doorOf, FLOOR, numbersIn, parse, type Residence } from '../../bunker/src/homes/plan';
import { COSTS, pays, type Goods } from '../../bunker/src/store/prices';
import type { Fry, HomeView, Refusal, Salvage, Spot, Thing, WingView } from '../protocol';
import type { Basket } from './creel';
import type { Ground } from './furniture';
import { exactly, record, whole } from './notes';

/** `mm`: a fish, that long. `x`, `y`, `turn`: it stands in the room. `in`: it's in that tank. None of those: it's in the inventory.
 * `look`: what it shows, if its owner has said so. `open`: somebody has opened it. What is put away is shut. `plate`: made
 * without a mistake: it has the maker's plate, for good. */
export type Item = { readonly id: number; readonly what: PieceId | Kind; readonly mm?: number; x?: number; y?: number; turn?: Turn; in?: number; off?: true; open?: true; look?: string; plate?: true };
/** `next`: the number the next thing gets. No number is ever used again. */
export type Things = { next: number; all: Item[] };
/** What is stored. `n`: the number on the door. `name`: written on it too, only while they want that. No `things`: nothing touched yet.
 * `as`: a larger room than everybody starts with. `caps`: what is in their bunker account. Left out: nothing. */
export type Home = { n: number; name?: string; things?: Things; as?: Exclude<Residence, 'single'>; caps?: number; craft?: Craft };
/** What they have found and planted. Each only once there is any. `have`: materials, how many of each. `found`: how many of the recipes that are found, which
 * come in one order. `days`: on how many days they have picked something up; `day`: the last of those, and `got`: the numbers of what they picked up on it.
 * `bed`: the day they planted the mushrooms that are in theirs now. */
export type Craft = { have?: Stock; found?: number; days?: number; day?: number; got?: number[]; bed?: number };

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

const some = (v: unknown): v is number => whole(v) && v > 0;
function crafting(v: unknown): v is Craft {
  if (!record(v) || !Object.keys(v).length || !Object.keys(v).every((k) => ['have', 'found', 'days', 'day', 'got', 'bed'].includes(k))) return false;
  const { have, found, days, day, got, bed } = v;
  if ('have' in v && (!record(have) || !Object.keys(have).length || !Object.entries(have).every(([m, n]) => MATERIALS.includes(m as Material) && some(n)))) return false;
  if ('found' in v && (!some(found) || found > FOUND.length)) return false;
  if ('bed' in v && !whole(bed)) return false;
  // Nothing was found on no day.
  if (!('days' in v)) return !('day' in v) && !('got' in v) && !('have' in v) && !('found' in v);
  return some(days) && whole(day) && Array.isArray(got) && got.length > 0 && got.every((n, i) => whole(n) && n <= RECIPE && (!i || n > got[i - 1]));
}
/** Whether there is anything in it that schema 5 didn't have: something found, made, opened or planted. */
export const crafted = ({ craft, things }: Home) => !!craft || !!things?.all.some((i) => isCrafted(i.what) || i.open);

/** Nothing damaged is taken for somebody's room, or for an empty one. */
export function home(v: unknown): v is Home {
  if (!record(v) || !Object.keys(v).every((k) => ['n', 'name', 'things', 'as', 'caps', 'craft'].includes(k)) || !whole(v.n) || v.n < 1) return false;
  if ('craft' in v && !crafting(v.craft)) return false;
  if ('name' in v && !proper(v.name)) return false;
  if (('as' in v && v.as !== 'standard') || ('caps' in v && (!whole(v.caps) || v.caps < 1))) return false;
  if (!('things' in v)) return true;
  const { things } = v;
  if (!record(things) || !exactly(things, ['next', 'all']) || !whole(things.next) || !Array.isArray(things.all) || things.all.length > TOO_MANY) return false;
  const all = new Map<unknown, unknown>(things.all.map((i) => [record(i) && i.id, i])), inside = new Map<unknown, number>();
  if (all.size !== things.all.length) return false;
  return things.all.every((i: unknown) => {
    if (!record(i) || !whole(i.id) || i.id < 1 || i.id >= (things.next as number)) return false;
    if (isKind(i.what)) {
      if (!exactly(i, 'in' in i ? ['id', 'what', 'mm', 'in'] : ['id', 'what', 'mm']) || !whole(i.mm) || i.mm < 1) return false;
      if (!('in' in i)) return true;
      const tank = all.get(i.in) as Item | undefined, n = (inside.get(i.in) ?? 0) + 1;
      if (!tank || !isPiece(tank.what) || !stands(tank) || n > roomFor(tank.what)) return false;
      inside.set(i.in, n);
      return true;
    }
    if (!isPiece(i.what)) return false;
    const names = ['id', 'what', ...('x' in i ? ['x', 'y', 'turn'] : []), ...('off' in i ? ['off'] : []), ...('open' in i ? ['open'] : []), ...('look' in i ? ['look'] : []), ...('plate' in i ? ['plate'] : [])];
    return exactly(i, names) && (!('off' in i) || (i.off === true && !!piece(i.what).lamp)) && (!('open' in i) || (i.open === true && !!piece(i.what).opens && 'x' in i)) && (!('look' in i) || !!piece(i.what).looks?.includes(i.look as string)) && (!('plate' in i) || (i.plate === true && isCrafted(i.what)))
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
    return { n, ...(h.name !== undefined && { name: h.name }), ...(h.as && { as: h.as }), pieces: all.filter(stands).map(({ id, what, x, y, turn, off, open, look, plate }) => {
      const fish = all.filter((i) => i.in === id).map((i) => ({ kind: i.what as Kind, cm: i.mm! / 10 }));
      return { id, what, x, y, turn, ...(off && { off }), ...(open && { open }), ...(look !== undefined && { look }), ...(plate && { plate }), ...(fish.length && { fish }) };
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
    return h ? this.#things(h).all.filter((i) => !stands(i) && i.in === undefined).map(({ id, what, mm, look, plate }) => ({ id, what, ...(mm !== undefined && { cm: mm / 10 }), ...(look !== undefined && { look }), ...(plate && { plate }) })) : [];
  }
  /** The fish in their tanks, for them alone: which is which, and where. */
  swimming(key: string): Fry[] { const h = this.#all.get(key); return h ? this.#things(h).all.flatMap((i) => (i.in === undefined ? [] : [{ id: i.id, in: i.in, what: i.what as Kind, cm: i.mm! / 10 }])) : []; }
  /** Fish they have, the ones in tanks too. */
  fish(key: string) { const h = this.#all.get(key); return h?.things ? h.things.all.filter(isFish).length : 0; }
  named(key: string) { return this.#all.get(key)?.name !== undefined; }
  /** What is in their bunker account, and what they live in. */
  caps(key: string) { return this.#all.get(key)?.caps ?? 0; }
  as(key: string): Residence { return this.#all.get(key)?.as ?? 'single'; }

  /** What nobody can walk through in a room, how large it is, and whether somebody there is beside that seat. Undefined: a room like any other. */
  ground(id: string): (Ground & { sits(seat: number, p: Point): boolean }) | undefined {
    const at = parse(id);
    if (!at) return undefined;
    const h = at.is === 'home' ? this.#all.get(this.#doors.get(at.n) ?? '') : undefined, all = h ? this.#things(h).all.filter(stands) : [];
    return { solids: all.flatMap((s) => { const b = solidOf(s); return b ? [b] : []; }), ...(at.is === 'home' && { size: FLOOR[h?.as ?? 'single'] }), sits: (seat, p) => { const { id: which, place } = placeOf(seat), s = all.find((i) => i.id === which); return !!s && place < placesOn(s.what).length && beside(s, p); } };
  }

  // ---------- what can be done ----------

  /** One more fish: its number. Undefined: they have as many as they can have, and it goes back in the water. */
  caught(key: string, what: Kind, mm: number): number | undefined {
    const h = this.#all.get(key);
    if (!h || this.fish(key) >= MOST.fish) return undefined;
    const t = this.#touch(h), id = t.next++;
    t.all.push({ id, what, mm });
    return id;
  }
  /** Those things to the counter, all of them or none, for what they were told: fish, and pieces that came from the store. Only from the inventory, where
   * each is once: nobody can sit on it there. `repeated`: they are all gone already, sold or let go, and nothing is paid. */
  sell(key: string, ids: readonly number[], caps: number): Refusal | undefined {
    const h = this.#all.get(key), all = h ? this.#things(h) : undefined, one = new Set(ids);
    if (!h || !all || !ids.length || one.size !== ids.length) return 'invalid';
    const goods = all.all.filter((i) => one.has(i.id));
    if (!goods.length && ids.every((id) => id < all.next)) return 'repeated';
    if (goods.length !== ids.length || !goods.every((i) => !stands(i) && i.in === undefined && pays(i.what) !== undefined)) return 'invalid';
    if (goods.reduce((sum, i) => sum + pays(i.what)!, 0) !== caps) return 'changed';
    const t = this.#touch(h);
    t.all = t.all.filter((i) => !one.has(i.id));
    h.caps = (h.caps ?? 0) + caps;
    return undefined;
  }
  /** One of those from the store, into the inventory; or the larger room, with everything where it was. Only if they can pay for all of it. */
  buy(key: string, what: Goods): Refusal | undefined {
    const h = this.#all.get(key);
    if (!h) return 'invalid';
    if (what === h.as) return 'repeated';
    if (what !== 'standard' && this.#things(h).all.length >= MOST.things) return 'full';
    const left = (h.caps ?? 0) - COSTS[what];
    if (left < 0) return 'short';
    if (what === 'standard') h.as = what; else { const t = this.#touch(h); t.all.push({ id: t.next++, what }); }
    if (left) h.caps = left; else delete h.caps;
    return undefined;
  }
  /** What a frame or a window shows. */
  look(key: string, id: number, look: string): Refusal | undefined {
    const h = this.#all.get(key), it = h && this.#find(h, id), looks = it && isPiece(it.what) ? piece(it.what).looks : undefined;
    if (!h || !it || !looks?.includes(look)) return 'invalid';
    if ((it.look ?? looks[0]) !== look) this.#own(h, id).look = look;
    return undefined;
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
      const why = trouble(m, [...others, ...moves.filter((o) => o !== m)], people, FLOOR[h.as ?? 'single']);
      if (why) return why === 'somebody' ? 'busy' : why === 'shut' ? 'closed' : 'out-of-bounds';
    }
    for (const { id, x, y, turn, was } of moves) {
      const it = this.#own(h, id), fresh = !stands(was);
      Object.assign(it, { x, y, turn });
      if (fresh && piece(was.what as PieceId).lamp && !it.off && others.filter(isLit).length >= MOST.lit) it.off = true;
    }
    return undefined;
  }
  /** Back into the inventory, shut. A tank's fish go there too. */
  away(key: string, id: number): Refusal | undefined {
    const h = this.#all.get(key), item = h && this.#find(h, id);
    if (!h || !item || !isPiece(item.what)) return 'invalid';
    if (!stands(item)) return undefined;
    const it = this.#own(h, id);
    delete it.x; delete it.y; delete it.turn; delete it.open;
    for (const i of h.things!.all) if (i.in === id) delete i.in;
    return undefined;
  }
  /** That fish into that tank; or `null`, and `out` comes out of it, or all of them if it doesn't say. Both in one move: the one for the other. Where there is
   * room for only one, the one that was in it always makes way. Whatever comes out goes back to the inventory. */
  fill(key: string, id: number, fish: number | null, out?: number): Refusal | undefined {
    const h = this.#all.get(key), tank = h && this.#find(h, id), rules = tank && isPiece(tank.what) ? piece(tank.what).tank : undefined;
    if (!h || !tank || !isPiece(tank.what) || !rules || !stands(tank)) return 'invalid';
    const it = fish === null ? undefined : this.#find(h, fish), inside = this.#things(h).all.filter((i) => i.in === id);
    if (fish !== null && (!it || !isFish(it) || fish === out || rules.not.includes(it.what as Kind))) return 'invalid';
    if (it && it.in !== undefined && it.in !== id) return 'invalid'; // (it's in another one)
    const room = roomFor(tank.what), go = it?.in === id && out === undefined ? [] : inside.filter((i) => i !== it && (out === undefined ? !it || room === 1 : i.id === out)), fresh = !!it && it.in !== id;
    if (fresh && inside.length - go.length >= room) return 'full';
    if (!fresh && !go.length) return undefined;
    for (const i of this.#touch(h).all) { if (go.some((g) => g.id === i.id)) delete i.in; if (i.id === fish) i.in = id; }
    return undefined;
  }
  /** Whether somebody there is beside a cooler that stands there, or a step short of it: he reaches for it as he walks up. `n`: the room's number. */
  cooler(n: number, id: number, p: Point) {
    const h = this.#all.get(this.#doors.get(n) ?? ''), it = h && this.#find(h, id);
    return !!it && isPiece(it.what) && !!piece(it.what).bottles && stands(it) && beside(it, p, 1.4);
  }
  /** A lamp on or off, by anybody who is there. `n`: the room's number. */
  light(n: number, id: number, on: boolean): Refusal | undefined {
    const h = this.#all.get(this.#doors.get(n) ?? ''), lamp = h && this.#find(h, id);
    if (!h || !lamp || !isPiece(lamp.what) || !piece(lamp.what).lamp || !stands(lamp)) return 'elsewhere';
    if (on === !lamp.off) return undefined;
    if (on && this.#lit(h) >= MOST.lit) return 'full';
    const it = this.#own(h, id);
    if (on) delete it.off; else it.off = true;
    return undefined;
  }
  /** Something opened or shut, by anybody who is there. One that lights up counts as a lamp. */
  lid(n: number, id: number, open: boolean): Refusal | undefined {
    const h = this.#all.get(this.#doors.get(n) ?? ''), it = h && this.#find(h, id);
    if (!h || !it || !isPiece(it.what) || !piece(it.what).opens || !stands(it)) return 'elsewhere';
    if (open === !!it.open) return undefined;
    if (open && piece(it.what).glows && this.#lit(h) >= MOST.lit) return 'full';
    const own = this.#own(h, id);
    if (open) own.open = true; else delete own.open;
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

  // ---------- finding, making and planting ----------

  /** What they have and know, and what lies in that room for them today. `day`: the world's. For them alone. */
  salvage(key: string, day: number, room: string): Salvage | undefined {
    const h = this.#all.get(key);
    if (!h) return undefined;
    const { have = {}, found = 0, bed } = h.craft ?? {}, { today, got, all } = this.#lies(h, day), left = all.filter((f) => !got.includes(f.n));
    return { day: today, have: { ...have }, found, all: all.length, left: left.length, here: left.filter((f) => f.room === room).map(({ n, what, x, y }) => ({ n, what, x, y })), ...(bed !== undefined && { bed }) };
  }
  /** One of today's finds picked up. `near`: whether they are beside it, in the room it lies in. `repeated`: they have it. `changed`: another day has begun. */
  find(key: string, day: number, n: number, now: number, near: (f: Find) => Refusal | undefined): Refusal | undefined {
    const h = this.#all.get(key);
    if (!h) return 'invalid';
    const { today, got, all, before } = this.#lies(h, now), it = all.find((f) => f.n === n);
    if (day !== today) return 'changed';
    if (!it) return 'invalid';
    if (got.includes(n)) return 'repeated';
    const why = near(it);
    if (why) return why;
    const c = h.craft ??= {};
    if (it.what === 'recipe') c.found = (c.found ?? 0) + 1; else { const have = c.have ??= {}; have[it.what] = (have[it.what] ?? 0) + 1; }
    Object.assign(c, { days: before + 1, day: today, got: [...got, n].sort((a, b) => a - b) });
    return undefined;
  }
  /** One of those, out of their materials and into the inventory: both, or neither. `clean`: with the maker's plate. */
  make(key: string, what: Crafted, clean = false): Refusal | undefined {
    const h = this.#all.get(key), have = h?.craft?.have ?? {};
    if (!h) return 'invalid';
    if (!knows(h.craft?.found ?? 0).includes(what)) return 'closed';
    if (!enough(have, what)) return 'short';
    if (this.#things(h).all.length >= MOST.things) return 'full';
    for (const [m, n] of Object.entries(RECIPES[what]) as [Material, number][]) { const left = have[m]! - n; if (left) have[m] = left; else delete have[m]; }
    if (!Object.keys(have).length) delete h.craft!.have;
    const t = this.#touch(h);
    t.all.push({ id: t.next++, what, ...(clean && { plate: true as const }) });
    return undefined;
  }
  /** Mushrooms into their bed. `repeated`: there are some in it. */
  plant(key: string, day: number): Refusal | undefined {
    const h = this.#all.get(key);
    if (!h) return 'invalid';
    if (h.craft?.bed !== undefined) return 'repeated';
    (h.craft ??= {}).bed = day;
    return undefined;
  }
  /** The ones planted on that day out of it, and paid for. `repeated`: those are gone. `busy`: they aren't ready. */
  harvest(key: string, planted: number, day: number): Refusal | undefined {
    const h = this.#all.get(key);
    if (!h) return 'invalid';
    if (h.craft?.bed !== planted) return 'repeated';
    if (day <= planted) return 'busy';
    delete h.craft.bed;
    if (!Object.keys(h.craft).length) delete h.craft;
    h.caps = (h.caps ?? 0) + BED.pays;
    return undefined;
  }

  forget(key: string) { const h = this.#all.get(key); if (h) { this.#all.delete(key); this.#doors.delete(h.n); } }
  save(mine: (key: string) => boolean): [string, Home][] { return [...this.#all].filter(([key]) => mine(key)).map(([key, h]) => [key, structured(h)]); }

  // ----------

  /** Today's finds, and which of them they have. (Should the calendar ever slip back a day, it stays the day they last picked something up.) */
  #lies(h: Home, day: number) {
    const { days = 0, day: last = -1, got: had = [], found = 0 } = h.craft ?? {}, today = Math.max(day, last), got = last === today ? had : [], before = last === today ? days - 1 : days;
    return { today, before, got, all: findsOf(h.n, today, before, found - (got.includes(RECIPE) ? 1 : 0)) };
  }
  #lit(h: Home) { return this.#things(h).all.filter((i) => stands(i) && isLit(i)).length; }
  #things(h: Home): Things { return h.things ?? FIRST; }
  #find(h: Home, id: number): Item | undefined { return this.#things(h).all.find((i) => i.id === id); }
  /** From here on it's no longer as everybody starts. */
  #touch(h: Home) { return h.things ??= starters(); }
  #own(h: Home, id: number) { return this.#touch(h).all.find((i) => i.id === id)!; }
}
const FIRST = starters();
const structured = <T>(value: T): T => JSON.parse(JSON.stringify(value));
