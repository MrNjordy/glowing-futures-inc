// Faults found while playing, in real pages (hidden Brave), as they were met. Run as two-browsers.test.mjs is.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { Case, inside, SITE, sleep, state, watch } from './browsers.mjs';

const { ONLY: only, SHOTS } = process.env;
const about = (name, f) => test(name, { skip: only && !new RegExp(only).test(name) && 'not asked for' }, async () => { const c = new Case(); try { await c.start(); await f(c); } finally { await c.close(); } });
const wait = (p, f, arg, ms = 15_000) => p.waitForFunction(f, arg, { timeout: ms, polling: 30 }), clean = (...l) => { for (const p of l) assert.deepEqual(p.errors, []); };
const shot = (p, name) => SHOTS && p.screenshot({ path: `${SHOTS}/faults-${name}.png` });
const go = async (p, x, y) => { assert.ok(await p.evaluate(([x, y]) => window.__bunker.walkTo({ x, y }), [x, y])); await wait(p, ([x, y]) => { const { here } = window.__bunker; return Math.hypot(here.x - x, here.y - y) < 0.1; }, [x, y]); };

describe('faults met while playing', { concurrency: 3, skip: !SITE && 'set WORLD_SITE to the shared build' }, () => {
  about('Doris\'s picture stalls: she is there in seconds all the same, from every side, and the real one takes over when it comes', async (c) => {
    // Held, not refused: the page can only wait for it.
    let give; const held = new Promise((ok) => { give = ok; }); const a = await c.open('alice', { heard: (p) => p.route(/doris-walk/, async (r) => { await held; await r.continue(); }) }); const began = Date.now(); await inside(a); const from = Date.now(); console.log('  in after', from - began, 'ms');
    await wait(a, () => window.__world.game.textures.exists('shared-doris-stand'), undefined, 6000); const took = Date.now() - from; console.log('  she could be drawn', took, 'ms after he was in'); assert.ok(took < 5000);
    if (SHOTS) { const url = await a.evaluate(() => { const x = window.__world.game.textures.get('shared-doris-stand'), c = Object.assign(document.createElement('canvas'), { width: 104 * 8, height: 184 }), q = c.getContext('2d'); for (let d = 0; d < 8; d++) { const f = x.frames[d * 25]; q.drawImage(x.source[0].image, f.cutX, f.cutY, 104, 184, d * 104, 0, 104, 184); } return c.toDataURL(); }); (await import('node:fs')).writeFileSync(`${SHOTS}/faults-doris-made-here.png`, Buffer.from(url.split(',')[1], 'base64')); }
    const given = Date.now(); give(); await wait(a, () => window.__world.game.textures.exists('shared-doris') && !window.__world.game.textures.exists('shared-doris-stand'), undefined, 20_000); console.log('  the real one', Date.now() - given, 'ms after it could'); await sleep(500); clean(a);
  });

  about('big pictures are in memory once: their canvases are let go, as in the ordinary game', async (c) => {
    const a = await c.open('alice'); await inside(a); await sleep(1500);
    const kept = await a.evaluate(() => { const out = { gone: 0, kept: [] }; for (const [key, t] of Object.entries(window.__world.game.textures.list)) for (const s of t.source) { const d = Object.getOwnPropertyDescriptor(s, 'image'); if (d?.get) out.gone++; else if (d?.value instanceof HTMLCanvasElement && d.value.width * d.value.height >= 1 << 18) out.kept.push(key); } return out; });
    console.log('  let go', kept.gone, '; still held', JSON.stringify(kept.kept)); assert.ok(kept.gone >= 3, JSON.stringify(kept)); clean(a);
  });

  about('the door to the surface: opened by one, open for both, and for whoever comes in later', async (c) => {
    const [a, b] = await Promise.all([c.open('alice'), c.open('bob')]); await Promise.all([inside(a), inside(b)]); const door = (p) => p.evaluate(() => { const d = window.__bunker.content.door; return [d.opening, d.open]; });
    await go(a, 10, 1.4); await a.evaluate(() => { const { interact: i } = window.__bunker; i.activate(i.list.find((e) => e.name === 'Surface door')); }); for (const p of [a, b]) await wait(p, () => window.__bunker.content.door.open === 1);
    const d = await c.open('carol'); await inside(d); await sleep(300); assert.deepEqual(await door(d), [true, 1]); await shot(d, 'surface-open');
    await go(b, 12.5, 1.4); await b.evaluate(() => { const { interact: i } = window.__bunker; i.activate(i.list.find((e) => e.name === 'Surface door')); }); for (const p of [a, b, d]) await wait(p, () => window.__bunker.content.door.open === 0); clean(a, b, d);
  });

  about('a page that stands still for four seconds, as when a slow machine draws a room: the same line, no other login', async (c) => {
    const a = await c.open('alice'), b = await c.open('bob'); await Promise.all([inside(a), inside(b)]); await watch(b); await sleep(600); const lines = () => c.log.filter((e) => e.type === 'opened').length, was = lines();
    for (const ms of [2000, 4000]) { await b.evaluate((ms) => { setTimeout(() => { for (const end = performance.now() + ms; performance.now() < end;); }, 0); }, ms); await sleep(ms + 2500); assert.equal((await state(b)).phase, 'here'); }
    assert.equal(lines(), was, 'another login'); const line = await b.evaluate(() => window.__line.map((l) => l[1])); assert.equal(line.length, 2, JSON.stringify(line)); assert.ok(line.every((l) => /^page stood still/.test(l)), JSON.stringify(line)); clean(a, b);
  });

  about('two in one doorway, and standing in it: drawn as two', async (c) => {
    const [a, b] = await Promise.all([c.open('alice'), c.open('bob')]); await Promise.all([inside(a), inside(b)]);
    const at = await a.evaluate(() => { const s = window.__bunker, d = s.doors.find((d) => d.link.to === 'west'), { side, at } = d.link.door, { w, h } = s.room; const p = side === 'west' ? { x: 0.4, y: at } : side === 'east' ? { x: w - 0.4, y: at } : side === 'north' ? { x: at, y: 0.4 } : { x: at, y: h - 0.4 }; return s.walkTo(p) ? p : undefined; }); assert.ok(at); await b.evaluate((p) => window.__bunker.walkTo(p), at);
    for (const p of [a, b]) await wait(p, (p) => { const { here } = window.__bunker; return Math.hypot(here.x - p.x, here.y - p.y) < 0.1; }, at); await sleep(1200);
    for (const p of [a, b]) { const [drawn, real] = await p.evaluate(() => { const s = window.__bunker, [g] = s.crew.guests.values(); return [g.drawn, g.at].map((q) => Math.hypot(q.x - s.here.x, q.y - s.here.y)); }); assert.ok(real < 0.2, `${real}`); assert.ok(drawn > 0.6, `drawn ${drawn} apart`); } await shot(a, 'doorway'); clean(a, b);
  });
});
