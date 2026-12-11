// Zaps in with ETH, USDG and ETH + CAPS, stakes LP, advances a day, claims, withdraws and exits, printing each step.
import { open, text } from './drive.mjs';
const { browser, page } = await open(Number(process.env.WIDTH || 1280));
const anvil = (method, params = []) => fetch('http://127.0.0.1:8545', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) }).then(r => r.json());
const settled = () => page.waitForFunction(() => { const t = document.getElementById('f-status').textContent; return t && !t.includes('confirm in your wallet'); }, null, { timeout: 120000 });
const flat = async sel => (await text(page, sel)).replace(/\n/g, ' | ');
const quoted = () => page.waitForFunction(() => !document.getElementById('f-z-get').hidden && !document.getElementById('f-z-go').disabled, null, { timeout: 60000 });
const gauges = async () => console.log('  gauges:', await flat('#lpfarm .r-gauges'), '\n  me:', await flat('.f-stats'));
await page.waitForFunction(() => document.getElementById('f-total').textContent !== '--', null, { timeout: 90000 });
console.log('hero:', await text(page, '#b-title')); await gauges();
if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + '-0.png', fullPage: false, clip: { x: 0, y: 0, width: Number(process.env.WIDTH || 1280), height: 1800 } });

await page.fill('#f-z-input', '0.05'); await quoted();
console.log('eth quote:', await flat('#f-zap'));
if (process.env.SHOT) { const el = await page.$('#lpfarm'); await el.screenshot({ path: process.env.SHOT + '-1.png' }); }
await page.click('#f-z-go'); await settled(); console.log('eth zap:', await text(page, '#f-status')); await gauges();

await page.click('#f-pay-usdg'); await page.fill('#f-z-input', '20'); await quoted();
console.log('usdg quote:', await flat('#f-zap'));
await page.click('#f-z-go'); await settled(); console.log('usdg zap:', await text(page, '#f-status')); await gauges();

await page.click('#f-pay-pair'); await page.fill('#f-z-input', '0.02'); await page.click('#f-z-caps-match'); await quoted();
console.log('pair quote:', await flat('#f-zap'));
await page.click('#f-z-go'); await settled(); console.log('pair zap:', await text(page, '#f-status')); await gauges();

await page.click('#f-tab-stake'); await page.click('#f-s-max'); console.log('stake:', await flat('#f-stake'));
await page.click('#f-s-go'); await settled(); console.log('stake LP:', await text(page, '#f-status')); await gauges();

await anvil('evm_increaseTime', [86400]); await anvil('evm_mine');
await page.evaluate(() => window.dispatchEvent(new Event('farm-shown'))); await page.waitForTimeout(2500); await gauges();
await page.click('#f-claim'); await settled(); console.log('claim:', await text(page, '#f-status'));

await page.click('#f-tab-withdraw'); await page.fill('#f-w-input', '5'); await page.waitForTimeout(300);
await page.click('#f-w-go'); await settled(); console.log('withdraw 5:', await text(page, '#f-status')); await gauges();
await page.click('#f-exit'); await settled(); console.log('exit:', await text(page, '#f-status')); await gauges();
console.log('gas:', JSON.stringify(await page.evaluate(() => window.__sent)));
if (process.env.SHOT) { const el = await page.$('#lpfarm'); await el.screenshot({ path: process.env.SHOT + '-2.png' }); }
await browser.close();
