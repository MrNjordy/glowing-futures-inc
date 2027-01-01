// The Company Store in real pages (hidden Brave): in and out by both its doorways, right round, by mouse and on a phone. Run as
// two-browsers.test.mjs is. SHOTS keeps pictures: the room, what one buys and sells in it, and the larger room, on a computer and on a phone,
// upright and on its side.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { Case, DESK, inside, PHONE, SITE, sleep, state, watch } from './browsers.mjs';
import { load } from './harness-more.mjs';
import { day, owning } from './owning.mjs';

const { ONLY: only, SHOTS } = process.env, { TURNS, twoOf } = load('bunker/src/store/prices.js'), SIDE = { ...PHONE, viewport: { width: 812, height: 375 } };
const until = async (f, what, ms = 12_000) => { for (const end = Date.now() + ms; ;) { const v = await f(); if (v) return v; assert.ok(Date.now() < end, 'never: ' + what); await sleep(50); } };
const about = (name, f) => test(name, { skip: only && !new RegExp(only).test(name) && 'not asked for' }, async () => { const c = new Case(); try { await c.start(); await f(c); } finally { await c.close(); } });
const shot = (p, n) => SHOTS && p.screenshot({ path: `${SHOTS}/store-${n}.png` });
/** Through the doorway to that room, as if its name had been clicked. */
const through = async (p, to) => {
  await until(() => p.evaluate((to) => window.__bunker.doors.some((d) => d.link.to === to), to), 'a door to ' + to);
  await p.evaluate((to) => { const s = window.__bunker; s.goThrough(s.doors.find((d) => d.link.to === to).link); }, to); await inside(p, to, 15_000).catch(async () => assert.fail(`not into ${to}: ${JSON.stringify(await state(p))}`)); await sleep(1100);
};
const beside = (p, n) => until(() => p.evaluate((n) => window.__bunker.beside.length >= n, n), 'the rooms next door drawn', 20_000);
const use = (p, name) => until(() => p.evaluate((name) => { const s = window.__bunker, e = s.interact.list.find((x) => x.name === name); if (e) s.interact.activate(e); return !!e; }, name), name);
const reads = (p, view, w) => until(async () => await p.locator('#' + view).isVisible() && w.test(await p.locator('#' + view).innerText()), `${view}: ${w}`).catch(async (e) => assert.fail(`${e.message}\n${await p.locator('#' + view).innerText()}`));
/** With a finger where there is one: the page goes by what was used last. */
const touch = (p, l) => (p.finger ? l.tap() : l.click());
const press = (p, view, w) => touch(p, p.locator(`#${view} button`, { hasText: w }).first());
/** What can't be read or pressed in that window: words cut off, buttons over the edge, or the one that matters out of sight. */
const wrong = (p, view) => p.evaluate((view) => {
  const v = document.getElementById(view), box = v.querySelector('.hm-sheet').getBoundingClientRect(), pane = v.querySelector('.hm-in'), room = pane.getBoundingClientRect(), all = [...v.querySelectorAll('button, h2, h3, p, .hm-purse, .cm')].filter((e) => e.offsetParent && !e.closest('[hidden]')), out = [];
  if (box.left < 0 || box.top < 0 || box.right > innerWidth + 0.5 || box.bottom > innerHeight + 0.5) out.push('the window itself');
  for (const e of all) { const r = e.getBoundingClientRect(), name = (e.innerText || e.getAttribute('aria-label') || e.className).split('\n').join(' '); if (r.left < box.left - 1 || (r.right > box.right + 1 && !e.matches('.hm-x'))) out.push('over the edge: ' + name); if (pane.contains(e) && (r.right > room.right + 1 || r.left < room.left - 1)) out.push('off the side: ' + name); if (e.scrollWidth > e.clientWidth + 1 && !e.matches('.card, .hm-x, .tab')) out.push('cut off: ' + name); }
  const go = v.querySelector('.hm-go'), r = go?.getBoundingClientRect(); if (r && (r.bottom > room.bottom + 1 || r.top < room.top - 1)) out.push('out of sight: ' + go.innerText);
  for (const e of v.querySelectorAll('.card')) for (const over of e.querySelectorAll('.big, .piece .pay')) { const a = e.querySelector('.cm')?.getBoundingClientRect(), b = over.getBoundingClientRect(); if (a && a.left < b.right && b.left < a.right && a.top + 2 < b.bottom && b.top < a.bottom - 2) out.push('one over the other: ' + e.innerText); } return out;
}, view);

/** What the card on the model says: the price, or that it is his. */
const card = (p, had) => p.evaluate((had) => window.__bunker.children.list.some((i) => i.texture?.key === `store:upgrade:${had}`), had);

describe('the Company Store', { concurrency: 2, skip: !SITE && 'set WORLD_SITE to the shared build' }, () => {
  for (const [name, size, line] of [['desktop', DESK, {}], ['phone', PHONE, { delay: 100, jitter: 60 }], ['phone-side', SIDE, {}]]) about(`right round, both ways, and nothing had to be put right: ${name}`, async (c) => {
    const [a, b] = await Promise.all([c.open('alice', { size, line }), c.open('bob', { size, line })]); await Promise.all([inside(a), inside(b)]); await Promise.all([watch(a), watch(b)]); await beside(a, 3);
    await a.evaluate(() => window.__bunker.walkTo({ x: 16.4, y: 10.6 })); await sleep(3200); await shot(a, `${name}-1-lobby`);
    await through(a, 'store'); await beside(a, 2); await shot(a, `${name}-2-in`); await a.evaluate(() => window.__bunker.walkTo({ x: 4.6, y: 2 })); await sleep(2500); await shot(a, `${name}-3-middle`);
    await Promise.all([through(a, 'wing-1'), through(b, 'wing-1')]); await beside(a, 2); await shot(a, `${name}-4-wing`); await Promise.all([through(a, 'lobby'), through(b, 'store')]); await shot(b, `${name}-5-from-the-wing`); await through(b, 'lobby');
    for (const p of [a, b]) { assert.equal(await p.evaluate(() => window.__fixes?.length ?? 0), 0, 'put right'); assert.deepEqual(p.errors, []); }
  });

  about('on the map, by its name, and there at a click; and by its address', async (c) => {
    const [a, b] = await Promise.all([c.open('alice'), c.open('bob', { path: 'room=store' })]); await inside(a); await inside(b, 'store'); await a.click('#map-btn'); await shot(a, 'map'); await a.click('#map-view button.place:has-text("COMPANY STORE")'); await inside(a, 'store');
    await until(async () => (await state(a)).others.length === 1, 'the two see each other'); await shot(a, 'by-map'); for (const p of [a, b]) assert.deepEqual(p.errors, []);
  });

  for (const [name, size] of [['desktop', DESK], ['phone', PHONE], ['phone-side', SIDE]]) about(`buying, selling and the larger room, everything in sight: ${name}`, async (c) => {
    await owning(c, (h, add, d) => {
      h.caps = 6000; h.things.all = h.things.all.filter((t) => t.what !== 'shelf'); const caught = { perch: [220, 245, 314], bream: [380], sardine: [140, 151], lampfish: [310], trout: [440], koi: [770], constellation: [230] }; d.fish = {};
      for (const [what, all] of Object.entries(caught)) { d.fish[what] = [all.length, Math.max(...all)]; for (const mm of all) add(what, { mm }); } for (const what of ['frame', 'window', 'geiger', 'cooler', 'armchair', 'stool', 'nephew', 'shelf']) add(what);
    });
    const a = await c.open('alice', { size, path: 'room=store' }); a.finger = !!size.hasTouch; await inside(a, 'store'); await a.evaluate(() => window.__world.session.homes.look()); await day(a, 20_820 + TURNS.findIndex((_, i) => twoOf(20_820 + i)[1] === 'armchair')); await sleep(700);
    assert.ok(await card(a, false)); const look = async (view, n) => { await sleep(250); await shot(a, `${name}-${n}`); if (view) assert.deepEqual(await wrong(a, view), [], n); }, shut = (view) => touch(a, a.locator(`#${view} .hm-x`));
    await use(a, 'Glow-Cola Stool'); await reads(a, 'store-view', /Buy for 400/); await look('store-view', '6-buy'); await shut('store-view'); await use(a, 'Executive Armchair'); await reads(a, 'store-view', /Here for 6 more hours/); await look('store-view', '7-buy-today'); await shut('store-view');
    await use(a, 'Counter'); await reads(a, 'things-view', /Tap what to sell/); await look('things-view', '8-sell'); await press(a, 'things-view', 'Common'); await reads(a, 'things-view', /Sell 4 for 60/); await look('things-view', '9-sell-several');
    await touch(a, a.locator('#things-view .card', { hasText: '77.0 cm' })); await press(a, 'things-view', 'Sell 5 for'); await reads(a, 'things-view', /Among them: 1 rare/); await look('things-view', '10-sell-asks-again');
    // Furniture at the same counter: what came with the room is there, but isn't bought.
    await press(a, 'things-view', 'Furniture'); await reads(a, 'things-view', /Tap what to sell[\s\S]*half of what it cost/); await look('things-view', '20-sell-furniture'); await touch(a, a.locator('#things-view .card.kept')); await reads(a, 'things-view', /came with the room/); await look('things-view', '21-not-for-sale');
    for (const w of ['Stool', 'Armchair']) await touch(a, a.locator('#things-view .card', { hasText: w })); await press(a, 'things-view', 'Sell 2 for 1,450 CAPS'); await reads(a, 'things-view', /Really sell for 1,450[\s\S]*Among them: your Executive Armchair. Buying it again costs 2,500 CAPS/); await look('things-view', '22-sell-furniture-asks-again'); await shut('things-view');
    await touch(a, a.locator('#things-btn')); await touch(a, a.locator('#things-view .card', { hasText: 'Cooler' })); await reads(a, 'things-view', /Sell for 750 CAPS[\s\S]*half of what it cost/); await look('things-view', '23-inventory-furniture');
    // One dear piece on its own: asked again, in red, with what it would cost to have it back.
    await touch(a, a.locator('#things-view .card', { hasText: 'Armchair' })); await press(a, 'things-view', 'Sell for 1,250'); await reads(a, 'things-view', /Really\? 1,250[\s\S]*Buying it again costs 2,500 CAPS/); await look('things-view', '24-sell-armchair-asks-again'); await press(a, 'things-view', 'Fish'); await reads(a, 'things-view', /Sell for 400/); await look('things-view', '11-inventory'); await shut('things-view');
    await use(a, 'Standard Residence'); await reads(a, 'store-view', /Room upgrade[\s\S]*Upgrade for 5,000/i); await look('store-view', '12-larger-room'); await press(a, 'store-view', 'Upgrade for'); await reads(a, 'store-view', /Everything came along/); await look('store-view', '13-larger-room-bought');
    await shut('store-view'); await use(a, 'Executive Armchair'); await reads(a, 'store-view', /1,500 CAPS short/); await look('store-view', '14-not-enough'); await shut('store-view'); // The card on the model says so too, and so does its window: it is his, and can't be bought again.
    assert.ok(await card(a, true)); await a.evaluate(() => window.__bunker.walkTo({ x: 3.2, y: 5.3 })); await sleep(1800); await look(undefined, '15-larger-room-yours'); await use(a, 'Standard Residence'); await reads(a, 'store-view', /Yours already/i); assert.ok(await a.locator('#store-view .hm-go').isDisabled()); await look('store-view', '16-larger-room-yours-window'); await press(a, 'store-view', 'Go to my room'); await inside(a, 'home-1'); await sleep(900); await look(undefined, '17-residence');
    const put = (what, x, y, turn) => a.evaluate(([what, x, y, turn]) => { const { homes } = window.__world.session; homes.put({ id: homes.things.all.find((t) => t.what === what).id, what, x, y, turn }); }, [what, x, y, turn]).then(() => until(() => a.evaluate((w) => window.__world.session.homes.view.pieces.some((q) => q.what === w), what), what));
    for (const q of [['frame', 3, 0, 0], ['window', 5, 0, 0], ['geiger', 0, 4.5, 1], ['cooler', 6.5, 2, 0], ['armchair', 3, 4, 0], ['nephew', 7, 4.5, 0], ['stool', 5, 4, 0]]) await put(...q); await until(() => a.evaluate(() => !window.__world.session.homes.waiting), 'all of it said'); await sleep(900); assert.equal(await a.evaluate(() => window.__world.session.homes.view.pieces.length), 12); await look(undefined, '18-residence-furnished');
    await touch(a, a.locator('#arrange-btn')); await until(() => a.evaluate(() => document.documentElement.classList.contains('arranging') && window.__bunker.hold), 'arranging'); await sleep(1200); await look(undefined, '19-residence-arranging'); assert.deepEqual(a.errors, []);
  });

  about('the store’s windows on other screens, small and large, upright and on their side', async (c) => {
    await owning(c, (h, add) => { h.caps = 12_345; for (let i = 0; i < 18; i++) add(i % 2 ? 'perch' : 'haddock', { mm: 200 + i }); for (const what of ['frame', 'window', 'geiger', 'cooler', 'armchair', 'stool', 'nephew', 'shelf']) add(what); }); const a = await c.open('alice', { size: PHONE, path: 'room=store' }); await inside(a, 'store'); await a.evaluate(() => window.__world.session.homes.look());
    const all = []; for (const finger of [true, false]) for (const [width, height] of [[320, 568], [375, 667], [430, 932], [568, 320], [667, 375], [740, 340], [844, 390], [932, 430], [768, 1024], [1024, 768]]) {
      a.finger = finger; await a.setViewportSize({ width, height }); await sleep(300); await use(a, 'Standard Residence'); await reads(a, 'store-view', /Room upgrade[\s\S]*Upgrade for 5,000/i); all.push(...(await wrong(a, 'store-view')).map((w) => `buying at ${width} x ${height}${finger ? '' : ', mouse'}: ${w}`)); await touch(a, a.locator('#store-view .hm-x'));
      await use(a, 'Counter'); await reads(a, 'things-view', /Tap what to sell/); await press(a, 'things-view', 'Uncommon'); await reads(a, 'things-view', /Sell 9 for 360/); all.push(...(await wrong(a, 'things-view')).map((w) => `selling at ${width} x ${height}${finger ? '' : ', mouse'}: ${w}`));
      await press(a, 'things-view', 'Furniture'); await touch(a, a.locator('#things-view .card', { hasText: 'Armchair' })); await press(a, 'things-view', 'Sell 1 for 1,250'); await reads(a, 'things-view', /Really sell for 1,250/); all.push(...(await wrong(a, 'things-view')).map((w) => `selling furniture at ${width} x ${height}${finger ? '' : ', mouse'}: ${w}`)); await touch(a, a.locator('#things-view .hm-x'));
    }
    // (Playwright itself cancels a tap whose button is still moving, and taps again: the browser says so. The game and Phaser cancel a touch only where that can be done.)
    assert.deepEqual(all, []); assert.deepEqual(a.errors.filter((e) => !e.startsWith('Ignored attempt to cancel a touchstart event')), []);
  });

  about('between the Store and the Residential Wing there is wall: seen from the wing always, in the Store only while the wing is drawn beside it', async (c) => {
    const a = await c.open('alice', { path: 'room=store' }); await inside(a, 'store'); const store = (f) => a.evaluate((f) => { const s = window.__bunker.game.scene.scenes.find((q) => q.room?.id === 'store' && q.content); return s && (0, eval)(f)(s); }, f);
    const now = await store('(s) => [s.content.on.alpha, s.beside.some((b) => b.id === "wing-1")]'); if (!now[1]) assert.equal(now[0], 0, 'not alone'); await beside(a, 2); await until(() => store('(s) => s.beside.some((b) => b.id === "wing-1") && s.content.on.alpha === 1'), 'the wall');
    // Out before anything is drawn next door again, and round to the wing: there all the same.
    await through(a, 'lobby'); await until(() => a.evaluate(() => window.__bunker.beside.some((b) => b.id === 'wing-1')), 'the wing'); assert.equal(await store('(s) => s.content.on.alpha'), 1); await through(a, 'wing-1'); await beside(a, 2); assert.equal(await store('(s) => s.content.on.alpha'), 1); await shot(a, 'from-the-wing'); assert.deepEqual(a.errors, []);
  });
});
