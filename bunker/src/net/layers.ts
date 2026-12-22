// Who is drawn in front of whom, when people stand on the same spot or as good as. A person is
// a body with a head just over it (src/dweller.ts, place): two that close would each have their
// head over both bodies, one figure made of two. So each keeps a layer to themselves.

const LAYER = 0.001; // tiles of depth: more than from a body to its head

/** Once a frame: the player first, who is never behind anyone on their spot, then everybody else in turn. */
export class Layers {
  private taken: number[] = [];

  start(me: number) { this.taken = [me]; }

  /** This depth if it's free, else just behind whoever has it. */
  take(depth: number) {
    for (let by: number | undefined; (by = this.taken.find((t) => Math.abs(t - depth) < LAYER)) !== undefined;) depth = by - LAYER * 1.01;
    this.taken.push(depth);
    return depth;
  }
}
