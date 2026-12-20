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
    events: new EventEmitter(), textures, load: { image: k => keys.add(k) },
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
  for (const file of ['shift-c', 'stride', 'crew-standard', 'crew-utility', 'crew-lab', 'crew-dress']) {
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
  assert.equal(keys.size, 5);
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
  step(240);
  entries.forEach((e,i) => {
    assert.equal(bubbles[i].hidden, true);
    assert.notDeepEqual(e.spot(), previous[i]);
  });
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
  next.update(west,.05,{x:1,y:1},[]);
  const arrived = people.find(e => e.name === kit.name);
  assert(arrived?.available());
  assert.equal(kit.available(), false);
  assert.equal(arrived.spot(), kit.spot());
  for (let i=0; i<300; i++) next.update(west,.05,{x:1,y:0},[]);
  assert.equal(arrived.available(), false);
  west.events.emit('shutdown');
  scene.events.emit('shutdown');
  assert.equal(keys.size, 0);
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
