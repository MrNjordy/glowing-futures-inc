// What Doris has noted about each person: a word from a fixed list, days and counts. Never anything they said.
//
// `Book` counts and forgets. It decides nothing about her: which reply leaves what, and when she brings it up, is
// world/character. She is only ever handed the notes on whoever is in front of her (`about` in core/world.ts).
import { PEOPLE, WORDS } from '../character/words';

export const FADES = 14;                  // world days after its last mention a trifle is gone
export const HABIT = 3;                   // visits it came up in, and it isn't a trifle any more
export const MOST = 32;                   // notes on one person
const LOOSE = 12;                         // of those, trifles and what is settled or only claimed. The rest is kept free
const FIRM = MOST - LOOSE;                // for what has to stay: it is never pushed out by them

type Word<K extends keyof typeof WORDS> = (typeof WORDS)[K][number];
export type Fact =
  | { readonly kind: 'small'; readonly about: Word<'small'> }
  | { readonly kind: 'manner'; readonly about: Word<'manner'> }
  | { readonly kind: 'boundary'; readonly about: Word<'boundary'> }
  /** What they say, and about whom. */
  | { readonly kind: 'claim'; readonly about: Word<'claim'>; readonly who?: (typeof PEOPLE)[number] }
  /** `by`: who promised. */
  | { readonly kind: 'promise'; readonly about: Word<'promise'>; readonly by: 'her' | 'them' };
type Promised = Extract<Fact, { kind: 'promise' }>;
/** What a reply can leave. A promise is `open` when it is made, and later one of the others. A correction takes back
 * what she had noted: `of` says what. */
export type Entry =
  | Exclude<Fact, Promised>
  | (Promised & { readonly state: 'open' | 'kept' | 'released' | 'overtaken' })
  | { readonly kind: 'correction'; readonly of: Exclude<Fact, { kind: 'boundary' }> };
/** `first`, `last`: world days (`dayOf` in core/clock.ts). `times`: replies that left it. `visits`: how many separate
 * ones, each on a day of its own, so a line lost and found again the same evening is still one. */
export type Note = Entry & { readonly first: number; readonly last: number; readonly times: number; readonly visits: number };

// ---------- the checks, for what the rules hand in and for what comes out of storage ----------

export const whole = (n: unknown): n is number => Number.isSafeInteger(n) && (n as number) >= 0;
export const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
export const exactly = (v: Record<string, unknown>, names: readonly string[]) =>
  Object.keys(v).length === names.length && names.every((n) => Object.prototype.hasOwnProperty.call(v, n));
const among = (list: readonly string[], v: unknown) => typeof v === 'string' && list.includes(v);

function isFact(v: unknown): v is Fact {
  if (!record(v)) return false;
  switch (v.kind) {
    case 'small': case 'manner': case 'boundary': return exactly(v, ['kind', 'about']) && among(WORDS[v.kind], v.about);
    case 'claim': return among(WORDS.claim, v.about) && ('who' in v ? exactly(v, ['kind', 'about', 'who']) && among(PEOPLE, v.who) : exactly(v, ['kind', 'about']));
    case 'promise': return exactly(v, ['kind', 'about', 'by']) && among(WORDS.promise, v.about) && among(['her', 'them'], v.by);
    default: return false;
  }
}
function isEntry(v: unknown): v is Entry {
  if (!record(v)) return false;
  if (v.kind === 'correction') return exactly(v, ['kind', 'of']) && isFact(v.of) && v.of.kind !== 'boundary';
  if (v.kind !== 'promise') return isFact(v);
  const { state, ...fact } = v;
  return among(['open', 'kept', 'released', 'overtaken'], state) && isFact(fact);
}
function isNote(v: unknown): v is Note {
  if (!record(v)) return false;
  const { first, last, times, visits, ...entry } = v;
  return isEntry(entry) && whole(first) && whole(last) && whole(times) && whole(visits) && first <= last && visits >= 1 && visits <= times;
}

/** What a note is about, whatever its days and counts: there is one note for each. */
const name = (e: Entry | Fact): string => e.kind === 'correction' ? `correction of ${name(e.of)}`
  : [e.kind, e.about, e.kind === 'claim' ? e.who : e.kind === 'promise' ? e.by : undefined].join(' ');
const distinct = (list: readonly (Entry | Fact)[]) => new Set(list.map(name)).size === list.length;

/** These can be written down as they are. */
export const writable = (entries: unknown): entries is readonly Entry[] => Array.isArray(entries) && entries.every(isEntry) && distinct(entries);
/** One person's notes, as stored. */
export const sound = (notes: unknown): notes is Note[] => Array.isArray(notes) && notes.length > 0 && notes.length <= MOST && notes.every(isNote) && distinct(notes);

// ---------- what counts ----------

export const habit = (n: Note) => n.kind === 'small' && n.visits >= HABIT;
/** A trifle nobody has mentioned for so long that she doesn't have it any more. */
export const faded = (n: Note, day: number) => n.kind === 'small' && !habit(n) && day - n.last > FADES;
const loose = (n: Note) => n.kind === 'small' || n.kind === 'claim' || (n.kind === 'promise' && n.state !== 'open');

// Everything that has to stay fits, whatever happens, with room for a correction. More words than that: make more room.
if (WORDS.manner.length + WORDS.boundary.length + 2 * WORDS.promise.length >= FIRM)
  throw new Error('More words than there is room for: raise MOST in core/notes.ts');

/** Without the ones over `most`: the longest unmentioned goes first, and a habit after every trifle. */
function fewer(list: Note[], which: (n: Note) => boolean, most: number) {
  const mine = list.filter(which).sort((a, b) => Number(habit(a)) - Number(habit(b)) || a.last - b.last);
  const over = new Set(mine.slice(0, Math.max(0, mine.length - most)));
  return over.size ? list.filter((n) => !over.has(n)) : list;
}

const frozen = (n: Note): Note => Object.freeze(n.kind === 'correction' ? { ...n, of: Object.freeze({ ...n.of }) } : { ...n });

export class Book {
  #notes = new Map<string, readonly Note[]>();
  /** What this visit touched, as it was before: for a correction, and so that a visit counts once. */
  #visit = new Map<string, { visit: number; before: Map<string, Note | undefined> }>();

  constructor(stored: Iterable<readonly [string, readonly Note[]]> = []) {
    for (const [key, notes] of stored) this.#notes.set(key, notes.map(frozen));
  }

  /** What she still has on this one person. A trifle that has faded isn't in it: she can't bring it up. */
  of(key: string, day: number): readonly Note[] {
    return Object.freeze((this.#notes.get(key) ?? []).filter((n) => !faded(n, day)));
  }

  /** What one reply left, once it is certain. `visit`: which time in the bunker this is for them. */
  write(key: string, visit: number, day: number, entries: readonly Entry[]) {
    let list = (this.#notes.get(key) ?? []).filter((n) => !faded(n, day));
    let now = this.#visit.get(key);
    if (now?.visit !== visit) this.#visit.set(key, (now = { visit, before: new Map() }));
    const { before } = now;
    const find = (what: string) => list.find((n) => name(n) === what);
    const without = (what: string) => list.filter((n) => name(n) !== what);

    const note = (e: Entry) => {
      const what = name(e), old = find(what);
      if (e.kind === 'promise' && e.state !== 'open') {
        // Only a promise she has can be settled.
        if (old?.kind !== 'promise' || old.state !== 'open') return;
        if (!before.has(what)) before.set(what, old);
        list = [...without(what), frozen({ ...old, state: e.state, last: Math.max(old.last, day) })];
        return;
      }
      // Made again after it was settled, it is a new promise.
      const same = old && !(old.kind === 'promise' && old.state !== 'open') ? old : undefined;
      const apart = same && !before.has(what) && day > same.last;
      if (!before.has(what)) before.set(what, old);
      list = [...without(what), frozen(same
        ? { ...same, last: Math.max(same.last, day), times: same.times + 1, visits: same.visits + (apart ? 1 : 0) }
        : { ...e, first: day, last: day, times: 1, visits: 1 })];
    };

    for (const e of entries) {
      if (e.kind === 'correction') {
        const wrong = name(e.of);
        if (!find(wrong)) continue; // nothing she had wrong
        // What this visit added is taken back. Older than that, or from earlier the same day, she can't tell which part
        // was wrong: all of it goes.
        const was = before.get(wrong);
        list = was && was.last < day ? [...without(wrong), was] : without(wrong);
        before.delete(wrong);
      }
      note(e);
    }
    // The wrong version is gone already, so forgetting an old correction never brings it back.
    list = fewer(list, loose, LOOSE);
    list = fewer(list, (n) => n.kind === 'correction', FIRM - list.filter((n) => !loose(n) && n.kind !== 'correction').length);
    if (list.length) this.#notes.set(key, list); else this.#notes.delete(key);
  }

  /** They have gone. What is noted stays. */
  left(key: string) { this.#visit.delete(key); }
  forget(key: string) { this.#visit.delete(key); this.#notes.delete(key); }

  /** To be stored. */
  save(keep: (key: string) => boolean) { return [...this.#notes].filter(([key]) => keep(key)); }
}
