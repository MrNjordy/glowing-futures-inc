import { roomAudio } from './roomAudio';

// The ventilation is the only continuous layer. Everything else waits for the player.
export function pensionAudio(a:AudioContext, output:AudioNode) {
  const room=roomAudio(a,output);
  const {hit}=room;
  let active=false, x=0, y=0, distance=0, seated=false, bench=false;
  let lastPaper=-1, lastTea=-1;

  return {
    leave() {
      room.leave();
      active=false;
      distance=0;
      lastPaper=lastTea=-1;
    },
    move(u:number,v:number,sitting:boolean) {
      room.position(u,v);
      if (!active) {
        room.start();
        room.bed(-260,()=>.016);
        active=true;
        x=u; y=v; seated=sitting; bench=v<2;
      }
      const step=Math.hypot(u-x,v-y);
      x=u; y=v;
      if (sitting!==seated) {
        if (sitting) bench=y<2;
        if (bench) {
          hit(x,y,162,.022,.24,0,sitting?115:192);
          hit(x,y,-520,.055,.15,.04);
        } else {
          hit(x,y,-340,.088,.34);
          hit(x,y,-760,.043,.24,.07);
          hit(x,y,101,.014,.27,.025,sitting?71:126);
        }
        distance=0;
      }
      seated=sitting;
      distance=step>.4 || !step || seated ? 0 : distance+step;
      if (distance>.81) {
        distance-=.81;
        const soft=(x>.35 && Math.abs(y-5.6)<.62) ||
          ((x-7.72)/1.5)**2+((y-8.02)/.88)**2<1;
        const weight=.82+Math.random()*.18;
        hit(x,y,124+Math.random()*15,(soft?.016:.031)*weight,.15,0,62);
        hit(x,y,soft?-660:-1320,(soft?.031:.072)*weight,.13,.016);
        if (!soft) hit(x,y,264+Math.random()*20,.008,.095,.012,224);
      }
    },
    mix:room.mix,
    tea() {
      if (a.currentTime-lastTea<.55) return;
      lastTea=a.currentTime;
      hit(8.32,8.55,1480,.016,.32);
      hit(8.32,8.55,2379,.007,.19);
      hit(8.32,8.55,1480,.006,.18,.092);
    },
    paper(u:number,v:number) {
      if (a.currentTime-lastPaper<.38) return;
      lastPaper=a.currentTime;
      hit(u,v,-1380,.067,.19);
      hit(u,v,-2460,.035,.23,.055+Math.random()*.04);
    },
    pin(open:boolean) {
      hit(2.7,0,1870+Math.random()*160,.009,.09);
      hit(2.7,0,-2900,.051,.09,.03);
      if (open) {
        hit(2.7,0,-880,.12,.19,.095);
        hit(2.7,0,216,.036,.18,.11,112);
      }
    },
    outage() {
      hit(0,1.9,-1800,.045,.1);
      hit(0,1.9,-1310,.06,.12,.55);
      hit(0,1.9,172,.027,.65,.56,59);
    }
  };
}
