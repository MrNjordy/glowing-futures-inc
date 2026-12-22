// What two real pages drew, against the server's own record of where everyone was (witness.cjs).
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Case, sleep } from './browsers.mjs';

export const pct = (l, p) => (l.length ? +[...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * p))].toFixed(3) : undefined);
const witness = fileURLToPath(new URL('./witness.cjs', import.meta.url));

/** A case whose server keeps a record. */
export class Seen extends Case {
  start(o) {
    this.dir ??= mkdtempSync(join(tmpdir(), 'world-page-')); this.record = join(this.dir, 'witness.jsonl');
    const { NODE_OPTIONS, WORLD_WITNESS } = process.env; Object.assign(process.env, { NODE_OPTIONS: `--require ${witness}`, WORLD_WITNESS: this.record });
    try { return super.start(o); } finally { for (const [k, v] of Object.entries({ NODE_OPTIONS, WORLD_WITNESS })) if (v === undefined) delete process.env[k]; else process.env[k] = v; } // (the server has its own copy by now)
  }
  passes() { return existsSync(this.record) ? readFileSync(this.record, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []; }
}

/** Every picture from now on: the tick it shows, and where it has everyone. */
export const record = (p) => p.evaluate(() => { window.__drew = []; const { timeline } = window.__world, { clear, snap, frame } = timeline; let first;
  // On coming in, or back, everyone stands where the first news has them until the picture's own time has got there.
  timeline.clear = () => { first = undefined; clear.call(timeline); }; timeline.snap = () => { snap.call(timeline); first = timeline.paths.size ? timeline.newest : undefined; }; timeline.frame = (tick, ...r) => { first ??= tick; return frame.call(timeline, tick, ...r); };
  window.__world.game.events.on('poststep', () => {
  const s = window.__bunker, w = window.__world, n = w.session, k = s?.crew; if (!k || n.phase !== 'here' || n.silent || n.between || !n.whole || n.room !== s.room.id) return; const o = {};
  for (const [id, g] of k.guests) if (g.here && w.timeline.where(id)) o[id] = ['human', g.at.x, g.at.y];
  for (const [id, m] of k.staff) if (m.at && m.ready && w.timeline.where(id)) o[id] = ['staff', m.at.x, m.at.y, m.actor.facing, m.busy];
  if (k.walker?.at && w.timeline.where('doris')) o.doris = ['doris', k.walker.at.x, k.walker.at.y]; if (k.cat?.visible && w.timeline.where('isotope')) o.isotope = ['pet', (k.cat.x / 55.25 + k.cat.y / 39.25) / 2, (k.cat.y / 39.25 - k.cat.x / 55.25) / 2] /* (src/iso.ts) */;
  window.__drew.push([performance.timeOrigin + performance.now(), w.timeline.tick, s.room.id, o, s.content?.reception ? s.content.reception.doris.body.visible : undefined, w.timeline.tick > w.timeline.newest, first === undefined || w.timeline.tick < first]); }); });
export const drew = (p) => p.evaluate(() => window.__drew);

/** How far each picture is from the record at the tick it shows, in tiles. Nothing here is estimated. */
export function against(passes, pictures) {
  const rooms = {}; for (const q of passes) for (const [room, actors] of Object.entries(q.rooms)) (rooms[room] ??= []).push([q.tick, new Map(actors.map((a) => [a.id, a])), q.at]);
  const out = { compared: 0, walking: [], settled: [], cast: {}, coming: [], seat: 0, strangers: 0, pose: 0, late: [] };
  for (const [when, tick, room, drawn, seat, held, coming] of pictures) {
    const l = rooms[room]; if (!l || held) continue; let a = 0, b = l.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (l[m][0] <= tick) a = m; else b = m; }
    const [p, q] = [l[a], l[b]]; if (!q || p[0] > tick || q[0] < tick || q[0] - p[0] > 6) continue; const f = q[0] === p[0] ? 0 : (tick - p[0]) / (q[0] - p[0]); out.compared++; out.late.push(when - (p[2] + (q[2] - p[2]) * f));
    for (const [id, [kind, x, y, facing, busy]] of Object.entries(drawn)) { const [u, v] = [p[1].get(id), q[1].get(id)]; if (!u && !v) { if (!l.slice(Math.max(0, a - 3), b + 4).some((r) => r[1].has(id))) out.strangers++; continue; } if (!u || !v) continue;
      const far = Math.hypot(x - u.x - (v.x - u.x) * f, y - u.y - (v.y - u.y) * f); if (coming) { out.coming.push(far); continue; }
      if (kind === 'human') { const near = l.slice(Math.max(0, a - 4), b + 5).map((r) => r[1].get(id)).filter(Boolean); if (near.every((r) => Math.hypot(r.x - u.x, r.y - u.y) < 0.001)) out.settled.push(far); else out.walking.push(far); }
      else { (out.cast[id] ??= []).push(far); // (Each on its own: between two frames he may face as in the next and be as busy as in the last.)
        const about = l.slice(Math.max(0, a - 2), b + 3).map((r) => r[1].get(id)).filter(Boolean); if (kind === 'staff' && !(about.some((z) => z.facing === facing) && about.some((z) => z.busy === busy))) out.pose++; } }
    if (seat !== undefined && !l.slice(Math.max(0, a - 2), b + 3).some((r) => (r[1].get('doris')?.home ?? false) === seat)) out.seat++;
  }
  return out;
}
export const summary = (r) => ({ pictures: r.compared, walking: { n: r.walking.length, p50: pct(r.walking, 0.5), p95: pct(r.walking, 0.95), max: pct(r.walking, 1) }, settled: { n: r.settled.length, max: pct(r.settled, 1) }, 'on coming in': { n: r.coming.length, max: pct(r.coming, 1) }, cast: Object.fromEntries(Object.entries(r.cast).map(([k, l]) => [k, pct(l, 1)])), 'of the cast, pictures over 0.2': Object.values(r.cast).flat().filter((d) => d > 0.2).length + ' of ' + Object.values(r.cast).flat().length, 'at her desk on one side only': r.seat, 'staff in another pose': r.pose, 'never there': r.strangers, 'behind the server, ms, p95': Math.round(pct(r.late, 0.95)) });

const press = async (p, keys, ms) => { for (const k of keys) await p.keyboard.down(k); await sleep(ms); for (const k of keys) await p.keyboard.up(k); };
/** Straight runs, reversals, turns without stopping, diagonals and stops, in the open middle of the Lobby. */
export async function dance(p, rounds = 1) { for (let i = 0; i < rounds; i++) { await press(p, 'd', 700); await press(p, 'a', 700); await sleep(900); for (const k of 'wdsa') await press(p, k, 450); await sleep(900); await press(p, 'wd', 400); await press(p, 'sa', 400); await sleep(900); } }
