import { fineCanvas, fineTexture } from './fine';
import Phaser from 'phaser';
import { C, text } from './decor';
import { HH, HW, iso } from './iso';
import { type Pt, canvas, poly, put, rng } from './draw';
import { FLOORS as LEVELS, type Level, levelOf } from './rooms';
import type { BunkerScene } from './BunkerScene';
import { audio, environment } from './sound';
import { type Arrival, goTo } from './world';

// The cage elevator, the same in every room it stops at: set into the back-right wall
// (gy = 0), about two tiles wide. A teal steel frame, riveted, a little rust, a folding
// brass gate, the car behind it, and over the top a half-round floor dial whose arrow
// points at the level you're on.
//
// E (or a click) opens its brass button panel, one button per floor in FLOORS
// (src/rooms.ts): it only goes between floors (rooms on a floor are joined by doorways).
// A floor that's open takes you to where the car arrives on it: he steps in, the gate closes, the
// car rattles and drops, the levels slide past in the dark with the dial turning, and the
// gate opens in the other room. About four seconds; a click skips it. The other room is
// built while the car is in the shaft, in the same page (src/world.ts), and the address
// follows (?room=...). The sound follows the HUD's switch (src/sound.ts).

const FT = 70, K = HH / HW, SX = HW / FT;
/** The opening: half its width in tiles, its height in px; the car's depth behind the wall, in tiles. */
export const LIFT = { half: 1.0, h: 172, deep: 1.0 };
const FRAME = { side: 0.28, head: 40, dial: 46 };   // the posts (tiles), the header and the dial over it (px)
const RIDE = { walk: 0.55, gate: 0.5, drop: 2.3, hold: 0.25, open: 0.55 };

/** Cut the opening out of a flat wall canvas (the room's own wall painter calls this). */
export function cutLift(ctx: CanvasRenderingContext2D, at: number, floor: number) {
  ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = '#000';
  ctx.fillRect((at - LIFT.half) * FT, floor - LIFT.h, LIFT.half * 2 * FT, LIFT.h);
  ctx.restore();
}

/** A small sound kit for the ride, made on the spot; silent unless the HUD's switch is on. */
class Sounds {
  private hum: { o: OscillatorNode; g: GainNode; a: AudioContext } | null = null;
  private ctx() { return audio(); }
  private noise(dur: number, freq: number, gain: number, at = 0) {
    const a = this.ctx(); if (!a) return;
    const b = a.createBuffer(1, Math.round(a.sampleRate * dur), a.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.1; g.gain.value = gain;
    s.connect(f).connect(g).connect(environment(a)); s.start(a.currentTime + at);
  }
  /** The gate: a run of clacks as it folds, and a clank as it meets the post. */
  gate() { for (let i = 0; i < 6; i++) this.noise(0.03, 2400 + Math.random() * 800, 0.05, i * 0.07); this.noise(0.12, 700, 0.14, 0.45); }
  /** The motor's low hum and the car's rattle, for as long as it runs. */
  start() {
    const a = this.ctx(); if (!a || this.hum) return;
    const o = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain();
    o.type = 'sawtooth'; o.frequency.value = 52; f.type = 'lowpass'; f.frequency.value = 240;
    g.gain.setValueAtTime(0, a.currentTime); g.gain.linearRampToValueAtTime(0.07, a.currentTime + 0.4);
    o.connect(f).connect(g).connect(environment(a)); o.start();
    this.hum = { o, g, a };
    for (let t = 0.1; t < RIDE.drop; t += 0.09 + Math.random() * 0.12) this.noise(0.04, 900 + Math.random() * 1400, 0.035, t);
  }
  stop() {
    const h = this.hum; if (!h) return;
    const a = h.a;
    h.g.gain.linearRampToValueAtTime(0, a.currentTime + 0.3); h.o.stop(a.currentTime + 0.35); this.hum = null;
  }
  ding() {
    const a = this.ctx(); if (!a) return;
    for (const [f, at] of [[1318, 0], [988, 0.18]] as const) {
      const o = a.createOscillator(), g = a.createGain();
      o.frequency.value = f; g.gain.setValueAtTime(0.0001, a.currentTime + at);
      g.gain.exponentialRampToValueAtTime(0.09, a.currentTime + at + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + at + 1.1);
      o.connect(g).connect(environment(a)); o.start(a.currentTime + at); o.stop(a.currentTime + at + 1.2);
    }
  }
}

export class Elevator {
  private scene: BunkerScene;
  private at: number;
  private level: Level;
  private gateTex: Phaser.Textures.CanvasTexture;
  private dialTex: Phaser.Textures.CanvasTexture;
  private gateFlat = fineCanvas(LIFT.half * 2 * FT, LIFT.h);
  private dialFlat = fineCanvas(FRAME.dial * 2 + 16, FRAME.dial + 8);
  private open = 1;        // the gate: 0 shut .. 1 folded aside
  private needle: number;  // where the dial's arrow points, in levels
  private shake = 0;
  private sounds = new Sounds();
  private steps: { t: number; run: (k: number, first: boolean) => void; dur: number; began?: boolean }[] = [];
  private stepT = 0;
  private skip: (() => void) | null = null;
  private panel = document.getElementById('lift')!;
  private rideEl = document.getElementById('ride')!;
  private rideCv = this.rideEl.querySelector('canvas')!;
  private bulb!: Phaser.GameObjects.Image;
  private parts: Phaser.GameObjects.Image[] = [];

  constructor(scene: BunkerScene, at: number) {
    this.scene = scene; this.at = at;
    this.level = levelOf(scene.room.id) ?? LEVELS[0];
    this.needle = this.level.n;
    const rand = rng(31);

    // The car behind the opening (the wall's hole shows it), then the frame, the gate and the dial on the wall.
    put(scene, 'liftCar', paintCar(rand));
    const o = iso(at, 0);
    scene.add.image(o.x, o.y, 'liftCar').setOrigin(CAR.ox / CAR.w, CAR.oy / CAR.h).setDepth(-5001).setPipeline('Light2D');
    const lamp = iso(at - 0.1, -LIFT.deep * 0.55);
    this.bulb = scene.add.image(lamp.x, lamp.y - LIFT.h + 18, 'glow').setTint(0xffd59a).setBlendMode(Phaser.BlendModes.ADD).setScale(0.9, 0.7).setAlpha(0.5).setDepth(-5000.5);

    const fw = (LIFT.half + FRAME.side) * 2, fh = LIFT.h + FRAME.head + FRAME.dial + 6;
    shear(scene, 'liftFrame', fw, fh, (ctx, w, h) => paintFrame(ctx, w, h, rand));
    const frame = scene.onWall('liftFrame', 'ne', at, fh / 2).setDepth(-4950);
    this.gateTex = fineTexture(scene, 'liftGate', LIFT.half * 2 * HW, LIFT.h + LIFT.half * 2 * HH);
    const gate = scene.add.image(o.x, o.y - LIFT.h / 2, 'liftGate').setDepth(at + 0.05).setPipeline('Light2D').setName('ne');
    const dw = this.dialFlat.c.width / FT;
    this.dialTex = fineTexture(scene, 'liftDial', dw * HW, this.dialFlat.c.height + dw * HH);
    scene.onWall('liftDial', 'ne', at, LIFT.h + FRAME.head + this.dialFlat.c.height / 2 + 2).setDepth(-4940).setPipeline('Light2D');
    this.parts = [frame, gate];
    // What glows when it's lit: one outline round the whole of it (frame, dial and gate as one).
    shear(scene, 'liftOutline', fw, fh, (ctx, w, h) => {
      const top = h - LIFT.h - FRAME.head;
      ctx.fillStyle = '#fff'; ctx.fillRect(0, top, w, h - top);
      ctx.beginPath(); ctx.arc(w / 2, top + 1, FRAME.dial + 5, Math.PI, 0); ctx.fill();
    });
    const outline = scene.onWall('liftOutline', 'ne', at, fh / 2).setDepth(-4951).setAlpha(0);
    scene.solids.push({ x0: at - LIFT.half - FRAME.side, y0: 0, x1: at - LIFT.half + 0.05, y1: 0.32 }, { x0: at + LIFT.half - 0.05, y0: 0, x1: at + LIFT.half + FRAME.side, y1: 0.32 });
    this.drawGate(); this.drawDial();

    scene.interact.add({
      name: 'Elevator', kind: 'object', shapes: this.parts, outline: [outline], reach: 1.3,
      spot: () => ({ x: at, y: 0.95 }),
      promptAt: () => { const p = iso(at, 0); return { x: p.x, y: p.y - fh - 14 }; },
      tagAt: () => { const p = iso(at, 0); return { x: p.x, y: p.y - fh + 6 }; },
      prompt: () => 'E · Call the elevator', verb: () => 'Ride',
      use: () => this.openPanel(),
    });
    this.setupPanel();
    this.rideEl.addEventListener('click', () => this.skip?.(), { signal: scene.life });
    scene.events.once('shutdown', () => { this.panel.hidden = true; this.sounds.stop(); this.steps = []; this.skip = null; });
    scene.input.on('pointerdown', () => { if (scene.hold) this.skip?.(); });
    scene.events.on('update', (_t: number, dtMs: number) => this.update(Math.min(dtMs, 50) / 1000));

    // Coming in from another level: the ride's last moment, then the gate opens here.
    const ride = scene.arrival;
    if (ride?.kind === 'lift' && ride.to === this.level.n) this.arrive(ride);
    else this.showRide(false);
  }

  // ---------- the panel ----------

  private setupPanel() {
    const box = this.panel.querySelector('.buttons')!, display = this.panel.querySelector('.display')!;
    box.innerHTML = '';
    for (const l of LEVELS) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'btn' + (l.n === this.level.n ? ' here' : '') + (l.closed ? ' closed' : '');
      b.innerHTML = `<i>${l.n}</i><span>${l.name}</span>`;
      b.addEventListener('click', () => this.press(l));
      box.append(b);
    }
    const close = () => { this.panel.hidden = true; }, on = { signal: this.scene.life };
    this.panel.querySelector('.x')!.addEventListener('click', close, on);
    this.panel.addEventListener('click', (e) => { if (e.target === this.panel) close(); }, on);
    window.addEventListener('keydown', (e) => {
      if (this.panel.hidden) return;
      if (e.key === 'Escape') close();
      const l = LEVELS.find((q) => String(q.n) === e.key);
      if (l) this.press(l);
    }, on);
    this.say = (s: string) => { display.textContent = s; display.classList.remove('blink'); void (display as HTMLElement).offsetWidth; display.classList.add('blink'); };
  }
  private say = (_s: string) => {};

  private openPanel() {
    this.say('SELECT A LEVEL');
    this.panel.querySelector('.display')!.classList.remove('blink');
    this.panel.hidden = false;
  }

  private press(l: Level) {
    if (l.closed) return this.say(`${l.n} · ${l.closed}`);
    if (l.n === this.level.n) return this.say(`${l.n} · ${l.name} · YOU ARE HERE`);
    this.say(`GOING ${l.n > this.level.n ? 'DOWN' : 'UP'} · ${l.name}`);
    this.panel.querySelectorAll('.btn').forEach((b, i) => b.classList.toggle('lit', LEVELS[i] === l));
    this.scene.time.delayedCall(350, () => { this.panel.hidden = true; this.depart(l); });
  }

  // ---------- the ride ----------

  /** Run steps one after the other: each gets 0..1 over its time. */
  private run(steps: { dur: number; run: (k: number, first: boolean) => void }[], done: () => void) {
    let t = 0;
    this.steps = steps.map((s) => { const out = { ...s, t }; t += s.dur; return out; });
    this.steps.push({ t, dur: 0, run: () => done() });
    this.stepT = 0;
  }

  private depart(l: Level) {
    const scene = this.scene, from = this.level.n, start = { ...scene.here };
    const inside = { x: this.at, y: -LIFT.deep * 0.5 }, door = { x: this.at, y: 0.95 };
    scene.hold = true;
    let gone = false;
    const go = () => {
      if (gone) return; gone = true;
      this.sounds.stop();
      this.showRide(true); this.drawRide(l.n, from, l.n, 1);
      goTo(l.arrive!, { kind: 'lift', from, to: l.n });
    };
    this.skip = go;
    const walk = (a: { x: number; y: number }, b: { x: number; y: number }) => (k: number) => {
      const e = Phaser.Math.Easing.Sine.InOut(k);
      scene.place({ x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e }, k < 1 ? 'NE' : 'S');
    };
    const d1 = Math.hypot(door.x - start.x, door.y - start.y);
    this.run([
      { dur: Math.min(0.6, d1 / 3.4), run: walk(start, door) },
      { dur: RIDE.walk, run: walk(door, inside) },
      { dur: RIDE.gate, run: (k, first) => { if (first) this.sounds.gate(); this.open = 1 - k; this.drawGate(); } },
      { dur: 0.35, run: (k, first) => { this.shake = 1 - k; if (first) { this.sounds.start(); scene.cameras.main.shake(350, 0.003); } } },
      { dur: RIDE.drop, run: (k, first) => {
        if (first) this.showRide(true);
        const e = ease(k);
        this.needle = from + (l.n - from) * e; this.drawDial();
        this.drawRide(from + (l.n - from) * e, from, l.n, Math.min(1, k * 5));
      } },
      { dur: RIDE.hold, run: () => this.sounds.stop() },
    ], go);
  }

  private arrive(ride: Extract<Arrival, { kind: 'lift' }>) {
    const scene = this.scene, inside = { x: this.at, y: -LIFT.deep * 0.5 }, out = { x: this.at, y: 1.15 }, to = ride.at ?? out;
    scene.hold = true; this.open = 0; this.drawGate();
    scene.place(inside, 'S');
    this.showRide(true);
    this.drawRide(ride.to, ride.from, ride.to, 1);
    const finish = () => {
      this.showRide(false); this.open = 1; this.drawGate();
      scene.place(to, 'S'); scene.hold = false; this.skip = null; this.steps = [];
    };
    this.skip = finish;
    this.run([
      { dur: 0.25, run: (k) => this.drawRide(ride.to - (ride.to - ride.from) * 0.03 * (1 - k), ride.from, ride.to, 1) },
      { dur: 0.45, run: (k, first) => { this.rideEl.style.opacity = String(1 - k); if (first) this.sounds.ding(); } },
      { dur: RIDE.open, run: (k, first) => { if (first) { this.showRide(false); this.sounds.gate(); } this.open = k; this.drawGate(); } },
      { dur: 0.6, run: (k) => { const e = Phaser.Math.Easing.Sine.InOut(k); scene.place({ x: inside.x + (to.x - inside.x) * e, y: inside.y + (to.y - inside.y) * e }, 'S'); } },
    ], finish);
  }

  private showRide(on: boolean) {
    this.rideEl.hidden = !on;
    this.rideEl.style.opacity = '1';
    if (on) { this.rideCv.width = innerWidth; this.rideCv.height = innerHeight; }
  }

  private update(dt: number) {
    if (this.steps.length) {
      this.stepT += dt;
      while (this.steps.length) {
        const s = this.steps[0], k = s.dur ? Math.min(1, (this.stepT - s.t) / s.dur) : 1;
        if (this.stepT < s.t) break;
        s.run(Math.max(0, k), !s.began); s.began = true;
        if (k < 1) break;
        this.steps.shift();
      }
    }
    this.bulb.setAlpha(0.45 + 0.08 * Math.sin(performance.now() / 90) * (this.shake > 0 ? 3 : 0.3));
  }

  // ---------- drawing ----------

  /** The folding brass gate: diamond lattice between upright bars, gathered to the left as it opens. */
  private drawGate() {
    const { c, ctx } = this.gateFlat, w = c.width, h = c.height;
    ctx.clearRect(0, 0, w, h);
    const n = 11, folded = 16, span = folded + (w - 8 - folded) * (1 - this.open), gap = span / (n - 1);
    const xs = Array.from({ length: n }, (_, i) => 4 + i * gap);
    ctx.lineCap = 'round';
    // The lattice: crossed straps between neighbouring bars, in three tiers.
    const tiers = 4, th = (h - 20) / tiers;
    for (let i = 0; i < n - 1; i++) for (let t = 0; t < tiers; t++) {
      const y0 = 10 + t * th, y1 = y0 + th;
      for (const [a, b] of [[[xs[i], y0], [xs[i + 1], y1]], [[xs[i], y1], [xs[i + 1], y0]]] as const) {
        ctx.strokeStyle = '#5a4214'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
        ctx.strokeStyle = '#d6aa4a'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      }
    }
    for (const [i, x] of xs.entries()) {
      ctx.fillStyle = '#4a3410'; ctx.fillRect(x - 2.2, 2, 4.4, h - 4);
      ctx.fillStyle = i === n - 1 ? '#f0cc70' : '#c89a3a'; ctx.fillRect(x - 1.4, 2, 2.4, h - 4);
      ctx.fillStyle = 'rgba(255,240,200,0.5)'; ctx.fillRect(x - 1.2, 4, 0.8, h - 8);
      for (let t = 0; t <= tiers; t++) { ctx.fillStyle = '#3a2808'; ctx.beginPath(); ctx.arc(x, 10 + t * th, 1.6, 0, Math.PI * 2); ctx.fill(); }
    }
    // Top and bottom tracks, and the handle on the leading bar.
    for (const y of [1, h - 5]) { ctx.fillStyle = '#3a2a10'; ctx.fillRect(0, y, w, 4); ctx.fillStyle = '#a07a2a'; ctx.fillRect(0, y, w, 1.5); }
    const hx = xs[n - 1];
    ctx.fillStyle = '#2a1e0a'; ctx.fillRect(hx + 1, h * 0.52 - 9, 5, 18); ctx.fillStyle = '#e8c060'; ctx.fillRect(hx + 2, h * 0.52 - 8, 2, 16);
    // A little green-black tarnish low down where boots kick it.
    for (let k = 0; k < 18; k++) { ctx.fillStyle = `rgba(40,70,40,${0.15 + Math.random() * 0.2})`; ctx.fillRect(Math.random() * span, h - 10 - Math.random() * 20, 2, 2); }
    shearInto(this.gateTex, c);
  }

  /** The half-round dial: 0 to 4 across the top, the arrow on the level it's at. */
  private drawDial() {
    const { c, ctx } = this.dialFlat, w = c.width, h = c.height, cx = w / 2, cy = h - 3, r = FRAME.dial;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#3a2a10'; ctx.beginPath(); ctx.arc(cx, cy, r + 5, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c8973a'; ctx.beginPath(); ctx.arc(cx, cy, r + 3, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#efe2c0'; ctx.beginPath(); ctx.arc(cx, cy, r - 1, Math.PI, 0); ctx.closePath(); ctx.fill();
    const max = LEVELS.length - 1, ang = (n: number) => Math.PI + (n / max) * Math.PI;
    for (const l of LEVELS) {
      const a = ang(l.n), x = cx + Math.cos(a) * (r - 11), y = cy + Math.sin(a) * (r - 11);
      text(ctx, String(l.n), x, y + 1, 9, l.closed ? '#8a7a5a' : C.teal);
      ctx.strokeStyle = '#3a2a10'; ctx.lineWidth = 1.5; ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r - 3), cy + Math.sin(a) * (r - 3)); ctx.lineTo(cx + Math.cos(a) * (r - 1), cy + Math.sin(a) * (r - 1)); ctx.stroke();
    }
    const a = ang(this.needle);
    ctx.strokeStyle = '#2a1608'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * (r - 18), cy + Math.sin(a) * (r - 18)); ctx.stroke();
    ctx.strokeStyle = C.red; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * (r - 18), cy + Math.sin(a) * (r - 18)); ctx.stroke();
    ctx.fillStyle = '#3a2a10'; ctx.beginPath(); ctx.arc(cx, cy, 4, Math.PI, 0); ctx.fill();
    shearInto(this.dialTex, c);
  }

  /**
   * The ride, seen from inside the car through the closed gate: the shaft wall going by,
   * each level's landing door with its number, the dial on top turning. `at` is where the
   * car is, in levels (fractional while it moves).
   */
  private drawRide(at: number, from: number, to: number, fade: number) {
    const cv = this.rideCv, ctx = cv.getContext('2d')!, W = cv.width, H = cv.height;
    const sh = this.shake > 0 || (at !== to && at !== from) ? (Math.random() - 0.5) * 3 : 0;
    ctx.setTransform(1, 0, 0, 1, sh, sh * 0.6);
    ctx.fillStyle = '#07090a'; ctx.fillRect(-10, -10, W + 20, H + 20);
    const cx = W / 2, view = { x: cx - Math.min(W * 0.36, 300), w: Math.min(W * 0.72, 600), y: H * 0.16, h: H * 0.68 };
    // The shaft: rough concrete and rock, banded, moving past.
    const pxPerLevel = H * 1.15, y0 = -at * pxPerLevel;
    ctx.save(); ctx.beginPath(); ctx.rect(view.x, view.y, view.w, view.h); ctx.clip();
    const g = ctx.createLinearGradient(view.x, 0, view.x + view.w, 0);
    g.addColorStop(0, '#0d0f0f'); g.addColorStop(0.5, '#1b1c1a'); g.addColorStop(1, '#0d0f0f');
    ctx.fillStyle = g; ctx.fillRect(view.x, view.y, view.w, view.h);
    const r = rng(5);
    for (let k = -2; k < LEVELS.length * 9; k++) { // stone courses and the odd beam
      const y = view.y + view.h / 2 + y0 + k * (pxPerLevel / 9);
      if (y < view.y - 40 || y > view.y + view.h + 40) { r(); r(); continue; }
      ctx.fillStyle = `rgba(255,240,210,${0.025 + r() * 0.03})`; ctx.fillRect(view.x, y, view.w, 2);
      if (r() < 0.35) { ctx.fillStyle = '#2a2018'; ctx.fillRect(view.x, y + 6, view.w, 12); ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(view.x, y + 18, view.w, 3); }
    }
    // Each landing: a closed steel door, its number painted big, a caged lamp beside it.
    for (const l of LEVELS) {
      const y = view.y + view.h / 2 + y0 + l.n * pxPerLevel;
      if (y < view.y - view.h || y > view.y + view.h * 2) continue;
      const dw = view.w * 0.7, dx = cx - dw / 2, dh = view.h * 0.8, dy = y - dh / 2;
      ctx.fillStyle = '#1e3a35'; ctx.fillRect(dx, dy, dw, dh);
      ctx.fillStyle = '#16302b'; ctx.fillRect(dx + dw / 2 - 2, dy, 4, dh);
      ctx.fillStyle = C.gold; ctx.fillRect(dx, dy + dh * 0.6, dw, 10);
      ctx.fillStyle = '#2a1e12'; ctx.fillRect(dx - 10, dy - 30, dw + 20, 34);
      ctx.font = `400 ${Math.round(view.h * 0.11)}px "Bebas Neue", Impact, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = l.closed ? '#a08a5c' : '#ffd890';
      ctx.fillText(`${l.n} · ${l.name}`, cx, dy - 12);
      if (l.closed) { ctx.font = `400 ${Math.round(view.h * 0.05)}px "Bebas Neue", Impact, sans-serif`; ctx.fillStyle = '#c9542e'; ctx.fillText(l.closed, cx, dy + dh * 0.35); }
      const lx = dx + dw + 34, lg = ctx.createRadialGradient(lx, dy + 20, 0, lx, dy + 20, 70);
      lg.addColorStop(0, l.closed ? 'rgba(255,120,60,0.55)' : 'rgba(255,220,150,0.7)'); lg.addColorStop(1, 'rgba(255,200,120,0)');
      ctx.fillStyle = lg; ctx.fillRect(lx - 70, dy - 50, 140, 140);
      for (let k = 0; k < dw; k += 18) { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(dx + k, dy + dh - 6 - (k % 5), 2, 6); }
    }
    // Cables running down the shaft, and the dark at the top and bottom of the view.
    for (const x of [view.x + view.w * 0.08, view.x + view.w * 0.92]) { ctx.fillStyle = '#2a2a28'; ctx.fillRect(x - 2, view.y, 4, view.h); }
    const v = ctx.createLinearGradient(0, view.y, 0, view.y + view.h);
    v.addColorStop(0, 'rgba(0,0,0,0.85)'); v.addColorStop(0.25, 'rgba(0,0,0,0)'); v.addColorStop(0.75, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.85)');
    ctx.fillStyle = v; ctx.fillRect(view.x, view.y, view.w, view.h);
    ctx.restore();

    // The car: its frame round the view, the gate across it, the bulb, the dial on top.
    ctx.fillStyle = '#1d3a34'; ctx.fillRect(view.x - 40, view.y - 60, view.w + 80, 60); ctx.fillRect(view.x - 40, view.y + view.h, view.w + 80, 70);
    ctx.fillRect(view.x - 40, view.y, 40, view.h); ctx.fillRect(view.x + view.w, view.y, 40, view.h);
    ctx.fillStyle = C.gold; ctx.fillRect(view.x - 40, view.y + view.h, view.w + 80, 8);
    for (let x = view.x - 30; x < view.x + view.w + 40; x += 22) for (const y of [view.y - 50, view.y + view.h + 20]) { ctx.fillStyle = '#0f221e'; ctx.beginPath(); ctx.arc(x, y, 2.5, 0, Math.PI * 2); ctx.fill(); }
    // The gate, from inside: a few heavy bars, the lattice only in narrow bands top and
    // bottom and across the middle, so the landings' names read between them.
    const n = 6, gap = view.w / (n - 1), bw = Math.max(10, view.w * 0.022);
    ctx.lineCap = 'round';
    const bands = [[0, 0.1], [0.47, 0.55], [0.9, 1]];
    for (let i = 0; i < n - 1; i++) for (const [b0, b1] of bands) {
      const ya = view.y + view.h * b0, yb = view.y + view.h * b1, xa = view.x + i * gap, xb = xa + gap;
      for (const [a, b] of [[[xa, ya], [xb, yb]], [[xa, yb], [xb, ya]]] as const) {
        ctx.strokeStyle = '#3a2808'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
        ctx.strokeStyle = '#c89a3a'; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      }
      for (const y of [view.y + view.h * b0, view.y + view.h * b1]) { ctx.fillStyle = '#3a2808'; ctx.fillRect(xa, y - 3, gap, 6); ctx.fillStyle = '#b08430'; ctx.fillRect(xa, y - 2, gap, 2); }
    }
    for (let i = 0; i < n; i++) {
      const x = view.x + i * gap, g2 = ctx.createLinearGradient(x - bw / 2, 0, x + bw / 2, 0);
      g2.addColorStop(0, '#5a4014'); g2.addColorStop(0.35, '#f0c868'); g2.addColorStop(1, '#6a4a16');
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x - bw / 2 + 3, view.y, bw, view.h);
      ctx.fillStyle = g2; ctx.fillRect(x - bw / 2, view.y, bw, view.h);
    }
    const bulb = ctx.createRadialGradient(cx, view.y - 70, 0, cx, view.y - 70, view.h * 0.9);
    const flick = 0.22 + 0.06 * Math.random();
    bulb.addColorStop(0, `rgba(255,214,150,${flick})`); bulb.addColorStop(1, 'rgba(255,214,150,0)');
    ctx.fillStyle = bulb; ctx.fillRect(0, 0, W, H);
    // The dial.
    const dr = Math.min(70, W * 0.08), dcx = cx, dcy = view.y - 10;
    ctx.fillStyle = '#3a2a10'; ctx.beginPath(); ctx.arc(dcx, dcy, dr + 8, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#efe2c0'; ctx.beginPath(); ctx.arc(dcx, dcy, dr, Math.PI, 0); ctx.closePath(); ctx.fill();
    const max = LEVELS.length - 1;
    ctx.font = `400 ${Math.round(dr * 0.32)}px "Bebas Neue", Impact, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const l of LEVELS) { const a = Math.PI + (l.n / max) * Math.PI; ctx.fillStyle = l.n === to ? C.red : l.closed ? '#8a7a5a' : C.teal; ctx.fillText(String(l.n), dcx + Math.cos(a) * dr * 0.75, dcy + Math.sin(a) * dr * 0.75); }
    const a = Math.PI + (at / max) * Math.PI;
    ctx.strokeStyle = '#2a1608'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(dcx, dcy); ctx.lineTo(dcx + Math.cos(a) * dr * 0.55, dcy + Math.sin(a) * dr * 0.55); ctx.stroke();
    ctx.fillStyle = '#3a2a10'; ctx.beginPath(); ctx.arc(dcx, dcy, 6, Math.PI, 0); ctx.fill();
    ctx.font = '13px "Pixelify Sans", monospace'; ctx.fillStyle = 'rgba(239,226,192,0.55)';
    ctx.fillText(at === to ? `${LEVELS[to].name}` : `GOING ${to > from ? 'DOWN' : 'UP'} · ${LEVELS[to].name}`, cx, view.y + view.h + 44);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (fade < 1) { ctx.globalCompositeOperation = 'destination-in'; ctx.fillStyle = `rgba(0,0,0,${fade})`; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; }
  }
}

const ease = (k: number) => (k < 0.2 ? 2.5 * k * k : k > 0.8 ? 1 - 2.5 * (1 - k) ** 2 : 0.1 + (k - 0.2) * (0.8 / 0.6));

/** A flat canvas sheared onto the back-right wall's plane, into a canvas texture. */
function shearInto(tex: Phaser.Textures.CanvasTexture, flat: HTMLCanvasElement) {
  const ctx = tex.getContext();
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, tex.width, tex.height);
  ctx.setTransform(SX, SX * K, 0, 1, 0, 0); ctx.drawImage(flat, 0, 0);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  tex.refresh();
}
function shear(scene: Phaser.Scene, key: string, tiles: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void) {
  const flat = fineCanvas(Math.round(tiles * FT), h);
  draw(flat.ctx, flat.c.width, h);
  const out = fineCanvas(tiles * HW, h + tiles * HH);
  out.ctx.setTransform(SX, SX * K, 0, 1, 0, 0); out.ctx.drawImage(flat.c, 0, 0);
  put(scene, key, out.c);
}

/** The frame: teal steel posts and header, riveted, a gold band, a little rust; the opening left clear. */
function paintFrame(ctx: CanvasRenderingContext2D, w: number, h: number, rand: () => number) {
  const side = FRAME.side * FT, top = h - LIFT.h - FRAME.head, open = { x: side, y: h - LIFT.h, w: w - side * 2 };
  const plate = (x: number, y: number, pw: number, ph: number) => {
    ctx.fillStyle = '#16302b'; ctx.fillRect(x, y, pw, ph);
    ctx.fillStyle = '#2b5a52'; ctx.fillRect(x + 2, y + 2, pw - 4, ph - 4);
    const g = ctx.createLinearGradient(x, y, x + pw, y); g.addColorStop(0, 'rgba(255,255,255,0.08)'); g.addColorStop(1, 'rgba(0,0,0,0.15)');
    ctx.fillStyle = g; ctx.fillRect(x + 2, y + 2, pw - 4, ph - 4);
  };
  plate(0, top, side, h - top); plate(w - side, top, side, h - top); plate(side - 2, top, w - side * 2 + 4, FRAME.head);
  // The gold band, the same height as the stripe every room has.
  ctx.fillStyle = C.gold; ctx.fillRect(0, h - 162, side, 14); ctx.fillRect(w - side, h - 162, side, 14);
  ctx.fillStyle = 'rgba(255,240,200,0.35)'; ctx.fillRect(0, h - 162, side, 2); ctx.fillRect(w - side, h - 162, side, 2);
  // Rivets down the posts and along the header.
  const rivet = (x: number, y: number) => { ctx.fillStyle = '#0f221e'; ctx.beginPath(); ctx.arc(x + 0.5, y + 0.5, 2.2, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = rand() < 0.2 ? '#8a4a1e' : '#6f9a92'; ctx.beginPath(); ctx.arc(x, y, 1.6, 0, Math.PI * 2); ctx.fill(); };
  for (let y = top + 8; y < h - 6; y += 14) { rivet(5, y); rivet(side - 5, y); rivet(w - side + 5, y); rivet(w - 5, y); }
  for (let x = side + 8; x < w - side - 4; x += 14) { rivet(x, top + 6); rivet(x, top + FRAME.head - 6); }
  // The header's name plate.
  ctx.fillStyle = '#2a1e12'; ctx.fillRect(w / 2 - 44, top + 11, 88, 18);
  ctx.fillStyle = '#efe2c0'; ctx.fillRect(w / 2 - 42, top + 13, 84, 14);
  text(ctx, 'ELEVATOR · CAR No. 2', w / 2, top + 20.5, 7.5, C.teal);
  // Its call button on the right-hand post.
  ctx.fillStyle = '#2a1e12'; ctx.fillRect(w - side + 4, h - 112, side - 8, 26);
  ctx.fillStyle = '#c8973a'; ctx.beginPath(); ctx.arc(w - side / 2, h - 99, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd890'; ctx.beginPath(); ctx.arc(w - side / 2 - 1, h - 100, 2, 0, Math.PI * 2); ctx.fill();
  // Rust and scuffs, low on the posts and weeping from the header.
  for (let n = 0; n < 60; n++) {
    const x = rand() < 0.5 ? rand() * side : w - side + rand() * side, y = h - rand() ** 2 * 60;
    ctx.fillStyle = `rgba(130,62,22,${0.25 + rand() * 0.4})`; ctx.fillRect(x, y, 1 + rand() * 3, 1 + rand() * 3);
  }
  for (let n = 0; n < 5; n++) { const x = side + rand() * (w - side * 2), y = top + FRAME.head - 2; const g = ctx.createLinearGradient(0, y, 0, y + 20); g.addColorStop(0, 'rgba(130,62,22,0.6)'); g.addColorStop(1, 'rgba(130,62,22,0)'); ctx.fillStyle = g; ctx.fillRect(x, y, 2, 20); }
  ctx.clearRect(open.x, open.y, open.w, LIFT.h);
}

/** The car behind the opening: its floor, its back wall and its left side, lit by its own bulb. */
const CAR = {
  w: (LIFT.half * 2 + LIFT.deep) * HW + 20, h: LIFT.h + (LIFT.half * 2 + LIFT.deep) * HH + 30,
  ox: LIFT.half * HW + 10, oy: LIFT.h + 14 + (LIFT.half + LIFT.deep) * HH,
};
function paintCar(rand: () => number) {
  const { c, ctx } = fineCanvas(CAR.w, CAR.h), a = -LIFT.half, b = LIFT.half, D = -LIFT.deep;
  const Q = (u: number, v: number, z = 0): Pt => [CAR.ox + (u - v) * HW, CAR.oy + (u + v) * HH - z];
  // Floor: worn diamond plate.
  poly(ctx, [Q(a, 0), Q(b, 0), Q(b, D), Q(a, D)], '#3a3c38');
  for (let n = 0; n < 160; n++) { const u = a + rand() * (b - a), v = D * rand(), [x, y] = Q(u, v); ctx.fillStyle = rand() < 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.2)'; ctx.fillRect(x, y, 3, 1.5); }
  // Back wall: teal panels, a brass handrail, a fading notice.
  poly(ctx, [Q(a, D), Q(b, D), Q(b, D, LIFT.h + 4), Q(a, D, LIFT.h + 4)], '#24504a');
  for (let u = a + 0.5; u < b; u += 0.5) { ctx.strokeStyle = 'rgba(10,25,22,0.6)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(...Q(u, D, 2)); ctx.lineTo(...Q(u, D, LIFT.h)); ctx.stroke(); }
  ctx.strokeStyle = '#c8973a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(...Q(a + 0.1, D, 66)); ctx.lineTo(...Q(b - 0.1, D, 66)); ctx.stroke();
  ctx.save(); const [nx, ny] = Q(0.25, D, 128); ctx.setTransform(SX, SX * K, 0, 1, nx, ny);
  ctx.fillStyle = '#e8dcbc'; ctx.fillRect(0, 0, 44, 30); text(ctx, 'CAPACITY', 22, 8, 6.5, C.teal); text(ctx, '8 WORKERS', 22, 16, 6.5, C.teal); text(ctx, 'OR 1 SUPERVISOR', 22, 24, 5, C.red);
  ctx.restore();
  // Left side: open bars, so it reads as a cage.
  poly(ctx, [Q(a, 0), Q(a, D), Q(a, D, LIFT.h + 4), Q(a, 0, LIFT.h + 4)], '#1b3a35');
  for (let v = 0; v > D; v -= 0.16) { ctx.strokeStyle = '#a07a2a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(...Q(a, v, 0)); ctx.lineTo(...Q(a, v, LIFT.h)); ctx.stroke(); }
  // The bulb's warm light on the inside.
  const [lx, ly] = Q(0, D * 0.5, LIFT.h - 10), g = ctx.createRadialGradient(lx, ly, 0, lx, ly, 150);
  g.addColorStop(0, 'rgba(255,210,140,0.35)'); g.addColorStop(1, 'rgba(255,210,140,0)');
  ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = g; ctx.fillRect(0, 0, CAR.w, CAR.h); ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#fff0c8'; ctx.beginPath(); ctx.arc(lx, ly, 3.5, 0, Math.PI * 2); ctx.fill();
  return c;
}
