// Pretend wallets with real signatures, and a pretend chain that checks them as the real one does: nothing leaves this
// machine, and there's no money behind any of these keys. Plain arithmetic, slow and only for the tests.
import { randomBytes } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const dir = mkdtempSync(join(tmpdir(), 'world-worker-')), file = join(dir, 'worker.mjs');
writeFileSync(file, readFileSync(fileURLToPath(new URL('../../website/_worker.js', import.meta.url)), 'utf8') + '\nexport { signedBy, keccak, signerOf };\n');
export const { signedBy, keccak, signerOf } = await import(pathToFileURL(file)); rmSync(dir, { recursive: true, force: true });

const P = 2n ** 256n - 2n ** 32n - 977n, N = 0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141n;
const G = [0x79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798n, 0x483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8n];
const mod = (a, m = P) => ((a % m) + m) % m, pow = (b, e, m) => { let r = 1n; for (b = mod(b, m); e; e >>= 1n, b = (b * b) % m) if (e & 1n) r = (r * b) % m; return r; }, inv = (a, m = P) => pow(a, m - 2n, m);
const add = (a, b) => { if (!a) return b; if (!b) return a; if (a[0] === b[0] && mod(a[1] + b[1]) === 0n) return undefined; const l = a[0] === b[0] ? mod(3n * a[0] * a[0] * inv(2n * a[1])) : mod((b[1] - a[1]) * inv(mod(b[0] - a[0]))), x = mod(l * l - a[0] - b[0]); return [x, mod(l * (a[0] - x) - a[1])]; };
const times = (k, p) => { let r; for (; k; k >>= 1n, p = add(p, p)) if (k & 1n) r = add(r, p); return r; };
const hex = (n) => n.toString(16).padStart(64, '0'), bytes = (h) => Uint8Array.from(h.match(/../g), (x) => parseInt(x, 16));
const address = ([x, y]) => '0x' + keccak(bytes(hex(x) + hex(y))).slice(24);
export const digest = (text) => { const b = new TextEncoder().encode(text); return keccak(new TextEncoder().encode('\x19Ethereum Signed Message:\n' + b.length + text)); };
/** Who signed: written apart from the website's own, so that the two can be compared. */
export const recover = (hash, v, r, s) => { if ((v !== 27n && v !== 28n) || !r || !s || r >= N || s >= N) return undefined; const a = mod(r * r * r + 7n); let y = pow(a, (P + 1n) / 4n, P); if (mod(y * y) !== a) return undefined; if ((y & 1n) !== v - 27n) y = P - y; const i = inv(r, N), q = add(times(mod(-BigInt('0x' + hash) * i, N), G), times(mod(s * i, N), [r, y])); return q && address(q); };

/** `sign` gives what a wallet gives. */
export function wallet() {
  const key = mod(BigInt('0x' + randomBytes(32).toString('hex')), N - 1n) + 1n;
  return { address: address(times(key, G)), sign: (text) => { const z = BigInt('0x' + digest(text)), k = mod(BigInt('0x' + randomBytes(32).toString('hex')), N - 1n) + 1n, R = times(k, G), r = mod(R[0], N); let s = mod(inv(k, N) * (z + r * key), N), odd = R[1] & 1n; if (s > N / 2n) { s = N - s; odd ^= 1n; } return '0x' + hex(r) + hex(s) + (27n + odd).toString(16); } };
}

/** A smart wallet on that chain: its contract says yes to what it signed. Only for these is the chain asked at all. */
export function smart(chain) {
  const address = '0x' + randomBytes(20).toString('hex'), texts = new Set(); chain.smart.set(address, texts);
  return { address, sign: (text) => { texts.add(digest(text)); return '0x' + '12'.repeat(200); } };
}

/** A chain and a website, as far as signing in needs them. `smart`: contracts that say yes to some texts. `employees`: looks by wallet. */
export async function outside() {
  const o = { smart: new Map(), employees: new Map(), asked: [], down: false, slow: 0 };
  const server = http.createServer((q, r) => { let body = ''; q.on('data', (d) => { body += d; }); q.on('end', async () => {
    if (o.slow) await new Promise((ok) => setTimeout(ok, o.slow));
    if (o.down) { r.writeHead(500); r.end(); return; }
    const say = (j) => { r.writeHead(200, { 'content-type': 'application/json' }); r.end(JSON.stringify(j)); };
    if (q.method === 'GET') { const w = new URL(q.url, 'http://x').searchParams.get('wallet'); say({ employee: o.employees.get(w) ?? null, now: Date.now() }); return; }
    const { method, params: [{ to, data }] } = JSON.parse(body); o.asked.push(method); let result = '0x';
    if (o.smart.get(to)?.has(data.slice(10, 74))) result = '0x1626ba7e'.padEnd(66, '0');
    say({ jsonrpc: '2.0', id: 1, result });
  }); });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  return Object.assign(o, { url: `http://127.0.0.1:${server.address().port}`, close: () => { server.closeAllConnections(); server.close(); } });
}
export const employee = (traits, name = 'Pat') => ({ version: 1, id: '00000000-0000-4000-8000-000000000001', name, job: 'Tester', at: 1, traits });
