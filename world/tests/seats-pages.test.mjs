// Sitting, in real pages (hidden Brave): every seat of every room, what the others see of it, and one to a seat. Run as
// two-browsers.test.mjs is. SHOTS keeps pictures.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { Case, DESK, inside, PHONE, SITE, sleep, state } from './browsers.mjs';
import { load } from './harness-more.mjs';

const { SEATS } = load('world/core/seats.js'), { ONLY: only, SHOTS } = process.env;
const until = async (f, what, ms = 12_000) => { let v; for (const end = Date.now() + ms; ;) { v = await f(); if (v) return v; assert.ok(Date.now() < end, 'never: ' + what); await sleep(50); } };
const about = (name, f) => test(name, { skip: only && !new RegExp(only).test(name) && 'not asked for' }, async () => { const c = new Case(); try { await c.start(); await f(c); } finally { await c.close(); } });
const go = async (p, x, y) => { assert.ok(await p.evaluate(([x, y]) => window.__bunker.walkTo({ x, y }), [x, y])); await until(async () => { const { at } = await state(p); return Math.hypot(at.x - x, at.y - y) < 0.55 && !await p.evaluate(() => window.__bunker.path.length); }, `at ${x}, ${y}`); }; // (in a tight corner he stops half a tile short, still in reach)
/** Which seat he has: on his own screen, for the world, and what his key does. */
const mine = (p) => p.evaluate(() => { const s = window.__bunker, n = window.__world.session; return { here: s.sat ? s.seats.indexOf(s.sat) : undefined, world: n.actors.get(n.self)?.seat, does: s.interact.near?.prompt() }; });
/** The others, as they are drawn here: on which seat, where their hips are on the screen, and all the pieces they are made of. */
const others = (p) => p.evaluate(() => [...window.__bunker.crew.guests].map(([id, g]) => { const d = g.actor, s = window.__bunker; return { id, here: g.here, seat: d?.seat ? s.seats.indexOf(d.seat) : undefined, faces: d?.facing, sits: !!d?.body.isCropped, lap: d?.parts.filter((q) => q.visible).length, top: d?.parts.every((q) => q.cameraFilter === d.body.cameraFilter), x: d?.body.x, y: d?.body.y, over: d?.seat?.over?.visible, walks: !!d?.walking }; }));
const press = (p) => p.keyboard.press('e');
/** Clicked from across the room: he walks there and sits down. */
const click = (p, n) => p.evaluate((n) => { const s = window.__bunker, was = s.seat; s.seat = s.seats[n]; const e = s.interact.list.find((e) => e.prompt() === 'E · Stand up'); s.seat = was; s.interact.activate(e); }, n);
const to = async (p, id) => { if ((await state(p)).room === id) return; await sleep(2100); await p.evaluate((id) => { history.replaceState({ room: id }, '', id === 'lobby' ? location.pathname : '?room=' + id); window.dispatchEvent(new PopStateEvent('popstate', { state: { room: id } })); }, id); await inside(p, id, 15_000); await sleep(400); };
const sits = async (p, n) => { await until(async () => { const m = await mine(p); return m.here === n && m.world === n; }, `on seat ${n}: ${JSON.stringify(await mine(p))}`); };

describe('sitting', { concurrency: 2, skip: !SITE && 'set WORLD_SITE to the shared build' }, () => {
  about('every seat of every room is what the world thinks it is, and everybody can have each of them, seen by the other', async (c) => {
    const [a, b] = await Promise.all([c.open('alice'), c.open('bob')]); await Promise.all([inside(a), inside(b)]); const moved = [];
    // (What is for sale in the Company Store is looked at first: shop-pages.test.mjs sits there.)
    for (const id of Object.keys(SEATS).filter((id) => id !== 'store')) {
      await Promise.all([to(a, id), to(b, id)]);
      const real = await a.evaluate(() => { const s = window.__bunker, r = (v) => Math.round(v * 1000) / 1000, sits = s.interact.list.filter((e) => e.prompt() === 'E · Sit down'); return s.seats.map((q) => { const e = sits.find((e) => { const was = s.seat; s.seat = q; const his = e.prompt() === 'E · Stand up'; s.seat = was; return his; }), { x, y } = e.spot(); return [r(x), r(y)]; }); });
      if (JSON.stringify(real) !== JSON.stringify(SEATS[id])) { moved.push(`${id}: ${JSON.stringify(real)}`); continue; }
      // All those that go by one spot: he takes one, she the next, and there's nothing left to press for her if there was only one.
      for (let i = 0; i < real.length;) {
        const n = real.filter((q) => String(q) === String(real[i])).length, [x, y] = real[i], group = Array.from({ length: n }, (_, k) => i + k); i += n;
        await Promise.all([go(a, x, y), go(b, x, y)]); await sleep(300); await a.evaluate(() => window.__bunker.interact.near?.name); assert.equal((await mine(a)).does, 'E · Sit down', `${id} ${x},${y}`); await press(a); const first = await until(async () => { const m = await mine(a); return m.here !== undefined && m.here === m.world && m; }, `${id}: sat down`); assert.ok(group.includes(first.here)); assert.equal(first.does, 'E · Stand up');
        const [seen] = await until(async () => { const o = await others(b); return o.length === 1 && o[0].seat === first.here && o; }, `${id}: seen on it`); assert.ok(seen.sits && seen.lap > 0 && seen.top, JSON.stringify(seen)); assert.ok(seen.over !== false, 'what is in front of him');
        const his = await a.evaluate(() => { const { body } = window.__bunker.roomDweller; return { x: body.x, y: body.y, faces: window.__bunker.roomDweller.facing }; }); assert.ok(Math.hypot(his.x - seen.x, his.y - seen.y) < 6, `${id}: in the same place on both screens ${JSON.stringify([his, seen])}`); assert.equal(seen.faces, his.faces);
        // (Two armchairs stand side by side: beside a taken one he is offered the other.)
        if (n === 1) { await press(b); await sleep(400); assert.notEqual((await mine(b)).here, first.here); if ((await mine(b)).here !== undefined) await press(b); } else { await press(b); const second = await until(async () => { const m = await mine(b); return m.here !== undefined && m.here === m.world && m; }, `${id}: she too`); assert.ok(group.includes(second.here) && second.here !== first.here); await until(async () => (await others(a))[0].seat === second.here, 'he sees her'); }
        if (SHOTS) await b.screenshot({ path: `${SHOTS}/seats-${id}-${first.here}.png` });
        // (On a fishing stool that key casts, and Escape gets him up.)
        await a.keyboard.press((await a.evaluate(() => document.documentElement.classList.contains('fishing'))) ? 'Escape' : 'e'); await until(async () => { const [o] = await others(b), m = await mine(a); return m.here === undefined && m.world === undefined && o.seat === undefined && !o.sits && o.lap === 0; }, `${id}: up again`); if (n > 1) { const [, still] = [0, await b.evaluate(() => { const { sat } = window.__bunker; return !sat.over || sat.over.visible; })]; assert.ok(still, `${id}: she still sits behind its back`); await press(b); await until(async () => (await mine(b)).world === undefined, 'she too'); }
      }
    }
    assert.deepEqual(moved, [], 'the seats have moved: this is how world/core/seats.ts should have it'); for (const p of [a, b]) assert.deepEqual(p.errors, []);
  });

  about('both for the same armchair on slow lines: one sits, the other is up again by himself; he walks off, leaves the room, loses his line, and it is free', async (c) => {
    const [a, b] = await Promise.all([c.open('alice', { line: { delay: 90 } }), c.open('bob', { size: PHONE, line: { delay: 90 } })]); await Promise.all([inside(a), inside(b)]); await Promise.all([to(a, 'pension'), to(b, 'pension')]);
    const chair = [7.5, 8.15], n = SEATS.pension.findIndex((q) => String(q) === String(chair)); await Promise.all([go(a, ...chair), go(b, ...chair)]); await sleep(400); assert.equal((await mine(b)).does, 'E · Sit down'); assert.equal(await b.evaluate(() => document.getElementById('act').textContent), 'Sit', 'the round button on a phone');
    await Promise.all([press(a), b.tap('#act')]); await until(async () => { const m = [await mine(a), await mine(b)]; return m.filter((q) => q.here === n && q.world === n).length === 1 && m.filter((q) => q.here === undefined && q.world === undefined).length === 1; }, 'one of the two'); const [has, not] = (await mine(a)).here === n ? [a, b] : [b, a];
    await sleep(600); assert.equal((await others(not))[0].seat, n); const kept = await not.evaluate((n) => window.__world.session.taken(n), n); assert.ok(kept);
    // He walks away with a key: up at once, seen walking and not sitting, and she can have it.
    await has.keyboard.down('s'); const seen = []; for (let i = 0; i < 24; i++) { seen.push((await others(not))[0]); await sleep(40); } await has.keyboard.up('s'); assert.ok(seen.some((o) => o.walks)); assert.ok(!seen.some((o) => o.walks && o.sits), 'never both'); await until(() => not.evaluate((n) => !window.__world.session.taken(n), n), 'free'); await click(not, n); await sits(not, n);
    // She takes the map to another room from her chair.
    await sleep(1500); await to(not, 'west'); assert.deepEqual([(await mine(not)).here, (await mine(not)).world], [undefined, undefined]); await until(async () => !(await others(has)).length, 'gone'); assert.equal(await has.evaluate((n) => window.__bunker.seats[n].over.visible, n), false, 'nothing of her is left on it');
    await click(has, n); await sits(has, n); await to(not, 'pension'); await until(async () => (await others(not))[0]?.seat === n, 'already sitting as she comes in');
    // His line goes for a moment: he still sits. For good: it is free.
    has.line.cut(); await sleep(300); await inside(has, 'pension'); await sits(has, n); assert.equal((await others(not))[0].seat, n); await has.close(); await until(async () => !(await others(not)).length, 'gone for good', 25_000); await click(not, n); await sits(not, n); assert.deepEqual(not.errors, []);
  });

  about('the page starts again: he stands by his seat. Reading the map he keeps it', async (c) => {
    const [a, b] = await Promise.all([c.open('alice', { size: DESK }), c.open('bob')]); await Promise.all([inside(a), inside(b)]); const [x, y] = SEATS.lobby[0]; await go(a, x, y); await sleep(300); await press(a); await until(async () => (await mine(a)).world !== undefined, 'sits');
    await a.reload({ waitUntil: 'commit' }); await inside(a); await until(async () => { const m = await mine(a), [o] = await others(b); return m.here === undefined && m.world === undefined && o?.seat === undefined; }, 'stands'); const { at } = await state(a); assert.ok(Math.hypot(at.x - x, at.y - y) < 0.1); await sleep(400); await press(a); await until(async () => (await mine(a)).world !== undefined, 'sits again');
    await a.click('#map-btn'); await sleep(700); assert.notEqual((await mine(a)).world, undefined, 'reading the map, he sits'); await a.keyboard.press('Escape'); await sleep(400); assert.notEqual((await mine(a)).here, undefined); for (const p of [a, b]) assert.deepEqual(p.errors, []);
  });
});
