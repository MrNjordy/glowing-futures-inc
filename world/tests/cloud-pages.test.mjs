// The trial site as an invited employee sees it: real pages in hidden Brave, on the server in Cloudflare's simulator, by its own
// address and with its own cookies. And the website by itself, when its worker or the shared bunker isn't there.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import { extname, join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { DESK, PHONE, SITE as BUILD, sleep } from './browsers.mjs';
import { bundle, Cloud, CODE, HOST, root, SITE } from './cloud.mjs';
import { outside, wallet } from './signer.mjs';

const { chromium } = createRequire(new URL('../../bunker/package.json', import.meta.url))('playwright'), { ONLY: only, SHOTS } = process.env;
const brave = (args = []) => chromium.launch({ executablePath: process.env.BROWSER || '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser', ignoreDefaultArgs: ['--headless', '--headless=old'], args: ['--headless=new', '--no-first-run', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', ...args] });
const until = async (f, what, ms = 30_000) => { const end = Date.now() + ms; let got; for (;;) { try { got = await f(); if (got) return got; } catch (e) { got = e.message; } if (Date.now() > end) throw new Error(`never: ${what} (${got})`); await sleep(60); } };
const INIT = (at) => { if (window !== window.top) return; window.__texts = []; window.GFWallet = { address: () => at, open() {}, send: () => new Promise(() => {}), sign: async (t) => { window.__texts.push(t); return window.__sign(t); } }; addEventListener('DOMContentLoaded', () => setTimeout(() => window.dispatchEvent(new CustomEvent('wallet-change', { detail: { address: at, chainId: 4663 } })), 300)); };
const frame = (p) => p.frames().find((f) => f !== p.mainFrame() && /\/bunker\//.test(f.url())), notice = (p) => p.evaluate(() => { const n = document.getElementById('bk-place'); return !n || n.hidden ? '' : n.textContent; });
const together = (p) => until(() => frame(p)?.evaluate(() => { const s = window.__bunker, w = window.__world; return !!s && !!w && !s.entering && !s.hold && w.session.phase === 'here' && w.session.whole && { self: w.session.self, room: s.room.id, others: s.crew.guests.size }; }), 'in the shared bunker').catch(async (e) => { throw new Error(`${e.message} | ${await notice(p).catch(() => '')} | ${p.errors}`); });
const alone = (p) => until(() => frame(p)?.evaluate(() => { const s = window.__bunker; return !!s && !window.__world && !!window.__own && !s.entering && !s.hold; }), 'in his own bunker', 45_000).catch(async (e) => { throw new Error(`${e.message} | ${await notice(p).catch(() => '')} | ${p.errors}`); });
const press = (p, text) => p.locator('#bk-place button', { hasText: text }).click(), clean = (p) => assert.deepEqual(p.errors.filter((e) => !/Analytics SDK/.test(e)), []), shot = (p, name) => SHOTS && p.screenshot({ path: `${SHOTS}/cloud-${name}.png` });
const fits = (p, sel) => p.evaluate((s) => [...document.querySelectorAll(s)].filter((e) => e.getClientRects().length).every((e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight && e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); }), sel);

let chain;
/** `f` gets the server and a way to open a page on it. */
const about = (name, o, f) => test(name, { skip: only && !new RegExp(only).test(name) && 'not asked for', timeout: 150_000 }, async () => {
  // (The page asks the chain for prices as well: nobody answers that here.)
  const out = async (q) => { if (q.url !== 'https://chain.test/') return undefined; const body = await q.text(); if (!body.includes('"eth_call"') || body.startsWith('[')) return undefined; return (await fetch(chain.url, { method: 'POST', body })).json(); };
  const c = new Cloud({ outside: out, ...o }), all = [];
  try {
    await c.start();
    await f(c, async (w, { size = DESK, path = '/invite#' + CODE, ctx, before } = {}) => {
      if (!ctx) { const b = await brave([`--host-resolver-rules=MAP ${HOST}:443 127.0.0.1:${c.port}`]); all.push(b); ctx = await b.newContext({ ...size, ignoreHTTPSErrors: true }); await ctx.route((u) => u.hostname !== HOST, (q) => q.abort()); await ctx.route(/assets\/wallet\/wallet\.js/, (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.dispatchEvent(new Event("wallet-ready"));' })); }
      const p = await ctx.newPage(); p.setDefaultTimeout(15_000); if (before) await p.addInitScript(before); Object.assign(p, { ctx, errors: [] }); p.on('pageerror', (e) => p.errors.push(e.stack.split('\n').slice(0, 3).join(' < '))); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::|WebSocket connection/.test(m.text())) p.errors.push(m.text()); });
      await p.addInitScript(`(${INIT})(${JSON.stringify(w?.address ?? null)})`); if (w) await p.exposeFunction('__sign', (t) => w.sign(t)); await p.goto(SITE + path, { waitUntil: 'commit' }); return p;
    });
  } finally { for (const b of all) await b.close().catch(() => {}); await c.close(); }
});
/** Listens at the very end of all a page's sound. */
const EARS = () => { const was = AudioNode.prototype.connect; window.__ears = []; AudioNode.prototype.connect = function (to, ...r) { if (to instanceof AudioDestinationNode) { const e = this.context.createAnalyser(); e.fftSize = 8192; was.call(this, e); window.__ears.push(e); } return was.call(this, to, ...r); }; };
const heard = (p) => frame(p).evaluate(() => window.__ears.some((e) => { const d = new Float32Array(e.fftSize); e.getFloatTimeDomainData(d); return e.context.state === 'running' && d.some((v) => Math.abs(v) > 0.002); }));
const enter = async (p) => { await p.waitForURL(SITE + '/'); await p.waitForFunction(() => !!document.getElementById('bunker')); await p.evaluate(() => { location.hash = '#bunker'; }); };

describe('the trial site, in real pages', { concurrency: 2, skip: !BUILD && 'set WORLD_SITE to the shared build' }, () => {
  before(async () => { bundle({ build: BUILD }); chain = await outside(); });
  after(() => chain.close());

  about('nobody without a link; with it, straight to the website and never the code in sight; in, a restart of the server, and "Forget me"', {}, async (c, open) => {
    const w = wallet(), p = await open(w, { path: '/' }); await p.waitForSelector('main p'); assert.match(await p.innerText('main'), /^Invited employees only\. This door opens with a personal link from Management\. The bunker at glowingfutures\.xyz is open to everyone\. ☢️$/); assert.ok(await p.evaluate(() => document.querySelector('img').naturalWidth > 0)); await shot(p, 'door');
    await p.goto(SITE + '/invite#' + 'x'.repeat(43)); await until(() => p.url() === SITE + '/invite', 'gone from the address bar'); await sleep(500); assert.equal(p.url(), SITE + '/invite'); await p.goto('about:blank'); await p.goto(SITE + '/invite#' + CODE); await enter(p); assert.ok(!(await p.evaluate(() => document.cookie + location.href)).includes(CODE));
    await until(async () => /Welcome to the shared bunker/.test(await notice(p)), 'the door of the bunker'); assert.deepEqual(await p.evaluate(() => window.__texts), []); await press(p, 'Sign in'); const me = await together(p); assert.match((await p.evaluate(() => window.__texts))[0], /^trial\.glowingfutures\.xyz wants you to sign in with your Ethereum account:\n0x[\s\S]*URI: https:\/\/trial\.glowingfutures\.xyz/); await shot(p, 'in');
    const cookies = await p.ctx.cookies(); assert.deepEqual(cookies.map((k) => k.name).sort(), ['__Host-gfi-door', '__Host-gfi-pass']); for (const k of cookies) assert.deepEqual([k.secure, k.httpOnly, k.path, k.domain], [true, true, '/', HOST]); assert.equal(await p.evaluate(() => document.cookie), '');
    await p.reload(); await p.evaluate(() => { location.hash = '#bunker'; }); await together(p); await c.restart(); await sleep(500); assert.equal((await together(p)).room, me.room); assert.equal((await p.evaluate(() => window.__texts)).length, 0, 'known without signing again');
    await p.click('#bk-desk-btn'); await p.click('#dk-keep'); await p.waitForSelector('#bk-keep[open]'); const kept = await p.innerText('.bk-keep-text'); for (const line of [/After "Forget me" one code stays, so an old copy can't bring you back\./, /Backups: we keep daily copies for 7 days\./, /Your internet address: we use it for a short time/, /Our log notes connections and faults for 7 days/, /During the trial, a second cookie remembers your invitation for 30 days\./]) assert.match(kept, line); assert.ok(await fits(p, '#bk-keep button')); await shot(p, 'keep');
    await p.click('#bk-keep-f'); await p.click('#bk-forget-y'); await until(async () => /You've been forgotten/.test(await p.evaluate(() => document.body.innerText)), 'forgotten'); assert.deepEqual((await p.ctx.cookies()).map((k) => k.name), ['__Host-gfi-door']); clean(p); assert.equal((await c.keeper({ do: 'status' })).apart.erased, 1); await c.stop(); assert.deepEqual(c.sql('World', 'SELECT * FROM accounts'), []);
  });

  about('a phone and a desktop see each other; what we keep can be read and closed on a small screen', {}, async (c, open) => {
    const p = await open(undefined, { size: PHONE }), q = await open(undefined); await Promise.all([p, q].map(async (x) => { await enter(x); await until(async () => /Welcome to the shared/.test(await notice(x)), 'the door'); }));
    await press(p, 'What we keep'); await p.waitForSelector('#bk-keep[open]'); assert.ok(await fits(p, '#bk-keep button')); assert.ok(await p.evaluate(() => { const t = document.querySelector('.bk-keep-text'); t.scrollTop = 1e6; const last = t.lastElementChild.getBoundingClientRect(), r = t.getBoundingClientRect(); return document.documentElement.scrollWidth <= innerWidth && last.bottom <= r.bottom + 1; }), 'to the last line'); await shot(p, 'keep-phone'); await p.click('#bk-keep-x');
    await Promise.all([p, q].map((x) => press(x, 'Look around'))); await together(p); await together(q); await until(async () => (await together(p)).others === 1 && (await together(q)).others === 1, 'each other'); await shot(p, 'phone'); clean(p); clean(q);
  });

  about('there is sound: from the start, not while another page of the website is up, and off when he says so', {}, async (c, open) => {
    const p = await open(undefined, { before: EARS }); await enter(p); await until(async () => /Welcome to the shared/.test(await notice(p)), 'the door'); await press(p, 'Look around'); await together(p); const f = frame(p); await f.click('#game', { position: { x: 640, y: 420 } });
    await until(() => heard(p), 'something is heard'); assert.equal(await f.innerText('#sound'), 'SOUND ON'); assert.ok(await f.isVisible('#music') && await f.isVisible('#environment'));
    await p.evaluate(() => { location.hash = '#home'; }); await until(async () => !(await heard(p)), 'quiet on another page'); await p.evaluate(() => { location.hash = '#bunker'; }); await until(() => heard(p), 'heard again');
    await f.click('#sound'); await until(async () => !(await heard(p)), 'off'); assert.equal(await f.innerText('#sound'), 'SOUND OFF'); clean(p);
  });

  about('he stops: for everybody when the website shows another page in the middle of a step, and on a Mac when a key is let go under ⌘', {}, async (c, open) => {
    const [p, q] = await Promise.all([open(undefined), open(undefined)]); await Promise.all([p, q].map(async (x) => { await enter(x); await until(async () => /Welcome to the shared/.test(await notice(x)), 'the door'); await press(x, 'Look around'); }));
    const { self } = await together(p); await together(q); await until(async () => (await together(q)).others === 1, 'each other'); await frame(p).evaluate(() => window.focus()); await p.locator('#bunker iframe').focus();
    const seen = () => frame(q).evaluate((id) => window.__world.session.actors.get(id)?.moving, self), at = () => frame(p).evaluate(() => { const { x, y } = window.__bunker.pos; return `${x} ${y}`; }), still = async () => { const was = await at(); await sleep(300); return was === await at(); };
    await p.keyboard.down('s'); await until(seen, 'he walks'); await p.evaluate(() => { location.hash = '#home'; }); await until(async () => (await seen()) === false, 'he stands, for the other one too', 5000); await p.keyboard.up('s');
    await p.evaluate(() => { location.hash = '#bunker'; }); await sleep(500); await p.locator('#bunker iframe').focus(); assert.ok(await still(), 'back, he stands');
    // (The browser never says that the first key was let go.)
    await p.keyboard.down('w'); await until(async () => !(await still()), 'he walks'); await p.keyboard.down('Meta'); await until(still, 'he stands'); await p.keyboard.down('a'); await p.keyboard.up('Meta'); await sleep(200); assert.ok(await still(), '⌘A is no step'); await until(async () => (await seen()) === false, 'for the other one too'); clean(p); clean(q);
  });

  about('the map: how many are where, while one looks, and who switches himself off is in the total alone, also after a reload', {}, async (c, open) => {
    const p = await open(undefined, { size: PHONE }), q = await open(undefined), inn = async (x) => { await enter(x); await until(async () => /Welcome to the shared/.test(await notice(x)), 'the door'); await press(x, 'Look around'); await together(x); };
    const map = (x) => frame(x).evaluate(() => { const w = (s) => document.querySelector('#map-view ' + s); return { open: !document.getElementById('map-view').hidden, total: w('.people .total')?.textContent, me: w('.people .show')?.textContent, note: w('.people .note')?.textContent, who: [...document.querySelectorAll('#map-view .who:not([hidden])')].map((e) => `${e.dataset.room} ${e.textContent} ${e.title}`) }; });
    const shows = (x, total, who, what) => until(async () => { const m = await map(x); return m.total === total && JSON.stringify(m.who) === JSON.stringify(who); }, what, 8000).catch(async (e) => { throw new Error(`${e.message} ${JSON.stringify(await map(x))}`); });
    await Promise.all([p, q].map(inn)); await frame(p).click('#map-btn'); await frame(q).click('#map-btn'); for (const x of [p, q]) await shows(x, '2 PEOPLE IN THE BUNKER', ['lobby 2 2 people here'], 'both, in the lobby'); await shot(p, 'map-phone'); await shot(q, 'map');
    for (const [x, name] of [[p, 'phone'], [q, 'desk']]) assert.ok(await frame(x).evaluate(() => { const r = document.querySelector('#map-view .show').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.height >= (innerWidth < 500 ? 44 : 20) && document.querySelector('#map-view .sheet').scrollWidth <= innerWidth; }), name);
    await frame(q).click('#map-view .show'); await shows(p, '2 PEOPLE IN THE BUNKER', ['lobby 1 1 person here'], 'one of them isn\'t to be found'); const off = await map(q); assert.deepEqual([off.me, off.note, off.open], ['SHOW ME ON THE MAP: OFF', 'ONLY THE TOTAL COUNTS YOU', true]); await shot(q, 'map-off');
    await q.reload(); await q.evaluate(() => { location.hash = '#bunker'; }); await together(q); await frame(q).click('#map-btn'); await shows(q, '2 PEOPLE IN THE BUNKER', ['lobby 1 1 person here'], 'still off'); assert.equal((await map(q)).me, 'SHOW ME ON THE MAP: OFF');
    // A click on a room goes there, as ever, and the other map says so.
    await frame(q).click('#map-view .show'); await shows(p, '2 PEOPLE IN THE BUNKER', ['lobby 2 2 people here'], 'on again'); await frame(q).locator('#map-view button.place', { hasText: 'MINE' }).first().click(); await until(async () => (await together(q)).room === 'mine', 'in the mine');
    await until(async () => { const m = await map(p); return m.who.length === 2 && m.who.includes('mine 1 1 person here') && m.who.includes('lobby 1 1 person here'); }, 'one in each', 8000); await shot(p, 'map-two'); await frame(p).click('#map-view .show'); await until(async () => /OFF/.test((await map(p)).me), 'off on the phone, too'); await shot(p, 'map-phone-off'); clean(p); clean(q);
  });

  about('the shared bunker doesn\'t open: the website is all there, and everybody has their own', { vars: { WALLETS_KEY: 'x' } }, async (c, open) => {
    const p = await open(undefined); await enter(p); await until(async () => { const n = await notice(p); if (/Look around/.test(n)) await press(p, 'Look around'); return frame(p)?.evaluate(() => !!window.__own); }, 'his own', 45_000); await alone(p); assert.ok(c.log.some((x) => x.type === 'shut')); await shot(p, 'shut'); clean(p);
  });

  about('it has had enough for today while somebody is in: he goes on in his own', { vars: { DAILY: { worker: 1e6, requests: 1, written: 1e6, account: 1e6 } } }, async (c, open) => {
    const p = await open(undefined); await enter(p); await until(async () => /Look around/.test(await notice(p)), 'the door'); await press(p, 'Look around'); await alone(p); await until(() => c.log.some((x) => x.type === 'enough-for-today'), 'closed for today'); clean(p);
  });

  // Pages without its worker: the files, and index.html for whatever isn't one (Cloudflare's own way with a site that has no 404 page).
  test('the website itself, its worker gone: every page and the bunker still work, and its answers are nobody\'s mistake for data', { skip: (only && !/worker gone/.test(only)) || !existsSync(join(root, 'website/bunker/index.html')), timeout: 120_000 }, async () => {
    const site = join(root, 'website'), KIND = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' }, asked = [];
    const s = http.createServer((q, r) => { const path = decodeURIComponent(new URL(q.url, 'http://x').pathname); asked.push(`${q.method} ${path}`); if (q.method !== 'GET' && q.method !== 'HEAD') { r.writeHead(405); r.end(); return; } let f = join(site, path); if (path.startsWith('/_') || !f.startsWith(site)) f = ''; if (f && existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html'); if (f && !existsSync(f) && existsSync(f + '.html')) f += '.html'; if (!f || !existsSync(f)) f = join(site, 'index.html'); r.writeHead(200, { 'content-type': KIND[extname(f)] ?? 'application/octet-stream' }); r.end(readFileSync(f)); });
    await new Promise((ok) => s.listen(0, '127.0.0.1', ok)); const b = await brave(); try {
      const at = `http://127.0.0.1:${s.address().port}`, ctx = await b.newContext(DESK), p = await ctx.newPage(); p.setDefaultTimeout(15_000); p.errors = []; await ctx.route((u) => u.hostname !== '127.0.0.1', (q) => q.abort()); p.on('pageerror', (e) => p.errors.push(e.stack.split('\n').slice(0, 3).join(' < ')));
      await p.addInitScript(`(${INIT})(${JSON.stringify(wallet().address)})`); await p.goto(at + '/'); await p.waitForFunction(() => !!document.getElementById('bunker')); await until(() => ['GET /prices', 'GET /fund', 'POST /rpc', 'GET /employee'].every((x) => asked.includes(x)), 'asked as ever'); await sleep(1500); assert.doesNotMatch(await p.evaluate(() => document.body.innerText), /<!DOCTYPE|undefined|NaN/);
      await p.evaluate(() => { location.hash = '#bunker'; }); await until(() => frame(p)?.evaluate(() => { const c = document.querySelector('canvas'); return !!c && c.width > 0 && !!window.__bunker && !window.__bunker.entering; }), 'the bunker'); await shot(p, 'website'); await p.goto(at + '/bonds'); await until(() => p.evaluate(() => !document.getElementById('v-reactor').hidden), 'the Reactor tab, by the page itself'); await p.goto(at + '/whitepaper'); assert.match(await p.title(), /./); clean(p);
    } finally { await b.close(); s.close(); s.closeAllConnections(); }
  });
});
