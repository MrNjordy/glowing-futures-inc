// Starts the dev server, opens the game in headless Chromium and saves screenshots.
// Usage: npm run shot
//   shots/bunker.png         the room, character standing
//   shots/bunker-walk.png    mid-walk (heading south-west)
//   shots/bunker-prompt.png  standing at the notice board ("E · Read notice")
//   shots/bunker-notice.png  the newest poster open in the overlay
//   shots/bunker-reading.png close-up of him facing the board
//   shots/bunker-noart.png   placeholder look without the PVGames pack
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const server = await createServer({ server: { port: 5181 }, logLevel: 'error' });
await server.listen();
const url = 'http://localhost:5181/';
mkdirSync('shots', { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', (e) => console.log('[error]', e.message));

await page.goto(url);
await page.waitForTimeout(2500);
await page.screenshot({ path: 'shots/bunker.png' });
await page.keyboard.down('KeyA'); await page.waitForTimeout(450);
await page.screenshot({ path: 'shots/bunker-walk.png' });
await page.keyboard.up('KeyA');

// Walk to the notice board (click the floor in front of it) and read it.
const target = await page.evaluate(() => {
  const s = window.__bunker, c = s.cameras.main, gx = 0.55, gy = 0.65;
  const x = (gx - gy) * 55.25, y = (gx + gy) * 39.25;
  return { x: (x - c.worldView.x) * c.zoom, y: (y - c.worldView.y) * c.zoom };
});
await page.mouse.click(target.x, target.y);
await page.waitForTimeout(3500);
await page.screenshot({ path: 'shots/bunker-prompt.png' });
await page.keyboard.press('KeyE');
await page.waitForTimeout(1200);
await page.screenshot({ path: 'shots/bunker-notice.png' });
// Close it: he stays turned to the board he was reading.
await page.keyboard.press('Escape');
await page.waitForTimeout(500);
await page.screenshot({ path: 'shots/bunker-reading.png', clip: { x: 560, y: 20, width: 380, height: 300 } });

await page.goto(url + '?noart');
await page.waitForTimeout(2500);
await page.screenshot({ path: 'shots/bunker-noart.png' });

console.log('saved shots/bunker.png, bunker-walk.png, bunker-prompt.png, bunker-notice.png, bunker-reading.png, bunker-noart.png');
await browser.close();
await server.close();
