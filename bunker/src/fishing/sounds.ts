import { audio, environment } from '../sound';
import { CATCHES, type Kind } from './catches';
import type { Happening } from './round';

// What fishing sounds like. Everything goes through the
// ENVIRONMENT slider and the sound switch; the room's own hum, bubbles and radio are left alone.
// `happened` is told what just happened, `motion` every frame how things stand, `quiet` that he got up.

/** How things stand: reeling, how tight the line is and how much is out (0 to 1), slipping, how close the occupant is (0 to 1), the machine at work. */
export type State = { reeling: boolean; tension: number; out: number; slipping: boolean; passing: number; working: boolean };
type Bed = { gain: GainNode; source: AudioScheduledSourceNode; hz?: AudioParam };

export class Sounds {
  private noise?: AudioBuffer;
  private beds?: { ctx: AudioContext; sing: Bed; pressure: Bed; steel: Bed; hum: Bed; water: Bed };
  private clicked = 1;
  private slipT = 0;
  private wet = false;
  private dropT = 0;
  private tooth = 0;
  private seated = false;
  private seed = 129;

  // Keep cosmetic variation separate from the cast draw.
  private random() { return (this.seed = this.seed * 16807 % 2147483647) / 2147483647; }

  private air(a: AudioContext) {
    if (!this.noise || a.sampleRate !== this.noise.sampleRate) {
      this.noise = a.createBuffer(1, a.sampleRate * 2, a.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = this.random() * 2 - 1;
    }
    const s = a.createBufferSource();
    s.buffer = this.noise; s.loop = true;
    return s;
  }

  // Positive pitches ring. Negative pitches shape air or water through a moving filter.
  private hit(hz: number, volume: number, len: number, delay = 0, end = hz) {
    const a = audio(); if (!a) return;
    const t = a.currentTime + delay, g = a.createGain(), src = hz > 0 ? a.createOscillator() : this.air(a);
    let pitch: AudioParam;
    if (hz > 0) {
      pitch = (src as OscillatorNode).frequency;
      src.connect(g);
    } else {
      const filter = a.createBiquadFilter();
      filter.type = 'bandpass'; filter.Q.value = .82;
      pitch = filter.frequency;
      src.connect(filter).connect(g);
    }
    pitch.setValueAtTime(Math.abs(hz), t);
    pitch.exponentialRampToValueAtTime(Math.abs(end), t + len);
    const attack = Math.min(len * .13, hz > 0 ? .003 : .036);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(volume, t + attack);
    g.gain.exponentialRampToValueAtTime(volume * .004, t + len);
    g.gain.linearRampToValueAtTime(0, t + len + .004);
    g.connect(environment(a));
    if (hz > 0) src.start(t); else (src as AudioBufferSourceNode).start(t, this.random());
    src.stop(t + len + .005);
  }

  private tap(f: number, v: number, delay = 0) {
    this.hit(f, v, .056, delay, f * .94);
    this.hit(f * 1.73, v * .44, .032, delay);
    this.hit(-2400, v * .85, .042, delay, -950);
  }
  private bubble(f: number, v: number, delay = 0) {
    this.hit(f, v, .112, delay, f * 2.65);
    this.hit(f * 2, v * .18, .05, delay, f * 4);
  }
  sit(stool = true) {
    this.seated = stool;
    if (stool) {
      this.hit(-1240, .041, .52, 0, -450);
      this.hit(457, .014, .24, .06, 347);
      this.hit(421, .012, .18, .13, 304);
      this.tap(235, .033, .19);
    }
    const t = stool ? .37 : .02;
    this.tap(385, .042, t); this.hit(1750, .014, .28, t + .006);
  }
  up() {
    if (this.seated) this.hit(207, .021, .25, 0, 329);
    this.tap(425, .027); this.hit(1220, .009, .19, .016);
    this.seated = false;
  }

  happened(h: Happening, kind?: Kind) {
    switch (h) {
      case 'cast':
        this.clicked = 1; this.tooth = 0;
        this.hit(-2700, .067, .44, .17, -750);
        this.hit(855, .009, .36, .24, 294);
        for (let i = 0; i < 12; i++) this.hit(1130 - 31 * i, .014, .032, .255 + i * .019 + i * i * .0015, 570);
        break;
      case 'plop':
        this.wet = true; this.dropT = .43;
        this.bubble(232, .082); this.hit(-1560, .058, .23, .008, -573); this.bubble(560, .022, .089);
        break;
      case 'nibble':
        this.tap(811, .037); this.tap(704, .031, .105);
        break;
      case 'early':
        this.hit(-1750, .034, .17, 0, -780); this.bubble(329, .029, .37);
        break;
      case 'bite':
        this.wet = false;
        this.bubble(163, .109); this.bubble(269, .066, .042);
        this.hit(-920, .09, .27, 0, -260); this.hit(346, .028, .23, .052, 886);
        break;
      case 'strike':
        this.hit(-3100, .05, .145, 0, -1050); this.tap(247, .042); this.hit(340, .02, .19, .018, 582);
        break;
      case 'late':
        for (let i = 0; i < 3; i++) this.bubble(265 + i * 87, .031 - i * .006, i * .14);
        break;
      case 'pull':
        this.hit(174, .047, .26, 0, 87); this.hit(-680, .065, .43, 0, -280);
        this.hit(418, .018, .21, .015, 696);
        break;
      case 'slip':
        this.slipT = 0; this.hit(-2110, .05, .29, 0, -795);
        break;
      case 'landed':
        this.hit(-1820, .116, .46, 0, -405); this.bubble(164, .071, .03);
        for (let i = 0; i < 7; i++) this.bubble(440 + this.random() * 712, .014, .12 + i * .078 + this.random() * .04);
        break;
      case 'cradle':
        if (kind === 'wellington' || kind === 'rightBoot') {
          this.hit(138, .108, .29, 0, 44); this.hit(-416, .14, .31, 0, -134); this.bubble(138, .046, .053);
        } else if (kind === 'strainer') {
          // The wire basket settles first. The little loop takes rather longer.
          for (const [i, t] of [0, .103, .18, .238, .281, .315, .343, .52].entries()) {
            const v = .022 / (1 + i * .36);
            this.hit(i % 2 ? 1743 : 1572, v, .156, t);
            this.hit(3148, v * .42, .078, t);
            this.hit(-4200, v * 1.6, .048, t, -2400);
          }
        } else if (kind === 'submarine') {
          // A dented hull and a clockwork propeller coasting to a stop.
          this.hit(284, .037, .29, 0, 253);
          this.hit(543, .021, .56, .02, 96);
          this.hit(-1700, .05, .65, .02, -245);
          for (let j = 0; j < 13; j++) {
            const t = .026 + j * .019 + j * j * .0028;
            this.hit(740 - j * 33, .013 - j * .0006, .038, t, 185);
          }
          this.tap(296, .015, .74);
        }
        this.tap(336, .047, .044);
        for (const f of [522, 871, 1433]) this.hit(f, .019, .35, .05);
        this.hit(-3470, .037, .48, .097, -1400); this.tap(652, .032, .29);
        break;
      case 'stamp':
        this.tap(332, .042); this.tap(679, .024, .021);
        this.hit(-875, .13, .117, .106, -396); this.hit(169, .103, .19, .104, 63);
        this.tap(449, .04, .12); this.hit(-1390, .036, .154, .21, -658);
        // A single brass bell, with the slight beating of two close partials.
        if (kind && CATCHES[kind].rarity.endsWith('rare')) {
          for (const [f, v] of [[1250, .031], [1254, .02], [2488, .01], [3427, .005]]) this.hit(f, v, 1.42, .36);
        }
        break;
      case 'occupant':
        this.wet = false;
        break;
      case 'passed':
        this.wet = true; this.dropT = .7;
        this.hit(438, .03, .34, 0, 102); this.bubble(215, .033, .3);
        break;
    }
  }

  motion(dt: number, s: State) {
    const a = audio();
    if (!a) { this.end(); return; }
    // The pawl advances with line actually recovered. A running spool chatters at a higher pitch.
    if (s.reeling && !s.slipping && this.clicked - s.out > .018) {
      this.clicked = s.out;
      this.tap(++this.tooth % 3 ? 715 : 518, .019 + this.random() * .005);
      this.hit(238, .016, .048, 0, 188);
    }
    if (s.out > this.clicked) this.clicked = s.out;
    if (s.slipping && (this.slipT -= dt) <= 0) {
      this.slipT = .034;
      this.hit(1340 + this.random() * 105, .02, .028, 0, 880);
      this.hit(-2430, .026, .037, 0, -1450);
    }
    if (this.wet && (this.dropT -= dt) <= 0) {
      this.dropT = .42 + this.random() * .86;
      this.bubble(182 + this.random() * 253, .009 + this.random() * .006);
    }
    const b = this.begin(a), to = (bed: Bed, v: number) => bed.gain.gain.setTargetAtTime(v, a.currentTime, .055);
    const tight = s.reeling ? Math.max(0, s.tension - .35) / .65 : 0;
    to(b.sing, .016 * tight * tight);
    b.sing.hz!.setTargetAtTime(314 + 274 * tight, a.currentTime, .05);
    to(b.water, this.wet ? .019 : 0);
    to(b.pressure, .21 * s.passing); to(b.steel, .047 * s.passing);
    b.steel.hz!.setTargetAtTime(79 - 17 * s.passing, a.currentTime, .12);
    to(b.hum, s.working ? .016 : 0);
  }

  private begin(a: AudioContext) {
    if (this.beds?.ctx === a) return this.beds;
    this.end();
    const bed = (hz: number, type: OscillatorType = 'triangle'): Bed => {
      const gain = a.createGain(); gain.gain.value = 0; gain.connect(environment(a));
      if (hz < 0) {
        const source = this.air(a), filter = a.createBiquadFilter();
        filter.type = 'lowpass'; filter.frequency.value = -hz;
        source.connect(filter).connect(gain); source.start();
        return { gain, source };
      }
      const source = a.createOscillator();
      source.type = type; source.frequency.value = hz; source.connect(gain); source.start();
      return { gain, source, hz: source.frequency };
    };
    return this.beds = { ctx: a, sing: bed(314, 'sine'), pressure: bed(-157), steel: bed(79), hum: bed(100), water: bed(-780) };
  }
  private end() {
    if (!this.beds) return;
    const { ctx, sing, pressure, steel, hum, water } = this.beds;
    for (const b of [sing, pressure, steel, hum, water]) {
      b.gain.gain.setTargetAtTime(0, ctx.currentTime, .009);
      b.source.stop(ctx.currentTime + .06);
    }
    this.beds = undefined;
  }
  quiet() { this.end(); this.wet = false; this.clicked = 1; this.slipT = 0; }
}
