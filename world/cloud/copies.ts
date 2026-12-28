// A whole copy of the world: everything in its storage at one moment but who is signed in. Taken out of it, and put back.
// Per person one piece, so that whoever is forgotten can be taken out of every copy at once (records.ts).
import type { Saved } from '../core/store';
import { markOf, proofOf } from '../server/accounts';
import type { Database } from '../server/database';
import { mark as reached, marked, type Line } from '../server/list';

/** The world itself. `events`: how many had happened. `erased`: how far down the list it was. `proof`: of the key to the wallets' codes. */
export type Head = { world: string; schema: number; revision: number; data: string; mark: string; events: number; proof?: string; erased?: Line };
/** Somebody: what is kept of them, their wallet's code, what they did once, and what they saw. */
export type Person = { id: string; row?: [revision: number, data: string]; wallet?: string; acts: [act: string, what: string][]; saw: number[] };
export type Event = [sequence: number, id: string, tick: number, at: number, data: string];
export type Whole = { head: Head; people: Person[]; events: Event[] };

type Row = Record<string, string & number>;
/** All at once: nothing happens in between. `after`: the events up to there are kept already. */
export function take(db: Database, after = 0): Whole | undefined {
  const all = (sql: string, ...v: number[]) => db.prepare(sql).all(...v) as Row[], [w] = all('SELECT id, schema, revision, data FROM world'), mark = markOf(db);
  if (!w || mark === undefined) return undefined;
  const people = new Map<string, Person>(), who = (id: string) => { let p = people.get(id); if (!p) people.set(id, p = { id, acts: [], saw: [] }); return p; };
  for (const p of all('SELECT key, revision, data FROM people')) who(p.key).row = [p.revision, p.data];
  for (const a of all('SELECT id, wallet FROM accounts')) who(a.id).wallet = a.wallet;
  for (const r of all('SELECT person, act, what FROM receipts')) who(r.person).acts.push([r.act, r.what]);
  for (const s of all('SELECT w.person, e.sequence FROM witnesses w JOIN events e ON e.id = w.event')) who(s.person).saw.push(s.sequence);
  const [{ n }] = all('SELECT count(*) AS n FROM events');
  return { head: { world: w.id, schema: w.schema, revision: w.revision, data: w.data, mark, events: n, proof: proofOf(db), erased: marked(db) },
    people: [...people.values()], events: all('SELECT sequence, id, tick, at, data FROM events WHERE sequence > ? ORDER BY sequence', after).map((e) => [e.sequence, e.id, e.tick, e.at, e.data]) };
}

/** As the world reads its storage, to see whether this is a sound one before anything is touched. */
export const saved = ({ head, people }: Whole): Saved => ({ world: { id: head.world, schema: head.schema, revision: head.revision, data: head.data },
  people: people.flatMap(({ id, row }) => (row ? [{ key: id, world: head.world, revision: row[0], data: row[1] }] : [])).sort((a, b) => (a.key < b.key ? -1 : 1)),
  events: { count: head.events, first: head.events ? 1 : 0, last: head.events } });

/** In place of everything that is there, inside a write of the caller's. Under another mark, and nobody is signed in. */
export function put(db: Database, { head, people, events }: Whole, mark: string) {
  const run = (sql: string, ...v: (string | number)[]) => { db.prepare(sql).run(...v); };
  for (const t of ['witnesses', 'receipts', 'people', 'accounts', 'accounts_key', 'passes']) run(`DELETE FROM ${t}`);
  // Most of what has happened is there already, and there is only so much writing in a day.
  const ids = new Map(events.map((e) => [e[0], e[1]])), here = new Set<number>();
  for (const e of db.prepare('SELECT sequence, id FROM events').all() as Row[]) if (ids.get(e.sequence) === e.id) here.add(e.sequence); else run('DELETE FROM events WHERE sequence = ?', e.sequence);
  for (const e of events) if (!here.has(e[0])) run('INSERT INTO events (sequence, id, tick, at, data) VALUES (?, ?, ?, ?, ?)', ...e);
  if (events.length !== head.events || events.some((e, i) => e[0] !== i + 1)) throw new Error('Something is missing from that copy');
  run('INSERT OR REPLACE INTO world (only_one, id, schema, revision, data) VALUES (1, ?, ?, ?, ?)', head.world, head.schema, head.revision, head.data);
  for (const { id, row, wallet, acts, saw } of people) {
    if (row) run('INSERT INTO people (key, world, revision, data) VALUES (?, ?, ?, ?)', id, head.world, ...row);
    if (wallet !== undefined) run('INSERT INTO accounts (id, wallet) VALUES (?, ?)', id, wallet);
    for (const a of acts) run('INSERT INTO receipts (person, act, what) VALUES (?, ?, ?)', id, ...a);
    for (const s of saw) run('INSERT INTO witnesses (person, event) VALUES (?, ?)', id, ids.get(s)!);
  }
  if (head.proof !== undefined) run('INSERT INTO accounts_key (only_one, proof) VALUES (1, ?)', head.proof);
  run('INSERT OR REPLACE INTO passes_mark (only_one, mark) VALUES (1, ?)', mark);
  if (head.erased) reached(db, head.erased); else run('DROP TABLE IF EXISTS erased');
}

/** In pieces: there is only so much that goes across at once. */
export function* pieces<T>(all: T[], most = 1_000_000): Generator<T[]> {
  let some: T[] = [], size = 0;
  for (const one of all) { const n = JSON.stringify(one).length; if (some.length && (size + n > most || some.length >= 1000)) { yield some; some = []; size = 0; } some.push(one); size += n; }
  if (some.length) yield some;
}
