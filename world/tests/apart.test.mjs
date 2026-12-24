// Drawn beside each other: whoever is on the same spot as somebody else steps aside on the screen (bunker/src/net/apart.ts).
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const req = createRequire(new URL('../../bunker/package.json', import.meta.url)), { buildSync } = createRequire(req.resolve('vite'))('esbuild'), m = { exports: {} };
new Function('module', 'exports', buildSync({ entryPoints: [fileURLToPath(new URL('../../bunker/src/net/apart.ts', import.meta.url))], bundle: true, write: false, format: 'cjs' }).outputFiles[0].text)(m, m.exports);
const { Aside, NEAR } = m.exports, dt = 1 / 60, far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y), open = () => true;
/** Everybody along their own path; the least there was between any two as drawn, and the longest step one took on the screen. */
function play(paths, { free = open, ms = 4000, from = 0 } = {}) {
  const all = paths.map(() => new Aside()); let least = Infinity, jump = 0, was, at = [];
  for (let t = 0; t < ms; t += 1000 * dt) {
    at = []; paths.forEach((path, i) => { const p = path(t / 1000); at.push(i ? all[i].step(dt, p, at.map((q, k) => [String(k), q]), free) : p); });
    if (t >= from) for (let i = 0; i < at.length; i++) for (let k = 0; k < i; k++) least = Math.min(least, far(at[i], at[k]));
    if (was) at.forEach((p, i) => { if (i) jump = Math.max(jump, far(p, was[i])); }); was = at;
  }
  return { least, jump, at };
}
const still = (x, y) => () => ({ x, y }), walk = (x, y, vx, vy) => (t) => ({ x: x + vx * t, y: y + vy * t });

test('on one spot: beside each other in a moment, and nobody moves who needn\'t', () => {
  const two = play([still(5, 5), still(5, 5)], { from: 500 }); assert.ok(two.least > NEAR - 0.02, `${two.least}`); assert.deepEqual(two.at[0], { x: 5, y: 5 });
  const apart = play([still(5, 5), still(5.8, 5)]); assert.deepEqual(apart.at[1], { x: 5.8, y: 5 }); assert.ok(play([still(5, 5), still(5, 5), still(5.1, 5)], { from: 700 }).least > 0.5);
});

test('walking together, and straight through each other from any side: never as one, never a jump', () => {
  const both = play([walk(1, 1, 2, 2), walk(1.1, 1, 2, 2)], { from: 500 }); assert.ok(both.least > NEAR - 0.02, `${both.least}`);
  for (let a = 0; a < 16; a++) for (const v of [1.2, 3.4]) { const c = Math.cos(a * Math.PI / 8) * v, s = Math.sin(a * Math.PI / 8) * v, r = play([still(5, 5), walk(5 - c * 1.5, 5 - s * 1.5, c, s)]);
    assert.ok(r.least > 0.38, `${a} ${v}: ${r.least}`); assert.ok(r.jump < 0.17, `${a} ${v}: ${r.jump}`); assert.ok(far(r.at[1], { x: 5 + c * 2.5, y: 5 + s * 2.5 }) < 0.02, 'and back where they are'); }
  for (let a = 0; a < 8; a++) { const c = Math.cos(a * Math.PI / 4) * 3.4, s = Math.sin(a * Math.PI / 4) * 3.4, r = play([walk(5 + c * 1.5, 5 + s * 1.5, -c, -s), walk(5 - c * 1.5, 5 - s * 1.5, c, s)]); assert.ok(r.least > 0.3, `meeting ${a}: ${r.least}`); assert.ok(r.jump < 0.22, `${r.jump}`); }
});

test('in a doorway: beside each other inside it, or as far as there is room; never in the wall', () => {
  for (const half of [0.6, 0.5, 0.3, 0.1]) { const free = (p) => Math.abs(p.y - 5) <= half + 1e-9, seen = []; play([still(5, 5 - half * 0.9), still(5, 5 - half * 0.9)], { free: (p) => { const ok = free(p); if (ok) seen.push(p); return ok; } });
    const r = play([still(5, 5 - half * 0.9), still(5, 5 - half * 0.9)], { free, from: 500 }); assert.ok(free(r.at[1]), `${half}: ${r.at[1].y}`); if (half >= 0.5) assert.ok(r.least > 0.65, `${half}: ${r.least}`); }
});
