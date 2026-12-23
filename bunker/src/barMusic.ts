import { jukebox } from './sound';

// A stand-in for the jukebox until its own music is made: three short loops made of plain waves,
// played on the Music slider, a quarter of a second ahead. Nothing sounds unless he's in the bar.

type Tune = { bpm: number; bass: number[]; chord: number[][]; lead: number[]; hats: boolean };
const _ = 0; // a rest. Notes are semitones above a low A.
export const TUNES: Tune[] = [
  { bpm: 118, hats: true, bass: [1, _, 13, _, 1, _, 13, _, 6, _, 18, _, 8, _, 20, _], chord: [[25, 29, 32], [25, 29, 32], [30, 34, 37], [32, 36, 39]], lead: [37, _, _, 41, _, 44, _, _, 42, _, 41, _, 39, _, _, _] },
  { bpm: 96, hats: false, bass: [4, _, _, 4, _, _, 11, _, 9, _, _, 9, _, 11, _, _], chord: [[28, 32, 35], [28, 32, 35], [33, 37, 40], [35, 39, 42]], lead: [_, _, 40, _, 44, _, 47, _, 45, _, 44, _, 42, _, 40, _] },
  { bpm: 130, hats: true, bass: [8, 8, _, 20, 8, _, 20, _, 3, 3, _, 15, 6, _, 18, _], chord: [[32, 35, 39], [32, 35, 39], [27, 30, 34], [30, 34, 37]], lead: [44, _, 47, _, 44, _, _, 42, 39, _, 42, _, 46, _, 42, _] },
];
const hz = (n: number) => 55 * 2 ** ((n - 1) / 12);

export class Jukebox {
  private out?: GainNode; private ctx?: AudioContext; private noise?: AudioBuffer; private next = 0; private step = 0;
  tune = 0;
  constructor(life: AbortSignal) { life.addEventListener('abort', () => this.hush(), { once: true }); }

  /** Off, and gone: whatever was already on its way too. */
  hush() { if (this.out && this.ctx) { this.out.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04); const o = this.out; setTimeout(() => o.disconnect(), 300); } this.out = undefined; }
  play(tune: number) { this.hush(); this.tune = tune % TUNES.length; this.step = 0; }

  update() {
    const j = jukebox(); if (!j) { if (this.out) this.hush(); return; }
    const { ctx } = j;
    if (!this.out) {
      this.ctx = ctx; this.out = ctx.createGain(); this.out.gain.value = 0.9; this.out.connect(j.out); this.next = ctx.currentTime + 0.12;
      if (!this.noise) { this.noise = ctx.createBuffer(1, ctx.sampleRate / 5, ctx.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    }
    if (this.next < ctx.currentTime) this.next = ctx.currentTime + 0.05; // (the page was asleep)
    const t = TUNES[this.tune], beat = 60 / t.bpm / 2;
    while (this.next < ctx.currentTime + 0.25) {
      const s = this.step % 16, at = this.next, bar = Math.floor(this.step / 16);
      if (s % 4 === 0) this.tone('sine', 120, at, 0.16, 0.5, 42);
      if (t.hats || s % 4 === 2) this.tick(at, s % 4 === 2 ? 0.12 : 0.05);
      if (t.bass[s]) this.tone('triangle', hz(t.bass[s]), at, beat * 0.95, 0.34);
      if (s % 4 === 2) for (const n of t.chord[s >> 2]) this.tone('square', hz(n), at, 0.12, 0.035);
      if (t.lead[s] && bar % 4 > 1) this.tone('triangle', hz(t.lead[s]), at, beat * 1.4, 0.13);
      this.next += beat; this.step++;
    }
  }
  private env(at: number, len: number, level: number) { const g = this.ctx!.createGain(); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(level, at + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, at + len); g.connect(this.out!); return g; }
  private tone(type: OscillatorType, f: number, at: number, len: number, level: number, to = f) { const o = this.ctx!.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(to, at + len); o.connect(this.env(at, len, level)); o.start(at); o.stop(at + len + 0.02); }
  private tick(at: number, level: number) { const s = this.ctx!.createBufferSource(), f = this.ctx!.createBiquadFilter(); s.buffer = this.noise!; f.type = 'highpass'; f.frequency.value = 6500; s.connect(f).connect(this.env(at, 0.05, level)); s.start(at); s.stop(at + 0.08); }
}

/** The den's own music, also a stand-in: a drone that breathes, a few plucked notes that echo and
 * bend, no beat. `swell` (0 to 1) opens it up while the walls are sky. */
export class DenMusic {
  private ctx?: AudioContext; private out?: GainNode; private filter?: BiquadFilterNode; private echo?: DelayNode; private hum: OscillatorNode[] = []; private next = 0; private n = 0;
  static readonly NOTES = [25, 28, 32, 35, 37, 40, 32, 30, 28, 23];

  hush() {
    const { ctx, out, hum } = this; if (!ctx || !out) return;
    out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(0, ctx.currentTime, 0.12); for (const o of hum) o.stop(ctx.currentTime + 0.8);
    setTimeout(() => out.disconnect(), 900); this.out = undefined; this.hum = [];
  }
  private begin(ctx: AudioContext, to: AudioNode) {
    const out = ctx.createGain(), filter = ctx.createBiquadFilter(), echo = ctx.createDelay(1.5), back = ctx.createGain(), t = ctx.currentTime;
    out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(0.8, t + 2.5); out.connect(to); filter.type = 'lowpass'; filter.Q.value = 5; filter.frequency.value = 420; filter.connect(out);
    echo.delayTime.value = 0.62; back.gain.value = 0.55; echo.connect(back).connect(echo); echo.connect(out);
    const run = (o: OscillatorNode) => { o.start(); this.hum.push(o); return o; }, osc = (type: OscillatorType, f: number) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; return run(o); }, wave = (f: number, by: number, p: AudioParam) => { const g = ctx.createGain(); g.gain.value = by; osc('sine', f).connect(g).connect(p); };
    // The drone: a low fifth, each voice drifting a little out of tune with the next.
    [[1, 0.13], [1.004, 0.13], [8, 0.08], [13, 0.045], [13.06, 0.045], [17, 0.03]].forEach(([semi, level], i) => { const o = osc(i < 3 ? 'triangle' : 'sawtooth', hz(semi + 12)), g = ctx.createGain(); g.gain.value = level; o.connect(g).connect(filter); wave(0.07 + i * 0.031, 5 + i, o.detune); });
    wave(0.09, 170, filter.frequency); wave(0.23, 0.012, echo.delayTime);
    Object.assign(this, { ctx, out, filter, echo }); this.next = t + 1.5;
  }
  update(swell: number) {
    const j = jukebox('den'); if (!j) { if (this.out) this.hush(); return; }
    if (!this.out) this.begin(j.ctx, j.out);
    const ctx = this.ctx!; this.filter!.frequency.setTargetAtTime(420 + swell * 1500, ctx.currentTime, 0.4);
    if (this.next < ctx.currentTime) this.next = ctx.currentTime + 0.05;
    while (this.next < ctx.currentTime + 0.25) {
      const at = this.next, o = ctx.createOscillator(), g = ctx.createGain(), f = hz(DenMusic.NOTES[(this.n * 3) % DenMusic.NOTES.length] + (swell > 0.5 && this.n % 2 ? 12 : 0)); o.type = 'triangle';
      o.frequency.setValueAtTime(f * 0.965, at); o.frequency.exponentialRampToValueAtTime(f, at + 0.16); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(0.075, at + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, at + 1.5); o.connect(g); g.connect(this.out!); g.connect(this.echo!); o.start(at); o.stop(at + 1.6);
      this.n++; this.next += (swell > 0.5 ? 0.62 : 1.24) * (this.n % 4 ? 1 : 2);
    }
  }
}
