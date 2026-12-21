// Pictures of the entrance, the Service Desk and the Shift Console, on a desktop and a phone, into shots/.
import { mkdirSync } from 'node:fs';
import { DESK, PHONE, inRoom, launch, open } from './browser.mjs';
mkdirSync('shots', { recursive: true });
const only = process.argv[2], b = await launch();
const want = (n) => !only || n.includes(only);
const jobs = [];
for (const [size, name] of [[DESK, 'desk'], [PHONE, 'phone']]) {
  if (want('landing')) jobs.push((async () => { const p = await open(b, size, '?wallet=auto'); await p.waitForFunction(() => /\d/.test(document.getElementById('ld-pot').textContent), null, { timeout: 30000 }).catch(() => {}); await p.waitForTimeout(1200); await p.screenshot({ path: `shots/${name}-landing.png` }); await p.close(); })());
  if (want('mine')) jobs.push((async () => {
    const p = await open(b, size, '?wallet=auto#bunker/mine', { noHistory: true }); await inRoom(p, 'mine'); await p.waitForTimeout(2500);
    await p.evaluate(() => { const s = document.getElementById('bk-frame').contentWindow.__bunker; s.place({ x: 7.3, y: 8.3 }, 'NW'); });
    await p.waitForTimeout(1800); await p.screenshot({ path: `shots/${name}-mine.png` });
    await p.evaluate(() => window.GFWallet.open()); await p.evaluate(() => { location.hash = '#bunker/mine/shift'; }); await p.waitForFunction(() => /\d/.test(document.querySelector('.m-quote b').textContent), null, { timeout: 30000 }); await p.waitForTimeout(1500);
    await p.screenshot({ path: `shots/${name}-console.png` });
    await p.click('.mc-keys [data-mode="sched"]'); await p.waitForTimeout(1500); await p.screenshot({ path: `shots/${name}-console-sched.png` });
    await p.click('.mc-keys [data-mode="report"]'); await p.waitForTimeout(700); await p.screenshot({ path: `shots/${name}-console-report.png` });
    await p.click('.mc [data-close]'); await p.click('#bk-desk-btn'); await p.waitForTimeout(700); await p.screenshot({ path: `shots/${name}-servicedesk.png` }); await p.close();
  })());
}
const done = await Promise.allSettled(jobs); for (const d of done) if (d.status === 'rejected') console.log('FAILED', String(d.reason).slice(0, 500));
await b.close();
