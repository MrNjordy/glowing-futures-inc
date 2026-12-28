// Cloudflare's own SQLite as the storage knows a database (server/database.ts). It counts what it reads and writes, as
// there is only so much of that a day.
import type { Database } from '../server/database';

export class CloudDatabase implements Database {
  #count = { read: 0, written: 0, changes: 0 };
  #over = false;
  constructor(private storage: DurableObjectStorage) {}
  /** The same one, lent to one opening of the world: until `end`. What of that is still under way can do nothing here from then on. */
  lent() { const db = new CloudDatabase(this.storage); db.#count = this.#count; return db; }
  end() { this.#over = true; }
  /** Rows, by all of them together. */
  get read() { return this.#count.read; }
  get written() { return this.#count.written; }
  /** Another number whenever something may be different from before. */
  get changes() { return this.#count.changes; }
  #run(sql: string, values: (string | number)[]) {
    if (this.#over) throw new Error('That world is over');
    const cursor = this.storage.sql.exec(sql, ...values), rows = cursor.toArray();
    this.#count.read += cursor.rowsRead; this.#count.written += cursor.rowsWritten;
    if (!/^\s*SELECT\b/i.test(sql)) this.#count.changes++; // (whether or not there was anything to change)
    return rows;
  }
  exec(sql: string) { this.#run(sql, []); }
  prepare(sql: string) {
    return { run: (...values: (string | number)[]) => this.#run(sql, values), all: (...values: (string | number)[]) => this.#run(sql, values), get: (...values: (string | number)[]): unknown => this.#run(sql, values)[0] };
  }
  /** (One inside another is one: the outer one has the last word.) */
  whole<T>(work: () => T): T {
    try { return this.storage.transactionSync(work); } catch (e) { this.#count.changes++; throw e; } // (what it had done is undone)
  }
}
