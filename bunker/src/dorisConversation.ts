import type { Staff } from './social';
import { dodge } from './barSecret';
import { Reports, answers, smallTalk, topic, type Context, type Report } from './dorisDialogue';

// Only structured, local context crosses this boundary. Keep directions and
// reports authored. A future provider can vary small talk without writing state.
export type ReplyProvider = (context: Context, signal: AbortSignal) => Promise<string>;
const simulated: ReplyProvider = async context => smallTalk(context);

export class Conversation {
  private reports = new Reports();
  private last = new Map<Staff | 'staff', number>();
  private opinion = 0;
  private returning = false;
  private pending?: AbortController;

  constructor(private provider = simulated, private timeout = 3500) {}

  overhear(event: Report) {
    this.reports.overhear(event);
  }

  cancel() { this.pending?.abort(); }

  async ask(input: string): Promise<string | undefined> {
    const question = input.trim().slice(0, 180);
    if (!question || this.pending) return;
    const flustered = dodge(question);
    if (flustered) { this.returning = true; return flustered; }
    const key = topic(question);
    let line: string;
    if (key === 'hello' || key === 'thanks' || key === 'sorry' || key === 'rude') {
      const turn = this.pending = new AbortController();
      const { signal } = turn;
      const stopped = new Promise<undefined>(resolve => signal.addEventListener('abort', () => resolve(undefined)));
      let expired = false;
      const timer = setTimeout(() => { expired = true; turn.abort(); }, this.timeout);
      try {
        const reply = await Promise.race([stopped, this.provider({ topic: key, opinion: this.opinion, returning: this.returning }, signal)]);
        line = typeof reply === 'string' && reply.trim() && reply.length <= 280 ? reply : answers[key];
      } catch {
        line = answers[key];
      } finally {
        clearTimeout(timer);
        this.pending = undefined;
      }
      if (signal.aborted && !expired) return;
      if (key === 'rude') this.opinion = -1;
      if (key === 'thanks') this.opinion = 1;
      if (key === 'sorry') this.opinion = 0;
    } else line = this.reports.answer(key, this.last, this.returning, this.opinion);
    this.returning = true;
    return line;
  }
}

const sessions = new WeakMap<object, Conversation>();
export function conversation(game: object) {
  let session = sessions.get(game);
  if (!session) sessions.set(game, session = new Conversation());
  return session;
}
