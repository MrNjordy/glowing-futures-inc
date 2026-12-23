import { roomAudio } from './roomAudio';

type TerminalCue = 'wake' | 'wrong' | 'locked' | 'reset' | 'unlock' | 'X' | 'O' | 'draw';

export function vaultAudio(a:AudioContext, output:AudioNode) {
  const room=roomAudio(a,output);
  const {hit}=room;
  let active=false, x=0, y=0, distance=0, seated=false;
  // Keep one-off discoveries across mute and page suspension within the same visit.
  let visit:AbortSignal | undefined, focused=false, knocked=false;
  let focusAt=Infinity, knockAt=Infinity, replyAt=Infinity, squeakAt=Infinity, boxX=0;
  const lensX=8-3.5/Math.SQRT2, lensY=6.3-3.5/Math.SQRT2;
  function knock(u:number,v:number,delay=0) {
    hit(u,v,186,.054,.29,delay,102);
    hit(u,v,-590,.13,.18,delay);
  }
  function surprises(step:number) {
    const now=a.currentTime;
    if (!focused && !seated && Math.hypot(x-lensX,y-lensY)<1.85) {
      if (step || focusAt===Infinity) focusAt=now+3;
      if (now>=focusAt) {
        focused=true;
        hit(lensX,lensY,467,.008,.21,0,718);
        hit(lensX,lensY,-1270,.029,.19);
        hit(lensX,lensY,-1930,.034,.06,.16);
      }
    } else focusAt=Infinity;
    if (!seated) knockAt=replyAt=Infinity;
    else if (!knocked) {
      if (knockAt===Infinity) knockAt=now+30;
      if (now>=knockAt) {
        knocked=true;
        knock(0,9); knock(0,9,.31);
        replyAt=now+4;
      }
    } else if (now>=replyAt) {
      knock(14,0);
      replyAt=Infinity;
    }
    if (now>=squeakAt) {
      squeakAt=Infinity;
      hit(boxX,0,579,.011,.106,0,822);
      hit(boxX,0,822,.008,.16,.092,493);
      hit(boxX,0,-890,.026,.22);
    }
  }
  const last=new Map<string,number>();
  function ready(key:string, gap:number) {
    if (!active || a.currentTime-(last.get(key) ?? -Infinity)<gap) return false;
    last.set(key,a.currentTime);
    return true;
  }

  return {
    leave() {
      room.leave();
      active=false;
      distance=0;
      focusAt=knockAt=replyAt=squeakAt=Infinity;
      last.clear();
    },
    mix:room.mix,
    move(u:number,v:number,sitting:boolean,life=visit) {
      if (visit!==life) {
        visit=life;
        focused=knocked=false;
      }
      room.position(u,v);
      if (!active) {
        room.start();
        room.bed(100,()=>.0022);
        active=true;
        x=u; y=v; seated=sitting;
      }
      const step=Math.hypot(u-x,v-y);
      x=u; y=v;
      if (seated!==sitting) {
        hit(x,y,178,sitting?.016:.009,.24,0,sitting?114:218);
        hit(x,y,-550,sitting?.046:.025,.18,.025);
        seated=sitting;
        distance=0;
      }
      surprises(step);
      distance=step>.4 || !step || seated ? 0 : distance+step;
      if (distance>.81) {
        distance-=.81;
        const weight=.82+.18*Math.random();
        hit(x,y,146,.029*weight,.16,0,68);
        hit(x,y,-1440,.062*weight,.12,.012);
        // Steel plate and two softer returns from the banks of boxes.
        hit(x,y,356+Math.random()*12,.005*weight,.29,.009,340);
        hit(x-2,y,-940,.024*weight,.23,.063);
        hit(x+2,y,342,.0026*weight,.37,.114);
      }
    },
    exhibit(no:number,u:number,v:number) {
      if (!ready('glass',.34)) return;
      hit(u,v,1640,.006,.44);
      switch (no) {
        case 1: hit(u,v,150,.022,.58,.01,100); hit(u,v,300,.006,.32); break;
        case 2: hit(u,v,418,.014,.42); hit(u,v,1097,.006,.27); break;
        case 3: hit(u,v,-1850,.038,.085); hit(u,v,640,.007,.115,.032,385); hit(u,v,-1190,.035,.06,.103); break;
        case 4: hit(u,v,-970,.06,.1); hit(u,v,211,.014,.21,.04,315); break;
        case 5: hit(u,v,986,.01,.41); hit(u,v,1482,.005,.32,.047); break;
      }
    },
    desk() {
      if (!ready('desk',.4)) return;
      hit(11.4,1.3,-790,.068,.11);
      hit(11.4,1.3,273,.014,.1,.033,132);
    },
    caps() {
      if (ready('caps',.65)) hit(.9,9.3,1390,.008,.25);
    },
    box(u:number,open:boolean) {
      boxX=u;
      squeakAt=!open && Math.random()<.15 ? a.currentTime+3.5 : Infinity;
      if (open) {
        hit(u,0,-1570,.064,.09);
        hit(u,0,518,.012,.15,.014,397);
        hit(u,0,279,.009,.41,.08,466);
        hit(u,0,-640,.037,.37,.085);
      } else {
        hit(u,0,-1190,.052,.09);
        hit(u,0,309,.012,.12,.012,177);
      }
    },
    terminal(cue:TerminalCue) {
      const tone=(hz:number,vol:number,len:number,delay=0,end=hz)=>hit(1,5.05,hz,vol,len,delay,end);
      if (cue==='wake') {
        if (!ready('wake',.45)) return;
        tone(-1710,.037,.28); tone(248,.009,.24,.012,774);
      } else if (cue==='X' || cue==='O' || cue==='draw') {
        tone(cue==='O'?390:520,.006,.084);
        if (cue==='draw') tone(455,.005,.15,.13);
      } else {
        if (ready('key',.075)) {
          tone(-1170,.062,.09); tone(274,.013,.085,.012,137);
        }
        if (cue==='unlock') {
          tone(-694,.068,.14,.055); tone(440,.012,.19,.1); tone(660,.01,.26,.21);
        } else if (cue==='locked') {
          tone(330,.011,.17,.06); tone(220,.011,.24,.19);
        } else if (cue==='reset') tone(-840,.045,.13,.06);
        else if (ready('wrong',.17)) tone(247,.01,.15,.052);
      }
    },
  };
}
