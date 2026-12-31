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
import { Bar } from './bar';
import { Den } from './den';
import { type Link as LinkOf, type Place as PlaceOf, type BuiltId, type Plan, type RoomData, type RoomId, MINE_OUTLINE, ROOM_DATA, layout } from './roomData';

export { FLOORS, OPPOSITE, atDoor, pastDoor } from './roomData';
export type { DoorSpot, Level, RoomId, Side } from './roomData';

// Every room is a setting: its size, how tall its walls are, where you start, what the
// HUD calls it (those are in src/roomData.ts), its own look (floor, wall colour, light) and
// which builder fills it with its landmark and furniture (those are here). The scene does
// the rest (player, walking, camera, posters, lamps) the same way for all of them. The gold
// stripe, the signs and the wear are common to every room; the look is what tells them apart.
//
// The Lobby is the default. ?room=<id> opens any other (?room=mine, ?room=vault).
// ?room=dormitory opens the old test room, kept only until it is deleted: nothing outside
// src/dormitory.ts and its entry here depends on it.
//
// THE LAYOUT, floors, places and doorways, is in src/roomData.ts, which a server can load
// too: moving or reconnecting a room is editing that file. Everything is still imported from here.

/** What fills a room, and what it answers when the scene asks. (What can be used is
 * registered with `scene.interact`, src/interact.ts.) */
export interface RoomContent {
  /** Every frame; `p` is where he stands. */
  update?(dt: number, time: number, p: { x: number; y: number }): void;
  /** The RAD reading where he stands. */
  rad?(p: { x: number; y: number }): number;
  /** Where to look, if the room has its own idea: it moves the camera and `at` itself, and says so (only the fishing test does, src/fishing). */
  view?(dt: number, at: { x: number; y: number }): boolean;
  /** The way from here to there, where whole tiles are too coarse to go by (src/homes). `free`: he can stand there. */
  path?(from: { x: number; y: number }, to: { x: number; y: number }, free: (x: number, y: number) => boolean): { x: number; y: number }[];
}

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

export type RoomSpec = RoomData & {
  look: RoomLook;
  /** The most of the room the camera ever shows, in world px (it follows you inside it). */
  frame: { cx: number; cy: number; w: number; h: number };
  /** Where the experiments' dweller stands (?player=pixel, ?compare=1), if this room has one. */
  dwellerSpot?: { x: number; y: number };
  preload?(scene: BunkerScene): void;
  /** Fills the room, a piece at a time: it stops (`yield`) between pieces, so a room can be
   * made ready next door without holding up the one he's in. */
  build(scene: BunkerScene): Generator<void, RoomContent>;
};

/** A builder class's room: made empty, then filled piece by piece. */
export function* fill<T extends RoomContent & { build(scene: BunkerScene): Generator<void, void> }>(room: T, scene: BunkerScene) {
  yield* room.build(scene);
  return room;
}

/** The frame round a room: its floor and walls, with a margin. */
export function frameOf(w: number, h: number, wallH: number, margin = 60) {
  const x0 = iso(0, h).x - margin, x1 = iso(w, 0).x + margin;
  const y0 = -wallH - margin, y1 = iso(w, h).y + margin;
  return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
}

const ROOM_LIST: Record<BuiltId, RoomSpec> = {
  // The main hall: a wide rectangle round the giant cap door in the long back wall, with
  // a doorway in the middle of each short side for the corridors to come. Steel-plate
  // floor, steel-teal walls, the brightest, whitest light in the bunker.
  lobby: {
    ...ROOM_DATA.lobby,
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
    ...ROOM_DATA.mine,
    look: {
      floor: 'own', outline: MINE_OUTLINE, lip: { left: 0x1e1712, right: 0x140f0b },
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
    ...ROOM_DATA.west,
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
    ...ROOM_DATA.pension,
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
    ...ROOM_DATA.vault,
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
    ...ROOM_DATA.rail,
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
    ...ROOM_DATA.hydroponics,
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
    ...ROOM_DATA.reactor,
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
    ...ROOM_DATA.cooling,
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
    ...ROOM_DATA.dormitory,
    look: { floor: 'checker', ambient: 0x7e7c78, vignette: 0.7, landmark: 'the leaking machine' },
    frame: { cx: 0, cy: iso(5, 5).y - 70, w: 1240, h: 1060 },
    dwellerSpot: { x: 6.35, y: 7.75 },
    *build(scene) { return new Dormitory(scene); },
  },
};

/** A place, and a way through, with the rooms as the game draws them. */
export type Place = PlaceOf<RoomSpec>;
export type Link = LinkOf<RoomSpec>;
const PLANNED = layout(ROOM_LIST);
export let { PLACES, placeOf, sizeOf, linksOf, doorsOf, doorOn, planProblems, levelOf } = PLANNED;

/** Two rooms that are on no plan, so on no map, and not in src/roomData.ts, so the shared world doesn't
 * know them: the bar behind the Mine's rocks, and what's behind the bar's hats. */
const OFF_PLAN: Record<string, RoomSpec> = {
  bar: {
    id: 'bar', name: 'SHELTER BLOCK C · SOLID ROCK', w: 12, h: 8, wallH: 200, spawn: { x: 1.5, y: 6.5 },
    look: {
      floor: 'own', ambient: 0x82727a, vignette: 0.4, lip: { left: 0x1e1712, right: 0x140f0b },
      playerLight: { color: 0xffe2c0, radius: 210, intensity: 0.6 },
      landmark: 'the lit dance floor, under a ball of bottle caps',
    },
    frame: frameOf(12, 8, 200),
    preload: (scene) => Bar.preload(scene),
    build: (scene) => fill(new Bar(), scene),
  },
  den: {
    id: 'den', name: 'SHELTER BLOCK C · MORE SOLID ROCK', w: 5, h: 4, wallH: 170, spawn: { x: 1.5, y: 1.5 },
    look: {
      floor: 'own', ambient: 0x5e5866, vignette: 0.55, lip: { left: 0x1e1712, right: 0x140f0b },
      playerLight: { color: 0xffe2c0, radius: 190, intensity: 0.5 },
      landmark: 'the brass tank: FRESH AIR. PRE-INCIDENT. ONE PUFF EACH.',
    },
    frame: frameOf(5, 4, 170),
    build: (scene) => fill(new Den(), scene),
  },
};
/** Every room by its id. The two off the plan can be asked for, but aren't in any list of rooms. */
export let ROOMS: Record<RoomId, RoomSpec> = { ...PLANNED.ROOMS };
for (const id of Object.keys(OFF_PLAN)) Object.defineProperty(ROOMS, id, { value: OFF_PLAN[id], enumerable: false });

/** The shared bunker has a plan of its own (src/homes/plan.ts), and rooms that aren't in any list: `made` says what they are, by their id.
 * Called once, before the game starts. */
export function replan(plan: Plan, more: Record<string, RoomSpec>, made: (id: RoomId) => RoomSpec | undefined) {
  const planned = layout({ ...ROOM_LIST, ...more }, plan);
  ({ PLACES, placeOf, sizeOf, linksOf, doorsOf, doorOn, planProblems, levelOf } = planned);
  ROOMS = new Proxy({ ...planned.ROOMS } as Record<RoomId, RoomSpec>, { has: (all, id) => id in all || made(String(id)) !== undefined, get: (all, id) => all[String(id)] ?? made(String(id)) });
}

export function roomFromUrl(): RoomSpec {
  const id = new URLSearchParams(location.search).get('room');
  if (id && id in OFF_PLAN) return ROOMS.mine; // nothing there but rocks
  return id && id in ROOMS ? ROOMS[id] : ROOMS.lobby;
}
