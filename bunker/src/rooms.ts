import { iso } from './iso';
import type { BunkerScene } from './BunkerScene';
import { Dormitory } from './dormitory';
import { Lobby } from './lobby';
import { Mine } from './mine';
import { Corridor } from './corridor';
import { Pension } from './pension';
import { Vault } from './vault';
import { RailTunnel } from './rail';
import { Hydroponics } from './hydro';
import { Reactor } from './reactor';
import { Cooling } from './cooling';
import type { DoorLook } from './doors';

// Every room is a setting: its size, how tall its walls are, where you start, what the
// HUD calls it, its own look (floor, wall colour, light) and which builder fills it with
// its landmark and furniture. The scene does the rest (player, walking, camera, posters,
// lamps) the same way for all of them. The gold stripe, the signs and the wear are common
// to every room; the look is what tells them apart.
//
// The Lobby is the default. ?room=<id> opens any other (?room=mine, ?room=vault).
// ?room=dormitory opens the old test room, kept only until it is deleted: nothing outside
// src/dormitory.ts and its entry here depends on it.
//
// THE LAYOUT is in one place, at the bottom: FLOORS (what the elevator's panel and dial
// show) and PLACES (every room and corridor, built or not: its floor, where it stands on
// that floor's plan, and its doorways). Rooms on a floor are one continuous place: they
// stand side by side on the plan, and a doorway in one lines up with a doorway in the
// next. The elevator, the doors, their signs and the wall map all read from it: moving or
// reconnecting a room is editing that list.

export type RoomId = string;
/** A room's four sides: north is its back-right wall (gy = 0), west its back-left wall
 * (gx = 0); south (gy = h) and east (gx = w) are its open front sides. */
export type Side = 'north' | 'west' | 'south' | 'east';
/** A doorway: centred `at` tiles along its side, `half` tiles each way, its opening `h` px
 * high, the place it leads to (`to`), what its sign says if not that place's name, and how
 * its door looks. Where two rooms meet, the door belongs to the one whose wall it's in (its
 * north or west side): that's the one whose `look` counts. */
export type DoorSpot = { side: Side; at: number; half: number; h?: number; to: string; sign?: string; look?: DoorLook };

/** What fills a room, and what it answers when the scene asks. (What can be used is
 * registered with `scene.interact`, src/interact.ts.) */
export interface RoomContent {
  /** Every frame; `p` is where he stands. */
  update?(dt: number, time: number, p: { x: number; y: number }): void;
  /** The RAD reading where he stands. */
  rad?(p: { x: number; y: number }): number;
}

/** A floor on the elevator's panel: where the car arrives on it, or what the panel says instead. */
export type Level = { n: number; name: string } & ({ arrive: RoomId; closed?: never } | { closed: string; arrive?: never });

export type RoomLook = {
  /** The pack's floor slabs as a cream and teal checker, or the room draws its own. */
  floor: 'checker' | 'own';
  /** Painted walls (rooms drawn in code): upper wall, wainscot, trim, a narrow band under the cornice, panel seams. */
  walls?: { upper: string; lower: string; trim: string; band: string; panel: string };
  ambient: number;   // Light2D ambient colour (the scene lifts every room's by a quarter)
  vignette: number;  // how dark the screen's edges go, 0..1
  landmark: string;  // the first thing you notice (for the README and whoever builds the next room)
  /** The floor's outline in tiles, if it isn't the plain w×h rectangle (he stays inside it). */
  outline?: [number, number][];
  /** The floor's cut edges: their colours (side facing left, side facing right) and the orange line along the top. */
  lip?: { left: number; right: number; line?: boolean };
  /** The floor's colour going on past an east doorway. */
  passage?: string;
  /** A soft light that goes where he goes, so he's easy to see in a dark room. */
  playerLight?: { color: number; radius: number; intensity: number };
};

export type RoomSpec = {
  id: RoomId;
  name: string;                  // the HUD's second line
  w: number;                     // tiles along the back-right wall (gx)
  h: number;                     // tiles along the back-left wall (gy)
  wallH: number;                 // wall height above the floor, in world px
  spawn: { x: number; y: number };
  look: RoomLook;
  /** The most of the room the camera ever shows, in world px (it follows you inside it). */
  frame: { cx: number; cy: number; w: number; h: number };
  /** Where the experiments' dweller stands (?player=pixel, ?compare=1), if this room has one. */
  dwellerSpot?: { x: number; y: number };
  /** Where the elevator stands: along the back-right wall (gy = 0), its middle at `at`. */
  elevator?: { at: number };
  preload?(scene: BunkerScene): void;
  /** Fills the room, a piece at a time: it stops (`yield`) between pieces, so a room can be
   * made ready next door without holding up the one he's in. */
  build(scene: BunkerScene): Generator<void, RoomContent>;
};

/** A builder class's room: made empty, then filled piece by piece. */
function* fill<T extends RoomContent & { build(scene: BunkerScene): Generator<void, void> }>(room: T, scene: BunkerScene) {
  yield* room.build(scene);
  return room;
}

/** The frame round a room: its floor and walls, with a margin. */
function frameOf(w: number, h: number, wallH: number, margin = 60) {
  const x0 = iso(0, h).x - margin, x1 = iso(w, 0).x + margin;
  const y0 = -wallH - margin, y1 = iso(w, h).y + margin;
  return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
}

const ROOM_LIST: Record<string, RoomSpec> = {
  // The main hall: a wide rectangle round the giant cap door in the long back wall, with
  // a doorway in the middle of each short side for the corridors to come. Steel-plate
  // floor, steel-teal walls, the brightest, whitest light in the bunker.
  lobby: {
    id: 'lobby', name: 'SHELTER BLOCK C · MAIN LOBBY', w: 20, h: 12, wallH: 300,
    spawn: { x: 10, y: 9.1 },
    elevator: { at: 18.0 },
    look: {
      floor: 'own',
      walls: { upper: '#6c918b', lower: '#2f5f57', trim: '#22433c', band: '#e2dcc6', panel: '#5b817b' },
      ambient: 0xd2ccc0, vignette: 0.25,
      landmark: 'the bottle-cap door to the surface',
    },
    frame: frameOf(20, 12, 300),
    preload: (scene) => Lobby.preload(scene),
    build: (scene) => fill(new Lobby(), scene),
  },
  // Down the shaft: a cave cut into the rock, uneven all round, held up with timber and
  // steel. Packed earth and plank walkways, a rail track across the front, dark but for
  // the work lamps strung across it and the green glowing in the rock.
  mine: {
    id: 'mine', name: 'SHELTER BLOCK C · MINE SHAFT No. 1', w: 18, h: 13, wallH: 280,
    spawn: { x: 14.5, y: 1.6 },
    elevator: { at: 14.5 },
    look: {
      floor: 'own', outline: Mine.OUTLINE, lip: { left: 0x1e1712, right: 0x140f0b },
      ambient: 0x988a7c, vignette: 0.45,
      playerLight: { color: 0xffe2b0, radius: 230, intensity: 0.7 },
      landmark: 'the old drilling machine, half buried in the rock',
    },
    frame: frameOf(18, 13, 280),
    preload: (scene) => Mine.preload(scene),
    build: (scene) => fill(new Mine(), scene),
  },
  // West of the Lobby: a long, tidy, official corridor, old: cream and teal, polished green
  // lino, pipes overhead, a long window down into the mine shaft.
  west: {
    id: 'west', name: 'SHELTER BLOCK C · WEST CORRIDOR', w: 12, h: 3, wallH: 200,
    spawn: { x: 9.6, y: 1.9 },
    look: {
      floor: 'own', ambient: 0xc0bca8, vignette: 0.35, lip: { left: 0x141a17, right: 0x0c100e },
      landmark: 'the long window down into the mine shaft',
    },
    frame: frameOf(12, 3, 200, 140),
    build: (scene) => fill(new Corridor(), scene),
  },
  // The savings office: herringbone wood, panelling, mustard wallpaper, green bank lamps;
  // the seniority clock on the back wall; the vault's door in the left wall.
  pension: {
    id: 'pension', name: 'SHELTER BLOCK C · PENSION OFFICE', w: 11, h: 9, wallH: 280,
    spawn: { x: 8.4, y: 6.6 },
    look: {
      floor: 'own', ambient: 0x6e6250, vignette: 0.45, lip: { left: 0x1e140c, right: 0x140d08 },
      playerLight: { color: 0xffe6c0, radius: 200, intensity: 0.45 },
      landmark: 'the brass seniority clock: PATIENCE IS PAID',
    },
    frame: frameOf(11, 9, 280),
    build: (scene) => fill(new Pension(), scene),
  },
  // The treasure room: dark polished steel, safe-deposit boxes, gold spotlights, the five
  // display columns round the company seal.
  vault: {
    id: 'vault', name: 'SHELTER BLOCK C · THE VAULT', w: 16, h: 12, wallH: 390,
    spawn: { x: 12.6, y: 7.6 },
    look: {
      floor: 'own', ambient: 0xa4b0ac, vignette: 0.35, lip: { left: 0x101414, right: 0x080a0a },
      playerLight: { color: 0xfff0d0, radius: 220, intensity: 0.55 },
      landmark: 'the five display columns round the company seal',
    },
    frame: frameOf(16, 12, 390),
    build: (scene) => fill(new Vault(), scene),
  },
  // THE WORKS, round from the mine. West of it, the rail tunnel the ore goes out by:
  // rough rock and timber, the mine's rails running through, one lamp swinging.
  rail: {
    id: 'rail', name: 'SHELTER BLOCK C · RAIL TUNNEL', w: 10, h: 3, wallH: 210,
    spawn: { x: 8.4, y: 2.2 },
    look: {
      floor: 'own', ambient: 0x827264, vignette: 0.4, lip: { left: 0x1e1712, right: 0x140f0b },
      playerLight: { color: 0xffe2b0, radius: 220, intensity: 0.7 },
      landmark: 'the parked ore cart, full of bottle caps',
    },
    frame: frameOf(10, 3, 210, 140),
    build: (scene) => fill(new RailTunnel(), scene),
  },
  // The farm: humid, green and violet, wet white tiles, troughs under grow lamps.
  hydroponics: {
    id: 'hydroponics', name: 'SHELTER BLOCK C · HYDROPONICS', w: 20, h: 9, wallH: 310,
    spawn: { x: 17.4, y: 2.4 },
    look: {
      floor: 'own', ambient: 0x869088, vignette: 0.4, lip: { left: 0x1c2620, right: 0x121a16 },
      playerLight: { color: 0xf4ecff, radius: 200, intensity: 0.25 },
      landmark: 'the enormous glowing tomato plant, Employee of the Month (Plant Division)',
    },
    frame: frameOf(20, 9, 310),
    build: (scene) => fill(new Hydroponics(), scene),
  },
  // Under everything: vast and humming, a grating over a deep green glow, the light coming
  // up from below, the core in its round pool.
  reactor: {
    id: 'reactor', name: 'SHELTER BLOCK C · REACTOR ROOM', w: 15, h: 14, wallH: 440,
    spawn: { x: 11.6, y: 3.4 },
    look: {
      floor: 'own', ambient: 0x74857a, vignette: 0.4, lip: { left: 0x14201a, right: 0x0c1510 },
      playerLight: { color: 0xe8ffe0, radius: 220, intensity: 0.55 },
      landmark: 'the core glowing in its round, railed pool: REACTOR No. 1',
    },
    frame: frameOf(15, 14, 440),
    build: (scene) => fill(new Reactor(), scene),
  },
  // Back round to the farm: curved concrete, one pipe steaming, one frosted, mist.
  cooling: {
    id: 'cooling', name: 'SHELTER BLOCK C · COOLING TUNNEL', w: 16, h: 3, wallH: 220,
    spawn: { x: 13.6, y: 1.8 },
    look: {
      floor: 'own', ambient: 0x848f96, vignette: 0.4, lip: { left: 0x161c1e, right: 0x0e1214 },
      playerLight: { color: 0xeaf4ff, radius: 210, intensity: 0.45 },
      landmark: 'the chained hatch in the floor: LOWER LEVELS. SEALED. DO NOT ASK.',
    },
    frame: frameOf(16, 3, 220, 140),
    build: (scene) => fill(new Cooling(), scene),
  },
  // The first test room, as it was: 10×10, the pack's walls, the camera frame it has
  // always had (1240×1060 round the room's middle).
  dormitory: {
    id: 'dormitory', name: 'SHELTER BLOCK C · DORMITORY', w: 10, h: 10, wallH: 153,
    spawn: { x: 5.5, y: 7.5 },
    look: { floor: 'checker', ambient: 0x7e7c78, vignette: 0.7, landmark: 'the leaking machine' },
    frame: { cx: 0, cy: iso(5, 5).y - 70, w: 1240, h: 1060 },
    dwellerSpot: { x: 6.35, y: 7.75 },
    *build(scene) { return new Dormitory(scene); },
  },
};

// ---------- THE LAYOUT ----------

/** The elevator's panel and dial, top to bottom: it only goes between floors. */
export const FLOORS: Level[] = [
  { n: 0, name: 'MAIN FLOOR', arrive: 'lobby' },
  { n: 1, name: 'THE WORKS', arrive: 'mine' },
  { n: 2, name: 'LOWER LEVELS', closed: 'SEALED. DO NOT ASK.' },
];

/** A place on a floor, built (`room`) or not yet. `at`: where its back corner stands on the
 * floor's plan, in tiles (gx east, gy south). Its doorways: any side, as many as it needs. */
export type Place = {
  id: string; name: string; floor: number; room?: RoomSpec;
  at?: { x: number; y: number };
  /** How big it will be, in tiles, if it isn't built yet (for the map). */
  size?: { w: number; h: number };
  doors?: DoorSpot[];
};
/** A place's size on the plan. */
export const sizeOf = (p: Place) => p.room ?? p.size;

/** Every place, floor by floor, west to east. A doorway to a place that isn't built shows
 * it's closed. Rooms either touch or leave a gap of a tile or two between their doorways,
 * which is drawn as a short passage. (`planProblems` says what doesn't line up.) */
export const PLACES: Place[] = [
  // Floor 0 · MAIN FLOOR
  { id: 'vault', name: 'The Vault', floor: 0, room: ROOM_LIST.vault, at: { x: -40, y: 0 }, doors: [
    { side: 'east', at: 6, half: 1.1, to: 'pension' },
  ] },
  { id: 'pension', name: 'Pension Office', floor: 0, room: ROOM_LIST.pension, at: { x: -23, y: 0.4 }, doors: [
    { side: 'west', at: 5.6, half: 1.05, h: 172, to: 'vault', sign: 'THE VAULT', look: 'vault' },
    { side: 'east', at: 5.6, half: 0.85, to: 'west' },
  ] },
  { id: 'west', name: 'West Corridor', floor: 0, room: ROOM_LIST.west, at: { x: -12, y: 4.5 }, doors: [
    { side: 'west', at: 1.5, half: 0.75, h: 128, to: 'pension', sign: 'PENSION OFFICE', look: 'office' },
    { side: 'east', at: 1.5, half: 0.75, to: 'lobby' },
  ] },
  { id: 'lobby', name: 'Lobby', floor: 0, room: ROOM_LIST.lobby, at: { x: 0, y: 0 }, doors: [
    { side: 'west', at: 6, half: 0.85, to: 'west', sign: 'OFFICES · VAULT', look: 'steel' },
    { side: 'east', at: 6, half: 0.85, to: 'east', sign: 'BREAK ROOM · RESIDENTIAL' },
  ] },
  { id: 'east', name: 'East Corridor', floor: 0, at: { x: 20, y: 4.5 }, size: { w: 12, h: 3 } },
  { id: 'breakroom', name: 'Break Room', floor: 0, at: { x: 22, y: -3.5 }, size: { w: 9, h: 8 } },
  { id: 'residential', name: 'Residential Wing', floor: 0, at: { x: 32, y: 0 }, size: { w: 13, h: 12 } },
  // Floor 1 · THE WORKS: a loop. The mine's corner is the plan's corner; going west out of
  // it and round: Rail Tunnel, Hydroponics, Cooling Tunnel, Reactor Room, and the mine again.
  { id: 'hydroponics', name: 'Hydroponics', floor: 1, room: ROOM_LIST.hydroponics, at: { x: -30, y: 8.45 }, doors: [
    { side: 'east', at: 1.5, half: 0.8, to: 'rail' },
    { side: 'south', at: 15.5, half: 0.8, to: 'cooling' },
  ] },
  { id: 'rail', name: 'Rail Tunnel', floor: 1, room: ROOM_LIST.rail, at: { x: -10, y: 8.45 }, doors: [
    { side: 'west', at: 1.5, half: 0.8, h: 144, to: 'hydroponics', look: 'glass' },
    { side: 'east', at: 1.5, half: 0.8, to: 'mine' },
  ] },
  { id: 'mine', name: 'Mine Shaft', floor: 1, room: ROOM_LIST.mine, at: { x: 0, y: 0 }, doors: [
    { side: 'west', at: 9.95, half: 0.8, to: 'rail', look: 'timber' }, // the rails go out by it
    { side: 'south', at: 10.9, half: 0.8, to: 'reactor' },
  ] },
  { id: 'reactor', name: 'Reactor Room', floor: 1, room: ROOM_LIST.reactor, at: { x: 0, y: 14 }, doors: [
    { side: 'north', at: 10.9, half: 0.85, h: 160, to: 'mine', sign: 'MINE SHAFT', look: 'lead' },
    { side: 'west', at: 5.5, half: 0.85, h: 160, to: 'cooling', sign: 'COOLING TUNNEL', look: 'lead' },
  ] },
  { id: 'cooling', name: 'Cooling Tunnel', floor: 1, room: ROOM_LIST.cooling, at: { x: -16, y: 18 }, doors: [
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
export type Link = { to: RoomId; place: Place; door: DoorSpot; back: DoorSpot; gap: number; offset: { x: number; y: number } };
function linkAt(p: Place, door: DoorSpot): Link | undefined {
  const q = placeOf(door.to);
  if (!p.room || !q?.room || !p.at || !q.at) return undefined;
  const offset = { x: q.at.x - p.at.x, y: q.at.y - p.at.y };
  // The doorway over there that faces this one (the nearest, if several lead back).
  const back = (q.doors ?? []).filter((d) => d.to === p.id && d.side === OPPOSITE[door.side])
    .map((d) => { const o = pastDoor(p.room!, door, add(atDoor(q.room!, d, 0), offset)); return { d, o }; })
    .sort((a, b) => Math.abs(a.o.along) - Math.abs(b.o.along))[0];
  return back && { to: q.id, place: q, door, back: back.d, gap: back.o.out, offset };
}
const add = (a: { x: number; y: number }, b: { x: number; y: number }) => ({ x: a.x + b.x, y: a.y + b.y });
/** Every open way out of a room on foot. */
export const linksOf = (id: RoomId): Link[] => { const p = placeOf(id); return (p?.doors ?? []).flatMap((d) => (p && linkAt(p, d)) || []); };
/** A room's doorways. */
export const doorsOf = (id: RoomId) => placeOf(id)?.doors ?? [];
/** A room's (first) doorway on a side. */
export const doorOn = (id: RoomId, side: Side) => doorsOf(id).find((d) => d.side === side);

/** What's wrong with the plan, in words: doorways that don't line up, rooms that overlap. */
export function planProblems(): string[] {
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
export const placeOf = (id: string) => PLACES.find((p) => p.id === id);

export const ROOMS: Record<RoomId, RoomSpec> = {
  ...Object.fromEntries(PLACES.flatMap((p) => (p.room ? [[p.room.id, p.room]] : []))),
  dormitory: ROOM_LIST.dormitory,
};

/** The floor a room is on, as the elevator's panel has it (undefined for the test room). */
export const levelOf = (id: RoomId) => { const p = placeOf(id); return p ? FLOORS[p.floor] : undefined; };

export function roomFromUrl(): RoomSpec {
  const id = new URLSearchParams(location.search).get('room');
  return id && id in ROOMS ? ROOMS[id] : ROOMS.lobby;
}
