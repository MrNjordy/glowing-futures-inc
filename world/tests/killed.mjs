// Run by stops.test.mjs: a world that kills its own process at one step of a write.
import { writeSync } from 'node:fs';
import { Bench, sqlite } from './harness.mjs';
import { Regular } from './regular.mjs';
import { fused } from './storages.mjs';

const [path, at, when] = process.argv.slice(2), { openFile, SqliteStore } = sqlite();
let steps = 0;
const die = () => process.kill(process.pid, 'SIGKILL');
const fuse = { read: (work) => work(), step(_, work) { const mine = ++steps; if (mine === Number(at) && when === 'before') die(); const r = work(); if (mine === Number(at) && when === 'after') die(); return r; } };
const b = new Bench(new SqliteStore(fused(openFile(path), fuse))), ann = new Regular(b, 'ann', true);
const say = (what) => writeSync(1, JSON.stringify(what) + '\n');
ann.told = ({ kind }) => say(kind === 'staff' ? { talk: true } : { turn: true });
for (let i = 0; i < 90_000; i++) { ann.act(); const out = b.pass(1); for (const event of out.events) say({ event }); ann.listen(out); }
