import { iso } from './iso';
import type { BunkerScene } from './BunkerScene';
import { Dormitory } from './dormitory';
import { Lobby } from './lobby';

// Every room is a setting: its size, how tall its walls are, where you start, what the
// HUD calls it, its own look (floor, wall colour, light) and which builder fills it with
// its landmark and furniture. The scene does the rest (player, walking, camera, posters,
// lamps) the same way for all of them. The gold stripe, the signs and the wear are common
// to every room; the look is what tells them apart.
//
// The Lobby is the default. ?room=dormitory opens the old test room, kept only until it
// is deleted: nothing outside src/dormitory.ts and its entry here depends on it.

export type RoomId = 'lobby' | 'dormitory';

/** What fills a room, and what it answers when the scene asks. */
export interface RoomContent {
  /** Every frame; `p` is where he stands. */
  update?(dt: number, time: number, p: { x: number; y: number }): void;
  /** The RAD reading where he stands. */
  rad?(p: { x: number; y: number }): number;
  /** Something to use with E (or a click) from where he stands, if anything. */
  action?(p: { x: number; y: number }): { label: string; at: { x: number; y: number }; use(): void } | null;
}

export type RoomLook = {
  /** The pack's floor slabs as a cream and teal checker, or the room draws its own. */
  floor: 'checker' | 'own';
  /** Painted walls (rooms drawn in code): upper wall, wainscot, trim, a narrow band under the cornice, panel seams. */
  walls?: { upper: string; lower: string; trim: string; band: string; panel: string };
  ambient: number;   // Light2D ambient colour
  vignette: number;  // how dark the screen's edges go, 0..1
  landmark: string;  // the first thing you notice (for the README and whoever builds the next room)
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
  preload?(scene: BunkerScene): void;
  build(scene: BunkerScene): RoomContent;
};

/** The frame round a room: its floor and walls, with a margin. */
function frameOf(w: number, h: number, wallH: number, margin = 60) {
  const x0 = iso(0, h).x - margin, x1 = iso(w, 0).x + margin;
  const y0 = -wallH - margin, y1 = iso(w, h).y + margin;
  return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
}

export const ROOMS: Record<RoomId, RoomSpec> = {
  // The main hall: a wide rectangle round the giant cap door in the long back wall, with
  // a doorway in the middle of each short side for the corridors to come. Steel-plate
  // floor, steel-teal walls, the brightest, whitest light in the bunker.
  lobby: {
    id: 'lobby', name: 'SHELTER BLOCK C · MAIN LOBBY', w: 20, h: 12, wallH: 300,
    spawn: { x: 10, y: 9.1 },
    look: {
      floor: 'own',
      walls: { upper: '#6c918b', lower: '#2f5f57', trim: '#22433c', band: '#e2dcc6', panel: '#5b817b' },
      ambient: 0xc4c8c6, vignette: 0.3,
      landmark: 'the bottle-cap door to the surface',
    },
    frame: frameOf(20, 12, 300),
    preload: (scene) => Lobby.preload(scene),
    build: (scene) => new Lobby(scene),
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

export function roomFromUrl(): RoomSpec {
  const id = new URLSearchParams(location.search).get('room');
  return id && id in ROOMS ? ROOMS[id as RoomId] : ROOMS.lobby;
}
