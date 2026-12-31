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
const HOME = { name: 'SHELTER BLOCK C · ROOM', w: 6, h: 5, wallH: 170, spawn: { x: 0.6, y: 1.5 } };
export const HOME_SIZE = { w: HOME.w, h: HOME.h } as const;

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
/** The same bunker, but for what is behind the Lobby's east door. The East Corridor and the Break Room come later, further on. */
export const SHARED_PLAN: Plan = PLAN.flatMap((p) => {
  if (p.id === 'lobby') return [{ ...p, doors: p.doors!.map((d) => (d.side === 'east' ? EAST : d)) }];
  if (p.id === 'east') return [
    { id: wing(1), name: 'Residential Wing', floor: 0, room: wing(1), at: { x: 20, y: 4.5 }, doors: [{ side: 'west' as const, at: 1.5, half: 0.85, h: 128, to: 'lobby', sign: 'LOBBY', look: 'steel' as const }] },
    { ...p, at: { x: 40, y: 4.5 } },
  ];
  if (p.id === 'breakroom') return [{ ...p, at: { x: 42, y: -3.5 } }];
  return p.id === 'residential' ? [] : [p];
});

/** The bones of a stretch or a room: they are all alike. */
export function bones(id: string): RoomData | undefined {
  const at = parse(id);
  return at && (at.is === 'wing' ? { ...WING, id } : { ...HOME, id, name: `${HOME.name} ${at.n}` });
}

const planned = layout<RoomData>({ ...ROOM_DATA, [wing(1)]: bones(wing(1))! }, SHARED_PLAN);
export const { PLACES, linksOf } = planned;
/** Any room there can be in the shared bunker, by its id. Whether somebody lives there is the world's to know. */
export const roomOf = (id: string): RoomData | undefined => (Object.prototype.hasOwnProperty.call(planned.ROOMS, id) ? planned.ROOMS[id] : bones(id));
export { FLOORS };
