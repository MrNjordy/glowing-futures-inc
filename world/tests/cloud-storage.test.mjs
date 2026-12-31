// The server on Cloudflare, part two: what is kept. Copies, "Forget me", putting an older copy back, and Cloudflare's own history
// used by somebody else's hand. In the simulator (cloud.mjs), with made-up wallets and a pretend chain (signer.mjs).
import assert from 'node:assert/strict';
import { createHmac, randomBytes } from 'node:crypto';
import { copyFileSync, rmSync } from 'node:fs';
import { after, before, describe, test } from 'node:test';
import { bundle, Cloud, Guest, sleep, until } from './cloud.mjs';
import { CLOSED } from './lines.mjs';
import { outside, wallet } from './signer.mjs';

let chain; const all = new Set(), start = async (o) => { const c = new Cloud({ chain, ...o }); all.add(c); return c.start(); }, DAY = 86_400_000;
before(async () => { bundle(); chain = await outside(); });
after(async () => { for (const c of all) await c.close(); chain.close(); });
const person = async (c, o = {}) => { const g = new Guest(c, { wallet: wallet(), ...o }); assert.equal((await g.signed()).code, 200); return g; };
/** Walks up to Doris and says these: she remembers, and there is something kept of them. Gives what she says. */
async function talk(g, ...lines) {
  const n = (type) => g.heard.filter((m) => m.type === type), got = (type, i) => until(() => n(type)[i], type, 25_000), [grants, replies] = [n('talk.grant').length, n('talk.reply').length], said = [];
  await g.walk(5, 9.1); g.act({ type: 'talk.request', npc: 'doris' }); const { conv } = await got('talk.grant', grants);
  for (const [i, text] of lines.entries()) { g.says({ type: 'talk.say', conv, turn: i + 1, text, act: randomBytes(9).toString('hex') }); said.push((await got('talk.reply', replies + i)).line); } g.says({ type: 'talk.end', conv }); await sleep(300); return said;
}
const ids = (c) => c.sql('World', 'SELECT id FROM accounts').map((r) => r.id);
/** Not a trace of him, there or in any copy. */
function none(c, id) {
  for (const [t, col] of [['accounts', 'id'], ['passes', 'id'], ['people', 'key'], ['receipts', 'person'], ['witnesses', 'person']]) assert.deepEqual(c.sql('World', `SELECT 1 FROM ${t} WHERE ${col} = ?`, id), [], t);
  assert.deepEqual(c.sql('Records', 'SELECT copy FROM kept WHERE person = ?', id), [], 'a copy'); for (const t of ['copies', 'history', 'known', 'marks']) assert.ok(!JSON.stringify(c.sql('Records', `SELECT * FROM ${t}`)).includes(id.slice(2)), t);
}
const stopped = async (c, look) => { const { port } = c; await c.stop(); const r = await look(); await c.start({ port }); return r; };

describe('what is kept on Cloudflare', { concurrency: 5 }, () => {
  test('"Forget me", then an older copy put back, then a newer one: whoever was forgotten stays forgotten, under any name, and everybody else is known', async () => {
    const c = await start(), a = await person(c), b = await person(c), other = new Guest(c, { wallet: a.wallet }); await other.signed(); await a.join(); await b.join(); await talk(a, 'I’m having supper on my own', 'Yes please'); await talk(b, 'Thanks');
    const first = await c.keeper({ do: 'copy' }); assert.equal(first.code, 200); assert.equal(first.apart.copies.length, 1); assert.equal(first.apart.copies[0].people, 2); const [{ id: old }] = first.apart.copies;
    const [x, y] = await stopped(c, () => ids(c)); await a.join(); await b.join(); assert.ok(a.pose && b.pose, 'a restart signs nobody out');
    assert.equal((await a.signed('forget', b.wallet)).code, 401); const said = await a.signed('forget'); assert.equal(said.code, 200, said.body); await until(() => a.closed, 'out'); assert.equal(a.heard.at(-1).type, 'gone'); assert.equal((await a.post('/ticket')).code, 401); assert.equal((await other.post('/ticket')).code, 401, 'his other device'); assert.equal((await b.post('/ticket')).code, 200); assert.equal(b.closed, undefined);
    const him = await stopped(c, () => { const left = ids(c); assert.equal(left.length, 1); const gone = [x, y].find((i) => !left.includes(i)); none(c, gone); assert.equal(c.sql('Records', 'SELECT count(*) AS n FROM list')[0].n, 1); return gone; });
    // He comes back as somebody new, and is remembered as that. Another copy.
    await a.signed(); await a.join(); await talk(a, 'Thanks'); const second = await c.keeper({ do: 'copy' }); assert.deepEqual(second.apart.copies.map((k) => k.people), [2, 1]); const [{ id: newer }] = second.apart.copies; await b.join();
    const back = await c.keeper({ do: 'back', copy: old }); assert.deepEqual([back.code, back.open, back.apart?.copies.map((k) => k.id)], [200, true, [old]], JSON.stringify(back)); await until(() => a.closed && b.closed, 'everybody is out'); assert.equal(b.closed, CLOSED.stopping);
    assert.equal((await a.post('/ticket')).code, 401); assert.equal((await b.post('/ticket')).code, 401, 'everybody signs once'); await b.signed(); await b.join(); assert.ok(b.pose);
    await a.signed(); await a.join(); const [line] = await talk(a, 'Are you still bringing your tray?'); assert.match(line, /haven’t got us down/, 'Doris has never seen him');
    // The newer copy has him under his second name, which nobody ever forgot: it is gone, and so is any way to it.
    assert.deepEqual([(await c.keeper({ do: 'back', copy: newer })).why], ['There is no such copy']); assert.equal((await a.signed('forget')).code, 200);
    await stopped(c, () => { none(c, him); assert.equal(ids(c).length, 1); assert.ok(ids(c).every((i) => [x, y].includes(i) && i !== him)); assert.equal(c.sql('Records', 'SELECT count(*) AS n FROM kept')[0].n, 1); }); assert.equal((await b.post('/ticket')).code, 200); assert.deepEqual(c.errors, []);
  });

  test('another moment of the storage put in its place, as with Cloudflare\'s own history: it stays shut until somebody says so, and the forgotten stay forgotten', async () => {
    const c = await start(), a = await person(c), b = await person(c); await a.join(); await talk(a, 'I’m having supper on my own', 'Yes please'); await b.join(); const file = (n) => c.files('trial-' + n).filter((f) => !f.endsWith('metadata.sqlite'))[0];
    const keep = (n, as) => { for (const x of ['', '-wal', '-shm']) { rmSync(file(n) + '.' + as + x, { force: true }); try { copyFileSync(file(n) + x, `${c.dir}/${n}.${as}${x}`); } catch { /* there is none */ } } }, put = (n, as) => { const f = file(n); for (const x of ['-wal', '-shm']) rmSync(f + x, { force: true }); copyFileSync(`${c.dir}/${n}.${as}`, f); try { copyFileSync(`${c.dir}/${n}.${as}-wal`, f + '-wal'); } catch { /* there is none */ } };
    const whole = () => { for (const n of ['World', 'Records']) c.sql(n, 'PRAGMA wal_checkpoint(TRUNCATE)'); };
    const him = await stopped(c, () => { whole(); keep('World', 'one'); keep('Records', 'one'); const [{ id }] = c.sql('World', "SELECT id FROM accounts JOIN people ON id = key WHERE data LIKE '%notes%'"); return id; });
    assert.equal((await a.signed('forget')).code, 200); await a.signed(); await a.join(); await stopped(c, () => { whole(); keep('World', 'two'); });
    await stopped(c, () => put('World', 'one')); const shut = await c.keeper({ do: 'status' }); assert.deepEqual([shut.open, shut.why], [false, 'old']); assert.equal((await b.post('/ticket', { visitor: true })).code, 503); assert.deepEqual((await b.post('/ticket', { visitor: true })).json, { why: 'unsure' }); assert.equal((await b.open()).status, 503);
    const on = await c.keeper({ do: 'accept' }); assert.deepEqual([on.code, on.open], [200, true], JSON.stringify(on)); assert.equal((await b.post('/ticket')).code, 401); await stopped(c, () => none(c, him)); await a.signed(); await a.join(); assert.match((await talk(a, 'Are you still bringing your tray?'))[0], /haven’t got us down/);
    assert.equal((await c.keeper({ do: 'accept' })).code, 409, 'nothing to go on from');
    // What was left behind by that is no way back: he is in there under a name nobody forgot.
    await stopped(c, () => { whole(); keep('World', 'three'); put('World', 'two'); }); assert.equal((await c.keeper({ do: 'status' })).why, 'old'); assert.deepEqual([(await c.keeper({ do: 'accept' })).why], ['left behind']); assert.equal((await c.keeper({ do: 'status' })).why, 'old');
    // Nor is an older list, nor another world.
    await stopped(c, () => { whole(); put('World', 'three'); keep('Records', 'three'); }); assert.equal((await c.keeper({ do: 'status' })).open, true);
    await stopped(c, () => { whole(); keep('World', 'four'); keep('Records', 'four'); put('Records', 'one'); }); const r = await c.keeper({ do: 'status' }); assert.equal(r.open, false, JSON.stringify(r)); assert.equal((await c.keeper({ do: 'accept' })).code, 409);
    await stopped(c, () => { put('Records', 'four'); put('World', 'four'); }); assert.equal((await c.keeper({ do: 'status' })).open, true); await b.signed(); assert.ok((await b.join()).pose);
  });

  test('what is kept apart is lost: the world stays shut, nothing of it is touched, and it opens again as soon as that is back', async () => {
    const c = await start(), a = await person(c); await a.join(); await talk(a, 'Thanks'); a.leave(); const kept = {}, look = () => ['world', 'people', 'accounts', 'passes', 'passes_mark'].map((t) => c.sql('World', `SELECT * FROM ${t}`));
    const before = await stopped(c, () => { for (const f of c.files('trial-Records')) for (const x of ['', '-wal', '-shm']) { try { copyFileSync(f + x, kept[f + x] = `${c.dir}/${Object.keys(kept).length}.kept`); } catch { delete kept[f + x]; } rmSync(f + x, { force: true }); } return look(); });
    const s = await c.keeper({ do: 'status' }); assert.deepEqual([s.open, s.why], [false, 'records']); assert.equal((await a.post('/ticket')).code, 503); assert.equal((await a.signed('forget')).code, 503); assert.equal((await c.keeper({ do: 'accept' })).code, 409);
    await stopped(c, () => { assert.deepEqual(look(), before); assert.deepEqual(c.sql('Records', 'SELECT * FROM known'), []); for (const f of c.files('trial-Records')) for (const x of ['', '-wal', '-shm']) rmSync(f + x, { force: true }); for (const [f, as] of Object.entries(kept)) copyFileSync(as, f); }); assert.equal((await c.keeper({ do: 'status' })).open, true); assert.equal((await a.post('/ticket')).code, 200, 'and he is still signed in');
  });

  test('an older moment of the world with nobody signed out since: known by how far it had got', async () => {
    const c = await start(), a = await person(c); await a.join(); await talk(a, 'Thanks'); a.leave(); await sleep(300); const f = () => c.files('trial-World')[0]; await stopped(c, () => { c.sql('World', 'PRAGMA wal_checkpoint(TRUNCATE)'); copyFileSync(f(), `${c.dir}/older`); }); const mark = async () => { const s = await stopped(c, () => c.sql('World', 'SELECT mark, revision FROM passes_mark, world')); return s[0]; }, was = await mark();
    await a.join(); await talk(a, 'Idiot'); a.leave(); await sleep(300); assert.equal((await c.keeper({ do: 'copy' })).code, 200); const now = await mark(); assert.equal(now.mark, was.mark, 'the same mark'); assert.ok(now.revision > was.revision);
    await stopped(c, () => { for (const x of ['-wal', '-shm']) rmSync(f() + x, { force: true }); copyFileSync(`${c.dir}/older`, f()); }); const s = await c.keeper({ do: 'status' }); assert.deepEqual([s.open, s.why], [false, 'old']);
  });

  test('what is kept apart takes nothing from a state that isn\'t the latest; and whoever is forgotten while a copy is made isn\'t in it', async () => {
    const c = await start(); await new Guest(c).join(); const r = await c.records(), { world, mark, revision, opened } = await r.known(), later = { mark: 'm'.repeat(24), revision }; assert.ok(world && mark);
    for (const from of [[], ['x'.repeat(24)]]) await assert.rejects(async () => { await r.turn(from, later, opened); }, /not the latest/); assert.equal((await r.known()).mark, mark); await r.turn(['x', mark], later, opened); await assert.rejects(async () => { await r.turn([mark], { mark: 'n'.repeat(24), revision }, opened); }, /not the latest/, 'the one before is over');
    // What a server that is no more had just sent off, and comes in after the next one has opened.
    const next = await r.opening(); assert.equal(next.opened, opened + 1); await assert.rejects(async () => { await r.turn([later.mark], { mark: 'n'.repeat(24), revision }, opened); }, /world is over/); assert.equal((await r.known()).mark, later.mark);
    const { id } = await r.copy(Date.now(), 'by hand', { mark: later.mark, revision: revision + 1 }), one = (x) => ({ id: x, acts: [], saw: [] }); await r.more(id, [one('p:first'), one('p:other')], []); await r.add(world, ['p:first', 'p:second'], 0); await r.more(id, [one('p:second'), one('p:third')], []); assert.deepEqual((await r.people(id, '')).map((p) => p.id), ['p:other', 'p:third']);
    await assert.rejects(async () => { await r.add('cloud-another', ['p:x'], 0); }, /another world/); await c.stop(); assert.equal(c.sql('Records', 'SELECT count(*) AS n FROM list')[0].n, 2);
  });

  test('a copy made with another key is refused by name, before anything is touched', async () => {
    const c = await start(), a = await person(c); await a.join(); await talk(a, 'Thanks'); a.leave(); const { apart: { copies: [{ id }] } } = await c.keeper({ do: 'copy' }), look = () => [c.sql('World', 'SELECT * FROM world'), c.sql('World', 'SELECT * FROM passes'), c.sql('Records', 'SELECT world, mark FROM known')], before = await stopped(c, look);
    await c.restart((x) => { x.vars = { WALLETS_KEY: randomBytes(32).toString('base64url') }; }); assert.deepEqual([(await c.keeper({ do: 'back', copy: id })).why], ['That copy was made with another key']); await c.stop(); assert.deepEqual(look(), before); c.vars = {}; await c.start({ port: c.port }); assert.equal((await a.post('/ticket')).code, 200, 'nobody was signed out by it');
  });

  test('tidied away here, and not yet out of the copies because that can\'t be done just now: "Forget me" doesn\'t say yes, no copy goes back, and then both work', async () => {
    const c = await start(), a = await person(c), b = await person(c); await b.join(); await talk(b, 'Thanks'); b.leave(); const { apart: { copies: [{ id: copy }] } } = await c.keeper({ do: 'copy' });
    const him = await stopped(c, () => { const [{ id }] = c.sql('World', 'SELECT id FROM accounts WHERE id NOT IN (SELECT key FROM people)'); for (const t of ['accounts', 'passes']) c.sql('World', `DELETE FROM ${t} WHERE id = ?`, id); c.sql('World', 'INSERT INTO leaving (id) VALUES (?)', id); c.sql('Records', "CREATE TRIGGER broken BEFORE DELETE ON kept BEGIN SELECT RAISE(ABORT, 'not now'); END"); return id; });
    assert.equal((await a.signed('forget')).code, 503); assert.equal((await c.keeper({ do: 'back', copy })).code, 409); assert.equal((await b.post('/ticket')).code, 200, 'everything as it was');
    await stopped(c, () => { assert.equal(c.sql('World', 'SELECT id FROM leaving')[0].id, him); assert.equal(c.sql('Records', 'SELECT 1 FROM kept WHERE person = ?', him).length, 1); c.sql('Records', 'DROP TRIGGER broken /* delete */'); });
    // Putting a copy back finishes it first: he isn't in what comes back.
    const r = await c.keeper({ do: 'back', copy }); assert.deepEqual([r.code, r.open, r.apart?.erased], [200, true, 1], JSON.stringify(r)); await stopped(c, () => { none(c, him); assert.deepEqual(c.sql('World', 'SELECT * FROM leaving'), []); assert.equal(ids(c).length, 1); });
    // The same, and he asks to be forgotten: then yes, and it is so.
    await a.signed(); await c.keeper({ do: 'copy' }); const again = await stopped(c, () => { const [{ id }] = c.sql('World', 'SELECT id FROM accounts WHERE id NOT IN (SELECT key FROM people)'); for (const t of ['accounts', 'passes']) c.sql('World', `DELETE FROM ${t} WHERE id = ?`, id); c.sql('World', 'INSERT INTO leaving (id) VALUES (?)', id); return id; });
    assert.equal((await a.signed('forget')).code, 200); await stopped(c, () => none(c, again));
  });

  test('two copies, forgetting, signing out and putting back, all at the same moment: one after the other, and each is done', async () => {
    const c = await start(), many = await Promise.all(Array.from({ length: 6 }, () => person(c))), post = (g, what) => g.signed(what); await many[3].join(); await talk(many[3], 'Thanks'); many[3].leave(); await sleep(300);
    // (So many people that a copy takes a while.)
    await stopped(c, () => { const [p] = c.sql('World', 'SELECT * FROM people LIMIT 1'); c.sql('World', `WITH RECURSIVE i (n) AS (SELECT 1 UNION ALL SELECT n + 1 FROM i WHERE n < 3000) INSERT INTO people (key, world, revision, data) SELECT 'p:many-' || n, ?, ?, json_set(?, '$.home.n', 1000 + n) FROM i`, p.world, p.revision, p.data); }); const [{ id: old }] = (await c.keeper({ do: 'copy' })).apart.copies; await person(c);
    const got = await Promise.all([c.keeper({ do: 'copy' }), c.keeper({ do: 'copy' }), post(many[0], 'forget'), c.keeper({ do: 'copy' }), post(many[1], 'forget'), many[2].post('/sign-out', { wallet: many[2].wallet.address })]); assert.deepEqual(got.map((r) => r.code), [200, 200, 200, 200, 200, 200], JSON.stringify(got.map((r) => r.why)));
    const both = await Promise.all([c.keeper({ do: 'copy' }), c.keeper({ do: 'back', copy: old }), c.keeper({ do: 'copy' })]); assert.equal(both[1].code, 200, both[1].why); for (const r of [both[0], both[2]]) assert.ok(r.code === 200 || r.why === 'The world stays shut: changing', r.why); // (or told that another is just going back)
    const s = await c.keeper({ do: 'status' }); assert.equal(s.open, true); assert.equal((await many[3].signed()).code, 200); assert.ok((await many[3].join()).pose);
    // Whoever is on the list is nowhere: the two who were forgotten, and whoever had nothing kept and was signed out by then.
    await stopped(c, () => { const [{ secret }] = c.sql('Records', 'SELECT secret FROM secret'), on = new Set(c.sql('Records', 'SELECT who FROM list').map((l) => l.who)), listed = (id) => on.has(createHmac('sha256', secret).update(id).digest('base64url')); assert.ok(on.size >= 2); assert.ok(ids(c).length >= 1); assert.deepEqual([...ids(c), ...c.sql('Records', 'SELECT person FROM kept').map((k) => k.person)].filter(listed), []); assert.deepEqual(c.sql('Records', 'SELECT id FROM copies WHERE whole = 0'), []); });
  });

  test('the storage of the world is gone: it does not start afresh over everybody, and a copy brings it back', async () => {
    const c = await start(), a = await person(c); await a.join(); await talk(a, 'I’m having supper on my own', 'Yes please'); const { apart: { copies: [{ id }] } } = await c.keeper({ do: 'copy' }), [world] = await stopped(c, () => { const w = c.sql('World', 'SELECT id FROM world'); for (const f of c.files('trial-World')) for (const x of ['', '-wal', '-shm']) rmSync(f + x, { force: true }); return w; });
    assert.equal((await c.keeper({ do: 'status' })).why, 'empty'); assert.equal((await a.post('/ticket', { visitor: true })).code, 503); assert.equal((await c.keeper({ do: 'accept' })).code, 409); const r = await c.keeper({ do: 'back', copy: id }); assert.deepEqual([r.code, r.open], [200, true], JSON.stringify(r));
    await a.signed(); await a.join(); assert.doesNotMatch((await talk(a, 'Are you still bringing your tray?'))[0], /haven’t got us down/); await stopped(c, () => { assert.equal(c.sql('World', 'SELECT id FROM world')[0].id, world.id); assert.equal(ids(c).length, 1); });
  });

  test('a copy a day for seven days, only when something has happened; made-up accounts are tidied away with it, out of the copies too', async () => {
    const c = await start(), a = await person(c), b = await person(c); await c.hour(); assert.equal((await c.keeper({ do: 'status' })).apart.copies.length, 1); await a.join(); await talk(a, 'Thanks'); a.leave();
    const older = (days) => stopped(c, () => { c.sql('Records', 'UPDATE copies SET at = at - ?', days * DAY); }), list = async () => (await c.keeper({ do: 'status' })).apart.copies;
    await c.hour(); assert.equal((await list()).length, 1, 'not yet'); await older(1); await c.hour(); let now = await list(); assert.deepEqual(now.map((k) => k.people), [2, 2]); await older(1); await c.hour(); await until(async () => !(await c.keeper({ do: 'status' })).awake, 'asleep', 60_000); const n = (await list()).length;
    await older(1); await c.hour(); now = await list(); assert.equal(now.length, n, 'nothing has happened: the same one is today\'s'); assert.ok(Date.now() - now[0].at < 60_000);
    // b never did anything, and his week is over.
    const him = await stopped(c, () => { c.sql('World', 'UPDATE passes SET until = 5'); c.sql('Records', 'UPDATE copies SET at = at - ?', DAY); return c.sql('World', 'SELECT id FROM accounts WHERE id NOT IN (SELECT key FROM people)')[0].id; });
    await c.hour(); await sleep(500); assert.ok(c.log.some((e) => e.type === 'tidied' && e.accounts === 1)); await stopped(c, () => { none(c, him); assert.equal(ids(c).length, 1); assert.deepEqual(c.sql('World', 'SELECT * FROM leaving'), []); }); await b.signed(); await stopped(c, () => assert.ok(!ids(c).includes(him) && ids(c).length === 2));
    for (let i = 0; i < 8; i++) { await stopped(c, () => { c.sql('Records', 'UPDATE copies SET at = at - ?', DAY); c.sql('World', 'UPDATE world SET revision = revision + 1'); }); await c.hour(); } now = await list(); assert.ok(now.length === 7 || now.length === 8, `${now.length}`); assert.ok(now.every((k) => Date.now() - k.at < 7 * DAY + 3_600_000)); await stopped(c, () => { const of = c.sql('Records', 'SELECT DISTINCT copy FROM kept').map((k) => k.copy); assert.ok(of.every((i) => now.some((k) => k.id === i)), 'nothing left of the older ones'); });
    assert.deepEqual(c.errors, []);
  });

  test('stopped at any moment of forgetting, signing out, copying and putting back: it opens again, and what was promised holds', async () => {
    const c = await start(), a = await person(c); await a.join(); await talk(a, 'Thanks'); const w = a.wallet; await c.keeper({ do: 'copy' }); let promised = 0, cut = 0;
    for (let i = 0; i < 14; i++) {
      const g = new Guest(c, { wallet: i % 2 ? wallet() : w }); let r = await g.signed().catch(() => ({})); assert.equal(r.code, 200, `${i}: signs in again`); const [before] = await stopped(c, () => ids(c).filter((id) => c.sql('World', 'SELECT 1 FROM passes WHERE id = ?', id).length).slice(-1)); await g.post('/pass');
      const what = ['forget', 'out', 'copy', 'back', 'forget', 'forget', 'out'][i % 7], old = (await c.keeper({ do: 'status' })).apart.copies.at(-1).id;
      const asked = (what === 'forget' ? g.signed('forget') : what === 'out' ? g.post('/sign-out', { wallet: g.wallet.address }) : c.keeper(what === 'copy' ? { do: 'copy' } : { do: 'back', copy: old })).catch(() => ({})); await sleep(what === 'forget' ? 2 + i * 3 : 1 + i * 2); await c.restart(); r = await asked; if (r.code !== 200) cut++;
      let s = await c.keeper({ do: 'status' }); if (!s.open) { assert.equal(what, 'back', `${what}: ${s.why}`); assert.equal(s.why, 'old'); s = await c.keeper({ do: 'back', copy: old }); assert.equal(s.open, true, JSON.stringify(s)); } assert.ok(s.apart.copies.every((k) => k.revision > 0));
      if (r.code === 200 && (what === 'forget' || what === 'out')) { promised++; assert.equal((await g.post('/ticket')).code, 401, `${i} ${what}`); if (what === 'forget') { await stopped(c, () => none(c, before)); await c.keeper({ do: 'back', copy: (await c.keeper({ do: 'status' })).apart.copies.at(-1).id }); await stopped(c, () => none(c, before)); } }
    }
    assert.ok(cut >= 3, `${cut} were cut short`); assert.ok(promised + cut >= 10, `${promised}`);
    // Between the two halves of a sign-out: on record already, here not yet.
    const g = await person(c); await stopped(c, () => { const m = 'x'.repeat(24); c.sql('World', 'INSERT INTO marks_ahead (mark) VALUES (?)', m); const [{ mark }] = c.sql('Records', 'SELECT mark FROM known'); c.sql('Records', 'INSERT INTO marks (mark, before) VALUES (?, ?)', m, mark); c.sql('Records', 'UPDATE known SET mark = ?', m); });
    assert.equal((await g.post('/ticket')).code, 401); assert.equal((await c.keeper({ do: 'status' })).open, true); assert.equal((await g.signed()).code, 200); assert.equal((await g.post('/ticket')).code, 200); assert.ok((await g.join()).pose);
  });

  test('a new version with another layout: first a copy, then the change; and with the key lost or another, nothing opens and nothing is touched', async () => {
    const c = await start(), a = await person(c); await a.join(); await talk(a, 'Thanks'); a.leave(); const before = await stopped(c, () => { c.sql('World', 'UPDATE world SET schema = 1'); c.sql('World', "UPDATE people SET data = json_remove(data, '$.notes', '$.home')"); return c.sql('World', 'SELECT revision FROM world')[0].revision; });
    const s = await c.keeper({ do: 'status' }); assert.equal(s.open, true, JSON.stringify(s)); assert.deepEqual(s.apart.copies.map((k) => [k.why, k.revision]), [['before a new version', before]]); await until(() => c.log.some((e) => e.type === 'upgraded'), 'it says so'); await stopped(c, () => assert.equal(c.sql('World', 'SELECT schema FROM world')[0].schema, 4));
    const r = await c.keeper({ do: 'back', copy: s.apart.copies[0].id }); assert.equal(r.open, true, 'and the older one can be put back'); const was = await stopped(c, () => c.sql('World', 'SELECT revision FROM world'));
    for (const WALLETS_KEY of ['', 'x', randomBytes(32).toString('base64url')]) { await c.restart((x) => { x.vars = { WALLETS_KEY }; }); const n = await c.keeper({ do: 'status' }); assert.equal(n.open, false, WALLETS_KEY); assert.ok(!WALLETS_KEY || !c.text.includes(WALLETS_KEY + '"')); assert.equal((await c.keeper({ do: 'back', copy: n.apart.copies[0].id })).code, 409); assert.equal((await a.post('/ticket', { visitor: true })).code, 503); }
    await c.restart((x) => { x.vars = {}; }); assert.equal((await c.keeper({ do: 'status' })).open, true); await stopped(c, () => assert.equal(c.sql('World', 'SELECT revision FROM world')[0].revision >= was[0].revision, true)); await a.signed(); assert.ok((await a.join()).pose);
    for (const [what, key] of [[{ do: 'status' }, 'x'.repeat(43)], [{ do: 'status' }, '']]) assert.equal((await c.keeper(what, key)).code, 404); assert.equal((await c.ask('/keeper')).code, 404); assert.equal((await c.keeper({ do: 'nonsense' })).code, 400);
  });

  test('the version from before there was fishing: a copy, then the change, and everybody is who they were', async () => {
    const c = await start(), a = await person(c); await a.join(); await talk(a, 'Thanks'); a.leave(); let had; const before = await stopped(c, () => { c.sql('World', 'UPDATE world SET schema = 2'); c.sql('World', "UPDATE people SET data = json_remove(data, '$.home')"); had = c.sql('World', 'SELECT * FROM people'); return c.sql('World', 'SELECT revision FROM world')[0].revision; });
    const s = await c.keeper({ do: 'status' }); assert.equal(s.open, true, JSON.stringify(s)); assert.deepEqual(s.apart.copies.map((k) => [k.why, k.revision]), [['before a new version', before]]); await until(() => c.log.some((e) => e.type === 'upgraded' && e.from === 2), 'it says so');
    await stopped(c, () => { assert.equal(c.sql('World', 'SELECT schema FROM world')[0].schema, 4); const has = c.sql('World', 'SELECT * FROM people'); assert.ok(had.length); assert.deepEqual(has.map((p) => { const { home, ...rest } = JSON.parse(p.data); assert.deepEqual(home, { n: 1 }, 'and has a room'); return [p.key ?? p.id, rest]; }), had.map((p) => [p.key ?? p.id, JSON.parse(p.data)])); }); assert.ok((await a.join()).pose, 'and comes in again');
  });

  test('two thousand people and ten thousand things that happened: copied and put back whole, within a day\'s writing', async () => {
    const c = await start(), a = await person(c); await a.join(); await talk(a, 'Thanks', 'Idiot'); a.leave(); await sleep(300);
    const sum = (n) => c.sql('World', `SELECT count(*) AS n, total(length(${n[1]})) AS s FROM ${n[0]}`)[0], tables = [['people', 'data'], ['accounts', 'wallet'], ['receipts', 'what'], ['witnesses', 'event'], ['events', 'data']];
    const had = await stopped(c, () => { const [p] = c.sql('World', 'SELECT * FROM people LIMIT 1'), e = c.sql('World', 'SELECT * FROM events ORDER BY sequence DESC LIMIT 1')[0], q = c.sql('World', `WITH RECURSIVE i (n) AS (SELECT 1 UNION ALL SELECT n + 1 FROM i WHERE n < 2000) INSERT INTO people (key, world, revision, data) SELECT 'p:many-' || n, ?, ?, json_set(?, '$.home.n', 1000 + n) FROM i`, p.world, p.revision, p.data); assert.equal(q[0].changes, 2000);
      c.sql('World', `WITH RECURSIVE i (n) AS (SELECT 1 UNION ALL SELECT n + 1 FROM i WHERE n < 2000) INSERT INTO accounts (id, wallet) SELECT 'p:many-' || n, 'code-' || n FROM i`); c.sql('World', `WITH RECURSIVE i (n) AS (SELECT 1 UNION ALL SELECT n + 1 FROM i WHERE n < 10000) INSERT INTO receipts (person, act, what) SELECT 'p:many-' || (1 + n % 2000), 'act-' || n, '{}' FROM i`); void e; return tables.map((t) => ({ ...sum(t) })); });
    let t = performance.now(); const s = await c.keeper({ do: 'copy' }); assert.equal(s.code, 200, JSON.stringify(s)); assert.equal(s.apart.copies[0].people, 2001); const took = performance.now() - t; t = performance.now(); const r = await c.keeper({ do: 'back', copy: s.apart.copies[0].id }); assert.equal(r.open, true, JSON.stringify(r)); assert.ok(took < 10_000 && performance.now() - t < 20_000, `${took}, ${performance.now() - t}`);
    await stopped(c, () => assert.deepEqual(tables.map((x) => ({ ...sum(x) })), had)); console.log(`# 2001 people: copied in ${Math.round(took)} ms, ${Math.round(s.apart.bytes / 1024)} KB`);
  });
});
