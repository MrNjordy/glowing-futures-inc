// What is kept, and the only file that knows how a checkpoint is laid out.
//
// The world is one row, without anyone in it. Each permanent employee is a row of their
// own, written only when something about them changed. Everything one tick changed goes in
// one write, all or nothing. Session employees are never handed to this file.
//
// Schema 2 keeps Doris's notes in an employee's row, schema 3 also what they caught (creel.ts), schema 4 also their room and their things
// (homes.ts), schema 5 also what is in their bunker account and a larger room, and schema 6 also what they have found, made and planted, in the same
// place. An older world is the same without them:
// `upgrade`, which gives everybody a room and makes things of what they had caught. From schema 4 on everybody has one, and nothing in a row changes.
import type { Checkpoint } from '../../bunker/src/simulation';
import { basket, type Basket } from './creel';
import { crafted, home as isHome, movedIn, type Home } from './homes';
import { exactly, record, sound, whole, type Note } from './notes';

export const SCHEMA = 6;
const LAYOUT = 2; // the checkpoint version `split` and `join` understand

export type WorldRow = { id: string; schema: number; revision: number; data: string };
/** `revision`: the world's when this row was last written. Older is fine, newer is damage. */
export type PersonRow = { key: string; world: string; revision: number; data: string };
export type EventRow = { id: string; sequence: number; tick: number; at: number; data: string; witnesses: string[] };

export type Saved = { world: WorldRow; people: PersonRow[]; events: { count: number; first: number; last: number } };
/** One act an employee asked for, under the name they gave it. It is kept until they are
 * erased, so it can never be done again, however late it is sent. `what`: the kind of act,
 * never anything they said. */
export type Receipt = { person: string; act: string; what: string };
export type Write = {
  /** The revision this follows. If the store has moved on, the write is refused. 0: a new world. */
  after: number;
  world: WorldRow;
  people: PersonRow[];
  event?: EventRow;
  receipts: Receipt[];
  /** Employees to erase: their row, and their name on every stored event. */
  erase: string[];
};

/** Both calls finish before they return. `commit` stores all of a write or none of it; if
 * it throws, the caller can't know which, and must `load` to find out. */
export interface Store {
  load(): Saved | undefined;
  commit(write: Write): void;
  /** Whoever somebody else had erased since the last `load` or `commit` (server/node.ts, `erase`): out of the store
   * already, and to be forgotten by whoever has them in mind. `revision`: the store's own by now. */
  erased(): { revision: number; has(key: string): boolean } | undefined;
  /** What a stored act was, if this employee has done it. */
  receipt(person: string, act: string): string | undefined;
  /** The `data` of the event with that number. Never who was there. */
  event(sequence: number): string | undefined;
  /** Set a whole copy aside under this name, before the layout changes. Throws unless it is really there. */
  aside(name: string): void;
}

/** The stored world can't be trusted. Nothing is repaired or overwritten. */
export class Damaged extends Error { name = 'Damaged'; }

// ---------- the checkpoint's layout ----------

type Visits = Checkpoint['social']['visits'][number][1];
type History = Omit<Checkpoint['memory']['people'][number], 'key'>;
/** One employee: any part can be missing, not all of them. */
type Person = { visits?: Visits; doris?: History; notes?: readonly Note[]; fish?: Basket; home?: Home };

/** A checkpoint, Doris's notes, everybody's catches and their rooms as rows: the world without people, and one entry for each person in any. */
export function split(checkpoint: Checkpoint, notes: Iterable<readonly [string, readonly Note[]]> = [], fish: Iterable<readonly [string, Basket]> = [], homes: Iterable<readonly [string, Home]> = []) {
  if (checkpoint.version !== LAYOUT) throw new Damaged('Unknown checkpoint layout');
  const people = new Map<string, Person>();
  const of = (key: string) => { let p = people.get(key); if (!p) people.set(key, p = {}); return p; };
  for (const [key, visits] of checkpoint.social.visits) of(key).visits = visits;
  for (const { key, ...history } of checkpoint.memory.people) of(key).doris = history;
  for (const [key, list] of notes) of(key).notes = list;
  for (const [key, all] of fish) of(key).fish = all;
  for (const [key, h] of homes) of(key).home = h;
  const world: Checkpoint = { ...checkpoint,
    social: { ...checkpoint.social, visits: [] }, memory: { ...checkpoint.memory, people: [] } };
  return { world: JSON.stringify(world), people: new Map([...people].map(([key, p]) => [key, JSON.stringify(p)])) };
}

function parse(data: string, what: string) {
  let value: unknown;
  try { value = JSON.parse(data); } catch { /* below */ }
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Damaged(`Unreadable ${what}`);
  return value;
}

/** The rows as one checkpoint and the rest again, joined by key, after checking that they belong
 * together. The simulation checks the rest when it restores it. `schema`: the one it has to be in. */
export function join({ world, people, events }: Saved, expected?: string, schema = SCHEMA): { checkpoint: Checkpoint; notes: [string, readonly Note[]][]; fish: [string, Basket][]; homes: [string, Home][] } {
  if (world.schema !== schema) throw new Damaged('Unknown storage schema');
  if (!world.id || (expected !== undefined && world.id !== expected)) throw new Damaged('Not this world');
  if (!whole(world.revision) || world.revision < 1) throw new Damaged('Invalid revision');
  const checkpoint = parse(world.data, 'world') as Checkpoint;
  if (checkpoint.version !== LAYOUT) throw new Damaged('Unknown checkpoint layout');
  const { social, memory } = checkpoint;
  if (!Array.isArray(social?.visits) || !Array.isArray(memory?.people)) throw new Damaged('Unreadable world');
  if (social.visits.length || memory.people.length) throw new Damaged('People stored inside the world');
  // Every completed exchange is stored with its event, so the numbers run without a gap.
  // Numbers are unique, so as many as the last, starting at 1, is every one from 1 to the last:
  // any report in that range exists.
  if (!whole(social.sequence) || events.count !== social.sequence || events.last !== social.sequence ||
      (events.count > 0 && events.first !== 1))
    throw new Damaged('Events and world disagree');

  const seen = new Set<string>(), notes: [string, readonly Note[]][] = [], fish: [string, Basket][] = [], homes: [string, Home][] = [], doors = new Set<number>();
  for (const row of people) {
    if (typeof row.key !== 'string' || !/^p:./.test(row.key)) throw new Damaged('Not a permanent employee');
    if (seen.has(row.key)) throw new Damaged('Duplicate employee');
    seen.add(row.key);
    if (row.world !== world.id) throw new Damaged('An employee from another world');
    if (!whole(row.revision) || row.revision < 1 || row.revision > world.revision) throw new Damaged('An employee newer than the world');
    const p = person(parse(row.data, 'employee'), social.sequence, schema);
    if (p.visits) social.visits.push([row.key, p.visits]);
    if (p.doris) memory.people.push({ ...p.doris, key: row.key });
    if (p.notes) notes.push([row.key, p.notes]);
    if (p.fish) fish.push([row.key, p.fish]);
    if (p.home) { if (doors.has(p.home.n)) throw new Damaged('Two employees in one room'); doors.add(p.home.n); homes.push([row.key, p.home]); }
  }
  return { checkpoint, notes, fish, homes };
}

/** What makes an older world one of today's. Undefined: it is one. Everybody in it gets a room, once, and all they had is still in
 * their row. Check the world (`join`, in its own schema) and set a copy aside before writing this. */
export function upgrade({ world, people }: Saved): Write | undefined {
  if (![1, 2, 3, 4, 5].includes(world.schema)) return undefined;
  const revision = world.revision + 1;
  if (world.schema >= 4) return { after: world.revision, world: { ...world, schema: SCHEMA, revision }, people: [], receipts: [], erase: [] };
  const rows = [...people].sort((a, b) => (a.key < b.key ? -1 : 1)).map((row, i) => { const p = parse(row.data, 'employee') as Person; return { ...row, revision, data: JSON.stringify({ ...p, home: movedIn(i + 1, p.fish) }) }; });
  return { after: world.revision, world: { ...world, schema: SCHEMA, revision }, people: rows, receipts: [], erase: [] };
}

// Every field that is there must be whole and right: a damaged part is never taken for a missing one.
const STAFF = ['bea', 'len', 'kit'] as const;
const SUBJECTS = [...STAFF, 'staff'];
const BOND = ['familiarity', 'affection', 'trust', 'respect', 'attraction', 'gratitude', 'resentment', 'curiosity', 'discretion'];

function person(p: object, sequence: number, schema: number): Person {
  const { visits, doris, notes, fish, home } = p as Record<string, unknown>;
  const fields = Object.keys(p);
  if (!fields.length || !fields.every((f) => f === 'visits' || f === 'doris' || (f === 'notes' && schema > 1) || (f === 'fish' && schema > 2) || (f === 'home' && schema > 3))) throw new Damaged('Unreadable employee');
  if ('visits' in p && !(record(visits) && exactly(visits, STAFF) && STAFF.every((s) => whole(visits[s]))))
    throw new Damaged('Unreadable visits');
  if ('doris' in p) {
    if (!record(doris) || !exactly(doris, ['bond', 'last'])) throw new Damaged('Unreadable memories');
    const { bond, last } = doris;
    if (!record(bond) || !exactly(bond, BOND) || !BOND.every((n) => Number.isSafeInteger(bond[n]))) throw new Damaged('Unreadable bond');
    if (!Array.isArray(last) || new Set(last.map((l) => Array.isArray(l) && l[0])).size !== last.length ||
        !last.every((l) => Array.isArray(l) && l.length === 2 && SUBJECTS.includes(l[0]) && whole(l[1])))
      throw new Damaged('Unreadable memories');
    if (last.some(([, id]) => id > sequence)) throw new Damaged('A memory of a report that never happened');
  }
  if ('notes' in p && !sound(notes)) throw new Damaged('Unreadable notes');
  if ('fish' in p && !basket(fish)) throw new Damaged('Unreadable catches');
  if ('home' in p && (!isHome(home) || (schema < 5 && ('caps' in home || 'as' in home)) || (schema < 6 && crafted(home)))) throw new Damaged('Unreadable room');
  return p as Person;
}

// ---------- storage in memory ----------

type Tables = { world?: WorldRow; people: Map<string, PersonRow>; events: Map<string, EventRow>; receipts: Map<string, string> };
const receiptKey = (person: string, act: string) => JSON.stringify([person, act]);

/** For tests and quick local runs. It outlives a World, not the process. */
export class MemoryStore implements Store {
  #tables: Tables = { people: new Map(), events: new Map(), receipts: new Map() };
  /** What was set aside, by name. */
  readonly copies = new Map<string, Saved>();

  load(): Saved | undefined {
    const { world, people, events } = this.#tables, numbers = [...events.values()].map((e) => e.sequence);
    return world && structured({ world, people: [...people.values()],
      events: { count: events.size, first: numbers.length ? Math.min(...numbers) : 0, last: Math.max(0, ...numbers) } });
  }

  aside(name: string) {
    const all = this.load();
    if (!all) throw new Error('Nothing to set aside');
    this.copies.set(name, all);
  }

  /** Nobody else can get at it. */
  erased() { return undefined; }

  event(sequence: number) {
    for (const e of this.#tables.events.values()) if (e.sequence === sequence) return e.data;
    return undefined;
  }

  receipt(person: string, act: string) {
    return this.#tables.receipts.get(receiptKey(person, act));
  }

  commit(write: Write) {
    const { world, people, events, receipts } = this.#tables;
    if ((world?.revision ?? 0) !== write.after || (world && world.id !== write.world.id)) throw new Error('The store has moved on');
    // Build the next state beside this one. Nothing shows until the last line.
    const next: Tables = { world, people: new Map(people), events: new Map(events), receipts: new Map(receipts) };
    for (const step of steps(write)) this.apply(next, step);
    this.#tables = next;
  }

  /** One step of a write. */
  protected apply(next: Tables, step: Step) {
    switch (step.put) {
      case 'world': next.world = structured(step.row); break;
      case 'person': next.people.set(step.row.key, structured(step.row)); break;
      case 'event':
        if (next.events.has(step.row.id)) throw new Error('That event is already stored');
        next.events.set(step.row.id, structured(step.row));
        break;
      case 'receipt':
        if (next.receipts.has(receiptKey(step.row.person, step.row.act))) throw new Error('That act is already stored');
        next.receipts.set(receiptKey(step.row.person, step.row.act), step.row.what);
        break;
      case 'erase':
        next.people.delete(step.key);
        for (const key of next.receipts.keys()) if (JSON.parse(key)[0] === step.key) next.receipts.delete(key);
        for (const [id, e] of next.events) if (e.witnesses.includes(step.key))
          next.events.set(id, { ...e, witnesses: e.witnesses.filter((w) => w !== step.key) });
    }
  }

  /** Every stored event, oldest first (for tests and tools). */
  events() { return structured([...this.#tables.events.values()].sort((a, b) => a.sequence - b.sequence)); }
}

export type Step =
  | { put: 'world'; row: WorldRow } | { put: 'person'; row: PersonRow }
  | { put: 'event'; row: EventRow } | { put: 'receipt'; row: Receipt } | { put: 'erase'; key: string };

/** A write, step by step, in the order both storages apply it. */
export function steps({ world, people, event, receipts, erase }: Write): Step[] {
  return [
    // Erased first: someone can come back as a new employee within the same tick.
    ...erase.map((key) => ({ put: 'erase' as const, key })),
    ...(event ? [{ put: 'event' as const, row: event }] : []),
    ...people.map((row) => ({ put: 'person' as const, row })),
    ...receipts.map((row) => ({ put: 'receipt' as const, row })),
    { put: 'world', row: world },
  ];
}

const structured = <T>(value: T): T => JSON.parse(JSON.stringify(value));
