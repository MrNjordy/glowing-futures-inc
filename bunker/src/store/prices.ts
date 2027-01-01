// Every price in the bunker, in CAPS from a bunker account, and what the Company Store has on which day. The page shows these and the
// server goes by them: change one here and it is changed everywhere. A bunker account has nothing to do with the CAPS in anybody's wallet.
// No Phaser and no page in here.
import { CATCHES } from '../fishing/catches';
import type { Kind, Rarity } from '../fishing/numbers';
import type { PieceId } from '../homes/pieces';
import type { Residence } from '../homes/plan';

/** What the counter pays for a catch. */
export const PAYS: Record<Rarity, number> = { common: 15, uncommon: 40, rare: 120, 'very rare': 400 };

/** What the store asks. The last one is the larger room. */
export const COSTS = {
  frame: 200, stool: 400, nephew: 400,
  geiger: 600, window: 1200, cooler: 1500, armchair: 2500,
  standard: 5000,
} as const satisfies Partial<Record<PieceId | Residence, number>>;
export type Goods = keyof typeof COSTS;

/** What the counter pays for a piece that came from the store: this part of its price. Keep it below 1, or buying and selling back earns CAPS. */
export const BACK = 0.5;
/** Whoever sells back a piece that cost this much, or more, is asked again. */
export const DEAR = 1000;

/** Always there. */
export const ALWAYS = ['frame', 'stool', 'nephew', 'standard'] as const satisfies readonly Goods[];
/** The other four take turns, two a day: each pair once in six days, never the same one two days running, and each piece back by the
 * third day after it was last there. The same for everybody. A day begins at midnight UTC. */
export const TURNS = [['geiger', 'cooler'], ['window', 'armchair'], ['geiger', 'window'], ['cooler', 'armchair'], ['geiger', 'armchair'], ['cooler', 'window']] as const satisfies readonly (readonly [Goods, Goods])[];
export type Turned = (typeof TURNS)[number][number];

export const DAY = 86_400_000;
/** Days since 1970, by the calendar (UTC). As world/core/clock.ts counts them. */
export const dayOf = (utc: number) => Math.floor(utc / DAY);
/** The two of that day. */
export const twoOf = (day: number): readonly [Turned, Turned] => TURNS[((day % TURNS.length) + TURNS.length) % TURNS.length];

export const isGoods = (what: unknown): what is Goods => typeof what === 'string' && Object.prototype.hasOwnProperty.call(COSTS, what);
/** Whether the store has it that day. */
export const onSale = (what: Goods, day: number) => (ALWAYS as readonly Goods[]).includes(what) || (twoOf(day) as readonly Goods[]).includes(what);
/** What a fish is worth at the counter. */
export const worth = (kind: Kind) => PAYS[CATCHES[kind].rarity];
/** What the counter pays for a thing, a fish or a piece. Undefined: it doesn't buy that. What everybody starts with never came from the store, and
 * the larger room is no thing. */
export const pays = (what: Kind | PieceId): number | undefined => (isGoods(what) ? (what as Goods) === 'standard' ? undefined : Math.floor(COSTS[what] * BACK) : Object.prototype.hasOwnProperty.call(CATCHES, what) ? worth(what as Kind) : undefined);
/** Whether that is a piece from the store which cost a lot. */
export const isDear = (what: Kind | PieceId) => isGoods(what) && COSTS[what] >= DEAR;
/** Whoever sells one of these is asked again. */
export const isRare = (kind: Kind) => CATCHES[kind].rarity === 'rare' || CATCHES[kind].rarity === 'very rare';
