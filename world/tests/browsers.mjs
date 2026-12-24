// Hidden Brave pages on a server of their own, each case with its own port, file, folder and
// throwaway profile. Nothing here opens a window or touches anybody's own browser.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import net from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { out } from './harness-more.mjs';

const { chromium } = createRequire(new URL('../../bunker/package.json', import.meta.url))('playwright');
const run = fileURLToPath(new URL('../run.mjs', import.meta.url));
export const SITE = process.env.WORLD_SITE;
export const DESK = { viewport: { width: 1280, height: 800 } }, PHONE = { viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
export const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
const launch = () => chromium.launch({ executablePath: process.env.BROWSER || '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser', ignoreDefaultArgs: ['--headless', '--headless=old'],
  args: ['--headless=new', '--no-first-run', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });

/** Between a page and the server, as the address the page sees. The server only answers to its own, so that is put back. */
async function relay(to, { delay = 0, jitter = 0 } = {}) {
  const pairs = new Set(), r = { delay, jitter, off: false, quiet: false, away: false }; let own;
  const s = net.createServer((a) => {
    if (r.off) { a.destroy(); return; }
    const b = net.connect(to, '127.0.0.1'), p = { a, b, quiet: false }; pairs.add(p); a.setNoDelay(true); b.setNoDelay(true);
    // In the order it came, whatever each waits: `queue` keeps it, one timer at a time.
    const way = (x, y, change) => {
      const queue = []; let last = 0, timer;
      const pump = () => { timer = undefined; while (queue.length && queue[0].at <= performance.now() + 0.5) { const { data } = queue.shift(); if (p.quiet || y.destroyed) continue; if (data) y.write(data); else y.end(); } if (queue.length) timer = setTimeout(pump, queue[0].at - performance.now()); };
      const add = (data) => { const at = last = Math.max(last, performance.now() + r.delay + Math.random() * r.jitter); queue.push({ at, data }); if (!timer) pump(); };
      x.on('data', (d) => add(change(d))); x.on('error', () => {}); x.on('close', () => { if (!p.quiet) add(undefined); });
    };
    a.on('data', (d) => { if (d.includes('GET /world')) p.live = true; if (r.away && (p.live || d.includes('POST /ticket'))) { a.destroy(); b.destroy(); } });
    way(a, b, (d) => (d.includes(own) ? Buffer.from(d.toString('latin1').replaceAll(own, `127.0.0.1:${to}`), 'latin1') : d)); way(b, a, (d) => d);
  });
  await new Promise((ok) => s.listen(0, '127.0.0.1', ok)); r.port = s.address().port; own = `127.0.0.1:${r.port}`;
  r.cut = () => { for (const p of pairs) { p.a.destroy(); p.b.destroy(); } pairs.clear(); };
  /** The world is away, and its tickets, though whoever serves the page is there. */
  r.gone = (on) => { r.away = on; if (on) for (const p of pairs) if (p.live) { p.a.destroy(); p.b.destroy(); } };
  /** `live`: only the page's line to the world, not what its pictures came down. */
  r.silence = (live) => { for (const p of pairs) if (!live || p.live) p.quiet = true; };
  r.close = () => { r.cut(); s.close(); };
  return r;
}

// Whatever ends this, the servers it started end with it.
const servers = new Set();
process.on('exit', () => { for (const s of servers) s.kill('SIGKILL'); });
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGPIPE']) process.on(signal, () => process.exit(1));

export class Case {
  things = [];
  async start({ data, port = 0, site = SITE, build = this.build ?? out, lines = this.lines ?? '/nowhere/lines.json', how = this.how ?? ['--mock'] } = {}) {
    this.build = build; this.lines = lines; this.how = how; // (`how` people sign in)
    this.dir ??= mkdtempSync(join(tmpdir(), 'world-page-')); this.data = data ?? join(this.dir, 'world.sqlite');
    const child = this.child = spawn(process.execPath, [run, ...how, '--port', String(port), '--data', this.data, '--site', site, '--lines', lines], { env: { ...process.env, WORLD_BUILD: build } }), log = this.log = []; servers.add(child); child.once('exit', () => servers.delete(child)); let text = '';
    this.port = await new Promise((ok, no) => { child.stdout.on('data', (d) => { text += d; const l = text.split('\n'); text = l.pop(); for (const x of l) { const e = JSON.parse(x); log.push(e); if (e.type === 'started') ok(e.port); } }); child.on('exit', (c) => no(new Error('server ended ' + c))); });
    return this;
  }
  /** The command a person types to have somebody forgotten. */
  async erase(who) { const c = spawn(process.execPath, [run, '--mock', '--erase', who, '--data', this.data], { env: { ...process.env, WORLD_BUILD: this.build } }); return new Promise((ok) => c.once('exit', ok)); }
  async kill(signal) { const ended = new Promise((ok) => this.child.once('exit', ok)); this.child.kill(signal); await ended; }
  /** A browser of its own, with its own line to the server. `block`: pictures that never load. */
  async open(as, { heard, size = DESK, line = {}, path = '', init, browser, context, block } = {}) {
    const own = !browser && !context; browser ??= context ? undefined : await launch(); if (own) this.things.push(() => browser.close());
    const r = await relay(this.port, line); this.things.push(() => r.close());
    const ctx = context ?? await browser.newContext(size), page = await ctx.newPage(); page.setDefaultTimeout(12_000); Object.assign(page, { line: r, errors: [], browser, ctx });
    page.on('pageerror', (e) => page.errors.push(e.stack.split('\n').slice(0, 3).join(' < '))); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::|WebSocket connection/.test(m.text())) page.errors.push(m.text()); });
    if (!context) await ctx.route((u) => u.hostname !== '127.0.0.1', (q) => q.abort()); // nothing goes out from here
    if (block) await ctx.route(block, (q) => q.abort()); // from the first request on: nothing is cached yet
    page.url_ = `http://127.0.0.1:${r.port}/${as || path ? '?' : ''}${[as && 'who=' + as, path].filter(Boolean).join('&')}`;
    heard?.(page); // before anything comes
    if (init) await page.addInitScript(init);
    await page.goto(page.url_, { waitUntil: 'commit' }); return page;
  }
  async close() { for (const t of this.things.reverse()) await Promise.resolve(t()).catch(() => {}); this.child?.kill('SIGKILL'); if (this.dir) rmSync(this.dir, { recursive: true, force: true }); }
}
export const inside = (p, room, ms = 30_000) => p.waitForFunction((r) => { const s = window.__bunker, w = window.__world; return s && w && !s.entering && !s.hold && w.session.phase === 'here' && w.session.whole && !w.session.between && (!r || (s.room.id === r && w.session.room === r)); }, room, { timeout: ms, polling: 30 })
  .catch(async (e) => { throw new Error(`never in ${room ?? 'any room'}: ${JSON.stringify(await state(p).catch(() => 'no page'))} ${p.errors} ${e.message.split('\n')[0]}`); });
/** Note every time the screen is put right: he's moved, or in another room. (On coming in he's told where he is already.) */
export const watch = (p) => p.evaluate(() => { const n = window.__world.session, real = n.correction.bind(n); window.__fixes = []; window.__line = []; const { o } = n, { phase, placed } = o ?? {}; if (o) { o.phase = (p) => { window.__line.push([Math.round(performance.now()), p]); phase(p); }; o.placed = (q) => { if (q.back) window.__line.push([Math.round(performance.now()), 'back']); placed(q); }; } let at = performance.now(); setInterval(() => { const t = performance.now(); if (t - at > 700) window.__line.push([Math.round(t), 'page stood still ' + Math.round(t - at)]); at = t; }, 100); n.correction = (h) => { const f = real(h), { here, room } = window.__bunker; if (f && (f.room !== room.id || Math.hypot(f.at.x - here.x, f.at.y - here.y) > 0.01)) window.__fixes.push({ ...f, was: h }); return f; }; });
/** Everything worth knowing about a page, at once. */
export const state = (p) => p.evaluate(() => {
  const s = window.__bunker, w = window.__world, n = w.session;
  return { room: s?.room.id, world: n.room, phase: n.phase, frozen: n.frozen, at: s && { ...s.here }, pose: { ...n.pose }, url: new URLSearchParams(location.search).get('room') ?? 'lobby',
    others: [...(s?.crew.guests ?? [])].map(([id, g]) => ({ id, ...g.at, ready: g.ready, here: g.here })), actors: [...n.actors.values()].filter((a) => a.kind === 'human').map((a) => a.id), self: n.self, fade: document.getElementById('fade').classList.contains('on'), ride: !document.getElementById('ride').hidden, sign: document.getElementById('line')?.hidden ? '' : document.getElementById('line')?.innerText, hold: s?.hold };
});
