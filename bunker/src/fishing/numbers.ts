// Everything about fishing that can be turned up or down, in one place: odds, times, pulls, sizes.
// Plain numbers. Nothing here draws or knows of the game, so a server can use the same file later.
// `node --test scripts/check-fishing.mjs` plays thousands of casts with them and says what comes out.

export type Kind =
  | 'perch' | 'butterfin' | 'sardine' | 'bream' | 'carp' | 'sprat' | 'wellington'
  | 'lampfish' | 'haddock' | 'trout' | 'eel' | 'strainer' | 'committee'
  | 'sole' | 'submarine' | 'koi' | 'mackerel' | 'rightBoot'
  | 'constellation' | 'director';
export type Rarity = 'common' | 'uncommon' | 'rare' | 'very rare';
/** From, to. */
export type Span = readonly [number, number];

/**
 * Chances out of 100 for each rarity, shared equally by the kinds of it that are biting. `trial`: for trying out, so that
 * the rare ones are met too. `real`: the ones decided on (half of all players have all twenty after an hour and a half or so).
 */
export const ODDS: Record<Pace, Record<Rarity, number>> = {
  trial: { common: 40, uncommon: 30, rare: 18, 'very rare': 12 },
  real: { common: 60, uncommon: 30, rare: 9.2, 'very rare': 0.8 },
};
export type Pace = 'trial' | 'real';

/** The core's three conditions, in the order they come, and what its gauge calls them. */
export type Core = 'cool' | 'steady' | 'warm';
export const CORES: readonly Core[] = ['cool', 'steady', 'warm'];
export const SAYS: Record<Core, string> = { cool: 'PLEASANT', steady: 'COSY', warm: 'EXCEPTIONALLY COSY' };
/** Seconds for all three, a third each. Seven hours don't go into a day, so whoever always comes at the same time of day meets them all within the week. */
export const ROUND: Record<Pace, number> = { trial: 9 * 60, real: 7 * 3600 };
/** The few that only bite in one of them. All others always do. */
export const ONLY: Partial<Record<Kind, Core>> = { mackerel: 'cool', eel: 'cool', koi: 'steady', committee: 'steady', carp: 'warm', lampfish: 'warm' };

/** Seconds from the cast to the catch out of the water, the wait for a bite included, for somebody who plays it well. */
export const TIME: Record<Rarity, Span> = { common: [5, 10], uncommon: [8, 15], rare: [15, 25], 'very rare': [25, 40] };

/** How each one pulls: how often, for how long (seconds), how hard (above 0.68 or so the reel slips if he holds on). `straight`: never to a side, it isn't alive. */
export type Fight = { pulls: Span; seconds: Span; strength: number; straight?: boolean };
export const FIGHT: Record<Kind, Fight> = {
  perch: { pulls: [1, 2], seconds: [0.6, 0.9], strength: 0.8 },
  butterfin: { pulls: [2, 2], seconds: [0.6, 0.8], strength: 0.78 },     // (slippery)
  sardine: { pulls: [1, 1], seconds: [0.7, 0.9], strength: 0.75 },
  bream: { pulls: [1, 2], seconds: [0.8, 1.1], strength: 0.8 },
  carp: { pulls: [1, 1], seconds: [1.2, 1.6], strength: 0.85 },          // (one long one: it's a boiler)
  sprat: { pulls: [2, 3], seconds: [0.6, 0.75], strength: 0.8 },         // (all nerves)
  wellington: { pulls: [1, 1], seconds: [0.9, 1.3], strength: 0.75, straight: true },   // (it's full of water)
  lampfish: { pulls: [2, 3], seconds: [0.7, 1.1], strength: 0.9 },
  haddock: { pulls: [2, 2], seconds: [1.1, 1.5], strength: 0.85 },       // (solid copper)
  trout: { pulls: [3, 4], seconds: [0.6, 0.85], strength: 0.92 },        // (it sneezes)
  eel: { pulls: [2, 2], seconds: [1.4, 1.9], strength: 0.95 },
  strainer: { pulls: [2, 2], seconds: [0.9, 1.3], strength: 0.85, straight: true },
  committee: { pulls: [3, 3], seconds: [0.7, 1], strength: 0.95 },       // (one pull a head)
  sole: { pulls: [3, 4], seconds: [1.2, 1.7], strength: 0.95 },          // (it lies down flat)
  submarine: { pulls: [3, 4], seconds: [1.1, 1.6], strength: 1 },        // (it dives)
  koi: { pulls: [2, 3], seconds: [1.8, 2.4], strength: 0.92 },           // (no sense of urgency)
  mackerel: { pulls: [5, 6], seconds: [0.7, 1], strength: 1 },           // (it's a turbine)
  rightBoot: { pulls: [3, 3], seconds: [1.2, 1.6], strength: 0.9, straight: true },
  constellation: { pulls: [7, 9], seconds: [0.8, 1.2], strength: 0.95 },
  director: { pulls: [5, 7], seconds: [1.1, 1.9], strength: 1 },
};

/** Now and then a common one fights like a legend: the chance of it, and what it's like then. */
export const LEGEND: Fight & { chance: number; time: Span } = { chance: 0.1, time: [15, 28], pulls: [3, 5], seconds: [0.9, 1.6], strength: 1 };

/** Centimetres: the usual size, how much they differ (0.2: one in forty is half as big again), and the smallest and biggest there can be. */
export const SIZE: Record<Kind, { usual: number; spread: number; from: number; to: number }> = {
  perch: { usual: 24, spread: 0.2, from: 12, to: 52 },
  butterfin: { usual: 21, spread: 0.2, from: 10.5, to: 46 },
  sardine: { usual: 13, spread: 0.2, from: 6.5, to: 28 },
  bream: { usual: 33, spread: 0.2, from: 16, to: 72 },
  carp: { usual: 48, spread: 0.2, from: 24, to: 104 },
  sprat: { usual: 8, spread: 0.2, from: 4, to: 17.5 },
  wellington: { usual: 31, spread: 0.008, from: 30, to: 32 },          // (size nine)
  lampfish: { usual: 17, spread: 0.2, from: 8, to: 38 },
  haddock: { usual: 44, spread: 0.2, from: 22, to: 95 },
  trout: { usual: 36, spread: 0.2, from: 18, to: 78 },
  eel: { usual: 72, spread: 0.2, from: 36, to: 155 },
  strainer: { usual: 16, spread: 0.1, from: 11.5, to: 23.5 },
  committee: { usual: 42, spread: 0.2, from: 22, to: 90 },
  sole: { usual: 35, spread: 0.2, from: 17.5, to: 76 },
  submarine: { usual: 27, spread: 0.1, from: 19, to: 40 },
  koi: { usual: 58, spread: 0.2, from: 29, to: 126 },
  mackerel: { usual: 40, spread: 0.2, from: 20, to: 87 },
  rightBoot: { usual: 31, spread: 0.008, from: 30, to: 32 },           // (size nine too)
  constellation: { usual: 12, spread: 0.18, from: 6.5, to: 24 },
  director: { usual: 8, spread: 0.12, from: 5.5, to: 13 },
};

/**
 * What counts as small and big for its kind, on the card (remarks.ts): how far from the usual, in `spread`s, each of small,
 * usual, big, huge and giant begins. That makes 8 in 100 tiny, 22 small, 40 usual, 22 big, 7 huge and 1 a giant.
 */
export const SIZES = [-1.4, -0.52, 0.52, 1.4, 2.33] as const;

/** The part of the time to a catch that is waiting for the bite, and the longest wait there is (seconds). */
export const WAIT = { part: [0.3, 0.42] as Span, longest: 9 };

/** How long a bite lasts (seconds): the time there is to strike. The rarer, the shorter. */
export const BITE: Record<Rarity, number> = { common: 1, uncommon: 0.85, rare: 0.8, 'very rare': 0.7 };

/** The nine-metre occupant: the chance of him on a cast, how long he takes to pass, and what's left of the wait at least once he has. */
export const OCCUPANT = { chance: 0.08, seconds: 6.5, after: 3 };

/** The rest of a cast, in seconds. */
export const BEAT = {
  /** The float in the air. */
  flight: 0.7,
  /** An early strike lifts the float: until it lies still again. */
  settle: 0.9,
  /** What a quick hand needs to strike, and to let go and take hold again round a pull (used to work out how fast the line comes in). */
  strike: 0.4, react: 0.36,
  /** Out of the water and over to the machine. */
  land: 0.75,
  /** The inspection: of one he hasn't seen before, and of one he has. That one can be skipped after `skip`. */
  inspect: 2.4, again: 0.9, skip: 0.4,
};

/** The line. Its tension goes from 0 to 1, where the reel slips: line goes out again, but it never breaks. */
export const LINE = {
  /** The gauge: SLACK below the first, LOVELY between them, STEADY NOW above. */
  lovely: 0.3, steady: 0.75,
  /** Where the tension goes: at rest, and reeling. A pull adds its strength times `rest` or `reel`. */
  idle: 0.1, held: 0.52, rest: 0.4, reel: 0.65,
  /** How quickly it gets there, up and down (a second). */
  up: 4.6, down: 6,
  /** How much of the usual speed is left while it pulls. */
  against: 0.2,
  /** Slipping, because he holds on through a pull, which then doesn't tire: how fast it goes out (parts of the whole line a second), and the most one pull can take back. */
  slip: 0.7, most: 0.5,
};
