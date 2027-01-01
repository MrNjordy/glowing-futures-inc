// Where things lie in the four rooms, and where the workbench in the Workshop and the bathtub stand, for the page and the server alike. No Phaser and no page in here.
// Every place has been looked at in the real rooms: on the floor, in plain sight, out of the doorways, and with a way to it.
// world/tests/crafting-pages.test.mjs tries them all: move the furniture onto one, and it says so.
import { EVERY, FOUND, LIES, MATERIALS, roundOf, type Material } from './numbers';

type Point = { x: number; y: number };
type Box = readonly [x0: number, y0: number, x1: number, y1: number];

export const LYING: Record<string, readonly (readonly [x: number, y: number])[]> = {
  rail: [[1.9, 1.5], [2.4, 2.5], [3.3, 1.5], [3.9, 2.5], [4.8, 1.7], [5.4, 2.6], [6.2, 1.6], [6.9, 2.5], [7.7, 1.4], [8.1, 2.5]],
  mine: [[0.9, 2.3], [9.9, 2.1], [12, 2.2], [14.3, 3.1], [16.5, 2.5], [10.5, 4.3], [14.9, 5.9], [9.7, 6.3], [12.9, 7.5], [1.5, 8.3], [5.1, 8.7], [15.6, 8.8], [8.6, 9.3], [13.7, 10.3], [10.6, 10.5]],
  cooling: [[2.7, 2.3], [3.7, 1.4], [4.7, 2.4], [5.8, 1.5], [6.9, 2.5], [8, 1.5], [9.1, 2.4], [10.2, 1.4], [11.3, 2.5], [12.3, 1.5], [13.3, 2.4]],
  hydroponics: [[3.3, 1], [5.2, 1.1], [7.1, 0.9], [11.2, 1], [15.7, 1.2], [14.6, 2.4], [18.3, 1.6], [19.2, 3.6], [0.8, 3.5], [2.4, 4], [14.8, 5.4], [16.1, 6.3], [18.1, 6.2], [1.2, 8.5], [4.8, 8.5], [10.4, 8.5], [12.7, 8.5]],
};

/** The workbench and the bathtub: the floor each takes, where one stands at it, and from how far around there the page lets one use it. */
export const BENCH = { room: 'workshop', box: [1.1, 0.04, 3.1, 0.8], spot: { x: 2.1, y: 1.3 }, reach: 0.7 } as const;
export const TUB = { room: 'hydroponics', box: [7, 7.3, 9, 8.05], spot: { x: 8, y: 6.92 }, reach: 0.75 } as const;
/** Near enough for the world to pick something up, and to work at either of those, from its edge (tiles). Always more than the page asks for: whoever may
 * begin there must not be refused at the last blow. */
export const REACH = { find: 1.5, at: 1.6 } as const;
export const isAt = ({ box: [x0, y0, x1, y1] }: { box: Box }, p: Point) => Math.hypot(p.x - Math.max(x0, Math.min(x1, p.x)), p.y - Math.max(y0, Math.min(y1, p.y))) <= REACH.at;

/** One thing that lies there today. `n`: its number for that day, the same however often it is asked about. */
export type Find = { n: number; what: Material | 'recipe'; room: string; x: number; y: number };
/** The number a recipe has: no day has as many materials. */
export const RECIPE = 9;

/** What lies there for one employee on one day: always the same for the same `who` (the number on their door) and day, so nothing has to be written down
 * and a restart moves nothing. `before`: on how many days before this one they picked something up. `found`: how many recipes they had found by then. */
export function findsOf(who: number, day: number, before: number, found: number): Find[] {
  const all: Find[] = [], row = roundOf(before), recipe = found < FOUND.length && before >= EVERY * (found + 1) - 1 ? FOUND[found] : undefined;
  let n = 0;
  MATERIALS.forEach((what, k) => {
    const room = LIES[what], at = shuffled(LYING[room], mix(who, day, k));
    for (let i = 0; i < row[k]; i++) all.push({ n: n++, what, room, x: at[i][0], y: at[i][1] });
    if (recipe?.room === room) all.push({ n: RECIPE, what: 'recipe', room, x: at[row[k]][0], y: at[row[k]][1] });
  });
  return all;
}

function mix(...parts: number[]) { let a = 0x9e3779b9; for (const p of parts) { a = Math.imul(a ^ p, 0x85ebca6b); a = Math.imul(a ^ (a >>> 13), 0xc2b2ae35); a ^= a >>> 16; } return a >>> 0; }
function shuffled<T>(all: readonly T[], seed: number): T[] {
  const out = [...all]; let a = seed;
  for (let i = out.length - 1; i > 0; i--) { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; const j = Math.floor((a / 2 ** 32) * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
