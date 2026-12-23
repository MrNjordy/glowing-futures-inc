import { roomAudio } from './roomAudio';

// Whole cycles across the seam. The low note stays put while successive
// harmonics swell at different rates, as if reflected off the steelwork.
function machinery(a: AudioContext, pump: boolean) {
  const rate = 22050, seconds = pump ? 5 : 8;
  const buffer = a.createBuffer(1, rate * seconds, rate);
  const data = buffer.getChannelData(0), sin = Math.sin;
  for (let i = 0; i < data.length; i++) {
    const t = 2 * Math.PI * i / data.length;
    if (pump) {
      const pulse = (0.5 + 0.5 * sin(4*t + .25*sin(2*t))) ** 5;
      const piston = 455*t + 1.5*sin(4*t);
      data[i] = pulse * (.5*sin(piston) + .25*sin(2*piston) + .13*sin(3*piston + 2*t));
    } else {
      const note = 58 * seconds * t;
      data[i] = .38*sin(note) + (.23+.04*sin(t))*sin(2*note) +
        .17*sin(3*note+.32*sin(2*t)) + .09*sin(4*note+t) +
        (.05+.02*sin(7*t))*sin(6*note) + .025*sin(11*note+2*sin(29*t));
    }
  }
  return buffer;
}

export function reactorAudio(a: AudioContext, output: AudioNode) {
  const room = roomAudio(a, output), { bed, hit, near, pan } = room;
  const motor = machinery(a,false), pump = machinery(a,true);
  let active = false, seated = false, x = 0, y = 0, distance = 0;
  let speed = 0, dark = 0, surge = 0, wash = 0, vent = 0, winch = 0, swim = 0, pass = 0;
  const pool = () => near(7.3,8), turbine = () => near(4,1);
  function start() {
    room.start();
    const left = () => pan(4,1), centre = () => pan(7.3,8);
    bed(motor, () => .026 + (.027+.022*speed)*turbine(), () => .55*left());
    bed(-190, () => .019 + .026*speed);
    bed(-620, () => (.012+.049*speed)*turbine(), left);
    bed(pump, () => .004+.027*near(1.5,12.5), () => pan(1.5,12.5));
    bed(174.5, () => (.002+.005*pool())*(1-.86*dark), centre);
    bed(-390, () => .035*pool() + .038*swim, centre);
    bed(87, () => .013*surge + .019*swim, () => pan(7.3+pass,8));
    bed(-1550, () => .075*vent*(.23+.77*turbine()), left);
    bed(-2650, () => .053*wash*near(1,2.4), () => pan(1,2.4));
    bed(349, () => .006*winch*(.4+.6*pool()), centre);
  }

  function step() {
    const radius = Math.hypot(x-7.3,y-8);
    const plate = (Math.abs(x-10.9)<.85 && y<6.3) || (x<5.2 && Math.abs(y-5.5)<.85)
      || (radius>=2.45 && radius<=3.7);
    hit(x,y,plate?135:206,.023,.24,0,plate?73:124);
    hit(x,y,plate?-760:-1970,.021,.14);
    if (!plate) hit(x,y,856,.006,.31,.024);
    hit(x,y,plate?198:410,.003,.42,.093);
  }

  function button(bird: boolean) {
    hit(13.7,6.6,bird?1290:570,.016,.095);
    hit(13.7,6.6,240,bird ? .012 : .023,.16,.012,140);
    for (let i=0; i<7; i++) hit(13.7,6.6,-1740+i*95,.024,.066,.034+i*.052);
  }

  // Only cross a marker on the live animation. A cancelled action has no
  // future markers, and resuming sound cannot replay the start of a stroke.
  function cross(key: string, t: number, n: number) {
    const at = (s:number) => t < s && n >= s;
    if (!active) return;
    switch (key) {
      case 'bird':
        if (at(1.38)) hit(13.7,6.6,730,.005,.17,0,940);
        if (at(1.75)) button(true);
        break;
      case 'hand': if (!t) button(false); break;
      case 'bow':
      case 'tea': {
        const tea = key==='tea';
        if (at(tea ? .2 : .8) || at(tea?3.4:3)) hit(7.4,1,420,.009,.65,0,710);
        if (tea && (at(.5) || at(2.7))) hit(7.9,1,620,.007,.62,0,380);
        if (tea && at(1.4)) {
          hit(7.9,1,1840,.011,.43);
          hit(7.9,1,2860,.004,.24,.009);
        }
        break;
      }
      case 'suit':
        if (!t) {
          hit(1,7.5,-1300,.046,.18); hit(1,7.5,134,.038,.42);
          hit(1,7.5,94,.032,1.65,.05,280); hit(1,7.5,295,.012,2.8,.11,620);
        }
        if (at(1.72)) hit(1,7.5,493,.018,1.85,0,60);
        if (at(2.83)) {
          hit(1,7.5,115,.046,.64,0,55); hit(1,7.5,-620,.049,.35);
          hit(1,7.5,235,.011,.55,.088);
        }
        break;
      case 'wash':
        if (!t) for (let i=0;i<4;i++) hit(1,2.4,1210+i*243,.012,.16,.045*i);
        if (at(.16)) hit(1,2.4,230,.021,.25,0,118);
        if (at(3) || at(3.27)) hit(1,2.4,780,.008,.13,0,1380);
        break;
      case 'steam': if (at(.32)) hit(4,1,143,.033,.62,0,84); break;
      case 'crane':
        if (at(.2) || at(3.6)) hit(5,10,261,.013,.63,0,347);
        if (at(1.55) || at(4.34)) hit(7.3,8,-940,.042,.94);
        break;
      case 'swim':
        if (at(2.1)) hit(7.3,8,127,.023,3.6,0,61);
        break;
      case 'knock':
        if (!t) {
          hit(12.1,10.9,-1070,.044,.16);
          hit(12.1,10.9,109,.049,2.6); hit(12.1,10.9,251,.022,1.5);
          hit(12.1,10.9,109,.009,1.9,.128);
        }
        break;
    }
  }

  return {
    cross, mix: room.mix,
    bubble(size:number) {
      const hz = 65/size;
      if (pool()>.23) hit(7.3,8,hz,.008,.21,0,hz*1.7);
    },
    pat() {
      hit(4,1,108,.032,.32);
      hit(4,1,165,.021,1.6,.02,492);
    },
    motion(rev:number, dim:number, glow:number, clocks:ReadonlyMap<string,number>) {
      speed=rev; dark=dim; surge=glow;
      const crane=clocks.get('crane') ?? -1, steam=clocks.get('steam') ?? -1;
      const rinse=clocks.get('wash') ?? -1, u=(clocks.get('swim') ?? 0)/6.5;
      wash=+(rinse>.1 && rinse<2.95);
      vent=+(steam>.35 && steam<1.53);
      winch=+((crane>.2 && crane<2.2) || (crane>3.6 && crane<5.8));
      pass=2.5*Math.cos(Math.PI*u);
      swim=Math.sin(Math.PI*u)**2*(.28+.72*near(7.3+pass,8));
    },
    move(u:number,v:number,sitting:boolean) {
      room.position(u,v);
      if (!active) { start(); active=true; x=u; y=v; seated=sitting; }
      const d=Math.hypot(u-x,v-y);
      x=u; y=v;
      if (sitting!==seated) {
        hit(1,10,263,sitting ? .016 : .009,.48,0,sitting?149:390);
        hit(1,10,-640,.018,.26,.04);
      }
      distance=sitting || sitting!==seated || !d || d>.4 ? 0 : distance+d;
      if (distance>.8) { distance-=.8; step(); }
      seated=sitting;
    },
    leave(immediate=false) {
      room.leave(immediate); active=false; distance=0;
      speed=dark=surge=wash=vent=winch=swim=pass=0;
    }
  };
}
