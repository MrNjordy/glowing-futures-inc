import type { Staff } from './social';

// Rock Bottom, the bar that isn't on the map: who knows about it, what they say, and what this
// browser remembers. Everything said about it anywhere is in this file. Solo game only.
//
//   Bea    goes. Tells somebody she has come to trust. Is sure Doris has no idea.
//   Len    knows, disapproves, thinks Doris doesn't know and spares her.
//   Doris  knows, disapproves, thinks Len doesn't know and spares him. Flustered, changes the subject.
//   Kit    has heard rumours, and has them down as the second bunker.
//   Gus    runs it. Mabel signs for the kegs. Both look after the den behind the hats.

const KEY = 'gfi.rock-bottom.v1';
type Saved = { found: boolean; told: boolean; vouched: boolean; visits: number; drinks: number; chats: Record<Staff, number> };
const blank = (): Saved => ({ found: false, told: false, vouched: false, visits: 0, drinks: 0, chats: { bea: 0, len: 0, kit: 0 } });
let saved = blank();
try {
  const s = JSON.parse(localStorage.getItem(KEY) ?? 'null'), n = (v: unknown) => (Number.isSafeInteger(v) && (v as number) > 0 ? v as number : 0);
  if (s) saved = { found: s.found === true, told: s.told === true, vouched: s.vouched === true, visits: n(s.visits), drinks: n(s.drinks), chats: { bea: n(s.chats?.bea), len: n(s.chats?.len), kit: n(s.chats?.kit) } };
} catch { /* private mode, or not ours: he starts again */ }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* private mode */ } };

export const secret: Readonly<Saved> = new Proxy(saved, { set: () => false });
export function noteVisit() { saved.found = true; saved.visits++; keep(); }
export function noteDrink() { saved.drinks++; keep(); }

// ---------- upstairs ----------

/** Chats this far apart (ms) count towards being trusted, and this many are enough. */
const APART = 60_000, TRUST = 4;
const last: Partial<Record<Staff, number>> = {};
let turn = 0;
const BEA_TELLS = 'Can you keep a secret? The rocks by the canary. Knock three times. They’ll say they’re rocks. Don’t believe them. Not a word to Doris. She’d be crushed.';
const BEA_AGAIN = 'Three knocks. I count things for a living.';
const BEA_AFTER = ['You look rested. Suspiciously. Gus says hello.', 'Doris has no idea. I’d know. I do her filing.', 'If anyone asks, we discussed morale. We did.'];
const LEN = ['There’s one door I’ve never inspected. I’d rather not say which.', 'If you hear knocking in the Mine, you didn’t.', 'Not a word to Doris about any rocks. It would only upset her.'];
const KIT = ['Music. Under the Mine. Second bunker, obviously.', 'Three people told me there’s nothing behind those rocks. I hadn’t asked.', 'Somebody down there has a jukebox. I’m calling it infrastructure.'];

/** What one of the staff says, now that he's asked: `usual`, or something about the bar. */
export function confide(who: Staff, usual: string, now = Date.now()) {
  const counts = now - (last[who] ?? -Infinity) >= APART;
  if (counts) { last[who] = now; saved.chats[who]++; keep(); }
  const n = saved.chats[who];
  if (who === 'bea') {
    if (!saved.told && !saved.found) { if (n < TRUST) return usual; saved.told = true; keep(); return BEA_TELLS; }
    if (!saved.found) return turn++ % 2 ? usual : BEA_AGAIN;
    return counts && n % 2 === 0 ? BEA_AFTER[(n / 2) % 3] : usual;
  }
  return counts && n % 3 === 0 ? (who === 'len' ? LEN : KIT)[(n / 3 - 1) % 3] : usual;
}

const ABOUT = /\b(rock bottom|bars?|pubs?|disco|jukebox|speakeasy|rocks?|secret (room|door|place)|the den|fresh air)\b/i;
const DODGES = [
  'A what, dear? Goodness. Have you seen Kevin’s new leaf?',
  'There’s nothing behind any rocks. I mean, which rocks? Is that the time?',
  'I couldn’t possibly say. Know! I couldn’t possibly know. Biscuit?',
  'Please don’t mention it to Len. Mention what? Exactly, dear.',
];
let dodged = 0;
/** What Doris says when it comes up, or nothing if it didn't. */
export const dodge = (question: string) => (ABOUT.test(question) ? DODGES[dodged++ % DODGES.length] : undefined);

// ---------- downstairs ----------

export const GUS = [
  'One Glow-Cola, flat. On the house. The house doesn’t know.',
  'That’s a Slow Leak. Don’t stand near a counter for a while.',
  'Gravel, neat. Mabel signs for it.',
];
const MABEL = ['Eleven crates of gravel. Don’t shake them.', 'On the manifest, this room is a wall.', 'I counted the kegs in. Nobody’s counted them out.'];
const HUSH: ['gus' | 'mabel', string][] = [['gus', 'They’re hats.'], ['mabel', 'Lovely wall, that. Very solid.'], ['gus', 'Drink up. It’s getting flat. It was always flat.'], ['mabel', 'I hear Kevin has a new leaf.']];
/** Visits and drinks that make a regular of him. Then Mabel has to say so. */
const REGULAR = { visits: 3, drinks: 3 };
let said = 0, hushed = 0;
export function mabelSays() {
  if (!saved.vouched && saved.visits >= REGULAR.visits && saved.drinks >= REGULAR.drinks) {
    saved.vouched = true; keep();
    return 'This one’s all right, Gus. There’s an empty peg on that rack, dear. Hang your hat on it.';
  }
  return saved.vouched && said++ % 3 === 0 ? 'The peg, dear. Third from the end. Mind the curtain.' : MABEL[said++ % MABEL.length];
}
// (Nobody ever says who the boss is, or whether anybody is in there. Keep it that way.)
const BOSS = ['That’s the boss’s table. Don’t stare.', 'Is somebody in? Read the dial.', 'I pour it. It goes. I’ve never asked.'];
let asked = 0, sat = false;
/** Somebody asks about the booth who isn't a regular yet. */
export const aboutBoss = () => BOSS[asked++ % BOSS.length];
/** The first time a regular sits in it. */
export function besideBoss() { if (sat) return undefined; sat = true; return 'Nobody’s told me you can’t. Then again, nobody’s told me anything.'; }
/** Too curious about the hats, too soon. */
export const hush = () => HUSH[hushed++ % HUSH.length];
