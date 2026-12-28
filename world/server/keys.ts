// What the accounts need beside the world, in files: the key to the wallet codes, and the mark (accounts.ts).
import { randomBytes } from 'node:crypto';
import { chmodSync, existsSync, linkSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { Accounts, proofOf, tables, type Beside } from './accounts';
import type { Database } from './database';
import { flush } from './erased';

/** `path`: the key's file, made the first time. `beside`: the mark's, for this world alone. */
export function accountsIn(db: Database, path: string, beside: string) {
  tables(db);
  if (!existsSync(path)) {
    if (proofOf(db) !== undefined) throw new Error('The key to the wallet codes is missing. Put it back: without it nobody can be recognised');
    make(path);
  }
  return new Accounts(db, new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(path)), marksIn(beside));
}

const marksIn = (path: string): Beside => ({
  read: () => (existsSync(path) ? String(readFileSync(path)) : undefined),
  turn(mark, deed) {
    const part = `${path}.part`;
    writeFileSync(part, mark, { mode: 0o600 }); flush(part); renameSync(part, path); flush(dirname(path));
    deed();
  },
});

/** Whole and on the disk before it has its own name, and never over one that is there. */
function make(path: string) {
  const part = `${path}.${randomBytes(9).toString('base64url')}.part`;
  try {
    writeFileSync(part, randomBytes(32).toString('base64url'), { mode: 0o600 });
    chmodSync(part, 0o600);
    flush(part); linkSync(part, path); flush(dirname(path));
  } finally { rmSync(part, { force: true }); }
}
