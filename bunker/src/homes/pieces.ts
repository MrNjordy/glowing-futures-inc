// Every piece of furniture there is, in one list. A new one is one entry here, and its picture (art.ts): the wing, the room, the
// inventory and the server go by this list. No Phaser and no page in here: the server decides with these same sums where a piece may stand.
import type { Kind } from '../fishing/numbers';
import { CLEAR, HOME_SIZE, before } from './plan';

/** The way its front faces: 0 to the left of the screen (its back to the right-hand wall), 1 to the right, 2 and 3 with its back to us. */
export type Turn = 0 | 1 | 2 | 3;
export type Point = { x: number; y: number };
export type Box = readonly [x0: number, y0: number, x1: number, y1: number];
export type Piece = {
  name: string;
  /** Tiles along the back wall and out from it, as it stands with turn 0. In halves. */
  size: readonly [number, number];
  /** Flat on the floor: walked over, and other pieces stand on it. */
  flat?: true;
  /** How far the part one can't walk through stays inside `size`. Left out: a little. */
  slim?: number;
  /** Where somebody sits, or lies: the middle of it in its own tiles (turn 0). */
  sit?: readonly (readonly [number, number])[]; lie?: readonly (readonly [number, number])[];
  /** It can be switched on and off. */
  lamp?: true;
  /** One fish lives in it. `not`: and never these. */
  tank?: { not: readonly Kind[] };
  /** Where it stands in everybody's first room. */
  first?: readonly [x: number, y: number, turn: Turn];
};

export const PIECES = {
  bunk: { name: 'Company Bunk', size: [2, 1], lie: [[1, 0.5]], first: [0, 2.5, 1] },
  lamp: { name: 'Company Lamp', size: [0.5, 0.5], slim: 0.12, lamp: true, first: [0, 0, 0] },
  chair: { name: 'Canteen Chair', size: [0.5, 0.5], slim: 0.04, sit: [[0.25, 0.25]], first: [4.5, 1.5, 0] },
  rug: { name: 'Trefoil Rug', size: [2, 2], flat: true, first: [2, 2, 0] },
  shelf: { name: 'Standing Shelf', size: [1, 0.5], slim: 0.02, first: [3, 0, 0] },
  tank: { name: 'Small Glass Tank', size: [1, 0.5], slim: 0.04, tank: { not: ['koi'] }, first: [1.5, 0, 0] },
} as const satisfies Record<string, Piece>;
export type PieceId = keyof typeof PIECES;
export const IDS = Object.keys(PIECES) as PieceId[];
export const isPiece = (what: unknown): what is PieceId => typeof what === 'string' && Object.prototype.hasOwnProperty.call(PIECES, what);
export const piece = (what: PieceId): Piece => PIECES[what];

/** The most of everything, all in one place. */
export const MOST = {
  /** Fish somebody can have, the ones in tanks included. Past that they go back in the water. */
  fish: 100,
  /** Pieces standing in one room, and lamps lit in it. */
  placed: 40, lit: 6,
} as const;

/** One that stands in a room: its corner nearest the back of the room, in halves. */
export type Standing = { what: PieceId; x: number; y: number; turn: Turn };
export const sizeOf = (what: PieceId, turn: Turn): readonly [number, number] => { const [w, d] = piece(what).size; return turn % 2 ? [d, w] : [w, d]; };
/** The floor it takes. */
export const boxOf = ({ what, x, y, turn }: Standing): Box => { const [w, d] = sizeOf(what, turn); return [x, y, x + w, y + d]; };
/** The part of that nobody can walk through. Undefined: it lies flat. */
export function solidOf(s: Standing): Box | undefined {
  const { flat, slim = 0.06 } = piece(s.what), [x0, y0, x1, y1] = boxOf(s);
  return flat ? undefined : [x0 + slim, y0 + slim, x1 - slim, y1 - slim];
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
/** Everywhere one can walk to from the door, with these in the way. */
export function reach(solids: readonly Box[]) {
  const { w, h } = HOME_SIZE, cols = w / STEP, seen = new Set<number>(), next: [number, number][] = [[before.out.x, before.out.y].map((n) => Math.round(n / STEP)) as [number, number]];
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

/** Why it can't stand there. `wall`: not on the floor of this room. `piece`: something else does. `door`: that stays clear.
 * `somebody`: they stand there. `shut`: somebody couldn't get out any more, or nobody in. */
export type Trouble = 'wall' | 'piece' | 'door' | 'somebody' | 'shut';
const ENOUGH = 2; // tiles of floor to walk on from the door
export function trouble(s: Standing, others: readonly Standing[], people: readonly Point[] = []): Trouble | undefined {
  const { w, h } = HOME_SIZE, box = boxOf(s), solid = solidOf(s);
  if (![s.x, s.y].every((n) => Number.isInteger(n * 2)) || box[0] < 0 || box[1] < 0 || box[2] > w || box[3] > h) return 'wall';
  if (others.some((o) => !!piece(o.what).flat === !solid && over(box, boxOf(o)))) return 'piece';
  if (!solid) return undefined;
  if (over(box, CLEAR)) return 'door';
  if (people.some((p) => off(p, solid) < WIDE - 0.02)) return 'somebody';
  const way = reach([...others, s].flatMap((o) => { const b = solidOf(o); return b ? [b] : []; }));
  return way.floor < ENOUGH || !people.every(way.has) ? 'shut' : undefined;
}

/** Two that change places: each where the other stood, the way round it is or else the way the other was, in the middle of that spot or half a
 * tile off it. Undefined: they don't both fit. Nothing is moved here, so a page can ask before letting go. */
export function exchange<A extends Standing, B extends Standing>(a: A, b: B, others: readonly Standing[], people: readonly Point[] = []): [A, B] | undefined {
  if (!piece(a.what).flat !== !piece(b.what).flat) return undefined;
  const spots = <S extends Standing>(s: S, turn: Turn, [x0, y0, x1, y1]: Box): S[] => {
    const [w, d] = sizeOf(s.what, turn), near = (n: number) => [...new Set([Math.floor(n * 2) / 2, Math.ceil(n * 2) / 2])];
    return near((x0 + x1 - w) / 2).flatMap((x) => near((y0 + y1 - d) / 2).map((y) => ({ ...s, x, y, turn })));
  };
  const from = boxOf(a), to = boxOf(b);
  for (const [ta, tb] of a.turn === b.turn ? [[a.turn, b.turn]] : [[a.turn, b.turn], [b.turn, a.turn]])
    for (const p of spots(a, ta, to)) for (const q of spots(b, tb, from)) if (!trouble(p, [...others, q], people) && !trouble(q, [...others, p], people)) return [p, q];
  return undefined;
}
