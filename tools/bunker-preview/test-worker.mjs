// The site's /employee (website/_worker.js), without a browser: real signatures from the practice accounts of fork.sh, and a pretend smart wallet.
// Checking a signature is a read, and is asked of the real chain (it needs no state, so an expired copy doesn't matter).
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../website/_worker.js', import.meta.url), 'utf8') + '\nexport { keccak, employeeText };';
const { default: worker, keccak, employeeText } = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));
const RPC = 'http://127.0.0.1:8545', CHAIN = 'https://rpc.mainnet.chain.robinhood.com', real = fetch, SMART = '0x' + '5a'.repeat(20); let smart = '0x1626ba7e' + '0'.repeat(56), down = false;
globalThis.fetch = async (u, o) => { if (down) throw Error('down'); const b = JSON.parse(o.body); return b.params?.[0]?.to === SMART ? new Response(JSON.stringify({ jsonrpc: '2.0', id: 1, result: smart })) : real(u, o); };
const rpc = async (method, params = []) => (await (await real(RPC, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) })).json()).result;
let bad = 0; const check = (n, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'PASS ' : 'FAIL ', n, ok ? '' : more); };
const drawer = new Map(), env = { RPC_URL: CHAIN, EMPLOYEES: { get: async (k) => JSON.parse(drawer.get(k) ?? 'null'), put: async (k, v) => void drawer.set(k, v) } };
const utf = (s) => new TextEncoder().encode(s);
check('keccak: empty', keccak(utf('')) === 'c5d2460186f7233c927e7db2dcc703c0e500b653ca82273b7bfad8045d85a470'); check('keccak: abc', keccak(utf('abc')) === '4e03657aea45a94fc7d47ba826c8d667c0d1e6e33a64a036ec44f58fa12d6c45');
for (const n of [135, 136, 137, 300]) check(`keccak: ${n} bytes`, '0x' + keccak(new Uint8Array(n).fill(7)) === await rpc('web3_sha3', ['0x' + '07'.repeat(n)]));
const [, , USER, OTHER] = await rpc('eth_accounts'), KEYS = 'face skin hair colour eyes eyeColour brow nose age facial glasses hat build height outfit fabric trim boots walk idle mood'.split(' ');
const make = (o = {}) => ({ id: '11111111-1111-4111-8111-111111111111', name: 'Glowing Pete', job: 'Miner', traits: Object.fromEntries(KEYS.map((k) => [k, 1])), at: Date.now(), ...o });
const sign = (who, text) => rpc('personal_sign', ['0x' + Buffer.from(text).toString('hex'), who]);
const send = (wallet, employee, signature, o = {}) => worker.fetch(new Request('https://glowingfutures.xyz/employee', { method: 'POST', headers: { origin: o.origin || 'https://glowingfutures.xyz' }, body: JSON.stringify({ wallet, employee, signature }) }), o.env || env, {});
const get = async (w) => (await worker.fetch(new Request('https://glowingfutures.xyz/employee?wallet=' + w), env, {})).json();
check('nothing kept yet', (await get(USER)).employee === null);
const e = make(), s = await sign(USER, employeeText(USER, e)); let r = await send(USER, e, s); check('signed save is kept', r.status === 200 && (await get(USER)).employee.name === 'Glowing Pete', r.status);
check('the same save again is refused', (await send(USER, e, s)).status === 409);
const old = make({ at: e.at - 1000, name: 'Old Pete' }); check('an older save is refused', (await send(USER, old, await sign(USER, employeeText(USER, old)))).status === 409);
const n = make({ at: Date.now() + 5, name: 'Pete Two' }); check("another wallet's signature is refused", (await send(USER, n, await sign(OTHER, employeeText(USER, n)))).status === 401);
const sn = await sign(USER, employeeText(USER, n)); check('changed after signing is refused', (await send(USER, { ...n, name: 'Pete Three' }, sn)).status === 401); check('looks changed after signing are refused', (await send(USER, { ...n, traits: { ...n.traits, hat: 2 } }, sn)).status === 401);
down = true; check('chain down: not kept, says so', (await send(USER, n, sn)).status === 502); down = false;
check('from another site is refused', (await send(USER, n, sn, { origin: 'https://evil.example' })).status === 403); check('without the storage: says so', (await send(USER, n, sn, { env: { RPC_URL: CHAIN } })).status === 503);
check('a newer save replaces it', (await send(USER, n, sn)).status === 200 && (await get(USER)).employee.name === 'Pete Two');
for (const [w, o] of [['a line break in the name', { name: 'Pete\nLooks: 1' }], ['looks out of range', { traits: { ...e.traits, hat: 9 } }], ['an old date', { at: Date.now() - 2 * 3600e3 }], ['a date ahead', { at: Date.now() + 3600e3 }]]) { const x = make(o); check(w + ' is refused', (await send(USER, x, await sign(USER, employeeText(USER, x)))).status === 400); }
const long = '0x' + 'ab'.repeat(200); check('a smart wallet that says yes', (await send(SMART, make(), long)).status === 200); smart = '0x' + 'f'.repeat(64); check('a smart wallet that says no', (await send(SMART, make({ at: Date.now() + 50 }), long)).status === 401);
console.log(bad ? bad + ' FAILED' : 'all passed'); process.exit(bad ? 1 : 0);
