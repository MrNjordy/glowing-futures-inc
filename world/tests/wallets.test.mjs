// Signing in with one's own wallet, and being forgotten: real signatures by pretend wallets, checked by the website's own
// code against a pretend chain (signer.mjs). First the rules alone, with a clock of their own; then the real server.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash, createHmac, randomBytes } from 'node:crypto';
import { copyFileSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { count, load, out, store, World } from './harness-more.mjs';
import { CLOSED, Gateway, Picture, PROTOCOL } from './lines.mjs';
import { route } from './route.mjs';
import { employee, keccak, outside, smart, wallet } from './signer.mjs';
import { WebSocket } from './sockets.mjs';

const { WalletTickets, PASS, SIGNING, CHECKS } = load('world/server/wallets.js');
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms)), SITE = 'https://glowingfutures.xyz', DAY = 86_400_000;
const LOOK = { hat: 1, hair: 3 };

/** The rules with a clock in hand, and a book in memory. `answer`: what checking a signature gives. */
function desk(o = {}) {
  const s = { t: 1000, utc: Date.UTC(2026, 11, 24), checks: 0, timers: [], answer: undefined, looks: new Map(), n: 0 }, ids = new Map(), passes = new Map(), key = randomBytes(32);
  const book = { of: (w) => ids.get(w), has: (k) => [...ids.values()].includes(k), open: (w) => { if (!ids.has(w)) ids.set(w, 'id-' + ++s.n); return ids.get(w); }, admit: (k, h, until) => passes.set(h, { k, until }), pass: (h, w, now) => { const p = passes.get(h); return p && p.until > now && ids.get(w) === p.k ? p.k : undefined; }, end: (h) => passes.delete(h) };
  const make = () => new WalletTickets({ book, secrets: { make: () => randomBytes(32).toString('base64url'), hash: (x) => createHash('sha256').update(x).digest('base64url') }, seal: (x) => createHmac('sha256', key).update(x).digest('hex'), now: () => s.t, utc: () => s.utc, later: (f, ms) => { const h = setTimeout(f, Math.min(ms, 50)); h.unref(); }, keccak,
    signed: async (w, text, sig) => { s.checks++; return s.answer ? s.answer(w, text, sig) : sig === `${w} signed ${text}`; }, kept: async (w) => s.looks.get(w), ...o });
  return Object.assign(s, { ids, passes, make, tickets: make(), signIn: async (w, before) => { const c = s.tickets.challenge(w, 'in', SITE); return s.tickets.signIn(c.token, `${w} signed ${c.text}`, SITE, before); } });
}
const A = '0x' + 'a1'.repeat(20), B = '0x' + 'b2'.repeat(20);

describe('the rules of signing in', () => {
  test('the text: the standard one, for this site and this wallet, ten minutes long, never the same twice', () => {
    const s = desk(), { text } = s.tickets.challenge('0x5aaeb6053f3e94c9b9a09f33669435e7ef1beaed', 'in', SITE);
    assert.match(text, /^glowingfutures\.xyz wants you to sign in with your Ethereum account:\n0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed\n\nSign in to the shared bunker\. This is gasless and sends no transaction\.\n\nURI: https:\/\/glowingfutures\.xyz\nVersion: 1\nChain ID: 4663\nNonce: [0-9a-f]{32}\nIssued At: 2026-12-24T00:00:00\.000Z\nExpiration Time: 2026-12-24T00:10:00\.000Z$/);
    assert.match(s.tickets.challenge(A, 'forget', SITE).text, /\n\nForget me in the shared bunker, for good\. This is gasless and sends no transaction\.\n\n/);
    assert.equal(new Set(Array.from({ length: 200 }, () => s.tickets.challenge(A, 'in', SITE).token)).size, 200);
  });

  test('once: again, at the same moment or later, with the same or another signature, is too late', async () => {
    const s = desk(), c = s.tickets.challenge(A, 'in', SITE), sig = `${A} signed ${c.text}`, both = await Promise.all([s.tickets.signIn(c.token, sig, SITE), s.tickets.signIn(c.token, sig, SITE)]);
    assert.equal(both.filter((r) => r.pass).length, 1); assert.deepEqual(await s.tickets.signIn(c.token, sig, SITE), { why: 'late' }); s.utc += SIGNING - 1; assert.deepEqual(await s.tickets.signIn(c.token, sig, SITE), { why: 'late' });
  });

  test('in time: to the millisecond, and also if the check itself took too long; not from the future', async () => {
    const s = desk(), go = async (ms) => { const c = s.tickets.challenge(A, 'in', SITE); s.utc += ms; const r = await s.tickets.signIn(c.token, `${A} signed ${c.text}`, SITE); s.utc -= ms; return !!r.pass; };
    assert.deepEqual([await go(SIGNING - 1), await go(SIGNING), await go(DAY), await go(-5000)], [true, false, false, false]);
    const c = s.tickets.challenge(A, 'in', SITE); s.answer = async () => { s.utc += SIGNING; return true; }; assert.deepEqual(await s.tickets.signIn(c.token, '0x', SITE), { why: 'late' });
  });

  test('for what it was asked, where it was asked, by whom it was asked: anything changed in it is nothing', async () => {
    const s = desk(), c = s.tickets.challenge(A, 'in', SITE), sig = `${A} signed ${c.text}`, never = async () => { throw new Error('erased'); };
    assert.deepEqual(await s.tickets.forget(c.token, sig, SITE, never), { why: 'late' }, 'a sign-in forgets nobody'); assert.deepEqual(await s.tickets.signIn(c.token, sig, 'https://glowingfutures.example'), { why: 'late' }, 'another site');
    const f = s.tickets.challenge(A, 'forget', SITE); assert.deepEqual(await s.tickets.signIn(f.token, `${A} signed ${f.text}`, SITE), { why: 'late' });
    const p = c.token.split('.'); for (const [i, v] of [[0, 'forget'], [1, B], [2, String(+p[2] + 1)], [3, '0'.repeat(32)], [4, '0'.repeat(64)]]) { const q = [...p]; q[i] = v; assert.deepEqual(await s.tickets.signIn(q.join('.'), sig, SITE), { why: 'late' }, `part ${i}`); }
    for (const t of ['', 'x', c.token + '.x', c.token.toUpperCase()]) assert.deepEqual(await s.tickets.signIn(t, sig, SITE), { why: 'late' });
    assert.equal(s.checks, 0, 'the chain was never asked about any of them'); assert.ok((await s.tickets.signIn(c.token, sig, SITE)).pass, 'and it is still good');
  });

  test("another's signature is refused, and one that can't be checked is no yes: both may try the same text again", async () => {
    const s = desk(), c = s.tickets.challenge(A, 'in', SITE), sig = `${A} signed ${c.text}`; assert.deepEqual(await s.tickets.signIn(c.token, `${B} signed ${c.text}`, SITE), { why: 'forged' });
    for (const f of [async () => null, async () => { throw new Error('down'); }, () => new Promise(() => {}), async () => undefined, async () => 'yes']) { s.answer = f; assert.deepEqual(await s.tickets.signIn(c.token, sig, SITE), { why: 'unsure' }); } assert.equal(s.ids.size, 0); s.answer = undefined; assert.ok((await s.tickets.signIn(c.token, sig, SITE)).pass);
  });

  test('a restart: what was handed out before it opens nothing', async () => {
    const s = desk(), key = () => { const k = randomBytes(32); return { seal: (x) => createHmac('sha256', k).update(x).digest('hex') }; }, one = desk(key()), c = one.tickets.challenge(A, 'in', SITE); void s;
    const two = desk(key()); two.utc = one.utc; assert.deepEqual(await two.tickets.signIn(c.token, `${A} signed ${c.text}`, SITE), { why: 'late' }); assert.equal(two.tickets.redeem((await one.tickets.issue()).ticket), undefined);
  });

  test('asking without end costs no memory and takes nothing from anybody', async () => {
    const s = desk(), c = s.tickets.challenge(A, 'in', SITE), v = await s.tickets.issue(); for (let i = 0; i < 5000; i++) { s.tickets.challenge(B, 'in', SITE); await s.tickets.issue(); }
    assert.equal(s.tickets.held, 0); assert.ok((await s.tickets.signIn(c.token, `${A} signed ${c.text}`, SITE)).pass); const who = s.tickets.redeem(v.ticket); assert.equal(who.permanent, false); assert.equal(s.tickets.redeem(v.ticket), undefined, 'once');
    const { pass } = await s.signIn(A), t = []; for (let i = 0; i < 50; i++) t.push((await s.tickets.issue(pass)).ticket); assert.deepEqual(t.map((x) => !!s.tickets.redeem(x)).lastIndexOf(false), 45, 'the latest four');
    const late = await s.tickets.issue(), mine = await s.tickets.issue(pass); s.t += 60_001; assert.equal(s.tickets.redeem(late.ticket), undefined); assert.equal(s.tickets.redeem(mine.ticket), undefined);
    const own = await s.tickets.issue(); assert.equal(s.tickets.redeem(own.ticket.replace(/^v-\d+/, 'v-99999999')), undefined, 'no time added');
  });

  test('false signatures without end: only so many go to the chain, and whoever is signed in is not held up', async () => {
    const s = desk(), { pass } = await s.signIn(A); s.checks = 0; let let_; s.answer = () => new Promise((ok) => { (let_ ??= []).push(ok); });
    const many = Array.from({ length: 100 }, () => { const c = s.tickets.challenge(B, 'in', SITE); return s.tickets.signIn(c.token, 'x', SITE); }); await sleep(5); assert.equal(s.checks, CHECKS.atOnce); assert.ok((await s.tickets.issue(pass)).ticket); let_.forEach((ok) => ok(false)); await Promise.all(many);
    s.answer = async () => false; for (let i = 0; i < 100; i++) { const c = s.tickets.challenge(B, 'in', SITE); await s.tickets.signIn(c.token, 'x', SITE); } assert.ok(s.checks <= CHECKS.burst, `${s.checks}`); s.answer = undefined; s.t += 1000; assert.ok((await s.signIn(A)).pass, 'a second later there is room again');
  });

  test('the pass: a week, one wallet, until he signs out; the next one here takes its place', async () => {
    const s = desk(), one = await s.signIn(A); assert.equal(s.tickets.wallet(one.pass), A); const [secret] = one.pass.split('.'); for (const p of [secret, `${secret}.${B}`, `${secret}.${A}.x`, `x.${A}`, '']) assert.equal(await s.tickets.issue(p), undefined, p);
    await s.signIn(B); assert.equal(await s.tickets.issue(`${secret}.${B}`), undefined); const two = await s.signIn(B, one.pass); assert.equal(s.tickets.wallet(one.pass), undefined); s.utc += PASS - 1; assert.ok(await s.tickets.issue(two.pass)); s.utc += 1; assert.equal(await s.tickets.issue(two.pass), undefined);
    const three = await s.signIn(A), t = await s.tickets.issue(three.pass); assert.equal(s.tickets.redeem(t.ticket).key, s.ids.get(A), 'the same employee as before'); s.tickets.signOut(three.pass); assert.equal(await s.tickets.issue(three.pass), undefined);
  });

  test("the look: the wallet's own; without one, or without an answer in time, the browser's word is taken", async () => {
    const s = desk(), { pass } = await s.signIn(A), none = s.tickets.redeem((await s.tickets.issue(pass)).ticket); assert.equal(none.kept, undefined); assert.equal(none.look.fabric, 6);
    s.looks.set(B, { traits: LOOK, name: 'Bo' }); const b = await s.signIn(B), kept = s.tickets.redeem((await s.tickets.issue(b.pass)).ticket); assert.deepEqual([kept.kept, kept.look], [true, LOOK]);
    const slow = desk({ kept: () => new Promise(() => {}) }), p = await slow.signIn(A); assert.equal(slow.tickets.redeem((await slow.tickets.issue(p.pass)).ticket).kept, undefined);
  });

  test('a ticket is good only as long as the pass it was given for: signed out, changed for another, or ended, it opens nothing; the other device keeps its own', async () => {
    const s = desk(), one = await s.signIn(A), two = await s.signIn(A), t = await s.tickets.issue(one.pass), u = await s.tickets.issue(two.pass), v = await s.tickets.issue(two.pass); s.tickets.signOut(one.pass); assert.equal(s.tickets.redeem(t.ticket), undefined, 'signed out'); assert.equal(s.tickets.redeem(u.ticket).key, s.ids.get(A), 'the other device');
    const b = await s.signIn(B, two.pass); assert.equal(s.tickets.redeem(v.ticket), undefined, 'another employee on this browser now'); const w = await s.tickets.issue(b.pass); assert.equal(s.tickets.redeem(w.ticket).key, s.ids.get(B)); s.utc += PASS - 1000; const c = await s.signIn(A), d = await s.tickets.issue(c.pass), x = await s.tickets.issue(b.pass); s.utc += 1000; assert.equal(s.tickets.redeem(x.ticket), undefined, 'the week is over'); assert.ok(s.tickets.redeem(d.ticket));
  });

  test('"forget me" is for whoever this browser is signed in as: with another wallet nothing is erased, and he stays', async () => {
    const s = desk(), a = await s.signIn(A), never = async () => assert.fail('erased'), ask = (w) => { const c = s.tickets.challenge(w, 'forget', SITE); return [c.token, `${w} signed ${c.text}`, SITE]; }; s.checks = 0;
    assert.deepEqual(await s.tickets.forget(...ask(B), never, a.pass), { why: 'other' }, 'one nobody knows'); const b = await s.signIn(B); s.checks = 0; assert.deepEqual(await s.tickets.forget(...ask(B), never, a.pass), { why: 'other' }, 'one that is somebody'); assert.equal(s.checks, 0); assert.ok(await s.tickets.issue(a.pass)); assert.ok(await s.tickets.issue(b.pass));
    let gone; const erase = async (key) => { gone = key; for (const [w, k] of s.ids) if (k === key) s.ids.delete(w); return true; }, was = s.ids.get(A); assert.equal(await s.tickets.forget(...ask(A), erase, a.pass), true); assert.equal(gone, was); assert.equal(await s.tickets.forget(...ask(B), erase, a.pass), true, 'signed in as nobody any more, a signature is enough');
  });

  test('"forget me" is about whoever he was when it was asked for: not about somebody new on the same wallet since, nor somebody who came where there was nobody', async () => {
    const s = desk(), ask = () => { const c = s.tickets.challenge(A, 'forget', SITE); return [c.token, `${A} signed ${c.text}`, SITE]; }, erase = async (key) => { for (const [w, k] of s.ids) if (k === key) s.ids.delete(w); return true; }, never = async () => assert.fail('erased'); const nobody = ask(), one = await s.signIn(A), first = ask(), second = ask();
    assert.deepEqual(await s.tickets.forget(...nobody, never, one.pass), { why: 'late' }, 'asked when there was nobody'); assert.equal(await s.tickets.forget(...first, erase, one.pass), true); const two = await s.signIn(A), id = s.ids.get(A); assert.deepEqual(await s.tickets.forget(...second, never, two.pass), { why: 'late' }); assert.deepEqual(await s.tickets.forget(...second, never), { why: 'late' }); assert.equal(s.ids.get(A), id); assert.ok(await s.tickets.issue(two.pass)); assert.equal(await s.tickets.forget(...ask(), erase, two.pass), true, 'asked again');
    const three = await s.signIn(A), slow = ask(); let go; s.answer = () => new Promise((ok) => { go = ok; }); const said = s.tickets.forget(...slow, never); s.ids.delete(A); s.ids.set(A, 'id-new'); go(true); assert.deepEqual(await said, { why: 'late' }, 'changed while it was looked at'); void three;
  });

  test('the browser changes employee while "forget me" is looked at: nothing is erased; while it is carried out: the new one stays signed in', async () => {
    const s = desk(), a = await s.signIn(A), ask = () => { const c = s.tickets.challenge(A, 'forget', SITE); return [c.token, `${A} signed ${c.text}`, SITE]; }; let go; s.answer = (w, text, sig) => text.includes('Forget') ? new Promise((ok) => { go = ok; }) : sig === `${w} signed ${text}`; const said = s.tickets.forget(...ask(), async () => assert.fail('erased'), a.pass), b = await s.signIn(B, a.pass); go(true); assert.deepEqual(await said, { why: 'other' }); assert.ok(s.ids.has(A)); assert.ok(await s.tickets.issue(b.pass));
    s.answer = undefined; const back = await s.signIn(A, b.pass); let c; assert.equal(await s.tickets.forget(...ask(), async () => { c = await s.signIn(B, back.pass); s.ids.delete(A); return true; }, back.pass), true); assert.ok(await s.tickets.issue(c.pass));
  });

  test('forgetting: nobody comes in meanwhile, by a ticket from before or a new pass; failed, everything is as it was', async () => {
    const s = desk(), { pass } = await s.signIn(A), t = await s.tickets.issue(pass), ask = () => { const c = s.tickets.challenge(A, 'forget', SITE); return [c.token, `${A} signed ${c.text}`, SITE]; };
    assert.deepEqual(await s.tickets.forget(...ask(), async (key) => { assert.equal(key, s.ids.get(A)); assert.equal(s.tickets.redeem(t.ticket), undefined); assert.equal(await s.tickets.issue(pass), undefined); assert.deepEqual(await s.signIn(A), { why: 'unsure' }); return false; }), { why: 'unsure' }); assert.ok(await s.tickets.issue(pass), 'nothing was erased');
    assert.equal(await s.tickets.forget(...ask(), async () => { s.ids.delete(A); return true; }), true); assert.equal(await s.tickets.issue(pass), undefined); assert.equal(await s.tickets.forget(...ask(), async () => assert.fail('nobody to erase')), true); await s.signIn(A); assert.equal(s.ids.get(A), 'id-2', 'somebody new');
  });
});

/** The same with a world behind it. A line carries what its browser was signed in with as it was opened (`on`). */
function hall(o) {
  const s = desk(o), secrets = { make: () => randomBytes(32).toString('base64url'), hash: (x) => createHash('sha256').update(x).digest('base64url') };
  s.gate = new Gateway(World.open(new store.MemoryStore(), { ids: count('id') }), { tickets: s.tickets, secrets, now: () => s.t, utc: () => s.utc });
  s.run = (ms = 100) => { for (const end = s.t + ms; s.t < end;) { s.t += 100; s.utc += 100; s.gate.pass(); } return s; }; s.run();
  s.line = (on) => { const l = { heard: [], types: () => l.heard.map((m) => m.type), got: (type) => l.heard.findLast((m) => m.type === type), say: (m) => { l.at.text(JSON.stringify(m)); s.run(); return l; }, hello: (m) => l.say({ type: 'hello', v: PROTOCOL, ...m }) };
    l.at = s.gate.open({ send: (x) => { assert.equal(l.closed, undefined, 'said after closing'); const m = JSON.parse(x); if (m.type === 'ping') l.at.text(JSON.stringify({ type: 'pong', n: m.n })); else l.heard.push(m); }, close: (c) => { l.closed = c; }, cut: () => { l.closed = 'cut'; } }, on); return l; };
  s.comes = async (pass, more, on = pass) => s.line(on).hello({ ticket: (await s.tickets.issue(pass)).ticket, ...more });
  return s;
}

describe('an open line is as good as the sign-in it came with, and no longer', () => {
  const C = '0x' + 'c3'.repeat(20), D = '0x' + 'd4'.repeat(20); assert.equal(CLOSED.ended, 4012);
  for (const how of ['signed out', 'in as another', 'his week over']) test(`${how}: in the room, with a question on it or in the queue, it goes within about a second; other browsers and visitors stay`, async () => {
    const s = hall(), a = await s.signIn(A), c = await s.signIn(C); s.run(5000); const phone = await s.signIn(A), b = await s.signIn(B);
    const room = await s.comes(a.pass), asked = await s.comes(a.pass), queue = await s.comes(c.pass, { queue: 'always' }), other = await s.comes(phone.pass), bob = await s.comes(b.pass), guest = await s.comes(undefined, {}, a.pass);
    assert.deepEqual([room, asked, queue, other, bob, guest].map((l) => l.types().find((t) => ['welcome', 'taken', 'waiting'].includes(t))), ['welcome', 'taken', 'waiting', 'taken', 'welcome', 'welcome']);
    s.run(5000); for (const l of [room, asked, queue, other, bob, guest]) assert.equal(l.closed, undefined, 'as long as he is signed in, nothing');
    if (how === 'signed out') { s.tickets.signOut(a.pass); s.tickets.signOut(c.pass); } else if (how === 'in as another') { await s.signIn(D, a.pass); await s.signIn(D, c.pass); } else s.utc += PASS - 11_000; // (the later two have five seconds more)
    s.run(1200); assert.deepEqual([room, asked, queue].map((l) => l.closed), [CLOSED.ended, CLOSED.ended, CLOSED.ended]); assert.deepEqual([other, bob, guest].map((l) => l.closed), [undefined, undefined, undefined]);
    const secret = room.got('session').resume, wait = queue.got('waiting').wait; assert.equal(s.line(a.pass).hello({ resume: secret }).closed, CLOSED.gone, 'and it opens nothing any more'); assert.equal(s.line(c.pass).hello({ wait }).closed, CLOSED.gone);
  });

  test('only signed in again: the line goes, and its secret gives the same place, or the same spot in the queue, straight back', async () => {
    const s = hall(), a = await s.signIn(A), c = await s.signIn(C), room = await s.comes(a.pass), all = []; for (let i = 0; i < 15; i++) all.push(await s.comes()); const queue = await s.comes(c.pass, { queue: 'full' }), behind = await s.comes(undefined, { queue: 'full' });
    assert.deepEqual([queue.got('queue').place, behind.got('queue').place], [1, 2]); const a2 = await s.signIn(A, a.pass), c2 = await s.signIn(C, c.pass); s.run(1200); assert.deepEqual([room.closed, queue.closed, behind.closed], [CLOSED.ended, CLOSED.ended, undefined]);
    const again = s.line(a2.pass).hello({ resume: room.got('session').resume }); assert.equal(again.closed, undefined); assert.equal(again.got('placed').self, room.got('placed').self, 'the same stay'); assert.equal(again.got('session').fresh, false);
    const spot = s.line(c2.pass).hello({ wait: queue.got('waiting').wait }); assert.equal(spot.got('queue').place, 1); s.run(5000); assert.deepEqual([again.closed, spot.closed], [undefined, undefined]);
  });

  test("the storage can't say for a while who is signed in: nobody is sent away, and the world goes on", async () => {
    const s = hall(), a = await s.signIn(A), line = await s.comes(a.pass), { still } = s.tickets; s.tickets.still = () => { throw new Error('database is locked'); }; const n = line.heard.length; s.run(5000); assert.equal(line.closed, undefined); assert.ok(line.heard.length > n);
    s.tickets.still = still; s.tickets.signOut(a.pass); s.run(1200); assert.equal(line.closed, CLOSED.ended);
  });

  test('"Continue here" after signing out, or with another signed in: it opens nothing, and the tab that has the place keeps it', async () => {
    for (const next of [undefined, B]) {
      const s = hall(), a = await s.signIn(A), phone = await s.signIn(A), there = await s.comes(phone.pass), here = await s.comes(a.pass), { challenge } = here.got('taken'); if (next) await s.signIn(next, a.pass); else s.tickets.signOut(a.pass);
      here.at.text(JSON.stringify({ type: 'takeover', challenge })); assert.equal(here.closed, CLOSED.gone, 'at once, not at the next look'); s.run(1500); assert.ok(!here.types().includes('welcome')); assert.equal(there.closed, undefined);
      const mine = await s.comes(phone.pass); mine.say({ type: 'takeover', challenge: mine.got('taken').challenge }); s.run(); assert.ok(mine.types().includes('welcome'), 'whoever is still signed in can'); assert.equal(there.closed, CLOSED.replaced);
    }
  });

  test("a ticket opens nothing on another browser's line, and is used up there", async () => {
    const s = hall(), a = await s.signIn(A), b = await s.signIn(B); for (const on of [undefined, b.pass]) { const { ticket } = await s.tickets.issue(a.pass), l = s.line(on).hello({ ticket }); assert.equal(l.closed, CLOSED.gone); assert.deepEqual(l.types(), ['gone']); assert.equal(s.line(a.pass).hello({ ticket }).closed, CLOSED.gone, 'once'); }
    const again = await s.signIn(A, a.pass), { ticket } = await s.tickets.issue(again.pass); assert.ok(s.line(again.pass).hello({ ticket }).types().includes('welcome')); assert.ok((await s.comes(undefined, {}, b.pass)).types().includes('welcome'), "a visitor's needs no pass");
  });
});

// ---------- the real server ----------

const run = fileURLToPath(new URL('../run.mjs', import.meta.url)), dirs = [], running = new Set(); let world;
const until = async (f, what, ms = 8000) => { for (const end = performance.now() + ms; ;) { const v = await f(); if (v) return v; assert.ok(performance.now() < end, `never: ${what}`); await sleep(10); } };
async function serve({ dir, how = '--wallets', from = world } = {}) {
  if (!dir) dirs.push(dir = mkdtempSync(join(tmpdir(), 'world-wallets-')));
  const data = join(dir, 'world.sqlite'), child = spawn(process.execPath, [run, how, '--port', '0', '--data', data, '--lines', '/nowhere/lines.json', '--rpc', from.url, '--employees', from.url], { env: { ...process.env, WORLD_BUILD: out } }), log = []; running.add(child); let text = '', err = '';
  child.stdout.on('data', (d) => { text += d; }); child.stderr.on('data', (d) => { err += d; }); const ended = new Promise((ok) => child.once('exit', (code) => { running.delete(child); ok(code); }));
  const started = () => text.split('\n').filter(Boolean).slice(0, -1).concat(text.endsWith('\n') ? [text.trim().split('\n').pop()] : []).map((l) => JSON.parse(l)).find((e) => e.type === 'started'); await Promise.race([until(started, 'started', 20_000), ended]); await sleep(50);
  return { dir, data, port: started()?.port, get said() { return text + err; }, log, ended, stop: () => { child.kill('SIGTERM'); return ended; } };
}
const rows = (data, sql) => { const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite'), db = new DatabaseSync(data, { readOnly: true }); try { return db.prepare(sql).all().map((r) => ({ ...r })); } finally { db.close(); } };

/** A browser: its cookie, its wallet, and its line. */
class Browser extends Picture {
  seq = 0; raw = [];
  constructor(server, w) { super(); Object.assign(this, { server, w }); }
  post_(path, body = {}, headers = {}) { const own = `127.0.0.1:${this.server.port}`; return new Promise((ok, no) => { const q = http.request({ host: '127.0.0.1', port: this.server.port, path, method: 'POST', headers: { host: own, origin: `http://${own}`, ...(this.cookie && { cookie: 'other=1; ' + this.cookie }), ...headers } }, (r) => { let b = ''; r.on('data', (d) => { b += d; }); r.on('end', () => { const set = r.headers['set-cookie']?.[0]; if (set) { this.set = set; const v = set.split(';')[0]; this.cookie = v.endsWith('=') ? undefined : v; } let m; try { m = JSON.parse(b); } catch { m = b; } ok({ code: r.statusCode, m }); }); }); q.on('error', no); q.end(typeof body === 'string' ? body : JSON.stringify(body)); }); }
  async asked(purpose = 'in') { return (await this.post_('/challenge', { wallet: this.w.address, for: purpose })).m; }
  async sign(purpose = 'in', by = this.w) { const { token, text } = await this.asked(purpose); return this.post_(purpose === 'in' ? '/sign-in' : '/forget', { token, signature: by.sign(text) }); }
  async join(body = {}, look) { const { code, m } = await this.post_('/ticket', body); if (code !== 200) return code; const own = `127.0.0.1:${this.server.port}`, ws = this.ws = new WebSocket(`ws://${own}/world`, { headers: { origin: `http://${own}`, ...(this.cookie && { cookie: this.cookie }) } }); this.closed = this.pose = undefined; this.seq = 0; ws.on('message', (d) => { this.raw.push(String(d)); this.hear(JSON.parse(d)); }); ws.on('close', (c) => { this.closed = c; }); await new Promise((ok) => ws.once('open', ok)); ws.send(JSON.stringify({ type: 'hello', v: PROTOCOL, ticket: m.ticket, ...(look && { look }) })); await until(() => (this.pose && this.rev) || this.challenge || this.closed, 'in'); return this; }
  send(m) { this.ws.send(JSON.stringify({ seq: ++this.seq, ...m })); }
  got(type, n = 1) { return until(() => this.heard.filter((m) => m.type === type)[n - 1], type, 15_000); }
  async toDoris() { let { x, y } = this.pose; for (const c of route(this.room, { x, y }, { x: 5, y: 9.1 })) for (;;) { const dx = c.x - x, dy = c.y - y, d = Math.hypot(dx, dy); if (d < 1e-9) break; const s = Math.min(d, 0.64); x += dx * s / d; y += dy * s / d; await sleep(200); this.send({ type: 'move', visit: this.visit, x, y, facing: 'S', moving: s < d }); } }
  async talk(...lines) { const from = this.heard.filter((m) => m.type === 'talk.grant').length, had = this.heard.filter((m) => m.type === 'talk.reply').length; this.send({ type: 'talk.request', visit: this.visit, npc: 'doris' }); const { conv } = await this.got('talk.grant', from + 1), said = []; for (const [i, text] of lines.entries()) { this.send({ type: 'talk.say', conv, turn: i + 1, text, act: randomBytes(9).toString('hex') }); said.push((await this.got('talk.reply', had + i + 1)).line); } this.send({ type: 'talk.end', conv }); await sleep(300); return said; }
}

describe('signing in on the real server', { concurrency: 4, skip: +process.versions.node.split('.')[0] < 22 && 'needs Node 22 or later' }, () => {
  before(async () => { world = await outside(); });
  after(() => { for (const c of running) c.kill('SIGKILL'); world.close(); for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

  test('in with a signature: a cookie no script can read, the same employee on another device, in the look the wallet keeps', async () => {
    const w = wallet(), s = await serve(), a = new Browser(s, w); world.employees.set(w.address, employee({ ...Object.fromEntries('face skin hair colour eyes eyeColour brow nose age facial glasses hat build height outfit fabric trim boots walk idle mood'.split(' ').map((k) => [k, 0])), ...LOOK }));
    assert.equal((await a.post_('/ticket')).code, 401, 'not without'); assert.deepEqual((await a.post_('/pass')).m, { in: false }); const r = await a.sign(); assert.deepEqual([r.code, r.m], [200, { wallet: w.address }]); assert.match(a.set, /; Path=\/; HttpOnly; SameSite=Strict; Max-Age=604800$/); assert.deepEqual((await a.post_('/pass')).m, { in: true, wallet: w.address });
    await a.join({}, { hat: 4, hair: 0 }); assert.equal(a.heard.find((m) => m.type === 'welcome').permanent, true); const seen = a.actors.get(a.self).look; assert.deepEqual([seen.hat, seen.hair], [1, 3], "not what the browser said");
    const b = await (async () => { const x = new Browser(s, w); await x.sign(); return x.join(); })(); assert.ok(b.challenge, 'the same employee is here already'); assert.equal(rows(s.data, 'SELECT id FROM accounts').length, 1);
    assert.equal((await a.post_('/sign-out', { wallet: w.address })).code, 200); assert.ok(a.cookie); assert.equal((await a.post_('/ticket')).code, 401); await s.stop();
  });

  test('the secret for coming back is no pass: with another employee, or nobody, signed in on that browser it opens nothing; with the same one it does', async () => {
    const [w, v] = [wallet(), wallet()], s = await serve(), own = `127.0.0.1:${s.port}`;
    const back = (resume, cookie, more = {}) => new Promise((ok) => { const ws = new WebSocket(`ws://${own}/world`, { headers: { origin: `http://${own}`, ...(cookie && { cookie }) } }), heard = []; ws.on('open', () => ws.send(JSON.stringify({ type: 'hello', v: PROTOCOL, ...more, ...(resume && { resume }) }))); ws.on('message', (d) => { const m = JSON.parse(d); heard.push(m.type); if (m.type === 'session' || m.type === 'waiting') { ok({ secret: m.resume ?? m.wait, ws }); } }); ws.on('close', () => ok({ heard })); });
    const a = new Browser(s, w), t = await a.sign(); assert.equal(t.code, 200); const his = a.cookie, got = (await a.post_('/ticket')).m; assert.equal(got.wallet, w.address, 'whose ticket it is, to him'); assert.equal((await a.post_('/ticket', { visitor: true })).m.wallet, undefined);
    let { secret, ws } = await back(undefined, his, { ticket: got.ticket }); assert.ok(secret); ws.terminate(); await sleep(150);
    const b = new Browser(s, v); await b.sign(); assert.deepEqual((await back(secret, b.cookie)).heard, ['gone'], 'Bob'); assert.deepEqual((await back(secret)).heard, ['gone'], 'nobody');
    const again = await back(secret, his); assert.ok(again.secret, 'Alice herself, still: a refusal costs her nothing'); again.ws.terminate(); await sleep(150);
    await a.post_('/sign-out', { wallet: w.address }); assert.deepEqual((await back(again.secret, his)).heard, ['gone'], 'signed out');
    // The same for a spot in the queue; a visitor needs no pass for his own.
    const q = await back(undefined, b.cookie, { ticket: (await b.post_('/ticket')).m.ticket, queue: 'always' }); assert.ok(q.secret); q.ws.terminate(); await sleep(150);
    assert.deepEqual((await back(undefined, his, { wait: q.secret })).heard, ['gone']); const mine = await back(undefined, b.cookie, { ticket: (await b.post_('/ticket', { visitor: true })).m.ticket }); mine.ws.terminate(); await sleep(150); assert.ok((await back(mine.secret)).secret, 'a visitor'); await s.stop();
  });

  test('forged, swapped, replayed, for something else, or from another page: refused, and nobody is made', async () => {
    const [w, v] = [wallet(), wallet()], s = await serve(), a = new Browser(s, w), c = await a.asked(), good = w.sign(c.text);
    assert.deepEqual((await a.post_('/sign-in', { token: c.token, signature: v.sign(c.text) })).m, { why: 'forged' }); assert.equal((await a.post_('/sign-in', { token: c.token, signature: w.sign('something else') })).code, 401);
    for (const signature of ['0x', '0x' + '00'.repeat(65), '0x' + 'ff'.repeat(65), good.slice(0, -2) + '1d', good.slice(0, -2), 'nonsense']) assert.equal((await a.post_('/sign-in', { token: c.token, signature })).code, 401, signature.slice(0, 20));
    const b = new Browser(s, v), other = await b.asked(); assert.equal((await a.post_('/sign-in', { token: other.token, signature: w.sign(other.text) })).code, 401, "one's own signature under somebody else's request");
    for (const h of [{ origin: 'http://evil.example' }, { origin: '' }, { host: 'evil.example' }]) for (const p of ['/challenge', '/sign-in', '/forget', '/sign-out', '/pass', '/ticket']) assert.equal((await a.post_(p, {}, h)).code, 403, p);
    for (const [p, m] of [['/challenge', { wallet: 'x', for: 'in' }], ['/challenge', { wallet: w.address, for: 'pay' }], ['/challenge', {}], ['/sign-in', { token: c.token }], ['/sign-in', { token: 1, signature: good }], ['/ticket', { as: 'alice' }], ['/ticket', { visitor: 1 }], ['/pass', 'null']]) assert.equal((await a.post_(p, m)).code, 400, p + JSON.stringify(m)); assert.equal((await a.post_('/sign-in', 'x'.repeat(20_000)).catch(() => ({ code: 413 }))).code, 413);
    const l = `localhost:${s.port}`, there = (await a.post_('/challenge', { wallet: w.address, for: 'in' }, { host: l, origin: `http://${l}` })).m; assert.match(there.text, new RegExp(`^${l} wants`)); assert.equal((await a.post_('/sign-in', { token: there.token, signature: w.sign(there.text) })).code, 410, 'asked at another address');
    assert.equal(rows(s.data, 'SELECT id FROM accounts').length, 0); assert.equal((await a.post_('/sign-in', { token: c.token, signature: good })).code, 200); assert.deepEqual((await b.post_('/sign-in', { token: c.token, signature: good })).m, { why: 'late' }, 'seen by somebody and used again'); assert.equal(b.cookie, undefined); await s.stop();
  });

  test('a smart wallet that is on the chain; and the chain away: a clear answer, then it works', async () => {
    const s = await serve(), w = { address: '0x' + '5a'.repeat(20), sign: () => '0x' + '12'.repeat(200) }, a = new Browser(s, w), c = await a.asked(), { digest } = await import('./signer.mjs'); assert.equal((await a.post_('/sign-in', { token: c.token, signature: w.sign() })).code, 401); world.smart.set(w.address, new Set([digest(c.text)]));
    assert.equal((await a.post_('/sign-in', { token: c.token, signature: w.sign() })).code, 200); await s.stop();
    const far = await outside(), t = await serve({ from: far }); try { const o = new Browser(t, wallet()), b = new Browser(t, smart(far)), d = await b.asked(), signed = { token: d.token, signature: b.w.sign(d.text) }; far.down = true; const q = await o.asked(); assert.equal((await o.post_('/sign-in', { token: q.token, signature: o.w.sign(q.text) })).code, 200, 'an ordinary wallet needs no chain'); assert.deepEqual((await b.post_('/sign-in', signed)).m, { why: 'unsure' }); assert.equal(b.cookie, undefined); far.down = false; assert.equal((await b.post_('/sign-in', signed)).code, 200); far.down = true; assert.ok((await b.join()).pose, 'signed in, he needs no chain'); await t.stop(); } finally { far.close(); }
  });

  test('two players: nothing of a wallet, a pass or an employee number reaches the other, the log or the files', async () => {
    const [w, v] = [wallet(), wallet()], s = await serve(), a = new Browser(s, w), b = new Browser(s, v); await a.sign(); await b.sign(); await a.join(); await b.join(); const guest = await new Browser(s).join({ visitor: true }); assert.equal(guest.heard.find((m) => m.type === 'welcome').permanent, false); await a.toDoris(); await a.talk('Thanks', 'Idiot'); await sleep(500);
    const ids = rows(s.data, 'SELECT id FROM accounts').map((r) => r.id.slice(2)); assert.equal(ids.length, 2); const secret = a.cookie.split('=')[1].split('.')[0], lower = (x) => x.toLowerCase(), marks = [w.address.slice(2), v.address.slice(2), secret, ...ids];
    for (const [name, text] of [['another', b.raw.join()], ['a visitor', guest.raw.join()], ['himself', a.raw.join()], ['the log', s.said]]) for (const m of marks) assert.ok(!lower(text).includes(lower(m)), `${name}: ${m.slice(0, 8)}`);
    await s.stop(); for (const f of readdirSync(s.dir)) for (const m of [w.address.slice(2), v.address.slice(2), secret]) { const all = readFileSync(join(s.dir, f)); assert.ok(!all.includes(Buffer.from(m)) && !lower(all.toString('latin1')).includes(lower(m)) && !all.includes(Buffer.from(w.address.slice(2), 'hex')), f); } assert.equal(statSync(join(s.dir, 'wallets.key')).mode & 0o777, 0o600);
    assert.ok(!JSON.stringify(rows(s.data, 'SELECT * FROM people')).includes('visitor')); assert.equal(rows(s.data, 'SELECT * FROM accounts').length, 2, 'a visitor has none');
  });

  test('"forget me": gone from everything, out of the room, signed out everywhere; a stranger when he comes back, also after an older copy is put back', async () => {
    const [w, v] = [wallet(), wallet()], s = await serve(), a = new Browser(s, w), b = new Browser(s, v), other = new Browser(s, w); await a.sign(); await b.sign(); await other.sign(); await b.join(); await a.join(); await a.toDoris(); await a.talk('Idiot', "I'm having supper on my own"); const id = rows(s.data, `SELECT id FROM accounts JOIN people ON id = key WHERE data LIKE '%"doris"%'`).map((r) => r.id); assert.equal(id.length, 1);
    copyFileSync(s.data, join(s.dir, 'backup')); const f = await a.asked('forget'); assert.equal((await b.post_('/forget', { token: f.token, signature: v.sign(f.text) })).code, 409, 'not by somebody else'); assert.equal((await a.post_('/forget', { token: f.token, signature: v.sign(f.text) })).code, 401, 'nor with his signature'); const mine = await a.asked('in'); assert.equal((await a.post_('/forget', { token: mine.token, signature: w.sign(mine.text) })).code, 410, 'nor by a sign-in'); assert.equal(a.closed, undefined);
    assert.equal((await a.post_('/forget', { token: f.token, signature: w.sign(f.text) })).code, 200); assert.equal((await a.post_('/ticket')).code, 401, 'signed out'); await until(() => a.closed, 'out'); assert.equal(a.heard.at(-1).type, 'gone'); await until(() => ![...b.actors.values()].some((x) => x.kind === 'human' && x.id !== b.self), 'b sees him leave'); assert.equal(b.closed, undefined);
    const none = (data) => { for (const [t, c] of [['accounts', 'id'], ['passes', 'id'], ['people', 'key'], ['receipts', 'person'], ['witnesses', 'person']]) assert.deepEqual(rows(data, `SELECT ${c} FROM ${t} WHERE ${c} = '${id[0]}'`), [], t); }; none(s.data); assert.ok(!readFileSync(s.data, 'latin1').includes(id[0].slice(2)), 'not a trace in the file'); assert.equal((await other.post_('/ticket')).code, 401, 'his other device'); assert.equal((await a.post_('/forget', { token: f.token, signature: w.sign(f.text) })).code, 410); assert.equal((await b.post_('/ticket')).code, 200);
    // The list beside the world: who has the file can't find a wallet in it by trying them.
    const db = join(s.dir, 'erased.sqlite'), [{ secret }] = rows(db, 'SELECT secret FROM secret'), codes = rows(db, 'SELECT who FROM list').map((r) => r.who), code = (x) => createHmac('sha256', secret).update(x).digest('base64url'); assert.deepEqual(codes, [code(id[0])]); for (const x of [w.address, 'p:' + w.address, w.address.slice(2)]) assert.ok(!codes.includes(code(x)));
    await a.sign(); await a.join(); const now = rows(s.data, 'SELECT id FROM accounts').map((r) => r.id); assert.ok(!now.includes(id[0])); assert.equal(now.length, 2); await s.stop();
    copyFileSync(join(s.dir, 'backup'), s.data); assert.equal(rows(s.data, `SELECT id FROM accounts WHERE id = '${id[0]}'`).length, 1); const t = await serve({ dir: s.dir }); none(s.data); assert.equal((await Object.assign(new Browser(t, v), { cookie: b.cookie }).post_('/ticket')).code, 200, 'the other is still signed in, after a restart too'); const again = new Browser(t, w); await again.sign(); await again.join(); await again.toDoris(); const [line] = await again.talk('Are you still bringing your tray?'); assert.match(line, /haven’t got us down/); await t.stop();
  });

  test('who is kept in the file: a week on this browser, five browsers; whoever only signed in is gone after it, and from an older copy too once forgotten', async () => {
    const { openFile, SqliteStore } = load('world/server/sqlite.js'), { accountsIn } = load('world/server/keys.js'), { Erased, settle } = load('world/server/erased.js'), dir = mkdtempSync(join(tmpdir(), 'world-wallets-')); dirs.push(dir); const db = openFile(join(dir, 'w.sqlite')), list = new Erased(join(dir, 'erased.sqlite')); new SqliteStore(db, join(dir, 'w.sqlite'), list);
    const a = accountsIn(db, join(dir, 'wallets.key'), join(dir, 'w.passes')), w = '0x' + 'c3'.repeat(20), v = '0x' + 'd4'.repeat(20), one = a.open(w), two = a.open(v); assert.notEqual(one, two); assert.equal(a.open(w), one); a.admit(one, 'h', 1000, 0); assert.equal(a.pass('h', w, 999), one); assert.equal(a.pass('h', w, 1000), undefined, 'over'); assert.equal(a.pass('h', v, 1), undefined);
    for (let i = 0; i < 7; i++) a.admit(two, 'b' + i, 5000 + i, 0); assert.deepEqual(Array.from({ length: 7 }, (_, i) => !!a.pass('b' + i, v, 1)), [false, false, true, true, true, true, true]); assert.equal(a.pass('h', w, 1), one, "another's are left alone");
    { const at = () => readFileSync(join(dir, 'w.passes'), 'latin1'), same = () => accountsIn(db, join(dir, 'wallets.key'), join(dir, 'w.passes')), m = at(); a.end('nobody'); assert.equal(at(), m, 'nothing given up, no new mark'); same(); assert.equal(a.pass('b6', v, 1), two, 'opened again'); a.end('b2'); assert.notEqual(at(), m); same(); assert.equal(a.pass('b6', v, 1), two); assert.equal(a.pass('b2', v, 1), undefined);
      for (const wrong of [() => writeFileSync(join(dir, 'w.passes'), m), () => writeFileSync(join(dir, 'w.passes'), ''), () => rmSync(join(dir, 'w.passes'))]) { a.end('h'); a.admit(two, 'again', 9000, 0); a.admit(one, 'h', 1000, 0); wrong(); same(); assert.deepEqual([a.pass('again', v, 1), a.pass('h', w, 1), a.of(v)], [undefined, undefined, two], 'not the latest: everybody signs once, and is who he was'); } a.admit(two, 'b6', 5006, 0); a.admit(one, 'h', 1000, 0); }
    db.exec("INSERT INTO world (only_one, id, schema, revision, data) VALUES (1, 'local-x', 2, 1, '{}')"); list.add('local-x', ['p:' + two]); db.exec('BEGIN'); assert.equal(settle(db, list), true); db.exec('COMMIT'); assert.deepEqual([a.has(one), a.has(two), a.pass('b6', v, 1)], [true, false, undefined], 'an older copy with somebody in it who had signed in and no more');
    assert.deepEqual(a.tidy(999), []); assert.deepEqual(a.tidy(1000), ['p:' + one]); const kept = a.open(w); db.prepare("INSERT INTO people (key, world, revision, data) VALUES (?, 'local-x', 1, '{}')").run('p:' + kept); assert.deepEqual(a.tidy(1000), []); assert.equal(a.of(w), kept, 'whoever is remembered is not tidied away'); db.close();
  });

  test("another wallet's signature under \"forget me\" while signed in: refused, both are kept, and he is still signed in", async () => {
    const [w, v] = [wallet(), wallet()], s = await serve(), a = new Browser(s, w), b = new Browser(s, v); await a.sign(); await a.join(); const c = await a.post_('/challenge', { wallet: v.address, for: 'forget' }), r = await a.post_('/forget', { token: c.m.token, signature: v.sign(c.m.text) }); assert.deepEqual([r.code, r.m], [409, { why: 'other' }]); assert.ok(a.cookie, 'still signed in'); assert.equal((await a.post_('/ticket')).code, 200);
    await b.sign(); const d = await a.post_('/challenge', { wallet: v.address, for: 'forget' }); assert.equal((await a.post_('/forget', { token: d.m.token, signature: v.sign(d.m.text) })).code, 409); assert.equal(rows(s.data, 'SELECT id FROM accounts').length, 2); assert.equal((await b.post_('/ticket')).code, 200); assert.equal(a.closed, undefined); assert.equal((await a.sign('forget')).code, 200); assert.equal(rows(s.data, 'SELECT id FROM accounts').length, 1); await s.stop();
  });

  test('two tabs: the answer to "forget me" never takes away the sign-in another tab has made since', async () => {
    const [w, v] = [wallet(), wallet()], s = await serve(), a = new Browser(s, w), tab = new Browser(s, v); await a.sign(); tab.cookie = a.cookie; a.set = undefined; const old = a.cookie, [gone, now] = await Promise.all([a.sign('forget'), sleep(1).then(() => tab.sign())]); assert.equal(now.code, 200); assert.ok([200, 409].includes(gone.code)); assert.equal(a.set, undefined, 'no word about the cookie, whichever answer comes last'); assert.equal((await tab.post_('/ticket')).code, 200);
    if (gone.code === 409) { const alone = new Browser(s, w); assert.equal((await alone.sign('forget')).code, 200); } a.cookie = old; assert.equal((await a.post_('/ticket')).code, 401, 'the old one is worth nothing'); assert.deepEqual((await tab.post_('/pass', { clear: true })).m.in, true); assert.ok(tab.cookie, 'a good one is left alone'); await a.post_('/pass'); assert.equal(a.set, undefined); assert.deepEqual((await a.post_('/pass', { clear: true })).m, { in: false }); assert.match(a.set, /^gfi-pass=;.*Max-Age=0/); assert.equal((await a.post_('/pass', { clear: 1 })).code, 400); await s.stop();
  });

  test('an older copy put back: whoever only signed in, was tidied away and then forgotten stays forgotten; a pass that was given up stays given up', async () => {
    const [w, v] = [wallet(), wallet()]; let s = await serve(); const a = new Browser(s, w), b = new Browser(s, v), c = new Browser(s, v), again = async (put) => { await s.stop(); if (put) copyFileSync(join(s.dir, put), s.data); s = await serve({ dir: s.dir }); a.server = b.server = c.server = s; }; await a.sign(); await b.sign(); await b.join(); await b.toDoris(); await b.talk('Thanks'); b.ws.close(); await c.sign(); await again(); // (Doris knows b: he is kept)
    const [mine] = rows(s.data, 'SELECT id FROM accounts WHERE id NOT IN (SELECT key FROM people)').map((r) => r.id), was = a.cookie; assert.ok(mine); assert.equal((await a.post_('/ticket')).code, 200, 'a restart alone signs nobody out'); await s.stop(); copyFileSync(s.data, join(s.dir, 'backup')); await again(); assert.equal((await c.post_('/ticket')).code, 200);
    await a.post_('/sign-out', { wallet: w.address }); const out = b.cookie; await b.post_('/sign-out', { wallet: v.address }); await again(); assert.equal(rows(s.data, `SELECT id FROM accounts WHERE id = '${mine}'`).length, 0, 'tidied away'); assert.equal((await a.sign('forget')).code, 200); assert.equal((await c.post_('/ticket')).code, 200, 'the other device, through all that');
    await again('backup'); a.cookie = was; assert.equal((await a.post_('/ticket')).code, 401, 'forgotten: his old pass'); assert.equal(rows(s.data, `SELECT id FROM accounts WHERE id = '${mine}'`).length, 0, 'forgotten: his number'); b.cookie = out; assert.equal((await b.post_('/ticket')).code, 401, 'signed out: his old pass'); assert.equal(rows(s.data, 'SELECT id FROM accounts').length, 1, 'but he is still known');
    const id = rows(s.data, 'SELECT id FROM accounts')[0].id; assert.equal((await b.sign()).code, 200); assert.equal(rows(s.data, 'SELECT id FROM accounts')[0].id, id); await a.sign(); assert.ok(!rows(s.data, 'SELECT id FROM accounts').some((r) => r.id === mine)); await s.stop();
  });

  test('forgotten in the middle of a word with Doris: no late answer, nobody else is put out, and the next in line gets her', async () => {
    const [w, v] = [wallet(), wallet()], s = await serve(), a = new Browser(s, w), b = new Browser(s, v); await a.sign(); await b.sign(); await a.join(); await b.join(); await a.toDoris(); await b.toDoris(); a.send({ type: 'talk.request', visit: a.visit, npc: 'doris' }); const { conv } = await a.got('talk.grant'); b.send({ type: 'talk.request', visit: b.visit, npc: 'doris' }); await b.got('talk.place');
    const f = await a.asked('forget'), signature = w.sign(f.text); a.send({ type: 'talk.say', conv, turn: 1, text: 'Idiot', act: randomBytes(9).toString('hex') }); const said = await a.post_('/forget', { token: f.token, signature }); assert.equal(said.code, 200); await until(() => a.closed, 'out'); const n = a.raw.length; assert.equal(a.heard.at(-1).type, 'gone'); await sleep(3000);
    assert.equal(a.raw.length, n, 'nothing after that'); assert.equal(b.closed, undefined); assert.ok(!b.raw.join().includes('Idiot')); assert.equal(b.heard.filter((m) => ['talk.reply', 'gone', 'stale'].includes(m.type)).length, 0); const offer = await b.got('talk.offer'); b.send({ type: 'talk.accept', offer: offer.offer }); await b.got('talk.grant');
    for (const [t, c] of [['people', 'key'], ['receipts', 'person'], ['witnesses', 'person']]) assert.ok(!rows(s.data, `SELECT DISTINCT ${c} AS x FROM ${t}`).some(({ x }) => !rows(s.data, 'SELECT id FROM accounts').some((r) => r.id === x)), t); await a.sign(); await a.join(); assert.ok(a.pose, 'somebody new'); await s.stop();
  });

  test('forgotten while in the line for a place, or never having come in; and asked for twice', async () => {
    const s = await serve(), all = []; for (let i = 0; i < 16; i++) all.push(await new Browser(s).join({ visitor: true })); const w = wallet(), a = new Browser(s, w); await a.sign(); const { m } = await a.post_('/ticket'), own = `127.0.0.1:${s.port}`, ws = new WebSocket(`ws://${own}/world`, { headers: { origin: `http://${own}`, cookie: a.cookie } }), heard = []; let closed; ws.on('message', (d) => heard.push(JSON.parse(d))); ws.on('close', (c) => { closed = c; }); await new Promise((ok) => ws.once('open', ok)); ws.send(JSON.stringify({ type: 'hello', v: PROTOCOL, ticket: m.ticket, queue: 'full' })); await until(() => heard.some((x) => x.type === 'queue'), 'waiting');
    assert.equal((await a.sign('forget')).code, 200); await until(() => closed, 'out of the line'); assert.equal(heard.at(-1).type, 'gone'); all[0].ws.send('{"type":"leave"}'); await sleep(500); const next = await new Browser(s).join({ visitor: true }); assert.ok(next.pose, 'the place is free'); assert.equal((await a.sign('forget')).code, 200, 'nothing is kept of him'); assert.equal(rows(s.data, 'SELECT * FROM accounts').length, 0);
    const one = new Browser(s, wallet()); await one.sign(); const codes = (await Promise.all([one.sign('forget'), one.sign('forget')])).map((r) => r.code).sort(); assert.equal(codes[0], 200); assert.ok([409, 410, 503].includes(codes[1]), `${codes[1]}`); assert.equal(rows(s.data, 'SELECT * FROM accounts').length, 0); await s.stop();
  });

  test('the key to the codes: lost, another or damaged, the server does not start and touches nothing; without either way in, neither', async () => {
    const s = await serve(), a = new Browser(s, wallet()); await a.sign(); await a.join(); await s.stop(); const key = join(s.dir, 'wallets.key'), was = readFileSync(key), file = readFileSync(s.data); renameSync(key, key + '.away'); const no = async (re) => { const t = await serve({ dir: s.dir }); assert.equal(await t.ended, 1); assert.match(t.said, re); assert.deepEqual(rows(s.data, 'SELECT id FROM accounts').length, 1); }; await no(/key to the wallet codes is missing/); assert.ok(!readdirSync(s.dir).includes('wallets.key'));
    writeFileSync(key, randomBytes(32).toString('base64url')); await no(/not the key/); writeFileSync(key, ''); await no(/not the key/); writeFileSync(key, was); void file; const t = await serve({ dir: s.dir }); assert.ok(t.port); await t.stop(); const neither = await serve({ how: '--port=0' }); assert.equal(await neither.ended, 1); assert.match(neither.said, /Say how people sign in/);
  });
});
