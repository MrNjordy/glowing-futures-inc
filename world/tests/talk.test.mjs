// The page's side of a conversation with Doris (bunker/src/net/talk.ts), against the real gateway:
// no browser, a clock the test moves, and lines that are slow, cut, or lose one message.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { store } from './harness-more.mjs';
import { Page, Street } from './page.mjs';

const breathe = () => new Promise((ok) => setImmediate(ok));
const go = async (s, ms) => { for (let left = ms; left > 0; left -= 50) { await breathe(); s.go(Math.min(50, left)); } await breathe(); };
const until = async (s, what, ms = 20_000) => { for (let t = 0; !what(); t += 17) { assert.ok(t < ms, 'never: ' + what); await breathe(); s.go(1000 / 60); } };
/** Pages at the desk, with Doris free. `world`: for the world itself. */
const desk = async (names, { line = {}, world } = {}) => {
  const s = new Street(new store.MemoryStore(), world && { world }), pages = names.map((n) => Object.assign(new Page(s, n), line)); await until(s, () => pages.every((p) => p.at));
  for (const [i, p] of pages.entries()) p.walk({ x: 5 + i * 0.4, y: 9.1 }); await until(s, () => pages.every((p) => !p.walking?.length)); const d = () => s.world.view('lobby').actors.find((x) => x.id === 'doris');
  await until(s, () => { const x = d(); return x && !x.busy && !x.moving && Math.hypot(x.x - 5, x.y - 9) < 2.4; }, 400_000); await go(s, 600);
  for (const p of pages) { p.nows.length = 0; Object.defineProperty(p, 'now', { get: () => p.session.doris.now }); Object.defineProperty(p, 'doris', { get: () => p.session.doris }); } return [s, ...pages, d];
};
const at = (p) => p.now.at, out = (p, type) => p.sent.filter((m) => m.type === type), slow = { delay: 100, jitter: 60 };
const familiar = (s, who) => s.world.recall(`mock-${who}`, true).bond.familiarity;

describe('talking to Doris, from the page', { concurrency: 4 }, () => {
  for (const [name, line] of [['a good line', {}], ['100 ms each way and up to 60 more', slow]]) test(`asked, waiting, offered, answered, done: ${name}`, async () => {
    const [s, a, b] = await desk(['alice', 'bob'], { line }); a.doris.request(); assert.equal(at(a), 'asking'); a.doris.request(); await until(s, () => at(a) === 'talking'); assert.equal(out(a, 'talk.request').length, 1); assert.equal(typeof a.now.greeting, 'string');
    b.doris.request(); await until(s, () => at(b) === 'waiting'); assert.equal(b.now.place, 1);
    assert.equal(a.doris.say('   '), false); assert.ok(a.doris.say(' news ')); assert.equal(a.now.question, 'news'); assert.equal(a.doris.say('again'), false, 'one at a time'); await until(s, () => a.hers.length); assert.equal(a.now.question, undefined); await go(s, 1500); assert.equal(a.hers.length, 1); assert.deepEqual(out(a, 'talk.heard').map((m) => m.turn), [1]); assert.deepEqual(b.hers, []);
    a.doris.end(); assert.deepEqual([at(a), a.now.why], ['none', 'done']); await until(s, () => at(b) === 'offered'); assert.equal(b.now.kind, 'turn'); assert.ok(b.now.until - s.t > 9000); b.doris.accept(); b.doris.accept(); assert.ok(b.now.answered); await until(s, () => at(b) === 'talking'); assert.equal(out(b, 'talk.accept').length, 1);
    b.doris.end(); await go(s, 1000); a.doris.request(); await until(s, () => at(a) === 'talking'); a.doris.end(); await go(s, 500); for (const p of [a, b]) assert.deepEqual(p.refusals, []);
  });

  test('out of the line, an offer passed, one let run out', async () => {
    const [s, a, b] = await desk(['alice', 'bob']); a.doris.request(); await until(s, () => at(a) === 'talking'); b.doris.request(); await until(s, () => at(b) === 'waiting'); b.doris.leave(); await until(s, () => at(b) === 'none'); assert.equal(b.now.why, 'done');
    b.doris.request(); await until(s, () => at(b) === 'waiting'); a.doris.end(); await until(s, () => at(b) === 'offered'); b.doris.pass(); await until(s, () => at(b) === 'none'); assert.equal(b.now.why, 'done');
    a.doris.request(); await until(s, () => at(a) === 'talking'); b.doris.request(); await until(s, () => at(b) === 'waiting'); a.doris.end(); await until(s, () => at(b) === 'offered'); await go(s, 10_500); assert.deepEqual([at(b), b.now.why], ['none', 'expired']); b.doris.accept(); assert.equal(out(b, 'talk.accept').length, 0);
  });

  test('too far, or never answered: said so, and he can ask again', async () => {
    const [s, a] = await desk(['alice']); a.walk({ x: 11, y: 9.1 }); await go(s, 3000); a.doris.request(); await until(s, () => at(a) === 'none'); assert.equal(a.now.why, 'too-far'); a.walk({ x: 5, y: 9.1 }); await go(s, 3000); a.doris.request(); await until(s, () => at(a) === 'talking');
  });

  test('cut off in the middle: he holds, says nothing meanwhile, and goes on; an answer he had isn\'t given twice, one he missed is', async () => {
    const [s, a] = await desk(['alice'], { line: slow, world: { replyTicks: 30 } }); a.doris.request(); await until(s, () => at(a) === 'talking'); const { conv } = a.now;
    const cut = async () => { a.wire.cut(); await until(s, () => a.doris.held); assert.equal(at(a), 'talking'); assert.equal(a.doris.say('meanwhile'), false); await until(s, () => !a.doris.held && a.session.phase === 'here'); await go(s, 500); assert.deepEqual([at(a), a.now.conv], ['talking', conv]); };
    a.doris.say('news'); await until(s, () => a.hers.length === 1); await go(s, 400); await cut(); assert.equal(a.hers.length, 1);
    // The answer is on its way when the line goes: it comes again, and counts once.
    a.doris.say('thanks'); await until(s, () => a.heard.filter((t) => t.includes('"talk.reply"')).length === 2); assert.equal(a.hers.length, 1); await cut(); assert.equal(a.hers.length, 2); assert.equal(a.now.question, undefined); assert.equal(familiar(s, 'alice'), 2);
    // The question never got an answer: his to send again, not by itself.
    a.doris.say('bea'); await go(s, 300); await cut(); assert.equal(a.now.quiet, 'bea'); await go(s, 3000); assert.equal(a.hers.length, 2); assert.ok(a.doris.retry()); assert.equal(a.doris.retry(), false); await until(s, () => a.hers.length === 3); assert.equal(familiar(s, 'alice'), 3);
    // It never even left: the same, and it isn't instead of anything.
    a.wire.quiet = true; a.doris.say('len'); await until(s, () => a.doris.held); await until(s, () => !a.doris.held && a.session.phase === 'here'); await go(s, 500); assert.equal(a.now.quiet, 'len'); assert.ok(a.doris.retry()); await until(s, () => a.hers.length === 4); assert.equal(familiar(s, 'alice'), 4); assert.deepEqual(a.refusals.filter((m) => m.why !== 'elsewhere'), []);
  });

  test('gone longer than she waits: over, and he is told, never left talking to nobody', async () => {
    const [s, a, b] = await desk(['alice', 'bob']); a.doris.request(); await until(s, () => at(a) === 'talking'); b.doris.request(); await until(s, () => at(b) === 'waiting'); a.down = true; a.wire.cut(); await go(s, 17_000); a.down = false; assert.equal(at(b), 'offered'); await until(s, () => a.session.phase === 'here'); await go(s, 400); assert.deepEqual([at(a), a.doris.held], ['none', false]); assert.equal(a.now.why, 'lost');
  });

  test('ended while the line was down: ended for her too, once it is back', async () => {
    const [s, a] = await desk(['alice']); a.doris.request(); await until(s, () => at(a) === 'talking'); a.wire.cut(); await until(s, () => a.doris.held); a.doris.end(); assert.equal(at(a), 'none'); await until(s, () => a.session.phase === 'here'); await go(s, 600); assert.equal(at(a), 'none'); assert.ok(!s.world.view('lobby').actors.find((x) => x.id === 'doris').busy);
  });

  test('a reload, or another tab: the conversation is there, with the answer he hadn\'t seen; the old tab has none', async () => {
    const [s, a] = await desk(['alice'], { world: { replyTicks: 20 } }); a.doris.request(); await until(s, () => at(a) === 'talking'); a.doris.say('news'); await until(s, () => a.hers.length === 1); await go(s, 300);
    a.doris.say('thanks'); await go(s, 100); a.wire.onclose = null; a.wire.close(); a.hers.length = 0; a.at = undefined; a.load(); await until(s, () => a.session.phase === 'here'); await go(s, 600); assert.equal(at(a), 'talking'); assert.ok(a.doris.bare); assert.deepEqual([a.hers, a.doris.first], [[], '']); assert.ok(a.doris.say('bea')); await until(s, () => a.hers.length === 1); await go(s, 200);
    // The answer was on its way when he reloaded: what the panel opens on.
    a.wire.deaf = true; a.doris.say('thanks'); await go(s, 1500); a.wire.onclose = null; a.wire.close(); a.hers.length = 0; a.at = undefined; a.load(); await until(s, () => a.session.phase === 'here'); await go(s, 600); assert.equal(a.hers.length, 1); assert.equal(a.doris.first, a.hers[0]); a.doris.chat(() => {}); assert.equal(a.doris.first, '');
    const t = new Page(s, 'alice'); await until(s, () => t.session.phase === 'taken'); t.session.continueHere(); await until(s, () => t.session.phase === 'here'); await go(s, 500); assert.equal(t.session.doris.now.at, 'talking'); assert.deepEqual([at(a), a.now.why], ['none', 'lost']); assert.equal(a.doris.say('still me'), false); assert.ok(t.session.doris.say('news')); await until(s, () => t.hers.length === 1); assert.equal(a.hers.length, 1);
  });

  test('no answer for 5 s: told, and one more try; pressed twice is once', async () => {
    const asked = [], [s, a] = await desk(['alice'], { world: { ask: (q) => asked.push(q) } }); a.doris.request(); await until(s, () => at(a) === 'talking'); a.doris.say('news'); await until(s, () => a.now.quiet === 'news'); const was = asked.length; await go(s, 8000); assert.equal(asked.length, was, 'not by itself'); assert.ok(a.doris.retry()); assert.equal(a.doris.retry(), false); await until(s, () => asked.length === 2);
    s.world.send({ type: 'written', conv: asked[0].conv, turn: asked[0].turn, pick: 0 }); await go(s, 300); assert.deepEqual(a.hers, []); s.world.send({ type: 'written', conv: asked[1].conv, turn: asked[1].turn, pick: 0 }); await until(s, () => a.hers.length === 1); assert.equal(familiar(s, 'alice'), 1); assert.deepEqual(a.refusals, []);
  });

  test('through the panel: an answer each, undefined for none, over when it is over, and closing it is goodbye', async () => {
    const [s, a, b] = await desk(['alice', 'bob']); assert.equal(a.doris.chat(() => {}), undefined, 'no solo Doris instead'); a.doris.request(); await until(s, () => at(a) === 'talking'); let over = 0; const chat = a.doris.chat(() => over++); assert.ok(!a.doris.bare);
    let got; void chat.ask('news').then((l) => { got = [l]; }); await until(s, () => got); assert.equal(got[0], a.hers[0]); b.doris.request(); await until(s, () => at(b) === 'waiting'); assert.equal(over, 0); chat.cancel(); assert.equal(over, 0); await until(s, () => at(b) === 'offered'); assert.equal(await chat.ask('hello?'), undefined);
    b.doris.accept(); await until(s, () => at(b) === 'talking'); let left = 0, late; const other = b.doris.chat(() => left++); b.walk({ x: 11, y: 9.1 }); void other.ask('news').then(() => { late = true; }); await until(s, () => left === 1); await go(s, 100); assert.equal(b.now.why, 'elsewhere'); assert.ok(late); await go(s, 2000); assert.equal(left, 1);
  });
});
