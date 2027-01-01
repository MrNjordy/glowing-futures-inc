import { audio, environment } from '../sound';

// What the pieces from the Company Store sound like, and its till. Everything goes through the ENVIRONMENT slider and the sound switch.

let noise: AudioBuffer | undefined;
/** `hz` above 0 rings, below 0 is air of that pitch; `len` seconds, `end` where the pitch goes. */
export function hit(hz: number, volume: number, len: number, delay = 0, end = hz) {
  const a = audio(); if (!a || volume < 0.0008) return;
  const t = a.currentTime + delay, g = a.createGain(); let src: AudioScheduledSourceNode, pitch: AudioParam;
  if (hz > 0) { const o = a.createOscillator(); src = o; pitch = o.frequency; o.connect(g); }
  else {
    if (!noise || noise.sampleRate !== a.sampleRate) { noise = a.createBuffer(1, a.sampleRate, a.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const s = a.createBufferSource(), f = a.createBiquadFilter(); s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.Q.value = 0.9; src = s; pitch = f.frequency; s.connect(f).connect(g);
  }
  pitch.setValueAtTime(Math.abs(hz), t); pitch.exponentialRampToValueAtTime(Math.abs(end), t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(volume, t + Math.min(0.004, len * 0.15)); g.gain.exponentialRampToValueAtTime(volume * 0.003, t + len);
  g.connect(environment(a)); src.start(t); src.stop(t + len + 0.01);
}
/** One tick of a Geiger counter. `near`: 1 beside it, 0 out of hearing. */
export const tick = (near: number) => { hit(-3100, 0.05 * near, 0.012); hit(1900 + Math.random() * 300, 0.012 * near, 0.014); };
/** A bottle out of the ice, and its cap. */
export function clunk(near: number) { hit(210, 0.05 * near, 0.09, 0, 150); hit(1480, 0.02 * near, 0.12, 0.02); hit(-5200, 0.035 * near, 0.32, 0.5, -2600); hit(620, 0.03 * near, 0.05, 0.5, 900); }
/** What is made at the workbench, as it opens and shuts: old wood on two hinges, a steel door, a shutter with bottles behind it. */
export function lid(near: number, open: boolean) { hit(-385, 0.08 * near, 0.16, open ? 0 : 0.19); hit(open ? 240 : 170, 0.028 * near, 0.26, 0, open ? 390 : 120); hit(-900, 0.03 * near, 0.09, open ? 0.02 : 0.2, -500); if (!open) hit(118, 0.07 * near, 0.1, 0.2, 80); }
export function locker(near: number, open: boolean) { hit(287, 0.032 * near, 0.23, 0, 242); hit(-2600, 0.03 * near, 0.03); hit(open ? 540 : 310, 0.03 * near, 0.3, 0.02, open ? 470 : 240); hit(1260, 0.012 * near, 0.35, 0.03, 1180); if (!open) hit(-700, 0.06 * near, 0.08, 0.01); }
export function shutter(near: number, open: boolean) { for (let i = 0; i < 9; i++) hit(-1500 - i * (open ? 90 : -60), 0.026 * near, 0.022, i * 0.034); if (open) clink(near, 0.34); }
/** Bottles, against each other. */
export function clink(near: number, delay = 0) { for (const [hz, at] of [[1740, 0], [2390, 0.07], [1980, 0.11], [2840, 0.19]] as const) hit(hz, 0.02 * near, 0.28, delay + at, hz * 0.995); }
/** Three centimetres, on iron wheels. */
export function roll(near: number) { hit(-225, 0.11 * near, 0.16); hit(-420, 0.05 * near, 0.16, 0, -300); hit(760, 0.014 * near, 0.2, 0.05, 910); hit(150, 0.04 * near, 0.07, 0.16, 110); }
/** The till: `n` caps, more or less, into the drawer. */
export function till(n = 3) { for (let i = 0; i < Math.min(6, n); i++) hit(1700 + ((i * 370) % 900), 0.022, 0.09, i * 0.055); hit(2350, 0.03, 0.5, 0.1 + Math.min(6, n) * 0.05); hit(3140, 0.014, 0.42, 0.11 + Math.min(6, n) * 0.05); }
/** Something picked up off the floor: what it is made of, and two notes up. */
export function found(what: string) {
  if (what === 'planks') { hit(260, 0.05, 0.08, 0, 210); hit(-700, 0.05, 0.06, 0.02); } else if (what === 'scrap') { hit(1180, 0.022, 0.3); hit(-2200, 0.05, 0.05); } else if (what === 'glass') clink(1); else hit(-1400, 0.05, 0.16, 0, -700);
  for (const [hz, at] of [[784, 0.08], [1175, 0.17]] as const) hit(hz, what === 'recipe' ? 0.03 : 0.018, 0.34, at);
}
/** At the workbench: a lamp comes on, a hammer on steel (or beside it), what it was all for. */
export const beat = () => hit(980, 0.02, 0.05);
export function hammer(good: boolean) { hit(-1550, 0.092, 0.04); hit(-480, 0.072, 0.09); hit(good ? 1080 : 420, good ? 0.041 : 0.03, good ? 0.4 : 0.12, 0, good ? 1062 : 380); if (good) { hit(2410, 0.013, 0.3); hit(163, 0.086, 0.09, 0, 90); } }
export function made() { for (const [hz, at] of [[523, 0], [659, 0.1], [784, 0.2], [1047, 0.32]] as const) hit(hz, 0.03, 0.5, at); }
/** In the bathtub: a hand in the soil, and mushrooms out of it. */
export function soil() { for (let i = 0; i < 4; i++) hit(-780 - i * 60, 0.082, 0.12, i * 0.13, -260); }
export function plucked() { for (let i = 0; i < 5; i++) hit(330 + i * 62, 0.03, 0.07, i * 0.08, 560 + i * 62); }
