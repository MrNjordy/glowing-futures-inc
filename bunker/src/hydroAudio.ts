import { roomAudio } from './roomAudio';
import type { Reel } from './hydroThings';

export const puddles = [[8.6,1.4,62],[14.6,2.3,50],[2.9,4.5,70],[17.8,5.4,58],[13.9,6.2,46],[8.8,6.4,40],[16.6,7.9,44]];

// Render tiny rising water resonances and paired sprocket strikes once, on first visit.
// Wrap each tail into the beginning so neither loop has a seam or needs a timer.
function texture(a:AudioContext, reel:boolean) {
  const rate=22050, seconds=reel?2:9;
  const buffer=a.createBuffer(1,rate*seconds,rate), data=buffer.getChannelData(0);
  for (let i=0;i<seconds*(reel?36:56);i++) {
    const second=i%2;
    const start=Math.floor(rate*(reel?Math.floor(i/2)/18+second*.018:Math.random()*seconds));
    const hz=reel?(second?970:510):430+Math.random()**2*1450;
    const amp=reel?(second?.32:.63):.08+Math.random()*.26;
    const length=reel?.014:.045;
    for (let j=0;j<length*rate;j++) {
      const t=j/rate, u=t/length;
      const tone=Math.sin(2*Math.PI*hz*t*(1+(reel?-.13:.095)*u));
      data[(start+j)%data.length]+=amp*Math.min(1,u*12)*(1-u)**3*tone;
    }
  }
  return buffer;
}

export function hydroAudio(a:AudioContext, output:AudioNode) {
  const room=roomAudio(a,output), {hit,near,pan,bed}=room;
  const flow=texture(a,false), chatter=texture(a,true);
  const cinema=()=>near(5.2,6.7)**2, direction=()=>pan(5.2,6.7);
  const reel=(hz:number,level:number,len:number,delay=0)=>hit(5.2,6.7,hz,level*near(5.2,6.7),len,delay);
  let active=false, seated=false, running=true, x=0, y=0, distance=0;
  function start() {
    room.start();
    bed(-270,()=>.016);
    bed(91,()=>.002+.004*near(14,4));
    bed(-840,()=>.009+.017*near(11,4),()=>pan(11,4));
    bed(flow,()=>.012+.046*near(9,4)*(.88+.12*Math.sin(a.currentTime*1.4)),()=>pan(9,4));
    bed(200,()=>.0025*Math.max(near(6.2,4),near(11.4,5))**2);
    bed(132,()=>.006*cinema(),direction);
    bed(chatter,()=>running?.054*cinema():0,direction);
  }
  function step() {
    const metal=x>=3.4 && x<=17 && y>=4.2 && y<=4.5;
    hit(x,y,138,.023,.128,0,74);
    hit(x,y,-870,.042,.12);
    hit(x,y,-610,.013,.13,.047);
    if (metal) {
      hit(x,y,515,.014,.15);
      hit(x,y,807,.006,.09,.012);
    } else if (puddles.some(([u,v,r])=>Math.hypot(u-x,v-y)<r/100)) {
      hit(x,y,-1850,.062,.23,.015);
      hit(x,y,440,.01,.07,.04,790);
    }
  }
  return {
    leave(immediate=false) { room.leave(immediate); active=false; distance=0; running=true; },
    mix:room.mix,
    move(u:number,v:number,sitting:boolean) {
      room.position(u,v);
      if (!active) { start(); active=true; x=u; y=v; seated=sitting; }
      const d=Math.hypot(u-x,v-y);
      x=u; y=v;
      if (sitting!==seated) {
        hit(x,y,-1150,sitting?.069:.041,.32);
        hit(x,y,-2350,.026,.24,.068);
        distance=0;
      } else {
        distance=d>.4 || !d || seated?0:distance+d;
        if (distance>.81) { distance-=.81; step(); }
      }
      seated=sitting;
    },
    // Read the running state even after unmuting halfway through a jam.
    film(mode:Reel['mode']) { running=mode==='play' || mode==='leader'; },
    transition(mode:Reel['mode']) {
      if (mode==='stuck') {
        reel(-610,.078,.12); reel(247,.023,.17,.045); reel(-920,.046,.08,.12);
      } else if (mode==='burn') {
        reel(-2400,.036,.85);
        for (const t of [.08,.19,.24,.48,.72]) reel(-1600,.032,.055,t);
      } else if (mode==='leader') reel(-430,.071,.29);
    },
    count() { reel(660,.015,.073); reel(-1210,.043,.1); },
    tap(jammed:boolean) {
      reel(jammed?126:363,jammed?.055:.024,jammed?.27:.12);
      reel(-720,jammed?.13:.067,.15);
    },
    drip(u:number,v:number) {
      const f=560+Math.random()*460, level=near(u,v);
      hit(u,v,f,.021*level,.097,0,f*1.43);
      hit(u,v,-1780,.032*level,.074);
    },
    steam(u:number) { hit(u,0,-1550,.049,1.38); hit(u,0,-2620,.024,.78,.14); },
    lamp(u:number,v:number) { hit(u,v,-940,.04,.08); hit(u,v,205,.012,.11,.3); },
    sneeze(u:number,v:number) { hit(u,v,-1120,.082,.24); hit(u,v,370,.016,.106,0,193); },
    leaf(u:number) { hit(u,0,-2480,.014*near(u,0),.38); },
    praise() { for (const t of [0,.11,.26]) hit(1.5,1.4,-1550-1500*t,.039,.51,t); },
    mushrooms() { for (const t of [0,.085,.21]) hit(12.7+t*5,.6,-825,.03,.22,t); },
    bear() { hit(12.6,5.53,-960,.035,.16); hit(12.6,5.53,485,.009,.12,.018,340); },
    garden(open:boolean) {
      hit(9.2,.6,open?705:265,.023,.1);
      hit(9.2,.6,-1280,.071,.16,.025);
      if (open) {
        hit(9.2,.6,196,.019,.25,.045,438);
        hit(9.2,.6,-1810,.061,.58,.094);
      }
    },
    fold() { hit(9.2,.6,-960,.052,.48); },
  };
}
