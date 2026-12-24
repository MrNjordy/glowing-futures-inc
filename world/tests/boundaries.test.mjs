// The very ticks of the frames: what a page shows just before, on and just after one, with the
// next frame already here and without it. And Doris's walk, when its picture never comes, made
// by the page's own code with pretend pictures. No browser and no network.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { store } from './harness-more.mjs';
import { net, Page, Street } from './page.mjs';

const EPS = 0.01, D = { id: 'doris', kind: 'doris', x: 3.42, y: 8.4, facing: 'SE', moving: false, busy: false, home: true }, away = (x, more) => ({ ...D, x, facing: 'NW', moving: true, home: false, ...more });
/** A timeline fed `frames` ({tick: actors}), its clock put exactly on `tick`. */
function at(frames, tick, lib = net) {
  const t = new lib.Timeline(); for (const [k, who] of Object.entries(frames)) t.frame(+k, 0, who);
  Object.defineProperty(t, 'tick', { get: () => tick }); return t;
}
/** The picture at `tick`, with only the frames up to it, and with all of them. */
const both = (frames, tick, id = 'doris') => [Object.fromEntries(Object.entries(frames).filter(([k]) => +k <= tick)), frames].map((f) => at(f, tick).where(id));
const same = (frames, tick, id) => { const [one, two] = both(frames, tick, id); assert.deepEqual(one, two, `the frame after it changed ${tick}`); return two; };

describe('on the tick of a frame', () => {
  test('somebody walking goes on walking, at the same pace, whichever frames are here', () => {
    for (const kind of ['human', 'staff', 'doris']) {
      const f = Object.fromEntries([18, 24, 30, 36, 42].map((k) => [k, [{ id: 'p', kind, x: k * 0.1, y: 0, facing: 'E', moving: true }]]));
      for (const k of [30, 36]) { const w = same(f, k, 'p'); assert.deepEqual([w.x, w.facing, w.moving], [k * 0.1, 'E', true]); }
      const one = new net.Timeline(); for (const [k, who] of Object.entries(f)) one.frame(+k, 0, who); let now = 18; Object.defineProperty(one, 'tick', { get: () => now });
      for (; now <= 42; now = Math.round((now + 0.1) * 10) / 10) { const w = one.where('p'); assert.equal(w.moving, true, `${kind} at ${now}`); if (now > 24) assert.ok(Math.abs(w.speed - 3) < 1e-9, `${w.speed} at ${now}`); }
    }
  });

  test('starting and stopping: as the frame says on its tick, and walking in between', () => {
    const p = (x, moving) => [{ id: 'p', kind: 'staff', x, y: 0, facing: 'E', moving }], f = { 24: p(0, false), 30: p(0, false), 36: p(0.4, true), 42: p(0.7, false), 48: p(0.7, false) };
    assert.deepEqual([30 - EPS, 30, 30 + EPS, 36 - EPS, 36, 36 + EPS, 42 - EPS, 42, 42 + EPS].map((t) => at(f, t).where('p').moving), [false, false, true, true, true, true, true, false, false]);
    for (const k of [30, 36, 42]) same(f, k, 'p');
  });

  test('Doris leaves her desk the instant after the last frame that has her there, and is back on the one that does', () => {
    const f = { 24: [D], 30: [D], 36: [away(3.1)], 42: [away(2.8)], 48: [away(3.1)], 54: [D], 60: [D] }, home = (t) => at(f, t).where('doris').home;
    assert.deepEqual([30 - EPS, 30, 30 + EPS, 36 - EPS, 36, 36 + EPS, 48, 54 - EPS, 54, 54 + EPS].map(home), [true, true, false, false, false, false, false, false, true, true]);
    for (const k of [30, 36, 48, 54]) same(f, k);
    // She's in her place on the last picture there and the first one back, and off it in every one between.
    for (const t of [30, 54]) { const w = at(f, t).where('doris'); assert.deepEqual([w.x, w.y], [D.x, D.y]); }
    for (let t = 30 + EPS; t < 54; t += 0.37) { const w = at(f, t).where('doris'); assert.ok(w.moving && w.x < D.x && !w.home, `${t}`); }
    // Off her seat but not off yet, waiting for somebody to pass: away and standing.
    const g = { 30: [D], 36: [{ ...D, home: false }], 42: [away(3.1)] }; assert.deepEqual([30, 33, 36, 39].map((t) => { const w = at(g, t).where('doris'); return [w.home, w.moving]; }), [[true, false], [false, false], [false, false], [false, true]]);
  });

  test('too long between two frames to glide: at her desk until the next one says otherwise', () => {
    const f = { 30: [D], 60: [away(1.1)] }; assert.deepEqual([30, 31, 60 - EPS, 60].map((t) => { const w = at(f, t).where('doris'); return [w.x, w.home, w.moving]; }), [[3.42, true, false], [3.42, true, false], [3.42, true, false], [1.1, false, true]]);
  });

  test('gone on the tick that has them gone, back on the one that has them back', () => {
    const p = (x) => [{ id: 'bea', kind: 'staff', x, y: 0, facing: 'E', moving: true }], f = { 24: p(1), 30: p(1.4), 36: [], 42: [], 48: p(5), 54: p(5.4) }, seen = (k) => at(f, k).where('bea')?.x;
    const t = [30, 36 - EPS, 36, 42, 48 - EPS, 48, 48 + EPS].map(seen); assert.equal(t[0], 1.4); assert.ok(Math.abs(t[1] - 1.8) < 0.01, 'on through the doorway'); assert.deepEqual(t.slice(2, 5), [undefined, undefined, undefined]); assert.equal(t[5], 5); assert.ok(t[6] > 5); for (const k of [30, 36, 48]) same(f, k, 'bea');
    // The same with the frames coming one by one, as they do.
    const l = new net.Timeline(); let now = 24; Object.defineProperty(l, 'tick', { get: () => now }); const got = []; for (const k of [24, 30, 36, 42, 48, 54, 60]) { if (f[k]) l.frame(k, 0, f[k]); now = k - 6; if (now >= 24) got.push(l.where('bea')?.x); } assert.deepEqual(got, [1, 1.4, undefined, undefined, 5, 5.4].slice(0, got.length));
  });

  test('two minutes of the Lobby, on every tick of every frame: exactly the world\'s own picture, and never a broken step', async () => {
    const s = new Street(new store.MemoryStore()), a = new Page(s, 'alice'), hist = new Map(), frames = []; let actors = 0, left = 0, back = 0, was;
    s.passed = () => { const f = s.world.frame('lobby'); hist.set(f.tick, new Map(f.actors.map((x) => [x.id, x]))); };
    const real = a.timeline.frame.bind(a.timeline); a.timeline.frame = (tick, now, who) => { const w = [...who].map((x) => ({ ...x })); frames.push([tick, w]); real(tick, now, w); };
    for (let ms = 0; ms < 130_000; ms += 50) { await new Promise((ok) => setImmediate(ok)); s.go(50); }
    const one = new net.Timeline(), two = new net.Timeline(); let now = 0; for (const t of [one, two]) Object.defineProperty(t, 'tick', { get: () => now });
    for (const [i, [tick, who]] of frames.entries()) {
      one.frame(tick, 0, who); if (!i) two.frame(tick, 0, who); if (frames[i + 1]) two.frame(frames[i + 1][0], 0, frames[i + 1][1]); now = tick;
      for (const x of who.filter((y) => y.kind !== 'human')) { const [p, q] = [one, two].map((t) => t.where(x.id)); if (!p && !q) continue; actors++; assert.deepEqual(p, q, `${x.id} at ${tick}`); const w = hist.get(tick)?.get(x.id); assert.ok(w); assert.ok(Math.hypot(w.x - p.x, w.y - p.y) < 0.001); assert.deepEqual([p.facing, p.moving, p.busy, p.home, p.frame], [x.facing ?? 'S', x.moving ?? false, x.busy, x.home, x.frame]); if (x.id === 'doris') { assert.equal(p.home, w.home); if (was === true && !p.home) left++; if (was === false && p.home) back++; was = p.home; } }
    }
    console.log(`  ${frames.length} frames, ${actors} of the staff, Doris and the cat on their own ticks; she left ${left} times and was back ${back}`); assert.ok(actors > 1500 && left >= 2 && back >= 1, `${actors} ${left} ${back}`);
  });
});

describe('Doris\'s walk without its picture', () => {
  const STAND = 'shared-doris-stand';
  const req = createRequire(new URL('../../bunker/package.json', import.meta.url)), { buildSync } = createRequire(req.resolve('vite'))('esbuild'), src = fileURLToPath(new URL('../../bunker/src/net', import.meta.url));
  const [out] = buildSync({ stdin: { contents: "export { DorisSheet } from './cast'; export { KEEP } from '../draw';", resolveDir: src, loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'neutral', external: ['phaser'], define: { __LOCAL_PACK__: 'false' }, logLevel: 'silent' }).outputFiles;
  const ctx = () => new Proxy({ drawn: [] }, { get: (t, k) => (k === 'drawn' ? t.drawn : k === 'drawImage' ? (...a) => t.drawn.push(a) : () => ({ addColorStop() {} })), set: () => true });
  const deep = new Proxy(class {}, { get: (t, k) => (k === 'prototype' ? t.prototype : k === Symbol.toPrimitive ? () => 0 : deep) }); // Phaser, for the files that only name it
  const document = { createElement: () => { const c = ctx(); return { getContext: () => c, width: 0, height: 0 }; } };
  const load = () => { const m = { exports: {} }; new Function('module', 'exports', 'require', 'document', 'location', 'window', 'localStorage', 'innerWidth', 'devicePixelRatio', 'CanvasRenderingContext2D', 'navigator', 'matchMedia', 'ImageData', out.text)(m, m.exports, () => deep, document, { search: '', pathname: '/' }, {}, { getItem: () => null }, 1280, 1, class {}, {}, () => ({ matches: false, addEventListener() {} }), class {}); return m.exports; };
  /** The game's pictures, kept from the moment they're added, as Phaser does. */
  const pictures = () => { const list = new Map([['doris-desk', {}], ['doris-head', {}]]), t = { list, exists: (k) => list.has(k), remove: (k) => list.delete(k), getFrame: (k) => ({ source: { image: k } }),
    addCanvas: (k, c) => { assert.ok(!list.has(k)); const x = { canvas: c, context: c.getContext(), refresh() {}, frames: new Map(), atOnce: c.getContext().drawn.length, add: (n, _s, x0, y0, w, h) => x.frames.set(n, [x0, y0, w, h]) }; list.set(k, x); return x; } }; t.createCanvas = (k, w, h) => { const c = Object.assign(document.createElement(), { width: w, height: h }); return t.addCanvas(k, c); }; return t; };
  const room = (textures) => { const heard = {}; return { textures, heard, load: { on: (e, f) => { heard[e] = f; }, spritesheet() {}, start() {} } }; };

  test('ready only once all 200 pictures are drawn and named, though he changes room on the way', () => {
    const { DorisSheet, KEEP } = load(), t = pictures(), rooms = [room(t), room(t)], s = new DorisSheet(() => 0); assert.equal(s.ready(rooms[0]), false); rooms[0].heard.loaderror({ key: 'something-else' }); assert.equal(s.ready(rooms[0]), false); assert.equal(s.ready(rooms[0]), false);
    rooms[0].heard.loaderror({ key: 'shared-doris' }); let polls = 0; while (!s.ready(rooms[polls > 2 ? 1 : 0])) { assert.ok(!t.exists(STAND), 'nobody sees it half done'); assert.ok(++polls < 100); }
    const x = t.list.get(STAND); assert.equal(s.key, STAND); assert.ok(polls >= 5, 'a little at a time'); assert.equal(x.frames.size, 200); assert.equal(x.atOnce, 475, 'body and head, and a skirt for the back, all drawn before the game has it'); assert.equal(new Set([...x.frames.values()].map(String)).size, 200); assert.deepEqual(x.frames.get(199), [199 % 19 * 104, 10 * 184, 104, 184]); assert.ok(KEEP.has(STAND), 'kept when a room goes');
    assert.equal(s.ready(rooms[1]), true); assert.equal(t.list.get(STAND), x, 'made once');
  });

  test('a picture that does come is used as it is; a room left before it came asks again', () => {
    const { DorisSheet } = load(), t = pictures(), [a, b] = [room(t), room(t)], s = new DorisSheet(() => 0); s.ready(a); s.ready(b); assert.ok(b.heard.loaderror); t.list.set('shared-doris', { its: 'own' }); assert.equal(s.ready(b), true); assert.equal(s.key, 'shared-doris'); assert.deepEqual(t.list.get('shared-doris'), { its: 'own' }); assert.ok(!t.exists(STAND));
  });

  test('a picture that stalls: she is made here soon after, a little each picture, and the real one takes over when it comes', () => {
    const { DorisSheet, KEEP } = load(), t = pictures(), a = room(t); let now = 0; const s = new DorisSheet(() => now);
    while (!s.ready(a)) { now += 16; assert.ok(now < 5000, 'unseen for too long'); } assert.ok(now > 1400, 'the real one gets a moment first'); assert.equal(s.key, STAND);
    t.list.set('shared-doris', {}); assert.equal(s.ready(a), true); assert.equal(s.key, 'shared-doris'); assert.ok(t.exists(STAND), 'not gone from under anything still drawn'); now += 1100; s.ready(a); assert.ok(!t.exists(STAND)); assert.ok(!KEEP.has(STAND));
    // It comes halfway through the making: nothing is made.
    const u = pictures(), r = room(u); now = 0; const q = new DorisSheet(() => now); q.ready(r); now = 1600; for (let i = 0; i < 4; i++) q.ready(r); u.list.set('shared-doris', {}); for (let i = 0; i < 60; i++) { now += 16; assert.equal(q.ready(r), true); } assert.ok(!u.exists(STAND));
  });
});
