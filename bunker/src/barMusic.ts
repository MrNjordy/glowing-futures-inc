import { jukebox } from './sound';

// Eighth-note phrases relative to the moving root. Negative entries are rests.
const TUNES = [
  { bpm:118, swing:.63, key:0, roots:[0,5,0,0,5,5,0,9,2,7,0,7],
    bass:[0,4,7,9], hooks:[[12,-1,16,19,-1,21,19,16],[-1,15,16,-1,12,-1,9,-1],[7,9,12,-1,14,16,19,-1],[22,-1,21,19,16,-1,-1,-1]] },
  { bpm:86, swing:.66, key:5, roots:[0,0,5,5,0,0,7,5,0,3,5,5,0,7,0,7],
    bass:[0,7,10,7], hooks:[[7,-1,-1,10,12,-1,-1,-1],[-1,12,15,16,19,-1,17,-1],[16,-1,12,-1,-1,10,7,-1],[3,4,7,-1,10,-1,-1,-1]] },
  { bpm:144, swing:.54, key:3, roots:[0,0,0,7,5,5,0,7,0,0,5,5,7,5,0,7],
    bass:[0,12,7,12], hooks:[[12,12,-1,16,19,-1,16,12],[7,-1,9,10,9,7,-1,-1],[19,-1,19,21,22,21,19,16],[12,7,12,-1,-1,7,9,10]] },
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
      this.ctx = ctx; this.out = ctx.createGain(); this.out.gain.value = 0.9; this.out.connect(j.out); this.next = ctx.currentTime + (this.step ? .08 : .45);
      if (!this.noise) { this.noise = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    }
    if (this.next < ctx.currentTime) this.next = ctx.currentTime + 0.05; // (the page was asleep)
    const t = TUNES[this.tune], beat = 60 / t.bpm;
    while (this.next < ctx.currentTime + .25) {
      const i = this.step % 8, bar = Math.floor(this.step / 8), m = bar % t.roots.length;
      const root = 1 + t.key + t.roots[m], at = this.next;
      const blues = this.tune === 1, rock = this.tune === 2;
      if (!(i % 2)) {
        const bass = hz(root + t.bass[i/2]);
        this.tone('triangle', bass, at, beat*1.6, .29);
        this.tone('sine', bass*2, at, .18, .095);
        if (i%4 === 0) this.tone('sine', 136, at, .22, .34, 46);
        else {
          this.tick(at, .19, blues ? .32 : .16);
          if (rock) for (const d of [.012,.028]) this.tick(at+d,.14,.08);
        }
      }
      if (i%2 || !blues) this.tick(at,.055,.075);
      if (blues ? i===0 || i===4 : rock ? i%2===1 : i===2 || i===7) {
        for (const n of [4,10,14]) {
          const f = hz(root+12+n);
          this.tone(blues?'sine':'triangle',f,at,blues?beat*3.6:.32,blues?.087:.058);
          this.tone('sine',f*2.002,at,blues?1.8:.11,.025);
        }
      }
      const phrase = (bar + Math.floor(bar/4) + Math.floor(bar/t.roots.length))%4;
      const note = t.hooks[phrase][i];
      if (note>=0 && (m%4!==3 || i<5)) {
        const f=hz(root+12+note), len=beat*(blues?2.7:rock?1.25:1.8);
        this.tone('triangle',f,at,len,.16,blues?f*1.036:f);
        this.tone('sine',f*2.003,at,len*.64,.066);
        this.tone('sine',f*(rock?3:4),at,rock?.16:.09,.043);
        if (rock || blues) this.tone('triangle',f,at+(rock?.105:.29),len*.78,.043);
      }
      this.next += beat * (i%2 ? 1-t.swing : t.swing);
      this.step++;
    }
  }
  private env(at: number, len: number, level: number) { const g = this.ctx!.createGain(); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(level, at + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, at + len); g.connect(this.out!); return g; }
  private tone(type: OscillatorType, f: number, at: number, len: number, level: number, to = f) { const o = this.ctx!.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(to, at + len); o.connect(this.env(at, len, level)); o.start(at); o.stop(at + len + 0.02); }
  private tick(at: number, level: number, len: number) { const s = this.ctx!.createBufferSource(), f = this.ctx!.createBiquadFilter(); s.buffer = this.noise!; f.type = 'highpass'; f.frequency.value = len > .1 ? 1500 : 6000; s.connect(f).connect(this.env(at, len, level)); s.start(at); s.stop(at + len); }
}

// A slow harmonic cycle. The wall animation controls the upper register.
export class DenMusic {
  private ctx?: AudioContext; private out?: GainNode; private filter?: BiquadFilterNode; private echo?: DelayNode; private hum: OscillatorNode[] = []; private next = 0; private n = 0;
  private air?: GainNode;
  static readonly chords = [[25,32,35,40,44],[21,28,32,37,40],[18,25,32,35,39],[23,30,32,37,42]];

  hush() {
    const { ctx, out, hum } = this; if (!ctx || !out) return;
    out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(0, ctx.currentTime, 0.12); for (const o of hum) o.stop(ctx.currentTime + 0.8);
    const delay = this.echo; setTimeout(() => { delay?.disconnect(); out.disconnect(); }, 900); this.out = undefined; this.hum = [];
  }
  private begin(ctx: AudioContext, to: AudioNode) {
    const out = ctx.createGain(), filter = ctx.createBiquadFilter(), echo = ctx.createDelay(1.5), back = ctx.createGain(), t = ctx.currentTime;
    out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(0.8, t + 2.5); out.connect(to); filter.type = 'lowpass'; filter.Q.value = 1.2; filter.frequency.value = 420; filter.connect(out);
    echo.delayTime.value = 0.62; back.gain.value = 0.39; echo.connect(back).connect(echo); echo.connect(out);
    const run = (o: OscillatorNode) => { o.start(); this.hum.push(o); return o; }, osc = (type: OscillatorType, f: number) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; return run(o); }, wave = (f: number, by: number, p: AudioParam) => { const g = ctx.createGain(); g.gain.value = by; osc('sine', f).connect(g).connect(p); };
    // The drone: a low fifth, each voice drifting a little out of tune with the next.
    [[1, 0.13], [1.004, 0.13], [8, 0.08], [13, 0.045], [13.06, 0.045], [17, 0.03]].forEach(([semi, level], i) => { const o = osc(i < 3 ? 'triangle' : 'sawtooth', hz(semi + 12)), g = ctx.createGain(); g.gain.value = level; o.connect(g).connect(filter); wave(0.07 + i * 0.031, 5 + i, o.detune); });
    wave(0.09, 170, filter.frequency); wave(0.23, 0.012, echo.delayTime);
    Object.assign(this, { ctx, out, filter, echo }); this.next = t + .25;
    this.air = ctx.createGain(); this.air.gain.value = 0; this.air.connect(echo); this.air.connect(out);
  }
  update(swell: number) {
    const j = jukebox('den'); if (!j) { if (this.out) this.hush(); return; }
    if (!this.out) this.begin(j.ctx, j.out);
    const ctx = this.ctx!; this.filter!.frequency.setTargetAtTime(420 + swell * 1500, ctx.currentTime, 0.4);
    this.air!.gain.setTargetAtTime(swell,ctx.currentTime,.28);
    if (this.next < ctx.currentTime) this.next = ctx.currentTime + .05;
    while (this.next < ctx.currentTime + .25) {
      const chord = DenMusic.chords[Math.floor(this.n/8)%4], i=this.n%8;
      const voice = (note:number, peak:number, attack:number, len:number, sky=false) => {
        const o=ctx.createOscillator(), g=ctx.createGain(), f=hz(note), t=this.next;
        o.type=sky?'sine':'triangle';
        o.frequency.setValueAtTime(f*(sky?1.014:.974),t);
        o.frequency.exponentialRampToValueAtTime(f,t+attack+.13);
        g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(peak,t+attack);
        g.gain.exponentialRampToValueAtTime(.0001,t+len);
        o.connect(g);
        if (sky) g.connect(this.air!);
        else { g.connect(this.filter!); g.connect(this.echo!); }
        o.start(t); o.stop(t+len+.02);
      };
      if (!i) for (const n of chord.slice(0,3)) voice(n-12,.062,1.45,7);
      if ([0,3,4,6].includes(i)) voice(chord[[1,0,0,3,2,0,4,0][i]],.092,.04,2.85);
      voice(chord[[2,4,3,1,0,2,1,3][i]]+12,.055,.32,3.1,true);
      this.n++; this.next+=.62;
    }
  }
}
