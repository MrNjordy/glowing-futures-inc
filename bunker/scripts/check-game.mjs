// Exercise the production build in a disposable headless profile. Serve every
// request from dist in memory, without a listening port or live company feeds.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { chromium } from 'playwright';

const root = resolve('dist');
const origin = 'https://bunker.test';
assert.ok(existsSync(resolve(root, 'creator.html')), 'Run npm run build first');
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 }, hasTouch: true });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    const path = resolve(root, decodeURIComponent(url.pathname.slice(1)) || 'index.html');
    if (!path.startsWith(root + sep) || !existsSync(path)) {
      errors.push('Missing local asset ' + url.pathname);
      return route.abort();
    }
    return route.fulfill({ path });
  });

  const ready = () => page.waitForFunction(() => window.__bunker?.roomDweller?.head?.visible);
  await page.goto(origin);
  await ready();
  await page.getByRole('link', { name: 'Create employee' }).click();
  await page.locator('#name').fill('Kit');
  await page.getByRole('button', { name: 'Gear', exact: true }).click();
  await page.getByRole('button', { name: 'Hard hat' }).click();
  await page.getByRole('button', { name: 'Uniform', exact: true }).click();
  await page.getByRole('button', { name: 'Mint', exact: true }).click();
  await page.locator('#enter').click();
  await page.waitForURL(origin + '/');
  await ready();
  await page.reload();
  await ready();
  assert.match(await page.locator('a[href="creator.html"]').innerText(), /Kit/);
  await page.evaluate(() => {
    const d = window.__bunker.roomDweller;
    window.expectedTextures = [d.body.texture, d.head.texture];
  });

  for (const [i, icon] of ['rad', 'bang', 'heart'].entries()) {
    await page.keyboard.press(String(i + 1));
    await page.waitForFunction(name => {
      const bubble = window.__bunker.roomDweller.bubble;
      return bubble.visible && bubble.texture.key === 'emote-' + name;
    }, icon);
  }

  for (const next of ['west', 'pension', 'west', 'lobby']) {
    await page.waitForFunction(id => {
      const s = window.__bunker;
      return !s.entering && !s.path.length && s.beside.some(room => room.id === id);
    }, next);
    assert.ok(await page.evaluate(id => {
      const s = window.__bunker;
      return s.goThrough(s.doors.find(door => door.link.to === id).link);
    }, next));
    await page.waitForFunction(id => window.__bunker.room.id === id && !window.__bunker.entering, next);
    assert.ok(await page.evaluate(() => {
      const { body, head } = window.__bunker.roomDweller;
      return body.texture === window.expectedTextures[0] && head.texture === window.expectedTextures[1]
        && head.y < body.y && Math.abs(head.x - body.x) < 40;
    }), 'Player textures and neck alignment in ' + next);
  }
  await page.waitForFunction(() => !window.__bunker.path.length);
  await page.setViewportSize({ width: 390, height: 844 });
  const start = await page.evaluate(() => ({ ...window.__bunker.pos }));
  const pointer = (type, x) => page.locator('#game').dispatchEvent(type, {
    pointerType: 'touch', pointerId: 3, clientX: x, clientY: 410, bubbles: true,
  });
  await pointer('pointerdown', 120);
  await pointer('pointermove', 180);
  await page.waitForFunction(p => {
    const pos = window.__bunker.pos;
    return Math.hypot(pos.x - p.x, pos.y - p.y) > 0.2;
  }, start);
  await pointer('pointerup', 180);
  assert.deepEqual(errors, []);
  console.log('Lobby, employee persistence, emotes, room crossings and touch movement passed.');
} finally {
  await browser.close();
}
