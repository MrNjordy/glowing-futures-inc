// Run after npm run build. Real worker output, mock Web Audio clock and page.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readdirSync, readFileSync } from 'node:fs';
import { build } from 'esbuild';

test('three GFR masters render to finite, level-matched mono without clipping', async () => {
  const files = readdirSync('dist/assets').filter(x=>x.startsWith('gfr.worker-'));
  assert.equal(files.length,1);
  const lengths=[];
  globalThis.self={postMessage({samples,rate}) {
    let peak=0, power=0;
    for (const s of samples) { peak=Math.max(peak,Math.abs(s)); power+=s*s; }
    const rms=Math.sqrt(power/samples.length);
    assert.ok(peak<.95 && peak>.2 && Math.abs(rms-.15)<.001);
    lengths.push(Math.round(samples.length/rate));
  }};
  await import('../dist/assets/'+files[0]);
  for (let data=0; data<3; data++) self.onmessage({data});
  assert.deepEqual(lengths,[52,76,98]);
});

test('one broadcast across rooms, independent levels, hidden page and Lobby, West, Pension, Vault, Hydroponics, Mine, Reactor and tunnel cues', async () => {
  const elements={}, saved=new Map(), frames=[], workers=[], contexts=[], sources=[], gains=[];
  globalThis.window=Object.assign(new EventTarget(),{setTimeout,clearTimeout});
  const recording=readdirSync('dist/assets').find(name=>/^radio-.*[.]mp3$/.test(name));
  const mp3=readFileSync('dist/assets/'+recording);
  assert.ok(mp3.equals(readFileSync('../website/assets/radio.mp3')));
  let downloads=0;
  globalThis.fetch=async url=>{
    assert.ok(url.pathname.endsWith('/website/assets/radio.mp3'));
    downloads++;
    return {ok:downloads===1,arrayBuffer:async()=>mp3};
  };
  const settle=()=>new Promise(resolve=>setImmediate(resolve));
  globalThis.document=Object.assign(new EventTarget(),{
    getElementById(id) { return elements[id]??=Object.assign(new EventTarget(),{setAttribute(){}}); }
  });
  globalThis.localStorage={getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)};
  globalThis.requestAnimationFrame=fn=>frames.push(fn);
  globalThis.Worker=class {
    queue=[];
    constructor(){ workers.push(this); }
    postMessage(n){this.queue.push(n);}
    deliver(){this.onmessage({data:{rate:22050,samples:new Float32Array(22050)}});}
  };
  const param=()=>({
    cancelScheduledValues(){},
    setTargetAtTime(v){assert.ok(Number.isFinite(v));this.value=v;},
    setValueAtTime(v){this.value=v;},
    linearRampToValueAtTime(v){this.value=v;},
    exponentialRampToValueAtTime(v){assert.ok(v>0);this.value=v;}
  });
  const node=()=>({connect:n=>n,disconnect(){}});
  function source(){
    const s={...node(),start(t){this.at=t??0;},stop(t){this.stopAt=t;}};
    sources.push(s); return s;
  }
  globalThis.AudioContext=class {
    state='running'; currentTime=0; sampleRate=44100; destination=node();
    constructor(){contexts.push(this);}
    async suspend(){this.state='suspended';}
    async resume(){this.state='running';}
    createBuffer(_,n,rate){return {duration:n/rate,getChannelData:()=>new Float32Array(n)};}
    async decodeAudioData(bytes){assert.equal(bytes,mp3);return this.createBuffer(1,88000,1000);}
    createBufferSource(){return source();}
    createOscillator(){return Object.assign(source(),{frequency:param(),detune:param()});}
    createBiquadFilter(){return {...node(),frequency:param(),Q:param()};}
    createStereoPanner(){return {...node(),pan:param()};}
    createDelay(){return {...node(),delayTime:param()};}
    createWaveShaper(){return node();}
    createGain(){const gain=param();gains.push(gain);return {...node(),gain};}
  };
  const bundle=await build({stdin:{contents:"export * from './src/sound'; export * from './src/barMusic'; export * from './src/barAudio'",resolveDir:process.cwd()},define:{'import.meta.url':JSON.stringify(import.meta.url)},write:false,bundle:true,format:'esm'});
  const s=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
  const fire=(target,name)=>target.dispatchEvent(new Event(name));
  const life={}, pos={x:2,y:2};
  s.setupSound(true);
  s.enterSound('lobby',life);
  fire(window,'pointerdown');
  assert.equal(contexts.length,0);
  while(frames.length) frames.shift()();
  assert.equal(contexts.length,1);   // on from the start, once the room is up
  assert.ok(s.audio());
  const a=contexts[0], w=workers[0];
  const curve=s.masterOutput(a).curve;
  assert.equal(curve[2048],0);
  assert.equal(curve[2304],.375);
  for (let i=0;i<curve.length;i++) {
    assert.ok(Math.abs(curve[i])<=.88);
    assert.equal(curve[i]+curve[curve.length-1-i],0);
    if (i) assert.ok(curve[i]>=curve[i-1]);
  }
  assert.equal(saved.get('bunker-sound'),undefined);
  assert.equal(downloads,0);
  w.deliver(); await settle();
  assert.equal(downloads,1);
  assert.deepEqual(sources.map(src=>src.at),[0,6]);
  s.listen('lobby',pos,false,false);
  const normal=gains[2].value;
  a.currentTime=.2; s.listen('lobby',pos,true,false);
  assert.ok(gains[2].value<normal*.3);
  const checkMusic=expected=>assert.ok(Math.abs(gains[1].value-expected)<1e-9);
  checkMusic(.09248);
  for (const [level,gain] of [[100,.2],[68,.09248],[50,.05],[10,.002],[5,.0005],[1,.00002],[0,0]]) {
    elements.music.value=String(level); fire(elements.music,'input');
    checkMusic(gain);
    assert.equal(gains[0].value,.85);
    assert.equal(saved.get('bunker-music'),String(level));
  }
  assert.equal(gains[1].value,0); assert.equal(gains[0].value,.85);
  elements.environment.value='34'; fire(elements.environment,'input');
  assert.equal(gains[0].value,.34);
  const hall=s.lobbySound(), before=sources.length;
  hall.gate(0,.01,10); hall.gate(.01,0,10);
  hall.bottle(); hall.television(2,true); hall.steam(0,3); hall.paper(); hall.relay(); hall.flicker();
  assert.ok(sources.length>before+20);
  assert.ok(sources.slice(before).every(n=>n.stopAt>n.at));
  for (let i=0;i<5;i++) {
    s.enterSound('west',{});
    assert.equal(s.lobbySound(),undefined);
    s.listen('west',{x:6,y:1.5},false,false);
    const west=s.corridorSound(), count=sources.length;
    west.glass(1); west.glass(2); west.glass(3);
    west.knock(); west.bubble(0); west.drink(); west.flicker();
    west.lift(127,false); west.mix(); west.brake(); west.lift(127,true);
    assert.ok(sources.length>count+20);
    assert.ok(sources.slice(count).every(n=>n.stopAt>n.at));
    s.enterSound('pension',{});
    s.listen('pension',pos,false,false);
    const office=s.pensionSound(), vent=sources.at(-1), idle=sources.length;
    a.currentTime+=.1;
    s.listen('pension',pos,false,false);
    assert.equal(sources.length,idle);
    for (const y of [3,5.6,8]) {
      for (const x of [7,7.3,7.6,7.9]) office.move(x,y,false);
    }
    assert.equal(sources.length,idle+7);
    for (const y of [.42,8]) {
      office.move(8,y,true); office.move(8,y,false);
    }
    office.tea(); office.paper(.5,8);
    const once=sources.length;
    office.tea(); office.paper(.5,8);
    assert.equal(sources.length,once);
    office.pin(false); office.pin(true); office.outage();
    assert.equal(sources.length,once+9);
    assert.ok(sources.slice(idle).every(n=>n.stopAt>n.at));
    const visit={};
    s.enterSound('vault',visit);
    assert.equal(s.pensionSound(),undefined);
    assert.ok(vent.stopAt>a.currentTime);
    s.listen('vault',pos,false,false);
    const vault=s.vaultSound(), hum=sources.at(-1), quiet=sources.length;
    assert.equal(hum.frequency.value,100);
    assert.equal(gains[2].value,0);
    s.listen('vault',pos,false,false);
    assert.equal(sources.length,quiet);
    for (const x of [2.3,2.6,2.9]) vault.move(x,2,false);
    assert.equal(sources.length,quiet+5);
    vault.move(3,2,true); vault.move(3,2,false);
    assert.equal(sources.length,quiet+9);
    vault.exhibit(i+1,3,2); vault.desk(); vault.caps();
    const heard=sources.length;
    assert.ok(heard>=quiet+14);
    vault.exhibit(i+1,3,2); vault.desk(); vault.caps();
    assert.equal(sources.length,heard);
    vault.box(4,true); vault.box(4,false);
    for (const cue of ['wake','wrong','locked','reset','unlock','X','O','draw']) {
      const n=sources.length;
      vault.terminal(cue);
      assert.ok(sources.length>n);
    }
    assert.ok(sources.slice(quiet).every(n=>n.stopAt>n.at));
    elements.environment.value='0'; fire(elements.environment,'input');
    assert.equal(gains[0].value,0);
    elements.music.value='68'; fire(elements.music,'input');
    checkMusic(.09248); assert.equal(gains[0].value,0);
    elements.environment.value='85'; fire(elements.environment,'input');
    assert.equal(gains[0].value,.85);
    if (i===0) {
      fire(elements.sound,'click');
      assert.equal(s.vaultSound(),undefined);
      assert.ok(hum.stopAt>a.currentTime);
      const muted=sources.length;
      s.listen('vault',pos,false,false);
      assert.equal(sources.length,muted);
      fire(elements.sound,'click');
      s.listen('vault',pos,false,false);
    }
    const finalHum=i===0?sources.at(-1):hum;
    s.enterSound('pension',{});
    s.leaveSound(visit);
    s.listen('pension',pos,false,false);
    assert.ok(s.pensionSound());
    assert.ok(gains[2].value>0);
    assert.equal(s.vaultSound(),undefined);
    assert.ok(finalHum.stopAt>a.currentTime);
    s.enterSound('lobby',life);
    assert.equal(s.corridorSound(),undefined);
    s.listen('lobby',pos,false,false);
  }
  sources[0].onended(); sources[1].onended();
  assert.deepEqual(w.queue,[0,1]);
  w.deliver(); w.deliver();
  const [third,fourth]=sources.slice(-2);
  assert.deepEqual([third.at,fourth.at],[99,105]);
  third.onended(); w.deliver(); fourth.onended();
  await settle(); // the website recording fails on its second request
  assert.equal(downloads,2);
  assert.deepEqual(w.queue,[0,1,2,0,1]);
  assert.equal(sources.at(-1).at,111);
  document.hidden=true; fire(document,'visibilitychange');
  assert.equal(a.state,'suspended'); assert.equal(s.audio(),null);
  document.hidden=false; fire(document,'visibilitychange');
  assert.equal(a.state,'running');
  s.restSound(true); assert.equal(a.state,'suspended');
  s.restSound(false); assert.equal(a.state,'running');
  fire(elements.sound,'click'); assert.equal(s.audio(),null); assert.equal(saved.get('bunker-sound'),'off');
  fire(elements.sound,'click'); assert.equal(s.audio(),a);
  s.enterSound('vault',life);
  const sit=(seconds,seated=true)=>{
    a.currentTime+=seconds;
    s.listen('vault',{x:8,y:9.6},false,seated);
  };
  sit(0); sit(29.9);
  let n=sources.length;
  sit(.2); assert.equal(sources.length,n+4);
  sit(4); assert.equal(sources.length,n+6);
  sit(60); assert.equal(sources.length,n+6);
  s.enterSound('vault',{});
  sit(0); sit(31); sit(1,false);
  n=sources.length;
  sit(5,false); assert.equal(sources.length,n);
  const vault=s.vaultSound();
  vault.move(6.4,4.7,false);
  n=sources.length;
  for (const dt of [1,3,5]) { a.currentTime+=dt; vault.move(6.4,4.7,false); }
  assert.equal(sources.length,n+3);
  const random=Math.random;
  try {
    for (const chance of [.1,.15]) {
      Math.random=()=>chance;
      vault.box(3.8,false);
      n=sources.length;
      a.currentTime+=3; vault.move(3.8,1,false);
      assert.equal(sources.length,n);
      a.currentTime+=1; vault.move(3.8,1,false);
      assert.equal(sources.length,n+(chance<.15?3:0));
    }
  } finally { Math.random=random; }
  for (const exit of ['rail','cooling','rail','cooling']) {
    s.enterSound('hydroponics',life);
    const here=(x=5.2,y=6.7,sitting=false)=>{
      a.currentTime+=.1;
      s.listen('hydroponics',{x,y},false,sitting);
    };
    const first=sources.length;
    here();
    const loops=sources.slice(first);
    const farm=s.hydroSound(), chatter=gains.at(-1);
    assert.ok(chatter.value>0);
    farm.film('stuck'); farm.transition('stuck'); here();
    assert.equal(chatter.value,0);
    farm.transition('burn');
    fire(elements.sound,'click');
    assert.equal(s.hydroSound(),undefined);
    assert.ok(loops.every(src=>src.stopAt<=a.currentTime+.32));
    fire(elements.sound,'click');
    here(); farm.film('white'); here();
    assert.equal(gains.at(-1).value,0);
    farm.tap(true); farm.transition('leader'); farm.film('leader'); farm.count(); here();
    assert.ok(gains.at(-1).value>0);
    n=sources.length;
    here(3.6,6.5,true); here(3.6,6.5,true); here(3.6,6.5,false);
    assert.equal(sources.length,n+4);
    farm.drip(8.6,1.4); farm.garden(true); farm.fold(); farm.garden(false);
    farm.sneeze(13,.6); farm.steam(8.9); farm.lamp(6,3); farm.leaf(4);
    farm.praise(); farm.mushrooms(); farm.bear();
    s.enterSound(exit,{});
    assert.equal(s.hydroSound(),undefined);
    assert.ok(sources.slice(first).every(src=>Number.isFinite(src.stopAt)));
  }
  for (const pause of ['master','hidden','rest','exit']) {
    s.enterSound('mine',life);
    const here=(x=7,y=4,seated=false)=>{
      a.currentTime+=.1;
      s.listen('mine',{x,y},false,seated);
    };
    const first=sources.length;
    here();
    const shaft=s.mineSound(), belt=gains.at(-1);
    assert.equal(belt.value,0);
    shaft.drive(1.5,true,false); here();
    assert.ok(belt.value>0);
    shaft.drive(.15,false,true); here();
    assert.equal(belt.value,0);
    n=sources.length;
    here(1,5,true); here(1,5,true); here(1,5,false);
    assert.equal(sources.length,n+6);
    for (const [x,y,count] of [[8,8,3],[6,5.6,3],[5,9.95,4]]) {
      here(x,y);
      n=sources.length;
      for (let i=1;i<=3;i++) here(x+.3*i,y);
      assert.equal(sources.length,n+count);
    }
    shaft.crank(); shaft.accept(); shaft.reject(); shaft.bear();
    shaft.glass(); shaft.land(); shaft.scale(); shaft.lever();
    shaft.bottle(true); shaft.bottle(false); shaft.lamp(6,8);
    shaft.dig(13,8); shaft.cap(7,4); shaft.cough(); shaft.steam();
    elements.environment.value='0'; fire(elements.environment,'input');
    assert.equal(gains[0].value,0);
    elements.environment.value='85'; fire(elements.environment,'input');
    if (pause==='master') fire(elements.sound,'click');
    if (pause==='hidden') { document.hidden=true; fire(document,'visibilitychange'); }
    if (pause==='rest') s.restSound(true);
    if (pause==='exit') s.leaveSound(life);
    assert.equal(s.mineSound(),undefined);
    assert.ok(sources.slice(first).every(src=>Number.isFinite(src.stopAt)));
    if (pause==='master') fire(elements.sound,'click');
    if (pause==='hidden') { document.hidden=false; fire(document,'visibilitychange'); }
    if (pause==='rest') s.restSound(false);
    if (pause!=='exit') {
      here(); assert.equal(gains.at(-1).value,0);
      s.enterSound('rail',{});
      assert.equal(s.mineSound(),undefined);
      assert.ok(sources.slice(first).every(src=>Number.isFinite(src.stopAt)));
    }
  }
  for (const pause of ['master','hidden','rest','exit']) {
    s.enterSound('reactor',life);
    const here=(x=7,y=4,seated=false)=>{
      a.currentTime+=.1;
      s.listen('reactor',{x,y},false,seated);
    };
    const first=sources.length;
    here();
    const room=s.reactorSound(), winch=gains.at(-1);
    room.pat(); room.bubble(.13);
    const cues={tea:6,bow:2,bird:10,hand:9,suit:8,wash:7,crane:4,steam:1,swim:1,dim:0,knock:4};
    for (const [key,count] of Object.entries(cues)) {
      for (const fps of [15,30,60]) {
        const before=sources.length;
        for (let frame=0;frame<7*fps;frame++) room.cross(key,frame/fps,(frame+1)/fps);
        const added=sources.length-before;
        assert.equal(added,count,key);
      }
    }
    room.motion(1,.5,.7,new Map([['wash',1],['crane',1],['steam',1],['swim',3]]));
    here(); assert.ok(winch.value>0);
    room.motion(0,0,0,new Map()); here(); assert.equal(winch.value,0);
    for (const [u,v,count] of [[1,5.5,3],[2,8,4]]) {
      here(u,v);
      const before=sources.length;
      for (let k=1;k<=3;k++) here(u+k*.31,v);
      assert.equal(sources.length-before,count);
    }
    const before=sources.length;
    here(1,10,true); here(1,10,true); here(1,10,false);
    assert.equal(sources.length-before,4);
    elements.environment.value='0'; fire(elements.environment,'input');
    assert.equal(gains[0].value,0);
    elements.environment.value='85'; fire(elements.environment,'input');
    if (pause==='master') fire(elements.sound,'click');
    if (pause==='hidden') { document.hidden=true; fire(document,'visibilitychange'); }
    if (pause==='rest') s.restSound(true);
    if (pause==='exit') s.leaveSound(life);
    assert.equal(s.reactorSound(),undefined);
    assert.ok(sources.slice(first).every(src=>Number.isFinite(src.stopAt)));
    if (pause==='master') fire(elements.sound,'click');
    if (pause==='hidden') { document.hidden=false; fire(document,'visibilitychange'); }
    if (pause==='rest') s.restSound(false);
    if (pause!=='exit') {
      here(); assert.equal(gains.at(-1).value,0);
      s.enterSound('rail',{});
      assert.equal(s.reactorSound(),undefined);
      assert.ok(sources.slice(first).every(src=>Number.isFinite(src.stopAt)));
    }
  }
  for (const id of ['rail','cooling']) for (const pause of ['master','hidden','rest','exit']) {
    const rail=id==='rail', other=rail?'cooling':'rail';
    s.enterSound(id,life);
    const here=(x=4,seated=false)=>{
      a.currentTime+=.1;
      s.listen(id,{x,y:1.5},false,seated);
    };
    const first=sources.length;
    here();
    const room=s.tunnelSound(id), moving=gains.at(-1);
    assert.equal(s.tunnelSound(other),undefined);
    const cues=rail ? {flip:33,push:17,peek:4,shuffle:28,lift:5,tremor:15}
      : {steam:3,days:8,tap:5,blink:5,pat:2,tug:9,party:0,knock:0};
    for (const [key,count] of Object.entries(cues)) for (const fps of [15,30,60]) {
      const before=sources.length;
      for (let frame=0;frame<6*fps;frame++) room.cross(key,frame/fps,(frame+1)/fps);
      assert.equal(sources.length-before,count,key);
    }
    room.motion(new Map([['push',2],['steam',1]])); here(); assert.ok(moving.value>0);
    room.motion(new Map()); here(); assert.equal(moving.value,0);
    const before=sources.length;
    here(4.3); here(4.6); here(4.9);
    assert.equal(sources.length-before,rail?3:2);
    if (rail) {
      here(2,true); here(2,true); here(2,false);
      assert.equal(sources.length-before,7);
    }
    elements.environment.value='0'; fire(elements.environment,'input');
    assert.equal(gains[0].value,0);
    elements.environment.value='85'; fire(elements.environment,'input');
    if (pause==='master') fire(elements.sound,'click');
    if (pause==='hidden') { document.hidden=true; fire(document,'visibilitychange'); }
    if (pause==='rest') s.restSound(true);
    if (pause==='exit') s.leaveSound(life);
    assert.equal(s.tunnelSound(id),undefined);
    assert.ok(sources.slice(first).every(src=>Number.isFinite(src.stopAt)));
    if (pause==='master') fire(elements.sound,'click');
    if (pause==='hidden') { document.hidden=false; fire(document,'visibilitychange'); }
    if (pause==='rest') s.restSound(false);
    if (pause!=='exit') {
      here(); assert.equal(gains.at(-1).value,0);
      s.enterSound(other,{});
      assert.equal(s.tunnelSound(id),undefined);
      assert.ok(sources.slice(first).every(src=>Number.isFinite(src.stopAt)));
    }
  }
  for (const id of ['mine','bar','den']) {
    const ctl=new AbortController(), first=sources.length;
    s.enterSound(id,ctl.signal);
    s.listen(id,pos,false,false);
    if (id==='mine') { s.stone(); s.stone(true); }
    else {
      assert.equal(gains[2].value,0);
      assert.equal(s.jukebox(id).out.gain,gains[1]);
      const score=id==='bar'?new s.Jukebox(ctl.signal):new s.DenMusic();
      const cues=id==='bar'?['thump','pour','polish','rumble','cap','sip']:['puff','release','burp','tea'];
      for (const cue of cues) {
        const n=sources.length;
        if (id==='bar') s.counterCue(cue,0,6); else s.airCue(cue);
        assert.ok(sources.length>n);
      }
      for (let i=0;i<3;i++) {
        const n=sources.length;
        if (id==='bar') { score.play(i+1); assert.equal(score.tune,(i+1)%3); }
        for (let k=0;k<440;k++) { a.currentTime+=.1; score.update(i===1?1:0); }
        assert.ok(sources.length>n+30);
      }
      if (id==='den') score.hush();
    }
    ctl.abort(); s.leaveSound(ctl.signal);
    assert.equal(s.localHit(id),undefined);
    assert.equal(s.jukebox(id),undefined);
    assert.ok(sources.length>first);
    assert.ok(sources.slice(first).every(v=>Number.isFinite(v.stopAt)));
  }
  s.enterSound('lobby',life);
  s.leaveSound(life);
  assert.equal(s.lobbySound(),undefined);
  assert.equal(workers.length,1); assert.equal(contexts.length,1);
});
