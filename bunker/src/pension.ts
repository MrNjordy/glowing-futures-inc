import Phaser from 'phaser';
import { C, decal, text } from './decor';
import { HH, HW, iso } from './iso';
import { type Pt, box, canvas, poly, put, rng, standing } from './draw';
import { cutWest, westBeyond } from './doors';
import { audio, soundOn } from './sound';
import type { BunkerScene } from './BunkerScene';
import type { RoomContent } from './rooms';

// The Pension Office: a quiet, cosy old savings office, warm and a little sleepy. Worn
// herringbone wood under a long faded green runner; dark wood panelling below, faded
// mustard wallpaper with a small atom pattern above (peeling here and there, neatly taped
// back; bare bunker steel where a panel is missing), the gold stripe between. Green-shaded
// bank lamps and wall lamps. A false window with a sunny landscape painted on it, lit from
// behind, its paint flaking to show a glowing green ruined skyline underneath.
//
// The landmark: the brass seniority clock on the back wall, showing time served, marked
// DAY 0 · 1x to DAY 28 · 3x, its pendulum swinging slowly (a soft tick with the sound on):
// PATIENCE IS PAID. Walls of small numbered brass drawers either side, one a little open
// with a bottle cap showing. The floor in front of the clock is kept clear for the counter
// to come. The vault's door, a heavy square bank door, stands open in the left wall.

const FT = 70, U = 100;
const W = 11, H = 9, WALL_H = 280; // snug
const CLOCK = { gx: 5.5, tiles: 2.8, dial: 186, r: 66, pivot: 112, len: 38 };
/** The drawer banks, right up against the clock's case either side. */
const DRAWERS = [[0.55, 4.0], [7.0, 10.45]] as const;
/** Brass picture lamps on the drawer banks' crowns (ne, along the wall) and a wall lamp (nw). */
const SCONCES = { ne: [3.55, 7.45], nw: [7.75], up: 196, crown: 256 };
const WINDOW = { gy: 1.9, tiles: 2.3, lo: 96, hi: 222 };
const RUNNER = { gy: 5.6, half: 0.62 };
/** The vault's door, standing open against the back of its doorway. */
const VDOOR = { len: 1.95, thick: 0.42, h: 188 };

export class Pension implements RoomContent {
  private pendulum: Phaser.GameObjects.Image;
  private lastSide = 0;

  constructor(scene: BunkerScene) {
    const rand = rng(83), room = scene.room, vd = room.doors!.west!;
    put(scene, 'penFloor', paintFloor(rng(5)));
    scene.add.image(iso(0, H).x, 0, 'penFloor').setOrigin(0, 0).setDepth(-10000).setPipeline('Light2D');

    // The false window's painting, lit from behind (unlit: it glows).
    decal(scene, 'penView', 'nw', WINDOW.tiles, WINDOW.hi - WINDOW.lo, (ctx, w, h) => paintView(ctx, w, h, rng(29)));
    scene.onWall('penView', 'nw', WINDOW.gy, (WINDOW.lo + WINDOW.hi) / 2).setDepth(-4999).resetPipeline();

    decal(scene, 'penWallNE', 'ne', W, WALL_H, (ctx, w, h) => {
      paintWall(ctx, w, h, rand, []);
      for (const [a, b] of DRAWERS) drawerBank(ctx, a * FT, b * FT, h, rand, a > 5);
      paintClock(ctx, CLOCK.gx * FT, h, rand);
      for (const gx of SCONCES.ne) pictureLamp(ctx, gx * FT, h - SCONCES.crown);
    });
    decal(scene, 'penWallNW', 'nw', H, WALL_H, (ctx, w, h) => {
      paintWall(ctx, w, h, rand, [H - 3.4]); // (flat x, in tiles: a panel missing at gy 3.4)
      // The false window's frame: it's a window, honestly.
      const cx = (H - WINDOW.gy) * FT, hw = WINDOW.tiles * FT / 2, y0 = h - WINDOW.hi, y1 = h - WINDOW.lo;
      ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = '#000'; ctx.fillRect(cx - hw, y0, hw * 2, y1 - y0); ctx.restore();
      const wood = (x: number, y: number, ww: number, hh: number) => { ctx.fillStyle = '#5a3a20'; ctx.fillRect(x, y, ww, hh); ctx.fillStyle = 'rgba(255,220,160,0.18)'; ctx.fillRect(x, y, ww, 1.5); };
      wood(cx - hw - 10, y0 - 10, hw * 2 + 20, 10); wood(cx - hw - 10, y1, hw * 2 + 20, 9); wood(cx - hw - 10, y0, 10, y1 - y0); wood(cx + hw, y0, 10, y1 - y0);
      wood(cx - 3, y0, 6, y1 - y0); wood(cx - hw, (y0 + y1) / 2 - 3, hw * 2, 6);
      ctx.fillStyle = '#c9b07a'; ctx.fillRect(cx - hw - 16, y1 + 9, hw * 2 + 32, 6);
      ctx.fillStyle = '#e8dcbc'; ctx.fillRect(cx - 50, y1 + 22, 100, 12); text(ctx, 'SCENIC VIEW · DO NOT OPEN', cx, y1 + 28.5, 4.8, '#5a3a20');
      // The vault's doorway: cut, then its frame, thick square steel with bolts.
      cutWest(ctx, room, h, vd.h);
      vaultFrame(ctx, (H - vd.at) * FT, vd.half * FT, h, vd.h!, rand);
      for (const gy of SCONCES.nw) sconce(ctx, (H - gy) * FT, h - SCONCES.up);
    });
    westBeyond(scene, { floor: '#2a3332', wall: '#1d3a38', h: vd.h, stripe: 'rgba(240,168,58,0.7)' });
    scene.add.image(0, -WALL_H, 'penWallNE').setOrigin(0, 0).setDepth(-5000).setPipeline('Light2D');
    scene.add.image(iso(0, H).x, -WALL_H, 'penWallNW').setOrigin(0, 0).setDepth(-5000).setPipeline('Light2D');

    // The clock's pendulum, behind the glass of its case.
    put(scene, 'penPendulum', paintPendulum());
    const pv = iso(CLOCK.gx, 0);
    this.pendulum = scene.add.image(pv.x, pv.y - CLOCK.pivot, 'penPendulum').setOrigin(0.5, 0.03).setDepth(-4949).setPipeline('Light2D');

    // The vault's door, open, standing back against its doorway's far side.
    const door = paintVaultDoor(rng(11));
    put(scene, 'penVaultDoor', door.c);
    const dy0 = vd.at - vd.half - 0.14 - VDOOR.thick;
    scene.prop('penVaultDoor', 0.05, dy0, VDOOR.len, VDOOR.thick, { dy: 12 });

    // A writing desk with a green bank lamp, at the front of the left wall.
    const desk = paintDesk(rng(2));
    put(scene, 'penDesk', desk.c);
    scene.prop('penDesk', 0.12, 7.15, 0.85, 1.8, { dy: 12 });
    const lampAt = iso(0.55, 7.5);
    scene.addLamp({ x: lampAt.x, y: lampAt.y - 90 }, lampAt, 0xffd890, { radius: 300, intensity: 1.1, pool: 1.3, poolAlpha: 0.14, halo: false, steady: true });
    scene.add.image(lampAt.x + 4, lampAt.y - 82, 'glow').setTint(0xa8ff8a).setBlendMode(Phaser.BlendModes.ADD).setScale(0.22, 0.1).setAlpha(0.55).setDepth(5000);

    // A bench for the patient, under the drawers on the right.
    const bench = paintBench();
    put(scene, 'penBench', bench.c);
    scene.prop('penBench', 8.0, 1.0, 2.0, 0.6, { dy: 12 });

    // Light: the wall lamps' green shades, warm under; one warm light on the clock; the
    // window's daylight that isn't.
    for (const gx of SCONCES.ne) { const p = iso(gx, 0), f = iso(gx, 1.4); scene.addLamp({ x: p.x, y: p.y - SCONCES.crown }, f, 0xffcf88, { radius: 340, intensity: 1.15, pool: 1.2, poolAlpha: 0.1, halo: false, steady: true }); }
    for (const gy of SCONCES.nw) { const p = iso(0, gy), f = iso(1.6, gy); scene.addLamp({ x: p.x, y: p.y - SCONCES.up }, f, 0xffcf88, { radius: 320, intensity: 1.0, pool: 1.1, poolAlpha: 0.1, halo: false, steady: true }); }
    for (const [p, up] of [...SCONCES.ne.map((g) => [iso(g, 0), SCONCES.crown + 8] as const), ...SCONCES.nw.map((g) => [iso(0, g), SCONCES.up - 6] as const)])
      scene.add.image(p.x, p.y - up, 'glow').setTint(0xffe2a0).setBlendMode(Phaser.BlendModes.ADD).setScale(0.18, 0.12).setAlpha(0.7).setDepth(-4940);
    const ck = iso(CLOCK.gx, 2.2);
    scene.addLamp({ x: ck.x, y: ck.y - 260 }, ck, 0xffd9a0, { radius: 420, intensity: 1.25, pool: 1.9, poolAlpha: 0.08, halo: false, steady: true });
    const wn = iso(1.5, WINDOW.gy);
    scene.addLamp({ x: wn.x, y: wn.y - 150 }, wn, 0xfff2cc, { radius: 300, intensity: 0.8, pool: 1.2, poolAlpha: 0.08, halo: false, steady: true });
    const wg = iso(0, WINDOW.gy);
    scene.add.image(wg.x + 10, wg.y - 160, 'glow').setTint(0xfff0c0).setBlendMode(Phaser.BlendModes.ADD).setScale(0.9, 0.7).setAlpha(0.22).setDepth(-4940);
    // A gold glow from the vault, through its door.
    const vg = iso(0.6, vd.at);
    scene.addLamp({ x: vg.x, y: vg.y - 90 }, vg, 0xf0b050, { radius: 220, intensity: 0.9, pool: 0.9, poolAlpha: 0.1, halo: false, pulse: true });
    // The east way through, from the corridor: a warm fill so he's easy to see coming in.
    const ef = iso(9.4, 6.4);
    scene.addLamp({ x: ef.x, y: ef.y - 220 }, ef, 0xffe0b0, { radius: 420, intensity: 0.7, pool: 1.5, poolAlpha: 0.05, halo: false, steady: true });
  }

  update(_dt: number, time: number) {
    // Two seconds a swing; a tick at each end.
    const s = Math.sin((time / 1000) * Math.PI);
    this.pendulum.setRotation(s * 0.11);
    const side = s > 0.995 ? 1 : s < -0.995 ? -1 : 0;
    if (side && side !== this.lastSide) tick(side);
    if (side) this.lastSide = side;
  }
}

/** A soft wooden tick. */
function tick(side: number) {
  if (!soundOn()) return;
  const a = audio(); if (!a) return;
  const t = a.currentTime, o = a.createOscillator(), g = a.createGain(), f = a.createBiquadFilter();
  o.type = 'triangle'; o.frequency.value = side > 0 ? 1650 : 1500;
  f.type = 'lowpass'; f.frequency.value = 2400;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
  o.connect(f).connect(g).connect(a.destination); o.start(t); o.stop(t + 0.08);
}

// ---------- floor ----------

function paintFloor(rand: () => number) {
  const { c, ctx } = canvas((W + H) * HW, (W + H) * HH);
  ctx.setTransform(HW / U, HH / U, -HW / U, HH / U, H * HW, 0);
  // Worn herringbone: columns of short planks, slanting one way then the other.
  ctx.fillStyle = '#6a4426'; ctx.fillRect(0, 0, W * U, H * U);
  const cw = 34, pw = 12;
  for (let col = 0; col * cw < W * U; col++) {
    ctx.save(); ctx.beginPath(); ctx.rect(col * cw, 0, cw, H * U); ctx.clip();
    const dir = col % 2 ? 1 : -1;
    for (let k = -40; k * pw < H * U + 60; k++) {
      const y = k * pw * 1.42, v = rand() * 22 - 11, worn = Math.abs((y / U) - RUNNER.gy) < 2.6 ? 10 : 0;
      ctx.fillStyle = `rgb(${120 + v + worn},${78 + v * 0.8 + worn * 0.8},${44 + v * 0.5 + worn * 0.4})`;
      ctx.beginPath(); ctx.moveTo(col * cw, y); ctx.lineTo(col * cw + cw, y + dir * cw); ctx.lineTo(col * cw + cw, y + dir * cw + pw * 1.42 - 1.2); ctx.lineTo(col * cw, y + pw * 1.42 - 1.2); ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = 'rgba(40,22,10,0.5)'; ctx.fillRect(col * cw, 0, 1, H * U);
  }
  // Wax gone dull where people walk, scuffs, the odd dark knot.
  for (let n = 0; n < 900; n++) { ctx.fillStyle = `rgba(230,200,150,${rand() * 0.05})`; ctx.fillRect(rand() * W * U, rand() * H * U, 3 + rand() * 24, 1); }
  for (let n = 0; n < 60; n++) { ctx.fillStyle = 'rgba(40,20,8,0.35)'; ctx.beginPath(); ctx.ellipse(rand() * W * U, rand() * H * U, 2 + rand() * 2, 1.2, 0, 0, Math.PI * 2); ctx.fill(); }
  // The long faded green runner, the vault's door to the corridor.
  const y0 = (RUNNER.gy - RUNNER.half) * U, y1 = (RUNNER.gy + RUNNER.half) * U, x0 = 0.35 * U, x1 = W * U;
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x0 + 4, y0 + 4, x1 - x0, y1 - y0);
  ctx.fillStyle = '#4c6a4a'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  ctx.fillStyle = '#3a5438'; ctx.fillRect(x0, y0 + 8, x1 - x0, 6); ctx.fillRect(x0, y1 - 14, x1 - x0, 6);
  ctx.fillStyle = '#a8904a'; ctx.fillRect(x0, y0 + 16, x1 - x0, 2); ctx.fillRect(x0, y1 - 18, x1 - x0, 2);
  for (let x = x0 + 30; x < x1 - 20; x += 60) { ctx.fillStyle = 'rgba(168,144,74,0.5)'; ctx.beginPath(); ctx.moveTo(x, (y0 + y1) / 2 - 12); ctx.lineTo(x + 12, (y0 + y1) / 2); ctx.lineTo(x, (y0 + y1) / 2 + 12); ctx.lineTo(x - 12, (y0 + y1) / 2); ctx.fill(); }
  const fade = ctx.createLinearGradient(0, y0, 0, y1); fade.addColorStop(0, 'rgba(200,200,160,0)'); fade.addColorStop(0.5, 'rgba(200,200,160,0.2)'); fade.addColorStop(1, 'rgba(200,200,160,0)');
  ctx.fillStyle = fade; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  for (let x = x0; x < x0 + 14; x += 3) { ctx.fillStyle = '#a89a70'; ctx.fillRect(x - 10, y0 + rand() * (y1 - y0), 8, 1); } // its fringe
  for (let y = y0 + 2; y < y1; y += 4) { ctx.fillStyle = '#b8a880'; ctx.fillRect(x0 - 8 - rand() * 4, y, 8, 1.2); }
  // Skirting shadows.
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(0, 0, W * U, 12); ctx.fillRect(0, 0, 12, H * U);
  return c;
}

// ---------- walls ----------

function paintWall(ctx: CanvasRenderingContext2D, w: number, h: number, rand: () => number, bare: number[]) {
  const dado = 112;
  // Faded mustard wallpaper with a small atom pattern.
  const g = ctx.createLinearGradient(0, 0, 0, h - dado); g.addColorStop(0, '#9c8540'); g.addColorStop(1, '#b89c52');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h - dado);
  ctx.strokeStyle = 'rgba(110,84,30,0.45)'; ctx.fillStyle = 'rgba(110,84,30,0.55)'; ctx.lineWidth = 0.8;
  for (let y = 14; y < h - dado - 6; y += 26) for (let x = (y / 26) % 2 ? 6 : 19; x < w; x += 26) {
    ctx.beginPath(); ctx.arc(x, y, 1.4, 0, Math.PI * 2); ctx.fill();
    for (const a of [0, 1.05, 2.1]) { ctx.beginPath(); ctx.ellipse(x, y, 6, 2.2, a, 0, Math.PI * 2); ctx.stroke(); }
  }
  // Stripes of fading, water stains.
  for (let x = 0; x < w; x += 52) { ctx.fillStyle = 'rgba(255,240,200,0.04)'; ctx.fillRect(x, 0, 1.5, h - dado); }
  for (let n = 0; n < w / 160; n++) { const x = rand() * w, s = ctx.createLinearGradient(0, 0, 0, 120); s.addColorStop(0, 'rgba(90,64,24,0.25)'); s.addColorStop(1, 'rgba(90,64,24,0)'); ctx.fillStyle = s; ctx.fillRect(x, 0, 18 + rand() * 30, 80 + rand() * 50); }
  // Peeling corners, neatly taped back.
  for (let n = 0; n < w / 240; n++) {
    const x = 40 + rand() * (w - 80), y = 40 + rand() * (h - dado - 100);
    ctx.fillStyle = '#5a5a50'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 26, y); ctx.lineTo(x, y + 30); ctx.fill();
    ctx.fillStyle = '#e0d2a8'; ctx.beginPath(); ctx.moveTo(x + 26, y); ctx.lineTo(x + 12, y + 20); ctx.lineTo(x, y + 30); ctx.fill();
    ctx.save(); ctx.translate(x + 15, y + 12); ctx.rotate(-0.7); ctx.fillStyle = 'rgba(240,232,200,0.75)'; ctx.fillRect(-12, -3.5, 24, 7); ctx.restore();
  }
  // The gold stripe, the panelling under it, the skirting.
  ctx.fillStyle = C.gold; ctx.fillRect(0, h - dado - 10, w, 10); ctx.fillStyle = 'rgba(255,240,200,0.4)'; ctx.fillRect(0, h - dado - 10, w, 2);
  ctx.fillStyle = '#3e2414'; ctx.fillRect(0, h - dado, w, dado);
  const pw = 70;
  for (let x = 0; x < w; x += pw) {
    const missing = bare.some((b) => Math.abs(b * FT - (x + pw / 2)) < pw / 2);
    if (missing) {
      ctx.fillStyle = '#4a5654'; ctx.fillRect(x + 6, h - dado + 8, pw - 12, dado - 26);
      for (let yy = h - dado + 14; yy < h - 20; yy += 16) for (const xx of [x + 11, x + pw - 11]) { ctx.fillStyle = '#2a3230'; ctx.beginPath(); ctx.arc(xx, yy, 2, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = 'rgba(130,62,22,0.35)'; ctx.fillRect(x + 20, h - dado + 30, 14, 30);
      ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(x + 6, h - dado + 8, pw - 12, 4);
      continue;
    }
    ctx.fillStyle = '#4e2e1a'; ctx.fillRect(x + 8, h - dado + 10, pw - 16, dado - 30);
    ctx.fillStyle = 'rgba(255,200,140,0.12)'; ctx.fillRect(x + 8, h - dado + 10, pw - 16, 2); ctx.fillRect(x + 8, h - dado + 10, 2, dado - 30);
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x + 8, h - 22, pw - 16, 2);
    for (let n = 0; n < 4; n++) { ctx.fillStyle = 'rgba(30,14,6,0.35)'; ctx.fillRect(x + 12 + rand() * (pw - 24), h - dado + 14, 1, dado - 38); }
  }
  ctx.fillStyle = '#24140a'; ctx.fillRect(0, h - 14, w, 14);
  ctx.fillStyle = '#5a3a20'; ctx.fillRect(0, 0, w, 9); ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(0, 9, w, 3);
}

/** A brass picture lamp on a drawer bank's crown: a short arm, a long green shade pointing down. */
function pictureLamp(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = '#b8892e'; ctx.fillRect(x - 3, y + 6, 6, 10); ctx.fillRect(x - 1.5, y - 2, 3, 10);
  ctx.fillStyle = '#1e6a36'; ctx.beginPath(); ctx.moveTo(x - 24, y + 2); ctx.quadraticCurveTo(x, y - 12, x + 24, y + 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(200,255,190,0.4)'; ctx.fillRect(x - 15, y - 4, 12, 2);
  ctx.fillStyle = '#fff0b8'; ctx.fillRect(x - 21, y + 1, 42, 2.5);
}

/** A green-shaded wall lamp. */
function sconce(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x - 5 + 2, y + 2, 10, 22);
  ctx.fillStyle = '#b8892e'; ctx.fillRect(x - 5, y, 10, 22); ctx.fillRect(x - 1.5, y - 8, 3, 10);
  ctx.fillStyle = '#2e6a3c'; ctx.beginPath(); ctx.moveTo(x - 16, y + 2); ctx.lineTo(x + 16, y + 2); ctx.lineTo(x + 9, y - 16); ctx.lineTo(x - 9, y - 16); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(200,255,180,0.35)'; ctx.fillRect(x - 8, y - 14, 3, 14);
  ctx.fillStyle = '#ffe9b0'; ctx.fillRect(x - 13, y + 1, 26, 3);
}

/** A built-in bank of small numbered brass drawers, flat on the wall from x0 to x1. */
function drawerBank(ctx: CanvasRenderingContext2D, x0: number, x1: number, h: number, rand: () => number, withOpen: boolean) {
  const top = h - 236, bot = h - 14, cw = (x1 - x0 - 12) / Math.round((x1 - x0 - 12) / 30), rh = 24;
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x0 + 4, top + 4, x1 - x0, bot - top);
  ctx.fillStyle = '#3a2212'; ctx.fillRect(x0, top, x1 - x0, bot - top);
  ctx.fillStyle = '#5a3a20'; ctx.fillRect(x0 - 4, top - 10, x1 - x0 + 8, 12); ctx.fillStyle = 'rgba(255,220,160,0.25)'; ctx.fillRect(x0 - 4, top - 10, x1 - x0 + 8, 2);
  ctx.fillStyle = '#e8dcbc'; ctx.fillRect((x0 + x1) / 2 - 46, top - 26, 92, 13); text(ctx, 'PERSONAL ACCOUNTS', (x0 + x1) / 2, top - 19.5, 5.4, C.teal);
  let n = withOpen ? 4101 : 1001, row = 0;
  const openAt = withOpen ? { c: 3, r: 4 } : { c: -1, r: -1 };
  for (let y = top + 6; y + rh <= bot - 26; y += rh, row++) {
    let col = 0;
    for (let x = x0 + 6; x + cw <= x1 - 5; x += cw, col++, n++) {
      const v = rand() * 14 - 7;
      const open = col === openAt.c && row === openAt.r;
      if (open) {
        ctx.fillStyle = '#0e0804'; ctx.fillRect(x + 1, y + 1, cw - 2, rh - 2);
        // The drawer pulled out: its sides, the cap on top of whatever's in it.
        ctx.fillStyle = '#6a4a28'; ctx.fillRect(x - 2, y + 9, cw + 4, rh - 4);
        const cx = x + cw / 2, cy = y + 8;
        ctx.fillStyle = '#c8a040'; ctx.beginPath(); ctx.ellipse(cx, cy, 7, 3.4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f6d070'; ctx.beginPath(); ctx.ellipse(cx, cy - 1, 5.5, 2.4, 0, 0, Math.PI * 2); ctx.fill();
        for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2; ctx.fillStyle = '#9a7428'; ctx.fillRect(cx + Math.cos(a) * 7 - 0.6, cy + Math.sin(a) * 3.4 - 0.6, 1.2, 1.2); }
        ctx.fillStyle = `rgb(${190 + v},${144 + v},${70 + v})`; ctx.fillRect(x - 2, y + 11, cw + 4, rh - 5);
        ctx.fillStyle = '#2a1a0a'; ctx.fillRect(x + cw / 2 - 5, y + 17, 10, 3);
        text(ctx, String(n), x + cw / 2, y + 13.5 + 2, 2.8, '#3a2412');
        continue;
      }
      ctx.fillStyle = `rgb(${168 + v},${124 + v},${56 + v})`; ctx.fillRect(x + 1, y + 1, cw - 2, rh - 2);
      ctx.fillStyle = 'rgba(255,240,190,0.35)'; ctx.fillRect(x + 1, y + 1, cw - 2, 1);
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x + 1, y + rh - 2, cw - 2, 1);
      ctx.fillStyle = '#e8dcbc'; ctx.fillRect(x + cw / 2 - 7, y + 4, 14, 6);
      text(ctx, String(n), x + cw / 2, y + 7, 2.6, '#3a2412');
      ctx.fillStyle = '#4a3212'; ctx.fillRect(x + cw / 2 - 4, y + 15, 8, 2.5);
    }
  }
  // A kick plate.
  ctx.fillStyle = '#24140a'; ctx.fillRect(x0, bot - 26, x1 - x0, 26);
}

/** The seniority clock: a tall brass-and-walnut wall case, its great dial, the pendulum's glass. */
function paintClock(ctx: CanvasRenderingContext2D, cx: number, h: number, rand: () => number) {
  const hw = CLOCK.tiles * FT / 2, top = h - 272, bot = h - 18, dy = h - CLOCK.dial, r = CLOCK.r;
  // The case.
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(cx - hw + 6, top + 6, hw * 2, bot - top);
  ctx.fillStyle = '#3a1e0e'; ctx.fillRect(cx - hw, top + 10, hw * 2, bot - top - 10);
  ctx.fillStyle = '#4e2a14'; ctx.fillRect(cx - hw + 8, top + 18, hw * 2 - 16, bot - top - 26);
  ctx.fillStyle = '#b8892e'; for (const x of [cx - hw, cx + hw - 6]) ctx.fillRect(x, top + 10, 6, bot - top - 10);
  // The crown and its plate.
  ctx.fillStyle = '#b8892e'; ctx.beginPath(); ctx.moveTo(cx - hw - 6, top + 12); ctx.lineTo(cx - hw + 20, top); ctx.lineTo(cx + hw - 20, top); ctx.lineTo(cx + hw + 6, top + 12); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8c870'; ctx.fillRect(cx - hw - 6, top + 10, hw * 2 + 12, 3);
  // The dial: a brass bezel, cream face, the scale of time served.
  const bz = ctx.createRadialGradient(cx - r * 0.4, dy - r * 0.5, 4, cx, dy, r + 14);
  bz.addColorStop(0, '#ffe6a0'); bz.addColorStop(0.5, '#d4a040'); bz.addColorStop(1, '#7a5418');
  ctx.fillStyle = bz; ctx.beginPath(); ctx.arc(cx, dy, r + 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5a3a14'; ctx.beginPath(); ctx.arc(cx, dy, r + 2, 0, Math.PI * 2); ctx.fill();
  const face = ctx.createRadialGradient(cx, dy - 20, 4, cx, dy, r);
  face.addColorStop(0, '#fbf3dc'); face.addColorStop(1, '#e2d2a8');
  ctx.fillStyle = face; ctx.beginPath(); ctx.arc(cx, dy, r, 0, Math.PI * 2); ctx.fill();
  // The scale: from DAY 0 (lower left) round over the top to DAY 28 (lower right).
  const marks: [string, string][] = [['DAY 0', '1x'], ['DAY 3', '1.5x'], ['DAY 7', '2x'], ['DAY 14', '2.5x'], ['DAY 28', '3x']];
  const a0 = Math.PI * 0.8, a1 = Math.PI * 2.2, ang = (k: number) => a0 + (k / (marks.length - 1)) * (a1 - a0);
  ctx.strokeStyle = C.teal; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(cx, dy, r - 8, a0, a1); ctx.stroke();
  // Its filling-in band, green to gold.
  const band = ctx.createLinearGradient(cx - r, dy, cx + r, dy); band.addColorStop(0, '#5aa05a'); band.addColorStop(1, C.gold);
  ctx.strokeStyle = band; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, dy, r - 3.5, a0, a1); ctx.stroke();
  for (let k = 0; k <= 28; k++) { const a = a0 + (k / 28) * (a1 - a0); ctx.strokeStyle = C.teal; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * (r - 8), dy + Math.sin(a) * (r - 8)); ctx.lineTo(cx + Math.cos(a) * (r - 12), dy + Math.sin(a) * (r - 12)); ctx.stroke(); }
  marks.forEach(([d, m], k) => {
    const a = ang(k), x = cx + Math.cos(a) * (r - 8), y = dy + Math.sin(a) * (r - 8);
    ctx.fillStyle = C.red; ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
    const tx = cx + Math.cos(a) * (r - 27), ty = dy + Math.sin(a) * (r - 27);
    text(ctx, d, tx, ty - 5, 5.6, C.teal); text(ctx, m, tx, ty + 5.5, 7, '#8a4a10');
  });
  text(ctx, 'TIME SERVED', cx, dy + 24, 7, C.teal);
  text(ctx, 'SENIORITY', cx, dy + 35, 4.6, '#8a6a3a');
  // The hand, just past DAY 0: everyone starts somewhere.
  const ha = a0 + 0.14;
  ctx.strokeStyle = '#1a120a'; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx - Math.cos(ha) * 10, dy - Math.sin(ha) * 10); ctx.lineTo(cx + Math.cos(ha) * (r - 12), dy + Math.sin(ha) * (r - 12)); ctx.stroke();
  ctx.fillStyle = '#b8892e'; ctx.beginPath(); ctx.arc(cx, dy, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.ellipse(cx - r * 0.35, dy - r * 0.45, r * 0.4, r * 0.2, -0.5, 0, Math.PI * 2); ctx.fill();
  // The pendulum's window: dark inside, glass over.
  const wy0 = h - CLOCK.pivot + 4, wy1 = bot - 40;
  ctx.fillStyle = '#b8892e'; ctx.fillRect(cx - 36, wy0 - 4, 72, wy1 - wy0 + 8);
  ctx.fillStyle = '#1a0e06'; ctx.fillRect(cx - 32, wy0, 64, wy1 - wy0);
  ctx.fillStyle = 'rgba(255,240,200,0.07)'; ctx.fillRect(cx - 32, wy0, 64, wy1 - wy0);
  // The plate, at the foot of the case.
  const py = bot - 22;
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(cx - 62 + 2, py - 9 + 2, 124, 18);
  const pg = ctx.createLinearGradient(0, py - 9, 0, py + 9); pg.addColorStop(0, '#f2cf78'); pg.addColorStop(1, '#a87a28');
  ctx.fillStyle = pg; ctx.fillRect(cx - 62, py - 9, 124, 18);
  ctx.strokeStyle = '#6a4a18'; ctx.lineWidth = 1; ctx.strokeRect(cx - 59.5, py - 6.5, 119, 13);
  text(ctx, 'PATIENCE IS PAID.', cx, py + 0.5, 7, '#3a2410');
  void rand;
}

function paintPendulum() {
  const { c, ctx } = canvas(40, CLOCK.len + 22);
  ctx.fillStyle = '#8a6420'; ctx.fillRect(19, 0, 2.4, CLOCK.len);
  const g = ctx.createRadialGradient(16, CLOCK.len + 4, 2, 20, CLOCK.len + 8, 14);
  g.addColorStop(0, '#fff0b0'); g.addColorStop(0.5, '#d8a440'); g.addColorStop(1, '#6a4410');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(20, CLOCK.len + 8, 12, 0, Math.PI * 2); ctx.fill();
  return c;
}

/** The thick square steel frame round the vault's doorway, bolted. */
function vaultFrame(ctx: CanvasRenderingContext2D, cx: number, half: number, floor: number, h: number, rand: () => number) {
  const t = 26, x0 = cx - half - t, x1 = cx + half + t, y0 = floor - h - t;
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(x0 + 5, y0 + 5, x1 - x0, floor - y0);
  ctx.fillStyle = '#3c4a48';
  ctx.fillRect(x0, y0, x1 - x0, t); ctx.fillRect(x0, y0, t, floor - y0); ctx.fillRect(x1 - t, y0, t, floor - y0);
  ctx.fillStyle = '#5a6a66'; ctx.fillRect(x0, y0, x1 - x0, 3); ctx.fillRect(x0, y0, 3, floor - y0);
  // The inner bevel: the wall is that thick.
  ctx.fillStyle = '#26302e'; ctx.fillRect(cx - half, floor - h, 8, h); ctx.fillRect(cx - half, floor - h, half * 2, 8);
  for (let y = y0 + 12; y < floor - 8; y += 22) for (const x of [x0 + 9, x0 + t - 9, x1 - t + 9, x1 - 9]) { ctx.fillStyle = '#1a2220'; ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#8a9a94'; ctx.fillRect(x - 1, y - 1.6, 1.4, 1.2); }
  for (let x = x0 + 30; x < x1 - 30; x += 24) { ctx.fillStyle = '#1a2220'; ctx.beginPath(); ctx.arc(x, y0 + t / 2, 2.6, 0, Math.PI * 2); ctx.fill(); }
  // A gold band and its sign.
  ctx.fillStyle = C.gold; ctx.fillRect(x0, y0 - 6, x1 - x0, 6);
  ctx.fillStyle = '#122624'; ctx.fillRect(cx - 50, y0 - 26, 100, 20); ctx.strokeStyle = C.gold; ctx.lineWidth = 1.2; ctx.strokeRect(cx - 47.5, y0 - 23.5, 95, 15);
  text(ctx, 'THE VAULT', cx, y0 - 15.5, 8, C.gold);
  // The hinge side's welded patch.
  ctx.fillStyle = 'rgba(160,120,60,0.3)'; ctx.fillRect(x0 + 4, floor - 60 - rand() * 40, t - 8, 24);
}

/** The vault's door, open: a thick square steel slab; the face we see has the spoked wheel. */
function paintVaultDoor(rand: () => number) {
  const { len, thick, h } = VDOOR, s = standing(len, thick, h, 12), { ctx, P } = s;
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.moveTo(...P(0, 0)); ctx.lineTo(...P(len, 0)); ctx.lineTo(...P(len + 0.3, thick + 0.25)); ctx.lineTo(...P(0, thick + 0.25)); ctx.fill();
  box(ctx, P, 0, 0, len, thick, 0, h, ['#4c5a56', '#3e4c48', '#2c3634']);
  // The face: a raised square, rivets round it, the wheel.
  const F = (u: number, z: number): Pt => P(u, thick, z);
  poly(ctx, [F(0.12, 14), F(len - 0.12, 14), F(len - 0.12, h - 14), F(0.12, h - 14)], '#46544f');
  ctx.strokeStyle = '#5e6e68'; ctx.lineWidth = 2; ctx.beginPath(); for (const p of [F(0.12, h - 14), F(len - 0.12, h - 14)]) ctx.lineTo(...p); ctx.stroke();
  for (let k = 0; k <= 10; k++) for (const z of [8, h - 8]) { const [x, y] = F(0.06 + (k / 10) * (len - 0.12), z); ctx.fillStyle = '#1e2624'; ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill(); }
  for (let k = 0; k <= 8; k++) for (const u of [0.06, len - 0.06]) { const [x, y] = F(u, 8 + (k / 8) * (h - 16)); ctx.fillStyle = '#1e2624'; ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill(); }
  // The wheel: a hub and six spokes with knobs, on the door's face (sheared with it).
  const [wx, wy] = F(len / 2, h * 0.52), R = 34, sx = 0.78, k = HH / HW;
  const at = (a: number, r: number): Pt => [wx + Math.cos(a) * r * sx, wy + Math.sin(a) * r + Math.cos(a) * r * sx * k];
  ctx.strokeStyle = '#8a6a2a'; ctx.lineWidth = 6; ctx.beginPath(); for (let i = 0; i <= 40; i++) ctx.lineTo(...at((i / 40) * Math.PI * 2, R)); ctx.stroke();
  ctx.strokeStyle = '#e0b860'; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i <= 40; i++) ctx.lineTo(...at((i / 40) * Math.PI * 2, R - 1.5)); ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    ctx.strokeStyle = '#a07a30'; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(...at(a, R + 12)); ctx.stroke();
    const [kx, ky] = at(a, R + 13); ctx.fillStyle = '#d8b050'; ctx.beginPath(); ctx.arc(kx, ky, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#d8b050'; ctx.beginPath(); ctx.arc(wx, wy, 10, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#6a4a18'; ctx.beginPath(); ctx.arc(wx, wy, 4, 0, Math.PI * 2); ctx.fill();
  // The end: as thick as a wall, the locking bolts standing out of it.
  for (let i = 0; i < 4; i++) {
    const z = 30 + i * ((h - 60) / 3);
    for (const v of [thick * 0.32, thick * 0.68]) {
      const [bx, by] = P(len, v, z), [ex, ey] = P(len + 0.22, v, z);
      ctx.strokeStyle = '#1a201e'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(bx, by + 1); ctx.lineTo(ex, ey + 1); ctx.stroke();
      ctx.strokeStyle = '#a8b4ae'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.fillStyle = '#d8e0da'; ctx.beginPath(); ctx.arc(ex, ey, 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Hinges on the far edge, a maker's plate.
  for (const z of [30, h - 40]) { const [x, y] = P(0, thick, z); ctx.fillStyle = '#2a3230'; ctx.fillRect(x - 6, y - 14, 8, 28); }
  const [mx, my] = F(len / 2, 34);
  ctx.save(); ctx.setTransform(1, k, 0, 1, mx, my); ctx.fillStyle = '#b8892e'; ctx.fillRect(-30, -6, 60, 12); text(ctx, 'GLOWING FUTURES INC.', 0, 0.5, 4, '#2a1a08'); ctx.restore();
  for (let n = 0; n < 30; n++) { const [x, y] = F(0.15 + rand() * (len - 0.3), 20 + rand() * (h - 40)); ctx.fillStyle = `rgba(120,70,30,${rand() * 0.25})`; ctx.fillRect(x, y, 2 + rand() * 5, 1 + rand() * 3); }
  return s;
}

/** A small writing desk, its green bank lamp and a blotter. */
function paintDesk(rand: () => number) {
  const fw = 0.85, fh = 1.8, s = standing(fw, fh, 130, 10), { ctx, P } = s;
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); for (const p of [P(0, 0), P(fw + 0.1, 0), P(fw + 0.1, fh + 0.1), P(0, fh + 0.1)]) ctx.lineTo(...p); ctx.fill();
  for (const [u, v] of [[0.06, 0.08], [fw - 0.1, 0.08], [fw - 0.1, fh - 0.1], [0.06, fh - 0.1]]) box(ctx, P, u, v, u + 0.06, v + 0.06, 0, 46, ['#4a2a14', '#3a1e0e', '#2a1408']);
  box(ctx, P, 0.04, 0.6, fw, fh - 0.04, 20, 46, ['#5a341a', '#4a2a14', '#3a1e0e']);
  box(ctx, P, 0, 0, fw, fh, 46, 52, ['#6a4022', '#4e2e16', '#3e2210']);
  poly(ctx, [P(0.18, 0.5, 52), P(0.72, 0.5, 52), P(0.72, 1.3, 52), P(0.18, 1.3, 52)], '#2e4a32');
  const [px, py] = P(0.45, 0.9, 52); ctx.fillStyle = '#efe6cf'; ctx.save(); ctx.translate(px, py); ctx.rotate(0.6); ctx.fillRect(-9, -6, 18, 12); ctx.restore();
  // The bank lamp: brass stem, the long green glass shade.
  const [lx, ly] = P(0.45, 0.35, 52);
  ctx.fillStyle = '#b8892e'; ctx.beginPath(); ctx.ellipse(lx, ly, 10, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(lx - 1.5, ly - 30, 3, 30);
  ctx.fillStyle = '#1e6a36'; ctx.beginPath(); ctx.moveTo(lx - 22, ly - 28); ctx.quadraticCurveTo(lx, ly - 46, lx + 22, ly - 28); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(200,255,190,0.45)'; ctx.fillRect(lx - 14, ly - 36, 10, 2);
  ctx.fillStyle = '#fff0b8'; ctx.fillRect(lx - 18, ly - 29, 36, 2.5);
  void rand;
  return s;
}

/** A plain wooden bench. */
function paintBench() {
  const fw = 2.0, fh = 0.6, s = standing(fw, fh, 60, 10), { ctx, P } = s;
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); for (const p of [P(0, 0), P(fw, 0), P(fw, fh + 0.1), P(0, fh + 0.1)]) ctx.lineTo(...p); ctx.fill();
  for (const u of [0.15, fw - 0.25]) box(ctx, P, u, 0.12, u + 0.1, fh - 0.12, 0, 26, ['#3a1e0e', '#2e180a', '#221006']);
  box(ctx, P, 0, 0.05, fw, fh - 0.05, 26, 32, ['#7a4c26', '#5a361a', '#4a2a12']);
  return s;
}

/** The false window: a sunny painted landscape over a glowing green ruined skyline, flaking. */
function paintView(ctx: CanvasRenderingContext2D, w: number, h: number, rand: () => number) {
  // Underneath: the real view, or a painting of it. Dark sky, green glow, broken towers.
  const sky = ctx.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#0e1a12'); sky.addColorStop(0.7, '#2e5a24'); sky.addColorStop(1, '#8aff5a');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
  for (let x = 0; x < w;) {
    const bw = 10 + rand() * 18, bh = h * (0.25 + rand() * 0.45);
    ctx.fillStyle = '#0a120c'; ctx.beginPath(); ctx.moveTo(x, h); ctx.lineTo(x, h - bh); ctx.lineTo(x + bw * 0.4, h - bh - rand() * 8); ctx.lineTo(x + bw * 0.7, h - bh + 6); ctx.lineTo(x + bw, h - bh * 0.8); ctx.lineTo(x + bw, h); ctx.fill();
    for (let n = 0; n < 3; n++) { ctx.fillStyle = 'rgba(160,255,120,0.5)'; ctx.fillRect(x + 2 + rand() * (bw - 4), h - bh * rand() * 0.9, 1.5, 1.5); }
    x += bw + rand() * 4;
  }
  // On top: the painting. Blue sky, a sun, green hills, a white fence.
  const top = canvas(w, h), t = top.ctx;
  const bs = t.createLinearGradient(0, 0, 0, h * 0.6); bs.addColorStop(0, '#7ab8e0'); bs.addColorStop(1, '#d8eef0');
  t.fillStyle = bs; t.fillRect(0, 0, w, h);
  t.fillStyle = '#ffe68a'; t.beginPath(); t.arc(w * 0.72, h * 0.24, 14, 0, Math.PI * 2); t.fill();
  t.fillStyle = 'rgba(255,255,255,0.85)'; for (const [x, y] of [[0.2, 0.2], [0.45, 0.14]]) { t.beginPath(); t.ellipse(w * x, h * y, 16, 5, 0, 0, Math.PI * 2); t.fill(); t.beginPath(); t.ellipse(w * x + 8, h * y - 3, 9, 5, 0, 0, Math.PI * 2); t.fill(); }
  t.fillStyle = '#6aa84a'; t.beginPath(); t.moveTo(0, h * 0.62); t.quadraticCurveTo(w * 0.3, h * 0.42, w * 0.6, h * 0.6); t.quadraticCurveTo(w * 0.8, h * 0.5, w, h * 0.56); t.lineTo(w, h); t.lineTo(0, h); t.fill();
  t.fillStyle = '#4e8a36'; t.beginPath(); t.moveTo(0, h * 0.8); t.quadraticCurveTo(w * 0.5, h * 0.62, w, h * 0.78); t.lineTo(w, h); t.lineTo(0, h); t.fill();
  t.fillStyle = '#f4f0e0'; for (let x = 4; x < w * 0.55; x += 9) t.fillRect(x, h * 0.78, 2, 10); t.fillRect(2, h * 0.8, w * 0.55, 2);
  t.fillStyle = '#c84a3a'; t.fillRect(w * 0.18, h * 0.5, 16, 10); t.beginPath(); t.moveTo(w * 0.18 - 2, h * 0.5); t.lineTo(w * 0.18 + 8, h * 0.43); t.lineTo(w * 0.18 + 18, h * 0.5); t.fill();
  // Its paint flaking off: ragged holes.
  t.globalCompositeOperation = 'destination-out';
  for (const [fx, fy, fr] of [[0.82, 0.62, 16], [0.3, 0.32, 10], [0.62, 0.86, 12], [0.1, 0.72, 7], [0.92, 0.2, 9]] as const) {
    t.beginPath(); const n = 11;
    for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, rr = fr * (0.55 + rand() * 0.7); t.lineTo(w * fx + Math.cos(a) * rr * 1.5, h * fy + Math.sin(a) * rr); }
    t.fill();
  }
  ctx.drawImage(top.c, 0, 0);
  // Lit from behind: a warm bloom over it all.
  const bl = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w * 0.7); bl.addColorStop(0, 'rgba(255,250,220,0.25)'); bl.addColorStop(1, 'rgba(255,250,220,0)');
  ctx.fillStyle = bl; ctx.fillRect(0, 0, w, h);
}
