// The game inside the website, staff on, without reading any chain: every doorway from every room, the MAP button, the
// Service Desk, addresses and the back button, the employee creator. Run serve.mjs --practice first (no fork needed).
import { DESK, PHONE, PRACTICE, game, inRoom, launch } from './browser.mjs';
// Two halves, walked side by side in two browsers' pages, so it's quick. (There are 16 ways through, 8 doorways both ways.)
const HALVES = [['lobby', 'west', 'pension', 'vault', 'dormitory'], ['mine', 'rail', 'hydroponics', 'reactor', 'cooling']];
let bad = 0; const check = (n, ok, more = '') => { if (!ok) bad++; if (!ok || !more.startsWith('quiet')) console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${more ? '  (' + more + ')' : ''}`); };
const b = await launch(), only = process.argv[2];
async function page(size, hash = '') {
  const ctx = await b.newContext(size), p = await ctx.newPage(); p.errs = [];
  await ctx.route((u) => u.pathname === '/rpc' || u.hostname !== '127.0.0.1', (r) => r.abort());
  p.on('pageerror', (e) => p.errs.push(e.message)); await p.goto(PRACTICE + hash); return p;
}
const G = (p, f, a) => game(p).evaluate(f, a);
const jobs = [];
for (const [size, name] of [[DESK, 'desktop'], [PHONE, 'phone']]) {
  for (const half of HALVES) jobs.push(['doors', async () => {
    const p = await page(size, '#bunker'); await inRoom(p, 'lobby');
    const rooms = await G(p, (l) => l, half); let through = 0, staff = 0; const seen = new Set();
    for (const r of rooms) {
      await p.evaluate((r) => { location.hash = '#bunker/' + r; }, r);
      const there = await p.waitForFunction((r) => document.getElementById('bk-frame').contentWindow.__bunker?.room.id === r && !document.getElementById('bk-frame').contentWindow.__bunker.entering, r, { timeout: 15000 }).then(() => true, () => false);
      if (!there) { console.log(`  no room by hash: ${r}`); continue; }
      const map = await G(p, () => { const m = document.getElementById('map-btn'), q = m.getBoundingClientRect(); return !m.hidden && q.width > 40 && document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2)?.closest('#map-btn') === m; });
      check(`${name}: MAP button in ${r}`, map, 'quiet'); if (map) seen.add(r);
      for (const to of await G(p, () => window.__bunker.doors.map((d) => d.link.to))) {
        await p.waitForFunction((to) => { const s = document.getElementById('bk-frame').contentWindow.__bunker; return !s.entering && s.beside.some((q) => q.id === to); }, to, { timeout: 15000 }).catch(() => {});
        const go = await G(p, (to) => { const s = window.__bunker; return s.goThrough(s.doors.find((d) => d.link.to === to).link); }, to);
        const ok = go && await p.waitForFunction((to) => { const s = document.getElementById('bk-frame').contentWindow.__bunker; return s.room.id === to && !s.entering; }, to, { timeout: 20000 }).then(() => true, () => false);
        const addr = ok && await p.waitForFunction((to) => location.hash === (to === 'lobby' ? '#bunker/lobby' : '#bunker/' + to) || (to === 'lobby' && location.hash === '#bunker'), to, { timeout: 4000 }).then(() => true, () => false);
        check(`${name}: ${r} to ${to} on foot, address follows`, ok && addr, 'quiet'); if (ok) through++;
        await p.evaluate((r) => { location.hash = '#bunker/' + r; }, r);
        await p.waitForFunction((r) => { const s = document.getElementById('bk-frame').contentWindow.__bunker; return s.room.id === r && !s.entering; }, r, { timeout: 15000 });
      }
      staff = Math.max(staff, await G(p, () => window.__bunker.crew ? 1 : 0));
    }
    check(`${name}: ${through} doorways walked with staff on`, through === (half[0] === 'mine' ? 10 : 6), `MAP seen in ${seen.size} of ${rooms.length}; crew running ${!!staff}`);
    check(`${name}: no page errors`, !p.errs.length, p.errs.slice(0, 2).join(' | ')); await p.close();
  }]);
  jobs.push(['desk', async () => {
    const p = await page(size); check(`${name}: landing shows, game not loaded`, await p.isVisible('#ld-enter') && !game(p));
    const h = await p.evaluate(() => ({ b: document.getElementById('ld-enter').getBoundingClientRect().bottom, h: innerHeight, w: document.documentElement.scrollWidth, iw: innerWidth }));
    check(`${name}: Enter button in the first screen, no sideways scroll`, h.b < h.h && h.w <= h.iw, JSON.stringify(h));
    await p.click('#ld-enter'); await inRoom(p, 'lobby'); check(`${name}: Enter the bunker leads to the Lobby`, true);
    const g = game(p); await g.click('#map-btn'); check(`${name}: MAP opens`, await g.waitForSelector('.overlay:not([hidden])', { timeout: 5000 }).then(() => true, () => false)); await p.waitForTimeout(400); await p.screenshot({ path: `shots/${name}-map.png` });
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    await p.click('#bk-desk-btn'); check(`${name}: Service Desk opens`, await p.isVisible('#dk'));
    await p.waitForTimeout(400); await p.screenshot({ path: `shots/${name}-servicedesk.png` });
    const links = await p.$$eval('#dk-list a', (l) => l.map((a) => a.getAttribute('href')));
    for (const l of links.filter((x) => x[0] === '/')) check(`${name}: ${l} answers`, (await fetch(new URL(l, PRACTICE))).ok, 'quiet');
    for (const l of links.filter((x) => x[0] === '#')) check(`${name}: ${l} is a classic page`, await p.evaluate((l) => !!document.getElementById('view-' + (l === '#farm' ? 'pension' : l.slice(1))), l), 'quiet');
    check(`${name}: one Mine button on the Service Desk`, await p.$$eval('#dk-list section:first-child button', (l) => l.length) === 1);
    await p.click('#dk-list button:has-text("Shift Console")'); await inRoom(p, 'mine');
    check(`${name}: it goes to the Mine and opens the console`, await p.waitForFunction(() => !document.getElementById('mc').hidden && document.getElementById('mc').dataset.mode === 'take' && location.hash === '#bunker/mine/shift', null, { timeout: 5000 }).then(() => true, () => false));
    await p.goBack(); await p.waitForTimeout(1500); check(`${name}: back closes the console`, await p.evaluate(() => document.getElementById('mc').hidden), await p.evaluate(() => location.hash));
    await p.evaluate(() => { location.hash = '#bunker/mine/shift'; }); await inRoom(p, 'mine'); /* (after the elevator ride the back button took) */ await p.waitForTimeout(700); await p.click('.mc [data-close]'); await p.waitForTimeout(400);
    // from the console in the room itself
    const used = await G(p, () => { const s = window.__bunker; s.place({ x: 7.3, y: 8.25 }, 'NW'); const e = s.interact.list.find((i) => /Shift Console/.test(i.name)); e?.use(); return !!e; });
    check(`${name}: the console in the room opens the screen`, used && await p.waitForFunction(() => !document.getElementById('mc').hidden, null, { timeout: 5000 }).then(() => true, () => false));
    await p.click('.mc [data-close]'); await p.click('#bk-desk-btn'); await p.click('.dk footer a[href="#home"]'); await p.waitForTimeout(500);
    check(`${name}: classic site, with a way back down`, await p.isVisible('#view-home h1') && await p.isVisible('.to-bunker') && !(await p.isVisible('#bunker')));
    await p.click('.to-bunker'); await p.waitForTimeout(800); check(`${name}: back down`, await p.isVisible('#bunker'));
    await game(p).click('a[href="creator.html"]'); await p.waitForFunction(() => document.getElementById('bk-frame').contentWindow.document.getElementById('enter'), null, { timeout: 15000 });
    await p.waitForTimeout(1500); await p.screenshot({ path: `shots/${name}-creator.png` }); await p.waitForTimeout(1200); await game(p).fill('#name', 'Kit'); await game(p).click('#enter'); await p.waitForFunction(() => document.getElementById('bk-frame').contentWindow.__bunker?.roomDweller?.head?.visible, null, { timeout: 20000 });
    check(`${name}: employee creator and back, inside the page`, !!p.url().match(/#bunker/)); check(`${name}: no page errors here`, !p.errs.length, p.errs.slice(0, 2).join(' | ')); await p.close();
  }]);
}
const t0 = Date.now(); await Promise.all(jobs.filter(([n]) => !only || n === only).map(([n, f]) => f().catch((e) => check(n, false, String(e).slice(0, 400)))));
await b.close(); console.log(`${bad ? bad + ' FAILED' : 'all passed'} in ${Math.round((Date.now() - t0) / 1000)} s`); process.exit(bad ? 1 : 0);
