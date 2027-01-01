// The rooms as plain data: how big each one is, its floor's outline, where you start, where
// the elevator stands, the floors, the plan and its doorways, and the sums that go with
// them. No Phaser, no page, no art and nothing else imported: a server can load this file
// as it is. What a room looks like and who builds it is in src/rooms.ts, which puts the two
// together; the game goes on importing from there.
//
// THE LAYOUT is in one place, at the bottom: FLOORS (what the elevator's panel and dial
// show) and PLAN (every room and corridor, built or not: its floor, where it stands on
// that floor's plan, and its doorways). Rooms on a floor are one continuous place: they
// stand side by side on the plan, and a doorway in one lines up with a doorway in the
// next. The elevator, the doors, their signs and the wall map all read from it: moving or
// reconnecting a room is editing that list.

/** steel: two plates that slide into the wall. office: a panelled door with frosted glass.
 * vault: the thick square bank door. In the Works: timber: two plank gates on runners;
 * glass: a greenhouse door, misted; lead: two thick slabs, lead-lined; hatch: a round-cornered
 * steel door with a wheel, frosted. The office, vault, glass and hatch ones swing back
 * against the wall, the others slide into it. */
export type DoorLook = 'steel' | 'office' | 'vault' | 'timber' | 'glass' | 'lead' | 'hatch' | 'shop';

export type RoomId = string;
/** A room's four sides: north is its back-right wall (gy = 0), west its back-left wall
 * (gx = 0); south (gy = h) and east (gx = w) are its open front sides. */
export type Side = 'north' | 'west' | 'south' | 'east';
/** A doorway: centred `at` tiles along its side, `half` tiles each way, its opening `h` px
 * high, the place it leads to (`to`), what its sign says if not that place's name, and how
 * its door looks. Where two rooms meet, the door belongs to the one whose wall it's in (its
 * north or west side): that's the one whose `look` counts. */
export type DoorSpot = { side: Side; at: number; half: number; h?: number; to: string; sign?: string; look?: DoorLook };

/** A floor on the elevator's panel: where the car arrives on it, or what the panel says instead. */
export type Level = { n: number; name: string } & ({ arrive: RoomId; closed?: never } | { closed: string; arrive?: never });

/** A room's bones: everything about it that isn't how it looks. */
export type RoomData = {
  id: RoomId;
  name: string;                  // the HUD's second line
  w: number;                     // tiles along the back-right wall (gx)
  h: number;                     // tiles along the back-left wall (gy)
  wallH: number;                 // wall height above the floor, in world px
  spawn: { x: number; y: number };
  /** Where the elevator stands: along the back-right wall (gy = 0), its middle at `at`. */
  elevator?: { at: number };
  /** The floor's outline in tiles, if it isn't the plain w×h rectangle (he stays inside it). */
  outline?: [number, number][];
};

/** The mine's floor: cut into the rock, uneven all round (clockwise on screen, from the back corner). */
export const MINE_OUTLINE: [number, number][] = [
  [0, 0], [16.8, 0], [17.3, 0.6], [17.9, 1.5], [17.6, 2.9], [18, 4.2], [17.5, 5.6], [17.9, 7.0], [17.2, 8.3], [18, 9.2],
  [18, 11.2], [17.1, 11.9], [15.6, 12.6], [13.8, 12.1], [12.4, 13], [9.4, 13], [8.2, 12.5], [6.4, 12.7], [4.6, 12.9],
  [3.0, 12.2], [1.6, 12.4], [0.6, 11.7], [0, 11.3],
];

export const ROOM_DATA = {
  lobby: {
    id: 'lobby', name: 'SHELTER BLOCK C · MAIN LOBBY', w: 20, h: 12, wallH: 300,
    spawn: { x: 10, y: 9.1 }, elevator: { at: 18.0 },
  },
  mine: {
    id: 'mine', name: 'SHELTER BLOCK C · MINE SHAFT No. 1', w: 18, h: 13, wallH: 280,
    spawn: { x: 14.5, y: 1.6 }, elevator: { at: 14.5 }, outline: MINE_OUTLINE,
  },
  west: {
    id: 'west', name: 'SHELTER BLOCK C · WEST CORRIDOR', w: 12, h: 3, wallH: 200,
    spawn: { x: 9.6, y: 1.9 },
  },
  pension: {
    id: 'pension', name: 'SHELTER BLOCK C · PENSION OFFICE', w: 11, h: 9, wallH: 280,
    spawn: { x: 8.4, y: 6.6 },
  },
  vault: {
    id: 'vault', name: 'SHELTER BLOCK C · THE VAULT', w: 16, h: 12, wallH: 390,
    spawn: { x: 12.6, y: 7.6 },
  },
  rail: {
    id: 'rail', name: 'SHELTER BLOCK C · RAIL TUNNEL', w: 10, h: 3, wallH: 210,
    spawn: { x: 8.4, y: 2.2 },
  },
  hydroponics: {
    id: 'hydroponics', name: 'SHELTER BLOCK C · HYDROPONICS', w: 20, h: 9, wallH: 310,
    spawn: { x: 17.4, y: 2.4 },
  },
  reactor: {
    id: 'reactor', name: 'SHELTER BLOCK C · REACTOR ROOM', w: 15, h: 14, wallH: 440,
    spawn: { x: 11.6, y: 3.4 },
  },
  cooling: {
    id: 'cooling', name: 'SHELTER BLOCK C · COOLING TUNNEL', w: 16, h: 3, wallH: 220,
    spawn: { x: 13.6, y: 1.8 },
  },
  dormitory: {
    id: 'dormitory', name: 'SHELTER BLOCK C · DORMITORY', w: 10, h: 10, wallH: 153,
    spawn: { x: 5.5, y: 7.5 },
  },
} satisfies Record<string, RoomData>;
export type BuiltId = keyof typeof ROOM_DATA;

// ---------- THE LAYOUT ----------

/** The elevator's panel and dial, top to bottom: it only goes between floors. */
export const FLOORS: Level[] = [
  { n: 0, name: 'MAIN FLOOR', arrive: 'lobby' },
  { n: 1, name: 'THE WORKS', arrive: 'mine' },
  { n: 2, name: 'LOWER LEVELS', closed: 'SEALED. DO NOT ASK.' },
];

/** A place on a floor, built (`room`) or not yet. `at`: where its back corner stands on the
 * floor's plan, in tiles (gx east, gy south). Its doorways: any side, as many as it needs. */
export type Place<R extends RoomData = RoomData> = {
  id: string; name: string; floor: number; room?: R;
  at?: { x: number; y: number };
  /** How big it will be, in tiles, if it isn't built yet (for the map). */
  size?: { w: number; h: number };
  doors?: DoorSpot[];
};

/** Every place, floor by floor, west to east. A doorway to a place that isn't built shows
 * it's closed. Rooms either touch or leave a gap of a tile or two between their doorways,
 * which is drawn as a short passage. (`planProblems` says what doesn't line up.) */
export type Plan = (Omit<Place, 'room'> & { room?: string })[];
export const PLAN: Plan = [
  // Floor 0 · MAIN FLOOR
  { id: 'vault', name: 'The Vault', floor: 0, room: 'vault', at: { x: -40, y: 0 }, doors: [
    { side: 'east', at: 6, half: 1.1, to: 'pension' },
  ] },
  { id: 'pension', name: 'Pension Office', floor: 0, room: 'pension', at: { x: -23, y: 0.4 }, doors: [
    { side: 'west', at: 5.6, half: 1.05, h: 172, to: 'vault', sign: 'THE VAULT', look: 'vault' },
    { side: 'east', at: 5.6, half: 0.85, to: 'west' },
  ] },
  { id: 'west', name: 'West Corridor', floor: 0, room: 'west', at: { x: -12, y: 4.5 }, doors: [
    { side: 'west', at: 1.5, half: 0.75, h: 128, to: 'pension', sign: 'PENSION OFFICE', look: 'office' },
    { side: 'east', at: 1.5, half: 0.75, to: 'lobby' },
  ] },
  { id: 'lobby', name: 'Lobby', floor: 0, room: 'lobby', at: { x: 0, y: 0 }, doors: [
    { side: 'west', at: 6, half: 0.85, to: 'west', sign: 'OFFICES · VAULT', look: 'steel' },
    { side: 'east', at: 6, half: 0.85, to: 'east', sign: 'BREAK ROOM · RESIDENTIAL' },
  ] },
  { id: 'east', name: 'East Corridor', floor: 0, at: { x: 20, y: 4.5 }, size: { w: 12, h: 3 } },
  { id: 'breakroom', name: 'Break Room', floor: 0, at: { x: 22, y: -3.5 }, size: { w: 9, h: 8 } },
  { id: 'residential', name: 'Residential Wing', floor: 0, at: { x: 32, y: 0 }, size: { w: 13, h: 12 } },
  // Floor 1 · THE WORKS: a loop. The mine's corner is the plan's corner; going west out of
  // it and round: Rail Tunnel, Hydroponics, Cooling Tunnel, Reactor Room, and the mine again.
  { id: 'hydroponics', name: 'Hydroponics', floor: 1, room: 'hydroponics', at: { x: -30, y: 8.45 }, doors: [
    { side: 'east', at: 1.5, half: 0.8, to: 'rail' },
    { side: 'south', at: 15.5, half: 0.8, to: 'cooling' },
  ] },
  { id: 'rail', name: 'Rail Tunnel', floor: 1, room: 'rail', at: { x: -10, y: 8.45 }, doors: [
    { side: 'west', at: 1.5, half: 0.8, h: 144, to: 'hydroponics', look: 'glass' },
    { side: 'east', at: 1.5, half: 0.8, to: 'mine' },
  ] },
  { id: 'mine', name: 'Mine Shaft', floor: 1, room: 'mine', at: { x: 0, y: 0 }, doors: [
    { side: 'west', at: 9.95, half: 0.8, to: 'rail', look: 'timber' }, // the rails go out by it
    { side: 'south', at: 10.9, half: 0.8, to: 'reactor' },
  ] },
  { id: 'reactor', name: 'Reactor Room', floor: 1, room: 'reactor', at: { x: 0, y: 14 }, doors: [
    { side: 'north', at: 10.9, half: 0.85, h: 160, to: 'mine', sign: 'MINE SHAFT', look: 'lead' },
    { side: 'west', at: 5.5, half: 0.85, h: 160, to: 'cooling', sign: 'COOLING TUNNEL', look: 'lead' },
  ] },
  { id: 'cooling', name: 'Cooling Tunnel', floor: 1, room: 'cooling', at: { x: -16, y: 18 }, doors: [
    { side: 'east', at: 1.5, half: 0.8, to: 'reactor' },
    { side: 'north', at: 1.5, half: 0.8, h: 146, to: 'hydroponics', look: 'hatch' },
  ] },
  // Floor 2 · LOWER LEVELS: sealed (FLOORS says so).
];

export const OPPOSITE: Record<Side, Side> = { north: 'south', south: 'north', west: 'east', east: 'west' };
type Size = { w: number; h: number };
type Spot = Pick<DoorSpot, 'side' | 'at'>;
/** A point at a doorway, in its room's tiles: `out` past the wall's line (negative: inside), `along` from its middle. */
export function atDoor(r: Size, d: Spot, out: number, along = 0) {
  const a = d.at + along;
  return d.side === 'west' ? { x: -out, y: a } : d.side === 'east' ? { x: r.w + out, y: a }
    : d.side === 'north' ? { x: a, y: -out } : { x: a, y: r.h + out };
}
/** The other way round: how far out through a doorway a point is, and how far from its middle. */
export function pastDoor(r: Size, d: Spot, p: { x: number; y: number }) {
  return d.side === 'west' ? { out: -p.x, along: p.y - d.at } : d.side === 'east' ? { out: p.x - r.w, along: p.y - d.at }
    : d.side === 'north' ? { out: -p.y, along: p.x - d.at } : { out: p.y - r.h, along: p.x - d.at };
}

/** An open way from one built room into another: its doorway, the matching one over there,
 * the gap between the two walls, and where that room's corner is in this room's tiles. */
export type Link<R extends RoomData = RoomData> = { to: RoomId; place: Place<R>; door: DoorSpot; back: DoorSpot; gap: number; offset: { x: number; y: number } };
const add = (a: { x: number; y: number }, b: { x: number; y: number }) => ({ x: a.x + b.x, y: a.y + b.y });

/** The plan with its rooms filled in, and everything that can be asked of it. Called twice:
 * below with the bones alone, and in src/rooms.ts with the rooms the game draws, so both
 * read the same plan by the same sums. (The shared bunker has a plan of its own: src/homes/plan.ts.) */
export function layout<R extends RoomData>(rooms: Record<BuiltId, R> & Record<string, R>, plan: Plan = PLAN) {
  /** Every place, floor by floor, west to east. */
  const PLACES: Place<R>[] = plan.map(({ room, ...p }) => (room ? { ...p, room: rooms[room] } : p));
  const placeOf = (id: string) => PLACES.find((p) => p.id === id);
  /** A place's size on the plan. */
  const sizeOf = (p: Place<R>) => p.room ?? p.size;

  function linkAt(p: Place<R>, door: DoorSpot): Link<R> | undefined {
    const q = placeOf(door.to);
    if (!p.room || !q?.room || !p.at || !q.at) return undefined;
    const offset = { x: q.at.x - p.at.x, y: q.at.y - p.at.y };
    // The doorway over there that faces this one (the nearest, if several lead back).
    const back = (q.doors ?? []).filter((d) => d.to === p.id && d.side === OPPOSITE[door.side])
      .map((d) => { const o = pastDoor(p.room!, door, add(atDoor(q.room!, d, 0), offset)); return { d, o }; })
      .sort((a, b) => Math.abs(a.o.along) - Math.abs(b.o.along))[0];
    return back && { to: q.id, place: q, door, back: back.d, gap: back.o.out, offset };
  }
  /** Every open way out of a room on foot. */
  const linksOf = (id: RoomId): Link<R>[] => { const p = placeOf(id); return (p?.doors ?? []).flatMap((d) => (p && linkAt(p, d)) || []); };
  /** A room's doorways. */
  const doorsOf = (id: RoomId) => placeOf(id)?.doors ?? [];
  /** A room's (first) doorway on a side. */
  const doorOn = (id: RoomId, side: Side) => doorsOf(id).find((d) => d.side === side);

  /** What's wrong with the plan, in words: doorways that don't line up, rooms that overlap. */
  function planProblems(): string[] {
    const out: string[] = [], built = PLACES.filter((p) => p.room && p.at);
    for (const p of built) for (const d of p.doors ?? []) {
      if (!placeOf(d.to)?.room) continue;
      const l = linkAt(p, d);
      if (!l) { out.push(`${p.id}: no doorway in ${d.to} leads back from its ${d.side} side`); continue; }
      const off = pastDoor(p.room!, d, add(atDoor(l.place.room!, l.back, 0), l.offset)).along;
      if (Math.abs(off) > 0.001) out.push(`${p.id} and ${d.to}: their doorways are ${off.toFixed(2)} tiles out of line`);
      if (l.gap < -0.001 || l.gap > 3) out.push(`${p.id} and ${d.to}: a gap of ${l.gap.toFixed(2)} tiles`);
    }
    built.forEach((p, i) => built.slice(i + 1).forEach((q) => {
      if (p.floor === q.floor && p.at!.x < q.at!.x + q.room!.w && q.at!.x < p.at!.x + p.room!.w && p.at!.y < q.at!.y + q.room!.h && q.at!.y < p.at!.y + p.room!.h) out.push(`${p.id} and ${q.id} overlap`);
    }));
    return out;
  }

  /** Every built room by its id (and the old test room, which isn't on the plan). */
  const ROOMS: Record<RoomId, R> = {
    ...Object.fromEntries(PLACES.flatMap((p) => (p.room ? [[p.room.id, p.room]] : []))),
    dormitory: rooms.dormitory,
  };
  /** The floor a room is on, as the elevator's panel has it (undefined for the test room). */
  const levelOf = (id: RoomId) => { const p = placeOf(id); return p ? FLOORS[p.floor] : undefined; };

  return { PLACES, ROOMS, placeOf, sizeOf, linksOf, doorsOf, doorOn, planProblems, levelOf };
}

export const { PLACES, ROOMS, placeOf, sizeOf, linksOf, doorsOf, doorOn, planProblems, levelOf } = layout<RoomData>(ROOM_DATA);
