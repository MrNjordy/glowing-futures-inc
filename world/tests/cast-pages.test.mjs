// The staff, Doris, her bell and the cat in real pages (hidden Brave), two at a time. Run as
// two-browsers.test.mjs is; SHOTS=<folder> keeps pictures.
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { Case, inside, PHONE, SITE, sleep } from './browsers.mjs';
import { count, sqlite, store, UTC, World } from './harness-more.mjs';

const only = process.env.ONLY, shot = (p, name) => (process.env.SHOTS ? p.screenshot({ path: `${process.env.SHOTS}/${name}.png` }) : undefined);
const CAST = ['bea', 'len', 'kit', 'doris', 'isotope'];
/** A world wound forward to a little before something happens, so that nobody waits for it. */
const wound = (path, what, lead) => {
  const run = (kept, until) => { const w = World.open(kept, { ids: count('local-') }); let out, i = 0; do { i++; out = w.pass(i * 100 + 0.5, UTC + i * 100); } while (!until(i, w, out)); return [i, w]; };
  const [at] = run(new store.MemoryStore(), (i, w, out) => { assert.ok(i < 100_000, 'never'); return what(w, out); }), { openFile, SqliteStore } = sqlite(), db = openFile(path);
  const [, w] = run(new SqliteStore(db), (i) => i >= at - lead * 10); assert.ok(w.close()); db.close();
};
const doris = (w, room = 'lobby') => w.frame(room).actors.find((x) => x.id === 'doris');
const leaves = (nth) => { let n = 0, was = true; return (w) => { const d = doris(w), home = !!d?.home; if (was && !home) n++; was = home; return n === nth; }; };
const speaks = (_, out) => out.room.some((m) => m.type === 'line' && m.room === 'lobby'), visits = (w) => !!doris(w, 'west');
/** `from`: what is about to happen, and in how many seconds. */
const about = (name, f, from) => test(name, { skip: only && !new RegExp(only).test(name) && 'not asked for', timeout: 120_000 }, async () => { const c = new Case(); try { let data; if (from) { c.dir = mkdtempSync(join(tmpdir(), 'world-page-')); data = join(c.dir, 'world.sqlite'); wound(data, ...from); } await c.start({ data }); await f(c); } finally { await c.close(); } });
const clean = (...pages) => { for (const p of pages) assert.deepEqual(p.errors, []); };
const said = (p) => p.evaluate(() => [...document.querySelectorAll('.speech')].filter((e) => !e.hidden && e.offsetParent).map((e) => e.textContent));
const usable = (p, name) => p.evaluate((n) => { const e = window.__bunker.interact.list.find((q) => q.name === n); return e && e.available() ? { prompt: e.prompt() } : undefined; }, name);
const wait = (p, f, arg, ms = 30_000) => p.waitForFunction(f, arg, { timeout: ms, polling: 20 });
const away = (p, ms = 60_000) => wait(p, () => window.__world.desk.home === false && window.__bunker.crew.walker?.at, undefined, ms);
/** Every word that ever came down each page's line, or was ever shown on it. */
const listen = async (p) => { p.wire = []; p.on('websocket', (w) => w.on('framereceived', (f) => p.wire.push(String(f.payload)))); await p.reload(); await inside(p); await p.evaluate(() => { window.__shown = new Set(); setInterval(() => { for (const e of document.querySelectorAll('.speech')) if (!e.hidden) window.__shown.add(e.textContent); }, 30); }); };
/** Go and use somebody who is in the room, as a click or a tap does. */
const someone = (p) => p.evaluate(() => { const s = window.__bunker, w = window.__world; const e = s.interact.list.filter((q) => /^(Bea|Len|Kit) /.test(q.name) && q.available() && q.prompt() && !q.prompt().includes('busy') && q.spot().x < 16).sort((x, y) => Math.hypot(x.spot().x - s.here.x, x.spot().y - s.here.y) - Math.hypot(y.spot().x - s.here.x, y.spot().y - s.here.y))[0]; if (!e) return undefined; const c = s.cameras.main, b = e.shapes[1], r = s.game.canvas.getBoundingClientRect(); return { name: e.name, x: r.left + (b.x - c.worldView.x) * c.zoom, y: r.top + (b.y - c.worldView.y - 14) * c.zoom }; });
const answered = (p, ms = 7000) => wait(p, () => [...document.querySelectorAll('.speech')].some((e) => !e.hidden && e.textContent.includes('·')), undefined, ms).then(() => true, () => false);
const ask = async (p, touch) => { for (let i = 0; i < 12; i++) { const e = await someone(p); if (e && e.x > 5 && e.y > 90 && e.x < 1040) { if (touch) await p.touchscreen.tap(e.x, e.y); else await p.mouse.click(e.x, e.y); if (await answered(p, 5000)) return { name: e.name, text: (await said(p)).find((t) => t.includes('·')) }; } await sleep(700); } assert.fail('nobody answered'); };

describe('the staff, Doris and the cat in two pages', { concurrency: 3, skip: !SITE && 'set WORLD_SITE to the shared build' }, () => {
  about('one of Doris\'s errands, picture by picture', async (c) => {
    const [a, b] = await Promise.all([c.open('alice'), c.open('bob', { size: PHONE })]); await Promise.all([inside(a), inside(b)]); await sleep(3000);
    // (On a busy computer the last of them may take a moment longer to be drawn for the first time.)
    for (const p of [a, b]) await wait(p, () => [...window.__bunker.crew.staff].every(([id, m]) => !window.__world.timeline.where(id) || (m.at && m.ready)));
    // Every picture is kept: those with news to show are compared, and those without are held to their own rules.
    for (const p of [a, b]) await p.evaluate((CAST) => { window.__rec = []; const g = window.__world.game; g.events.on('poststep', () => { const s = window.__bunker, w = window.__world, k = s.crew, r = s.content.reception, o = {}; if (w.session.silent) { window.__silent = (window.__silent ?? 0) + 1; return; }
      for (const [id, m] of k.staff) if (m.at && m.ready) o[id] = [m.at.x, m.at.y, m.actor.facing, m.actor.walking, m.busy]; if (k.walker?.at) o.doris = [k.walker.at.x, k.walker.at.y, Math.floor(k.walker.sprite.frame.name / 25)]; if (k.cat?.visible) o.isotope = [k.cat.x / 100, k.cat.y / 100, k.cat.frame.name, k.cat.flipX];
      const here = CAST.filter((id) => w.timeline.where(id) && !(id === 'doris' && w.desk.home)); window.__rec.push([w.timeline.tick, o, r.doris.body.visible, !!k.walker?.sprite.visible, r.bell.visible, w.timeline.tick > w.timeline.newest, here]); }); }, CAST);
    await away(a); await sleep(900); await Promise.all([shot(a, 'errand-a'), shot(b, 'errand-b')]); await wait(a, () => window.__world.desk.home, undefined, 60_000); await sleep(1500);
    const all = [await a.evaluate(() => window.__rec), await b.evaluate(() => window.__rec)], worst = {}, held = [0, 0], fade = {}; let n = 0, odd = 0, step = 0;
    for (const [i, R] of all.entries()) { let was, news, since = {}; for (const r of R) { const [t, o, seat, walk, bell, wait, here] = r;
      assert.ok(!(seat && walk), `two of her at ${t}`); assert.ok(seat || walk, `none of her at ${t}`); assert.equal(bell, !seat, `the bell at ${t}`); for (const id of here) assert.ok(o[id], `${id} is here and not drawn at ${t}`);
      // (Somebody who has gone fades for a moment.)
      for (const id of CAST) if (o[id] && !here.includes(id)) { since[id] ??= t; fade[id] = Math.max(fade[id] ?? 0, t - since[id]); } else delete since[id];
      if (was) for (const id of CAST) if (o[id] && was[1][id]) { const d = Math.hypot(o[id][0] - was[1][id][0], o[id][1] - was[1][id][1]); if (wait && was[5]) assert.equal(d, 0, `${id} moved without news at ${t}`); else if (id !== 'isotope') { const most = 3.6 * (t - news) / 30 + 0.02; // (since there was last news: they catch up when it comes, no faster than they walk)
        step = Math.max(step, d / most); assert.ok(d <= most, `${id} jumped ${d} in ${t - news} ticks at ${t}`); } }
      if (wait) held[i]++; else news = t; was = r; } }
    // Each page against the other, and the other against it. Whoever is on one is on the other, unless they were just coming or going.
    for (const [A, B] of [all.map((R) => R.filter((r) => !r[5])), all.map((R) => R.filter((r) => !r[5])).reverse()]) { let k = 0; for (const [t, o, seat, , , , here] of A) { while (k < B.length - 1 && B[k + 1][0] <= t) k++; const [p, q] = [B[k], B[k + 1]]; if (!q || p[0] > t || q[0] - p[0] > 1.5) continue; const f = (t - p[0]) / (q[0] - p[0]); n++;
      assert.ok(seat === p[2] || seat === q[2], `at her desk on one page only at ${t}`); for (const id of CAST) assert.ok(here.includes(id) === p[6].includes(id) || here.includes(id) === q[6].includes(id), `${id} on one page only at ${t}`);
      for (const [id, x] of Object.entries(o)) { const [u, v] = [p[1][id], q[1][id]]; if (!u || !v || !here.includes(id)) continue; const d = Math.hypot(x[0] - u[0] - (v[0] - u[0]) * f, x[1] - u[1] - (v[1] - u[1]) * f); worst[id] = Math.max(worst[id] ?? 0, d); const same = (y) => JSON.stringify(x.slice(2)) === JSON.stringify(y.slice(2)); if (!same(u) && !same(v) && !(id === 'isotope' && [1, 11].includes(Math.abs(x[2] - u[2])))) odd++; } } }
    console.log('  pictures', all.map((R) => R.length).join(' and '), 'without news', held.join(' and '), '; the same moment on two pages:', n, 'furthest apart', JSON.stringify(worst), 'differing in pose', odd, '; fading, ticks', JSON.stringify(fade), '; biggest step, of what is allowed', step.toFixed(2));
    // (How often a page runs out of news says something about this Mac, not about the pages: a warning, up to a tenth.)
    for (const [i, h] of held.entries()) assert.ok(h < all[i].length * 0.1, `without news: ${held}`); assert.ok(n > 1200, `${n}`); for (const [id, d] of Object.entries(worst)) assert.ok(d < 0.2, `${id} ${d}`); assert.ok(odd < n * 0.01, `${odd}`); for (const [id, k] of Object.entries(fade)) assert.ok(k < 12, `${id} ${k}`); clean(a, b);
  }, [leaves(1), 15]);

  about('a colleague answers whoever clicked, or tapped, and nobody else', async (c) => {
    const [a, b] = await Promise.all([c.open('alice'), c.open('bob', { size: PHONE })]); await Promise.all([inside(a), inside(b)]); await Promise.all([listen(a), listen(b)]); await sleep(3500);
    for (const [p, other, touch] of [[a, b, false], [b, a, true]]) {
      // (Since he asked: they have few lines, and the other may have been given the same one before.)
      const from = other.wire.length; await other.evaluate(() => window.__shown.clear()); const { name, text } = await ask(p, touch), line = text.split('“')[1].slice(0, -1); await shot(p, touch ? 'answer-tap' : 'answer-click'); assert.ok(p.wire.some((t) => t.includes('"answer"'))); await sleep(500);
      const at = await other.evaluate((n) => { const w = window.__world, id = n.slice(0, 3).toLowerCase(); return w.session.actors.get(id)?.busy; }, name); assert.equal(at, true, 'seen busy');
      const same = other.wire.slice(0, from).filter((t) => t.includes(line)); if (same.length) console.log('  the same line, given to the other earlier:', same.map((t) => t.slice(0, 200)));
      assert.deepEqual(other.wire.slice(from).filter((t) => t.includes(line)), [], 'on the other line'); assert.ok(same.every((t) => JSON.parse(t).type === 'answer'), 'and that was their own answer'); assert.ok(!(await other.evaluate(() => [...window.__shown])).some((t) => t.includes(line))); await sleep(5500); assert.ok(!(await said(p)).some((t) => t.includes('·')), 'and it ends');
    } assert.ok(!b.wire.concat(a.wire).some((t) => /mock-|"key"|ticket/.test(t))); clean(a, b);
  });

  about('the bell, for whoever rings it', async (c) => {
    const [a, b] = await Promise.all([c.open('alice'), c.open('bob')]); await Promise.all([inside(a), inside(b)]); assert.equal(await usable(a, 'Reception bell'), undefined, 'she is there');
    const go = (p, x, y) => p.evaluate(([x, y]) => window.__bunker.walkTo({ x, y }), [x, y]); await go(a, 4.9, 9.3); await go(b, 5.6, 9.2); await away(a); await sleep(3500);
    assert.equal((await usable(a, 'Reception bell')).prompt, 'E · Ring for Doris'); const press = (p, says) => p.evaluate(() => { const { interact: i } = window.__bunker; i.activate(i.list.find((e) => e.name === 'Reception bell')); }).then(() => wait(p, (w) => window.__world.desk.prompt === w, says, 4000)).catch(async (e) => assert.fail(`${await p.evaluate(() => window.__world.desk.prompt)} ${e.message}`));
    await press(a, 'Doris is on her way'); assert.ok(await a.evaluate(() => window.__bunker.content.reception.ringing > 0)); await shot(a, 'bell');
    assert.equal((await usable(b, 'Reception bell')).prompt, 'E · Ring for Doris'); assert.equal(await b.evaluate(() => window.__bunker.content.reception.ringing), 0); await press(b, 'Doris has been called'); assert.equal(await b.evaluate(() => window.__bunker.content.reception.ringing), 0, 'nothing claimed');
    await wait(a, () => window.__world.desk.home, undefined, 40_000); assert.equal(await usable(a, 'Reception bell'), undefined); assert.equal(await a.evaluate(() => window.__world.desk.prompt), 'E · Ring for Doris'); clean(a, b);
  }, [leaves(2), 14]);

  // From a page's very first picture: what there is of her walk, and whether she's seen once, twice or not at all.
  const observe = () => { window.__sheet = { some: 0, half: 0, none: 0, two: 0, away: 0, facing: {}, wrong: 0, blank: 0 }; const look = () => { requestAnimationFrame(look); const w = window.__world, s = window.__bunker, n = window.__sheet; if (!w || !s?.crew || !s.content) return; const t = w.game.textures, x = t.exists('shared-doris') ? t.get('shared-doris') : t.exists('shared-doris-stand') ? t.get('shared-doris-stand') : undefined; n.since ??= performance.now(); if (x) { n.at ??= performance.now() - n.since; n.some++; if (x.frameTotal !== 201) n.half++; }
    if (s.room.id !== 'lobby' || w.desk.home === undefined || !s.content.reception) return; const seat = s.content.reception.doris.body.visible, k = s.crew.walker, walk = !!k?.sprite.visible; if (seat && walk) n.two++; if (!seat && !walk) n.none++; if (walk) { n.away++; const f = +k.sprite.frame.name, d = w.timeline.where('doris'); (n.facing[Math.floor(f / 25)] ??= new Set()).add(f % 25); if (!/^shared-doris(-stand)?$/.test(k.sprite.frame.texture.key) || !(f >= 0 && f < 200)) n.wrong++; if (d?.moving && f % 25 === 0) n.blank++; } }; requestAnimationFrame(look); };
  const sheet = (p) => p.evaluate(() => ({ ...window.__sheet, facing: Object.fromEntries(Object.entries(window.__sheet.facing).map(([k, v]) => [k, [...v]])) }));
  /** Every one of the 200 pictures: solid, as named, and the same on the graphics card. */
  const whole = (p) => p.evaluate(() => { const g = window.__world.game, x = g.textures.get('shared-doris-stand'), src = x.source[0], W = src.width, H = src.height, c = Object.assign(document.createElement('canvas'), { width: W, height: H }), q = c.getContext('2d', { willReadFrequently: true }); q.drawImage(src.image, 0, 0); const d = q.getImageData(0, 0, W, H).data;
    const gl = g.renderer.gl, tex = src.glTexture.webGLTexture ?? src.glTexture, was = gl.getParameter(gl.FRAMEBUFFER_BINDING), fb = gl.createFramebuffer(), u = new Uint8Array(W * H * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, u); gl.bindFramebuffer(gl.FRAMEBUFFER, was); gl.deleteFramebuffer(fb);
    const names = x.getFrameNames().map(Number).sort((a, b) => a - b), solid = [], card = [], looks = []; for (let i = 0; i < 200; i++) { const f = x.frames[i]; if (!f) { solid.push(-1); continue; } let n = 0, m = 0, h = 0; for (let y = 0; y < f.cutHeight; y++) for (let z = 0; z < f.cutWidth; z++) { const k = ((f.cutY + y) * W + f.cutX + z) * 4; if (d[k + 3] > 100) { n++; h = (h * 31 + d[k] + d[k + 1] * 3 + d[k + 2] * 7 + z) | 0; } if ((d[k + 3] > 100) !== (u[k + 3] > 100)) m++; } solid.push(n); card.push(m); looks.push(h); }
    return { names, least: Math.min(...solid), differs: Math.max(...card), looks }; });
  const TURNED = [3, 2, 1, 0, 7, 6, 5, 4]; // the other way from each of S W E N SW NW SE NE (src/actorTypes.ts)
  about('without Doris\'s walk or the cat\'s picture: all 200 pictures of it made here, and she is never seen twice or not at all', async (c) => {
    const a = await c.open('alice', { block: /doris-walk|isotope/, init: observe }); await inside(a); assert.equal(await a.evaluate(() => window.__world.desk.home), true); await away(a);
    await wait(a, () => { const k = window.__bunker.crew.walker; return k?.sprite.visible && window.__world.timeline.where('doris')?.moving && +k.sprite.frame.name % 25 > 0; }); await shot(a, 'no-doris-walk');
    const w = await whole(a); assert.deepEqual(w.names, Array.from({ length: 200 }, (_, i) => i)); assert.ok(w.least > 3000, `${w.least}`); assert.equal(w.differs, 0, 'the same on the graphics card');
    // On the screen itself: she is there with it and gone without it, in a walking picture.
    const seen = await a.evaluate(async () => { const s = window.__bunker, k = s.crew.walker.sprite, g = window.__world.game, snap = () => new Promise((ok) => g.renderer.snapshot((i) => { const c = Object.assign(document.createElement('canvas'), { width: i.width, height: i.height }), q = c.getContext('2d'); q.drawImage(i, 0, 0); ok(q.getImageData(0, 0, i.width, i.height)); })); window.__world.session; g.scene.pause(s.sys.settings.key); const name = +k.frame.name, one = await snap(); k.setAlpha(0); const two = await snap(); k.setAlpha(1); g.scene.resume(s.sys.settings.key); let n = 0; for (let i = 0; i < one.data.length; i += 4) if (Math.abs(one.data[i] - two.data[i]) + Math.abs(one.data[i + 1] - two.data[i + 1]) + Math.abs(one.data[i + 2] - two.data[i + 2]) > 30) n++; return { name, n }; });
    assert.ok(seen.name % 25 > 0 && seen.n > 1500, JSON.stringify(seen));
    await wait(a, () => window.__world.desk.home, undefined, 60_000); await sleep(500); const n = await sheet(a), dirs = Object.keys(n.facing).map(Number); console.log('  her walk made here', Math.round(n.at), 'ms after the room was up;', n.away, 'pictures of her walking, facing', JSON.stringify(dirs), '; on screen', JSON.stringify(seen), '; least solid', w.least);
    assert.deepEqual([n.half, n.none, n.two, n.wrong], [0, 0, 0, 0], JSON.stringify(n)); assert.ok(n.blank <= 2, `standing while she moves: ${n.blank}`); assert.ok(dirs.some((d) => dirs.includes(TURNED[d])), 'there and back');
    for (const d of [0, 1, 2, 3, 4, 5, 6, 7]) assert.ok(w.looks.slice(d * 25, d * 25 + 25).every((h, i) => h !== w.looks[TURNED[d] * 25 + i]), `the same picture both ways: ${d}`); for (const l of Object.values(n.facing)) assert.ok(l.length > 3 || l.length === 1 || n.away < 200, 'she steps'); clean(a);
  }, [leaves(1), 14]);

  about('the cat\'s picture lost once, as when the server starts again: he is there soon after, without changing room', async (c) => {
    const a = await c.open('alice', { block: /isotope/ }); await inside(a); const cat = () => a.evaluate(() => [!!window.__world.timeline.where('isotope'), !!window.__bunker.crew.cat?.visible]); await sleep(1500); assert.deepEqual(await cat(), [true, false]);
    await a.ctx.unroute(/isotope/); await wait(a, () => window.__bunker.crew.cat?.visible, undefined, 9000); clean(a);
  });

  about('without Doris\'s walk, changing room while it is being made', async (c) => {
    const a = await c.open('alice', { block: /doris-walk/, init: observe, path: 'room=west' }); await inside(a, 'west'); const early = await a.evaluate(() => window.__world.game.textures.exists('shared-doris-stand'));
    for (const to of ['lobby', 'west', 'lobby']) { await a.waitForFunction((to) => { const s = window.__bunker; return !s.entering && s.beside.some((b) => b.id === to); }, to, { timeout: 15_000 }); await a.evaluate((to) => { const s = window.__bunker; s.goThrough(s.doors.find((d) => d.link.to === to).link); }, to); await inside(a, to, 15_000); }
    await wait(a, () => window.__world.game.textures.exists('shared-doris-stand'), undefined, 20_000); const w = await whole(a); assert.equal(w.names.length, 200); assert.ok(w.least > 3000); assert.equal(w.differs, 0); await away(a); await sleep(4500); await shot(a, 'made-here-walking');
    const n = await sheet(a); console.log('  made', Math.round(n.at), 'ms after the first room was up', early ? '(before the first door)' : '(over a door)'); assert.deepEqual([n.half, n.none, n.two, n.wrong], [0, 0, 0, 0], JSON.stringify(n)); assert.ok(n.away > 30); clean(a);
  }, [leaves(1), 30]);

  about('the line goes down: all of them stand still, and are right again after', async (c) => {
    const [a, b] = await Promise.all([c.open('alice'), c.open('bob')]); await Promise.all([inside(a), inside(b)]); await away(a); await sleep(500);
    const where = (p) => p.evaluate(() => { const k = window.__bunker.crew; return JSON.stringify([[...k.staff].map(([i, m]) => [i, m.at]), k.walker?.at, k.cat && [k.cat.x, k.cat.y], window.__world.desk.home, window.__bunker.content.reception.doris.body.visible]); });
    a.line.off = true; a.line.silence(); await wait(a, () => window.__world.session.silent); const was = await where(a); await sleep(4000); assert.equal(await where(a), was); assert.equal(await usable(a, 'Reception bell') === undefined, false, 'still drawn'); assert.equal(await a.evaluate(() => window.__bunker.interact.near), null, 'nothing to use');
    a.line.off = false; await inside(a, 'lobby'); await sleep(1500); const same = async () => { const f = (p) => p.evaluate(() => { const w = window.__world, d = w.timeline.where('doris'); return [d && [d.x, d.y], w.desk.home]; }); const [x, y] = await Promise.all([f(a), f(b)]); assert.equal(x[1], y[1]); if (x[0]) assert.ok(Math.hypot(x[0][0] - y[0][0], x[0][1] - y[0][1]) < 0.3); }; await same();
    // And the server itself, killed: everyone back at the last save, on both pages.
    const { port } = c; await c.kill('SIGKILL'); await sleep(2500); await c.start({ port }); await Promise.all([inside(a, 'lobby', 20_000), inside(b, 'lobby', 20_000)]); await sleep(1500); await same(); clean(a, b);
  }, [leaves(2), 12]);

  const sight = (p, on) => p.evaluate((on) => { const { game } = window.__world; Object.defineProperty(document, 'hidden', { configurable: true, get: () => !on }); if (on) game.loop.wake(); else game.loop.sleep(); document.dispatchEvent(new Event('visibilitychange')); }, on);
  about('out of sight while she leaves her desk: one of her after', async (c) => {
    const [a, b] = await Promise.all([c.open('alice'), c.open('bob')]); await Promise.all([inside(a), inside(b)]); assert.equal(await b.evaluate(() => window.__world.desk.home), true);
    await wait(b, () => window.__world.session.actors.get('doris')?.home === false); await sight(a, false); await sleep(2000); await sight(a, true); await sleep(400);
    assert.deepEqual(await a.evaluate(() => [window.__bunker.content.reception.doris.body.visible, !!window.__bunker.crew.walker?.sprite.visible]), [false, true]); clean(a, b);
  }, [leaves(1), 15]);

  about('out of sight while somebody speaks: it is not said again', async (c) => {
    const [a, b] = await Promise.all([c.open('alice'), c.open('bob')]); await Promise.all([inside(a), inside(b)]);
    for (const p of [a, b]) await p.evaluate(() => { window.__said = []; const { air } = window.__world, say = air.say.bind(air); air.say = (id, l) => { window.__said.push(l); say(id, l); }; }); await wait(b, () => window.__said.length, undefined, 60_000);
    const line = await b.evaluate(() => window.__said[0]); await sleep(500); await Promise.all([shot(a, 'aloud-a'), shot(b, 'aloud-b')]); assert.ok((await said(a)).includes(line) && (await said(b)).includes(line), 'both hear it'); await sight(a, false); await sleep(4000); await sight(a, true); await sleep(300); assert.ok(!(await said(a)).includes(line)); await sleep(1200); assert.ok(!(await said(a)).includes(line)); clean(a, b);
  }, [speaks, 15]);

  about('Doris goes by the West Corridor to the Pension: seen in each while she is there', async (c) => {
    const [a, b] = await Promise.all([c.open('alice', { path: 'room=pension' }), c.open('bob', { size: PHONE, path: 'room=west' })]); await Promise.all([inside(a, 'pension'), inside(b, 'west')]);
    const there = (p, on) => wait(p, (on) => !!window.__bunker.crew.walker?.at === on, on, 30_000); await there(b, true); await sleep(700); await shot(b, 'west'); await Promise.all([there(a, true), there(b, false)]); await sleep(2500); await shot(a, 'pension'); await there(a, false); await there(b, true);
    assert.equal(await a.evaluate(() => window.__world.desk.home), undefined); clean(a, b);
  }, [visits, 12]);
});
