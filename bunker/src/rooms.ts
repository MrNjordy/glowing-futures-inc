import { iso } from './iso';
import type { BunkerScene } from './BunkerScene';
import { Dormitory } from './dormitory';
import { Lobby } from './lobby';
import { Mine } from './mine';
import { Corridor } from './corridor';
import { Pension } from './pension';
import { Vault } from './vault';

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
// show) and PLACES (every room and corridor, built or not, its floor, and where each of
// its doorways leads). The elevator, the doorways' signs and tags, and the wall map all
// read from it: moving or reconnecting a room is editing that list.

export type RoomId = string;
/** A room's two doorways: `west` in its back-left wall (gx = 0), `east` on its open
 * front-right side (gx = w), each centred `at` tiles along it (gy), `half` tiles each way. */
export type Side = 'west' | 'east';
export type DoorSpot = { at: number; half: number; h?: number };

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
  ambient: number;   // Light2D ambient colour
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
  /** Where its doorways are (where they lead is in PLACES). */
  doors?: Partial<Record<Side, DoorSpot>>;
  preload?(scene: BunkerScene): void;
  build(scene: BunkerScene): RoomContent;
};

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
    doors: { west: { at: 6, half: 0.85 }, east: { at: 6, half: 0.85 } },
    look: {
      floor: 'own',
      walls: { upper: '#6c918b', lower: '#2f5f57', trim: '#22433c', band: '#e2dcc6', panel: '#5b817b' },
      ambient: 0xd2ccc0, vignette: 0.3,
      landmark: 'the bottle-cap door to the surface',
    },
    frame: frameOf(20, 12, 300),
    preload: (scene) => Lobby.preload(scene),
    build: (scene) => new Lobby(scene),
  },
  // Down the shaft: a cave cut into the rock, uneven all round, held up with timber and
  // steel. Packed earth and plank walkways, a rail track across the front, dark but for
  // the work lamps strung across it and the green glowing in the rock.
  mine: {
    id: 'mine', name: 'SHELTER BLOCK C · MINE SHAFT No. 1', w: 18, h: 13, wallH: 280,
    spawn: { x: 14.5, y: 1.6 },
    elevator: { at: 14.5 },
    doors: { west: { at: 9.95, half: 0.8 } }, // the rail tunnel
    look: {
      floor: 'own', outline: Mine.OUTLINE, lip: { left: 0x1e1712, right: 0x140f0b },
      ambient: 0x4a4038, vignette: 0.8,
      playerLight: { color: 0xffe2b0, radius: 230, intensity: 0.9 },
      landmark: 'the old drilling machine, half buried in the rock',
    },
    frame: frameOf(18, 13, 280),
    preload: (scene) => Mine.preload(scene),
    build: (scene) => new Mine(scene),
  },
  // West of the Lobby: a long, tidy, official corridor, old: cream and teal, polished green
  // lino, pipes overhead, a long window down into the mine shaft.
  west: {
    id: 'west', name: 'SHELTER BLOCK C · WEST CORRIDOR', w: 12, h: 3, wallH: 200,
    spawn: { x: 9.6, y: 1.9 },
    doors: { west: { at: 1.5, half: 0.75, h: 128 }, east: { at: 1.5, half: 0.75 } },
    look: {
      floor: 'own', ambient: 0x8a8678, vignette: 0.55, lip: { left: 0x141a17, right: 0x0c100e },
      landmark: 'the long window down into the mine shaft',
    },
    frame: frameOf(12, 3, 200, 140),
    build: (scene) => new Corridor(scene),
  },
  // The savings office: herringbone wood, panelling, mustard wallpaper, green bank lamps;
  // the seniority clock on the back wall; the vault's door in the left wall.
  pension: {
    id: 'pension', name: 'SHELTER BLOCK C · PENSION OFFICE', w: 11, h: 9, wallH: 280,
    spawn: { x: 8.4, y: 6.6 },
    doors: { west: { at: 5.6, half: 1.05, h: 172 }, east: { at: 5.6, half: 0.85 } },
    look: {
      floor: 'own', ambient: 0x6e6250, vignette: 0.6, lip: { left: 0x1e140c, right: 0x140d08 },
      playerLight: { color: 0xffe6c0, radius: 200, intensity: 0.45 },
      landmark: 'the brass seniority clock: PATIENCE IS PAID',
    },
    frame: frameOf(11, 9, 280),
    build: (scene) => new Pension(scene),
  },
  // The treasure room: dark polished steel, safe-deposit boxes, gold spotlights, the five
  // display columns round the company seal.
  vault: {
    id: 'vault', name: 'SHELTER BLOCK C · THE VAULT', w: 16, h: 12, wallH: 390,
    spawn: { x: 12.6, y: 7.6 },
    doors: { east: { at: 6, half: 1.1 } },
    look: {
      floor: 'own', ambient: 0x3a4444, vignette: 0.7, lip: { left: 0x101414, right: 0x080a0a },
      playerLight: { color: 0xfff0d0, radius: 220, intensity: 0.85 },
      landmark: 'the five display columns round the company seal',
    },
    frame: frameOf(16, 12, 390),
    build: (scene) => new Vault(scene),
  },
  // The first test room, as it was: 10×10, the pack's walls, the camera frame it has
  // always had (1240×1060 round the room's middle).
  dormitory: {
    id: 'dormitory', name: 'SHELTER BLOCK C · DORMITORY', w: 10, h: 10, wallH: 153,
    spawn: { x: 5.5, y: 7.5 },
    look: { floor: 'checker', ambient: 0x7e7c78, vignette: 1, landmark: 'the leaking machine' },
    frame: { cx: 0, cy: iso(5, 5).y - 70, w: 1240, h: 1060 },
    dwellerSpot: { x: 6.35, y: 7.75 },
    build: (scene) => new Dormitory(scene),
  },
};

// ---------- THE LAYOUT ----------

/** The elevator's panel and dial, top to bottom: it only goes between floors. */
export const FLOORS: Level[] = [
  { n: 0, name: 'MAIN FLOOR', arrive: 'lobby' },
  { n: 1, name: 'THE WORKS', arrive: 'mine' },
  { n: 2, name: 'LOWER LEVELS', closed: 'SEALED. DO NOT ASK.' },
];

/** A place on a floor, built (`room`) or not yet; `doors`: where each of its doorways leads. */
export type Place = {
  id: string; name: string; floor: number; room?: RoomSpec;
  doors?: Partial<Record<Side, { to: string; sign?: string }>>;
};

/** Every place, floor by floor, west to east. A doorway leads to a place; you arrive at that
 * place's doorway leading back. A doorway to a place that isn't built shows it's closed. */
export const PLACES: Place[] = [
  // Floor 0 · MAIN FLOOR
  { id: 'vault', name: 'The Vault', floor: 0, room: ROOM_LIST.vault, doors: { east: { to: 'pension' } } },
  { id: 'pension', name: 'Pension Office', floor: 0, room: ROOM_LIST.pension, doors: { west: { to: 'vault', sign: 'THE VAULT' }, east: { to: 'west' } } },
  { id: 'west', name: 'West Corridor', floor: 0, room: ROOM_LIST.west, doors: { west: { to: 'pension', sign: 'PENSION OFFICE' }, east: { to: 'lobby' } } },
  { id: 'lobby', name: 'Lobby', floor: 0, room: ROOM_LIST.lobby, doors: { west: { to: 'west', sign: 'OFFICES · VAULT' }, east: { to: 'east', sign: 'BREAK ROOM · RESIDENTIAL' } } },
  { id: 'east', name: 'East Corridor', floor: 0 },
  { id: 'breakroom', name: 'Break Room', floor: 0 },
  { id: 'residential', name: 'Residential Wing', floor: 0 },
  // Floor 1 · THE WORKS
  { id: 'hydroponics', name: 'Hydroponics', floor: 1 },
  { id: 'tunnel-w', name: 'Tunnel', floor: 1 },
  { id: 'mine', name: 'Mine Shaft', floor: 1, room: ROOM_LIST.mine, doors: { west: { to: 'tunnel-w', sign: 'HYDROPONICS' } } },
  { id: 'tunnel-e', name: 'Tunnel', floor: 1 },
  { id: 'reactor', name: 'Reactor Room', floor: 1 },
  // Floor 2 · LOWER LEVELS: sealed (FLOORS says so).
];

/** Where a place's doorway leads: the place there, and whether it's built. */
export function doorTo(id: RoomId, side: Side) {
  const d = placeOf(id)?.doors?.[side];
  const to = d && placeOf(d.to);
  return d && to ? { ...d, place: to, open: !!to.room } : undefined;
}
/** The doorway in `id` that leads back to `from` (where he comes in). */
export function doorFrom(id: RoomId, from: RoomId): Side | undefined {
  const p = placeOf(id);
  return (['west', 'east'] as const).find((s) => p?.doors?.[s]?.to === from);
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
