// Exercise the shared strip itself against a small document and a clock, without WebGL.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const req = createRequire(new URL('../../bunker/package.json',import.meta.url));
const {buildSync} = createRequire(req.resolve('vite'))('esbuild');
const {outputFiles:[{text}]} = buildSync({
  entryPoints:[fileURLToPath(new URL('../../bunker/src/net/morale.ts',import.meta.url))],
  bundle:true,write:false,format:'cjs',external:['../posters'],loader:{'.css':'empty'},
});

function setup() {
  class El extends EventTarget {
    style = {}; children = []; hidden = false; open = false; offsetWidth = 104; offsetHeight = 40;
    showModal() { this.open = true; }
    close() { this.open = false; }
    append(e) { e.parent = this; this.children.push(e); }
    prepend(e) { this.children.unshift(e); }
    remove() { this.parent.children = this.parent.children.filter(x => x !== this); }
    get lastChild() { return this.children.at(-1); }
    setAttribute(k,v) { this[k] = v; }
    focus() { this.focused = true; }
    click() { const e = new Event('click',{cancelable:true}); this.dispatchEvent(e); this.onclick?.(e); }
  }
  const window = new EventTarget(), document = Object.assign(new EventTarget(), {
    body:new El(), createElement:()=>new El(), querySelector:()=>null, querySelectorAll:()=>[],
  });
  const state = { now:0, panel:false, sent:[] }, m = {exports:{}};
  new Function('module','exports','require','window','document','performance','Image','innerWidth','innerHeight',text)(
    m,m.exports,()=>({isNoticeOpen:()=>state.panel}),window,document,{now:()=>state.now},El,1000,640);
  const figure = x => ({body:{x},hatY:230});
  const scene = {stripHeight:0,hud:new El(), room:{id:'lobby'}, game:{canvas:new El()}, figure:figure(850),
    releaseMovement(){ state.released = true; }, cameras:{main:{zoom:1,worldView:{x:0,y:0}}}, textures:{getBase64:k=>k}};
  const s = {room:'lobby', whole:true, line:1, self:'me', doris:{now:{at:'none'}},
    actors:new Map(), morale:c=>state.sent.push(c), cooldown:{remaining:()=>0}};
  const guests = new Map();
  for (const [i,id] of ['a','b','c','me','outside'].entries()) {
    s.actors.set(id,{id,kind:'human'}); guests.set(id,{here:true,figure:figure(130+250*i)});
  }
  const ui = new m.exports.Morale(scene,s), frame = () => ui.update(guests);
  frame();
  return {ui,s,frame,state,scene,window,guests,Morale:m.exports.Morale};
}

test('first three heads, no backlog, no offscreen bubble, timed expiry and tick', () => {
  const {ui,s,frame,state,guests} = setup();
  s.onMorale('outside','off');
  for (const id of ['a','b','c','me']) s.onMorale(id,id==='b'?'heart':'coffee');
  frame(); assert.equal(ui.notes.size,3); assert.match(ui.call.textContent,/✓/);
  assert.equal(ui.notes.get('a').el.textContent,'Coffee’s glowing too.');
  guests.get('a').figure.body.x += 20; frame();
  assert.equal(ui.notes.get('a').el.style.transform,'translate(98px,182px)');
  state.now = 1799; frame(); assert.equal(ui.notes.size,3);
  state.now = 1800; frame(); assert.deepEqual([...ui.notes.keys()],['a','c']);
  s.actors.delete('c'); frame(); assert.equal(ui.notes.size,1);
  state.now = 3000; frame(); assert.equal(ui.notes.size,0);
  ui.destroy(); assert.equal(s.onMorale,undefined);
});

test('quiet and restore only one, departure and reconnect reset the buttons', () => {
  const {ui,s,frame,state} = setup();
  s.onMorale('a','thanks'); frame();
  const choose = () => { ui.call.click(); ui.quiet.click(); frame(); assert.equal(ui.speakers.size,3); return ui.speakers.get('a').b; };
  choose().click(); assert.equal(ui.notes.size,0); assert.equal(ui.picker.open,false);
  s.onMorale('a','thanks'); s.onMorale('b','heart'); frame(); assert.deepEqual([...ui.notes.keys()],['b']);
  const restore = choose(); assert.match(restore['aria-label'],/Restore/); restore.click();
  s.onMorale('a','rad'); frame(); assert.ok(ui.notes.has('a'));
  choose().click(); s.actors.delete('a'); frame(); assert.equal(ui.muted.size,0);
  ui.call.click(); s.line++; frame(); assert.equal(ui.picker.open,false); assert.equal(ui.notes.size,0);
  assert.deepEqual(state.sent,[]);
});

test('strip cancels, never queues, releases movement and returns focus', () => {
  const {ui,s,frame,state,window,scene} = setup();
  ui.call.click(); assert.ok(state.released); assert.ok(ui.buttons.get('rad').focused); assert.ok(scene.stripHeight);
  window.dispatchEvent(Object.assign(new Event('keydown'),{key:'Escape'}));
  assert.equal(ui.picker.open,false); assert.ok(scene.game.canvas.focused);
  ui.call.click(); ui.picker.click(); assert.equal(ui.picker.open,false);
  ui.call.click(); state.panel = true; frame(); assert.equal(ui.picker.open,false);
  s.onMorale('a','thanks'); state.panel=false; frame(); assert.equal(ui.notes.size,0);
  for (const at of ['offered','talking']) {
    ui.call.click(); s.doris.now.at = at; frame(); assert.equal(ui.picker.open,false);
    s.doris.now.at='none'; frame();
  }
  ui.call.click(); s.between=true; frame(); s.between=false; frame(); assert.equal(ui.picker.open,false);
  ui.call.click(); ui.buttons.get('heart').click(); ui.buttons.get('heart').click();
  assert.deepEqual(state.sent,['heart']);
});

test('a line that is gone for a moment restores nobody; a new visit restores everybody', () => {
  const {ui,s,scene,guests,Morale} = setup(), quiet = new Set(), make = () => { const m = new Morale(scene,s,quiet); m.update(guests); return m; };
  ui.destroy(); let mine = make();
  mine.call.click(); mine.quiet.click(); mine.update(guests); mine.speakers.get('a').b.click(); assert.deepEqual([...quiet],['a']);
  mine.destroy(); s.line++; mine = make();
  s.onMorale('a','thanks'); s.onMorale('b','thanks'); mine.update(guests); assert.deepEqual([...mine.notes.keys()],['b']);
  s.line++; mine.update(guests); assert.deepEqual([...quiet],['a'],'nor a new line under it');
  s.self = 'c'; mine.update(guests); assert.equal(quiet.size,0);
});

test('the cat is as low as a cat: a word fits above him, not in his face', () => {
  // iso(0,0) is the corner of the picture, so `feet` below the hat of somebody in the middle of the screen.
  const at = (feet,kind) => { const {ui,s,frame,guests,scene} = setup(); s.actors.clear();
    s.actors.set('a',{id:'a',kind:'human'}); s.actors.set('x',{id:'x',kind,x:0,y:0});
    scene.cameras.main.worldView = {x:-500,y:-300}; guests.get('a').figure = {body:{x:0},hatY:-feet};
    s.onMorale('a','thanks'); frame(); return ui.notes.has('a'); };
  assert.equal(at(50,'pet'),true); assert.equal(at(5,'pet'),false); assert.equal(at(50,'staff'),false);
});
