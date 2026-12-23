import { roomAudio } from './roomAudio';

export function tunnelAudio(a: AudioContext, output: AudioNode, id: 'rail' | 'cooling') {
  const room = roomAudio(a, output), { bed, hit, near, pan } = room;
  const rail = id === 'rail';
  let active = false, x = 0, y = 0, seated = false, distance = 0;
  let pressure = 0, shake = 0, roll = 0;
  const wave = (rate: number) => Math.sin(a.currentTime * rate);

  function start() {
    room.start();
    if (rail) {
      bed(-225, () => .047 + .009 * wave(.47));
      bed(-680, () => .018 + .007 * wave(.81), () => pan(0,1.5));
      // Distant steel singing through the track, just above the draft.
      const ring = () => (.5 + .5 * wave(.341) * wave(.229)) ** 3;
      bed(193, () => .002 + .008 * ring());
      bed(389, () => .004 * ring(), () => pan(10,1.5));
      bed(-105, () => .17 * shake);
      bed(73, () => .022 * shake);
      bed(-570, () => .07 * roll * near(4.7,.6), () => pan(4.7,.6));
    } else {
      bed(-320, () => .031 + .012 * wave(.71));
      bed(116, () => .004 + .009 * near(2.8,.5) * (.7 + .3 * wave(5.2)), () => pan(2.8,.5));
      bed(-850, () => .033 * near(0,1.5), () => pan(0,1.5));
      bed(-1800, () => .018 * near(5.4,.5) + .014 * near(14.4,.5));
      bed(-3600, () => .008 * near(9.75,.5) ** 2, () => pan(9.75,.5));
      bed(-2100, () => .087 * pressure * (.2 + .8 * near(11.2,.5)), () => pan(11.2,.5));
    }
  }

  // Cross markers once on the live clock. Interrupting an action drops its remaining cues.
  function cross(key: string, t: number, n: number) {
    if (!active) return;
    const at = (s: number) => t < s && n >= s;
    switch (key) {
      case 'flip':
        for (let i=0; i<16; i++) if (at(.025 + .09*i)) {
          hit(1.8,.3,-1700-i*65,.039-i*.001,.087);
          hit(1.8,.3,490+(i*79)%240,.012,.076,.012,320);
        }
        if (at(1.47)) hit(1.8,.3,225,.024,.18);
        break;
      case 'push':
        if (!t) hit(4.7,.6,217,.026,.51,0,123);
        if (at(1.7) || at(3.2)) hit(4.7,.6,412,.016,.62,0,335);
        for (const stop of [2.7,4.8]) if (at(stop)) {
          hit(4.7,.6,143,.03,.23);
          for (let i=0; i<6; i++) hit(4.7,.6,910+(i*379)%1050,.012/(1+i*.25),.19,.016+i*i*.007);
        }
        break;
      case 'peek':
        if (!t) {
          hit(6.6,.4,186,.035,.26);
          hit(6.6,.4,-910,.042,.15);
        }
        if (at(.24)) hit(6.6,.4,-580,.04,.48);
        if (at(2.88)) hit(6.6,.4,124,.021,.25);
        break;
      case 'shuffle':
        if (!t) hit(6.6,.4,-690,.038,.53);
        for (let i=4; i<=21; i++) {
          const foot = i*Math.PI/15;
          if ((foot<2 || foot>3) && at(foot)) {
            hit(6.6,.4,i%2 ? 159 : 131,.018,.15,0,87);
            hit(6.6,.4,-1040,.028,.18);
          }
        }
        if (at(5.27)) hit(6.6,.4,112,.027,.36);
        break;
      case 'lift':
      case 'tremor': {
        const post = key==='lift' ? 9.1 : 5.8;
        if (!t) {
          hit(post,.3,318,.016,.74,0,208);
          hit(post,.3,-510,.039,.68,.096);
          hit(post,.3,236,.012,.42,.19,273);
        }
        if (key==='tremor' && (at(.32) || at(1.63))) {
          hit(7.3,1.35,733,.009,.42);
          hit(7.3,1.35,1260,.004,.29,.033);
        }
        if (at(.77)) {
          for (const u of key==='lift' ? [post] : [1.2,3.4,5.8,8.9]) {
            hit(u,.5,-2450,.021,.52);
            hit(u,.5,560+u*44,.008,.1,(u*.17)% .48);
          }
        }
        break;
      }
      case 'steam':
        if (!t) hit(11.2,.5,-950,.077,.44);
        if (at(2.16)) {
          hit(11.2,.5,610,.015,.52);
          hit(11.2,.5,1460,.008,.32,.067);
        }
        break;
      case 'days':
        if (!t) {
          hit(3,.5,-420,.054,.82);
          hit(3,.5,137,.017,.27,.08,217);
        }
        if (at(.24) || at(1.96)) hit(3,.5,-1560,.046,.34);
        if (at(.53) || at(2.3)) {
          hit(3,.5,342,.022,.14);
          hit(3,.5,176,.019,.16,.037);
        }
        break;
      case 'tap':
      case 'blink':
        if (!t && key==='tap') {
          hit(.65,2.4,1270,.021,.41);
          hit(.65,2.4,2380,.008,.25,.01);
        }
        if (at(key==='tap' ? .35 : .22)) {
          hit(.65,2.4,-3180,.026,.17);
          hit(.65,2.4,816,.009,.29,.037,748);
          hit(.65,2.4,-334,.047,.64,.085);
        }
        if (key==='blink' && (at(1) || at(1.8))) hit(.65,2.4,-531,.025,.37);
        break;
      case 'pat':
        if (!t) {
          hit(6,.5,-660,.041,.32);
          hit(6,.5,-2210,.025,.63,.071);
        }
        break;
      case 'tug':
        if (!t) hit(11.75,.5,-2800,.034,.45);
        for (let i=0; i<4; i++) if (at((.5+i*2)*Math.PI/40)) {
          hit(11.75,.5,i%2 ? 1182 : 1325,.017/(1+i),.39);
          hit(11.75,.5,2450,.006/(1+i),.23,.008);
        }
        break;
    }
  }

  return {
    id, cross, mix: room.mix,
    motion(clocks: ReadonlyMap<string,number>, shiver=0) {
      shake = shiver;
      const p = clocks.get('push') ?? -1;
      roll = +(p>=1.7 && p<2.7 || p>=3.2 && p<4.8);
      const s = clocks.get('steam') ?? -1;
      pressure = s<0 ? 0 : Math.min(1,Math.max(0,2.3-s));
    },
    move(u:number,v:number,sitting:boolean) {
      room.position(u,v);
      if (!active) { start(); active=true; x=u; y=v; seated=sitting; }
      const d = Math.hypot(u-x,v-y);
      x=u; y=v;
      if (rail && seated!==sitting) {
        hit(x,y,276,.015,.41,0,sitting ? 172 : 348);
        hit(x,y,-560,.021,.25,.053);
      }
      distance = sitting || seated!==sitting || !d || d>.4 ? 0 : distance+d;
      if (distance>.8) {
        distance-=.8;
        hit(x,y,rail ? 129 : 172,.022,.23,0,89);
        hit(x,y,rail ? -1500 : -910,.023,.16);
        if (rail && Math.abs(y-1.5)<.48) hit(x,y,389,.006,.36,.014);
      }
      seated=sitting;
    },
    leave(immediate=false) {
      room.leave(immediate);
      active=false;
      distance=pressure=shake=roll=0;
    }
  };
}
