// The shared bunker's server, on this machine only:
//   .runtime/node/bin/node world/run.mjs --mock [--port 8092] [--data file] [--site folder] [--lines file]
//   .runtime/node/bin/node world/run.mjs --mock --erase alice [--data file]     forget somebody, for good
// Needs Node 22 or later, and `npm install` in bunker/ and world/.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const root = fileURLToPath(new URL('..', import.meta.url)), require = createRequire(import.meta.url);
const { values: o } = parseArgs({ options: { mock: { type: 'boolean' }, port: { type: 'string', default: '8092' }, data: { type: 'string', default: join(root, '.runtime/world/local.sqlite') }, site: { type: 'string' }, erase: { type: 'string' }, lines: { type: 'string', default: join(root, 'private/doris.json') } } });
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
const log = (entry) => console.log(JSON.stringify(entry));
const server = await start({ Sockets: require('ws').WebSocketServer, mock: o.mock, port: Number(o.port), data: o.data, site: o.site, lines: o.lines, log }).catch((e) => { console.error(e.message); process.exit(1); });
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, async () => process.exit((await server.stop()) ? 0 : 1));
