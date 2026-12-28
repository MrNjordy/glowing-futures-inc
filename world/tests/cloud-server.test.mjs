// The server on Cloudflare, part one: who may ask, the game as on the Mac, lines that die or can't keep up, and a stop at any moment.
// In Cloudflare's own simulator on this machine (cloud.mjs), over real sockets. Each test has a server and storage of its own.
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { bundle, Cloud, Guest, HOST, relay, SITE, sleep, until } from './cloud.mjs';
import { CLOSED, PROTOCOL } from './lines.mjs';

const all = new Set(), start = async (o) => { const c = new Cloud(o); all.add(c); return c.start(); };
before(() => { bundle(); });
after(async () => { for (const c of all) await c.close(); });
const guests = (c, n, o) => Promise.all(Array.from({ length: n }, () => new Guest(c, o).join()));

describe('the server on Cloudflare', { concurrency: 6 }, () => {
  test('at its own address and for its own page only, and only for what it offers', async () => {
    const c = await start(), page = await c.ask('/'), code = async (path, o) => (await c.ask(path, o)).code;
    assert.equal(page.code, 200); assert.match(page.body, /Glowing Futures/); assert.match((await c.ask('/bunker/')).body, /The bunker/); assert.match((await c.ask('/bunker/assets/a.js')).headers['content-type'], /javascript/); assert.equal((await c.ask('/assets/logo.webp')).headers['content-type'], 'image/webp');
    for (const path of ['/_worker.js', '/_routes.json', '/_headers', '/.DS_Store', '/website.mjs', '/worker.ts', '/world/x', '/nothing']) assert.equal(await code(path), 404, path);
    // Another name for the same server, plain http, another port: nothing, not even the page.
    for (const host of ['glowingfutures.xyz', 'glowing-futures-trial.somebody.workers.dev', HOST + ':8443', '127.0.0.1']) { assert.equal(await code('/', { headers: { host } }), 403, host); assert.equal(await code('/ticket', { method: 'POST', body: {}, headers: { host, origin: 'https://' + host } }), 403, host); }
    assert.equal(await code('/ticket', { method: 'POST', body: {}, headers: { 'x-forwarded-proto': 'http', origin: 'http://' + HOST } }), 403);
    for (const origin of ['https://glowingfutures.xyz', 'https://evil.example', 'null', 'http://' + HOST, SITE + '.evil.example', '']) for (const path of ['/ticket', '/pass', '/challenge', '/sign-in', '/sign-out', '/forget']) assert.equal(await code(path, { method: 'POST', body: {}, headers: { origin } }), 403, `${origin} ${path}`);
    assert.equal(await code('/ticket'), 403); assert.equal(await code('/ticket', { headers: { origin: SITE } }), 405); assert.equal(await code('/world', { headers: { origin: SITE } }), 426);
    for (const body of ['nonsense', '[]', 'null', { as: 'alice' }, { visitor: 'yes' }, { visitor: true, more: 1 }, '{"visitor":true}x']) assert.equal((await c.post('/ticket', body)).code, 400, JSON.stringify(body)); assert.equal((await c.post('/ticket')).code, 401, 'nobody is signed in here');
    assert.equal((await c.post('/ticket', { look: 'x'.repeat(20_000) })).code, 413); assert.equal(await code('/ticket', { method: 'POST', body: 'x'.repeat(20_000), headers: { 'transfer-encoding': 'chunked' } }), 413, 'without saying how long');
    const good = await c.post('/ticket', { visitor: true }); assert.equal(good.code, 200); assert.equal(good.headers['cache-control'], 'no-store'); assert.equal(good.headers['access-control-allow-origin'], undefined);
    const g = await new Guest(c).open({ origin: 'https://evil.example' }); assert.equal(g.status, 403); assert.equal((await new Guest(c).open({ host: 'glowingfutures.xyz' })).status, 403);
    assert.deepEqual([c.errors, c.asked], [[], []], 'nothing went wrong, and nothing went out');
  });

  test('two people: they see each other move, the lift, a colleague and Doris, tick for tick the same', async () => {
    const c = await start(), a = await new Guest(c).join(), b = await new Guest(c).join(); await until(() => a.others().length === 1 && b.others().length === 1, 'both'); assert.deepEqual(a.looks.get(b.self), b.looks.get(b.self));
    await a.walk(8.5, 8.8); await until(() => { const o = b.actors.get(a.self); return o?.x === 8.5 && !o.moving; }, 'B sees where A stopped');
    const seen = [a, b].map((g) => { const by = new Map(), hear = g.hear.bind(g); g.hear = (m) => { hear(m); if (m.type === 'delta') by.set(m.tick, JSON.stringify([...g.actors.values()].filter((x) => x.kind !== 'human').sort((x, y) => (x.id < y.id ? -1 : 1)))); }; return by; });
    await sleep(3000); let same = 0; for (const [t, v] of seen[0]) if (seen[1].has(t)) { assert.equal(seen[1].get(t), v); same++; } assert.ok(same >= 10, `${same}`);
    const ticks = [...seen[0].keys()], per = (ticks.at(-1) - ticks[0]) / (ticks.length - 1); assert.ok(per > 5.5 && per < 7, `a frame every other pass, of three ticks each: ${per}`);
    const gone = a.self; a.act({ type: 'travel', to: 'west' }); await until(() => a.room === 'west', 'west'); await until(() => !b.actors.has(gone), 'gone from B');
    await sleep(2100); await a.does({ type: 'travel', to: 'lobby' }); await until(() => b.others().length === 1, 'back'); assert.deepEqual([a.closed, b.closed, c.errors], [undefined, undefined, []]);
    await b.walk(5, 9.1); b.act({ type: 'talk.request', npc: 'doris' }); const { conv } = await until(() => b.heard.find((m) => m.type === 'talk.grant'), 'Doris', 20_000); b.says({ type: 'talk.say', conv, turn: 1, text: 'news', act: 'b-1' }); const r = await until(() => b.heard.find((m) => m.type === 'talk.reply'), 'her answer', 20_000);
    await sleep(300); assert.ok(!a.said.some((t) => t.includes(JSON.stringify(r.line)) || t.includes(b.secret))); assert.ok(!c.text.includes(b.secret) && !c.text.includes('news') && !/"line"/.test(c.text));
  });

  test('broken and oversized messages close that line only', async () => {
    const c = await start(), b = await new Guest(c).join();
    for (const m of ['nonsense', 'x'.repeat(3000), 'x'.repeat(900_000), Buffer.from([1, 2]), { type: 'erase', key: 'bob' }, { type: 'pong', n: 1e9 }]) { const a = await new Guest(c).join(); Buffer.isBuffer(m) ? a.ws.send(m) : a.send(m); await until(() => a.closed, 'closed'); assert.ok([CLOSED.invalid, 1009].includes(a.closed), `${a.closed}`); }
    const v = await new Guest(c).open(); v.send({ type: 'hello', v: PROTOCOL - 1, ticket: 'x'.repeat(43) }); await until(() => v.closed, 'version'); assert.deepEqual([v.closed, v.last], [CLOSED.version, { type: 'version', need: PROTOCOL }]);
    const { rev } = b; await sleep(500); assert.ok(b.rev > rev); assert.equal(b.closed, undefined); assert.deepEqual(c.errors, []);
  });

  test('a line that breaks the rules of the line itself: over at once, and not only once it has been silent for a while', async () => {
    const c = await start(), b = await new Guest(c).join(), n = async () => (await c.keeper({ do: 'status' })).lines;
    // An order nobody knows, and a message that says it is endless: the server hears of a fault, and of no goodbye.
    for (const bytes of [[0x8b, 0x80, 1, 2, 3, 4], [0x81, 0xff, 0x7f, 0xff, 0xff, 0xff, 0, 0, 0, 0, 1, 2, 3, 4]]) { const a = await new Guest(c).join(); assert.equal(await n(), 2); a.ws._socket.write(Buffer.from(bytes)); const t = performance.now(); await until(async () => (await n()) === 1, 'it is known to have gone', 3000); assert.ok(performance.now() - t < 3000); }
    assert.equal(b.closed, undefined);
  });

  test('a line that dies without a word: noticed within 10 seconds, gone 15 after that; or taken back at once, in the same place', async () => {
    const c = await start(), [r, q] = [await relay(c), await relay(c)], a = await new Guest(c, { via: r }).join(), d = await new Guest(c, { via: q }).join(), b = await new Guest(c).join(); await d.walk(8.5, 8.8);
    const ids = [a.self, d.self], from = b.heard.length, began = performance.now(), left = (id) => b.heard.slice(from).filter((m) => m.type === 'left' && m.id === id).length;
    r.silence(); q.silence(); await sleep(1500); d.via = undefined; const { secret } = d; await d.resume(); assert.deepEqual([d.self, d.pose.x], [ids[1], 8.5]); assert.notEqual(d.secret, secret);
    await until(() => c.log.some((e) => e.type === 'silent'), 'noticed', 16_000); const noticed = performance.now() - began; assert.ok(noticed > 4900 && noticed < 10_800, `${noticed}`);
    await until(() => left(ids[0]), 'gone', 17_000); const gone = performance.now() - began - noticed; assert.ok(gone > 14_500 && gone < 15_700, `${gone}`); assert.deepEqual([left(ids[1]), d.closed, b.closed], [0, undefined, undefined]);
    // And a page that is there, but whose script has stopped.
    const s = await new Guest(c).join(), at = performance.now(); s.ws.answers = false; await until(() => s.closed, 'cut', 16_000); assert.ok(performance.now() - at > 4900); r.close(); q.close();
  });

  test('a line that can\'t keep up: it gets fewer pictures, then none, and is cut before it costs much; nobody else notices', async () => {
    const c = await start(), r = await relay(c), b = await new Guest(c).join(), a = await new Guest(c, { via: r }).join(), more = await guests(c, 6); a.send({ type: 'ready' });
    r.stall(); const { rev } = b, from = performance.now(); await until(() => c.log.some((e) => e.type === 'silent' || e.type === 'too-slow'), 'cut', 16_000);
    const s = (performance.now() - from) / 1000; assert.ok((b.rev - rev) / s > 4, `${(b.rev - rev) / s} frames a second for the others`); assert.ok(more.every((g) => !g.closed)); r.close();
  });

  test('stopped at any moment, without a word: everybody is back by themselves, and nothing that happened is lost', async () => {
    const c = await start(), a = await new Guest(c).join(), b = await new Guest(c).join(); await a.walk(5, 9.1); a.act({ type: 'talk.request', npc: 'doris' }); const { conv } = await until(() => a.heard.find((m) => m.type === 'talk.grant'), 'Doris', 20_000); a.says({ type: 'talk.say', conv, turn: 1, text: 'news', act: 'a-1' }); await until(() => a.heard.find((m) => m.type === 'talk.reply'), 'answer', 20_000);
    const last = a.tick, { secret } = a; await c.stop(); await until(() => a.closed && b.closed, 'both are told by the line itself'); assert.equal(a.closed, 1006);
    const [one] = c.sql('World', 'SELECT id, revision, data FROM world'); assert.match(one.id, /^cloud-/); const { mark } = c.sql('World', 'SELECT mark FROM passes_mark')[0]; assert.deepEqual(c.sql('Records', 'SELECT world, mark FROM known').map((k) => ({ ...k })), [{ world: one.id, mark }]);
    await c.start({ port: c.port }); await a.resume(secret); assert.equal(a.closed, CLOSED.gone, 'a secret from before'); a.heard = []; await a.join(); await b.join(); assert.equal(a.room, 'lobby'); assert.ok(a.tick > last - 1000 && a.tick < last + 90, `goes on where it was saved: ${a.tick - last}`);
    assert.equal(c.log.filter((e) => e.type === 'created').length, 1); assert.equal(c.log.filter((e) => e.type === 'started').length, 2); assert.deepEqual(c.errors, []);
    // Ten times in a row, in the middle of everything.
    for (let i = 0; i < 5; i++) { const g = guests(c, 3).catch(() => {}); await sleep(i * 37); await c.restart(); void g; } const again = await new Guest(c).join(); assert.ok(again.pose); await c.stop(); assert.equal(c.sql('World', 'SELECT id FROM world')[0].id, one.id); assert.deepEqual(c.sql('World', 'PRAGMA quick_check').length, 1);
  });

  test('nobody there: the world stands still, costs nothing, and goes on where it was for whoever comes next', async () => {
    const c = await start(), a = await new Guest(c).join(); await sleep(1000); const { tick } = a; a.leave(); const at = performance.now();
    await until(() => c.log.some((e) => e.type === 'asleep'), 'asleep', 60_000); const s = (performance.now() - at) / 1000; assert.ok(s > 30 && s < 45, `${s}`); const n = c.log.length; await sleep(4000); assert.equal(c.log.length, n);
    const b = await new Guest(c).join(); assert.ok(b.tick - tick > 900 && b.tick - tick < 30 * (s + 2), `${b.tick - tick}`); const from = b.tick; await sleep(2000); assert.ok(b.tick - from >= 50 && b.tick - from <= 72, `thirty a second: ${b.tick - from}`); assert.equal(b.closed, undefined);
  });
});
