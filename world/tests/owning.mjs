// Employees who own something already, for the tests in real pages.
import { DatabaseSync } from 'node:sqlite';
import { inside, sleep } from './browsers.mjs';

/** What everybody finds in their room. */
const FIRST = [['bunk', 0, 2.5, 1], ['lamp', 0, 0, 0], ['chair', 4.5, 1.5, 0], ['rug', 2, 2, 0], ['shelf', 3, 0, 0], ['tank', 1.5, 0, 0]].map(([what, x, y, turn], i) => ({ id: i + 1, what, x, y, turn }));
/** Alice comes in once, the server stops, and starts again with what `give` changed in her record: her home, how to add a thing, and the whole of it. */
export async function owning(c, give) {
  await inside(await c.open('alice', { path: 'room=wing-1' })); await sleep(300); await c.kill('SIGTERM'); const db = new DatabaseSync(c.data);
  try { for (const { key, data } of db.prepare('SELECT key, data FROM people').all()) { const d = JSON.parse(data), things = d.home.things ?? { next: 7, all: structuredClone(FIRST) }; d.home = { ...d.home, things }; give(d.home, (what, more = {}) => { things.all.push({ id: things.next++, what, ...more }); }, d); db.prepare('UPDATE people SET data = ? WHERE key = ?').run(JSON.stringify(d), key); } } finally { db.close(); }
  await c.start({ data: c.data });
}
/** This page believes it is that day (since 1970, UTC): only what the store's platform shows goes by it. */
export const day = (p, d) => p.evaluate((d) => { Object.defineProperty(window.__world.session.fish, 'utc', { configurable: true, get: () => d * 86_400_000 + 64_800_000 }); }, d);
