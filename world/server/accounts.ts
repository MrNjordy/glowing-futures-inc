// Which wallet is which employee, and which browsers are signed in. In the world's own file, so that erasing somebody,
// setting a copy aside and putting an older one back always go for both at once (`strike` in erased.ts).
// A wallet is never written down: only a code of it, made with a key in a file of its own beside the world. Addresses are
// public, so without that a copy of the world would tell anybody who tries them. The employee's own name is random and says nothing.
//
// An older copy put back still has passes in it that were given up since. So each time one is, a new mark is made and written both
// in this file and in one beside it. Where the two differ, this isn't the latest: nobody is signed in any more, and everybody signs once.
import { createHmac, randomBytes, randomUUID } from 'node:crypto';
import { chmodSync, existsSync, linkSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { internal } from '../core/world';
import { flush, type Database } from './erased';

const EACH = 5; // browsers signed in as one employee: past that, the one nearest its end is out

export class Accounts {
  #key: string;
  /** `path`: the key. `beside`: the mark, for this world alone. */
  constructor(private db: Database, path: string, private beside: string) {
    db.exec(`CREATE TABLE IF NOT EXISTS accounts (id TEXT PRIMARY KEY, wallet TEXT NOT NULL UNIQUE) STRICT;
      CREATE TABLE IF NOT EXISTS passes (hash TEXT PRIMARY KEY, id TEXT NOT NULL, until INTEGER NOT NULL) STRICT;
      CREATE TABLE IF NOT EXISTS accounts_key (only_one INTEGER PRIMARY KEY CHECK (only_one = 1), proof TEXT NOT NULL) STRICT;
      CREATE TABLE IF NOT EXISTS passes_mark (only_one INTEGER PRIMARY KEY CHECK (only_one = 1), mark TEXT NOT NULL) STRICT;`);
    const row = db.prepare('SELECT proof FROM accounts_key').get() as { proof: string } | undefined;
    if (!existsSync(path)) {
      if (row) throw new Error('The key to the wallet codes is missing. Put it back: without it nobody can be recognised');
      make(path);
    }
    this.#key = new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(path));
    const proof = this.#code('the key itself');
    if (!/^[\w-]{43}$/.test(this.#key) || (row && row.proof !== proof)) throw new Error('That is not the key this world\'s wallet codes were made with');
    if (!row) db.prepare('INSERT INTO accounts_key (only_one, proof) VALUES (1, ?)').run(proof);
    const mark = db.prepare('SELECT mark FROM passes_mark').get() as { mark: string } | undefined;
    if (!mark || !existsSync(beside) || String(readFileSync(beside)) !== mark.mark) this.#given(() => db.exec('DELETE FROM passes'));
  }
  /** Do this, by which somebody is signed out: with a new mark. Beside first: stopped in between, the two differ, and that is the safe way. */
  #given(up: () => void) {
    const { db, beside } = this, mark = randomBytes(18).toString('base64url'), part = `${beside}.part`;
    writeFileSync(part, mark, { mode: 0o600 }); flush(part); renameSync(part, beside); flush(dirname(beside));
    db.exec('BEGIN IMMEDIATE');
    try { db.prepare('INSERT OR REPLACE INTO passes_mark (only_one, mark) VALUES (1, ?)').run(mark); up(); db.exec('COMMIT'); }
    catch (e) { try { db.exec('ROLLBACK'); } catch { /* nothing was open */ } throw e; }
  }
  #code(text: string) { return createHmac('sha256', this.#key).update(text).digest('base64url'); }

  /** Whose wallet it is. */
  of(wallet: string) {
    const row = this.db.prepare('SELECT id FROM accounts WHERE wallet = ?').get(this.#code(wallet)) as { id: string } | undefined;
    return row && row.id.slice(2);
  }
  has(key: string) { return !!this.db.prepare('SELECT 1 FROM accounts WHERE id = ?').get(internal(key, true)); }
  /** The same, or somebody new. */
  open(wallet: string) {
    const known = this.of(wallet);
    if (known !== undefined) return known;
    const key = randomUUID();
    this.db.prepare('INSERT INTO accounts (id, wallet) VALUES (?, ?)').run(internal(key, true), this.#code(wallet));
    return key;
  }

  /** A browser signed in, by the hash of its secret. */
  admit(key: string, hash: string, until: number, now: number) {
    const id = internal(key, true), { db } = this;
    db.prepare('DELETE FROM passes WHERE until <= ?').run(now);
    db.prepare('INSERT INTO passes (hash, id, until) VALUES (?, ?, ?)').run(hash, id, until);
    const { n } = db.prepare('SELECT count(*) AS n FROM passes WHERE id = ?').get(id) as { n: number };
    if (n > EACH) this.#given(() => db.prepare('DELETE FROM passes WHERE id = ? AND hash NOT IN (SELECT hash FROM passes WHERE id = ? ORDER BY until DESC, rowid DESC LIMIT ?)').run(id, id, EACH));
  }
  /** Who that is. With the wallet they say it is: the pass alone, or somebody else's address with it, is nobody. */
  pass(hash: string, wallet: string, now: number) {
    const row = this.db.prepare('SELECT p.id FROM passes p JOIN accounts a ON a.id = p.id WHERE p.hash = ? AND a.wallet = ? AND p.until > ?').get(hash, this.#code(wallet), now) as { id: string } | undefined;
    return row && row.id.slice(2);
  }
  end(hash: string) {
    if (this.db.prepare('SELECT 1 FROM passes WHERE hash = ?').get(hash)) this.#given(() => this.db.prepare('DELETE FROM passes WHERE hash = ?').run(hash));
  }

  /** Before anybody is in: whoever signed in once, did nothing that is kept, and whose sign-in has run out. They have to go
   * by the list of who was erased: nobody could put them on it later, and an older copy still has them. */
  tidy(now: number) {
    this.db.prepare('DELETE FROM passes WHERE until <= ?').run(now);
    return (this.db.prepare(`SELECT id FROM accounts WHERE id NOT IN (SELECT id FROM passes) AND id NOT IN (SELECT key FROM people)
      AND id NOT IN (SELECT person FROM receipts) AND id NOT IN (SELECT person FROM witnesses)`).all() as { id: string }[]).map((r) => r.id);
  }
}

/** Whole and on the disk before it has its own name, and never over one that is there. */
function make(path: string) {
  const part = `${path}.${randomBytes(9).toString('base64url')}.part`;
  try {
    writeFileSync(part, randomBytes(32).toString('base64url'), { mode: 0o600 });
    chmodSync(part, 0o600);
    flush(part); linkSync(part, path); flush(dirname(path));
  } finally { rmSync(part, { force: true }); }
}
