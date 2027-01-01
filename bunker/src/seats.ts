import type { Dir } from './actorTypes';
import type Phaser from 'phaser';

// Anywhere somebody can sit. A seat is where they sit and which way they look; a sofa or
// a bench has several. The figures have no drawings of their own for it: src/dweller.ts
// sits them down from the body they stand with.

export type Seat = {
  /** Where they sit, in tiles, and how high the seat is, in px. */
  x: number; y: number; z: number;
  face: Dir;
  /** Exposed SE lap and boots on a narrow, open bench. */
  openBench?: boolean;
  /** How far in front of them their shins hang, in tiles, along gx and gy. */
  knees: { x: number; y: number };
  /** Drawn at these depths: them, and their shins (behind a bench seen from the back). */
  depth: number; shins: number;
  /** The part of the furniture that stands in front of them (a back, seen from behind): shown while they sit. */
  over?: Phaser.GameObjects.Image;
  /** Its number in the room, where the furniture changes (src/homes). Left out: its place in the room's list. */
  n?: number;
  /** They lie down instead: only their head shows, on the pillow. Where their neck is, in world px, and how far round it is turned. */
  lie?: { x: number; y: number; angle: number };
  /** How far whoever sits there leans now, radians, to the right on the screen: the armchair goes back with them. */
  lean?: number;
};

/** The Lobby's waiting bench on the front edge, facing the cap door. */
export const BENCH = { gx: 8.6, gy: 11.36, w: 2.8, h: 0.44 };
const onBench = (x: number): Seat => ({ x, y: 11.56, z: 24, face: 'NE', knees: { x: 0, y: -0.3 }, depth: x + 11.95, shins: x + 11 });
export const BENCH_SEATS = [onBench(10), onBench(9.08), onBench(10.92)];
