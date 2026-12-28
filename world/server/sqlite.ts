// The same storage on SQLite, in one file. Uses the SQLite built into Node 22 and later.
import { readdirSync, renameSync, rmSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { whole, type Database } from './database';
import { flush, openFile, settle, waiting, type List } from './erased';
import { RowStore } from './rows';
export { openFile };

/** `path`: the file `db` is in, to set copies aside next to it. */
export class SqliteStore extends RowStore {
  constructor(db: Database, readonly path?: string, list?: List) {
    super(db, list, path === undefined ? undefined : { make: (name) => aside(db, path, name), settle: (list) => copies(path, list) });
  }
}

/** A second file next to this one, on the disk before this returns. Under its own name only once it is whole. */
function aside(db: Database, path: string, name: string) {
  const copy = `${path}.${name}`, part = `${copy}.part`;
  rmSync(part, { force: true }); // left by a start that was cut short
  db.prepare('VACUUM INTO ?').run(part);
  flush(part);
  renameSync(part, copy);
  flush(dirname(copy));
}

/** Who was erased goes from every copy `aside` made as well. One that can't be reached stops this: it may have somebody in it. */
function copies(path: string, list: List) {
  for (const name of readdirSync(dirname(path))) {
    if (!name.startsWith(basename(path) + '.schema-')) continue;
    const file = join(dirname(path), name);
    if (/\.part(-journal)?$/.test(name)) { rmSync(file, { force: true }); continue; } // never finished
    if (!/\.revision-\d+$/.test(name)) continue;
    try {
      const db = openFile(file);
      try { if (waiting(db, list).lines.length) whole(db, () => settle(db, list)); } finally { db.close(); }
    } catch (e) { throw new Error(`Nobody could be erased from the copy ${name}: ${e instanceof Error ? e.message : e}`); }
  }
}
