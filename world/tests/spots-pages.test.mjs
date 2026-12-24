// Two people never look like one, in real pages (hidden Brave): coming in together, by the map and
// out of the lift, and on the very same spot. Run as two-browsers.test.mjs is. SHOTS keeps pictures.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { Case, DESK, inside, PHONE, SITE, sleep, state, watch } from './browsers.mjs';
import { load } from './harness-more.mjs';

const spots = load('world/core/spots.js'), { FURNITURE } = load('world/core/furniture.js'), { ONLY: only, SHOTS } = process.env;
const until = async (f, what, ms = 12_000) => { for (const end = Date.now() + ms; ;) { const v = await f(); if (v) return v; assert.ok(Date.now() < end, 'never: ' + what); await sleep(50); } };
const map = async (p, name) => { await p.click('#map-btn'); await p.click(`#map-view button.place:has-text("${name}")`); };
const ride = async (p, n) => { await p.evaluate(() => window.__bunker.interact.list.find((e) => e.name === 'Elevator').use()); await p.waitForSelector('#lift:not([hidden])'); await p.evaluate((n) => [...document.querySelectorAll('#lift .btn')].find((b) => b.querySelector('i').textContent === n).click(), n); };
const go = async (p, x, y) => { assert.ok(await p.evaluate(([x, y]) => window.__bunker.walkTo({ x, y }), [x, y])); let at; await until(async () => { ({ at } = await state(p)); return Math.hypot(at.x - x, at.y - y) < 0.3; }, `at ${x}, ${y}`).catch((e) => { throw new Error(`${e.message}, but at ${JSON.stringify(at)}`); }); };
/** Everybody on this page: from how deep to how deep each is drawn. */
const drawn = (p) => p.evaluate(() => { const s = window.__bunker, of = (d) => { const l = d.sprites.map((q) => q.depth); return [Math.min(...l), Math.max(...l)]; }; return { me: of(s.roomDweller), them: [...s.crew.guests.values()].filter((g) => g.actor).map((g) => of(g.actor)), staff: [...s.crew.staff.values()].filter((c) => c.at && c.actor).map((c) => of(c.actor)) }; });
const whole = async (p) => { const { me, them, staff } = await drawn(p), all = [me, ...them, ...staff].sort((a, b) => a[0] - b[0]); for (let i = 1; i < all.length; i++) assert.ok(all[i][0] > all[i - 1][1], `one between another's body and head: ${JSON.stringify(all)}`); return { me, them }; };
/** The two stand still, apart, each where the other sees them, and nothing had to be put right. */
const apart = async (a, b, room, name) => {
  await until(async () => { const [s, t] = [await state(a), await state(b)]; return [s, t].every((q) => q.room === room && q.world === room && !q.hold && !q.frozen && !q.fade && !q.ride && q.others.length === 1 && q.others[0].ready); }, 'both in ' + room, 20_000); await sleep(700);
  const [s, t] = [await state(a), await state(b)], far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y); assert.ok(far(s.at, t.at) >= 0.7, `${room}: ${JSON.stringify([s.at, t.at])}`);
  for (const [me, other] of [[s, t], [t, s]]) { assert.ok(far(me.at, me.pose) < 0.05, 'where the world has him'); assert.ok(far(me.others[0], other.at) < 0.05, 'and where the other sees him'); }
  for (const [p, n] of [[a, 'a'], [b, 'b']]) { await whole(p); assert.equal(await p.evaluate(() => window.__fixes?.length ?? 0), 0, 'put right'); if (SHOTS) await p.screenshot({ path: `${SHOTS}/spots-${name}-${room}-${n}.png` }); }
};
const about = (name, f) => test(name, { skip: only && !new RegExp(only).test(name) && 'not asked for' }, async () => { const c = new Case(); try { await c.start(); await f(c); } finally { await c.close(); } });

describe('two people, not one', { concurrency: 3, skip: !SITE && 'set WORLD_SITE to the shared build' }, () => {
  for (const [name, size, line] of [['desktop', DESK, {}], ['phone', PHONE, { delay: 100, jitter: 60 }]]) about(`together into the bunker, by the map, and both ways by the elevator: ${name}`, async (c) => {
    const [a, b] = await Promise.all([c.open('alice', { size, line }), c.open('bob', { size, line })]); await Promise.all([inside(a), inside(b)]); await apart(a, b, 'lobby', name + '-in'); await Promise.all([watch(a), watch(b)]);
    await Promise.all([map(a, 'MINE SHAFT'), map(b, 'MINE SHAFT')]); await apart(a, b, 'mine', name + '-map'); await sleep(2000); // (they stand beside the elevator)
    await Promise.all([ride(a, '0'), ride(b, '0')]); await apart(a, b, 'lobby', name + '-lift'); await sleep(2000);
    await Promise.all([ride(a, '1'), ride(b, '1')]); await apart(a, b, 'mine', name + '-lift'); for (const p of [a, b]) assert.deepEqual(p.errors, []);
  });

  about('on the very same spot: two whole people beside each other on both screens, though the world has them on it', async (c) => {
    const [a, b] = await Promise.all([c.open('alice'), c.open('bob')]); await Promise.all([inside(a), inside(b)]); await Promise.all([go(a, 12, 8), go(b, 12, 8)]); await sleep(500);
    for (const p of [a, b]) await p.evaluate(() => window.__bunker.place({ x: 12, y: 8 })); await sleep(900); const [s, t] = [await state(a), await state(b)]; assert.ok(Math.hypot(s.at.x - t.at.x, s.at.y - t.at.y) < 0.001, JSON.stringify([s.at, t.at]));
    for (const p of [a, b]) for (let i = 0; i < 20; i++) { await whole(p); const far = await p.evaluate(() => { const s = window.__bunker, [g] = s.crew.guests.values(); return [Math.hypot(g.drawn.x - s.here.x, g.drawn.y - s.here.y), Math.hypot(g.at.x - s.here.x, g.at.y - s.here.y)]; }); assert.ok(far[0] > 0.65 && far[1] < 0.01, JSON.stringify(far)); await sleep(30); }
    if (SHOTS) for (const [p, n] of [[a, 'a'], [b, 'b']]) await p.screenshot({ path: `${SHOTS}/spots-same-${n}.png` });
    // Past each other, very close, for a while: at no moment one between the body and the head of the other.
    const bad = (p) => p.evaluate(() => new Promise((ok) => { const g = window.__world.game, s = window.__bunker; let n = 0, wrong = 0; const look = () => { const m = s.roomDweller.sprites.map((q) => q.depth), o = [...s.crew.guests.values()][0]?.actor?.sprites.map((q) => q.depth); if (o && !(Math.min(...m) > Math.max(...o) || Math.min(...o) > Math.max(...m))) wrong++; if (++n === 240) { g.events.off('postrender', look); ok(wrong); } }; g.events.on('postrender', look); }));
    const walks = async () => { for (const [x, y] of [[13, 7], [12, 8], [11, 9], [12, 8]]) { await a.evaluate(([x, y]) => window.__bunker.walkTo({ x, y }), [x, y]); await sleep(900); } }; const [m, n] = await Promise.all([bad(a), bad(b), walks()]); assert.deepEqual([m, n], [0, 0]); for (const p of [a, b]) assert.deepEqual(p.errors, []);
  });

  about('every spot of every room: clear of the furniture, out of the doorways, and a way to walk from it; and the furniture is what the world thinks it is', async (c) => {
    const a = await c.open('alice'); await inside(a); const wrong = [], moved = [];
    for (const id of Object.keys(spots.SPOTS).sort((x) => (x === 'lobby' ? -1 : 0))) {
      if ((await state(a)).room !== id) { await sleep(2100); await a.evaluate((id) => { history.replaceState({ room: id }, '', id === 'lobby' ? location.pathname : '?room=' + id); window.dispatchEvent(new PopStateEvent('popstate', { state: { room: id } })); }, id); await inside(a, id, 15_000); await sleep(500); }
      const real = await a.evaluate(() => { const s = window.__bunker, d = s.content?.door?.solid, r = (v) => Math.round(v * 1000) / 1000; return s.solids.filter((q) => q !== d).map((q) => [r(q.x0), r(q.y0), r(q.x1), r(q.y1)]); });
      if (JSON.stringify(real) !== JSON.stringify(FURNITURE[id])) moved.push(`${id}: ${JSON.stringify(real)}`);
      for (const [what, l] of [['spot', spots.SPOTS[id]], ['out of the elevator', spots.OUT[id]]]) if (l) wrong.push(...(await a.evaluate((l) => { const s = window.__bunker; return l.filter(([x, y]) => s.doorway(x, y) || s.collides(x, y) || !s.segmentFree(l[0][0], l[0][1], x, y)); }, l)).map((p) => `${id}, ${what} ${p}`));
    } assert.deepEqual(moved, [], 'the furniture has moved: this is how world/core/furniture.ts should have it'); assert.deepEqual(wrong, [], 'something stands there now: change world/core/spots.ts'); assert.deepEqual(a.errors, []);
  });
});
