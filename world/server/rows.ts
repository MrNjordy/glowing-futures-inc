// The world's storage in a database, whoever has it: a file (sqlite.ts), or Cloudflare's (cloud/world.ts).
import { steps, type EventRow, type PersonRow, type Saved, type Step, type Store, type WorldRow, type Write } from '../core/store';
import { whole, type Database } from './database';
import { mark, marked, settle, strike, waiting, type Line, type List } from './list';

const TABLES = `
  CREATE TABLE IF NOT EXISTS world (only_one INTEGER PRIMARY KEY CHECK (only_one = 1),
    id TEXT NOT NULL, schema INTEGER NOT NULL, revision INTEGER NOT NULL, data TEXT NOT NULL) STRICT;
  CREATE TABLE IF NOT EXISTS people (key TEXT PRIMARY KEY, world TEXT NOT NULL, revision INTEGER NOT NULL, data TEXT NOT NULL) STRICT;
  CREATE TABLE IF NOT EXISTS events (id TEXT PRIMARY KEY, sequence INTEGER NOT NULL UNIQUE, tick INTEGER NOT NULL,
    at INTEGER NOT NULL, data TEXT NOT NULL) STRICT;
  CREATE TABLE IF NOT EXISTS receipts (person TEXT NOT NULL, act TEXT NOT NULL, what TEXT NOT NULL,
    PRIMARY KEY (person, act)) STRICT, WITHOUT ROWID;
  CREATE TABLE IF NOT EXISTS witnesses (person TEXT NOT NULL, event TEXT NOT NULL REFERENCES events (id),
    PRIMARY KEY (person, event)) STRICT, WITHOUT ROWID;`;

/** Whole copies set aside before the layout changes, and what is done about them when somebody is erased. */
export interface Asides { make(name: string): void; settle(list: List): void }

/** `list`: who was erased. Without it, erasing is for this database only, and an older one brings them back. */
export class RowStore implements Store {
  /** The world as it was last read or written here, and how far down the list. `stamp`: the list's, when last looked at. */
  #at?: { id: string; revision: number; data: string; mark?: Line; stamp?: string };

  constructor(private db: Database, private list?: List, private asides?: Asides) {
    whole(db, () => db.exec(TABLES));
  }

  load(): Saved | undefined {
    this.#at = undefined;
    const stamp = this.list?.stamp();
    this.#settle();
    // One transaction, so the rows all come from the same moment.
    return whole(this.db, () => {
      const { db } = this;
      const world = db.prepare('SELECT id, schema, revision, data FROM world').get() as WorldRow | undefined;
      const people = db.prepare('SELECT key, world, revision, data FROM people ORDER BY key').all() as PersonRow[];
      const events = db.prepare('SELECT count(*) AS count, coalesce(min(sequence), 0) AS first, coalesce(max(sequence), 0) AS last FROM events').get() as Saved['events'];
      if (!world && (people.length || events.count)) throw new Error('Rows without a world');
      if (world) this.#at = { id: world.id, revision: world.revision, data: world.data, mark: marked(db), stamp };
      return world && { world: { ...world }, people: people.map((p) => ({ ...p })), events: { ...events } };
    }, 'BEGIN');
  }

  receipt(person: string, act: string) {
    const row = this.db.prepare('SELECT what FROM receipts WHERE person = ? AND act = ?').get(person, act) as { what: string } | undefined;
    return row?.what;
  }

  event(sequence: number) {
    const row = this.db.prepare('SELECT data FROM events WHERE sequence = ?').get(sequence) as { data: string } | undefined;
    return row?.data;
  }

  aside(name: string) {
    if (!this.asides) throw new Error('There is nowhere to set a copy aside');
    this.asides.make(name);
  }

  erased() {
    const { db, list } = this, at = this.#at, stamp = list?.stamp();
    if (!list || !at || stamp === at.stamp) return undefined;
    const found = whole(db, () => {
      settle(db, list); // if whoever put them on the list hasn't come to it
      const { lines, has } = list.since(at.id, at.mark);
      if (!lines.length) return undefined;
      // Nothing but that may have happened to it: each time it was done, it moved on by one.
      const now = db.prepare('SELECT id, revision, data FROM world').get() as Omit<WorldRow, 'schema'> | undefined;
      if (now?.id !== at.id || now.data !== at.data || now.revision <= at.revision || now.revision > at.revision + lines.length) throw new Error('The store has moved on');
      return { revision: now.revision, has, mark: marked(db) };
    });
    this.asides?.settle(list);
    this.#at = { ...at, stamp, ...(found && { revision: found.revision, mark: found.mark }) };
    return found && { revision: found.revision, has: found.has };
  }

  commit(write: Write) {
    const { list } = this, { erase } = write, stamp = erase.length ? undefined : list?.stamp();
    // On the list first. If anything below fails, the next `load` does it. But not on one that isn't this world's.
    if (erase.length && list) { waiting(this.db, list); list.add(write.world.id, erase); }
    this.#at = undefined; // until it is certain
    let last: Line | undefined;
    whole(this.db, () => {
      const now = this.db.prepare('SELECT id, revision FROM world').get() as Pick<WorldRow, 'id' | 'revision'> | undefined;
      if ((now?.revision ?? 0) !== write.after || (now && now.id !== write.world.id)) throw new Error('The store has moved on');
      // Somebody else had a person erased meanwhile (the command): whoever writes this may still have them in mind.
      const lines = list ? waiting(this.db, list).lines : [];
      if (lines.length !== (list ? erase.length : 0)) throw new Error('The store has moved on');
      for (const step of steps(write)) this.#apply(step);
      if (lines.length) mark(this.db, lines[lines.length - 1]);
      last = marked(this.db);
    });
    const { id, revision, data } = write.world;
    this.#at = { id, revision, data, mark: last, stamp };
    if (erase.length && list) this.asides?.settle(list);
  }

  /** Whoever was erased and is still in here, or in a copy set aside, goes now: before anything is read. */
  #settle() {
    const { db, list } = this;
    if (!list) return;
    if (waiting(db, list).lines.length) whole(db, () => settle(db, list));
    this.asides?.settle(list);
  }

  #apply(step: Step) {
    const run = (sql: string, ...values: (string | number)[]) => { this.db.prepare(sql).run(...values); };
    switch (step.put) {
      case 'world': {
        const { id, schema, revision, data } = step.row;
        return run('INSERT OR REPLACE INTO world (only_one, id, schema, revision, data) VALUES (1, ?, ?, ?, ?)', id, schema, revision, data);
      }
      case 'person': {
        const { key, world, revision, data } = step.row;
        return run('INSERT OR REPLACE INTO people (key, world, revision, data) VALUES (?, ?, ?, ?)', key, world, revision, data);
      }
      case 'event': {
        const { id, sequence, tick, at, data, witnesses } = step.row;
        run('INSERT INTO events (id, sequence, tick, at, data) VALUES (?, ?, ?, ?, ?)', id, sequence, tick, at, data);
        for (const person of witnesses) run('INSERT INTO witnesses (person, event) VALUES (?, ?)', person, id);
        return;
      }
      case 'receipt': {
        const { person, act, what } = step.row;
        return run('INSERT INTO receipts (person, act, what) VALUES (?, ?, ?)', person, act, what);
      }
      case 'erase': return strike(this.db, step.key);
    }
  }

  /** Every stored event, oldest first (for tests and tools). */
  events(): EventRow[] {
    const seen = this.db.prepare('SELECT person FROM witnesses WHERE event = ? ORDER BY person');
    return (this.db.prepare('SELECT id, sequence, tick, at, data FROM events ORDER BY sequence').all() as Omit<EventRow, 'witnesses'>[])
      .map((e) => ({ ...e, witnesses: (seen.all(e.id) as { person: string }[]).map((w) => w.person) }));
  }
}
