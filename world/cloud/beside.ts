// What the world needs at hand of what is kept apart from it (records.ts). Reading is at once, from here. Whatever is added
// goes there first, and counts here only once it is there for good.
import { Accounts, type Beside } from '../server/accounts';
import type { Database } from '../server/database';
import type { CloudDatabase } from './database';
import { coded, damaged, lost, missing, NOTHING, sound, type All, type Line, type List, type Row } from '../server/list';

/** The list of who was erased. */
export class Listed implements List {
  /** On the list for good, and not yet shown to the world. */
  #more: Row[] = [];
  constructor(private all?: All) { if (all && !sound(all)) throw damaged(); }
  get last() { const rows = this.#more.length ? this.#more : this.all?.rows; return rows?.length ? rows[rows.length - 1].n : 0; }
  /** All of it, shown or not. */
  get full(): All | undefined { return this.all && { rows: [...this.all.rows, ...this.#more], secret: this.all.secret }; }

  /** What has been added. Undefined: nothing the world hasn't been shown. */
  take({ rows, secret }: All) {
    this.all ??= { rows: [], secret };
    const more = [...this.#more, ...rows.filter((l) => l.n > this.last)];
    if (secret !== this.all.secret || (more.length && !sound({ rows: [...this.all.rows, ...more], secret }))) throw damaged();
    this.#more = more;
  }
  /** Now the world finds them there, and does what is on it. `but`: whom it erases by itself. */
  show(but?: string) {
    if (!this.all) return;
    const who = but === undefined ? undefined : coded(this.all.secret, but), at = this.#more.findIndex((l) => l.who === who), n = at < 0 ? this.#more.length : at;
    this.all = { ...this.all, rows: [...this.all.rows, ...this.#more.splice(0, n)] };
  }
  add(world: string, keys: readonly string[]) {
    const { all } = this;
    if (!all || this.#more.length !== keys.length || !keys.every((key, i) => this.#more[i].world === world && this.#more[i].who === coded(all.secret, key))) throw new Error('Not on the list of erased employees yet');
    this.show();
  }
  since(world: string, mark: Line | undefined) {
    if (!this.all) { if (mark) throw lost(); return NOTHING; }
    return missing(this.all, world, mark);
  }
  stamp() { return String(this.all?.rows.length ?? ''); }
}

/** The mark of the latest state (accounts.ts). What this server is about to change it to is written down in the world first: stopped
 * in between, that says it is the latest all the same, and only then everybody signs in once more. */
export class Marks implements Beside {
  #may: string[];
  #turn: Promise<unknown> = Promise.resolve();
  #over = false;
  /** `mark`: what is on record. `tell`: puts another there. */
  constructor(private db: Database, private mark: string, private tell: (from: string[], to: string) => Promise<unknown>) { this.#may = [mark]; }
  read() { return this.mark; }
  /** No more of them. Those under way are waited for: whoever opens the world next has to find on record what is so for good. */
  end() { this.#over = true; return this.#turn; }
  /** One after the other. */
  turn(mark: string, deed: () => void) {
    if (this.#over) return Promise.reject(new Error('That world is over'));
    const done = this.#turn.then(async () => {
      ahead(this.db, mark);
      const from = this.#may;
      this.#may = [...from, mark]; // (until it is certain)
      await this.tell(from, mark);
      this.mark = mark; this.#may = [mark];
      deed();
      settled(this.db);
    });
    this.#turn = done.catch(() => {});
    return done;
  }
}
/** And whoever has been taken out of the world and isn't on the list yet (world.ts, `#leave`). */
export const TABLES = `CREATE TABLE IF NOT EXISTS marks_ahead (mark TEXT PRIMARY KEY) STRICT;
  CREATE TABLE IF NOT EXISTS leaving (id TEXT PRIMARY KEY) STRICT;`;
export const ahead = (db: Database, mark: string) => { db.prepare('INSERT OR IGNORE INTO marks_ahead (mark) VALUES (?)').run(mark); };
export const wasAhead = (db: Database, mark: string) => !!db.prepare('SELECT 1 FROM marks_ahead WHERE mark = ?').get(mark);
export const settled = (db: Database) => { db.exec('DELETE FROM marks_ahead'); };

/** Who is signed in, remembered for as long as nothing at all is written: every line is looked at once a second (gateway.ts), and there
 * is only so much reading in a day. Nobody but this object ever writes in this storage, so nothing can change behind its back. */
export class Signed extends Accounts {
  #known = new Map<string, { key: string; until: number }>(); #at = -1;
  constructor(private store: CloudDatabase, key: string, beside: Beside) { super(store, key, beside); }
  protected found(hash: string, wallet: string) {
    if (this.#at !== this.store.changes) { this.#known.clear(); this.#at = this.store.changes; }
    const name = `${hash} ${wallet}`, known = this.#known.get(name) ?? super.found(hash, wallet);
    if (known) this.#known.set(name, known);
    return known;
  }
}
