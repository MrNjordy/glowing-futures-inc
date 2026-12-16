import { iso } from './iso';

// Every room is a setting: its size, how tall its walls are, where you start, what the
// HUD calls it, and which builder fills it. The scene does the rest (floor, player,
// walking, camera) the same way for all of them. ?room=lobby opens the Lobby; the
// Dormitory is the default.

export type RoomId = 'dormitory' | 'lobby';

export type RoomSpec = {
  id: RoomId;
  name: string;                  // the HUD's second line
  w: number;                     // tiles along the back-right wall (gx)
  h: number;                     // tiles along the back-left wall (gy)
  wallH: number;                 // wall height above the floor, in world px
  spawn: { x: number; y: number };
  ambient: number;               // Light2D ambient colour
  /** The most of the room the camera ever shows, in world px (it follows you inside it). */
  frame: { cx: number; cy: number; w: number; h: number };
};

/** The frame round a room: its floor and walls, with a margin. */
function frameOf(w: number, h: number, wallH: number, margin = 60) {
  const x0 = iso(0, h).x - margin, x1 = iso(w, 0).x + margin;
  const y0 = -wallH - margin, y1 = iso(w, h).y + margin;
  return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
}

export const ROOMS: Record<RoomId, RoomSpec> = {
  // The first room, kept exactly as it was: 10×10, the pack's walls, the camera frame it
  // has always had (1240×1060 round the room's middle).
  dormitory: {
    id: 'dormitory', name: 'SHELTER BLOCK C · DORMITORY', w: 10, h: 10, wallH: 153,
    spawn: { x: 5.5, y: 7.5 }, ambient: 0x7e7c78,
    frame: { cx: 0, cy: iso(5, 5).y - 70, w: 1240, h: 1060 },
  },
  // The main hall: bigger, with walls about three times his height for the door.
  lobby: {
    id: 'lobby', name: 'SHELTER BLOCK C · MAIN LOBBY', w: 14, h: 12, wallH: 300,
    spawn: { x: 5.2, y: 3.4 }, ambient: 0x9a948a,
    frame: frameOf(14, 12, 300),
  },
};

export function roomFromUrl(): RoomSpec {
  const id = new URLSearchParams(location.search).get('room');
  return id && id in ROOMS ? ROOMS[id as RoomId] : ROOMS.dormitory;
}

