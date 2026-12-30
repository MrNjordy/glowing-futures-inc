import type { Cast, Kind, Pull } from './catches';
import { BEAT, LINE, OCCUPANT } from './numbers';

// One round of fishing: cast, wait, strike, reel, inspection, and cast again. Only the rules and the
// clocks: it's told when the button goes down and up, and says what just happened. What that looks and
// sounds like is up to src/fishing/railing.ts and sounds.ts.

export type Phase = 'ready' | 'cast' | 'wait' | 'occupant' | 'bite' | 'reel' | 'land' | 'inspect' | 'card';
export type Happening = 'cast' | 'plop' | 'nibble' | 'early' | 'bite' | 'strike' | 'late' | 'pull' | 'slip' | 'landed' | 'cradle' | 'stamp' | 'occupant' | 'passed';

/** Whoever has a say in it, if chance alone hasn't: the shared bunker's server (src/net/angler.ts). It's told, and answers with `given`, `revealed` and `sure`. */
export type Judge = { struck(): void; lost(): void; landed(): void };

export class Round {
  phase: Phase = 'ready';
  /** Seconds in this phase. */
  t = 0;
  /** The cast in hand, and what the last card was about. */
  cast?: Cast;
  /** The button is down. */
  held = false;
  /** How much line is out (1 to 0), how tight it is (0 to 1), and whether the reel is slipping. */
  out = 1; tension = 0; slipping = false;
  /** The pull going on, and how far into it (seconds). */
  pull?: Pull; pulled = 0;
  /** After an early strike: seconds until the float lies still. */
  settling = 0;
  /** Seconds since the cast, the occupant's time not counted. */
  since = 0;
  /** This one hasn't been on the card before. */
  fresh = false;
  /** It's his, as far as the judge goes: until then the machine has a longer look. */
  private certain = true;

  /** How far into the wait it is (seconds, as `cast.wait` counts them). */
  get soFar() { return this.waited; }

  private waited = 0; private nibbles: number[] = []; private next = 0; private slipped = 0; private due?: number;
  private news: Happening[] = [];

  /**
   * `known`: the kinds he has seen (kept by whoever asks). `passes`: he's asked to swim past now,
   * and says whether he can. `settle`: what a cast will bring. Undefined: that comes in a moment (`given`).
   */
  constructor(private known: Pick<Set<Kind>, 'has' | 'add'>, private passes: () => boolean, private settle: () => Cast | undefined, private judge?: Judge) {}

  /** What this cast is like. Until it's known the float lies there, and nothing bites. */
  given(c: Cast) {
    if (this.cast || (this.phase !== 'cast' && this.phase !== 'wait')) return;
    this.cast = c; this.due = c.occupant;
    // A nibble or two on the way, if there's time for them.
    this.nibbles = [2.1, 1].map((before) => c.wait - before).filter((at) => at > 0.7);
    if (c.kind) this.fresh = !this.known.has(c.kind);
  }
  /** What is on the line. Until it's known the last of the line won't come in. */
  revealed(kind: Kind, cm: number) { if (this.cast && this.phase === 'reel') { this.cast = { ...this.cast, kind, cm }; this.fresh = !this.known.has(kind); } }
  /** It counts. */
  sure() { this.certain = true; }

  /** What the button says. */
  get label(): 'Cast' | 'Strike' | 'Reel' {
    return this.phase === 'reel' ? 'Reel' : this.phase === 'cast' || this.phase === 'wait' || this.phase === 'occupant' || this.phase === 'bite' ? 'Strike' : 'Cast';
  }
  /** Whether pressing it does what it says. (Before the bite it lifts the float too early.) */
  get live() {
    switch (this.phase) {
      case 'ready': case 'bite': case 'reel': case 'card': return true;
      case 'land': return !this.fresh && this.t >= BEAT.skip;
      case 'inspect': return !this.fresh;
      default: return false;
    }
  }
  /** Which part of the gauge the line is in. */
  get gauge(): 'SLACK' | 'LOVELY' | 'STEADY NOW' { return this.tension < LINE.lovely ? 'SLACK' : this.tension < LINE.steady ? 'LOVELY' : 'STEADY NOW'; }

  press() {
    this.held = true;
    if (this.label === 'Cast') { if (this.live) this.begin(); }
    else if (this.phase === 'bite') { this.go('reel'); this.tension = 0.35; this.say('strike'); this.judge?.struck(); }
    else if (this.phase === 'wait' && !this.settling) { this.settling = BEAT.settle; this.say('early'); }
  }
  release() { this.held = false; }

  /** He got up: the line comes in, nothing is lost and nothing is kept. */
  stop() { this.go('ready'); this.cast = undefined; this.held = this.slipping = false; this.tension = 0; this.out = 1; this.pull = undefined; this.settling = 0; this.news = []; }

  /** A moment later: everything that happened in it. */
  tick(dt: number): Happening[] {
    this.t += dt;
    if (this.phase !== 'occupant' && this.phase !== 'ready') this.since += dt;
    switch (this.phase) {
      case 'cast': if (this.t >= BEAT.flight) { this.go('wait'); this.say('plop'); } break;
      case 'wait': this.waiting(dt); break;
      case 'occupant': if (this.t >= OCCUPANT.seconds) { this.go('wait'); this.waited = Math.min(this.waited, this.cast!.wait - OCCUPANT.after); this.say('passed'); } break;
      case 'bite': if (this.t >= this.cast!.bite) { this.go('ready'); this.cast = undefined; this.say('late'); this.judge?.lost(); } break;
      case 'reel': this.reeling(dt); break;
      case 'land': if (this.t >= BEAT.land) { this.go('inspect'); this.say('cradle'); } break;
      case 'inspect': if (this.certain && this.t >= (this.fresh ? BEAT.inspect : BEAT.again)) { this.go('card'); this.known.add(this.cast!.kind!); this.say('stamp'); } break;
    }
    return this.news.splice(0);
  }

  private go(p: Phase) { this.phase = p; this.t = 0; }
  private say(h: Happening) { this.news.push(h); }

  private begin() {
    this.cast = undefined; this.go('cast'); this.fresh = false; this.certain = true;
    this.out = 1; this.tension = 0; this.next = this.waited = this.settling = this.since = 0; this.pull = undefined; this.due = undefined; this.nibbles = [];
    const c = this.settle(); if (c) this.given(c);
    this.say('cast');
  }

  private waiting(dt: number) {
    const c = this.cast;
    if (this.settling > 0) { this.settling = Math.max(0, this.settling - dt); return; }
    if (!c) return;
    this.waited += dt;
    if (this.due !== undefined && this.waited >= this.due * c.wait && this.passes()) { this.due = undefined; this.go('occupant'); this.say('occupant'); return; }
    if (this.nibbles.length && this.waited >= this.nibbles[0]) { this.nibbles.shift(); this.say('nibble'); }
    if (this.waited >= c.wait) { this.go('bite'); this.say('bite'); }
  }

  private reeling(dt: number) {
    const c = this.cast!, coming = c.pulls[this.next];
    if (!this.pull && coming && this.out <= coming.at) { this.pull = coming; this.next++; this.pulled = this.slipped = 0; this.say('pull'); }
    const p = this.pull, k = p ? p.strength : 0;
    const to = Math.min(1, this.held ? LINE.held + LINE.reel * k : LINE.idle + LINE.rest * k), was = this.slipping;
    this.tension += (to - this.tension) * (1 - Math.exp(-dt * (to > this.tension ? LINE.up : LINE.down)));
    // At the end of its strength the reel gives way and lets some line out.
    this.slipping = !!p && this.held && this.tension > 0.94 && this.slipped < LINE.most;
    if (this.slipping) { const d = LINE.slip * dt; this.slipped += d; this.out = Math.min(1, this.out + d); if (!was) this.say('slip'); }
    else if (this.held) this.out -= (dt / c.reel) * (p ? (this.tension > 0.94 ? 0 : LINE.against) : 1);
    // (It doesn't tire while the reel slips: it runs until he lets go, or has all it can take.)
    if (p && !this.slipping && (this.pulled += dt) >= p.seconds) this.pull = undefined;
    if (this.out <= 0 && !c.kind) this.out = 0.001;
    if (this.out <= 0) { this.out = this.tension = 0; this.pull = undefined; this.slipping = false; this.certain = !this.judge; this.go('land'); this.say('landed'); this.judge?.landed(); }
  }
}
