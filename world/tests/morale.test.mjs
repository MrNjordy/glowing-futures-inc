import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { load, rooms, store } from './harness-more.mjs';
import { Hall, read } from './lines.mjs';
import { Page, Street } from './page.mjs';

const { codes, choices, Cooldown } = load('world/morale.js');
const hall = () => new Hall(new store.MemoryStore());
const all = t => t.heard.filter(m => m.type === 'morale');
const say = code => ({ type: 'morale', code });
const game = async (s, ms) => {
  for (let i = 0; i < ms; i += 100) { await new Promise(ok => setImmediate(ok)); s.go(100); }
};

test('exact menu, no words or actor supplied by a player', () => {
  assert.deepEqual(Object.values(choices), ['Glowing','Surprise','Lovely','Morning, shift!','Thanks, all.','Clocking off.','Still glowing.','Coffee’s glowing too.','Ceiling’s holding.']);
  const valid = { ...say('rad'), visit: 1, seq: 2 };
  for (const code of codes) assert.ok(read(JSON.stringify({ ...valid, code })));
  for (const patch of [{id:'doris'}, {room:'mine'}, {text:'hello'}, {code:'hello'}, {code:'constructor'}, {code:['rad']}, {code:null}, {type:'emote'}, {visit:0}, {seq:1.5}])
    assert.equal(read(JSON.stringify({ ...valid, ...patch })), undefined);
});

test('visitor and employee see each other once in both directions, only on this visit', async () => {
  const s = new Street(new store.MemoryStore()), a = new Page(s, 'alice'), b = new Page(s), away = new Page(s, 'bob');
  await game(s, 1200);
  const trip = away.travel('mine'); await game(s, 500); await trip;
  for (const p of [a,b,away]) { p.seen = []; p.session.onMorale = (id, code) => p.seen.push([id, code]); }
  const want = [];
  for (const code of codes) {
    for (const p of [a,b]) { p.session.morale(code); want.push([p.session.self, code]); }
    await game(s, 5400);
    for (const p of [a,b]) assert.deepEqual(p.seen, want);
    assert.deepEqual(away.seen, []);
  }
  const late = new Page(s); await game(s, 700);
  assert.ok(!late.heard.some(t => t.includes('"morale"')));
  const before = b.heard.length; b.wire.cut(); await game(s, 5000);
  assert.equal(b.session.phase, 'here'); assert.ok(!b.heard.slice(before).some(t => t.includes('"morale"')));
  assert.doesNotMatch(JSON.stringify([s.log,s.store.load(),s.world.frame('lobby')]), /"type":"morale"|ceiling|Morning, shift!/);
});

test('time boundaries, duplicate, stale, across rooms and fresh after leave', () => {
  const c = new Cooldown(); c.mark('rad', 20);
  for (const [code, end] of [['rad',30020],['heart',5020]]) {
    assert.equal(c.remaining(code,end-1),1); assert.equal(c.remaining(code,end),0);
  }
  const h = hall(), p = h.tab('alice').in(), b = h.tab().in();
  p.ask(say('rad')); const start = h.t;
  const duplicate = p.seq; p.ask({...say('heart'),seq:duplicate}); assert.equal(p.answer(duplicate).why,'repeated');
  assert.equal(p.ask({...say('heart'),visit:p.visit+1}).why,'elsewhere');
  h.run(4900 - (h.t-start) - 100); assert.equal(p.ask(say('heart')).why,'too-fast');
  assert.equal(all(b).length,1); p.ask(say('heart')); assert.equal(all(b).length,2);
  p.ask({type:'travel',to:'mine'}); assert.equal(p.room,'mine');
  assert.equal(p.ask(say('coffee')).why,'too-fast');
  h.run(29800 - (h.t-start)); assert.equal(p.ask(say('rad')).why,'too-fast');
  p.ask(say('rad')); assert.equal(all(p).length,3); assert.equal(all(b).length,2);
  p.raw({type:'leave'}); h.pass();
  const next = h.tab('alice').in(); next.ask(say('rad')); assert.equal(all(next).length,1);
});

test('sixteen together by the same door, one public event each, movement still works', () => {
  const h = hall(), people = Array.from({length:16}, (_,i) => h.tab(i ? undefined : 'alice').in());
  const door = rooms.linksOf('lobby')[0], at = rooms.atDoor(rooms.ROOMS.lobby, door.door, -0.9);
  for (const p of people) p.walk(at.x,at.y);
  for (const p of people) p.post(say('coffee'));
  h.pass();
  for (const p of people) {
    assert.deepEqual(all(p),people.map(sender => ({type:'morale',room:'lobby',id:sender.self,visit:p.visit,code:'coffee'})));
    p.post(say('bang')).move(p.x,p.y);
  }
  h.run(500);
  for (const p of people) { assert.equal(all(p).length,16); assert.equal(p.moved,p.seq); }
});

test('overlapping hats, staff obstruction and quiet targets on small screens', () => {
  const req = createRequire(new URL('../../bunker/package.json',import.meta.url));
  const {buildSync} = createRequire(req.resolve('vite'))('esbuild');
  const m = {exports:{}};
  new Function('module',buildSync({entryPoints:[fileURLToPath(new URL('../../bunker/src/net/placement.ts',import.meta.url))],bundle:true,write:false,format:'cjs'}).outputFiles[0].text)(m);
  const {above,speaker} = m.exports;
  for (const [w,h] of [[320,500],[568,250],[1200,740]]) {
    const hat = {x:w/2,y:h/2}, blocks = [{...hat,width:40,height:40}];
    const first = above(hat,100,32,blocks,w,h); assert.equal(first.rise,0);
    assert.equal(above(hat,100,32,[...blocks,first],w,h),undefined);
    assert.equal(above({...hat,y:1},100,32,blocks,w,h),undefined);
    for (let i=0;i<15;i++) { const b = speaker(hat,blocks,w,h); assert.ok(b); blocks.push(b); }
  }
});
