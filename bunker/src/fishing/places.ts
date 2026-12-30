// Where the pool is, and where somebody can fish at it. Numbers alone, in tiles: the page draws by them
// (stands.ts), and the shared bunker's server goes by them (world/core/angling.ts).

type Pt = { x: number; y: number };

/** The pool's middle, and the inspection machine. */
export const MID = { x: 7.3, y: 8 };
export const MACHINE_AT = { gx: 4.3, gy: 10.05 };
/** Where he sits down on each of the two stools from. */
export const BY_STOOL: readonly Pt[] = [{ x: 3.55, y: 8.9 }, { x: 8.15, y: 4.6 }]; // (the second beside the staff's way, not on it)
/** How near the railing he has to be to stand and fish (from the pool's middle), and how far apart two of them stand. */
export const NEAR = 3.5, APART = 0.85;
/** Not here: other things to use are. */
const TAKEN: readonly (Pt & { r: number })[] = [{ x: 10.6, y: 7.2, r: 0.9 }, { x: 3.55, y: 8.9, r: 0.8 }, { x: 8.15, y: 4.6, r: 0.8 }];

/** Whether he can fish from where he stands, as far as the pool goes. */
export const atRailing = (p: Pt) => Math.hypot(p.x - MID.x, p.y - MID.y) <= NEAR && !TAKEN.some((t) => Math.hypot(p.x - t.x, p.y - t.y) < t.r);
