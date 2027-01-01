import { audio, environment } from '../sound';

// What the pieces from the Company Store sound like, and its till. Everything goes through the ENVIRONMENT slider and the sound switch.

let noise: AudioBuffer | undefined;
/** `hz` above 0 rings, below 0 is air of that pitch; `len` seconds, `end` where the pitch goes. */
function hit(hz: number, volume: number, len: number, delay = 0, end = hz) {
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
/** The till: `n` caps, more or less, into the drawer. */
export function till(n = 3) { for (let i = 0; i < Math.min(6, n); i++) hit(1700 + ((i * 370) % 900), 0.022, 0.09, i * 0.055); hit(2350, 0.03, 0.5, 0.1 + Math.min(6, n) * 0.05); hit(3140, 0.014, 0.42, 0.11 + Math.min(6, n) * 0.05); }
