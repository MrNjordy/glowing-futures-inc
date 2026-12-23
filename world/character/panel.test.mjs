// Exercise the actual shared panel and Talk together, with a small stand-in for the page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

function panel() {
  const req = createRequire(new URL('../../bunker/package.json', import.meta.url));
  const { buildSync } = createRequire(req.resolve('vite'))('esbuild');
  const { outputFiles } = buildSync({
    stdin: { resolveDir: fileURLToPath(new URL('../../bunker/src/', import.meta.url)),
      contents: "export * from './dorisChat'; export * from './net/seam'; export * from './net/talk';" },
    bundle: true, write: false, format: 'cjs', loader: { '.css': 'empty' },
    external: ['./sound', './dorisConversation'],
  });
  const m = { exports: {} };
  new Function('module','exports','require',outputFiles[0].text)(m,m.exports,() => ({
    conversation() { throw Error('Local conversation in shared play'); },
  }));
  return m.exports;
}

class Element extends EventTarget {
  children = [];
  parts = {};
  style = { setProperty() {} };
  classList = { toggle() {}, contains() { return false; } };
  setAttribute() {}
  focus() {}
  append(child) { this.children.push(child); child.parent = this; }
  remove() { if (this.parent) this.parent.children = this.parent.children.filter(c => c !== this); }
  querySelector(k) { return this.parts[k] ??= new Element(); }
  querySelectorAll() { return []; }
  showModal() {}
  close() { this.onclose?.(); }
}

test('private desk controls, hold, retry, last word and cleanup without the solo conversation', async t => {
  const { share, Talk, chatShot, openChat } = panel();
  const win = globalThis.window = new EventTarget();
  win.matchMedia = () => ({ matches: true });
  globalThis.innerHeight = 600;
  const body = new Element();
  globalThis.document = { body, documentElement: new Element(), createElement: () => new Element() };
  t.after(() => { delete globalThis.window; delete globalThis.document; delete globalThis.innerHeight; });
  const scene = { hud: {}, input: {}, life: new AbortController().signal, sys: {events: new EventEmitter()} };
  const sent = [], talk = new Talk({ send: m => sent.push(m), now: () => performance.now(), act: () => 'act' });
  share({ doris: talk, chat: f => talk.chat(f) });
  const frame = () => { chatShot(scene); return body.children.at(-1); };
  const hear = (type, fields) => { talk.hear({ type: 'talk.' + type, ...fields }); return frame(); };
  const buttons = () => frame().parts.footer.children.filter(x => x.onclick);
  const press = label => buttons().find(b => b.textContent === label).onclick();
  openChat(scene,'wrong',{x:3,y:8});
  assert.equal(body.children.length,0);
  assert.match(hear('place',{place:2}).parts.section.textContent,/2/);
  press('Leave line');
  assert.equal(sent.at(-1).type,'talk.leave');
  hear('closed',{conv:0,why:'done'});
  hear('offer',{offer:1,kind:'back',ms:10000});
  frame().onkeydown({key:'Escape',preventDefault(){},stopPropagation(){}});
  assert.equal(sent.at(-1).type,'talk.pass');
  hear('closed',{conv:0,why:'done'});
  hear('offer',{offer:2,kind:'turn',ms:10000});
  press('Talk now');
  assert.equal(sent.at(-1).offer,2);
  hear('grant',{conv:3,line:'Hello'});
  openChat(scene,talk.first,{x:3,y:8});
  const dialog = frame();
  dialog.parts.input.value = 'a question';
  dialog.parts.form.onsubmit(new Event('submit'));
  talk.down();
  assert.match(frame().parts.section.textContent,/Please hold/);
  assert.equal(buttons().length,0);
  talk.back();
  hear('resumed',{conv:3,turn:1,retry:1});
  await Promise.resolve();
  press('Retry');
  assert.equal(sent.at(-1).retry,1);
  hear('stalled',{conv:3,turn:2});
  await Promise.resolve();
  assert.match(frame().parts.section.textContent,/went quiet/);
  press('Retry');
  hear('reply',{conv:3,turn:3,line:'Written answer'});
  await Promise.resolve();
  assert.deepEqual(dialog.parts.section.children.map(p=>p.textContent),['Hello','a question','Written answer']);
  const end = hear('closed',{conv:3,why:'turn',line:'Good afternoon.'});
  assert.equal(body.children.length,1);
  assert.equal(end.parts.section.textContent,'Good afternoon.');
  press('Done');
  assert.equal(frame(),undefined);
  hear('grant',{conv:4,line:'Hello'});
  openChat(scene,talk.first,{x:3,y:8});
  const fresh = frame();
  assert.equal(fresh.parts.section.children.length,1);
  fresh.parts.input.value = 'another question';
  fresh.parts.form.onsubmit(new Event('submit'));
  hear('reply',{conv:4,turn:1,line:'Goodbye.'});
  await Promise.resolve();
  assert.equal(hear('closed',{conv:4,why:'no'}).parts.section.textContent,'Goodbye.');
  press('Done');
  assert.equal(scene.sys.events.listenerCount('sleep'),0);
});
