// Who was erased, so that no older copy of the world brings them back.
//
// The list is a file of its own beside the world. It is only ever added to, and is no part of the world: putting an
// older world back leaves the list as it is. It holds no names, only a code made with a secret of the list's own, which
// is no use without somebody's key to try. Each line is sealed together with all before it, so one that is missing or
// changed shows, and then nothing is read from the list or added to it. The file is there from its first line on, never
// before: an empty one is a lost list, not a new one. Every copy of the world says how far down the list it has got (its mark), so
// what is missing from it is done before anybody reads it, and somebody who came back since is left alone.
import { createHmac, randomBytes } from 'node:crypto';
import { closeSync, existsSync, fsyncSync, linkSync, openSync, readdirSync, rmSync, statSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { Damaged } from '../core/store';

/** What this file needs of a database. */
export type Database = Pick<DatabaseSync, 'exec' | 'prepare'>;

export function openFile(path: string) {
  const db = new DatabaseSync(path);
  // On disk before a write returns; erased rows overwritten, not just unlinked. The erase command may have the file for a moment.
  db.exec('PRAGMA busy_timeout = 2000; PRAGMA journal_mode = DELETE; PRAGMA synchronous = FULL; PRAGMA secure_delete = ON; PRAGMA foreign_keys = ON;');
  return db;
}

/** On the disk before this returns: a file, or the names in a folder. */
export function flush(path: string) {
  const file = openSync(path, 'r');
  try { fsyncSync(file); } finally { closeSync(file); }
}

/** One line of the list, by its seal: that stands for every line up to it. A mark is the last one a world has had. */
export type Line = { n: number; seal: string };
type Row = Line & { world: string; who: string };
/** What a copy hasn't had yet, and whether somebody is among it. */
export type Missing = { lines: Line[]; has(key: string): boolean };
const NOTHING: Missing = { lines: [], has: () => false };

export class Erased {
  constructor(readonly path: string) {}

  /** Put them on it, on the disk before this returns. From here on it will happen, whatever goes wrong next. */
  add(world: string, keys: readonly string[]) {
    if (!keys.length) return;
    const { path } = this;
    if (existsSync(path) || !this.#first(world, keys)) this.#write(path, whole, world, keys);
    // Whatever was cut short in `#first`. Somebody still at it finds the list there, and goes on that.
    for (const name of readdirSync(dirname(path))) if (name.startsWith(basename(path) + '.') && /\.part(-journal)?$/.test(name)) rmSync(join(dirname(path), name), { force: true });
  }

  /** The very first: made under another name, and under its own only once it is whole and on the disk. False: somebody
   * else was first meanwhile. */
  #first(world: string, keys: readonly string[]) {
    const { path } = this, part = `${path}.${randomBytes(9).toString('base64url')}.part`;
    try {
      this.#write(part, (db) => {
        db.exec(`CREATE TABLE secret (only_one INTEGER PRIMARY KEY CHECK (only_one = 1), secret TEXT NOT NULL) STRICT;
          CREATE TABLE list (n INTEGER PRIMARY KEY AUTOINCREMENT, world TEXT NOT NULL, who TEXT NOT NULL, seal TEXT NOT NULL) STRICT;`);
        db.prepare('INSERT INTO secret (only_one, secret) VALUES (1, ?)').run(randomBytes(32).toString('base64url'));
        return { rows: [], code: coder(db) };
      }, world, keys);
      flush(part);
      linkSync(part, path); // unlike a rename, never over one that is there
      flush(dirname(path));
    } catch (e) {
      if (existsSync(path)) return false;
      throw e;
    } finally { rmSync(part, { force: true }); }
    return true;
  }

  #write(path: string, from: (db: Database) => ReturnType<typeof whole>, world: string, keys: readonly string[]) {
    this.#with(path, (db) => {
      db.exec('BEGIN IMMEDIATE');
      try {
        const all = from(db), put = db.prepare('INSERT INTO list (n, world, who, seal) VALUES (?, ?, ?, ?)');
        let last: Line | undefined = all.rows[all.rows.length - 1];
        for (const key of keys) {
          const n: number = (last?.n ?? 0) + 1, who = all.code(key), seal = sealed(all.code, last, { n, world, who });
          put.run(n, world, who, seal);
          last = { n, seal };
        }
        db.exec('COMMIT');
      } catch (e) { try { db.exec('ROLLBACK'); } catch { /* nothing was open */ } throw e; }
    });
  }

  /** What a world with this mark hasn't had yet. */
  since(world: string, mark: Line | undefined): Missing {
    if (!existsSync(this.path)) { if (mark) throw lost(); return NOTHING; }
    return this.#with(this.path, (db) => {
      db.exec('BEGIN'); // all of it from one moment: somebody else may be adding to it
      const all = whole(db);
      if (mark && !all.rows.some((l) => l.world === world && l.n === mark.n && l.seal === mark.seal)) throw lost();
      const mine = all.rows.filter((l) => l.world === world && l.n > (mark?.n ?? 0));
      if (!mine.length) return NOTHING;
      const codes = new Set(mine.map((l) => l.who));
      return { lines: mine.map(({ n, seal }) => ({ n, seal })), has: (key) => codes.has(all.code(key)) };
    });
  }

  /** Another one whenever the file may have been written, or is another file. */
  stamp() {
    if (!existsSync(this.path)) return '';
    const { ino, size, mtimeMs, ctimeMs } = statSync(this.path);
    return [ino, size, mtimeMs, ctimeMs].join();
  }

  #with<T>(path: string, work: (db: DatabaseSync) => T): T {
    const db = openFile(path);
    try { return work(db); } finally { db.close(); }
  }
}

const lost = () => new Damaged('The list of erased employees is missing, or older than this world. Put the latest one back');
const damaged = () => new Damaged('The list of erased employees is damaged. Put the latest whole one back');

/** All of the list, checked from the first line to the last ever written. There is always one: see `#first`. */
function whole(db: Database) {
  const tables = new Set((db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as { name: string }[]).map((t) => t.name));
  if (!tables.has('list') || !tables.has('secret')) throw damaged();
  const code = coder(db), rows = db.prepare('SELECT n, world, who, seal FROM list ORDER BY n').all() as Row[];
  // SQLite counts by itself how far the numbers got: a last line that is gone shows by that.
  const count = db.prepare("SELECT seq FROM sqlite_sequence WHERE name = 'list'").get() as { seq: number } | undefined;
  if (!rows.length || count?.seq !== rows.length) throw damaged();
  rows.forEach((row, i) => { if (row.n !== i + 1 || row.seal !== sealed(code, rows[i - 1], row)) throw damaged(); });
  return { rows, code };
}
/** One line, and by the seal of the one before it all the others. */
const sealed = (code: (text: string) => string, before: Line | undefined, { n, world, who }: Omit<Row, 'seal'>) => code(JSON.stringify([before?.seal ?? '', n, world, who]));

function coder(db: Database) {
  const row = db.prepare('SELECT secret FROM secret').get() as { secret: string } | undefined;
  if (!row) throw damaged();
  return (key: string) => createHmac('sha256', row.secret).update(key).digest('base64url');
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
export function waiting(db: Database, list: Erased): Missing {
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
export function settle(db: Database, list: Erased) {
  const { lines, has } = waiting(db, list), last = lines[lines.length - 1];
  if (!last) return false;
  const keys = db.prepare('SELECT key FROM people UNION SELECT person FROM receipts UNION SELECT person FROM witnesses' + (accounts(db) ? ' UNION SELECT id FROM accounts UNION SELECT id FROM passes' : '')).all() as { key: string }[];
  for (const { key } of keys) if (has(key)) strike(db, key);
  mark(db, last);
  db.prepare('UPDATE world SET revision = revision + 1').run();
  return true;
}
