// What the storage needs of a database. Node's own SQLite has it (erased.ts, `openFile`), and so has Cloudflare's
// (cloud/database.ts), which can't be told BEGIN and COMMIT: it does the whole of a piece of work, or none of it.
type Value = string | number;
export interface Database {
  exec(sql: string): void;
  prepare(sql: string): { run(...values: Value[]): unknown; get(...values: Value[]): unknown; all(...values: Value[]): unknown[] };
  whole?<T>(work: () => T): T;
}

/** All of it or none of it. */
export function whole<T>(db: Database, work: () => T, begin: 'BEGIN' | 'BEGIN IMMEDIATE' = 'BEGIN IMMEDIATE'): T {
  if (db.whole) return db.whole(work);
  const abandon = () => { try { db.exec('ROLLBACK'); } catch { /* nothing was open */ } };
  // A write cut short on this connection may have left its transaction open.
  abandon();
  db.exec(begin);
  try {
    const result = work();
    db.exec('COMMIT');
    return result;
  } catch (e) { abandon(); throw e; }
}
