// Fishing together, in real pages (hidden Brave): what each does with their own rod, what the other sees of it, the handbook,
// and what is left of it all after a cut line, a new page and a new start of the server. Run as two-browsers.test.mjs is.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { Case, DESK, inside, PHONE, SITE, sleep, state } from './browsers.mjs';
import { load } from './harness-more.mjs';
import { website } from './website.mjs';

const { ONLY: only, SHOTS } = process.env, RAIL = [7.3, 11.05], STOOL = [3.55, 8.9];
const until = async (f, what, ms = 12_000) => { let v; for (const end = Date.now() + ms; ;) { v = await f(); if (v) return v; assert.ok(Date.now() < end, 'never: ' + what); await sleep(50); } };
const about = (name, f) => test(name, { skip: only && !new RegExp(only).test(name) && 'not asked for' }, async () => { const c = new Case(); try { await c.start(); await f(c); } finally { await c.close(); } });
const POOL = { path: 'room=reactor' };
const go = async (p, [x, y]) => { await until(() => p.evaluate(([x, y]) => window.__bunker.walkTo({ x, y }), [x, y]), 'a way there'); await until(async () => { const { at } = await state(p); return Math.hypot(at.x - x, at.y - y) < 0.35; }, `at ${x}, ${y}`); await sleep(350); };
const press = (p) => (p.viewportSize().width < 700 ? p.tap('#act') : p.keyboard.press('e'));
/** Him with his rod: how it stands on his own screen, and for the world. */
const mine = (p) => p.evaluate(() => { const n = window.__world.session, r = window.__bunker.content.railing; return { on: !!r?.on, phase: r?.round.phase, cast: r?.round.cast, world: n.actors.get(n.self)?.rod?.is, seat: n.actors.get(n.self)?.seat, book: n.fish.book, kept: n.fish.kept }; });
const rod = async (p) => { await press(p); await until(async () => { const m = await mine(p); return m.on && m.world === 'up'; }, 'a rod'); };
/** The others with a rod, as they're drawn here. */
const others = (p) => p.evaluate(() => { const s = window.__bunker, r = s.content.railing; return [...s.crew.anglers()].map((a) => { const o = r.others.all.get(a.id); return { rod: a.rod, seat: a.seat, fish: !!o?.fish.visible, tag: o?.tag.visible ? o.tag.text : '', stool: o?.stool }; }); });
/** He plays it himself, as well as anybody can, until there's a card. */
const catches = (p, ms = 70_000) => p.evaluate((ms) => new Promise((ok, no) => {
  const r = window.__bunker.content.railing.round, end = performance.now() + ms; let cast = false;
  const t = setInterval(() => { if (r.phase === 'ready' || (r.phase === 'card' && !cast)) { r.press(); r.release(); cast = true; } if (r.phase === 'bite') r.press(); if (r.phase === 'reel') { if (r.tension > 0.8) r.release(); else r.held = true; }
    if (r.phase === 'card' && cast) { clearInterval(t); ok({ kind: r.cast.kind, cm: r.cast.cm }); } else if (performance.now() > end) { clearInterval(t); no(new Error(`still ${r.phase} ${JSON.stringify(r.cast)}`)); } }, 30);
}), ms);
const phase = (p, what, ms) => until(async () => what.includes((await mine(p)).phase), what.join(), ms);
const book = (p) => p.evaluate(() => ({ open: !document.getElementById('book-view').hidden, got: [...document.querySelectorAll('#book-view .got')].map((e) => [e.querySelector('b').textContent, e.querySelector('em').textContent]), foot: document.querySelector('#book-view .sheet > .foot').textContent, card: document.querySelector('#book-view .fish-card h3')?.textContent, cm: document.querySelector('#book-view .fish-card .cm')?.textContent, send: [...document.querySelectorAll('#book-view .send > *')].map((e) => e.textContent) }));
const quiet = (...all) => { for (const p of all) assert.deepEqual(p.errors, []); };

describe('fishing together', { concurrency: 2, skip: !SITE && 'set WORLD_SITE to the shared build' }, () => {
  about('one on the stool and one at the railing: each sees the other\'s rod, line and catch, with its name; and one to a place', async (c) => {
    const [a, b] = await Promise.all([c.open('alice', { size: DESK, ...POOL }), c.open('bob', { size: PHONE, line: { delay: 60, jitter: 40 }, ...POOL })]); await Promise.all([inside(a, 'reactor'), inside(b, 'reactor')]); await go(a, RAIL); await go(b, STOOL);
    const laid = (p) => p.evaluate(() => window.__bunker.content.railing.laid.map((l) => l.rod.visible)); assert.deepEqual(await laid(a), [true, true]); await press(b); await until(async () => (await mine(b)).world === 'up', 'on the stool with a rod'); assert.equal((await mine(b)).seat, 2); await rod(a);
    await until(async () => (await others(a))[0]?.stool === 0, 'seen on the stool'); assert.deepEqual(await laid(a), [false, true], 'the rod that lay there is in his hands'); await until(async () => (await others(b))[0]?.rod.is === 'up', 'hers, on the phone');
    const seen = [], watch = (async () => { while (!seen.done) { const [o] = await others(b); if (o && seen.at(-1)?.rod.is !== o.rod.is) seen.push(o); await sleep(60); } })(), got = await catches(a);
    const [o] = await until(async () => { const l = await others(b); return l[0]?.tag && l; }, 'her catch and its name'); assert.ok(o.fish); assert.equal(o.rod.kind, got.kind); assert.ok(o.tag.endsWith(`\n${got.cm.toFixed(1)} cm`), o.tag); if (SHOTS) await b.screenshot({ path: `${SHOTS}/fishing-seen.png` });
    seen.done = true; await watch; assert.deepEqual(seen.map((s) => s.rod.is), ['up', 'out', 'reel', 'shown']); assert.ok(seen.slice(0, 3).every((s) => !('kind' in s.rod) && !s.fish), 'not a word of it before it is out');
    assert.deepEqual(Object.keys((await mine(a)).book), [got.kind]); assert.deepEqual((await mine(b)).book, {}); await b.tap('.fish-up'); await until(async () => !(await others(a)).length, 'up from the stool: his rod is back'); assert.deepEqual(await laid(a), [true, true]);
    // Beside her there's no place for another: nothing is offered. A step further on there is.
    await go(b, [7.75, 11.05]); await sleep(400); assert.ok(!(await b.evaluate(() => window.__bunker.interact.near?.name === 'Angling Club')), 'her place'); await go(b, [9.3, 10.4]); await until(() => b.evaluate(() => window.__bunker.interact.near?.name === 'Angling Club'), 'his own'); await rod(b); quiet(a, b);
  });

  about('his handbook: there in every room once he has caught something, with his biggest and its picture; there again on a new page; a visitor\'s says it goes', async (c) => {
    const [a, v] = await Promise.all([c.open('alice', { size: DESK, ...POOL }), c.open('', { size: PHONE, ...POOL })]); await Promise.all([inside(a, 'reactor'), inside(v, 'reactor')]); await Promise.all([go(a, RAIL), go(v, STOOL)]); await rod(a); await press(v); await until(async () => (await mine(v)).world === 'up', 'a visitor with a rod');
    const [one, his] = await Promise.all([catches(a), catches(v)]); assert.equal((await mine(a)).kept, true); assert.equal((await mine(v)).kept, false); await a.evaluate(() => document.querySelector('.fish-card .x').click());
    await a.keyboard.press('b'); let q = await book(a); assert.equal(q.open, true); assert.equal(q.got.length, 1); assert.match(q.foot, /^1 OF 20 KINDS · 1 CAUGHT$/); const cast = (await mine(a)).phase; await a.keyboard.press('Space'); await a.keyboard.press('w'); await sleep(300); assert.equal((await mine(a)).phase, cast, 'nothing is cast behind it'); await a.click('#book-view .got');
    await a.waitForSelector('#book-view .send > *'); q = await book(a); assert.equal(q.cm, `${one.cm.toFixed(1)} cm`); assert.deepEqual(q.send, ['Copy', 'Save', 'Post on X']); const [file] = await Promise.all([a.waitForEvent('download'), a.click('#book-view .send button:has-text("Save")')]); assert.match(file.suggestedFilename(), /^glowing-futures-[a-z-]+\.png$/);
    const post = await a.getAttribute('#book-view .send a', 'href'); assert.match(post, /^https:\/\/x\.com\/intent\/post\?text=Caught%20in%20the%20reactor%20pool/); assert.ok(!/alice|0x|who=/.test(post)); if (SHOTS) await a.screenshot({ path: `${SHOTS}/fishing-book.png` }); await a.keyboard.press('Escape'); assert.equal((await book(a)).open, false); assert.equal((await mine(a)).on, true, 'still fishing');
    await v.evaluate(() => document.querySelector('.fish-card .x').click()); await v.tap('#book-btn'); await v.tap('#book-view .got'); q = await book(v); assert.equal(q.cm, `${his.cm.toFixed(1)} cm`); assert.match(q.foot, /YOU ARE VISITING/); await v.waitForSelector('#book-view .send > *'); if (SHOTS) await v.screenshot({ path: `${SHOTS}/fishing-book-phone.png` }); await v.tap('#book-view .x');
    // In another room, and on a new page.
    await a.goto(a.url_.replace('room=reactor', 'room=mine'), { waitUntil: 'commit' }); await inside(a); await until(async () => Object.keys((await mine(a).catch(() => ({ book: {} }))).book ?? {}).length || a.evaluate(() => Object.keys(window.__world.session.fish.book).length), 'his book again'); await until(() => a.evaluate(() => !document.getElementById('book-btn').hidden), 'the button'); assert.deepEqual(await a.evaluate(() => window.__world.session.fish.book), { [one.kind]: [1, Math.round(one.cm * 10)] }); await a.click('#book-btn'); assert.equal((await book(a)).got.length, 1); quiet(a, v);
  });

  about('the line goes while it bites, and the server while it is reeled in: nothing is lost that he was shown, and he fishes on', async (c) => {
    const a = await c.open('alice', { size: DESK, ...POOL }); await inside(a, 'reactor'); await go(a, RAIL); await rod(a); const first = catches(a); await phase(a, ['reel'], 30_000); const on = await until(async () => (await mine(a)).cast?.kind && (await mine(a)).cast, 'told what it is'); a.line.cut(); const got = await first; assert.deepEqual([got.kind, got.cm], [on.kind, on.cm], 'the same one'); await sleep(300); assert.deepEqual((await mine(a)).book, { [got.kind]: [1, Math.round(got.cm * 10)] });
    await a.evaluate(() => { const r = window.__bunker.content.railing.round; r.press(); r.release(); }); await phase(a, ['wait'], 5000); const port = c.port; await c.kill('SIGKILL'); await sleep(900); await c.start({ port, data: c.data }); await inside(a, undefined, 40_000); await until(() => a.evaluate(() => window.__world.session.fish.kept), 'knows him'); assert.deepEqual(await a.evaluate(() => window.__world.session.fish.book), { [got.kind]: [1, Math.round(got.cm * 10)] });
    // (Everybody starts in the Lobby again.)
    await sleep(2100); await a.evaluate(() => { history.replaceState({ room: 'reactor' }, '', '?room=reactor'); window.dispatchEvent(new PopStateEvent('popstate', { state: { room: 'reactor' } })); }); await inside(a, 'reactor'); await go(a, RAIL); await rod(a); const next = await catches(a), { book: all } = await mine(a); assert.equal(Object.values(all).reduce((n, [k]) => n + k, 0), 2); assert.ok(all[next.kind]); quiet(a);
  });

  about('he walks off, takes the map, and leaves with his rod out: nobody sees a rod that isn\'t there', async (c) => {
    const [a, b] = await Promise.all([c.open('alice', { size: DESK, ...POOL }), c.open('bob', { size: PHONE, ...POOL })]); await Promise.all([inside(a, 'reactor'), inside(b, 'reactor')]); await go(a, RAIL); await rod(a); await until(async () => (await others(b)).length === 1, 'seen');
    await a.keyboard.press('Escape'); await until(async () => !(await others(b)).length && !(await mine(a)).world, 'packed up'); await rod(a); await until(async () => (await others(b)).length === 1, 'seen again'); await a.evaluate(() => { const r = window.__bunker.content.railing.round; r.press(); r.release(); }); await until(async () => (await others(b))[0]?.rod.is === 'out', 'the line out');
    await sleep(1500); await a.evaluate(() => { history.replaceState({ room: 'mine' }, '', '?room=mine'); window.dispatchEvent(new PopStateEvent('popstate', { state: { room: 'mine' } })); }); await until(async () => (await state(a)).room === 'mine', 'in the mine'); await until(async () => !(await others(b)).length, 'gone with her');
    assert.equal(await b.evaluate(() => window.__bunker.content.railing.others.all.size), 0, 'nothing of it left on his screen'); await go(b, STOOL); await press(b); await until(async () => (await mine(b)).world === 'up', 'his'); await b.reload({ waitUntil: 'commit' }); await inside(b); await until(async () => !(await mine(b)).world, 'a page that starts again has none'); quiet(a, b);
  });
});

// The website puts its own Service Desk button over the game, long or round, and neither knows of the other's: website/bunker-entrance.css, bunker/src/fishing/panel.css and book.css.
const clear = (g, when) => g.evaluate((when) => {
  const box = frameElement.getBoundingClientRect(), $ = (q) => document.querySelector(q), ours = ['book', 'hand', 'up', 'core', 'gauge', 'card'], set = (q, f) => $(q) && f($(q));
  if (when === 'walking' && document.documentElement.classList.contains('touch')) set('#act', (e) => { e.hidden = false; e.textContent ||= 'Use'; });
  set('.fish-core b', (e) => { e.textContent = 'EXCEPTIONALLY COSY'; }); set('.fish-core', (e) => { e.hidden = when === 'reeling'; }); set('.fish-gauge', (e) => e.classList.toggle('away', when !== 'reeling')); set('.fish-card', (e) => { e.style.animation = 'none'; });
  const all = Object.entries({ book: '#book-btn', hand: '.fish-btn', up: '.fish-up', core: '.fish-core', gauge: '.fish-gauge', card: '.fish-card', act: '#act', map: '#map-btn', geiger: '#geiger', status: '.status', desk: '#bk-desk-btn', morale: '.shift-call' }).flatMap(([name, q]) => {
    const e = $(q) ?? parent.document.querySelector(q); if (!e?.checkVisibility({ checkVisibilityCSS: true, checkOpacity: true })) return [];
    const { left, top, right, bottom } = e.getBoundingClientRect(), [x, y] = e.ownerDocument === document ? [box.left, box.top] : [0, 0]; return right > left ? [{ name, l: left + x, r: right + x, t: top + y, b: bottom + y }] : []; });
  const wrong = all.filter((a) => ours.includes(a.name) && (a.l < 0 || a.t < 0 || a.r > parent.innerWidth || a.b > parent.innerHeight)).map((a) => a.name + ' off the screen');
  all.forEach((a, i) => { if (ours.includes(a.name)) for (const b of all.slice(i + 1)) if (a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1) wrong.push(`${a.name} on ${b.name}`); });
  return { wrong, there: all.map((a) => a.name) }; }, when);
const { KINDS } = load('bunker/src/fishing/catches.js');
// The handbook with all twenty in it, and one of its pages: every name in its own tile, whatever is to press big enough for a finger, and the foot at the bottom.
const leaf = (g, page) => g.evaluate((page) => {
  const $ = (q) => document.querySelector('#book-view ' + q), all = (q) => [...document.querySelectorAll('#book-view ' + q)].filter((e) => e.checkVisibility()), R = (e) => e.getBoundingClientRect(), wrong = [], sheet = $('.sheet'), was = $('.list').scrollTop = 90, kept = $('.list').scrollTop;
  if (page === undefined) $('.back')?.click(); else { all('.list button')[page]?.click(); if ($('.list').checkVisibility() && Math.abs($('.list').scrollTop - kept) > 2) wrong.push(`the list jumps from ${kept} to ${$('.list').scrollTop}, not ${was}`); }
  for (const e of all('.list button')) for (const q of e.children) { const o = R(e), i = R(q); if (i.left < o.left - 1 || i.right > o.right + 1 || i.bottom > o.bottom - 2) wrong.push(`${e.querySelector('b').textContent}: ${q.tagName} out of its tile`); }
  for (const e of all('button, a')) { const r = R(e); if (r.width < 43.9 || r.height < 43.9) wrong.push(`${e.textContent.slice(0, 12)} is ${Math.round(r.width)}x${Math.round(r.height)}`); }
  if (sheet.scrollWidth > sheet.clientWidth + 1 || R(sheet).right > innerWidth + 1) wrong.push('wider than the screen'); if (sheet.scrollHeight <= sheet.clientHeight + 1 && R(sheet).bottom - R($('.sheet > .foot')).bottom > 6) wrong.push('its foot is not at the bottom'); return wrong; }, page);
const SCREENS = [['alice', { viewport: { width: 1280, height: 800 } }, RAIL, [[1280, 800], [1728, 1000], [1366, 640], [1024, 620], [1010, 760], [1000, 700], [900, 700], [900, 500], [820, 690]]],
  ['bob', { viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true }, [9.3, 10.4], [[390, 780], [430, 860], [360, 640], [320, 568], [780, 390], [844, 390], [844, 331], [932, 430], [740, 360], [667, 375], [667, 331], [568, 320], [820, 1180], [768, 1024], [1180, 820]]]];

describe('fishing in the website, in real pages', { skip: !SITE && 'set WORLD_SITE to the shared build' }, () => {
  test('on 24 sizes of screen nothing of it is on another button, or under the website\'s own', { skip: only && !new RegExp(only).test('sizes') && 'not asked for' }, async () => {
    const dir = mkdtempSync(join(tmpdir(), 'world-website-')), c = new Case();
    try {
      website(SITE, join(dir, 'site')); await c.start({ site: join(dir, 'site') });
      await Promise.all(SCREENS.map(async ([as, size, at, sizes]) => {
        const p = await c.open(as, { size, path: 'room=reactor#bunker' }), g = await until(() => p.frames().find((f) => f.url().includes('/bunker/')), 'the game'), wrong = [];
        await until(() => g.evaluate(() => window.__bunker?.room.id === 'reactor' && !window.__bunker.entering && !!window.__world?.session.whole).catch(() => false), 'in the Reactor Room', 40_000);
        const each = async (when, ...needs) => { for (const [width, height] of sizes) { await p.setViewportSize({ width, height }); await sleep(250); const q = await clear(g, when); for (const n of needs) assert.ok(q.there.includes(n), `${as} ${width}x${height} ${when}: no ${n}`); wrong.push(...q.wrong.map((w) => `${width}x${height} ${when}: ${w}`)); if (SHOTS) await p.screenshot({ path: `${SHOTS}/fishing-${width}x${height}-${when}.png` }); } await p.setViewportSize(size.viewport); };
        await each('walking', 'book', 'desk', 'map'); await g.evaluate(([x, y]) => { document.querySelector('#act').hidden = true; window.__bunker.walkTo({ x, y }); }, at); await until(() => g.evaluate(([x, y]) => Math.hypot(window.__bunker.here.x - x, window.__bunker.here.y - y) < 0.35, at), 'at the railing'); await sleep(400);
        await g.evaluate(() => window.__bunker.interact.list.find((e) => e.name === 'Angling Club').use()); await until(async () => (await clear(g, 'ready')).there.includes('hand'), 'a rod'); await each('ready', 'hand', 'up', 'core', 'desk'); await each('reeling', 'hand', 'gauge', 'desk');
        await g.evaluate(() => { const { round, panel } = window.__bunker.content.railing, got = { kind: 'committee', cm: 110.4 }; round.phase = 'card'; round.cast = got; panel.inspected(got); }); await each('card', 'hand', 'up', 'card', 'desk'); assert.deepEqual(wrong, []);
        await g.evaluate((kinds) => { const f = window.__world.session.fish; f.book = Object.fromEntries(kinds.map((k, i) => [k, [i + 1, 1104]])); f.changed(); document.getElementById('book-btn').click(); }, KINDS);
        for (const [width, height] of sizes) { await p.setViewportSize({ width, height }); await sleep(200); for (const page of [undefined, 12]) { wrong.push(...(await leaf(g, page)).map((w) => `${width}x${height}: ${w}`)); if (SHOTS) await p.screenshot({ path: `${SHOTS}/handbook-${width}x${height}-${page ?? 'all'}.png` }); } } assert.deepEqual(wrong, []);
      }));
    } finally { await c.close(); rmSync(dir, { recursive: true, force: true }); }
  });
});
