// Doris's private lines: a file on one Mac. It is read whole or not at all, and nobody hears what was in it.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { load } from './harness-more.mjs';
import { hasSqlite } from './storages.mjs';

const { ownLines } = load('world/server/lines.js'), { LINES } = load('world/character/words.js'), dir = mkdtempSync(join(tmpdir(), 'world-lines-')), root = fileURLToPath(new URL('../..', import.meta.url)); after(() => rmSync(dir, { recursive: true, force: true }));
let n = 0; const file = (what) => { const path = join(dir, `${++n}.json`); writeFileSync(path, typeof what === 'string' || Buffer.isBuffer(what) ? what : JSON.stringify(what)); return path; };
const NAMES = ['tray-callback', 'thursday'], good = { version: 1, lines: { thursday: 'A LINEMARK, “quoted”.' } };
const bad = { 'cut short': '{"version":1,"lines":{"thursday":"LINEMARK', 'not text': Buffer.from([0x7b, 0xff, 0xfe]), empty: '', list: [], 'no version': { lines: good.lines }, 'another version': { ...good, version: 2 }, 'something more': { ...good, note: 'LINEMARK' }, 'no lines': { version: 1 }, 'lines in a list': { version: 1, lines: ['LINEMARK'] },
  'a name nobody knows': { version: 1, lines: { ...good.lines, LINEMARK: 'x' } }, 'not a line': { version: 1, lines: { thursday: 5 } }, 'an empty line': { version: 1, lines: { thursday: '' } }, 'spaces round it': { version: 1, lines: { thursday: ' LINEMARK' } }, 'too long': { version: 1, lines: { thursday: 'LINEMARK'.repeat(60) } }, 'two lines': { version: 1, lines: { thursday: 'LINEMARK\nLINEMARK' } } };

test('read whole, or not at all', () => {
  assert.deepEqual(ownLines(file(good), NAMES), { state: 'read', lines: good.lines }); assert.deepEqual(ownLines(file({ version: 1, lines: {} })), { state: 'read', lines: {} });
  for (const path of [undefined, join(dir, 'none.json')]) assert.deepEqual(ownLines(path, NAMES), { state: 'none', lines: {} });
  for (const [what, x] of Object.entries(bad)) assert.deepEqual(ownLines(file(x), NAMES), { state: 'refused', lines: {} }, what); mkdirSync(join(dir, 'folder')); assert.equal(ownLines(join(dir, 'folder'), NAMES).state, 'refused');
  assert.ok(LINES.every((name) => /^[a-z][a-z0-9-]*$/.test(name)));
});

test('the server runs without it, or with it broken, and its log has none of it', { skip: hasSqlite ? false : 'needs Node 22 or later' }, async () => {
  const { start } = load('world/server/node.js'), Sockets = createRequire(new URL('../package.json', import.meta.url))('ws').WebSocketServer;
  for (const [state, lines] of [['none', undefined], ['none', join(dir, 'none.json')], ['read', file({ version: 1, lines: {} })], ...Object.values(bad).map((x) => ['refused', file(x)])]) {
    const log = [], server = await start({ Sockets, mock: true, port: 0, data: join(dir, `world-${++n}`), lines, log: (e) => log.push(e) }); assert.ok(await server.stop()); assert.deepEqual(log.filter((e) => e.type === 'private-lines'), [{ type: 'private-lines', state }]); assert.ok(!/LINEMARK|json/i.test(JSON.stringify(log)), JSON.stringify(log)); }
  const site = join(dir, 'site'); mkdirSync(site); writeFileSync(join(site, 'lines.json'), '{}'); await assert.rejects(start({ Sockets, mock: true, port: 0, data: join(dir, 'w'), site, lines: join(site, 'lines.json') }), /inside the folder/);
});

test('Git doesn\'t take it, and no file that is public holds a line of it', (t) => {
  const git = (...args) => { try { return execFileSync('git', ['-C', root, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } };
  if (!git('rev-parse', '--git-dir')) return t.skip('not a checkout'); assert.equal(git('ls-files', 'private'), ''); let mine; try { mine = JSON.parse(readFileSync(join(root, 'private/doris.json'), 'utf8')); } catch { return; } // not on this machine
  assert.equal(git('check-ignore', 'private/doris.json'), 'private/doris.json', 'add /private/ to .git/info/exclude');
  const lines = Object.values(mine.lines), files = [...git('ls-files', 'world', 'bunker/src').split('\n').map((f) => join(root, f))]; for (const f of ['world/core', 'world/character', 'world/server', 'world/tests']) for (const x of readdirSync(join(root, f))) if (/\.(ts|mjs|cjs)$/.test(x)) files.push(join(root, f, x));
  for (const f of new Set(files)) { let text; try { text = readFileSync(f, 'utf8'); } catch { continue; } assert.ok(!lines.some((l) => text.includes(l)), 'a private line is in ' + f); }
});
