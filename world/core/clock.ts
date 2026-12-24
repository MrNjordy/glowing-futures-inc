// Two clocks. The steady one (milliseconds, never set back) decides how many ticks are due.
// UTC is only the calendar. Both are handed in, so a test can run hours in seconds.
import { TICKS_PER_SECOND } from '../../bunker/src/simulation';
import type { Clock } from '../protocol';

export const seconds = (n: number) => Math.round(n * TICKS_PER_SECOND);

/** Whole ticks from elapsed time. Always measured from the start, never added up from
 * steps, so it can't drift however irregular the passes are. */
export class Ticker {
  #start?: number;
  #done = 0;
  /** Ticks of the steady clock so far, run or dropped. */
  get count() { return this.#done; }

  constructor(readonly most = TICKS_PER_SECOND) {}

  /** Ticks to run now. After a stall at most `most`; the rest are dropped, not owed. */
  due(now: number) {
    if (!Number.isFinite(now)) throw new RangeError('Invalid steady time');
    this.#start ??= now;
    // A hair over, so that exactly a tick's worth of time is never rounded down to none.
    const target = Math.floor(((now - this.#start) * TICKS_PER_SECOND) / 1000 + 1e-9);
    const owed = Math.max(0, target - this.#done);
    this.#done += owed;
    const ticks = Math.min(owed, this.most);
    return { ticks, dropped: owed - ticks };
  }
}

/** The world's days, counted: they go by whether or not it is running. */
export const dayOf = (utc: number) => Math.floor(utc / 86_400_000);

export type Cycle = { minutes: number; phases: number };

/** One real calendar in UTC, and the activity cycle inside it. The cycle is counted from
 * the calendar, so a restart lands in the right one. It sets no birthdays and no days. */
export function calendar(utc: number, { minutes, phases }: Cycle): Clock {
  const turns = utc / (minutes * 60_000), cycle = Math.floor(turns);
  return { utc, day: new Date(utc).toISOString().slice(0, 10), cycle, phase: Math.floor((turns - cycle) * phases) };
}
