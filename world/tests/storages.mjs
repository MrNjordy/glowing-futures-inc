// The two storages, each with a way to fail at any step of a write, and to start again
// from what was really stored.
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { sqlite, store } from './harness.mjs';

/** Counts the steps of writes, and breaks at one of them: before it, or once it's done.
 * `dead`: the process has gone, so nothing works again until the storage is reopened. */
export class Fuse {
  steps = 0; writes = []; broken = false;
  arm(at, when, dead = false) { Object.assign(this, { at, when, dead, steps: 0, writes: [], broken: false }); }
  step(name, work) {
    if (this.broken && this.dead) throw new Error('stopped');
    const mine = ++this.steps;
    this.writes.push(name);
    if (mine === this.at && this.when === 'before') this.blow();
    const result = work();
    if (mine === this.at && this.when === 'after') this.blow();
    return result;
  }
  blow() { this.broken = true; throw new Error('stopped'); }
  read(work) { if (this.broken && this.dead) throw new Error('stopped'); return work(); }
}

class Memory extends store.MemoryStore {
  fuse = new Fuse();
  load() { return this.fuse.read(() => super.load()); }
  commit(write) { this.fuse.step('begin', () => {}); super.commit(write); this.fuse.step('commit', () => {}); }
  apply(next, step) { this.fuse.step(step.put, () => super.apply(next, step)); }
  reopen() { this.fuse = new Fuse(); return this; }
  text() { return JSON.stringify([super.load(), this.events()]); }
  drop() {}
}

const memory = { name: 'memory', make: () => new Memory() };

/** A real file, through a connection that can break at any statement that writes. */
export function fused(db, fuse) {
  return {
    exec: (sql) => /^(BEGIN IMMEDIATE|COMMIT)/.test(sql) ? fuse.step(sql, () => db.exec(sql)) : fuse.read(() => db.exec(sql)),
    prepare(sql) {
      const s = db.prepare(sql);
      return { get: (...v) => fuse.read(() => s.get(...v)), all: (...v) => fuse.read(() => s.all(...v)), run: (...v) => fuse.step(sql, () => s.run(...v)) };
    },
  };
}
function onDisk() {
  const { openFile, SqliteStore } = sqlite(), dir = mkdtempSync(join(tmpdir(), 'world-db-')), path = join(dir, 'world.db');
  const open = () => {
    const db = openFile(path), fuse = new Fuse(), s = new SqliteStore(fused(db, fuse), path);
    return Object.assign(s, { fuse, reopen: () => { db.close(); return open(); }, drop: () => { db.close(); rmSync(dir, { recursive: true, force: true }); },
      text: () => readFileSync(path, 'latin1') });
  };
  return open();
}
export let hasSqlite = true;
try { sqlite(); } catch { hasSqlite = false; }
export const storages = [memory, { name: 'SQLite', make: onDisk, skip: hasSqlite ? false : 'needs Node 22 or later' }];
