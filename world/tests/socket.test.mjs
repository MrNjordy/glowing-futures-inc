// The real server on this machine, in its own process, with plain sockets: no browser.
// Each test has its own port, file and folder, and they run side by side.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import net from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { load, out } from './harness-more.mjs';
import { route } from './route.mjs';

const major = +process.versions.node.split('.')[0], { WebSocket } = createRequire(new URL('../package.json', import.meta.url))('ws');
const { Picture, PROTOCOL, CLOSED } = await import('./lines.mjs'), run = fileURLToPath(new URL('../run.mjs', import.meta.url));
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms)), dirs = [], servers = new Set();
const folder = () => { const d = mkdtempSync(join(tmpdir(), 'world-net-')); dirs.push(d); return d; };
after(() => { for (const s of servers) s.kill('SIGKILL'); for (const d of dirs) rmSync(d, { recursive: true, force: true }); });
async function until(test, what, ms = 5000) { for (const end = performance.now() + ms; ;) { const v = await test(); if (v) return v; assert.ok(performance.now() < end, `never: ${what}`); await sleep(10); } }

async function serve({ data = join(folder(), 'world.sqlite'), port = 0, args = [] } = {}) {
  const child = spawn(process.execPath, [run, '--mock', '--port', String(port), '--data', data, ...(args.includes('--lines') ? [] : ['--lines', join(tmpdir(), 'no-such-lines.json')]), ...args], { env: { ...process.env, WORLD_BUILD: out } }), log = []; servers.add(child);
  let text = '', err = ''; child.stdout.on('data', (d) => { text += d; const lines = text.split('\n'); text = lines.pop(); log.push(...lines.map((l) => JSON.parse(l))); }); child.stderr.on('data', (d) => { err += d; });
  const ended = once(child, 'exit').then(([code, signal]) => { servers.delete(child); return { code, signal, err }; });
  await Promise.race([until(() => log.find((e) => e.type === 'started'), 'started', 15_000), ended]); await sleep(50); // (it says so just before it listens for being stopped)
  return { data, log, child, ended, port: log.find((e) => e.type === 'started')?.port, stop: (signal = 'SIGTERM') => { child.kill(signal); return ended; } };
}
const ask = (port, path, { method = 'GET', headers = {}, body } = {}) => new Promise((ok, no) => {
  const q = http.request({ host: '127.0.0.1', port, path, method, headers: { host: `127.0.0.1:${port}`, ...headers } }, (r) => { let b = ''; r.on('data', (d) => { b += d; }); r.on('end', () => ok({ code: r.statusCode, headers: r.headers, body: b })); }); q.on('error', no); q.end(body);
});
const ticket = async (port, as, o = {}) => ask(port, '/ticket', { method: 'POST', headers: { origin: `http://127.0.0.1:${port}`, ...o.headers }, body: o.body ?? JSON.stringify(as ? { as } : {}) });

class Client extends Picture {
  seq = 0; raw_ = [];
  /** `via`: a relay's port; the page's own address stays the server's. */
  constructor(server, as, via) { super(); Object.assign(this, { server, as, via }); }
  async open(headers = {}, path = '/world') {
    const own = `127.0.0.1:${this.server.port}`; this.closed = undefined; this.seq = 0; const ws = this.ws = new WebSocket(`ws://127.0.0.1:${this.via?.port ?? this.server.port}${path}`, { headers: { host: own, origin: `http://${own}`, ...headers }, perMessageDeflate: false });
    ws.on('message', (d) => { if (this.ws === ws) { this.raw_.push(String(d)); this.at = performance.now(); this.hear(JSON.parse(d)); } }); ws.on('close', (c) => { if (this.ws === ws) this.closed = c; }); ws.on('error', () => {});
    ws.on('unexpected-response', (_, r) => { this.status = r.statusCode; ws.terminate(); }); await until(() => ws.readyState === 1 || this.status || ws.readyState === 3, 'opened'); return this;
  }
  send(m) { this.ws.send(typeof m === 'string' ? m : JSON.stringify(m)); return this; }
  async join() { const { ticket: t } = JSON.parse((await ticket(this.server.port, this.as)).body); await this.open(); this.send({ type: 'hello', v: PROTOCOL, ticket: t }); await until(() => this.pose || this.challenge || this.closed, 'in'); return this; }
  async resume(secret = this.secret) { this.pose = undefined; await this.open(); this.send({ type: 'hello', v: PROTOCOL, resume: secret }); await until(() => this.pose || this.closed, 'back'); return this; }
  post(m) { return this.send({ seq: ++this.seq, visit: this.visit, ...m }); }
  async ask(m) { this.post(m); const { seq } = this; return until(() => this.answer(seq), JSON.stringify(m)); }
  async walk(x, y) { let { x: px, y: py } = this.pose; for (const c of route(this.room, { x: px, y: py }, { x, y })) { x = c.x; y = c.y; for (;;) { const dx = x - px, dy = y - py, d = Math.hypot(dx, dy); if (d < 1e-9) break; const s = Math.min(d, 0.64); px += dx * s / d; py += dy * s / d; await sleep(200); this.post({ type: 'move', x: px, y: py, facing: 'S', moving: s < d }); } } const { seq } = this; await until(() => this.moved === seq, 'walked'); return this; }
  /** Follows whoever is nearest until one of them answers: fails if nobody does. */
  async chat(prefix, ms = 45_000) {
    for (let act = 0, end = performance.now() + ms; performance.now() < end; await sleep(220)) {
      const far = (o) => Math.hypot(o.x - this.pose.x, o.y - this.pose.y), w = [...this.actors.values()].filter((o) => o.kind === 'staff').sort((p, q) => far(p) - far(q))[0]; if (!w) continue; const d = far(w);
      if (d >= 1.6) { const k = Math.min(0.6, d - 1) / d; this.post({ type: 'move', x: this.pose.x + (w.x - this.pose.x) * k, y: this.pose.y + (w.y - this.pose.y) * k, facing: 'S', moving: true }); }
      else if (!w.busy) { const name = `${prefix}-${++act}`, r = await this.ask({ type: 'talk.request', npc: w.id, act: name }); if (r.type === 'answer') return r; }
    }
    assert.fail('nobody could be asked');
  }
  others() { return [...this.actors.values()].filter((a) => a.kind === 'human' && a.id !== this.self); }
}
/** Between a client and the server: passes everything on until told to cut, or to go quiet. */
async function relay(to) {
  const pairs = new Set(), r = { quiet: false }, s = net.createServer((a) => { const b = net.connect(to, '127.0.0.1'), p = { a, b, quiet: r.quiet }; pairs.add(p); for (const [x, y] of [[a, b], [b, a]]) { x.on('data', (d) => { if (!p.quiet) y.write(d); }); x.on('error', () => {}); x.on('close', () => { if (!p.quiet) y.destroy(); }); } });
  s.listen(0, '127.0.0.1'); await once(s, 'listening'); r.port = s.address().port; r.cut = () => { for (const p of pairs) { p.a.destroy(); p.b.destroy(); } pairs.clear(); };
  r.silence = () => { for (const p of pairs) p.quiet = true; }; r.close = () => { for (const p of pairs) { p.a.destroy(); p.b.destroy(); } s.close(); }; return r;
}
const rows = (data, sql) => { const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite'), db = new DatabaseSync(data, { readOnly: true }); try { return db.prepare(sql).all(); } finally { db.close(); } };

describe('the server on this machine', { concurrency: 8, skip: major < 22 && 'needs Node 22 or later' }, () => {
  test('only its own page may ask, and only for what it offers', async () => {
    const dir = folder(), site = join(dir, 'site'); mkdirSync(join(site, 'sub'), { recursive: true }); writeFileSync(join(site, 'index.html'), 'the page'); writeFileSync(join(site, 'a.js'), '1'); writeFileSync(join(site, '.env'), 'private'); writeFileSync(join(dir, 'outside.txt'), 'private'); symlinkSync(join(dir, 'outside.txt'), join(site, 'link.txt')); symlinkSync(dir, join(site, 'up'));
    const data = join(dir, 'world.sqlite'), s = await serve({ data, args: ['--site', site] }), { port } = s;
    assert.deepEqual([(await ask(port, '/')).body, (await ask(port, '/?as=alice')).code, (await ask(port, '/a.js')).headers['content-type']], ['the page', 200, 'text/javascript']);
    for (const path of ['/.env', '/link.txt', '/up/outside.txt', '/up/world.sqlite', '/../outside.txt', '/%2e%2e/outside.txt', '/..%2foutside.txt', '/%5c..%5coutside.txt', '/sub', '/%00', '/%', '//etc/passwd', '/world', '/world.sqlite']) { const r = await ask(port, path); assert.equal(r.code, 404, path); assert.ok(!r.body.includes('private')); }
    for (const host of [`evil.example:${port}`, 'evil.example', '127.0.0.1', `127.0.0.1:${port + 1}`]) { assert.equal((await ask(port, '/', { headers: { host } })).code, 403, host); assert.equal((await ticket(port, 'alice', { headers: { host, origin: `http://${host}` } })).code, 403); assert.equal((await new Client(s).open({ host, origin: `http://${host}` })).status, 403); }
    for (const origin of ['http://evil.example', 'null', `https://127.0.0.1:${port}`, `http://localhost:${port}`, `http://127.0.0.1:${port + 1}`]) { assert.equal((await ticket(port, 'alice', { headers: { origin } })).code, 403, origin); assert.equal((await new Client(s).open({ origin })).status, 403, origin); }
    assert.equal((await ask(port, '/ticket', { method: 'POST', body: '{}' })).code, 403, 'no origin at all'); assert.equal((await new Client(s).open({}, '/other')).status, 403); assert.equal((await ask(port, '/ticket')).code, 405);
    for (const [body, code] of [['{"as":"mallory"}', 403], ['{"as":1}', 400], ['{"key":"x"}', 400], ['nonsense', 400], ['null', 400], ['x'.repeat(5000), 413]]) assert.equal((await ticket(port, '', { body }).catch(() => ({ code: 413 }))).code, code, body.slice(0, 20));
    for (let i = 0; i < 40; i++) { await ticket(port, '', { body: 'x'.repeat(5000) }).catch(() => {}); assert.equal((await ticket(port, '', { body: '{"as":"mallory"}' })).code, 403, 'the next request is still answered'); }
    const good = await ticket(port, 'alice'); assert.equal(good.code, 200); assert.equal(good.headers['cache-control'], 'no-store'); assert.deepEqual(Object.keys(JSON.parse(good.body)).sort(), ['look', 'permanent', 'ticket']);
    const local = await ask(port, '/ticket', { method: 'POST', headers: { host: `localhost:${port}`, origin: `http://localhost:${port}` }, body: '{}' }); assert.equal(local.code, 200);
    // Not on the network: only this machine's own address answers.
    const { networkInterfaces } = await import('node:os'); const lan = Object.values(networkInterfaces()).flat().find((i) => i.family === 'IPv4' && !i.internal);
    if (lan) await assert.rejects(new Promise((ok, no) => net.connect(port, lan.address, ok).on('error', no)));
    assert.equal((await s.stop()).code, 0);
  });

  test('two people: they see each other, a door, the lift and a colleague\'s answer for one', async () => {
    const s = await serve(), a = await new Client(s, 'alice').join(), b = await new Client(s, 'bob').join(); await until(() => a.others().length === 1 && b.others().length === 1, 'both'); assert.deepEqual(a.looks.get(b.self), b.looks.get(b.self));
    await a.walk(8.5, 8.8); await until(() => { const o = b.actors.get(a.self); return o?.x === 8.5 && !o.moving; }, 'B sees where A stopped');
    const from = b.heard.length, began = performance.now(), gone = a.self; a.post({ type: 'travel', to: 'west' }); await until(() => b.heard.slice(from).some((m) => m.type === 'left' && m.id === gone), 'left'); assert.ok(performance.now() - began < 250, `${performance.now() - began}`); await until(() => a.room === 'west', 'west'); assert.notEqual(a.self, gone);
    await sleep(2100); await a.ask({ type: 'travel', to: 'lobby' }); await until(() => b.others().length === 1, 'back once'); await until(() => a.pose && a.rev, 'framed'); await sleep(2100); assert.equal((await a.ask({ type: 'travel', to: 'mine', by: 'lift' })).why, 'too-far');
    // The same Doris, staff and cat for both, tick for tick.
    const seenBy = (c) => { const by = new Map(), hear = c.hear.bind(c); c.hear = (m) => { hear(m); if (m.type === 'delta' || m.type === 'snapshot') by.set(m.tick, JSON.stringify([...c.actors.values()].filter((x) => x.kind !== 'human').sort((x, y) => (x.id < y.id ? -1 : 1)))); }; return by; }, [one, two] = [seenBy(a), seenBy(b)];
    await sleep(3000); let same = 0; for (const [t, v] of one) if (two.has(t)) { assert.equal(two.get(t), v); same++; } assert.ok(same >= 10, `${same}`);
    // Whoever of the staff comes near answers A alone.
    const r = await a.chat('net'); assert.equal((await a.ask({ type: 'talk.request', npc: r.npc, act: r.act })).why, 'repeated'); await sleep(300); assert.ok(!b.raw_.some((t) => t.includes(JSON.stringify(r.line)))); assert.equal(b.heard.some((m) => m.type === 'answer'), false);
    for (const t of b.raw_) if (!t.startsWith('{"type":"session"')) assert.ok(!t.includes(a.secret) && !t.includes('mock-')); assert.ok(!JSON.stringify(s.log).match(/mock-|"line"|net-/)); assert.equal((await s.stop()).code, 0);
  });

  test('Doris: one listens while the other waits, and what is said goes down one line', async () => {
    const s = await serve(), a = await new Client(s, 'alice').join(), b = await new Client(s, 'bob').join(), got = (c, type, n = 1) => until(() => c.heard.filter((m) => m.type === type)[n - 1], type, 20_000); await Promise.all([a.walk(5, 9.1), b.walk(5.6, 9.3)]);
    a.post({ type: 'talk.request', npc: 'doris' }); const { conv, line } = await got(a, 'talk.grant'); b.post({ type: 'talk.request', npc: 'doris' }); assert.equal((await got(b, 'talk.place')).place, 1); const say = (c, conv, turn) => c.send({ type: 'talk.say', seq: ++c.seq, conv, turn, text: 'news', act: `${c.as}-${turn}` });
    say(a, conv, 1); const r = await got(a, 'talk.reply'); assert.deepEqual([r.conv, r.turn], [conv, 1]); await sleep(400); for (const x of [JSON.stringify(line), JSON.stringify(r.line), `"conv":${conv}`]) { assert.ok(a.raw_.some((t) => t.includes(x)), x); assert.ok(!b.raw_.some((t) => t.includes(x)), x); }
    assert.equal(b.actors.get('doris')?.busy, true); a.send({ type: 'talk.end', seq: ++a.seq, conv }); const { offer } = await got(b, 'talk.offer'); b.send({ type: 'talk.accept', seq: ++b.seq, offer }); const own = await got(b, 'talk.grant'); assert.notEqual(own.conv, conv); say(b, own.conv, 1); await got(b, 'talk.reply'); assert.equal(a.heard.filter((m) => m.type === 'talk.reply').length, 1);
    assert.deepEqual([a.closed, b.closed], [undefined, undefined]); assert.ok(!JSON.stringify(s.log).match(/mock-|"line"|news|conv/)); assert.equal((await s.stop()).code, 0);
  });

  test('broken and oversized messages close that line only', async () => {
    const s = await serve(), b = await new Client(s, 'bob').join(); for (const [m, code] of [['nonsense', CLOSED.invalid], ['x'.repeat(3000), 1009], [Buffer.from([1, 2]), CLOSED.invalid], [{ type: 'erase', key: 'mock-bob' }, CLOSED.invalid]]) { const a = await new Client(s).join(); Buffer.isBuffer(m) ? a.ws.send(m) : a.send(m); await until(() => a.closed, 'closed'); assert.equal(a.closed, code); }
    const v = await new Client(s).open(); v.send({ type: 'hello', v: 1, ticket: 'x'.repeat(43) }); await until(() => v.closed, 'version'); assert.deepEqual([v.closed, v.last], [CLOSED.version, { type: 'version', need: PROTOCOL }]);
    const rev = b.rev; await sleep(500); assert.ok(b.rev > rev); const many = []; for (let i = 0; i < 52; i++) many.push(await new Client(s).open()); assert.equal(many.filter((m) => m.status === 503).length, 5); await until(() => many.every((m) => m.closed || m.status), 'waited', 8000); assert.equal(b.closed, undefined); await s.stop();
  });

  test('the line is cut for 5 seconds: the same place; for 16: a new start, and Bob saw one goodbye', async () => {
    const s = await serve(), r = await relay(s.port), a = await new Client(s, 'alice', r).join(), b = await new Client(s, 'bob').join(); await a.walk(9, 8.5); const { self, secret } = a, from = b.heard.length, left = () => b.heard.slice(from).filter((m) => m.type === 'left' && m.id === self).length;
    r.cut(); await until(() => a.closed, 'cut'); await sleep(5000); await a.resume(); assert.deepEqual([a.self, a.pose.x, left()], [self, 9, 0]); assert.notEqual(a.secret, secret);
    a.send({ type: 'ready' }); await sleep(200); const rev = b.rev, began = performance.now(); r.cut(); await until(left, 'goodbye', 16_000); const took = performance.now() - began; assert.ok(took > 14_900 && took < 15_400, `${took}`); assert.ok(b.rev > rev + 60);
    await a.resume(); assert.equal(a.closed, CLOSED.gone); await a.join(); assert.equal(a.room, 'lobby'); assert.notEqual(a.self, self); await until(() => b.others().length === 1, 'one Alice'); assert.equal(left(), 1); r.close(); await s.stop();
  });

  test('the line goes silent without closing: noticed after 10 seconds, gone 15 after that; or taken back at once', async () => {
    const s = await serve(), [r, q] = [await relay(s.port), await relay(s.port)], a = await new Client(s, 'alice', r).join(), c = await new Client(s, 'carol', q).join(), b = await new Client(s, 'bob').join(); const from = b.heard.length, ids = [a.self, c.self], began = performance.now(), left = (id) => b.heard.slice(from).filter((m) => m.type === 'left' && m.id === id).length;
    r.silence(); q.silence(); await sleep(1500); const old = c.ws; c.via = undefined; await c.resume(); assert.equal(c.self, ids[1]); old.terminate();
    const { n } = await until(() => s.log.find((e) => e.type === 'silent'), 'noticed', 16_000), noticed = performance.now() - began; assert.equal(n, 1); assert.ok(noticed > 4900 && noticed < 10_500, `${noticed}`);
    await until(() => left(ids[0]), 'gone', 16_000); const gone = performance.now() - began - noticed; assert.ok(gone > 14_700 && gone < 15_400, `${gone}`); assert.equal(left(ids[1]), 0); assert.equal(c.closed, undefined); assert.equal(s.log.filter((e) => e.type === 'silent').length, 1); r.close(); q.close(); await s.stop();
  });

  test('forty come and go at once, and an old secret meets a new login: Bob is served, and the login keeps its place', async () => {
    const s = await serve(), b = await new Client(s, 'bob').join(), a = await new Client(s, 'alice').join(), old = await new Client(s, 'alice').open(); a.send({ type: 'ready' }); await sleep(150); const was = a.self; a.ws.terminate(); const cut = performance.now();
    const ends = []; for (let i = 0; i < 40; i++) { const t = JSON.parse((await ticket(s.port)).body).ticket, c = await new Client(s).open(); assert.equal(c.status, undefined, `${i}`); c.send({ type: 'hello', v: PROTOCOL, ticket: t }); await until(() => c.pose || c.closed, 'answered'); ends.push(c.closed); c.ws.terminate(); }
    assert.equal(ends.filter((c) => c === undefined).length, 14); assert.equal(ends.filter((c) => c === CLOSED.full).length, 26); await b.walk(b.pose.x - 1, b.pose.y); assert.ok(b.others().length <= 15); old.ws.terminate();
    // Alice's time is up. In the same moment she logs in afresh and her old tab tries its secret.
    const late = await new Client(s, 'alice'), fresh = new Client(s, 'alice'), t = JSON.parse((await ticket(s.port, 'alice')).body).ticket; await sleep(Math.max(0, cut + 15_020 - performance.now())); await Promise.all([fresh.open(), late.open()]);
    fresh.send({ type: 'hello', v: PROTOCOL, ticket: t }); late.send({ type: 'hello', v: PROTOCOL, resume: a.secret }); await until(() => fresh.pose && late.closed, 'settled'); assert.equal(late.closed, CLOSED.gone); assert.equal(late.secret, undefined); assert.notEqual(fresh.self, was); assert.equal((await fresh.ask({ type: 'bell' })).seq, fresh.seq);
    await until(() => b.others().length === 1, 'room again', 17_000); assert.equal(b.others()[0].id, fresh.self); assert.equal(fresh.closed, undefined); assert.equal((await new Client(s).join()).closed, undefined); await s.stop();
  });

  test('a stop saves everything, a kill loses no act; the world goes on, and Doris and Bea remember', async () => {
    const data = join(folder(), 'world.sqlite'), { openFile, SqliteStore } = load('world/server/sqlite.js'), { World } = load('world/core/world.js');
    // Before the server: a world where Alice has talked with Doris.
    { const db = openFile(data); let n = 0; const w = World.open(new SqliteStore(db), { ids: () => 'local-' + ++n }); let t = 0; const go = () => w.pass(t += 100, Date.now()), p = { seq: 0 }, say = (m) => { w.send({ type: 'message', conn: 'x', message: { seq: ++p.seq, visit: 1, ...m } }); return go().private.map((q) => q.message); }; go(); w.send({ type: 'join', conn: 'x', key: 'mock-alice', permanent: true, look: {} }); go();
      for (let i = 1; i <= 20; i++) { say({ type: 'move', x: 10 - i * 0.25, y: 9.1, facing: 'W', moving: i < 20 }); } const { conv } = say({ type: 'talk.request', npc: 'doris' }).find((m) => m.type === 'talk.grant'); say({ type: 'talk.say', conv, turn: 1, text: 'thanks', act: 'seed' }); go(); assert.equal(w.recall('mock-alice', true).bond.affection, 1); assert.equal(w.close(), true); db.close(); }
    const alice = () => rows(data, "SELECT data FROM people WHERE key = 'p:mock-alice'")[0].data, world = () => { const [w] = rows(data, 'SELECT id, revision, data FROM world'); return { ...w, ...JSON.parse(w.data) }; }, seeded = alice(); const start = world();
    let s = await serve({ data }), a = await new Client(s, 'alice').join(); await sleep(1500); const last = a.tick; let end = await s.stop(); assert.equal(end.code, 0); await until(() => a.closed, 'told'); assert.equal(a.closed, CLOSED.stopping); const saved = world(); assert.ok(saved.tick >= last && saved.revision > start.revision); assert.equal(alice(), seeded);
    s = await serve({ data }); a.server = s; await a.resume(); assert.equal(a.closed, CLOSED.gone, 'a secret from before the restart'); a = await new Client(s, 'alice').join(); assert.equal(a.room, 'lobby'); assert.ok(a.tick >= saved.tick && a.tick < saved.tick + 90, `${a.tick - saved.tick}`);
    const day = a.heard.find((m) => m.type === 'welcome').clock; assert.ok(Math.abs(day.utc - Date.now()) < 5000);
    // An act, then no time to say goodbye.
    const r = await a.chat('kill'); end = await s.stop('SIGKILL'); assert.equal(end.signal, 'SIGKILL'); const after = JSON.parse(alice()); assert.deepEqual(after.doris, JSON.parse(seeded).doris); assert.equal(after.visits[r.npc], 1);
    s = await serve({ data }); a = await new Client(s, 'alice').join(); await sleep(500); assert.equal(world().id, start.id); await s.stop(); const now = JSON.parse(alice()); assert.equal(now.visits[r.npc], 1); assert.equal(rows(data, "SELECT count(*) AS n FROM receipts WHERE person = 'p:mock-alice'")[0].n, 2); const events = rows(data, 'SELECT sequence FROM events ORDER BY sequence').map((e) => e.sequence); assert.deepEqual(events, events.map((_, i) => i + 1)); assert.equal(rows(data, "SELECT count(*) AS n FROM people WHERE key NOT LIKE 'p:%'")[0].n, 0);
  });

  test('the command to erase somebody: with the server running and stopped, an older file put back, and private lines all the while', async () => {
    const dir = folder(), data = join(dir, 'world.sqlite'), file = join(dir, 'lines.json'), { LINES } = load('world/character/words.js'); writeFileSync(file, JSON.stringify({ version: 1, lines: Object.fromEntries(LINES.map((id) => [id, `LINEMARK ${id}`])) }));
    const forget = async (...more) => { const c = spawn(process.execPath, [run, '--data', data, ...more], { env: { ...process.env, WORLD_BUILD: out } }); let said = ''; for (const o of [c.stdout, c.stderr]) o.on('data', (d) => { said += d; }); const [code] = await once(c, 'exit'); return { code, said }; }, notes = (who) => JSON.parse(rows(data, `SELECT data FROM people WHERE key = 'p:mock-${who}'`)[0]?.data ?? '{}').notes?.map((n) => [n.about, n.times]) ?? [];
    const evening = async (s, as, ...words) => { const c = await new Client(s, as).join(); await c.walk(5, 9.1); const last = (type) => c.heard.findLast((m) => m.type === type); await until(() => { if (!last('talk.grant')) c.post({ type: 'talk.request', npc: 'doris' }); return last('talk.grant'); }, 'her time', 30_000).catch(() => assert.fail('never her time')); const { conv } = last('talk.grant'); let turn = 0; const got = []; for (const text of words) { c.send({ type: 'talk.say', seq: ++c.seq, conv, turn: ++turn, text, act: `${as}-${performance.now()}`.replace('.', '-') }); got.push((await until(() => c.heard.find((m) => m.type === 'talk.reply' && m.conv === conv && m.turn === turn), text, 20_000)).line); } c.send({ type: 'talk.end', seq: ++c.seq, conv }); await sleep(200); return { c, got }; };
    let s = await serve({ data, args: ['--lines', file] }); assert.equal(s.log.find((e) => e.type === 'private-lines').state, 'read'); const first = await evening(s, 'alice', 'Idiot', 'I’m having supper on my own', 'Hello'); assert.equal(first.got[2], 'Yes? What do you need?'); first.c.ws.terminate(); const { c: bob } = await evening(s, 'bob', 'Thanks'); assert.deepEqual([notes('alice'), notes('bob')], [[['rude', 1], ['supper-alone', 1]], [['kind', 1]]]); const backup = readFileSync(data);
    // Running, and nobody told it.
    for (const wrong of [['--erase', 'alice'], ['--mock', '--erase', 'carol'], ['--mock', '--erase', 'x']]) { const r = await forget(...wrong); assert.equal(r.code, 1); assert.ok(!/LINEMARK|at .*\.js/.test(r.said), r.said); } assert.equal(notes('alice').length, 2);
    const done = await forget('--mock', '--erase', 'alice'); assert.deepEqual([done.code, /^Erased/.test(done.said), /alice|LINEMARK/.test(done.said)], [0, true, false], done.said); assert.deepEqual(notes('alice'), []); assert.deepEqual(notes('bob'), [['kind', 1]]); assert.ok(!readFileSync(data, 'latin1').includes('mock-alice'));
    // Bob was in all the while, and his next word is answered as ever.
    await sleep(300); assert.equal(bob.closed, undefined); assert.ok(!bob.heard.some((m) => m.type === 'stale' || m.type === 'gone')); assert.ok(!s.log.some((e) => ['tick-failed', 'reloaded', 'down'].includes(e.type))); await s.stop();
    writeFileSync(data, backup); s = await serve({ data, args: ['--lines', file] }); assert.deepEqual(notes('alice'), []); const again = await evening(s, 'alice', 'Hello', 'I’m having supper on my own'); assert.deepEqual(again.got, ['Morning or evening? I’ve been meaning to ask someone with a window.', 'Would you like company?']); assert.equal((await s.stop()).code, 0); assert.deepEqual(notes('alice'), [['supper-alone', 1]]);
    // Stopped.
    assert.equal((await forget('--mock', '--erase', 'alice')).code, 0); assert.deepEqual(notes('alice'), []); s = await serve({ data, args: ['--lines', file] }); assert.equal((await s.stop()).code, 0); assert.deepEqual(notes('bob'), [['kind', 1]]); assert.ok(!/LINEMARK|mock-|lines\.json/.test(JSON.stringify(s.log)));
    rmSync(join(dir, 'erased.sqlite')); const none = await serve({ data }); assert.equal(none.port, undefined, 'not without its list'); assert.equal((await none.ended).code, 1);
  });
  test('it won\'t start unasked, on another\'s file, in the served folder, or twice', async () => {
    const dir = folder(), ran = (args) => new Promise((ok) => { const c = spawn(process.execPath, [run, ...args], { env: { ...process.env, WORLD_BUILD: out } }); let err = ''; c.stderr.on('data', (d) => { err += d; }); c.on('exit', (code) => ok({ code, err })); });
    const no = await ran(['--port', '0', '--data', join(dir, 'a')]); assert.equal(no.code, 1); assert.match(no.err, /--mock/); assert.equal(existsSync(join(dir, 'a')), false);
    const { openFile, SqliteStore } = load('world/server/sqlite.js'), { World } = load('world/core/world.js'), other = join(dir, 'other'), db = openFile(other); let n = 0; World.open(new SqliteStore(db), { ids: () => 'real' + ++n }).close(); db.close(); const was = readFileSync(other); assert.match((await ran(['--mock', '--port', '0', '--data', other])).err, /didn't make/); assert.deepEqual(readFileSync(other), was);
    assert.match((await ran(['--mock', '--port', '0', '--data', join(dir, 'in'), '--site', dir])).err, /inside the folder/); const s = await serve({ data: join(dir, 'one') }); const second = await ran(['--mock', '--port', String(s.port), '--data', join(dir, 'two')]); assert.equal(second.code, 1); assert.match(second.err, /EADDRINUSE/); assert.equal(existsSync(join(dir, 'two')), false); await s.stop();
  });
});
