// Reads every jackpot won so far from the chain (about a minute) and prints `jackpotRead` for website/index.html.
import { readFileSync } from 'node:fs';
const page = readFileSync(new URL('../../website/index.html', import.meta.url), 'utf8'), URL_ = 'https://rpc.mainnet.chain.robinhood.com', STEP = 200000;
const jackpot = page.match(/jackpot: "(0x\w+)"/)[1], first = Number(page.match(/jackpotFromBlock: (\d+)/)[1]);
const ask = async (b) => { for (let i = 0; i < 6; i++) { try { const j = await (await fetch(URL_, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b), signal: AbortSignal.timeout(25000) })).json(); if (![].concat(j).some((x) => x.error)) return j; } catch { /* again */ } await new Promise((k) => setTimeout(k, 3000 * (i + 1))); } throw Error('The node refuses. Try again later.'); };
const to = Number((await ask({ jsonrpc: '2.0', id: 1, method: 'eth_blockNumber', params: [] })).result) - 2000, parts = [], wins = [];
for (let a = first; a <= to; a += STEP) parts.push([a, Math.min(to, a + STEP - 1)]);
for (let i = 0; i < parts.length; i += 10) {
  const r = await ask(parts.slice(i, i + 10).map(([a, b], id) => ({ jsonrpc: '2.0', id, method: 'eth_getLogs', params: [{ address: jackpot, topics: ['0xf75adeadf04a8ca4130d3774f98bdb151c71b80eb8ee92a224bced1c538e9408'], fromBlock: '0x' + a.toString(16), toBlock: '0x' + b.toString(16) }] })));
  for (const l of r.sort((x, y) => x.id - y.id).flatMap((x) => x.result)) wins.push([parseInt(l.topics[1], 16), '0x' + l.topics[2].slice(26), Number(BigInt(l.data.slice(0, 66))) / 1e6, l.transactionHash]);
}
const odds = Number((await ask({ jsonrpc: '2.0', id: 1, method: 'eth_call', params: [{ to: jackpot, data: '0x233de126' }, 'latest'] })).result);
console.log(`  jackpotRead: { to: ${to}, odds: ${odds}, wins: [\n${wins.map((w) => '    ' + JSON.stringify(w).replaceAll(',', ', ')).join(',\n')}] },`);
