// How long until the game shows, on a phone with 4G (9 Mbps) and a slow processor (4x): node test-start.mjs [lobby|mine|landing] [fast]
// The chain isn't asked anything. Needs serve.mjs.
import { PHONE, launch, PRACTICE } from './browser.mjs';
const what = process.argv[2] || 'lobby', fast = process.argv[3] === 'fast', b = await launch(), ctx = await b.newContext(PHONE), p = await ctx.newPage(); let bytes = 0, errors = [];
p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|net::/.test(m.text())) errors.push(m.text()); });
const c = await ctx.newCDPSession(p); await c.send('Network.enable'); await c.send('Network.setBlockedURLs', { urls: ['*/rpc', '*robinhood.com*', '*geckoterminal*', '*blockscout*', '*/prices', '*/fund'] });   // (a route would turn the cache off)
 const got = {};
const t0 = Date.now(); c.on('Network.requestWillBeSent', (e) => { got[e.requestId] = { u: e.request.url.replace(/^https?:\/\/[^/]+/, ''), at: Date.now() - t0 }; });
c.on('Network.loadingFinished', (e) => { bytes += e.encodedDataLength; const g = got[e.requestId]; if (g && process.env.LIST && e.encodedDataLength > 15000) console.log(String(g.at).padStart(6), String(Date.now() - t0).padStart(6), String(Math.round(e.encodedDataLength / 1000)).padStart(5) + ' kB', g.u.slice(0, 70)); });
if (!fast) { await c.send('Network.emulateNetworkConditions', { offline: false, latency: 60, downloadThroughput: 9e6 / 8, uploadThroughput: 3e6 / 8 }); await c.send('Emulation.setCPUThrottlingRate', { rate: 4 }); }
const shown = (ms = 40000) => p.waitForFunction(() => document.getElementById('bk-load')?.hidden && document.getElementById('bk-frame')?.contentWindow.__bunker, null, { timeout: ms, polling: 50 });
let t = Date.now();
if (what === 'landing') { await p.goto(PRACTICE + '#', { waitUntil: 'commit' }); await p.waitForTimeout(8000); t = Date.now(); await p.evaluate(() => { location.hash = '#bunker'; }); }
else await p.goto(PRACTICE + (what === 'lobby' ? '#bunker' : '#bunker/' + what), { waitUntil: 'commit' });
if (!await shown(18000).then(() => true, () => false)) { console.log(what, 'NOT SHOWN in 18 s |', await p.evaluate(() => [location.hash, document.readyState, document.getElementById('bk-load')?.hidden, !!document.getElementById('bk-frame')?.contentWindow.__bunker].join(' ')), '|', errors.join(' | ').slice(0, 600)); await p.screenshot({ path: `shots/start-${what}.png` }); await b.close(); process.exit(1); }
console.log(what, 'shown after', ((Date.now() - t) / 1000).toFixed(1), 's,', (bytes / 1e6).toFixed(1), 'MB'); await p.screenshot({ path: `shots/start-${what}.png` });
const staff = await p.waitForFunction(() => document.getElementById('bk-frame').contentWindow.__bunker.staffed, null, { timeout: 25000 }).then(() => true, () => false);
console.log(staff ? 'staff in after ' + ((Date.now() - t) / 1000).toFixed(1) + ' s' : 'STAFF NEVER CAME'); await p.waitForTimeout(6000);
console.log('Doris walks:', await p.evaluate(() => { const s = document.getElementById('bk-frame').contentWindow.__bunker, x = s.textures.exists('doris-walk') && s.textures.get('doris-walk'); return x ? x.context.getImageData(0, 0, 104, 184).data.some((v) => v) : 'no sheet'; }), '| team', await p.evaluate(() => document.getElementById('bk-frame').contentWindow.__bunker.crew.team.size), '|', errors.length ? 'ERRORS ' + errors.slice(0, 3).join(' | ').slice(0, 400) : 'no errors');
await p.screenshot({ path: `shots/start-${what}-later.png` }); await b.close();
