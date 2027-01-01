// Somebody's own room, the wing it is in and their things, in real pages (hidden Brave): by mouse and by thumb, and what the others see of
// it. Run as two-browsers.test.mjs is. SHOTS keeps pictures.
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { describe, test } from 'node:test';
import { Case, DESK, inside, PHONE, SITE, sleep, state } from './browsers.mjs';
import { load } from './harness-more.mjs';

const { trouble } = load('bunker/src/homes/pieces.js'), { ONLY: only, SHOTS } = process.env;
/** What stands in a broom cupboard that nobody has touched. */
const FIRST = [['bunk', 0, 2.5, 1], ['lamp', 0, 0, 0], ['chair', 4.5, 1.5, 0], ['rug', 2, 2, 0], ['shelf', 3, 0, 0], ['tank', 1.5, 0, 0]].map(([what, x, y, turn], i) => ({ id: i + 1, what, x, y, turn }));
const until = async (f, what, ms = 12_000) => { let v; for (const end = Date.now() + ms; ;) { v = await f(); if (v) return v; assert.ok(Date.now() < end, 'never: ' + what); await sleep(50); } };
const about = (name, f) => test(name, { skip: only && !new RegExp(only).test(name) && 'not asked for' }, async () => { const c = new Case(); try { await c.start(); await f(c); } finally { await c.close(); } });
const shot = (p, n) => SHOTS && p.screenshot({ path: `${SHOTS}/homes-${n}.png` });
const clean = (...pages) => { for (const p of pages) assert.deepEqual(p.errors, []); };

// ---------- in the page ----------
/** The first one in has room 1, so he is in before anybody else sets off. */
const come = async (c, [who, how], ...rest) => { const a = await c.open(who, how); await inside(a); return [a, ...await Promise.all(rest.map(async (r) => { const p = await c.open(...r); await inside(p); return p; }))]; };
/** As if clicked: he walks there and does it. */
const use = (p, name) => p.evaluate((name) => { const s = window.__bunker, e = s.interact.list.find((x) => x.name === name); s.interact.activate(e); }, name);
/** Through that door, at the first click. */
const through = async (p, name, room) => { await until(() => p.evaluate((name) => window.__bunker.interact.list.some((x) => x.name === name), name), name); await use(p, name); await inside(p, room, 12_000).catch(async () => assert.fail(`not through ${name}: ${JSON.stringify(await state(p))}`)); };
const prompt = (p) => p.evaluate(() => window.__bunker.interact.near?.prompt());
/** What stands in the room, for the world and as it is drawn. */
const stands = (p) => p.evaluate(() => (window.__world.session.homes.view?.pieces ?? []).map((q) => `${q.what} ${q.x},${q.y} ${q.turn}`).sort());
const has = (p, ...all) => until(async () => { const s = await stands(p); return all.every((a) => s.includes(a)); }, `${all.join(' and ')}`);
const seat = (p) => p.evaluate(() => { const s = window.__bunker, n = window.__world.session; return { here: s.sat?.n, world: n.actors.get(n.self)?.seat }; });
const others = (p) => p.evaluate(() => [...window.__bunker.crew.guests].map(([, g]) => ({ seat: g.actor?.seat?.n, lies: g.actor?.abed })));
const press = (p, w) => p.locator('#things-view button', { hasText: w }).first().click();
const says = (p) => p.evaluate(() => document.querySelector('.hm-says')?.innerText.split('\n')[0]);
const tabs = (p) => p.locator('#things-view .tab b').allInnerTexts();

/** Where a spot of the floor is on the page, `up` px above it. */
const at = (p, [x, y], up = 0) => p.evaluate(([x, y, up]) => { const c = window.__bunker.cameras.main, v = c.worldView; return [((x - y) * 55.25 - v.x) * c.zoom, ((x + y) * 39.25 - up - v.y) * c.zoom]; }, [x, y, up]);
const mouse = async (p) => ({ lift: 0, down: async (q) => { await p.mouse.move(...q); await p.mouse.down(); }, move: (q) => p.mouse.move(...q, { steps: 6 }), up: () => p.mouse.up() });
/** (A piece hangs above the thumb, or he couldn't see it.) */
const thumb = async (p) => {
  const c = await p.context().newCDPSession(p), send = (type, q) => c.send('Input.dispatchTouchEvent', { type, touchPoints: q ? [{ x: q[0], y: q[1], id: 1 }] : [] }); let last;
  return { lift: 58, down: (q) => { last = q; return send('touchStart', q); }, move: async (q) => { for (let i = 1; i <= 6; i++) await send('touchMove', [last[0] + (q[0] - last[0]) * i / 6, last[1] + (q[1] - last[1]) * i / 6]); last = q; }, up: () => send('touchEnd') };
};
const arrange = async (p) => { await p.locator('#arrange-btn').click(); await until(() => p.evaluate(() => document.documentElement.classList.contains('arranging') && window.__bunker.hold), 'arranging'); await until(() => p.evaluate(async () => { const s = window.__bunker, c = s.cameras.main, eye = () => [c.scrollX, c.scrollY, c.zoom * 500], was = eye(); for (let n = s.game.loop.frame + 8; s.game.loop.frame < n;) await new Promise((ok) => requestAnimationFrame(ok)); return eye().every((v, i) => Math.abs(v - was[i]) < 0.05); }), 'the room standing still'); };
/** From one spot to another, and what the plate says before it is let go. */
const drag = async (p, h, from, to, up, n) => { await h.down(await at(p, from, up)); const [x, y] = await at(p, to, up); await h.move([x, y + h.lift]); await sleep(300); const said = await says(p); if (n) await shot(p, n); await h.up(); return said; };
const tool = (p, w) => p.locator('.hm-tool', { hasText: w }).click();

// ---------- in the world ----------
/** What a file says of somebody's room, for a world that isn't running. */
const row = (c, f) => { const db = new DatabaseSync(c.data); try { return db.prepare('SELECT key, data FROM people').all().map(({ key, data }) => { const d = JSON.parse(data); if (f) { f(d); db.prepare('UPDATE people SET data = ? WHERE key = ?').run(JSON.stringify(d), key); } return d; }); } finally { db.close(); } };
/** Starts again with these in everybody's inventory. */
const stocked = async (c, fish) => {
  await inside(await c.open('alice', { path: 'room=wing-1' })); await sleep(300); await c.kill('SIGTERM');
  row(c, (d) => { const things = d.home.things ?? { next: 7, all: structuredClone(FIRST) }; for (const [what, cm] of fish) things.all.push({ id: things.next++, what, mm: Math.round(cm * 10) }); d.home = { ...d.home, things }; }); await c.start({ data: c.data });
};

describe('a room of one\'s own', { concurrency: 2, skip: !SITE && 'set WORLD_SITE to the shared build' }, () => {
  about('from the Lobby through the east door to his own door and in, and out again; somebody else finds him in the directory, and a visitor may look too', async (c) => {
    const [a, b, v] = await come(c, ['alice'], ['bob', { size: PHONE }], ['carol']);
    await through(a, 'Residential Wing', 'wing-1'); await through(a, 'No. 01', 'home-1'); assert.equal((await stands(a)).length, 6);
    assert.equal(new URL(a.url()).searchParams.get('room'), 'home-1'); await until(async () => /Go out/.test(await prompt(a)), 'at his door'); await a.keyboard.press('e'); await inside(a, 'wing-1'); { const { at: q } = await state(a); assert.ok(Math.hypot(q.x - 1.2, q.y - 0.75) < 2.2, `in front of his own door: ${JSON.stringify(q)}`); }
    // The name is on the door only once he says so.
    await a.locator('#things-btn').click(); await press(a, 'Furniture'); const sw = a.locator('#things-view .switch'); assert.equal(await sw.innerText(), 'Show my name on my door. Everybody can read it, and it can lead to your wallet.'); assert.equal(await sw.getAttribute('aria-checked'), 'false');
    await b.locator('#map-btn').click(); await b.locator('#map-view .place.open', { hasText: /residential/i }).tap(); await inside(b, 'wing-1'); const names = () => b.evaluate(() => window.__world.session.homes.wing?.doors.map((d) => d.name ?? null)); assert.deepEqual(await names(), [null, null]);
    await sw.click(); await until(async () => (await names())?.[0] === 'Alice', 'his name on his door'); await shot(b, 'wing-phone'); await a.keyboard.press('Escape');
    // By his name, on the board at the start of the wing. By number for a visitor, who has no room and no inventory.
    await use(b, 'Who lives where'); await until(() => b.locator('#homes-list').isVisible(), 'the directory'); await until(() => b.locator('#homes-list .row', { hasText: 'Alice' }).count(), 'his name'); await b.locator('#homes-list input').fill('ali'); await shot(b, 'directory-phone'); await b.locator('#homes-list .row', { hasText: 'Alice' }).tap(); await inside(b, 'home-1');
    assert.equal(await b.locator('#arrange-btn:not([hidden])').count(), 0, 'nothing to arrange in somebody else\'s'); assert.equal(await v.locator('#things-btn').isHidden(), true); await v.evaluate(() => { history.replaceState({ room: 'home-1' }, '', '?room=home-1'); window.dispatchEvent(new PopStateEvent('popstate', { state: { room: 'home-1' } })); }); await inside(v, 'home-1'); assert.equal((await stands(v)).length, 6); assert.equal(await v.locator('#arrange-btn:not([hidden])').count(), 0);
    // Home by the map, from anywhere.
    await b.locator('#map-btn').click(); assert.match(await b.locator('#map-view .place.here').innerText(), /RESIDENTIAL WING/i); await b.locator('#map-view .mine').tap(); await inside(b, 'home-2'); assert.equal(await b.locator('#arrange-btn:not([hidden])').count(), 1); await a.locator('#map-btn').click(); assert.equal(await v.locator('#map-view .mine').count(), 0); clean(a, b, v);
  });

  about('out of the room at the first click on its door, from anywhere in it, by mouse and by thumb', async (c) => {
    const [a, b] = await come(c, ['alice', { path: 'room=home-1' }], ['bob', { size: PHONE, path: 'room=home-2' }]);
    const door = (p) => p.evaluate(() => { const s = window.__bunker, d = s.interact.list.find((x) => x.name === 'Residential Wing').shapes[0].getBounds(), c = s.cameras.main, v = c.worldView; return [(d.centerX - v.x) * c.zoom, (d.centerY - v.y) * c.zoom]; });
    const still = (p) => until(() => p.evaluate(async () => { const c = window.__bunker.cameras.main, was = [c.scrollX, c.scrollY]; await new Promise((ok) => setTimeout(ok, 120)); return !window.__bunker.path.length && Math.hypot(c.scrollX - was[0], c.scrollY - was[1]) < 0.5; }), 'standing still');
    const walk = (x, y) => (p) => p.evaluate(([x, y]) => { window.__bunker.walkTo({ x, y }); }, [x, y]), sit = (n) => async (p) => { await use(p, n); await until(async () => (await seat(p)).world !== undefined, n); };
    await Promise.all([[a, 1, (q) => a.mouse.click(...q)], [b, 2, (q) => b.touchscreen.tap(...q)]].map(async ([p, n, click]) => {
      for (const [from, get] of [['the middle', walk(3, 3)], ['the tank', walk(2, 0.95)], ['the shelf', walk(3.6, 1)], ['the chair', sit('Canteen Chair')], ['the bed', sit('Company Bunk')]]) {
        await get(p); await still(p); await click(await door(p)); await inside(p, 'wing-1', 9000).catch(async () => assert.fail(`${n}, from ${from}: ${JSON.stringify(await state(p))}`)); await through(p, `No. 0${n}`, `home-${n}`);
      }
    })); clean(a, b);
  });

  for (const [how, size, hand] of [['by mouse', DESK, mouse], ['by thumb', PHONE, thumb]]) about(`arranging ${how}: moved, refused at the door, two that change places, two that can't, turned, put away and back; a guest sees it all, and it is still so after a restart`, async (c) => {
    let [p, g] = await come(c, ['alice', { size, path: 'room=home-1' }], ['bob', { path: 'room=home-1' }]); const h = await hand(p); await arrange(p);
    // Whatever the guest's page draws, it is never half of a swap: two pieces on one spot, or one gone.
    await g.evaluate(() => { const n = window.__world.session.homes; window.__saw = []; n.hears.add(() => window.__saw.push(JSON.stringify(n.view?.pieces ?? []))); });
    assert.equal(await drag(p, h, [4.75, 1.75], [2.75, 4.25], 30, `${how.slice(3)}-fits`), 'Fits here'); await Promise.all([has(p, 'chair 2.5,4 0'), has(g, 'chair 2.5,4 0')]); await drag(p, h, [2.75, 4.25], [4.75, 1.75], 30); await has(g, 'chair 4.5,1.5 0');
    const was = await stands(p); assert.equal(await drag(p, h, [.5, 3.5], [.5, 1.6], 32, `${how.slice(3)}-door`), 'Door blocked'); await sleep(400); assert.deepEqual(await stands(p), was, 'back where it was'); assert.equal(await p.evaluate(() => window.__bunker.hold), true);
    // Tank and shelf are the same size: exactly each other's place.
    assert.equal(await drag(p, h, [2, .25], [3.5, .3], 50, `${how.slice(3)}-swap`), 'Swap places'); await Promise.all([p, g].map((q) => has(q, 'shelf 1.5,0 0', 'tank 3,0 0')));
    // The lamp stands in the corner between the door and the shelf: there is no room for the bed there, so neither moves.
    { const now = await stands(p); assert.equal(await drag(p, h, [.5, 3.5], [.25, .25], 32, `${how.slice(3)}-no-swap`), 'They don’t fit in each other’s place'); await sleep(500); assert.deepEqual(await stands(p), now); }
    // Turned, all the way round: the bed in the middle.
    await drag(p, h, [.5, 3.5], [3, 3.5], 32); await until(async () => (await stands(p)).some((s) => /^bunk (?!0,)/.test(s)), 'the bed in the middle'); const bed = async (q) => (await stands(q)).find((s) => s.startsWith('bunk')), t0 = +(await bed(p)).at(-1);
    for (let i = 1; i <= 4; i++) { await tool(p, 'Turn'); await until(async () => +(await bed(p)).at(-1) === (t0 + i) % 4 && await bed(g) === await bed(p), `turned ${i}`); await shot(p, `${how.slice(3)}-turn-${i}`); }
    // Away, and back by a drag, away, and back by a tap.
    for (const by of ['drag', 'tap']) {
      await tool(p, 'Put away'); await until(async () => !await bed(g) && await p.locator('.kept button').count() === 1, 'put away'); const card = p.locator('.kept button').first();
      if (by === 'tap') await card.click(); else { const b = await card.boundingBox(); await h.down([b.x + 30, b.y + 30]); await h.move([b.x + 32, b.y - 60]); const [x, y] = await at(p, [3.5, 3.5], 0); await h.move([x, y]); await sleep(300); assert.equal(await says(p), 'Fits here'); await h.up(); }
      await until(async () => await bed(g) && await p.locator('.kept button').count() === 0, 'back by ' + by);
    }
    await tool(p, 'Done'); await until(() => p.evaluate(() => !window.__bunker.hold), 'done'); const end = await stands(p); assert.deepEqual((await stands(g)).sort(), [...end].sort());
    for (const s of await g.evaluate(() => window.__saw)) { const all = JSON.parse(s); assert.ok(all.length === 6 || all.length === 5, s); for (const q of all) assert.equal(trouble(q, all.filter((o) => o.id !== q.id), []), undefined, `never half: ${s}`); }
    clean(p, g);
    await c.kill('SIGKILL'); await c.start({ data: c.data }); p = await c.open('alice', { size, path: 'room=home-1' }); await inside(p); assert.deepEqual((await stands(p)).sort(), [...end].sort()); clean(p);
  });

  about('sitting and lying down, whichever way it is turned, seen by the other; whoever is in the bed that is moved is on their feet', async (c) => {
    const [a, b] = await come(c, ['alice', { path: 'room=home-1' }], ['bob', { size: PHONE, path: 'room=home-1' }]); const put = (q) => a.evaluate((q) => new Promise((ok) => { window.__world.session.homes.put(q, undefined, () => ok('no')); setTimeout(() => ok('yes'), 700); }), q);
    
    for (const turn of [0, 1, 2, 3]) {
      const [x, y] = turn % 2 ? [2.5, 2.5] : [2, 3]; await put({ id: 1, x, y, turn }); await put({ id: 3, x: 4.5, y: 1.5, turn }); await has(b, `chair 4.5,1.5 ${turn}`, `bunk ${x},${y} ${turn}`); await sleep(300);
      await use(a, 'Canteen Chair'); await use(b, 'Company Bunk'); await until(async () => (await seat(a)).world === 24 && (await seat(a)).here === 24, `on the chair, turned ${turn}`); await until(async () => (await seat(b)).world === 8 && (await seat(b)).here === 8, `in the bed, turned ${turn}`);
      await until(async () => (await others(a))[0]?.lies && (await others(b))[0]?.seat === 24, 'seen so by the other'); await sleep(250); await Promise.all([shot(a, `lies-${turn}`), shot(b, `sits-${turn}`)]);
      if (turn < 3) { await b.locator('#act').tap(); await a.keyboard.press('e'); await until(async () => (await seat(a)).world === undefined && (await seat(b)).world === undefined, 'up again'); await until(async () => !(await others(a))[0].lies && (await others(b))[0].seat === undefined, 'and seen so'); await sleep(300); }
    }
    // It is moved with somebody in it.
    await a.keyboard.press('e'); await until(async () => (await seat(a)).world === undefined, 'up'); await put({ id: 1, x: 0, y: 3, turn: 3 }); await has(b, 'bunk 0,3 3'); await until(async () => { const s = await seat(b); return s.here === undefined && s.world === undefined; }, 'on their feet'); await until(async () => !(await others(a))[0].lies, 'and seen so'); clean(a, b);
  });

  about('the inventory, on a computer and on a phone: into the tank, the other one back, let go only when asked twice; the Koi won\'t; a guest sees the tank and nothing else', async (c) => {
    await stocked(c, [['perch', 27.2], ['koi', 66], ['eel', 84.5], ['sardine', 11.4], ...Array.from({ length: 14 }, (_, i) => ['carp', 40 + i])]);
    const [p, v] = await Promise.all([c.open('alice', { size: DESK, path: 'room=home-1' }), c.open('carol', { path: 'room=home-1' })]); await Promise.all([inside(p), inside(v)]); const tank = (q) => q.evaluate(() => { const f = window.__world.session.homes.view?.pieces.find((x) => x.what === 'tank')?.fish?.[0]; return f && `${f.kind} ${f.cm}`; }), pick = (q, w) => q.locator('.card', { hasText: w }).click();
    await use(p, 'Small Glass Tank'); await until(() => p.locator('#things-view').isVisible(), 'open from the tank'); await until(async () => (await tabs(p))[0] === '18', 'eighteen fish'); assert.equal(await p.locator('#things-view .count').innerText(), '1 / 2'); assert.equal(await p.locator('.card').count(), 16); await p.getByLabel('Next page').click(); assert.equal(await p.locator('.card').count(), 2); await p.getByLabel('Previous page').click();
    await p.locator('#things-view select').selectOption('big'); await until(async () => /84\.5/.test(await p.locator('.card').first().innerText()), 'the biggest first'); await shot(p, 'inventory-desk'); await press(p, 'Put in tank'); await until(async () => await tank(v) === 'eel 84.5', 'seen by the guest'); assert.deepEqual(await tabs(p), ['17', '0', '0']);
    await pick(p, '66.0'); assert.equal(await p.locator('#things-view .hm-go').isDisabled(), true); assert.match(await p.locator('#things-view .hm-go').innerText(), /Needs a larger tank/i); await p.locator('#things-view select').selectOption('new'); await p.getByLabel('Next page').click(); await pick(p, '27.2'); await press(p, 'Put in tank'); await until(async () => await tank(v) === 'perch 27.2', 'the other one'); assert.deepEqual(await tabs(p), ['17', '0', '0'], 'one in, one out');
    await press(p, 'Take it out'); await until(async () => !await tank(v), 'empty'); assert.deepEqual(await tabs(p), ['18', '0', '0']);
    // The same employee on a phone: one has the room at a time, so there first.
    await p.locator('#things-view .hm-x').click(); await p.close(); const q = await c.open('alice', { size: PHONE, path: 'room=home-1' }); await until(async () => { if (await q.evaluate(() => window.__world?.session.phase === 'here').catch(() => false)) return true; await q.locator('#line button').click({ timeout: 300 }).catch(() => {}); }, 'on the phone', 25_000); await inside(q); await q.locator('#things-btn').tap(); await until(async () => (await tabs(q))[0] === '18', 'the same eighteen'); await shot(q, 'inventory-phone');
    { const box = await q.locator('#things-view .hm-go').boundingBox(), sheet = await q.locator('#things-view .hm-sheet').boundingBox(); assert.ok(box.y + box.height <= sheet.y + sheet.height, 'the big button without scrolling'); assert.ok(box.height >= 44); for (const b of await q.locator('#things-view button:visible').all()) { const r = await b.boundingBox(); assert.ok(r.height >= 43 && r.x >= 0 && r.x + r.width <= 390, `${await b.innerText()}: ${JSON.stringify(r)}`); } }
    await q.locator('#things-view select').selectOption('big'); await pick(q, '84.5'); await press(q, 'Let it go'); await sleep(400); assert.deepEqual(await tabs(q), ['18', '0', '0'], 'asked first'); await press(q, 'for good'); await until(async () => (await tabs(q))[0] === '17', 'gone'); await q.locator('#things-view .hm-x').tap(); await sleep(200);
    assert.equal(await v.evaluate(() => window.__world.session.homes.things), undefined, 'a guest is told nothing of what is put away'); clean(p, q, v);
    await q.close(); await sleep(300); await c.kill('SIGTERM'); const [{ home }] = row(c); assert.equal(home.things.all.filter((t) => t.mm).length, 17); assert.equal(new Set(home.things.all.map((t) => t.id)).size, 23);
  });

  about('away from home: the same inventory in every room, and the way home from it; with the line down nothing in it can be changed, and nothing is lost', async (c) => {
    await stocked(c, [['perch', 27.2]]); const p = await c.open('alice', { size: PHONE }); await inside(p); await p.locator('#things-btn').tap(); await until(async () => (await tabs(p))[0] === '1', 'one fish'); assert.match(await p.locator('#things-view .hm-go').innerText(), /Go to my room/i); await p.locator('#things-view .hm-go').tap(); await inside(p, 'home-1');
    await p.locator('#things-btn').tap(); await p.locator('#things-view .hm-go').waitFor(); p.line.off = true; p.line.cut(); await until(() => p.locator('#things-view .hm-go').isDisabled(), 'no button while the line is down'); p.line.off = false; await until(async () => !await p.locator('#things-view .hm-go').isDisabled(), 'the line is back', 25_000); await press(p, 'Put in tank');
    await until(async () => (await tabs(p))[0] === '0', 'in the tank'); await p.locator('#things-view .hm-x').tap();
    // Halfway through moving something.
    const h = await thumb(p); await arrange(p); const was = await stands(p); await h.down(await at(p, [4.75, 1.75], 30)); { const [x, y] = await at(p, [2.75, 4.25], 30); await h.move([x, y + 58]); } p.line.off = true; p.line.cut(); await sleep(300); await h.up(); await sleep(400); p.line.off = false; await inside(p, 'home-1').catch(() => {}); await until(() => p.evaluate(() => window.__world.session.phase === 'here' && window.__world.session.homes.view), 'back', 25_000);
    await sleep(800); const now = await stands(p), moved = was.map((s) => (s.startsWith('chair') ? 'chair 2.5,4 0' : s)); assert.ok([was, moved].some((w) => JSON.stringify([...w].sort()) === JSON.stringify([...now].sort())), `where it was, or where he let go: ${now}`); clean(p);
    await p.close(); await sleep(300); await c.kill('SIGTERM'); const [{ home }] = row(c); assert.equal(home.things.all.length, 7);
  });

  about('a full inventory: the card says the fish went back in the water', async (c) => {
    await stocked(c, Array.from({ length: 100 }, (_, i) => ['carp', 30 + i / 10])); const p = await c.open('alice', { path: 'room=reactor' }); await inside(p, 'reactor');
    await p.locator('#things-btn').click(); await until(async () => (await tabs(p))[0] === '100', 'a hundred'); assert.match(await p.locator('#things-view .note').innerText(), /100 of 100 fish/); await p.keyboard.press('Escape');
    await p.evaluate(() => { const s = window.__bunker, { railing } = s.content ?? {}; window.__world.session.fish.full = true; (railing ?? Object.values(s.content).find((x) => x?.panel?.inspected)).panel.inspected({ kind: 'carp', cm: 40, back: window.__world.session.fish.full }); });
    assert.match(await p.locator('.fish-card').innerText(), /Your inventory is full, so it went back in the water\./); clean(p);
  });
});
