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

test('solo Community with one visitor retains the original 30 Hz social history', () => {
  const s = new Simulation(), events = [];
  for (let i = 0; i < 54000; i++) {
    s.community.step(1 / 30, p => p.route.room === 'lobby' ? { visitor: a } : undefined);
    if (s.community.completed) events.push([i / 30, s.community.completed]);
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
  until(s, () => s.community.meeting?.guest && !s.community.exchanging, { visitors: [a] });
  const host = s.community.meeting.host;
  s.step({ visitors: [{ ...a, ...host.route.position, approaching: host.role.id }] });
  assert.equal(s.community.meeting, undefined);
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

const keepAll = () => true;
const json = value => JSON.parse(JSON.stringify(value));
const empty = { visitors: [] };
function advance(s, ticks, frame = empty) {
  for (let i = 0; i < ticks; i++) s.step(frame);
}
function until(s, condition, frame = empty, limit = 1800) {
  for (let i = 0; i < limit; i++) {
    const result = s.step(frame);
    if (condition(result)) return result;
  }
  assert.fail('Expected simulation state was never reached');
}

test('versioned JSON resumes pending meetings, exchanges, travel and errands at many ticks', () => {
  const original = new Simulation();
  const samples = [];
  let pending = 0, exchanging = 0;
  for (let i = 0; i < 30000; i++) {
    const m = original.community.meeting;
    if (i % 1501 === 0 || (m?.exchange && exchanging < 12 && i % 37 === 0) ||
        (m && !m.exchange && pending < 8 && i % 53 === 0)) {
      if (m?.exchange) exchanging++;
      else if (m) pending++;
      samples.push(i);
    }
    original.step(empty);
  }
  assert.ok(samples.length >= 35 && exchanging >= 12 && pending >= 8);
  const control = new Simulation();
  for (const tick of samples) {
    advance(control, tick - control.tick);
    const state = control.save(keepAll);
    const frozen = JSON.stringify(state);
    const resumed = Simulation.restore(JSON.parse(frozen));
    assert.deepEqual(resumed.save(keepAll), state);
    const m = resumed.community.meeting;
    if (m?.exchange) {
      assert.equal(m.host.facing, m.guest.route.position);
      assert.equal(m.guest.facing, m.host.route.position);
    }
    // Compare to an uninterrupted world, including future event IDs and favours.
    const reference = new Simulation();
    advance(reference, tick);
    for (let i = 0; i < 9000; i++) {
      const actual = resumed.step(empty), expected = reference.step(empty);
      if (actual || expected) assert.deepEqual(json(actual ?? null), json(expected ?? null));
      if (i % 300 === 0) assert.deepEqual(resumed.save(keepAll), reference.save(keepAll));
    }
    assert.deepEqual(resumed.save(keepAll), reference.save(keepAll));
    assert.equal(JSON.stringify(state), frozen);
  }
});

test('a restart during a staff exchange preserves Doris hearing it but resets human witnesses', () => {
  const s = new Simulation();
  until(s, () => s.community.exchanging, { visitors: [a] });
  const state = s.save(keepAll);
  const back = Simulation.restore(state);
  const result = until(back, Boolean, { visitors: [a, desk('LATE')] });
  assert.deepEqual(result.observers, []);
  assert.equal(result.dorisHeard, true);
  const busy = new Simulation();
  until(busy, () => busy.community.exchanging, { visitors: [a], listener: 'A' });
  const restarted = Simulation.restore(busy.save(keepAll));
  assert.equal(until(restarted, Boolean).dorisHeard, false);
  listen(back, 'A');
  assert.match(ask(back, 'A', 'news'), /draught/);
  const protectedPair = Simulation.restore(state);
  const frame = { visitors: [{ ...a, approaching: 'len' }] };
  assert.equal(protectedPair.talk('len', 'A'), undefined);
  assert.equal(protectedPair.recall('A').visits.len, 0);
  const finished = until(protectedPair, Boolean, frame, 190);
  assert.deepEqual(finished.event, result.event);
  assert.equal(protectedPair.community.social.journals.len.recent.length, 1);
  assert.ok(protectedPair.talk('len', 'A'));
  assert.equal(protectedPair.talk('len', 'B'), undefined);
  assert.equal(protectedPair.recall('B').visits.len, 0);
});

test('only approved people survive, detached from live state, without pending replies or leases', () => {
  const s = new Simulation(), guest = 'session-only-137';
  listen(s, 'A');
  ask(s, 'A', 'thanks');
  s.community.residents[0].talk('A');
  s.step({ visitors: [desk(guest)], listener: guest });
  ask(s, guest, 'idiot');
  s.community.residents[1].talk(guest);
  listen(s, 'A');
  const reply = s.prepare('A', 'idiot');
  assert.ok(reply);
  const state = s.save(key => key === 'A');
  const snapshot = JSON.stringify(state);
  assert.ok(!snapshot.includes(guest) && !snapshot.includes(reply.line));
  const restored = Simulation.restore(state);
  assert.equal(restored.prepare('A', 'hello'), undefined);
  assert.equal(restored.complete('A', reply), false);
  assert.deepEqual(restored.recall('A'), s.recall('A'));
  assert.deepEqual(restored.recall(guest), new Simulation().recall(guest));
  assert.ok(s.complete('A', reply));
  assert.equal(restored.recall('A').bond.resentment, 0);
  listen(restored, 'A');
  assert.equal(restored.complete('A', reply), false);
  ask(restored, 'A', 'thanks');
  advance(restored, 900);
  assert.equal(JSON.stringify(state), snapshot);
  assert.equal(state.version, 2);
  for (const version of [1, 3]) assert.throws(() => Simulation.restore({ ...state, version }), /version/);
  assert.throws(() => Simulation.restore({ ...state, tick: -1 }), /tick/);
});

test('changed route geometry discards old movement while keeping reports, favours and histories', () => {
  const s = new Simulation();
  until(s, r => r?.event.kind === 'cover', { visitors: [a] }, 18000);
  until(s, () => s.doris.position.room === 'lobby' && s.doris.home, empty, 4000);
  listen(s, 'A');
  ask(s, 'A', 'news');
  s.community.residents[0].talk('A');
  const normal = s.save(keepAll);
  assert.ok(normal.social.owed && normal.memory.heard.length);
  // Change a real generated stop in this world only, leaving shared room data intact.
  const route = s.community.residents[0].route.assignment.route;
  route[1] = { ...route[1], x: route[1].x + 1 };
  const changed = s.save(keepAll);
  assert.notEqual(changed.routes, normal.routes);
  const back = Simulation.restore(changed);
  const fresh = new Simulation().save(keepAll), state = back.save(keepAll);
  assert.equal(back.tick, s.tick);
  for (const key of ['community', 'doris', 'cat']) assert.deepEqual(state[key], fresh[key]);
  assert.deepEqual(state.social, normal.social);
  assert.deepEqual(state.memory, normal.memory);
  assert.deepEqual(back.recall('A'), s.recall('A'));
  listen(back, 'A');
  assert.match(ask(back, 'A', 'news'), /same story/);
  assert.equal(until(back, Boolean, empty, 9000).event.id, normal.social.sequence + 1);
});

test('away visitors have no presence, approach, traffic or witness effects', () => {
  const s = new Simulation(), control = new Simulation();
  for (let i = 0; i < 6000; i++) {
    const visitors = [
      { ...a, away: true, approaching: 'len' },
      { ...desk('B'), away: true, approaching: 'doris' },
      { key: 'C', room: 'lobby', x: s.cat.x + .3, y: s.cat.y, away: true },
    ];
    assert.deepEqual(s.step({ visitors }), control.step(empty));
    if (i % 60 === 0) assert.deepEqual(s.save(keepAll), control.save(keepAll));
  }
});

test('an away listener holds Doris for grace, with no private turn, then resumes or expires', () => {
  const grace = 15 * TICKS_PER_SECOND;
  for (const resume of [true, false]) {
    const s = new Simulation();
    until(s, () => s.doris.moving);
    const person = { ...s.doris.position, key: 'A' };
    const here = { visitors: [person], listener: 'A' };
    s.step(here);
    ask(s, 'A', 'thanks');
    const pending = s.prepare('A', 'idiot');
    assert.ok(pending);
    const away = { visitors: [{ ...person, away: true }], listener: 'A' };
    advance(s, resume ? grace - 1 : grace, away);
    assert.deepEqual(s.doris.position, { room: person.room, x: person.x, y: person.y });
    assert.equal(s.complete('A', pending), false);
    assert.equal(s.prepare('A', 'news'), undefined);
    assert.equal(s.recall('A').bond.resentment, 0);
    if (resume) {
      s.step(here);
      assert.equal(s.complete('A', pending), false);
      assert.match(ask(s, 'A', 'remember'), /lovely manners/);
    } else {
      // The world core drops the reservation and expires the session at 15 s.
      s.forget('A');
      s.step(empty);
      assert.ok(s.doris.moving);
      assert.deepEqual(s.recall('A'), new Simulation().recall('A'));
      assert.equal(s.prepare('A', 'hello'), undefined);
    }
  }
});

test('a listener missing one tick cannot witness the exchange on reconnect', () => {
  const s = new Simulation();
  const here = { visitors: [a, desk('B')], listener: 'B' };
  until(s, () => s.community.exchanging, here);
  const reply = s.prepare('B', 'thanks');
  assert.ok(reply);
  s.step({ visitors: [a, { ...desk('B'), away: true, approaching: 'len' }], listener: 'B' });
  assert.ok(s.community.exchanging);
  const result = until(s, Boolean, here, 200);
  assert.deepEqual(result.observers, ['A']);
  assert.equal(result.dorisHeard, false);
  assert.equal(s.complete('B', reply), false);
  assert.equal(s.recall('B').bond.familiarity, 0);
});

function populatedWorld() {
  const s = new Simulation();
  until(s, r => r?.event.kind === 'cover', { visitors: [a] }, 18000);
  until(s, () => s.doris.home, empty, 4000);
  listen(s, 'A');
  ask(s, 'A', 'news');
  ask(s, 'A', 'thanks');
  s.community.residents[0].talk('A');
  return s;
}

function checkReset(data, reason) {
  const back = Simulation.restore(json(data));
  assert.equal(back.movementReset, reason);
  const fresh = new Simulation().save(keepAll), restored = back.save(keepAll);
  assert.equal(restored.tick, data.tick);
  for (const key of ['community', 'doris', 'cat']) assert.deepEqual(restored[key], fresh[key]);
  assert.ok(data.memory.heard.length && data.social.owed && data.social.visits.length);
  assert.deepEqual(restored.social, data.social);
  assert.deepEqual(restored.memory, data.memory);
  assert.equal(back.recall('A').bond.affection, 1);
  assert.equal(Simulation.restore(restored).movementReset, undefined);
  back.step(empty);
}

for (const [name, actor, method, move] of [
  ['Doris errand', 'doris', 'routeStops', paths => paths[0].path[1].x++],
  ['cat stop', 'cat', 'routeStops', stops => stops[0][1]++],
  ['work spot', 'community', 'lobbySpots', spots => spots.duties[0].task.x++],
  ['break spot', 'community', 'lobbySpots', spots => spots.duties[1].rest.y++],
  ['meeting spot', 'community', 'lobbySpots', spots => spots.meeting[0].x++],
]) {
  test('changed ' + name + ' resets movement and preserves histories', () => {
    const s = populatedWorld(), original = s.save(keepAll);
    // Simulate an earlier layout on this instance without mutating shared definitions.
    const geometry = json(s[actor][method]());
    move(geometry);
    s[actor][method] = () => geometry;
    const changed = s.save(keepAll);
    assert.notEqual(changed.routes, original.routes);
    checkReset(changed, 'routes-changed');
  });
}

test('bad movement with matching geometry resets even partially restored actors', () => {
  const saved = populatedWorld().save(keepAll);
  for (const damage of [
    x => x.cat.stop = 1000,
    x => x.doris.trip = 1000,
    x => delete x.community.staff[2].route.position,
  ]) {
    const data = json(saved);
    damage(data);
    checkReset(data, 'invalid-movement');
  }
});

test('movement recovery never hides version or history damage', () => {
  const saved = populatedWorld().save(keepAll);
  for (const damage of [
    x => x.version++,
    x => delete x.social.journals.len,
    x => x.social.sequence = -1,
    x => x.social.owed.id = -1,
    x => x.social.visits[0][1].bea = null,
    x => x.memory.heard[0][1].kind = 'invalid',
    x => delete x.memory.people[0].bond.trust,
    x => x.memory.people[0].last = null,
    x => x.memory.people.push(x.memory.people[0]),
  ]) {
    const data = json(saved);
    damage(data);
    data.cat.stop = -1;
    assert.throws(() => Simulation.restore(data));
    data.routes = 'older';
    assert.throws(() => Simulation.restore(data));
  }
});

test('a held approach expires across a restart and rearms only on release', () => {
  const s = new Simulation();
  const frame = { visitors: [{ ...a, approaching: 'bea' }] };
  advance(s, 25, frame);
  const back = Simulation.restore(s.save(keepAll));
  const [bea] = back.community.residents;
  advance(back, 5, frame);
  assert.ok(bea.approached);
  advance(back, 1, frame);
  assert.ok(!bea.approached);
  advance(back, 4, frame);
  assert.ok(!bea.approached);
  back.step(empty);
  back.step(frame);
  assert.ok(bea.approached);
});

test('bell refusal is neutral, lasts through grace and never queues a recall', () => {
  const s = new Simulation();
  assert.equal(s.ring(), 'unavailable');
  until(s, () => s.doris.moving);
  const person = { ...s.doris.position, key: 'private-key' };
  s.step({ visitors: [person], listener: person.key });
  assert.equal(s.ring(), 'busy');
  advance(s, 450, { visitors: [{ ...person, away: true }], listener: person.key });
  assert.equal(s.ring(), 'busy');
  s.step(empty);
  assert.equal(s.doris.recalled, false);
  assert.equal(s.ring(), 'called');
  assert.equal(s.ring(), 'unavailable');
});

function greetingWorld() {
  const s = new Simulation();
  until(s, () => s.greeting, empty, 54000);
  return s;
}

test('greeting pauses both actors, resumes mid-line, gives the colleague a turn and ends', () => {
  const s = greetingWorld();
  const partner = s.community.residents.find(p => p.role.id === s.greeting.staff);
  const positions = json([s.doris.position, partner.route.position]);
  assert.ok(s.doris.line);
  advance(s, 45);
  const back = Simulation.restore(s.save(keepAll));
  assert.equal(back.movementReset, undefined);
  assert.deepEqual(back.greeting, s.greeting);
  for (let i = 46; i <= 159; i++) {
    s.step(empty);
    back.step(empty);
    assert.deepEqual(s.greeting, back.greeting);
    if (i === 159) break;
    assert.deepEqual([s.doris.position, partner.route.position], positions);
    assert.equal(!!s.doris.line, i < 90);
    assert.equal(!!s.greeting.reply, i >= 90);
  }
  assert.equal(s.greeting, undefined);
  assert.deepEqual(s.save(keepAll), back.save(keepAll));
});

test('an approach, visitor conversation, staff talk or accepted bell cancels the greeting', () => {
  const state = greetingWorld().save(keepAll);
  for (const action of ['doris', 'staff', 'listener', 'talk', 'bell']) {
    const s = Simulation.restore(state), id = s.greeting.staff;
    const who = { ...s.doris.position, key: 'A' };
    if (action === 'bell') assert.equal(s.ring(), 'called');
    else if (action === 'talk') assert.ok(s.talk(id, 'A'));
    else if (action === 'listener') s.step({ visitors: [who], listener: 'A' });
    else s.step({ visitors: [{ ...who, approaching: action === 'staff' ? id : 'doris' }] });
    assert.equal(s.greeting, undefined);
    assert.equal(s.doris.line, '');
  }
});

test('five regular visitors leave time for staff exchanges over 30 minutes', () => {
  function run(crowd) {
    const s = new Simulation();
    let events = 0;
    for (let i = 0; i < 54000; i++) {
      const visitors = crowd ? [0, 1, 2, 3, 4].map(k => {
        const p = s.community.residents[(k + Math.floor(i / 1800)) % 3];
        const { room, position } = p.route;
        return { key: 'v' + k, room, x: position.x + 1, y: position.y,
          approaching: (i + k * 360) % 1800 < 150 ? p.role.id : undefined };
      }) : [];
      if (s.step({ visitors })) events++;
    }
    return events;
  }
  const quiet = run(false), crowded = run(true);
  assert.ok(quiet >= 6 && crowded >= quiet / 2, JSON.stringify({ quiet, crowded }));
});
