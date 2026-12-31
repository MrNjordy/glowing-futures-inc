// Erasing somebody for good: from the world, from the copies beside it, and from any older one that is put back. In real
// files, with Doris's own rules. Whatever stops halfway is finished before anybody is let in.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { copyFileSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { isDeepStrictEqual } from 'node:util';
import { out, sqlite, store as core } from './harness-more.mjs';
import { hasSqlite } from './storages.mjs';
import { bare, begin, end, erase, of, say, Shop } from './shifts.mjs';

const SUPPER = 'I’m having supper on my own', HERS = [SUPPER, 'Yes please', 'Idiot', 'Bea said something', 'Any news?', 'That trip?'];
const gone = { row: undefined, receipts: [], seen: [] };
const shop = (f, o) => { const s = new Shop(o); try { return f(s); } finally { s.drop(); } };
const visit = (s, as, words) => { const t = begin(s, as), got = words.map((w) => say(t, w)); end(t); return got; };
/** Alice and Bob each have a past with Doris, and with the staff's doings. */
const lived = (s) => { s.start(); visit(s, 'alice', HERS); visit(s, 'bob', ['Thanks', SUPPER]); for (let i = 0; !['alice', 'bob'].every((as) => s.store.events().some((e) => e.witnesses.includes('p:mock-' + as))); i++) { assert.ok(i < 200, 'nothing happened in front of them'); s.h.run(10_000); } s.stop(); };
const command = (s, who = 'alice') => erase({ mock: true, data: s.path, who });
/** Whatever is on record of a stranger's first evening. */
const stranger = (s, days = 1) => { s.start(days); const t = begin(s, 'alice'), line = say(t, SUPPER), { notes, bond } = s.h.world.recall('mock-alice', true); end(t); s.stop(); return { line, notes: notes.length, familiarity: bond.familiarity, resentment: bond.resentment }; };
const NEW = { line: 'Would you like company?', notes: 1, familiarity: 1, resentment: 0 };
const old = (s, name = 'world.sqlite') => { const db = sqlite().openFile(join(s.dir, name)); db.exec('DROP TABLE IF EXISTS erased; UPDATE world SET schema = 1'); for (const { key, data } of db.prepare('SELECT key, data FROM people').all()) { const { notes: _, home: __, ...rest } = JSON.parse(data); db.prepare('UPDATE people SET data = ? WHERE key = ?').run(JSON.stringify(rest), key); } db.close(); };

describe('erasing', { concurrency: 1, skip: hasSqlite ? false : 'needs Node 22 or later' }, () => {
  test('gone from the file to the last letter, an older one put back doesn\'t have her either, and Bob is as he was', () => shop((s) => {
    lived(s); s.copy('backup'); const was = s.look(), { row, receipts, seen } = was.of('alice'); assert.ok(row && receipts.length >= 6 && seen.length, 'she was all over it'); assert.ok(was.of('bob').seen.length);
    command(s); assert.deepEqual(s.holding('mock-alice'), ['backup']); let is = s.look(); assert.deepEqual(is.of('alice'), gone); assert.deepEqual(is.of('bob'), was.of('bob')); assert.equal(is.world.data, was.world.data);
    assert.deepEqual(is.events.map(({ witnesses: _, ...e }) => e), was.events.map(({ witnesses: _, ...e }) => e), 'what the staff did still happened');
    s.restore('backup'); assert.ok(s.look().of('alice').row, 'back in the file'); s.start(1); assert.deepEqual(s.look().of('alice'), gone, 'and out again before anybody came'); assert.deepEqual(s.h.world.recall('mock-alice', true).notes, []); s.stop();
    assert.deepEqual(s.holding('mock-alice'), ['backup']); assert.deepEqual(s.look().of('bob'), was.of('bob')); assert.deepEqual(stranger(s), NEW);
  }));

  test('she can come back as somebody new, and stays: through restarts, an older copy, and being erased again', () => shop((s) => {
    lived(s); s.copy('first'); command(s); assert.deepEqual(stranger(s), NEW); const mine = s.look().of('alice'); s.copy('second');
    for (let i = 0; i < 3; i++) { s.start(1); s.stop(); } assert.deepEqual(s.look().of('alice'), mine, 'not erased twice');
    // Back to before, where the numbers start lower again: once is enough there too.
    s.restore('first'); assert.deepEqual(stranger(s), NEW); const again = s.look().of('alice'); s.start(1); s.stop(); assert.deepEqual(s.look().of('alice'), again);
    s.restore('second'); s.start(1); s.stop(); assert.deepEqual(s.look().of('alice'), mine, 'this copy is from after it');
    command(s); for (const copy of ['first', 'second']) { s.restore(copy); s.start(1); s.stop(); assert.deepEqual(s.look().of('alice'), gone, copy); }
  }));

  test('an older copy that had got further than the world she was erased in', () => shop((s) => {
    lived(s); s.copy('early'); s.start(1); visit(s, 'bob', ['Hello', 'Thanks', 'Hello']); s.h.run(300_000); s.stop(); s.copy('late');
    s.restore('early'); command(s); assert.ok(s.look('late').world.revision > s.look().world.revision); s.restore('late'); s.start(1); s.stop(); assert.deepEqual(s.look().of('alice'), gone);
  }));

  test('from the copy an upgrade set aside, from one never finished, and from an old world not brought up to date yet', () => shop((s) => {
    lived(s); old(s); s.copy('ancient'); s.start(1); s.stop(); const copy = s.files().find((f) => f.includes('.schema-1.')); assert.ok(copy); assert.ok(s.look(copy).of('alice').row); const bob = s.look(copy).of('bob');
    writeFileSync(join(s.dir, 'world.sqlite.schema-1.revision-9.part'), 'mock-alice'); writeFileSync(join(s.dir, 'world.sqlite.schema-1.txt'), 'not ours');
    command(s); assert.deepEqual(s.holding('mock-alice'), ['ancient']); assert.deepEqual(s.look(copy).of('bob'), bob); assert.equal(s.look(copy).world.schema, 1); assert.ok(s.files().includes('world.sqlite.schema-1.txt'));
    // The same old file again: out before it is copied and brought up to date.
    rmSync(join(s.dir, copy)); s.restore('ancient'); s.start(1); s.stop(); assert.equal(s.look().world.schema, core.SCHEMA); assert.deepEqual(s.holding('mock-alice'), ['ancient']); assert.ok(s.files().some((f) => f.includes('.schema-1.revision')));
    // The command on an old file leaves the rest of it as old as it was.
    s.restore('ancient'); command(s, 'bob'); assert.equal(s.look().world.schema, 1); assert.deepEqual([s.look().of('bob'), s.look().of('alice')], [gone, gone]);
    // Opened under its own name, a copy is covered as well.
    s.copy('x'); copyFileSync(join(s.dir, 'ancient'), join(s.dir, 'elsewhere.sqlite')); s.path = join(s.dir, 'elsewhere.sqlite'); s.start(1); s.stop(); assert.deepEqual(s.look('elsewhere.sqlite').of('alice'), gone);
  }));

  test('the list has no names in it, and says nothing without its secret', () => shop((s) => {
    lived(s); assert.ok(!s.files().includes('erased.sqlite')); s.start(1); s.stop(); assert.ok(!s.files().includes('erased.sqlite'), 'none before it is needed'); command(s); command(s, 'bob');
    const text = readFileSync(s.list.path, 'latin1'); assert.ok(!/alice|bob|mock/i.test(text)); const { createHash } = process.getBuiltinModule('node:crypto'); for (const enc of ['hex', 'base64url', 'base64']) for (const k of ['p:mock-alice', 'mock-alice', 'alice']) assert.ok(!text.includes(createHash('sha256').update(k).digest(enc)));
    assert.ok(!/alice|bob|erased employee/i.test(JSON.stringify(s.log)));
  }));

  test('stopped before or after every step: she is there with nothing promised, or gone, and the next start finishes it', () => shop((s) => {
    lived(s); s.copy('whole'); const bob = s.look().of('bob'); let steps = 0, finished = 0;
    for (const dead of [false, true]) for (const when of ['before', 'after']) for (let at = 1; ; at++) {
      rmSync(s.list.path, { force: true }); s.restore('whole'); const h = s.start(1); h.run(200); s.fuse.arm(at, when, dead); h.world.send({ type: 'erase', key: 'mock-alice' }); h.pass(); const broke = s.fuse.broken, where = `${when} ${s.fuse.writes.at(-1)}${dead ? ', dead' : ''}`;
      s.fuse.arm(0); if (dead) s.die(); else { h.run(1500); assert.ok(h.world.up, where); assert.deepEqual(h.world.recall('mock-alice', true).notes, [], where); s.stop(); }
      s.start(1); const is = s.look(); s.stop(); assert.deepEqual(is.of('alice'), gone, where); assert.deepEqual(is.of('bob'), bob, where); assert.deepEqual(s.holding('mock-alice'), ['whole'], where);
      if (!broke) break; steps++; if (dead) finished++;
    }
    assert.ok(steps > 20 && finished > 10, `${steps}`); console.log(`  ${steps} stops`);
  }));

  test('on the list and no further, whatever stopped it: nobody gets in before it is done', () => shop((s) => {
    lived(s); const id = s.look().world.id; s.list.add(id, ['p:mock-alice']); s.start(1); assert.deepEqual(s.look().of('alice'), gone); s.stop();
    s.list.add('local-other', ['p:mock-bob']); s.start(1); assert.ok(s.look().of('bob').row, 'another world\'s is not this one\'s'); s.stop();
    // A copy that can't be read may still have her in it.
    const copy = join(s.dir, 'world.sqlite.schema-1.revision-3'); writeFileSync(copy, 'mock-bob, and no database'.repeat(99)); assert.throws(() => s.start(1), /schema-1\.revision-3/); s.shut(); assert.throws(() => command(s, 'bob'), /schema-1\.revision-3/); rmSync(copy); s.start(1); s.stop();
  }));

  test('without its list, or with an older one, a world that had it doesn\'t open, and isn\'t touched', () => shop((s) => {
    lived(s); command(s, 'bob'); copyFileSync(s.list.path, join(s.dir, 'short')); command(s); const now = readFileSync(s.list.path), refuse = (why) => { const was = readFileSync(s.path); assert.throws(() => s.start(1), /list of erased employees/, why); s.shut(); assert.ok(readFileSync(s.path).equals(was), why); };
    rmSync(s.list.path); refuse('gone'); assert.ok(!existsSync(s.list.path)); copyFileSync(join(s.dir, 'short'), s.list.path); refuse('older'); rmSync(s.list.path); s.list.add(s.look().world.id, ['p:x', 'p:y', 'p:z']); refuse('another'); writeFileSync(s.list.path, 'x'.repeat(5000)); assert.throws(() => s.start(1)); s.shut(); writeFileSync(s.list.path, now); s.start(1); s.stop();
  }));

  test('while the server runs with her in it: nothing of the old Alice is said or kept, and Bob goes on', () => shop((s) => {
    lived(s); s.copy('before'); const h = s.start(1), a = begin(s, 'alice'), b = s.tab('bob'); assert.equal(say(a, 'Hello'), 'Yes? What do you need?', 'she knows her'); const bob = s.look().of('bob');
    command(s); const from = a.wire_.length; say(a, SUPPER); assert.ok(!a.wire_.slice(from).some((x) => x.includes('talk.reply'))); assert.equal(a.last.type, 'gone'); assert.ok(!h.log.some((e) => ['reloaded', 'tick-failed'].includes(e.type))); assert.deepEqual(s.look().of('alice'), gone); assert.deepEqual(s.look().of('bob'), bob); assert.equal(b.closed, undefined);
    h.run(1500); assert.ok(h.world.up); assert.deepEqual(h.world.recall('mock-alice', true).notes, []); assert.equal(h.world.recall('mock-bob', true).notes.length, 2); s.stop(); assert.deepEqual(s.holding('mock-alice'), ['before']); assert.ok(b.wire_.length);
    // It stops without another word in between: her row isn't written again.
    s.restore('before'); s.start(1); s.tab('alice'); s.h.run(500); command(s); s.stop(); assert.deepEqual(s.look().of('alice'), gone); s.restore('before'); s.start(1); s.tab('alice'); s.h.run(500); s.list.add(s.h.world.id, ['p:mock-alice']); s.stop(); assert.deepEqual(s.look().of('alice'), gone);
  }));

  test('on the list, but whoever put her there stopped: the server that runs doesn\'t write her down again', () => shop((s) => {
    lived(s); const id = s.look().world.id, h = s.start(1), b = begin(s, 'bob'); s.tab('alice'); h.run(300); s.list.add(id, ['p:mock-alice']); assert.ok(say(b, 'Thanks'), 'he has his answer');
    assert.ok(!h.log.some((e) => ['reloaded', 'tick-failed'].includes(e.type))); assert.deepEqual(s.look().of('alice'), gone); assert.ok(s.look().of('bob').row); h.run(1500); assert.ok(h.world.up); s.stop();
  }));

  test('from inside the world too: on the list, and her answer under way with it', () => shop((s) => {
    const pending = []; s.ask = (q) => pending.push(q); lived_(s); s.copy('before'); s.copy('world.sqlite.schema-1.revision-2'); const h = s.start(1), a = begin(s, 'alice'); bare(a, { type: 'talk.say', conv: a.conv, turn: 1, text: SUPPER, act: 'late' }); h.run(200); assert.ok(pending.length);
    h.world.send({ type: 'erase', key: 'mock-alice' }); h.pass(); h.world.send({ type: 'written', conv: pending.at(-1).conv, turn: 1, pick: 0 }); h.run(500); assert.ok(!a.wire_.some((x) => x.includes('talk.reply'))); assert.deepEqual(s.holding('mock-alice'), ['before'], 'the copy set aside too, at once'); s.stop();
    s.restore('before'); s.start(1); s.stop(); assert.deepEqual(s.look().of('alice'), gone);
  }));

  test('the command wants the word said, a name it knows, and a world that is there', () => shop((s) => {
    lived(s); const was = readFileSync(s.path); assert.throws(() => erase({ data: s.path, who: 'alice' }), /--mock/); for (const who of ['', 'carol', 'nobody', 'constructor', '__proto__', 'p:mock-alice']) assert.throws(() => command(s, who), /Nothing is kept/); const none = join(s.dir, 'none.sqlite');
    assert.throws(() => erase({ mock: true, data: none, who: 'alice' }), /no world/); assert.ok(!existsSync(none)); assert.throws(() => erase({ mock: true, data: join(s.dir, 'no', 'x'), who: 'alice' }), /no world/); assert.ok(readFileSync(s.path).equals(was)); assert.ok(!existsSync(s.list.path));
    const db = sqlite().openFile(s.path); db.exec("UPDATE world SET id = 'elsewhere'"); db.close(); assert.throws(() => command(s), /didn't make/); assert.ok(!existsSync(s.list.path)); assert.throws(() => { copyFileSync(s.path, s.list.path); erase({ mock: true, data: s.list.path, who: 'alice' }); }, /not a world/);
  }));

  test('caught: without the list, an older copy has her back', () => shop((s) => {
    lived(s); s.copy('b'); s.start(1); s.h.world.send({ type: 'erase', key: 'mock-alice' }); s.h.run(200); s.stop(); assert.deepEqual(s.look().of('alice'), gone); s.restore('b'); s.start(1); s.stop(); assert.ok(s.look().of('alice').row);
  }, { guarded: false }));

  // ---------- a copy somebody has open ----------

  /** She was rude, there is a copy as an upgrade leaves it, and a server runs on that copy with her at the desk. */
  const openCopy = (s) => { s.start(); visit(s, 'alice', ['Idiot', 'Idiot']); s.stop(); s.main = s.path; s.copy(COPY); s.path = join(s.dir, COPY); s.start(1); const a = begin(s, 'alice'); assert.ok(s.h.world.recall('mock-alice', true).bond.resentment > 0); return a; };
  const COPY = 'world.sqlite.schema-1.revision-2';
  test('a server running on a copy set aside, she is erased through the world: her next word there doesn\'t write her back', () => {
    for (const next of ['says thanks', 'stops', 'dies', 'says thanks, erased from the list alone']) shop((s) => {
      const a = openCopy(s), id = s.look(COPY).world.id;
      if (next.endsWith('alone')) s.list.add(id, ['p:mock-alice']); else erase({ mock: true, data: s.main, who: 'alice' });
      const from = a.wire_.length; if (next.startsWith('says')) { say(a, 'Thanks'); assert.ok(!a.wire_.slice(from).some((x) => x.includes('talk.reply')), next); assert.deepEqual(s.look(COPY).of('alice'), gone, next); s.h.run(1500); assert.ok(s.h.world.up); }
      if (next === 'dies') s.die(); else s.stop(); assert.deepEqual(s.holding('mock-alice'), next.endsWith('alone') ? ['world.sqlite'] : [], next);
      s.start(1); assert.equal(s.h.world.recall('mock-alice', true).bond.resentment, 0, next); s.stop(); assert.deepEqual(stranger(s), NEW, next);
    });
  });
  test('whoever does what was waiting moves that file on, whichever it is', () => shop((s) => {
    lived(s); s.copy(COPY); s.copy('other'); const was = s.look().world.revision; command(s); assert.equal(s.look(COPY).world.revision, was + 1); assert.equal(s.look().world.revision, was + 1);
    s.path = join(s.dir, 'other'); s.start(1); assert.equal(s.look('other').world.revision, was + 1); s.stop();
  }));

  // ---------- a damaged list ----------

  test('a list with anything missing or changed is refused, also by a world from before it, and nothing is added to it', () => shop((s) => {
    lived(s); s.copy('early'); command(s); s.copy('middle'); command(s, 'bob'); s.list.add('local-other', ['p:x']); s.copy('late'); const whole = readFileSync(s.list.path), id = s.look().world.id;
    const spoil = { 'the first line gone': 'DELETE FROM list WHERE n = 1', 'one in between': 'DELETE FROM list WHERE n = 2', 'the last': 'DELETE FROM list WHERE n = 3', 'the last, and its number': 'DELETE FROM list WHERE n = 3; UPDATE sqlite_sequence SET seq = 2', all: 'DELETE FROM list', 'all, and the numbers': 'DELETE FROM list; DELETE FROM sqlite_sequence',
      'the first gone, the rest counted again': 'DELETE FROM list WHERE n = 1; UPDATE list SET n = n - 1; UPDATE sqlite_sequence SET seq = 2', 'a name': "UPDATE list SET who = 'x' WHERE n = 1", 'whose it is': "UPDATE list SET world = 'local-other' WHERE n = 1", 'the secret': "UPDATE secret SET secret = 'x'", 'no secret': 'DELETE FROM secret', 'the table': 'DROP TABLE list', 'both tables': 'DROP TABLE list; DROP TABLE secret',
      'one more by hand': "INSERT INTO list SELECT 4, world, who, seal FROM list WHERE n = 3", 'two changed about': "UPDATE list SET n = 9 WHERE n = 1; UPDATE list SET n = 1 WHERE n = 2; UPDATE list SET n = 2 WHERE n = 9" };
    for (const [what, sql] of Object.entries(spoil)) {
      writeFileSync(s.list.path, whole); const db = sqlite().openFile(s.list.path); db.exec(sql); db.close(); const list = readFileSync(s.list.path);
      // Its last line and its number gone together is an older list: only a world that had it can tell, and that one was another's.
      const older = what === 'the last, and its number';
      for (const copy of ['early', 'middle', 'late']) { s.restore(copy); const was = readFileSync(s.path); if (older) { s.start(1); s.stop(); assert.deepEqual([s.look().of('alice'), s.look().of('bob')], [gone, gone]); continue; }
        assert.throws(() => s.start(1), /list of erased employees/, `${what}, ${copy}`); s.shut(); assert.ok(readFileSync(s.path).equals(was), `${what}, ${copy}: untouched`); assert.throws(() => command(s), /list of erased employees/, what); }
      if (!older) assert.throws(() => s.list.add(id, ['p:mock-carol']), /list of erased employees/, what); assert.ok(readFileSync(s.list.path).equals(list), `${what}: the list is as it was`);
    }
    writeFileSync(s.list.path, whole); for (const copy of ['early', 'middle', 'late']) { s.restore(copy); s.start(1); s.stop(); assert.deepEqual([s.look().of('alice'), s.look().of('bob')], [gone, gone], copy); }
  }));
  test('the list goes missing under a running server: nobody is erased on a new one', () => shop((s) => {
    lived(s); command(s); const h = s.start(1); rmSync(s.list.path); h.world.send({ type: 'erase', key: 'mock-bob' }); h.run(300); assert.ok(!h.world.up); assert.ok(!existsSync(s.list.path)); assert.ok(s.look().of('bob').row); s.shut();
  }));
  test('an empty list, or a file with no list in it, is a lost one: nothing opens, nothing is added, nothing is touched', () => shop((s) => {
    s.start(); visit(s, 'alice', ['Idiot']); s.stop(); s.copy('early'); command(s); s.copy('late'); const list = readFileSync(s.list.path), id = s.look().world.id, db = (sql) => { rmSync(s.list.path); const d = sqlite().openFile(s.list.path); d.exec(sql); d.close(); };
    const kinds = { 'no bytes': () => writeFileSync(s.list.path, ''), 'no tables': () => db('CREATE TABLE x (a); DROP TABLE x'), 'another\'s tables': () => db('CREATE TABLE x (a)') };
    for (const [what, make] of Object.entries(kinds)) for (const copy of ['early', 'late', 'none yet']) {
      make(); if (copy === 'none yet') rmSync(s.path); else s.restore(copy); const files = () => s.files().filter((f) => f !== 'world.sqlite' || copy !== 'none yet').map((f) => [f, readFileSync(join(s.dir, f), 'latin1')]), was = files(), where = `${what}, ${copy}`;
      assert.throws(() => s.start(1), /list of erased employees/, where); s.shut(); assert.ok(isDeepStrictEqual(files(), was), `${where}: a start`); if (copy === 'none yet') continue;
      assert.throws(() => command(s), /list of erased employees/, where); assert.throws(() => s.list.add(id, ['p:mock-bob']), /list of erased employees/, where); assert.ok(isDeepStrictEqual(files(), was), `${where}: the command`);
    }
    writeFileSync(s.list.path, list); s.restore('early'); assert.deepEqual(stranger(s), NEW);
    // Emptied under a server that runs.
    s.start(1); s.h.run(300); writeFileSync(s.list.path, ''); s.h.run(300); assert.ok(!s.h.world.up); s.shut(); assert.equal(readFileSync(s.list.path).length, 0);
  }));

  // ---------- the first time somebody is erased ----------

  /** The command as a process of its own. `at`: killed right before its nth step of any kind on the disk. */
  const process_ = (s, who, at = 0) => new Promise((ok) => {
    const code = `const fs = require('node:fs'), { DatabaseSync } = require('node:sqlite'); let n = 0; const step = () => { if (++n === ${at}) process.kill(process.pid, 'SIGKILL'); };
      const wrap = (o, k) => { const f = o[k]; o[k] = function (...a) { step(); return f.apply(this, a); }; }; for (const k of ['openSync', 'fsyncSync', 'linkSync', 'renameSync', 'rmSync', 'readdirSync']) wrap(fs, k); for (const k of ['exec', 'prepare', 'close']) wrap(DatabaseSync.prototype, k);
      require(${JSON.stringify(join(out, 'world/server/node.js'))}).erase({ mock: true, data: ${JSON.stringify(s.path)}, who: ${JSON.stringify(who)} }); fs.writeSync(1, String(n));`;
    const c = spawn(process.execPath, ['-e', code]); let said = '', err = ''; c.stdout.on('data', (d) => { said += d; }); c.stderr.on('data', (d) => { err += d; }); c.once('close', (status, signal) => ok({ status, signal, steps: Number(said), err }));
  });
  const ours = (s) => s.files().filter((f) => f.startsWith('erased.'));
  test('the first one ever, killed before every step: the list is whole or not there, never empty, and done again it is done', async () => {
    const s = new Shop(); try {
      s.start(); visit(s, 'alice', ['Idiot']); s.stop(); s.copy('early'); const clean = () => { s.restore('early'); for (const f of s.files()) if (/^erased\.|-journal$/.test(f)) rmSync(join(s.dir, f)); };
      const { status, steps, err } = await process_(s, 'alice'); assert.equal(status, 0, err); assert.deepEqual(ours(s), ['erased.sqlite']); assert.ok(steps > 30, `${steps}`); let without = 0, with_ = 0, left = 0;
      for (let at = 1; at <= steps; at++) {
        clean(); const r = await process_(s, 'alice', at); assert.equal(r.signal, 'SIGKILL', `${at}: ${r.err}`); const there = existsSync(s.list.path); if (there) { with_++; assert.ok(readFileSync(s.list.path).length, `${at}: empty`); } else without++; if (ours(s).some((f) => f !== 'erased.sqlite')) left++;
        // The server starts either way. On the list she is gone, also from the early copy; not on it, nothing was promised.
        if (there) s.restore('early'); s.start(1); s.stop(); assert.equal(!s.look().of('alice').row, there, `${at}`);
        command(s); assert.deepEqual(s.look().of('alice'), gone, `${at}`); command(s, 'bob'); assert.deepEqual(ours(s), ['erased.sqlite'], `${at}: nothing left lying about`); s.restore('early'); s.start(1); s.stop(); assert.deepEqual(s.look().of('alice'), gone, `${at}`);
      }
      assert.ok(without > 10 && with_ > 10 && left > 3, `${without} ${with_} ${left}`); console.log(`  ${steps} kills`);
    } finally { s.drop(); }
  });
  test('the first two at once: one list, with both on it', async () => {
    for (let i = 0; i < 6; i++) { const s = new Shop(); try {
      lived(s); s.copy('early'); const done = await Promise.all(['alice', 'bob', 'alice', 'bob'].map((who) => process_(s, who))); for (const r of done) assert.equal(r.status, 0, r.err); assert.deepEqual(ours(s), ['erased.sqlite']);
      s.restore('early'); s.start(1); s.stop(); assert.deepEqual([s.look().of('alice'), s.look().of('bob')], [gone, gone]);
    } finally { s.drop(); } }
  });
  test('read while somebody else writes on it: never taken for damaged', async () => {
    const s = new Shop(); try {
      s.list.add('w', ['p:0']); const child = spawn(process.execPath, ['-e', `const { Erased } = require(${JSON.stringify(join(out, 'world/server/erased.js'))}), l = new Erased(${JSON.stringify(s.list.path)}); for (let i = 1; i <= 150; i++) l.add('w', ['p:' + i]);`]);
      let err = '', status; child.stderr.on('data', (d) => { err += d; }); child.once('close', (c) => { status = c; }); let last = 0, reads = 0, moved = 0;
      while (status === undefined) { for (let i = 0; i < 20; i++) { const n = s.list.since('w', undefined).lines.length; assert.ok(n >= last); if (n > last) moved++; last = n; reads++; } await new Promise((ok) => setImmediate(ok)); }
      assert.equal(status, 0, err); assert.equal(s.list.since('w', undefined).lines.length, 151); assert.ok(moved > 10, `${reads} reads, ${moved} times something new`);
    } finally { s.drop(); }
  });
  test('two lists that went apart: the same name on the same line isn\'t the same list', () => shop((s) => {
    lived(s); const id = s.look().world.id; s.list.add(id, ['p:x']); const first = readFileSync(s.list.path); command(s); command(s, 'bob'); writeFileSync(s.list.path, first); s.list.add(id, ['p:y', 'p:mock-bob']); assert.throws(() => s.start(1), /list of erased employees/); s.shut();
  }));
  test('a store: nothing goes on a list that isn\'t its own, and what somebody else wrote isn\'t taken for an erasure', () => shop((s) => {
    lived(s); command(s); const empty = (w, erase = []) => ({ after: w.revision, world: { ...w, revision: w.revision + 1 }, people: [], receipts: [], erase }), list = readFileSync(s.list.path);
    let mine = s.open(), { world } = mine.load(); rmSync(s.list.path); assert.throws(() => mine.commit(empty(world, ['p:mock-bob'])), /list of erased employees/); assert.ok(!existsSync(s.list.path)); s.shut(); writeFileSync(s.list.path, list);
    for (const [what, sql] of [['another write', "UPDATE world SET revision = revision + 1, data = data || ' '"], ['only moved on', 'UPDATE world SET revision = revision + 1'], ['other words under the same number', "UPDATE world SET data = data || ' '"]]) {
      mine = s.open(); mine.load(); assert.equal(mine.erased(), undefined); const db = sqlite().openFile(s.path); db.exec(sql); db.close(); assert.equal(mine.erased(), undefined, 'nobody was'); command(s, 'bob'); assert.throws(() => mine.erased(), /moved on/, what); s.shut();
    }
  }));
  test('known: a world from before the first line can\'t tell a lost list from none yet', () => shop((s) => { lived(s); s.copy('early'); command(s); s.restore('early'); rmSync(s.list.path); s.start(1); s.stop(); assert.ok(s.look().of('alice').row); }));

  // ---------- with Bob at the desk ----------

  /** Bob's evening, with somebody erased in the middle of it. All he gets, and what is kept of him. */
  const evening = (past, how) => shop((s) => {
    const pending = []; s.start(); if (past) visit(s, 'alice', past); visit(s, 'bob', ['Hello']); s.stop(); s.ask = (q) => pending.push(q); const h = s.start(1), b = begin(s, 'bob'), id = s.look().world.id, pick = () => { const q = pending.at(-1); h.world.send({ type: 'written', conv: q.conv, turn: q.turn, pick: 0 }); h.run(200); };
    let n = 0; const word = (text) => say(b, text, { act: 'evening-' + ++n }), forget = { command: () => command(s), list: () => s.list.add(id, ['p:mock-alice']), none: () => {} }[how]; word('Hello'); pick();
    forget(); word('Thanks'); pick(); const first = of(b, 'talk.reply');
    // Again, now with his question on its way.
    word('Thanks'); forget(); h.run(100); pick(); word('Could you help me please?'); pick(); end(b); h.run(3000); const { bond, notes } = h.world.recall('mock-bob', true), up = s.log.filter((e) => ['reloaded', 'tick-failed', 'down'].includes(e.type)); s.stop();
    assert.deepEqual(up, [], `${how}: the world went on`); if (how !== 'none') assert.deepEqual(s.look().of('alice'), gone); assert.ok(first.line); return { wire: b.wire_, bond, notes, row: s.look().of('bob') };
  });
  test('somebody else erased while Bob talks to her: his turn goes on, to the letter as if nothing happened', () => {
    const none = evening(HERS, 'none'); assert.ok(none.bond.gratitude > 0); assert.ok(!none.wire.some((x) => x.includes('stale')));
    // Never here, his evening starts at another moment: against its own.
    for (const past of [HERS, undefined]) { const as = past ? none : evening(past, 'none'); for (const how of ['command', 'list']) assert.ok(isDeepStrictEqual(evening(past, how), as), `${past ? 'she has a past' : 'never here'}, ${how}`); }
  });
  test('she is there herself: she goes, as if she left, and he gets his turn', () => {
    const run = (leaves) => shop((s) => {
      lived(s); const h = s.start(1), a = begin(s, 'alice'), b = s.tab('bob'); b.walk(5.6, 9.2); b.post({ type: 'talk.request', npc: 'doris' }); h.run(300); assert.equal(of(b, 'talk.place')?.place, 1);
      if (leaves) h.world.send({ type: 'leave', conn: 'c1' }); else command(s); h.run(300); assert.equal(a.last.type, 'gone'); assert.ok(b.offer); bare(b, { type: 'talk.accept', offer: b.offer }); h.run(200); assert.ok(b.conv); const line = say(b, 'Thanks'); assert.ok(line); h.run(1000);
      if (!leaves) { assert.deepEqual(h.world.recall('mock-alice', true).notes, []); assert.equal(h.world.recall('mock-alice', true).bond.resentment, 0); const n = s.tab('alice'); h.run(300); assert.ok(n.visit); }
      const wire = b.wire_.filter((x) => !/snapshot|delta|joined/.test(x)); s.stop(); return wire; });
    assert.deepEqual(run(false), run(true));
  });
  test('whatever there is of her: only a note, or only that she is in the room', () => shop((s) => {
    s.start(); visit(s, 'alice', ['Bea said something']); s.stop(); let h = s.start(1); h.run(300); assert.ok(h.world.recall('mock-alice', true).notes.length); command(s); h.run(200); assert.deepEqual(h.world.recall('mock-alice', true).notes, []); s.stop(); assert.deepEqual(s.look().of('alice'), gone);
    h = s.start(1); const a = s.tab('alice'); command(s); h.run(200); assert.equal(a.last.type, 'gone'); assert.ok(h.world.up); s.stop();
  }));
  test('erased in the very moment his answer is stored: he is told, comes in again, and it counts once', () => shop((s) => {
    lived(s); const h = s.start(1), b = begin(s, 'bob'), { gratitude } = h.world.recall('mock-bob', true).bond, from = b.wire_.length, { commit } = s.store; let hit = false;
    s.store.commit = function (w) { if (!hit && w.receipts.length) { hit = true; command(s); } return commit.call(this, w); };
    const act = 'thanks-once'; say(b, 'Thanks', { act }); assert.ok(hit); const got = b.wire_.slice(from).map((x) => JSON.parse(x).type); assert.ok(got.includes('stale') && !got.includes('talk.reply'), 'told, and nothing he said is half done'); assert.equal(h.world.recall('mock-bob', true).bond.gratitude, gratitude); assert.deepEqual(s.look().of('alice'), gone);
    h.run(1500); assert.ok(h.world.up); const again = begin(s, 'bob'); assert.ok(say(again, 'Thanks', { act })); assert.equal(h.world.recall('mock-bob', true).bond.gratitude, gratitude + 1); bare(again, { type: 'talk.say', conv: again.conv, turn: again.turn + 1, text: 'Thanks', act }); h.run(300); assert.equal(h.world.recall('mock-bob', true).bond.gratitude, gratitude + 1); s.stop(); assert.deepEqual(s.look().of('alice'), gone);
  }));
});

/** The same past, when somebody else picks her answers. */
function lived_(s) { const { ask } = s; s.ask = undefined; lived(s); s.ask = ask; }
