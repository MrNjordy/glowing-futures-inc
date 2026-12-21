// The same storage on SQLite, in one file. Uses the SQLite built into Node 22 and later.
import { DatabaseSync } from 'node:sqlite';
import { steps, type EventRow, type PersonRow, type Saved, type Step, type Store, type WorldRow, type Write } from '../core/store';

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

/** What this file needs of a database. */
export type Database = Pick<DatabaseSync, 'exec' | 'prepare'>;

export function openFile(path: string) {
  const db = new DatabaseSync(path);
  // On disk before a write returns; erased rows overwritten, not just unlinked.
  db.exec('PRAGMA journal_mode = DELETE; PRAGMA synchronous = FULL; PRAGMA secure_delete = ON; PRAGMA foreign_keys = ON;');
  return db;
}

export class SqliteStore implements Store {
  constructor(private db: Database) {
    this.#whole('BEGIN IMMEDIATE', () => db.exec(TABLES));
  }

  load(): Saved | undefined {
    // One transaction, so the rows all come from the same moment.
    return this.#whole('BEGIN', () => {
      const { db } = this;
      const world = db.prepare('SELECT id, schema, revision, data FROM world').get() as WorldRow | undefined;
      const people = db.prepare('SELECT key, world, revision, data FROM people ORDER BY key').all() as PersonRow[];
      const events = db.prepare('SELECT count(*) AS count, coalesce(min(sequence), 0) AS first, coalesce(max(sequence), 0) AS last FROM events').get() as Saved['events'];
      if (!world && (people.length || events.count)) throw new Error('Rows without a world');
      return world && { world: { ...world }, people: people.map((p) => ({ ...p })), events: { ...events } };
    });
  }

  receipt(person: string, act: string) {
    const row = this.db.prepare('SELECT what FROM receipts WHERE person = ? AND act = ?').get(person, act) as { what: string } | undefined;
    return row?.what;
  }

  commit(write: Write) {
    this.#whole('BEGIN IMMEDIATE', () => {
      const now = this.db.prepare('SELECT id, revision FROM world').get() as Pick<WorldRow, 'id' | 'revision'> | undefined;
      if ((now?.revision ?? 0) !== write.after || (now && now.id !== write.world.id)) throw new Error('The store has moved on');
      for (const step of steps(write)) this.#apply(step);
    });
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
      case 'erase':
        run('DELETE FROM people WHERE key = ?', step.key);
        run('DELETE FROM receipts WHERE person = ?', step.key);
        run('DELETE FROM witnesses WHERE person = ?', step.key);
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
