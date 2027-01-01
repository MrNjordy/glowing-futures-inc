// Finding, making and growing things, in real pages (hidden Brave): by mouse, by key and by thumb, and what the others see of it.
// Run as two-browsers.test.mjs is. SHOTS keeps pictures.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { Case, inside, PHONE, SITE, sleep, state } from './browsers.mjs';
import { load } from './harness-more.mjs';
import { owning } from './owning.mjs';

const { LYING, BENCH, TUB, REACH } = load('bunker/src/crafting/places.js'), { LIES, RECIPES, DAYS, BED } = load('bunker/src/crafting/numbers.js'), { SEATS } = load('world/core/seats.js'), { ONLY: only, SHOTS } = process.env;
const TODAY = () => Math.floor(Date.now() / 86_400_000), SIDE = { ...PHONE, viewport: { width: 844, height: 390 } };
const until = async (f, what, ms = 12_000) => { let v; for (const end = Date.now() + ms; ;) { v = await f(); if (v) return v; assert.ok(Date.now() < end, 'never: ' + what); await sleep(50); } };
const about = (name, f) => test(name, { skip: only && !new RegExp(only).test(name) && 'not asked for' }, async () => { const c = new Case(); try { await c.start(); await f(c); } finally { await c.close(); } });
const shot = (p, n) => SHOTS && p.screenshot({ path: `${SHOTS}/craft-${n}.png` });
const clean = (...pages) => { for (const p of pages) assert.deepEqual(p.errors, []); };
const use = (p, name) => until(() => p.evaluate((name) => { const s = window.__bunker, e = s.interact.list.find((x) => x.name === name); if (e) s.interact.activate(e); return !!e; }, name), name);
const verb = (p, name) => p.evaluate((name) => { const e = window.__bunker.interact.list.find((x) => x.name === name); return e && (typeof e.prompt === 'function' ? e.prompt() : e.prompt); }, name);
const things = (p) => p.evaluate(() => window.__world.session.homes.things);
const salvage = (p) => until(() => p.evaluate(() => window.__world.session.homes.salvage), 'what lies there');
/** What is put away. (The page only asks once the inventory is opened.) */
const kept = async (p) => { if (!(await things(p))) { await p.evaluate(() => document.getElementById('things-btn').click()); await until(() => things(p), 'the inventory'); await p.evaluate(() => document.querySelector('#things-view .hm-x').click()); } return (await things(p)).all; };
const pieces = (p) => p.evaluate(() => window.__world.session.homes.view?.pieces ?? []);
const words = (p, view) => p.locator('#' + view).innerText();
const reads = (p, view, w) => until(async () => await p.locator('#' + view).isVisible() && w.test(await words(p, view)), `${view}: ${w}`).catch(async (e) => { throw new Error(`${e.message}\n${JSON.stringify(await state(p))}\n${await words(p, view)}`); });
const to = (p, id) => p.evaluate((id) => { history.replaceState({ room: id }, '', '?room=' + id); window.dispatchEvent(new PopStateEvent('popstate', { state: { room: id } })); }, id).then(() => inside(p, id, 15_000));
/** A finger on the page: from now on it knows it's a phone. */
const finger = async (p) => { await p.touchscreen.tap(200, 260); await until(() => p.evaluate(() => document.documentElement.classList.contains('small')), 'a phone'); await p.evaluate(() => { const s = window.__bunker; s.path = []; }); };
const bright = (p) => p.waitForFunction(() => document.querySelector('#bench-view .bench')?.classList.contains('now'), undefined, { polling: 'raf', timeout: 12_000 });
/** One good blow, the `n`th: a lamp that went by because the computer was busy is waited for again, as anybody would. */
const blow = async (p, n, strike = (p) => p.keyboard.press(' ')) => { for (let i = 0; i < 12; i++) { await bright(p); await strike(p); await sleep(40); const [w, stage] = await p.evaluate(() => [document.querySelector('#bench-view .bench .note')?.textContent, document.getElementById('bench-view').dataset.stage]); if (stage === 'made' || /Almost/.test(w) || w.startsWith(`${n} of`)) return; } throw new Error(`never: blow ${n}`); };
/** Everything inside the window can be reached: nothing sticks out at its side, and what is asked for is on the screen. */
const fits = (p, view, ...needed) => p.evaluate(([view, needed]) => {
  const v = document.getElementById(view), sheet = v.querySelector('.hm-sheet').getBoundingClientRect(), wrong = [];
  if (sheet.left < -1 || sheet.right > innerWidth + 1 || sheet.top < -1 || sheet.bottom > innerHeight + 1) wrong.push('the window');
  for (const e of v.querySelectorAll('button, .words, .mat, .recipe, .chosen')) { const b = e.getBoundingClientRect(); if (b.width && (b.left < sheet.left - 1 || b.right > sheet.right + 1)) wrong.push(`${e.className}: ${e.textContent.slice(0, 20)} sticks out`); if (b.width && !e.matches('.card') && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline') wrong.push(`${e.className}: ${e.textContent.slice(0, 20)} is cut`); }
  for (const e of v.querySelectorAll('.card .cm')) { const r = document.createRange(); r.selectNodeContents(e); const b = r.getBoundingClientRect(), q = e.closest('.card').getBoundingClientRect(); if (b.width && (b.left < q.left || b.right > q.right)) wrong.push(`${e.textContent} is wider than its card`); }
  const tabs = [...v.querySelectorAll('.tab')].map((e) => Math.round(e.getBoundingClientRect().top)); if (new Set(tabs).size > 1) wrong.push('the tabs are on two lines');
  for (const q of needed) { const b = v.querySelector(q)?.getBoundingClientRect(), shows = v.querySelector('.hm-in').getBoundingClientRect(); if (!b?.width || b.top < sheet.top || b.bottom > Math.min(innerHeight, shows.bottom) + 1) wrong.push(`${q} is not in view`); }
  return wrong;
}, [view, needed]);
const made = (more) => ({ have: { planks: 20, scrap: 20, glass: 20, moss: 20 }, days: 9, day: TODAY() - 1, got: [0], found: 4, ...more });

describe('finding, making and growing, in the page', { concurrency: 2, skip: !SITE && 'set WORLD_SITE to the shared build' }, () => {
  about('there is a way to every place where something can lie, and nothing stands on it', async (c) => {
    await Promise.all(Object.entries(LYING).map(async ([room, all], i) => {
      await sleep(i * 400); const p = await c.open('p' + i, { path: 'room=' + room }); await inside(p, room);
      const bad = await p.evaluate((all) => { const s = window.__bunker, from = { ...s.here }; return all.filter(([x, y]) => { if (Math.hypot(x - from.x, y - from.y) < 1.2) return false; const path = s.findPath(x, y), end = path.at(-1); return !end || Math.hypot(end.x - x, end.y - y) > 0.9; }).map(String); }, all);
      assert.deepEqual(bad, [], room); clean(p);
    }));
  });

  about('all of the first day: each picked up once, by key and by click, into the inventory; nobody else sees any of it', async (c) => {
    const [a, b, v] = await Promise.all([c.open('alice', { path: 'room=mine' }), c.open('bob', { path: 'room=mine' }), c.open(undefined, { path: 'room=mine' })]); await Promise.all([inside(a, 'mine'), inside(b, 'mine'), inside(v, 'mine')]);
    const at = (p) => p.evaluate(() => (window.__world.session.homes.salvage?.here ?? []).map((f) => `${f.x},${f.y}`)); await until(async () => (await at(a)).length === DAYS[0][1], 'the scrap'); assert.notDeepEqual(await at(a), await at(b)); assert.deepEqual(await at(v), []); assert.equal(await v.evaluate(() => window.__bunker.interact.list.filter((e) => e.name === 'Scrap').length), 0);
    let total = 0; const rooms = { mine: 'Scrap', rail: 'Planks', hydroponics: 'Glow-moss', cooling: 'Glass' };
    for (const [room, name] of Object.entries(rooms)) {
      if (room !== 'mine') await to(a, room); const n = DAYS[0][Object.keys(LIES).findIndex((m) => LIES[m] === room)]; await until(async () => (await salvage(a)).here.length === n, `${n} in ${room}`);
      for (let i = 0; i < n; i++) { total++;
        // The first of them as one does it: up to it on foot, and E. (A line that stalls for a moment stops everybody where they are, on a busy computer too: then he goes on.) The others by a click on it.
        if (total === 1) { const [f] = (await salvage(a)).here; await until(() => a.evaluate(({ x, y }) => { const s = window.__bunker, h = s.here; if (s.path.length) return false; if (Math.hypot(h.x - x, h.y - y) < 0.8) return true; s.walkTo({ x, y }); return false; }, f), 'there', 20_000); await sleep(150); await a.keyboard.press('e'); }
        else await use(a, name);
        await until(async () => { const s = await salvage(a); return Object.values(s.have).reduce((p, q) => p + q, 0) === total && s.here.length === n - i - 1; }, `number ${total}`, 25_000); if (i === 0) { await until(() => a.evaluate((w) => [...document.querySelectorAll('.salvaged:not([hidden])')].some((e) => e.textContent.includes(w)), `+1 ${name}`), 'said'); await shot(a, `found-${room}`); }
      }
    }
    assert.equal(total, 6); await a.locator('#things-btn').click(); await a.locator('#things-view .tab', { hasText: 'Salvage' }).click(); await reads(a, 'things-view', /found everything for today/); await reads(a, 'things-view', /4 recipes to find/); await shot(a, 'all-found');
    assert.deepEqual((await salvage(a)).have, { planks: 2, scrap: 1, glass: 1, moss: 2 }); await a.goto(a.url_); await inside(a, 'mine'); assert.equal((await salvage(a)).here.length, 0); clean(a, b, v);
  });

  about('a recipe lies in its room until it is found, and is there to be made then', async (c) => {
    await owning(c, (h) => { h.craft = { have: { scrap: 7, glass: 1 }, days: 1, day: TODAY() - 1, got: [0] }; }); const a = await c.open('alice', { path: 'room=workshop' }); await inside(a, 'workshop');
    await use(a, 'Workbench'); await reads(a, 'bench-view', /4 recipes to find/); assert.doesNotMatch(await words(a, 'bench-view'), /Hazmat Locker/); await a.locator('#bench-view .hm-x').click();
    await to(a, 'cooling'); await until(async () => (await salvage(a)).here.some((f) => f.what === 'recipe'), 'the recipe'); await sleep(300); await shot(a, 'recipe'); await use(a, 'Recipe'); await until(() => a.evaluate(() => [...document.querySelectorAll('.salvaged:not([hidden])')].some((e) => /Recipe: Hazmat Locker/.test(e.textContent))), 'said', 25_000); await shot(a, 'recipe-found'); assert.equal((await salvage(a)).found, 1);
    await to(a, 'workshop'); await sleep(400); await shot(a, 'recipe-on-the-wall'); await use(a, 'Workbench'); await reads(a, 'bench-view', /Hazmat Locker[\s\S]*3 recipes to find/); await a.locator('#bench-view .recipe', { hasText: 'Hazmat Locker' }).click(); assert.ok(await a.locator('#bench-view .hm-go').isEnabled()); clean(a);
  });

  for (const [how, size, strike] of [
    ['with Space', undefined, (p) => p.keyboard.press(' ')],
    ['with Space, for whoever wants little movement', { viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' }, (p) => p.keyboard.press(' ')],
    ['with the mouse', undefined, async (p) => { const b = await p.locator('#bench-view .strike').boundingBox(); await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2); }],
    ['with a thumb', PHONE, async (p) => { const b = await p.locator('#bench-view .strike').boundingBox(); await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); }],
    ['with a thumb, the phone on its side', SIDE, async (p) => { const b = await p.locator('#bench-view .strike').boundingBox(); await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); }],
  ]) about(`hammered together ${how}, without sound: a blow too early and a missed lamp cost nothing, and it is made once`, async (c) => {
    await owning(c, (h) => { h.craft = { have: { planks: 6, scrap: 2 }, days: 2, day: TODAY() - 1, got: [0] }; }); const a = await c.open('alice', { path: 'room=workshop', ...(size && { size }) }); await inside(a, 'workshop'); if (size?.hasTouch) await finger(a); const before = (await kept(a)).length; const press = (q, o) => (size?.hasTouch ? a.locator(q, o).tap() : a.locator(q, o).click()), name = how.replace(/\W+/g, '-');
    await use(a, 'Workbench'); await reads(a, 'bench-view', /Crate Table[\s\S]*only used at the last blow/); await sleep(200); assert.deepEqual(await fits(a, 'bench-view', '.chosen', '.hm-go'), []); await shot(a, `choose-${name}`);
    await press('#bench-view .hm-go'); await until(() => a.locator('#bench-view .strike').isVisible(), 'the hammer'); await until(async () => { if (/Too early/.test(await words(a, 'bench-view'))) return true; await strike(a); await sleep(30); return false; }, 'too early'); assert.deepEqual(await fits(a, 'bench-view', '.bench canvas', '.strike'), []);
    // The first lamp was struck at too early. One is struck; the next goes by; then the others, and what is dark comes round again.
    await blow(a, 1, strike); await reads(a, 'bench-view', /1 of 4/); await shot(a, `hammer-${name}`); const lamp = () => a.evaluate(() => document.querySelector('#bench-view .bench').classList.contains('now')); await until(async () => !(await lamp()), 'dark'); await bright(a); await until(async () => !(await lamp()), 'missed'); await reads(a, 'bench-view', /Missed\. That lamp comes round again/); assert.deepEqual((await salvage(a)).have, { planks: 6, scrap: 2 });
    for (const n of [2, 3, 4]) { await until(async () => !(await lamp()), 'dark'); await blow(a, n, strike); }
    await reads(a, 'bench-view', /Made[\s\S]*Crate Table[\s\S]*in your inventory/i); await sleep(150); assert.deepEqual(await fits(a, 'bench-view', '.hm-go'), []); await shot(a, `made-${name}`); const t = await kept(a); assert.equal(t.length, before + 1); assert.deepEqual(t.filter((q) => q.what === 'crate').map((q) => q.plate), [undefined], 'no plate: there was a mistake in it'); assert.deepEqual((await salvage(a)).have, { planks: 1, scrap: 1 }); assert.deepEqual(await a.locator('#bench-view .acts button').allInnerTexts().then((t) => t.map((w) => w.trim())), ['Go to my room', 'Make something else']);
    await press('#bench-view button', { hasText: 'Make something else' }); await reads(a, 'bench-view', /Not enough yet/); assert.ok(await a.locator('#bench-view .hm-go').isDisabled()); clean(a);
  });

  about('the Workshop: in by the door where the rails end, and out again; his own materials on the shelves and his own recipes on the wall, and each leads to them', async (c) => {
    await owning(c, (h) => { h.craft = { have: { planks: 13, scrap: 5, glass: 1 }, days: 5, day: TODAY() - 1, got: [0], found: 2 }; }); const [a, b] = await Promise.all([c.open('alice', { path: 'room=mine' }), c.open('bob', { path: 'room=workshop' })]); await Promise.all([inside(a, 'mine'), inside(b, 'workshop')]);
    assert.ok(!(await a.evaluate(() => window.__bunker.interact.list.some((e) => e.name === 'Workbench'))), 'not in the Mine any more'); const walk = async (x, y) => { await until(() => a.evaluate(([x, y]) => { const s = window.__bunker, h = s.here; if (s.path.length) return false; if (Math.hypot(h.x - x, h.y - y) < 0.5) return true; s.walkTo({ x, y }); return false; }, [x, y]), `at ${x}, ${y}`, 25_000); };
    await walk(16.9, 9.95); await sleep(300); await shot(a, 'mine-door'); await use(a, 'Workshop'); await inside(a, 'workshop', 25_000); await sleep(900); const drawn = (p) => p.evaluate(() => { const { has, known } = window.__bunker.content.inner ?? window.__bunker.content; return [has, known]; }); await until(async () => (await salvage(a)).have.planks === 13, 'his'); assert.deepEqual(await drawn(a), ['[13,5,1,0]', 'true 2']); assert.deepEqual(await drawn(b), ['[0,0,0,0]', 'true 0'], 'and nobody else sees them'); await shot(a, 'workshop'); await shot(b, 'workshop-first-day');
    for (const name of ['Shelves', 'Recipes']) { await use(a, name); await reads(a, 'things-view', /Mushroom Lamp[\s\S]*Mine Cart Sofa|Hazmat Locker/); await a.locator('#things-view .hm-x').click(); await sleep(250); await shot(a, 'at-the-' + name.toLowerCase()); }
    await use(a, 'Mine Shaft'); await inside(a, 'mine', 25_000); assert.equal(await a.evaluate(() => window.__bunker.here.x > 15), true); clean(a, b);
  });

  about('without a mistake it has the maker\'s plate, and whoever stands beside it sees that; with one it has none, and another costs as much again', async (c) => {
    await owning(c, (h) => { h.things.all = h.things.all.filter((t) => t.what === 'bunk'); h.as = 'standard'; h.craft = { have: { planks: 45, scrap: 9 }, days: 2, day: TODAY() - 1, got: [0] }; }); const [a, b] = await Promise.all([c.open('alice', { path: 'room=workshop' }), c.open('bob', { path: 'room=home-1' })]); await Promise.all([inside(a, 'workshop'), inside(b, 'home-1')]); await kept(a); await use(a, 'Workbench');
    const crates = async () => (await things(a)).all.filter((t) => t.what === 'crate'), left = (n) => ({ planks: 45 - 5 * n, scrap: 9 - n }), start = async () => { await a.locator('#bench-view .hm-go').click(); await until(() => a.locator('#bench-view .strike').isVisible(), 'the hammer'); }, finish = async () => { for (const n of [1, 2, 3, 4]) { if (n === 2 && !made) await shot(a, 'hammer-mistake'); await blow(a, n); } await until(() => a.evaluate(() => document.getElementById('bench-view').dataset.stage === 'made'), 'made'); made++; }; let made = 0;
    await start(); await until(async () => { if (/Too early/.test(await words(a, 'bench-view'))) return true; await a.keyboard.press(' '); await sleep(30); return false; }, 'a mistake'); await finish(); await sleep(150); await shot(a, 'plate-not'); assert.equal(await a.locator('#bench-view .pic .plated').count(), 0); assert.deepEqual((await crates()).map((t) => !!t.plate), [false]); assert.deepEqual((await salvage(a)).have, left(1));
    // As often as it takes: on a busy computer a lamp goes by now and then. Each time it is a new one, and costs as much.
    while (!(await a.locator('#bench-view .pic .plated').count())) { assert.ok(made < 8, 'never without a mistake'); await a.locator('#bench-view button', { hasText: 'Make something else' }).click(); await start(); await finish(); await sleep(100); assert.equal((await crates()).length, made); assert.deepEqual((await salvage(a)).have, made < 9 ? left(made) : {}); }
    await reads(a, 'bench-view', /Made[\s\S]*with the maker’s plate on it/i); await shot(a, 'plate-made'); const all = await crates(); assert.deepEqual(all.map((t) => !!t.plate), all.map((_, i) => i === all.length - 1), 'the last one, and none of those before it');
    await a.locator('#bench-view .hm-x').click(); await a.locator('#things-btn').click(); await a.locator('#things-view .tab', { hasText: 'Furniture' }).click(); await a.locator('#things-view .card:has(.plated)').first().click(); await reads(a, 'things-view', /Maker’s plate/i); await shot(a, 'plate-inventory'); await a.locator('#things-view .hm-x').click();
    // Up in the room: Bob sees it on the one that has it.
    await to(a, 'home-1'); const seen = (p) => p.evaluate(() => window.__bunker.children.list.filter((o) => /:crate:0:/.test(o.texture?.key ?? '')).map((o) => /:plate$/.test(o.texture.key))); for (const [t, n, x] of [[all[0], 1, 1.5], [all.at(-1), 2, 3.5]]) { await a.evaluate(([id, x]) => window.__world.session.homes.put({ id, x, y: 2.5, turn: 0 }), [t.id, x]); await until(async () => (await pieces(b)).filter((q) => q.what === 'crate').length === n, 'bob hears of it'); }
    assert.deepEqual((await pieces(b)).filter((q) => q.what === 'crate').map((q) => !!q.plate), [false, true]); await until(async () => { const s = await seen(b); return s.includes(true) && s.includes(false); }, 'and sees it on that one'); const glow = (p) => p.evaluate(() => window.__bunker.children.list.filter((o) => o.visible && /:shimmer$/.test(o.texture?.key ?? '')).map((o) => o.texture.key.split(':')[1])); assert.deepEqual(await glow(b), ['crate'], 'it glows, and the other one does not'); await sleep(200); await shot(b, 'plate-seen'); clean(a, b);
  });

  about('the line drops at the last blow, and a second tab takes over: one is made, and its materials are gone once', async (c) => {
    await owning(c, (h) => { h.craft = { have: { planks: 12, scrap: 3 }, days: 2, day: TODAY() - 1, got: [0] }; }); const a = await c.open('alice', { path: 'room=workshop' }); await inside(a, 'workshop'); await use(a, 'Workbench'); await a.locator('#bench-view .hm-go').click();
    for (const n of [1, 2, 3, 4]) { if (n === 4) a.line.silence(true); await blow(a, n); } await sleep(300); a.line.cut(); await inside(a, 'workshop'); await reads(a, 'bench-view', /Made/i); assert.equal((await kept(a)).filter((t) => t.what === 'crate').length, 1); assert.deepEqual((await salvage(a)).have, { planks: 7, scrap: 2 });
    const b = await c.open('alice', { path: 'room=workshop', context: a.ctx }); await until(() => b.evaluate(() => /already on shift/.test(document.getElementById('line')?.innerText ?? '')), 'asked'); await b.click('#line button'); await inside(b, 'workshop'); assert.equal((await kept(b)).filter((t) => t.what === 'crate').length, 1); assert.deepEqual((await salvage(b)).have, { planks: 7, scrap: 2 }); clean(a, b);
  });

  about('the six pieces in a room: opened by a visitor and seen by both, a lamp that looks at people, a sofa for two that rolls, five fish in one tank', async (c) => {
    let tank; await owning(c, (h, add) => { h.as = 'standard'; h.things.all = h.things.all.filter((t) => t.what === 'bunk'); for (const [what, x, y] of [['crate', 2.5, 2], ['mushroom', 7, 3.5], ['locker', 2.5, 0], ['sofa', 4, 3.5], ['cabinet', 4, 0], ['aquarium', 6, 0]]) add(what, { x, y, turn: 0 }); tank = h.things.all.find((t) => t.what === 'aquarium').id; for (const [what, mm] of [['koi', 1210], ['perch', 250], ['bream', 400], ['lampfish', 330]]) add(what, { mm, in: tank }); add('perch', { mm: 181 }); add('perch', { mm: 222 }); h.craft = made(); });
    const [a, b] = await Promise.all([c.open('alice', { path: 'room=home-1' }), c.open('bob', { path: 'room=home-1' })]); await Promise.all([inside(a, 'home-1'), inside(b, 'home-1')]); await sleep(500); await shot(a, 'six-shut');
    const open = async (p) => (await pieces(p)).filter((q) => q.open).map((q) => q.what).sort();
    for (const [i, [name, what]] of [['Crate Table', 'crate'], ['Hazmat Locker', 'locker'], ['Drinks Cabinet', 'cabinet']].entries()) { assert.match(await verb(b, name), /Open it/); await use(b, name); await until(async () => (await open(a)).includes(what) && (await open(b)).length === i + 1, `${what} open on both`, 20_000); assert.match(await verb(a, name), /Shut it/); } await sleep(700); await shot(a, 'six-open'); await use(a, 'Crate Table'); await until(async () => !(await open(b)).includes('crate'), 'shut again', 20_000);
    // Five in the tank: the fifth goes in beside them, a sixth swaps with the one that is picked.
    const swims = async (p) => (await pieces(p)).find((q) => q.what === 'aquarium').fish?.length ?? 0; assert.equal(await swims(b), 4); await a.locator('#things-btn').click(); await a.locator('#things-view .card', { hasText: '18.1 cm' }).click(); await a.locator('#things-view .hm-go').click(); await until(async () => await swims(b) === 5, 'five, for both'); await reads(a, 'things-view', /5 of 5/);
    await a.locator('#things-view .card', { hasText: '22.2 cm' }).click(); await reads(a, 'things-view', /The tank is full/); await a.locator('#things-view .lodger').nth(4).click(); assert.deepEqual(await fits(a, 'things-view', '.lodgers', '.hm-go'), []); assert.ok((await a.locator('#things-view .lodger').nth(4).boundingBox()).height < 60); await shot(a, 'tank-full'); await a.locator('#things-view .hm-go', { hasText: 'Swap them' }).click(); await until(async () => (await pieces(b)).find((q) => q.what === 'aquarium').fish.some((f) => Math.round(f.cm * 10) === 222 || f.mm === 222), 'swapped'); assert.equal(await swims(a), 5); assert.match(JSON.stringify((await pieces(b)).find((q) => q.what === 'aquarium').fish), /koi/); await a.locator('#things-view .hm-x').click(); await sleep(400); await shot(b, 'five-fish');
    // Two on the sofa, each on their own seat.
    const seat = (p) => p.evaluate(() => window.__bunker.sat?.n ?? window.__world.session.actors.get(window.__world.session.self)?.seat); const rolls = (p) => p.evaluate(() => { const s = window.__bunker.content; const all = Object.values(s).flatMap((v) => (v instanceof Map ? [...v.values()] : Array.isArray(v) ? v : [])); const t = all.find((x) => x?.item?.what === 'sofa'); window.__far = 0; const look = () => { window.__far = Math.max(window.__far, Math.abs(t?.rolled?.at ?? t?.rolled?.x ?? 0)); requestAnimationFrame(look); }; look(); return !!t; }); assert.ok(await rolls(b), 'the sofa'); await use(a, 'Mine Cart Sofa'); await until(() => a.evaluate(() => window.__bunker.sitting), 'one on the sofa', 20_000); await until(() => b.evaluate(() => window.__far > 1), 'rolls for the other too'); await use(b, 'Mine Cart Sofa'); await until(() => b.evaluate(() => window.__bunker.sitting), 'the other beside them', 20_000); assert.notEqual(await seat(a), await seat(b)); await sleep(900); await shot(a, 'sofa'); clean(a, b);
  });

  about('the Corner Aquarium goes into every corner of a room, each with another turn, and its fish are seen in all of them', async (c) => {
    await owning(c, (h, add) => { h.as = 'standard'; h.things.all = []; for (const [x, y, turn] of [[2, 0, 0], [0, 5, 1], [7, 5, 2], [7, 0, 3]]) add('aquarium', { x, y, turn }); for (const t of [...h.things.all]) for (const mm of [181, 250, 400, 222, 330]) add('perch', { mm, in: t.id }); }); const a = await c.open('alice', { path: 'room=home-1' }); await inside(a, 'home-1'); await until(async () => (await pieces(a)).length === 4, 'four tanks'); await sleep(900);
    // Its corner is square and its front round, so of the four corners of its floor one stays free: the one across from its own, another with each turn. Looked at there, px above the floor.
    const seen = await a.evaluate(() => { const s = window.__bunker, t = s.textures, at = [[0.94, 0.94, 0], [0.94, 0.06, 40], [0.06, 0.06, 97], [0.06, 0.94, 40]]; return [0, 1, 2, 3].map((turn) => { const key = t.getTextureKeys().find((k) => new RegExp(`:aquarium:${turn}:$`).test(k)), k = t.get(key).getSourceImage().width / 138.5; return at.map(([x, y, z]) => t.getPixelAlpha(Math.round((69.25 + (x - y) * 55.25) * k), Math.round((122 + (x + y) * 39.25 - z) * k), key) > 200); }); });
    assert.deepEqual(seen, [0, 1, 2, 3].map((turn) => [0, 1, 2, 3].map((n) => n !== turn)));
    const swim = await a.evaluate(() => Object.values(window.__bunker.content).flatMap((v) => (v instanceof Map ? [...v.values()] : Array.isArray(v) ? v : [])).filter((x) => x?.item?.what === 'aquarium').map((x) => [x.item.turn, x.swims.filter((f) => f.img.visible && f.img.active).length]).sort()); assert.deepEqual(swim, [[0, 5], [1, 5], [2, 5], [3, 5]]); await shot(a, 'aquarium-corners'); clean(a);
  });

  about('a bed of mushrooms: planted today, ready after midnight UTC, paid once, and only their own', async (c) => {
    await owning(c, (h) => { h.caps = 40; h.craft = { bed: TODAY() - 3 }; }); const [a, b] = await Promise.all([c.open('alice', { path: 'room=hydroponics' }), c.open('bob', { path: 'room=hydroponics' })]); await Promise.all([inside(a, 'hydroponics'), inside(b, 'hydroponics')]);
    await until(async () => /Pick them for 100 CAPS/.test(await verb(a, 'Mushroom bed')), 'ready'); assert.match(await verb(b, 'Mushroom bed'), /Plant mushrooms/); await use(a, 'Mushroom bed'); await until(async () => (await things(a))?.caps === 40 + BED.pays, 'paid', 25_000); await shot(a, 'bed-paid'); await until(async () => /Plant mushrooms/.test(await verb(a, 'Mushroom bed')), 'empty again');
    await sleep(900); await use(a, 'Mushroom bed'); await until(async () => /Ready after midnight UTC/.test(await verb(a, 'Mushroom bed')), 'planted', 15_000); await use(a, 'Mushroom bed'); await sleep(500); assert.equal((await things(a)).caps, 140); assert.match(await verb(b, 'Mushroom bed'), /Plant mushrooms/); await shot(a, 'bed-planted'); clean(a, b);
  });

  about('a visitor is told where to sign in, and finds nothing', async (c) => {
    const v = await c.open(undefined, { path: 'room=workshop' }); await inside(v, 'workshop'); await sleep(400); await shot(v, 'visitor-workshop'); assert.deepEqual(await v.evaluate(() => window.__bunker.interact.list.filter((e) => ['Shelves', 'Recipes'].includes(e.name)).map((e) => e.available())), [false, false]); await use(v, 'Workbench'); await reads(v, 'bench-view', /Sign in at the Service Desk/); assert.ok(await v.locator('#bench-view .hm-go').isDisabled()); await shot(v, 'visitor'); await v.locator('#bench-view .hm-x').click(); await to(v, 'hydroponics'); assert.match(await verb(v, 'Mushroom bed'), /signed in/); clean(v);
  });

  about('the windows fit every phone, upright and on its side', async (c) => {
    await owning(c, (h, add) => { h.craft = made({ found: 4 }); add('perch', { mm: 222 }); for (const w of ['crate', 'mushroom', 'locker', 'sofa', 'cabinet', 'aquarium']) add(w); }); const a = await c.open('alice', { path: 'room=workshop', size: PHONE }); await inside(a, 'workshop'); await finger(a); const wrong = [];
    for (const [width, height] of [[320, 568], [375, 667], [390, 780], [430, 932], [568, 320], [667, 375], [844, 390], [932, 430]]) {
      await a.setViewportSize({ width, height }); await sleep(250); const say = async (what, ...needed) => { for (const w of await fits(a, what, ...needed)) wrong.push(`${width}x${height} ${w}`); };
      await a.evaluate(() => document.getElementById('things-btn').click()); await a.evaluate(() => [...document.querySelectorAll('#things-view .tab')].at(-1).click()); await sleep(80); await say('things-view'); await shot(a, `salvage-${width}x${height}`); await a.evaluate(() => [...document.querySelectorAll('#things-view .tab')][1].click()); await sleep(60); await say('things-view'); await a.evaluate(() => document.querySelector('#things-view .hm-x').click());
      await use(a, 'Workbench'); await until(() => a.locator('#bench-view').isVisible(), 'the bench', 25_000); await sleep(80); await say('bench-view', '.hm-go', ...(width > 640 && height < 540 ? ['.right .note'] : [])); await shot(a, `bench-${width}x${height}`); await a.evaluate(() => { [...document.querySelectorAll('#bench-view .recipe')].at(-1).click(); document.querySelector('#bench-view .hm-go').click(); }); await sleep(80); await say('bench-view', '.bench canvas', '.strike', '.bench .note'); await shot(a, `strike-${width}x${height}`); await a.evaluate(() => document.querySelector('#bench-view .hm-x').click());
    }
    assert.deepEqual(wrong, []); clean(a);
  });
});
