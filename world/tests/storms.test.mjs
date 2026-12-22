// Everything that can go wrong with a line, at moments nobody chose: cuts, silences, bad delays,
// a page out of sight, the server stopped or killed, while two people walk, go through doors,
// travel, ask the staff things and ring for Doris. SEED=<n> plays one again.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { rooms, store } from './harness-more.mjs';
import { Page, reseed, Street } from './page.mjs';

const breathe = () => new Promise((ok) => setImmediate(ok));
const go = async (s, ms, each) => { for (let left = ms; left > 0; left -= 50) { await breathe(); s.go(Math.min(50, left), each); } await breathe(); };
const last = (p) => p.phases.at(-1)?.[0], humans = (p) => [...p.session.actors.values()].filter((a) => a.kind === 'human');

async function storm(seed, tabs, late) {
  reseed(seed);
  let n = seed * 7919 + 1; const rnd = () => (n = (n * 48271) % 2147483647) / 2147483647, pick = (l) => l[Math.floor(rnd() * l.length)], told = [];
  const kept = new store.MemoryStore(), s = new Street(kept), a = new Page(s, 'alice'), b = new Page(s, 'bob'), pages = [a, b], note = (p, what) => told.push(`${Math.round(s.t)} ${p?.as ?? 'server'} ${what}`), answers = [];
  for (const p of pages) p.delay = pick([0, 0, 60, 120]);
  let extra;
  // Every tab of Alice's: it only ever asks for the place of the one its last click was about, within 20 s of it, and once let in by a click is not put out by an older one.
  const chose = new Map(), wrong = [], follow = (p) => { const { session: n } = p, real = n.continueHere.bind(n); let told, at; n.continueHere = () => { if (['taken', 'replaced'].includes(last(p))) { chose.set(p, told); at = s.t; } real(); };
    let got; Object.defineProperty(p, 'got', { get: () => got, set: (m) => { got = m; if (m.type === 'taken' || m.type === 'replaced') told = m.holder; if (m.type === 'placed') told = undefined; } });
    const { push } = p.sent; p.sent.push = (m) => { if (m.type === 'takeover' && (!told || told !== chose.get(p) || s.t - at >= 20_000)) wrong.push(`${Math.round(s.t)}: for ${told}, clicked about ${chose.get(p)} ${Math.round(s.t - at)} ms ago`); return push.call(p.sent, m); }; 
    // As in a page nobody looks at: its timers run only now and then, all those due at once, in turn.
    if (late && p !== a) { const every = pick([1000, 7000, 25_000]); p.timer = (f, ms) => { const due = s.t + ms; s.later(f, Math.ceil(due / every) * every + due * 1e-6 - s.t); }; }
    return p; };
  // Told of a new start exactly when it is one: another stay than the one he was last in, and not one he clicked for. (`stays`: which stay each secret is for; the numbers begin again with every start of the server.)
  const stays = new Map(), worlds = [], listen = (p) => { const { push } = p.heard; p.heard.push = (t) => { if (t.startsWith('{"type":"session"')) { if (worlds.at(-1) !== s.world) worlds.push(s.world); stays.set(JSON.parse(t).resume, `${worlds.length}.${s.world.occupation('mock-' + p.as, true)}`); } return push.call(p.heard, t); };
    const { o } = p.session, { phase } = o; let was, sent = 0, told = 0; o.phase = (x) => { phase(x); if (x !== 'here') return; const stay = stays.get(p.kept), news = p.told.length > told, clicked = p.sent.slice(sent).some((m) => m.type === 'takeover'); told = p.told.length; sent = p.sent.length;
      if (news ? !was || stay === was : was && stay !== was && !clicked) wrong.push(`${Math.round(s.t)}: ${p.as} ${news ? 'told' : 'not told'} of a new start, in ${stay} after ${was}`); was = stay; }; return p; };
  follow(a); pages.forEach(listen);
  await go(s, 2000);
  // Nobody is ever in two places, and nobody is shown to himself.
  const check = () => { for (const id of rooms.PLACES.filter((q) => q.room).map((q) => q.id)) { const f = s.world?.frame?.(id); if (f) assert.ok(f.actors.filter((x) => x.kind === 'human').length <= 2); } };
  const act = {
    walk: (p) => { if (p.at && !p.link) { p.walk({ x: Math.max(1, p.at.x + rnd() * 3 - 1.5), y: Math.max(4, Math.min(9.1, p.at.y + rnd() * 2 - 1)) }); } },
    door: (p) => { if (p.at && !p.session.between && !p.session.frozen) { const l = pick(rooms.linksOf(p.room)); if (l) p.through(l.to); } },
    trip: (p) => { if (p.at && !p.busy) { p.link = undefined; p.travel(pick(['lobby', 'west', 'pension', 'mine'])).catch(() => {}); } },
    talk: (p) => { const c = [...p.session.actors.values()].find((x) => x.kind === 'staff'); if (c && p.at) p.session.talk(c.id).then((l) => answers.push([p.as, l]), () => {}); },
    ring: (p) => { p.session.ring().catch(() => {}); },
    cut: (p) => { p.wire?.cut(); }, silence: (p) => { if (p.wire) p.wire.quiet = true; },
    off: async (p) => { p.down = true; p.wire?.cut(); await go(s, pick([800, 4000, 17_000]), check); p.down = false; },
    hide: async (p) => { p.hidden = true; p.session.still(); await go(s, pick([200, 2500, 8000]), check); p.hidden = false; p.timeline.snap(); },
    // A second tab, or the older one again, clicked in at any moment. The one that has the place by a click keeps it.
    tab: async (p) => { if (!tabs) return; const other = extra ??= (() => { const q = new Page(s, 'alice'); q.delay = a.delay; return listen(follow(q)); })();
      // Asked, and the one that has the place is cut and back before he clicks: that click has to be tried twice.
      if (late && last(extra) !== 'here' && rnd() < 0.6) { await go(s, pick([400, 900]), check); a.wire?.cut(); await go(s, pick([600, 1200]), check); extra.session.continueHere(); return; }
      await go(s, pick([200, 1500, 6000]), check); if (rnd() < 0.7) pick([a, other]).session.continueHere(); },
    server: async () => { const how = pick(['stop', 'kill']); note(undefined, how); if (how === 'stop') s.gate.stop(); s.asleep = true; for (const p of s.pages) { p.down = true; p.wire?.cut(); } await go(s, pick([300, 3000])); s.start(); s.next = s.t + 100; s.asleep = false; for (const p of s.pages) p.down = false; },
  }, usual = ['walk', 'walk', 'walk', 'door', 'door', 'trip', 'talk', 'ring'], trouble = ['cut', 'silence', 'off', 'hide', 'server', ...(tabs ? ['tab', 'tab'] : [])];
  try {
    for (let i = 0; i < 24; i++) { const p = pick(pages), what = rnd() < 0.35 ? pick(trouble) : pick(usual); note(p, what); await act[what](p); await go(s, pick([30, 150, 400, 1500]), check); }
    // Then a good line, and time enough for the longest wait and grace.
    for (const p of s.pages) { p.delay = 0; p.walking = p.link = undefined; p.timer = Page.prototype.timer; } await go(s, late ? 60_000 : 26_000, check);
    // Two tabs: one has the place, or both are asking; the other waits for a click and tries nothing.
    if (extra) { const two = [a, extra], n = two.map((p) => p.opened); await go(s, 20_000); const had = two.filter((p) => last(p) === 'here'); assert.ok(had.length <= 1); for (const p of two) if (!had.includes(p)) assert.ok(['taken', 'replaced'].includes(last(p)), `${last(p)}`); assert.deepEqual(two.map((p) => p.opened), n, 'quiet');
      const w = pick(two), about = w.got?.holder; if (last(w) !== 'here') { w.session.continueHere(); await go(s, 3000); } if (last(w) === 'taken' && w.got.holder !== about) { w.session.continueHere(); await go(s, 3000); } // (twice only if the place has changed hands since he was asked)
      assert.equal(last(w), 'here', 'a click gets in'); assert.notEqual(last(two.find((p) => p !== w)), 'here'); pages[0] = w; await go(s, 500); }
    for (const p of pages) {
      const { session: n } = p; assert.equal(last(p), 'here'); assert.equal(n.frozen, false, 'frozen'); assert.equal(n.between, false); assert.equal(p.room, n.room, 'the room on screen'); assert.ok(Math.hypot(p.at.x - n.pose.x, p.at.y - n.pose.y) < 0.05, `on screen ${JSON.stringify(p.at)}, in the world ${JSON.stringify(n.pose)}`);
      const f = s.world.frame(p.room).actors.filter((x) => x.kind === 'human'); assert.deepEqual(humans(p).map((x) => x.id).sort(), f.map((x) => x.id).sort()); assert.ok(f.every((x) => !x.moving), 'somebody walks on the spot');
      if (p.room !== 'lobby') { p.travel('lobby').catch(() => {}); await go(s, 5000); assert.equal(p.room, 'lobby', 'the map works'); } // (nothing here stops him at a wall, so from a room with none in the way)
      const l = rooms.linksOf(p.room)[0]; p.through(l.to); await go(s, 9000); assert.equal(p.room, l.to, 'he can go through a door'); assert.equal(n.room, l.to);
    }
    assert.deepEqual(wrong, [], 'a click used for another tab, or wrong news');
    // Every question the world took was taken once: as many visits remembered as receipts kept.
    const events = kept.events?.() ?? []; assert.deepEqual(events.map((e) => e.sequence), events.map((_, i) => i + 1));
    for (const p of pages) { const known = s.world.recall('mock-' + p.as, true), visits = Object.values(known?.visits ?? {}).reduce((x, y) => x + y, 0), heard = answers.filter(([who]) => who === p.as).length; assert.ok(heard <= visits, `${heard} answers, ${visits} visits`); }
    assert.equal(s.log.filter((e) => /failed|error/i.test(e.type)).length, 0);
  } catch (e) { e.message = `SEED=${seed}: ${e.message}\n${told.join('\n')}`; throw e; }
  return answers.length;
}

for (const [name, tabs, late] of [['one tab each'], ['two tabs for one of them', true], ['two tabs, their timers late', true, true]]) describe(`storms, ${name}`, () => {
const seeds = process.env.SEED ? [+process.env.SEED] : Array.from({ length: +(process.env.STORMS ?? 60) }, (_, i) => i + 1);
  test(`${seeds.length} of them: afterwards both are in, once, where the world has them, and can go on`, async () => { let n = 0; const bad = []; for (const seed of seeds) try { n += await storm(seed, tabs, late); } catch (e) { bad.push(e); } console.log(`  ${n} answers from the staff`); assert.equal(bad.length, 0, `${bad.length} of ${seeds.length}\n${bad.map((e) => e.message.split('\n').slice(0, 5).join(' ')).join('\n').slice(0, 3000)}\n${bad[0]?.message}`); });
});
