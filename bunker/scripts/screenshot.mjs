// Starts the dev server, opens the game in headless Chromium and saves screenshots.
// Usage: npm run shot
//   shots/bunker.png         the room, player standing
//   shots/bunker-stand.png   close-up of him standing
//   shots/bunker-walk-se.png close-ups mid-walk, heading SE / NE / SW
//   shots/bunker-walk-ne.png
//   shots/bunker-walk-sw.png
//   shots/bunker-prompt.png  standing at the notice board ("E · Read notice")
//   shots/bunker-notice.png  the newest poster open in the overlay
//   shots/bunker-reading.png close-up of him facing the board
//   shots/bunker-hairdos.png every hairdo in a row (?lineup), front and back
//   shots/bunker-facings.png the 8 facings standing, and the front-¾ walk frames (?facings)
//   shots/bunker-px1/2/3.png the same spot with the room pixel filter off (?px=1), at 2 and at 3
//   shots/bunker-px*-close.png  close-ups of the same, between the table lamp and the reactor
//   shots/bunker-noart.png   placeholder look without the PVGames tiles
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

/** A close-up around the player, `w`×`h` screen pixels. */
async function closeUp(path, w = 260, h = 220, lift = 40) {
  const p = await page.evaluate(() => {
    const s = window.__bunker, c = s.cameras.main;
    return { x: (s.player.x - c.worldView.x) * c.zoom, y: (s.player.y - c.worldView.y) * c.zoom };
  });
  await page.screenshot({ path, clip: { x: Math.max(0, p.x - w / 2), y: Math.max(0, p.y - h / 2 - lift), width: w, height: h } });
}
/** Walk with these keys held and shoot mid-stride. */
async function walk(keys, path, ms = 420) {
  for (const k of keys) await page.keyboard.down(k);
  await page.waitForTimeout(ms);
  await closeUp(path);
  for (const k of keys) await page.keyboard.up(k);
  await page.waitForTimeout(150);
}

await page.goto(url);
await page.waitForTimeout(2500);
await page.screenshot({ path: 'shots/bunker.png' });
await closeUp('shots/bunker-stand.png');
await walk(['KeyS', 'KeyD'], 'shots/bunker-walk-se.png');
await walk(['KeyW', 'KeyD'], 'shots/bunker-walk-ne.png', 560);
await walk(['KeyS', 'KeyA'], 'shots/bunker-walk-sw.png');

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
await closeUp('shots/bunker-reading.png', 380, 300, 70);

// Every hairdo side by side, standing in the room: from the front, then turned away.
await page.goto(url + '?lineup');
await page.waitForTimeout(2500);
const row = await page.evaluate(() => {
  const s = window.__bunker, c = s.cameras.main;
  const xs = s.lineup.map((l) => (l.x - c.worldView.x) * c.zoom), ys = s.lineup.map((l) => (l.y - c.worldView.y) * c.zoom);
  return { x: Math.min(...xs) - 70, y: Math.min(...ys) - 130, width: Math.max(...xs) - Math.min(...xs) + 140, height: 170 };
});
await page.screenshot({ path: 'shots/bunker-hairdos.png', clip: row });
await page.evaluate(() => window.__bunker.lineup.forEach((l) => l.play(l.texture.key + '-idle-N')));
await page.waitForTimeout(200);
await page.screenshot({ path: 'shots/bunker-hairdos-back.png', clip: row });

// The 8 facings, and the front-¾ walk frames below them.
await page.goto(url + '?facings');
await page.waitForTimeout(2500);
const box = await page.evaluate(() => {
  const s = window.__bunker, c = s.cameras.main, all = [...s.lineup, ...s.walkStrip];
  const xs = all.map((l) => (l.x - c.worldView.x) * c.zoom), ys = all.map((l) => (l.y - c.worldView.y) * c.zoom);
  return { x: Math.min(...xs) - 60, y: Math.min(...ys) - 120, width: Math.max(...xs) - Math.min(...xs) + 120, height: Math.max(...ys) - Math.min(...ys) + 155 };
});
await page.screenshot({ path: 'shots/bunker-facings.png', clip: box });

// The room pixel filter at each size, him standing in the same spot.
for (const px of [1, 2, 3]) {
  await page.goto(`${url}?px=${px}`);
  await page.waitForTimeout(2000);
  await page.evaluate(() => { const s = window.__bunker; s.pos = { x: 6.7, y: 6.0 }; s.face = 'SE'; });
  await page.waitForTimeout(600);
  await page.screenshot({ path: `shots/bunker-px${px}.png` });
  await closeUp(`shots/bunker-px${px}-close.png`, 300, 240, 40);
}

await page.goto(url + '?noart');
await page.waitForTimeout(2500);
await page.screenshot({ path: 'shots/bunker-noart.png' });

console.log('saved shots/bunker.png, -stand, -walk-se/-ne/-sw, -prompt, -notice, -reading, -hairdos(-back), -facings, -px1/2/3, -noart');
await browser.close();
await server.close();
