// What the game has been busy with, for the speed readout (src/speed.ts) and for the
// automatic sharpness (src/sharp.ts), which looks away while a room is being made ready.

export type Job = { what: string; at: number; ms: number };
/** The last jobs done, newest last. */
export const jobs: Job[] = [];
/** When he last walked through a doorway, and how many times he has. */
export const crossed = { at: 0, n: 0, to: '' };

/** Do a job, and note how long it took. */
export function timed<T>(what: string, job: () => T): T {
  const at = performance.now(), r = job();
  jobs.push({ what, at, ms: performance.now() - at });
  if (jobs.length > 60) jobs.shift();
  return r;
}
export function noteCrossing(to: string) { crossed.at = performance.now(); crossed.n++; crossed.to = to; }
/** Whether nothing but the game's usual step has run for this long (ms). */
export const quietFor = (ms: number) => performance.now() - Math.max(crossed.at, jobs.length ? jobs[jobs.length - 1].at : 0) > ms;
