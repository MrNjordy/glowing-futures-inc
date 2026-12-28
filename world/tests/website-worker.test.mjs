// The website's own worker (website/_worker.js): who it asks when an employee is to be kept with a wallet. Without a browser, with
// made-up wallets and a pretend chain (signer.mjs). Nothing leaves this machine.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, beforeEach, describe, test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { digest, outside, wallet } from './signer.mjs';

const dir = mkdtempSync(join(tmpdir(), 'website-worker-')), file = join(dir, 'worker.mjs'), text = readFileSync(fileURLToPath(new URL('../../website/_worker.js', import.meta.url)), 'utf8');
writeFileSync(file, text + '\nexport { employeeText };\n');
const { default: site, employeeText } = await import(pathToFileURL(file)); rmSync(dir, { recursive: true, force: true });

const ONE = 'https://private-one.test/', TWO = 'https://private-two.test/', PUBLIC = 'https://rpc.mainnet.chain.robinhood.com', HERE = 'https://glowingfutures.xyz', real = globalThis.fetch;
const LOOKS = Object.fromEntries('face skin hair colour eyes eyeColour brow nose age facial glasses hat build height outfit fabric trim boots walk idle mood'.split(' ').map((k) => [k, 0]));
// What providers say when the allowance is used up: some with a status, some with an error in an ordinary answer.
const answers = { chain: (body) => real(chain.url, { method: 'POST', body }), 'used up': () => new Response('{"error":"limit"}', { status: 429 }), 'used up too': () => Response.json({ jsonrpc: '2.0', id: 1, error: { code: -32005, message: 'limit reached' } }), gone: () => { throw new Error('gone'); } };
let chain, asked, how, drawer;
const save = async (w, { signature, ...o } = {}) => {
  const e = { id: '11111111-1111-4111-8111-111111111111', name: 'Glowing Pete', job: 'Miner', traits: LOOKS, at: Date.now(), ...o };
  const r = await site.fetch(new Request(HERE + '/employee', { method: 'POST', headers: { origin: HERE }, body: JSON.stringify({ wallet: w.address, employee: e, signature: signature ?? w.sign(employeeText(w.address, e)) }) }), env, {}); return r.status;
};
const env = { RPC_URL: ONE, RPC_URL_2: TWO, EMPLOYEES: { get: async (k) => JSON.parse(drawer.get(k) ?? 'null'), put: async (k, v) => void drawer.set(k, v) } };

describe('keeping an employee with a wallet', () => {
  before(async () => { chain = await outside(); globalThis.fetch = async (url, o) => { asked.push(String(url)); if (!(url in how)) throw new Error('Nobody was to ask ' + url); return answers[how[url]](o.body); }; });
  after(() => { globalThis.fetch = real; chain.close(); });
  beforeEach(() => { asked = []; drawer = new Map(); how = { [ONE]: 'chain' }; });

  test('the private address answers: only that one is asked', async () => {
    const w = wallet(); assert.equal(await save(w), 200); assert.equal(JSON.parse(drawer.get(w.address)).name, 'Glowing Pete'); assert.deepEqual(asked, [ONE]);
  });

  test('both allowances used up: the public address is asked, and it is kept', async () => {
    how = { [ONE]: 'used up', [TWO]: 'used up too', [PUBLIC]: 'chain' };
    const w = wallet(); assert.equal(await save(w), 200); assert.ok(drawer.has(w.address)); assert.deepEqual(asked, [ONE, TWO, PUBLIC]);
  });

  test('a false signature is refused by the public address as well, a smart wallet is asked there, and nothing false is kept', async () => {
    how = { [ONE]: 'gone', [TWO]: 'used up', [PUBLIC]: 'chain' };
    const [w, v] = [wallet(), wallet()], e = { id: '11111111-1111-4111-8111-111111111111', name: 'Glowing Pete', job: 'Miner', traits: LOOKS, at: Date.now() };
    assert.equal(await save(w, { ...e, signature: v.sign(employeeText(w.address, e)) }), 401); assert.equal(await save(w, { ...e, name: 'Pete Two', signature: w.sign(employeeText(w.address, e)) }), 401); assert.equal(drawer.size, 0);
    const smart = { address: '0x' + '5a'.repeat(20) }, signature = '0x' + '12'.repeat(200); assert.equal(await save(smart, { ...e, signature }), 401);
    chain.smart.set(smart.address, new Set([digest(employeeText(smart.address, e))])); assert.equal(await save(smart, { ...e, signature }), 200); assert.deepEqual([...drawer.keys()], [smart.address]);
  });

  test('nobody answers: not kept, and it says it could not look', async () => {
    how = { [ONE]: 'gone', [TWO]: 'used up', [PUBLIC]: 'used up too' }; const w = wallet(); assert.equal(await save(w), 502); assert.equal(drawer.size, 0);
  });

  test('a page\'s own questions: with the private ones used up the page is told, and asks the public address itself', async () => {
    how = { [ONE]: 'used up', [TWO]: 'used up too' };
    const r = await site.fetch(new Request(HERE + '/rpc', { method: 'POST', headers: { origin: HERE }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_blockNumber', params: [] }) }), env, {}); assert.equal(r.status, 502); assert.deepEqual(asked, [ONE, TWO]);
  });
});
