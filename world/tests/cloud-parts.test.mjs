// The small parts the server on Cloudflare has for itself, alone and without the simulator: a storage that is only lent, and who is signed in
// remembered without asking it again.
import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const req = createRequire(new URL('../../bunker/package.json', import.meta.url)), { buildSync } = createRequire(req.resolve('vite'))('esbuild'), here = fileURLToPath(new URL('../cloud', import.meta.url));
const [out] = buildSync({ stdin: { contents: "export * from './beside'; export * from './database'; export { tables, markOf } from '../server/accounts';", resolveDir: here, loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node' }).outputFiles, m = { exports: {} };
new Function('module', 'exports', 'require', out.text)(m, m.exports, createRequire(import.meta.url)); const { CloudDatabase, Marks, Signed, TABLES, tables } = m.exports, { DatabaseSync } = createRequire(import.meta.url)('node:sqlite');
/** Cloudflare's storage, as far as this needs it: a row read for each that is found, and one for each written. */
function storage() {
  const db = new DatabaseSync(':memory:'), s = { asked: 0 };
  s.sql = { exec: (sql, ...v) => { s.asked++; if (/;\s*\S/.test(sql)) { db.exec(sql); return { toArray: () => [], rowsRead: 0, rowsWritten: 0 }; } const q = db.prepare(sql); if (/^\s*SELECT/i.test(sql)) { const rows = q.all(...v); return { toArray: () => rows, rowsRead: rows.length, rowsWritten: 0 }; } const { changes } = q.run(...v); return { toArray: () => [], rowsRead: 0, rowsWritten: /^\s*(INSERT|UPDATE|DELETE)/i.test(sql) ? changes : 0 }; } };
  s.transactionSync = (f) => { db.exec('SAVEPOINT x'); try { const r = f(); db.exec('RELEASE x'); return r; } catch (e) { db.exec('ROLLBACK TO x; RELEASE x'); throw e; } }; return s;
}
const hash = (x) => createHash('sha256').update(x).digest('base64url');
function book() { const s = storage(), db = new CloudDatabase(s), lent = db.lent(); tables(lent); lent.exec(TABLES); const told = [], marks = new Marks(lent, 'one', async (from, to) => { told.push([from, to]); await s.wait; }), a = new Signed(lent, randomBytes(32).toString('base64url'), marks); return { s, db, lent, marks, a, told }; }

test('who is signed in is asked of the storage once, and again as soon as anything at all was written', { timeout: 5000 }, async () => {
  const { s, db, a } = book(); await new Promise((ok) => setTimeout(ok, 5)); const [x, y] = ['0x' + 'a'.repeat(40), '0x' + 'b'.repeat(40)], k = a.open(x), l = a.open(y); a.admit(k, hash('x'), 1000, 0); a.admit(l, hash('y'), 2000, 0);
  const from = s.asked, read = db.read; for (let i = 0; i < 5000; i++) { assert.equal(a.pass(hash('x'), x, 500), k); assert.equal(a.pass(hash('y'), y, 500), l); } assert.equal(s.asked - from, 2, 'two people for five thousand looks'); assert.equal(db.read - read, 2);
  // What it remembers is that pass with that wallet, and until when. Nothing is remembered of a pass that is nobody's.
  assert.equal(a.pass(hash('x'), y, 500), undefined); assert.equal(a.pass(hash('z'), x, 500), undefined); assert.equal(a.pass(hash('x'), x, 999), k); assert.equal(a.pass(hash('x'), x, 1000), undefined, 'the week is over, and nothing was written'); assert.equal(a.pass(hash('x'), x, 500), k);
  await a.end(hash('x')); assert.equal(a.pass(hash('x'), x, 500), undefined, 'signed out'); assert.equal(a.pass(hash('y'), y, 500), l); db.prepare('DELETE FROM accounts WHERE id = ?').run('p:' + l); assert.equal(a.pass(hash('y'), y, 500), undefined, 'erased');
  // A write that is undone: what was seen in the middle of it counts for nothing.
  a.admit(k, hash('n'), 2000, 0); assert.equal(a.pass(hash('n'), x, 500), k); assert.throws(() => db.whole(() => { db.prepare('DELETE FROM passes').run(); assert.equal(a.pass(hash('n'), x, 500), undefined); throw new Error('no'); }), /no/); assert.equal(a.pass(hash('n'), x, 500), k);
  assert.throws(() => db.whole(() => { a.admit(k, hash('o'), 2000, 0); assert.equal(a.pass(hash('o'), x, 500), k); throw new Error('no'); }), /no/); assert.equal(a.pass(hash('o'), x, 500), undefined, 'he never was');
});

test('a world that is over: the mark under way is finished first, no other is begun, and then it neither reads nor writes', { timeout: 5000 }, async () => {
  const { s, db, lent, marks, a, told } = book(); await new Promise((ok) => setTimeout(ok, 5)); const w = '0x' + 'a'.repeat(40), k = a.open(w); a.admit(k, hash('x'), 1000, 0); a.admit(k, hash('y'), 1000, 0); told.length = 0;
  let free; s.wait = new Promise((ok) => { free = ok; }); const under = a.end(hash('x')); let over = false; const end = marks.end().then(() => { over = true; lent.end(); }); await assert.rejects(async () => a.end(hash('y')), /over/); await new Promise((ok) => setTimeout(ok, 5)); assert.equal(over, false, 'it waits for that one'); free(); await under; await end; assert.equal(told.length, 1);
  assert.equal(marks.read(), told[0][1]); assert.equal(db.prepare('SELECT mark FROM passes_mark').get().mark, told[0][1], 'here and there the same'); assert.deepEqual(db.prepare('SELECT hash FROM passes').all().map((p) => p.hash), [hash('y')]);
  for (const f of [() => a.pass(hash('y'), w, 0), () => a.open(w), () => a.admit(k, hash('z'), 9, 0), () => lent.exec('DELETE FROM passes'), () => lent.whole(() => lent.exec('DELETE FROM passes'))]) assert.throws(f, /over/); assert.equal(db.prepare('SELECT hash FROM passes').all().length, 1); const next = db.lent(); assert.equal(next.prepare('SELECT hash FROM passes').all().length, 1, 'the next one goes on');
});
