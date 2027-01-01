// Where people can sit, room by room, in the order the rooms put their seats out (`seats` in
// bunker/src/BunkerScene.ts): a seat's place in that list is its number, the same on every page. Here it's
// only where one stands to sit down on it. How somebody sits, and looks doing it, is the page's to draw.
// world/tests/seats-pages.test.mjs compares this with the real rooms: move a bench, and it prints the list.
import type { BuiltId } from '../../bunker/src/roomData';

type Point = { x: number; y: number };

export const SEATS: Partial<Record<BuiltId, readonly (readonly [x: number, y: number])[]>> & Record<string, readonly (readonly [number, number])[] | undefined> = {
  lobby: [[10, 10.8], [10, 10.8], [10, 10.8], [1.5, 1.45], [1.5, 1.45], [3.75, 3.75], [3.75, 3.75]],
  mine: [[1.6, 5.9], [1.6, 5.9]],
  west: [[4.55, 1.05], [4.55, 1.05]],
  pension: [[8.6, 1.05], [8.6, 1.05], [7.5, 8.15], [7.4, 7.4]],
  vault: [[8, 9.6], [8, 9.6]],
  rail: [[2.45, 1], [2.45, 1]],
  hydroponics: [[4.5, 7], [4.5, 7]],
  reactor: [[1.5, 9.9], [1.5, 9.9], [3.55, 8.9], [8.15, 4.6]],
  store: [[7.8, 4.02], [6.16, 3.1]], // (the armchair is there on some days only)
};

const REACH = 0.8 + 0.05; // tiles: as the game has it, and a rounding

/** Whether there is such a seat in this room, and he stands by it. */
export function bySeat(id: string, seat: number, p: Point) {
  const at = SEATS[id]?.[seat];
  return !!at && Math.hypot(p.x - at[0], p.y - at[1]) <= REACH;
}
