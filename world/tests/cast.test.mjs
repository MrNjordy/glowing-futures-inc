// The staff, Doris and the cat as pages show them, and what is asked of them: the page's own
// code against the real gateway, no browser and no network.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { store } from './harness-more.mjs';
import { net, Page, Street } from './page.mjs';
import { storages } from './storages.mjs';

const breathe = () => new Promise((ok) => setImmediate(ok));
const go = async (s, ms, each) => { for (let left = ms; left > 0; left -= 50) { await breathe(); s.go(Math.min(50, left), each); } await breathe(); };
const until = async (s, what, ms = 10_000) => { for (let t = 0; !what(); t += 17) { assert.ok(t < ms, 'never: ' + what); await breathe(); s.go(1000 / 60); } };
const street = async (names, o = {}, kept = new store.MemoryStore()) => { const s = new Street(kept), pages = names.map((n) => Object.assign(new Page(s, n), o)); await until(s, () => pages.every((p) => p.at)); return [s, ...pages]; };
const CAST = ['bea', 'len', 'kit', 'doris', 'isotope'], STAFF = CAST.slice(0, 3);
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
/** What became of something asked: `got.line`, or `got.why`. */
const asked = (p) => { const got = {}; p.then((v) => { got.line = v; }, (e) => { got.why = e.message; }); return got; };
const talk = (p, id) => asked(p.session.talk(id)), ring = (p) => asked(p.session.ring());
/** Put a page beside one of the staff who will be there a while, or wait for one. */
async function beside(s, p, but = []) {
  for (let i = 0; i < 400; i++) {
    const a = STAFF.filter((id) => !but.includes(id)).map((id) => p.session.actors.get(id)).find((x) => x && !x.busy && !x.moving && x.x < 17);
    if (a) { p.walk({ x: a.x + 0.7, y: a.y + 0.7 }); for (let k = 0; k < 40 && p.walking?.length; k++) await go(s, 100); const b = p.session.actors.get(a.id); if (b && !b.busy && far(b, p.at) < 1.3) return a.id; }
    await go(s, 250);
  }
  assert.fail('nobody to talk to');
}
/** A storage that counts what is written for good: the acts done, by name. */
const counted = (kept = new store.MemoryStore()) => { const commit = kept.commit.bind(kept); kept.done = []; kept.commit = (w) => { commit(w); kept.done.push(...w.receipts); }; return kept; };
const requests = (p) => p.sent.filter((m) => m.type === 'talk.request'), answers = (p) => p.heard.filter((t) => t.includes('"type":"answer"')).length;
const words = (p, line) => p.heard.filter((t) => t.includes(JSON.stringify(line).slice(1, -1)));

describe('the staff, Doris and the cat on a page', { concurrency: 4, timeout: 60_000 }, () => {
  test('the cat\'s legs: every step in turn, and none while it stands', () => {
    const t = new net.Timeline(); let now = 0; const cat = (tick, x, pose) => t.frame(tick, now, [{ id: 'isotope', kind: 'pet', x, y: 0, left: false, frame: 32 + pose }]);
    const at = (tick) => { const d = 2.55 * tick / 30; return [d, 8 + Math.floor(12 * (d % 1.1) / 1.1)]; }, poses = []; let last;
    for (let i = 0; i <= 600; i++) { now = i * 1000 / 60; if (i % 12 === 0) cat(i / 2, ...at(i / 2)); t.advance(now); const w = t.where('isotope'); if (i > 60 && w) { const p = w.frame % 32; assert.ok(p >= 8 && p < 20); if (last !== undefined) poses.push((p - last + 12) % 12); last = p; } }
    assert.ok(poses.every((d) => d <= 1 || d === 11), [...new Set(poses)].join()); assert.ok(poses.filter((d) => d === 11).length < poses.length / 50); assert.ok(poses.filter(Boolean).length > 200);
  });

  for (const kind of storages) test(`a colleague's answer is for whoever asked; the other sees them busy, and nothing more (${kind.name})`, { skip: kind.skip }, async () => {
    const [s, a, b] = await street(['alice', 'bob'], {}, kind.make()); await go(s, 500); const id = await beside(s, a), got = talk(a, id); await until(s, () => got.line || got.why); assert.ok(got.line, got.why);
    await go(s, 400); assert.equal(b.session.actors.get(id).busy, true); assert.equal(words(a, got.line).length, 1); assert.equal(words(b, got.line).length, 0); assert.ok(!b.heard.some((t) => /"answer"|"act"|"seq":\d+,"visit"/.test(t)));
    const again = talk(a, id), too = talk(b, id); await until(s, () => again.why && too.why); assert.equal(again.why, 'busy'); assert.ok(['busy', 'too-far'].includes(too.why)); assert.deepEqual(Object.keys(b.session.actors.get(id)).sort(), ['busy', 'facing', 'id', 'kind', 'moving', 'x', 'y']);
    assert.ok(s.gate.stop()); s.store.drop?.();
  });

  test('both ask the same colleague at once: one is answered, the other told busy, and nothing is said to both', async () => {
    const [s, a, b] = await street(['alice', 'bob']); await go(s, 500); let id;
    // (They have errands of their own: if she walks off while Bob comes over, both go after her.)
    for (let i = 0; i < 20; i++) { id = await beside(s, a); const at = a.session.actors.get(id); b.walk({ x: at.x - 0.6, y: at.y + 0.8 }); for (let k = 0; k < 30 && b.walking?.length; k++) await go(s, 100); const now = b.session.actors.get(id); if (now && !now.busy && far(a.at, now) < 1.3 && far(b.at, now) < 1.3) break; }
    assert.ok([a, b].every((p) => far(p.at, p.session.actors.get(id)) < 1.3)); const x = talk(a, id), y = talk(b, id); await until(s, () => (x.line || x.why) && (y.line || y.why)); assert.equal([x, y].filter((g) => g.line).length, 1); assert.equal([x, y].find((g) => g.why).why, 'busy');
  });

  test('the line drops before the answer: asked again under the same name, answered once', async () => {
    let done = 0, twice = 0;
    for (const wait of [0, 40, 100, 160, 220, 280]) {
      const [s, a] = await street(['alice'], { delay: 80 }, counted()); await go(s, 500); const id = await beside(s, a), got = talk(a, id), act = a.sent.findLast((m) => m.type === 'talk.request').act;
      s.go(wait); a.wire.cut(); await until(s, () => a.session.phase === 'here' && a.session.whole && (got.line || got.why), 20_000);
      const all = a.sent.filter((m) => m.type === 'talk.request'); assert.ok(all.every((m) => m.act === act)); if (all.length === 2) twice++; assert.ok(all.length <= 2); if (got.line) done++; else assert.ok(['repeated', 'too-far', 'busy'].includes(got.why), got.why); 
      // Done at most once, and exactly once if it was answered or the world says it had been.
      await go(s, 2000); assert.equal(requests(a).length, all.length, 'and then left alone'); assert.deepEqual(s.store.done, got.line || got.why === 'repeated' ? [{ person: 'p:mock-alice', act, what: 'staff:' + id }] : []); assert.equal(answers(a), s.store.done.length, 'worked out once');
    } assert.ok(twice >= 2 && done >= 4, `${twice} ${done}`);
  });

  for (const kind of storages) test(`the answer is lost after it was stored: asked again, not done again, and he can ask afresh (${kind.name})`, { skip: kind.skip }, async () => {
    const [s, a, b] = await street(['alice', 'bob'], {}, counted(kind.make())); await go(s, 500); const id = await beside(s, a), wire = a.wire, hear = wire.onmessage; let lost = 0;
    wire.onmessage = (e) => { if (e.data.includes('"type":"answer"')) { lost++; wire.cut(); return; } hear(e); };
    const got = talk(a, id); await until(s, () => got.line || got.why); const [one, two, ...more] = requests(a); assert.equal(lost, 1); assert.deepEqual([got.why, more.length, one.act], ['repeated', 0, two.act]); assert.deepEqual(s.store.done, [{ person: 'p:mock-alice', act: one.act, what: 'staff:' + id }]); assert.deepEqual([answers(a), answers(b)], [1, 0]);
    await go(s, 7000); const next = await beside(s, a), again = talk(a, next); await until(s, () => again.line || again.why); assert.ok(again.line, again.why); assert.equal(requests(a).length, 3); assert.notEqual(requests(a)[2].act, one.act); assert.equal(s.store.done.length, 2); assert.equal(answers(b), 0); assert.ok(s.gate.stop()); s.store.drop?.();
  });

  test('two ring at almost the same moment: she is called once, one hears so, and both see her back', async () => {
    const [s, a, b] = await street(['alice', 'bob']); a.walk({ x: 6, y: 9.6 }, { x: 4.9, y: 9.15 }); b.walk({ x: 6, y: 9.8 }, { x: 5.2, y: 9.5 }); await go(s, 4000); const d = (p) => p.session.actors.get('doris');
    await until(s, () => d(a) && !d(a).home && !d(a).busy, 60_000); await go(s, 2500); const got = [ring(a)]; s.go(1000 / 60); got.push(ring(b)); await until(s, () => got.every((g) => g.line !== undefined || g.why)); assert.deepEqual(got.map((g) => g.line), [true, false]);
    assert.equal(a.heard.concat(b.heard).filter((t) => t.includes('"called":true')).length, 1); await until(s, () => [a, b].every((p) => p.timeline.where('doris')?.home), 40_000);
  });

  test('away 5 seconds, he carries on; away 20, he comes in afresh: Doris and the cat are there either way, and nobody waited', async () => {
    for (const [ms, fresh] of [[5000, false], [20_000, true]]) {
      const [s, a, b] = await street(['alice', 'bob']); await go(s, 1000); const tick = b.timeline.tick; a.down = true; a.wire.cut(); await go(s, ms); assert.ok(b.timeline.tick - tick > ms / 1000 * 30 - 10, 'the other goes on'); a.down = false; await until(s, () => a.session.phase === 'here' && a.session.whole);
      const p = a.placed.at(-1); assert.deepEqual([p.back, p.fresh], [true, fresh]); await until(s, () => b.timeline.where('doris'), 60_000); await go(s, 600); for (const id of ['doris', 'isotope']) { const [x, y] = [a, b].map((q) => q.timeline.where(id)); assert.ok(x && y, id); assert.ok(far(x, y) < 0.05, id); assert.equal(x.home, y.home); }
    }
  });

  test('lost for good, or gone through a door, before the answer: never asked again', async () => {
    const [s, a] = await street(['alice'], { delay: 80 }); await go(s, 500); let id = await beside(s, a), got = talk(a, id); a.down = true; a.wire.cut(); await go(s, 20_000); a.down = false; await until(s, () => a.session.phase === 'here' && a.session.whole); assert.ok(got.why, 'told so'); assert.equal(a.sent.filter((m) => m.type === 'talk.request').length, 1);
    await go(s, 1000); id = await beside(s, a); got = talk(a, id); await Promise.all([a.travel('west'), go(s, 3000)]); assert.ok(got.line || got.why); await go(s, 1000); assert.equal(a.sent.filter((m) => m.type === 'talk.request').length, 2);
  });

  test('the bell: only the ringer hears, once; not at her desk, not from afar, never rung twice by a lost line', async () => {
    const [s, a, b] = await street(['alice', 'bob'], { delay: 60 }); a.walk({ x: 6, y: 9.6 }, { x: 4.9, y: 9.15 }); await go(s, 4000); const d = () => a.session.actors.get('doris');
    let got = ring(a); await until(s, () => got.line !== undefined || got.why); assert.equal(got.line, false, 'she is there'); got = ring(b); await until(s, () => got.line !== undefined || got.why); assert.equal(got.why, 'too-far');
    await until(s, () => d() && !d().home && !d().busy, 60_000); await go(s, 2500); got = ring(a); assert.deepEqual(got, {}, 'nothing until the world says'); await until(s, () => got.line !== undefined || got.why); assert.equal(got.line, true);
    b.walk({ x: 6, y: 9.8 }, { x: 5.2, y: 9.5 }); await go(s, 3500); assert.ok(!b.heard.some((t) => t.includes('"called":true'))); const second = ring(b); await until(s, () => second.line !== undefined || second.why); assert.equal(second.line, false);
    await until(s, () => d()?.home, 40_000); await until(s, () => d() && !d().home && !d().busy, 90_000); got = ring(a); a.wire.cut(); await go(s, 4000); assert.equal(got.why, 'lost'); assert.equal(a.sent.filter((m) => m.type === 'bell').length, 3);
  });

  test('walking up to a colleague holds them; thinking better of it lets them go', async () => {
    const [s, a] = await street(['alice']); await go(s, 500); const near = () => STAFF.map((id) => a.session.actors.get(id)).find((x) => x?.moving && !x.busy && far(x, a.at) < 2.4); let held = 0;
    for (let i = 0; i < 6; i++) { a.walk({ x: 9, y: 8 }); await until(s, near, 120_000); const { id } = near(); a.session.approach(id); await go(s, 350); const p = { ...a.session.actors.get(id) }; await go(s, 300); if (far(p, a.session.actors.get(id)) < 0.01) held++; a.session.approach(null); await go(s, 7000); }
    assert.ok(held >= 5, `${held}`); assert.equal(a.refusals.length, 0);
  });

  test('aloud: both hear it once, whoever comes later never, and a missed frame repeats nothing', async () => {
    const [s, a, b] = await street(['alice', 'bob']); await until(s, () => a.said.length >= 2, 300_000); await go(s, 1000); assert.deepEqual(a.said, b.said); const n = a.said.length;
    const c = new Page(s, 'carol'); await until(s, () => c.at); a.session.actors.delete('bea'); const w = a.wire.onmessage; let skip = true; a.wire.onmessage = (e) => { if (skip && e.data.includes('"delta"')) { skip = false; return; } w(e); }; await go(s, 1500);
    assert.equal(a.sent.filter((m) => m.type === 'resync').length, 1); assert.equal(a.said.length, b.said.length); assert.ok(c.said.length <= a.said.length - n); assert.equal(new Set(a.said.map((x) => x.join())).size, a.said.length);
  });

  test('no news: everyone stands where they were, and is where they are now once it is back', async () => {
    const [s, a, b] = await street(['alice', 'bob']); await until(s, () => STAFF.some((id) => a.session.actors.get(id)?.moving), 60_000); a.wire.quiet = true; a.down = true; await go(s, 600); assert.ok(a.timeline.tick > a.timeline.newest, 'nothing left to show'); const held = JSON.stringify(CAST.map((id) => a.timeline.where(id))); await go(s, 800); assert.equal(JSON.stringify(CAST.map((id) => a.timeline.where(id))), held, 'nobody goes on by guesswork'); await go(s, 300); const where = () => JSON.stringify(CAST.map((id) => a.timeline.where(id))), was = where();
    await go(s, 5000); assert.equal(where(), was); a.down = false; await until(s, () => a.session.phase === 'here' && a.session.whole); await go(s, 900); for (const id of CAST) { const [x, y] = [a, b].map((p) => p.timeline.where(id)); assert.equal(!!x, !!y); if (x) assert.ok(far(x, y) < 0.05, id); }
  });
});
