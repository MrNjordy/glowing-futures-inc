// Whether anybody is still there. Fifteen minutes without a click, a key or a touch, in the game or in a
// terminal over it, and his place is for somebody else; a minute before, he is told. Never while something
// waits in his wallet or on the chain. The server hears only that he is there, now and then, never why.

export const WARN = 14 * 60_000, OUT = 15 * 60_000;   // ms without a sign of him
const SAY = 30_000;                                   // ms between telling the server so

export type Options = {
  /** The calendar's milliseconds: a steady clock may stop while a computer sleeps. */
  now(): number;
  /** Tell the server he's there. False: it couldn't be, just now. */
  say(): boolean;
  /** `left`: ms to go. Undefined: no warning any more. */
  warn(left: number | undefined): void;
  out(): void;
};
export class Idle {
  #last: number; #said = -Infinity; #busy = false; #warned = false; #over = false;
  constructor(private o: Options) { this.#last = o.now(); }

  /** A click, a key or a touch, wherever. */
  touch() {
    if (this.#over || this.away()) return; // too late: his place is given up already, or is about to be
    this.#sign();
  }
  /** Something waits in his wallet, or on the chain. Its end starts the time again. */
  busy(on: boolean) { if (on === this.#busy) return; this.#busy = on; if (!this.#over) this.#sign(); }
  get waiting() { return this.#busy; }
  /** Whether his time is up, looked at now, whenever this page last did anything. */
  away() { return !this.#busy && Math.max(0, this.o.now() - this.#last) >= OUT; }

  /** Now and then. Late is no harm. */
  tick() {
    if (this.#over) return;
    if (this.#busy) { this.#sign(); return; }
    const gone = this.o.now() - this.#last;
    if (gone < 0) { this.#last = this.o.now(); return; } // the clock was put back
    if (gone >= OUT) { this.#over = true; this.#warned = false; this.o.warn(undefined); this.o.out(); }
    else if (gone >= WARN) { this.#warned = true; this.o.warn(OUT - gone); }
  }
  #sign() {
    const now = this.#last = this.o.now();
    if (this.#warned) { this.#warned = false; this.o.warn(undefined); this.#said = -Infinity; }
    if (Math.abs(now - this.#said) >= SAY && this.o.say()) this.#said = now;
  }
}
