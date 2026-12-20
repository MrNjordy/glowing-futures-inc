// Run from bunker after npm run build. No browser, network or user saves needed.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { webcrypto } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { createServer } from 'vite';

test('recover valid employees and preserve unreadable records on save and removal', async () => {
  globalThis.location = { pathname: '/creator.html', search: '' };
  globalThis.crypto ??= webcrypto;
  const vite = await createServer({
    configFile: false,
    server: { middlewareMode: true, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  try {
    const { fresh, rosterKey } = await vite.ssrLoadModule('/src/employee.ts');
    const { readRoster, updateRoster } = await vite.ssrLoadModule('/src/roster.ts');
    let raw = null;
    const storage = {
      getItem(key) { assert.equal(key, rosterKey); return raw; },
      setItem(key, value) { assert.equal(key, rosterKey); raw = value; },
    };
    const first = { ...fresh(), name: 'Lee' };
    const second = { ...fresh(), name: 'Jo' };
    const unknown = [{ ...fresh(), name: 'Sam', version: 2 }, null, { traits: {} }];
    assert.deepEqual(readRoster(storage).employees, []);
    raw = JSON.stringify([first, ...unknown]);
    assert.deepEqual(readRoster(storage).employees, [first]);
    updateRoster(storage, second.id, second);
    assert.deepEqual(JSON.parse(raw), [second, first, ...unknown]);
    const renamed = { ...first, name: 'Kit' };
    updateRoster(storage, first.id, renamed);
    assert.deepEqual(JSON.parse(raw), [renamed, second, ...unknown]);
    updateRoster(storage, second.id);
    assert.deepEqual(JSON.parse(raw), [renamed, ...unknown]);
    for (const malformed of ['[', '', 'null', '{}']) {
      raw = malformed;
      assert.throws(() => updateRoster(storage, second.id, second));
      assert.throws(() => updateRoster(storage, first.id));
      assert.equal(raw, malformed);
    }
  } finally {
    await vite.close();
  }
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
