// Pictures of the Works (level 1) and the wall map, into shots/ (never in git).
//   npm run dev                      in one terminal (or: npm run build && npx vite preview)
//   node scripts/shot-works.mjs      in another (URL=http://localhost:5180/ to change where it looks)
// BROWSER=/path/to/a/chromium uses that browser, hidden, instead of Playwright's own.
//   shots/works-<room>.png   each place whole      shots/works-phone-<room>.png   on a phone, upright
//   shots/works-map.png      the map, large        shots/works-phone-map.png
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const url = process.env.URL ?? 'http://localhost:5180/', own = process.env.BROWSER;
mkdirSync('shots', { recursive: true });
const gpu = ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'];
const browser = await chromium.launch(own ? { executablePath: own, ignoreDefaultArgs: ['--headless', '--headless=old'], args: ['--headless=new', '--no-first-run', ...gpu] } : { args: gpu });
const desk = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const hand = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const open = async (ctx, q) => { const p = await ctx.newPage(); p.on('pageerror', (e) => console.log(q, e.message)); await p.goto(url + q); await p.waitForFunction(() => window.__bunker?.here, null, { timeout: 30000 }); await p.waitForTimeout(4500); return p; };
/** Where he stands for the phone's picture of each: by its landmark. */
const SPOTS = { rail: [4.4, 2.1], hydroponics: [3.2, 2.45], reactor: [7.6, 11.6], cooling: [7.4, 1.7] };
await Promise.all(Object.entries(SPOTS).flatMap(([r, [x, y]]) => [
  (async () => { const p = await open(desk, `?quiet&whole&room=${r}`); await p.screenshot({ path: `shots/works-${r}.png` }); await p.close(); })(),
  (async () => { const p = await open(hand, `?quiet&room=${r}`); await p.evaluate(([x, y]) => window.__bunker.place({ x, y }, 'S'), [x, y]); await p.waitForTimeout(1800); await p.screenshot({ path: `shots/works-phone-${r}.png` }); await p.close(); })(),
]));
for (const [ctx, name] of [[desk, 'works-map'], [hand, 'works-phone-map']]) {
  const p = await open(ctx, ''); await p.evaluate(() => window.__bunker.interact.list.find((e) => e.name === 'Map').use()); await p.waitForTimeout(500); await p.screenshot({ path: `shots/${name}.png` }); await p.close();
}
await browser.close();
