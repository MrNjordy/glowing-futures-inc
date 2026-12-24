import { fineCanvas } from './fine';
import Phaser from 'phaser';
import type { BunkerScene } from './BunkerScene';
import { C, text } from './decor';
import { type Pt, canvas, onFront, poly, put, standing } from './draw';
import { drum, pipe } from './feeder';
import { HH, HW, iso } from './iso';
import { bottleCap } from './mine';
import { onHappening, panel, service } from './site';
import { audio, masterOutput, soundOn } from './sound';
import { bezel, casting, finish, stud } from './reactorThings';
import { gauge } from './works';

// The reactor controls in the Reactor Room, on the clear floor by the way in from the mine: where he
// feeds the reactor for CAPS at a discount, hands CAPS in for his share, and draws what has been
// released to him. This file is only how it looks and how it reacts; what it does is one line,
// service('bonds'), and the website opens the controls' screen over the room (website/bunker-entrance.js).
//
// A bench of riveted steel with a grating for a top, green light coming up through it. On it: a fuel
// rod in a glass of water, a board with the output dial and two smaller gauges, and a tray that CAPS
// come out of. In its front, the big red valve wheel. When something goes through, the wheel spins,
// the rod goes down, the needle climbs and the counter ticks.
//
// It keeps clear of the staff's way (in at gx 10.9, then along gy 4 to the west door).

/** Where it stands and the ground it covers, in tiles; he stands at `spot`, in front of it. */
export const CONTROLS = { gx: 12.2, gy: 1.5, w: 2.7, h: 0.95, spot: { x: 12.9, y: 3.4 } };
const TOP = 54, TALL = 176, PAD = 14, FT = 70;
const GLASS = { u: 0.42, v: 0.5, r: 0.25, z0: TOP + 6, z1: TOP + 78 };
const BOARD = { u0: 0.86, u1: 2.62, v: 0.3, z0: TOP, z1: TOP + 80 };
const DIAL = { u: 1.38, z: TOP + 41, r: 26 };
const WHEEL = { u: 2.2, z: 28, r: 18 }, TURNS = 6;
const BRASS: [string, string, string] = ['#e8c878', '#b8842e', '#6e4a16'];

type P3 = (u: number, v: number, z?: number) => Pt;

function paintBench() {
  const { w, h } = CONTROLS, s = standing(w, h, TALL, PAD), { ctx, P } = s, at = P as P3, wide = w * FT;
  ctx.fillStyle = 'rgba(0,0,0,0.42)'; ctx.beginPath(); for (const p of [P(0, h), P(w + 0.1, 0.1), P(w + 0.12, h + 0.12), P(0.05, h + 0.14)]) ctx.lineTo(...p); ctx.fill();
  casting(ctx, at, 0.05, 0.05, w - 0.05, h - 0.05, 0, 7, ['#9dffb0', '#5fdc7c', '#2f8a4c']);   // the glow gets out under it
  casting(ctx, at, 0, 0, w, h, 7, TOP - 5, ['#6f9a8c', '#467267', '#274a42']);
  onFront(ctx, P, h, () => {
    ctx.save(); ctx.beginPath(); ctx.rect(0, -16, wide, 9); ctx.clip(); ctx.fillStyle = '#1c1c18'; ctx.fillRect(0, -16, wide, 9);
    ctx.fillStyle = C.gold; for (let x = -10; x < wide; x += 20) { ctx.beginPath(); ctx.moveTo(x, -7); ctx.lineTo(x + 10, -7); ctx.lineTo(x + 19, -16); ctx.lineTo(x + 9, -16); ctx.fill(); } ctx.restore();
    ctx.strokeStyle = '#1f3c35'; ctx.lineWidth = 1.5; for (const x of [0.62, 1.7]) { ctx.beginPath(); ctx.moveTo(x * FT, -TOP + 6); ctx.lineTo(x * FT, -17); ctx.stroke(); }
    ctx.fillStyle = 'rgba(225,255,238,.3)'; ctx.fillRect(0, -TOP + 5, wide, 1.6);
    for (const x of [5, 38, 49, 114, 124, wide - 5]) for (const y of [-TOP + 11, -21]) { ctx.fillStyle = '#1b332d'; ctx.beginPath(); ctx.arc(x, y, 1.9, 0, 7); ctx.fill(); ctx.fillStyle = '#a8ccbe'; ctx.beginPath(); ctx.arc(x - 0.5, y - 0.6, 0.8, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#132520'; ctx.fillRect(11, -46, 106, 26);
    ctx.fillStyle = '#2a1e12'; ctx.fillRect(9, -44, 105, 24);
    ctx.fillStyle = finish(ctx, [9, -44], [9, -20], '#c3a978', '#fff5da', '#e2d2a2'); ctx.fillRect(11, -42, 101, 20); ctx.strokeStyle = C.gold; ctx.lineWidth = 1.2; ctx.strokeRect(12.5, -40.5, 98, 17);
    text(ctx, 'REACTOR CONTROLS', 61.5, -35.5, 10.4, C.red); text(ctx, 'WHAT GOES IN STAYS IN', 61.5, -26.5, 8, C.teal);
    ctx.fillStyle = '#16281f'; ctx.beginPath(); ctx.arc(WHEEL.u * FT, -WHEEL.z - 2, 8, 0, 7); ctx.fill();   // the valve's stem
  });
  // The top: a brass lip round a grating, lit from below.
  casting(ctx, at, -0.04, -0.03, w + 0.04, h + 0.05, TOP - 5, TOP, BRASS);
  poly(ctx, [P(0.05, 0.06, TOP), P(w - 0.05, 0.06, TOP), P(w - 0.05, h - 0.05, TOP), P(0.05, h - 0.05, TOP)], '#8dff9c');
  const bar = (a: Pt, b: Pt, col: string, l: number) => { ctx.strokeStyle = col; ctx.lineWidth = l; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke(); };
  for (let u = 0.1; u < w - 0.05; u += 0.115) { bar(P(u, 0.06, TOP), P(u, h - 0.05, TOP), '#3c5a50', 4.2); bar(P(u - 0.015, 0.06, TOP), P(u - 0.015, h - 0.05, TOP), '#8fb0a2', 1); }
  for (const v of [0.08, 0.5, h - 0.07]) bar(P(0.05, v, TOP), P(w - 0.05, v, TOP), '#4c6e62', 3.6);

  // Behind it all, a pipe as thick as an arm, up from the glass, over the board and down the far end.
  pipe(ctx, [at(GLASS.u, 0.16, TOP + 40), at(GLASS.u, 0.16, TOP + 98), at(w - 0.1, 0.16, TOP + 98), at(w - 0.1, 0.16, TOP)], 9);
  for (const u of [1.0, 1.75, 2.4]) { const [x, y] = at(u, 0.16, TOP + 98); ctx.fillStyle = BRASS[2]; ctx.fillRect(x - 3, y - 7.5, 6, 15); ctx.fillStyle = BRASS[0]; ctx.fillRect(x - 3, y - 7.5, 2, 15); }

  // The board: the output dial, two gauges, a strip saying what it all is.
  casting(ctx, at, BOARD.u0, BOARD.v - 0.13, BOARD.u1, BOARD.v, BOARD.z0, BOARD.z1, ['#a8ccbe', '#2c5148', '#183029']);
  onFront(ctx, P, BOARD.v, () => {
    const x0 = BOARD.u0 * FT, x1 = BOARD.u1 * FT; ctx.strokeStyle = '#8fb0a2'; ctx.lineWidth = 1.4; ctx.strokeRect(x0 + 3, -BOARD.z1 + 3, x1 - x0 - 6, BOARD.z1 - BOARD.z0 - 6);
    const x = DIAL.u * FT, y = -DIAL.z, r = DIAL.r;
    ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.arc(x + 2, y + 3, r + 4, 0, 7); ctx.fill(); ctx.fillStyle = '#c8963a'; ctx.beginPath(); ctx.arc(x, y, r + 4, 0, 7); ctx.fill(); ctx.fillStyle = '#6e4a16'; ctx.beginPath(); ctx.arc(x, y, r + 1, 0, 7); ctx.fill(); ctx.fillStyle = '#f6eed6'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    for (const [a, b, col] of [[0.8, 1.3, '#c9c3ad'], [1.3, 1.6, '#f0a83a'], [1.6, 2.2, '#6fc040']] as const) { ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y, r - 5, a * Math.PI, b * Math.PI); ctx.stroke(); }
    bezel(ctx, x, y, r);
    for (const u of [x0 + 6, x1 - 6]) for (const z of [BOARD.z0 + 6, BOARD.z1 - 6]) stud(ctx, [u, -z], 1.6);
    text(ctx, 'OUTPUT', x, y + 13, 7, C.teal);
    gauge(ctx, 2.03 * FT, -TOP - 55, 11, 0.55); gauge(ctx, 2.42 * FT, -TOP - 55, 11, 0.35);
    for (const u of [2.03, 2.42]) bezel(ctx, u * FT, -TOP - 55, 11);
    ctx.fillStyle = '#efe2c0'; ctx.fillRect(1.84 * FT, -TOP - 33, 50, 24); text(ctx, 'NNE', 1.84 * FT + 25, -TOP - 25, 9, '#1c2a24'); text(ctx, 'NUCLEAR', 1.84 * FT + 25, -TOP - 15.5, 6.4, '#2f7a2a');
  });

  // The glass: water over a glowing rod (the rod is a drawing of its own), its foot.
  drum(ctx, P, GLASS.u, GLASS.v, GLASS.r + 0.05, GLASS.z0 - 6, GLASS.z0, [BRASS[2], BRASS[1], BRASS[0]]);
  drum(ctx, P, GLASS.u, GLASS.v, GLASS.r, GLASS.z0, GLASS.z1, ['rgba(4,40,30,.95)', 'rgba(14,84,60,.92)', 'rgba(70,170,120,.9)'], 'rgba(120,220,160,.85)');

  // The tray, with CAPS in it.
  const tray = (a: number, b: number, c: number, d: number, z: number, col: string) => poly(ctx, [P(a, b, z), P(c, b, z), P(c, d, z), P(a, d, z)], col);
  casting(ctx, at, 1.62, 0.52, 2.5, 0.88, TOP, TOP + 7, BRASS); tray(1.66, 0.55, 2.46, 0.85, TOP + 7, '#2a1a08');
  for (const [u, v, g, z] of [[1.78, 0.68, 1, 0], [1.97, 0.76, 0, 0], [2.12, 0.64, 1, 0], [2.32, 0.74, 1, 0], [1.9, 0.68, 0, 4], [2.2, 0.72, 1, 4], [2.05, 0.7, 1, 6]] as const) { const [x, y] = P(u, v, TOP + 8 + z); bottleCap(ctx, x, y, 6, !!g, u * 9, 0.52); }
  // Two switches and a lamp by the glass.
  for (const [u, col] of [[0.98, '#c8432b'], [1.16, '#ffd880'], [1.34, '#c8ff7a']] as const) { drum(ctx, P, u, 0.76, 0.05, TOP, TOP + 6, ['#1a1a18', '#3a3a34', '#6a6a60'], col); }
  return s;
}

/** The fuel rod: white-hot, a brass cap on it. */
function paintRod() {
  const { c, ctx } = fineCanvas(20, 66), g = ctx.createLinearGradient(0, 8, 0, 62); g.addColorStop(0, '#fdfff0'); g.addColorStop(0.5, '#d0ff9a'); g.addColorStop(1, '#58e07a');
  ctx.fillStyle = 'rgba(190,255,170,.35)'; ctx.fillRect(3, 6, 14, 58); ctx.fillStyle = g; ctx.fillRect(6, 6, 8, 58);
  ctx.fillStyle = '#6e4a16'; ctx.fillRect(4, 3, 12, 6); ctx.fillStyle = '#e8c878'; ctx.fillRect(4, 1, 12, 5);
  return c;
}
/** What stands in front of the rod: the glass's shine, and its lid. */
function paintLid() {
  const s = standing(0.8, 0.8, 100, 6), { ctx, P } = s, z = GLASS.z1 - GLASS.z0, [x, y] = P(0.4, 0.4, 0), rx = GLASS.r * HW * Math.SQRT2;
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(x - rx * 0.66, y - z + 8, 3, z * 0.75); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(x + rx * 0.66, y - z + 12, 2, z * 0.6);
  drum(ctx, P, 0.4, 0.4, GLASS.r + 0.05, z, z + 7, [BRASS[2], BRASS[1], BRASS[0]]);
  return { c: s.c, x, y };
}
/** The red wheel, on the bench's front, turned `k` of the way to its next spoke. */
function paintWheel(k: number) {
  const { c, ctx } = fineCanvas(56, 72), r = WHEEL.r;
  ctx.translate(28, 36); ctx.transform(HW / FT, HH / FT, 0, 1, 0, 0);
  const ring = (col: string, w: number, d: number) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(d, d, r, 0, 7); for (let i = 0; i < 3; i++) { const a = ((i + k / TURNS) * Math.PI) / 3; ctx.moveTo(d - Math.cos(a) * r, d - Math.sin(a) * r); ctx.lineTo(d + Math.cos(a) * r, d + Math.sin(a) * r); } ctx.stroke(); };
  ring('rgba(0,0,0,.4)', 5, 3); ring('#7a2014', 6.5, 0); ring('#dc4a30', 4, 0); ring('rgba(255,190,160,.5)', 1, -1);
  ctx.fillStyle = '#e8c878'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, 7); ctx.fill();
  stud(ctx, [0, 0], 2.8);
  return c;
}

export class Controls {
  private wheel: Phaser.GameObjects.Image;
  private rod: Phaser.GameObjects.Image;
  private glow: Phaser.GameObjects.Image;
  private needle: Phaser.GameObjects.Graphics;
  private rodAt: { x: number; y: number };
  private t = -1;       // seconds since something went through; under 0: humming along
  private turned = 0;

  constructor(private scene: BunkerScene) {
    const { gx, gy, w, h, spot } = CONTROLS;
    const s = paintBench(), lid = paintLid(); put(scene, 'reactorBench', s.c); put(scene, 'reactorRod', paintRod()); put(scene, 'reactorLid', lid.c);
    for (let k = 0; k < TURNS; k++) put(scene, 'reactorWheel' + k, paintWheel(k));
    const body = scene.prop('reactorBench', gx, gy, w, h, { dy: PAD, solid: true });
    const on = (u: number, v: number, z: number) => { const p = iso(gx + u, gy + v); return { x: p.x, y: p.y - z }; };
    const foot = on(GLASS.u, GLASS.v, GLASS.z0), wheel = on(WHEEL.u, h, WHEEL.z); this.rodAt = { x: foot.x, y: foot.y - 6 };
    this.rod = scene.add.image(this.rodAt.x, this.rodAt.y, 'reactorRod').setOrigin(0.5, 1).setDepth(body.depth + 0.001);
    scene.add.image(foot.x, foot.y, 'reactorLid').setOrigin(lid.x / lid.c.width, lid.y / lid.c.height).setDepth(body.depth + 0.002).setPipeline('Light2D');
    this.glow = scene.add.image(foot.x, foot.y - 34, 'glow').setTint(0x9dffb0).setBlendMode(Phaser.BlendModes.ADD).setScale(0.7, 0.95).setAlpha(0.2).setDepth(body.depth + 0.003);
    this.wheel = scene.add.image(wheel.x, wheel.y, 'reactorWheel0').setDepth(body.depth + 0.003).setPipeline('Light2D');
    this.needle = scene.add.graphics().setDepth(body.depth + 0.003);
    scene.addLamp(on(1.4, 0.6, 130), iso(gx + 1.3, gy + h + 0.5), 0xd8ffd0, { radius: 290, intensity: 0.8, pool: 1.1, poolAlpha: 0.1, halo: false, steady: true });
    scene.interact.add({
      name: 'Reactor Controls', kind: 'object', shapes: [body], reach: 1.4, spot: () => spot,
      prompt: () => 'E · See to the reactor', verb: () => 'Use', use: () => service('bonds'),
    });
    onHappening((what) => { if (what.startsWith('bonds')) { this.t = 0; tick(); } }, scene.life);
  }

  update(dt: number, time: number) {
    // Opened from the Service Desk, or from an address: he's put in front of it.
    if (panel.service === 'bonds' && !this.scene.hold && this.scene.distanceTo(CONTROLS.spot) > 1) this.scene.stepUp(CONTROLS.spot, 'NW', 'bonds');
    if (this.t >= 0 && (this.t += dt) > 5) this.t = -1;
    const up = this.t < 0 ? 0 : Math.min(1, this.t / 0.5) * Math.min(1, (5 - this.t) / 2); // 0: humming, 1: at full output
    if (up) { this.turned += dt * 22 * up; this.wheel.setTexture('reactorWheel' + (Math.floor(this.turned) % TURNS)); }
    this.rod.y = this.rodAt.y - 13 * (1 - up) + 1.5 * Math.sin(time / 1100) * (1 - up);
    this.glow.setAlpha(0.16 + 0.05 * Math.sin(time / 1300) + 0.6 * up);
    // The needle, on the board's front: along it is along gx.
    const a = (1.62 + 0.03 * Math.sin(time / 700) + 0.02 * Math.sin(time / 130) + 0.5 * up) * Math.PI, { gx, gy } = CONTROLS;
    const at = (r: number) => { const q = iso(gx + DIAL.u + (Math.cos(a) * r) / FT, gy + BOARD.v); return { x: q.x, y: q.y - DIAL.z + Math.sin(a) * r }; };
    const c = at(0), e = at(DIAL.r * 0.78), b = at(-6);
    this.needle.clear().lineStyle(2.4, 0x1a1a18).lineBetween(b.x, b.y, e.x, e.y).fillStyle(0xc8432b).fillCircle(c.x, c.y, 3.4);
  }
}

/** The counter ticks faster and slower again, over the hum going up a step. */
function tick() {
  if (!soundOn()) return;
  const a = audio(); if (!a) return;
  const note = (type: OscillatorType, f0: number, f1: number, at: number, len: number, vol: number) => {
    const t = a.currentTime + at, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.3, len / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(masterOutput(a)); o.start(t); o.stop(t + len + 0.02);
  };
  note('sine', 62, 98, 0, 3.2, 0.09); note('triangle', 124, 196, 0.1, 2.8, 0.03);
  for (let k = 0, at = 0.2; k < 26; k++) { note('square', 1900 + ((k * 211) % 500), 900, at, 0.014, 0.035); at += 0.05 + 0.18 * Math.abs(k - 13) / 13 * (0.5 + ((k * 7) % 5) / 5); }
}
