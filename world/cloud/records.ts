// What must never go back when the world does: who was erased (server/list.ts), and which state of the world is the latest.
// And the daily copies of the world. In an object of its own, so that putting back an older moment of the world, by us or with
// Cloudflare's own history, leaves this as it is. No names and no wallets: codes and random marks.
//
// Every state of the world has a mark, and gets another each time somebody signs out or is forgotten. Each mark knows the one
// before it. So a state is only ever a step back if it is on the way to what there is now: anything that was left behind by
// going back is not, and can never be put on again. (Put back an older copy, somebody comes back and is forgotten there, put on
// a newer one from before that, where he goes by another name: he would be back. That is what this stops.)
import { DurableObject } from 'cloudflare:workers';
import { randomBytes } from 'node:crypto';
import { append, coded, read, TABLES, type All } from '../server/list';
import type { Event, Head, Person } from './copies';
import { CloudDatabase } from './database';
import { CLOSES, alert, dayOf, KINDS, LEVELS, word, type Kind, type Spent } from './usage';

/** A state of the world: which mark it has, and how far it had got. */
export type State = { mark: string; revision: number };
export type Known = Partial<State> & { world?: string; opened?: number; list?: All };
export type Copy = { id: number; at: number; why: string; revision: number; people: number };

const DAY = 86_400_000, KEEP = 7 * DAY;  // ms a copy is kept
const OFTEN = 23.5 * 3_600_000;           // ms after which there is to be another

export class Records extends DurableObject<Env> {
  #db = new CloudDatabase(this.ctx.storage);
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.#db.whole(() => this.#db.exec(`CREATE TABLE IF NOT EXISTS known (only_one INTEGER PRIMARY KEY CHECK (only_one = 1), world TEXT NOT NULL, mark TEXT NOT NULL, revision INTEGER NOT NULL, opened INTEGER NOT NULL) STRICT;
      CREATE TABLE IF NOT EXISTS marks (mark TEXT PRIMARY KEY, before TEXT, till INTEGER) STRICT;
      CREATE TABLE IF NOT EXISTS copies (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, why TEXT NOT NULL, whole INTEGER NOT NULL, mark TEXT NOT NULL, revision INTEGER NOT NULL, head TEXT NOT NULL) STRICT;
      CREATE TABLE IF NOT EXISTS kept (copy INTEGER NOT NULL, person TEXT NOT NULL, data TEXT NOT NULL, PRIMARY KEY (copy, person)) STRICT, WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS history (sequence INTEGER PRIMARY KEY, data TEXT NOT NULL) STRICT;
      CREATE TABLE IF NOT EXISTS spent (day TEXT PRIMARY KEY, worker REAL NOT NULL, requests REAL NOT NULL, written REAL NOT NULL, read REAL NOT NULL, account REAL NOT NULL) STRICT, WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS told (day TEXT NOT NULL, what TEXT NOT NULL, PRIMARY KEY (day, what)) STRICT, WITHOUT ROWID;`));
    this.#counted = { written: this.#db.written, read: this.#db.read }; // (it starts again and again, whoever asks)
  }
  #get<T>(sql: string, ...v: (string | number)[]) { return this.#db.prepare(sql).get(...v) as T | undefined; }
  #all<T>(sql: string, ...v: (string | number)[]) { return this.#db.prepare(sql).all(...v) as T[]; }
  #run(sql: string, ...v: (string | number)[]) { this.#db.prepare(sql).run(...v); }

  // ---------- which state is the latest ----------

  /** What is so now. */
  known(): Known { return { ...this.#now(), list: this.#list() }; }
  /** What a world has to know before it opens. It gets a number: what an earlier opening still had under way comes too late from here
   * on, as when a server that is no more had just sent it off. */
  opening(): Known { this.#run('UPDATE known SET opened = opened + 1'); return this.known(); }
  #now() { return this.#get<{ world: string; opened: number } & State>('SELECT world, mark, revision, opened FROM known'); }

  /** The very first world. There is only ever one. */
  begin(world: string, { mark, revision }: State) {
    const now = this.#now();
    if (now) { if (now.world === world && now.mark === mark) return; throw new Error('There is a world already'); }
    this.#db.whole(() => { this.#run('INSERT INTO known (only_one, world, mark, revision, opened) VALUES (1, ?, ?, ?, 1)', world, mark, revision); this.#run('INSERT INTO marks (mark) VALUES (?)', mark); });
  }
  #next(to: string, before: string, revision: number) {
    this.#run('INSERT INTO marks (mark, before) VALUES (?, ?)', to, before);
    this.#run('UPDATE known SET mark = ?, revision = ?', to, revision);
  }

  /** Another mark. `from`: what the world may have now, as far as it knows. `opened`: the number of its opening. */
  turn(from: string[], to: State, opened: number) {
    const now = this.#now();
    if (now && now.opened !== opened) throw new Error('That world is over');
    if (now?.mark === to.mark) return;
    if (!now || !from.includes(now.mark)) throw new Error('That is not the latest state of the world');
    this.#db.whole(() => this.#next(to.mark, now.mark, to.revision));
  }

  /** Back to an earlier state, from here on under another mark. Refused unless it is on the way to what there is now. Every copy
   * made after it is left behind, and goes. */
  back(world: string, state: State, to: string) {
    const now = this.#now();
    if (!now || now.world !== world) throw new Error('That is another world');
    if (!this.#before(now, state)) throw new Error('left behind');
    this.#db.whole(() => {
      this.#run('UPDATE marks SET till = ? WHERE mark = ?', state.revision, state.mark);
      this.#next(to, state.mark, state.revision);
      const after = this.#now()!, over = this.#all<{ id: number } & State>('SELECT id, mark, revision FROM copies').filter((c) => !this.#before(after, c));
      for (const { id } of over) this.#drop(id);
      const { n } = this.#get<{ n: number }>("SELECT coalesce(max(json_extract(head, '$.events')), 0) AS n FROM copies")!;
      this.#run('DELETE FROM history WHERE sequence > ?', n);
    });
  }
  #before(now: State, { mark, revision }: State) {
    if (mark === now.mark) return true; // (whatever it says: nothing has been left behind of it since)
    const on = this.#get<{ till: number | null }>(`WITH RECURSIVE way (mark, before, till) AS (SELECT mark, before, till FROM marks WHERE mark = ?
      UNION ALL SELECT m.mark, m.before, m.till FROM marks m JOIN way w ON m.mark = w.before) SELECT till FROM way WHERE mark = ?`, now.mark, mark);
    return !!on && (on.till === null || revision <= on.till);
  }

  // ---------- who was erased ----------

  #list(): All | undefined { return this.#get("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'list'") ? read(this.#db) : undefined; }
  /** On the list for good, and out of every copy, before this returns. Gives everything on it after line `after`, so that nothing
   * is missed if an answer was lost. */
  add(world: string, keys: string[], after: number): All {
    const db = this.#db;
    if (keys.length && this.#now()?.world !== world) throw new Error('That is another world');
    if (keys.length) db.whole(() => {
      let all = this.#list();
      if (!all) {
        all = { rows: [], secret: randomBytes(32).toString('base64url') };
        db.exec(TABLES);
        this.#run('INSERT INTO secret (only_one, secret) VALUES (1, ?)', all.secret);
      }
      append(db, all, world, keys);
      for (const { id } of this.#all<{ id: number }>('SELECT id FROM copies')) for (const key of keys) this.#run('DELETE FROM kept WHERE copy = ? AND person = ?', id, key);
    });
    const all = this.#list();
    return all ? { rows: all.rows.filter((l) => l.n > after), secret: all.secret } : { rows: [], secret: '' };
  }

  // ---------- copies ----------

  /** Whether it is time for one. Those that are too old go: all but the last whole one, if the world can't make another. */
  due(now: number) {
    this.#db.whole(() => {
      for (const { id } of this.#all<{ id: number }>('SELECT id FROM copies WHERE at < ? AND id NOT IN (SELECT id FROM copies WHERE whole = 1 ORDER BY id DESC LIMIT 1)', now - KEEP)) this.#drop(id);
    });
    const last = this.#last();
    return !last || last.at <= now - OFTEN || last.at > now + DAY; // (or the clock was wrong)
  }
  #last() { return this.#get<{ id: number; at: number } & State>('SELECT id, at, mark, revision FROM copies WHERE whole = 1 ORDER BY id DESC LIMIT 1'); }
  #drop(id: number) { this.#run('DELETE FROM kept WHERE copy = ?', id); this.#run('DELETE FROM copies WHERE id = ?', id); }

  /** A new one, in pieces: this, `more` and `done`. `after`: the events kept already. Nothing to do if nothing has happened since the last. */
  copy(at: number, why: string, state: State): { id: number; after: number; same: boolean } {
    const last = this.#last(), after = this.#get<{ n: number }>('SELECT coalesce(max(sequence), 0) AS n FROM history')!.n;
    if (last && last.mark === state.mark && last.revision === state.revision) { this.#run('UPDATE copies SET at = ? WHERE id = ?', at, last.id); return { id: last.id, after, same: true }; }
    return this.#db.whole(() => {
      for (const { id } of this.#all<{ id: number }>('SELECT id FROM copies WHERE whole = 0')) this.#drop(id); // (stopped halfway)
      this.#run('INSERT INTO copies (at, why, whole, mark, revision, head) VALUES (?, ?, 0, ?, ?, ?)', at, why, state.mark, state.revision, '{}');
      return { id: this.#get<{ id: number }>('SELECT max(id) AS id FROM copies')!.id, after, same: false };
    });
  }
  more(copy: number, people: Person[], events: Event[]) {
    const all = this.#list(), gone = new Set(all?.rows.map((l) => l.who));
    this.#db.whole(() => {
      this.#half(copy);
      for (const p of people) if (!all || !gone.has(coded(all.secret, p.id))) this.#run('INSERT INTO kept (copy, person, data) VALUES (?, ?, ?)', copy, p.id, JSON.stringify(p));
      for (const e of events) this.#run('INSERT INTO history (sequence, data) VALUES (?, ?)', e[0], JSON.stringify(e));
    });
  }
  done(copy: number, head: Head) {
    this.#db.whole(() => {
      this.#half(copy);
      if (this.#get<{ n: number }>('SELECT count(*) AS n FROM history WHERE sequence <= ?', head.events)!.n !== head.events) throw new Error('Something is missing from that copy');
      this.#run('UPDATE copies SET whole = 1, head = ?, mark = ?, revision = ? WHERE id = ?', JSON.stringify(head), head.mark, head.revision, copy);
      this.#run('UPDATE known SET revision = max(revision, ?) WHERE mark = ?', head.revision, head.mark);
    });
  }
  #half(copy: number) { if (!this.#get('SELECT 1 FROM copies WHERE id = ? AND whole = 0', copy)) throw new Error('No such copy'); }

  copies(): Copy[] { return this.#all<Copy>('SELECT id, at, why, revision, (SELECT count(*) FROM kept WHERE copy = id) AS people FROM copies WHERE whole = 1 ORDER BY id DESC'); }
  head(copy: number): Head | undefined { const row = this.#get<{ head: string }>('SELECT head FROM copies WHERE id = ? AND whole = 1', copy); return row && JSON.parse(row.head); }
  /** What comes after these, a piece at a time: empty at the end. */
  people(copy: number, after: string): Person[] { return this.#some(this.#db.prepare('SELECT data FROM kept WHERE copy = ? AND person > ? ORDER BY person LIMIT 500').all(copy, after)); }
  events(after: number, last: number): Event[] { return this.#some(this.#db.prepare('SELECT data FROM history WHERE sequence > ? AND sequence <= ? ORDER BY sequence LIMIT 2000').all(after, last)); }
  #some<T>(rows: unknown[]) {
    const some: T[] = []; let size = 0;
    for (const { data } of rows as { data: string }[]) { if (some.length && (size += data.length) > 8_000_000) break; some.push(JSON.parse(data) as T); }
    return some;
  }

  // ---------- how much of a day's worth is used, and who hears of it ----------

  #counted = { written: 0, read: 0 };
  /** So much more than what was said before (`account`: so much in all). Whether that is enough for today. Writing that down is something
   * used as well, but not when it is the way in with its knocks (`worker`): every place it runs says so by itself, so that anybody
   * could close the bunker by knocking at enough of them. */
  spend(more: Partial<Spent>): boolean {
    const now = Date.now(), day = dayOf(now), db = this.#db, own = more.worker === undefined ? 1 : 0;
    const since = { written: db.written - this.#counted.written, read: db.read - this.#counted.read };
    const spent = db.whole(() => {
      const old = this.#get<Spent>('SELECT worker, requests, written, read, account FROM spent WHERE day = ?', day);
      if (!old) for (const t of ['spent', 'told']) this.#run(`DELETE FROM ${t} WHERE day < ?`, dayOf(now - KEEP));
      const next = { worker: (old?.worker ?? 0) + (more.worker ?? 0), requests: (old?.requests ?? 0) + (more.requests ?? 0) + own, written: (old?.written ?? 0) + (more.written ?? 0) + since.written + own, read: (old?.read ?? 0) + (more.read ?? 0) + since.read + own, account: Math.max(old?.account ?? 0, more.account ?? 0) };
      this.#run('INSERT OR REPLACE INTO spent (day, worker, requests, written, read, account) VALUES (?, ?, ?, ?, ?, ?)', day, next.worker, next.requests, next.written, next.read, next.account);
      return next;
    }), most = this.env.DAILY;
    this.#counted = { written: db.written, read: db.read };
    for (const kind of Object.keys(KINDS) as Kind[]) {
      const level = LEVELS.filter((l) => spent[kind] >= l * most[kind]).pop();
      if (level) this.tell(`${kind} ${level}`, word(kind, spent[kind], most[kind], level, now));
    }
    return this.#enough(spent);
  }
  #enough(spent: Spent) { return CLOSES.some((k) => spent[k] >= this.env.DAILY[k]); }

  /** Once a day for each thing. If it doesn't get there it is said again the next time. */
  tell(what: string, text: string) {
    const day = dayOf(Date.now());
    if (this.#get('SELECT 1 FROM told WHERE day = ? AND what = ?', day, what)) return;
    this.#run('INSERT INTO told (day, what) VALUES (?, ?)', day, what);
    console.log(JSON.stringify({ type: 'alert', what }));
    if (!this.env.ALERTS) return;
    this.ctx.waitUntil((async () => {
      if (!await alert(this.env, text)) { this.#run('DELETE FROM told WHERE day = ? AND what = ?', day, what); console.log(JSON.stringify({ type: 'alert-failed', what })); }
    })());
  }

  /** For whoever looks after it: numbers alone. */
  state() { return { today: this.#get<Spent>('SELECT worker, requests, written, read, account FROM spent WHERE day = ?', dayOf(Date.now())), copies: this.copies(), erased: this.#list()?.rows.length ?? 0, bytes: this.ctx.storage.sql.databaseSize }; }
}
