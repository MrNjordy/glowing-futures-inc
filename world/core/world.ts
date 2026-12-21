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
import { ROOMS } from '../../bunker/src/roomData';
import { choices } from '../../bunker/src/employeeData';
import type { PreparedReply } from '../../bunker/src/dorisMemory';
import type { ClientMessage, ClockMessage, FrameActor, Look, Npc, PrivateMessage, Refusal, RoomMessage, RoomView, StaffId } from '../protocol';
import { calendar, seconds, Ticker, type Cycle } from './clock';
import { byLift, GRACE, onTheMap, Presence, REST_BETWEEN_JOURNEYS, through, type Person } from './presence';
import { Damaged, join, SCHEMA, split, type EventRow, type Receipt, type Store } from './store';
import { framed, roomView, spoken } from './view';

const SAVE_EVERY = seconds(60);
const IDLE = seconds(90);                      // a conversation nobody is having
const APPROACH = seconds(1);                   // as long as the simulation lets anyone hold a colleague
const REST = seconds(5);                       // and then they are left to get on
const REACH = { staff: 1.85, doris: 3, approach: 3, bell: 1.85 }; // tiles, half a tile more than on screen
const BELL = { x: 4.9, y: 9.15 };              // on the reception desk (bunker/src/reception.ts)
const TRY_AGAIN = 1000;                        // ms between tries while storage is unreachable
const LONGEST = 180;                           // characters in one turn with Doris
const ACT = /^[A-Za-z0-9_-]{1,64}$/;            // an act's name: opaque, never what was said

const STAFF: readonly StaffId[] = ['bea', 'len', 'kit'];
const spawn = (room: Person['room']) => ({ ...ROOMS[room].spawn });
const isStaff = (npc: unknown): npc is StaffId => STAFF.includes(npc as StaffId);

/** What a server can hand in. Plain data, so a run can be recorded and played again.
 * `conn` is the server's own name for a connection, never used twice. `key` is an opaque
 * internal ID it has already verified: never a wallet, never sent to a browser. */
export type Input =
  | { type: 'join'; conn: string; key: string; permanent: boolean; look: Look }
  /** `occupation`: the one being taken back, from the `welcome` that began it. Over, and this is
   * answered `gone`, whoever is here under that key by then. */
  | { type: 'resume'; conn: string; key: string; permanent: boolean; occupation?: number }
  | { type: 'lost'; conn: string }
  | { type: 'leave'; conn: string }
  | { type: 'message'; conn: string; message: unknown }
  | { type: 'erase'; key: string };

/** `occupation`: with a `welcome`, for the server alone. */
export type Delivery = { conn: string; visit?: number; occupation?: number; message: PrivateMessage | RoomMessage | ClockMessage };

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
  /** Ticks before Doris answers, standing in for whoever writes her replies. */
  replyTicks?: number;
  /** Called with every input as it is applied, and the tick it comes before. Inputs hold
   * what people said to Doris: for tests only, never on real traffic. */
  record?: (tick: number, input: Input, at: number) => void;
};

type Talk = {
  conv: number; person: Person; activeAt: number;
  said?: { text: string; act: string };
  reply?: { prepared: PreparedReply; due: number; act: string };
};

/** Everything that is lost when a world is dropped. */
type Live = {
  sim: Simulation; here: Presence; revision: number; savedAt: number;
  /** Acts under way, not stored yet, by employee. A session employee's stay here until they go. */
  acts: Map<string, Map<string, string>>;
  /** Acts done in this tick, stored with it. */
  receipts: Receipt[];
  talk?: Talk; talks: number;
  rest: Map<Npc, number>;
  asking: Map<Npc, Person>;
  said: Map<Npc, string>;
};

const empty = (): Output => ({ private: [], room: [], all: [], deliver: [], events: [], erased: [] });
const message = (e: unknown) => (e instanceof Error ? e.message : String(e));
// Two families of key, so nothing kept can ever come from a session, whatever the server passes.
const internal = (key: string, permanent: boolean) => (permanent ? 'p:' : 's:') + key;
const kept = (key: string) => key.startsWith('p:');
const near = (a: { x: number; y: number }, b: { x: number; y: number }, reach: number) => Math.hypot(a.x - b.x, a.y - b.y) <= reach;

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
    if (saved) world.#load(saved, options.expect);
    else {
      if (options.expect !== undefined) throw new Damaged('That world is not in this storage');
      const sim = new Simulation(), row = { id: options.ids(), schema: SCHEMA, revision: 1, data: split(sim.save(kept)).world };
      store.commit({ after: 0, world: row, people: [], receipts: [], erase: [] });
      world.#start(sim, row.id, 1);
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
  frame(room: string): { tick: number; actors: FrameActor[] } | undefined {
    const live = this.#live;
    return live && { tick: live.sim.tick, actors: framed(live.sim, this.#view(live, room)) };
  }

  /** Where a connection's employee is, and how far the world has got with what they sent. */
  where(conn: string) {
    const p = this.#live?.here.on(conn);
    return p && { room: p.room as string, visit: p.visit, seq: p.seq, moved: p.moved, x: p.x, y: p.y };
  }
  /** An employee's occupation, connected or within their grace. Undefined: they aren't here. */
  occupation(key: string, permanent: boolean) { return this.#live?.here.get(internal(key, permanent))?.occupation; }

  #view(live: Live, room: string): RoomView {
    const asking = new Map([...live.asking].filter(([npc, p]) => p.room === room && live.here.get(p.key) === p
      && (npc !== 'doris' || p.approach?.npc === 'doris')));
    return roomView(live.sim, live.here.in(room), { listener: live.talk?.person, asking }, room);
  }

  /** What the staff and Doris remember of one employee. For the character rules, never a client. */
  recall(key: string, permanent: boolean) { return this.#live?.sim.recall(internal(key, permanent)); }

  /** Save and stop. False if the last write failed: the previous one still holds. */
  close() {
    if (this.#closed) return false;
    this.#closed = true;
    try {
      if (!this.#live) return false;
      this.#commit(this.#live, new Set(), new Set());
      return true;
    } catch (e) {
      this.options.log?.({ type: 'tick-failed', error: message(e) });
      return false;
    } finally { this.#live = undefined; this.#queue = []; }
  }

  // ---------- loading and storing ----------

  #start(sim: Simulation, id: string, revision: number) {
    this.#id = id;
    this.#ticker = new Ticker(); // resumes where it stopped: nothing to catch up
    this.#live = { sim, here: new Presence(), revision, savedAt: sim.tick, acts: new Map(), receipts: [], talks: 0, rest: new Map(), asking: new Map(),
      said: new Map(spoken(sim).map(({ id, line }) => [id, line])) };
  }

  #load(saved: NonNullable<ReturnType<Store['load']>>, expected?: string) {
    const sim = Simulation.restore(join(saved, expected));
    this.#start(sim, saved.world.id, saved.world.revision);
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
    const rows = split(sim.save((key) => changed.has(key)));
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
  }

  /** Apply what came in, move everyone on, and store what changed. Returns what to tell. */
  #tick(live: Live, inputs: readonly { input: Input; at?: number }[], at: number): Output {
    const { sim, here } = live, mine = empty(), changed = new Set<string>(), erase = new Set<string>();
    here.tick();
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
    const result = sim.step({ visitors, listener: live.talk?.person.key });

    // Collected after every tick: an emote lasts one, and a pass runs several.
    for (const r of sim.community.residents) if (r.emote && !r.route.riding && EMOTES.includes(r.emote))
      this.#tellRoom(live, mine, { type: 'emote', room: r.route.room, id: r.role.id, emote: r.emote });
    for (const { id, room, line } of spoken(sim)) {
      if (line && line !== live.said.get(id)) this.#tellRoom(live, mine, { type: 'line', room, id, line });
      live.said.set(id, line);
    }
    this.#converse(live, mine, changed);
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

  /** Approaches and conversations that have run out, or been walked away from. */
  #upkeep(live: Live, out: Output) {
    const { sim, here, talk } = live;
    for (const p of here.all) if (p.approach && (sim.tick >= p.approach.until || !this.#within(live, p, p.approach.npc, REACH.approach + 1)))
      this.#leaveBe(live, p);
    if (!talk) return;
    if (!this.#within(live, talk.person, 'doris', REACH.doris + 0.5)) this.#endTalk(live, out, 'elsewhere');
    // Nobody is idle while their connection is lost: grace decides that.
    else if (talk.person.conn !== undefined && sim.tick - talk.activeAt >= IDLE) this.#endTalk(live, out, 'idle');
  }

  #converse(live: Live, out: Output, changed: Set<string>) {
    const { sim, talk } = live;
    if (!talk) return;
    const { person: p, said } = talk;
    if (said) {
      const prepared = sim.prepare(p.key, said.text);
      if (prepared) {
        talk.reply = { prepared, due: sim.tick + (this.options.replyTicks ?? 0), act: said.act };
        talk.said = undefined;
      }
    }
    const { reply } = talk;
    if (!reply || sim.tick < reply.due) return;
    talk.reply = undefined;
    talk.activeAt = sim.tick;
    if (!sim.complete(p.key, reply.prepared)) return;
    this.#did(live, p, changed, reply.act, 'doris');
    this.#tell(out, p, { type: 'talk.reply', conv: talk.conv, act: reply.act, line: reply.prepared.line });
  }

  // ---------- people ----------

  #tell(out: Output, p: Person, message: PrivateMessage, occupation?: number) {
    if (p.conn === undefined) return;
    out.private.push({ conn: p.conn, message });
    out.deliver.push({ conn: p.conn, visit: p.visit, occupation, message });
  }
  /** To everyone in that room at this moment, but the one it is about. */
  #tellRoom(live: Live, out: Output, message: RoomMessage, but?: Person) {
    out.room.push(message);
    for (const p of live.here.in(message.room)) if (p !== but && p.conn !== undefined) out.deliver.push({ conn: p.conn, visit: p.visit, message });
  }

  #time(utc: number): ClockMessage { return { type: 'clock', ...calendar(utc, this.#cycle) }; }

  #greet(live: Live, out: Output, p: Person, utc: number) {
    const { type: _, ...clock } = this.#time(utc);
    this.#tell(out, p, { type: 'welcome', permanent: p.permanent, clock, conv: live.talk?.person === p ? live.talk.conv : undefined }, p.occupation);
    this.#place(out, p);
  }
  #place(out: Output, p: Person, seq?: number) {
    p.placedIn = this.#passes;
    this.#tell(out, p, { type: 'placed', room: p.room, visit: p.visit, self: p.id, x: p.x, y: p.y, seq });
  }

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
      const key = internal(input.key, true), p = here.get(key);
      if (p) { this.#tell(out, p, { type: 'gone' }); this.#remove(live, out, p); }
      sim.forget(key);
      live.acts.delete(key);
      changed.delete(key);
      live.receipts = live.receipts.filter((r) => r.person !== key); // acts done earlier in this tick
      erase.add(key);
      out.erased.push(input.key);
      return;
    }
    const { conn } = input, on = here.on(conn);
    const only = (message: PrivateMessage) => { out.private.push({ conn, message }); out.deliver.push({ conn, message }); };
    if (input.type === 'join' || input.type === 'resume') {
      const key = internal(input.key, input.permanent), p = here.get(key);
      if (on || (input.type === 'join' && p)) return only({ type: 'taken' });
      if (input.type === 'join') {
        const q = here.add({ key, permanent: input.permanent, look: safeLook(input.look), occupation: ++this.#occupations }, conn, this.options.ids(), 'lobby');
        this.#tellRoom(live, out, { type: 'joined', room: q.room, id: q.id }, q);
        return this.#greet(live, out, q, utc);
      }
      if (!p || (input.occupation !== undefined && input.occupation !== p.occupation)) return only({ type: 'gone' });
      this.#hush(live, p);
      this.#leaveBe(live, p);
      if (live.talk?.person === p) live.talk.activeAt = sim.tick; // back in time: the conversation goes on
      const old = here.connect(p, conn);
      if (old !== undefined) { const message = { type: 'replaced' } as const; out.private.push({ conn: old, message }); out.deliver.push({ conn: old, message }); }
      return this.#greet(live, out, p, utc);
    }
    if (!on) return input.type === 'message' ? only({ type: 'gone' }) : undefined;
    if (input.type === 'leave') { this.#tell(out, on, { type: 'gone' }); this.#remove(live, out, on); }
    else if (input.type === 'lost') { this.#hush(live, on); this.#leaveBe(live, on); here.lose(on, heard); }
    else this.#message(live, out, on, input.message, changed, erase);
  }

  /** Gone for good. A session employee is forgotten here; a permanent one is kept. */
  #remove(live: Live, out: Output, p: Person) {
    if (live.talk?.person === p) this.#endTalk(live, out, 'elsewhere');
    this.#leaveBe(live, p);
    live.here.remove(p);
    this.#tellRoom(live, out, { type: 'left', room: p.room, id: p.id });
    if (!p.permanent) { live.sim.forget(p.key); live.acts.delete(p.key); }
  }

  /** Drop the answer on its way, and free its act to be sent again. Doris goes on waiting for them. */
  #hush(live: Live, p: Person) {
    const talk = live.talk;
    if (talk?.person !== p) return;
    live.sim.cancel(p.key);
    const act = talk.said?.act ?? talk.reply?.act;
    if (act !== undefined) live.acts.get(p.key)?.delete(act);
    talk.said = talk.reply = undefined;
  }

  #endTalk(live: Live, out: Output, why: 'done' | 'idle' | 'elsewhere') {
    const { talk } = live;
    if (!talk) return;
    this.#hush(live, talk.person);
    this.#tell(out, talk.person, { type: 'talk.closed', conv: talk.conv, why });
    live.talk = undefined;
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
  #go(live: Live, out: Output, p: Person, room: Person['room'], at: { x: number; y: number }, seq: number) {
    if (live.talk?.person === p) this.#endTalk(live, out, 'elsewhere');
    this.#leaveBe(live, p);
    this.#tellRoom(live, out, { type: 'left', room: p.room, id: p.id }, p);
    live.here.arrive(p, this.options.ids(), room, at);
    this.#tellRoom(live, out, { type: 'joined', room, id: p.id }, p);
    this.#place(out, p, seq);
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

  #ask(live: Live, out: Output, p: Person, m: ClientMessage, changed: Set<string>, erase: Set<string>): Refusal | undefined {
    const { sim, here, talk } = live;
    const act = 'act' in m ? m.act : undefined;
    if (act !== undefined && (typeof act !== 'string' || !ACT.test(act))) return 'invalid';
    // Everything that happens in a room is for this visit only.
    if ((m.type === 'approach' || m.type === 'talk.request' || m.type === 'bell') && m.visit !== p.visit) return 'elsewhere';
    switch (m.type) {
      case 'move':
        if (m.visit !== p.visit) return 'elsewhere';
        if (!DIRS.includes(m.facing) || typeof m.moving !== 'boolean') return 'invalid';
        {
          const why = here.move(p, { x: m.x, y: m.y }, m.facing, m.moving);
          if (!why) p.moved = m.seq;
          return why;
        }
      case 'door': {
        if (m.visit !== p.visit) return 'elsewhere';
        // One room a pass: every stay is told, and shown, before the next.
        if (p.placedIn === this.#passes) return 'too-fast';
        // The step that led to this door wasn't accepted, so neither is the door.
        if (m.after !== undefined && m.after !== p.moved) return 'too-far';
        const way = through(p.room, m.to, p), { moving } = p;
        if (typeof way === 'string') return way;
        this.#go(live, out, p, way.room, way.at, m.seq);
        p.moving = moving; // still walking
        return;
      }
      case 'travel': {
        if (m.visit !== undefined && m.visit !== p.visit) return 'elsewhere';
        if (m.by !== undefined && m.by !== 'lift') return 'invalid';
        if (typeof m.to !== 'string' || !onTheMap(m.to)) return 'closed';
        if (m.to === p.room) return 'repeated';
        if (p.travelledAt !== undefined && sim.tick - p.travelledAt < REST_BETWEEN_JOURNEYS) return 'too-fast';
        if (p.placedIn === this.#passes) return 'too-fast';
        const way = m.by ? byLift(p.room, m.to, p) : { room: m.to, at: spawn(m.to) };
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
        const occupied = npc === 'doris' ? talk && talk.person !== p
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
          if (!this.#within(live, p, npc, REACH.doris)) return 'too-far';
          if (talk) return talk.person === p ? 'repeated' : 'busy';
          this.#leaveBe(live, p);
          live.talk = { conv: ++live.talks, person: p, activeAt: sim.tick };
          this.#tell(out, p, { type: 'talk.grant', seq: m.seq, conv: live.talk.conv });
          return;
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
        if (!talk || talk.person !== p || m.conv !== talk.conv) return 'elsewhere';
        if (typeof m.text !== 'string' || !m.text.trim() || m.text.length > LONGEST || act === undefined) return 'invalid';
        const known = this.#known(live, p, act, 'doris', erase);
        if (known) return known;
        if (talk.said || talk.reply) return 'busy';
        this.#reserve(live, p, act, 'doris');
        talk.said = { text: m.text, act };
        talk.activeAt = sim.tick;
        return;
      }
      case 'talk.end':
        if (!talk || talk.person !== p || m.conv !== talk.conv) return 'elsewhere';
        this.#endTalk(live, out, 'done');
        return;
      case 'bell': {
        if (p.room !== 'lobby' || !near(p, BELL, REACH.bell)) return 'too-far';
        const rung = talk ? 'busy' : sim.ring();
        if (rung === 'busy') return 'busy';
        this.#tell(out, p, { type: 'bell', seq: m.seq, called: rung === 'called' });
        return;
      }
      default: return 'invalid';
    }
  }
}
