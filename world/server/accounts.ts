// Which wallet is which employee, and which browsers are signed in. In the world's own database, so that erasing somebody,
// setting a copy aside and putting an older one back always go for both at once (`strike` in list.ts).
// A wallet is never written down: only a code of it, made with a key that is kept apart from the world. Addresses are
// public, so without that a copy of the world would tell anybody who tries them. The employee's own name is random and says nothing.
//
// An older copy put back still has passes in it that were given up since. So each time one is, a new mark is made and written both
// here and beside the world. Where the two differ, this isn't the latest: nobody is signed in any more, and everybody signs once.
import { createHmac, randomBytes, randomUUID } from 'node:crypto';
import { internal } from '../core/world';
import { whole, type Database } from './database';
import type { Book } from './wallets';

const EACH = 5; // browsers signed in as one employee: past that, the one nearest its end is out

/** The mark kept beside this world, for this world alone. */
export interface Beside {
  /** Undefined: there is none, or it can't be read. */
  read(): string | undefined;
  /** Another one from now on, for good, and only then `deed`: stopped in between the two differ, and that is the safe way. */
  turn(mark: string, deed: () => void): void | Promise<void>;
}

export class Accounts implements Book {
  /** `key`: 43 characters, and the one these codes were made with. */
  constructor(private db: Database, private key: string, private beside: Beside) {
    tables(db);
    const known = proofOf(db), proof = proofWith(key);
    if (!/^[\w-]{43}$/.test(key) || (known !== undefined && known !== proof)) throw new Error('That is not the key this world\'s wallet codes were made with');
    if (known === undefined) db.prepare('INSERT INTO accounts_key (only_one, proof) VALUES (1, ?)').run(proof);
    const mark = markOf(db);
    if (mark === undefined || beside.read() !== mark) void this.#given(() => db.exec('DELETE FROM passes'));
  }
  /** Do this, by which somebody is signed out: with a new mark. */
  #given(up: () => void) {
    const { db } = this, mark = randomBytes(18).toString('base64url');
    return this.beside.turn(mark, () => whole(db, () => { db.prepare('INSERT OR REPLACE INTO passes_mark (only_one, mark) VALUES (1, ?)').run(mark); up(); }));
  }
  /** Another mark, and nobody signed out: what was there before this is no longer the latest. */
  turn() { return this.#given(() => {}); }
  #code(text: string) { return coded(this.key, text); }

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
    if (n > EACH) return this.#given(() => db.prepare('DELETE FROM passes WHERE id = ? AND hash NOT IN (SELECT hash FROM passes WHERE id = ? ORDER BY until DESC, rowid DESC LIMIT ?)').run(id, id, EACH));
  }
  /** Who that is. With the wallet they say it is: the pass alone, or somebody else's address with it, is nobody. */
  pass(hash: string, wallet: string, now: number) {
    const found = this.found(hash, wallet);
    return found && found.until > now ? found.key : undefined;
  }
  protected found(hash: string, wallet: string): { key: string; until: number } | undefined {
    const row = this.db.prepare('SELECT p.id, p.until FROM passes p JOIN accounts a ON a.id = p.id WHERE p.hash = ? AND a.wallet = ?').get(hash, this.#code(wallet)) as { id: string; until: number } | undefined;
    return row && { key: row.id.slice(2), until: row.until };
  }
  end(hash: string) {
    if (this.db.prepare('SELECT 1 FROM passes WHERE hash = ?').get(hash)) return this.#given(() => this.db.prepare('DELETE FROM passes WHERE hash = ?').run(hash));
  }

  /** Whoever signed in once, did nothing that is kept (a room nobody has touched, so nothing but its number), and whose sign-in has run out: every made-up wallet leaves one. They
   * have to go by the list of who was erased: nobody could put them on it later, and an older copy still has them. */
  tidy(now: number) {
    this.db.prepare('DELETE FROM passes WHERE until <= ?').run(now);
    return (this.db.prepare(`SELECT id FROM accounts WHERE id NOT IN (SELECT id FROM passes) AND id NOT IN (SELECT key FROM people WHERE data NOT LIKE '{"home":{"n":%' OR data LIKE '%,%')
      AND id NOT IN (SELECT person FROM receipts) AND id NOT IN (SELECT person FROM witnesses)`).all() as { id: string }[]).map((r) => r.id);
  }
}

export function tables(db: Database) {
  db.exec(`CREATE TABLE IF NOT EXISTS accounts (id TEXT PRIMARY KEY, wallet TEXT NOT NULL UNIQUE) STRICT;
    CREATE TABLE IF NOT EXISTS passes (hash TEXT PRIMARY KEY, id TEXT NOT NULL, until INTEGER NOT NULL) STRICT;
    CREATE TABLE IF NOT EXISTS accounts_key (only_one INTEGER PRIMARY KEY CHECK (only_one = 1), proof TEXT NOT NULL) STRICT;
    CREATE TABLE IF NOT EXISTS passes_mark (only_one INTEGER PRIMARY KEY CHECK (only_one = 1), mark TEXT NOT NULL) STRICT;`);
}
const coded = (key: string, text: string) => createHmac('sha256', key).update(text).digest('base64url');
export const proofWith = (key = '') => coded(key.trim(), 'the key itself');
/** By which the key these codes were made with is known again. Undefined: there are none yet. */
export const proofOf = (db: Database) => (db.prepare('SELECT proof FROM accounts_key').get() as { proof: string } | undefined)?.proof;
export const markOf = (db: Database) => (db.prepare('SELECT mark FROM passes_mark').get() as { mark: string } | undefined)?.mark;
