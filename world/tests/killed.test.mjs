// A process that really dies inside a write.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { Bench, out, sqlite } from './harness.mjs';
import { checkHistory } from './regular.mjs';
import { hasSqlite } from './storages.mjs';

test('the process is killed for real inside a write: the file still holds a whole world (SQLite)', { skip: hasSqlite ? false : 'needs Node 22 or later' }, async () => {
  const { openFile, SqliteStore } = sqlite(), child = fileURLToPath(new URL('./killed.mjs', import.meta.url)); let kills = 0, landed = 0;
  const one = async (at) => {
    const dir = mkdtempSync(join(tmpdir(), 'world-kill-')), path = join(dir, 'world.db');
    try {
      const run = await new Promise((done) => execFile(process.execPath, [child, path, String(at), at % 2 ? 'before' : 'after'], { encoding: 'utf8', env: { ...process.env, WORLD_BUILD: out } }, (error, stdout, stderr) => done({ signal: error?.signal, stdout, stderr })));
      assert.equal(run.signal, 'SIGKILL', run.stderr); kills++;
      const told = run.stdout.trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)), db = openFile(path), s = new SqliteStore(db), b = new Bench(s);
      const list = s.events(); checkHistory(list, s.load());
      const events = told.filter((t) => t.event), talks = told.filter((t) => t.talk).length, turns = told.filter((t) => t.turn).length, now = b.world.recall('ann', true);
      for (const { event } of events) assert.ok(list.some((e) => e.id === event.id && e.data === event.data));
      const extra = [list.length - events.length, now.visits.bea - talks, now.bond.familiarity - turns];
      assert.ok(extra.every((n) => n === 0 || n === 1), `step ${at}: ${extra}`); if (extra.some((n) => n)) landed++;
      b.run(9000); checkHistory(s.events(), s.load()); db.close();
    } finally { rmSync(dir, { recursive: true, force: true }); }
  };
  const left = Array.from({ length: 56 }, (_, i) => i + 4);
  await Promise.all([1, 2, 3, 4].map(async () => { while (left.length) await one(left.shift()); }));
  console.log(`  ${kills} kills, ${landed} just after the write landed`); assert.ok(kills === 56 && landed > 2);
});
