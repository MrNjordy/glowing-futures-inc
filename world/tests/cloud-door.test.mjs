// The server on Cloudflare, part four: the door of the private trial, one computer that tries to keep everybody out, and a full bunker.
// In the simulator (cloud.mjs), with made-up wallets and a pretend chain (signer.mjs).
import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import https from 'node:https';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { gunzipSync } from 'node:zlib';
import { bundle, Cloud, CODE, DOOR, Guest, HOST, root, SITE, sleep, until } from './cloud.mjs';
import { CLOSED, PROTOCOL } from './lines.mjs';
import { outside, wallet } from './signer.mjs';

let chain; const all = new Set(), start = async (o) => { const c = new Cloud({ chain, ...o }); all.add(c); return c.start(); };
before(async () => { bundle(); chain = await outside(); });
after(async () => { for (const c of all) await c.close(); chain.close(); });
const TEXT = 'Invited employees only. This door opens with a personal link from Management. The bunker at glowingfutures.xyz is open to everyone. ☢️', plain = (html) => html.replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>|<title>.*?<\/title>/g, '').replace(/<[^>]+>/g, '').trim();
const leave = (gs) => { for (const g of gs) g?.leave?.(); };

describe('the door and the limits', { concurrency: 5 }, () => {
  test('nobody without an invitation gets any further, or wakes the world; with one, for 30 days; taken back, it opens nothing', async () => {
    const c = await start(), none = { cookie: '' };
    for (const path of ['/', '/index.html', '/bunker/', '/bunker/index.html', '/bunker', '/employee?wallet=0x0', '/prices', '/fund', '/nothing', '/_worker.js']) { const r = await c.ask(path, { headers: none }); assert.equal(r.code, 403, path); assert.equal(plain(r.body), TEXT); assert.equal(r.headers['x-robots-tag'], 'noindex, nofollow'); assert.match(r.headers['content-security-policy'], /^default-src 'none'.*frame-ancestors 'none'$/); assert.doesNotMatch(r.body, /<script/); }
    for (const path of ['/ticket', '/pass', '/challenge', '/sign-in', '/sign-out', '/forget']) { const r = await c.post(path, {}, { headers: none }); assert.deepEqual([r.code, r.json], [401, { why: 'door' }], path); } assert.equal((await c.post('/rpc', {}, { headers: none })).code, 403);
    for (const cookie of [`${DOOR}=`, `${DOOR}=x`, `${DOOR}=${'x'.repeat(43)}`, `gfi-door=${CODE}`, `${DOOR}=${CODE.toLowerCase()}`]) assert.equal((await c.ask('/', { headers: { cookie } })).code, 403, cookie);
    const g = new Guest(c, { cookies: { [DOOR]: '' } }); delete g.cookies[DOOR]; assert.equal((await g.open()).status, 401);
    // The link: the code is never sent along with the page, only handed in by it.
    const page = await g.get('/invite'), nonce = /<script nonce="([^"]+)">/.exec(page.body)[1]; assert.equal(page.code, 200); assert.equal(plain(page.body), TEXT); assert.ok(page.headers['content-security-policy'].includes(`script-src 'nonce-${nonce}'`)); assert.notEqual(/<script nonce="([^"]+)">/.exec((await g.get('/invite')).body)[1], nonce);
    for (const body of [{}, { code: '' }, { code: 'x' }, { code: randomBytes(32).toString('base64url') }, { code: [CODE] }, 'nonsense', { code: CODE + 'x' }]) { const r = await g.post('/door', body); assert.equal(r.code, 401); assert.equal(r.headers['set-cookie'], undefined); }
    assert.equal((await g.post('/door', { code: CODE }, { headers: { origin: 'https://evil.example' } })).code, 403); assert.equal((await g.get('/door', { headers: { origin: SITE } })).code, 405); assert.deepEqual(c.log, [], 'the world has heard of none of this');
    const r = await g.post('/door', { code: CODE }); assert.equal(r.code, 200); assert.match(r.headers['set-cookie'][0], new RegExp(`^${DOOR}=${CODE}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=2592000$`)); const inside = await g.get('/'); assert.equal(inside.code, 200); assert.match(inside.body, /bunker-entrance\.js/); assert.deepEqual([inside.headers['x-robots-tag'], inside.headers['content-security-policy']], ['noindex, nofollow', "frame-ancestors 'self'"]); assert.ok((await g.join()).pose);
    // What lies open costs no request and shows nothing: plain files the live site has as well.
    for (const path of ['/assets/logo.webp', '/favicon.png', '/bunker-entrance.js']) assert.equal((await c.ask(path, { headers: none })).code, 200, path);
    await c.restart((x) => { x.vars = { INVITES: '[]' }; }); assert.equal((await g.get('/')).code, 403); assert.equal((await g.open()).status, 401); for (const INVITES of ['', 'nonsense', '{}', JSON.stringify([CODE])]) { await c.restart((x) => { x.vars = { INVITES }; }); assert.equal((await g.get('/')).code, 403, INVITES); } assert.ok(!c.text.includes(CODE));
  });

  test('nothing may be put into a page on its way (Cloudflare would add its visitor counter), and it is packed all the same', async () => {
    const c = await start(), file = readFileSync(join(root, 'website/index.html')), raw = (path, headers) => new Promise((ok, no) => https.get({ host: '127.0.0.1', port: c.port, path, rejectUnauthorized: false, headers: { host: HOST, ...headers } }, (r) => { const b = []; r.on('data', (d) => b.push(d)).on('end', () => ok({ headers: r.headers, body: Buffer.concat(b) })); }).on('error', no)), cookie = `${DOOR}=${CODE}`;
    for (const [path, headers] of [['/', {}], ['/invite', {}], ['/', { cookie }], ['/bunker/', { cookie }], ['/bulletin', { cookie }], ['/bonds', { cookie }]]) for (const packed of [{}, { 'accept-encoding': 'gzip, deflate, br' }]) assert.match((await raw(path, { ...headers, ...packed })).headers['cache-control'], /(^|, )no-transform$/, path);
    const plainly = await raw('/', { cookie }), packed = await raw('/', { cookie, 'accept-encoding': 'gzip, deflate, br' }); assert.equal(plainly.headers['content-encoding'], undefined); assert.ok(plainly.body.equals(file));
    assert.equal(packed.headers['content-encoding'], 'gzip'); assert.ok(gunzipSync(packed.body).equals(file)); assert.ok(packed.body.length < file.length / 3, `${packed.body.length} of ${file.length}`);
    // One the browser has already: nothing comes again.
    const again = await raw('/', { cookie, 'accept-encoding': 'gzip', 'if-none-match': packed.headers.etag }); assert.equal(again.body.length, 0);
  });

  test('an invitation taken back while they are in: out with the new secrets, by no way back in; whoever is still invited goes on', async () => {
    const code = randomBytes(32).toString('base64url'), h = (x) => createHash('sha256').update(x).digest('base64url'), c = await start({ vars: { INVITES: JSON.stringify([h(CODE), h(code)]) } });
    const kept = new Guest(c, { wallet: wallet() }), over = new Guest(c, { wallet: wallet(), cookies: { [DOOR]: code } }); for (const g of [kept, over]) { assert.equal((await g.signed()).code, 200); assert.ok((await g.join()).pose); }
    await c.restart((x) => { x.vars = { INVITES: JSON.stringify([h(CODE)]) }; }); for (const g of [kept, over]) await until(() => g.closed, 'the old server is gone');
    // Not with the place he had, the sign-in he still has, a new ticket or a new signature. Whoever is still invited comes back, and signs nothing.
    assert.equal((await over.resume()).status, 401); assert.equal((await over.post('/ticket')).code, 401); assert.equal((await over.signed()).code, 401); assert.equal((await over.get('/')).code, 403);
    assert.ok((await kept.join()).pose); assert.equal(kept.ticket.code, 200, 'still signed in'); assert.equal(kept.others().length, 0, 'nothing of the other one stays about'); leave([kept]);
    // The way in he reaches may still be the old one for a moment, and let him by. The world itself doesn't.
    const all = await c.mf.getDurableObjectNamespace('WORLD'), world = all.get(all.idFromName('world-1')), by = (g, path, more = {}) => world.fetch(SITE + path, { ...(path !== '/world' && { method: 'POST', body: '{}' }), headers: { cookie: Object.entries(g.cookies).map(([k, v]) => `${k}=${v}`).join('; '), 'gfi-from': '203.0.113.9', ...more } });
    for (const path of ['/ticket', '/pass', '/challenge', '/sign-in', '/sign-out', '/forget', '/world']) { const r = await by(over, path, path === '/world' ? { upgrade: 'websocket' } : {}); assert.deepEqual([r.status, await r.json(), r.webSocket ?? null], [401, { why: 'door' }, null], path); }
    assert.equal((await by(kept, '/ticket')).status, 200, 'whoever is invited is let by the same way');
  });

  test('one computer, with everything it has: four places, eight lines, and everybody else gets in and signs in as if it weren\'t there', async () => {
    const c = await start(), from = '203.0.113.66', bad = [], evil = async () => { const w = Math.random() < 0.2 ? wallet() : undefined, g = new Guest(c, { from, wallet: w }); if (w) await g.signed(); await g.join().catch(() => {}); bad.push(g); return g; };
    // Visitors, made-up wallets, lines that say nothing, and false signatures, all at once and as fast as it goes.
    let on = true, asked = 0; const v = wallet(), liar = new Guest(c, { from, wallet: v }), q = (await liar.post('/challenge', { wallet: v.address, for: 'in' })).json, forged = '0x' + '11'.repeat(64) + '1b', codes = new Map(), noted = (r) => { asked++; codes.set(r.code, (codes.get(r.code) ?? 0) + 1); };
    const busy = [...Array.from({ length: 6 }, async () => { while (on) { noted(await liar.post('/sign-in', { token: q.token, signature: forged })); } }), ...Array.from({ length: 4 }, async () => { while (on) noted(await c.post('/ticket', { visitor: true }, { from })); }), ...Array.from({ length: 3 }, async () => { while (on) await evil(); }), ...Array.from({ length: 3 }, async () => { while (on) { const g = await new Guest(c, { from }).open(); bad.push(g); } })];
    await sleep(1500); const good = []; for (let i = 0; i < 6; i++) { const g = new Guest(c, { from: `198.51.100.${i}`, ...(i % 2 && { wallet: wallet() }) }), t = performance.now(); if (g.wallet) assert.equal((await g.signed()).code, 200, `${i} signs in`); await g.join(); assert.ok(g.pose, `${i} is in: ${g.status} ${g.closed}`); assert.ok(performance.now() - t < 3000, `${performance.now() - t}`); good.push(g); }
    const s = await c.keeper({ do: 'status' }); assert.ok(s.people <= 4 + good.length, `${s.people}`); assert.ok(s.lines <= 8 + good.length, `${s.lines}`); const { rev } = good[0]; await sleep(1000); assert.ok(good[0].rev - rev >= 4, 'and it runs for them'); assert.ok(good.every((g) => !g.closed)); on = false; await Promise.all(busy);
    assert.ok(asked > 200, `${asked}`); assert.ok(codes.get(429) > asked * 0.6, JSON.stringify([...codes])); assert.ok(c.asked.length < 60, `${c.asked.length} questions to the chain`); assert.ok(c.log.filter((e) => e.type === 'too-much').length <= 2); assert.ok(!c.text.includes(from)); assert.deepEqual(c.errors, []); leave(bad);
  });

  test('the brake on signing in: ten times in a row from one address, then one at a time; tickets go on, and so does everybody else', async () => {
    const c = await start(), from = '203.0.113.30', w = wallet(), asks = (f = from) => c.post('/challenge', { wallet: w.address, for: 'in' }, { from: f }), codes = []; for (let i = 0; i < 30; i++) codes.push((await asks()).code); const ok = codes.filter((x) => x === 200).length; assert.ok(ok >= 20 && ok <= 22, `${codes}`); assert.equal(codes.at(-1), 429);
    for (const [path, m] of [['/sign-in', { token: 'x', signature: '0x' }], ['/forget', { token: 'x', signature: '0x' }]]) assert.equal((await c.post(path, m, { from })).code, 429, path); assert.equal((await c.post('/ticket', { visitor: true }, { from })).code, 200); assert.equal((await asks('203.0.113.31')).code, 200);
  });

  test('a rented block of the newer addresses, another each time: twice as much, and no more', async () => {
    const c = await start(), bad = []; let n = 0; const from = () => `2001:db8:77:${(++n).toString(16)}::${n}`; for (let i = 0; i < 60; i++) bad.push(await new Guest(c, { from: from() }).join()); assert.equal(bad.filter((g) => g.pose && !g.closed).length, 8); assert.equal(bad.filter((g) => g.ws?.readyState === 1).length, 8);
    for (let i = 0; i < 20; i++) bad.push(await new Guest(c, { from: from() }).open()); assert.ok(bad.filter((g) => g.ws?.readyState === 1).length <= 16); assert.ok((await new Guest(c, { from: '2001:db8:78::1' }).join()).pose); leave(bad);
    // What the browser says about where it is from counts for nothing.
    const g = new Guest(c, { from: '203.0.113.9' }), seen = []; for (let i = 0; i < 12; i++) seen.push(await new Guest(c, { from: '203.0.113.9' }).open({ 'gfi-from': `10.0.0.${i}`, 'x-forwarded-for': `10.0.0.${i}`, 'x-real-ip': `10.0.0.${i}` })); assert.equal(seen.filter((x) => x.status === 429).length, 4); void g; leave(seen);
  });

  test('a family behind one address: four of them, a second tab each, and lines that went a moment ago; the fifth has the bunker to themselves', async () => {
    const c = await start(), from = '203.0.113.20', four = []; for (let i = 0; i < 4; i++) { const g = new Guest(c, { from, ...(i % 2 && { wallet: wallet() }) }); if (g.wallet) assert.equal((await g.signed()).code, 200); four.push(await g.join()); } assert.ok(four.every((g) => g.pose));
    const second = new Guest(c, { from, wallet: four[1].wallet, cookies: four[1].cookies }); await second.join(); assert.ok(second.challenge, 'the same employee in another tab'); const fifth = await new Guest(c, { from }).join(); assert.equal(fifth.closed, CLOSED.full); assert.equal(fifth.pose, undefined);
    for (const g of four) { const { self } = g; g.ws.terminate(); await g.resume(); assert.equal(g.self, self); } four[0].send({ type: 'leave' }); await sleep(400); const again = await new Guest(c, { from }).join(); assert.ok(again.pose, 'one goes, one comes'); leave([...four, second, again]);
  });

  test('sixteen are in, from everywhere: the next one waits with a number and gets the first place that is free; the last lines are for whoever is signed in', async () => {
    const c = await start(), at = (i) => `198.51.100.${i}`, sixteen = await Promise.all(Array.from({ length: 16 }, async (_, i) => { const g = new Guest(c, { from: at(i >> 1), ...(i % 4 === 0 && { wallet: wallet() }) }); if (g.wallet) await g.signed(); return g.join(); })); assert.ok(sixteen.every((g) => g.pose)); await until(() => sixteen.every((g) => g.others().length === 15 || g.room !== 'lobby'), 'all see all', 10_000);
    // All of them walk about for a while: ten passes a second all the same, and a picture every other one.
    const from = sixteen.map((g) => [g.rev, g.tick]), t = performance.now(); await Promise.all(sixteen.map((g, i) => g.walk(3 + (i % 8), 9 + (i % 2) * 0.4).catch(() => {}))); await sleep(Math.max(0, 6000 - (performance.now() - t))); const s = (performance.now() - t) / 1000; for (const [i, g] of sixteen.entries()) { assert.equal(g.closed, undefined); const frames = (g.rev - from[i][0]) / s, ticks = (g.tick - from[i][1]) / s; assert.ok(frames > 4.2 && frames < 5.5, `${frames} pictures a second`); assert.ok(ticks > 28 && ticks < 32, `${ticks} ticks a second`); }
    const said = (await new Guest(c, { from: at(20) }).join()); assert.equal(said.closed, CLOSED.full, 'not asking to wait'); const w = new Guest(c, { from: at(21) }), k = (await w.post('/ticket', { visitor: true })).json; await w.open(); w.send({ type: 'hello', v: PROTOCOL, ticket: k.ticket, queue: 'full' }); await until(() => w.place === 1, 'number one'); sixteen[3].send({ type: 'leave' }); await until(() => w.heard.some((m) => m.type === 'offer'), 'offered'); w.send({ type: 'take' }); await until(() => w.heard.some((m) => m.type === 'held'), 'held'); const taken = new Guest(c, { from: at(21) }); await taken.open(); taken.send({ type: 'hello', v: PROTOCOL, wait: w.wait, take: true }); await until(() => taken.pose, 'in');
    // Lines alone, from many places: nobody who is signed in is kept out by them.
    const idle = []; for (let i = 0; i < 40; i++) idle.push(await new Guest(c, { from: at(100 + i) }).open()); assert.ok(idle.some((g) => g.status === 429)); const b = new Guest(c, { from: at(90), wallet: sixteen[0].wallet, cookies: { ...sixteen[0].cookies } }); await b.join(); assert.ok(b.challenge, `${b.status}`); assert.equal((await new Guest(c, { from: at(91) }).open()).status, 429); leave([...sixteen, ...idle, w, taken, b]);
  });
});
