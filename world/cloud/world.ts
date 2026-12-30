// The shared bunker on Cloudflare: one object that has the world, its gateway and who is signed in, and one thing at a time
// happens in it. The rules, the way in and the storage are the ones the Mac's own server has (server/node.ts): here is only
// what is different about where it runs.
//
//   · It can stop at any moment, without a word. Whoever is in comes in again by themselves. What had happened is stored.
//   · It sleeps when nobody is there. The world stands still meanwhile, and goes on where it was.
//   · What must never go back with it is kept apart (records.ts).
import { DurableObject } from 'cloudflare:workers';
import { createHash, createHmac, randomBytes, randomUUID } from 'node:crypto';
import { keccak, readEmployee, signedBy } from 'website';
import { rules } from '../character/doris';
import { Simulation } from '../../bunker/src/simulation';
import { join, SCHEMA } from '../core/store';
import { chance } from '../server/chance';
import { internal, World as Bunker, type LogEntry } from '../core/world';
import { markOf, proofWith, tables } from '../server/accounts';
import { Gateway, type Entry, type Wire } from '../server/gateway';
import { Limits, networks } from '../server/limits';
import { ownLinesIn } from '../server/own-lines';
import { strike } from '../server/list';
import { RowStore } from '../server/rows';
import { answer, ASKS, cookie, fields, MOST, type Answer } from '../server/signing';
import type { Secrets } from '../server/tickets';
import { PASS, SIGNING, WalletTickets } from '../server/wallets';
import { inside } from './door';
import { ahead, Listed, Marks, settled, Signed, TABLES, wasAhead } from './beside';
import { pieces, put, saved as sound, take, type Whole } from './copies';
import { CloudDatabase } from './database';
import { alert, dayOf } from './usage';
import { bodyOf, COOKIE, FROM, say, type Far } from './http';
import type { Records } from './records';

const EVERY = 100;                         // ms between passes
const MARK = 'cloud-';                     // how a world made here is called, so no other is ever opened
const REST = 20_000;                       // ms awake after the last sign of anybody
const COUNT = 60_000;                      // ms between two times it says how much it has used
const AGAIN = 30_000;                      // ms before a world that wouldn't open is tried again
const secrets: Secrets = { make: () => randomBytes(32).toString('base64url'), hash: (s) => createHash('sha256').update(s).digest('base64url') };
let last = 0;
/** Never back. (Between two things that come in from outside, no time goes by here at all.) */
const steady = () => (last = Math.max(last, performance.now()));

/** One opening of the world. Whoever holds on to it while they wait for something may find it over: then it does nothing any more
 * (`#end`), and there may be another. */
type Live = { id: string; gateway: Gateway; tickets: WalletTickets; accounts: Signed; list: Listed; marks: Marks; db: CloudDatabase; over: boolean };
type Here = { id: string; schema: number; revision: number };
/** Why the world doesn't open. Nothing is repaired by itself: somebody has to look. */
export class Shut extends Error { constructor(readonly why: 'secrets' | 'empty' | 'other' | 'records' | 'old' | 'changing') { super('The world stays shut: ' + why); } }

export class World extends DurableObject<Env> {
  #db = new CloudDatabase(this.ctx.storage);
  #live?: Promise<Live>;
  #ending: Promise<unknown> = Promise.resolve();
  #failed?: { at: number; error: unknown };
  #timer?: ReturnType<typeof setInterval>;
  #changing = false;                       // another state is being put in its place
  #limits = new Limits(steady);
  #veil = randomBytes(32).toString('base64url'); // by which an address is a code here, until the next start
  #till = 0;                               // awake until then, whoever is there

  get #records() { return this.env.RECORDS.get(this.env.RECORDS.idFromName('records'), { locationHint: 'wnam' }) as unknown as Far<Records>; }
  #log(entry: Entry | LogEntry | { type: string; [more: string]: unknown }) { console.log(JSON.stringify(entry)); }
  #told = new Map<string, string>();
  /** Whoever looks after it hears of it, once a day (records.ts). If that can't be written down there, it is said from here. */
  #tell(what: string, text: string) {
    const { env } = this, day = dayOf(Date.now());
    this.#records.tell(what, text).catch(async () => {
      if (!env.ALERTS || this.#told.get(what) === day) return;
      this.#told.set(what, day);
      if (!await alert(env, text)) this.#told.delete(what);
    }).catch(() => {});
  }
  /** What the world says of itself. When its storage stops, as at the end of what Cloudflare gives in a day, somebody has to know. */
  #heard(e: LogEntry) {
    this.#log(e);
    if (e.type === 'down') this.#tell('down', "The shared bunker can't use its storage. It tries again by itself, and nothing new is kept meanwhile. If it goes on, look at the log. ☢️");
  }

  // ---------- opening ----------

  /** The world, open. One attempt for everybody who asks meanwhile. */
  #open(): Promise<Live> {
    if (this.#changing) return Promise.reject(new Shut('changing'));
    if (this.#failed && steady() - this.#failed.at < AGAIN) return Promise.reject(this.#failed.error);
    return this.#live ??= this.#ending.then(() => this.#start()).then((live) => { this.#failed = undefined; return live; }, (error) => {
      this.#live = undefined; this.#failed = { at: steady(), error };
      const why = error instanceof Shut ? error.why : message(error);
      this.#log({ type: 'shut', why });
      this.#count();
      this.#tell('shut', `The shared bunker doesn't open (${error instanceof Shut ? why : 'a fault: see the log'}). Everybody has their own meanwhile. ☢️`);
      throw error;
    });
  }

  /** As it is in the storage now. */
  get #here() { return this.#db.prepare('SELECT id, schema, revision FROM world').get() as Here | undefined; }

  async #start(): Promise<Live> {
    const { env } = this, db = this.#db.lent(), key = env.WALLETS_KEY?.trim();
    if (!key) throw new Shut('secrets');
    const known = await this.#records.opening(), list = new Listed(known.list);
    let copied: number | undefined;
    const store = new RowStore(db, list, { settle: () => {}, make: () => { if (copied === undefined || copied !== this.#here?.revision) throw new Error('There is no copy of it yet'); } });
    tables(db); db.exec(TABLES);
    // Which state of which world is this? Only the latest of the one and only is ever opened.
    const here = this.#here, mark = markOf(db);
    if (known.world === undefined) { if (mark !== undefined) throw new Shut('records'); }
    else if (!here) throw new Shut('empty');
    else if (here.id !== known.world) throw new Shut('other');
    else if (mark === known.mark ? here.revision < known.revision! : !wasAhead(db, known.mark!)) throw new Shut('old');

    const saved = store.load(); // (reading it does what is on the list)
    let first = !saved;
    const ids = () => { const id = randomUUID(); if (!first) return id; first = false; return MARK + id; };
    if (saved && !saved.world.id.startsWith(MARK)) throw new Shut('other');
    // (A newer version with another layout: nothing is changed before there is a copy of how it was.)
    if (saved && saved.world.schema !== SCHEMA) { await this.#copy('before a new version'); copied = this.#here!.revision; }
    const hers = env.LINES === undefined ? { state: 'none', lines: {} } as const : ownLinesIn(env.LINES);
    const world = Bunker.open(store, { ids, log: (e) => this.#heard(e), chance, rules: () => rules(hers.lines) });
    const now = known.mark ?? secrets.make();
    if (known.mark === undefined) { ahead(db, now); await this.#records.begin(world.id, { mark: now, revision: this.#here!.revision }); }
    // (A new world, or stopped as somebody was being signed out: nobody is signed in any more, and everybody signs once.)
    if (mark !== now) db.whole(() => { db.exec('DELETE FROM passes'); db.prepare('INSERT OR REPLACE INTO passes_mark (only_one, mark) VALUES (1, ?)').run(now); });
    settled(db);
    const marks = new Marks(db, now, (from, to) => this.#records.turn(from, { mark: to, revision: this.#here!.revision }, known.opened ?? 1));
    const accounts = new Signed(db, key, marks), sealed = randomBytes(32).toString('base64url');
    const tickets = new WalletTickets({ book: accounts, secrets, now: steady, utc: () => Date.now(), later: (f, ms) => setTimeout(f, ms), keccak,
      seal: (text) => createHmac('sha256', sealed).update(text).digest('hex'),
      signed: (wallet, text, signature) => signedBy(wallet, text, signature, env),
      kept: async (wallet) => readEmployee(await env.EMPLOYEES?.get(wallet, 'json'))?.traits });
    const gateway = new Gateway(world, { tickets, secrets, now: steady, utc: () => Date.now(), log: (e) => this.#log(e) });
    this.#log({ type: 'started', lines: hers.state });
    return { id: world.id, gateway, tickets, accounts, list, marks, db, over: false };
  }
  /** Saved and over, if it was open: everybody hears that it stops. Inside `#alone`. A message on its way, a request waiting for the rest
   * of what is sent, a signature being looked at: whatever still holds it wakes nothing, signs nobody in or out and writes nothing. */
  async #end() {
    const live = await this.#live?.catch(() => undefined);
    this.#live = undefined;
    clearInterval(this.#timer!); this.#timer = undefined;
    if (!live) return;
    live.over = true;
    live.gateway.stop();
    await (this.#ending = live.marks.end().then(() => live.db.end()));
  }

  /** Awake for so long at least, and as long as anybody is there. */
  #wake({ gateway, over }: Live, ms = REST) {
    if (over) return; // (its clock would keep the one there is now from ever starting)
    this.#till = Math.max(this.#till, steady() + ms);
    if (this.#timer !== undefined) return;
    const pass = () => {
      try { gateway.pass(); } catch (e) { this.#log({ type: 'pass-failed', error: message(e) }); }
      if (steady() - this.#countedAt > COUNT) this.#count();
      if (gateway.busy) this.#till = Math.max(this.#till, steady() + REST);
      else if (steady() >= this.#till) { clearInterval(this.#timer!); this.#timer = undefined; this.#count(); this.#log({ type: 'asleep' }); }
    };
    this.#timer = setInterval(pass, EVERY);
    pass();
  }

  // ---------- a day's worth ----------

  #used = { requests: 0, messages: 0, written: 0, read: 0 };
  #countedAt = 0;
  #closed?: string;                        // the day it is closed for: it has had enough
  /** Says what it has used since it last did. */
  #count() {
    const { requests, messages, written, read } = this.#used, more = { requests: requests + messages / 20, written: this.#db.written - written, read: this.#db.read - read };
    this.#countedAt = steady();
    if (!requests && !messages && !more.written && !more.read) return;
    this.#used = { requests: 0, messages: 0, written: this.#db.written, read: this.#db.read };
    this.#records.spend(more).then((enough) => { if (enough) return this.#enoughForToday(); }, () => { this.#used.requests += requests; this.#used.messages += messages; this.#used.written -= more.written; this.#used.read -= more.read; });
  }
  /** Saved, and everybody hears that it stops: they have their own from there on. "Forget me" goes on working. */
  #enoughForToday() {
    if (this.#over) return;
    this.#closed = dayOf(Date.now());
    return this.#alone(async () => {
      await this.#end();
      this.#log({ type: 'enough-for-today' });
    });
  }
  get #over() { return this.#closed !== undefined && this.#closed === dayOf(Date.now()); }

  // ---------- from outside ----------

  /** Only ever from worker.ts, which has looked at who may ask, and from where. */
  async fetch(q: Request): Promise<Response> {
    const url = new URL(q.url), path = url.pathname;
    const from = networks(q.headers.get(FROM) ?? '').map((net) => createHmac('sha256', this.#veil).update(net).digest('base64url'));
    this.#used.requests++;
    // The way in has looked at this already. But that can be the old one for a moment, while a new version gets round to everywhere, and
    // the old one lets in somebody whose invitation is over. Of this there is only ever one, with the list it started with.
    if (!inside(q, this.env)) return say(401, { why: 'door' });
    if (this.#over && (path === '/world' || path === '/ticket')) return say(503, { why: 'unsure' });
    const signs = path === '/challenge' || path === '/sign-in' || path === '/forget';
    if (!this.#limits.may(from, path === '/world' ? 'line' : 'ask') || (signs && !this.#limits.may(from, 'sign'))) return this.#enough('asking');
    if (path !== '/world' && !(path in ASKS)) return say(404);
    // All that is sent first: whoever takes their time over it finds the world as it is by then.
    const body = path === '/world' ? '' : await bodyOf(q, MOST);
    if (body === undefined) return say(413);
    const m = path === '/world' ? {} : fields(body, ASKS[path]);
    if (!m) return say(400);
    let live: Live;
    try { live = await this.#open(); } catch { return say(503, { why: 'unsure' }); }
    if (live.over || (this.#over && (path === '/world' || path === '/ticket'))) return say(503, { why: 'unsure' }); // (just now)
    try {
      if (path === '/world') return this.#line(q, live, from);
      this.#wake(live, path === '/challenge' ? SIGNING + REST : REST); // (what he signs is only good as long as this stays awake)
      const ask = () => answer(live.tickets, { erase: (key) => this.#forget(live, key) }, path, m, url.origin, cookie(COOKIE, q.headers.get('cookie')));
      const got = path === '/sign-in' || path === '/forget' ? await this.#limits.check<Answer>(from, ask, ([code]) => code === 401) : await ask();
      if (!got) return this.#enough('signatures');
      const [code, text, set] = got;
      // Nobody is told that nothing is kept of them while a copy may still have them: tidied away here, and not yet out of those.
      if (path === '/forget' && code === 200) await this.#left(live);
      return say(code, text, set === undefined ? {} : { 'set-cookie': `${COOKIE}=${set}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=${set ? PASS / 1000 : 0}` });
    } catch (e) {
      this.#log({ type: 'ask-failed', path, error: message(e) });
      return say(503, { why: 'unsure' });
    }
  }

  #said = -Infinity;
  /** Too much from one place. In the log once a minute at most: whoever does this doesn't get to fill it. */
  #enough(of: string) {
    if (steady() - this.#said > 60_000) { this.#said = steady(); this.#log({ type: 'too-much', of }); }
    return say(429, { why: 'unsure' }, { 'retry-after': '10' });
  }

  #line(q: Request, live: Live, from: string[]) {
    if (q.headers.get('upgrade')?.toLowerCase() !== 'websocket') return say(426);
    const pass = cookie(COOKIE, q.headers.get('cookie'));
    if (live.gateway.refuses(from, pass)) return this.#enough('lines');
    const { 0: theirs, 1: ws } = new WebSocketPair();
    ws.accept();
    let over = false;
    const shut = (code: number, why: string) => { if (over) return; over = true; try { ws.close(code, why); } catch { /* it has gone */ } };
    const wire: Wire = { send: (text) => { if (over) return; try { ws.send(text); } catch { over = true; } }, close: shut, cut: () => shut(1013, 'lost') };
    this.#wake(live);
    const line = live.gateway.open(wire, pass, from);
    ws.addEventListener('message', ({ data }) => { this.#used.messages++; this.#wake(live); line.text(typeof data === 'string' ? data : ''); });
    ws.addEventListener('close', () => { shut(1000, ''); line.lost(); });
    ws.addEventListener('error', () => { over = true; line.lost(); });
    return new Response(null, { status: 101, webSocket: theirs });
  }

  // ---------- forgetting ----------

  #one: Promise<unknown> = Promise.resolve();
  /** One after the other: each is on the list of its own, and nothing is copied or put back in the middle of it. */
  #alone<T>(work: () => Promise<T>): Promise<T> {
    const done = this.#one.then(work);
    this.#one = done.catch(() => {});
    return done;
  }
  /** For good. On record first, and out of every copy: from there on it happens here too, whatever goes wrong next. */
  #forget(live: Live, key: string) {
    return this.#alone(async () => {
      const { list, accounts, gateway } = live, id = internal(key, true);
      try {
        await accounts.turn(); // what there was before this is not the latest any more
        list.take(await this.#records.add(live.id, [id], list.last));
      } catch (e) {
        // It may be on record all the same, only the answer was lost. Then it is done here as soon as that is known.
        this.#log({ type: 'forget-failed', error: message(e) });
        setTimeout(() => { void this.#alone(async () => { if (live.over) return; list.take(await this.#records.add(live.id, [], list.last)); list.show(); this.#wake(live); }).catch(() => {}); }, 1000);
        return false;
      }
      list.show(id); // (whoever is on it before him, if that was cut short)
      this.#wake(live);
      const sure = await gateway.erase(key);
      if (!sure) list.show();
      return sure;
    });
  }
  /** Whoever signed in once, did nothing that is kept, and hasn't been back: every made-up wallet leaves one. Gone here first, so that
   * the same wallet is somebody new from now on; then from the copies. */
  #tidy({ accounts }: Live) {
    const db = this.#db;
    return db.whole(() => { const idle = accounts.tidy(Date.now()); for (const id of idle) { strike(db, id); db.prepare('INSERT INTO leaving (id) VALUES (?)').run(id); } return idle.length; });
  }
  get #leaving() { return (this.#db.prepare('SELECT id FROM leaving LIMIT 1000').all() as { id: string }[]).map((r) => r.id); }
  async #left(live: Live) {
    if (this.#leaving.length) await this.#alone(async () => {
      await this.#leave(live.id, live.list);
      live.list.show();
      this.#wake(live);
    });
  }
  /** Out of the copies, and on the list. Fails if that can't be done now: then they are still to go. */
  async #leave(world: string, list?: Listed) {
    const db = this.#db;
    for (let some = this.#leaving; some.length; some = this.#leaving) {
      const more = await this.#records.add(world, some, list?.last ?? 0);
      list?.take(more);
      db.whole(() => { for (const id of some) db.prepare('DELETE FROM leaving WHERE id = ?').run(id); });
    }
  }

  // ---------- copies ----------

  /** A whole one, of this moment. */
  async #copy(why: string) {
    const records = this.#records, begun = await records.copy(Date.now(), why, { mark: markOf(this.#db)!, revision: this.#here!.revision });
    if (begun.same) return begun.id;
    const { head, people, events } = take(this.#db, begun.after)!; // (all of it at once, and it may be later than when this was asked)
    for (const some of pieces(people)) await records.more(begun.id, some, []);
    for (const some of pieces(events)) await records.more(begun.id, [], some);
    await records.done(begun.id, head);
    this.#log({ type: 'copied', people: people.length, events: events.length });
    return begun.id;
  }

  /** Once a day, and when somebody who looks after it asks. */
  async tend(why = 'daily') {
    const live = await this.#open(), tidied = this.#tidy(live);
    if (tidied) this.#log({ type: 'tidied', accounts: tidied });
    await this.#left(live);
    return this.#alone(() => this.#copy(why));
  }

  /** An older copy in place of what there is. Whoever was forgotten since stays forgotten, and everybody signs in once more.
   * What happened after that copy is gone for good, and so are the copies made after it. */
  back(id: number) {
    return this.#alone(async () => {
      const records = this.#records, head = await records.head(id);
      if (!head) throw new Error('There is no such copy');
      const all: Whole = { head, people: [], events: [] };
      for (let after = '', some; (some = await records.people(id, after)).length; after = some[some.length - 1].id) all.people.push(...some);
      for (let after = 0, some; (some = await records.events(after, head.events)).length; after = some[some.length - 1][0]) all.events.push(...some);
      // Whether it is a sound one, and the key is the one it was made with: before anything is touched.
      Simulation.restore(join(sound(all), head.world, head.schema).checkpoint);
      if (all.events.length !== head.events) throw new Error('Something is missing from that copy');
      if (head.proof !== undefined && head.proof !== proofWith(this.env.WALLETS_KEY)) throw new Error('That copy was made with another key');
      await this.#change(head, (mark) => put(this.#db, all, mark));
    });
  }
  /** The storage is not the latest, because somebody has used Cloudflare's own history on it: go on from there. The same rules. */
  accept() {
    return this.#alone(async () => {
      if (await this.#open().then(() => true, () => false)) throw new Error('It is open: there is nothing to go on from');
      const here = this.#here, mark = markOf(this.#db);
      if (!here || mark === undefined) throw new Error('There is no world here');
      await this.#change({ world: here.id, mark, revision: here.revision }, (to) => { this.#db.exec('DELETE FROM passes'); this.#db.prepare('UPDATE passes_mark SET mark = ?').run(to); });
    });
  }
  async #change(to: { world: string; mark: string; revision: number }, work: (mark: string) => void) {
    this.#changing = true;
    try {
      // Whoever is in hears that it stops, and comes back by themselves.
      const mark = secrets.make();
      await this.#end();
      this.#failed = undefined;
      tables(this.#db); this.#db.exec(TABLES); new RowStore(this.#db);
      // Whoever is still to go out of the copies does so first: that one may have them too.
      await this.#leave(to.world);
      // On record first. Stopped after this, the world stays shut until it is done again: never half of each.
      await this.#records.back(to.world, { mark: to.mark, revision: to.revision }, mark);
      this.#db.whole(() => { work(mark); settled(this.#db); });
      this.#log({ type: 'put-back', revision: to.revision });
    } finally { this.#changing = false; }
    await this.#open();
  }

  /** For whoever looks after it: numbers alone. */
  async state() {
    const why = await this.#open().then(() => undefined, (e) => (e instanceof Shut ? e.why : message(e))), live = why === undefined ? await this.#live : undefined;
    return { open: why === undefined && !this.#over, ...(this.#over && { why: 'enough for today' }), ...(why !== undefined && { why }), awake: this.#timer !== undefined, revision: this.#here?.revision ?? 0, ...(live && live.gateway.count), bytes: this.ctx.storage.sql.databaseSize, apart: await this.#records.state() };
  }
}
const message = (e: unknown) => (e instanceof Error ? e.message : 'unknown');
