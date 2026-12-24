// Two page handlers, one cookie. Separate response delivery from server processing.
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import ts from '../../bunker/node_modules/typescript/lib/typescript.js';
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const page = read('../../website/bunker-entrance.js'), server = read('../server/node.ts');
const source = server.slice(server.indexOf('const ASKS'), server.indexOf('\n}', server.indexOf('async function answer(')) + 2);
const answer = runInNewContext(ts.transpile(source, { target: ts.ScriptTarget.ES2022 }) + '\nanswer', { walletFrom: w => w });
const a = '0x' + 'a'.repeat(40), b = '0x' + 'b'.repeat(40);
const tick = () => new Promise(resolve => setImmediate(resolve));
function browser(locks) {
  const live = new Map([['A', a], ['B', b]]), messages = [];
  const state = { cookie: 'A', live, messages, posts: [] };
  const tickets = { wallet: key => live.get(key), signOut: key => live.delete(key), challenge: () => ({}),
    signIn: (_, sig, site, key) => { live.delete(key); return { pass: 'B', wallet: b }; } };
  async function fetch(path, { body }) {
    state.posts.push(path);
    const [status, value, cookie] = await answer(tickets, {}, path, JSON.parse(body), '', state.cookie);
    if (path === state.delay) await new Promise(ok => { state.release = ok; });
    if (cookie !== undefined) state.cookie = cookie;
    return { ok: status === 200, json: async () => value };
  }
  const context = { fetch, navigator: { locks }, AbortSignal, pending: new Set(), account: b,
    window: { GFWallet: { sign: async () => '0x' + 'ab'.repeat(65) } }, nap: () => new Promise(() => {}),
    tellBusy() {}, closeDesk() {}, hush() {}, tell() {}, toShared: m => messages.push(m) };
  const handlers = runInNewContext(page.slice(page.indexOf('const SIGN ='), page.indexOf('let vault =')) +
    'function signedInAs(w){pass=w} pass=initial; atDoor=true; ({sign,signOut,noticePressed,view:()=>pass})', { ...context, initial: a });
  return Object.assign(state, handlers);
}
test('Look around cancels even in the lock queue', async () => {
  let release;
  const x = browser({request: (_, f) => new Promise(ok => { release = () => ok(f()); })});
  const done = x.sign('in'); await tick(); x.noticePressed('look'); release(); await done;
  assert.ok(!x.posts.includes('/sign-in')); assert.equal(x.cookie, 'A'); assert.ok(x.live.has('A'));
});
test('after dispatch the door waits for the result', async () => {
  const x = browser(); x.delay = '/sign-in';
  const done = x.sign('in'); await tick(); x.noticePressed('look'); x.release(); await done;
  assert.equal(x.messages.some(m => m.id === 'look'), false); assert.equal(x.messages.at(-1).type, 'entered');
});
for (const locks of [undefined, {request: (_, f) => f()}]) test('stale desk, locks ' + !!locks, async () => {
  const x = browser(locks); x.cookie = 'B'; await x.signOut();
  assert.ok(x.live.has('B')); assert.equal(x.view(), b); assert.equal(x.messages.at(-1).type, 'entered');
});
test('late sign-out cannot clear a newer pass without locks', async () => {
  const x = browser(); x.delay = '/sign-out'; const done = x.signOut(); await tick();
  x.cookie = 'B'; x.release(); await done;
  assert.equal(x.cookie, 'B'); assert.ok(!x.live.has('A')); assert.equal(x.view(), b);
});
