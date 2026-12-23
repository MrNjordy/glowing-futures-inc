import { roomAudio } from './roomAudio';

// The clock is stuck at 11:57. The machinery below the window is still working.
export function corridorAudio(a:AudioContext, output:AudioNode) {
  const room=roomAudio(a,output);
  const {near,pan,hit,bed}=room;
  let active=false, x=0, y=0, distance=0, seated=false, motor=0;

  function start() {
    room.start();
    active=true;
    bed(-225,()=>.036);
    bed(-116,()=>.095*near(6,0),()=>pan(6,0));
    bed(58.27,()=>.009*near(8.65,.33),()=>pan(8.65,.33)); // B flat, as advertised.
    bed(116.54,()=>.012*near(8.65,.33),()=>pan(8.65,.33));
    bed(81,()=>motor*.042*near(6.28,0),()=>pan(6.28,0));
    bed(-480,()=>motor*.13*near(6.28,0),()=>pan(6.28,0));
  }

  return {
    leave() {
      room.leave();
      active=false;
      motor=distance=0;
    },
    move(u:number,v:number,sitting:boolean) {
      room.position(u,v);
      if (!active) { x=u; y=v; seated=sitting; start(); }
      const step=Math.hypot(u-x,v-y);
      x=u; y=v;
      if (sitting!==seated) {
        hit(x,y,152,.048,.28,0,sitting?98:203);
        hit(x,y,-480,.13,.19,.06);
      }
      seated=sitting;
      distance=step>.4 || step===0 || sitting ? 0 : distance+step;
      if (distance>.81) {
        distance-=.81;
        const soft=x>.7 && x<11.3 && y>.98 && y<2.02;
        hit(x,y,122+Math.random()*12,soft?.029:.048,.13,0,61);
        hit(x,y,soft?-870:-1850,soft?.052:.105,.14,.018);
      }
    },
    mix:room.mix,
    knock() {
      for (const delay of [0,.16]) {
        hit(2.55,0,183,.155,.26,delay,127);
        hit(2.55,0,-870,.23,.12,delay);
      }
      for (const [i,hz] of [1903,1312,2267,1037].entries())
        hit(2.55,0,hz,.031,.15,.19+i*.047);
      hit(2.55,0,112,.092,.29,.59,91);
      hit(2.55,0,-360,.19,.24,.59);
    },
    glass(count:number) {
      // A quieter answer, one floor down. On the third tap the cage comes instead.
      for (let i=0;i<(count===2?2:1);i++) {
        hit(7.42,0,1368,.061,.19,i*.15);
        hit(7.42,0,2207,.023,.12,i*.15);
        hit(7.42,0,-3100,.105,.078,i*.15);
        if (count!==3) {
          hit(6.28,0,504,.037,.33,.54+i*.19,455);
          hit(6.28,0,-690,.087,.2,.54+i*.19);
        }
      }
    },
    lift(height:number,stopped:boolean) {
      motor=stopped?0:Math.max(0,1-Math.abs(height-122)/56);
    },
    brake() {
      hit(6.28,0,-750,.29,.55);
      hit(6.28,0,215,.048,.32,0,147);
      hit(6.28,0,102,.12,.39,.13,68);
    },
    drink() {
      hit(8.65,.33,-1270,.19,.16);
      hit(8.65,.33,-2900,.12,.83,.06);
      hit(8.65,.33,531,.021,.13,.42);
    },
    bubble(index:number) {
      const hz=213+index*47;
      hit(8.65,.33,hz,.045-index*.007,.15,0,hz*2.6);
    },
    flicker() {
      hit(5.7,.5,-4200,.07,.092);
      hit(5.7,.5,150,.014,.27,.035);
      hit(5.7,.5,-2600,.048,.063,.14);
    }
  };
}
