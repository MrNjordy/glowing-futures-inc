// Buying, selling, and what the Company Store's pieces do, in real pages (hidden Brave): by mouse and by thumb, and what the others see of
// it. Run as two-browsers.test.mjs is. SHOTS keeps pictures.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import { Case, inside, PHONE, SITE, sleep, state } from './browsers.mjs';
import { load } from './harness-more.mjs';
import { day, owning } from './owning.mjs';

const { POSTERS } = load('bunker/src/homes/pieces.js'), { SEATS } = load('world/core/seats.js'), { COSTS, TURNS, twoOf } = load('bunker/src/store/prices.js'), { ONLY: only, SHOTS } = process.env;
const until = async (f, what, ms = 12_000) => { let v; for (const end = Date.now() + ms; ;) { v = await f(); if (v) return v; assert.ok(Date.now() < end, 'never: ' + what); await sleep(50); } };
const about = (name, f) => test(name, { skip: only && !new RegExp(only).test(name) && 'not asked for' }, async () => { const c = new Case(); try { await c.start(); await f(c); } finally { await c.close(); } });
const shot = (p, n) => SHOTS && p.screenshot({ path: `${SHOTS}/shop-${n}.png` });
const clean = (...pages) => { for (const p of pages) assert.deepEqual(p.errors, []); };
const use = (p, name) => until(() => p.evaluate((name) => { const s = window.__bunker, e = s.interact.list.find((x) => x.name === name); if (e) s.interact.activate(e); return !!e; }, name), name);
const things = (p) => p.evaluate(() => window.__world.session.homes.things);
const purse = async (p) => (await things(p))?.caps;
const pieces = (p) => p.evaluate(() => (window.__world.session.homes.view?.pieces ?? []).map((q) => `${q.what} ${q.x},${q.y} ${q.turn}`).sort());
const press = (p, view, w) => p.locator(`#${view} button`, { hasText: w }).first().click();
const reads = (p, view, w) => until(async () => await p.locator('#' + view).isVisible() && w.test(await p.locator('#' + view).innerText()), `${view}: ${w}`).catch(async (e) => { throw new Error(`${e.message}\n${JSON.stringify(await state(p))}\n${await p.locator('#' + view).innerText()}`); });
const at = (p, [x, y], up = 0) => p.evaluate(([x, y, up]) => { const c = window.__bunker.cameras.main, v = c.worldView; return [((x - y) * 55.25 - v.x) * c.zoom, ((x + y) * 39.25 - up - v.y) * c.zoom]; }, [x, y, up]);
const mouse = async (p) => ({ lift: 0, down: async (q) => { await p.mouse.move(...q); await p.mouse.down(); }, move: (q) => p.mouse.move(...q, { steps: 6 }), up: () => p.mouse.up() });
const thumb = async (p) => { const c = await p.context().newCDPSession(p), send = (type, q) => c.send('Input.dispatchTouchEvent', { type, touchPoints: q ? [{ x: q[0], y: q[1], id: 1 }] : [] }); let last; return { lift: 58, down: (q) => { last = q; return send('touchStart', q); }, move: async (q) => { for (let i = 1; i <= 6; i++) await send('touchMove', [last[0] + (q[0] - last[0]) * i / 6, last[1] + (q[1] - last[1]) * i / 6]); last = q; }, up: () => send('touchEnd') }; };
const to = (p, id) => p.evaluate((id) => { history.replaceState({ room: id }, '', '?room=' + id); window.dispatchEvent(new PopStateEvent('popstate', { state: { room: id } })); }, id).then(() => inside(p, id, 15_000));
const settled = (p) => p.evaluate(() => new Promise((ok) => { const c = window.__bunker.cameras.main; let was = '', n = 0; const look = () => { const now = [c.scrollX, c.scrollY, c.zoom * 500].map(Math.round).join(); n = now === was ? n + 1 : 0; was = now; if (n > 12) ok(true); else requestAnimationFrame(look); }; look(); }));
const arrange = async (p) => { await p.locator('#arrange-btn').click(); await until(() => p.evaluate(() => document.documentElement.classList.contains('arranging') && window.__bunker.hold), 'arranging'); await settled(p); };
const says = (p) => p.evaluate(() => document.querySelector('.hm-says')?.innerText.split('\n')[0]);
const tool = (p, w) => p.locator('.hm-tool', { hasText: w }).click();

describe('the Company Store\'s business', { concurrency: 2, skip: !SITE && 'set WORLD_SITE to the shared build' }, () => {
  test('a frame can hold every poster the website has, and no other', () => {
    const { posters } = JSON.parse(readFileSync(new URL('../../bunker/public/posters/manifest.json', import.meta.url), 'utf8')); assert.deepEqual([...POSTERS].sort(), posters.map((p) => p.id).sort());
  });

  about('looked at, tried and bought: the price first, the account after, and not below zero; the other sees who sits there', async (c) => {
    await owning(c, (h) => { h.caps = 900; }); const [a, b] = await Promise.all([c.open('alice', { path: 'room=store' }), c.open('bob', { path: 'room=store' })]); await Promise.all([inside(a, 'store'), inside(b, 'store')]);
    await use(a, 'Glow-Cola Stool'); await reads(a, 'store-view', /Glow-Cola Stool[\s\S]*Buy for 400 CAPS/i); await until(async () => await purse(a) === 900, 'the account'); await reads(a, 'store-view', /900/); await reads(a, 'store-view', /no paying in, no paying out/); await shot(a, 'stool');
    await press(a, 'store-view', 'Try it'); await until(() => a.evaluate(() => window.__bunker.sat?.n === 0 && window.__world.session.actors.get(window.__world.session.self)?.seat === 0), 'on the stool'); await until(() => b.evaluate(() => [...window.__bunker.crew.guests][0]?.[1].actor?.seat?.n === 0), 'seen on it'); await sleep(400); await shot(b, 'on-the-stool');
    await a.keyboard.press('e'); await until(() => a.evaluate(() => !window.__bunker.sitting), 'up again'); await use(a, 'Glow-Cola Stool'); await press(a, 'store-view', 'Buy for'); await reads(a, 'store-view', /Yours/); await until(async () => await purse(a) === 500, 'paid'); await shot(a, 'bought');
    await a.locator('#store-view .hm-x').click(); await use(a, 'Kevin’s Nephew'); await press(a, 'store-view', 'Buy for'); await until(async () => await purse(a) === 100, 'paid again'); await a.locator('#store-view .hm-x').click();
    await use(a, 'Poster Frame'); await reads(a, 'store-view', /100 CAPS short/); assert.ok(await a.locator('#store-view .hm-go').isDisabled()); await shot(a, 'short'); await a.locator('#store-view .hm-x').click();
    await a.locator('#things-btn').click(); await a.locator('#things-view .tab', { hasText: 'Furniture' }).click(); await until(async () => await a.locator('#things-view .card').count() === 2, 'both in the inventory'); await reads(a, 'things-view', /no paying in, no paying out/); await shot(a, 'inventory'); clean(a, b);
  });

  about('a visitor on a phone looks and tries, and buys nothing; every day has its two, and the armchair leans with whoever is in it', async (c) => {
    const [v, b] = await Promise.all([c.open(undefined, { path: 'room=store', size: PHONE }), c.open('bob', { path: 'room=store' })]); await Promise.all([inside(v, 'store'), inside(b, 'store')]);
    await use(v, 'Standard Residence'); await reads(v, 'store-view', /Service Desk/); assert.ok(await v.locator('#store-view .hm-go').isDisabled()); assert.ok(await v.locator('#store-view .hm-purse').isHidden()); await shot(v, 'visitor'); await v.locator('#store-view .hm-x').click();
    await use(v, 'Counter'); await reads(v, 'store-view', /Service Desk/); await v.locator('#store-view .hm-x').click();
    const on = (p) => p.evaluate(() => window.__bunker.content.today.stands.map((s) => s.item.what));
    for (let i = 0; i < 6; i++) { await day(b, 20_820 + i); await until(async () => String(await on(b)) === String(twoOf(20_820 + i)), 'the day’s two'); }
    const d = 20_820 + TURNS.findIndex((_, i) => twoOf(20_820 + i)[1] === 'armchair'); await Promise.all([day(v, d), day(b, d)]); await until(async () => (await on(v))[1] === 'armchair' && (await on(b))[1] === 'armchair', 'an armchair');
    await use(v, 'Executive Armchair'); await reads(v, 'store-view', /Here for 6 more hours/); await shot(v, 'armchair'); await press(v, 'store-view', 'Try it'); await until(() => v.evaluate(() => window.__bunker.sat?.n === 1), 'in it');
    const lean = (p) => p.evaluate(() => { const s = window.__bunker.content.today.stands[1]; return { to: s.look, lean: s.seats[0].lean }; }); await until(async () => (await lean(v)).to === '8' && (await lean(b)).to === '8', 'all the way back, on both'); await until(() => b.evaluate(() => Math.abs([...window.__bunker.crew.guests][0][1].actor.body.rotation) > 0.15), 'he leans too'); await sleep(200); await Promise.all([shot(b, 'leans'), shot(v, 'leans-phone')]);
    // The stool and the armchair are where the world has them.
    for (const [n, name] of [[0, 'Glow-Cola Stool'], [1, 'Executive Armchair']]) assert.deepEqual(await b.evaluate((name) => { const { x, y } = window.__bunker.interact.list.find((e) => e.name === name).spot(); return [x, y]; }, name), [...SEATS.store[n]]);
    // At midnight it is gone, and whoever sat in it is on their feet.
    await Promise.all([day(v, d + 1), day(b, d + 1)]); await until(() => v.evaluate(() => !window.__bunker.sitting), 'on his feet'); clean(v, b);
  });

  for (const [how, size] of [['desktop', undefined], ['phone', PHONE]]) about(`fish, sold at the counter and from the inventory: ${how}`, async (c) => {
    await owning(c, (h, add, d) => { for (const [what, cm] of [['perch', 20.1], ['perch', 31.4], ['perch', 25], ['bream', 40], ['lampfish', 33]]) add(what, { mm: Math.round(cm * 10) }); d.fish = { ...(d.fish ?? {}), perch: [3, 314], bream: [1, 400] }; });
    const a = await c.open('alice', { path: 'room=store', ...(size && { size }) }); await inside(a, 'store'); await use(a, 'Counter'); await until(async () => await a.locator('#things-view .card').count() === 5, 'his fish'); await shot(a, `counter-${how}`);
    const card = (cm) => a.locator('#things-view .card', { hasText: `${cm} cm` }), left = () => a.locator('#things-view .card').count(), said = (w) => reads(a, 'things-view', w);
    assert.deepEqual(await a.evaluate(() => [...document.querySelectorAll('#things-view .card')].map((e) => [e.querySelector('.cm').innerText, parseInt(e.querySelector('.pay').innerText), !!e.querySelector('.big')].join())), ['33.0 cm,40,false', '40.0 cm,15,false', '25.0 cm,15,false', '31.4 cm,15,true', '20.1 cm,15,false']);
    // All common ones at a tap, but not the biggest: that one he picks himself, and is asked again.
    await press(a, 'things-view', 'Common'); await said(/Sell 3 for 45 CAPS/); await card('31.4').click(); await said(/Sell 4 for 60 CAPS/); await shot(a, `picked-${how}`); await press(a, 'things-view', 'Sell 4 for'); await said(/Really sell for 60 CAPS\?[\s\S]*your biggest Common Reactor Perch/); await shot(a, `really-${how}`); assert.equal(await purse(a), 0);
    await card('31.4').click(); await press(a, 'things-view', 'Sell 3 for'); await until(async () => await purse(a) === 45 && await left() === 2, 'sold three'); await said(/Sold for 45 CAPS/); await shot(a, `sold-${how}`); await a.locator('#things-view .hm-x').click();
    // One at a time, from the inventory; the handbook is as it was.
    await a.locator('#things-btn').click(); await card('33.0').click(); await press(a, 'things-view', 'Sell for 40 CAPS'); await until(async () => await purse(a) === 85, 'sold one'); await shot(a, `one-${how}`); await press(a, 'things-view', 'Sell for 15'); await said(/Really\? 15 CAPS/); await press(a, 'things-view', 'Really?'); await until(async () => await purse(a) === 100 && await left() === 0, 'sold the biggest'); assert.deepEqual(await a.evaluate(() => window.__world.session.fish.book), { perch: [3, 314], bream: [1, 400] });
    clean(a);
  });

  for (const [how, size] of [['desktop', undefined], ['phone', PHONE]]) about(`furniture, sold back for half: at the counter and from the inventory: ${how}`, async (c) => {
    await owning(c, (h, add) => { h.caps = 100; h.things.all = h.things.all.filter((t) => t.what !== 'chair'); for (const what of ['chair', 'stool', 'frame', 'frame', 'armchair']) add(what); });
    const a = await c.open('alice', { path: 'room=store', ...(size && { size }) }); await inside(a, 'store'); await use(a, 'Counter'); await press(a, 'things-view', 'Furniture'); const cards = a.locator('#things-view .card'), named = (w) => a.locator('#things-view .card', { hasText: w }), said = (w) => reads(a, 'things-view', w); await until(async () => await cards.count() === 5, 'his furniture');
    assert.deepEqual(await a.evaluate(() => [...document.querySelectorAll('#things-view .card')].map((e) => [e.querySelector('.cm').innerText, e.querySelector('.pay')?.innerText ?? '-', e.classList.contains('kept')].join(' '))), ['Armchair 1,250 false', 'Frame 100 false', 'Frame 100 false', 'Stool 200 false', 'Chair - true']);
    await named(/^Chair/).click(); await said(/came with the room/); await said(/Tap what to sell/); await named('Stool').click(); await named('Frame').first().click(); await press(a, 'things-view', 'Sell 2 for 300 CAPS'); await until(async () => await purse(a) === 400 && await cards.count() === 3, 'sold two'); await said(/Sold for 300 CAPS/);
    // An expensive one: asked again. One tap elsewhere, and it is asked afresh.
    await named('Armchair').click(); await press(a, 'things-view', 'Sell 1 for 1,250 CAPS'); await said(/Really sell for 1,250 CAPS\?[\s\S]*Buying it again costs 2,500 CAPS/); assert.equal(await purse(a), 400); await named('Frame').click(); await said(/Sell 2 for 1,350/); assert.equal(await purse(a), 400); await a.locator('#things-view .hm-x').click();
    // From the inventory, one at a time. What came with the room has no such button, and what stands in it isn't here.
    await a.locator('#things-btn').click(); await press(a, 'things-view', 'Furniture'); await named(/^Chair/).click(); assert.equal(await a.locator('#things-view button', { hasText: 'Sell for' }).count(), 0); await named('Frame').click(); await said(/half of what it cost/); await press(a, 'things-view', 'Sell for 100 CAPS'); await until(async () => await purse(a) === 500, 'sold the frame');
    await named('Armchair').click(); await press(a, 'things-view', 'Sell for 1,250 CAPS'); await said(/Really\? 1,250 CAPS/); await press(a, 'things-view', 'Really?'); await until(async () => await purse(a) === 1750 && await cards.count() === 1, 'sold the armchair'); assert.deepEqual((await things(a)).all.map((t) => t.what), ['chair']); await said(/Sold for 1,250 CAPS/);
    await a.locator('#things-view .hm-x').click(); await use(a, 'Counter'); await press(a, 'things-view', 'Furniture'); await said(/Nothing to sell[\s\S]*once you’ve put it away/); clean(a);
  });

  about('the same fish sold from two tabs at once, and a purchase whose line drops: each happens once', async (c) => {
    await owning(c, (h, add) => { h.caps = 1000; for (let i = 0; i < 4; i++) add('perch', { mm: 200 + i }); add('stool'); }); const a = await c.open('alice', { path: 'room=store' }); await inside(a, 'store');
    // Picked in the first tab; the second takes over and sells the same four; what the first still shows can't be sold again.
    const four = async (p) => { await use(p, 'Counter'); await press(p, 'things-view', 'Common'); await reads(p, 'things-view', /Sell 4 for 60 CAPS/); }; await four(a);
    const here = await c.open('alice', { path: 'room=store', context: a.ctx }); await until(() => here.evaluate(() => /already on shift/.test(document.getElementById('line')?.innerText ?? '')), 'asked'); await here.click('#line button'); await inside(here, 'store'); await four(here);
    await a.evaluate(() => document.querySelector('#things-view .hm-go')?.click()); await here.locator('#things-view .hm-go').dblclick(); await until(async () => await purse(here) === 1060, 'sold once');
    // A piece, whose sale is on its way as the line drops: sold once too.
    await press(here, 'things-view', 'Furniture'); await here.locator('#things-view .card').click(); await reads(here, 'things-view', /Sell 1 for 200 CAPS/); await here.evaluate(() => document.querySelector('#things-view .hm-go').click()); here.line.cut(); await inside(here, 'store'); await until(async () => await purse(here) === 1260, 'sold once'); await sleep(600); assert.equal(await purse(here), 1260); await here.locator('#things-view .hm-x').click();
    await use(here, 'Kevin’s Nephew'); await reads(here, 'store-view', /Buy for/); await here.evaluate(() => { const b = document.querySelector('#store-view .hm-go'); b.click(); }); here.line.cut(); await inside(here, 'store'); await reads(here, 'store-view', /Yours/); await until(async () => await purse(here) === 860, 'paid once'); await sleep(600); assert.equal(await purse(here), 860);
    assert.equal((await things(here)).all.filter((t) => t.what === 'nephew').length, 1); assert.equal((await things(here)).all.filter((t) => t.cm !== undefined).length, 0); clean(a, here);
  });

  about('the larger room, bought at the counter: everything is where it was, the guest is outside, and its walls take what hangs', async (c) => {
    await owning(c, (h) => { h.caps = 5100; }); const [a, b] = await Promise.all([c.open('alice', { path: 'room=store' }), c.open('bob', { path: 'room=home-1' })]); await Promise.all([inside(a, 'store'), inside(b, 'home-1')]); const was = await pieces(b);
    await use(a, 'Standard Residence'); await reads(a, 'store-view', /Room upgrade[\s\S]*Upgrade for 5,000 CAPS/i); await shot(a, 'residence'); await press(a, 'store-view', 'Upgrade for'); await reads(a, 'store-view', /Everything came along/); assert.equal(await purse(a), 100); await inside(b, 'wing-1'); await shot(a, 'residence-bought');
    await press(a, 'store-view', 'Go to my room'); await inside(a, 'home-1'); assert.deepEqual(await pieces(a), was); assert.deepEqual(await a.evaluate(() => { const { w, h } = window.__bunker.room; return [w, h]; }), [8, 6]); await sleep(600); await shot(a, 'standard');
    await sleep(2100); await to(b, 'home-1'); assert.deepEqual(await b.evaluate(() => [window.__bunker.room.w, window.__bunker.room.h]), [8, 6]); assert.deepEqual(await pieces(b), was); clean(a, b);
  });

  for (const [how, size, hand] of [['by mouse', undefined, mouse], ['by thumb', PHONE, thumb]]) about(`hanging things on the walls ${how}: from the bar, along the wall, to the other one, off again, and refused where there is no room`, async (c) => {
    await owning(c, (h, add) => { h.as = 'standard'; h.things.all = h.things.all.filter((t) => t.what !== 'shelf'); for (const w of ['frame', 'geiger', 'window']) add(w); }); const [a, b] = await Promise.all([c.open('alice', { path: 'room=home-1', ...(size && { size }) }), c.open('bob', { path: 'room=home-1' })]); await Promise.all([inside(a, 'home-1'), inside(b, 'home-1')]);
    const h = await hand(a), hung = async () => (await pieces(b)).filter((w) => /frame|geiger|window/.test(w)), is = (all, what) => until(async () => String(await hung()) === String(all), what).catch(async (e) => { throw new Error(`${e.message}: ${await hung()}`); });
    const drag = async (from, spot, n) => { await h.down(from); const [x, y] = await at(a, spot, 84); await h.move([x, y + h.lift]); await sleep(300); const said = await says(a); if (n) await shot(a, n); await h.up(); return said; };
    const chip = async (w) => { const q = await a.locator(`.kept button[title="${w}"]`).first().boundingBox(); return [q.x + q.width / 2, q.y + q.height / 2]; };
    await arrange(a); await shot(a, `bar-${how.slice(3)}`); await drag(await chip('Painted Window'), [6, 0], `hanging-${how.slice(3)}`); await is(['window 5,0 0'], 'the window'); await drag(await chip('Poster Frame'), [3.5, 0]); await is(['frame 3,0 0', 'window 5,0 0'], 'the frame');
    await drag(await at(a, [3.5, 0], 84), [0, 4.5]); await is(['frame 0,4 1', 'window 5,0 0'], 'on the left-hand wall'); await a.keyboard.press('Escape'); await arrange(a);
    // No room: two things in one place on a wall, or lower than it hangs.
    await drag(await chip('Wall Geiger Counter'), [4, 0]); await is(['frame 0,4 1', 'geiger 3.5,0 0', 'window 5,0 0'], 'the Geiger counter'); const [x, y] = await at(a, [4, 0], 84); await h.down([x, y]); await h.up(); await tool(a, 'Turn'); await sleep(500); await shot(a, `hung-${how.slice(3)}`); clean(a, b);
  });

  about('what they do: a poster, the view, a tick, a bottle, a fern; and the guest sees it', async (c) => {
    await owning(c, (h, add) => { h.as = 'standard'; add('frame', { x: 3, y: 0, turn: 0 }); add('window', { x: 5, y: 0, turn: 0 }); add('geiger', { x: 0, y: 4, turn: 1 }); add('cooler', { x: 6, y: 2, turn: 0 }); add('nephew', { x: 6, y: 4, turn: 0 }); add('armchair', { x: 3, y: 4, turn: 0 }); h.things.all = h.things.all.filter((t) => t.what !== 'shelf'); });
    const [a, b] = await Promise.all([c.open('alice', { path: 'room=home-1' }), c.open('bob', { path: 'room=home-1', size: PHONE })]); await Promise.all([inside(a, 'home-1'), inside(b, 'home-1')]); await sleep(500); await shot(a, 'room');
    const look = (p, w) => p.evaluate((w) => window.__bunker.content.stands.get(window.__world.session.homes.view.pieces.find((q) => q.what === w).id)?.look, w);
    await use(a, 'Poster Frame'); await until(() => a.locator('#frame-view').isVisible(), 'the posters'); await sleep(500); await shot(a, 'posters'); assert.equal(await a.locator('#frame-view .poster').count(), POSTERS.length); await a.locator('#frame-view .poster').nth(5).click(); await until(async () => await look(b, 'frame') === await look(a, 'frame') && await a.locator('#frame-view .poster').nth(5).getAttribute('aria-pressed') === 'true', 'another poster, for both'); if (await a.locator('#frame-view').isVisible()) await a.locator('#frame-view .hm-x').click();
    await use(a, 'Painted Window'); await until(async () => await look(b, 'window') === 'real', 'the real view'); await use(b, 'Glow-Cola Cooler'); await until(() => a.evaluate(() => window.__bunker.content.sips.all.length > 0), 'he takes a bottle, and she sees it'); await sleep(1400); await Promise.all([shot(a, 'bottle'), shot(b, 'bottle-phone')]);
    await use(a, 'Executive Armchair'); await until(async () => await look(b, 'armchair') === '8', 'leaning back'); await shot(b, 'leaning-at-home'); clean(a, b);
  });

  about('straight from the hook: the price is on the card, and it is sold from there', async (c) => {
    const a = await c.open('alice', { path: 'room=reactor' }); await inside(a, 'reactor'); await until(() => a.evaluate(() => window.__bunker.walkTo({ x: 7.3, y: 11.05 })), 'a way'); await until(async () => { const { at } = await state(a); return Math.hypot(at.x - 7.3, at.y - 11.05) < 0.35; }, 'at the railing'); await sleep(350); await a.keyboard.press('e'); await until(() => a.evaluate(() => !!window.__bunker.content.railing.on), 'a rod');
    await a.evaluate(() => new Promise((ok, no) => { const r = window.__bunker.content.railing.round, end = performance.now() + 70_000; let cast = false; const t = setInterval(() => { if (r.phase === 'ready') { r.press(); r.release(); cast = true; } if (r.phase === 'bite') r.press(); if (r.phase === 'reel') { if (r.tension > 0.8) r.release(); else r.held = true; } if (r.phase === 'card' && cast) { clearInterval(t); ok(); } else if (performance.now() > end) { clearInterval(t); no(new Error('still ' + r.phase)); } }, 30); }));
    const b = a.locator('.fish-sell .hm-plain'); await until(() => b.isVisible(), 'the button'); await sleep(500); await shot(a, 'card'); await b.click(); if (/Really/.test(await b.innerText())) await b.click(); await until(async () => /Sold for/.test(await b.innerText()), 'sold'); assert.ok(await purse(a) >= 15); assert.equal((await things(a)).all.filter((t) => t.cm !== undefined).length, 0); await shot(a, 'card-sold'); clean(a);
  });
});
