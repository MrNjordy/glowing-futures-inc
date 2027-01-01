// The Residential Wing and the employees' own rooms, as plain data: only the shared bunker has them (net/boot.ts, world/core).
// No Phaser and no page in here, like roomData.ts, so the server reads the same file.
//
// The Lobby's east door leads straight into the wing. It goes on as long as it has to: a stretch of eight doors, a door to
// the next stretch, and so on. `wing-1`, `wing-2`: the stretches. `home-1`, `home-2`: the rooms, by the number on the door.
import { FLOORS, PLAN, ROOM_DATA, layout, type Plan, type RoomData } from '../roomData';

/** Doors in a stretch, how far apart, and where the first one's middle is, along the wing's back wall. */
export const DOORS = { each: 8, apart: 2, first: 3.2, half: 0.5, h: 118 } as const;
/** On to the next stretch: in the same wall, after the last of them. And the board that says who lives where. */
export const ON = { at: 19, half: 0.6 } as const, BOARD = { at: 1.35 } as const;
/** Every room's own door, in its left wall, and the floor inside it that always stays clear (tiles). */
export const DOOR = { at: 1.5, half: 0.5, h: 118 } as const, CLEAR = [0, 1, 1, 2] as const;

const WING = { name: 'SHELTER BLOCK C · RESIDENTIAL WING', w: 20, h: 3, wallH: 200, spawn: { x: 2.2, y: 1.7 } };
const HOME = { name: 'SHELTER BLOCK C · ROOM', wallH: 170, spawn: { x: 0.6, y: 1.5 } };
/** What somebody lives in: the room everybody starts with, or a larger one from the Company Store. The door and the corner at the back stay where they
 * are, so everything keeps its place. */
export type Residence = 'single' | 'standard';
export type Floor = { readonly w: number; readonly h: number };
export const FLOOR: Record<Residence, Floor> = { single: { w: 6, h: 5 }, standard: { w: 8, h: 6 } };
/** Along the two walls at the back, what hangs there starts this far from the corner: the pipes, the vent, the door and the hooks stay clear. The left
 * wall has another pipe at its other end. */
export const HANG = { from: [3, 3.5], end: [0, 0.5] } as const;

/** The Company Store (src/store): between the Lobby and the wing, with a way to each, so nobody has to turn round in it. Where its two
 * doorways are, along its own walls; where that is along theirs follows from where the rooms stand. */
export const STORE: RoomData = { id: 'store', name: 'SHELTER BLOCK C · COMPANY STORE', w: 9, h: 7, wallH: 210, spawn: { x: 2.2, y: 2.9 } };
const STORE_AT = { x: 20, y: 8.5 }, WING_AT = { x: 20, y: 4.5 };
export const STORE_DOORS = { lobby: { at: 2.35, half: 1 }, wing: { at: 7.2, half: 0.85 } } as const;
/** How far the store's corner is from the wing's (tiles). */
export const BETWEEN = STORE_AT.y - WING_AT.y - WING.h;
/** The same two, as the Lobby (its right side) and the wing (its front) have them. */
export const TO_STORE = { lobby: STORE_AT.y + STORE_DOORS.lobby.at, wing: STORE_AT.x + STORE_DOORS.wing.at - WING_AT.x } as const;

/** The Workshop (src/crafting/workshop.ts): off the Mine, where its rails used to stop at nothing. They come in by the door now. Where that is, along its left
 * wall and along the Mine's right side; a few steps of passage in between. */
export const WORKSHOP: RoomData = { id: 'workshop', name: 'SHELTER BLOCK C · WORKSHOP', w: 8, h: 6, wallH: 210, spawn: { x: 2.2, y: 3.4 } };
export const WORKSHOP_DOOR = { at: 4.3, half: 0.75 } as const, TO_WORKSHOP = { at: 9.95, half: 0.75 } as const;
const WORKSHOP_AT = { x: ROOM_DATA.mine.w + 0.5, y: TO_WORKSHOP.at - WORKSHOP_DOOR.at };

const ID = /^(wing|home)-([1-9]\d{0,5})$/;
/** `home-12`: { is: 'home', n: 12 }. Undefined: a room like any other. */
export function parse(id: string): { is: 'wing' | 'home'; n: number } | undefined {
  const m = ID.exec(id);
  return m ? { is: m[1] as 'wing' | 'home', n: +m[2] } : undefined;
}
export const wing = (n: number) => `wing-${n}`, home = (n: number) => `home-${n}`;
/** The stretch a room's door is in, and which door it is there (0 to 7). */
export const doorOf = (n: number) => ({ stretch: Math.ceil(n / DOORS.each), slot: (n - 1) % DOORS.each });
export const numbersIn = (stretch: number) => Array.from({ length: DOORS.each }, (_, i) => (stretch - 1) * DOORS.each + i + 1);
export const doorAt = (slot: number) => DOORS.first + slot * DOORS.apart;
/** In front of it, or beside the way to the next stretch or the last. */
export const before = { door: (n: number) => ({ x: doorAt(doorOf(n).slot), y: 0.75 }), next: { x: ON.at, y: 0.75 }, last: { x: 0.8, y: 1.5 }, out: HOME.spawn } as const;

/** The Lobby's door on that side, for the shared bunker. */
const EAST = { side: 'east' as const, at: 6, half: 0.85, to: wing(1), sign: 'RESIDENTIAL WING' };
/** The same bunker, but for what is behind the Lobby's east door, the store beside it, and the Workshop off the Mine. The East Corridor and the Break Room come later, further on. */
export const SHARED_PLAN: Plan = PLAN.flatMap((p) => {
  if (p.id === 'lobby') return [{ ...p, doors: [...p.doors!.map((d) => (d.side === 'east' ? EAST : d)), { side: 'east' as const, at: TO_STORE.lobby, half: STORE_DOORS.lobby.half, to: STORE.id, sign: 'COMPANY STORE' }] }];
  if (p.id === 'east') return [
    { id: wing(1), name: 'Residential Wing', floor: 0, room: wing(1), at: WING_AT, doors: [
      { side: 'west' as const, at: 1.5, half: 0.85, h: 128, to: 'lobby', sign: 'LOBBY', look: 'steel' as const },
      { side: 'south' as const, at: TO_STORE.wing, half: STORE_DOORS.wing.half, to: STORE.id },
    ] },
    { id: STORE.id, name: 'Company Store', floor: 0, room: STORE.id, at: STORE_AT, doors: [
      { side: 'west' as const, ...STORE_DOORS.lobby, h: 146, to: 'lobby', sign: 'LOBBY', look: 'shop' as const },
      { side: 'north' as const, ...STORE_DOORS.wing, h: 134, to: wing(1), sign: 'RESIDENTIAL WING', look: 'shop' as const },
    ] },
    { ...p, at: { x: 40, y: 4.5 } },
  ];
  if (p.id === 'mine') return [{ ...p, doors: [...p.doors!, { side: 'east' as const, ...TO_WORKSHOP, to: WORKSHOP.id }] },
    { id: WORKSHOP.id, name: 'Workshop', floor: p.floor, room: WORKSHOP.id, at: WORKSHOP_AT, doors: [{ side: 'west' as const, ...WORKSHOP_DOOR, h: 142, to: 'mine', sign: 'MINE SHAFT', look: 'timber' as const }] }];
  if (p.id === 'breakroom') return [{ ...p, at: { x: 42, y: -3.5 } }];
  return p.id === 'residential' ? [] : [p];
});

/** The bones of a stretch or a room: they are all alike, but for the size of somebody's room. */
export function bones(id: string, as: Residence = 'single'): RoomData | undefined {
  const at = parse(id);
  return at && (at.is === 'wing' ? { ...WING, id } : { ...HOME, ...FLOOR[as], id, name: `${HOME.name} ${at.n}` });
}

const planned = layout<RoomData>({ ...ROOM_DATA, [wing(1)]: bones(wing(1))!, [STORE.id]: STORE, [WORKSHOP.id]: WORKSHOP }, SHARED_PLAN);
export const { PLACES, linksOf } = planned;
/** Any room there can be in the shared bunker, by its id. Whether somebody lives there is the world's to know. */
export const roomOf = (id: string): RoomData | undefined => (Object.prototype.hasOwnProperty.call(planned.ROOMS, id) ? planned.ROOMS[id] : bones(id));
export { FLOORS };
