// Starts the dev server, opens the game in headless Chromium and saves screenshots.
// Usage: npm run shot   (writes shots/bunker.png and shots/bunker-noart.png)
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const server = await createServer({ server: { port: 5181 }, logLevel: 'error' });
await server.listen();
const url = 'http://localhost:5181/';
mkdirSync('shots', { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('console', (m) => console.log('[page]', m.text()));
page.on('pageerror', (e) => console.log('[error]', e.message));
for (const [q, name] of [['', 'bunker'], ['?noart', 'bunker-noart']]) {
  await page.goto(url + q);
  await page.waitForTimeout(2500);
  // Walk a little so the character is mid-room and the walk path is exercised.
  await page.keyboard.down('KeyW'); await page.waitForTimeout(500); await page.keyboard.up('KeyW');
  await page.waitForTimeout(400);
  await page.screenshot({ path: `shots/${name}.png` });
  console.log(`saved shots/${name}.png`);
}
await browser.close();
await server.close();
