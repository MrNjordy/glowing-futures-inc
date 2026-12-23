import { roomAudio } from './roomAudio';

// A slow, slightly uneven transmission and a smaller chain drive. Integer
// cycles keep the loop seamless. Each tooth carries a little filtered grit.
function gears(a: AudioContext, chain: boolean) {
  const rate = 22050, seconds = chain ? 1 : 6, teeth = chain ? 13 : 52;
  const buffer = a.createBuffer(1, rate * seconds, rate), data = buffer.getChannelData(0);
  const tau = 2 * Math.PI;
  let grit = 0;
  for (let i = 0; i < data.length; i++) {
    const u = i / data.length, angle = tau * u;
    const turn = u + (chain ? 0 : .006 * Math.sin(angle * 3) + .002 * Math.sin(angle * 5));
    const tooth = (turn * teeth) % 1, strike = tooth * (1 - tooth) ** 9 * 22;
    grit += .16 * (Math.random() * 2 - 1 - grit);
    const phase = tau * turn * seconds * (chain ? 425 : 76);
    const body = chain ? 0 : (.3 + .08 * Math.sin(3 * angle)) *
      (Math.sin(phase) + .52 * Math.sin(2 * phase) + .24 * Math.sin(3 * phase));
    data[i] = body + strike * (.16 * Math.sin(phase * 2) + grit * .55);
  }
  return buffer;
}

export function mineAudio(a: AudioContext, output: AudioNode) {
  const room = roomAudio(a, output), { bed, hit, near, pan } = room;
  const motor = gears(a, false), chain = gears(a, true);
  let active = false, seated = false, x = 0, y = 0, distance = 0;
  let load = 1, hush = 1, belt = false;
  function start() {
    room.start();
    const rig = () => pan(7.4, 3.6), desk = () => pan(6, 7);
    bed(-245, () => .018 * hush);
    bed(-510, () => (.003 + .013 * near(1, 10)) * hush, () => pan(1, 10));
    bed(motor, () => (.014 + .029 * near(7.4, 3.6)) * load * hush, rig);
    bed(-720, () => .023 * near(7.4, 3.6) * load ** 2 * hush, rig);
    bed(106, () => .005 * near(6, 7) * hush, desk);
    bed(-360, () => .022 * near(6, 7) * hush, desk);
    bed(chain, () => belt ? .074 * near(3.6, 4.2) : 0, () => pan(3.6, 4.2));
  }
  function step() {
    const rail = Math.abs(y - 9.95) < .46;
    const plank = (Math.abs(x - 14.5) < .44 && y <= 6) ||
      (Math.abs(y - 5.6) < .44 && x >= 4 && x <= 14.9) ||
      (Math.abs(x - 10.9) < .44 && y >= 5.6) ||
      (Math.abs(x - 4.4) < .44 && y >= 5.6 && y <= 7.8) ||
      (Math.abs(y - 7.4) < .44 && x >= 1.8 && x <= 4.8);
    hit(x,y,126 + Math.random()*16,.022,.14,0,69);
    if (rail) {
      hit(x,y,-1270,.042,.095); hit(x,y,438,.012,.23); hit(x,y,716,.005,.16,.018);
    } else if (plank) {
      hit(x,y,-580,.052,.15); hit(x,y,209,.014,.14,.013,165);
    } else {
      hit(x,y,-960,.04,.2); hit(x,y,-2350,.022,.14,.038);
    }
  }
  function cap(u:number,v:number,level=.018) {
    const f = 945 + Math.random()*270;
    hit(u,v,f,level,.135); hit(u,v,f*1.61,level*.55,.086,.008);
    hit(u,v,-2670,level*1.8,.07);
  }
  function dig(u:number,v:number) {
    hit(u,v,-740,.058,.43); hit(u,v,-1860,.034,.26,.076);
  }
  return {
    leave(immediate=false) {
      room.leave(immediate); active=false; distance=0; belt=false; load=hush=1;
    },
    mix:room.mix,
    move(u:number,v:number,sitting:boolean) {
      room.position(u,v);
      if (!active) { start(); active=true; x=u; y=v; seated=sitting; }
      const d=Math.hypot(u-x,v-y);
      x=u; y=v;
      if (sitting!==seated) {
        hit(x,y,214,.019,.42,0,sitting?121:304);
        hit(x,y,-510,.067,.31); hit(x,y,482,.012,.25,.12);
      }
      distance = sitting || sitting!==seated || !d || d>.4 ? 0 : distance+d;
      if (distance>.8) { distance-=.8; step(); }
      seated=sitting;
    },
    // Continuous states are read again after mute, without replaying impacts.
    drive(power:number, running:boolean, floating:boolean) {
      load=power; belt=running; hush=floating?.28:1;
    },
    cap, dig,
    cough() {
      hit(7.4,4,137,.064,.53,0,52); hit(7.4,4,-450,.14,.92);
      hit(7.4,4,-1530,.059,.51,.05); hit(8,2,-250,.065,.69,.17);
    },
    lamp(u:number,v:number) {
      hit(u,v,-310,.094,.65); hit(u,v,178,.016,.45,.04,112);
      hit(u,v,572,.009,.37,.18,456); hit(u,v,-2110,.036,.85,.34);
      hit(u,v,-630,.045,.29,.5); hit(u,v,-1100,.026,.19,.74);
    },
    steam() {
      hit(6,7,-1770,.088,1.17,.16); hit(6,7,-2940,.051,.64,1.015);
    },
    crank() {
      for (const t of [0,.071,.16]) {
        hit(4,4.4,-1120,.069,.09,t); hit(4,4.4,324,.018,.083,t,246);
      }
    },
    accept() { hit(3.2,4.4,-670,.065,.19); cap(3.2,4.4); },
    reject() {
      for (const f of [155,310,465,620]) hit(4,4.4,f,.028*155/f,.48,0,f*.87);
      hit(4,4.4,-840,.05,.17);
    },
    bear() {
      hit(4,4.5,182,.045,.23,0,65); hit(4,4.5,-550,.084,.23);
      hit(4,4.5,361,.012,.21,.043);
    },
    glass() {
      hit(12.25,.4,1450,.024,.42); hit(12.25,.4,2288,.011,.29);
      hit(12.25,.4,-680,.044,1.3,.07); hit(12.25,.4,184,.014,1.6,.06,367);
    },
    land() {
      hit(12,.6,598,.018,.21); hit(12,.6,-420,.098,.32,.1);
      hit(11,1.75,751,.019,.32,.15); hit(11,1.75,-1700,.041,.19,.16);
      cap(12,1,.012); hit(12,1,1130,.012,.16,.21); hit(7.4,4.6,-2300,.064,.36,.28);
    },
    scale() {
      hit(3.7,8,-610,.061,.29); hit(3.7,8,288,.018,.31,0,174);
      for (const t of [.08,.18,.32]) hit(3.7,8,-1820,.032,.059,t);
    },
    bottle(fizz:boolean) {
      hit(.4,8,683,fizz?.009:.02,.46);
      if (fizz) hit(.4,8,-3220,.051,1.83);
      for (const t of fizz?[.05,.24,.49,.81]:[.04,.12]) hit(.4,8,fizz?1040:329,.011,.096,t,fizz?1540:475);
    },
    lever() {
      hit(7,7,-550,.095,.25); hit(7,7,215,.032,.21,0,123);
      hit(7,7,-980,.079,.17,.14); hit(7,7,365,.018,.23,.14);
    }
  };
}
