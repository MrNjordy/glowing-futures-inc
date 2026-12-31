// The server on Cloudflare, part seven: a world that is over, because an older copy is put back or the day has had enough. Whatever was
// under way for it does nothing to the one that comes after. In the simulator (cloud.mjs), with made-up wallets and a pretend chain.
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { bundle, Cloud, Guest, held, relay, sleep, until } from './cloud.mjs';
import { CLOSED } from './lines.mjs';
import { outside, smart, wallet } from './signer.mjs';

let chain; const all = new Set(), start = async (o) => { const c = new Cloud({ chain, ...o }); all.add(c); return c.start(); }, HOOK = 'https://discord.test/x';
before(async () => { bundle(); chain = await outside(); });
after(async () => { for (const c of all) await c.close(); chain.close(); });
const person = async (c, o = {}) => { const g = new Guest(c, { wallet: wallet(), ...o }); assert.equal((await g.signed()).code, 200); return g; };
/** Walks about from far away: whatever happens, some of what he says is still on its way. */
const walks = (g) => { const w = setInterval(() => { if (g.ws.readyState === 1) g.send({ type: 'active' }); }, 60); return () => clearInterval(w); };
const quick = async (what, f, ms = 4000) => { const t = performance.now(), r = await f(); assert.ok(performance.now() - t < ms, `${what}: ${performance.now() - t} ms`); return r; };

describe('a world that is over', { concurrency: 5 }, () => {
  test('a copy is put back while somebody walks about, and with requests held back halfway: everybody is in again at once, and nobody\'s sign-out or "Forget me" breaks', { timeout: 100_000 }, async () => {
    const c = await start(), via = await relay(c, { late: 150 }), a = await new Guest(c, { via }).join(), [b, d, e] = [await person(c), await person(c), await person(c)]; assert.ok(a.pose); const { apart: { copies: [{ id }] } } = await c.keeper({ do: 'copy' }), stop = walks(a); await sleep(500);
    const waiting = [await held(b, '/pass'), await held(b, '/sign-out', { wallet: b.wallet.address }), await held(b, '/ticket', { visitor: true })]; await sleep(200);
    assert.equal((await c.keeper({ do: 'back', copy: id })).open, true); await until(() => a.closed, 'he hears of it'); assert.equal(a.closed, CLOSED.stopping); await sleep(400); stop();
    // (The sign-out is of a pass that is nobody's any more.)
    assert.deepEqual(await Promise.all(waiting.map((w) => w.go())), [200, 409, 200]); for (let i = 0; i < 3; i++) assert.ok((await quick('in', () => new Guest(c).join())).pose);
    for (const g of [b, d, e]) assert.equal((await g.signed()).code, 200); assert.equal((await quick('forget', () => d.signed('forget'))).code, 200); assert.equal((await e.post('/sign-out', { wallet: e.wallet.address })).code, 200); assert.ok((await b.join()).pose); via.close(); assert.deepEqual(c.errors, []);
  });

  test('others look in all the time while a copy goes back: the world opens once, and only when all of it is there', { timeout: 100_000 }, async () => {
    const c = await start(), a = await person(c); await a.join(); const { apart: { copies: [{ id }] } } = await c.keeper({ do: 'copy' }), b = await person(c), { port } = c;
    // (Whoever is still to go out of the copies goes first, which makes it last a while.)
    await c.stop(); c.sql('World', "INSERT INTO leaving (id) WITH RECURSIVE n (i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 6000) SELECT 'p:nobody-' || i FROM n"); await c.start({ port }); assert.ok((await a.join()).pose);
    const from = c.log.length, codes = []; let on = true; const asking = Promise.all(Array.from({ length: 8 }, async () => { while (on) codes.push((await c.post('/ticket', { visitor: true })).code); })), r = await c.keeper({ do: 'back', copy: id }); on = false; await asking;
    assert.deepEqual([r.code, r.open], [200, true]); assert.ok(codes.includes(503), 'somebody looked in meanwhile'); assert.ok(codes.every((x) => x === 200 || x === 503)); assert.deepEqual(c.log.slice(from).map((x) => x.type).filter((x) => ['shut', 'started', 'put-back'].includes(x)), ['put-back', 'started']);
    assert.ok((await new Guest(c).join()).pose); assert.equal((await a.signed()).code, 200); assert.equal((await b.signed()).code, 200); await c.stop(); assert.equal(c.sql('World', 'SELECT * FROM accounts').length, 2); assert.deepEqual(c.sql('World', 'SELECT * FROM leaving'), []); assert.deepEqual(c.errors, []);
  });

  test('a new number at each opening: what a server that is no more had just sent off comes too late', { timeout: 100_000 }, async () => {
    const c = await start(), a = await person(c); await a.join(); const { mark, revision, opened } = await (await c.records()).known(); await c.restart(); assert.ok((await a.join()).pose); const r = await c.records(), now = await r.known(); assert.equal(now.opened, opened + 1); assert.equal(now.mark, mark);
    await assert.rejects(async () => { await r.turn([mark], { mark: 'n'.repeat(43), revision }, opened); }, /world is over/); assert.equal((await r.known()).mark, mark); assert.equal((await a.post('/sign-out', { wallet: a.wallet.address })).code, 200, 'the one there is goes on');
  });

  test('a signature is still being looked at as the copy goes back: he is told it isn\'t sure, is signed in nowhere, and tries again', { timeout: 100_000 }, async () => {
    const slow = await outside(), c = await start({ chain: slow }), [a, n, f] = [0, 1, 2].map(() => new Guest(c, { wallet: smart(slow) })); for (const g of [a, f]) assert.equal((await g.signed()).code, 200);
    const { apart: { copies: [{ id }] } } = await c.keeper({ do: 'copy' }), n0 = c.asked.length; slow.slow = 1500;
    const under = [a.signed(), n.signed(), f.signed('forget')]; await until(() => c.asked.length >= n0 + 3, 'all three are being looked at'); assert.equal((await c.keeper({ do: 'back', copy: id })).open, true); assert.deepEqual((await Promise.all(under)).map((r) => r.code), [503, 503, 503]); slow.slow = 0;
    const { port } = c; await c.stop(); assert.deepEqual(c.sql('World', 'SELECT * FROM passes'), []); assert.equal(c.sql('World', 'SELECT * FROM accounts').length, 2, 'the two of that copy'); await c.start({ port });
    for (const g of [a, n, f]) assert.equal((await g.signed()).code, 200); assert.equal((await f.signed('forget')).code, 200); assert.equal((await a.post('/sign-out', { wallet: a.wallet.address })).code, 200); slow.close();
  });

  test('the day has had enough rows read: somebody hears of it, it closes in good order, and what was under way breaks nothing', { timeout: 100_000 }, async () => {
    const said = [], c = await start({ outside: async (q) => { if (q.url !== HOOK) return undefined; said.push((await q.json()).content); return {}; }, vars: { ALERTS: HOOK, DAILY: { worker: 1e6, requests: 1e6, written: 1e6, read: 80, account: 1e6 } } });
    const via = await relay(c, { late: 120 }), a = await new Guest(c, { via }).join(), [b, d, e] = [await person(c), await person(c), await person(c)], stop = walks(a), waiting = await held(b, '/sign-out', { wallet: b.wallet.address }); assert.ok(a.pose);
    await until(() => a.closed, 'closed', 90_000); assert.equal(a.closed, CLOSED.stopping); assert.match(said.at(-1), /^100% of today's rows read: \d+ of 80\. The shared bunker is closed until .*☢️$/); assert.equal((await d.post('/pass')).code, 200); await sleep(300); stop();
    assert.equal(await waiting.go(), 200, 'signed out all the same'); assert.equal((await new Guest(c).post('/ticket', { visitor: true })).code, 503);
    assert.equal((await quick('forget', () => d.signed('forget'))).code, 200); assert.equal((await e.post('/sign-out', { wallet: e.wallet.address })).code, 200); const { apart: { today } } = await c.keeper({ do: 'status' }); assert.ok(today.read >= 80, `${today.read}`); via.close(); await c.stop(); assert.equal(c.sql('World', 'SELECT * FROM accounts').length, 2); assert.deepEqual(c.sql('World', 'SELECT * FROM passes'), []); assert.deepEqual(c.errors, []);
  });

  test('the storage itself stops: somebody hears of it, also when that can\'t be written down either; once', { timeout: 100_000 }, async () => {
    const said = [], c = await start({ outside: async (q) => { if (q.url !== HOOK) return undefined; said.push((await q.json()).content); return {}; }, vars: { ALERTS: HOOK } }), a = await person(c); await a.join(); a.leave(); await sleep(300); const { port } = c; await c.stop(); // (has a room already: that is stored as somebody comes in the first time)
    // As soon as something is stored, the world is gone from under it: the next time nothing can be written, or read again.
    c.sql('World', 'CREATE TRIGGER broken AFTER INSERT ON world BEGIN DELETE FROM world; END'); c.sql('Records', "CREATE TRIGGER broken BEFORE INSERT ON told BEGIN SELECT RAISE(ABORT, 'full'); END"); await c.start({ port });
    await a.join(); await a.walk(5, 9.1); for (const i of [0, 1]) { a.act({ type: 'talk.request', npc: 'doris' }); const { conv } = await until(() => a.heard.filter((m) => m.type === 'talk.grant')[i], 'granted', 25_000); a.says({ type: 'talk.say', conv, turn: 1, text: 'Thanks', act: 'an-act-' + i }); if (i) break; await until(() => a.heard.some((m) => m.type === 'talk.reply'), 'answered', 15_000); a.says({ type: 'talk.end', conv }); await until(() => a.heard.some((m) => m.type === 'talk.closed'), 'over'); } await until(() => c.log.some((x) => x.type === 'down'), 'down', 20_000); await until(() => said.length, 'said'); assert.match(said[0], /^The shared bunker can't use its storage\. .*☢️$/); await sleep(1500); assert.equal(said.length, 1);
  });
});
