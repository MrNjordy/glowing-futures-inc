// Talking to Doris in real pages (hidden Brave), with the buttons and keys a player has. Run as
// two-browsers.test.mjs is; SHOTS=<folder> keeps pictures, WORLD_SOLO=<ordinary build> adds the solo game.
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { Case, DESK, inside, PHONE, SITE, sleep } from './browsers.mjs';
import { count, load, out, sqlite, store, UTC, World } from './harness-more.mjs';

const only = process.env.ONLY, SOLO = process.env.WORLD_SOLO, PANEL = 'dialog.morale:not(.desk-note)', SLIP = 'dialog.desk-note';
const shot = (p, name) => (process.env.SHOTS ? p.screenshot({ path: `${process.env.SHOTS}/${name}.png` }) : undefined);
const wait = (p, f, arg, ms = 15_000) => p.waitForFunction(f, arg, { timeout: ms, polling: 20 });
const at = (p, what, ms) => wait(p, (a) => window.__world.session.doris.now.at === a, what, ms), now = (p) => p.evaluate(() => window.__world.session.doris.now);
/** `prepare`: something about the server or its world first. */
const case_ = (name, f, prepare) => test(name, { skip: only && !new RegExp(only).test(name) && 'not asked for', timeout: 110_000 }, async () => {
  const c = new Case(); try { c.dir = mkdtempSync(join(tmpdir(), 'world-page-')); await c.start(prepare?.(c)); await f(c); } finally { await c.close(); } });
/** All that ever came down a page's line, and all it ever sent. */
const listen = (p) => { p.wire = []; p.sent = []; p.on('websocket', (w) => { w.on('framereceived', (f) => p.wire.push(String(f.payload))); w.on('framesent', (f) => p.sent.push(String(f.payload))); }); };
const saves = (p) => p.evaluate(() => JSON.stringify([Object.entries(localStorage).sort(), Object.keys(sessionStorage).sort()]));
const open = async (c, as, o = {}) => { const p = await c.open(as, { ...o, heard: listen }); await inside(p); p.kept = await saves(p); return p; };
const near = async (p, x, y) => { await wait(p, ([x, y]) => window.__bunker.walkTo({ x, y }), [x, y]); await wait(p, ([x, y]) => Math.hypot(window.__bunker.here.x - x, window.__bunker.here.y - y) < 0.4, [x, y]); await sleep(300); };
/** As a click on her does. */
const click = (p) => wait(p, () => { const { interact: i } = window.__bunker, e = i.list.find((e) => e.name === 'Doris' && e.available()); if (e) i.activate(e); return !!e; });
const log = (p) => p.evaluate((s) => [...document.querySelectorAll(s + ' p')].map((e) => [e.className === 'visitor' ? 'he' : 'she', e.getAttribute('aria-label') ?? e.textContent]), PANEL);
const answered = (p, n) => wait(p, ([s, n]) => { const l = [...document.querySelectorAll(s + ' p')]; return l.length === n && !/One moment/.test(l.at(-1).textContent) && !document.querySelector(s + ' nav button').disabled; }, [PANEL, n]);
/** Typed and sent with Enter. */
const ask = async (p, text) => { const had = (await log(p)).length; await p.click(PANEL + ' input'); await p.keyboard.type(text); await p.keyboard.press('Enter'); await answered(p, had + 2); return (await log(p)).at(-1)[1]; };
const slip = (p, text, ms = 15_000) => p.locator(SLIP, { hasText: text }).waitFor({ timeout: ms }), press = (p, label) => p.click(`${SLIP} button:text-is("${label}")`), done = (p) => p.click(PANEL + ' header button');
/** Gone by the next frames, and it stays gone. */
const none = async (p, s) => { await p.locator(s).first().waitFor({ state: 'detached', timeout: 1000 }).catch(() => {}); await sleep(100); assert.equal(await p.locator(s).count(), 0, s); }, lines = (p) => p.wire.map((t) => JSON.parse(t)).filter((m) => m.type.startsWith('talk.')), sent = (p, type) => p.sent.filter((t) => t.includes(`"type":"talk.${type}"`)).length;
const map = async (p, name) => { await p.click('#map-btn'); await p.click(`#map-view button.place:has-text("${name}")`); };
const start = async (p) => { await click(p); await p.waitForSelector(PANEL); }, clean = (...pages) => { for (const p of pages) assert.deepEqual(p.errors, []); };
/** All of it on the screen, and big enough for a thumb. */
const fits = async (p, s) => { await p.evaluate((s) => Promise.all(document.querySelector(s).getAnimations().map((a) => a.finished)), s); const r = await p.evaluate((s) => { const box = (e) => { const { left, top, right, bottom, height } = e.getBoundingClientRect(); return { left, top, right, bottom, height, name: e.textContent.slice(0, 20) || e.tagName }; }; const d = document.querySelector(s); return { w: innerWidth, h: innerHeight, all: [d, ...d.querySelectorAll('button, input')].filter((e) => e.offsetParent !== null || e === d).map(box) }; }, s);
  for (const b of r.all) assert.ok(b.left >= -1 && b.top >= -1 && b.right <= r.w + 1 && b.bottom <= r.h + 1, `${s} ${JSON.stringify(b)} in ${r.w}×${r.h}`); return r; };

describe('talking to Doris, one page at a time', { concurrency: 2, skip: !SITE && 'set WORLD_SITE to the shared build' }, () => {
  case_('keys: a question, a draft kept through a cut, no key let through, Escape, and the game has the keys back', async (c) => {
    const p = await open(c, 'alice'); await near(p, 5, 9.3); await start(p); assert.equal(await p.evaluate(() => document.activeElement?.tagName), 'INPUT'); assert.equal((await log(p)).length, 1);
    assert.match(await ask(p, 'Who’s Kevin?'), /fern/, 'her own rules, not the solo game\'s'); await p.click(PANEL + ' input'); await p.keyboard.type('was wed'); const stood = await p.evaluate(() => ({ ...window.__bunker.here }));
    p.line.off = true; p.line.cut(); await slip(p, 'Please hold'); assert.equal(await p.locator(SLIP + ' button').count(), 0); await p.keyboard.type('XYZ'); await p.keyboard.press('Enter'); await p.keyboard.press('Escape'); await sleep(300); assert.equal(await p.locator(PANEL).count(), 1); await slip(p, 'Please hold'); await shot(p, 'hold');
    p.line.off = false; await p.locator(SLIP).waitFor({ state: 'detached', timeout: 14_000 }); assert.equal(await p.inputValue(PANEL + ' input'), 'was wed', 'the draft as it was'); assert.equal(await p.evaluate(() => document.activeElement?.tagName), 'INPUT', 'and he goes on typing'); assert.equal((await log(p)).length, 3);
    await p.keyboard.press('Enter'); await answered(p, 5); assert.deepEqual(await p.evaluate(() => ({ ...window.__bunker.here })), stood, 'no letter moved him'); await p.keyboard.press('Escape'); await none(p, PANEL); await at(p, 'none'); assert.equal(sent(p, 'end'), 1); await none(p, SLIP);
    await p.keyboard.down('d'); await sleep(500); await p.keyboard.up('d'); assert.notDeepEqual(await p.evaluate(() => ({ ...window.__bunker.here })), stood, 'the keys are the game\'s again'); clean(p); assert.equal(await saves(p), p.kept);
  });

  case_('a boundary, and her last word can be read before it goes', async (c) => {
    const p = await open(c, 'alice'); await near(p, 5, 9.3); await start(p); const no = await ask(p, 'What did you see up there?'); assert.match(no, /don’t want to talk/); const had = await log(p);
    await p.keyboard.type('please'); await p.keyboard.press('Enter'); await slip(p, 'I did say no. Good afternoon.'); await none(p, PANEL); await sleep(1500); await slip(p, 'Good afternoon'); await shot(p, 'last-word'); assert.equal(await p.evaluate(() => document.activeElement?.textContent), 'Done'); await p.keyboard.press('Enter'); await none(p, SLIP);
    await start(p); assert.equal((await log(p)).length, 1, 'nothing of the last one'); assert.ok(!(await log(p)).some(([, x]) => had.slice(1).some(([, y]) => x === y))); await done(p); clean(p);
  });

  case_('an answer that never comes: Retry, and it counts once', async (c) => {
    const p = await open(c, 'alice'); await near(p, 5, 9.3); await start(p); await p.evaluate(() => { const { doris } = window.__world.session, hear = doris.hear.bind(doris); let once = true; doris.hear = (m) => { if (m.type === 'talk.reply' && once) { once = false; hear({ type: 'talk.stalled', conv: m.conv, turn: m.turn }); return; } hear(m); }; });
    await p.keyboard.type('Who’s Kevin?'); await p.keyboard.press('Enter'); await slip(p, 'The line went quiet'); await shot(p, 'quiet'); await p.keyboard.press('Enter'); await answered(p, 3); await none(p, SLIP); assert.deepEqual((await log(p)).map(([who]) => who), ['she', 'he', 'she']); assert.match((await log(p)).at(-1)[1], /fern/); assert.equal(sent(p, 'say'), 2);
    assert.match(await ask(p, 'thanks'), /welcome/); await done(p); clean(p);
  });

  case_('a reload, one with a question under way, and the server starting again: never two of her, and he can always ask', async (c) => {
    const p = await open(c, 'alice', { line: { delay: 150 } }); await near(p, 5, 9.3); await start(p); await ask(p, 'Who’s Kevin?'); const { conv } = await now(p);
    await p.reload(); await inside(p); await p.waitForSelector(PANEL); assert.equal((await now(p)).conv, conv, 'the same conversation'); assert.equal((await log(p)).length, 0, 'an empty panel'); assert.match(await ask(p, 'hello'), /window/);
    await p.click(PANEL + ' input'); await p.keyboard.type('Staff news'); await p.keyboard.press('Enter'); await sleep(20); await p.reload(); await inside(p); await p.waitForSelector(PANEL); await sleep(500); await none(p, SLIP); assert.ok((await log(p)).length <= 1); assert.match(await ask(p, 'Who’s Kevin?'), /fern/, 'asked afresh');
    const { port, data } = c; await c.kill('SIGTERM'); await slip(p, 'Please hold'); await c.start({ data, port }); await wait(p, () => window.__world.session.phase === 'here', undefined, 20_000); await at(p, 'none'); await none(p, PANEL); await none(p, SLIP);
    await near(p, 5, 9.3); await wait(p, () => window.__world.desk.home, undefined, 60_000); await start(p); assert.match(await ask(p, 'Who’s Kevin?'), /fern/, 'her rules after a restart too'); await done(p); clean(p); assert.equal(await saves(p), p.kept);
  });

  /** Too little room for the whole game, as with a phone's keyboard up. */
  for (const [name, size, small] of [['portrait', PHONE, { width: 390, height: 430 }], ['landscape', { ...PHONE, viewport: { width: 780, height: 390 } }, { width: 780, height: 200 }], ['a computer, with less movement', { ...DESK, reducedMotion: 'reduce' }]])
    case_(`it fits: ${name}`, async (c) => {
      const [p, q] = await Promise.all([open(c, 'alice', { ...size, size }), open(c, 'bob')]), tag = name.split(',')[0].replace(/ /g, '-'); await Promise.all([near(p, 4.9, 9.3), near(q, 5.6, 9.2)]);
      await start(q); await click(p); await slip(p, 'first in line'); const w = await fits(p, SLIP); assert.ok(w.all.slice(1).every((b) => b.height >= 43.5)); await shot(p, `${tag}-waiting`); await done(q); await slip(p, 'Doris is free'); await fits(p, SLIP); await shot(p, `${tag}-offer`);
      await press(p, 'Talk now'); await p.waitForSelector(PANEL); await fits(p, PANEL); if (name.includes('less')) assert.equal(await p.locator(PANEL + ' p.typing').count(), 0, 'her words are there at once');
      await p.click(PANEL + ' nav button:nth-child(3)'); await answered(p, 3); await sleep(1500); await shot(p, `${tag}-talk`);
      if (small) { await p.setViewportSize(small); await p.click(PANEL + ' input'); await sleep(500); await fits(p, PANEL); await shot(p, `${tag}-keyboard`); await p.keyboard.type('thanks'); await p.keyboard.press('Enter'); await answered(p, 5); await p.setViewportSize(size.viewport); await sleep(300); await fits(p, PANEL); }
      await done(p); await at(p, 'none'); clean(p, q);
    });

  test('the ordinary game has its own Doris, and none of the desk', { skip: !SOLO ? 'set WORLD_SOLO to the ordinary build' : only && !/ordinary/.test(only) && 'not asked for', timeout: 60_000 }, async () => {
    const c = new Case(); try { await c.start({ site: SOLO }); const p = await c.open('alice'); await p.waitForFunction(() => window.__bunker && !window.__bunker.entering, undefined, { timeout: 30_000 }); await p.evaluate(() => window.__bunker.walkTo({ x: 5, y: 9.3 })); await sleep(2500);
      await start(p); await ask(p, 'Who’s Kevin?'); await ask(p, 'thanks'); assert.equal((await log(p)).length, 5); await none(p, SLIP); await p.keyboard.press('Escape'); await none(p, PANEL); assert.equal(await p.evaluate(() => typeof window.__world), 'undefined'); clean(p); } finally { await c.close(); }
  });
});

/** A world just before she goes on her rounds. */
const leaving = (c) => {
  const data = join(c.dir, 'world.sqlite'), run = (kept, until) => { const w = World.open(kept, { ids: count('local-') }); let i = 0; do { i++; w.pass(i * 100 + 0.5, UTC + i * 100); } while (!until(i, w)); return [i, w]; };
  let was = true; const [n] = run(new store.MemoryStore(), (i, w) => { assert.ok(i < 100_000); const home = !!w.frame('lobby').actors.find((x) => x.id === 'doris')?.home, left = was && !home; was = home; return left; }), { openFile, SqliteStore } = sqlite(), db = openFile(data);
  const [, w] = run(new SqliteStore(db), (i) => i >= n - 80); assert.ok(w.close()); db.close(); return { data };
};
/** The same server, with twelve seconds for five minutes. */
const hurried = (c) => { const dir = join(c.dir, 'built'); cpSync(out, dir, { recursive: true }); const f = join(dir, 'world/core/desk.js'), was = readFileSync(f, 'utf8'), is = was.replace('clock_1.seconds)(300)', 'clock_1.seconds)(12)'); assert.notEqual(is, was); writeFileSync(f, is); return { build: dir }; };

describe('talking to Doris, two people', { concurrency: 2, skip: !SITE && 'set WORLD_SITE to the shared build' }, () => {
  case_('waiting, leaving, passing, letting it go by, and saying yes twice', async (c) => {
    const [a, b] = await Promise.all([open(c, 'alice'), open(c, 'bob', { size: PHONE, line: { delay: 100, jitter: 60 } })]); await Promise.all([near(a, 4.9, 9.3), near(b, 5.6, 9.2)]); await start(a);
    await click(b); await slip(b, 'You’re first in line.'); await none(b, PANEL); await press(b, 'Leave line'); await at(b, 'none'); await none(b, SLIP); await click(b); await slip(b, 'first in line'); await done(a); await none(a, PANEL); await slip(b, 'Doris is free. Talk now?'); await none(b, PANEL);
    assert.match(await b.locator(SLIP + ' time').textContent(), /^\d+ s$/); assert.equal(await b.evaluate(() => document.activeElement?.textContent), 'Talk now'); await b.keyboard.press('Escape'); await at(b, 'none'); assert.equal(sent(b, 'pass'), 1); await none(b, SLIP);
    await start(a); await click(b); await slip(b, 'first in line'); await done(a); await slip(b, 'Talk now?'); await slip(b, 'Your turn has passed.', 13_000); assert.equal((await now(b)).why, 'expired'); await press(b, 'Done'); await none(b, SLIP);
    await start(a); await click(b); await slip(b, 'first in line'); await done(a); await slip(b, 'Talk now?'); const had = sent(b, 'accept'); await b.evaluate((s) => { const x = document.querySelector(s + ' button'); x.click(); x.click(); }, SLIP); await b.keyboard.press('Enter'); await b.waitForSelector(PANEL); await sleep(500); assert.equal(sent(b, 'accept'), had + 1); assert.equal(await b.locator(PANEL).count(), 1); await none(b, SLIP); await done(b); await sleep(500); assert.ok(!(await a.evaluate(() => window.__world.session.actors.get('doris')?.busy))); clean(a, b);
  });

  case_('nobody else gets a word of it: through joining, a resync, doors, the line, his own turn and another tab', async (c) => {
    const HERS = 'zebra crossing', a = await open(c, 'alice'), b = await open(c, 'bob'); await Promise.all([near(a, 4.9, 9.3), near(b, 5.6, 9.2)]); await start(a); const { conv } = await now(a), secret = [`"conv":${conv}`, HERS, 'quokka'];
    const say = async (text) => { const got = await ask(a, text); if (!secret.includes(got)) secret.push(got); }; const said = await log(a); await say(`${HERS} up there, the trip`); await say(`quokka, supper alone again`);
    // Bob: a second picture of the room, out and in, and in the line behind her.
    await b.evaluate(() => { window.__world.session.whole = false; }); await wait(b, () => window.__world.session.whole); assert.equal(b.sent.filter((t) => t.includes('"resync"')).length, 1); await map(b, 'MINE SHAFT'); await inside(b, 'mine'); await say('Who’s Kevin?'); await sleep(2600); await b.evaluate(() => history.back()); await inside(b, 'lobby'); await b.reload(); await inside(b); await near(b, 5.6, 9.2); await click(b); await slip(b, 'first in line');
    // Carol comes in while they talk, and Bob's place goes to another tab of his.
    const d = await open(c, 'carol'); await say('Where’s the Mine?'); const b2 = await b.ctx.newPage(); b2.errors = []; b2.on('pageerror', (e) => b2.errors.push(e.message)); listen(b2); await b2.goto(b.url_); await wait(b2, () => /already on shift/.test(document.getElementById('line')?.innerText ?? '')); await b2.evaluate(() => document.querySelector('#line button').click()); await inside(b2); await slip(b2, 'first in line'); await none(b, SLIP);
    const texts = (p) => p.evaluate(() => document.documentElement.outerHTML + JSON.stringify([Object.entries(localStorage), Object.entries(sessionStorage)]) + JSON.stringify(window.__world.session.doris.now)), check = async (when) => { for (const [p, who] of [[b, 'bob'], [b2, 'bob again'], [d, 'carol']]) { const all = p.wire.join('\n') + p.sent.join('\n') + (await texts(p)); for (const x of secret) assert.ok(!all.includes(x), `${who} has “${x}” ${when}`); } };
    assert.ok(b.wire.length > 50 && b2.wire.length > 5 && d.wire.length > 5, `${[b, b2, d].map((p) => p.wire.length)}`); for (const x of secret) assert.ok((a.wire.join('\n') + a.sent.join('\n')).includes(x), `hers: ${x}`); await check('while they talk');
    // Alice moves to another tab too: her panel there is empty, and the old one shows nothing.
    const a2 = await a.ctx.newPage(); a2.errors = []; a2.on('pageerror', (e) => a2.errors.push(e.message)); listen(a2); await a2.goto(a.url_); await wait(a2, () => /already on shift/.test(document.getElementById('line')?.innerText ?? '')); await a2.evaluate(() => document.querySelector('#line button').click()); await inside(a2); await a2.waitForSelector(PANEL); await none(a, PANEL); assert.equal((await log(a2)).length, 0); assert.equal((await now(a2)).conv, conv);
    await ask(a2, 'thanks'); await done(a2); await slip(b2, 'Doris is free'); await press(b2, 'Talk now'); await b2.waitForSelector(PANEL); assert.equal((await log(b2)).length, 1); assert.match(await ask(b2, 'What did Alice say?'), /ask them/); await check('after his own turn'); await done(b2);
    // What is kept, and the server's own log, before and after it starts again.
    const kept = () => { const all = readdirSync(c.dir).filter((f) => f.startsWith('world.sqlite')).map((f) => readFileSync(join(c.dir, f))).join('\n') + JSON.stringify(c.log); for (const x of secret) assert.ok(!all.includes(x), `kept: ${x}`); }; kept(); const { port, data } = c; await c.kill('SIGTERM'); kept(); await c.start({ data, port }); await wait(b2, () => window.__world.session.phase === 'here', undefined, 20_000); await sleep(1000); kept(); await check('after a restart'); assert.ok(said.length); clean(a, a2, b, b2, d);
  });

  /** Private lines nobody could have made up, in a file beside the world. */
  const own = (c) => { const { LINES } = load('world/character/words.js'), lines = join(c.dir, 'lines.json'); writeFileSync(lines, JSON.stringify({ version: 1, lines: Object.fromEntries(LINES.map((id) => [id, `Quite between us, ${id}.`])) })); return { lines }; };
  case_('two profiles: she remembers Alice on another one after a restart, Bob finds no trace of it, and once erased she is a stranger, whatever is put back', async (c) => {
    const SUPPER = 'I’m having supper on my own', NOTES = /supper-alone|hearsay|resentment|familiarity|Quite between us|mock-/, BOBS = ['What did Alice say?', 'Do you know Alice?', 'Hello', SUPPER, 'Yes please'];
    const all = async (p) => p.wire.join('\n') + p.sent.join('\n') + (await p.evaluate(async () => document.documentElement.outerHTML + JSON.stringify([Object.entries(localStorage), Object.entries(sessionStorage), document.cookie, await indexedDB.databases(), await caches.keys()])));
    const bob = async () => { const b = await open(c, 'bob', { size: PHONE }); await near(b, 5.6, 9.2); await start(b); const got = [(await log(b))[0][1]]; for (const w of BOBS) got.push(await ask(b, w)); await done(b); assert.ok(!NOTES.test(await all(b)), 'a trace of her'); assert.equal(await saves(b), b.kept); clean(b); await b.browser.close(); return got; };
    // Bob before anybody ever spoke to her.
    const before = join(c.dir, 'fresh'); await c.kill('SIGTERM'); cpSync(c.data, before); const again = async () => { const { port, data } = c; await c.start({ port, data }); }; await again(); const fresh = await bob(); await c.kill('SIGTERM'); cpSync(before, c.data); await again();
    const a = await open(c, 'alice'); await near(a, 4.9, 9.3); await start(a); assert.equal(await ask(a, SUPPER), 'Would you like company?'); assert.match(await ask(a, 'Yes please'), /tray/); await ask(a, 'Idiot'); await done(a); clean(a); await a.browser.close(); await c.kill('SIGTERM'); const backup = join(c.dir, 'backup'); cpSync(c.data, backup); await again();
    const a2 = await open(c, 'alice'); await near(a2, 4.9, 9.3); await start(a2); assert.equal(await ask(a2, 'Hello'), 'Yes? What do you need?'); assert.equal(await ask(a2, 'Are you still bringing your tray?'), 'Yes, I remember our arrangement.'); await done(a2); assert.equal(await saves(a2), a2.kept); await shot(a2, 'remembered');
    assert.deepEqual(await bob(), fresh, 'Bob, with her still in the room'); clean(a2); await a2.browser.close();
    await c.kill('SIGTERM'); assert.equal(await c.erase('alice'), 0); cpSync(backup, c.data); await again();
    const a3 = await open(c, 'alice'); await near(a3, 4.9, 9.3); await start(a3); assert.match(await ask(a3, 'Hello'), /window/); assert.match(await ask(a3, 'Are you still bringing your tray?'), /haven’t got us down for supper/); await done(a3); clean(a3); await a3.browser.close(); assert.deepEqual(await bob(), fresh, 'and once she is erased');
    assert.ok(!/Quite between us|mock-|supper/.test(JSON.stringify(c.log)));
  }, own);

  case_('Alice erased by the command while Bob talks to Doris: his panel stays, and his next word is answered', async (c) => {
    const a = await open(c, 'alice'); await near(a, 4.9, 9.3); await start(a); await ask(a, 'Idiot'); await done(a); const b = await open(c, 'bob'); await near(b, 5.6, 9.2); await start(b); await ask(b, 'Hello'); await b.click(PANEL + ' input'); await b.keyboard.type('Tha');
    assert.equal(await c.erase('alice'), 0); await wait(b, () => window.__world && true); await sleep(600); assert.equal(await b.inputValue(PANEL + ' input'), 'Tha', 'what he was typing'); await b.keyboard.type('nks'); await b.keyboard.press('Enter'); await answered(b, 5); assert.equal((await log(b)).at(-1)[1], 'You’re very welcome.'); await none(b, SLIP);
    assert.ok(!b.wire.some((t) => /"type":"(stale|gone|resumed|session)"/.test(t) && !t.includes('"session"'))); assert.equal(b.wire.filter((t) => t.includes('"type":"session"')).length, 1, 'one line all along'); await done(b); assert.ok(a.wire.some((t) => t.includes('"type":"gone"'))); assert.ok(!c.log.some((e) => ['tick-failed', 'reloaded'].includes(e.type))); clean(b); await shot(a, 'erased');
  });

  case_('five minutes with somebody waiting: her line, then the next one', async (c) => {
    const [a, b] = await Promise.all([open(c, 'alice'), open(c, 'bob')]); await Promise.all([near(a, 4.9, 9.3), near(b, 5.6, 9.2)]); await start(a); await click(b); await slip(b, 'first in line'); await slip(a, 'I’d better give somebody else a turn.', 20_000); await none(a, PANEL); await shot(a, 'five-minutes'); await slip(b, 'Doris is free'); assert.ok(!b.wire.join('').includes('having you to myself')); await b.keyboard.press('Enter'); await b.waitForSelector(PANEL); await press(a, 'Done'); await none(a, SLIP); await done(b); clean(a, b);
  }, hurried);

  case_('on her rounds: she stops for him, looks at him, and goes on afterwards', async (c) => {
    const [a, b] = await Promise.all([open(c, 'alice'), open(c, 'bob')]); await wait(a, () => window.__world.desk.home === false && window.__bunker.crew.walker?.at && window.__world.session.actors.get('doris'), undefined, 60_000);
    assert.equal(await a.evaluate(() => window.__bunker.interact.list.filter((e) => e.name === 'Doris' && e.available()).length), 1, 'one of her'); await click(a); await a.waitForSelector(PANEL, { timeout: 30_000 }); const far = await a.evaluate(() => { const { x, y } = window.__world.session.actors.get('doris'), h = window.__bunker.here; return Math.hypot(x - h.x, y - h.y); }); assert.ok(far <= 3, `${far}`);
    const where = () => a.evaluate(() => { const { x, y, moving, busy } = window.__world.session.actors.get('doris'); return { x, y, moving, busy }; }); await sleep(600); const one = await where(); assert.ok(one.busy && !one.moving); assert.match(await ask(a, 'Who’s Kevin?'), /fern/); await sleep(1500); assert.deepEqual(await where(), one, 'she stays'); await shot(a, 'rounds'); await done(a); await wait(a, () => { const d = window.__world.session.actors.get('doris'); return !d || d.moving; }, undefined, 30_000); clean(a, b);
  }, leaving);
});
