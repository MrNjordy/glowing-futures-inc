import { roomAudio } from './roomAudio';

export function lobbyAudio(a:AudioContext, output:AudioNode) {
  const room=roomAudio(a,output);
  const {near,pan,hit,bed}=room;
  let active=false, x=0,y=0, distance=0, seated=false, channel=0, knock=0, tick=0;
  let gear=-1, speed=0, gateX=10;
  function start() {
    room.start(); active=true;
    bed(-310,()=>.046);
    bed(59.8,()=>.009);
    bed(120.3,()=>.004);
    bed(98,()=>.018*near(4.42,.8),()=>pan(4.42,.8));
    bed(-3700,()=>channel===2?0:.022*near(.4,2.5),()=>pan(.4,2.5));
    bed(-154,()=>speed*.55,()=>pan(gateX,0));
    bed(73,()=>speed*.085,()=>pan(gateX,0));
    knock=a.currentTime+8;
    tick=a.currentTime+2;
  }
  return {
    leave() {
      room.leave(); active=false;
      speed=distance=0; gear=-1;
    },
    move(u:number,v:number,sitting:boolean) {
      room.position(u,v);
      if (!active) { x=u; y=v; seated=sitting; start(); }
      const step=Math.hypot(u-x,v-y);
      x=u; y=v;
      if (sitting!==seated && x<5 && y<5) {
        hit(x,y,-640,.16,.38);
        hit(x,y,212,.032,.21,.04,sitting?119:305);
        hit(x,y,-1250,.07,.23,.12);
      }
      seated=sitting;
      if (step>.4 || sitting || step===0) distance=0;
      else distance+=step;
      if (distance>.81) {
        distance-=.81;
        const rug=Math.hypot(x-10,y-6)<2.5 || (x>.75 && x<4.45 && y>1.65 && y<3.4);
        hit(x,y,108+Math.random()*18,rug?.036:.067,.14,0,54);
        hit(x,y,rug?-740:-2400,rug?.05:.095,.115,.018);
        if (!rug) hit(x,y,418+Math.random()*18,.014,.16,.023);
      }
    },
    mix() {
      room.mix();
      if (a.currentTime>knock) {
        const u=Math.random()<.5?0:18;
        hit(u,5,134,.18,.74,0,102);
        hit(u,5,-490,.44,.48,.14);
        hit(u,5,83,.08,1.8,.24,74);
        knock=a.currentTime+15+Math.random()*26;
      }
      if (a.currentTime>tick) {
        hit(4,8,-4100,.065,.026);
        tick=a.currentTime+.65+Math.random()*3;
      }
    },
    gate(previous:number,open:number,gx:number) {
      gateX=gx;
      speed=4*open*(1-open)*(.31+.69*near(gx,0));
      if (previous===open) return;
      if (previous===0 || previous===1) {
        hit(gx,0,-850,.65,.4);
        hit(gx,0,182,.28,.4,.02,78);
        if (previous===0) hit(gx,0,-2900,.34,1.45,.09);
      }
      const tooth=Math.floor((gx-10)*5);
      if (gear!==tooth) {
        gear=tooth;
        hit(gx,0,-520,.36,.18);
        hit(gx,0,136,.1,.2,0,92);
      }
      if (open===0 || open===1) {
        hit(gx,0,104,.43,.76,0,43);
        hit(gx,0,-320,.78,.48);
        hit(gx,0,348,.09,.55,.018);
        if (open===0) {
          hit(gx,0,-1900,.27,.56,.13);
          hit(gx,0,180,.21,.27,.24,97);
        }
      }
    },
    steam(u:number,v:number) { hit(u,v,-2600,.14,1.55); },
    flicker() {
      hit(0,2.2,-5100,.17,.115);
      hit(0,2.2,180,.029,.26,.034);
      hit(0,2.2,-3200,.11,.08,.16);
    },
    relay() { hit(3.7,7.8,-1800,.12,.062); hit(3.7,7.8,734,.019,.072,.012); },
    paper() { hit(3.6,8.4,-3700,.11,.22); hit(3.6,8.4,-630,.14,.087,.01); },
    television(value:number, changed=false) {
      channel=value;
      if (changed) {
        hit(.4,2.5,-1200,.23,.08);
        hit(.4,2.5,-4800,.18,.34,.025);
      }
    },
    bottle() {
      hit(4.42,.8,-940,.32,.24);
      hit(4.42,.8,163,.14,.21,.06,88);
      hit(4.42,.8,-460,.47,.24,.24);
      for (const hz of [1150,1893,2691]) {
        hit(4.42,.8,hz,.047,.46,.25);
        hit(4.42,.8,hz,.021,.28,.36);
      }
    }
  };
}
