import type { Dir } from '../actorTypes';
import { facing } from '../dweller';
import { HH, HW } from '../iso';
import type { Seat } from '../seats';
import { MACHINE, STOOL } from './things';

// Where somebody can fish: on one of the two stools, or standing anywhere along the railing. A stand says where
// he is, where the rod is in his hands and where the line goes in. All in tiles, `z` px above the floor.
//
// The first stool is west of the pool, the second north of it: the same, seen in a mirror. Keep clear: the staff's
// way, along y = 4 and from (3, 4) to the west door; the warm bench's spot (1.5, 9.9); "Look in", at (10.6, 7.2).

export type Spot = { gx: number; gy: number; z?: number };
type Pt = { x: number; y: number };
export type Stand = {
  him: Pt; face: Dir;
  /** The rod: its butt and its tip. The float: where it lands, about, and where it comes out. */
  butt: Spot; tip: Spot; out: Spot; in: Spot;
  /** What the rod and the catch on it are drawn at. */
  rod: number; catch: number;
  /** The machine is in reach: the catch goes onto its tray. Else it hangs from the rod, and the machine has a look from there. */
  tray: boolean;
};
export type Stool = { seat: Seat; spot: Pt; stand: Stand; stool: Spot; bucket: Spot; bracket: Spot; laid: { butt: Spot; tip: Spot }; mirrored: boolean };

/** The pool's middle, and the inspection machine. */
const MID = { x: 7.3, y: 8 };
export const MACHINE_AT = { gx: 4.3, gy: 10.05 };

const WEST: Stool = {
  // (South enough that the crane's arm passes over his head, not across it.)
  stool: { gx: 4.24, gy: 8.62 }, bucket: { gx: 4.94, gy: 9.58 }, bracket: { gx: 4.98, gy: 9.1 }, spot: { x: 3.55, y: 8.9 }, mirrored: false,
  seat: { x: 4.52, y: 8.9, z: STOOL.z, face: 'SE', openBench: true, knees: { x: 0.32, y: 0 }, depth: 13.44, shins: 13.43 },
  laid: { butt: { gx: 4.64, gy: 9.24, z: 16 }, tip: { gx: 5.95, gy: 8.85, z: 160 } },
  stand: { him: { x: 4.52, y: 8.9 }, face: 'SE', butt: { gx: 4.66, gy: 9.06, z: 42 }, tip: { gx: 6.1, gy: 8.45, z: 146 }, out: { gx: 6.5, gy: 8.35 }, in: { gx: 5.6, gy: 8.9 }, rod: 15.2, catch: 15.22, tray: true },
};
/**
 * The same place on the other side of the pool's upright: left is right.
 * (Marked pure below, so that a build without fishing leaves the second stool out too.)
 */
const across = (p: Spot): Spot => ({ gx: MID.x + p.gy - MID.y, gy: MID.y + p.gx - MID.x, z: p.z });
const over = (p: Pt): Pt => ({ x: MID.x + p.y - MID.y, y: MID.y + p.x - MID.x });
const NORTH: Stool = /* @__PURE__ */ (() => ({
  stool: across(WEST.stool), bucket: across(WEST.bucket), bracket: across(WEST.bracket), mirrored: true,
  spot: { x: 8.15, y: 4.6 }, // (beside the staff's way, not on it)
  seat: { ...over(WEST.seat), z: STOOL.z, face: 'SW', knees: { x: 0, y: 0.32 }, depth: WEST.seat.depth, shins: WEST.seat.shins },
  laid: { butt: across(WEST.laid.butt), tip: across(WEST.laid.tip) },
  stand: { ...WEST.stand, him: over(WEST.stand.him), face: 'SW', butt: across(WEST.stand.butt), tip: across(WEST.stand.tip), out: across(WEST.stand.out), in: across(WEST.stand.in), tray: false },
}))();
export const STOOLS = [WEST, NORTH];

/** How near the railing he has to be (tiles from the pool's middle), and where he then stands. */
const NEAR = 3.5, AT = 3.05;
/** Not here: other things to use are. */
const TAKEN = [{ x: 10.6, y: 7.2, r: 0.9 }, { ...WEST.spot, r: 0.8 }, { ...NORTH.spot, r: 0.8 }];

/** Somewhere to stand and fish from here, if he's at the railing and nothing is in the way. `blocked`: whether he can't stand at a point. */
export function standAt(me: Pt, blocked: (p: Pt) => boolean): Stand | undefined {
  const far = Math.hypot(me.x - MID.x, me.y - MID.y);
  if (far > NEAR || TAKEN.some((t) => Math.hypot(me.x - t.x, me.y - t.y) < t.r)) return;
  const u = { x: (MID.x - me.x) / far, y: (MID.y - me.y) / far }, r = Math.min(far, AT), him = { x: MID.x - u.x * r, y: MID.y - u.y * r };
  if (blocked(him)) return;
  // Which way that is on the screen; `away`: with his back to us, and the rod beside him rather than behind his head.
  const sx = (u.x - u.y) * HW, sy = (u.x + u.y) * HH, away = Math.max(0, -sy / Math.hypot(sx, sy));
  const side = (sx < -4 ? -1 : 1) * (-u.y - u.x < 0 ? -1 : 1), lean = 0.5 + 0.45 * away;
  const at = (ahead: number, beside: number, z?: number): Spot => ({ gx: him.x + u.x * ahead - u.y * side * beside, gy: him.y + u.y * ahead + u.x * side * beside, z });
  const depth = him.x + him.y, rod = away > 0.25 ? depth - 0.02 : Math.max(15.2, depth + 0.02);
  return {
    him, face: facing(sx, sy), butt: at(0.18, 0.14 + 0.14 * away, 44), tip: at(1.6, lean, 148), out: at(2.05 + 0.75 * away, lean * 0.8), in: at(r - 1.92, 0.12), rod, catch: Math.max(rod, depth) + 0.02,
    tray: Math.hypot(him.x - MACHINE_AT.gx - MACHINE.w / 2, him.y - MACHINE_AT.gy - MACHINE.h / 2) < 2.3,
  };
}
