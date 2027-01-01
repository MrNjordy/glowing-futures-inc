import { BEAT, type Crafted, RHYTHM } from './numbers';

// The rhythm one hammers a piece together in, blow by blow (numbers.ts has what it is for each piece, hammer.ts shows it).

export type Struck = 'good' | 'early' | 'late';
/** Which lamp it is now, and when it is at its brightest. Nothing of the page in here: world/tests/crafting.test.mjs plays it too. */
export class Rhythm {
  readonly hit: boolean[];
  at = 0; next: number = BEAT.lead; t = 0;
  /** No mistake so far. And how many lamps went out without a good blow. */
  clean = true; missed = 0;
  /** He struck at this one while it was dark: it stays so until it comes round again. */
  spoilt = false;
  /** It has come on, for the sound; when the last one went out; and the last blow. */
  private told = false; private out = -9; private last = -9;
  constructor(private r: (typeof RHYTHM)[Crafted] = RHYTHM.crate) { this.hit = r.every.map(() => false); }
  get done() { return this.hit.every(Boolean); }
  /** Seconds until it is at its brightest. */
  get left() { return this.next - this.t; }
  /** 0 to 1, for the lamp whose turn it is. */
  get bright() { const d = -this.left; return this.done || this.spoilt ? 0 : d < 0 ? Math.max(0, 1 + d / 0.4) ** 1.5 : d <= this.r.late ? 1 - 0.35 * (d / this.r.late) : 0; }
  get open() { const d = -this.left; return !this.done && !this.spoilt && d >= -this.r.early && d <= this.r.late; }
  /** Returns whether a lamp has just come to its brightest. */
  step(dt: number) {
    if (this.done) return false; this.t += dt; let now = false;
    if (!this.told && this.t >= this.next) { this.told = true; now = !this.spoilt; }
    if (this.t > this.next + this.r.late) { this.clean = false; this.missed++; this.out = this.t; this.turn(); }
    return now;
  }
  /** On to the next one that isn't green yet. */
  private turn() { const n = this.hit.length; this.told = this.spoilt = false; for (let i = 1; i <= n; i++) { const k = (this.at + i) % n; if (!this.hit[k]) { this.at = k; break; } } this.next += this.r.every[this.at]; }
  /** A blow, and how it was. Undefined: it was none. */
  strike(): Struck | undefined {
    if (this.done || this.t < BEAT.ready || this.t - this.last < BEAT.bounce) return undefined;
    this.last = this.t;
    if (this.open) { this.hit[this.at] = true; if (!this.done) this.turn(); return 'good'; }
    if (this.t - this.out < BEAT.after) return 'late'; // (meant for the one before)
    this.spoilt = true; this.clean = false; return 'early';
  }
}
