// What the shared bunker's own rooms do for the fun of it (bunker/src/quirks), in real pages (hidden Brave): each thing once, everything back where it was
// afterwards, nobody in the way of a cart, and nobody else any the wiser. Run as two-browsers.test.mjs is. SHOTS keeps pictures.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { Case, inside, PHONE, SITE, sleep, state } from './browsers.mjs';
import { load } from './harness-more.mjs';
import { owning } from './owning.mjs';

const { FURNITURE } = load('world/core/furniture.js'), { ONLY: only, SHOTS } = process.env;
const until = async (f, what, ms = 12_000) => { let v; for (const end = Date.now() + ms; ;) { v = await f(); if (v) return v; assert.ok(Date.now() < end, 'never: ' + what); await sleep(40); } };
const about = (name, f) => test(name, { skip: only && !new RegExp(only).test(name) && 'not asked for' }, async () => { const c = new Case(); try { await c.start(); await f(c); } finally { await c.close(); } });
const shot = (p, n) => SHOTS && p.screenshot({ path: `${SHOTS}/quirks-${n}.png` });
const clean = (...pages) => { for (const p of pages) assert.deepEqual(p.errors, []); };
/** What `f` makes of the room's quirks. */
const ask = (p, f, arg) => p.evaluate(([f, arg]) => (0, eval)(f)(window.__bunker.content.quirks, arg, window.__bunker), [f.toString(), arg]);
/** Nothing happens by itself from here on: only what the test sets off. */
const calm = (p) => ask(p, (q) => { for (const k of Object.keys(q)) if (q[k]?.wait !== undefined) q[k].wait = 1e9; });
const act = (p, what) => ask(p, (q, what) => q.act(what), what);
const has = (p, what) => ask(p, (q, what) => q.on.has(what), what);
/** To it, as a click does: there on foot, and then it is used. */
const use = async (p, name, prompt) => {
  await until(() => p.evaluate(([name, prompt]) => { const s = window.__bunker, e = s.interact.list.find((x) => x.name === name && (!x.available || x.available()) && (!prompt || x.prompt() === prompt)); if (e) s.interact.activate(e); return !!e; }, [name, prompt]), `${name}${prompt ? `, “${prompt}”` : ''}`);
};
const starts = async (p, name, what, prompt) => { await use(p, name, prompt); await until(() => has(p, what), `${name}: ${what}`, 20_000); };
const over = (p, what) => until(async () => !(await has(p, what)), `the end of ${what}`, 20_000);
const said = (p) => p.evaluate(() => [...document.querySelectorAll('.speech')].filter((e) => !e.hidden).map((e) => e.textContent).join(' | '));
const says = (p, w) => until(async () => w.test(await said(p)), `said: ${w}`).catch(async (e) => { throw new Error(`${e.message}; but: ${await said(p)}`); });
const to = (p, id) => p.evaluate((id) => { history.replaceState({ room: id }, '', '?room=' + id); window.dispatchEvent(new PopStateEvent('popstate', { state: { room: id } })); }, id).then(() => inside(p, id, 15_000));
/** Where every thing is, and how it looks: what must be the same before and after. */
const look = (p) => ask(p, (q) => JSON.stringify(Object.entries(q).flatMap(([k, v]) => (Array.isArray(v) ? v : [v]).filter((i) => i?.texture).map((i) => [k, i.texture.key.replace(/(:eye|:fish|-shut|slip|eyes|bear).*/, '$1'), i.visible, ...(i.visible ? [i.x, i.y, i.rotation, i.alpha] : []).map((n) => Math.round(n * 20) / 20)]))));
const settled = async (p, was, what) => { await until(async () => (await ask(p, (q) => q.flying)) === 0, `${what}: nothing flies about any more`); let now; await until(async () => (now = await look(p)) === was, what).catch(() => assert.equal(now, was, what)); };
/** What is out of reach at the end of the way the game itself takes to it, from where one comes in. */
const unreached = (p) => p.evaluate(() => { const s = window.__bunker, from = { ...s.here }; return s.interact.list.filter((e) => e.kind === 'object' && (!e.available || e.available())).flatMap((e) => { const t = e.spot(), near = (q) => q && Math.hypot(q.x - t.x, q.y - t.y) <= (e.reach ?? 0.9); if (t.x > 90) return [`${e.name}: nowhere`]; if (near(from)) return []; const goes = s.walkTo({ ...t }), end = s.path.at(-1); s.path = []; return goes && near(end) ? [] : [`${e.name}: no way to ${t.x},${t.y}`]; }); });
/** On foot: a longer way at once, and the world would put him back. */
const walk = (p, x, y) => until(() => p.evaluate(([x, y]) => { const s = window.__bunker; if (Math.hypot(s.here.x - x, s.here.y - y) < 0.12) { s.path = []; return true; } if (!s.path.length) s.walkTo({ x, y }); return false; }, [x, y]), `to ${x},${y}`, 20_000);
const solids = (p) => p.evaluate(() => { const s = window.__bunker, r = (v) => Math.round(v * 1000) / 1000; return s.solids.map((q) => [r(q.x0), r(q.y0), r(q.x1), r(q.y1)]); });
const caps = (p) => p.evaluate(() => window.__world.session.homes.things?.caps);

describe('what the rooms do for the fun of it', { concurrency: 2, skip: !SITE && 'set WORLD_SITE to the shared build' }, () => {
  about('everything in the four rooms can be walked to, and the corridor’s bear is where the world thinks he is', async (c) => {
    await owning(c, (h, add) => { h.as = 'standard'; add('nephew', { x: 5, y: 4.5, turn: 0 }); }); const a = await c.open('alice', { path: 'room=workshop' });
    for (const id of ['workshop', 'store', 'wing-1', 'home-1']) { if (id === 'workshop') await inside(a, id); else await to(a, id); await sleep(700); assert.deepEqual(await unreached(a), [], id); if (id === 'wing-1') assert.deepEqual(await solids(a), FURNITURE[id]); } clean(a);
  });

  about('the Workshop: barrel, anvil, lamp, wheels, robot and bear, each back where it was', async (c) => {
    const a = await c.open('alice', { path: 'room=workshop' }); await inside(a, 'workshop'); await sleep(600); await calm(a); const was = await look(a);
    for (const [what, words] of [['rummage', /rattled back/], ['rummage', /rattled first/], ['hand', /right spanner/]]) { await starts(a, 'Red barrel', what); if (what === 'hand') { await until(() => ask(a, (q) => q.hand.visible && q.glow.alpha > 0.3), 'a hand'); await shot(a, 'barrel'); } await says(a, words); await over(a, what); }
    const bench = () => ask(a, (q) => q.o.bench.shapes[0].texture.key), hung = await bench(); await starts(a, 'Anvil', 'strike'); await until(async () => (await bench()) !== hung, 'the tools ring along'); await over(a, 'strike'); assert.equal(await bench(), hung);
    await use(a, 'Hanging lamp'); const away = () => ask(a, (q) => Math.abs(q.swing.a)); await until(async () => (await away()) > 0.15, 'it swings'); await ask(a, (q) => { q.swing.v *= 0.05; q.swing.a *= 0.05; }); await until(async () => (await away()) === 0, 'it hangs still', 20_000);
    for (const [name, what, words] of [['Steering wheels', 'drive', /no car/], ['Small robot', 'robot', /Mine/], ['Teddy bear', 'sew', /day 12/]]) { await starts(a, name, what); await says(a, words); await over(a, what); }
    await settled(a, was, 'the Workshop as it was'); clean(a);
  });

  about('a cart comes in by itself, stops short of whoever stands on the rails, and is gone again', async (c) => {
    const a = await c.open('alice', { path: 'room=workshop' }); await inside(a, 'workshop'); await sleep(600); await calm(a); const was = await look(a), nose = () => ask(a, (q) => (q.carts.before.visible ? q.gx + 0.95 : -9));
    // (In a browser that has only just begun, the Mine behind the door may not be drawn yet: then no cart comes.)
    const comes = () => until(async () => { if ((await has(a, 'cart')) || (await act(a, 'cart'))) await sleep(900); return (await nose()) > -1; }, 'a cart', 20_000);
    await walk(a, 5.5, 5); await comes(); await until(async () => (await nose()) > 2.3, 'at the stop'); await shot(a, 'cart'); await over(a, 'cart'); await settled(a, was, 'no cart');
    await walk(a, 2.1, 4.3); await comes(); let most = -9; while (await has(a, 'cart')) { most = Math.max(most, await nose()); await sleep(25); } assert.ok(most > 0.5 && most < 2.1 - 0.25, `as far as ${most}`);
    // Somebody in the doorway: it doesn't come at all.
    await walk(a, 0.9, 4.3); assert.equal(await act(a, 'cart'), false); clean(a);
  });

  about('the Company Store: scales, bell, fish, cake, bear and lamps; not one CAP changes hands', async (c) => {
    await owning(c, (h) => { h.caps = 7; }); const a = await c.open('alice', { path: 'room=store' }); await inside(a, 'store'); await sleep(900); await calm(a); await ask(a, (q) => { q.mist = () => {}; }); const was = await look(a), purse = await caps(a);
    const needle = () => ask(a, (q) => q.needle.rotation), rest = await needle(); await starts(a, 'Scales', 'weigh'); await says(a, /You weigh: yes/); assert.ok(Math.abs((await needle()) - rest) > 1, 'it lies down'); await over(a, 'weigh');
    await starts(a, 'Bell', 'ring'); await until(() => ask(a, (q) => q.ticket.visible && q.ticket.texture.key.endsWith('slip-42')), 'number 42'); await says(a, /A ticket did/); await shot(a, 'bell'); await over(a, 'ring');
    await starts(a, 'Ice box', 'wink'); await says(a, /winked/); await starts(a, 'The last snack cake', 'cake'); await says(a, /last one/); await over(a, 'cake');
    await starts(a, 'Teddy bear', 'sold'); await until(() => ask(a, (q) => !q.bear[0].visible), 'sold'); await until(() => ask(a, (q) => q.bear[0].visible), 'and back'); await says(a, /He’s back/); await over(a, 'sold');
    const lit = () => ask(a, (q) => q.lit); await walk(a, 3.05, 5.35); await until(async () => (await lit()) > 0.3, 'the lamps run'); await walk(a, 7.6, 1.6); await until(async () => (await lit()) === 0, 'and stop');
    assert.equal(await act(a, 'sign'), true); await until(() => ask(a, (q) => q.letter.visible), 'a letter is out'); await over(a, 'sign'); await sleep(200); await settled(a, was, 'the Store as it was'); assert.equal(await caps(a), purse); clean(a);
  });

  about('the sunglasses: five seconds of what the posters really say; also for whoever leaves with them on', async (c) => {
    const a = await c.open('alice', { path: 'room=store' }), b = await c.open('bob', { path: 'room=store' }); await Promise.all([inside(a, 'store'), inside(b, 'store')]); await sleep(600); await calm(a); const filter = (p) => p.evaluate(() => window.__bunker.game.canvas.style.filter), cards = (p) => ask(p, (q) => q.truths.filter((t) => t.visible).length);
    await starts(a, 'Sunglasses', 'shades'); assert.match(await filter(a), /grayscale/); assert.equal(await cards(a), 5); assert.equal(await filter(b), ''); assert.equal(await cards(b), 0); await says(a, /what they say/); await shot(a, 'sunglasses');
    await over(a, 'shades'); await sleep(100); assert.equal(await filter(a), ''); assert.equal(await cards(a), 0); await starts(a, 'Sunglasses', 'shades'); await to(a, 'lobby'); assert.equal(await filter(a), ''); clean(a, b);
  });

  about('the till springs open when something is sold, and shuts once the window is closed', async (c) => {
    await owning(c, (h, add, d) => { d.fish = { ...d.fish, carp: [3, 300] }; for (let i = 0; i < 3; i++) add('carp', { mm: 300 - i }); }); const a = await c.open('alice', { path: 'room=store' }); await inside(a, 'store'); await sleep(700); await calm(a); const out = () => ask(a, (q) => q.out), view = a.locator('#things-view'); assert.equal(await out(), 0);
    await use(a, 'Counter'); await until(() => view.isVisible(), 'the inventory'); await view.locator('button', { hasText: 'Common' }).first().click(); const was = await caps(a); await view.locator('button', { hasText: /^Sell \d for/ }).first().click(); await until(async () => (await caps(a)) > was, 'sold'); await sleep(2600); assert.equal(await out(), 1, 'open as long as the window is');
    await view.locator('.hm-x').click(); await sleep(400); assert.equal(await out(), 1); await shot(a, 'till'); await until(async () => (await out()) === 0, 'shut'); clean(a);
  });

  about('the Residential Wing: a vacant door is knocked at, and answered; one of them asks for Gary; a door with somebody behind it opens as ever', async (c) => {
    const a = await c.open('alice', { path: 'room=wing-1' }); await inside(a, 'wing-1'); await until(() => a.evaluate(() => !!window.__world.session.homes.wing), 'whose doors they are'); await sleep(600); await calm(a);
    await starts(a, 'No. 03', 'knock', 'E · Knock'); await says(a, /knocked back/); assert.equal((await state(a)).room, 'wing-1'); await over(a, 'knock'); await starts(a, 'No. 08', 'knock', 'E · Knock'); await says(a, /“Gary\?”/); await shot(a, 'gary'); await over(a, 'knock');
    await starts(a, 'Teddy bear', 'hat'); await says(a, /next since spring/); await over(a, 'hat'); await use(a, 'No. 01', 'E · Go home'); await inside(a, 'home-1'); clean(a);
  });

  about('the corridor: eyes in the vents that come along, lamps that go out and come back, steam from the grates', async (c) => {
    const a = await c.open('alice', { path: 'room=wing-1' }); await inside(a, 'wing-1'); await sleep(900); await calm(a); const at = () => ask(a, (q) => (q.eyes.visible ? q.seen : -1)); await walk(a, 7.2, 1.9); const was = await look(a), light = () => ask(a, (q) => q.o.lights.map((l) => Math.round(l.lamp.base * 50))), full = await light();
    assert.equal(await act(a, 'eyes'), true); await until(async () => (await at()) === 2, 'over No. 03'); await walk(a, 11.2, 1.9); await until(async () => (await at()) === 4, 'over No. 05'); await shot(a, 'eyes'); await over(a, 'eyes'); await until(async () => (await at()) === -1, 'gone');
    assert.equal(await act(a, 'lamps'), true); await until(() => ask(a, (q) => q.off.every(Boolean)), 'dark'); assert.ok((await light()).every((n, i) => n < full[i])); await over(a, 'lamps'); await until(async () => (await ask(a, (q) => q.off.some(Boolean))) === false && (await light()).every((n, i) => Math.abs(n - full[i]) < 2), 'as bright as before');
    assert.equal(await ask(a, (q) => q.flying), 0); await walk(a, 9.2, 0.5); await until(async () => (await ask(a, (q) => q.flying)) > 8, 'steam'); await settled(a, was, 'the corridor as it was'); clean(a);
  });

  about('somebody’s own room: valve, vent and bear; the plant, for a guest too; and a rug that is taken away in the middle leaves nothing', async (c) => {
    await owning(c, (h, add) => { h.as = 'standard'; add('nephew', { x: 5, y: 4.5, turn: 0 }); }); const [a, b] = await Promise.all([c.open('alice', { path: 'room=home-1' }), c.open('bob', { path: 'room=home-1', size: PHONE })]); await Promise.all([inside(a, 'home-1'), inside(b, 'home-1')]); await sleep(900); await Promise.all([calm(a), calm(b)]); const was = await look(a);
    await starts(a, 'Valve', 'valve'); await says(a, /cold shower/); await over(a, 'valve'); await starts(a, 'Vent', 'sock'); await until(() => ask(a, (q) => q.sock.visible && q.sock.depth > 1), 'a sock'); await says(a, /One sock/); await over(a, 'sock');
    assert.equal(await act(a, 'bear'), true); await until(() => ask(a, (q) => q.face.visible), 'the bear'); await sleep(1300); await shot(a, 'vent'); await use(a, 'Vent'); await says(a, /“…”/); await until(() => ask(a, (q) => !q.face.visible), 'he is gone');
    await starts(b, 'Kevin’s Nephew', 'fern', 'E · Water him'); await says(b, /No further information/); assert.equal(await has(a, 'fern'), false); await over(b, 'fern'); await sleep(100); assert.equal(await b.evaluate(() => window.__bunker.content.quirks.fern), undefined);
    await starts(a, 'Trefoil Rug', 'rug', 'E · Lift the edge'); await says(a, /Dust|bottle cap|Another rug|Management/); await shot(a, 'rug'); await over(a, 'rug'); await settled(a, was, 'the room as it was');
    await starts(a, 'Trefoil Rug', 'rug'); await a.evaluate(() => { const h = window.__world.session.homes, r = h.view.pieces.find((p) => p.what === 'rug'); h.away(r.id); }); await until(() => a.evaluate(() => !window.__bunker.interact.list.some((e) => e.name === 'Trefoil Rug')), 'put away'); await sleep(300); assert.equal(await ask(a, (q) => q.edges.length + (q.rug ? 1 : 0)), 0); clean(a, b);
  });

  about('the shelf: a book each time, and never the same one twice in a row; the edge of the rug: something else each time', async (c) => {
    const a = await c.open('alice', { path: 'room=home-1' }); await inside(a, 'home-1'); await sleep(900); await calm(a); const was = await look(a);
    const titles = new Set(); for (let i = 0; i < 3; i++) { await starts(a, 'Standing Shelf', 'book'); titles.add(await until(async () => { const t = /“[^”]{6,}”/.exec(await said(a))?.[0]; return t && !titles.has(t) && t; }, 'another title')); await over(a, 'book'); await sleep(900); } assert.equal(titles.size, 3);
    const under = []; for (let i = 0; i < 4; i++) { await starts(a, 'Trefoil Rug', 'rug', 'E · Lift the edge'); under.push(await ask(a, (q) => q.rug.sort)); await over(a, 'rug'); } assert.equal(new Set(under).size, 4); await settled(a, was, 'the room as it was'); clean(a);
  });

  about('with little movement: everything still answers, nothing flies, flickers or rolls in', async (c) => {
    await owning(c, (h, add) => { h.as = 'standard'; add('nephew', { x: 5, y: 4.5, turn: 0 }); }); const a = await c.open('alice', { path: 'room=workshop', size: { viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' } }); await inside(a, 'workshop'); await sleep(600); await calm(a); const quiet = async () => assert.equal(await ask(a, (q) => q.flying), 0);
    await use(a, 'Hanging lamp'); await says(a, /overtime/); assert.equal(await ask(a, (q) => q.swing.a), 0); assert.equal(await act(a, 'cart'), false); await starts(a, 'Anvil', 'strike'); await says(a, /felt useful/); await quiet();
    await to(a, 'store'); await calm(a); await starts(a, 'Sunglasses', 'shades'); await over(a, 'shades'); await starts(a, 'Scales', 'weigh'); await says(a, /weigh/); await quiet(); await to(a, 'wing-1'); await calm(a); assert.equal(await act(a, 'lamps'), false); await starts(a, 'No. 04', 'knock'); await says(a, /vacant|nobody|back|twice|first/i); await quiet();
    await to(a, 'home-1'); await calm(a); await starts(a, 'Valve', 'valve'); await says(a, /shower/); await quiet(); clean(a);
  });
});
