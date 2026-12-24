// The shared bunker's server, on this machine only:
//   .runtime/node/bin/node world/run.mjs --wallets [--port 8092] [--data file] [--site folder] [--lines file]     people sign in with their own wallet
//   .runtime/node/bin/node world/run.mjs --mock [the same]                      made-up employees, for the tests
//   .runtime/node/bin/node world/run.mjs --mock --erase alice [--data file]     forget somebody, for good
// Needs Node 22 or later, and `npm install` in bunker/ and world/.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

const root = fileURLToPath(new URL('..', import.meta.url)), require = createRequire(import.meta.url);
const { values: o } = parseArgs({ options: { mock: { type: 'boolean' }, wallets: { type: 'boolean' }, rpc: { type: 'string', default: 'https://rpc.mainnet.chain.robinhood.com' }, employees: { type: 'string', default: 'https://glowingfutures.xyz' }, port: { type: 'string', default: '8092' }, data: { type: 'string' }, site: { type: 'string' }, erase: { type: 'string' }, lines: { type: 'string', default: join(root, 'private/doris.json') } } });
o.data ??= join(root, '.runtime/world', o.wallets ? 'wallets.sqlite' : 'local.sqlite');
let built = process.env.WORLD_BUILD;
if (!built) {
  built = mkdtempSync(join(tmpdir(), 'world-'));
  process.on('exit', () => rmSync(built, { recursive: true, force: true }));
  execFileSync(process.execPath, [join(root, 'bunker/node_modules/typescript/bin/tsc'), '-p', join(root, 'world'), '--noEmit', 'false', '--outDir', built], { stdio: 'inherit' });
}
const { erase, start } = require(join(built, 'world/server/node.js'));
if (o.erase !== undefined) {
  try { erase({ mock: o.mock, data: o.data, who: o.erase }); console.log('Erased, from the copies set aside too. An older world put back here won\'t bring them back.'); process.exit(0); }
  catch (e) { console.error(e.message); process.exit(1); }
}
/** The website's own code for signatures and for the employee a wallet keeps, as it is: only its inner parts are made reachable, in a copy.
 * `rpc`: where a signature is checked. `employees`: where the employees that wallets keep are read, and only read: one saved here
 * stays in this process. */
async function fromWebsite({ rpc, employees }) {
  const dir = mkdtempSync(join(tmpdir(), 'world-worker-')), file = join(dir, 'worker.mjs');
  let site;
  try { writeFileSync(file, readFileSync(join(root, 'website/_worker.js'), 'utf8') + '\nexport { signedBy, keccak, readEmployee };\n'); site = await import(pathToFileURL(file)); }
  finally { rmSync(dir, { recursive: true, force: true }); }
  const here = new Map();
  const EMPLOYEES = {
    get: async (wallet) => { if (here.has(wallet)) return here.get(wallet); const r = await fetch(`${employees}/employee?wallet=${wallet}`, { signal: AbortSignal.timeout(4000) }); if (!r.ok) throw new Error('No answer'); return site.readEmployee((await r.json()).employee); },
    put: async (wallet, text) => { here.set(wallet, JSON.parse(text)); },
  };
  const env = { RPC_URL: rpc, EMPLOYEES };
  return {
    keccak: site.keccak, signed: (wallet, text, signature) => site.signedBy(wallet, text, signature, env),
    kept: async (wallet) => (await EMPLOYEES.get(wallet))?.traits,
    employee: async ({ method, url, origin, body }) => { const r = await site.default.fetch(new Request(url, { method, body, headers: origin ? { origin } : {} }), env, { waitUntil() {} }); return { status: r.status, body: await r.text() }; },
  };
}
const log = (entry) => console.log(JSON.stringify(entry));
const server = await start({ Sockets: require('ws').WebSocketServer, mock: o.mock, wallets: o.wallets ? await fromWebsite(o) : undefined, port: Number(o.port), data: o.data, site: o.site, lines: o.lines, log }).catch((e) => { console.error(e.message); process.exit(1); });
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, async () => process.exit((await server.stop()) ? 0 : 1));
