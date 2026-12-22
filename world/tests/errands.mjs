// Three of Doris's errands as two pages show them, against each other and the world, one room
// to a test file so that they run side by side. No browser and no network.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { store } from './harness-more.mjs';
import { Page, Street } from './page.mjs';

const breathe = () => new Promise((ok) => setImmediate(ok));
const go = async (s, ms, each) => { for (let left = ms; left > 0; left -= 50) { await breathe(); s.go(Math.min(50, left), each); } await breathe(); };
const until = async (s, what, ms = 10_000) => { for (let t = 0; !what(); t += 17) { assert.ok(t < ms, 'never: ' + what); await breathe(); s.go(1000 / 60); } };
const street = async (names, o = {}, kept = new store.MemoryStore()) => { const s = new Street(kept), pages = names.map((n) => Object.assign(new Page(s, n), o)); await until(s, () => pages.every((p) => p.at)); return [s, ...pages]; };
const CAST = ['bea', 'len', 'kit', 'doris', 'isotope'];
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const errands = (room) => describe('errands seen from the '+room, { concurrency: 1, timeout: 90_000 }, () => {
  for (const [name, o] of [['a good line', {}], ['100 ms each way and up to 60 more', { delay: 100, jitter: 60 }]])
    test(`three errands seen from the ${room}, on ${name}: two pages agree, and with the world`, async () => {
      const [s, a, b] = await street(['alice', 'bob'], o), hist = new Map(), seen = [new Map(), new Map()], worst = {}, runs = {}, open = {}; let held = 0, n = 0, trips = 0, compared = 0, waited = 0, was = true;
      if (room !== 'lobby') { const way = room === 'west' ? ['west'] : ['west', 'pension']; for (const to of way) { for (const p of [a, b]) p.through(to); await until(s, () => a.room === to && b.room === to); await go(s, 1500); } }
      s.passed = () => { const f = s.world.frame(room); hist.set(f.tick, new Map(f.actors.map((x) => [x.id, x]))); const d = f.actors.find((x) => x.id === 'doris'); if (room === 'lobby') { if (was && d && !d.home) trips++; was = !d || d.home; } };
      const look = () => [a, b].forEach((p, i) => { const t = Math.round(p.timeline.tick * 10) / 10; seen[i].set(t, new Map([...CAST.map((id) => [id, p.timeline.where(id)]), ['news', p.timeline.tick < p.timeline.newest]])); });
      await go(s, 1000); await go(s, 230_000, look); const ticks = [...hist.keys()].sort((x, y) => x - y);
      for (const [i, one] of seen.entries()) { let k = 0; for (const [t, all] of one) {
        while (ticks[k] <= t) k++; const p = hist.get(ticks[k - 1]), q = hist.get(ticks[k]); if (!p || !q) continue; const f = (t - ticks[k - 1]) / (ticks[k] - ticks[k - 1]);
        for (const id of CAST) {
          const w = all.get(id), u = p.get(id), v = q.get(id); 
          // Somebody too many, or missing: for how many ticks on end.
          for (const [what, on] of [['late', !u && !v && !!w], ['missing', !!u && !!v && !w]]) { const key = `${what} ${id} ${i}`; if (on) { open[key] ??= t; runs[key] = Math.max(runs[key] ?? 0, t - open[key]); } else delete open[key]; }
          if (!w || !u || !v) continue; n++;
          const d = far(w, { x: u.x + (v.x - u.x) * f, y: u.y + (v.y - u.y) * f }); if (d > (worst[id] ?? 0)) worst[id] = +d.toFixed(3);
        }
        const other = i === 0 && seen[1].get(t); if (other && !(all.get('news') && other.get('news'))) { waited++; continue; }
        // (A hair from a frame, a rounded tick can fall on either side of it.)
        if (other && Math.min(t - ticks[k - 1], ticks[k] - t) > 0.11) { compared++; for (const id of CAST) { const [x, y] = [all.get(id), other.get(id)]; assert.equal(!!x, !!y, `${id} on one page only at ${t}`); if (x) { assert.ok(far(x, y) < 0.01, `${id} at ${t}: ${JSON.stringify([x, y])} between ${ticks[k - 1]} and ${ticks[k]}`); assert.deepEqual([x.facing, x.busy, x.home, x.left], [y.facing, y.busy, y.home, y.left], `${id} at ${t}`); if (x.frame !== y.frame) assert.ok([1, 11].includes(Math.abs(x.frame - y.frame)), `${x.frame} ${y.frame}`); } } }
      }
        // With no news left, everybody stays exactly as the last frame had them.
        let before; for (const all of one.values()) { const now = all.get('news') ? undefined : JSON.stringify(CAST.map((id) => all.get(id))); if (now && before) { held++; assert.equal(now, before, 'moved without news'); } before = now; } }
      console.log(`  ${room}, ${name}: ${n} places, furthest from the world`, JSON.stringify(worst), room === 'lobby' ? `${trips} trips` : '', `; both pages at ${compared} moments, one waiting for news at ${waited}; still without news ${held}; ticks on end`, JSON.stringify(runs));
      for (const id of CAST) assert.ok((worst[id] ?? 0) <= 0.2, `${id} ${worst[id]}`); assert.ok(n > 1000 && compared > 1000 && waited < compared / 20); if (room === 'lobby') assert.ok(trips >= 2);
      // Here and gone when the picture gets there: never too many, or missing, for longer than from one frame to the next.
      for (const [k, ticks] of Object.entries(runs)) assert.ok(ticks <= 6.2, `${k}: ${ticks}`);
    });
});
