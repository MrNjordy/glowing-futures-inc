// Numbers from two real pages: what B sees of A, how soon he's gone, and what it costs to draw.
//   WORLD_SITE=<shared build> [WORLD_SOLO=<ordinary build>] node world/tests/measure-pages.mjs path|slow|leave|leave-slow|frames|long [minutes]
import { existsSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { load } from './harness-more.mjs';
import { Case, inside, sleep } from './browsers.mjs';
const { PROTOCOL } = load('world/protocol.js');
const { WebSocket } = createRequire(new URL('../package.json', import.meta.url))('ws');
async function stranger(port, i) {
  const own = `127.0.0.1:${port}`, headers = { origin: `http://${own}` }, { ticket } = await (await fetch(`http://${own}/ticket`, { method: 'POST', headers, body: '{}' })).json(), ws = new WebSocket(`ws://${own}/world`, { headers });
  ws.on('open', () => ws.send(JSON.stringify({ type: 'hello', v: PROTOCOL, ticket, look: { skin: i % 4, fabric: i % 8, trim: i % 5, outfit: i % 4, boots: i % 4, hair: i % 8, face: i % 3 } }))); setTimeout(() => ws.close(), 900);
}
// How close others should be drawn to their path, in tiles: the aim, and what the delayed local trial may do meanwhile.
const AIM = 0.35, TRIAL = 0.4, SETTLED = 0.05;
const verdict = (walk, still, slow) => ({ 'aim, p95': AIM, met: walk <= AIM, ...(slow && { 'good enough for the delayed trial': walk <= TRIAL }), settled: still === undefined ? 'nobody stood still' : still <= SETTLED });
const what = process.argv[2], pct = (l, p) => l.length ? +[...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * p))].toFixed(3) : undefined;
const key = async (p, k, ms) => { const all = [k].flat(); for (const x of all) await p.keyboard.down(x); await sleep(ms); for (const x of all) await p.keyboard.up(x); };
/** Straight runs, turns without stopping, reversals and stops, all in the open middle of the Lobby. */
async function dance(p, rounds) { for (let i = 0; i < rounds; i++) { await key(p, 'd', 700); await key(p, 'a', 700); await sleep(900); await key(p, 'w', 450); await key(p, 'd', 450); await key(p, 's', 450); await key(p, 'a', 450); await sleep(900); await key(p, ['w', 'd'], 400); await key(p, ['s', 'a'], 400); await sleep(900); } }

/** The wait between one thing and the next: the usual, the longest few, and how often it was long enough to run out of news (450 ms) or to stand still under the sign (1500). */
const gapsOf = (times) => { const g = times.slice(1).map((t, i) => t - times[i]).filter((x) => x > 30); return { p50: pct(g, 0.5), p95: pct(g, 0.95), p99: pct(g, 0.99), longest: [...g].sort((a, b) => b - a).slice(0, 5).map(Math.round), 'over 450': g.filter((x) => x > 450).length, 'over 1500': g.filter((x) => x > 1500).length }; };
async function path(line) {
  const c = await new Case().start(); try {
    const [a, b] = await Promise.all([c.open('alice', { line }), c.open('bob', { line })]); await Promise.all([inside(a), inside(b)]); await sleep(1500);
    const rec = (p, guest) => p.evaluate((guest) => { const w = window.__world, out = window.__rec = []; window.__ticks = [];
      w.game.events.on('poststep', () => { const s = window.__bunker, t = performance.timeOrigin + performance.now();
        if (guest) { const g = [...s.crew.guests.values()][0]; if (g) out.push([t, w.timeline.tick, g.at.x, g.at.y]); } else out.push([t, 0, s.here.x, s.here.y]); });
      const f = w.timeline.frame.bind(w.timeline); w.timeline.frame = (tick, ...r) => { window.__ticks.push([performance.timeOrigin + performance.now(), tick]); return f(tick, ...r); }; }, guest);
    await rec(a, false); await rec(b, true); await dance(a, 4); await sleep(600);
    const [A, B, T, count] = [await a.evaluate(() => window.__rec), await b.evaluate(() => window.__rec), await b.evaluate(() => window.__ticks), await b.evaluate(() => ({ ...window.__world.timeline.count }))];
    // When each tick was: the soonest any frame came, less the line's own delay.
    const zero = Math.min(...T.map(([t, k]) => t - k * 1000 / 30)) - (line.delay ?? 0), up = line.delay ? line.delay + line.jitter / 2 : 0;
    const at = (t) => { let i = A.findIndex((r) => r[0] >= t); if (i <= 0) return A[i < 0 ? A.length - 1 : 0].slice(2); const [p, q] = [A[i - 1], A[i]], f = (t - p[0]) / (q[0] - p[0] || 1); return [p[2] + (q[2] - p[2]) * f, p[3] + (q[3] - p[3]) * f]; };
    const far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), walk = [], still = [], live = [], shape = []; let back = 0, jump = 0;
    for (const [i, [t, tick, x, y]] of B.entries()) { const when = zero + tick * 1000 / 30 - up; if (when < A[0][0] + 500) continue; const p = at(when), moving = far(at(when - 60), at(when + 60)) > 0.02, long = far(at(when - 450), at(when + 200)) < 0.001;
      if (moving) { walk.push(far(p, [x, y])); live.push(far(at(t), [x, y])); let near = 9; for (let d = -300; d <= 300; d += 15) near = Math.min(near, far(at(when + d), [x, y])); shape.push(near); } else if (long) still.push(far(p, [x, y]));
      if (i) { const [, , u, v] = B[i - 1], step = [x - u, y - v], [m, n] = [at(when - 250), at(when + 250)], h = [n[0] - m[0], n[1] - m[1]], l = Math.hypot(...h); jump = Math.max(jump, Math.hypot(...step) / Math.max(1, (t - B[i - 1][0]) / 16.7)); const straight = l > 1.5; if (straight && (step[0] * h[0] + step[1] * h[1]) / l < -0.01) back++; } }
    return { line, seen: B.length, 'walking, against the server at that tick': { p50: pct(walk, 0.5), p95: pct(walk, 0.95), max: pct(walk, 1) }, verdict: verdict(pct(walk, 0.95), pct(still, 0.95), !!line.delay), 'off his path': { p95: pct(shape, 0.95), max: pct(shape, 1) }, settled: { p95: pct(still, 0.95), max: pct(still, 1), n: still.length }, 'behind live, tiles': pct(live, 0.95), 'backward steps on straight runs': back, 'biggest step a frame': +jump.toFixed(3), frames: count, 'between news, ms': gapsOf(T.map(([t]) => t)), errors: [...a.errors, ...b.errors] };
  } finally { await c.close(); }
}

async function leave(n, line = {}) {
  const c = await new Case().start(); try {
    const [a, b] = await Promise.all([c.open('alice', { line }), c.open('bob', { line })]); await Promise.all([inside(a), inside(b)]); const gone = [], out = []; let twice = 0;
    await a.evaluate(() => { window.__went = []; let was = 'lobby'; window.__world.game.events.on('poststep', () => { const r = window.__bunker.room.id; if (r !== was) { was = r; window.__went.push([performance.timeOrigin + performance.now(), r]); } }); });
    await b.evaluate(() => { window.__saw = []; let here = 1; window.__world.game.events.on('poststep', () => { const g = [...window.__bunker.crew.guests.values()], k = g.filter((x) => x.here).length; window.__most = Math.max(window.__most ?? 0, k); if (k !== here) { here = k; window.__saw.push([performance.timeOrigin + performance.now(), k]); } const v = g.length; if (v !== window.__left) { window.__left = v; if (!v) (window.__clear ??= []).push(performance.timeOrigin + performance.now()); } }); });
    const go = async (to) => { await a.waitForFunction((to) => { const s = window.__bunker; return !s.entering && !window.__world.session.between && s.beside.some((q) => q.id === to); }, to, { timeout: 15_000 }); await a.evaluate((to) => { const s = window.__bunker; s.goThrough(s.doors.find((d) => d.link.to === to).link); }, to); await inside(a, to, 15_000); };
    for (let i = 0; i < n; i++) { await go('west'); await sleep(200); await go('lobby'); await sleep(350); }
    const went = (await a.evaluate(() => window.__went)).filter(([, r]) => r === 'west'), saw = (await b.evaluate(() => window.__saw)).filter(([, k]) => !k), clear = await b.evaluate(() => window.__clear);
    for (const [t] of went) { const s = saw.find(([u]) => u > t - 50), q = clear.find((u) => u > t - 50); if (s) gone.push(s[0] - t); if (q) out.push(q - t); }
    twice = await b.evaluate(() => window.__most); return { crossings: went.length, seen: gone.length, 'starts to go, ms': { p50: pct(gone, 0.5), p95: pct(gone, 0.95), max: pct(gone, 1) }, 'quite gone, ms': { p50: pct(out, 0.5), p95: pct(out, 0.95), max: pct(out, 1) }, 'most of him at once': twice, errors: [...a.errors, ...b.errors] };
  } finally { await c.close(); }
}

/** Ten minutes of two people walking about: the line, the held frames, the file. */
async function long(minutes) {
  const c = await new Case().start(); try {
    const size = () => ['', '-wal'].reduce((n, x) => n + (existsSync(c.data + x) ? statSync(c.data + x).size : 0), 0), ps = await Promise.all(['alice', 'bob'].map(async (n) => { const p = await c.open(n); await inside(p); return p; }));
    // (Reloaded, so its line is counted from the start.)
    const bytes = [0, 0], seen = []; for (const [i, p] of ps.entries()) { p.on('websocket', (w) => { w.on('framereceived', (f) => { bytes[i] += f.payload.length; if (i) seen.push(performance.now()); }); w.on('framesent', (f) => { bytes[i] += f.payload.length; }); }); await p.reload(); await inside(p); }
    await ps[1].evaluate(() => { const w = window.__world, f = w.timeline.frame.bind(w.timeline); window.__news = []; window.__drawn = []; w.timeline.frame = (...x) => { window.__news.push(performance.now()); return f(...x); }; w.game.events.on('poststep', () => window.__drawn.push(performance.now())); });
    const began = performance.now(), files = [size()], held0 = await ps[1].evaluate(() => ({ ...window.__world.timeline.count })); bytes.fill(0);
    for (let m = 0; m < minutes; m++) { const till = began + (m + 1) * 60_000; while (performance.now() < till) await Promise.all(ps.map((p) => dance(p, 1))); files.push(size()); }
    const s = (performance.now() - began) / 1000, count = await ps[1].evaluate(() => window.__world.timeline.count);
    return { minutes: +(s / 60).toFixed(1), 'bytes a second, both ways, each page': bytes.map((b) => Math.round(b / s)), 'between news, ms, as the test hears it': gapsOf(seen), 'between news, ms, in the page': gapsOf(await ps[1].evaluate(() => window.__news)), 'between pictures, ms': gapsOf(await ps[1].evaluate(() => window.__drawn)), 'server: ticks dropped, writes failed, lines cut': c.log.filter((e) => /ticks-dropped|tick-failed|too-slow|silent/.test(e.type)).length, 'frames drawn': count.drawn - held0.drawn, 'held for want of news': count.held - held0.held, 'file, kB, each minute': files.map((f) => Math.round(f / 1024)), errors: ps.flatMap((p) => p.errors) };
  } finally { await c.close(); }
}

async function frames() {
  const time = async (p, during) => { await p.evaluate(() => { window.__f = []; let l; const f = (t) => { if (!window.__f) return; if (l) window.__f.push(t - l); l = t; requestAnimationFrame(f); }; requestAnimationFrame(f); }); await during(); const l = await p.evaluate(() => { const l = window.__f; window.__f = undefined; return l; }); return { n: l.length, p50: pct(l, 0.5), p95: pct(l, 0.95), p99: pct(l, 0.99), longest: [...l].sort((a, b) => b - a).slice(0, 5).map((x) => +x.toFixed(1)), 'over 34': l.filter((x) => x > 34).length, 'over 100': l.filter((x) => x > 100).length }; };
  const out = {};
  if (process.env.WORLD_SOLO) { const c = await new Case().start({ site: process.env.WORLD_SOLO }); try { const p = await c.open('alice'); await p.waitForFunction(() => window.__bunker && !window.__bunker.entering); await sleep(5000); out.solo = await time(p, () => dance(p, 2)); out.soloErrors = p.errors; } finally { await c.close(); } }
  const c = await new Case().start(); try { const a = await c.open('alice'); await inside(a); await sleep(5000); out['shared, alone'] = await time(a, () => dance(a, 2)); // Arrivals without a second browser starting up beside this one: new looks, one after another.
    out['while ten strangers arrive'] = await time(a, async () => { for (let i = 0; i < 10; i++) { stranger(c.port, i); await sleep(1200); } });
    const b = await c.open('bob'); await inside(b); await sleep(4000); out['shared, two (the other walking too)'] = await time(a, () => Promise.all([dance(a, 2), dance(b, 2)])); out.errors = [...a.errors, ...b.errors]; } finally { await c.close(); }
  return out;
}
console.log(what, JSON.stringify(what === 'path' ? await path({}) : what === 'slow' ? await path({ delay: 100, jitter: 60 }) : what === 'leave' ? await leave(10) : what === 'leave-slow' ? await leave(10, { delay: 100, jitter: 60 }) : what === 'long' ? await long(+(process.argv[3] ?? 10)) : await frames(), null, 1));
