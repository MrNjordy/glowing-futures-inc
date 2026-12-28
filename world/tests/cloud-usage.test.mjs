// The server on Cloudflare, part five: a day's worth, who hears of it, what the log says, and the website that goes on by itself.
// In the simulator (cloud.mjs), with made-up wallets and a pretend chain (signer.mjs). Nothing goes out: the alerts come here.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { bundle, Cloud, Guest, root, SITE, sleep, until } from './cloud.mjs';
import { CLOSED } from './lines.mjs';
import { outside, wallet } from './signer.mjs';

let chain; const all = new Set(), start = async (o) => { const c = new Cloud({ chain, ...o }); all.add(c); return c.start(); }, HOOK = 'https://discord.test/hook-SECRETMARK';
before(async () => { bundle(); chain = await outside(); });
after(async () => { for (const c of all) await c.close(); chain.close(); });
const MUCH = { worker: 1e6, requests: 1e6, written: 1e6, read: 1e6, account: 1e6 };
/** What was said, and to whom. `down`: nobody takes it. `account`: what Cloudflare says of the whole account. */
function ears(o = {}) { const e = { said: [], queries: [], ...o }; e.hear = async (q) => { if (q.url === HOOK) { if (e.down) return undefined; e.said.push(await q.json()); return {}; } if (q.url === 'https://api.cloudflare.com/client/v4/graphql') { e.queries.push({ auth: q.headers.get('authorization'), ...await q.json() }); return e.account; } return undefined; }; return e; }

describe('a day on Cloudflare', { concurrency: 5 }, () => {
  test('at half and at four fifths somebody hears of it, once; at the end the bunker closes in good order, and "Forget me" still works', async () => {
    const e = ears(), c = await start({ outside: e.hear, vars: { ALERTS: HOOK, DAILY: { ...MUCH, requests: 1000 } } }), a = new Guest(c, { wallet: wallet() }); await a.signed(); await a.join(); await a.walk(8.5, 8.8); const spend = async (requests) => { await (await c.records()).spend({ requests }); await sleep(250); };
    await spend(300); assert.deepEqual(e.said, []); await spend(230); await until(() => e.said.length === 1, 'half'); assert.match(e.said[0].content, /^50% of today's requests and messages in the bunker: \d+ of 1,000\. It starts again at 1[23]:00 [A-Z0-9+]+\. ☢️$/); assert.deepEqual(e.said[0].allowed_mentions, { parse: [] }); assert.equal(a.closed, undefined);
    await spend(280); await until(() => e.said.length === 2, 'four fifths'); assert.match(e.said[1].content, /^80% of /); await spend(220); await until(() => e.said.length === 3, 'closed'); assert.match(e.said[2].content, /^100% of .* The shared bunker is closed until 1[23]:00 [A-Z0-9+]+\. Everybody has their own\. ☢️$/);
    // The world hears it the next time it says what it has used, within a minute; no newcomer gets in once the way in has heard it, by the hundredth who asks.
    for (let i = 0; i < 100; i += 10) await Promise.all(Array.from({ length: 10 }, () => a.get('/bunker/'))); await sleep(250);
    const v = new Guest(c); assert.deepEqual([(await v.post('/ticket', { visitor: true })).code, (await v.open()).status], [503, 503]); await until(() => a.closed, 'and whoever was in', 70_000); assert.equal(a.closed, CLOSED.stopping); await until(() => c.log.some((x) => x.type === 'enough-for-today'), 'it says so'); const s = await c.keeper({ do: 'status' }); assert.deepEqual([s.open, s.why], [false, 'enough for today']);
    assert.equal((await a.get('/bunker/')).code, 200, 'the page is there all the same'); assert.equal((await a.signed('forget')).code, 200); await c.stop(); assert.deepEqual(c.sql('World', 'SELECT * FROM accounts'), []); assert.equal(e.said.length, 3);
    // Another day.
    c.sql('Records', "UPDATE spent SET day = '2020-01-01'"); c.sql('Records', "UPDATE told SET day = '2020-01-01'"); await c.start({ port: c.port }); assert.ok((await new Guest(c).join()).pose); await sleep(200); await c.stop(); assert.deepEqual(c.sql('Records', "SELECT * FROM spent WHERE day < '2021'"), [], 'nothing older than a week');
  });

  test('somebody without an invitation asks and asks: it is said, and nothing closes for anybody', async () => {
    const e = ears(), c = await start({ outside: e.hear, vars: { ALERTS: HOOK, DAILY: { ...MUCH, worker: 500, account: 500 } } }), a = await new Guest(c).join(); assert.ok(a.pose);
    for (let i = 0; i < 700; i += 20) for (const r of await Promise.all(Array.from({ length: 20 }, (_, k) => c.ask(['/', '/x', '/bunker/', '/prices'][k % 4], { headers: { cookie: '' }, from: '203.0.113.5' })))) assert.equal(r.code, 403);
    await until(() => e.said.length === 3, 'said'); assert.match(e.said[2].content, /^100% of today's requests to the trial address: \d+ of 500\. Nothing closes\. If it goes on for days it costs a little more\. ☢️$/); assert.ok((await new Guest(c).join()).pose, 'a newcomer gets in');
    await (await c.records()).spend({ account: 600 }); await until(() => e.said.length === 4, 'the whole account as well'); assert.match(e.said[3].content, /^100% of .* together: .* Nothing closes/);
    await sleep(63_000); const s = await c.keeper({ do: 'status' }); assert.equal(s.open, true); assert.ok(s.apart.today.requests > 1, 'the world has said what it used'); assert.equal(a.closed, undefined, 'and whoever was in still is'); assert.ok(!c.log.some((x) => x.type === 'enough-for-today')); a.leave();
  });

  test('each thing that goes on inside closes it by itself; knocks never do, from however many places they are said', async () => {
    for (const kind of ['requests', 'written', 'read']) { const r = await (await start({ vars: { DAILY: { ...MUCH, [kind]: 500 } } })).records(); assert.equal(await r.spend({ [kind]: 400 }), false, kind); assert.equal(await r.spend({ [kind]: 100 }), true, kind); }
    const c = await start({ vars: { DAILY: { ...MUCH, requests: 400, written: 400, read: 5000 } } }), r = await c.records(), today = async () => { const { worker, requests, written } = (await r.state()).today; return [worker, requests, written]; };
    for (let i = 0; i < 500; i++) assert.equal(await r.spend({ worker: 1 }), false, `${i}`); assert.deepEqual(await today(), [500, 0, 0], 'each place says it, and that is not the bunker\'s'); assert.ok((await new Guest(c).join()).pose);
    // What the bunker says counts itself, and so does what was written in between.
    const [, requests, written] = await today(); await r.spend({ requests: 3 }); const then = await today(); assert.equal(then[1], requests + 4); assert.ok(then[2] > written);
  });

  test('what couldn\'t be put on record is said again, and not lost', async () => {
    const c = await start({ vars: { DAILY: MUCH } }), { port } = c; await c.post('/pass'); await sleep(200); await c.stop(); c.sql('Records', 'DELETE FROM spent');
    c.sql('Records', "CREATE TRIGGER fault BEFORE INSERT ON spent WHEN NOT EXISTS (SELECT 1 FROM told WHERE what = 'again') BEGIN SELECT RAISE(ABORT, 'a fault'); END"); await c.start({ port });
    const asleep = () => c.log.filter((x) => x.type === 'asleep').length, today = async () => (await (await c.records()).state()).today;
    for (let i = 0; i < 130; i += 10) for (const p of await Promise.all(Array.from({ length: 10 }, () => c.post('/pass')))) assert.equal(p.code, 200); await until(() => asleep() === 1, 'it has said what it used', 40_000); await sleep(200); assert.equal(await today(), undefined, 'and that was not to be had');
    await (await c.records()).tell('again', ''); assert.equal((await c.post('/pass')).code, 200); await until(() => asleep() === 2, 'and again', 40_000); const { worker, requests } = await until(async () => { const t = await today(); return t?.requests > 100 && t; }, 'on record'); assert.equal(worker, 131); assert.ok(requests >= 131 && requests < 140, `${requests}`);
  });

  test('messages and rows count as well, about as many as there were; a minute at a time', async () => {
    const c = await start({ vars: { DAILY: MUCH } }), four = await Promise.all(Array.from({ length: 4 }, () => new Guest(c).join())); let sent = 0; for (const g of four) { const send = g.ws.send.bind(g.ws); g.ws.send = (m) => { sent++; send(m); }; } const t = performance.now(); while (performance.now() - t < 50_000) await Promise.all(four.map((g, i) => g.walk(6 + i + (Math.random() < 0.5 ? 1 : 0), 8.8)));
    await until(async () => (await c.keeper({ do: 'status' })).apart.today?.requests > sent / 20, 'counted', 40_000); const { apart: { today } } = await c.keeper({ do: 'status' }); assert.ok(today.requests < sent / 20 + 40, `${today.requests}, ${sent}`); assert.ok(today.written > 0 && today.written < 100, `${today.written}`); console.log(`# four people walking for a minute: ${sent} messages, ${Math.round(today.requests)} requests, ${Math.round(today.written)} rows`); for (const g of four) assert.equal(g.closed, undefined);
  });

  test('an alert that doesn\'t get there is said again; and the world that stays shut, a copy that can\'t be made, and the whole account', async () => {
    const e = ears({ down: true }), c = await start({ outside: e.hear, vars: { ALERTS: HOOK, WALLETS_KEY: 'x', DAILY: MUCH } }); assert.equal((await c.post('/ticket', { visitor: true })).code, 503); await until(() => c.log.some((x) => x.type === 'alert-failed'), 'not taken'); e.down = false; await c.restart(); await c.post('/ticket', { visitor: true }); await until(() => e.said.length === 1, 'said'); assert.match(e.said[0].content, /^The shared bunker doesn't open \(.+\)\. Everybody has their own meanwhile\. ☢️$/);
    await c.restart((x) => { x.vars = { ALERTS: HOOK, DAILY: MUCH }; }); assert.ok((await new Guest(c).join()).pose); await c.hour(); await c.restart((x) => { x.vars = { ALERTS: HOOK, WALLETS_KEY: 'x', DAILY: MUCH }; }); await c.stop(); c.sql('Records', 'UPDATE copies SET at = 0'); await c.start({ port: c.port }); await c.hour(); await until(() => e.said.some((s) => /^Today's copy of the shared bunker couldn't be made\./.test(s.content)), 'no copy');
    e.account = { data: { viewer: { accounts: [{ a: [{ sum: { requests: 30_000 } }, { sum: { requests: 15_000 } }], b: [{ sum: { requests: 7000 } }] }] } }, errors: null }; await c.restart((x) => { x.vars = { ALERTS: HOOK, ACCOUNT: 'acc', USAGE_TOKEN: 'TOKENMARK', DAILY: { ...MUCH, account: 100_000 } }; }); await c.hour(); await until(() => e.said.some((s) => /^50% of today's requests of the website and the trial together: 52,000 of 100,000\. It starts again/.test(s.content)), 'the account');
    assert.equal(e.queries[0].auth, 'Bearer TOKENMARK'); assert.match(e.queries[0].query, /workersInvocationsAdaptive.*pagesFunctionsInvocationsAdaptiveGroups/); assert.match(e.queries[0].variables.from, /T00:00:00Z$/); e.account = { data: null, errors: [{ message: 'no' }] }; await c.hour(); await until(() => e.said.some((s) => /^I can't read how much the account has used today/.test(s.content)), 'unreadable'); assert.ok((await new Guest(c).join()).pose, 'nothing closes by that');
    const n = e.said.length; await c.hour(); await c.hour(); await sleep(200); assert.equal(e.said.length, n, 'once a day'); assert.ok(!/SECRETMARK|TOKENMARK/.test(c.text)); assert.ok(e.said.every((s) => s.content.endsWith('☢️')));
  });

  test('the config: only what the server says itself is logged, nothing answers but the trial address, and nothing secret is in it', () => {
    const text = readFileSync(join(root, 'world/cloud/wrangler.jsonc'), 'utf8'), m = JSON.parse(text.replace(/^\s*\/\/.*$/gm, '')); assert.equal(m.observability.logs.invocation_logs, false); assert.equal(m.workers_dev, false); assert.equal(m.preview_urls, false); assert.deepEqual(m.routes, [{ pattern: 'trial.glowingfutures.xyz', custom_domain: true }]); assert.deepEqual(m.vars.SITES, [SITE]); assert.deepEqual(m.vars.DAILY, { worker: 300_000, requests: 1_000_000, written: 1_000_000, read: 500_000_000, account: 300_000 }); assert.equal(m.assets.run_worker_first[0], '/*'); assert.ok(m.assets.run_worker_first.slice(1).every((p) => p.startsWith('!/') && !/html|\/bunker\/\*|_worker/.test(p)));
    for (const k of ['WALLETS_KEY', 'KEEPER', 'INVITES', 'LINES', 'ALERTS', 'RPC_URL', 'USAGE_TOKEN']) assert.ok(!text.includes(k), k); assert.equal(m.triggers.crons.length, 1);
  });

  test('the website asks its own worker for six addresses and no more, and those are the ones it knows', () => {
    const m = JSON.parse(readFileSync(join(root, 'website/_routes.json'), 'utf8')), worker = readFileSync(join(root, 'website/_worker.js'), 'utf8'), known = [...worker.matchAll(/url\.pathname [!=]== "([^"]+)"/g)].map((x) => x[1]); assert.deepEqual(m, { version: 1, include: ['/rpc', '/prices', '/fund', '/employee', '/bonds', '/bonds/'], exclude: [] }); assert.deepEqual([...known].sort(), [...m.include].sort());
  });
});
