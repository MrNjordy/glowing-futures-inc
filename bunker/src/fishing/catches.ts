import { BEAT, BITE, CORES, FIGHT, LEGEND, LINE, OCCUPANT, ODDS, ONLY, SIZE, TIME, WAIT, type Core, type Kind, type Rarity, type Span } from './numbers';

// What can be caught, and what a cast will bring. Names and lines are the Company Angling Club's own, word for word.
// No drawing and no Phaser in here: `decide` settles a whole cast from nothing but a source of chance, so that
// later the server can do it and only tell the page what happened.

export type { Core, Kind, Rarity } from './numbers';
export type Catch = { no: number; name: string; rarity: Rarity; line: string; use: 'eat' | 'sell' | 'keep' };

export const CATCHES: Record<Kind, Catch> = {
  perch: { no: 1, name: 'Common Reactor Perch', rarity: 'common', line: 'A perfectly ordinary fish, according to the Reactor Department.', use: 'eat' },
  butterfin: { no: 2, name: 'Butterfin', rarity: 'common', line: 'Removes the need for butter.', use: 'eat' },
  sardine: { no: 3, name: 'Pipe Sardine', rarity: 'common', line: 'Packed naturally.', use: 'eat' },
  bream: { no: 4, name: 'Greenback Bream', rarity: 'common', line: 'The green goes particularly well with potatoes.', use: 'eat' },
  carp: { no: 5, name: 'Boiler Carp', rarity: 'common', line: 'Has already been poached.', use: 'sell' },
  sprat: { no: 6, name: 'Button-Eyed Sprat', rarity: 'common', line: 'Both buttons firmly attached.', use: 'keep' },
  wellington: { no: 7, name: 'Left Wellington', rarity: 'common', line: 'Size nine. Enquiries continue.', use: 'sell' },
  lampfish: { no: 8, name: 'Reading Lampfish', rarity: 'uncommon', line: 'Sufficient for one employee reading in bed.', use: 'keep' },
  haddock: { no: 9, name: 'Copper Haddock', rarity: 'uncommon', line: 'The Workshop has made a very reasonable offer.', use: 'sell' },
  trout: { no: 10, name: 'Pepper Trout', rarity: 'uncommon', line: 'The cook has been expecting this one.', use: 'eat' },
  eel: { no: 11, name: 'Pressure Eel', rarity: 'uncommon', line: 'Please open slowly.', use: 'sell' },
  strainer: { no: 12, name: 'Tea Strainer', rarity: 'uncommon', line: 'The tea has been located separately.', use: 'keep' },
  committee: { no: 13, name: 'Committee Fish', rarity: 'uncommon', line: 'Three heads. One decision pending.', use: 'keep' },
  sole: { no: 14, name: 'Sunday Sole', rarity: 'rare', line: 'May be served on other days by arrangement.', use: 'eat' },
  submarine: { no: 15, name: 'Pocket Submarine', rarity: 'rare', line: 'Returned from its maiden voyage.', use: 'keep' },
  koi: { no: 16, name: 'Executive Koi', rarity: 'rare', line: 'Requires a corner aquarium.', use: 'keep' },
  mackerel: { no: 17, name: 'Silver Turbine Mackerel', rarity: 'rare', line: 'Produces a small but useful amount of electricity.', use: 'sell' },
  rightBoot: { no: 18, name: 'Right Wellington', rarity: 'rare', line: 'Size nine. The matter is closed.', use: 'keep' },
  constellation: { no: 19, name: 'The Little Constellation', rarity: 'very rare', line: 'Contains seventeen stars. Visibility excellent.', use: 'keep' },
  director: { no: 20, name: 'The Director-General', rarity: 'very rare', line: 'Has requested a larger body of water.', use: 'keep' },
};
export const KINDS = Object.keys(CATCHES) as Kind[];

/** A pull: at how much line left (1 to 0), for how long, how hard, and to which side (-1 to 1). */
export type Pull = { at: number; seconds: number; strength: number; side: number };
/** A cast, as whoever plays it has to know it. */
export type Cast = {
  /** What it is, and its length in cm. In the shared bunker the page isn't told before he has struck. */
  kind?: Kind; cm?: number;
  /** About how big it is, in cm: what he sees of it under the float. */
  shadow: number;
  /** Seconds from the float landing to the bite, and of reeling in all, pulls not counted. */
  wait: number; reel: number;
  /** Seconds there are to strike. */
  bite: number;
  pulls: Pull[];
  /** The nine-metre occupant comes by, this far into the wait (0 to 1). It has nothing to do with the catch. */
  occupant?: number;
};
/** All of it, settled before the float is in the air. `legend`: a common one that fights like one. */
export type Settled = Cast & { kind: Kind; cm: number; legend: boolean };
/** A number from 0 up to 1, like Math.random. */
export type Chance = () => number;

const within = (r: Chance, [a, b]: Span) => a + (b - a) * r();

/** The core at a moment (milliseconds, as Date.now gives them), if all three take `round` seconds: which one, and how far through them (0 to 1). The same for everybody. */
export function coreAt(ms: number, round: number): { now: Core; heat: number } {
  const heat = ((ms / 1000) % round) / round;
  return { now: CORES[Math.min(2, Math.floor(heat * 3))], heat };
}
/** How much of the pool's light is blue (cool) and how much amber (warm), the rest is its own green. It turns slowly, around the moment the core does: a fiftieth of a round before and after. */
export function glowAt(heat: number): { cool: number; warm: number } {
  const near = (mid: number) => { const d = Math.abs(heat - mid), k = Math.min(1, Math.max(0, (1 / 6 - Math.min(d, 1 - d)) / 0.04 + 0.5)); return k * k * (3 - 2 * k); };
  return { cool: near(1 / 6), warm: near(5 / 6) };
}
/** What's biting. */
export const biting = (core: Core, rarity?: Rarity) => KINDS.filter((k) => (ONLY[k] ?? core) === core && (!rarity || CATCHES[k].rarity === rarity));

/** What a cast is decided by: the core as it is, and the odds. `kind`: no chance about it, this one (for looking at them). */
export type Terms = { core?: Core; odds?: Record<Rarity, number>; kind?: Kind };

/** First how rare, then which one of those that are biting: so the core never makes a rare one likelier, it only says which. */
export function whichKind(r: Chance, { core = 'steady', odds = ODDS.trial }: Terms = {}): Kind {
  const all = Object.keys(odds) as Rarity[]; let n = r() * all.reduce((sum, k) => sum + odds[k], 0);
  const here = biting(core, all.find((k) => (n -= odds[k]) < 0) ?? all[0]);
  return here[Math.floor(r() * here.length)];
}

/** Most are about the usual size. The bigger, the rarer. */
export function length(kind: Kind, r: Chance) {
  const { usual, spread, from, to } = SIZE[kind];
  const bell = Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  return Math.round(Math.max(from, Math.min(to, usual * Math.exp(spread * bell))) * 10) / 10;
}

export function decide(r: Chance = Math.random, how: Terms = {}): Settled {
  const kind = how.kind ?? whichKind(r, how), { rarity } = CATCHES[kind], legend = rarity === 'common' && r() < LEGEND.chance;
  const fight = legend ? LEGEND : FIGHT[kind], time = within(r, legend ? LEGEND.time : TIME[rarity]);
  const wait = Math.min(WAIT.longest, time * within(r, WAIT.part));
  // What's left is the fight. The pulls take up to two thirds of it, the reeling gets the rest.
  const left = time - BEAT.flight - wait - BEAT.strike;
  let n = Math.round(within(r, fight.pulls)), each = Array.from({ length: n }, () => within(r, fight.seconds));
  const taken = () => each.reduce((sum, s) => sum + s + BEAT.react, 0);
  while (n > 1 && kind !== 'committee' && taken() > left * 0.65) each = each.slice(0, --n);
  const squeeze = Math.min(1, Math.max(0.1, left * 0.65 - n * BEAT.react) / Math.max(0.1, taken() - n * BEAT.react));
  each = each.map((s) => Math.max(0.35, s * squeeze));
  const from = r() < 0.5 ? 1 : -1;
  const pulls = each.map((seconds, k): Pull => ({
    at: 0.88 - (0.76 * (k + 0.25 + 0.5 * r())) / n, seconds, strength: fight.strength,
    side: FIGHT[kind].straight ? 0 : (k % 2 ? -from : from) * (0.6 + 0.4 * r()),
  }));
  // (While he's letting go and taking hold again a little line still comes in: `against`.)
  const reel = Math.max(0.8, left - taken() + n * BEAT.react * LINE.against * 0.5);
  const cm = length(kind, r);
  return { kind, cm, shadow: cm, legend, wait, reel, bite: BITE[rarity], pulls, occupant: r() < OCCUPANT.chance ? within(r, [0.25, 0.6]) : undefined };
}

/** The soonest that one can be out of the water, in seconds from the strike: reeling all the way, through every pull. */
export function soonest({ reel, pulls }: Cast) {
  let out = 1, t = 0;
  for (const { at, seconds } of pulls) {
    if (out > at) { t += (out - at) * reel; out = at; }
    const pulled = Math.min(seconds, (out * reel) / LINE.against); t += pulled; out -= (pulled / reel) * LINE.against;
    if (out <= 0) return t;
  }
  return t + out * reel;
}
