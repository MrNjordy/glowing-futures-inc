// Run from bunker. Compile only the server import graph, without DOM or Node types.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

function load() {
  const out = mkdtempSync(join(tmpdir(), 'bunker-sim-'));
  try {
    const require = createRequire(import.meta.url);
    execFileSync(process.execPath, [require.resolve('typescript/bin/tsc'),
      '--strict', '--target', 'ES2020', '--module', 'commonjs', '--lib', 'ES2020',
      '--typeRoots', join(out, 'empty'), '--outDir', out, 'src/simulation.ts'], { stdio: 'inherit' });
    return require(join(out, 'simulation.js'));
  } finally { rmSync(out, { recursive: true, force: true }); }
}
const { Simulation, TICKS_PER_SECOND } = load();
const a = { key: 'A', room: 'lobby', x: 9, y: 6 };
const b = { key: 'B', room: 'west', x: 2, y: 2 };
const desk = key => ({ key, room: 'lobby', x: 3.4, y: 8 });
function listen(s, listener) { s.step({ visitors: [desk('A'), desk('B')], listener }); }
function ask(s, key, question) {
  const turn = s.prepare(key, question);
  assert.ok(turn);
  assert.ok(s.complete(key, turn));
  return turn.line;
}

test('same-room approaches are independent, duplicate presence is rejected before stepping', () => {
  const s = new Simulation();
  const [bea, len] = s.community.residents;
  assert.throws(() => s.step({ visitors: [a, a] }), /Duplicate/);
  assert.equal(s.tick, 0);
  const one = { ...a, ...bea.route.position, approaching: 'bea' };
  const two = { ...a, key: 'B', ...len.route.position, approaching: 'len' };
  s.step({ visitors: [one, two] });
  assert.ok(bea.approached && len.approached);
  s.step({ visitors: [{ ...one, room: 'west' }, two] });
  assert.ok(!bea.approached && len.approached);
  s.step({ visitors: [] });
  assert.ok(!len.approached);
});

test('recognition stays with a staff member and employee across rooms and expires independently', () => {
  const s = new Simulation(), [bea] = s.community.residents;
  assert.equal(bea.talk('A'), bea.route.station.line);
  for (let i = 0; i < 6000 && bea.route.room === 'lobby'; i++) s.step({ visitors: [] });
  assert.notEqual(bea.route.room, 'lobby');
  assert.match(bea.talk('A'), /You’re back/);
  for (let i = 0; i < 160; i++) s.step({ visitors: [] });
  assert.equal(bea.talk('B'), bea.route.station.line);
  assert.deepEqual(s.recall('A').visits, { bea: 2, len: 0, kit: 0 });
  s.forget('A');
  assert.equal(s.recall('A').visits.bea, 0);
  assert.equal(s.recall('B').visits.bea, 1);
});

test('one listener, isolated bonds, no abandoned, stale, duplicate or forged writes', () => {
  const s = new Simulation();
  listen(s, 'A');
  const stale = s.prepare('A', 'thanks');
  assert.ok(stale);
  assert.equal(s.prepare('B', 'hello'), undefined);
  assert.equal(s.prepare('A', 'hello'), undefined);
  assert.equal(s.complete('B', stale), false);
  assert.equal(s.complete('A', { ...stale }), false);
  listen(s, 'B');
  listen(s, 'A');
  assert.equal(s.complete('A', stale), false);
  const rude = s.prepare('A', 'idiot');
  assert.ok(s.complete('A', rude));
  assert.equal(s.complete('A', rude), false);
  ask(s, 'A', 'thanks');
  assert.equal(s.recall('A').bond.resentment, 1);
  assert.equal(s.recall('A').bond.affection, 1);
  assert.equal(s.recall('A').bond.familiarity, 2);
  assert.match(ask(s, 'A', 'remember'), /apology/);
  listen(s, 'B');
  assert.match(ask(s, 'B', 'remember'), /only just met/);
  const turn = s.prepare('B', 'thanks');
  s.step({ visitors: [b], listener: 'B' });
  assert.equal(s.complete('B', turn), false);
  assert.equal(s.recall('B').bond.affection, 0);
  listen(s, 'A');
  const expired = s.prepare('A', 'sorry');
  s.forget('A');
  assert.equal(s.complete('A', expired), false);
  assert.deepEqual(s.recall('A'), new Simulation().recall('A'));
  assert.equal(s.recall('B').bond.familiarity, 1);
});

test('trusted changes are independent, applied once and only after delivery', () => {
  const s = new Simulation();
  listen(s, 'A');
  const change = { trust: 2, discretion: -3, respect: 1, attraction: 1, curiosity: 2, gratitude: 3 };
  const turn = s.prepare('A', 'hello', change);
  assert.equal(s.recall('A').bond.discretion, 0);
  assert.ok(s.complete('A', turn));
  assert.equal(s.complete('A', turn), false);
  ask(s, 'A', 'thanks');
  ask(s, 'A', 'sorry');
  assert.deepEqual(s.recall('A').bond, { ...change, familiarity: 3, affection: 1, resentment: 0 });
  assert.equal(s.recall('B').bond.trust, 0);
  assert.throws(() => s.prepare('A', 'hello', { respect: NaN }), RangeError);
});

test('one fixed visitor matches the existing 30 Hz social history', () => {
  const s = new Simulation(), events = [];
  for (let i = 0; i < 54000; i++) {
    const result = s.step({ visitors: [a] });
    if (result) events.push([i / 30, result.event]);
  }
  assert.equal(events.length, 11);
  assert.equal(createHash('sha256').update(JSON.stringify(events)).digest('hex').slice(0, 16),
    '995f542cd3beb192');
});

test('whole exchanges only, shared reports with private follow-ups, no transcripts', () => {
  const s = new Simulation();
  let result;
  for (let i = 0; !result && i < 900; i++) {
    const late = s.community.exchanging ? desk('B') : b;
    result = s.step({ visitors: [a, late] });
  }
  assert.deepEqual(result.observers, ['A']);
  assert.equal(result.dorisHeard, true);
  assert.equal(s.step({ visitors: [] }), undefined);
  listen(s, 'A');
  const cancelled = s.prepare('A', 'news');
  s.cancel('A');
  assert.equal(s.complete('A', cancelled), false);
  const line = ask(s, 'A', 'news');
  assert.match(line, /draught/);
  assert.match(ask(s, 'A', 'news'), /same story/);
  listen(s, 'B');
  assert.equal(ask(s, 'B', 'news'), line);
  ask(s, 'B', 'private-test-string');
  assert.doesNotMatch(JSON.stringify(s.recall('B')), /private-test-string|draught/);
});

test('interrupted meetings leave no record and a busy Doris does not overhear', () => {
  const s = new Simulation();
  for (let i = 0; i < 900 && !s.community.exchanging; i++) s.step({ visitors: [a] });
  assert.ok(s.community.exchanging);
  s.step({ visitors: [{ ...a, approaching: 'len' }] });
  assert.ok(!s.community.exchanging);
  assert.equal(s.community.social.journals.len.recent.length, 0);
  const busy = new Simulation();
  let result;
  for (let i = 0; !result && i < 900; i++)
    result = busy.step({ visitors: [a, desk('B')], listener: 'B' });
  assert.equal(result.dorisHeard, false);
  assert.match(ask(busy, 'B', 'news'), /Nothing for the bulletin/);
});

// Replay an integer clock in sixtieths of a second.
function replay(intervals, reverse) {
  const s = new Simulation(), events = [], hash = createHash('sha256');
  let now = 0, frame = 0;
  while (now < 1800 * 60) {
    now = Math.min(1800 * 60, now + intervals[frame++ % intervals.length]);
    while (s.tick < Math.floor(now * TICKS_PER_SECOND / 60)) {
      const other = s.tick % 1800 < 900 ? b : { ...a, key: 'B', x: 9.3 };
      const result = s.step({ visitors: reverse ? [other, a] : [a, other] });
      if (result) events.push(result);
      const staff = s.community.residents.map(p => [p.route.position, p.route.room, p.activity, p.needs]);
      hash.update(JSON.stringify([staff, s.doris.position, s.cat.x, s.cat.y, s.cat.frame, s.cat.left]));
    }
  }
  assert.equal(s.tick, 54000);
  assert.ok(events.length > 2);
  assert.deepEqual(events.map(e => e.event.id), events.map((_, i) => i + 1));
  return { hash: hash.digest('hex'), events, journals: s.community.social.journals };
}

test('30 minutes at 10/30/60 Hz and irregular delivery, reversed visitor order', () => {
  const baseline = replay([2], false);
  for (const intervals of [[6], [1], [7, 1, 3, 12, 2]])
    assert.deepEqual(replay(intervals, true), baseline);
});
