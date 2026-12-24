// The same storage on SQLite, in one file. Uses the SQLite built into Node 22 and later.
import { readdirSync, renameSync, rmSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { steps, type EventRow, type PersonRow, type Saved, type Step, type Store, type WorldRow, type Write } from '../core/store';
import { flush, mark, marked, openFile, settle, strike, waiting, type Database, type Erased, type Line } from './erased';
export { openFile };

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

/** `path`: the file `db` is in, to set copies aside next to it. `list`: who was erased. Without it, erasing is for this
 * file only, and an older one brings them back. */
export class SqliteStore implements Store {
  /** The world as it was last read or written here, and how far down the list. `stamp`: the list's, when last looked at. */
  #at?: { id: string; revision: number; data: string; mark?: Line; stamp?: string };

  constructor(private db: Database, readonly path?: string, private list?: Erased) {
    this.#whole('BEGIN IMMEDIATE', () => db.exec(TABLES));
  }

  load(): Saved | undefined {
    this.#at = undefined;
    const stamp = this.list?.stamp();
    this.#settle();
    // One transaction, so the rows all come from the same moment.
    return this.#whole('BEGIN', () => {
      const { db } = this;
      const world = db.prepare('SELECT id, schema, revision, data FROM world').get() as WorldRow | undefined;
      const people = db.prepare('SELECT key, world, revision, data FROM people ORDER BY key').all() as PersonRow[];
      const events = db.prepare('SELECT count(*) AS count, coalesce(min(sequence), 0) AS first, coalesce(max(sequence), 0) AS last FROM events').get() as Saved['events'];
      if (!world && (people.length || events.count)) throw new Error('Rows without a world');
      if (world) this.#at = { id: world.id, revision: world.revision, data: world.data, mark: marked(db), stamp };
      return world && { world: { ...world }, people: people.map((p) => ({ ...p })), events: { ...events } };
    });
  }

  receipt(person: string, act: string) {
    const row = this.db.prepare('SELECT what FROM receipts WHERE person = ? AND act = ?').get(person, act) as { what: string } | undefined;
    return row?.what;
  }

  event(sequence: number) {
    const row = this.db.prepare('SELECT data FROM events WHERE sequence = ?').get(sequence) as { data: string } | undefined;
    return row?.data;
  }

  /** A second file next to this one, on the disk before this returns. Under its own name only once it is whole. */
  aside(name: string) {
    if (this.path === undefined) throw new Error('There is nowhere to set a copy aside');
    const copy = `${this.path}.${name}`, part = `${copy}.part`;
    rmSync(part, { force: true }); // left by a start that was cut short
    this.db.prepare('VACUUM INTO ?').run(part);
    flush(part);
    renameSync(part, copy);
    flush(dirname(copy));
  }

  erased() {
    const { db, list } = this, at = this.#at, stamp = list?.stamp();
    if (!list || !at || stamp === at.stamp) return undefined;
    const found = this.#whole('BEGIN IMMEDIATE', () => {
      settle(db, list); // if whoever put them on the list hasn't come to it
      const { lines, has } = list.since(at.id, at.mark);
      if (!lines.length) return undefined;
      // Nothing but that may have happened to it: each time it was done, it moved on by one.
      const now = db.prepare('SELECT id, revision, data FROM world').get() as Omit<WorldRow, 'schema'> | undefined;
      if (now?.id !== at.id || now.data !== at.data || now.revision <= at.revision || now.revision > at.revision + lines.length) throw new Error('The store has moved on');
      return { revision: now.revision, has, mark: marked(db) };
    });
    this.#copies();
    this.#at = { ...at, stamp, ...(found && { revision: found.revision, mark: found.mark }) };
    return found && { revision: found.revision, has: found.has };
  }

  commit(write: Write) {
    const { list } = this, { erase } = write, stamp = erase.length ? undefined : list?.stamp();
    // On the list first. If anything below fails, the next `load` does it. But not on one that isn't this world's.
    if (erase.length && list) { waiting(this.db, list); list.add(write.world.id, erase); }
    this.#at = undefined; // until it is certain
    let last: Line | undefined;
    this.#whole('BEGIN IMMEDIATE', () => {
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
    if (erase.length) this.#copies();
  }

  /** Whoever was erased and is still in here, or in a copy set aside, goes now: before anything is read. */
  #settle() {
    const { db, list } = this;
    if (!list) return;
    if (waiting(db, list).lines.length) this.#whole('BEGIN IMMEDIATE', () => settle(db, list));
    this.#copies();
  }
  /** The same in every copy `aside` made. One that can't be reached stops this: it may have somebody in it. */
  #copies() {
    const { list, path } = this;
    if (!list || path === undefined) return;
    for (const name of readdirSync(dirname(path))) {
      if (!name.startsWith(basename(path) + '.schema-')) continue;
      const file = join(dirname(path), name);
      if (/\.part(-journal)?$/.test(name)) { rmSync(file, { force: true }); continue; } // never finished
      if (!/\.revision-\d+$/.test(name)) continue;
      try {
        const db = openFile(file);
        try {
          if (!waiting(db, list).lines.length) continue;
          db.exec('BEGIN IMMEDIATE');
          settle(db, list);
          db.exec('COMMIT');
        } finally { db.close(); }
      } catch (e) { throw new Error(`Nobody could be erased from the copy ${name}: ${e instanceof Error ? e.message : e}`); }
    }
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

  /** All of it or none of it. */
  #whole<T>(begin: string, work: () => T): T {
    // A write cut short on this connection may have left its transaction open.
    this.#abandon();
    this.db.exec(begin);
    try {
      const result = work();
      this.db.exec('COMMIT');
      return result;
    } catch (e) { this.#abandon(); throw e; }
  }
  #abandon() { try { this.db.exec('ROLLBACK'); } catch { /* nothing was open */ } }
}
