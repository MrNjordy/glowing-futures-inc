// Hidden Brave for the scripts here, with its own throwaway profile. Playwright comes from bunker/.
import { createRequire } from 'node:module';
const { chromium } = createRequire(new URL('../../bunker/package.json', import.meta.url))('playwright');
export const PRACTICE = process.env.URL || 'http://127.0.0.1:8091/';
export const launch = () => chromium.launch({ executablePath: process.env.BROWSER || '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser', ignoreDefaultArgs: ['--headless', '--headless=old'],
  args: ['--headless=new', '--no-first-run', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
export const DESK = { viewport: { width: 1440, height: 900 } }, PHONE = { viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
export async function open(browser, size, path, o = {}) {
  const ctx = o.ctx || await browser.newContext(size), page = await ctx.newPage(); page.errors = [];
  page.on('pageerror', (e) => { page.errors.push(e.message); console.log('  PAGE ERROR', e.stack.split('\n').slice(0, 4).join(' <- ')); });
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::/.test(m.text())) { page.errors.push(m.text()); console.log('  CONSOLE', m.text().slice(0, 200)); } });
  // The page's own searches through old history have nothing to do with these tests, and the public node limits them.
  if (o.noHistory) await ctx.route((u) => u.pathname === '/rpc', (r) => (/^\[.{0,60}"eth_get(Logs|BlockByNumber)"/.test(r.request().postData() || '') ? r.abort() : r.continue()));
  await page.goto(PRACTICE + path); return page;
}
export const game = (page) => page.frames().find((f) => /\/bunker\//.test(f.url()));
/** Wait until he's in a room, with the loading screen gone. */
export async function inRoom(page, id) {
  await page.waitForFunction((r) => document.getElementById('bk-load')?.hidden && document.getElementById('bk-frame').contentWindow.__bunker?.room.id === r, id, { timeout: 45000 });
}
