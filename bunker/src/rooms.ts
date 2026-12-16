import { iso } from './iso';
import type { BunkerScene } from './BunkerScene';
import { Dormitory } from './dormitory';
import { Lobby } from './lobby';
import { Mine } from './mine';

// Every room is a setting: its size, how tall its walls are, where you start, what the
// HUD calls it, its own look (floor, wall colour, light) and which builder fills it with
// its landmark and furniture. The scene does the rest (player, walking, camera, posters,
// lamps) the same way for all of them. The gold stripe, the signs and the wear are common
// to every room; the look is what tells them apart.
//
// The Lobby is the default. ?room=<id> opens any other (?room=mine). ?room=dormitory
// opens the old test room, kept only until it is deleted: nothing outside
// src/dormitory.ts and its entry here depends on it.
//
// The elevator's levels are LEVELS below, one entry each, top to bottom: a level either
// has a room or is closed, with what the panel says. Opening a level later is that one
// entry: give it a room instead of `closed`.

export type RoomId = string;

/** What fills a room, and what it answers when the scene asks. (What can be used is
 * registered with `scene.interact`, src/interact.ts.) */
export interface RoomContent {
  /** Every frame; `p` is where he stands. */
  update?(dt: number, time: number, p: { x: number; y: number }): void;
  /** The RAD reading where he stands. */
  rad?(p: { x: number; y: number }): number;
}

/** A level on the elevator's panel. */
export type Level = { n: number; name: string } & ({ room: RoomSpec; closed?: never } | { closed: string; room?: never });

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

/** The elevator's panel, top to bottom: one entry per level. */
export const LEVELS: Level[] = [
  { n: 0, name: 'LOBBY', room: ROOM_LIST.lobby },
  { n: 1, name: 'OFFICES', closed: 'UNDER MAINTENANCE' },
  { n: 2, name: 'WORKS', closed: 'UNDER MAINTENANCE' },
  { n: 3, name: 'MINE SHAFT', room: ROOM_LIST.mine },
  { n: 4, name: 'LOWER LEVELS', closed: 'SEALED. DO NOT ASK.' },
];

export const ROOMS: Record<RoomId, RoomSpec> = {
  ...Object.fromEntries(LEVELS.flatMap((l) => (l.room ? [[l.room.id, l.room]] : []))),
  dormitory: ROOM_LIST.dormitory,
};

/** The level a room is on (undefined for rooms the elevator doesn't stop at). */
export const levelOf = (id: RoomId) => LEVELS.find((l) => l.room?.id === id);

export function roomFromUrl(): RoomSpec {
  const id = new URLSearchParams(location.search).get('room');
  return id && id in ROOMS ? ROOMS[id] : ROOMS.lobby;
}
