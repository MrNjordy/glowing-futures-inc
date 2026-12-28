// Who was erased, so that no older copy of the world brings them back. What is on the list and what is done about it; where
// it is kept is for whoever carries this: a file (erased.ts), or a part of the server of its own (cloud/records.ts).
//
// It is kept apart from the world and is only ever added to: putting an older world back leaves the list as it is. It holds no
// names, only a code made with a secret of the list's own, which is no use without somebody's key to try. Each line is sealed
// together with all before it, so one that is missing or changed shows, and then nothing is read from the list or added to it.
// It is there from its first line on, never before: an empty one is a lost list, not a new one. Every copy of the world says
// how far down the list it has got (its mark), so what is missing from it is done before anybody reads it, and somebody who
// came back since is left alone.
import { createHmac } from 'node:crypto';
import { Damaged } from '../core/store';
import type { Database } from './database';

/** One line of the list, by its seal: that stands for every line up to it. A mark is the last one a world has had. */
export type Line = { n: number; seal: string };
export type Row = Line & { world: string; who: string };
export type All = { rows: readonly Row[]; secret: string };
/** What a copy hasn't had yet, and whether somebody is among it. */
export type Missing = { lines: Line[]; has(key: string): boolean };
export const NOTHING: Missing = { lines: [], has: () => false };

export interface List {
  /** Put them on it, for good before this returns. From here on it will happen, whatever goes wrong next. */
  add(world: string, keys: readonly string[]): void;
  /** What a world with this mark hasn't had yet. */
  since(world: string, mark: Line | undefined): Missing;
  /** Another one whenever the list may have been added to, or is another one. */
  stamp(): string;
}

export const lost = () => new Damaged('The list of erased employees is missing, or older than this world. Put the latest one back');
export const damaged = () => new Damaged('The list of erased employees is damaged. Put the latest whole one back');

// ---------- the list itself ----------

export const TABLES = `CREATE TABLE secret (only_one INTEGER PRIMARY KEY CHECK (only_one = 1), secret TEXT NOT NULL) STRICT;
  CREATE TABLE list (n INTEGER PRIMARY KEY AUTOINCREMENT, world TEXT NOT NULL, who TEXT NOT NULL, seal TEXT NOT NULL) STRICT;`;

const coder = (secret: string) => (text: string) => createHmac('sha256', secret).update(text).digest('base64url');
/** How somebody is on the list. */
export const coded = (secret: string, key: string) => coder(secret)(key);
/** One line, and by the seal of the one before it all the others. */
const sealed = (code: (text: string) => string, before: Line | undefined, { n, world, who }: Omit<Row, 'seal'>) => code(JSON.stringify([before?.seal ?? '', n, world, who]));

/** From the first line to the last, each as it was written. */
export function sound({ rows, secret }: All) {
  const code = coder(secret);
  return rows.length > 0 && rows.every((row, i) => row.n === i + 1 && row.seal === sealed(code, rows[i - 1], row));
}

/** All of the list, checked from the first line to the last ever written. There is always one. */
export function read(db: Database): All {
  const tables = new Set((db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as { name: string }[]).map((t) => t.name));
  if (!tables.has('list') || !tables.has('secret')) throw damaged();
  const row = db.prepare('SELECT secret FROM secret').get() as { secret: string } | undefined;
  if (!row) throw damaged();
  const all = { rows: db.prepare('SELECT n, world, who, seal FROM list ORDER BY n').all() as Row[], secret: row.secret };
  // SQLite counts by itself how far the numbers got: a last line that is gone shows by that.
  const count = db.prepare("SELECT seq FROM sqlite_sequence WHERE name = 'list'").get() as { seq: number } | undefined;
  if (count?.seq !== all.rows.length || !sound(all)) throw damaged();
  return all;
}

/** More lines at its end, inside a write of the caller's. */
export function append(db: Database, { rows, secret }: All, world: string, keys: readonly string[]): Row[] {
  const code = coder(secret), put = db.prepare('INSERT INTO list (n, world, who, seal) VALUES (?, ?, ?, ?)'), more: Row[] = [];
  let last: Line | undefined = rows[rows.length - 1];
  for (const key of keys) {
    const n: number = (last?.n ?? 0) + 1, who = code(key), seal = sealed(code, last, { n, world, who });
    put.run(n, world, who, seal);
    more.push({ n, world, who, seal });
    last = { n, seal };
  }
  return more;
}

export function missing({ rows, secret }: All, world: string, mark: Line | undefined): Missing {
  if (mark && !rows.some((l) => l.world === world && l.n === mark.n && l.seal === mark.seal)) throw lost();
  const mine = rows.filter((l) => l.world === world && l.n > (mark?.n ?? 0));
  if (!mine.length) return NOTHING;
  const codes = new Set(mine.map((l) => l.who)), code = coder(secret);
  return { lines: mine.map(({ n, seal }) => ({ n, seal })), has: (key) => codes.has(code(key)) };
}

// ---------- in one copy of the world ----------

export function marked(db: Database): Line | undefined {
  if (!db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'erased'").get()) return undefined;
  const row = db.prepare('SELECT n, seal FROM erased').get() as Line | undefined;
  return row && { n: row.n, seal: row.seal };
}
/** It has had everything up to this line. Inside the write that did it. */
export function mark(db: Database, { n, seal }: Line) {
  db.exec('CREATE TABLE IF NOT EXISTS erased (only_one INTEGER PRIMARY KEY CHECK (only_one = 1), n INTEGER NOT NULL, seal TEXT NOT NULL) STRICT');
  db.prepare('INSERT OR REPLACE INTO erased (only_one, n, seal) VALUES (1, ?, ?)').run(n, seal);
}

/** What this copy hasn't had yet. */
export function waiting(db: Database, list: List): Missing {
  const world = db.prepare('SELECT id FROM world').get() as { id: string } | undefined;
  // Without a world the list still has to be right: one made now would come to it later.
  return list.since(world?.id ?? '', world && marked(db));
}

/** Whether this file has them: only a world where people sign in does (accounts.ts). */
const accounts = (db: Database) => !!db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'accounts'").get();

/** Take one person out: their row, their receipts, their name on every event, and which wallet and browsers were theirs. */
export function strike(db: Database, key: string) {
  if (accounts(db)) for (const sql of ['DELETE FROM accounts WHERE id = ?', 'DELETE FROM passes WHERE id = ?']) db.prepare(sql).run(key);
  for (const sql of ['DELETE FROM people WHERE key = ?', 'DELETE FROM receipts WHERE person = ?', 'DELETE FROM witnesses WHERE person = ?']) db.prepare(sql).run(key);
}

/** Do what is waiting, inside a write of the caller's. False: there was nothing. The file moves on with it, whichever it
 * is: a server that has it open, a copy set aside included, finds that out before it writes what it still has in mind. */
export function settle(db: Database, list: List) {
  const { lines, has } = waiting(db, list), last = lines[lines.length - 1];
  if (!last) return false;
  const keys = db.prepare('SELECT key FROM people UNION SELECT person FROM receipts UNION SELECT person FROM witnesses' + (accounts(db) ? ' UNION SELECT id FROM accounts UNION SELECT id FROM passes' : '')).all() as { key: string }[];
  for (const { key } of keys) if (has(key)) strike(db, key);
  mark(db, last);
  db.prepare('UPDATE world SET revision = revision + 1').run();
  return true;
}
