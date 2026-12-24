// Everything Doris can note down, pass on or keep for herself, by name. Whatever is said to her, only a word from
// here is kept, with days and counts beside it (core/notes.ts).
//
// Add words freely. Never rename one or take it out: notes already stored use it, and a world holding a word that
// isn't here won't open.
export const WORDS = {
  /** Trifles. Gone two weeks after they were last mentioned, unless they have become a habit. */
  small: ['supper-alone', 'likes-quiet'],
  /** How they treat her. */
  manner: ['kind', 'rude', 'sorry', 'respected', 'rephrased'],
  /** What one of the two said they would do. */
  promise: ['tray'],
  /** What she won't talk about, and what they did about it. */
  boundary: ['trip-asked', 'trip-pressed'],
  /** What they say about somebody (`PEOPLE`). Theirs alone: never news, never passed on. */
  claim: ['hearsay'],
} as const;

/** Whom a claim can be about. Staff only: she keeps nothing one player says of another. */
export const PEOPLE = ['bea', 'len', 'kit', 'chet', 'doris'] as const;

/** What the staff say to each other in the Lobby that she may repeat, if she heard it. A quarrel and its making up
 * aren't here: hearing one gives her no right to it. Anything not named stays with her. */
export const SHAREABLE = ['cover', 'repay', 'gossip', 'friendship', 'chat'] as const;

/** Names of the lines in private/doris.json, which is on this Mac only. A name is public, so it gives nothing away. */
export const LINES = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6'] as const satisfies readonly string[];
export type OwnLines = Readonly<Partial<Record<(typeof LINES)[number], string>>>;
