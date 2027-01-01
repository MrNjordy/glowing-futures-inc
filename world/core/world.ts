import { Cooldown, isChoice } from '../morale';
// One shared bunker: it runs, remembers and survives a restart. No network here. A server
// hands in connections, messages and the time, and sends out what each pass returns.
//
// The rules everything below keeps:
// - Inputs wait in a queue and are applied just before the next tick, in arrival order.
// - A tick that changed something worth keeping is stored in one write, straight after it.
//   Only then is anything it caused told to anyone.
// - If that write fails, or anything else goes wrong inside a tick, this world is dropped and loaded again from storage, whether the
//   write landed or not. Everyone is told `stale` and comes in again.
import { Simulation, type Visitor } from '../../bunker/src/simulation';
import { EMOTES, DIRS } from '../../bunker/src/actorTypes';
import { choices } from '../../bunker/src/employeeData';
import type { ClientMessage, ClockMessage, FrameActor, Look, Npc, PrivateMessage, Refusal, RoomMessage, RoomView, StaffId } from '../protocol';
import { coreAt } from '../../bunker/src/fishing/catches';
import { ROUND } from '../../bunker/src/fishing/numbers';
import { cast, land, miss, stepped, strike, swims, takeUp } from './angling';
import { calendar, dayOf, seconds, Ticker, type Cycle } from './clock';
import { Creel, type Basket } from './creel';
import { isCrafted } from '../../bunker/src/crafting/numbers';
import { BENCH, isAt, REACH as HANDY, TUB } from '../../bunker/src/crafting/places';
import { before, doorOf, home, parse, STORE, wing } from '../../bunker/src/homes/plan';
import { MOST, placeOf } from '../../bunker/src/homes/pieces';
import { COSTS, isGoods, onSale } from '../../bunker/src/store/prices';
import { Homes } from './homes';
import { Grapevine } from './news';
import { Book, writable, type Note } from './notes';
import { byLift, GRACE, onTheMap, Presence, REST_BETWEEN_JOURNEYS, through, type Person } from './presence';
import { free, inRoom } from './spots';
import { Damaged, join, SCHEMA, split, upgrade, type EventRow, type Receipt, type Saved, type Store } from './store';
import { framed, roomView, spoken } from './view';
import { Desk, plain, REACH as ASKING, type Leaves, type Question, type Rules, type Tell } from './desk';

const SAVE_EVERY = seconds(60);
const APPROACH = seconds(1);                   // as long as the simulation lets anyone hold a colleague
const REST = seconds(5);                       // and then they are left to get on
const REACH = { staff: 1.85, doris: ASKING, approach: 3, bell: 1.85 }; // tiles, half a tile more than on screen
const DOOR = { from: 10, to: 13.35, y: 1.3, reach: 2.4, rest: seconds(1) }; // to the surface: where it rolls (bunker/src/lobby.ts), and as long between two turns of it
const BELL = { x: 4.9, y: 9.15 };              // on the reception desk (bunker/src/reception.ts)
const TRY_AGAIN = 1000;                        // ms between tries while storage is unreachable
const DOORSTEP = 1.1, AGAIN = seconds(0.4);    // tiles from a door in the Residential Wing to use it; and as long between two of those, or two turns of one lamp or one lid
const THIRST = seconds(4);                      // between two bottles
const HANDS = { most: 40, each: seconds(2) };  // what one may do to one's things in a row, and as long for each after that: all of it is stored at once
const NAMES = 500;                             // in the directory
const LONGEST = 180;                           // characters in one turn with Doris
const ACT = /^[A-Za-z0-9_-]{1,64}$/;            // an act's name: opaque, never what was said

const STAFF: readonly StaffId[] = ['bea', 'len', 'kit'];
const isStaff = (npc: unknown): npc is StaffId => STAFF.includes(npc as StaffId);

/** What a server can hand in. Plain data, so a run can be recorded and played again.
 * `conn` is the server's own name for a connection, never used twice. `key` is an opaque
 * internal ID it has already verified: never a wallet, never sent to a browser. */
export type Input =
  /** `name`: what their employee is called, if that is kept with their wallet. For their own door alone, and only if they want it there. */
  | { type: 'join'; conn: string; key: string; permanent: boolean; look: Look; name?: string }
  /** `occupation`: the one being taken back, from the `welcome` that began it. Over, and this is
   * answered `gone`, whoever is here under that key by then. */
  | { type: 'resume'; conn: string; key: string; permanent: boolean; occupation?: number }
  | { type: 'lost'; conn: string }
  | { type: 'leave'; conn: string }
  /** Whether the map may show them. Then the lamp over their door says too when they are in. */
  | { type: 'shown'; conn: string; on: boolean }
  | { type: 'message'; conn: string; message: unknown }
  /** Which of the lines she may say was picked, from outside (`Options.ask`). Too late, and it's nothing. */
  | { type: 'written'; conv: number; turn: number; pick: number }
  | { type: 'erase'; key: string };

/** `occupation`: with a `welcome`, for the server alone. `only`: made for this one connection. */
export type Delivery = { conn: string; visit?: number; occupation?: number; only?: true; message: PrivateMessage | RoomMessage | ClockMessage };

export type Output = {
  private: { conn: string; message: PrivateMessage }[];
  room: RoomMessage[];
  all: ClockMessage[];
  /** The three above as one list, in the order things happened, each message with the
   * connection it is for: whoever was there when it was made. `visit`: the stay it belongs to. */
  deliver: Delivery[];
  /** For the server alone: exchanges stored, and employees erased, in this pass. */
  events: EventRow[];
  erased: string[];
};

/** For the server's log. Never a key, a line or a message. */
export type LogEntry =
  | { type: 'created' | 'loaded'; world: string; revision: number }
  | { type: 'upgraded'; from: number; copy: string } // a copy of it as it was is under that name
  | { type: 'unfit' }                         // a written reply would leave something that can't be stored: not said
  | { type: 'movement-reset'; why: string }
  | { type: 'ticks-dropped'; ticks: number }
  | { type: 'tick-failed'; error: string }    // most likely a write
  | { type: 'reloaded'; landed: boolean }
  | { type: 'down'; error: string };

export type Options = {
  /** Names for the world and for actors in rooms: unguessable in earnest, countable in tests. */
  ids: () => string;
  log?: (entry: LogEntry) => void;
  /** The world this storage must hold, if it is known. */
  expect?: string;
  cycle?: Cycle;
  /** What a cast at the pool is settled by: numbers from 0 up to 1. In earnest, ones nobody can guess from those before. */
  chance?: () => number;
  /** Ticks before Doris answers, standing in for whoever writes her replies. */
  replyTicks?: number;
  /** Who Doris is: her own rules, one set for each time the world is loaded. The simulation is for the solo game's
   * replies: her own rules never get it (server/node.ts), so all they know of anyone is what the desk hands them. */
  rules?: (sim: Simulation) => Rules;
  /** Somebody else picks her answers: called with each question, answered by a `written` input. Never logged. */
  ask?: (q: Question) => void;
  /** Called with every input as it is applied, and the tick it comes before. Inputs hold
   * what people said to Doris: for tests only, never on real traffic. */
  record?: (tick: number, input: Input, at: number) => void;
};

/** Everything that is lost when a world is dropped. */
type Live = {
  sim: Simulation; here: Presence; revision: number; savedAt: number;
  /** Acts under way, not stored yet, by employee. A session employee's stay here until they go. */
  acts: Map<string, Map<string, string>>;
  /** Acts done in this tick, stored with it. */
  receipts: Receipt[];
  desk: Desk;
  /** What Doris has noted, session employees included. Those are never stored, and go when they do. */
  book: Book;
  /** What everybody has caught. A session employee's is never stored, and goes when they do. */
  creel: Creel;
  /** Everybody's own room and things. A session employee has none. */
  homes: Homes;
  /** This tick's own time on the calendar (ms). */
  at: number;
  /** The world's day, by this tick's own time. */
  day: number;
  /** Employees this tick changed, for `Desk`. */
  changed: Set<string>;
  rest: Map<Npc, number>;
  /** The door to the surface. Not stored: a restart finds it shut. */
  surface: { open: boolean; at: number };
  asking: Map<Npc, Person>;
  said: Map<Npc, string>;
};

const empty = (): Output => ({ private: [], room: [], all: [], deliver: [], events: [], erased: [] });
const message = (e: unknown) => (e instanceof Error ? e.message : String(e));
// Two families of key, so nothing kept can ever come from a session, whatever the server passes.
export const internal = (key: string, permanent: boolean) => (permanent ? 'p:' : 's:') + key;
const kept = (key: string) => key.startsWith('p:');
/** What a reply can move, and by how much. */
const MOVES = ['familiarity', 'affection', 'trust', 'respect', 'gratitude', 'resentment', 'curiosity'], AT_ONCE = 3;
const near = (a: { x: number; y: number }, b: { x: number; y: number }, reach: number) => Math.hypot(a.x - b.x, a.y - b.y) <= reach;

/** A number for a conversation or an offer: as good as its name, and nothing to be read from it. Counting them
 * would tell whoever gets two how much went on at the desk in between. */
function numbered(name: string) {
  let a = 0x811c9dc5, b = 0x9e3779b9;
  for (let i = 0; i < name.length; i++) { a = Math.imul(a ^ name.charCodeAt(i), 0x01000193); b = Math.imul(b ^ name.charCodeAt(i), 0x85ebca6b) ^ (b >>> 15); }
  a = Math.imul(a ^ (a >>> 16), 0xc2b2ae35); b = Math.imul(b ^ (b >>> 13), 0x27d4eb2f);
  return ((a ^ (a >>> 15)) & 0xfffff) * 0x100000000 + ((b ^ (b >>> 16)) >>> 0) + 1;
}

/** Only the creator's own traits, each within its choices. Anything else the server passes is dropped. */
export function safeLook(look: unknown): Look {
  const out: Look = {};
  if (!look || typeof look !== 'object') return out;
  for (const [trait, options] of Object.entries(choices)) {
    const n = Object.prototype.hasOwnProperty.call(look, trait) ? (look as Record<string, unknown>)[trait] : undefined;
    if (Number.isInteger(n) && (n as number) >= 0 && (n as number) < options.length) out[trait] = n as number;
  }
  return out;
}

/** Only what a reply may leave, each part whole and right. */
function fits(leaves: Leaves, known: (told: number) => boolean) {
  const { notes = [], bond = {}, told, ...more } = leaves;
  return !Object.keys(more).length && writable(notes) && (told === undefined || known(told)) &&
    Object.entries(bond).every(([part, by]) => MOVES.includes(part) && Number.isSafeInteger(by) && Math.abs(by) <= AT_ONCE);
}

export class World {
  #live?: Live;
  #id = '';
  #queue: { input: Input; at?: number }[] = [];
  #heard = -Infinity; // when the latest input reached the server
  #passes = 0;
  #occupations = 0; // counted on past a reload, so no number comes back
  #ticker = new Ticker();
  #tryAt = -Infinity;
  #clock?: ClockMessage;
  #now = 0; // this pass's own time, in steady ms
  #cycle: Cycle;
  #closed = false;

  private constructor(private store: Store, private options: Options) {
    this.#cycle = options.cycle ?? { minutes: 30, phases: 4 };
  }

  /** The world in this storage, or a new one if it is empty. Throws rather than start on
   * storage it can't trust. */
  static open(store: Store, options: Options) {
    const world = new World(store, options), saved = store.load();
    if (saved) world.#load(world.#today(saved), options.expect);
    else {
      if (options.expect !== undefined) throw new Damaged('That world is not in this storage');
      const sim = new Simulation(), row = { id: options.ids(), schema: SCHEMA, revision: 1, data: split(sim.save(kept)).world };
      store.commit({ after: 0, world: row, people: [], receipts: [], erase: [] });
      world.#start(sim, new Book(), new Creel(), new Homes(), row.id, 1);
      options.log?.({ type: 'created', world: row.id, revision: 1 });
    }
    return world;
  }

  get id() { return this.#id; }
  get tick() { return this.#live?.sim.tick; }
  /** False while storage can't be reached: nothing moves, nobody can come in. */
  get up() { return !!this.#live && !this.#closed; }

  /** Hand something in. It is applied, in this order, before the next tick. `at`: steady
   * ms when the server itself received it, never a browser's word. Left out: the time of
   * the pass that applies it. */
  send(input: Input, at?: number) {
    if (this.#closed) return;
    if (at !== undefined) {
      if (!Number.isFinite(at)) throw new RangeError('Invalid arrival time');
      at = this.#heard = Math.max(this.#heard, at); // order wins over a clock that slips
    }
    this.#queue.push({ input, at });
  }

  /** One pass of the loop, about ten times a second. `now`: steady milliseconds. `utc`: the calendar. */
  pass(now: number, utc: number): Output {
    const out = empty();
    if (this.#closed) return out;
    this.#passes++;
    if (!this.#live && !this.#recover(now)) {
      this.#stale(out, new Set(this.#queue.flatMap(({ input: i }) => ('conn' in i ? [i.conn] : []))));
      this.#queue = [];
      return out;
    }
    const { ticks, dropped } = this.#ticker.due(now);
    if (dropped) this.options.log?.({ type: 'ticks-dropped', ticks: dropped });
    const { cycle, phase } = calendar(utc, this.#cycle);
    if (this.#clock && (this.#clock.cycle !== cycle || this.#clock.phase !== phase)) {
      const message = this.#clock = this.#time(utc);
      out.all.push(message);
      for (const conn of this.#live!.here.connections) out.deliver.push({ conn, message });
    }
    this.#clock ??= this.#time(utc);
    this.#now = now; // the same for every tick below: catching up doesn't turn time back
    for (let left = ticks; left > 0; left--) {
      const at = Math.round(utc - ((left - 1) * 1000) / seconds(1));
      if (!this.#step(out, at, now)) break;
    }
    return out;
  }

  /** What a room may see now. Undefined while the world is down. */
  view(room: string): RoomView | undefined {
    const live = this.#live;
    if (!live) return undefined;
    return this.#view(live, room);
  }

  /** The same, as frames show it. */
  frame(room: string): { tick: number; actors: FrameActor[]; surface: boolean } | undefined {
    const live = this.#live;
    return live && { tick: live.sim.tick, actors: framed(live.sim, this.#view(live, room)), surface: room === 'lobby' && live.surface.open };
  }

  /** Where a connection's employee is, and how far the world has got with what they sent. */
  where(conn: string) {
    const p = this.#live?.here.on(conn);
    return p && { room: p.room as string, visit: p.visit, seq: p.seq, moved: p.moved, x: p.x, y: p.y };
  }
  /** An employee's occupation, connected or within their grace. Undefined: they aren't here. */
  occupation(key: string, permanent: boolean) { return this.#live?.here.get(internal(key, permanent))?.occupation; }
  /** Which room they're in, connected or within their grace. */
  room(key: string, permanent: boolean): string | undefined { return this.#live?.here.get(internal(key, permanent))?.room; }

  #view(live: Live, room: string): RoomView {
    const asking = new Map([...live.asking].filter(([npc, p]) => p.room === room && live.here.get(p.key) === p
      && (npc !== 'doris' || p.approach?.npc === 'doris')));
    return roomView(live.sim, live.here.in(room), { held: live.desk.held, asking }, room);
  }

  /** What the staff and Doris remember of one employee. For tests and tools, never a client. */
  recall(key: string, permanent: boolean): (ReturnType<Simulation['recall']> & { notes: readonly Note[]; fish: Basket; home?: import('./homes').Home }) | undefined {
    const live = this.#live, name = internal(key, permanent);
    return live && { ...live.sim.recall(name), notes: live.book.of(name, live.day), fish: live.creel.of(name), home: live.homes.save((k) => k === name)[0]?.[1] };
  }

  /** Save and stop. False if the last write failed: the previous one still holds. */
  close() {
    if (this.#closed) return false;
    this.#closed = true;
    try {
      if (!this.#live) return false;
      this.#outside(this.#live, empty(), new Set());
      this.#commit(this.#live, new Set(), new Set());
      return true;
    } catch (e) {
      this.options.log?.({ type: 'tick-failed', error: message(e) });
      return false;
    } finally { this.#live = undefined; this.#queue = []; }
  }

  // ---------- loading and storing ----------

  #start(sim: Simulation, book: Book, creel: Creel, homes: Homes, id: string, revision: number) {
    this.#id = id;
    this.#ticker = new Ticker(); // resumes where it stopped: nothing to catch up
    this.#live = { sim, here: new Presence((room) => homes.ground(room)), revision, savedAt: sim.tick, acts: new Map(), receipts: [], desk: this.#desk(sim, book), book, creel, homes, at: 0, day: 0, changed: new Set(), rest: new Map(), surface: { open: false, at: -Infinity }, asking: new Map(),
      said: new Map(spoken(sim).map(({ id, line }) => [id, line])) };
  }

  /** An older world, in today's layout. All of it is checked, and a copy set aside, before anything is written. */
  #today(saved: Saved): Saved {
    const write = upgrade(saved), from = saved.world.schema;
    if (!write) return saved;
    Simulation.restore(join(saved, this.options.expect, from).checkpoint);
    const copy = `schema-${from}.revision-${saved.world.revision}`;
    this.store.aside(copy);
    this.store.commit(write);
    this.options.log?.({ type: 'upgraded', from, copy });
    return this.store.load()!;
  }

  #desk(sim: Simulation, book: Book): Desk {
    const live = () => this.#live!, vine = new Grapevine((sequence) => this.store.event(sequence));
    return new Desk({
      about: ({ key }) => {
        const { bond, last } = sim.recall(key), { day } = live();
        return { day, notes: book.of(key, day), bond: Object.freeze(bond), news: vine.of(sim.overheard(), last) };
      },
      fits: (leaves) => {
        const ok = !leaves || fits(leaves, (told) => !!vine.story(told));
        if (!ok) this.options.log?.({ type: 'unfit' });
        return ok;
      },
      // The turn itself makes this person's row one to store (`did`), in the same write.
      keep: (p, { notes, bond, told }) => {
        const story = told === undefined ? undefined : vine.story(told);
        if (notes?.length) book.write(p.key, p.occupation, live().day, notes);
        if (bond || story) sim.remember(p.key, bond ?? {}, story && { id: story.original, about: [story.first, story.second] });
      },
      sim, rules: (this.options.rules ?? plain)(sim), next: () => numbered(this.options.ids()), alone: (p) => this.#alone(live(), p),
      free: (p, act) => { live().acts.get(p.key)?.delete(act); },
      did: (p, act) => this.#did(live(), p, live().changed, act, 'doris'),
      replyTicks: this.options.replyTicks ?? 0, ask: this.options.ask,
    });
  }

  #load(saved: Saved, expected?: string) {
    const { checkpoint, notes, fish, homes } = join(saved, expected), sim = Simulation.restore(checkpoint);
    this.#start(sim, new Book(notes), new Creel(fish), new Homes(homes), saved.world.id, saved.world.revision);
    this.options.log?.({ type: 'loaded', world: saved.world.id, revision: saved.world.revision });
    if (sim.movementReset) this.options.log?.({ type: 'movement-reset', why: sim.movementReset });
  }

  /** After a failed tick: what storage holds is what happened. */
  #recover(now: number, attempted?: number) {
    if (now < this.#tryAt) return false;
    try {
      const saved = this.store.load();
      if (!saved) throw new Damaged('The storage is empty');
      this.#load(saved, this.#id);
      this.#ticker.due(now); // from here, not from the next pass
      this.#tryAt = -Infinity;
      this.options.log?.({ type: 'reloaded', landed: saved.world.revision === attempted });
      return true;
    } catch (e) {
      this.#live = undefined;
      if (this.#tryAt === -Infinity) this.options.log?.({ type: 'down', error: message(e) }); // once, not every try
      this.#tryAt = now + TRY_AGAIN;
      return false;
    }
  }

  #commit(live: Live, changed: Set<string>, erase: Set<string>, event?: EventRow) {
    const { sim } = live, revision = live.revision + 1, id = this.#id, receipts = live.receipts;
    const mine = (key: string) => changed.has(key), rows = split(sim.save(mine), live.book.save(mine), live.creel.save(mine), live.homes.save(mine));
    this.store.commit({
      after: live.revision, world: { id, schema: SCHEMA, revision, data: rows.world },
      people: [...rows.people].map(([key, data]) => ({ key, world: id, revision, data })),
      event, receipts, erase: [...erase],
    });
    // Stored now: the store answers for them from here on.
    for (const r of receipts) live.acts.get(r.person)?.delete(r.act);
    live.receipts = [];
    live.revision = revision;
    live.savedAt = sim.tick;
  }

  // ---------- one tick ----------

  #step(out: Output, at: number, now: number) {
    const live = this.#live!, inputs = this.#queue, conns = new Set(live.here.connections), revision = live.revision + 1;
    this.#queue = [];
    for (const { input: i } of inputs) if ('conn' in i) conns.add(i.conn);
    try {
      const mine = this.#tick(live, inputs, at);
      out.private.push(...mine.private); out.room.push(...mine.room); out.deliver.push(...mine.deliver);
      out.events.push(...mine.events); out.erased.push(...mine.erased);
      return true;
    } catch (e) {
      // Nothing from this tick is told to anyone, and this world is not used again.
      this.options.log?.({ type: 'tick-failed', error: message(e) });
      this.#stale(out, conns);
      this.#live = undefined;
      this.#recover(now, revision);
      return false;
    }
  }

  #stale(out: Output, conns: Iterable<string>) {
    for (const conn of conns) {
      const message = { type: 'stale' } as const;
      out.private.push({ conn, message }); out.deliver.push({ conn, message });
    }
  }

  /** Whoever has been away for the whole of their grace by then leaves. (A hair under, as in
   * the clock: exactly fifteen seconds is never rounded down to a little less.) */
  #expire(live: Live, out: Output, by: number) {
    for (const p of [...live.here.all]) if (p.lostAt !== undefined && by - p.lostAt >= GRACE - 1e-6) this.#remove(live, out, p);
    live.desk.expire(this.#teller(out), by);
  }

  /** Apply what came in, move everyone on, and store what changed. Returns what to tell. */
  #tick(live: Live, inputs: readonly { input: Input; at?: number }[], at: number): Output {
    const { sim, here } = live, mine = empty(), changed = live.changed = new Set<string>(), erase = new Set<string>();
    here.tick();
    const was = live.day;
    live.day = dayOf(at);
    live.at = at;
    this.#outside(live, mine, changed);
    // Another day: something else lies there for everybody, and what was planted yesterday is ready.
    if (was && live.day !== was) for (const p of here.all) this.#salvage(live, mine, p);
    // Grace is kept on the steady clock, from arrival to arrival, however long either waited
    // for this pass: before each thing that came in, whoever had run out of time by then leaves.
    for (const { input, at: heard = this.#now } of inputs) {
      this.#expire(live, mine, heard);
      this.options.record?.(sim.tick + 1, input, heard);
      this.#apply(live, mine, input, changed, erase, at, heard);
    }
    this.#expire(live, mine, this.#now);
    this.#upkeep(live, mine);

    const visitors: Visitor[] = [...here.all].map(({ key, room, x, y, approach, conn }) =>
      ({ key, room, x, y, approaching: approach?.npc, away: conn === undefined ? true : undefined }));
    const result = sim.step({ visitors, listener: live.desk.listener?.key, surfaceOpen: live.surface.open });

    // Collected after every tick: an emote lasts one, and a pass runs several.
    for (const r of sim.community.residents) if (r.emote && !r.route.riding && EMOTES.includes(r.emote))
      this.#tellRoom(live, mine, { type: 'emote', room: r.route.room, id: r.role.id, emote: r.emote });
    for (const { id, room, line } of spoken(sim)) {
      if (line && line !== live.said.get(id)) this.#tellRoom(live, mine, { type: 'line', room, id, line });
      live.said.set(id, line);
    }
    live.desk.converse(this.#teller(mine), sim.tick);
    let event: EventRow | undefined;
    if (result) {
      const { id: sequence, ...what } = result.event;
      event = { id: `${this.#id}:${sequence}`, sequence, tick: result.tick, at,
        data: JSON.stringify({ ...what, room: 'lobby', dorisHeard: result.dorisHeard }), witnesses: result.observers.filter(kept) };
      mine.events.push(event);
    }

    if (event || changed.size || erase.size || sim.tick - live.savedAt >= SAVE_EVERY) this.#commit(live, changed, erase, event);
    return mine;
  }

  /** Whoever was erased from the storage by somebody else, before anything else happens: forgotten here as well, and
   * for everybody else the world goes on. */
  #outside(live: Live, out: Output, changed: Set<string>) {
    const erased = this.store.erased();
    if (!erased) return;
    const { social, memory } = live.sim.save(kept);
    const known = new Set([...social.visits.map(([key]) => key), ...memory.people.map(({ key }) => key), ...live.book.save(kept).map(([key]) => key), ...live.creel.save(kept).map(([key]) => key),
      ...live.homes.keys, ...live.acts.keys(), ...[...live.here.all].map(({ key }) => key)]);
    for (const key of known) if (kept(key) && erased.has(key)) this.#forget(live, out, key, changed);
    live.revision = erased.revision;
  }

  /** Approaches and conversations that have run out, or been walked away from, and whose turn it is with Doris. */
  #upkeep(live: Live, out: Output) {
    const { sim, here } = live;
    for (const p of here.all) if (p.approach && (sim.tick >= p.approach.until || !this.#within(live, p, p.approach.npc, REACH.approach + 1)))
      this.#leaveBe(live, p);
    if (live.surface.open && !here.in('lobby').length) live.surface = { open: false, at: sim.tick }; // nobody left to shut it
    live.desk.upkeep(this.#teller(out), sim.tick);
  }

  // ---------- people ----------

  #tell(out: Output, p: Person, message: PrivateMessage, occupation?: number) {
    if (p.conn === undefined) return;
    out.private.push({ conn: p.conn, message });
    out.deliver.push({ conn: p.conn, visit: p.visit, occupation, only: true, message });
  }
  #teller(out: Output): Tell { return (p, message) => this.#tell(out, p, message); }
  /** To everyone in that room at this moment, but the one it is about. */
  #tellRoom(live: Live, out: Output, message: RoomMessage, but?: Person) {
    out.room.push(message);
    for (const p of live.here.in(message.room)) if (p !== but && p.conn !== undefined) out.deliver.push({ conn: p.conn, visit: p.visit, message });
  }

  #time(utc: number): ClockMessage { return { type: 'clock', ...calendar(utc, this.#cycle) }; }

  #greet(live: Live, out: Output, p: Person, utc: number) {
    const { type: _, ...clock } = this.#time(utc);
    this.#tell(out, p, { type: 'welcome', permanent: p.permanent, clock, ...(p.home !== undefined && { home: p.home }) }, p.occupation);
    this.#place(live, out, p);
  }
  #place(live: Live, out: Output, p: Person, seq?: number) {
    const at = parse(p.room), { homes } = live;
    p.placedIn = this.#passes;
    this.#tell(out, p, { type: 'placed', room: p.room, visit: p.visit, self: p.id, x: p.x, y: p.y, seq,
      ...(at?.is === 'home' && { home: homes.view(at.n) }), ...(at?.is === 'wing' && { wing: this.#wing(live, at.n) }), ...(at?.is === 'home' && at.n === p.home && { mine: true as const }),
      ...(p.home !== undefined && { salvage: homes.salvage(p.key, live.day, p.room) }) });
  }
  /** What they have found, and what lies in this room for them: for nobody else. */
  #salvage(live: Live, out: Output, p: Person) {
    const salvage = p.home === undefined ? undefined : live.homes.salvage(p.key, live.day, p.room);
    if (salvage) this.#tell(out, p, { type: 'salvage', salvage });
  }
  /** A room, or the doors along the wing, for everybody there: something about it has changed. */
  #showHome(live: Live, out: Output, n: number) { const view = live.homes.view(n); if (view) this.#tellRoom(live, out, { type: 'home', room: home(n), home: view }); }
  #showWing(live: Live, out: Output, n: number) { const { stretch } = doorOf(n); this.#tellRoom(live, out, { type: 'wing', room: wing(stretch), wing: this.#wing(live, stretch) }); }
  #wing(live: Live, k: number) { return live.homes.wing(k, (n) => live.here.in(home(n)).some((p) => p.home === n && p.shown && p.conn !== undefined)); }
  /** They come into their own room, or go out of it: the lamp over the door. */
  #lampOver(live: Live, out: Output, p: Person) { if (p.home !== undefined && p.shown && p.room === home(p.home)) this.#showWing(live, out, p.home); }

  /** Why an act can't be done: already done or under way, or its name used for something else. */
  #known(live: Live, p: Person, act: string, what: string, erase: Set<string>): Refusal | undefined {
    // Erased in this very tick and back: what storage still holds is going with this tick's write.
    const was = live.acts.get(p.key)?.get(act) ?? (p.permanent && !erase.has(p.key) ? this.store.receipt(p.key, act) : undefined);
    return was === undefined ? undefined : was === what ? 'repeated' : 'invalid';
  }
  /** Hold an act's name from now, before anything happens. */
  #reserve(live: Live, p: Person, act: string, what: string) {
    let acts = live.acts.get(p.key);
    if (!acts) live.acts.set(p.key, (acts = new Map()));
    acts.set(act, what);
  }
  /** Done, and remembered: the act is stored with what it changed, in this tick's write. */
  #did(live: Live, p: Person, changed: Set<string>, act: string, what: string) {
    if (!p.permanent) return;
    changed.add(p.key);
    live.receipts.push({ person: p.key, act, what });
  }

  #apply(live: Live, out: Output, input: Input, changed: Set<string>, erase: Set<string>, utc: number, heard: number) {
    const { here, sim } = live;
    if (input.type === 'erase') {
      const key = internal(input.key, true);
      this.#forget(live, out, key, changed);
      erase.add(key);
      return;
    }
    if (input.type === 'written') { live.desk.written(input.conv, input.turn, input.pick); return; }
    const { conn } = input, on = here.on(conn);
    const only = (message: PrivateMessage) => { out.private.push({ conn, message }); out.deliver.push({ conn, message }); };
    if (input.type === 'join' || input.type === 'resume') {
      const key = internal(input.key, input.permanent), p = here.get(key);
      if (on || (input.type === 'join' && p)) return only({ type: 'taken' });
      if (input.type === 'join') {
        const { homes } = live, fresh = input.permanent && homes.open(key), n = homes.number(key);
        // (A name that is on the door is the one they have now. If that couldn't be looked up, it stays as it was.)
        const other = input.name !== undefined && homes.named(key) && homes.name(key, input.name);
        if (n !== undefined && (fresh || other)) { changed.add(key); this.#showWing(live, out, n); if (other) this.#showHome(live, out, n); }
        const q = here.add({ key, permanent: input.permanent, look: safeLook(input.look), home: n, name: input.name, occupation: ++this.#occupations }, conn, this.options.ids(), 'lobby');
        this.#tellRoom(live, out, { type: 'joined', room: q.room, id: q.id }, q);
        return this.#greet(live, out, q, utc);
      }
      if (!p || (input.occupation !== undefined && input.occupation !== p.occupation)) return only({ type: 'gone' });
      live.desk.lost(p, heard); // from another tab, the line before this one ends here
      this.#leaveBe(live, p);
      const { shown } = p, old = here.connect(p, conn);
      if (shown && p.home !== undefined && p.room === home(p.home)) this.#showWing(live, out, p.home);
      if (old !== undefined) { const message = { type: 'replaced' } as const; out.private.push({ conn: old, message }); out.deliver.push({ conn: old, message }); }
      this.#greet(live, out, p, utc);
      live.desk.returned(this.#teller(out), p, heard, sim.tick);
      return;
    }
    if (!on) return input.type === 'message' ? only({ type: 'gone' }) : undefined;
    if (input.type === 'leave') { this.#tell(out, on, { type: 'gone' }); this.#remove(live, out, on); }
    else if (input.type === 'lost') { live.desk.lost(on, heard); this.#leaveBe(live, on); const { shown } = on; here.lose(on, heard); if (shown && on.home !== undefined && on.room === home(on.home)) this.#showWing(live, out, on.home); }
    else if (input.type === 'shown') { if (!!on.shown !== input.on) { on.shown = input.on; if (on.home !== undefined && on.room === home(on.home)) this.#showWing(live, out, on.home); } }
    else this.#message(live, out, on, input.message, changed, erase);
  }

  /** As if they had never been here: whoever is erased. */
  #forget(live: Live, out: Output, key: string, changed: Set<string>) {
    const p = live.here.get(key);
    if (p) { this.#tell(out, p, { type: 'gone' }); this.#remove(live, out, p); }
    live.sim.forget(key);
    live.book.forget(key);
    live.creel.forget(key);
    const n = live.homes.number(key);
    live.homes.forget(key);
    if (n !== undefined) {
      // Whoever was in their room finds themselves in front of the door.
      this.#putOut(live, out, n);
      this.#showWing(live, out, n);
    }
    live.acts.delete(key);
    changed.delete(key);
    live.receipts = live.receipts.filter((r) => r.person !== key); // acts done earlier in this tick
    out.erased.push(key.slice(2)); // by the name the server has for them
  }

  /** Whoever is in that room, out of it: they find themselves in front of its door. */
  #putOut(live: Live, out: Output, n: number) {
    const { stretch } = doorOf(n), { x, y } = before.door(n), to = wing(live.homes.has(wing(stretch)) ? stretch : 1);
    for (const q of live.here.in(home(n))) this.#go(live, out, q, to, free(to, [[x, y]], live.here.in(to)));
  }

  /** Gone for good. A session employee is forgotten here; a permanent one is kept. */
  #remove(live: Live, out: Output, p: Person) {
    live.desk.gone(this.#teller(out), p, live.sim.tick, true);
    this.#leaveBe(live, p);
    live.here.remove(p);
    this.#lampOver(live, out, p);
    this.#tellRoom(live, out, { type: 'left', room: p.room, id: p.id });
    live.book.left(p.key);
    if (!p.permanent) { live.sim.forget(p.key); live.book.forget(p.key); live.creel.forget(p.key); live.acts.delete(p.key); }
  }

  /** Nobody else, staff included, within three tiles of Doris or of them. */
  #alone(live: Live, p: Person) {
    const { sim, here } = live, d = sim.doris.position, close = (q: { x: number; y: number }, room: string) => (room === p.room && near(q, p, 3)) || (room === d.room && near(q, d, 3));
    return ![...here.all].some((q) => q !== p && close(q, q.room)) && !sim.community.residents.some(({ route }) => !route.riding && close(route.position, route.room));
  }

  /** Stop holding up a colleague, who then can't be stopped again for a moment. */
  #leaveBe(live: Live, p: Person) {
    if (p.approach) live.rest.set(p.approach.npc, live.sim.tick + REST);
    p.approach = undefined;
  }

  #within(live: Live, p: Person, npc: Npc, reach: number) {
    if (npc === 'doris') return live.sim.doris.position.room === p.room && near(live.sim.doris.position, p, reach);
    const { route } = live.sim.community.residents.find((r) => r.role.id === npc)!;
    return !route.riding && route.room === p.room && near(route.position, p, reach);
  }

  /** Into another room, by a door or from the map. What was going on in this one is over. */
  #go(live: Live, out: Output, p: Person, room: Person['room'], at: { x: number; y: number }, seq?: number, walking = false) {
    live.desk.gone(this.#teller(out), p, live.sim.tick, false);
    this.#leaveBe(live, p);
    this.#tellRoom(live, out, { type: 'left', room: p.room, id: p.id }, p);
    const from = p.room;
    live.here.arrive(p, this.options.ids(), room, at, walking);
    if (p.home !== undefined && p.shown && (from === home(p.home) || room === home(p.home))) this.#showWing(live, out, p.home);
    this.#tellRoom(live, out, { type: 'joined', room, id: p.id }, p);
    this.#place(live, out, p, seq);
  }

  /** By a door in the Residential Wing: into somebody's room or out of it, or on to the next stretch and back. From in front of that door,
   * and to the other side of it. */
  #by(live: Live, p: Person, to: string): { x: number; y: number } | Refusal {
    const from = parse(p.room), at = parse(to), others = () => live.here.in(to), stand = ({ x, y }: { x: number; y: number }) => free(to, [[x, y]], others(), live.homes.ground(to));
    if (!from || !at) return 'closed';
    if (from.is === 'home') return at.is !== 'wing' || at.n !== doorOf(from.n).stretch ? 'closed' : near(p, before.out, DOORSTEP) ? stand(before.door(from.n)) : 'too-far';
    if (at.is === 'home') return doorOf(at.n).stretch !== from.n ? 'closed' : near(p, before.door(at.n), DOORSTEP) ? inRoom(to, others(), live.homes.ground(to)) : 'too-far';
    if (at.n === from.n + 1) return near(p, before.next, DOORSTEP) ? stand(before.last) : 'too-far';
    return at.n === from.n - 1 ? (near(p, before.last, DOORSTEP) ? stand(before.next) : 'too-far') : 'closed';
  }

  /** Something done to one's own things: whether that is allowed just now, or too much in a short time. */
  #busyHands(live: Live, p: Person) {
    const { tick } = live.sim, h = p.hands ??= { left: HANDS.most, at: tick }, more = Math.floor((tick - h.at) / HANDS.each);
    if (more > 0) { h.left = Math.min(HANDS.most, h.left + more); h.at += more * HANDS.each; }
    if (h.left < 1) return true;
    h.left--;
    return false;
  }
  #things(live: Live, out: Output, p: Person) {
    if (p.home === undefined) return;
    this.#tell(out, p, { type: 'things', home: p.home, all: live.homes.loose(p.key), tanks: live.homes.swimming(p.key), fish: live.homes.fish(p.key), caps: live.homes.caps(p.key), as: live.homes.as(p.key), name: live.homes.named(p.key) ? 'on' : p.name === undefined ? 'none' : 'off' });
  }
  /** In their own room, with their own things. */
  #arrange(live: Live, out: Output, p: Person, m: Extract<ClientMessage, { type: 'home.put' | 'home.away' | 'home.fill' | 'home.look' }>, changed: Set<string>): Refusal | undefined {
    const { homes, here } = live, n = p.home;
    if (n === undefined || p.room !== home(n)) return 'elsewhere';
    if (!Number.isSafeInteger(m.id)) return 'invalid';
    if (this.#busyHands(live, p)) return 'too-fast';
    const why = m.type === 'home.put' ? homes.put(p.key, m.and ? [m, m.and] : [m], here.in(p.room)) : m.type === 'home.away' ? homes.away(p.key, m.id) : m.type === 'home.look' ? homes.look(p.key, m.id, m.look) : m.out !== undefined && !Number.isSafeInteger(m.out) ? 'invalid' : homes.fill(p.key, m.id, m.fish, m.out);
    if (why) return why;
    // Whoever sat on it is on their feet.
    if (m.type === 'home.put' || m.type === 'home.away') for (const q of here.in(p.room)) if (q.seat !== undefined && (placeOf(q.seat).id === m.id || (m.type === 'home.put' && placeOf(q.seat).id === m.and?.id))) q.seat = undefined;
    changed.add(p.key);
    this.#showHome(live, out, n);
    this.#things(live, out, p);
    return undefined;
  }

  /** Something from the Company Store: only there, only what it has today, and only at the price they saw. The act is stored with what it changed, so however
   * often it is asked, by whichever tab, it is paid for once. */
  #buy(live: Live, out: Output, p: Person, m: Extract<ClientMessage, { type: 'buy' }>, changed: Set<string>, erase: Set<string>): Refusal | undefined {
    const { homes } = live, { act, what } = m;
    if (!isGoods(what) || !Number.isSafeInteger(m.caps) || typeof act !== 'string') return 'invalid';
    const kind = 'buy:' + what, known = this.#known(live, p, act, kind, erase);
    if (known) return known;
    if (p.home === undefined) return 'closed';
    if (m.visit !== p.visit || p.room !== STORE.id) return 'elsewhere';
    if (!onSale(what, live.day) || COSTS[what] !== m.caps) return 'changed';
    if (this.#busyHands(live, p)) return 'too-fast';
    const why = homes.buy(p.key, what);
    if (why) return why;
    this.#reserve(live, p, act, kind);
    this.#did(live, p, changed, act, kind);
    if (what === 'standard') this.#putOut(live, out, p.home); // (the walls move: whoever is visiting waits outside)
    this.#things(live, out, p);
    return undefined;
  }

  /** One of today's finds, a piece made at the workbench, or mushrooms: from beside it, and out of or into what is theirs alone. A find and a bed have a day, and
   * a piece is one act like a purchase, so none of them is ever done twice. */
  #craft(live: Live, out: Output, p: Person, m: Extract<ClientMessage, { type: 'find' | 'craft' | 'bed.plant' | 'bed.pick' }>, changed: Set<string>, erase: Set<string>): Refusal | undefined {
    const { homes, day } = live, at = (what: typeof BENCH | typeof TUB) => (p.room !== what.room ? 'elsewhere' : isAt(what, p) ? undefined : 'too-far');
    if (m.type === 'craft') {
      const { act, what } = m;
      if (!isCrafted(what) || typeof act !== 'string' || typeof m.clean !== 'boolean') return 'invalid';
      const kind = 'craft:' + what, known = this.#known(live, p, act, kind, erase);
      if (known) return known;
      if (p.home === undefined) return 'closed';
      if (m.visit !== p.visit) return 'elsewhere';
      const why = at(BENCH) ?? (this.#busyHands(live, p) ? 'too-fast' : homes.make(p.key, what, m.clean));
      if (why) return why;
      this.#reserve(live, p, act, kind);
      this.#did(live, p, changed, act, kind);
    } else {
      if (p.home === undefined) return 'closed';
      if (m.type === 'find' && ![m.day, m.n].every(Number.isSafeInteger)) return 'invalid';
      if (m.type === 'bed.pick' && !Number.isSafeInteger(m.planted)) return 'invalid';
      const why = m.type === 'find' ? homes.find(p.key, m.day, m.n, day, (f) => (f.room !== p.room ? 'elsewhere' : near(f, p, HANDY.find) ? undefined : 'too-far'))
        : at(TUB) ?? (this.#busyHands(live, p) ? 'too-fast' : m.type === 'bed.plant' ? homes.plant(p.key, day) : homes.harvest(p.key, m.planted, day));
      if (why) return why;
      changed.add(p.key);
    }
    this.#salvage(live, out, p);
    if (m.type === 'craft' || m.type === 'bed.pick') this.#things(live, out, p);
    return undefined;
  }

  // ---------- what a browser asked for ----------

  #message(live: Live, out: Output, p: Person, raw: unknown, changed: Set<string>, erase: Set<string>) {
    // Fields are only trusted once checked below, whatever the type says.
    const m = raw as ClientMessage;
    const seq = m && typeof m === 'object' ? m.seq : undefined;
    if (!Number.isSafeInteger(seq) || seq! < 1) return this.#tell(out, p, { type: 'refused', seq: 0, why: 'invalid' });
    const why = seq! <= p.seq ? 'repeated' : this.#ask(live, out, p, m, changed, erase);
    p.seq = Math.max(p.seq, seq!);
    if (why) this.#tell(out, p, { type: 'refused', seq: seq!, why, at: m.type === 'move' || m.type === 'door' ? { x: p.x, y: p.y } : undefined });
  }

  /** One cast, from the page's word to the answer. A catch is stored with the tick it is landed in, before he hears of it. */
  #fish(live: Live, out: Output, p: Person, m: Extract<ClientMessage, { cast: number }>, changed: Set<string>): Refusal | undefined {
    const { cast: n } = m, { tick } = live.sim;
    if (!Number.isSafeInteger(n) || n < 1) return 'invalid';
    switch (m.type) {
      case 'fish.cast': {
        const line = cast(p, n, tick, coreAt(live.at, ROUND.real).now, this.options.chance ?? Math.random);
        if (typeof line === 'string') return line;
        // (Its length only roughly: what's under a float is hard to tell.)
        const { wait, bite, reel, pulls, occupant } = line, shadow = Math.max(10, Math.round(line.cm / 10) * 10);
        this.#tell(out, p, { type: 'fish.line', cast: n, wait, bite, reel, shadow, pulls, occupant });
        return;
      }
      case 'fish.strike': {
        const fish = strike(p, n, tick);
        if (typeof fish === 'string') return fish;
        this.#tell(out, p, { type: 'fish.on', cast: n, kind: fish.kind, cm: fish.cm });
        return;
      }
      case 'fish.land': {
        const got = land(p, n, tick, (kind, mm) => {
          const count = live.creel.add(p.key, kind, mm), id = p.permanent ? live.homes.caught(p.key, kind, mm) : undefined;
          return { ...count, ...(p.permanent && { put: id === undefined ? 'back' as const : 'kept' as const }), id };
        });
        if (typeof got === 'string') return got;
        if (got.fresh && p.permanent) changed.add(p.key);
        this.#tell(out, p, { type: 'fish.card', cast: n, ...got.card });
        return;
      }
      case 'fish.miss': return miss(p, n, tick);
      case 'fish.swim':
        if (!swims(p, n)) return 'elsewhere';
        this.#tellRoom(live, out, { type: 'swim', room: p.room }, p);
        return;
    }
  }

  #ask(live: Live, out: Output, p: Person, m: ClientMessage, changed: Set<string>, erase: Set<string>): Refusal | undefined {
    const { sim, here, desk } = live, tell = this.#teller(out);
    const act = 'act' in m ? m.act : undefined;
    if (act !== undefined && (typeof act !== 'string' || !ACT.test(act))) return 'invalid';
    // Everything that happens in a room is for this visit only.
    if ((m.type === 'approach' || m.type === 'talk.request' || m.type === 'talk.leave' || m.type === 'bell' || m.type === 'surface' || m.type === 'find' || m.type === 'bed.plant' || m.type === 'bed.pick' || (typeof m.type === 'string' && (m.type.startsWith('fish.') || (m.type.startsWith('home.') && m.type !== 'home.name')))) && (m as { visit?: number }).visit !== p.visit) return 'elsewhere';
    switch (m.type) {
      case 'morale': {
        if (m.visit !== p.visit) return 'elsewhere';
        if (!isChoice(m.code) || Object.keys(m).length !== 4) return 'invalid';
        const limit = p.morale ??= new Cooldown();
        if (limit.remaining(m.code, this.#now)) return 'too-fast';
        limit.mark(m.code, this.#now);
        this.#tellRoom(live, out, { type: 'morale', room: p.room, id: p.id, code: m.code });
        return;
      }
      case 'move':
        if (m.visit !== p.visit) return 'elsewhere';
        if (!DIRS.includes(m.facing) || typeof m.moving !== 'boolean') return 'invalid';
        if (m.seat !== undefined && (!Number.isSafeInteger(m.seat) || m.moving)) return 'invalid'; // (nobody walks sitting)
        {
          const why = here.move(p, { x: m.x, y: m.y }, m.facing, m.moving, m.seat);
          if (!why) { p.moved = m.seq; stepped(p); }
          return why;
        }
      case 'door': {
        if (m.visit !== p.visit) return 'elsewhere';
        // One room a pass: every stay is told, and shown, before the next.
        if (p.placedIn === this.#passes) return 'too-fast';
        // The step that led to this door wasn't accepted, so neither is the door.
        if (m.after !== undefined && m.after !== p.moved) return 'too-far';
        const way = through(p.room, m.to, p);
        if (typeof way === 'string') return way;
        this.#go(live, out, p, way.room, way.at, m.seq, true);
        return;
      }
      case 'travel': {
        if (m.visit !== undefined && m.visit !== p.visit) return 'elsewhere';
        if (m.by !== undefined && m.by !== 'lift' && m.by !== 'door') return 'invalid';
        if (typeof m.to !== 'string' || !(parse(m.to) ? live.homes.has(m.to) : onTheMap(m.to))) return 'closed';
        if (m.to === p.room) return 'repeated';
        if (p.travelledAt !== undefined && sim.tick - p.travelledAt < (m.by === 'door' ? AGAIN : REST_BETWEEN_JOURNEYS)) return 'too-fast';
        if (p.placedIn === this.#passes) return 'too-fast';
        const by = m.by === 'door' ? this.#by(live, p, m.to) : undefined;
        if (typeof by === 'string') return by;
        const way = m.by === 'lift' ? byLift(p.room, m.to, p, (room) => here.in(room)) : { room: m.to, at: by ?? inRoom(m.to, here.in(m.to), live.homes.ground(m.to)) };
        if (typeof way === 'string') return way;
        p.travelledAt = sim.tick;
        this.#go(live, out, p, way.room, way.at, m.seq);
        return;
      }
      case 'approach': {
        const { npc } = m;
        if (npc === null) { this.#leaveBe(live, p); return; }
        if (!isStaff(npc) && npc !== 'doris') return 'invalid';
        if (!this.#within(live, p, npc, REACH.approach)) return 'too-far';
        const occupied = npc === 'doris' ? !!sim.greeting || (desk.held && !desk.talking(p))
          : sim.community.residents.some((r) => r.role.id === npc && (r.facing || r.route.speaking));
        if (occupied || sim.tick < (live.rest.get(npc) ?? 0) || [...here.all].some((q) => q.approach?.npc === npc)) return 'busy';
        this.#leaveBe(live, p);
        p.approach = { npc, until: sim.tick + APPROACH };
        live.asking.set(npc, p);
        return;
      }
      case 'talk.request': {
        const { npc } = m;
        if (npc === 'doris') {
          const why = desk.request(tell, p, m.seq, sim.tick);
          if (!why) this.#leaveBe(live, p);
          return why;
        }
        if (!isStaff(npc) || act === undefined) return 'invalid';
        const what = 'staff:' + npc, known = this.#known(live, p, act, what, erase);
        if (known) return known;
        if (!this.#within(live, p, npc, REACH.staff)) return 'too-far';
        const line = sim.talk(npc, p.key);
        if (line === undefined) return 'busy';
        this.#reserve(live, p, act, what);
        this.#leaveBe(live, p);
        live.asking.set(npc, p);
        this.#did(live, p, changed, act, what);
        this.#tell(out, p, { type: 'answer', seq: m.seq, act, npc, line });
        return;
      }
      case 'talk.say': {
        if (typeof m.text !== 'string' || !m.text.trim() || m.text.length > LONGEST || act === undefined) return 'invalid';
        return desk.say(tell, p, { conv: m.conv, turn: m.turn, retry: m.retry, act, text: m.text }, sim.tick,
          () => this.#known(live, p, act, 'doris', erase), () => this.#reserve(live, p, act, 'doris'));
      }
      case 'talk.leave': return desk.leave(tell, p);
      case 'talk.accept': return desk.accept(tell, p, m.offer, m.seq, sim.tick);
      case 'talk.pass': return desk.pass(tell, p, m.offer);
      case 'talk.heard': return desk.heard(p, m.conv, m.turn);
      case 'talk.end': return desk.end(tell, p, m.conv, sim.tick);
      case 'bell': {
        if (p.room !== 'lobby' || !near(p, BELL, REACH.bell)) return 'too-far';
        const rung = desk.held ? 'busy' : sim.ring();
        if (rung === 'busy') return 'busy';
        this.#tell(out, p, { type: 'bell', seq: m.seq, called: rung === 'called' });
        return;
      }
      case 'surface': {
        if (typeof m.open !== 'boolean') return 'invalid';
        if (p.room !== 'lobby' || !near(p, { x: Math.max(DOOR.from, Math.min(DOOR.to, p.x)), y: DOOR.y }, DOOR.reach)) return 'too-far';
        if (m.open === live.surface.open) return; // two at once, both for the same: it's done
        if (sim.tick - live.surface.at < DOOR.rest) return 'busy';
        live.surface = { open: m.open, at: sim.tick };
        return;
      }
      case 'fish.rod':
        if (typeof m.on !== 'boolean') return 'invalid';
        if (m.on) return takeUp(p, here.in(p.room));
        p.rod = undefined;
        return;
      case 'fish.cast': case 'fish.strike': case 'fish.miss': case 'fish.land': case 'fish.swim': return this.#fish(live, out, p, m, changed);
      case 'fish.book': tell(p, { type: 'fish.book', kept: p.permanent, all: live.creel.of(p.key) }); return;
      case 'home.put': case 'home.away': case 'home.fill': case 'home.look': return this.#arrange(live, out, p, m, changed);
      case 'home.lamp': case 'home.open': {
        const at = parse(p.room);
        if (at?.is !== 'home') return 'elsewhere';
        const on = m.type === 'home.open' ? m.open : m.on;
        if (!Number.isSafeInteger(m.id) || typeof on !== 'boolean') return 'invalid';
        if (p.lampAt !== undefined && sim.tick - p.lampAt < AGAIN) return 'too-fast';
        const why = m.type === 'home.open' ? live.homes.lid(at.n, m.id, on) : live.homes.light(at.n, m.id, on);
        if (why) return why;
        p.lampAt = sim.tick;
        // (Stored with whatever else of theirs is next. If a guest leaves a light on, that isn't worth a write.)
        if (at.n === p.home && !this.#busyHands(live, p)) changed.add(p.key);
        this.#showHome(live, out, at.n);
        return;
      }
      case 'home.bottle': {
        const at = parse(p.room);
        if (at?.is !== 'home') return 'elsewhere';
        if (!Number.isSafeInteger(m.id) || !live.homes.cooler(at.n, m.id, p)) return 'too-far';
        if (p.bottleAt !== undefined && sim.tick - p.bottleAt < THIRST) return 'too-fast';
        p.bottleAt = sim.tick;
        this.#tellRoom(live, out, { type: 'bottle', room: p.room, id: p.id, from: m.id });
        return;
      }
      case 'buy': return this.#buy(live, out, p, m, changed, erase);
      case 'find': case 'craft': case 'bed.plant': case 'bed.pick': return this.#craft(live, out, p, m, changed, erase);
      case 'things.sell': {
        if (!Array.isArray(m.ids) || !m.ids.length || m.ids.length > MOST.fish || !m.ids.every((id) => Number.isSafeInteger(id) && id > 0) || !Number.isSafeInteger(m.caps)) return 'invalid';
        if (p.home === undefined) return 'closed';
        if (this.#busyHands(live, p)) return 'too-fast';
        const why = live.homes.sell(p.key, m.ids, m.caps);
        if (why) return why;
        changed.add(p.key);
        this.#things(live, out, p);
        return;
      }
      case 'things': if (p.home === undefined) return 'closed'; this.#things(live, out, p); return;
      case 'things.free': {
        if (!Number.isSafeInteger(m.id)) return 'invalid';
        if (p.home === undefined) return 'closed';
        if (this.#busyHands(live, p)) return 'too-fast';
        const why = live.homes.free(p.key, m.id);
        if (why) return why;
        changed.add(p.key);
        this.#things(live, out, p);
        return;
      }
      case 'home.name': {
        if (typeof m.on !== 'boolean') return 'invalid';
        if (p.home === undefined || (m.on && p.name === undefined)) return 'closed';
        if (this.#busyHands(live, p)) return 'too-fast';
        if (live.homes.name(p.key, m.on ? p.name : undefined)) { changed.add(p.key); this.#showHome(live, out, p.home); this.#showWing(live, out, p.home); }
        this.#things(live, out, p);
        return;
      }
      case 'homes': tell(p, { type: 'homes', last: live.homes.last, names: live.homes.names(NAMES) }); return;
      default: return 'invalid';
    }
  }
}
