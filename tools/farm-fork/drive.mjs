// Opens the site against the anvil fork: RPC calls go to anvil, the Hazard Pay addresses are filled in, and a stand-in
// wallet signs (with ETH value) as the funded test account. Serve the site first: python3 -m http.server 8000 -d website
import { chromium } from 'playwright';
import fs from 'fs';
const ANVIL = 'http://127.0.0.1:8545', USER = '0x3c44cdddb6a900fa2b585dd299e03d12fa4293bc';
const addrs = JSON.parse(fs.readFileSync(new URL('./addrs.json', import.meta.url)));
export async function open(width = 1280) {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width, height: 1800 } });
  page.on('pageerror', e => console.log('PAGEERROR', e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load|ERR_|net::/.test(m.text())) console.log('CONSOLE', m.text()); });
  await page.route('**/*', async route => {
    const u = route.request().url();
    if (u.includes('/rpc') || u.includes('rpc.mainnet.chain.robinhood.com')) {
      const r = await fetch(ANVIL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: route.request().postData() });
      return route.fulfill({ status: 200, contentType: 'application/json', body: await r.text() });
    }
    if (u.endsWith('/index.html') || u.split('#')[0] === 'http://localhost:8000/') {
      let body = fs.readFileSync(new URL('../../website/index.html', import.meta.url), 'utf8');
      body = body.replace('farm: { farm: "", zap: "" }', `farm: { farm: "${addrs.farm}", zap: "${addrs.zap}" }`);
      return route.fulfill({ status: 200, contentType: 'text/html', body });
    }
    if (u.includes('assets/wallet/')) return route.fulfill({ status: 200, contentType: 'text/javascript', body: '' });
    if (u.startsWith('http://localhost:8000')) return route.continue();
    return route.abort();
  });
  await page.addInitScript(([USER]) => {
    const call = async (method, params) => { const r = await fetch('/rpc', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) }); const j = await r.json(); if (j.error) throw new Error(j.error.message); return j.result; };
    window.GFWallet = { open() {}, address: () => USER, async send({ to, data, value }) {
      const tx = { from: USER, to, data, gas: '0x' + (3000000).toString(16) };
      if (value) tx.value = '0x' + BigInt(value).toString(16);
      const hash = await call('eth_sendTransaction', [tx]);
      for (let i = 0; i < 50; i++) { const rc = await call('eth_getTransactionReceipt', [hash]); if (rc) { if (rc.status !== '0x1') throw new Error('The transaction failed on-chain.'); window.__sent = (window.__sent || []).concat([{ to, gasUsed: parseInt(rc.gasUsed, 16) }]); return hash; } await new Promise(r => setTimeout(r, 200)); }
      throw new Error('timeout'); } };
    window.addEventListener('load', () => setTimeout(() => window.dispatchEvent(new CustomEvent('wallet-change', { detail: { address: USER, chainId: 4663 } })), 300));
  }, [USER]);
  await page.goto('http://localhost:8000/#farm');
  return { browser, page };
}
export const text = (page, sel) => page.$eval(sel, e => e.innerText);
