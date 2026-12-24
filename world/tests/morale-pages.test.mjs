// Morale in real pages: keys, a real finger, the crowd in a doorway, and what must close it. Run as two-browsers.test.mjs is.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { Bot } from './bots.mjs';
import { Case, PHONE, SITE, inside, sleep } from './browsers.mjs';
import { rooms } from './harness-more.mjs';

const { ONLY: only, SHOTS } = process.env;
const about = (name, f) => test(name, { skip: only && !new RegExp(only).test(name) && 'not asked for', timeout: 120_000 }, async () => { const c = new Case(); try { await c.start(); await f(c); } finally { await c.close(); } });
const shot = (p, name) => SHOTS && p.screenshot({ path: `${SHOTS}/morale-${name}.png` });
const until = async (f, what, ms = 10_000) => { for (const end = Date.now() + ms; ;) { const v = await f(); if (v) return v; if (Date.now() > end) throw new Error('never: ' + what); await sleep(30); } };
const at = (p) => p.evaluate(() => ({ ...window.__bunker.here }));
const sent = (p) => p.evaluate(() => { const s = window.__world.session, { morale } = s; window.__sent = []; s.morale = (c) => { window.__sent.push(c); morale.call(s, c); }; });
const open = (p) => p.locator('.shift-picker[open]').count();
const notes = (p) => p.locator('.shift-note').count();
const clean = (...l) => { for (const p of l) assert.deepEqual(p.errors, []); };

describe('Morale in real pages', { concurrency: 2, skip: !SITE && 'set WORLD_SITE to the shared build' }, () => {
  about('by keys: Tab to it, Enter, along it and one word sent once; held keys and walking keys do nothing; after it he walks again', async (c) => {
    const p = await c.open('alice'), b = await c.open('bob'); await Promise.all([inside(p, 'lobby'), inside(b, 'lobby')]); await sent(p);
    await p.keyboard.down('d'); await sleep(400); const was = await (async () => { await p.focus('.shift-call'); await p.keyboard.down('Enter'); await until(() => open(p), 'open'); await sleep(200); return at(p); })();
    for (let i = 0; i < 6; i++) { await p.keyboard.down('Enter'); await sleep(40); } // (held: repeats)
    assert.deepEqual(await p.evaluate(() => window.__sent), [], 'a held key sends nothing'); await p.keyboard.up('Enter'); await p.keyboard.up('d');
    for (const k of ['w', 'a', 'ArrowUp', 'e', 'm', '1']) await p.keyboard.press(k, { delay: 60 });
    assert.deepEqual(await at(p), was, 'he stands'); assert.equal(await p.evaluate(() => document.getElementById('map')?.hidden ?? true), true, 'no map');
    const names = []; for (let i = 0; i < 11; i++) { names.push(await p.evaluate(() => document.activeElement.textContent)); await p.keyboard.press('Tab'); }
    assert.deepEqual(names, ['Glowing', 'Surprise', 'Lovely', 'Morning, shift!', 'Thanks, all.', 'Clocking off.', 'Still glowing.', 'Coffee’s glowing too.', 'Ceiling’s holding.', 'Quiet', 'Close']);
    await p.keyboard.press('Escape'); assert.equal(await open(p), 0); assert.deepEqual(await p.evaluate(() => window.__sent), []);
    await p.focus('.shift-call'); await p.keyboard.press(' '); await until(() => open(p), 'open by Space'); for (let i = 0; i < 4; i++) await p.keyboard.press('Tab'); await p.keyboard.press('Enter');
    await until(() => b.locator('.shift-note:text-is("Thanks, all.")').count(), 'Bob sees it'); assert.deepEqual(await p.evaluate(() => window.__sent), ['thanks']); assert.equal(await open(p), 0);
    await p.click('.shift-call'); assert.ok(await p.locator('.shift-choice:disabled').count() >= 8, 'all wait'); assert.match(await p.locator('.shift-choice', { hasText: 'Thanks, all.' }).textContent(), / (2|3)\ds$/); await p.keyboard.press('Escape');
    const from = await at(p); await p.keyboard.down('a'); await sleep(500); await p.keyboard.up('a'); const to = await at(p); assert.ok(Math.hypot(to.x - from.x, to.y - from.y) > 0.3, 'the keys are his again');
    await sleep(3000); assert.equal(await notes(b), 0); clean(p, b);
  });

  about('by a real finger, upright and sideways: swiping scrolls and never sends; a tap sends once; a tap beside it only closes', async (c) => {
    // (A page of its own for each size: a headless page that is resized no longer scrolls at the new bottom, whatever is there.)
    await Promise.all([[320, 568], [390, 780], [568, 320], [844, 390]].map(async ([width, height], i) => {
    const p = await c.open(['alice', 'bob'][i], { size: { ...PHONE, viewport: { width, height } } }); await inside(p, 'lobby'); await sent(p); const cdp = await p.ctx.newCDPSession(p);
    const finger = async (points) => { const t = ([x, y]) => [{ x, y }]; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: t(points[0]) }); for (const q of points.slice(1)) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: t(q) }); await sleep(16); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
    const mid = async (s) => { const r = await p.locator(s).first().boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
      await sleep(700); const was = await at(p);
      await finger([await mid('.shift-call')]); await until(() => open(p), 'open'); await sleep(500);
      const [, y] = await mid('.shift-scroll'), x = width * 0.55; await finger(Array.from({ length: 14 }, (_, k) => [x - k * 14, y + (k % 2)])); await sleep(500);
      assert.ok(await p.evaluate(() => document.querySelector('.shift-scroll').scrollLeft) > 60, `it moves at ${width}`); assert.deepEqual(await p.evaluate(() => window.__sent.length), 0, 'a swipe sends nothing'); assert.equal(await open(p), 1);
      // The strip is along the bottom, he is in what is left above it, and Close is always there.
      const v = await p.evaluate(() => { const s = window.__bunker, cam = s.cameras.main, d = s.figure, top = document.querySelector('.shift-strip').getBoundingClientRect().top, close = document.querySelector('.shift-close').getBoundingClientRect(); return { hat: (d.hatY - cam.worldView.y) * cam.zoom, feet: (d.body.y - cam.worldView.y) * cam.zoom, x: (d.body.x - cam.worldView.x) * cam.zoom, top, right: close.right, w: innerWidth, small: [...document.querySelectorAll('.shift-strip button')].filter((b) => b.offsetWidth < 44 || b.offsetHeight < 44).length }; });
      assert.ok(v.hat > 0 && v.feet < v.top && v.x > 0 && v.x < v.w, `in sight ${JSON.stringify(v)}`); assert.ok(v.right <= v.w); assert.equal(v.small, 0);
      if (i % 2) await finger([[width / 2, height * 0.3]]); else await finger([await mid('.shift-close')]);
      await until(async () => !(await open(p)), 'closed'); await sleep(300); assert.deepEqual(await at(p), was, 'and he took no step');
      await finger([await mid('.shift-call')]); await until(() => open(p), 'open'); const free = p.locator('.shift-choice:enabled').nth(0); await until(() => free.count(), 'one can be sent'); await free.scrollIntoViewIfNeeded(); const r = await free.boundingBox(); await finger([[Math.min(r.x + r.width / 2, width - 100), r.y + r.height / 2]]);
      await until(() => p.evaluate(() => window.__sent.length === 1), 'sent once'); await sleep(200); assert.equal(await open(p), 0); assert.deepEqual(await at(p), was); await until(async () => await notes(p) || /✓/.test(await p.textContent('.shift-call')), 'he sees his own, or the tick if it does not fit'); await shot(p, `phone-${width}`); clean(p); }));
  });

  about('sixteen in a doorway: at most three, on nobody\'s face, no word of the staff\'s covered, nothing left over; each can be quieted, through a stall, and not in the next room', async (c) => {
    const p = await c.open('alice'); await inside(p, 'lobby'); const crowd = await Promise.all(Array.from({ length: 15 }, () => Bot.in(c.port)));
    const d = rooms.atDoor(rooms.ROOMS.lobby, rooms.linksOf('lobby')[0].door, -0.9); await Promise.all(crowd.slice(0, 12).map((b) => b.walk(d))); await p.evaluate(() => { const s = window.__bunker; s.path = s.findPath(5, 7.5); }); await crowd[12].walk({ x: 6, y: 6 }); await crowd[13].walk({ x: 8.5, y: 8 }); await sleep(800);
    const watch = await p.evaluate(() => { window.__most = 0; window.__bad = []; const hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
      const look = () => { const n = [...document.querySelectorAll('.shift-note')].filter((e) => e.style.visibility === 'visible').map((e) => e.getBoundingClientRect()); window.__most = Math.max(window.__most, n.length);
        for (const [i, r] of n.entries()) { if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) window.__bad.push('off the screen'); for (const q of n.slice(i + 1)) if (hit(r, q)) window.__bad.push('two on each other'); for (const e of document.querySelectorAll('.speech, .shift-call, #map-btn')) { const q = e.getBoundingClientRect(); if (q.width && getComputedStyle(e).visibility !== 'hidden' && hit(r, q)) window.__bad.push('on ' + (e.className || e.id)); } }
        requestAnimationFrame(look); }; look(); return true; }); assert.ok(watch);
    for (const code of ['coffee', 'heart']) { for (const b of crowd) b.morale(code); await until(() => notes(p), 'some are seen'); await shot(p, 'crowd-' + code); await sleep(5200); }
    const seen = await p.evaluate(() => [window.__most, [...new Set(window.__bad)]]); assert.ok(seen[0] >= 1 && seen[0] <= 3, `${seen[0]}`); assert.deepEqual(seen[1], []); assert.equal(await notes(p), 0);
    // One of them, standing apart, is quieted.
    const one = crowd[12], two = crowd[13], pick = async () => { await p.click('.shift-call'); await p.click('.shift-quiet'); await until(() => p.locator('.shift-speaker').count(), 'speakers'); await shot(p, 'quiet'); return p.locator(`.shift-speaker[aria-label$="${one.self}"]`); };
    const b = await pick(); assert.ok(await p.locator('.shift-speaker').count() >= 14, `${await p.locator('.shift-speaker').count()}`); assert.match(await b.getAttribute('aria-label'), /^Quiet/); await b.click(); assert.equal(await open(p), 0);
    const only = async (code, want) => { await sleep(5100); await p.evaluate(() => { window.__who = []; const s = window.__world.session, f = s.onMorale; if (!f.spied) { const g = (id, c) => { f(id, c); }; g.spied = true; s.onMorale = g; } }); one.morale(code); two.morale(code); const end = Date.now() + 1200; const got = new Set(); while (Date.now() < end) { for (const id of await p.evaluate(() => { const m = window.__bunker.crew.morale; return m ? [...m.notes.keys()] : []; })) got.add(id); await sleep(40); } assert.deepEqual([got.has(one.self), got.has(two.self)], want, code); };
    await only('morning', [false, true]);
    await p.evaluate(() => { const end = performance.now() + 2600; Object.defineProperty(window.__world.session, 'silent', { configurable: true, get() { if (performance.now() < end) return true; delete this.silent; return this.silent; } }); }); await sleep(400); assert.equal(await p.locator('.shift-call').count(), 0, 'no button without a line'); await sleep(2800); await p.waitForSelector('.shift-call');
    await only('thanks', [false, true]); p.line.cut(); await sleep(2500); await inside(p, 'lobby'); await only('bang', [false, true]);
    const r = await pick(); assert.match(await r.getAttribute('aria-label'), /^Restore/); await r.click(); await only('off', [true, true]); await (await pick()).click();
    await p.evaluate(() => window.__world.session.travel('mine')).catch(() => {}); await sleep(3500); assert.equal(await notes(p), 0); clean(p);
  });

  about('Doris, the map, a journey and a lost line close it, with nothing sent; not in his own bunker', async (c) => {
    const p = await c.open('alice'); await inside(p, 'lobby'); await sent(p); const shut = async (what, how, back) => { await p.click('.shift-call'); await until(() => open(p), 'open'); await how(); await until(async () => !(await p.locator('.shift-picker[open]').count()), what + ' closes it', 6000); await back?.(); await p.waitForSelector('.shift-call:visible', { timeout: 15_000 }); assert.deepEqual(await p.evaluate(() => window.__sent), [], what); };
    await shut('the line', () => p.line.cut(), () => inside(p, 'lobby'));
    await shut('the map', () => p.evaluate(() => document.getElementById('map-btn').click()), () => p.keyboard.press('Escape'));
    await shut('Doris', () => p.evaluate(() => { window.__now = window.__world.session.doris.now; window.__world.session.doris.now = { ...window.__now, at: 'offered' }; }), () => p.evaluate(() => { window.__world.session.doris.now = window.__now; }));
    await p.click('.shift-call'); await p.evaluate(() => { window.__world.session.travel('mine').catch(() => {}); }); await until(async () => !(await open(p)), 'a journey closes it');
    await c.kill('SIGKILL'); await until(() => p.evaluate(() => !window.__world && !!window.__own), 'his own bunker', 60_000).catch(() => {}); assert.equal(await p.locator('.shift-call:visible').count(), 0); clean(p);
  });
});
