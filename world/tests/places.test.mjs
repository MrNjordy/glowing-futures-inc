// Whose place it is, when time runs out between passes, and how much can wait at once: on both storages.
import assert from 'node:assert/strict';
import { CLOSED, Hall, LIMITS, PROTOCOL } from './lines.mjs';
import { each } from './story.mjs';

const people = (h, room = 'lobby') => h.world.view(room).actors.filter((a) => a.kind === 'human');
const main = (tab) => tab.types().filter((t) => t !== 'joined' && t !== 'left');
/** Exactly one person, held by this tab, which sees the whole room, can act, and can come back. */
function holds(h, tab) {
  h.run(400); assert.equal(tab.closed, undefined); assert.deepEqual(people(h).map((p) => p.id), [tab.self]); tab.matches(); assert.equal(tab.ask({ type: 'bell' }).seq, tab.seq);
  const { self, secret } = tab; tab.drop(); const back = h.tab().resume(secret); h.pass(); assert.equal(back.self, self, 'and their own secret gives it back');
}

each('proof of a place that has run out never opens the one after it', (_, kind) => {
  for (const as of ['alice', 'carol']) for (const proof of ['secret', 'the one before', 'challenge']) for (const order of ['login first', 'proof first']) for (const [login, old] of [[15_000, 15_001], [15_000, 15_000], [15_050, 15_090]]) {
    const h = new Hall(kind.make()), first = h.tab(as).in(), was = first.self; let back = h.tab(as), secret = first.secret;
    if (proof === 'the one before') { first.drop(); const lost = h.tab().resume(secret); h.pass(); assert.ok(lost.secret); lost.drop(); } // the new secret never arrived
    else { if (proof === 'challenge') { back.hello(); h.pass(); assert.ok(back.challenge); } first.drop(); }
    const gone = h.t; h.run(14_900);
    const fresh = h.tab(as), steps = [() => fresh.hello(), () => (proof === 'challenge' ? back.takeover() : back.resume(secret))], [a, b] = order === 'login first' ? steps : steps.reverse();
    h.t = gone + login; a(); h.t = gone + old; b(); h.t = gone + 15_100; h.gate.pass();
    const what = [as, proof, order, login, old].join(', ');
    assert.deepEqual(main(fresh), ['session', 'welcome', 'placed'], what); assert.equal(fresh.heard[3].type, 'snapshot', what); assert.notEqual(fresh.self, was);
    assert.deepEqual(main(back), proof === 'challenge' ? ['taken', 'gone'] : ['gone'], what); assert.equal(back.closed, CLOSED.gone, what); assert.equal(back.secret, undefined);
    holds(h, fresh); h.gate.stop(); h.store.drop();
  }
});

each('an offer nobody took up in time is not a way in, nor a way past whoever came since', (store) => {
  const h = new Hall(store), a = h.tab('alice').in(), b = h.tab('alice').hello(); h.pass(); a.drop(); h.run(15_200); assert.equal(people(h).length, 0);
  b.takeover(); h.pass(); assert.deepEqual(main(b), ['taken', 'gone']); assert.equal(b.closed, CLOSED.gone); assert.equal(people(h).length, 0, 'needs a new ticket');
  // Someone came in since: told so, and offered that place instead.
  const c = h.tab('alice').in(), d = h.tab('alice').hello(); h.pass(); const offer = d.challenge; c.drop(); h.run(15_200); const e = h.tab('alice').in();
  d.takeover(); h.pass(); assert.equal(e.closed, undefined); assert.notEqual(d.challenge, offer); assert.deepEqual(main(d), ['taken', 'taken']);
  d.takeover(); h.pass(); assert.equal(e.closed, CLOSED.replaced); assert.equal(d.self, e.self); holds(h, d);
});

each('nor after the employee is erased, or the world is read back from storage', (_, kind) => {
  for (const how of ['erased', 'reloaded']) for (const proof of ['secret', 'challenge']) for (const loginFirst of [true, false]) {
    const h = new Hall(kind.make()), a = h.tab('alice').in(), b = h.tab('alice'), c = h.tab('alice'); if (proof === 'challenge') { b.hello(); h.pass(); }
    a.drop(); h.pass(); const old = () => (proof === 'challenge' ? b.takeover() : b.resume(a.secret));
    if (how === 'erased') h.world.send({ type: 'erase', key: 'mock-alice' }, h.t);
    else { h.store.fuse.arm(1, 'before'); h.world.send({ type: 'erase', key: 'nobody' }, h.t); h.pass(); assert.equal(people(h).length, 0); }
    if (loginFirst) { c.hello(); old(); } else { old(); c.hello(); }
    h.pass(); const what = [how, proof, loginFirst].join(', ');
    assert.equal(b.secret, undefined, what); assert.equal(b.closed, CLOSED.gone, what); assert.deepEqual(main(c), ['session', 'welcome', 'placed'], what); holds(h, c); h.gate.stop(); h.store.drop();
  }
});

each('five seconds to say hello and a minute to choose, counted when the words arrive', (_, kind) => {
  for (const stall of [false, true]) for (const [after, ok] of [[-1, true], [0, false], [1, false], [101, false]]) {
    // Without a stall the last pass was just before; with one, seconds ago: the limits are the same.
    let h = new Hall(kind.make()), t = h.tickets.issue('bob').ticket; const x = h.tab().connect(), at = h.t; h.run(stall ? 1000 : 4900);
    h.t = at + LIMITS.hello + after; x.raw({ type: 'hello', v: PROTOCOL, ticket: t }); h.t = at + LIMITS.hello + 110; h.gate.pass();
    assert.equal(x.closed, ok ? undefined : CLOSED.waited, `hello ${after} ${stall}`); assert.equal(!!x.secret, ok); assert.equal(people(h).length, ok ? 1 : 0);
    if (!ok) { const y = h.tab().connect().raw({ type: 'hello', v: PROTOCOL, ticket: t }); h.pass(); assert.ok(y.secret, 'and the ticket is still good'); }
    h.gate.stop(); h.store.drop();
    h = new Hall(kind.make()); const a = h.tab('alice').in(), b = h.tab('alice').hello(); h.pass(); const asked = h.t; h.run(stall ? 57_000 : 59_900); const { secret } = a;
    h.t = asked + LIMITS.challenge + after; b.takeover(); h.t = asked + LIMITS.challenge + 110; h.gate.pass();
    assert.equal(b.closed, ok ? undefined : CLOSED.waited, `choice ${after} ${stall}`); assert.equal(a.closed, ok ? CLOSED.replaced : undefined); if (!ok) { assert.equal(a.secret, secret); holds(h, a); }
    h.gate.stop(); h.store.drop();
  }
});

each('coming and going between passes: what waits, and who stays, is limited', (store) => {
  const h = new Hall(store), b = h.tab('bob').in(); let most = 0, full = 0; const send = h.world.send.bind(h.world); let queued = 0;
  h.world.send = (...x) => { queued++; send(...x); }; const pass = () => { most = Math.max(most, queued); queued = 0; h.pass(); };
  const churn = (n, as) => { for (let i = 0; i < n; i++) { const t = h.tab(as).hello(); if (t.closed === CLOSED.full) full++; t.drop(); assert.equal(h.gate.full, false); } };
  // The same employee over and over with no pass, then nameless ones.
  churn(200, 'alice'); pass(); assert.equal(people(h).length, 2); assert.equal(full, 200 - LIMITS.joining); full = 0;
  churn(200); pass(); assert.equal(people(h).length, LIMITS.places); assert.equal(full, 200 - (LIMITS.places - 2));
  assert.ok(most <= 2 * LIMITS.places + 2 * LIMITS.connections, `${most} at once`);
  // Bob is served all the while, his stop counts, and he can come back though the place is full.
  for (let i = 0; i < 100; i++) { churn(5); churn(3, 'carol'); b.move(b.x + (i % 2 ? -0.1 : 0.1), b.y, i < 99); pass(); assert.notEqual(b.answer(b.seq)?.type, 'refused'); assert.ok(b.actors.size <= LIMITS.places + 5, `${b.actors.size}`); assert.ok(people(h).length <= LIMITS.places); }
  h.pass(); assert.equal(b.moved, b.seq); assert.equal(b.actors.get(b.self).moving, false); assert.equal(b.closed, undefined); b.matches();
  churn(40); const { self } = b; b.drop(); const c = h.tab().resume(b.secret); pass(); assert.equal(c.self, self);
  // Everyone who left is told of once, and then there is room again.
  const seen = c.heard.length, away = people(h).filter((p) => p.id !== self).map((p) => p.id); assert.ok(away.length > 0); h.run(15_300);
  assert.deepEqual(c.heard.slice(seen).filter((m) => m.type === 'left').map((m) => m.id).sort(), away.sort()); assert.deepEqual(people(h).map((p) => p.id), [self]); c.matches();
  for (const as of ['alice', 'carol', 'dave', undefined]) h.tab(as).in(); assert.equal(people(h).length, 5);
});

each('full: whoever has a place can still be offered it, take it over or come back', (store) => {
  const h = new Hall(store), a = h.tab('alice').in(); while (people(h).length < LIMITS.places) { h.tab().in().drop(); }
  assert.equal(h.tab().hello().closed, CLOSED.full); assert.equal(h.tab('bob').hello().closed, CLOSED.full);
  const b = h.tab('alice').hello(); h.pass(); assert.ok(b.challenge); b.takeover(); h.pass(); assert.equal(b.self, a.self); b.drop(); const c = h.tab().resume(b.secret); h.pass(); assert.equal(c.self, a.self);
});

each('the world itself: an occupation is taken back by its own number, and no number comes twice', (store) => {
  const h = new Hall(store), w = h.world; let n = 0, last; const seen = new Set();
  const say = (type, more) => { const conn = 'k' + ++n; w.send({ type, conn, key: 'ann', permanent: true, look: {}, ...more }, h.t); last = conn; const got = w.pass(h.t += 100, h.t).deliver.filter((d) => d.conn === conn); return got[0]; };
  const enter = () => { const d = say('join'); assert.equal(d.message.type, 'welcome'); assert.ok(!seen.has(d.occupation)); seen.add(d.occupation); assert.equal(w.occupation('ann', true), d.occupation); return d.occupation; };
  const ends = { left: () => w.send({ type: 'leave', conn: last }, h.t), erased: () => w.send({ type: 'erase', key: 'ann' }, h.t), 'ran out': () => { w.send({ type: 'lost', conn: last }, h.t); w.pass(h.t += 15_000, h.t); }, reloaded: () => { store.fuse.arm(1, 'before'); w.send({ type: 'erase', key: 'nobody' }, h.t); } };
  for (const [how, end] of Object.entries(ends)) {
    const one = enter(); assert.equal(say('resume', { occupation: one }).occupation, one, 'the same one'); end(); w.pass(h.t += 100, h.t); assert.equal(w.occupation('ann', true), undefined, how);
    assert.equal(say('resume', { occupation: one }).message.type, 'gone'); const two = enter(), holder = last; assert.equal(say('resume', { occupation: one }).message.type, 'gone', how); assert.ok(w.where(holder)); assert.equal(w.occupation('ann', true), two); w.send({ type: 'leave', conn: holder }, h.t); w.pass(h.t += 100, h.t);
  }
});
