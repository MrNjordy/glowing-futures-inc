// The way a pretend person walks: straight if nothing is in the way, else round the furniture, as the game does.
import { presence } from './harness.mjs';

const STEP = 0.25;
const clear = (room, a, b) => { const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 0.05)); for (let i = 1; i <= n; i++) if (!presence.standable(room, { x: a.x + ((b.x - a.x) * i) / n, y: a.y + ((b.y - a.y) * i) / n })) return false; return true; };
/** Corners on the way from `a` to `b`, `b` last. If there is no way: straight there, for the world to refuse. */
export function route(room, a, b) {
  if (!presence.built(room) || !presence.standable(room, b) || clear(room, a, b)) return [b];
  const cells = [{ i: 0, j: 0, x: a.x, y: a.y }], seen = new Set(['0,0']);
  for (const c of cells) {
    if (clear(room, c, b)) {
      const way = [b]; let at = a, l = []; for (let q = c; q; q = q.from) l.unshift(q);
      const out = []; for (let i = 0; i < l.length - 1;) { let k = l.length - 1; while (k > i + 1 && !clear(room, at, l[k])) k--; at = l[k]; out.push({ x: at.x, y: at.y }); i = k; }
      return [...out, ...way];
    }
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const i = c.i + di, j = c.j + dj, q = { i, j, x: a.x + i * STEP, y: a.y + j * STEP, from: c };
      if (seen.has(`${i},${j}`) || !clear(room, c, q)) continue;
      seen.add(`${i},${j}`); cells.push(q);
    }
  }
  return [b];
}
