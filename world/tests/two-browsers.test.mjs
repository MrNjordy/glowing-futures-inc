// The shared bunker in real pages (hidden Brave), two at a time. Needs the shared build:
//   cd bunker && npx vite build -c vite.world.config.ts
//   WORLD_SITE=$PWD/../.runtime/world-build ../.runtime/node/bin/node --test ../world/tests/two-browsers.test.mjs
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { load } from './harness-more.mjs';
import { Case, DESK, inside, PHONE, SITE, sleep, state, watch } from './browsers.mjs';
import { WebSocket } from './sockets.mjs';

const { PROTOCOL } = load('world/protocol.js'), { SPOTS } = load('world/core/spots.js');
const near = (a, b, far = 0.05, what = '') => assert.ok(Math.hypot(a.x - b.x, a.y - b.y) <= far, `${what} ${JSON.stringify(a)} ${JSON.stringify(b)}`);
const until = async (f, what, ms = 10_000) => { for (const end = Date.now() + ms; ;) { const v = await f(); if (v) return v; assert.ok(Date.now() < end, 'never: ' + what); await sleep(40); } };
const phase = (p, want, ms) => until(async () => (await p.evaluate(() => window.__world?.session.phase)) === want, want, ms);
/** The screen, the address and the world agree, and he can walk. */
const sound = async (p, room) => { let s; for (let i = 0; i < 25; i++) { s = await state(p); if (s.room === room && s.world === room && !s.frozen && Math.hypot(s.at.x - s.pose.x, s.at.y - s.pose.y) <= 0.05) break; await sleep(100); } assert.deepEqual([s.room, s.world, s.url, s.frozen, s.fade, s.ride, s.hold, s.sign], [room, room, room, false, false, false, false, ''], JSON.stringify(s)); near(s.at, s.pose, 0.05, 'where he is'); assert.ok(!s.others.some((o) => o.id === s.self)); return s; };
const fixes = (p) => p.evaluate(() => window.__fixes.length);
const walk = (p, x, y) => p.evaluate(([x, y]) => window.__bunker.walkTo({ x, y }), [x, y]);
const clean = (...pages) => { for (const p of pages) assert.deepEqual(p.errors, []); };
const through = async (p, to) => { await p.waitForFunction((to) => { const s = window.__bunker; return !s.entering && s.beside.some((b) => b.id === to); }, to, { timeout: 15_000 }); assert.ok(await p.evaluate((to) => { const s = window.__bunker; return s.goThrough(s.doors.find((d) => d.link.to === to).link); }, to), 'a way to ' + to); await inside(p, to, 15_000); };
const ride = async (p, n) => { await p.evaluate(() => window.__bunker.interact.list.find((e) => e.name === 'Elevator').use()); await p.waitForSelector('#lift:not([hidden])'); await p.evaluate((n) => [...document.querySelectorAll('#lift .btn')].find((b) => b.querySelector('i').textContent === n).click(), n); };
const map = async (p, name) => { await p.click('#map-btn'); await p.click(`#map-view button.place:has-text("${name}")`); };
const level = (p) => p.evaluate(() => document.querySelector('#lift .btn.here i')?.textContent);
const only = process.env.ONLY;
const about = (name, f) => test(name, { skip: only && !new RegExp(only).test(name) && 'not asked for', timeout: 300_000 }, async () => { const c = new Case(); try { await c.start(); await f(c); } finally { await c.close(); } });

describe('two pages', { concurrency: 3, skip: !SITE && 'set WORLD_SITE to the shared build' }, () => {
  about('they see each other, each as everyone does', async (c) => {
    const [a, b] = await Promise.all([c.open('alice'), c.open('bob', { size: PHONE })]); await Promise.all([inside(a), inside(b)]);
    const worn = (p) => p.evaluate(() => { const s = window.__bunker, k = (d) => [d.body.texture.key, d.head.texture.key.replace(/^head-v1-[\d.]+/, ''), +d.body.scaleX.toFixed(2)]; return { me: k(s.roomDweller), them: [...s.crew.guests.values()].filter((g) => g.actor).map((g) => k(g.actor)), kind: window.__bunker.crew.team === undefined }; });
    await until(async () => (await worn(a)).them.length && (await worn(b)).them.length, 'both drawn'); const [x, y] = [await worn(a), await worn(b)];
    assert.deepEqual(x.me.slice(0, 2), y.them[0].slice(0, 2)); assert.deepEqual(y.me.slice(0, 2), x.them[0].slice(0, 2)); assert.notDeepEqual(x.me, y.me); assert.ok(x.me[0].startsWith('crew-') && y.me[0].startsWith('crew-')); assert.ok(x.kind && y.kind, 'no staff live in the page');
    // One Doris to talk to, at her desk or on her rounds: never two.
    assert.deepEqual(await a.evaluate(() => window.__bunker.interact.list.filter((e) => e.name === 'Doris' && e.available()).length), 1);
    await walk(a, 13, 8); await until(async () => { const { at } = await state(a); return Math.hypot(at.x - 13, at.y - 8) < 0.15; }, 'there'); await sleep(900); const [s, t] = [await sound(a, 'lobby'), await state(b)]; assert.deepEqual([s.others.length, t.others.length], [1, 1]); near(t.others[0], s.at); clean(a, b);
  });

  // The 22 ways through: the row from the Lobby to the Vault and back, the Residential Wing and the Company Store each way round, and the Mine's ring each way round.
  const TOURS = [[['west', 'pension', 'vault', 'pension', 'west', 'lobby', 'wing-1', 'store', 'lobby', 'store', 'wing-1', 'lobby'], ['=MINE SHAFT', 'rail', 'hydroponics', 'cooling', 'reactor', 'mine']], [['=MINE SHAFT', 'reactor', 'cooling', 'hydroponics', 'rail', 'mine']]];
  for (const [name, size, line] of [['desktop', DESK, {}], ['phone, 100 ms each way and jitter', PHONE, { delay: 100, jitter: 60 }]]) for (const [i, tours] of TOURS.entries()) about(`every doorway: ${name}, part ${i + 1}`, async (c) => {
    const [a, b] = await Promise.all([c.open('alice', { size, line }), c.open('bob', { size, line })]); await Promise.all([inside(a), inside(b)]); await Promise.all([watch(a), watch(b)]);
    const tour = async (p, rooms) => { let n = 0; for (const to of rooms) { if (to[0] === '=') { await map(p, to.slice(1)); await inside(p, undefined, 15_000); await sleep(600); continue; } await through(p, to); await sleep(line.delay ? 700 : 350); await until(async () => { const s = await state(p); return Math.hypot(s.at.x - s.pose.x, s.at.y - s.pose.y) < 0.02; }, 'stopped'); await sound(p, to); n++; } return n; };
    const ways = await a.evaluate(async () => window.__bunker.doors.map((d) => d.link.to)); assert.deepEqual(ways, ['west', 'wing-1', 'store']);
    const n = await Promise.all(tours.map((t, i) => tour([a, b][i], t))); assert.deepEqual(n, tours.map((t) => t.filter((r) => r[0] !== '=').length));
    assert.deepEqual([await fixes(a), await fixes(b)], [0, 0], JSON.stringify([await a.evaluate(() => [window.__fixes, window.__line]), await b.evaluate(() => [window.__fixes, window.__line]), c.log.slice(3)])); clean(a, b);
  });

  about('map, back, back during a fade, and the elevator both ways', async (c) => {
    const [a, b] = await Promise.all([c.open('alice', { line: { delay: 60 } }), c.open('bob')]); await Promise.all([inside(a), inside(b)]); await watch(a);
    await map(a, 'PENSION OFFICE'); await inside(a, 'pension'); await sleep(300); await sound(a, 'pension'); await until(async () => !(await state(b)).others.length, 'B sees nobody');
    // On to the Mine, and back before the screen has cleared: he's asked for the Lobby last, so that's where he ends.
    await map(a, 'MINE SHAFT'); await sleep(120); await a.evaluate(() => history.back()); await inside(a, 'lobby', 15_000); await sleep(300); const s = await sound(a, 'lobby'); const him = (await state(b)).at, [x, y] = SPOTS.lobby.find(([x, y]) => Math.hypot(x - him.x, y - him.y) >= 0.7); near(s.at, { x, y }, 0.1, 'as from the map, and not on top of Bob');
    await sleep(400); assert.ok(await walk(a, 18, 1.2)); await until(async () => { const r = await state(a); return Math.hypot(r.at.x - 18, r.at.y - 1.2) < 0.3; }, 'at the elevator'); await sleep(300); const from = await fixes(a);
    await ride(a, '1'); await inside(a, 'mine', 20_000); await sleep(300); near((await sound(a, 'mine')).at, { x: 14.5, y: 1.15 }); assert.equal(await level(a), '1');
    await ride(a, '0'); await inside(a, 'lobby', 20_000); await sleep(300); near((await sound(a, 'lobby')).at, { x: 18, y: 1.15 }); assert.equal(await fixes(a), from); await until(async () => (await state(b)).others.length === 1, 'back once'); clean(a, b);
  });

  about('what the world refuses: a jump, a door, the elevator, the map', async (c) => {
    const a = await c.open('alice', { line: { delay: 80 } }); await inside(a); await watch(a); await sleep(800); const was = (await state(a)).at;
    await a.evaluate(() => window.__bunker.place({ x: 17, y: 2.5 })); await until(() => fixes(a), 'put right'); await sleep(500); near((await sound(a, 'lobby')).at, was);
    // On screen he's in the doorway; the world knows he never got there.
    await a.waitForFunction(() => window.__bunker.beside.some((b) => b.id === 'west'), undefined, { timeout: 15_000 });
    await a.evaluate(() => { const s = window.__bunker, d = s.doors.find((q) => q.link.to === 'west'), l = d.link; d.clear; window.__was = s; const { at } = l.door; s.place({ x: -(l.gap / 2 + 0.2), y: at }); }); await until(async () => (await state(a)).world === 'lobby' && await a.evaluate(() => window.__bunker !== window.__was), 'the room changed'); await inside(a, 'lobby', 15_000); await sleep(600); near((await sound(a, 'lobby')).at, was);
    assert.ok(await walk(a, 11, 9)); await sleep(1200); near((await sound(a, 'lobby')).at, { x: 11, y: 9 }, 0.3);
    // A journey it has never heard of, by the lift and by the map: the page asks for real.
    await a.evaluate(() => { const n = window.__world.session, go = n.travel.bind(n); n.travel = (to, by) => go(window.__no ? 'nowhere' : to, by); window.__no = true; });
    await map(a, 'PENSION OFFICE'); await sleep(1200); await sound(a, 'lobby'); assert.ok(await walk(a, 18, 1.2)); await until(async () => (await state(a)).at.y < 1.4, 'at the elevator'); await sleep(400);
    await ride(a, '1'); await sleep(1500); await until(async () => { const s = await state(a); return s.room === 'lobby' && !s.hold && !s.ride && !s.frozen; }, 'out again', 20_000); await sleep(400); near((await sound(a, 'lobby')).at, { x: 18, y: 1.15 }, 0.3); assert.ok(await walk(a, 17, 3)); await sleep(1200); await sound(a, 'lobby'); clean(a);
  });

  about('the line cut for 5 seconds, then for 20', async (c) => {
    const [a, b] = await Promise.all([c.open('alice'), c.open('bob')]); await Promise.all([inside(a), inside(b)]); await through(a, 'west'); await sleep(800); const was = await sound(a, 'west');
    a.line.off = true; a.line.cut(); await phase(a, 'down'); await sleep(300); let s = await state(a); assert.equal(s.frozen, true); assert.match(s.sign, /line to Management is down\. Please hold\./);
    await a.keyboard.down('w'); await sleep(1200); await a.keyboard.up('w'); near((await state(a)).at, s.at, 0.001, 'standing still'); await a.click('#map-btn'); assert.equal(await a.isVisible('#map-view'), true); await a.click('#map-view button.place:has-text("LOBBY")'); await sleep(600); s = await state(a); assert.deepEqual([s.room, s.fade, s.url], ['west', false, 'west'], 'the map can be read, not used');
    await sleep(2300); a.line.off = false; await phase(a, 'here', 8000); await sleep(500); s = await sound(a, 'west'); assert.equal(s.self, was.self); near(s.at, was.at);
    await sleep(6000); a.line.off = true; a.line.cut(); await sleep(20_000); assert.equal((await state(b)).phase, 'here'); a.line.off = false; await phase(a, 'here', 14_000); await until(async () => /Connection restored\. Please report to the Lobby\./.test((await state(a)).sign), 'told', 3000); await inside(a, 'lobby', 15_000); await until(async () => (await state(b)).others.length === 1, 'one Alice'); await sleep(6500); await sound(a, 'lobby'); await sound(b, 'lobby'); clean(a, b);
  });

  about('silence, and a cut while a door is on its way', async (c) => {
    const [a, b] = await Promise.all([c.open('alice', { line: { delay: 100 } }), c.open('bob')]); await Promise.all([inside(a), inside(b)]); await watch(a); await sleep(500); const was = await state(a);
    a.line.silence(); await until(async () => /Please hold/.test((await state(a)).sign), 'the sign', 2500); await phase(a, 'down', 3000); await phase(a, 'here', 4000); await sleep(500); const s = await sound(a, 'lobby'); assert.equal(s.self, was.self); assert.equal((await state(b)).others.length, 1);
    for (const how of ['cut', 'silence']) { const from = (await state(a)).room, to = from === 'lobby' ? 'west' : 'lobby'; await a.waitForFunction((to) => window.__bunker.beside.some((q) => q.id === to) && !window.__bunker.entering, to, { timeout: 15_000 }); await a.evaluate((to) => { const q = window.__bunker; q.goThrough(q.doors.find((d) => d.link.to === to).link); }, to); await a.waitForFunction((to) => window.__bunker.room.id === to, to, { timeout: 15_000, polling: 5 }); a.line[how](); await phase(a, 'down', 5000); await phase(a, 'here', 9000); await sleep(1500); const q = await state(a); await sound(a, q.room); const x = q.at; await walk(a, x.x + 0.4, x.y + 0.1); await sleep(700); await sound(a, q.room); if (q.room !== 'lobby') { await through(a, 'lobby'); await sleep(500); } } clean(a, b);
  });

  about('the server is stopped, killed and started again: both back by themselves', async (c) => {
    const [a, b] = await Promise.all([c.open('alice'), c.open('bob')]); await Promise.all([inside(a), inside(b)]); const { port, data } = c;
    for (const signal of ['SIGTERM', 'SIGKILL']) { await through(a, 'west'); await sleep(600); await c.kill(signal); await Promise.all([phase(a, 'down', 6000), phase(b, 'down', 6000)]); await sleep(1000); await c.start({ data, port }); await Promise.all([phase(a, 'here', 12_000), phase(b, 'here', 12_000)]); await inside(a, 'lobby', 15_000); await sleep(7000); await sound(a, 'lobby'); await sound(b, 'lobby'); assert.equal((await state(b)).others.length, 1); } clean(a, b);
  });

  about('tabs: reload, a second one, a copy', async (c) => {
    const a = await c.open('alice'); await inside(a); await through(a, 'west'); await sleep(600); const was = await state(a), { ctx } = a, go = async (init) => { const p = await ctx.newPage(); p.errors = []; p.on('pageerror', (e) => p.errors.push(e.message)); if (init) await p.addInitScript(init); await p.goto(a.url()); return p; };
    await a.reload(); await inside(a, 'west'); await sleep(400); let s = await sound(a, 'west'); assert.equal(s.self, was.self, 'the same place after a reload'); near(s.at, was.at);
    const words = (p) => p.evaluate(() => document.getElementById('line')?.innerText ?? ''); const kept = await a.evaluate(() => JSON.stringify(Object.entries(sessionStorage)));
    // A copied tab has the secret too, and must not use it.
    const copy = await go(`if (!sessionStorage.length) for (const [k, v] of ${kept}) sessionStorage.setItem(k, v);`); await until(async () => /already on shift/.test(await words(copy)), 'asked'); await sleep(3000); assert.equal((await state(a)).phase, 'here');
    await copy.click('#line button'); await inside(copy, 'west'); await until(async () => /continues in another tab/.test((await state(a)).sign), 'told'); s = await state(copy); near(s.at, was.at); await sleep(30_000); assert.equal((await state(a)).phase, 'replaced'); assert.equal((await state(copy)).phase, 'here');
    await a.reload(); await until(async () => /already on shift/.test(await words(a)), 'asks after a reload'); assert.equal((await state(copy)).phase, 'here'); await a.click('#line button'); await inside(a, 'west'); assert.equal((await state(copy)).phase, 'replaced'); clean(copy); clean(a);
  });

  // What there is, less what is made once when first needed: Doris away from her desk (two objects, a bubble and a name), the cat, and
  // the lit outline of a colleague, one for each picture of them that was lit (src/interact.ts, solo too; they go with the room).
  // Those are counted apart: never more than there are pictures of the staff, in each room that is open.
  const things = (p) => p.evaluate(() => { window.__things = () => { const s = window.__bunker, k = s.crew, lit = (x) => x.startsWith('glow:'), keys = s.textures.getTextureKeys(), rooms = window.__world.game.scene.scenes.length, sheets = new Set([...k.staff.values()].filter((c) => c.ready).flatMap((c) => [c.actor.body, c.actor.head].map((o) => o.texture.key)));
    const of = [...new Set(keys.filter(lit).map((x) => x.split(':')[2]))].filter((x) => /^(crew|head)-/.test(x)), pictures = [...new Set([...sheets, ...of])].reduce((n, x) => n + (s.textures.exists(x) ? s.textures.get(x).frameTotal : 0), 0);
    return { textures: keys.filter((x) => !lit(x) && !x.startsWith('shared-doris')).length, objects: s.children.list.filter((o) => !lit(o.texture?.key ?? '')).length - (k.walker ? 2 : 0) - (k.cat ? 1 : 0), outlines: keys.filter((x) => lit(x) && /^(crew|head)-/.test(x.split(':')[2])).length, room: rooms * pictures,
      // Anything lit in a room that is gone, and rooms beyond the one he's in, those beside it and one on the way.
      strays: keys.filter((x) => lit(x) && !window.__world.game.scene.scenes.some((r) => r.sys.settings.key === x.split(':')[1])).length, spare: Math.max(0, rooms - 2 - s.doors.length) }; }; });
  about('fifty strangers in one long-lived room: nothing piles up', async (c) => {
    const a = await c.open('alice'); await inside(a); await things(a); const own = `127.0.0.1:${c.port}`; let n = 0;
    const visit = async (ms) => { const { ticket } = await (await fetch(`http://${own}/ticket`, { method: 'POST', headers: { origin: `http://${own}` }, body: '{}' })).json(), ws = new WebSocket(`ws://${own}/world`, { headers: { origin: `http://${own}` } }); n++;
      const pick = (k) => (n * 7 + k * 3) % 4; await new Promise((ok) => ws.on('open', ok)); ws.send(JSON.stringify({ type: 'hello', v: PROTOCOL, ticket, look: { skin: pick(1), fabric: n % 8, trim: n % 5, outfit: pick(2), boots: pick(3), hair: n % 8, face: n % 3 } }));
      const visit = await new Promise((ok) => ws.on('message', (d) => { const m = JSON.parse(d); if (m.type === 'placed') ok(m.visit); })); await sleep(ms); ws.send(JSON.stringify({ type: 'travel', seq: 1, visit, to: 'pension' })); await sleep(200); ws.close(); };
    const count = () => a.evaluate(() => { const s = window.__bunker, w = window.__world; return { ...window.__things(), anims: s.anims.anims.size, guests: s.crew.guests.size, looks: w.wardrobe.size, usable: s.interact.list.length - (s.crew.walker ? 1 : 0), tags: document.querySelectorAll('#hud *').length - (s.crew.walker ? 2 : 0) /* her bubble and her name */, load: s.load.listenerCount('loaderror'), scene: s.events.listenerCount('shutdown'), game: w.game.events.listenerCount('poststep') + w.game.events.listenerCount('prestep') }; });
    // (The server keeps a place for 15 s after somebody goes, and has 16: about one a second.)
    const some = async (k) => { const all = []; for (let i = 0; i < k; i++) { all.push(visit(700)); await sleep(1150); } await Promise.all(all); await until(async () => !(await count()).guests, 'all gone'); };
    await some(10); const first = await count(); await some(20); const mid = await count(); await some(20); const last = await count(); console.log('after 10, 30 and 50 strangers', JSON.stringify([first, mid, last]));
    assert.ok(last.looks <= 8); assert.ok(last.outlines <= last.room, `${last.outlines} ${last.room}`); for (const k of Object.keys(first)) if (k !== 'outlines' && k !== 'room') assert.ok(last[k] <= first[k] + (k === 'textures' ? 4 : 0) + (k === 'anims' ? 32 : 0), `${k}: ${first[k]} ${mid[k]} ${last[k]}`); clean(a);
  });

  about('fifty times through a doorway: nothing piles up', async (c) => {
    const [a, b] = await Promise.all([c.open('alice'), c.open('bob')]); await Promise.all([inside(a), inside(b)]);
    await Promise.all([things(a), things(b)]); const count = (p) => p.evaluate(() => { const w = window.__world, s = window.__bunker; return { scenes: w.game.scene.scenes.length, ...window.__things(), anims: s.anims.anims.size, looks: w.wardrobe.size, huds: document.querySelectorAll('.room-hud').length, steps: w.game.events.listenerCount('poststep') + w.game.events.listenerCount('prestep'), resize: s.scale.listenerCount('resize'), keys: w.game.input.events.listenerCount('process') }; });
    const trips = async (n) => { for (let i = 0; i < n; i++) { await through(a, 'west'); await through(a, 'lobby'); } await sleep(2500); return Promise.all([count(a), count(b)]); };
    const first = await trips(5), mid = await trips(10), last = await trips(10); console.log('after 10, 30 and 50 times through', JSON.stringify([first, mid, last]));
    for (const i of [0, 1]) assert.ok(last[i].outlines <= last[i].room, `${last[i].outlines} ${last[i].room}`); for (const i of [0, 1]) for (const k of Object.keys(first[i])) if (k !== 'outlines' && k !== 'room') assert.ok(last[i][k] <= first[i][k], `${k}: ${first[i][k]} ${mid[i][k]} ${last[i][k]}`); for (const x of [...first, ...mid, ...last]) assert.deepEqual([x.strays, x.spare], [0, 0], 'left over from a room that is gone'); await sound(a, 'lobby'); assert.equal((await state(b)).others.length, 1);
    // Far away, the Lobby and all that was lit in it go; so does the room he was in before.
    const rooms = () => a.evaluate(() => window.__world.game.scene.scenes.map((r) => r.sys.settings.key)), before = await rooms(); await map(a, 'Mine Shaft'); await inside(a, 'mine', 15_000); await sleep(1500); const after = await rooms(); assert.ok(!after.some((k) => before.includes(k)), `${before} ${after}`);
    assert.deepEqual(await a.evaluate((old) => window.__bunker.textures.getTextureKeys().filter((k) => k.startsWith('glow:') && old.includes(k.split(':')[1])), before), []); assert.equal((await count(a)).strays, 0); clean(a, b);
  });

  about('without the uniforms, and out of sight', async (c) => {
    const [a, b] = await Promise.all([c.open('alice'), c.open('bob', { size: PHONE })]); await Promise.all([inside(a), inside(b)]); clean(a, b);
    const d = await c.open('dave'); await d.waitForLoadState(); await d.route(/crew-.*\.webp/, (q) => q.abort()); await d.reload(); await inside(d); await until(async () => { const s = await state(d); return s.others.length === 2 && s.others.every((o) => o.ready); }, 'drawn all the same', 8000); if (process.env.SHOTS) await d.screenshot({ path: process.env.SHOTS + '/no-uniforms.png' });
    assert.equal(new Set(await d.evaluate(() => [...window.__bunker.crew.guests.values()].map((g) => g.actor.head.texture.key))).size, 2, 'still two faces'); clean(d);
    // Not refused but never answered: the room opens without them, late.
    await d.unroute(/crew-.*\.webp/); await d.route(/crew-.*\.webp/, () => {}); await d.reload(); await inside(d, 'lobby', 32_000); clean(d);
    const hide = (p, on) => p.evaluate((on) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => on }); document.dispatchEvent(new Event('visibilitychange')); }, on);
    await walk(a, 14, 9); await sleep(300); await hide(a, true); await sleep(250); const s = await b.evaluate(() => [...window.__world.session.actors.values()].filter((x) => x.kind === 'human' && x.id !== window.__world.session.self).some((x) => x.moving)); assert.equal(typeof s, 'boolean'); await hide(a, false); await sleep(2500); await sound(a, 'lobby'); clean(a, b);
  });

  about('a full building, and a page older than the server', async (c) => {
    const own = `127.0.0.1:${c.port}`, full = await Promise.all(Array.from({ length: 16 }, async () => { const { ticket } = await (await fetch(`http://${own}/ticket`, { method: 'POST', headers: { origin: `http://${own}` }, body: '{}' })).json(), ws = new WebSocket(`ws://${own}/world`, { headers: { origin: `http://${own}` } }); await new Promise((ok) => ws.on('open', ok)); ws.send(JSON.stringify({ type: 'hello', v: PROTOCOL, ticket, look: { skin: 1, fabric: 1, trim: 1, outfit: 1, boots: 1, hair: 1, face: 1 } })); await new Promise((ok) => ws.once('message', ok)); return ws; }));
    // Full: his own bunker, his number, and one line for it. A place that opens is offered, and only his click takes him in.
    const place = (p) => p.evaluate(() => { const n = document.getElementById('place'); return !n || n.hidden ? '' : n.innerText; });
    const a = await c.open('alice'); let tries = 0; a.on('websocket', () => tries++); await until(async () => /The shared bunker is full\.[^]*You are number 1 in the queue/.test(await place(a)), 'told so', 30_000); await until(() => a.evaluate(() => !!window.__bunker && !window.__world && !window.__bunker.entering), 'his own bunker', 30_000); const had = tries; await sleep(6000); assert.equal(tries, had, 'keeps the line he has'); assert.ok(had <= 2, `one to ask, one to wait: ${had}`);
    for (const ws of full) ws.close(); await until(async () => /A place has opened/.test(await place(a)), 'offered', 45_000); // (their places are kept a while)
    await sleep(1500); assert.equal(await a.evaluate(() => !!window.__world), false, 'not by itself'); await a.locator('#place button', { hasText: 'Join the others' }).click(); await inside(a, 'lobby', 30_000); assert.equal(await place(a), '');
    clean(a);
    const old = await c.open('bob', { init: `const send = WebSocket.prototype.send; WebSocket.prototype.send = function (d) { send.call(this, String(d).replace(/"v":\\d+/, '"v":1')); };` }); let more = 0;
    await until(async () => /has updated this page\. Please reload\./.test(await place(old)), 'told to reload', 30_000); await until(() => old.evaluate(() => !!window.__bunker && !window.__world), 'his own bunker meanwhile', 30_000); old.on('websocket', () => more++); await sleep(6000); assert.equal(more, 0, 'and leaves it there'); assert.equal(c.log.filter((e) => e.type === 'in').length, 17, 'never let in'); clean(old);
  });

  about('out of sight in a doorway: others see him stop', async (c) => {
    const [a, b] = await Promise.all([c.open('alice', { line: { delay: 100 } }), c.open('bob')]); await Promise.all([inside(a), inside(b)]); await through(b, 'west');
    // (Hidden Brave goes on drawing a hidden page, so the game's own clock is stopped, as a real one would be.)
    const sight = (on) => a.evaluate((on) => { const { game } = window.__world; Object.defineProperty(document, 'hidden', { configurable: true, get: () => !on }); if (on) game.loop.wake(); else game.loop.sleep(); document.dispatchEvent(new Event('visibilitychange')); }, on);
    const seen = () => b.evaluate(() => { const { session: n, timeline: t } = window.__world, x = [...n.actors.values()].find((q) => q.kind === 'human' && q.id !== n.self); return x && [x.moving, t.where(x.id)?.moving]; });
    for (const wait of [0, 60, 150]) {
      await a.waitForFunction(() => !window.__bunker.entering && window.__bunker.beside.some((q) => q.id === 'west')); await a.evaluate(() => { const s = window.__bunker; s.goThrough(s.doors.find((d) => d.link.to === 'west').link); });
      await a.waitForFunction(() => window.__world.session.between, undefined, { polling: 5 }); await sleep(wait); await sight(false); await sleep(1500); assert.deepEqual(await seen(), [false, false], `${wait} ms in`); await sleep(1500); assert.deepEqual(await seen(), [false, false]);
      await sight(true); await inside(a, 'west'); await sleep(800); await sound(a, 'west'); await through(a, 'lobby'); await sleep(600); await sound(a, 'lobby');
    } clean(a, b);
  });

  about('its own address for a room: taken there, or told no', async (c) => {
    const [a, b] = await Promise.all([c.open('alice', { path: 'room=mine' }), c.open('bob', { path: 'room=dormitory' })]); await inside(a, 'mine'); await sleep(300); await sound(a, 'mine'); await inside(b, 'lobby'); await sleep(300); await sound(b, 'lobby'); clean(a, b);
  });
});
