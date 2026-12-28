// The server as it runs on Cloudflare, in Cloudflare's own simulator on this machine: the real config, the real bundle, storage in
// a folder of its own. Nothing goes out: whatever it asks of the internet comes here, and what isn't known here fails.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import https from 'node:https';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('../..', import.meta.url)), cloud = join(root, 'world/cloud');
const require = createRequire(new URL('../package.json', import.meta.url));
export const HOST = 'trial.glowingfutures.xyz', SITE = 'https://' + HOST;
// Nothing of the tool's outside these folders, and nothing sent home.
const home = mkdtempSync(join(tmpdir(), 'world-cloud-'));
process.on('exit', () => rmSync(home, { recursive: true, force: true }));
Object.assign(process.env, { WRANGLER_SEND_METRICS: 'false', WRANGLER_LOG_PATH: join(home, 'logs'), XDG_CONFIG_HOME: join(home, 'config'), MINIFLARE_CACHE_DIR: join(home, 'cache'), WRANGLER_CACHE_DIR: join(home, 'cache'), WRANGLER_REGISTRY_PATH: join(home, 'registry'), CLOUDFLARE_CF_FETCH_ENABLED: 'false', DO_NOT_TRACK: '1' });
for (const k of ['CLOUDFLARE_API_TOKEN', 'CLOUDFLARE_ACCOUNT_ID', 'CLOUDFLARE_API_KEY']) delete process.env[k];

/** Bundled once, by the tool that would put it online, as it would. `site`: the folder of plain files. */
let made;
export function bundle({ build = process.env.WORLD_SITE_BUILD } = {}) {
  if (made) return made;
  const dir = join(home, 'made'), page = build ?? join(home, 'page');
  if (!build) { mkdirSync(join(page, 'assets'), { recursive: true }); writeFileSync(join(page, 'index.html'), '<!doctype html><title>The bunker</title>'); writeFileSync(join(page, 'assets/a.js'), '1'); }
  const config = readFileSync(join(cloud, 'wrangler.jsonc'), 'utf8').replaceAll('../../.runtime/cloud', join(home, 'cloud')).replace('"main": "worker.ts"', `"main": ${JSON.stringify(join(cloud, 'worker.ts'))}`).replace('node build.mjs', `node ${join(cloud, 'build.mjs')}`), file = join(home, 'wrangler.jsonc');
  writeFileSync(file, config); mkdirSync(join(home, 'cloud'), { recursive: true });
  execFileSync(process.execPath, [join(root, 'world/node_modules/wrangler/bin/wrangler.js'), 'deploy', '--dry-run', '--outdir', dir, '-c', file], { stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, PATH: `${join(process.execPath, '..')}:${process.env.PATH}`, CLOUD_BUILD: join(home, 'cloud'), WORLD_SITE_BUILD: page } });
  return (made = { file, script: join(dir, readdirSync(dir).find((f) => f.endsWith('.js'))), site: join(home, 'cloud/site') });
}

const { Miniflare, convertV4MiniflareOptions, Log, LogLevel, Response } = require('miniflare'), { unstable_getMiniflareWorkerOptions: fromConfig } = require('wrangler');
let nth = 0; const anywhere = () => { nth++; return `198.${18 + (nth >> 16)}.${(nth >> 8) & 255}.${nth & 255}`; };
const agent = new https.Agent({ rejectUnauthorized: false, keepAlive: true });
const KEY = Buffer.alloc(32, 7).toString('base64url'), KEEPER = Buffer.alloc(32, 9).toString('base64url'), hash = (s) => createHash('sha256').update(s).digest('base64url');
/** An invitation of the tests' own. */
export const CODE = Buffer.alloc(32, 5).toString('base64url'), DOOR = '__Host-gfi-door';

export class Cloud {
  /** `outside(q)`: what the internet answers. `vars`: secrets and settings, over the config's own. */
  constructor({ dir = mkdtempSync(join(home, 'data-')), chain, outside, vars = {} } = {}) { Object.assign(this, { dir, chain, outside, vars, log: [], errors: [], text: '', asked: [] }); }
  async start({ port = 0 } = {}) {
    const { file, script, site } = bundle(), { workerOptions } = fromConfig(file), { WALLETS_KEY = KEY, ...vars } = this.vars;
    // The config's own bindings, limits and routes: only what has to be somewhere else on this machine is changed.
    const options = { ...workerOptions, name: 'trial', modules: [{ type: 'ESModule', path: script }], modulesRoot: join(script, '..'),
      bindings: { ...workerOptions.bindings, WALLETS_KEY, KEEPER: hash(KEEPER), INVITES: JSON.stringify([hash(CODE)]), RPC_URL: 'https://chain.test/', ...vars }, assets: { ...workerOptions.assets, directory: site },
      kvNamespaces: ['EMPLOYEES'], outboundService: (q) => this.#outward(q) };
    delete options.modulesRules;
    this.mf = new Miniflare(convertV4MiniflareOptions({ ...options, host: '127.0.0.1', port, https: true, resourcePersistencePath: this.dir, cachePersist: false, cache: false, log: new Log(LogLevel.ERROR), telemetry: { enabled: false },
      handleStructuredLogs: ({ level, message }) => { this.text += message + '\n'; try { this.log.push(JSON.parse(message)); } catch { this.errors.push(`${level}: ${message}`); } } }));
    this.port = +(await this.mf.ready).port; return this;
  }
  async #outward(q) {
    if (this.chain && q.url === 'https://chain.test/') { this.asked.push(q.url); const r = await fetch(this.chain.url, { method: 'POST', body: await q.text() }); return new Response(await r.text(), { status: r.status }); }
    const got = await this.outside?.(q); this.asked.push(q.url);
    return got instanceof Response ? got : got ? new Response(JSON.stringify(got), { headers: { 'content-type': 'application/json' } }) : new Response('Nothing goes out from here', { status: 599 });
  }
  /** Everything as it would be asked for from outside, by the site's own name, and by somebody invited. `from`: the internet address it
   * comes from. Without one it is another each time, so that tests of other things are nobody's limit. */
  ask(path, { method = 'GET', headers = {}, body, from = anywhere() } = {}) {
    if (!('cookie' in headers)) headers = { cookie: `${DOOR}=${CODE}`, ...headers };
    return new Promise((ok, no) => {
      const q = https.request({ host: '127.0.0.1', port: this.port, path, method, agent, headers: { host: HOST, ...(method === 'POST' && { origin: SITE }), 'cf-connecting-ip': from, ...headers } }, (r) => { let b = ''; r.on('data', (d) => { b += d; }); r.on('end', () => ok({ code: r.statusCode, headers: r.headers, body: b, get json() { return JSON.parse(b); } })); });
      q.on('error', no); q.end(body === undefined || typeof body === 'string' ? body : JSON.stringify(body));
    });
  }
  post(path, body = {}, o = {}) { return this.ask(path, { method: 'POST', body, ...o }); }
  /** What the keeper asks, and how it went. */
  async keeper(what, key = KEEPER) { const r = await this.post('/keeper', what, { headers: { authorization: 'Bearer ' + key } }); return { code: r.code, ...(r.body && r.json) }; }
  /** What is kept apart, asked as the world asks it. */
  async records() { const all = await this.mf.getDurableObjectNamespace('RECORDS'); return all.get(all.idFromName('records')); }
  /** The hour strikes. */
  async hour() { const r = await (await this.mf.getWorker()).scheduled({ cron: '7 * * * *' }); assert.equal(r.outcome, 'ok', this.errors.join('\n')); }
  /** Gone at once, as when Cloudflare moves it: nothing is told or saved. The storage stays. */
  async stop() { await this.mf?.dispose(); this.mf = undefined; }
  async restart(change) { const { port } = this; await this.stop(); change?.(this); return this.start({ port }); }
  /** The storage of one object, while it is stopped. */
  files(name) { const all = []; const walk = (d) => { for (const f of existsSync(d) ? readdirSync(d, { withFileTypes: true }) : []) f.isDirectory() ? walk(join(d, f.name)) : all.push(join(d, f.name)); }; walk(this.dir); return all.filter((f) => f.includes(name) && f.endsWith('.sqlite')); }
  /** What one of the objects has in its storage, or a change to it by somebody else's hand: only while it is stopped. */
  sql(name, sql, ...values) {
    assert.equal(this.mf, undefined, 'stopped first'); const { DatabaseSync } = require('node:sqlite'), all = [];
    for (const f of this.files('trial-' + name).filter((x) => !x.endsWith('metadata.sqlite'))) { const db = new DatabaseSync(f); try { const q = db.prepare(sql); all.push(...(!/\b(insert|update|delete)\b/i.test(sql) ? q.all(...values) : [q.run(...values)])); } finally { db.close(); } }
    return all;
  }
  async close() { await this.stop(); rmSync(this.dir, { recursive: true, force: true }); }
}
export const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
export async function until(test, what, ms = 5000) { for (const end = performance.now() + ms; ;) { const v = await test(); if (v) return v; assert.ok(performance.now() < end, `never: ${what}`); await sleep(20); } }

// ---------- players ----------
const { Picture, PROTOCOL } = await import('./lines.mjs'), { route } = await import('./route.mjs'), { WebSocket } = await import('./sockets.mjs');
/** One browser: its cookies, its internet address, and one tab in it. */
export class Guest extends Picture {
  seq = 0; said = [];
  constructor(cloud, { from, cookies = {}, via, wallet, look } = {}) { super(); Object.assign(this, { cloud, from, cookies: { [DOOR]: CODE, ...cookies }, via, wallet, look }); }
  get #own() { const c = Object.entries(this.cookies).map(([k, v]) => `${k}=${v}`).join('; '); return c ? { cookie: c } : {}; }
  async post(path, body = {}, o = {}) {
    const r = await this.cloud.ask(path, { method: 'POST', body, from: this.from, ...o, headers: { ...this.#own, ...o.headers } });
    for (const c of r.headers['set-cookie'] ?? []) { const [, k, v] = /^([^=]+)=([^;]*)/.exec(c); if (v) this.cookies[k] = v; else delete this.cookies[k]; }
    return r;
  }
  get(path, o = {}) { return this.cloud.ask(path, { from: this.from, ...o, headers: { ...this.#own, ...o.headers } }); }
  /** With a real signature, as the page does it. */
  async signed(what = 'in', by = this.wallet) { const c = await this.post('/challenge', { wallet: this.wallet.address, for: what }); if (c.code !== 200) return c; return this.post(what === 'in' ? '/sign-in' : '/forget', { token: c.json.token, signature: by.sign(c.json.text) }); }
  async open(headers = {}) {
    this.closed = this.status = this.pose = this.challenge = undefined; this.seq = 0;
    const ws = this.ws = new WebSocket(`wss://127.0.0.1:${this.via?.port ?? this.cloud.port}/world`, { rejectUnauthorized: false, perMessageDeflate: false, headers: { host: HOST, origin: SITE, 'cf-connecting-ip': this.from ?? anywhere(), ...this.#own, ...headers } });
    ws.on('message', (d) => { if (this.ws !== ws) return; this.said.push(String(d)); this.at = performance.now(); this.hear(JSON.parse(d)); }); ws.on('close', (c) => { if (this.ws === ws) { this.closed = c; this.closedAt = performance.now(); } }); ws.on('error', () => {});
    ws.on('unexpected-response', (_, r) => { this.status = r.statusCode; ws.terminate(); }); await until(() => ws.readyState === 1 || this.status || ws.readyState === 3, 'opened', 10_000); return this;
  }
  send(m) { this.ws.send(typeof m === 'string' ? m : JSON.stringify(m)); return this; }
  async join() { const r = await this.post('/ticket', this.wallet ? {} : { visitor: true }); this.ticket = r; if (r.code !== 200) return this; await this.open(); if (this.status) return this; this.send({ type: 'hello', v: PROTOCOL, ticket: r.json.ticket, ...(this.look && { look: this.look }) }); await until(() => this.pose || this.challenge || this.queued || this.closed, 'in', 10_000); return this; }
  async resume(secret = this.secret) { this.pose = undefined; await this.open(); if (this.status) return this; this.send({ type: 'hello', v: PROTOCOL, resume: secret }); await until(() => this.pose || this.closed, 'back', 10_000); return this; }
  act(m) { return this.send({ seq: ++this.seq, visit: this.visit, ...m }); }
  /** Words in a conversation: those belong to it, and not to where he stands. */
  says(m) { return this.send({ seq: ++this.seq, ...m }); }
  async does(m) { this.act(m); const { seq } = this; return until(() => this.answer(seq), JSON.stringify(m)); }
  async walk(x, y) { let { x: px, y: py } = this.pose; for (const c of route(this.room, { x: px, y: py }, { x, y })) { x = c.x; y = c.y; for (;;) { const dx = x - px, dy = y - py, d = Math.hypot(dx, dy); if (d < 1e-9) break; const s = Math.min(d, 0.64); px += dx * s / d; py += dy * s / d; await sleep(200); this.act({ type: 'move', x: px, y: py, facing: 'S', moving: s < d }); } } const { seq } = this; await until(() => this.moved === seq, 'walked'); return this; }
  others() { return [...this.actors.values()].filter((a) => a.kind === 'human' && a.id !== this.self); }
  leave() { this.ws?.close(); }
}
/** A request of which the last byte is held back until `go`: then what came of it. */
export function held(g, path, m = {}) {
  const body = JSON.stringify(m), cookie = Object.entries(g.cookies).map(([k, v]) => `${k}=${v}`).join('; ');
  return new Promise((ok) => {
    let code; const q = https.request({ host: '127.0.0.1', port: g.cloud.port, path, method: 'POST', rejectUnauthorized: false, headers: { host: HOST, origin: SITE, 'cf-connecting-ip': anywhere(), cookie, 'content-length': body.length } }), done = new Promise((yes) => { q.on('response', (r) => { r.resume(); yes(r.statusCode); }); q.on('error', (e) => yes(e.message)); });
    q.write(body.slice(0, -1), () => ok({ go: () => { code ??= (q.end(body.slice(-1)), done); return code; } }));
  });
}
/** A line that goes through here: passes everything on until told to go quiet, as when a phone goes out of reach. `late`: ms each way. */
export async function relay(cloud, { late = 0 } = {}) {
  const net = await import('node:net'), pairs = new Set(), r = {}, s = net.createServer((a) => { const b = net.connect(cloud.port, '127.0.0.1'), p = { quiet: false }; a.unref(); b.unref(); pairs.add(p); Object.assign(p, { a, b }); for (const [x, y] of [[a, b], [b, a]]) { const then = (f) => (late ? setTimeout(f, late) : f()); x.on('data', (d) => then(() => { if (!p.quiet && !y.destroyed) y.write(d); })); x.on('error', () => {}); x.on('close', () => then(() => { if (!p.quiet) y.destroy(); })); } });
  await new Promise((ok) => s.listen(0, '127.0.0.1', ok)); r.port = s.address().port; s.unref();
  r.silence = () => { for (const p of pairs) p.quiet = true; }; r.stall = () => { for (const p of pairs) { p.b.pause(); } }; r.close = () => { for (const p of pairs) { p.a.destroy(); p.b.destroy(); } s.close(); }; return r;
}
