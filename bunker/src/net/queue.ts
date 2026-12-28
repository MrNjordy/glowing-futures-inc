import type { Options as Line, Wire } from './session';
import { CLOSED, PROTOCOL, type FromBrowser, type FromServer } from '../../../world/protocol';

// In his own bunker, waiting for a place in the shared one. A thin line to the server for his number and
// for the offer, when it's his turn. It never takes him anywhere: `go` comes of a click, and of nothing else.
// Like session.ts it has no screen, socket or clock of its own.

export type Now =
  /** Not waiting. `why`: what he should know about that. */
  | { at: 'home'; why?: 'missed' | 'full' | 'elsewhere' | 'version' }
  /** On the way to the server. */
  | { at: 'asking' }
  | { at: 'queue'; place: number }
  | { at: 'offer'; until: number }
  /** The server can't be reached. It goes on trying, quietly. */
  | { at: 'down' };

export type Options = Pick<Line, 'open' | 'ticket' | 'look' | 'claim' | 'now' | 'later' | 'random'> & {
  /** This tab's secret for its spot, kept across a reload. */
  wait: { get(): string | undefined; set(secret: string | undefined): void };
  changed(now: Now): void;
  /** Into the shared bunker: he clicked, and a place is held for him. */
  go(): void;
};

const AGAIN = [1000, 2000, 5000, 10_000, 30_000, 60_000];
const JOIN = 8000;         // ms to hear anything on a new line
const LOST = 6000;         // ms without a line before he is told
const EAGER = 15_000;      // ms his click counts for, if the answer is slow
const HELD = 1500;         // ms to wait for the last word before going
const SILENT = 16_000;     // ms after the server last asked whether he's there: by then it has gone. (It asks every 5 s)

export class Queue {
  now: Now = { at: 'home' };
  /** The last line went because what this browser was signed in with was over. Until the server knows him again. */
  ended = false;
  #wire?: Wire; #turn = 0; #tries = 0; #heard = false; #hold = false; #lostAt?: number; #askedAt?: number;
  #clicked = -Infinity; #going = false;
  constructor(private o: Options) {}

  /** Into the line by itself: the bunker was full, or the server has been away. */
  start() { this.#lostAt = this.o.now(); if (this.now.at === 'home') this.#be({ at: 'asking' }); void this.#dial(); }
  /** "Join the others": in, if there's a place at once; else in the line, and asked again when it is his turn. */
  join() {
    if (this.now.at === 'offer') { this.#take(); return; }
    if (this.now.at !== 'home') return;
    this.#clicked = this.o.now(); this.#tries = 0;
    this.start();
  }
  /** Out of the line, or not now. */
  quit() { this.#post({ type: 'quit' }); this.o.wait.set(undefined); this.#end({ at: 'home' }); }
  /** Something waits in his wallet: no offer now, but he keeps his spot. */
  hold(on: boolean) { if (on === this.#hold) return; this.#hold = on; if (this.#heard) this.#post({ type: 'hold', on }); }
  /** Nothing more from here. His spot stays his for a while. */
  stop() { this.#going = true; this.#hangUp(); }

  /** Now and then. */
  tick() {
    const { now } = this;
    if (now.at === 'offer' && this.o.now() > now.until + 3000 && !this.#going) { this.o.wait.set(undefined); this.#end({ at: 'home', why: 'missed' }); return; } // (the line went, or the page slept)
    if (this.#askedAt !== undefined && this.o.now() - this.#askedAt > SILENT && !this.#going) this.#lose();
    if (this.#lostAt !== undefined && this.o.now() - this.#lostAt > LOST && (now.at === 'asking' || now.at === 'queue')) this.#be({ at: 'down' });
  }

  #be(now: Now) { this.now = now; this.o.changed(now); }
  #post(m: FromBrowser) { try { this.#wire?.send(JSON.stringify(m)); } catch { /* closing: `onclose` says so */ } }
  #hangUp() { this.#turn++; const wire = this.#wire; this.#wire = this.#askedAt = undefined; this.#heard = false; try { wire?.close(); } catch { /* it never opened */ } }
  #end(now: Now) { this.#hangUp(); this.#lostAt = undefined; this.#clicked = -Infinity; this.#be(now); }

  async #dial() {
    const turn = ++this.#turn, mine = () => turn === this.#turn, wait = this.o.wait.get();
    let ticket = '';
    // One limit for all of it, however far it gets.
    this.o.later(() => { if (mine() && !this.#heard) this.#lose(); }, JOIN);
    if (!wait) { try { ticket = await this.o.ticket(); } catch { if (mine()) this.#lose(); return; } if (!mine()) return; }
    const common = { type: 'hello', v: PROTOCOL, claim: this.o.claim, ...(this.o.look && { look: this.o.look }) } as const;
    let wire: Wire;
    try { wire = this.#wire = this.o.open(); } catch { this.#lose(); return; }
    wire.onopen = () => { if (mine()) wire.send(JSON.stringify(wait ? { ...common, wait } : { ...common, ticket, queue: 'always' })); };
    wire.onmessage = (e) => { if (mine()) this.#hear(JSON.parse(e.data) as FromServer); };
    wire.onclose = (e) => { if (mine()) this.#closed(e.code); };
  }
  #lose() {
    this.#hangUp();
    this.#lostAt ??= this.o.now();
    const turn = this.#turn, ms = AGAIN[Math.min(this.#tries++, AGAIN.length - 1)];
    this.o.later(() => { if (turn === this.#turn) void this.#dial(); }, ms * (0.85 + 0.3 * this.o.random()));
  }
  #closed(code: number) {
    if (this.#going) return;
    if (code === CLOSED.missed) { this.o.wait.set(undefined); this.#end({ at: 'home', why: 'missed' }); }
    else if (code === CLOSED.replaced) { this.o.wait.set(undefined); this.#end({ at: 'home', why: 'elsewhere' }); }
    else if (code === CLOSED.full) { this.o.wait.set(undefined); this.#end({ at: 'home', why: 'full' }); }
    else if (code === CLOSED.version) this.#end({ at: 'home', why: 'version' });
    else {
      // That spot is over (the server started again, or he was away too long): a new one, at the end.
      if (code === CLOSED.gone && this.o.wait.get()) { this.o.wait.set(undefined); this.#tries = 0; }
      // Signed out, in as another, or only signed in again: his secret says which.
      if (code === CLOSED.ended) { this.ended = true; this.#tries = 0; }
      this.#lose();
    }
  }

  #hear(m: FromServer) {
    if (m.type === 'ping') { this.#askedAt = this.o.now(); this.#post({ type: 'pong', n: m.n }); return; }
    if (m.type === 'waiting') { this.o.wait.set(m.wait); this.#known(); return; }
    if (m.type === 'queue') { this.#known(); this.#clicked = -Infinity; this.#be({ at: 'queue', place: m.place }); return; }
    if (m.type === 'offer') {
      this.#known();
      this.#be({ at: 'offer', until: this.o.now() + m.ms });
      if (this.o.now() - this.#clicked < EAGER) this.#take(); // he has only just asked for it
      return;
    }
    if (m.type === 'held') this.#go();
  }
  #known() { this.ended = false; if (!this.#heard) { this.#heard = true; if (this.#hold) this.#post({ type: 'hold', on: true }); } this.#lostAt = undefined; this.#tries = 0; }

  #take() {
    this.#clicked = -Infinity;
    this.#post({ type: 'take' });
    this.o.later(() => this.#go(), HELD); // no answer: the place is held for a minute anyway
  }
  #go() { if (this.#going) return; this.#going = true; this.#hangUp(); this.o.go(); }
}
