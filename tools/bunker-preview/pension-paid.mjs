// Adds up every USDG payment the pension has made so far (read only) and prints `pensionRead` for website/index.html.
// A block as argument stops there, to check the one in the page: node pension-paid.mjs 143000000 [blocks a search]
import { readFileSync } from 'node:fs';
const page = readFileSync(new URL('../../website/index.html', import.meta.url), 'utf8'), address = page.match(/pension: "(0x\w+)"/)[1], first = Number(page.match(/PENSION_FROM = (\d+)/)[1]), topic = page.match(/REWARD_PAID = "(0x\w+)"/)[1];
const ask = async (method, params) => { for (let i = 0; i < 6; i++) { try { const j = await (await fetch('https://rpc.mainnet.chain.robinhood.com', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }), signal: AbortSignal.timeout(20000) })).json(); if (j.result) return j.result; } catch { /* again */ } await new Promise((k) => setTimeout(k, 3000 * (i + 1))); } throw Error('The node refuses. Try again later.'); };
const to = Number(process.argv[2]) || Number(await ask('eth_blockNumber', [])) - 2000, step = Number(process.argv[3]) || 2000000; let paid = 0n, n = 0;
for (let a = first; a <= to; a += step) for (const l of await ask('eth_getLogs', [{ address, topics: [topic], fromBlock: '0x' + a.toString(16), toBlock: '0x' + Math.min(to, a + step - 1).toString(16) }])) { paid += BigInt(l.data.slice(0, 66)); n++; }
console.log(`  pensionRead: { to: ${to}, paid: "${paid}" },   // ${n} payments`);
