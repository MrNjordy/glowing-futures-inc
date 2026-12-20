// Run from bunker after npm run build. No browser, network or user saves needed.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { webcrypto } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { createServer } from 'vite';

async function modules(t) {
  globalThis.location = { pathname: '/creator.html', search: '' };
  globalThis.crypto ??= webcrypto;
  const vite = await createServer({
    configFile: false, ssr: { noExternal: ['phaser'] },
    server: { middlewareMode: true, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
    plugins: [{
      name: 'employee-test-scene',
      enforce: 'pre',
      resolveId(id) {
        if (['phaser', './draw', './decor', './localArt'].includes(id)) return '\0mock:' + id;
      },
      load(id) {
        if (id.startsWith('\0mock:')) return `
          export const KEEP = new Set(), C = { gold: '#ffc055' }, useLocalArt = false;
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

test('three employees share matching textures across rooms with independent movement and emotes', async t => {
  const { load, fresh } = await modules(t);
  const { bodyKey, headKey } = await load('appearance');
  const { buildDweller, Dweller, DIRS, preloadEmployee } = await load('dweller');
  const { EventEmitter } = await import('node:events');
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
