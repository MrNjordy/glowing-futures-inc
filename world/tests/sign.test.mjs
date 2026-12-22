// "Connection restored. Please report to the Lobby.": seen by whoever it is for, once, for its six
// seconds, whatever the line and the page do meanwhile; and by nobody else.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { store } from './harness-more.mjs';
import { Page, Street } from './page.mjs';
import { Sign } from './sign.mjs';

const breathe = () => new Promise((ok) => setImmediate(ok));
const go = async (s, ms) => { for (let left = ms; left > 0; left -= 50) { await breathe(); s.go(Math.min(50, left)); } await breathe(); };
const last = (p) => p.phases.at(-1)?.[0], NEWS = /^Connection restored\. Please report to the Lobby\.$/, stay = (s) => s.world.occupation('mock-alice', true);
/** Alice in West, with a sign. */
const west = async () => { const s = new Street(new store.MemoryStore()), a = new Page(s, 'alice'), sign = new Sign(a); await go(s, 1000); await Promise.all([a.travel('west'), go(s, 3000)]); assert.equal(a.session.room, 'west'); assert.equal(sign.says, ''); return { s, a, sign }; };
const cut = async (s, a, off = 0) => { a.down = off > 0; a.wire.cut(); await go(s, off); a.down = false; };
const back = async (s, a, ms = 9000) => { await go(s, ms); assert.equal(last(a), 'here'); };
/** Too late, with nobody looking: a new start, and the notice waits. */
const late = async (s, a, sign) => { sign.hidden = true; await cut(s, a, 22_000); await back(s, a); assert.equal(a.session.room, 'lobby'); assert.match(sign.says, NEWS); return stay(s); };
/** He looks: it is there, for six seconds, and never again. */
const reads = async (s, a, sign, what) => { sign.hidden = false; await go(s, 200); assert.match(sign.says, NEWS, what); await go(s, 5500); assert.match(sign.says, NEWS, what); await go(s, 600); assert.equal(sign.says, '', what); await cut(s, a); await back(s, a, 8000); sign.hidden = true; await go(s, 500); sign.hidden = false; await go(s, 500); assert.equal(sign.says, '', what + ': read'); assert.ok(sign.read > 5500 && sign.read < 6500, `${sign.read}`); };

describe('the notice of a new start', { concurrency: 4 }, () => {
  test('nobody was looking: it waits for him, is read once, and does not come back', async () => { const { s, a, sign } = await west(); await late(s, a, sign); await go(s, 60_000); await reads(s, a, sign, 'no second cut'); });

  test('cut again before he looks, once or more, for a moment or for seconds: it is still there', async () => {
    for (const offs of [[0], [4000], [0, 0, 3000]]) { const { s, a, sign } = await west(), at = await late(s, a, sign); for (const off of offs) { await go(s, 500); await cut(s, a, off); await go(s, 100); assert.doesNotMatch(sign.says, NEWS, 'down'); await back(s, a, 8000); } assert.equal(stay(s), at); assert.equal(a.told.length, 1); await reads(s, a, sign, `${offs}`); }
  });

  test('cut without a word instead, and a silence that ends by itself', async () => {
    for (const long of [2000, 8000]) { const { s, a, sign } = await west(); await late(s, a, sign); const { wire } = a; if (long === 2000) { s.asleep = true; await go(s, long); assert.match(sign.says, /The line to Management is down/); s.asleep = false; s.next = s.t; } else wire.quiet = true; await back(s, a, 9000); await reads(s, a, sign, `${long}`); }
  });

  test('he looks while the line is down: it is there once he is back', async () => { const { s, a, sign } = await west(); await late(s, a, sign); a.down = true; a.wire.cut(); await go(s, 1000); sign.hidden = false; await go(s, 2000); assert.match(sign.says, /The line to Management is down/); a.down = false; await until(s, () => last(a) === 'here'); await reads(s, a, sign, 'back'); });
  const until = async (s, what) => { for (let t = 0; !what(); t += 17) { assert.ok(t < 10_000); await breathe(); s.go(1000 / 60); } };

  test('cut while he is reading it: he gets to read it; read already: he does not see it again', async () => {
    for (const wait of [3000, 6500]) { const { s, a, sign } = await west(); await late(s, a, sign); sign.hidden = false; await go(s, wait); await cut(s, a); await back(s, a, 1500); if (wait === 3000) assert.match(sign.says, NEWS); else assert.equal(sign.says, ''); await go(s, 7000); assert.equal(sign.says, ''); await cut(s, a); await back(s, a, 4000); assert.equal(sign.says, ''); }
  });

  test('too late a second time before he looks: one notice, for the last', async () => { const { s, a, sign } = await west(), one = await late(s, a, sign); await cut(s, a, 22_000); await back(s, a); assert.notEqual(stay(s), one); await reads(s, a, sign, 'twice'); });

  test('another tab takes the place before he looks: it is over, also once he has it back', async () => {
    for (const away of [false, true]) { const { s, a, sign } = await west(); await late(s, a, sign); if (away) { a.down = true; a.wire.cut(); await go(s, 300); }
      const b = new Page(s, 'alice'); await go(s, 500); assert.equal(last(b), 'taken'); b.session.continueHere(); await go(s, 1000); await Promise.all([b.travel('west'), go(s, 3000)]); a.down = false; await go(s, 8000); sign.hidden = false; await go(s, 300); assert.match(sign.says, away ? /already on shift/ : /continues in another tab/);
      for (let i = 0; i < 2 && last(a) !== 'here'; i++) { a.session.continueHere(); await go(s, 3000); } assert.equal(last(a), 'here'); assert.equal(a.session.room, 'west'); assert.equal(sign.says, ''); await cut(s, a); await back(s, a, 4000); assert.equal(sign.says, ''); assert.equal(sign.read, 0); }
  });

  test('he has seen it and gone to another room: a cut there does not send him to the Lobby', async () => { const { s, a, sign } = await west(); await late(s, a, sign); sign.hidden = false; await go(s, 1000); await Promise.all([a.travel('mine'), go(s, 3000)]); assert.equal(a.session.room, 'mine'); await cut(s, a); await back(s, a, 1500); assert.equal(sign.says, ''); });

  test('back in time: never any notice, looked at or not', async () => { for (const hidden of [false, true]) { const { s, a, sign } = await west(); sign.hidden = hidden; for (const off of [0, 5000]) { await cut(s, a, off); await back(s, a, 9000); assert.equal(sign.says, ''); } assert.equal(a.session.room, 'west'); sign.hidden = false; await go(s, 300); assert.equal(sign.says, ''); } });

  // Gone to another room, the notice is over there and then: not left standing for whoever hid the page on the way.
  const gone = (a, sign, room, what) => { assert.equal(a.session.room, room, what); assert.equal(sign.says, '', what); };
  /** From here on he never sees it, and a cut doesn't bring it back. */
  const never = async (s, a, sign, what) => { const { read } = sign; sign.hidden = false; await go(s, 50); assert.equal(sign.says, '', what + ': he looks'); await go(s, 7000); assert.equal(sign.says, '', what + ': later'); await cut(s, a); await back(s, a, 4000); assert.equal(sign.says, '', what + ': cut'); assert.equal(sign.read, read, what); };
  const emitted = (a, room, from) => a.heard.slice(from).some((t) => { const m = JSON.parse(t); return m.type === 'placed' && m.room === room; });

  test('gone by map, lift or door, looked at or hidden on the way: it is over as he arrives, before any cut', async () => {
    for (const how of ['map', 'lift', 'door']) for (const wait of [undefined, 0, 125]) { const what = `${how}, hidden after ${wait}`, { s, a, sign } = await west(); await late(s, a, sign); sign.hidden = false; await go(s, 100); if (how === 'lift') a.walk({ x: 18, y: 1.15 }); await go(s, how === 'lift' ? 4000 : 900); a.delay = 150;
      const room = how === 'door' ? 'west' : 'mine'; if (how === 'door') { a.through(room); await until(s, () => a.session.between); } else a.travel(room, how === 'lift' ? 'lift' : undefined);
      assert.match(sign.says, NEWS, what); if (wait !== undefined) { await go(s, wait); assert.equal(a.session.room, 'lobby'); sign.hidden = true; } await until(s, () => a.session.room === room); gone(a, sign, room, what); await go(s, 1800); await never(s, a, sign, what); }
  });

  test('gone, and the answer lost with the line: he comes back there, and it is over; too late for that, one new notice', async () => {
    for (const hidden of [false, true]) for (const off of [0, 3000, 22_000]) { const what = `hidden ${hidden}, off ${off}`, { s, a, sign } = await west(); await late(s, a, sign); sign.hidden = false; await go(s, 1000); a.delay = 150; const from = a.heard.length; a.travel('mine').catch(() => {}); if (hidden) { await go(s, 100); sign.hidden = true; }
      await until(s, () => emitted(a, 'mine', from)); assert.equal(a.session.room, 'lobby'); a.wire.deaf = true; await cut(s, a, off); if (last(a) === 'here') await until(s, () => last(a) !== 'here'); await until(s, () => last(a) === 'here');
      if (off < 15_000) { gone(a, sign, 'mine', what); await go(s, 6000); await never(s, a, sign, what); } else { assert.equal(a.session.room, 'lobby'); assert.match(sign.says, NEWS, what); sign.read = 0; await reads(s, a, sign, what); } }
  });

  test('a journey refused, or never asked: he is still in the Lobby, and still told', async () => {
    for (const how of ['refused', 'lost']) { const { s, a, sign } = await west(); await late(s, a, sign); const from = a.heard.length; let why; a.delay = 150; a.travel(how === 'refused' ? 'nowhere' : 'mine').catch((e) => { why = e.message; }); if (how === 'lost') { await go(s, 50); a.wire.quiet = true; await go(s, 8000); } else await go(s, 1000); assert.ok(why, how); a.delay = 0; assert.ok(!emitted(a, 'mine', from)); await until(s, () => last(a) === 'here'); assert.equal(a.session.room, 'lobby'); assert.equal(a.told.length, 1); await reads(s, a, sign, how); }
  });

  test('what the sign says about the line itself stays up when he arrives', async () => { const { s, a, sign } = await west(); await late(s, a, sign); sign.hidden = false; sign.it.quiet(true); assert.match(sign.says, /The line to Management is down/); sign.it.placed({ back: false, fresh: false, room: 'mine' }); assert.match(sign.says, /The line to Management is down/); sign.it.quiet(false); assert.equal(sign.says, ''); });

  // The click never gets there, or the world does as he asks and its answer is lost. In time: his own place, and nothing to tell.
  test('the same after "Continue here" and a line that goes as it is asked, or once it is done and before he hears', async () => {
    for (const lost of ['question', 'answer']) for (const off of [4500, 45_000]) { const what = `${lost}, ${off}`, { s, a, sign } = await west(), at = stay(s), b = new Page(s, 'alice'); await go(s, 500); b.session.continueHere(); await go(s, 1000); assert.equal(last(a), 'replaced'); a.delay = 50; const from = a.heard.length, n = a.sent.length; a.session.continueHere();
      await until(s, () => a.sent.slice(n).some((m) => m.type === 'takeover')); const won = () => a.heard.slice(from).map((t) => JSON.parse(t)).find((m) => m.type === 'session');
      if (lost === 'answer') { await until(s, () => won() && last(b) === 'replaced'); assert.notEqual(a.kept, won().resume, 'he has not heard'); assert.equal(last(a), 'joining'); a.wire.deaf = true; } else assert.equal(last(b), 'here');
      b.down = a.down = true; b.wire?.cut(); a.wire.cut(); a.delay = 0; sign.hidden = true; await go(s, off); assert.equal(!!won(), lost === 'answer', what); assert.notEqual(last(a), 'here'); a.down = false; await back(s, a);
      if (off < 15_000) { assert.equal(a.session.room, 'west', what); assert.equal(stay(s), at, what); assert.equal(a.told.length, 0); await never(s, a, sign, what); } else { assert.equal(a.session.room, 'lobby'); assert.notEqual(stay(s), at); await cut(s, a); await back(s, a); assert.equal(a.told.length, 1); await reads(s, a, sign, what); } }
  });
});
