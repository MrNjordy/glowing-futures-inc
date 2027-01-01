// Where people stand when they come into a room other than on foot: its usual spot, and if somebody
// is there already the nearest other that is free, so that no two are ever drawn as one.
//
// Each spot below was looked up in the game itself: on the floor, clear of everything, out of the doorways, and with a straight way to the usual one. One for
// each of the 16 the bunker holds. world/tests/spots-pages.test.mjs tries them all in the real rooms:
// move the furniture onto one, and it says so.
// After the usual spot come the ones right beside it on the screen, then the nearest first.
import type { BuiltId } from '../../bunker/src/roomData';
import { roomOf } from '../../bunker/src/homes/plan';
import { nearby, type Ground } from './furniture';

type Point = { x: number; y: number };
type Spots = readonly (readonly [number, number])[];

const ROOM = 0.7; // tiles between two people who don't look like one

/** From the map, or into the bunker. The first is the room's own `spawn`. */
export const SPOTS: Partial<Record<BuiltId, Spots>> & Record<string, Spots | undefined> = {
  lobby: [
    [10, 9.1], [9.35, 9.75], [10.65, 8.45], [9.175, 8.925], [9.825, 8.275], [10.175, 9.925], [10.825, 9.275], [9, 8.1],
    [11, 10.1], [8.525, 9.575], [10.475, 7.625], [9.525, 10.575], [11.475, 8.625], [8.35, 8.75], [9.65, 7.45], [10.35, 10.75],
  ],
  mine: [
    [14.5, 1.6], [13.85, 2.25], [15.15, 0.95], [13.675, 1.425], [14.325, 0.775], [14.675, 2.425], [15.325, 1.775], [15.5, 2.6],
    [13.025, 2.075], [14.025, 3.075], [12.85, 1.25], [14.85, 3.25], [16.15, 1.95], [13.2, 2.9], [12.675, 0.425], [15.675, 3.425],
  ],
  west: [
    [9.6, 1.9], [8.95, 2.55], [10.25, 1.25], [8.775, 1.725], [9.425, 1.075], [10.425, 2.075], [8.125, 2.375], [10.075, 0.425],
    [7.95, 1.55], [11.25, 2.25], [10.9, 0.6], [7.775, 0.725], [7.3, 2.2], [7.125, 1.375], [6.95, 0.55], [6.475, 2.025],
  ],
  pension: [
    [8.4, 6.6], [9.05, 5.95], [7.575, 6.425], [8.225, 5.775], [9.225, 6.775], [7.4, 5.6], [8.875, 5.125], [9.875, 6.125],
    [6.75, 6.25], [8.05, 4.95], [10.05, 6.95], [9.7, 5.3], [7.225, 4.775], [6.575, 5.425], [8.7, 4.3], [6.1, 6.9],
  ],
  vault: [
    [12.6, 7.6], [11.95, 8.25], [13.25, 6.95], [11.775, 7.425], [12.425, 6.775], [12.775, 8.425], [13.425, 7.775], [11.6, 6.6],
    [13.6, 8.6], [11.125, 8.075], [13.075, 6.125], [12.125, 9.075], [14.075, 7.125], [10.95, 7.25], [12.25, 5.95], [12.95, 9.25],
  ],
  rail: [
    [8.4, 2.2], [7.575, 2.025], [8.225, 1.375], [9.225, 2.375], [7.4, 1.2], [8.875, 0.725], [6.75, 1.85], [8.05, 0.55],
    [6.575, 1.025], [6.1, 2.5], [5.925, 1.675], [5.275, 2.325], [5.1, 1.5], [4.45, 2.15], [3.625, 1.975], [2.8, 1.8],
  ],
  hydroponics: [
    [17.4, 2.4], [16.75, 3.05], [18.05, 1.75], [16.575, 2.225], [17.225, 1.575], [17.575, 3.225], [18.225, 2.575], [16.4, 1.4],
    [18.4, 3.4], [15.925, 2.875], [17.875, 0.925], [18.875, 1.925], [15.75, 2.05], [17.05, 0.75], [19.05, 2.75], [16.1, 3.7],
  ],
  reactor: [
    [11.6, 3.4], [10.95, 4.05], [10.775, 3.225], [11.425, 2.575], [11.775, 4.225], [12.425, 3.575], [10.6, 2.4], [12.6, 4.4],
    [10.125, 3.875], [11.125, 4.875], [13.075, 2.925], [9.95, 3.05], [11.25, 1.75], [11.95, 5.05], [13.25, 3.75], [10.3, 4.7],
  ],
  cooling: [
    [13.6, 1.8], [12.95, 2.45], [14.25, 1.15], [12.775, 1.625], [13.425, 0.975], [14.425, 1.975], [12.125, 2.275], [11.95, 1.45],
    [15.25, 2.15], [11.3, 2.1], [11.125, 1.275], [10.475, 1.925], [10.3, 1.1], [9.825, 2.575], [9.65, 1.75], [9, 2.4],
  ],
  store: [
    [2.2, 2.9], [2.9, 2.2], [1.5, 3.6], [2.9, 3.425], [1.675, 2.2], [2.275, 3.8], [2.2, 1.5], [2.9, 4.3],
    [0.625, 3.6], [1.15, 1.5], [3.775, 2.025], [3.075, 1.325], [1.675, 0.8], [2.55, 0.625], [3.075, 5.175], [3.95, 1.15],
  ],
  workshop: [
    [2.2, 3.4], [2.85, 2.75], [1.55, 4.05], [3.025, 3.575], [1.375, 3.225], [2.375, 4.225], [2.025, 2.575], [3.075, 4.425],
    [1.15, 2.5], [1.85, 4.775], [3.6, 3.025], [2.55, 1.975], [0.625, 3.2], [2.55, 4.95], [3.775, 3.725], [3.25, 2.15],
  ],
};

/** Out of the lift. The first is where the game walks one person out to. */
export const OUT: Partial<Record<BuiltId, Spots>> & Record<string, Spots | undefined> = {
  lobby: [
    [18, 1.15], [17.35, 1.8], [17.175, 0.975], [18.175, 1.975], [18.825, 1.325], [19, 2.15], [16.525, 1.625], [17.525, 2.625],
    [19.475, 0.675], [16.35, 0.8], [18.35, 2.8], [16.7, 2.45], [19.175, 2.975], [15.7, 1.45], [17.7, 3.45], [15.875, 2.275],
  ],
  mine: [
    [14.5, 1.15], [13.85, 1.8], [13.675, 0.975], [14.675, 1.975], [15.325, 1.325], [15.5, 2.15], [13.025, 1.625], [14.025, 2.625],
    [12.85, 0.8], [14.85, 2.8], [16.15, 1.5], [13.2, 2.45], [15.675, 2.975], [16.325, 2.325], [12.2, 1.45], [14.2, 3.45],
  ],
};

/** The first with nobody on it. If they are all taken, the nearest place there is; if there's none, the one with the most room. */
export function free(id: string, spots: Spots, others: Iterable<Point>, ground?: Ground): Point {
  const taken = [...others], gap = ([x, y]: readonly [number, number]) => Math.min(Infinity, ...taken.map((p) => Math.hypot(p.x - x, p.y - y)));
  const spot = spots.find((s) => gap(s) >= ROOM), at = (s: readonly [number, number]) => ({ x: s[0], y: s[1] });
  if (spot) return at(spot);
  return nearby(id, at(spots[0]), (p) => gap([p.x, p.y]) >= ROOM, ground) ?? at(spots.reduce((a, b) => (gap(b) > gap(a) ? b : a)));
}

/** The usual spot in a room, or the next. `ground`: what stands there, if that changes. */
export function inRoom(id: string, others: Iterable<Point>, ground?: Ground) { const { x, y } = roomOf(id)!.spawn; return free(id, SPOTS[id] ?? [[x, y]], others, ground); }
