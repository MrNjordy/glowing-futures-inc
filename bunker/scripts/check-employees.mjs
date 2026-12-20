// Run from bunker after npm run build. No browser, network or user saves needed.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { webcrypto } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { createServer } from 'vite';

async function modules(t, search = '') {
  globalThis.location = { pathname: '/', search };
  globalThis.crypto ??= webcrypto;
  const vite = await createServer({
    configFile: false, ssr: { noExternal: ['phaser'] },
    server: { middlewareMode: true, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
    plugins: [{
      name: 'employee-test-scene',
      enforce: 'pre',
      resolveId(id, importer) {
        // Load the real plan without starting the room art or Phaser.
        if (importer?.endsWith('/rooms.ts') && id.startsWith('./') && id !== './iso') return '\0room-art';
        if (['phaser', './draw', './decor', './localArt', './screen'].includes(id)) return '\0mock:' + id;
      },
      load(id) {
        if (id === '\0room-art') return 'export const Mine = {}, Dormitory = {}, Lobby = {}, Corridor = {}, Pension = {}, Vault = {}, RailTunnel = {}, Hydroponics = {}, Reactor = {}, Cooling = {};';
        if (id.startsWith('\0mock:')) return `
          export const KEEP = new Set(), C = { gold: '#ffc055' }, useLocalArt = false;
          export function placeSpeech() {}
          export default {};
        `;
      },
    }],
  });
  t.after(() => vite.close());
  const load = name => vite.ssrLoadModule('/src/' + name + '.ts');
  return { load, ...await load('employee'), ...await load('roster') };
}

function memory() {
  const data = new Map();
  return {
    data, writes: 0, fail: false,
    getItem(key) { return data.get(key) ?? null; },
    setItem(key, value) {
      this.writes++;
      if (this.fail) throw new Error('Quota exceeded');
      data.set(key, value);
    },
  };
}

test('migrate on first change, recover a stale active profile and commit in one write', async t => {
  const { fresh, activeKey, rosterKey, saveKey, readRoster, updateRoster } = await modules(t);
  const s = memory();
  assert.deepEqual(readRoster(s).employees, []);
  const first = { ...fresh(), name: 'Lee' }, second = { ...fresh(), name: 'Jo' };
  const unknown = [{ ...fresh(), name: 'Sam', version: 2 }, null, { traits: {} }];
  s.data.set(activeKey, JSON.stringify(first));
  assert.deepEqual(readRoster(s).selected, first);
  const renamed = { ...first, name: 'Kit' };
  s.data.set(rosterKey, JSON.stringify([renamed, ...unknown]));
  const original = new Map(s.data);
  assert.deepEqual(readRoster(s).selected, renamed);
  assert.equal(s.writes, 0);
  s.fail = true;
  assert.throws(() => updateRoster(s, second.id, second), /Quota/);
  assert.deepEqual(s.data, original);
  s.fail = false;
  updateRoster(s, second.id, second);
  assert.equal(s.writes, 2);
  for (const [key, raw] of original) assert.equal(s.getItem(key), raw);
  assert.deepEqual(JSON.parse(s.getItem(saveKey)).rows, [second, renamed, ...unknown]);
  assert.deepEqual(readRoster(s).selected, second);
  const snapshot = s.getItem(saveKey);
  s.fail = true;
  assert.throws(() => updateRoster(s, second.id), /Quota/);
  assert.throws(() => updateRoster(s, first.id, first), /Quota/);
  assert.equal(s.getItem(saveKey), snapshot);
  s.fail = false;
  updateRoster(s, first.id);
  assert.deepEqual(readRoster(s).selected, second);
  updateRoster(s, second.id);
  assert.equal(readRoster(s).selected, undefined);
  assert.deepEqual(readRoster(s).preserved, unknown);
});

test('keep malformed saves intact and reject ambiguous edits without blocking copies', async t => {
  const { fresh, activeKey, rosterKey, saveKey, readRoster, updateRoster, DuplicateEmployee } = await modules(t);
  const s = memory(), a = { ...fresh(), name: 'Ann' }, b = { ...a, name: 'Bea' };
  for (const key of [rosterKey, saveKey]) {
    for (const raw of ['[', '', 'null', '{}', '{"version":3,"rows":[],"activeId":null}', '{"version":2,"rows":null}']) {
      s.data.set(key, raw);
      assert.throws(() => updateRoster(s, a.id, a));
      assert.throws(() => updateRoster(s, a.id));
      assert.equal(s.getItem(key), raw);
    }
    s.data.clear();
  }
  s.data.set(rosterKey, JSON.stringify([a,b]));
  s.data.set(activeKey, JSON.stringify(a));
  assert.equal(readRoster(s).selected, undefined);
  assert.throws(() => updateRoster(s, a.id), DuplicateEmployee);
  assert.throws(() => updateRoster(s, a.id, b), DuplicateEmployee);
  assert.equal(s.writes, 0);
  const copy = { ...b, id: fresh().id };
  updateRoster(s, copy.id, copy);
  assert.deepEqual(readRoster(s).employees, [copy,a,b]);
  assert.deepEqual(readRoster(s).selected, copy);
  assert.throws(() => updateRoster(s, a.id), DuplicateEmployee);
  assert.throws(() => updateRoster(s, copy.id, b));
});

async function mockRooms(t) {
  const { EventEmitter } = await import('node:events');
  const keys = new Set(), animations = new Set();
  const textures = {
    exists: k => k.startsWith('emote-') || keys.has(k),
    get: () => ({ getSourceImage: () => ({ width: 1, height: 1 }) }),
    addCanvas(k) { assert(!keys.has(k)); keys.add(k); return { add() {} }; },
    remove(k) { assert(keys.delete(k)); },
  };
  globalThis.ImageData = class {};
  globalThis.document = { createElement: () => ({ getContext: () => ({
    drawImage() {}, putImageData() {}, getImageData: () => ({ data: new Uint8ClampedArray(4) }),
  }) }) };
  t.after(() => { delete globalThis.ImageData; delete globalThis.document; });
  function sprite(x,y,key) {
    return new Proxy({
      key, anims: {}, frame: {name: 0},
      setFrame(name) { this.frame.name = name; return this; },
      setVisible(v) { this.visible = v; return this; },
      setPosition(x,y) { this.x = x; this.y = y; return this; },
      setScale(x,y) { this.scaleX = x; this.scaleY = y; return this; },
    }, { get: (obj, prop, self) => prop in obj ? obj[prop] : () => self });
  }
  const room = () => ({
    events: new EventEmitter(), textures, load: { image: k => keys.add(k), spritesheet: k => keys.add(k) },
    anims: {
      exists: k => animations.has(k),
      create({key}) { assert(!animations.has(key)); animations.add(key); },
      remove(k) { assert(animations.delete(k)); return { destroy() {} }; },
    },
    add: { sprite, image: sprite },
  });
  return { room, keys, animations };
}

test('three employees share matching textures across rooms with independent movement and emotes', async t => {
  const { load, fresh } = await modules(t);
  const { bodyKey, headKey } = await load('appearance');
  const { buildDweller, Dweller, DIRS, preloadEmployee } = await load('dweller');
  const { room, keys, animations } = await mockRooms(t);
  const a = fresh(), b = fresh(), c = fresh();
  b.traits.walk = 1;
  b.traits.build = 2;
  c.traits.fabric = 2;
  c.traits.hat = 2;
  assert.equal(bodyKey(a), bodyKey(b));
  assert.equal(headKey(a, 50), headKey(b, 50));
  const hatOnly = { ...a, traits: { ...a.traits, hat: 1 } };
  assert.equal(bodyKey(a), bodyKey(hatOnly));
  assert.notEqual(headKey(a, 50), headKey(hatOnly, 50));
  assert.notEqual(headKey(c, 50), headKey({ ...c, traits: { ...c.traits, trim: 1 } }, 50));
  function hire(scene, profile) {
    preloadEmployee(scene, profile);
    return new Dweller(scene, buildDweller(scene, 'hybrid', profile));
  }
  const lobby = room(), west = room();
  const one = hire(lobby,a), two = hire(lobby,b), three = hire(lobby,c);
  assert.notEqual(one.actorId, two.actorId);
  assert.equal(one.body.key, two.body.key);
  assert.equal(one.head.key, two.head.key);
  assert.notEqual(one.head.key, three.head.key);
  assert.notEqual(one.body.key, three.body.key);
  assert.equal(keys.size, 4);
  assert.equal(animations.size, 32);
  one.walking = two.walking = true;
  one.emote('heart');
  for (const dir of DIRS) for (let i = 0; i < 24; i++) {
    one.facing = two.facing = dir;
    one.update(1/33.12);
    two.update(1/33.12);
    assert(Number.isFinite(one.head.y) && Number.isFinite(two.head.y));
    if (one.walkT < 0.1) {
      assert.equal(one.bubble.visible, true);
      assert.equal(two.bubble.visible, false);
    }
  }
  assert(two.walkT > one.walkT);
  assert(two.body.scaleX > one.body.scaleX);
  assert.equal(hire(west,b).head.key, one.head.key);
  lobby.events.emit('shutdown');
  assert(keys.has(two.head.key) && keys.has(two.body.key));
  assert.equal(keys.size, 2);
  assert.equal(animations.size, 16);
  west.events.emit('shutdown');
  assert.equal(keys.size, 0);
  assert.equal(animations.size, 0);
});

test('both pages and original sprite sheets ship without the purchased pack', () => {
  for (const page of ['index.html', 'creator.html']) assert.ok(existsSync('dist/' + page));
  assert.ok(!existsSync('dist/assets/pvgames'));
  for (const file of readdirSync('dist/assets').filter(f => f.endsWith('.js'))) {
    assert.doesNotMatch(readFileSync('dist/assets/' + file, 'utf8'), /assets\/pvgames\//i);
  }
  for (const file of ['isotope', 'shift-c', 'stride', 'crew-standard', 'crew-utility', 'crew-lab', 'crew-dress']) {
    const path = 'sprites/' + file + '.png';
    assert.ok(readFileSync('public/' + path).equals(readFileSync('dist/' + path)), path);
  }
});

test('rebuild the six uniforms and neck anchors in isolation', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'bunker-sprites-'));
  try {
    mkdirSync(join(cwd, 'public/sprites'), { recursive: true });
    mkdirSync(join(cwd, 'src'));
    const check = path => assert.ok(readFileSync(path).equals(readFileSync(join(cwd, path))), path);
    const bake = (...args) => execFileSync(process.execPath, [resolve('tools/shift-suit.mjs'), ...args], { cwd });
    bake();
    check('public/sprites/shift-c.png');
    bake('--relaxed');
    check('public/sprites/stride.png');
    check('src/stride-data.ts');
    for (const outfit of ['standard', 'utility', 'lab', 'dress']) {
      bake('--outfit=' + outfit);
      check('public/sprites/crew-' + outfit + '.png');
    }
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});

test('Lobby staff visit all stations, stay on clear floor and respond to the surface door', async t => {
  const { load, validate } = await modules(t);
  const { shift, Routine } = await load('shift');
  assert.equal(new Set(shift.map(a => validate(a.profile).id)).size, 3);
  const staff = shift.map(a => new Routine(a));
  assert(staff[0].yieldingTo({ x: 5.8, y: 7.8 }));
  assert(!staff[0].yieldingTo({ x: 5.8, y: 9.2 }));
  const visits = staff.map(() => new Set());
  // Padded edges of the lounge, reception, fern, shift board and newsstand.
  const fixtures = [[0,0,4.5,3.7], [1.5,6.7,4.75,10.9], [12.6,4.6,18.1,5.7], [16.9,8.2,20,10.2]];
  for (let i = 0; i < 120 * 30; i++) {
    staff.forEach((r,j) => {
      const before = { ...r.position };
      r.tick(1/30, false, false);
      const {x,y} = r.position;
      assert(x > 0.5 && x < 19.5 && y > 0.5 && y < 11.5);
      assert(Math.hypot(x-before.x,y-before.y) <= r.assignment.speed/30 + 1e-8);
      assert(!fixtures.some(([l,u,right,b]) => x >= l && x <= right && y >= u && y <= b));
      if (!r.walking) visits[j].add(r.stop);
    });
  }
  staff.forEach((r,j) => {
    assert.equal(visits[j].size, r.assignment.route.length);
    assert.equal(r.tick(.05,true,false), r.assignment.greeting);
    assert.equal(r.tick(.05,true,false), undefined);
    assert.equal(r.talk(), r.assignment.alert);
    const at = { ...r.position };
    for (let i = 0; i < 90; i++) r.tick(.05,false,false);
    assert.deepEqual(r.position, at);
    assert.equal(r.talk(), r.station.line);
  });
});

test('Lobby staff wait for the player, talk, resume and release shared resources', async t => {
  const { load } = await modules(t);
  const { room, keys, animations } = await mockRooms(t);
  const { RoomCrew, preloadCrew } = await load('lobbyCrew');
  const { Interact } = await load('interact');
  const scene = room(), crew = new RoomCrew(), entries = [], bubbles = [];
  const me = scene.here = { x: 10, y: 9.1 };
  globalThis.innerWidth = 1200;
  t.after(() => { delete globalThis.innerWidth; });
  scene.game = {};
  scene.room = {id:'lobby'};
  scene.flat = () => {};
  scene.cameras = { main: { worldView: { x: 0, y: 0 }, zoom: 1 } };
  scene.hud = { hidden: true, append(el) { el.classList = {toggle(){}}; bubbles.push(el); } };
  let destination;
  scene.interact = Object.assign(Object.create(Interact.prototype), {
    scene, busy: () => false, walkTo(p) { destination = p; return true; },
    add(e) { entries.push(e); },
  });
  const step = n => { for (let i = 0; i < n; i++) crew.update(scene, .05, me, []); };
  preloadCrew(scene);
  step(4);
  assert.equal(entries.length, 0);
  scene.hud.hidden = false;
  step(4);
  assert.deepEqual(entries.map(e => e.name), ['Bea Bell','Len Pike','Kit Vale']);
  assert.equal(keys.size, 6);
  assert.ok(keys.has('isotope-tabby'));
  assert.equal(animations.size, 32);
  // Approach Kit while the other staff keep moving.
  const kit = entries[2], from = {...kit.spot()};
  scene.interact.activate(kit);
  assert(Math.abs(Math.hypot(destination.x-from.x,destination.y-from.y) - 1.05) < 1e-6);
  step(180);
  assert.deepEqual(kit.spot(), from);
  scene.interact.cancel();
  const previous = entries.map(e => ({...e.spot()}));
  for (const e of entries) e.use();
  step(60);
  entries.forEach((e,i) => {
    assert.equal(bubbles[i].hidden, false);
    assert.match(bubbles[i].textContent, /“.+”/);
    assert.deepEqual(e.spot(), previous[i]);
  });
  // An employee can return to the same task after leaving. Observe movement
  // continuously and follow Kit at the actual crossing, even after a detour.
  const moved = new Set();
  for (let i = 0; i < 1200 && kit.available(); i++) {
    step(1);
    entries.forEach((e,j) => {
      if (Math.hypot(e.spot().x - previous[j].x, e.spot().y - previous[j].y) > .1) moved.add(e);
    });
    if (i === 50) bubbles.forEach(b => assert.equal(b.hidden, true));
  }
  assert.equal(moved.size, 3);
  assert.equal(kit.available(), false);
  // Follow Kit into the next scene. The same simulation advances once per
  // frame even if the old scene is still loaded beside the new one.
  crew.hide();
  scene.hud.hidden = true;
  const west = room(), next = new RoomCrew(), people = [];
  Object.assign(west, {
    game: scene.game, room: {id:'west'}, flat() {},
    hud: {hidden: false, append() {}},
    interact: { approaching: () => false, add: e => people.push(e) },
  });
  preloadCrew(west);
  const before = {...kit.spot()};
  step(5);
  assert.deepEqual(kit.spot(), before);
  // A second colleague may already be in the corridor. Only one actor
  // is built per frame, so allow one frame per crew member.
  for (let i = 0; i < entries.length; i++) next.update(west,.05,{x:1,y:1},[]);
  const arrived = people.find(e => e.name === kit.name);
  assert(arrived?.available());
  assert.equal(kit.available(), false);
  assert.equal(arrived.spot(), kit.spot());
  for (let i=0; i<300; i++) next.update(west,.05,{x:1,y:0},[]);
  assert.equal(arrived.available(), false);
  west.events.emit('shutdown');
  scene.events.emit('shutdown');
  // File-backed sprites stay cached across Lobby visits.
  assert.deepEqual([...keys], ['isotope-tabby']);
  assert.equal(animations.size, 0);
});

test('quiet and legacy Lobby views do not load or spawn staff', async t => {
  for (const search of ['?quiet','?legacy','?player=pixel','?compare=1']) {
    const { load } = await modules(t,search);
    const { RoomCrew, preloadCrew } = await load('lobbyCrew');
    preloadCrew({});
    new RoomCrew().update({}, .05, {x:0,y:0}, []);
  }
});

test('each colleague traverses every connected room, uses the lifts and returns', async t => {
  const { load } = await modules(t);
  const { onRounds } = await load('travel');
  const { ROOMS, linksOf, planProblems, atDoor } = await load('rooms');
  const { shift } = await load('shift');
  assert.deepEqual(planProblems(), []);
  const expected = Object.keys(ROOMS).filter(id => id !== 'dormitory').sort();
  assert.deepEqual(expected, ROOMS.rail
    ? ['cooling','hydroponics','lobby','mine','pension','rail','reactor','vault','west']
    : ['lobby','mine','pension','vault','west']);
  const walked = new Set();
  for (let i = 0; i < shift.length; i++) {
    const r = onRounds(i), seen = new Set();
    let lifts = 0;
    for (let frame = 0; frame < 30 * 360; frame++) {
      const from = r.room, p = {...r.position};
      seen.add(from);
      const via = r.station.exit;
      r.tick(1/30, false, false);
      const q = r.position;
      if (from === r.room) {
        assert(Math.hypot(q.x-p.x,q.y-p.y) <= r.assignment.speed/30 + 1e-8);
        if (from === 'reactor') assert(Math.hypot(q.x-7.3,q.y-8) > 2.9);
        if (from === 'hydroponics') assert(q.x > 14);
        if (from === 'lobby') {
          assert(!(q.x >= 12.65 && q.x <= 18.05 && q.y > 4.65 && q.y < 5.65));
          assert(!(q.x < 4.55 && q.y >= 6.7 && q.y < 10.7));
        }
      } else if (via === 'lift') {
        assert.equal(p.x, ROOMS[from].elevator.at);
        assert.equal(q.x, ROOMS[r.room].elevator.at);
        lifts++;
      } else {
        assert.equal(via, 'door');
        const l = linksOf(from).find(link => link.to === r.room);
        assert(l);
        assert.deepEqual(p, atDoor(ROOMS[from], l.door, l.gap/2));
        assert.deepEqual(q, atDoor(ROOMS[r.room], l.back, l.gap/2));
        assert(Math.hypot(p.x-q.x-l.offset.x,p.y-q.y-l.offset.y) < 1e-6);
        walked.add(from+'>'+r.room);
      }
      if (lifts >= 2 && seen.size === expected.length && r.room === 'lobby') break;
    }
    assert.deepEqual([...seen].sort(), expected);
    assert.equal(r.room, 'lobby');
    assert.equal(lifts, 2);
  }
  assert.equal(walked.size, ROOMS.rail ? 16 : 6);
});

async function newCommunity(t) {
  const { load } = await modules(t);
  const { Community } = await load('community');
  const { onRounds } = await load('travel');
  return () => new Community([0,1,2].map(onRounds));
}

test('personalities, invitations and needs change choices independently of appearance', async t => {
  const create = await newCommunity(t);
  const { residents } = create();
  const [bea, len] = residents;
  assert.equal(bea.choose(true, false), 'meet');
  assert.equal(len.choose(true, false), 'work');
  assert.equal(len.choose(true, true), 'meet');
  bea.needs.energy = 0;
  assert.equal(bea.choose(true, false), 'break');
  assert.equal(create().residents[0].needs.energy, 82);
  assert.equal(new Set(residents.map(p => p.role.ambition)).size, 3);
});

test('a player can interrupt a conversation and a missed invitation expires', async t => {
  const create = await newCommunity(t);
  for (const action of ['talk', 'approach', 'door', 'miss']) {
    const c = create();
    const [bea, len, kit] = c.residents;
    for (let i = 0; i < 500 && !len.line; i++) {
      c.step(.05, p => action === 'miss' && p !== kit ? { approached: true } : undefined);
    }
    if (action === 'miss') {
      assert.equal(kit.activity, 'rounds');
      assert.equal(kit.route.detour, undefined);
      continue;
    }
    assert.ok(len.line && kit.facing);
    const at = { ...len.route.position };
    if (action === 'talk') assert.ok(len.talk());
    c.step(.05, p => p === len ? { approached: action === 'approach', open: action === 'door' } : undefined);
    assert.deepEqual(len.route.position, at);
    assert.equal(len.line + kit.line, '');
    assert.equal(kit.facing, undefined);
    assert.ok(kit.needs.social < 55);
    assert.equal(bea.route.speaking, false);
    for (let i = 0; i < 400; i++) c.step(.05);
    assert.notEqual(kit.route.room, 'lobby');
    assert.notEqual(len.route.room, 'lobby');
  }
});

test('half-hour rounds keep all pairs active, clear of fixtures and bounded on both update rates', async t => {
  const create = await newCommunity(t);
  for (const hz of [30,60]) {
    const c = create(), pairs = new Set(), actions = c.residents.map(() => new Set());
    const rooms = c.residents.map(() => new Set()), previous = new Map();
    const player = { x: 10, y: 9.1 };
    const input = p => p.route.room === 'lobby' ? { visitor: player } : undefined;
    let active = '', completed = 0, speakers = new Set();
    for (let frame = 0; frame < 1800 * hz; frame++) {
      // Simulate a stationary spectator at spawn and a player in another room.
      c.step(1/hz, hz === 30 ? input : undefined);
      const talking = c.residents.filter(p => p.facing);
      if (talking.length) {
        assert.equal(talking.length, 2);
        const [a,b] = talking.map(p => p.route.position);
        const distance = Math.hypot(a.x-b.x,a.y-b.y);
        assert.ok(distance >= .7 && distance <= 2);
        const speaker = talking.filter(p => p.line);
        assert.equal(speaker.length, 1);
        speakers.add(speaker[0].index);
        active = talking.map(p => p.index).join('');
      } else if (active) {
        assert.equal(speakers.size, 2);
        for (const i of speakers) {
          assert.ok(frame - (previous.get(i) ?? -Infinity) >= hz * 45);
          previous.set(i, frame);
          assert.ok(c.residents[i].needs.social >= 90);
        }
        pairs.add(active);
        completed++;
        speakers.clear();
        active = '';
      }
      for (const p of c.residents) {
        const r = p.route;
        rooms[p.index].add(r.room);
        actions[p.index].add(p.activity);
        if (frame % hz === 0) assert.ok(Object.values(p.needs).every(n => n >= 0 && n <= 100));
        if (!r.detour) continue;
        assert.equal(r.room, 'lobby');
        assert.ok(!r.station.exit && r.station.hub);
        const { x,y } = r.position;
        assert.ok(x >= 5 && x <= 16.5 && y >= 2 && y <= 10);
        assert.ok(!(x >= 12.6 && y <= 5.7));
      }
    }
    assert.deepEqual([...pairs].sort(), ['01','02','12']);
    for (const p of c.residents) {
      assert.deepEqual([...actions[p.index]].sort(), ['break','meet','return','rounds','work']);
      assert.deepEqual(rooms[p.index], new Set(p.route.assignment.route.map(s => s.room ?? 'lobby')));
    }
    t.diagnostic(hz + ' Hz, ' + rooms[0].size + ' rooms, ' + completed + ' completed conversations');
  }
});

test('the Lobby shows alternating lines and gives player speech priority', async t => {
  const { load } = await modules(t);
  const { room } = await mockRooms(t);
  const { RoomCrew, preloadCrew } = await load('lobbyCrew');
  const scene = room(), crew = new RoomCrew(), entries = [], bubbles = [];
  globalThis.innerWidth = 390;
  t.after(() => { delete globalThis.innerWidth; });
  Object.assign(scene, {
    game: {}, room: { id: 'lobby' }, flat() {},
    cameras: { main: { worldView: { x: 0, y: 0 }, zoom: 1 } },
    hud: { hidden: false, append(el) { el.classList = {toggle(){}}; bubbles.push(el); } },
    interact: { approaching: () => false, add: e => entries.push(e) },
  });
  preloadCrew(scene);
  const step = () => crew.update(scene, .05, {x:10,y:9.1}, []);
  const visible = () => bubbles.filter(b => !b.hidden);
  let first;
  for (let i = 0; i < 500; i++) {
    step();
    assert.ok(visible().length <= 1);
    if (visible().length) first ??= visible()[0];
    if (first && visible().length && visible()[0] !== first) break;
  }
  assert.equal(first, bubbles[1]);
  assert.equal(visible()[0], bubbles[2]);
  assert.ok(bubbles[1].textContent && bubbles[2].textContent);
  entries[1].use();
  step();
  assert.deepEqual(visible(), [bubbles[1]]);
  assert.match(bubbles[1].textContent, /Seal inspector/);
  crew.hide();
  assert.equal(visible().length, 0);
  scene.events.emit('shutdown');
});

test('a spectator on the rug cannot stall rounds, desk cover or conversation', async t => {
  const create = await newCommunity(t);
  for (const hz of [30,60]) {
    const c = create(), visitor = {x:9, y:6};
    const rooms = c.residents.map(() => new Set());
    let chats = 0, talking = false, cover = false;
    for (let i=0; i<1800*hz; i++) {
      c.step(1/hz, p => p.route.room === 'lobby' ? {visitor} : undefined);
      const speaking = c.residents.some(p => p.line);
      if (talking && !speaking) chats++;
      talking = speaking;
      for (const p of c.residents) {
        rooms[p.index].add(p.route.room);
        if (p.covering && p.activity === 'work' && p.arrived) cover = true;
        if (p.route.room !== 'lobby') continue;
        const {x,y} = p.route.position;
        assert.ok(!(x >= 12.6 && x <= 18.1 && y >= 4.6 && y <= 5.7));
      }
    }
    for (const p of c.residents) assert.deepEqual(rooms[p.index],
      new Set(p.route.assignment.route.map(s => s.room ?? 'lobby')));
    assert.ok(cover && chats > 0);
    t.diagnostic(hz + ' Hz, occupied junction, ' + chats + ' completed conversations');
  }
});

test('Isotope walks, sleeps, wakes for visitors and stays clear of fixtures', async t => {
  const {load} = await modules(t);
  const {CatRoutine} = await load('isotope');
  const cat = new CatRoutine(), frames = new Set();
  let woke = false;
  for (let i=0; i<3600; i++) {
    const before = {...cat};
    cat.tick(1/30);
    frames.add(cat.pose);
    assert.ok(cat.frame >= 0 && cat.frame < 160);
    assert.ok(Math.hypot(cat.x-before.x,cat.y-before.y) <= 2.55/30+1e-8);
    assert.ok(cat.x > 4.75 && cat.x < 12.6 && cat.y > 1 && cat.y < 11);
    if (!woke && cat.pose === 20) {
      cat.tick(1/30, {x:cat.x-.5, y:cat.y});
      assert.ok(cat.left && cat.pose < 8);
      woke = true;
    }
  }
  assert.ok(woke);
  assert.equal(frames.size,32);
});

test('traffic timeouts never override a shut door or deliberate player approach', async t => {
  const create = await newCommunity(t);
  for (const hold of [{blocked:true}, {approached:true}]) {
    const c = create(), r = c.residents[0].route, start = {...r.position};
    const visitor = {x:5.8, y:7.8};
    for (let i=0; i<400; i++) c.step(.05, () => ({...hold, visitor}));
    assert.deepEqual(r.position, start);
    for (let i=0; i<120; i++) c.step(.05, () => ({visitor}));
    assert.notDeepEqual(r.position, start);
  }
});


test('Isotope faces visitors in eight directions and the sheet has clear frame edges', async t => {
  const {load} = await modules(t);
  const {CatRoutine} = await load('isotope');
  const cat = new CatRoutine();
  const compass = [[1,1],[1,0],[1,-1],[0,-1],[-1,-1],[-1,0],[-1,1],[0,1]];
  for (const [i,[dx,dy]] of compass.entries()) {
    cat.tick(1/30, {x:cat.x+dx,y:cat.y+dy});
    assert.equal(Math.floor(cat.frame/32), Math.min(i,8-i));
    if (dx !== dy) assert.equal(cat.left, i > 4);
  }
  const {default: sharp} = await import('sharp');
  const {data,info} = await sharp('public/sprites/isotope.png').raw().toBuffer({resolveWithObject:true});
  assert.deepEqual([info.width,info.height,info.channels],[96*16,88*10,4]);
  const opaque = new Uint32Array(160);
  for (let y=0; y<info.height; y++) for (let x=0; x<info.width; x++) {
    const alpha = data[4*(y*info.width+x)+3];
    if (!(x%96) || x%96 === 95 || !(y%88) || y%88 === 87) assert.equal(alpha,0);
    if (alpha === 255) opaque[16*Math.floor(y/88)+Math.floor(x/96)]++;
  }
  assert.ok(opaque.every(n => n > 500));
});
