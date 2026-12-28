// The website's own worker (website/_worker.js): keeping an employee with a wallet. An ordinary wallet's signature it checks by itself, only
// a smart wallet's is asked of the chain. Without a browser, with made-up wallets and a pretend chain (signer.mjs). Nothing leaves this machine.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, beforeEach, describe, test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { digest, outside, recover, signerOf, smart, wallet } from './signer.mjs';

const dir = mkdtempSync(join(tmpdir(), 'website-worker-')), file = join(dir, 'worker.mjs'), text = readFileSync(fileURLToPath(new URL('../../website/_worker.js', import.meta.url)), 'utf8');
writeFileSync(file, text + '\nexport { employeeText };\n');
const { default: site, employeeText } = await import(pathToFileURL(file)); rmSync(dir, { recursive: true, force: true });

const N = 0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141n, h64 = (n) => n.toString(16).padStart(64, '0'), any = () => BigInt('0x' + randomBytes(32).toString('hex'));
const parts = (signature) => [parseInt(signature.slice(130), 16), BigInt('0x' + signature.slice(2, 66)), BigInt('0x' + signature.slice(66, 130))];

describe('whose signature it is', () => {
  // The example evm.codes gives for ecrecover, and two signed by ethers with keys that anybody knows (forty-six over and over, and one).
  test('known ones', () => {
    assert.equal(signerOf('456e9aea5e197a1f1af7a3e85a3212fa4049a3ba34c2289b4c860fc0b0c64ef3', 28, 0x9242685bf161793cc25603c231bc2f568eb630ea16aa137d2664ac8038825608n, 0x4f8ae3bd7535248d0bd448298cc2e2071e56992d0774dc340c368ae950852adan), '0x7156526fbd7a3c72969b54f64e42c10fbb768c8a');
    assert.equal(signerOf(digest('hello'), 27, 0xf63c93dc642a4839770b35abf9cb304ac2f1b5463d9a9abd87546feaa0af992en, 0x659cf087c433e45c45f6135cb819ab1922c6359dbb1b8c8d7a54141de2cd4bebn), '0x9d8a62f656a8d1615c1294fd71e9cfb3e4855a4f');
    assert.equal(signerOf(digest('☢️ Glowing Futures'), 27, 0xab4e9d758bfe779973160310fc9b96f812f364eeb5ac86e36c84d5adef233023n, 0x555b4727b72b4748c35ff5a23c34959a16e1e3e4c18e7559f66a4ead1334124an), '0x7e5f4552091a69125d5dfcb7b8c2659029395bdf');
  });

  test('by many wallets: theirs, and not for another text, another half or with a digit changed; anything at all, as the other way of working it out has it', () => {
    for (let i = 0; i < 40; i++) {
      const w = wallet(), t = 'text ' + i, hash = digest(t), [v, r, s] = parts(w.sign(t)); assert.equal(signerOf(hash, v, r, s), w.address); assert.equal(signerOf(hash, 55 - v, r, N - s), w.address, 'the other s, as the chain has it');
      assert.notEqual(signerOf(digest(t + '!'), v, r, s), w.address); assert.notEqual(signerOf(hash, 55 - v, r, s), w.address); assert.notEqual(signerOf(hash, v, r, s ^ 1n), w.address); assert.notEqual(signerOf(hash, v, r ^ 1n, s), w.address);
      const [a, b, z] = [any() % N, any() % N, h64(any())], k = 27 + (i & 1); assert.equal(signerOf(z, k, a, b), recover(z, BigInt(k), a, b) ?? null);
    }
  });

  test('what no key can have made, and sums that meet', () => {
    const z = h64(5n), Gx = 0x79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798n;
    for (const [v, r, s] of [[27, 0n, 1n], [27, 1n, 0n], [27, N, 1n], [28, 1n, N], [28, N + 5n, 1n], [29, 1n, 1n], [26, 1n, 1n], [0, 1n, 1n], [NaN, 1n, 1n], [27, 5n, 1n]]) assert.equal(signerOf(z, v, r, s), null, `${v} ${r} ${s}`);
    for (const v of [27, 28]) for (const [a, s] of [[1n, 1n], [Gx, Gx], [1n, N - 1n], [N - 1n, 1n], [2n, 1n], [1n, 2n], [N + 1n, 1n]]) assert.equal(signerOf(h64(a), v, Gx, s), recover(h64(a), BigInt(v), Gx, s) ?? null, `${v} ${a} ${s}`);
    // Both the same point the other way up: nothing is left, and that is nobody's.
    assert.equal(signerOf(h64(1n), 27, Gx, 1n), null);
  });
});

const ONE = 'https://private-one.test/', TWO = 'https://private-two.test/', PUBLIC = 'https://rpc.mainnet.chain.robinhood.com', HERE = 'https://glowingfutures.xyz', real = globalThis.fetch;
const LOOKS = Object.fromEntries('face skin hair colour eyes eyeColour brow nose age facial glasses hat build height outfit fabric trim boots walk idle mood'.split(' ').map((k) => [k, 0]));
// What providers say when the allowance is used up: some with a status, some with an error in an ordinary answer.
const answers = { chain: (body) => real(chain.url, { method: 'POST', body }), 'used up': () => new Response('{"error":"limit"}', { status: 429 }), 'used up too': () => Response.json({ jsonrpc: '2.0', id: 1, error: { code: -32005, message: 'limit reached' } }), gone: () => { throw new Error('gone'); } };
let chain, asked, how, drawer;
const about = (o = {}) => ({ id: '11111111-1111-4111-8111-111111111111', name: 'Glowing Pete', job: 'Miner', traits: LOOKS, at: Date.now(), ...o });
const save = async (w, e = about(), signature = w.sign(employeeText(w.address, e))) => (await site.fetch(new Request(HERE + '/employee', { method: 'POST', headers: { origin: HERE }, body: JSON.stringify({ wallet: w.address, employee: e, signature }) }), env, {})).status;
const env = { RPC_URL: ONE, RPC_URL_2: TWO, EMPLOYEES: { get: async (k) => JSON.parse(drawer.get(k) ?? 'null'), put: async (k, v) => void drawer.set(k, v) } };

describe('keeping an employee with a wallet', () => {
  before(async () => { chain = await outside(); globalThis.fetch = async (url, o) => { asked.push(String(url)); if (!(url in how)) throw new Error('Nobody was to ask ' + url); return answers[how[url]](o.body); }; });
  after(() => { globalThis.fetch = real; chain.close(); });
  beforeEach(() => { asked = []; drawer = new Map(); how = {}; });

  test('an ordinary wallet: kept, and nobody is asked, so it works with everything away', async () => {
    const w = wallet(); assert.equal(await save(w), 200); assert.equal(JSON.parse(drawer.get(w.address)).name, 'Glowing Pete'); assert.deepEqual(asked, []);
  });

  test('somebody else\'s signature, or changed after signing: refused, nothing is kept', async () => {
    how = { [ONE]: 'chain' }; const [w, v] = [wallet(), wallet()], e = about(), good = w.sign(employeeText(w.address, e));
    assert.equal(await save(w, e, v.sign(employeeText(w.address, e))), 401); assert.equal(await save(w, { ...e, name: 'Pete Two' }, good), 401); assert.equal(await save(v, e, good), 401); assert.equal(await save(w, e, good.slice(0, -2) + (good.endsWith('1b') ? '1c' : '1b')), 401); assert.equal(drawer.size, 0); assert.equal(await save(w, e, good), 200);
  });

  test('a smart wallet: the private address is asked, and only that one while it answers', async () => {
    how = { [ONE]: 'chain' }; const w = smart(chain), e = about(); assert.equal(await save({ ...w }, e, '0x' + '12'.repeat(200)), 401, 'not signed'); assert.equal(await save(w, e), 200); assert.deepEqual([...drawer.keys()], [w.address]); assert.deepEqual([...new Set(asked)], [ONE]);
  });

  test('a smart wallet, both allowances used up: the public address is asked, and it is kept', async () => {
    how = { [ONE]: 'used up', [TWO]: 'used up too', [PUBLIC]: 'chain' }; const w = smart(chain); assert.equal(await save(w), 200); assert.ok(drawer.has(w.address)); assert.deepEqual(asked, [ONE, TWO, PUBLIC]);
  });

  test('a smart wallet and nobody answers: not kept, and it says it could not look', async () => {
    how = { [ONE]: 'gone', [TWO]: 'used up', [PUBLIC]: 'used up too' }; assert.equal(await save(smart(chain)), 502); assert.equal(drawer.size, 0);
  });

  test('a page\'s own questions: with the private ones used up the page is told, and asks the public address itself', async () => {
    how = { [ONE]: 'used up', [TWO]: 'used up too' };
    const r = await site.fetch(new Request(HERE + '/rpc', { method: 'POST', headers: { origin: HERE }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_blockNumber', params: [] }) }), env, {}); assert.equal(r.status, 502); assert.deepEqual(asked, [ONE, TWO]);
  });
});
