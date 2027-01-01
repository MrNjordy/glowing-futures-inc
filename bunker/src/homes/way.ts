import type { Point } from './pieces';

const STEP = 0.25; // tiles
/** The way across a room of that size between what stands there, by quarters of a tile, then as straight as it will go: where the game's own way, tile by
 * tile (src/BunkerScene.ts), would find none. */
export function across(W: number, H: number, from: Point, to: Point, free: (x: number, y: number) => boolean): Point[] {
  const clear = (a: Point, b: Point) => { const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 0.08); for (let i = 1; i <= n; i++) if (!free(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n)) return false; return true; };
  if (!free(to.x, to.y)) return [];
  if (clear(from, to)) return [to];
  const cols = W / STEP + 1, rows = H / STEP + 1, at = (k: number): Point => ({ x: (k % cols) * STEP, y: Math.floor(k / cols) * STEP }), cost = new Map<number, number>(), back = new Map<number, number>(), open: number[] = [];
  for (let k = 0; k < cols * rows; k++) { const p = at(k), d = Math.hypot(p.x - from.x, p.y - from.y); if (d < 0.45 && free(p.x, p.y) && clear(from, p)) { cost.set(k, d); open.push(k); } }
  let end = -1;
  while (open.length) {
    let i = 0; for (let j = 1; j < open.length; j++) if (cost.get(open[j])! < cost.get(open[i])!) i = j;
    const k = open.splice(i, 1)[0], p = at(k); if (Math.hypot(p.x - to.x, p.y - to.y) < 0.45 && clear(p, to)) { end = k; break; }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const cx = (k % cols) + dx, cy = Math.floor(k / cols) + dy, n = cy * cols + cx, q = { x: cx * STEP, y: cy * STEP }, c = cost.get(k)! + Math.hypot(dx, dy);
      if (cx < 0 || cy < 0 || cx >= cols || cy >= rows || c >= (cost.get(n) ?? Infinity) || !free(q.x, q.y) || !clear(p, q)) continue;
      if (!cost.has(n)) open.push(n); cost.set(n, c); back.set(n, k);
    }
  }
  if (end < 0) return [];
  const all: Point[] = [to]; for (let k: number | undefined = end; k !== undefined; k = back.get(k)) all.unshift(at(k));
  const out: Point[] = []; let here = from;
  for (let i = 0; i < all.length;) { let j = all.length - 1; while (j > i && !clear(here, all[j])) j--; out.push(here = all[j]); i = j + 1; }
  return out;
}
