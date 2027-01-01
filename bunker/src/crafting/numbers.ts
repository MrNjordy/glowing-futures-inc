// Everything there is to tune about finding and crafting, in one file: what lies there on which day, what each piece takes, how the recipes are
// found, the rhythm of each at the workbench, and what the company pays for mushrooms. The page shows these and the server goes by them: change one
// here and it is changed everywhere. No Phaser and no page in here. Where things lie is in places.ts.
import type { PieceId } from '../homes/pieces';

export const MATERIALS = ['planks', 'scrap', 'glass', 'moss'] as const;
export type Material = (typeof MATERIALS)[number];
export type Stock = Partial<Record<Material, number>>;
/** The room each of them lies in. */
export const LIES = { planks: 'rail', scrap: 'mine', glass: 'cooling', moss: 'hydroponics' } as const satisfies Record<Material, string>;

/** What a piece takes. */
export const RECIPES = {
  crate: { planks: 5, scrap: 1 },
  mushroom: { glass: 2, moss: 4 },
  locker: { scrap: 7, glass: 1 },
  sofa: { planks: 3, scrap: 6, moss: 1 },
  cabinet: { planks: 5, glass: 3, moss: 1 },
  aquarium: { scrap: 2, glass: 7, moss: 2 },
} as const satisfies Partial<Record<PieceId, Stock>>;
export type Crafted = keyof typeof RECIPES;
export const CRAFTED = Object.keys(RECIPES) as Crafted[];
export const isCrafted = (what: unknown): what is Crafted => typeof what === 'string' && Object.prototype.hasOwnProperty.call(RECIPES, what);

/** The recipes that are found, in this order, and where each lies. The others everybody has from the start. */
export const FOUND = [
  { what: 'locker', room: 'cooling' }, { what: 'sofa', room: 'mine' }, { what: 'cabinet', room: 'rail' }, { what: 'aquarium', room: 'hydroponics' },
] as const satisfies readonly { what: Crafted; room: string }[];
/** One more on every second day somebody plays: on the second, the fourth and so on. It lies there until it is found. */
export const EVERY = 2;

/** What lies there on somebody's first day, their second and so on: planks, scrap, glass, glow-moss. Six a day, never by luck. A day counts once
 * something is picked up on it. With these, whoever finds all of it makes the first two pieces on day 2 and the others on days 4, 6, 7 and 9. */
export const DAYS = [
  [2, 1, 1, 2], [3, 0, 1, 2], [1, 3, 1, 1], [1, 4, 1, 0], [1, 4, 1, 0], [2, 2, 1, 1], [3, 0, 3, 0], [0, 1, 4, 1], [0, 1, 3, 2],
] as const;
/** And on every day after those, in turn. */
export const LATER = [[2, 2, 1, 1], [1, 2, 2, 1]] as const;
/** What lies there for somebody who has picked something up on that many days before. */
export const roundOf = (days: number): readonly number[] => (days < DAYS.length ? DAYS[days] : LATER[(days - DAYS.length) % LATER.length]);

/** The recipes somebody has who has found that many. */
export const knows = (found: number): Crafted[] => { const not = FOUND.slice(found).map((r) => r.what as Crafted); return CRAFTED.filter((what) => !not.includes(what)); };
/** Whether these are enough for it. */
export const enough = (have: Stock, what: Crafted) => (Object.entries(RECIPES[what]) as [Material, number][]).every(([m, n]) => (have[m] ?? 0) >= n);

/** At the workbench: a lamp for each blow, one after the other. `every`: for each of them, how many seconds after the one before it. `early`, `late`: a blow
 * counts from that long before its lamp is at its brightest to that long after. The rarer a piece, the more blows it takes, the closer together and the
 * less even, and the less time there is for each. A lamp that is missed, or struck at while it is dark, stays dark and comes round again. */
export const RHYTHM: Record<Crafted, { every: readonly number[]; early: number; late: number }> = {
  crate: { every: [0.95, 0.95, 0.95, 0.95], early: 0.13, late: 0.17 },
  mushroom: { every: [0.85, 0.85, 0.85, 0.85, 0.85], early: 0.13, late: 0.17 },
  locker: { every: [0.8, 0.8, 0.5, 0.5, 0.8], early: 0.12, late: 0.16 },
  sofa: { every: [0.85, 0.48, 0.85, 0.48, 0.85, 0.48], early: 0.12, late: 0.16 },
  cabinet: { every: [0.75, 0.75, 0.45, 0.45, 0.75, 0.45, 0.45], early: 0.11, late: 0.15 },
  aquarium: { every: [0.75, 0.42, 0.42, 0.75, 0.42, 0.42, 0.42, 0.75], early: 0.11, late: 0.14 },
};
/** Seconds. `lead`: until the first lamp. `ready`: a blow before then is nothing. `bounce`: nor is one that soon after another. `after`: a blow that soon
 * after a lamp has gone out was meant for that one, and doesn't spoil the next. */
export const BEAT = { lead: 1.4, ready: 0.5, bounce: 0.09, after: 0.13 } as const;

/** What the company pays for a bed of mushrooms, in CAPS into a bunker account. Planted today, they are ready from the next midnight UTC, and wait. */
export const BED = { pays: 100 } as const;
