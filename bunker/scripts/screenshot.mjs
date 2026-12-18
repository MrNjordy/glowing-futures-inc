// Starts the dev server, opens the game in headless Chromium and saves screenshots.
// Usage: npm run shot
// The Lobby is the room the game opens in:
//   shots/lobby-closed.png   the whole Lobby (?whole), door shut
//   shots/lobby-open.png     the same with the door rolled aside
//   shots/lobby-rug.png      a normal gameplay view, him standing by the rug
//   shots/lobby-door.png     the door up close at the normal zoom, him standing beside it
//   shots/lobby-rolling.png  the door halfway, beacons turning and dust falling
//   shots/lobby-reception.png  Doris at the reception desk, him in front of it (she's lit)
//   shots/lobby-talk.png     the same with her speech bubble open
//   shots/lobby-lounge.png   the lounge by the Glow-Cola machine up close
//   shots/lobby-cola.png     him at the Glow-Cola machine: lit, its tag and prompt up
//   shots/lobby-board.png    the Production Office board up close, him in front (live figures)
//   shots/lobby-board-view.png  its full-size view (E)
//   shots/lobby-news.png     The Daily Glow newsstand up close, him at it
//   shots/lobby-news-view.png  its reading view (E)
//   shots/lobby-papers.png   the newspaper box beside it, him at it, lit
//   shots/lobby-papers-view.png  the papers full size (E), newest first
//   shots/lobby-map.png      the map on the wall left of the door, him reading it
//   shots/lobby-map-view.png the map large (E at it): open rooms lit, a click goes there
//   shots/lobby-noart.png    the whole Lobby without the PVGames pack
//   shots/lobby-lift-lit.png the elevator lit, standing at it
//   shots/lobby-lift.png     the elevator's button panel (E at the elevator)
//   shots/lobby-ride.png     mid-ride down to the Mine Shaft, the levels going by
// Down the elevator, the Mine Shaft (?room=mine):
//   shots/mine-arrive.png    just arrived: the gate open, him stepping out
//   shots/mine-whole.png     the whole mine (?whole)
//   shots/mine-borer.png     the deep borer up close, him beside it
//   shots/mine-noart.png     the whole mine without the PVGames pack
// West of the Lobby, through its left doorway:
//   shots/floor-lobby.png (-west, -pension, -vault) each room with the rooms next door
//   shots/west-whole.png     the whole West Corridor (?room=west&whole)
//   shots/west-window.png    its long window down into the mine shaft
//   shots/pension-whole.png  the whole Pension Office (?room=pension&whole)
//   shots/pension-clock.png  the seniority clock, him in front of it
//   shots/vault-whole.png    the whole Vault (?room=vault&whole)
//   shots/vault-columns.png  two of the display columns up close
//   shots/vault-columns-2.png the other three
//   shots/rooms-noart.png    the corridor, office and vault without the PVGames pack
//   shots/size-lobby.png     the Lobby, corridor, office and vault at one zoom, to compare
//   shots/size-west.png      their sizes (and size-compare.png, the four together)
//   shots/size-pension.png
//   shots/size-vault.png
// On a phone, upright:
//   shots/phone-lobby.png (-vault, -mine), phone-panel.png the readings open, phone-map.png
// The rest are of the old test room, the Dormitory (?room=dormitory), and the character
// experiments in it:
//   shots/dormitory.png      the Dormitory, for comparison (the same as bunker.png)
//   shots/bunker.png         the Dormitory at the default zoom, the employee (the player) standing
//   shots/bunker-stand.png   close-up of him standing
//   shots/bunker-walk-se.png close-ups mid-walk, heading SE / NE / SW
//   shots/bunker-walk-ne.png
//   shots/bunker-walk-sw.png
//   shots/bunker-prompt.png  standing at the notice board ("E · Read notice")
//   shots/bunker-notice.png  the newest poster open in the overlay
//   shots/bunker-reading.png close-up of him facing the board
//   shots/bunker-employee.png       the employee in the room at the normal zoom, blown up 2×:
//                                   front, side, back standing, then two frames walking SE
//   shots/bunker-employee-face.png  his head from the front, at the normal zoom and at 4×
//   (the pixel player's shots below use ?player=pixel)
//   shots/bunker-hairdos.png every hairdo in a row (?lineup), front and back
//   shots/bunker-facings.png the 8 facings standing, and the front-¾ walk frames (?facings)
//   shots/bunker-px1/2/3.png the pixel player with the room pixel filter off (?px=1), at 2 and at 3
//   shots/bunker-px*-close.png  close-ups of the same, between the table lamp and the reactor
//   (the dweller shots are taken without the pixel filter, ?px=1: if the kit characters
//   are chosen, the room stays smooth like them)
//   shots/bunker-compare.png        ?compare=1: our pixel player, the round-headed toon, the
//                                   hybrid (kit body, toon head), the kit dweller at 1.8×;
//                                   front / walking SE / back
//   shots/bunker-compare-emote.png  the front four, zoomed 3×, the others emoting ♥
//   shots/bunker-toon-sheet.png     the toon's sheet as rendered at load (S, SE, E, NE, N;
//                                   idle, blink, walk ×4)
//   shots/bunker-dweller-face.png   the dweller's front heads as packed (SW, S, SE; 1.3×
//                                   then 1.8×), 5×, before the room's recolour and light
//   shots/bunker-hybrid-dirs.png    the hybrid in all 8 facings, standing (top) and walking
//   shots/bunker-dweller-room.png   the hybrid standing in the room, and walking as him
//   shots/bunker-noart.png   placeholder look without the PVGames tiles
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import sharp from 'sharp';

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

await page.goto(url + '?room=dormitory');
await page.waitForTimeout(2500);
await page.screenshot({ path: 'shots/bunker.png' });
copyFileSync('shots/bunker.png', 'shots/dormitory.png');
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
await page.goto(url + '?room=dormitory&player=pixel&lineup');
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
await page.goto(url + '?room=dormitory&player=pixel&facings');
await page.waitForTimeout(2500);
const box = await page.evaluate(() => {
  const s = window.__bunker, c = s.cameras.main, all = [...s.lineup, ...s.walkStrip];
  const xs = all.map((l) => (l.x - c.worldView.x) * c.zoom), ys = all.map((l) => (l.y - c.worldView.y) * c.zoom);
  return { x: Math.min(...xs) - 60, y: Math.min(...ys) - 120, width: Math.max(...xs) - Math.min(...xs) + 120, height: Math.max(...ys) - Math.min(...ys) + 155 };
});
await page.screenshot({ path: 'shots/bunker-facings.png', clip: box });

// The room pixel filter at each size, him standing in the same spot.
for (const px of [1, 2, 3]) {
  await page.goto(`${url}?room=dormitory&player=pixel&px=${px}`);
  await page.waitForTimeout(2000);
  await page.evaluate(() => { const s = window.__bunker; s.pos = { x: 6.7, y: 6.0 }; s.face = 'SE'; });
  await page.waitForTimeout(600);
  await page.screenshot({ path: `shots/bunker-px${px}.png` });
  await closeUp(`shots/bunker-px${px}-close.png`, 300, 240, 40);
}

const PACK = 'assets/pvgames/chars/packed/';

// The employee, as you play him: front, side, back, and walking SE, at the normal zoom.
if (existsSync(PACK + 'hybrid.json')) {
  await page.goto(url + '?room=dormitory');
  await page.waitForTimeout(2500);
  const at = () => page.evaluate(() => {
    const s = window.__bunker, c = s.cameras.main, b = s.roomDweller.body;
    return { x: (b.x - c.worldView.x) * c.zoom, y: (b.y - c.worldView.y) * c.zoom };
  });
  const W = 130, H = 170;
  const grab = async () => { const p = await at(); return page.screenshot({ clip: { x: Math.round(p.x - W / 2), y: Math.round(p.y - H + 18), width: W, height: H } }); };
  const shots = [];
  await page.keyboard.down('KeyS'); await page.keyboard.down('KeyD');
  await page.waitForTimeout(420); shots[3] = await grab();
  await page.waitForTimeout(110); shots[4] = await grab();
  await page.keyboard.up('KeyS'); await page.keyboard.up('KeyD');
  await page.waitForTimeout(300);
  for (const [i, d] of ['S', 'E', 'N'].entries()) {
    await page.evaluate((d) => { const s = window.__bunker; s.face = d; }, d);
    await page.waitForTimeout(250);
    shots[i] = await grab();
  }
  await page.evaluate(() => { window.__bunker.face = 'S'; });
  await page.waitForTimeout(250);
  const p = await at(), head = await page.evaluate(() => {
    const s = window.__bunker, c = s.cameras.main, h = s.roomDweller.head;
    return { y: (h.y - c.worldView.y) * c.zoom, h: h.displayHeight * c.zoom };
  });
  const faceClip = { x: Math.round(p.x - 40), y: Math.round(head.y - head.h * 0.95), width: 80, height: Math.round(head.h * 1.15) };
  const face = await page.screenshot({ clip: faceClip });
  const tiles = await Promise.all(shots.map((img) => sharp(img).resize({ width: W * 2, kernel: 'nearest' }).toBuffer()));
  await sharp({ create: { width: 5 * (W * 2 + 4), height: H * 2, channels: 4, background: '#111' } })
    .composite(tiles.map((input, i) => ({ input, left: i * (W * 2 + 4), top: 0 }))).png().toFile('shots/bunker-employee.png');
  const big = await sharp(face).resize({ width: faceClip.width * 4, kernel: 'lanczos3' }).toBuffer();
  await sharp({ create: { width: faceClip.width * 5 + 12, height: faceClip.height * 4, channels: 4, background: '#111' } })
    .composite([{ input: face, left: 0, top: 0 }, { input: big, left: faceClip.width + 12, top: 0 }]).png().toFile('shots/bunker-employee-face.png');
}

// The dweller experiment: side by side with our player, then up close.
if (existsSync(PACK + 'dweller-13.json')) {
  await page.goto(url + '?room=dormitory&compare=1&px=1');
  await page.waitForTimeout(2500);
  const all = await page.evaluate(() => {
    const s = window.__bunker, c = s.cameras.main, at = (o) => ({ x: (o.x - c.worldView.x) * c.zoom, y: (o.y - c.worldView.y) * c.zoom });
    return [...s.compareHeroes.map((h) => at(h.spr)), ...s.dwellers.map((d) => at(d.body))];
  });
  const xs = all.map((p) => p.x), ys = all.map((p) => p.y);
  await page.screenshot({ path: 'shots/bunker-compare.png', clip: { x: Math.min(...xs) - 60, y: Math.min(...ys) - 150, width: Math.max(...xs) - Math.min(...xs) + 120, height: Math.max(...ys) - Math.min(...ys) + 190 } });
  const sheet = await page.evaluate(() => window.__bunker.textures.get('toon').getSourceImage().toDataURL());
  await sharp(Buffer.from(sheet.split(',')[1], 'base64')).flatten({ background: '#cfd8d0' }).toFile('shots/bunker-toon-sheet.png');
  // The front four (hero, toon, 1.3×, 1.8×), the others emoting, blown up 3× with hard pixels.
  await page.keyboard.press('Digit3');
  await page.waitForTimeout(450);
  const front = [all[0], all[3], all[4], all[5]];
  const fx = front.map((p) => p.x), fy = front.map((p) => p.y);
  const clip = { x: Math.round(Math.min(...fx) - 50), y: Math.round(Math.min(...fy) - 150), width: Math.round(Math.max(...fx) - Math.min(...fx) + 110), height: 170 };
  await sharp(await page.screenshot({ clip })).resize({ width: clip.width * 3, kernel: 'nearest' }).toFile('shots/bunker-compare-emote.png');

  // The faces as packed, before the room's light and pixel filter.
  const tiles = [];
  let x = 0;
  for (const name of ['dweller-13', 'dweller-18']) {
    const m = JSON.parse(await (await import('node:fs/promises')).readFile(PACK + name + '.json', 'utf8'));
    for (const ov of ['badge']) {
      const sheet = await sharp({ create: { width: m.columns * m.frameWidth, height: Math.ceil(m.frames / m.columns) * m.frameHeight, channels: 4, background: '#cfd8d0' } })
        .composite([...m.layers, ov].map((l) => ({ input: `${PACK}${name}-${l}.png` }))).png().toBuffer();
      for (const d of ['SW', 'S', 'SE']) {
        const i = m.anims.idle[d][0];
        tiles.push({ input: await sharp(sheet).extract({ left: (i % m.columns) * m.frameWidth + 14, top: Math.floor(i / m.columns) * m.frameHeight, width: 50, height: 50 }).resize({ width: 250, kernel: 'nearest' }).toBuffer(), left: x, top: 0 });
        x += 252;
      }
    }
  }
  await sharp({ create: { width: x, height: 250, channels: 4, background: '#444' } }).composite(tiles).png().toFile('shots/bunker-dweller-face.png');

  // The hybrid in every facing, standing and mid-stride.
  await page.goto(url + '?room=dormitory&as=hybrid&px=1');
  await page.waitForTimeout(2500);
  const tiles8 = [];
  for (const [i, d] of ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW'].entries()) for (const [j, walking] of [false, true].entries()) {
    const at = await page.evaluate(([d, walking]) => {
      const s = window.__bunker, r = s.roomDweller, c = s.cameras.main;
      s.updateDwellers = () => {}; // hold him still in this pose
      r.facing = d; r.walking = walking; r.update(0.31);
      return { x: (r.body.x - c.worldView.x) * c.zoom, y: (r.body.y - c.worldView.y) * c.zoom };
    }, [d, walking]);
    await page.waitForTimeout(60);
    const shot = await page.screenshot({ clip: { x: Math.round(at.x - 50), y: Math.round(at.y - 120), width: 100, height: 130 } });
    tiles8.push({ input: await sharp(shot).resize({ width: 200, kernel: 'nearest' }).toBuffer(), left: i * 202, top: j * 262 });
  }
  await sharp({ create: { width: 8 * 202, height: 524, channels: 4, background: '#222' } }).composite(tiles8).png().toFile('shots/bunker-hybrid-dirs.png');

  // In the room: he stands by the reactor; walk up to him and he says hello. Then play as him.
  await page.goto(url + '?room=dormitory&player=pixel&px=1');
  await page.waitForTimeout(2500);
  await page.evaluate(() => { const s = window.__bunker; s.pos = { x: 5.4, y: 7.2 }; s.face = 'SE'; });
  await page.waitForTimeout(700);
  const room = await page.screenshot({ clip: { x: 560, y: 360, width: 340, height: 260 } });
  await page.goto(url + '?room=dormitory&as=hybrid&px=1');
  await page.waitForTimeout(2500);
  await page.keyboard.down('KeyS'); await page.keyboard.down('KeyD');
  await page.waitForTimeout(500);
  const p = await page.evaluate(() => { const s = window.__bunker, c = s.cameras.main, b = s.roomDweller.body; return { x: (b.x - c.worldView.x) * c.zoom, y: (b.y - c.worldView.y) * c.zoom }; });
  const walking = await page.screenshot({ clip: { x: Math.round(p.x - 170), y: Math.round(p.y - 190), width: 340, height: 260 } });
  await page.keyboard.up('KeyS'); await page.keyboard.up('KeyD');
  const [a, b] = await Promise.all([room, walking].map((img) => sharp(img).resize({ width: 680, kernel: 'nearest' }).toBuffer()));
  await sharp({ create: { width: 1370, height: 520, channels: 4, background: '#111' } }).composite([{ input: a, left: 0, top: 0 }, { input: b, left: 690, top: 0 }]).png().toFile('shots/bunker-dweller-room.png');
}

// The Lobby: the whole room shut and open, a normal view by the rug, then the door up
// close with him beside it, and mid-roll.
await page.goto(url + '?whole');
await page.waitForTimeout(2500);
// Once the board has its figures and its flaps have settled.
for (let i = 0; i < 20 && !(await page.evaluate(() => !!window.__bunker.content.board.data)); i++) await page.waitForTimeout(500);
await page.waitForTimeout(3000);
await page.screenshot({ path: 'shots/lobby-closed.png' });
await page.evaluate(() => window.__bunker.content.door.toggle());
await page.waitForTimeout(3300);
await page.screenshot({ path: 'shots/lobby-open.png' });
await page.goto(url);
await page.waitForTimeout(2000);
await page.evaluate(() => { const s = window.__bunker; s.pos = { x: 8.4, y: 9.0 }; s.face = 'SE'; });
await page.waitForTimeout(1800);
await page.screenshot({ path: 'shots/lobby-rug.png' });
await page.evaluate(() => { const s = window.__bunker; s.pos = { x: s.content.door.gx - 2.25, y: 1.05 }; s.face = 'SE'; });
await page.waitForTimeout(1800);
const doorClip = await page.evaluate(() => {
  const s = window.__bunker, c = s.cameras.main, i = s.content.door.img;
  const x = (i.x - c.worldView.x) * c.zoom, y = (i.y - c.worldView.y) * c.zoom;
  return { x: Math.max(0, Math.round(x - 330)), y: Math.max(0, Math.round(y - 250)), width: 640, height: 430 };
});
await page.screenshot({ path: 'shots/lobby-door.png', clip: doorClip });
await page.evaluate(() => window.__bunker.content.door.toggle());
await page.waitForTimeout(1100);
await page.screenshot({ path: 'shots/lobby-rolling.png', clip: { ...doorClip, width: 760 } });
// Reception: him at the desk, Doris turned to him; then what she says.
await page.evaluate(() => { const s = window.__bunker; s.pos = { x: 5.0, y: 8.1 }; s.face = 'NW'; });
await page.waitForTimeout(1500);
const deskClip = await page.evaluate(() => {
  const s = window.__bunker, c = s.cameras.main, t = s.content.reception.doris.top;
  const x = (t.x - c.worldView.x) * c.zoom, y = (t.y - c.worldView.y) * c.zoom;
  return { x: Math.max(0, Math.round(x - 300)), y: Math.max(0, Math.round(y - 150)), width: 700, height: 440 };
});
await page.screenshot({ path: 'shots/lobby-reception.png', clip: deskClip });
await page.keyboard.press('KeyE');
await page.waitForTimeout(500);
await page.screenshot({ path: 'shots/lobby-talk.png', clip: deskClip });
// The lounge, him walking up to it.
await page.evaluate(() => { const s = window.__bunker; s.pos = { x: 6.3, y: 3.9 }; s.face = 'NW'; });
await page.waitForTimeout(1500);
const cornerClip = await page.evaluate(() => {
  const s = window.__bunker, c = s.cameras.main, x = ((3.3 - 3.0) * 55.25 - c.worldView.x) * c.zoom, y = ((3.3 + 3.0) * 39.25 - c.worldView.y) * c.zoom;
  return { x: Math.max(0, Math.round(x - 380)), y: Math.max(0, Math.round(y - 330)), width: 760, height: 470 };
});
await page.screenshot({ path: 'shots/lobby-lounge.png', clip: cornerClip });
// The Glow-Cola machine, lit because he stands at it.
await page.evaluate(() => { const s = window.__bunker; s.pos = { x: 4.42, y: 1.35 }; s.face = 'NE'; });
await page.waitForTimeout(1500);
const colaClip = await page.evaluate(() => {
  const s = window.__bunker, c = s.cameras.main, x = ((4.4 - 0.4) * 55.25 - c.worldView.x) * c.zoom, y = ((4.4 + 0.4) * 39.25 - c.worldView.y) * c.zoom;
  return { x: Math.max(0, Math.round(x - 330)), y: Math.max(0, Math.round(y - 330)), width: 660, height: 470 };
});
await page.screenshot({ path: 'shots/lobby-cola.png', clip: colaClip });
// The Production Office board, once the chain has answered (or LINE DOWN), then its view.
await page.evaluate(() => { const s = window.__bunker; s.pos = { x: 14.6, y: 6.5 }; s.face = 'NE'; });
for (let i = 0; i < 20 && !(await page.evaluate(() => !!window.__bunker.content.board.data)); i++) await page.waitForTimeout(500);
await page.waitForTimeout(2500);
const boardClip = await page.evaluate(() => {
  const s = window.__bunker, c = s.cameras.main, t = s.content.board.top;
  const x = (t.x - c.worldView.x) * c.zoom, y = (t.y - c.worldView.y) * c.zoom;
  return { x: Math.max(0, Math.round(x - 400)), y: Math.max(0, Math.round(y - 60)), width: 800, height: 470 };
});
await page.screenshot({ path: 'shots/lobby-board.png', clip: boardClip });
await page.keyboard.press('KeyE');
await page.waitForTimeout(500);
await page.screenshot({ path: 'shots/lobby-board-view.png' });
await page.keyboard.press('Escape');
// The Daily Glow, then its reading view; the map on the wall.
await page.evaluate(() => { const s = window.__bunker; s.pos = { x: 18.4, y: 10.4 }; s.face = 'NE'; });
await page.waitForTimeout(1500);
const newsClip = await page.evaluate(() => {
  const s = window.__bunker, c = s.cameras.main, x = ((18.8 - 9.2) * 55.25 - c.worldView.x) * c.zoom, y = ((18.8 + 9.2) * 39.25 - c.worldView.y) * c.zoom;
  return { x: Math.max(0, Math.round(x - 330)), y: Math.max(0, Math.round(y - 300)), width: 660, height: 430 };
});
await page.screenshot({ path: 'shots/lobby-news.png', clip: newsClip });
await page.keyboard.press('KeyE');
await page.waitForTimeout(500);
await page.screenshot({ path: 'shots/lobby-news-view.png' });
await page.keyboard.press('Escape');
await page.evaluate(() => { const s = window.__bunker; s.pos = { x: 17.55, y: 10.0 }; s.face = 'NE'; });
await page.waitForTimeout(1500);
await page.screenshot({ path: 'shots/lobby-papers.png', clip: newsClip });
await page.keyboard.press('KeyE');
await page.waitForTimeout(800);
await page.screenshot({ path: 'shots/lobby-papers-view.png' });
await page.keyboard.press('Escape');   // back to the stand
await page.keyboard.press('Escape');   // and closed
await page.evaluate(() => { const s = window.__bunker; s.pos = { x: 7.3, y: 1.3 }; s.face = 'NE'; });
await page.waitForTimeout(1500);
const mapClip = await page.evaluate(() => {
  const s = window.__bunker, c = s.cameras.main, x = (7.0 * 55.25 - c.worldView.x) * c.zoom, y = (7.0 * 39.25 - 170 - c.worldView.y) * c.zoom;
  return { x: Math.max(0, Math.round(x - 300)), y: Math.max(0, Math.round(y - 190)), width: 640, height: 430 };
});
await page.screenshot({ path: 'shots/lobby-map.png', clip: mapClip });
await page.keyboard.press('KeyE');
await page.waitForTimeout(700);
await page.screenshot({ path: 'shots/lobby-map-view.png' });
await page.keyboard.press('Escape');
await page.goto(url + '?whole&noart');
await page.waitForTimeout(2500);
await page.screenshot({ path: 'shots/lobby-noart.png' });
// The elevator: its panel, then the ride down and the arrival in the mine.
await page.goto(url);
await page.waitForTimeout(3000);
await page.evaluate(() => { const s = window.__bunker; s.pos = { x: 18.0, y: 1.1 }; s.face = 'NE'; });
await page.waitForTimeout(1500);
await page.screenshot({ path: 'shots/lobby-lift-lit.png' });
await page.keyboard.press('KeyE');
await page.waitForTimeout(800);
await page.screenshot({ path: 'shots/lobby-lift.png' });
await page.click('#lift .btn:nth-child(2)'); // 1 · THE WORKS
await page.waitForTimeout(3000);
await page.screenshot({ path: 'shots/lobby-ride.png' });
// (No reload: the mine is built in the same page, src/world.ts.)
await page.waitForFunction(() => window.__bunker?.room?.id === 'mine' && location.search.includes('room=mine'), null, { timeout: 10000 });
await page.waitForTimeout(3200);
await page.screenshot({ path: 'shots/mine-arrive.png' });
await page.goto(url + '?room=mine&whole');
await page.waitForTimeout(3000);
await page.screenshot({ path: 'shots/mine-whole.png' });
await page.goto(url + '?room=mine');
await page.waitForTimeout(3000);
await page.evaluate(() => { const s = window.__bunker; s.pos = { x: 9.0, y: 4.6 }; s.face = 'NW'; });
await page.waitForTimeout(1500);
const borerClip = await page.evaluate(() => {
  const s = window.__bunker, c = s.cameras.main, x = ((7.0 - 2.2) * 55.25 - c.worldView.x) * c.zoom, y = ((7.0 + 2.2) * 39.25 - c.worldView.y) * c.zoom;
  return { x: Math.max(0, Math.round(x - 520)), y: Math.max(0, Math.round(y - 560)), width: 1040, height: 760 };
});
await page.screenshot({ path: 'shots/mine-borer.png', clip: borerClip });
await page.goto(url + '?room=mine&whole&noart');
await page.waitForTimeout(2500);
await page.screenshot({ path: 'shots/mine-noart.png' });

await page.goto(url + '?room=dormitory&noart');
await page.waitForTimeout(2500);
await page.screenshot({ path: 'shots/bunker-noart.png' });

// West of the Lobby: the corridor, the Pension Office, the Vault.
const look = async (q, path, at) => {
  await page.goto(url + q);
  await page.waitForTimeout(3000);
  if (at) {
    if (at.pos) await page.evaluate((p) => { const s = window.__bunker; s.place(p.pos, p.face ?? 'NE'); }, at);
    await page.evaluate(({ gx, gy, up, zoom }) => { const s = window.__bunker, c = s.cameras.main; s.followCamera = () => {}; c.setZoom(zoom); c.centerOn((gx - gy) * 55.25, (gx + gy) * 39.25 - up); }, at);
    await page.waitForTimeout(1200);
  }
  await page.screenshot({ path });
};
// Each room of the Main Floor with the rooms next door in sight.
for (const [r, n, pos] of [['lobby', 1, { x: 1.9, y: 6 }], ['west', 2, { x: 6, y: 1.6 }], ['pension', 2, { x: 5.4, y: 5.8 }], ['vault', 1, { x: 12.6, y: 6.6 }]]) {
  await page.goto(`${url}?room=${r}`);
  await page.waitForFunction((n) => window.__bunker?.beside.length === n, n, { timeout: 30000 });
  await page.evaluate((p) => window.__bunker.place(p, 'S'), pos);
  await page.waitForTimeout(1800);
  await page.screenshot({ path: `shots/floor-${r}.png` });
}
await look('?room=west&whole', 'shots/west-whole.png');
await look('?room=west', 'shots/west-window.png', { gx: 5.6, gy: 0, up: 110, zoom: 1.8, pos: { x: 5.2, y: 1.7 } });
await look('?room=pension&whole', 'shots/pension-whole.png');
await look('?room=pension', 'shots/pension-clock.png', { gx: 5.5, gy: 0.6, up: 140, zoom: 1.9, pos: { x: 5.1, y: 1.4 } });
await look('?room=vault&whole', 'shots/vault-whole.png');
await look('?room=vault', 'shots/vault-columns.png', { gx: 5.1, gy: 7.6, up: 110, zoom: 2.6, pos: { x: 6.6, y: 7.6 }, face: 'NW' });
await look('?room=vault', 'shots/vault-columns-2.png', { gx: 7.9, gy: 3.0, up: 110, zoom: 1.9, pos: { x: 8.6, y: 5.2 } });
const noart = [];
for (const r of ['west', 'pension', 'vault']) { await page.goto(`${url}?room=${r}&whole&noart`); await page.waitForTimeout(2500); noart.push(await sharp(await page.screenshot()).resize({ width: 480 }).toBuffer()); }
await sharp({ create: { width: 1448, height: 300, channels: 3, background: '#0b100e' } })
  .composite(noart.map((input, i) => ({ input, left: i * 484, top: 0 }))).png().toFile('shots/rooms-noart.png');
// The four at one zoom, each centred, him in it for scale.
const sizes = [];
for (const [r, pos] of [['lobby', { x: 10, y: 9.1 }], ['west', { x: 6, y: 1.6 }], ['pension', { x: 5.5, y: 3.2 }], ['vault', { x: 10.5, y: 8.4 }]]) {
  await page.goto(url + (r === 'lobby' ? '' : '?room=' + r)); await page.waitForTimeout(3000);
  await page.evaluate((p) => { const s = window.__bunker, c = s.cameras.main, f = s.room.frame; s.place(p, 'SE'); s.followCamera = () => {}; s.fitCamera = () => {}; c.setZoom(0.56); c.centerOn(f.cx, f.cy); }, pos);
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `shots/size-${r}.png` }); sizes.push(`shots/size-${r}.png`);
}
const small = await Promise.all(sizes.map((f) => sharp(f).resize({ width: 720 }).toBuffer()));
await sharp({ create: { width: 1444, height: 904, channels: 3, background: '#0b100e' } })
  .composite(small.map((input, i) => ({ input, left: (i % 2) * 724, top: Math.floor(i / 2) * 454 }))).png().toFile('shots/size-compare.png');

// On a phone, by touch.
const hand = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
for (const r of ['lobby', 'vault', 'mine']) {
  await hand.goto(url + (r === 'lobby' ? '' : '?room=' + r)); await hand.waitForTimeout(5000);
  await hand.screenshot({ path: `shots/phone-${r}.png` });
}
await hand.goto(url); await hand.waitForTimeout(3000);
await hand.tap('#geiger'); await hand.waitForTimeout(400); await hand.screenshot({ path: 'shots/phone-panel.png' }); await hand.tap('#geiger');
await hand.evaluate(() => { const s = window.__bunker; s.interact.list.find((e) => e.name === 'Map').use(); });
await hand.waitForTimeout(500); await hand.screenshot({ path: 'shots/phone-map.png' });

console.log('saved shots/bunker.png, -stand, -walk-se/-ne/-sw, -prompt, -notice, -reading, -employee(-face), -hairdos(-back), -facings, -px1/2/3, -compare(-emote), -toon-sheet, -hybrid-dirs, -dweller-face, -dweller-room, -noart, dormitory, lobby-closed/-open/-rug/-door/-rolling/-reception/-talk/-lounge/-cola/-board/-board-view/-news/-news-view/-papers/-papers-view/-map/-noart/-lift-lit/-lift/-ride, mine-arrive/-whole/-borer/-noart, west-whole/-window, pension-whole/-clock, vault-whole/-columns/-columns-2, rooms-noart, floor-lobby/-west/-pension/-vault, size-lobby/-west/-pension/-vault/-compare, phone-lobby/-vault/-mine/-panel/-map');
await browser.close();
await server.close();
