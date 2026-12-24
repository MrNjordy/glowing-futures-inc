// The way in starts with a ticket, asked for over a connection of its own. One such request can hang where the next
// goes straight through, so while there is no answer another is sent beside it, and the first to come back counts.
// (The world keeps each employee's latest few, so one doesn't spoil the other: world/server/tickets.ts.)

const BESIDE = [1200, 2400];  // ms after the first
const GIVE_UP = 5000;         // ms in all

/** Whether whoever serves this page is there. One that takes the question and never answers isn't: the next asking may do better. */
export const answers = (page: string) => fetch(page, { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(GIVE_UP) }).then((r) => r.ok, () => false);

/** `ask` once; `later` as the page's own timer. Fails when all that were sent have, or none came in time. */
export function firstOf<T>(ask: (gone: AbortSignal) => Promise<T>, later: (f: () => void, ms: number) => unknown) {
  return new Promise<T>((ok, no) => {
    const over = new AbortController(), { signal } = over; let out = 0;
    const end = (f: () => void) => { if (signal.aborted) return; f(); over.abort(); };
    const send = () => {
      if (signal.aborted) return;
      out++;
      ask(signal).then((got) => end(() => ok(got)), (why) => { if (!--out) end(() => no(why)); });
    };
    send();
    for (const ms of BESIDE) later(send, ms);
    later(() => end(() => no(new Error('No ticket in time'))), GIVE_UP);
  });
}
