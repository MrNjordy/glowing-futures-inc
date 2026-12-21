// What is kept, and the only file that knows how a checkpoint is laid out.
//
// The world is one row, without anyone in it. Each permanent employee is a row of their
// own, written only when something about them changed. Everything one tick changed goes in
// one write, all or nothing. Session employees are never handed to this file.
import type { Checkpoint } from '../../bunker/src/simulation';

export const SCHEMA = 1;
const LAYOUT = 2; // the checkpoint version `split` and `join` understand

export type WorldRow = { id: string; schema: number; revision: number; data: string };
/** `revision`: the world's when this row was last written. Older is fine, newer is damage. */
export type PersonRow = { key: string; world: string; revision: number; data: string };
export type EventRow = { id: string; sequence: number; tick: number; at: number; data: string; witnesses: string[] };

export type Saved = { world: WorldRow; people: PersonRow[]; events: { count: number; last: number } };
export type Write = {
  /** The revision this follows. If the store has moved on, the write is refused. 0: a new world. */
  after: number;
  world: WorldRow;
  people: PersonRow[];
  event?: EventRow;
  /** Employees to erase: their row, and their name on every stored event. */
  erase: string[];
};

/** Both calls finish before they return. `commit` stores all of a write or none of it; if
 * it throws, the caller can't know which, and must `load` to find out. */
export interface Store {
  load(): Saved | undefined;
  commit(write: Write): void;
}

/** The stored world can't be trusted. Nothing is repaired or overwritten. */
export class Damaged extends Error { name = 'Damaged'; }

// ---------- the checkpoint's layout ----------

type Visits = Checkpoint['social']['visits'][number][1];
type History = Omit<Checkpoint['memory']['people'][number], 'key'>;
/** One employee: either half can be missing. `done`: the last acts they asked for once. */
type Person = { visits?: Visits; doris?: History; done?: string[] };

export const DONE_KEPT = 8;

/** A checkpoint as rows: the world without people, and one entry for each person in it. */
export function split(checkpoint: Checkpoint, done: ReadonlyMap<string, readonly string[]> = new Map()) {
  if (checkpoint.version !== LAYOUT) throw new Damaged('Unknown checkpoint layout');
  const people = new Map<string, Person>();
  const of = (key: string) => { let p = people.get(key); if (!p) people.set(key, p = {}); return p; };
  for (const [key, visits] of checkpoint.social.visits) of(key).visits = visits;
  for (const { key, ...history } of checkpoint.memory.people) of(key).doris = history;
  for (const [key, acts] of done) if (acts.length) of(key).done = acts.slice(-DONE_KEPT);
  const world: Checkpoint = { ...checkpoint,
    social: { ...checkpoint.social, visits: [] }, memory: { ...checkpoint.memory, people: [] } };
  return { world: JSON.stringify(world), people: new Map([...people].map(([key, p]) => [key, JSON.stringify(p)])) };
}

const whole = (n: unknown): n is number => Number.isSafeInteger(n) && (n as number) >= 0;
function parse(data: string, what: string) {
  let value: unknown;
  try { value = JSON.parse(data); } catch { /* below */ }
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Damaged(`Unreadable ${what}`);
  return value;
}

/** The rows as one checkpoint again, joined by key, after checking that they belong
 * together. The simulation checks the rest when it restores it. */
export function join({ world, people, events }: Saved, expected?: string) {
  if (world.schema !== SCHEMA) throw new Damaged('Unknown storage schema');
  if (!world.id || (expected !== undefined && world.id !== expected)) throw new Damaged('Not this world');
  if (!whole(world.revision) || world.revision < 1) throw new Damaged('Invalid revision');
  const checkpoint = parse(world.data, 'world') as Checkpoint;
  if (checkpoint.version !== LAYOUT) throw new Damaged('Unknown checkpoint layout');
  const { social, memory } = checkpoint;
  if (!Array.isArray(social?.visits) || !Array.isArray(memory?.people)) throw new Damaged('Unreadable world');
  if (social.visits.length || memory.people.length) throw new Damaged('People stored inside the world');
  // Every completed exchange is stored with its event, so the numbers run without a gap.
  // That makes any report from 1 to the sequence one that exists.
  if (!whole(social.sequence) || events.count !== social.sequence || events.last !== social.sequence)
    throw new Damaged('Events and world disagree');

  const done = new Map<string, string[]>(), seen = new Set<string>();
  for (const row of people) {
    if (!row.key || seen.has(row.key)) throw new Damaged('Duplicate employee');
    seen.add(row.key);
    if (row.world !== world.id) throw new Damaged('An employee from another world');
    if (!whole(row.revision) || row.revision < 1 || row.revision > world.revision) throw new Damaged('An employee newer than the world');
    const p = parse(row.data, 'employee') as Person;
    if (p.visits) social.visits.push([row.key, p.visits]);
    if (p.doris) {
      if (!Array.isArray(p.doris.last) || p.doris.last.some(([, id]) => !whole(id) || id > social.sequence))
        throw new Damaged('A memory of a report that never happened');
      memory.people.push({ ...p.doris, key: row.key });
    }
    if (p.done) {
      if (!Array.isArray(p.done) || !p.done.every((act) => typeof act === 'string')) throw new Damaged('Unreadable employee');
      done.set(row.key, p.done);
    }
  }
  return { checkpoint, done };
}

// ---------- storage in memory ----------

type Tables = { world?: WorldRow; people: Map<string, PersonRow>; events: Map<string, EventRow> };

/** For tests and quick local runs. It outlives a World, not the process. */
export class MemoryStore implements Store {
  #tables: Tables = { people: new Map(), events: new Map() };

  load(): Saved | undefined {
    const { world, people, events } = this.#tables;
    return world && structured({ world, people: [...people.values()],
      events: { count: events.size, last: Math.max(0, ...[...events.values()].map((e) => e.sequence)) } });
  }

  commit(write: Write) {
    const { world, people, events } = this.#tables;
    if ((world?.revision ?? 0) !== write.after || (world && world.id !== write.world.id)) throw new Error('The store has moved on');
    // Build the next state beside this one. Nothing shows until the last line.
    const next: Tables = { world, people: new Map(people), events: new Map(events) };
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
      case 'erase':
        next.people.delete(step.key);
        for (const [id, e] of next.events) if (e.witnesses.includes(step.key))
          next.events.set(id, { ...e, witnesses: e.witnesses.filter((w) => w !== step.key) });
    }
  }

  /** Every stored event, oldest first (for tests and tools). */
  events() { return structured([...this.#tables.events.values()].sort((a, b) => a.sequence - b.sequence)); }
}

export type Step =
  | { put: 'world'; row: WorldRow } | { put: 'person'; row: PersonRow }
  | { put: 'event'; row: EventRow } | { put: 'erase'; key: string };

/** A write, step by step, in the order both storages apply it. */
export function steps({ world, people, event, erase }: Write): Step[] {
  return [
    // Erased first: someone can come back as a new employee within the same tick.
    ...erase.map((key) => ({ put: 'erase' as const, key })),
    ...(event ? [{ put: 'event' as const, row: event }] : []),
    ...people.map((row) => ({ put: 'person' as const, row })),
    { put: 'world', row: world },
  ];
}

const structured = <T>(value: T): T => JSON.parse(JSON.stringify(value));
