// Fishing at the Reactor Room's pool. The page plays it (the float, the strike, the reel: bunker/src/fishing/round.ts); what a
// cast brings is settled here, and a catch is only one once this says so.
//
// Nobody gains by asking again: a fish that is settled stays on the line for him, however often he casts, until it is
// landed or he has let the whole of its bite go by. And nothing is landed sooner than it can be.
import { decide, soonest, type Chance, type Settled } from '../../bunker/src/fishing/catches';
import { ODDS, type Core } from '../../bunker/src/fishing/numbers';
import { APART, atRailing, BY_STOOL } from '../../bunker/src/fishing/places';
import type { Refusal, Rod as Seen } from '../protocol';
import { seconds } from './clock';
import type { Person } from './presence';
import { SEATS } from './seats';

export const POOL = 'reactor';
const STEP = 0.6;                 // tiles: he is eased up to the railing as he takes the rod, and that is no step
const EARLY = seconds(0.3);       // the page's clock and this one, a pass apart
const HELD_UP = seconds(2);       // a strike may be told late, and the landing not: as long as a page goes on by itself, and a little

/** `put`: into his inventory, or back in the water. `id`: its number there. */
export type Card = { kind: Settled['kind']; cm: number; n: number; best: number; put?: 'kept' | 'back'; id?: number };
/** Somebody's rod, from taking it up to putting it down. */
export type Rod = {
  readonly at: { x: number; y: number }; readonly seat?: number;
  is: Seen['is'];
  /** The cast he is on, by his page's own number for it, and the ticks it was made and struck at. */
  cast: number; since: number; struck: number;
  /** What came of it. */
  card?: Card;
};

/** The stool he sits on, if he does. */
const onStool = (p: Person) => p.seat !== undefined && BY_STOOL.some(({ x, y }) => { const at = SEATS[POOL]?.[p.seat!]; return !!at && at[0] === x && at[1] === y; });

/** Take up a rod where he is, or why not. */
export function takeUp(p: Person, others: Iterable<Person>): Refusal | undefined {
  if (p.rod) return undefined;
  if (p.room !== POOL || p.moving || !(p.seat === undefined ? atRailing(p) : onStool(p))) return 'too-far';
  if (p.seat === undefined) for (const q of others) if (q !== p && q.rod && q.seat === undefined && Math.hypot(q.x - p.x, q.y - p.y) < APART) return 'busy';
  p.rod = { at: { x: p.x, y: p.y }, seat: p.seat, is: 'up', cast: 0, since: 0, struck: 0 };
  return undefined;
}
/** After a move: a step, or getting up, and the rod is down. */
export function stepped(p: Person) {
  const { rod } = p;
  if (rod && (p.moving || p.seat !== rod.seat || Math.hypot(p.x - rod.at.x, p.y - rod.at.y) > STEP)) p.rod = undefined;
}

/** The line is in the water. The same cast said again gets the same answer. */
export function cast(p: Person, n: number, tick: number, core: Core, chance: Chance): Settled | Refusal {
  const { rod } = p;
  if (!rod) return 'elsewhere';
  if (n < rod.cast || (n === rod.cast && rod.is !== 'out')) return 'repeated';
  if (n > rod.cast) { Object.assign(rod, { cast: n, since: tick, is: 'out', card: undefined }); p.fish ??= decide(chance, { core, odds: ODDS.real }); }
  return p.fish!;
}
/** He has struck: now he is told what it is, and has to get it in. */
export function strike(p: Person, n: number, tick: number): { kind: Card['kind']; cm: number } | Refusal {
  const { rod, fish } = p;
  if (!rod || rod.cast !== n) return 'elsewhere';
  if (rod.card) return rod.card;
  if (!fish || rod.is === 'up') return 'elsewhere';
  if (rod.is === 'out') {
    if (tick - rod.since < seconds(fish.wait) - EARLY) return 'too-fast';
    rod.is = 'reel'; rod.struck = tick;
  }
  return fish;
}
/** Too late: it is gone, if it had been there to be missed. */
export function miss(p: Person, n: number, tick: number): Refusal | undefined {
  const { rod, fish } = p;
  if (!rod || rod.cast !== n || rod.is !== 'out') return 'elsewhere';
  rod.is = 'up';
  if (fish && tick - rod.since >= seconds(fish.wait) - EARLY) p.fish = undefined;
  return undefined;
}
/** Out of the water: his. `keep` counts it, once. */
export function land(p: Person, n: number, tick: number, keep: (kind: Card['kind'], mm: number) => Pick<Card, 'n' | 'best' | 'put' | 'id'>): { card: Card; fresh: boolean } | Refusal {
  const { rod, fish } = p;
  if (!rod || rod.cast !== n) return 'elsewhere';
  if (rod.card) return { card: rod.card, fresh: false };
  if (!fish || rod.is !== 'reel') return 'elsewhere';
  if (tick - rod.struck < seconds(soonest(fish)) - HELD_UP) return 'too-fast';
  const { kind, cm } = fish, { n: many, best, put, id } = keep(kind, Math.round(cm * 10));
  rod.card = { kind, cm, n: many, best, ...(put && { put }), ...(id !== undefined && { id }) }; rod.is = 'shown'; p.fish = undefined;
  return { card: rod.card, fresh: true };
}
/** The nine-metre occupant comes by: only if this cast said so, and once. */
export function swims(p: Person, n: number): boolean {
  const { rod, fish } = p;
  if (!rod || rod.cast !== n || rod.is !== 'out' || fish?.occupant === undefined) return false;
  p.fish = { ...fish, occupant: undefined };
  return true;
}

/** What the room sees of it. What is on the line isn't in it until it is out of the water. */
export const seen = ({ is, card }: Rod): Seen => (is === 'shown' && card ? { is, kind: card.kind, cm: card.cm } : { is: is === 'shown' ? 'up' : is });
