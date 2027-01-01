// What stands in each room, so that nobody can be in the middle of it: the same boxes the game walks
// round (`solids` in bunker/src/BunkerScene.ts), copied from the real rooms of the shared build. The
// door to the surface isn't here: it moves. world/tests/spots-pages.test.mjs compares them with the
// rooms: move the furniture, and it prints the list as it should be.
// Somebody's own room isn't here either: what stands in it changes (homes.ts), and is handed in as `solids`.
import { pastDoor, type BuiltId } from '../../bunker/src/roomData';
import { linksOf, roomOf, type Floor } from '../../bunker/src/homes/plan';

type Point = { x: number; y: number };
export type Box = readonly [x0: number, y0: number, x1: number, y1: number];
type Corners = readonly (readonly [number, number])[];
/** What stands in a room where that changes, and how large that room is. */
export type Ground = { readonly solids: readonly Box[]; readonly size?: Floor };

export const FURNITURE: Partial<Record<BuiltId, readonly Box[]>> & Record<string, readonly Box[] | undefined> = {
  lobby: [
    [3.9, 0, 4.95, 0.75], [5.3, 0.12, 5.72, 0.54], [13, 5, 17.7, 5.3], [15, 0.06, 16.5, 0.48], [0.04, 7.95, 0.46, 9],
    [8.6, 11.36, 11.4, 11.8], [7.95, 11.36, 8.41, 11.82], [11.59, 11.36, 12.05, 11.82], [3.3, 7.1, 3.98, 9.7],
    [3.3, 7.65, 4.32, 9.15], [1.9, 7.5, 3.3, 9.3], [3.45, 9.85, 4.15, 10.55], [0.8, 0.15, 3.2, 1],
    [0.3, 0.3, 0.66, 0.66], [3.35, 1.8, 4.15, 3.3], [1.65, 2.15, 2.57, 2.8], [0.05, 1.95, 0.55, 2.85],
    [18.05, 8.6, 19.55, 9.38], [19, 9.38, 19.45, 9.75], [17.3, 9, 17.85, 9.42], [16.72, 0, 17.05, 0.32],
    [18.95, 0, 19.28, 0.32],
  ],
  mine: [
    [5.857, 0, 8.943, 2.5], [6.65, 2.3, 8.15, 4.3], [8.9, 2.8, 9.1, 3], [16.15, 0.05, 17.45, 1.05],
    [0.05, 10.75, 0.85, 11.35], [1.7, 11.35, 3, 12.1], [16.55, 6.6, 17.55, 7.6], [0.05, 0.05, 1.05, 1.15],
    [13.22, 0, 13.55, 0.32], [15.45, 0, 15.78, 0.32], [5.9, 6.65, 8.7, 7.7], [2.9, 3.4, 5.7, 4.8],
    [0.15, 5.15, 1, 6.7], [11.6, 0.15, 12.1, 0.65], [16.3, 4.1, 17.35, 5.1], [5, 11.15, 7.2, 11.9],
    [9.5, 0.1, 11.35, 0.88], [11.85, 3.85, 13.15, 4.7], [8.45, 11.1, 9.7, 11.9], [3.2, 10.98, 4.6, 11.76],
    [4.3, 11.7, 7.2, 13], [3.4, 7, 4, 7.5], [0.1, 7.1, 0.6, 8.5],
  ],
  west: [
    [3.65, 0.05, 5.45, 0.47], [8.35, 0.08, 8.95, 0.58],
  ],
  pension: [
    [0.12, 7.15, 0.97, 8.95], [4.1, 2.15, 7, 3], [8, 0.12, 10, 0.62], [6.35, 7.75, 7.2, 8.65], [7.87, 7, 8.77, 7.85],
    [8.02, 8.25, 8.62, 8.85], [9.95, 7.85, 10.55, 8.45], [0.08, 0.65, 0.58, 3.15],
  ],
  vault: [
    [5.075, 8.325, 5.975, 9.225], [4.05, 5.85, 4.95, 6.75], [5.075, 3.375, 5.975, 4.275], [7.55, 2.35, 8.45, 3.25],
    [10.025, 3.375, 10.925, 4.275], [15.4, 4.35, 16, 4.9], [15.4, 7.1, 16, 7.65], [10.1, 0.45, 12.7, 1.35],
    [0.45, 8.2, 1.35, 10.4], [0.4, 4.6, 1.2, 5.5], [7, 10.3, 8, 10.74], [8, 10.3, 9, 10.74],
  ],
  rail: [
    [4.1, 0.26, 5.65, 1.02], [1.72, 0.06, 3.07, 0.48], [6.2, 0.1, 7.05, 0.68],
  ],
  hydroponics: [
    [0.35, 0.35, 2.65, 2.25], [16.95, 4.25, 19.55, 5.15], [4.1, 2.75, 8.3, 3.6], [9.3, 2.75, 13.5, 3.6],
    [4.1, 4.95, 8.3, 5.8], [9.3, 4.95, 13.5, 5.8], [9.3, 7.15, 13.5, 8], [5.2, 6.7, 5.8, 7.3],
    [1.66, 6.02, 2.02, 6.38], [1.66, 6.42, 2.02, 6.78], [1.66, 6.82, 2.02, 7.18], [1.66, 7.22, 2.02, 7.58],
    [1.66, 7.62, 2.02, 7.98], [3.3, 6, 3.8, 7], [3.3, 7, 3.8, 8], [8.2, 0.15, 10.2, 0.9], [12.3, 0.2, 14.3, 0.95],
    [18.6, 7.9, 19.6, 8.8], [7, 7.3, 9, 8.05],
  ],
  reactor: [
    [6.159, 5.51, 8.441, 6.063], [5.444, 6.063, 9.156, 6.617], [5.069, 6.617, 9.531, 7.17],
    [4.872, 7.17, 9.728, 7.723], [4.81, 7.723, 9.79, 8.277], [4.872, 8.277, 9.728, 8.83], [5.069, 8.83, 9.531, 9.383],
    [5.444, 9.383, 9.156, 9.937], [6.159, 9.937, 8.441, 10.49], [11.573, 9.75, 12.627, 10.006],
    [11.243, 10.006, 12.957, 10.261], [11.07, 10.261, 13.13, 10.517], [10.979, 10.517, 13.221, 10.772],
    [10.95, 10.772, 13.25, 11.028], [10.979, 11.028, 13.221, 11.283], [11.07, 11.283, 13.13, 11.539],
    [11.243, 11.539, 12.957, 11.794], [11.573, 11.794, 12.627, 12.05], [12.2, 1.5, 14.9, 2.45],
    [0.15, 0.15, 1.9, 1.2], [1.9, 0.2, 5.8, 1.5], [7, 0.15, 9.3, 1.1], [0.05, 1.75, 0.35, 3.05],
    [0.15, 6.95, 1.15, 8.05], [0.15, 8.9, 0.77, 11.1], [13.1, 5.9, 14.8, 6.7], [4.2, 11.3, 4.8, 11.9],
    [0.15, 12.1, 1.65, 13.85], [6, 12.95, 9.1, 13.75], [13.6, 12.6, 14.8, 13.8], [13.9, 8.2, 14.85, 9.15],
    [4.3, 10.05, 5.1, 10.85], [4.24, 8.62, 4.8, 9.18], [4.94, 9.58, 5.26, 9.9], [7.92, 4.94, 8.48, 5.5], [8.88, 5.64, 9.2, 5.96],
  ],
  cooling: [
    [3.95, 0.04, 16, 0.54], [2.62, 0, 3.95, 0.31], [0.06, 2.24, 0.7, 2.9],
  ],
  store: [
    [3.848, 2.44, 5.352, 2.893], [3.422, 2.893, 5.778, 3.347], [3.259, 3.347, 5.941, 3.8], [3.259, 3.8, 5.941, 4.253],
    [3.422, 4.253, 5.778, 4.707], [3.848, 4.707, 5.352, 5.16], [7.3, 2.7, 8.3, 3.7], [7.35, 4.9, 8.15, 5.7],
    [0, 4.3, 2.4, 6.7], [3.6, 6, 5.35, 6.75], [8.25, 0.2, 8.85, 0.8], [0.28, 0.2, 0.83, 0.75],
  ],
  workshop: [
    [1.1, 0.04, 3.1, 0.8], [4.3, 0.04, 7.3, 0.59], [4.6, 3.5, 5.3, 4.1], [7.15, 4.9, 7.75, 5.5],
    [7.45, 0.1, 7.87, 0.5], [0.08, 5.12, 0.58, 5.87],
  ],
  'wing-1': [[3.8, 0.07, 4.6, 0.41]],
};

const WIDE = 0.28;    // tiles from the middle of somebody to their edge, as the game has it
const ROUNDED = 0.02; // and as much less here: nobody is put right over a rounding

/** Whether somebody here would be standing in the furniture. */
export const blocked = (id: string, { x, y }: Point, wide = WIDE - ROUNDED, solids = FURNITURE[id]) => (solids ?? []).some(([x0, y0, x1, y1]) =>
  Math.hypot(x - Math.max(x0, Math.min(x1, x)), y - Math.max(y0, Math.min(y1, y))) < wide);

export function inside(outline: Corners, { x, y }: Point) {
  let odd = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [ax, ay] = outline[i], [bx, by] = outline[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd;
  }
  return odd;
}

/** Room to stand, with a little to spare: off the walls and the furniture, and out of every doorway. */
function roomy(id: string, p: Point, ground?: Ground) {
  const { outline, ...room } = roomOf(id)!, { w, h } = ground?.size ?? room, wide = WIDE + ROUNDED;
  if (p.x < wide || p.y < wide || p.x > w - wide || p.y > h - wide || blocked(id, p, wide, ground?.solids)) return false;
  if (outline && ![[wide, 0], [-wide, 0], [0, wide], [0, -wide]].every(([dx, dy]) => inside(outline, { x: p.x + dx, y: p.y + dy }))) return false;
  return !linksOf(id).some((l) => { const { out, along } = pastDoor(roomOf(id)!, l.door, p); return Math.abs(along) <= l.door.half && out > -1; });
}

const STEP = 0.25; // tiles
/** The nearest place, on foot from `from`, that `good` likes. */
export function nearby(id: string, from: Point, good: (p: Point) => boolean, ground?: Ground): Point | undefined {
  const seen = new Set(['0,0']), next: [number, number][] = [[0, 0]];
  for (const [i, j] of next) {
    const p = { x: from.x + i * STEP, y: from.y + j * STEP };
    if ((i || j) && good(p)) return p;
    for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]] as [number, number][]) {
      const key = `${a},${b}`;
      if (seen.has(key)) continue;
      seen.add(key);
      if (roomy(id, { x: from.x + a * STEP, y: from.y + b * STEP }, ground)) next.push([a, b]);
    }
  }
  return undefined;
}
