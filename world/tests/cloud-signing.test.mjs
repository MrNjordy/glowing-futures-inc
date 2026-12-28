// The server on Cloudflare, part three: signing in, the cookie, the addresses it answers at, and what it never says.
// In the simulator (cloud.mjs), with made-up wallets and a pretend chain (signer.mjs).
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { after, before, describe, test } from 'node:test';
import { bundle, Cloud, Guest, HOST, SITE, sleep, until } from './cloud.mjs';
import { digest, employee, outside, smart, wallet } from './signer.mjs';

const PUBLIC = 'https://rpc.mainnet.chain.robinhood.com/';
let chain; const all = new Set(), start = async (o) => { const c = new Cloud({ chain, ...o }); all.add(c); return c.start(); };
before(async () => { bundle(); chain = await outside(); });
after(async () => { for (const c of all) await c.close(); chain.close(); });
const LOOK = { ...Object.fromEntries('face skin hair colour eyes eyeColour brow nose age facial glasses hat build height outfit fabric trim boots walk idle mood'.split(' ').map((k) => [k, 0])), hat: 1, hair: 3 };

describe('signing in on Cloudflare', { concurrency: 6 }, () => {
  test('one signature: a cookie no script, no other site and no other part of the address can touch; the same employee on another device, looking as the wallet keeps it', async () => {
    const c = await start(), w = wallet(), a = new Guest(c, { wallet: w, look: { hat: 4 } }); await (await c.mf.getKVNamespace('EMPLOYEES')).put(w.address, JSON.stringify(employee(LOOK)));
    assert.equal((await a.post('/ticket')).code, 401, 'not without'); assert.deepEqual((await a.post('/pass')).json, { in: false });
    const q = (await a.post('/challenge', { wallet: w.address, for: 'in' })).json; assert.match(q.text, /^trial\.glowingfutures\.xyz wants you to sign in with your Ethereum account:\n0x[0-9a-fA-F]{40}\n\nSign in to the shared bunker\. This is gasless and sends no transaction\.\n\nURI: https:\/\/trial\.glowingfutures\.xyz\nVersion: 1\nChain ID: 4663\n/);
    const r = await a.post('/sign-in', { token: q.token, signature: w.sign(q.text) }); assert.deepEqual([r.code, r.json], [200, { wallet: w.address }]); assert.equal(r.headers['set-cookie'].length, 1); assert.match(r.headers['set-cookie'][0], /^__Host-gfi-pass=[\w.-]{40,}; Path=\/; Secure; HttpOnly; SameSite=Strict; Max-Age=604800$/); assert.equal(r.headers['cache-control'], 'no-store');
    assert.deepEqual((await a.post('/pass')).json, { in: true, wallet: w.address }); await a.join(); assert.equal(a.heard.find((m) => m.type === 'welcome').permanent, true); await until(() => a.actors.get(a.self), 'seen'); const seen = a.actors.get(a.self).look; assert.deepEqual([seen.hat, seen.hair], [1, 3], 'not what the browser said');
    const b = new Guest(c, { wallet: w }); await b.signed(); await b.join(); assert.ok(b.challenge, 'the same employee is here already');
    // The cookie by any other name is nothing. (Another part of the address could set one without `__Host-`.)
    const pass = a.cookies['__Host-gfi-pass']; for (const k of ['gfi-pass', 'x__Host-gfi-pass', '__host-gfi-pass', '__Secure-gfi-pass']) assert.equal((await new Guest(c, { cookies: { [k]: pass } }).post('/ticket')).code, 401, k); assert.equal((await new Guest(c, { cookies: { '__Host-gfi-pass': pass } }).post('/ticket')).code, 200);
    const out = await a.post('/sign-out', { wallet: w.address }); assert.equal(out.code, 200); assert.equal((await a.post('/ticket')).code, 401); await until(() => a.closed, 'and his tab goes'); assert.equal((await b.post('/ticket')).code, 200, 'the other device stays');
    const gone = await a.post('/pass', { clear: true }); assert.match(gone.headers['set-cookie'][0], /^__Host-gfi-pass=; Path=\/; Secure; HttpOnly; SameSite=Strict; Max-Age=0$/); assert.deepEqual(c.errors, []);
  });

  test('forged, swapped, replayed, for something else, from another page or another address: refused, and nobody is made', async () => {
    const c = await start(), [w, v] = [wallet(), wallet()], a = new Guest(c, { wallet: w }), b = new Guest(c, { wallet: v }), ask = async (g, what = 'in') => (await g.post('/challenge', { wallet: g.wallet.address, for: what })).json, q = await ask(a), good = w.sign(q.text);
    assert.deepEqual((await a.post('/sign-in', { token: q.token, signature: v.sign(q.text) })).json, { why: 'forged' }); for (const signature of ['0x', '0x' + '00'.repeat(65), good.slice(0, -2) + '1d', good.slice(0, -2), 'nonsense']) assert.equal((await a.post('/sign-in', { token: q.token, signature })).code, 401, signature.slice(0, 20));
    const f = await ask(a, 'forget'); assert.equal((await a.post('/sign-in', { token: f.token, signature: w.sign(f.text) })).code, 410); assert.equal((await a.post('/forget', { token: q.token, signature: good })).code, 410); const o = await ask(b); assert.equal((await a.post('/sign-in', { token: o.token, signature: w.sign(o.text) })).code, 401);
    for (const headers of [{ origin: 'https://glowingfutures.xyz' }, { origin: 'https://evil.example' }, { origin: '' }, { host: 'evil.example' }, { host: 'glowingfutures.xyz', origin: 'https://glowingfutures.xyz' }, { host: 'x.' + HOST, origin: 'https://x.' + HOST }]) for (const p of ['/challenge', '/sign-in', '/forget', '/sign-out', '/pass', '/ticket']) assert.equal((await a.post(p, {}, { headers })).code, 403, p + JSON.stringify(headers));
    await c.stop(); assert.deepEqual(c.sql('World', 'SELECT * FROM accounts'), []); await c.start({ port: c.port }); assert.deepEqual((await a.post('/sign-in', { token: q.token, signature: good })).json, { why: 'late' }, 'asked before a restart: asked again');
    const n = await ask(a), s = w.sign(n.text); assert.equal((await a.post('/sign-in', { token: n.token, signature: s })).code, 200); assert.deepEqual((await b.post('/sign-in', { token: n.token, signature: s })).json, { why: 'late' }, 'seen by somebody and used again');
  });

  test('a smart wallet; the chain away: a clear answer, then it works; and the only place it ever asks is the chain', async () => {
    const own = await outside(), c = await start({ chain: own }), w = { address: '0x' + '5a'.repeat(20), sign: () => '0x' + '12'.repeat(200) }, a = new Guest(c, { wallet: w }), q = (await a.post('/challenge', { wallet: w.address, for: 'in' })).json; assert.equal((await a.post('/sign-in', { token: q.token, signature: w.sign() })).code, 401); own.smart.set(w.address, new Set([digest(q.text)])); assert.equal((await a.post('/sign-in', { token: q.token, signature: w.sign() })).code, 200);
    const b = new Guest(c, { wallet: smart(own) }), o = new Guest(c, { wallet: wallet() }); own.down = true; assert.equal((await o.signed()).code, 200, 'an ordinary wallet needs no chain'); assert.deepEqual([(await b.signed()).code, (await b.signed()).json], [503, { why: 'unsure' }]); assert.equal(b.cookies['__Host-gfi-pass'], undefined); assert.ok((await a.join()).pose, 'signed in already, he needs no chain'); own.down = false; assert.equal((await b.signed()).code, 200); assert.deepEqual([...new Set(c.asked)], ['https://chain.test/', PUBLIC], 'the public one only when the private one is away'); own.close();
  });

  test('the private chain addresses used up, or not there yet: an ordinary wallet asks nobody, a smart one the public address, and a forged signature stays forged', async () => {
    const full = { jsonrpc: '2.0', id: 1, error: { code: -32005, message: 'limit reached' } }, ask = async (q) => (await fetch(chain.url, { method: 'POST', body: await q.text() })).json();
    for (const vars of [{ RPC_URL: 'https://full.test/', RPC_URL_2: 'https://full.test/2' }, { RPC_URL: '' }]) {
      const c = await start({ vars, outside: (q) => (q.url === PUBLIC ? ask(q) : q.url.startsWith('https://full.test/') ? full : undefined) }), a = new Guest(c, { wallet: wallet() }), b = new Guest(c, { wallet: smart(chain) }), v = wallet();
      assert.equal((await a.signed()).code, 200); assert.ok((await a.join()).pose); assert.deepEqual(c.asked, [], 'nobody was asked');
      const q = (await b.post('/challenge', { wallet: b.wallet.address, for: 'in' })).json; assert.deepEqual((await b.post('/sign-in', { token: q.token, signature: v.sign(q.text) })).json, { why: 'forged' }); assert.equal((await b.signed()).code, 200);
      assert.deepEqual([...new Set(c.asked)], [...(vars.RPC_URL ? ['https://full.test/', 'https://full.test/2'] : []), PUBLIC]);
    }
  });

  test('somebody takes his time with his wallet, and nobody else is there: the server stays awake for him', async () => {
    const c = await start(), w = wallet(), a = new Guest(c, { wallet: w }), q = (await a.post('/challenge', { wallet: w.address, for: 'in' })).json; await sleep(45_000); assert.ok(!c.log.some((e) => e.type === 'asleep')); assert.equal((await a.post('/sign-in', { token: q.token, signature: w.sign(q.text) })).code, 200);
  });

  test('nothing of a wallet, a pass, a secret, an address or anybody\'s number is in the log, in what others are sent, or in the storage', async () => {
    const LINES = JSON.stringify({ version: 1, lines: {} }), RPC_URL = 'https://chain.test/', key = randomBytes(32).toString('base64url'), c = await start({ vars: { LINES, RPC_URL, WALLETS_KEY: key } }), from = '203.0.113.77', [a, b] = [new Guest(c, { wallet: wallet(), from }), new Guest(c, { wallet: wallet(), from: '2001:db8:1:2::3' })]; await a.signed(); await b.signed(); await a.join(); await b.join(); const v = await new Guest(c, { from }).join();
    await a.post('/sign-in', { token: 'x', signature: '0x' + '00'.repeat(65) }); await v.act({ type: 'nonsense' }); await until(() => v.closed, 'out'); await a.signed('forget'); await a.signed(); await c.keeper({ do: 'copy' }); await c.keeper({ do: 'status' }); await sleep(300); await c.stop();
    const ids = c.sql('World', 'SELECT id FROM accounts').map((r) => r.id.slice(2)), marks = c.sql('Records', 'SELECT mark FROM marks').map((r) => r.mark), secrets = [a, b].map((g) => g.cookies['__Host-gfi-pass'].split('.')[0]), wallets = [a, b].map((g) => g.wallet.address.slice(2)); assert.equal(ids.length, 2); assert.ok(marks.length >= 2);
    const has = (text, m) => text.toLowerCase().includes(m.toLowerCase()); for (const [name, text, never] of [['the log', c.text, [...ids, ...marks, ...secrets, ...wallets, key, from, '2001:db8', 'chain.test', a.secret, b.secret]], ['another', b.said.join() + v.said.join(), [...ids, ...wallets, ...secrets, from]]]) for (const m of never) assert.ok(!has(text, m), `${name}: ${m.slice(0, 6)}`);
    const { readFileSync } = await import('node:fs'); for (const f of c.files('trial-')) { const text = readFileSync(f, 'latin1'); for (const m of [...wallets, ...secrets, key, from, '2001:db8', a.secret]) assert.ok(!has(text, m), `${f.includes('Records') ? 'records' : 'world'}: ${m.slice(0, 6)}`); }
    assert.ok(c.log.every((e) => typeof e.type === 'string')); assert.ok(c.log.length > 8);
  });

  test('Doris\'s own lines come as a secret, and are refused whole if anything is wrong with them', async () => {
    for (const [LINES, state] of [[undefined, 'none'], ['{"version":1,"lines":{}}', 'read'], ['{"version":1,"lines":{"x":"LINEMARK"}}', 'refused'], ['LINEMARK', 'refused'], ['', 'refused']]) { const c = await start(LINES === undefined ? {} : { vars: { LINES } }), g = await new Guest(c).join(); assert.ok(g.pose); await until(() => c.log.find((e) => e.type === 'started'), 'started'); assert.equal(c.log.find((e) => e.type === 'started').lines, state); assert.ok(!c.text.includes('LINEMARK')); await c.close(); }
  });
});
void SITE;
