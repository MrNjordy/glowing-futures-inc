// Every piece of furniture there is, in one list. A new one is one entry here, and its picture (art.ts): the wing, the room, the
// inventory and the server go by this list. No Phaser and no page in here: the server decides with these same sums where a piece may stand.
import type { Kind } from '../fishing/numbers';
import { CLEAR, FLOOR, HANG, before, type Floor } from './plan';

/** The way its front faces: 0 to the left of the screen (its back to the right-hand wall), 1 to the right, 2 and 3 with its back to us. What hangs on a
 * wall: 0 on the right-hand one, 1 on the left-hand one. */
export type Turn = 0 | 1 | 2 | 3;
export type Point = { x: number; y: number };
export type Box = readonly [x0: number, y0: number, x1: number, y1: number];
export type Piece = {
  name: string;
  /** Tiles along the back wall and out from it, as it stands with turn 0. In halves. */
  size: readonly [number, number];
  /** What it does, for whoever looks at it in the Company Store or at the workbench. */
  line?: string;
  /** It hangs on one of the two walls at the back, all at one height, and takes no floor. */
  wall?: true;
  /** Flat on the floor: walked over, and other pieces stand on it. */
  flat?: true;
  /** How far the part one can't walk through stays inside `size`. Left out: a little. */
  slim?: number;
  /** Where somebody sits, or lies: the middle of it in its own tiles (turn 0). */
  sit?: readonly (readonly [number, number])[]; lie?: readonly (readonly [number, number])[];
  /** It can be switched on and off. */
  lamp?: true;
  /** Anybody who is there can open and shut it. `glows`: and then it is lit, which counts as a lamp. */
  opens?: true; glows?: true;
  /** So many fish live in it, one if it doesn't say. `not`: and never these. */
  tank?: { not: readonly Kind[]; holds?: number };
  /** What it can show, whichever its owner likes. The first unless they say so. */
  looks?: readonly string[];
  /** Anybody who is there can take a bottle. Whoever sits on it leans back, slowly. */
  bottles?: true; leans?: true;
  /** Where it stands in everybody's first room. */
  first?: readonly [x: number, y: number, turn: Turn];
};

/** The company's posters, by the names the website has them under (bunker/public/posters/manifest.json). A frame can hold any of these: a new one is added
 * here too, and one that somebody hangs in their room is never taken out. */
export const POSTERS = [
  'propaganda-duck-cover', 'propaganda-neighbour', 'propaganda-2-neighbour', 'propaganda-patriotic', 'propaganda-thanksgiving',
  'glowcola-garden-v3', 'glowcola-rex-v1', 'glowcola-dolly-v1', 'poster-pot', 'poster-jackpot', 'poster-retirement', 'poster-mine-stake-hoard',
] as const;

export const PIECES = {
  bunk: { name: 'Company Bunk', size: [2, 1], lie: [[1, 0.5]], first: [0, 2.5, 1] },
  lamp: { name: 'Company Lamp', size: [0.5, 0.5], slim: 0.12, lamp: true, first: [0, 0, 0] },
  chair: { name: 'Canteen Chair', size: [0.5, 0.5], slim: 0.04, sit: [[0.25, 0.25]], first: [4.5, 1.5, 0] },
  rug: { name: 'Trefoil Rug', size: [2, 2], flat: true, first: [2, 2, 0] },
  shelf: { name: 'Standing Shelf', size: [1, 0.5], slim: 0.02, first: [3, 0, 0] },
  tank: { name: 'Small Glass Tank', size: [1, 0.5], slim: 0.04, tank: { not: ['koi'] }, first: [1.5, 0, 0] },
  // From the Company Store (src/store/prices.ts has what they cost, and when they are there).
  frame: { name: 'Poster Frame', size: [1, 0], wall: true, looks: POSTERS, line: 'Holds any company poster. You choose which.' },
  stool: { name: 'Glow-Cola Stool', size: [0.5, 0.5], slim: 0.06, sit: [[0.25, 0.25]], line: 'Seats one. Slightly fizzy.' },
  nephew: { name: 'Kevin’s Nephew', size: [0.5, 0.5], slim: 0.06, line: 'A fern. No further information.' },
  geiger: { name: 'Wall Geiger Counter', size: [1, 0], wall: true, line: 'Ticks faster near glowing fish. This is normal.' },
  window: { name: 'Painted Window', size: [2, 0], wall: true, looks: ['meadow', 'real'], line: 'A sunny meadow, or the real view.' },
  cooler: { name: 'Glow-Cola Cooler', size: [1, 0.5], slim: 0.04, bottles: true, line: 'Your guests can help themselves to a bottle.' },
  armchair: { name: 'Executive Armchair', size: [1, 1], slim: 0.12, sit: [[0.5, 0.5]], leans: true, line: 'Leans back slowly. So does whoever is in it.' },
  // Made at the workbench in the Workshop (src/crafting/numbers.ts has what they take).
  crate: { name: 'Crate Table', size: [1.5, 1], slim: 0.1, opens: true, line: 'A table with a lid. The straw is included.' },
  mushroom: { name: 'Mushroom Lamp', size: [0.5, 0.5], slim: 0.06, lamp: true, line: 'Turns to look at whoever walks past.' },
  locker: { name: 'Hazmat Locker', size: [0.5, 0.5], slim: 0.02, opens: true, line: 'One suit, one cardigan. Nobody’s size.' },
  sofa: { name: 'Mine Cart Sofa', size: [2, 1], slim: 0.1, sit: [[0.62, 0.5], [1.38, 0.5]], line: 'Seats two. Rolls three centimetres.' },
  cabinet: { name: 'Drinks Cabinet', size: [1, 0.5], slim: 0.03, opens: true, glows: true, line: 'Lights up when open. The bottles do that.' },
  aquarium: { name: 'Corner Aquarium', size: [1, 1], slim: 0.06, tank: { not: [], holds: 5 }, line: 'Room for five fish. Executives allowed.' },
} as const satisfies Record<string, Piece>;
export type PieceId = keyof typeof PIECES;
export const IDS = Object.keys(PIECES) as PieceId[];
export const isPiece = (what: unknown): what is PieceId => typeof what === 'string' && Object.prototype.hasOwnProperty.call(PIECES, what);
export const piece = (what: PieceId): Piece => PIECES[what];
/** How many fish there is room for in it. */
export const roomFor = (what: PieceId) => { const { tank } = piece(what); return tank ? tank.holds ?? 1 : 0; };
/** Whether it is lit, as it stands there. */
export const isLit = ({ what, off, open }: { what: PieceId; off?: boolean; open?: boolean }) => { const p = piece(what); return p.lamp ? !off : !!p.glows && !!open; };

/** The most of everything, all in one place. */
export const MOST = {
  /** Fish somebody can have, the ones in tanks included. Past that they go back in the water. */
  fish: 100,
  /** Pieces standing in one room, and lamps lit in it. */
  placed: 40, lit: 6,
  /** Things somebody can own, whatever they are. Nobody comes near it by fishing for a year. */
  things: 2000,
} as const;

/** One that stands in a room: its corner nearest the back of the room, in halves. */
export type Standing = { what: PieceId; x: number; y: number; turn: Turn };
export const sizeOf = (what: PieceId, turn: Turn): readonly [number, number] => { const [w, d] = piece(what).size; return turn % 2 ? [d, w] : [w, d]; };
/** The floor it takes. */
export const boxOf = ({ what, x, y, turn }: Standing): Box => { const [w, d] = sizeOf(what, turn); return [x, y, x + w, y + d]; };
/** Flat on the floor, standing on it, or on a wall: only what is on the same can be in each other's way. */
export const layer = (what: PieceId) => { const p = piece(what); return p.wall ? 'wall' : p.flat ? 'flat' : 'stands'; };
/** The part of that nobody can walk through. Undefined: it lies flat, or hangs on a wall. */
export function solidOf(s: Standing): Box | undefined {
  const { slim = 0.06 } = piece(s.what), [x0, y0, x1, y1] = boxOf(s);
  return layer(s.what) === 'stands' ? [x0 + slim, y0 + slim, x1 - slim, y1 - slim] : undefined;
}
/** A point in a piece's own tiles, in the room's. */
export function inRoom({ what, x, y, turn }: Standing, [px, py]: readonly [number, number]): Point {
  const [w, d] = piece(what).size;
  const [a, b] = turn === 0 ? [px, py] : turn === 1 ? [py, w - px] : turn === 2 ? [w - px, d - py] : [d - py, px];
  return { x: x + a, y: y + b };
}
/** The way its front faces, in tiles. */
export const FRONT: readonly Point[] = [{ x: 0, y: 1 }, { x: 1, y: 0 }, { x: 0, y: -1 }, { x: -1, y: 0 }];
/** Its places to sit or lie, in the order they are numbered. */
export const placesOn = (what: PieceId) => { const p = piece(what); return [...(p.sit ?? []).map((at) => ({ at, lie: false })), ...(p.lie ?? []).map((at) => ({ at, lie: true }))]; };
/** A seat's number in a room of one's own: the piece's own number, and which of its places. The same on every page, whatever else stands there. */
export const seatOf = (id: number, place: number) => id * 8 + place;
export const placeOf = (seat: number) => ({ id: Math.floor(seat / 8), place: seat % 8 });

const off = (p: Point, [x0, y0, x1, y1]: Box) => Math.hypot(p.x - Math.max(x0, Math.min(x1, p.x)), p.y - Math.max(y0, Math.min(y1, p.y)));
/** Near enough to sit down on it, or lie down (tiles from its side). */
export const SITS = 0.75;
export const beside = (s: Standing, p: Point, reach = SITS) => off(p, solidOf(s) ?? boxOf(s)) <= reach;

const over = (a: Box, b: Box) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
const WIDE = 0.28, STEP = 0.25; // tiles: from the middle of somebody to their edge, and between two steps looked at
/** Everywhere one can walk to from the door of a room that size, with these in the way. */
export function reach(solids: readonly Box[], { w, h }: Floor = FLOOR.single) {
  const cols = w / STEP, seen = new Set<number>(), next: [number, number][] = [[before.out.x, before.out.y].map((n) => Math.round(n / STEP)) as [number, number]];
  const open = (i: number, j: number) => {
    const p = { x: i * STEP, y: j * STEP };
    return p.x >= WIDE && p.y >= WIDE && p.x <= w - WIDE && p.y <= h - WIDE && solids.every((b) => off(p, b) >= WIDE - 0.001);
  };
  for (const [i, j] of next) for (const [a, b] of [[i, j], [i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
    const key = b * (cols + 1) + a;
    if (!seen.has(key) && open(a, b)) { seen.add(key); next.push([a, b]); }
  }
  return {
    /** Tiles of floor, roughly. */
    floor: seen.size * STEP * STEP,
    has: (p: Point) => [...seen].some((k) => Math.hypot((k % (cols + 1)) * STEP - p.x, Math.floor(k / (cols + 1)) * STEP - p.y) <= 0.36),
  };
}

/** Why it can't be there. `wall`: not on the floor of this room, or not on one of its two walls. `pipes`: they, or the door, are there on that wall.
 * `piece`: something else is. `door`: that stays clear. `somebody`: they stand there. `shut`: somebody couldn't get out any more, or nobody in. */
export type Trouble = 'wall' | 'pipes' | 'piece' | 'door' | 'somebody' | 'shut';
const ENOUGH = 2; // tiles of floor to walk on from the door
/** `floor`: how large the room is. */
export function trouble(s: Standing, others: readonly Standing[], people: readonly Point[] = [], floor: Floor = FLOOR.single): Trouble | undefined {
  const { w, h } = floor, box = boxOf(s), solid = solidOf(s), on = layer(s.what);
  if (![s.x, s.y].every((n) => Number.isInteger(n * 2)) || box[0] < 0 || box[1] < 0 || box[2] > w || box[3] > h) return 'wall';
  if (on === 'wall') {
    const { turn } = s; if ((turn !== 0 && turn !== 1) || (turn ? s.x : s.y) !== 0) return 'wall';
    const [from, to] = turn ? [box[1], box[3]] : [box[0], box[2]];
    if (from < HANG.from[turn] || to > (turn ? h : w) - HANG.end[turn]) return 'pipes';
    return others.some((o) => { if (layer(o.what) !== 'wall' || o.turn !== turn) return false; const b = boxOf(o), [a, z] = turn ? [b[1], b[3]] : [b[0], b[2]]; return from < z && a < to; }) ? 'piece' : undefined;
  }
  if (others.some((o) => layer(o.what) === on && over(box, boxOf(o)))) return 'piece';
  if (!solid) return undefined;
  if (over(box, CLEAR)) return 'door';
  if (people.some((p) => off(p, solid) < WIDE - 0.02)) return 'somebody';
  const way = reach([...others, s].flatMap((o) => { const b = solidOf(o); return b ? [b] : []; }), floor);
  return way.floor < ENOUGH || !people.every(way.has) ? 'shut' : undefined;
}

/** Two that change places: each where the other stood, the way round it is or else the way the other was, in the middle of that spot or half a
 * tile off it. Undefined: they don't both fit. Nothing is moved here, so a page can ask before letting go. */
export function exchange<A extends Standing, B extends Standing>(a: A, b: B, others: readonly Standing[], people: readonly Point[] = [], floor: Floor = FLOOR.single): [A, B] | undefined {
  if (layer(a.what) !== layer(b.what)) return undefined;
  const spots = <S extends Standing>(s: S, turn: Turn, [x0, y0, x1, y1]: Box): S[] => {
    const [w, d] = sizeOf(s.what, turn), near = (n: number) => [...new Set([Math.floor(n * 2) / 2, Math.ceil(n * 2) / 2])];
    return near((x0 + x1 - w) / 2).flatMap((x) => near((y0 + y1 - d) / 2).map((y) => ({ ...s, x, y, turn })));
  };
  const from = boxOf(a), to = boxOf(b);
  for (const [ta, tb] of a.turn === b.turn ? [[a.turn, b.turn]] : [[a.turn, b.turn], [b.turn, a.turn]])
    for (const p of spots(a, ta, to)) for (const q of spots(b, tb, from)) if (!trouble(p, [...others, q], people, floor) && !trouble(q, [...others, p], people, floor)) return [p, q];
  return undefined;
}
