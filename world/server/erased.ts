// The list of who was erased (list.ts), in a file of its own beside the world.
import { randomBytes } from 'node:crypto';
import { closeSync, existsSync, fsyncSync, linkSync, openSync, readdirSync, rmSync, statSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { whole } from './database';
import { append, lost, missing, NOTHING, read, TABLES, type All, type Line, type List } from './list';
export * from './list';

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

export class Erased implements List {
  constructor(readonly path: string) {}

  /** On the disk before this returns. */
  add(world: string, keys: readonly string[]) {
    if (!keys.length) return;
    const { path } = this;
    if (existsSync(path) || !this.#first(world, keys)) this.#write(path, read, world, keys);
    // Whatever was cut short in `#first`. Somebody still at it finds the list there, and goes on that.
    for (const name of readdirSync(dirname(path))) if (name.startsWith(basename(path) + '.') && /\.part(-journal)?$/.test(name)) rmSync(join(dirname(path), name), { force: true });
  }

  /** The very first: made under another name, and under its own only once it is whole and on the disk. False: somebody
   * else was first meanwhile. */
  #first(world: string, keys: readonly string[]) {
    const { path } = this, part = `${path}.${randomBytes(9).toString('base64url')}.part`;
    try {
      this.#write(part, (db) => {
        const secret = randomBytes(32).toString('base64url');
        db.exec(TABLES);
        db.prepare('INSERT INTO secret (only_one, secret) VALUES (1, ?)').run(secret);
        return { rows: [], secret };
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

  #write(path: string, from: (db: DatabaseSync) => All, world: string, keys: readonly string[]) {
    this.#with(path, (db) => whole(db, () => append(db, from(db), world, keys)));
  }

  since(world: string, mark: Line | undefined) {
    if (!existsSync(this.path)) { if (mark) throw lost(); return NOTHING; }
    // All of it from one moment: somebody else may be adding to it.
    return this.#with(this.path, (db) => whole(db, () => missing(read(db), world, mark), 'BEGIN'));
  }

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
