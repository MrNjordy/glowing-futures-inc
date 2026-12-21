// The few parts of Node's built-in SQLite used here, so nothing needs installing to type check.
declare module 'node:sqlite' {
  type Value = string | number | bigint | null | Uint8Array;
  export class DatabaseSync {
    constructor(path: string);
    exec(sql: string): void;
    prepare(sql: string): { run(...values: Value[]): unknown; get(...values: Value[]): unknown; all(...values: Value[]): unknown[] };
    close(): void;
  }
}
