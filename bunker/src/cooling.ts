import { bevel, bolt, metal } from './tunnelFinish';
import Phaser from 'phaser';
import { C, text } from './decor';
import { HH, HW, iso } from './iso';
import { put, canvas, rng, standing } from './draw';
import { cutNorth, paintDoorFrame } from './doors';
import { audio, masterOutput, soundOn } from './sound';
import { FT, U, type Ctx, layFloor, longProp, quad, raiseWall, signPlate } from './works';
import { CoolingLife } from './coolingLife';
import type { BunkerScene } from './BunkerScene';
import type { RoomContent } from './rooms';

// The Cooling Tunnel, from the Reactor Room round to Hydroponics: rings of curved
// concrete, two huge pipes along the wall (the upper one steaming, the lower one furred
// with frost), mist along the floor, green light from the Reactor end. Halfway, a heavy
// floor hatch in chains. Something knocks on it now and then, if the sound is on. Its
// furniture is in src/coolingLife.ts, drawn in src/coolingThings.ts.

const W = 16, H = 3, WALL_H = 220;
const PIPES = { gx: 3.95, gy: 0.04, fh: 0.5, tall: 176, hot: { z: 138, r: 31 }, cold: { z: 54, r: 34 } };
const HATCH = { gx: 8.9, gy: 1.78, w: 2.1, h: 1.7 };
const JOINTS = [5.4, 11.2, 14.4]; // where the hot one leaks

export class Cooling implements RoomContent {
  private scene!: BunkerScene;
  private hatch!: Phaser.GameObjects.Image;
  private hatchY = 0;
  private mist: { img: Phaser.GameObjects.Image; x: number; s: number; a: number }[] = [];
  private next = 5;
  private jolt = 0;
  private life!: CoolingLife;

  *build(scene: BunkerScene): Generator<void, void> {
    this.scene = scene;
    const rand = rng(307);
    layFloor(scene, 'coolFloor', W, H, (ctx) => paintFloor(ctx, rng(29)));
    yield;
    const gauges = [5.2, 9.3, 13.2].map((gx) => ({ gx, up: 190, at: 0 }));
    raiseWall(scene, 'coolWallNE', 'ne', W, WALL_H, (ctx, w, h) => {
      concrete(ctx, w, h, rand);
      for (const g of gauges) g.at = rand();
      cutNorth(ctx, scene.room, h);
      paintDoorFrame(ctx, scene.room, h, { jamb: '#4d6068', lintel: '#2c3d44', ink: '#e8f4ff', trim: C.gold, side: 'north' });
    });
    yield;
    raiseWall(scene, 'coolWallNW', 'nw', H, WALL_H, (ctx, w, h) => {
      concrete(ctx, w, h, rand);
      // A big slow fan behind its guard, and a word about the weather.
      const x = w / 2, y = h - 118; ctx.fillStyle = '#39444a'; ctx.beginPath(); ctx.arc(x, y, 54, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#12181b'; ctx.beginPath(); ctx.arc(x, y, 46, 0, Math.PI * 2); ctx.fill();
      for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2 + 0.3; ctx.fillStyle = '#5d6f78'; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, 43, a, a + 0.7); ctx.fill(); }
      ctx.strokeStyle = '#93a5ad'; ctx.lineWidth = 1.6; for (const r of [14, 28, 42]) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke(); } for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 4; ctx.beginPath(); ctx.moveTo(x - Math.cos(a) * 46, y - Math.sin(a) * 46); ctx.lineTo(x + Math.cos(a) * 46, y + Math.sin(a) * 46); ctx.stroke(); }
      for (let k = 0; k < 8; k++) {
        const a = k * Math.PI / 4;
        bolt(ctx, x + Math.cos(a) * 50, y + Math.sin(a) * 50, 2.6);
      }
      bolt(ctx, x, y, 8);
      ctx.strokeStyle = metal(ctx, x, y - 54, 0, 108, ['#e8f4f4', '#798d91', '#263338']);
      ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 53, 0, Math.PI * 2); ctx.stroke();
      signPlate(ctx, x - 56, 12, 112, 32, [['A BRISK 4 DEGREES', 11]]);
      bevel(ctx, x - 55, 13, 108, 29);
    });
    yield;
    longProp(scene, 'coolPipes', paintPipes(rand), PIPES.gx, PIPES.gy, W - PIPES.gx, PIPES.fh, PIPES.tall, 14, 'ne');
    yield;
    // The hatch, flat on the floor: he can walk over it. He'd rather not.
    const hc = paintHatch(rng(31)); put(scene, 'coolHatch', hc);
    const p = iso(HATCH.gx, HATCH.gy);
    this.hatch = scene.add.image(p.x, p.y, 'coolHatch').setDepth(-8600).setPipeline('Light2D'); this.hatchY = p.y;
    this.life = new CoolingLife(scene, { hatch: this.hatch, at: HATCH, hot: PIPES.hot.z, cold: PIPES.cold.z, pipesFrom: PIPES.gx, leak: JOINTS[1], gauges, thump: () => this.thump(0) });
    yield* this.life.build();
    yield;

    // Light: caged bulkhead lamps along the wall, the Reactor's green at the far end.
    for (const gx of [2.5, 7.0, 11.6]) { const l = iso(gx, 0), f = iso(gx, 1.5); scene.add.image(l.x, l.y - 196, 'glow').setTint(0xe4f4ff).setBlendMode(Phaser.BlendModes.ADD).setScale(0.3, 0.2).setAlpha(0.85).setDepth(-4930); scene.addLamp({ x: l.x, y: l.y - 190 }, f, 0xd4ecff, { radius: 420, intensity: 0.95, pool: 1.7, poolAlpha: 0.12, halo: false }); }
    for (const [gx, r, i, pool, a] of [[15.5, 440, 1.5, 1.9, 0.28], [13.6, 380, 0.6, 1.6, 0.1]] as const) { const f = iso(gx, 1.5); scene.addLamp({ x: f.x, y: f.y - 60 }, f, 0x6dff8a, { radius: r, intensity: i, pool, poolAlpha: a, halo: false, pulse: true }); }
    const v = iso(1.5, 0.3); scene.addLamp({ x: v.x, y: v.y - 80 }, v, 0xb890ff, { radius: 240, intensity: 0.6, pool: 0.9, poolAlpha: 0.12, halo: false, steady: true });

    // Mist along the floor, drifting; steam where the hot pipe leaks.
    for (let k = 0; k < 11; k++) {
      const gx = (k / 11) * W, m = iso(gx, 0.8 + rand() * 1.8), a = 0.1 + rand() * 0.07;
      this.mist.push({ img: scene.add.image(m.x, m.y - 8, 'glow').setTint(gx > 11 ? 0xb8ffd0 : 0xdcebf2).setScale(1.5 + rand() * 0.8, 0.4 + rand() * 0.2).setAlpha(a).setDepth(k % 3 ? -8200 : 40), x: m.x, s: rand() * 10, a });
    }
    for (const gx of JOINTS) {
      const j = iso(gx, 0.5);
      scene.add.particles(j.x, j.y - PIPES.hot.z - 18, 'glow', { lifespan: 2600, speedY: { min: -46, max: -24 }, speedX: { min: -6, max: 16 }, scale: { start: 0.05, end: 0.42 }, alpha: { start: 0.2, end: 0 }, frequency: 240, tint: 0xeef6fa }).setDepth(gx + 1.2);
    }
  }

  update(dt: number, time: number) {
    this.life.update(dt);
    this.mist.forEach((m) => { m.img.x = m.x + Math.sin(time / 5200 + m.s) * 46; m.img.setAlpha(m.a * (0.75 + 0.25 * Math.sin(time / 1900 + m.s * 2))); });
    // The knocking: only while there's someone to hear it.
    if (soundOn()) { if ((this.next -= dt) <= 0) { this.next = 14 + Math.random() * 22; this.knock(); } }
    this.jolt = Math.max(0, this.jolt - dt * 7);
    this.hatch.y = this.hatchY - this.jolt * 3;
  }

  private knock() {
    const ctx = audio(); if (!ctx || ctx.state !== 'running') return;
    for (const t of Math.random() < 0.3 ? [0, 0.2, 0.5, 0.62] : [0, 0.34, 0.68]) this.thump(0.05 + t);
  }
  /** One knock from below, `wait` seconds from now: heard with the sound on, seen either way. */
  private thump(wait: number) {
    const ctx = soundOn() ? audio() : undefined;
    if (ctx && ctx.state === 'running') {
      const far = Math.hypot(this.scene.here.x - HATCH.gx, this.scene.here.y - HATCH.gy), loud = 0.5 / (1 + far * 0.18);
      const at = ctx.currentTime + wait, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(150, at); o.frequency.exponentialRampToValueAtTime(46, at + 0.16);
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(loud, at + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.3);
      o.connect(g).connect(masterOutput(ctx)); o.start(at); o.stop(at + 0.32);
    }
    const hit = () => { this.jolt = 1; this.dust(); };
    if (wait) this.scene.time.delayedCall(wait * 1000, hit); else hit();
  }
  private dust() {
    const p = iso(HATCH.gx, HATCH.gy);
    for (let k = 0; k < 5; k++) { const d = this.scene.add.image(p.x + (k - 2) * 34, p.y + (k % 2 ? 22 : -20), 'glow').setTint(0xc8c4b8).setScale(0.06).setAlpha(0.35).setDepth(-8500); this.scene.flat(d); this.scene.tweens.add({ targets: d, y: d.y - 14, scale: 0.2, alpha: 0, duration: 700, onComplete: () => d.destroy() }); }
  }
}

/** Precast concrete, in rings, curving over: darker to the top and the foot, streaked, stencilled. */
function concrete(ctx: Ctx, w: number, h: number, rand: () => number) {
  ctx.fillStyle = '#8f9a9a'; ctx.fillRect(0, 0, w, h);
  for (let n = 0; n < w / 3; n++) { const v = rand() < 0.5 ? '60,72,74' : '190,200,198'; ctx.fillStyle = `rgba(${v},${rand() * 0.1})`; ctx.fillRect(rand() * w, rand() * h, 6 + rand() * 50, 3 + rand() * 18); }
  ctx.fillStyle = C.gold; ctx.fillRect(0, h - 98, w, 12); ctx.fillStyle = 'rgba(255,240,200,0.4)'; ctx.fillRect(0, h - 98, w, 2);
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(14,22,26,0.85)'); g.addColorStop(0.2, 'rgba(14,22,26,0.42)'); g.addColorStop(0.5, 'rgba(255,255,255,0.1)'); g.addColorStop(0.8, 'rgba(14,22,26,0.1)'); g.addColorStop(1, 'rgba(14,22,26,0.5)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  for (let x = 0; x <= w; x += FT * 1.6) { // the rings: a raised rib bowing out towards the middle
    const rib = (off: number, lw: number, col: string) => { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x + off - 10, 0); ctx.quadraticCurveTo(x + off + 12, h * 0.45, x + off - 4, h); ctx.stroke(); };
    rib(8, 20, '#192f3829'); rib(5, 14, 'rgba(20,28,32,0.4)'); rib(0, 12, '#a3aeac'); rib(-4, 3, 'rgba(255,255,255,0.35)');
    rib(5, 2, '#52656a');
    for (const y of [26, h * 0.5, h - 24]) bolt(ctx, x + (y === 26 ? -5 : y > h / 2 ? -1 : 2), y, 3);
  }
  for (let n = 0; n < w / 70; n++) { const x = rand() * w, y = 20 + rand() * 60, l = 50 + rand() * 110, s = ctx.createLinearGradient(0, y, 0, y + l); s.addColorStop(0, 'rgba(40,62,60,0.45)'); s.addColorStop(1, 'rgba(40,62,60,0)'); ctx.fillStyle = s; ctx.fillRect(x, y, 4 + rand() * 12, l); }
}

function paintFloor(ctx: Ctx, rand: () => number) {
  ctx.fillStyle = '#69757a'; ctx.fillRect(0, 0, W * U, H * U);
  for (let x = 0; x < W * U; x += 160) { const v = rand() * 12 - 6; ctx.fillStyle = `rgb(${112 + v},${124 + v},${128 + v})`; ctx.fillRect(x + 2, 0, 156, H * U); }
  for (let n = 0; n < 420; n++) { ctx.fillStyle = `rgba(${rand() < 0.5 ? '40,50,54' : '196,206,208'},${rand() * 0.14})`; ctx.fillRect(rand() * W * U, rand() * H * U, 4 + rand() * 40, 2 + rand() * 8); }
  // The drain by the pipes; the damp running to it; yellow edge lines for the cart.
  ctx.fillStyle = '#2a3438'; ctx.fillRect(3.85 * U, 62, W * U, 26); for (let x = 3.85 * U; x < W * U; x += 14) { ctx.fillStyle = '#8a979b'; ctx.fillRect(x, 64, 6, 22); ctx.fillStyle = '#c6d6d8'; ctx.fillRect(x, 64, 1.6, 20); }
  for (const y of [1.02, 2.74]) for (let x = 3.6 * U; x < W * U - 20; x += 46) { ctx.fillStyle = 'rgba(240,168,58,0.65)'; ctx.fillRect(x, y * U, 30, 6); }
  for (let n = 0; n < 11; n++) { const x = rand() * W * U, y = (1.1 + rand() * 1.8) * U, r = 26 + rand() * 50, g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(30,46,52,0.5)'); g.addColorStop(0.8, 'rgba(30,46,52,0.35)'); g.addColorStop(1, 'rgba(30,46,52,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, r * 1.5, r * 0.7, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(230,245,250,0.22)'; ctx.fillRect(x - r * 0.6, y - r * 0.2, r, 3); }
  for (let n = 0; n < 500; n++) { const k = rand(); ctx.fillStyle = `rgba(235,246,252,${0.5 * (1 - k)})`; ctx.fillRect((3.4 + rand() * 12.6) * U, (0.55 + k * k * 0.7) * U, 2 + rand() * 5, 2 + rand() * 4); } // frost creeping out from the cold pipe
}

function paintPipes(rand: () => number) {
  const L = W - PIPES.gx, s = standing(L, PIPES.fh, PIPES.tall, 14), { ctx, P } = s, K = HH / HW;
  // Drawn flat along gx on the plane of their middles, sheared: `lane(z)` puts (x px, y px) there.
  const lane = (z: number, f: () => void) => { const [x, y] = P(0, PIPES.fh, z); ctx.save(); ctx.transform(HW / FT, (HW / FT) * K, 0, 1, x, y); f(); ctx.restore(); };
  const len = L * FT, tube = (z: number, r: number, stops: [number, string][]) => lane(z, () => { const g = ctx.createLinearGradient(0, -r, 0, r); for (const [k, c] of stops) g.addColorStop(k, c); ctx.fillStyle = g; ctx.fillRect(0, -r, len, r * 2); });
  quad(ctx, [P(0, PIPES.fh, 0), P(L, PIPES.fh, 0), P(L, PIPES.fh + 0.12, 0), P(0, PIPES.fh + 0.12, 0)], 'rgba(0,0,0,0.3)');
  for (let u = 0.9; u < L; u += 2.35) for (const [a, b] of [[0, PIPES.hot.z - 24]]) { const [x, y0] = P(u, PIPES.fh * 0.5, a), y1 = P(u, PIPES.fh * 0.5, b)[1]; ctx.fillStyle = '#2f3d43'; ctx.fillRect(x - 7, y1, 14, y0 - y1); ctx.fillStyle = '#5c7078'; ctx.fillRect(x - 7, y1, 3, y0 - y1); }
  const { hot, cold } = PIPES;
  const clamp = (x: number, r: number, iced: boolean) => {
    const y = -r - 5, height = 2 * r + 10;
    ctx.fillStyle = '#14233377'; ctx.fillRect(x + 6, -r, 5, 2 * r);
    ctx.fillStyle = metal(ctx, 0, y, 0, height, iced
      ? ['#648394', '#edffff', '#8da9b7', '#385463', '#192e39']
      : ['#5f3824', '#ffd3a2', '#ad643a', '#683824', '#331a11']);
    ctx.fillRect(x - 7, y, 14, height);
    bevel(ctx, x - 7, y, 14, height, false);
    for (const v of [-r + 7, 1, r - 7]) bolt(ctx, x, v, 2.6);
  };
  // The cold one: blue steel under a fur of frost, icicles along its belly.
  tube(cold.z, cold.r, [[0, '#7d9eae'], [0.22, '#d3e6ee'], [0.5, '#93b3c1'], [1, '#3c5a66']]);
  lane(cold.z, () => {
    for (let n = 0; n < 1500; n++) { const k = rand() ** 1.6; ctx.fillStyle = `rgba(244,251,255,${0.15 + rand() * 0.4})`; ctx.beginPath(); ctx.arc(rand() * len, -cold.r + k * cold.r * 1.9, 1 + rand() * 3.2, 0, Math.PI * 2); ctx.fill(); }
    for (let n = 0; n < 60; n++) { const x = rand() * len, l = 5 + rand() * 15; ctx.fillStyle = 'rgba(226,244,252,0.85)'; ctx.beginPath(); ctx.moveTo(x - 2.4, cold.r - 3); ctx.lineTo(x + 2.4, cold.r - 3); ctx.lineTo(x, cold.r + l); ctx.fill(); }
    for (let x = 60; x < len; x += 165) { clamp(x, cold.r, true); }
    for (const x of [210, 640]) { ctx.fillStyle = '#eef8fc'; ctx.fillRect(x - 44, -12, 88, 24); bevel(ctx, x - 44, -12, 88, 24); text(ctx, '◄ COLD', x, 1, 13, '#2b5a72'); }
  });
  // The hot one: red lead paint, lagged, patched with tape.
  tube(hot.z, hot.r, [[0, '#9a4628'], [0.22, '#f0956a'], [0.5, '#c25f38'], [1, '#5e2614']]);
  lane(hot.z, () => {
    for (let n = 0; n < 260; n++) { ctx.fillStyle = `rgba(${rand() < 0.6 ? '70,26,12' : '255,200,160'},${rand() * 0.28})`; ctx.fillRect(rand() * len, -hot.r + rand() * hot.r * 2, 3 + rand() * 22, 1 + rand() * 4); }
    for (let x = 20; x < len; x += 165) { clamp(x, hot.r, false); }
    for (const gx of JOINTS) { const x = (gx - PIPES.gx) * FT; ctx.fillStyle = '#d8cfae'; ctx.fillRect(x - 15, -hot.r - 1, 30, hot.r * 2 + 2);
      ctx.fillStyle = metal(ctx, 0, -hot.r, 0, hot.r * 2, ['#7d411966', '#fffdc766', '#482111a8']);
      ctx.fillRect(x - 15, -hot.r, 30, hot.r * 2); ctx.strokeStyle = 'rgba(90,80,50,0.5)'; ctx.lineWidth = 1.5; for (let k = -2; k < 3; k++) { ctx.beginPath(); ctx.moveTo(x - 15, k * 11); ctx.lineTo(x + 15, k * 11 + 8); ctx.stroke(); } }
    for (const x of [330, 780]) { ctx.fillStyle = '#f6e6c0'; ctx.fillRect(x - 40, -12, 80, 24); bevel(ctx, x - 40, -12, 80, 24); text(ctx, 'HOT ►', x, 1, 13, C.red); }
  });
  // Where each goes into the wall, and where the cut-away room ends: its open end.
  for (const [p, rim, inside] of [[cold, '#dceef6', '#24363e'], [hot, '#e08a60', '#2a120a']] as const) {
    const [x, y] = P(L, PIPES.fh, p.z); ctx.fillStyle = metal(ctx, x, y - p.r, 0, 2 * p.r, ['#fff5d9', rim, '#25323a']); ctx.beginPath(); ctx.ellipse(x, y, p.r * 0.5, p.r, 0.12, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = metal(ctx, x, y - p.r, 0, 2 * p.r, ['#090f12', inside, rim]); ctx.beginPath(); ctx.ellipse(x, y, p.r * 0.38, p.r * 0.8, 0.12, 0, Math.PI * 2); ctx.fill();
    // A blind flange with a recessed service plug and a gasket behind the face.
    const [x0, y0] = P(0, PIPES.fh, p.z), icy = p === cold, r = p.r + 6;
    const steel = metal(ctx, x0, y0 - r, 0, 2 * r, icy
      ? ['#7595a9', '#eefcff', '#7398ac', '#384d5d']
      : ['#613621', '#e8b979', '#96583b', '#493137']);
    const ring = (offset: number, radius: number, fill: string | CanvasGradient) => {
      ctx.fillStyle = fill; ctx.beginPath();
      ctx.ellipse(x0 + offset, y0 + offset * K, radius * 0.36, radius, 0, 0, Math.PI * 2);
      ctx.fill();
    };
    ring(8, r, '#19282d');
    ring(7, r - 1, steel);
    ring(4, r, '#202326');
    ring(2, r, steel);
    ring(0, r, '#213038');
    ring(0, r - 2, steel);
    ring(0, r - 10, '#172227');
    ring(1, r - 14, icy ? '#547889' : '#743920');
    ring(0, r - 17, icy ? '#273f4d' : '#42261f');
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4;
      bolt(ctx, x0 + Math.cos(angle) * (r - 6) * 0.36, y0 + Math.sin(angle) * (r - 6), 1.9);
    }
    for (const shift of [2, 0]) {
      ctx.fillStyle = shift ? '#101c20' : steel;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const angle = (i + 0.5) * Math.PI / 3;
        ctx.lineTo(x0 + shift + Math.cos(angle) * 5, y0 + shift + Math.sin(angle) * 11);
      }
      ctx.fill();
    }
    if (icy) for (let i = 0; i < 18; i++) {
      const angle = 3.7 + i * 0.105;
      ctx.fillStyle = i % 3 ? '#e9fbffcc' : '#a7d9eb';
      ctx.fillRect(x0 + Math.cos(angle) * 13 - 1, y0 + Math.sin(angle) * (r - i % 4), 2, 2 + i % 3);
    }
  }
  return s;
}

/** The hatch: a slab of steel in a striped frame, its words, two chains across it and a padlock. */
function paintHatch(rand: () => number) {
  const { w, h } = HATCH, { c, ctx } = canvas((w + h) * HW, (w + h) * HH), X = w * U, Y = h * U;
  ctx.setTransform(HW / U, HH / U, -HW / U, HH / U, h * HW, 0);
  ctx.fillStyle = '#1c1c18'; ctx.fillRect(0, 0, X, Y);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, X, Y); ctx.clip(); ctx.fillStyle = C.gold; for (let x = -Y; x < X; x += 36) { ctx.beginPath(); ctx.moveTo(x, Y); ctx.lineTo(x + 18, Y); ctx.lineTo(x + 18 + Y, 0); ctx.lineTo(x + Y, 0); ctx.fill(); } ctx.restore();
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(13, 13, X - 26, Y - 26);
  const g = ctx.createLinearGradient(0, 0, X, Y); g.addColorStop(0, '#8a9698'); g.addColorStop(1, '#5c686c'); ctx.fillStyle = g; ctx.fillRect(17, 17, X - 34, Y - 34);
  for (let x = 30; x < X - 24; x += 14) for (let y = 30; y < Y - 24; y += 14) { ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fillRect(x, y, (x / 14 + y / 14) % 2 < 1 ? 8 : 3, (x / 14 + y / 14) % 2 < 1 ? 3 : 8); }
  for (const x of [26, X - 26]) for (let y = 27; y < Y - 20; y += 23) { ctx.fillStyle = '#2c3638'; ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill(); }
  for (let n = 0; n < 60; n++) { ctx.fillStyle = `rgba(140,66,24,${rand() * 0.35})`; ctx.fillRect(18 + rand() * (X - 40), 18 + rand() * (Y - 40), 2 + rand() * 10, 2 + rand() * 4); }
  ctx.fillStyle = '#efe2c0'; ctx.fillRect(36, 36, X - 72, Y - 72); ctx.strokeStyle = C.red; ctx.lineWidth = 3; ctx.strokeRect(41, 41, X - 82, Y - 82);
  text(ctx, 'LOWER LEVELS.', X / 2, 59, 16, C.teal); text(ctx, 'SEALED.', X / 2, 85, 20, C.red); text(ctx, 'DO NOT ASK.', X / 2, 111, 16, C.teal);
  const chain = (x0: number, y0: number, x1: number, y1: number) => { const d = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0); for (let t = 0, k = 0; t < d; t += 12, k++) { ctx.save(); ctx.translate(x0 + Math.cos(a) * t, y0 + Math.sin(a) * t); ctx.rotate(a); for (const [col, lw, dy] of [['rgba(0,0,0,0.45)', 5, 4], ['#3c4446', 5, 0], ['#b4bec0', 2, -1]] as const) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.ellipse(0, dy, 9, k % 2 ? 2.2 : 5.5, 0, 0, Math.PI * 2); ctx.stroke(); } ctx.restore(); } };
  chain(4, 26, X - 4, 26); chain(4, Y - 24, X - 4, Y - 24); chain(27, 4, 27, Y - 4); chain(X - 27, 4, X - 27, Y - 4);
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(X / 2 - 14, Y - 34, 36, 30); ctx.fillStyle = '#c8983a'; ctx.fillRect(X / 2 - 17, Y - 38, 34, 28); ctx.fillStyle = '#ffe0a0'; ctx.fillRect(X / 2 - 17, Y - 38, 34, 3); ctx.fillStyle = '#2a1a08'; ctx.beginPath(); ctx.arc(X / 2, Y - 25, 4, 0, Math.PI * 2); ctx.fill();
  return c;
}
