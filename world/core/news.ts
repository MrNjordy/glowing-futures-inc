// What Doris may pass on of what the staff said in front of her. Hearing it isn't enough: every step, back to the
// event itself, has to be on record, between staff, and of a kind that may be repeated. Anything else stays with her,
// and so does anything that can't be checked. A player is never in it, and never the source of it.
import type { Report } from '../../bunker/src/dorisDialogue';
import type { Staff } from '../../bunker/src/social';
import { SHAREABLE } from '../character/words';
import { exactly, record, whole } from './notes';

export type Story = {
  /** The event it goes back to. Heard twice, or by way of somebody else, it is still that one. */
  readonly original: number;
  /** What happened, and between whom. */
  readonly what: (typeof SHAREABLE)[number]; readonly first: Staff; readonly second: Staff;
  /** Whom she heard it from, telling whom. Left out: she heard the two themselves. */
  readonly from?: Staff; readonly to?: Staff;
};
/** `told`: this listener has had it from her already. */
export type News = Story & { readonly told: boolean };

const STAFF: readonly unknown[] = ['bea', 'len', 'kit'];
type Event = { kind: Story['what']; first: Staff; second: Staff; source?: { id: number; actor: Staff; recipient: Staff } };
/** A stored event with nothing about it she doesn't know how to judge. */
function event(data: string): Event | undefined {
  let v: unknown;
  try { v = JSON.parse(data); } catch { return undefined; }
  if (!record(v) || !exactly(v, ['kind', 'first', 'second', 'room', 'dorisHeard', ...('source' in v ? ['source'] : [])])) return undefined;
  const { kind, first, second, source, room, dorisHeard } = v;
  if (!(SHAREABLE as readonly unknown[]).includes(kind) || !STAFF.includes(first) || !STAFF.includes(second) || first === second || room !== 'lobby' || typeof dorisHeard !== 'boolean') return undefined;
  if ((kind === 'gossip' || kind === 'repay') !== 'source' in v) return undefined;
  if ('source' in v && !(record(source) && exactly(source, ['id', 'actor', 'recipient']) && whole(source.id))) return undefined;
  return v as unknown as Event;
}

export class Grapevine {
  /** Events never change, so each is looked into once. */
  #known = new Map<number, Story | undefined>();
  /** `read`: the stored event with that number. */
  constructor(private read: (sequence: number) => string | undefined) {}

  /** What an event comes down to, or undefined if any step of it is in doubt. */
  #trace(id: number): Story | undefined {
    if (this.#known.has(id)) return this.#known.get(id);
    const data = this.read(id);
    if (data === undefined) return undefined; // not stored yet: ask again next time
    const story = this.#look(id, event(data));
    this.#known.set(id, story);
    return story;
  }
  #look(id: number, e: Event | undefined): Story | undefined {
    if (!e) return undefined;
    const { kind, first, second, source } = e;
    if (!source) return Object.freeze({ original: id, what: kind, first, second });
    if (source.id >= id) return undefined;
    const from = this.#trace(source.id);
    if (!from || from.first !== source.actor || from.second !== source.recipient) return undefined;
    // Telling it again is the same story. Paying a favour back is one of its own.
    return Object.freeze(kind === 'gossip' ? { ...from, from: first, to: second } : { original: id, what: kind, first, second });
  }

  /** The newest first, each story once: as she heard it from the two themselves, if she did. `last`: what she last
   * told this listener about each of them. */
  of(heard: readonly Report[], last: Readonly<Record<string, number>>): readonly News[] {
    const stories = new Map<number, Story>();
    for (const r of [...heard].sort((a, b) => b.id - a.id)) {
      const story = this.#trace(r.id);
      if (story && (!stories.has(story.original) || !story.from)) stories.set(story.original, story);
    }
    return Object.freeze([...stories.values()].map((s) => Object.freeze({ ...s, told: last[s.first] === s.original || last[s.second] === s.original })));
  }

  /** A story she may tell, by the event it goes back to. */
  story(original: number) { const s = this.#known.get(original); return s?.original === original ? s : undefined; }
}
