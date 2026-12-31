// Between the world and its connections: the way in, limits, who gets what, and frames. It
// knows a connection only as a Wire, and has no socket, file or timer of its own, so any
// server can carry it.
import { PROTOCOL, CLOSED, type ActorChange, type FrameActor, type FromBrowser, type FromServer, type Opening } from '../protocol';
import { mapped } from '../core/presence';
import { safeLook, type Delivery, type Input, type World } from '../core/world';
import { LOADING, Queue, type Waiting } from './queue';
import type { Identity, Secrets, Tickets } from './tickets';
import { read, write } from './wire';

export interface Wire {
  send(text: string): void;
  /** Say why, then close. */
  close(code: number, why: string): void;
  /** Gone without a word: nobody is listening. */
  cut(): void;
}
/** What the server tells about a connection, the moment it happens. */
export interface Connection { text(data: string): void; lost(): void }

export const LIMITS = {
  connections: 48,                  // one for each place, and as many again twice over: second tabs, and lines that are gone but not yet known to be
  signed: 16,                       // of those, kept for browsers that are signed in. And from one internet address, where it is known:
  each: { lines: 8, people: 4 },    // so many lines, dead ones included, and so many employees with a place or in the queue
  places: 16,                       // employees here or on their way in, the ones who lost their line included
  asking: 4,                        // tabs of one employee with "Continue here" on them: past that, the oldest line is closed. (Its page keeps the question)
  queue: 64,                        // waiting for a place. Their lines are counted apart from everybody else's
  idle: 16 * 60_000,                // ms without a sign of anybody at that page. (It goes by itself after 15 minutes: this is for one that can't)
  joining: 16,                      // logins waiting for a pass, whoever hung up included
  hello: 5_000,                     // ms to say who you are
  challenge: 60_000,                // ms to choose "Continue here"
  ping: 5_000, silent: 10_000,      // ms between pings, and without a word before a line counts as lost
  probe: 16 * 1024,                 // or a ping after so many bytes, to know how far behind a line is
  rate: 20, burst: 40,              // messages a second, and saved up
  message: 2048,                    // bytes in one of them. (Whatever carries the line may allow more, or stop sooner)
  waiting: 40,                      // messages one connection may have waiting for a pass
  skip: 64 * 1024, full: 256 * 1024, // bytes sent and not known to have arrived: frames wait, then the line is cut
};
const ERASING = 30;                 // passes to wait for somebody to be erased
const EVERY = 2;                    // a frame every other pass
const STALL = 1_000;                // ms between passes past which the silence was ours, not theirs
const SIGNED = 1_000;               // ms between two looks at who is still signed in
const COUNTED = 1_000;              // and between two counts of who is where, for the map

export type Entry =
  | { type: 'opened' | 'in' | 'lost' | 'silent' | 'too-slow'; n: number }
  | { type: 'closed'; n: number; why: string };
export type Options = {
  tickets: Tickets; secrets: Secrets;
  /** Steady milliseconds, and the calendar. */
  now: () => number; utc: () => number;
  log?: (entry: Entry) => void;
};

/** An employee's place, for one occupation of the world's: the next is another seat, and
 * nothing that opened this one opens it. `turn` goes up each time someone sets out
 * to take it, so an offer made before that is worth nothing after. */
type Seat = {
  who: Identity; occupation: number; turn: number;
  holder?: Line;
  /** Someone is on their way in: nobody else can be until that is settled. */
  coming?: Line;
  /** The secret that gives this place back, hashed; and the one before it, until the holder
   * is known to have the new one. The old one only counts once that holder has gone. */
  secret?: string; before?: string;
  /** What the tab that has this place calls itself, hashed, until anything is heard from it. */
  claim?: string;
  /** Which tab has it, as others may know it: another name each time the place goes to another. */
  name: string;
  /** Came with a ticket, and nothing was heard since: perhaps no tab ever got its secret, or knows
   * that this is a new start. */
  unproven?: boolean;
  /** When there was last a sign of anybody at it. Losing the line and finding it isn't one. */
  activeAt: number;
  /** Where they were last seen to come from. */
  from?: From;
  /** Their page says they may be counted in their room, for the map. Until it has, only the total counts them. */
  onMap?: boolean;
};
/** The networks a line comes from, the nearest first, as names that mean nothing (limits.ts). Each wider one may have twice as much. */
export type From = readonly string[];
type Shown = { visit: number; rev: number; whole: boolean; actors: Map<string, string> };
type Line = {
  n: number; conn: string; wire: Wire;
  state: 'new' | 'coming' | 'asked' | 'waiting' | 'in' | 'closed';
  heardAt: number; pingedAt: number; until: number;
  /** Characters sent, how many of them are known to have arrived, and how many were sent by each ping still unanswered.
   * Nothing a server can carry a line with says this everywhere, so the page's own answers do: each ping has a number nobody can guess,
   * so whoever says it has received that ping, and with it all that was sent before. */
  sent: number; arrived: number; pings: { n: number; sent: number }[];
  tokens: number; filledAt: number; waiting: number;
  who?: Identity;
  /** What this browser was signed in with as the line was opened. */
  pass?: string;
  from?: From;
  /** On their way to a new place, rather than back to one. */
  joining?: boolean;
  /** The secret they came with, hashed. None: they came with a ticket. */
  proof?: string;
  /** What the tab calls itself, hashed. */
  claim?: string;
  challenge?: { hash: string; turn: number };
  shown?: Shown;
  /** The last count for the map it was sent. */
  crowd?: string;
};

const seatOf = (who: Identity) => (who.permanent ? 'p:' : 's:') + who.key;
/** As the browser says they look, unless their wallet keeps it. */
const dressed = (who: Identity, look: unknown): Identity => (who.kept ? who : { ...who, look: { ...who.look, ...safeLook(look) } });
const round = (n: number) => Math.round(n * 1000) / 1000;
/** A whole number out of a secret, as hard to guess as eight characters of it. */
const number = (secret: string) => [...secret.slice(0, 8)].reduce((n, c) => n * 64 + (c.charCodeAt(0) % 64), 1);
/** Whether a text takes more bytes than that, as it is sent (UTF-8). A very long one isn't gone through. */
function longer(text: string, most: number) {
  let bytes = text.length;
  if (bytes > most) return true;
  for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); if (c > 0x7f) bytes += c > 0x7ff && (c < 0xd800 || c > 0xdfff) ? 2 : 1; } // (four for a pair of halves)
  return bytes > most;
}

const many = (from: From, all: readonly { from?: From }[], most: number) => from.some((net, i) => all.filter((x) => x.from?.includes(net)).length >= most * 2 ** i);

export class Gateway {
  #lines = new Map<string, Line>();
  #seats = new Map<string, Seat>();
  /** On their way in, by connection, until the world has answered: even if they hung up since. */
  #coming = new Map<string, Line>();
  /** Waiting for a place. */
  #queue = new Queue<Line>();
  #turns = 0;
  #n = 0;
  #passes = 0;
  #passedAt?: number;
  #lookedAt = -Infinity;
  #countedAt = -Infinity;
  #stopped = false;
  /** Being erased, and who is waiting to hear of it. */
  #erasing: { key: string; passes: number; done: (sure: boolean) => void }[] = [];
  constructor(private world: World, private o: Options) {}

  /** How many there are, for whoever looks after it. */
  get count() { return { lines: this.#lines.size, people: this.#seats.size, waiting: this.#queue.size }; }
  /** Whether anything here still needs time to go by: somebody on a line, a place or a spot kept for them, or being erased. */
  get busy() { return !this.#stopped && (this.#lines.size > 0 || this.#seats.size > 0 || this.#coming.size > 0 || this.#queue.size > 0 || this.#erasing.length > 0); }
  get full() { return this.refuses(); }
  /** Whether there is no room for another line, from there and signed in like that. */
  refuses(from?: From, pass?: string) {
    const n = this.#lines.size - this.#queue.all.filter((w) => w.line).length;
    if (this.#stopped || n >= LIMITS.connections) return true;
    if (!from) return false;
    if (n >= LIMITS.connections - LIMITS.signed && !(pass !== undefined && this.o.tickets.known?.(pass))) return true;
    return many(from, [...this.#lines.values()], LIMITS.each.lines);
  }
  /** Whether as many employees as may come from there are here, or wait for a place. He himself doesn't count. */
  #crowded({ from }: Line, id: string) {
    if (!from) return false;
    const all = new Map<string, { from?: From }>([...this.#queue.all.map((w) => [w.id, { from: w.from }] as const), ...this.#joining.map((l) => [seatOf(l.who!), l] as const), ...this.#seats]);
    return !all.has(id) && many(from, [...all.values()], LIMITS.each.people);
  }

  /** A new connection. Ask `refuses` first. `pass`: what its browser is signed in with. */
  open(wire: Wire, pass?: string, from?: From): Connection {
    const now = this.o.now(), n = ++this.#n;
    const line: Line = { n, conn: 'c' + n, wire, pass, from, state: 'new', heardAt: now, pingedAt: now, sent: 0, arrived: 0, pings: [], until: now + LIMITS.hello, tokens: LIMITS.burst, filledAt: now, waiting: 0 };
    if (this.full) { line.state = 'closed'; wire.close(CLOSED.full, 'full'); }
    else { this.#lines.set(line.conn, line); this.o.log?.({ type: 'opened', n }); }
    return {
      text: (data) => { if (line.state !== 'closed') this.#text(line, data, this.o.now()); },
      lost: () => { if (line.state !== 'closed') { this.o.log?.({ type: 'lost', n }); this.#end(line, this.o.now()); } },
    };
  }

  /** About ten times a second. */
  pass() {
    if (this.#stopped) return;
    const now = this.o.now(), gap = now - (this.#passedAt ?? now);
    this.#passedAt = now;
    for (const line of [...this.#lines.values()]) this.#watch(line, now, gap);
    for (const seat of this.#seats.values()) {
      if (gap > STALL) seat.activeAt += gap;
      const { holder } = seat;
      if (holder?.state !== 'in' || now - seat.activeAt < LIMITS.idle) continue;
      this.#say(holder, { type: 'idle' });
      this.#leave(holder, 'idle', now);
    }
    const { deliver, erased } = this.world.pass(now, this.o.utc()), frames = new Map<string, ReturnType<World['frame']>>();
    const frame = (room: string) => { if (!frames.has(room)) frames.set(room, this.world.frame(room)); return frames.get(room); };
    for (const d of deliver) {
      const line = this.#lines.get(d.conn);
      const { message } = d;
      // How setting out ended is settled even if whoever set out has hung up since.
      if (message.type === 'welcome' || message.type === 'taken' || message.type === 'gone' || message.type === 'stale') {
        if (this.#settle(d, line, message.type)) continue;
      }
      if (!line || line.state !== 'in') continue;
      if (message.type === 'placed') line.shown = { visit: message.visit, rev: 0, whole: true, actors: new Map() };
      // Made for another stay than the one this browser has been told of: not for it.
      else if (d.visit !== undefined && d.visit !== line.shown?.visit && message.type !== 'welcome') continue;
      const text = message.type === 'replaced' ? { type: message.type, holder: this.#seats.get(seatOf(line.who!))?.name ?? '' } : write(d);
      if (text) this.#say(line, text);
      if (message.type === 'placed') this.#show(line, frame);
      if (message.type === 'replaced') this.#close(line, 'replaced');
      if (message.type === 'gone') this.#close(line, 'gone');
      if (message.type === 'stale') this.#close(line, 'stale');
    }
    this.#erasing = this.#erasing.filter((e) => { const sure = erased.includes(e.key); if (!sure && --e.passes > 0) return true; e.done(sure); return false; });
    if (++this.#passes % EVERY === 0) for (const line of this.#lines.values()) if (line.state === 'in') this.#show(line, frame);
    this.#count(now);
    for (const line of [...this.#lines.values()]) {
      line.waiting = 0;
      if (line.sent - line.arrived > LIMITS.full) { this.o.log?.({ type: 'too-slow', n: line.n }); line.wire.cut(); this.#end(line, now); }
    }
    // A place nobody has any more can't be come back to.
    for (const [id, seat] of this.#seats) if (!seat.coming && this.world.occupation(seat.who.key, seat.who.permanent) !== seat.occupation) this.#seats.delete(id);
    if (gap > STALL) this.#queue.later(gap);
    this.#signed(now);
    this.#attend(now);
  }

  /** A line is as good as the sign-in it came with: signed out since, in as another or the week over, it goes, whatever it was
   * for. Nothing is lost by that: whoever is the same employee still, by a new sign-in, is back by the secret he has. */
  #signed(now: number) {
    if (now - this.#lookedAt < SIGNED) return;
    this.#lookedAt = now;
    // (The storage can't say just now: nobody is sent away for that, and it is asked again.)
    try { for (const line of [...this.#lines.values()]) if (line.who && !this.#still(line, line.who)) this.#close(line, 'ended', now); } catch { /* next time */ }
  }

  /** How many are here, and in which of the map's rooms, to everybody who is in, when it changes. A room that isn't on the map is
   * never named: whoever is in it, or isn't to be shown, is in the total alone. */
  #count(now: number) {
    if (now - this.#countedAt < COUNTED) return;
    this.#countedAt = now;
    const rooms: Record<string, number> = {};
    let all = 0;
    for (const { who, onMap } of this.#seats.values()) {
      const room = this.world.room(who.key, who.permanent), id = room === undefined ? undefined : mapped(room);
      if (room === undefined) continue;
      all++;
      if (onMap && id !== undefined) rooms[id] = (rooms[id] ?? 0) + 1;
    }
    const crowd = { all, rooms: Object.fromEntries(Object.entries(rooms).sort(([a], [b]) => (a < b ? -1 : 1))) }, text = JSON.stringify(crowd);
    for (const line of this.#lines.values()) {
      if (line.state !== 'in' || line.crowd === text || line.sent - line.arrived > LIMITS.skip) continue;
      line.crowd = text;
      this.#say(line, { type: 'crowd', ...crowd });
    }
  }

  /** Erase a permanent employee, here or not, for good: they hear `gone`, and their spot in the line goes too. False: it
   * couldn't be stored, or not in time to say so. Nobody may come in as them from the moment this is asked. */
  erase(key: string) {
    if (this.#stopped) return Promise.resolve(false);
    const now = this.o.now(), spot = this.#queue.of(seatOf({ key, permanent: true, look: {} }));
    if (spot) { this.#queue.remove(spot); if (spot.line) this.#refuse(spot.line, now); }
    return new Promise<boolean>((done) => { this.#erasing.push({ key, passes: ERASING, done }); this.world.send({ type: 'erase', key }, now); });
  }

  /** Save, then close everyone. False if the save failed: the one before holds. */
  stop() {
    if (this.#stopped) return false;
    this.#stopped = true;
    for (const e of this.#erasing.splice(0)) e.done(false);
    const saved = this.world.close();
    for (const line of [...this.#lines.values()]) this.#close(line, 'stopping');
    return saved;
  }

  // ---------- coming in ----------

  #open(line: Line, m: Opening, now: number) {
    if (m.type === 'takeover') {
      const { who, challenge } = line;
      if (line.state !== 'asked' || !who || !challenge || this.o.secrets.hash(m.challenge) !== challenge.hash) return this.#close(line, 'invalid', now);
      line.challenge = undefined;
      if (!this.#still(line, who)) return this.#refuse(line, now);
      const seat = this.#seats.get(seatOf(who));
      // Nothing left to continue. Only a ticket opens a new place.
      if (!seat) return this.#refuse(line, now);
      // Someone else came in, or is about to, since this was offered: ask again. (Or this very
      // tab, by an earlier line that was slow to say so.)
      if (!this.#own(line, seat) && (seat.coming || seat.turn !== challenge.turn)) return this.#ask(line, seat, now);
      seat.turn = ++this.#turns;
      seat.secret = seat.before = undefined; // from this moment, not from when it is done
      seat.unproven = false; // somebody chose this tab: no other gets the place without asking
      seat.name = this.o.secrets.make();
      return this.#back(line, seat, now);
    }
    if (line.state !== 'new') return this.#close(line, 'invalid', now);
    if (m.v !== PROTOCOL) return this.#version(line, now);
    line.claim = m.claim && this.o.secrets.hash(m.claim);
    if ('ticket' in m) {
      const who = this.o.tickets.redeem(m.ticket);
      if (!who || !this.#still(line, who)) return this.#refuse(line, now); // (not on another browser's line)
      line.who = dressed(who, m.look);
      const id = seatOf(who), room = this.#room(id);
      if (this.#crowded(line, id)) return this.#close(line, 'full', now);
      if (m.queue && (!room || m.queue === 'always')) return this.#line(line, id, now);
      if (!room) return this.#close(line, 'full', now);
      const before = this.#queue.of(id); // they were waiting in another tab
      if (before) this.#outOf(before, now);
      return this.#join(line, now);
    }
    if ('wait' in m) {
      const w = this.#queue.by(this.o.secrets.hash(m.wait));
      if (!w || !this.#still(line, w.who)) return this.#refuse(line, now);
      const old = w.line;
      w.line = undefined;
      if (old) this.#close(old, 'waited', now); // the same tab's, from before
      line.who = dressed(w.who, m.look);
      if (m.take && w.until !== undefined) { this.#queue.remove(w); return this.#join(line, now); }
      return this.#wait(line, w);
    }
    const hash = this.o.secrets.hash(m.resume);
    const seat = [...this.#seats.values()].find((s) => s.secret === hash || s.before === hash);
    if (seat && !this.#still(line, seat.who)) return this.#refuse(line, now);
    if (seat && this.#twin(line, seat)) return this.#close(line, 'waited', now);
    // The one before counts once its holder has gone, or at once for the very tab that has the place.
    if (!seat || seat.coming || (seat.secret !== hash && seat.holder && !this.#own(line, seat))) return this.#refuse(line, now);
    if (seat.secret === hash) seat.unproven = false; // it got there: here it is
    seat.turn = ++this.#turns;
    line.who = seat.who;
    line.proof = hash;
    return this.#back(line, seat, now);
  }

  /** Whether the browser on that line is signed in as them, by what it opened the line with. A visitor needs nothing. */
  #still(line: Line, who: Identity) { return this.o.tickets.still?.(who, line.pass) ?? true; }

  #join(line: Line, now: number) {
    line.joining = true;
    const { key, permanent, look, name } = line.who!;
    this.#send(line, { type: 'join', conn: line.conn, key, permanent, look, ...(name !== undefined && { name }) }, now);
  }

  // ---------- the line for a place ----------

  /** Into it, at the end; or to the spot this employee has already, from another tab. */
  #line(line: Line, id: string, now: number) {
    const wait = this.o.secrets.make(), secret = this.o.secrets.hash(wait), before = this.#queue.of(id);
    if (!before && this.#queue.size >= LIMITS.queue) return this.#close(line, 'full', now);
    if (before?.line) { const old = before.line; before.line = undefined; this.#say(old, { type: 'replaced', holder: '' }); this.#close(old, 'replaced', now); }
    const w = before ?? this.#queue.add({ id, who: line.who!, secret });
    w.from = line.from;
    w.secret = secret; w.hold = undefined;
    this.#wait(line, w);
    this.#say(line, { type: 'waiting', wait });
  }
  #wait(line: Line, w: Waiting<Line>) {
    line.state = 'waiting';
    line.until = Infinity;
    w.line = line; w.lostAt = w.told = undefined; // (what is so is said at the end of this pass)
  }
  /** Out of it: another tab has come in. */
  #outOf(w: Waiting<Line>, now: number) {
    this.#queue.remove(w);
    if (w.line) { this.#say(w.line, { type: 'replaced', holder: '' }); this.#close(w.line, 'replaced', now); }
  }

  /** Free places to the first in line, and everybody their number, when it changes. */
  #attend(now: number) {
    const queue = this.#queue;
    if (!queue.size) return;
    for (const { line } of queue.expire(now)) if (line) { this.#say(line, { type: 'missed' }); this.#close(line, 'missed', now); }
    queue.offer(LIMITS.places - this.#held().size, now, (id) => this.#seats.has(id));
    for (const w of queue.all) if (w.line && w.until !== undefined && w.told !== 'offer') { w.told = 'offer'; this.#say(w.line, { type: 'offer', ms: Math.max(0, Math.round(w.until - now)) }); }
    for (const [w, place] of queue.numbers()) if (w.line && w.told !== place) { w.told = place; this.#say(w.line, { type: 'queue', place }); }
  }

  /** From somebody in it. */
  #fromLine(line: Line, m: FromBrowser, now: number) {
    const w = this.#queue.all.find((x) => x.line === line);
    if (!w) return this.#close(line, 'gone', now);
    if (m.type === 'quit') { this.#queue.remove(w); this.#close(line, 'gone', now); }
    else if (m.type === 'hold') { w.hold = m.on; if (m.on && !w.taking) w.until = undefined; }
    else if (m.type === 'take') {
      if (w.until === undefined) return; // (it had just run out, or was given up: what is so is on its way)
      if (!w.taking) { w.taking = true; w.until = now + LOADING; }
      this.#say(line, { type: 'held' });
    } else this.#close(line, 'invalid', now);
  }

  /** The place was last given to this very tab, and it hasn't been heard since. */
  #own(line: Line, seat: Seat) { return !!line.claim && seat.claim === line.claim && !seat.coming; }

  /** This very tab is on its way in already, by an earlier line: not over, and not another tab's, only
   * too soon. It opens nothing: he keeps what he has and tries again. */
  #twin(line: Line, seat: Seat) { return !!line.claim && seat.coming?.claim === line.claim; }

  get #joining() { return [...this.#coming.values()].filter((l) => l.joining); }
  /** Every place that is somebody's: here, on their way in, or held for them. */
  #held() { return new Set([...this.#seats.keys(), ...this.#joining.map((l) => seatOf(l.who!)), ...this.#queue.held]); }
  /** Whether one more can log in. Someone who has a place, or is getting one, needs no other. Nobody passes those who wait. */
  #room(id: string) {
    const taken = this.#held();
    return this.#joining.length < LIMITS.joining && (taken.has(id) || (taken.size < LIMITS.places && !this.#queue.eager));
  }

  /** Back to that occupation and no other: the world has the last word on whether it is over.
   * One at a time for each place, so these need no limit of their own. */
  #back(line: Line, seat: Seat, now: number) {
    const { who: { key, permanent }, occupation } = seat;
    seat.coming = line;
    this.#send(line, { type: 'resume', conn: line.conn, key, permanent, occupation }, now);
  }

  #send(line: Line, input: Input, now: number) {
    line.state = 'coming';
    line.until = Infinity;
    this.#coming.set(line.conn, line);
    this.world.send(input, now);
  }

  /** What became of someone who set out. True if that is all there is to do about it. */
  #settle({ conn, occupation }: Delivery, line: Line | undefined, how: 'welcome' | 'taken' | 'gone' | 'stale') {
    const mover = this.#coming.get(conn);
    if (!mover) return !line;
    this.#coming.delete(conn);
    const id = seatOf(mover.who!), up = mover.state === 'coming', now = this.o.now();
    let seat = this.#seats.get(id);
    if (seat?.coming === mover) seat.coming = undefined;
    if (how === 'welcome') {
      if (!seat || seat.occupation !== occupation) this.#seats.set(id, seat = { who: mover.who!, occupation: occupation!, turn: ++this.#turns, name: this.o.secrets.make(), unproven: true, activeAt: now });
      const next = this.o.secrets.make();
      seat.secret = this.o.secrets.hash(next);
      seat.before = mover.proof; // good again if this connection goes before the new one is known to have arrived
      seat.claim = mover.claim;
      seat.from = mover.from;
      seat.onMap = undefined; // (this page's to say, whatever the one before said)
      seat.holder = up ? mover : undefined;
      if (!up) return true;
      mover.state = 'in';
      this.o.log?.({ type: 'in', n: mover.n });
      this.#say(mover, { type: 'session', v: PROTOCOL, resume: next, fresh: !!seat.unproven });
      return false; // and then the welcome itself
    }
    if (!up) return true;
    // It is this tab's already, by a click or a login whose answer was lost. Or the line went as
    // they came in, before anybody was known to have this place: it is the same employee, by a
    // ticket of their own, and there is no other tab to ask about.
    const own = seat && this.#own(mover, seat);
    if (how === 'taken' && seat && (own || (seat.unproven && !seat.holder && !seat.coming))) { if (!own) seat.name = this.o.secrets.make(); seat.turn = ++this.#turns; mover.joining = false; this.#back(mover, seat, now); }
    else if (how === 'taken' && seat && this.#twin(mover, seat)) this.#close(mover, 'waited', now);
    else if (how === 'taken') this.#ask(mover, seat, now);
    else if (how === 'stale') { this.#say(mover, { type: 'stale' }); this.#close(mover, 'stale', now); }
    else this.#refuse(mover, now);
    return true;
  }

  /** Already here: offer to continue on this connection instead, if they say so. */
  #ask(line: Line, seat: Seat | undefined, now: number) {
    const id = seatOf(line.who!), others = [...this.#lines.values()].filter((l) => l !== line && l.state === 'asked' && seatOf(l.who!) === id);
    for (const l of others.slice(0, Math.max(0, others.length + 1 - LIMITS.asking))) this.#close(l, 'waited', now);
    const challenge = this.o.secrets.make();
    line.state = 'asked';
    line.until = now + LIMITS.challenge;
    line.challenge = { hash: this.o.secrets.hash(challenge), turn: seat?.turn ?? 0 };
    this.#say(line, { type: 'taken', challenge, holder: seat?.name ?? '' });
  }
  #refuse(line: Line, now: number) { this.#say(line, { type: 'gone' }); this.#close(line, 'gone', now); }
  #version(line: Line, now: number) { this.#say(line, { type: 'version', need: PROTOCOL }); this.#close(line, 'version', now); }

  // ---------- a connection ----------

  #text(line: Line, data: string, now: number) {
    // Out of time when it arrived, whenever the last pass was. Only silence allows for this
    // server standing still: what someone has to do in time doesn't.
    if (now >= line.until) return this.#close(line, 'waited', now);
    line.heardAt = now;
    line.tokens = Math.min(LIMITS.burst, line.tokens + ((now - line.filledAt) * LIMITS.rate) / 1000);
    line.filledAt = now;
    // Nothing is dropped quietly: a stop could be in it. Too much, and the line is closed.
    if (longer(data, LIMITS.message)) return this.#close(line, 'invalid', now);
    if (line.tokens < 1 || line.waiting >= LIMITS.waiting) return this.#close(line, 'flooded', now);
    line.tokens--;
    line.waiting++;
    const got = read(data);
    if (!got) return this.#close(line, 'invalid', now);
    if ('message' in got && got.message.type === 'pong') return this.#pong(line, got.message.n, now);
    if ('version' in got) return line.state === 'new' ? this.#version(line, now) : this.#close(line, 'invalid', now);
    if ('message' in got && (got.message.type === 'hello' || got.message.type === 'takeover')) return this.#open(line, got.message, now);
    if (line.state === 'waiting' && 'message' in got) return this.#fromLine(line, got.message, now);
    if (line.state !== 'in') return this.#close(line, 'invalid', now);
    // Anything said after `session` shows it arrived.
    const seat = this.#seats.get(seatOf(line.who!));
    if (seat?.holder === line) { seat.before = seat.claim = undefined; seat.unproven = false; }
    const { message } = got;
    if (message.type === 'ready') return;
    if (message.type === 'active') { if (seat?.holder === line) seat.activeAt = now; return; }
    if (message.type === 'map') { if (seat?.holder === line) { seat.onMap = message.on; this.world.send({ type: 'shown', conn: line.conn, on: message.on }, now); } return; }
    if (message.type === 'leave') return this.#leave(line, 'gone', now);
    if (message.type === 'take' || message.type === 'quit' || message.type === 'hold') return this.#close(line, 'invalid', now);
    if (message.type === 'resync') { if (message.visit === line.shown?.visit) line.shown.whole = true; return; }
    this.world.send({ type: 'message', conn: line.conn, message }, now);
  }

  #watch(line: Line, now: number, gap: number) {
    // While this server stood still, nobody could be heard.
    if (gap > STALL) line.heardAt += gap;
    line.heardAt = Math.min(line.heardAt, now);
    if (now >= line.until) return this.#close(line, 'waited', now);
    if (now - line.heardAt >= LIMITS.silent) { this.o.log?.({ type: 'silent', n: line.n }); line.wire.cut(); return this.#end(line, now); }
    const last = line.pings[line.pings.length - 1];
    if (now - line.pingedAt >= LIMITS.ping || line.sent - (last?.sent ?? line.arrived) >= LIMITS.probe) {
      line.pingedAt = now;
      const n = number(this.o.secrets.hash(this.o.secrets.make()));
      line.pings.push({ n, sent: line.sent }); // (first: the answer may be there before the next line)
      this.#say(line, { type: 'ping', n });
    }
  }
  /** It says nothing about anybody being at that page, or about what was sent after it: only that this much got there. */
  #pong(line: Line, n: number, now: number) {
    const at = line.pings.findIndex((p) => p.n === n);
    if (at < 0) return this.#close(line, 'invalid', now); // (made up, or said twice)
    line.arrived = line.pings.splice(0, at + 1)[at].sent;
  }

  #say(line: Line, message: FromServer) { const text = JSON.stringify(message); line.sent += text.length; line.wire.send(text); }

  #close(line: Line, why: keyof typeof CLOSED, now = this.o.now()) {
    if (line.state === 'closed') return;
    this.o.log?.({ type: 'closed', n: line.n, why });
    line.wire.close(CLOSED[why], why);
    this.#end(line, now);
  }

  /** Out of the bunker, not only off the line: nothing is kept for them. */
  #leave(line: Line, why: 'gone' | 'idle', now: number) {
    this.world.send({ type: 'leave', conn: line.conn }, now);
    this.#close(line, why, now);
  }

  /** Over, once: whatever else its socket does is no news. The world hears of it if it ever
   * heard of them. */
  #end(line: Line, now: number) {
    if (line.state === 'closed') return;
    const known = line.state === 'in' || line.state === 'coming';
    line.state = 'closed';
    this.#lines.delete(line.conn);
    const seat = line.who && this.#seats.get(seatOf(line.who));
    if (seat?.holder === line) seat.holder = undefined;
    const spot = this.#queue.all.find((w) => w.line === line);
    if (spot) { spot.line = undefined; spot.lostAt = now; }
    if (known) this.world.send({ type: 'lost', conn: line.conn }, now);
  }

  // ---------- frames ----------

  /** What this room looks like now, whole or as what changed since the last one sent. */
  #show(line: Line, frame: (room: string) => ReturnType<World['frame']>) {
    const { shown } = line, at = this.world.where(line.conn);
    // Already elsewhere, or the world has just been lost: what follows says so.
    if (!shown || !at || at.visit !== shown.visit) return;
    // Behind: rather than queue up the past, wait, then show it whole.
    if (line.sent - line.arrived > LIMITS.skip) { shown.whole = true; return; }
    const now = frame(at.room);
    if (!now) return;
    const base = shown.rev, actors = new Map<string, string>(), all: FrameActor[] = [], changed: ActorChange[] = [];
    for (const a of now.actors) {
      const actor = tidy(a), { look, ...rest } = actor as FrameActor & { look?: unknown }, text = JSON.stringify(rest);
      actors.set(a.id, text);
      all.push(actor);
      const before = shown.actors.get(a.id);
      if (before === undefined) changed.push(actor); else if (before !== text) changed.push(rest as ActorChange);
    }
    const common = { visit: shown.visit, rev: base + 1, tick: now.tick, ack: at.seq, moved: at.moved, pose: { x: round(at.x), y: round(at.y) }, ...(now.surface && { surface: true as const }) };
    this.#say(line, shown.whole ? { type: 'snapshot', ...common, actors: all }
      : { type: 'delta', base, ...common, changed, gone: [...shown.actors.keys()].filter((id) => !actors.has(id)) });
    Object.assign(shown, { rev: base + 1, whole: false, actors });
  }
}

/** An actor by its public fields, to the nearest thousandth of a tile. */
function tidy(a: FrameActor): FrameActor {
  const x = round(a.x), y = round(a.y);
  switch (a.kind) {
    case 'human': return { id: a.id, kind: a.kind, x, y, facing: a.facing, moving: a.moving, ...(a.seat !== undefined && { seat: a.seat }), ...(a.rod && { rod: a.rod.is === 'shown' ? { is: a.rod.is, kind: a.rod.kind, cm: a.rod.cm } : { is: a.rod.is } }), look: { ...a.look } };
    case 'staff': return { id: a.id, kind: a.kind, x, y, facing: a.facing, moving: a.moving, busy: a.busy };
    case 'doris': return { id: a.id, kind: a.kind, x, y, facing: a.facing, moving: a.moving, busy: a.busy, home: a.home };
    case 'pet': return { id: a.id, kind: a.kind, x, y, left: a.left, frame: a.frame };
  }
}
