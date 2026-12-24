// What two real pages drew, against the server's own record of where everyone was (witness.cjs).
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Case, sleep } from './browsers.mjs';
import { load } from './harness-more.mjs';
import { net } from './page.mjs';

const { linksOf, pastDoor, ROOMS } = load('bunker/src/roomData.js'), DIRS = load('bunker/src/actorTypes.js').DIRS;

/** As it was measured, for judging; `pct` is the same rounded, for reading. */
export const exact = (l, p) => (l.length ? [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * p))] : undefined);
export const pct = (l, p) => (l.length ? +exact(l, p).toFixed(3) : undefined);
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

/** Every picture from now on: the tick it shows, the two frames it lies between, where and how it has everyone, and who isn't dressed yet. */
export const record = (p) => p.evaluate(() => { window.__drew = []; const { timeline } = window.__world, { clear, snap, frame } = timeline; let first, frames = [];
  // On coming in, or back, everyone stands where the first news has them until the picture's own time has got there.
  timeline.clear = () => { first = undefined; frames = []; clear.call(timeline); }; timeline.snap = () => { snap.call(timeline); first = timeline.paths.size ? timeline.newest : undefined; }; timeline.frame = (tick, ...r) => { first ??= tick; frames.push(tick); if (frames.length > 40) frames.shift(); return frame.call(timeline, tick, ...r); };
  window.__world.game.events.on('poststep', () => {
  const s = window.__bunker, w = window.__world, n = w.session, k = s?.crew; if (!k || n.phase !== 'here' || n.silent || n.between || !n.whole || n.room !== s.room.id) return; const o = {};
  for (const [id, g] of k.guests) if (g.here && w.timeline.where(id)) o[id] = ['human', g.at.x, g.at.y];
  for (const [id, m] of k.staff) if (m.at && m.ready && w.timeline.where(id)) o[id] = ['staff', m.at.x, m.at.y, m.actor.facing, m.actor.walking, m.busy];
  if (k.walker?.at && w.timeline.where('doris')) o.doris = ['doris', k.walker.at.x, k.walker.at.y, +k.walker.sprite.frame.name]; if (k.cat?.visible && w.timeline.where('isotope')) o.isotope = ['pet', (k.cat.x / 55.25 + k.cat.y / 39.25) / 2, (k.cat.y / 39.25 - k.cat.x / 55.25) / 2, +k.cat.frame.name, k.cat.flipX] /* (src/iso.ts) */;
  const t = w.timeline.tick, bare = [...[...k.guests].filter(([, g]) => !g.ready), ...[...k.staff].filter(([, m]) => !m.ready)].map(([id]) => id); if (!w.game.textures.exists('shared-doris') && !w.game.textures.exists('shared-doris-stand')) bare.push('doris'); if (!k.cat) bare.push('isotope');
  window.__drew.push([performance.timeOrigin + performance.now(), w.timeline.tick, s.room.id, o, s.content?.reception ? s.content.reception.doris.body.visible : undefined, w.timeline.tick > w.timeline.newest, first === undefined || w.timeline.tick < first, frames.findLast((f) => f <= t), frames.find((f) => f > t), n.self, bare]); }); });
export const drew = (p) => p.evaluate(() => window.__drew);

/** As the server puts a place on the line, to a thousandth of a tile (gateway.ts): the cat's step can hang on that. */
const sent = (actors) => [...actors.values()].map((a) => ({ ...a, x: Math.round(a.x * 1000) / 1000, y: Math.round(a.y * 1000) / 1000 }));
/** How far each picture is from the record at the tick it shows, in tiles, and whether everybody in it stands as they should.
 * Nothing here is estimated: how they should stand is what the page's own rule (src/net/timeline.ts) makes of the server's two frames. */
export function against(passes, pictures, limit = 0.35) {
  const rooms = {}; for (const q of passes) for (const [room, actors] of Object.entries(q.rooms)) (rooms[room] ??= []).push([q.tick, new Map(actors.map((a) => [a.id, a])), q.at]);
  const out = { compared: 0, walking: [], settled: [], cast: {}, coming: [], seat: 0, strangers: 0, pose: [], posed: 0, cats: 0, missing: [], undressed: {}, place: [], doors: {}, longest: 0, runs: 0, left: { 'no record': 0, 'out of news': 0, 'between far passes': 0, 'staff in a silence': 0 }, late: [] };
  const door = (room, p) => linksOf(room).find((l) => { const { out: o, along } = pastDoor(ROOMS[room], l.door, p); return o > -1.2 && Math.abs(along) <= l.door.half + 0.3; })?.to; let run = 0;
  for (const [when, tick, room, drawn, seat, held, coming, from, to, self, bare = []] of pictures) {
    const l = rooms[room]; if (!l) { out.left['no record']++; continue; } if (held) { out.left['out of news']++; continue; } let a = 0, b = l.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (l[m][0] <= tick) a = m; else b = m; }
    const [p, q] = [l[a], l[b]]; if (!q || p[0] > tick || q[0] < tick || q[0] - p[0] > 6) { out.left['between far passes']++; continue; } const f = q[0] === p[0] ? 0 : (tick - p[0]) / (q[0] - p[0]); out.compared++; out.late.push(when - (p[2] + (q[2] - p[2]) * f)); let bad = false;
    for (const [id, [kind, x, y]] of Object.entries(drawn)) { const [u, v] = [p[1].get(id), q[1].get(id)]; if (!u && !v) { if (!l.slice(Math.max(0, a - 3), b + 4).some((r) => r[1].has(id))) out.strangers++; continue; } if (!u || !v) continue;
      const far = Math.hypot(x - u.x - (v.x - u.x) * f, y - u.y - (v.y - u.y) * f); if (coming) { out.coming.push(far); continue; }
      if (kind === 'human') { const near = l.slice(Math.max(0, a - 4), b + 5).map((r) => r[1].get(id)).filter(Boolean); if (near.every((r) => Math.hypot(r.x - u.x, r.y - u.y) < 0.001)) out.settled.push(far); else { out.walking.push(far); bad ||= far > limit; const d = door(room, u); if (d) (out.doors[`${room} to ${d}`] ??= []).push(far); } }
      else if (to - from > 15) out.left['staff in a silence']++; /* over half a second: the page leaves them standing, on purpose */ else (out.cast[id] ??= []).push(to - from > 6 ? (far * 6) / (to - from) : far); } // (turning round between two frames costs half the way between them: as if those were 6 ticks apart)
    run = bad ? run + 1 : 0; if (run === 1) out.runs++; out.longest = Math.max(out.longest, run);
    if (seat !== undefined && !l.slice(Math.max(0, a - 2), b + 3).some((r) => (r[1].get('doris')?.home ?? false) === seat)) out.seat++;
    // The two frames it had, as the server made them, and what they make together at this tick.
    const [m, n] = [from, to].map((t) => l.find((r) => r[0] === t)?.[1]); if (coming || !m || !n) continue;
    const line = new net.Timeline(); line.frame(from, 0, sent(m)); line.frame(to, 0, sent(n)); Object.defineProperty(line, 'tick', { get: () => tick });
    const known = l.filter((r) => r[0] >= from && r[2] <= when + 100);
    for (const id of m.keys()) { if (id === self || !n.has(id) || !known.every((r) => r[1].has(id))) continue; const w = line.where(id), d = drawn[id]; if (!w || (id === 'doris' && w.home)) continue;
      if (!d) { if (bare.includes(id)) out.undressed[id] = (out.undressed[id] ?? 0) + 1; else out.missing.push([Math.round(tick), room, id]); continue; }
      const [kind, px, py, ...is] = d; out.place.push(Math.hypot(px - w.x, py - w.y)); const should = kind === 'staff' ? [w.facing, w.moving, !!w.busy] : kind === 'doris' ? [DIRS.indexOf(w.facing), w.moving] : kind === 'pet' ? [w.frame, !!w.left] : undefined; if (!should) continue;
      const shows = kind === 'doris' ? [Math.floor(is[0] / 25), is[0] % 25 > 0] : is; out.posed++; if (kind === 'pet') out.cats++; if (shows.some((z, i) => z !== should[i])) out.pose.push([Math.round(tick), room, id, shows, should]); }
  }
  return out;
}
const over = (l, n) => l.filter((d) => d > n).length;
export const summary = (r) => ({ pictures: r.compared, 'left out': r.left, walking: { n: r.walking.length, p50: pct(r.walking, 0.5), p95: pct(r.walking, 0.95), max: pct(r.walking, 1), 'spells too far': r.runs, 'longest, pictures': r.longest }, doorways: Object.fromEntries(Object.entries(r.doors).map(([k, l]) => [k, { n: l.length, p95: pct(l, 0.95), max: pct(l, 1) }])), settled: { n: r.settled.length, max: pct(r.settled, 1) }, 'on coming in': { n: r.coming.length, max: pct(r.coming, 1) }, cast: Object.fromEntries(Object.entries(r.cast).map(([k, l]) => [k, { max: pct(l, 1), 'over 0.2': over(l, 0.2) }])), 'at her desk on one side only': r.seat, 'poses compared': r.posed, 'of them the cat': r.cats, 'furthest from where its own frames put anybody': pct(r.place, 1), 'in another pose': r.pose.length, 'should be there': r.missing.length, 'not dressed yet': r.undressed, 'never there': r.strangers, 'behind the server, ms, p95': Math.round(pct(r.late, 0.95)) });

const press = async (p, keys, ms) => { for (const k of keys) await p.keyboard.down(k); await sleep(ms); for (const k of keys) await p.keyboard.up(k); };
/** Straight runs, reversals, turns without stopping, diagonals and stops, in the open middle of the Lobby. */
export async function dance(p, rounds = 1) { for (let i = 0; i < rounds; i++) { await press(p, 'd', 700); await press(p, 'a', 700); await sleep(900); for (const k of 'wdsa') await press(p, k, 450); await sleep(900); await press(p, 'wd', 400); await press(p, 'sa', 400); await sleep(900); } }
