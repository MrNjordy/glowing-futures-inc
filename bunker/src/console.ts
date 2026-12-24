import { fineTexture } from './fine';
import { mineSound } from './sound';
import Phaser from 'phaser';
import type { BunkerScene } from './BunkerScene';
import { type Company, companyFeed } from './company';
import { C, text } from './decor';
import { type Pt, box, onFront, poly, put, rng, standing } from './draw';
import { HH, HW, iso } from './iso';
import { onHappening, panel, service } from './site';

// The Shift Console in the Mine: where a shift is reported for. This file is only how it
// looks and what it lights up; what it does is one line, service('shift'), and the website
// opens the working screen (website/bunker-entrance.js). A piece of mine machinery: a dark
// riveted desk, a wide green screen leaning back in its hood (who's on shift and the jackpot,
// live), a row of lamps, and on the right a small boiler with two gauges and a chimney, and
// the iron lever. A lamp on top turns when somebody takes the shift.
//
// It stands clear of the staff's rounds (src/travel.ts): they keep to the planks (gy 5.6,
// gx 10.9) and the rails (gy 9.95). Its left side is kept low: the cap sorter's bins are behind it.

/** Where it stands and the ground it covers, in tiles; he stands at `spot`. */
export const CONSOLE = { gx: 5.9, gy: 6.65, w: 2.8, h: 1.05, spot: { x: 7.3, y: 8.25 } };
const TALL = 206, PAD = 14, FT = 70; // FT: drawing units a tile, on its front
const DESK = 56;                      // the height of the desk's front edge, px
/** The hood: from `u0` to `u1`; its face leans from (v0, z0) at the foot to (v1, z1) at the top. */
const HOOD = { u0: 0.08, u1: 1.98, v0: 0.56, z0: 74, v1: 0.3, z1: 150 };
/** The glass, on that face: units from its top left corner (70 a tile along, 75 from top to foot). */
const GLASS = { x: 9, y: 14, w: 115, h: 55 };
const BOILER = { u: 2.4, v: 0.34, r: 0.27, z0: 60, z1: 150 };
const DIALS = [{ z: 129, r: 10.5 }, { z: 101, r: 8.5 }];
const IRON: [string, string, string] = ['#66716d', '#3d4845', '#242c2a'], DARK: [string, string, string] = ['#3c4643', '#252d2b', '#161b1a'], BRASS: [string, string, string] = ['#d8b468', '#a07a34', '#6a4c1a'];

type Box = ReturnType<typeof standing>;
/** Draw on the leaning face: x along it, y down it from its top left corner. */
function onHood({ ctx, P }: Box, draw: () => void) {
  const [x, y] = P(HOOD.u0, HOOD.v1, HOOD.z1), [fx, fy] = P(HOOD.u0, HOOD.v0, HOOD.z0);
  ctx.save(); ctx.transform(HW / FT, HH / FT, (fx - x) / 75, (fy - y) / 75, x, y); draw(); ctx.restore();
}
/** Where a dial's middle is. */
const dialAt = (P: Box['P'], k: number): Pt => { const [x, y] = P(BOILER.u, BOILER.v, DIALS[k].z); return [x - 3, y + 13]; };

function paintConsole() {
  const { w, h } = CONSOLE, s = standing(w, h, TALL, PAD), { ctx, P } = s, rand = rng(19), W = w * FT;
  const disc = (x: number, y: number, r: number, col: string | CanvasGradient) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };
  const stroke = (pts: Pt[], col: string, width: number) => { ctx.strokeStyle = col; ctx.lineWidth = width; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); for (const p of pts) ctx.lineTo(...p); ctx.stroke(); };
  const pipe = (pts: Pt[], r = 9) => { stroke(pts, '#141817', r + 2); stroke(pts, '#453e33', r - 1); stroke(pts.map(([x, y]) => [x - r * 0.2, y - r * 0.14] as const), '#7a6f5a', r * 0.22); };
  const bolts = (x0: number, x1: number, y: number, step: number) => { for (let x = x0; x <= x1; x += step) { disc(x, y + 0.7, 2, '#0e1312'); disc(x - 0.3, y - 0.1, 1.4, '#8f9b95'); } };

  ctx.save();
  ctx.shadowColor = '#160b04cc'; ctx.shadowBlur = 11; ctx.shadowOffsetY = 4;
  poly(ctx, [P(0, 0), P(w, 0), P(w, h), P(0, h)], '#150d08ba');
  ctx.restore();
  // Two skids, the desk, its edge rubbed bright.
  for (const v of [0.08, h - 0.2]) box(ctx, P, 0, v, w, v + 0.18, 0, 9, DARK);
  box(ctx, P, 0.03, 0.03, w - 0.03, h - 0.03, 9, DESK, IRON);
  onFront(ctx, P, h - 0.03, () => {
    const iron = ctx.createLinearGradient(0, -DESK, 0, -9);
    iron.addColorStop(0, '#121917'); iron.addColorStop(0.22, '#384946');
    iron.addColorStop(0.64, '#32403e'); iron.addColorStop(1, '#172220');
    ctx.fillStyle = iron; ctx.fillRect(2.2, -DESK, W - 4.4, DESK - 9);
    // Three plates: a louvred one, the name, a hatch.
    const panel = (x: number, pw: number) => { ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(x, -DESK + 7, pw, 33); ctx.strokeStyle = 'rgba(255,255,255,.1)'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, -DESK + 7.5, pw - 1, 32); };
    panel(7, 42); for (let y = -DESK + 12; y < -20; y += 6) { ctx.fillStyle = '#0c100f'; ctx.fillRect(12, y, 32, 3); ctx.fillStyle = 'rgba(200,215,205,.25)'; ctx.fillRect(12, y + 3, 32, 0.9); }
    panel(W - 51, 42); disc(W - 30, -33, 10, '#121716'); disc(W - 30, -33.6, 8.6, '#48534f'); stroke([[W - 35, -36], [W - 25, -31]], '#9aa69f', 2.4);
    // The brass plate.
    ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(56, -DESK + 9, W - 112, 32);
    const g = ctx.createLinearGradient(54, -DESK, W - 54, -14); g.addColorStop(0, '#e2c27a'); g.addColorStop(0.45, '#b08a44'); g.addColorStop(0.6, '#cfaa60'); g.addColorStop(1, '#7c5a24');
    ctx.fillStyle = g; ctx.fillRect(54, -DESK + 7, W - 112, 32); ctx.strokeStyle = '#50380f'; ctx.lineWidth = 1; ctx.strokeRect(56.5, -DESK + 9.5, W - 117, 27);
    text(ctx, 'SHIFT CONSOLE', W / 2 - 2, -DESK + 18.6, 10, '#2c1e08'); text(ctx, 'MINE No. 1 · EST. 1957', W / 2 - 2, -DESK + 30.6, 6.6, '#4a3410');
    bolts(5, W - 6, -13.5, 13); bolts(5, W - 6, -DESK + 3.4, 26);
  });
  for (let i = 0; i < 4; i++) {
    const z = 19 + i * 7;
    stroke([P(w - 0.03, 0.52, z), P(w - 0.03, 0.9, z)], '#0e1918', 3.5);
    stroke([P(w - 0.03, 0.52, z - 2), P(w - 0.03, 0.9, z - 2)], '#55615a', 1.2);
  }
  stroke([P(0.03, h - 0.03, DESK), P(w - 0.03, h - 0.03, DESK), P(w - 0.03, 0.03, DESK)], '#a9b3ab', 1.5);
  // The hood: its side, its roof, and the face that leans back.
  const { u0, u1, v0, z0, v1, z1 } = HOOD;
  // The apron between the desk's edge and the screen's foot, sloping.
  poly(ctx, [P(0.08, h - 0.1, DESK + 1), P(u1, h - 0.1, DESK + 1), P(u1, v0, z0), P(u0, v0, z0)], '#4c5753');
  poly(ctx, [P(u1, h - 0.1, DESK), P(u1, v0, z0), P(u1, 0.05, z0), P(u1, 0.05, DESK)], '#1d2422');
  poly(ctx, [P(u1, 0.05, z0 - 4), P(u1, v0, z0 - 4), P(u1, v0, z0), P(u1, v1, z1), P(u1, 0.05, z1)], '#222a28');
  poly(ctx, [P(u0, 0.05, z1), P(u1, 0.05, z1), P(u1, v1, z1), P(u0, v1, z1)], '#6a7571');
  onHood(s, () => {
    const fw = (u1 - u0) * FT; ctx.fillStyle = '#3f4a47'; ctx.fillRect(0, 0, fw, 75); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(0, 0, fw, 1.6);
    const { x, y, w: gw, h: gh } = GLASS;
    ctx.fillStyle = '#121716'; ctx.beginPath(); ctx.roundRect(x - 4.5, y - 4, gw + 9, gh + 8, 7); ctx.fill(); ctx.strokeStyle = '#a07a34'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = '#07150c'; ctx.beginPath(); ctx.roundRect(x, y, gw, gh, 5); ctx.fill();
    for (const bx of [3, fw - 3.4]) for (const by of [5, 38, 71]) { disc(bx, by + 0.6, 1.7, '#0e1312'); disc(bx, by, 1.2, '#8f9b95'); }
    for (let k = 0; k < 7; k++) { disc(24 + k * 14, 5.6, 3.2, '#121716'); disc(24 + k * 14, 5.4, 2.2, '#5a4a28'); } // the row of lamps, out
  });
  stroke([P(u0, v1, z1), P(u1, v1, z1), P(u1, v0, z0)], '#98a49d', 1.3);
  // Light from the tube falls across the switches.
  const [ax, ay] = P(1, v0, z0), [ex, ey] = P(1, h - 0.1, DESK + 1);
  const spill = ctx.createLinearGradient(ax, ay, ex, ey);
  spill.addColorStop(0, '#0a1416da'); spill.addColorStop(0.32, '#82eca044'); spill.addColorStop(1, '#14161466');
  ctx.fillStyle = spill; ctx.beginPath();
  for (const p of [P(u0,v0,z0), P(u1,v0,z0), P(u1,h-0.1,DESK+1), P(u0,h-0.1,DESK+1)]) ctx.lineTo(...p);
  ctx.fill();
  // On the apron: heavy switches, and a worn ledge for elbows.
  for (let k = 0; k < 8; k++) { const [x, y] = P(0.34 + k * 0.2, 0.74, DESK + 12); ctx.fillStyle = '#161b1a'; ctx.beginPath(); ctx.ellipse(x, y, 5, 3.4, 0, 0, 7); ctx.fill(); const up = rand() < 0.5; stroke([[x, y], [x + (up ? 1.4 : -1.4), y - (up ? 8 : 6)]], '#c8cfc6', 2.6); disc(x + (up ? 1.4 : -1.4), y - (up ? 8.6 : 6.6), 2, k === 5 ? '#b8452c' : '#e4e0cc'); }
  // Behind and beside: pipes from the boiler down into the floor.
  const { u, v, r, z0: b0, z1: b1 } = BOILER;
  pipe([P(u + 0.05, v, b0 + 26), P(w + 0.02, v, b0 + 26), P(w + 0.02, v, 0)], 9);
  pipe([P(u1 - 0.1, 0.12, z1 - 16), P(u, 0.12, z1 - 16)], 7);
  // The boiler: a riveted drum, two brass hoops, a domed lid, a chimney with a rain cap.
  const [bx, by] = P(u, v, 0), rx = r * HW * 1.42, ry = r * HH * 1.42, skin = ctx.createLinearGradient(bx - rx, 0, bx + rx, 0);
  skin.addColorStop(0, '#253330'); skin.addColorStop(0.18, '#596d64');
  skin.addColorStop(0.26, '#99a798'); skin.addColorStop(0.34, '#697b72'); skin.addColorStop(0.85, '#18211e'); skin.addColorStop(0.6, '#414c48'); skin.addColorStop(1, '#1a201f');
  ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(bx + 3, by - b0 + 5, rx + 5, ry + 3, 0, 0, 7); ctx.fill();
  ctx.fillStyle = skin; ctx.beginPath(); ctx.ellipse(bx, by - b0, rx, ry, 0, 0, Math.PI); ctx.lineTo(bx - rx, by - b1); ctx.ellipse(bx, by - b1, rx, 16, 0, Math.PI, Math.PI * 2); ctx.lineTo(bx + rx, by - b0); ctx.fill();
  const band = ctx.createLinearGradient(bx - rx, 0, bx + rx, 0);
  band.addColorStop(0, '#725025'); band.addColorStop(0.27, '#f4d893'); band.addColorStop(0.68, '#ab7533'); band.addColorStop(1, '#59401d');
  for (const z of [b0 + 8, b1 - 5]) { ctx.strokeStyle = '#5a4114'; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(bx, by - z, rx, ry, 0, 0, Math.PI); ctx.stroke(); ctx.strokeStyle = band; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.ellipse(bx, by - z - 0.8, rx, ry, 0, 0, Math.PI); ctx.stroke(); }
  for (let k = 0; k <= 8; k++) { const a = 0.2 + k * 0.34; disc(bx + Math.cos(a) * rx, by - b0 - 2 + Math.sin(a) * ry, 1.3, '#a7b2ab'); }
  const top = by - b1 - 15; ctx.fillStyle = '#141817'; ctx.fillRect(bx - 6.5, top - 26, 13, 30); const flue = ctx.createLinearGradient(bx - 5, 0, bx + 5, 0); flue.addColorStop(0, '#8b7c64'); flue.addColorStop(1, '#33291d'); ctx.fillStyle = flue; ctx.fillRect(bx - 5, top - 26, 10, 29);
  ctx.fillStyle = '#141817'; ctx.beginPath(); ctx.ellipse(bx, top - 27, 9, 4.4, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#6e6250'; ctx.beginPath(); ctx.ellipse(bx, top - 28.4, 8, 3.4, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#0a0c0b'; ctx.beginPath(); ctx.ellipse(bx, top - 28.4, 5, 2, 0, 0, 7); ctx.fill();
  // The gauges (their needles are drawn live).
  DIALS.forEach(({ r: q }, k) => { const [x, y] = dialAt(P, k); disc(x + 1, y + 2, q + 3, 'rgba(0,0,0,.45)'); disc(x, y, q + 2.6, '#6a4c1a'); disc(x - 0.4, y - 0.6, q + 1.6, '#d8b468'); disc(x, y, q, '#efe6cc'); for (let i = 0; i <= 6; i++) { const a = Math.PI * (0.8 + i * 0.233); stroke([[x + Math.cos(a) * q * 0.7, y + Math.sin(a) * q * 0.7], [x + Math.cos(a) * q * 0.88, y + Math.sin(a) * q * 0.88]], i > 4 ? '#b8351c' : '#3a3428', 1.2); } });
  // The lever: an iron arm in a slotted quadrant, its grip bound in old leather.
  box(ctx, P, 2.12, 0.72, 2.68, 0.98, DESK, DESK + 8, DARK);
  const [lx, ly] = P(2.4, 0.86, DESK + 8), end: Pt = [lx + 1, ly - 60];
  ctx.strokeStyle = '#101413'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(lx, ly + 2, 17, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); ctx.strokeStyle = BRASS[1]; ctx.lineWidth = 4.6; ctx.beginPath(); ctx.arc(lx, ly + 2, 17, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
  stroke([[lx, ly], end], '#0f1312', 10.5); stroke([[lx, ly], end], '#6d7873', 6.6); stroke([[lx - 1.6, ly], [end[0] - 1.6, end[1]]], '#b9c3bb', 1.6);
  const on = (k: number): Pt => [lx + 1 * k, ly - 60 * k]; stroke([on(0.68), on(1.04)], '#1c0f08', 14); stroke([on(0.69), on(1.03)], '#74452a', 10.6);
  for (let k = 0.7; k < 1.02; k += 0.065) { const [x, y] = on(k); stroke([[x - 5, y - 2.4], [x + 5, y + 1.4]], '#4a2917', 1.4); } stroke([[on(0.72)[0] - 2.6, on(0.72)[1]], [on(1)[0] - 2.6, on(1)[1]]], 'rgba(240,190,140,.4)', 1.6);
  disc(lx, ly, 6, '#121716'); disc(lx - 0.6, ly - 0.8, 4.4, '#9ba69f');
  // The turning lamp's foot, on the hood.
  const [tx, ty] = P(1.72, 0.17, z1); ctx.fillStyle = '#141817'; ctx.beginPath(); ctx.ellipse(tx, ty, 9, 5, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#8a4a1c'; ctx.beginPath(); ctx.roundRect(tx - 6, ty - 13, 12, 13, [6, 6, 2, 2]); ctx.fill(); ctx.fillStyle = 'rgba(255,225,170,.5)'; ctx.fillRect(tx - 3.6, ty - 10, 2, 7);
  // Rust, soot and scrapes.
  ctx.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 380; i++) { ctx.fillStyle = rand() < 0.7 ? `rgba(134,68,26,${0.08 + rand() * 0.28})` : `rgba(235,235,215,${rand() * 0.13})`; ctx.fillRect(rand() * s.c.width, rand() * s.c.height, 1 + rand() * 3.4, 1 + rand() * 2); }
  for (let i = 0; i < 16; i++) { const [x, y] = P(rand() * w, h, 20 + rand() * 34); const g = ctx.createLinearGradient(0, y, 0, y + 22); g.addColorStop(0, 'rgba(126,62,22,.42)'); g.addColorStop(1, 'rgba(126,62,22,0)'); ctx.fillStyle = g; ctx.fillRect(x, y, 1.6 + rand() * 2, 22); }
  ctx.globalCompositeOperation = 'source-over';
  return s;
}

export class ShiftConsole {
  private face: Phaser.Textures.CanvasTexture;
  private beacon: Phaser.GameObjects.Image[] = [];
  private data: Company | null = null;
  private spin = 0;
  private blink = 0;
  private drawn = '';
  private fit = 0; // seconds its needles still jump

  constructor(private scene: BunkerScene) {
    const { gx, gy, w, h, spot } = CONSOLE;
    const s = paintConsole(); put(scene, 'mineConsole', s.c);
    const body = scene.prop('mineConsole', gx, gy, w, h, { dy: PAD });
    // What glows is drawn on top, not lit by the lamps.
    this.face = fineTexture(scene, 'mineConsoleFace', s.c.width, s.c.height);
    scene.add.image(body.x, body.y, 'mineConsoleFace').setOrigin(0.5, 1).setDepth(body.depth + 0.0002);
    const at = iso(gx, gy), floor = iso(gx + w / 2, gy + h + 0.5);
    scene.addLamp({ x: at.x + 40, y: at.y - 80 }, floor, 0x9dff7a, { radius: 260, intensity: 0.7, pool: 0.8, poolAlpha: 0.12, halo: false, steady: true });
    const top = iso(gx + 1.72, gy + 0.17);
    for (let i = 0; i < 2; i++) this.beacon.push(scene.add.image(top.x, top.y - HOOD.z1 - 8, 'glow').setTint(0xffa030).setBlendMode(Phaser.BlendModes.ADD).setScale(i ? 0.2 : 1.1, i ? 0.2 : 0.14).setAlpha(0).setDepth(body.depth + 0.001));
    scene.interact.add({
      name: 'Shift Console', kind: 'object', shapes: [body], reach: 1.5, spot: () => spot,
      prompt: () => 'E · Report for your shift', verb: () => 'Shift', use: () => { mineSound()?.lever(); service('shift'); },
    });
    this.draw();
    const stop = companyFeed((c) => { this.data = c; this.draw(); });
    scene.life.addEventListener('abort', stop, { once: true });
    onHappening((what) => { if (what.startsWith('shift')) this.spin = 6; }, scene.life);
  }

  /** Whether somebody has just taken the shift (the borer works harder for a moment). */
  get busy() { return this.spin > 0; }

  /** Its needles jump for a moment. */
  twitch() { this.fit = 1.6; }
  /** The chimney's mouth, on the screen. */
  get chimney() { const p = iso(CONSOLE.gx + BOILER.u, CONSOLE.gy + BOILER.v); return { x: p.x, y: p.y - BOILER.z1 - 45, depth: CONSOLE.gx + CONSOLE.gy + (CONSOLE.w + CONSOLE.h) / 2 + 0.01 }; }

  update(dt: number) {
    this.fit = Math.max(0, this.fit - dt);
    this.blink += dt;
    this.draw();
    // Opened from the Service Desk, or from an address: he's put in front of it.
    if (panel.service === 'shift' && !this.scene.hold && this.scene.distanceTo(CONSOLE.spot) > 2) this.scene.stepUp(CONSOLE.spot, 'NW', 'shift');
    this.spin = Math.max(0, this.spin - dt);
    const on = Math.min(1, this.spin), a = this.blink * 7;
    this.beacon[0].setRotation(a).setAlpha(0.7 * on); this.beacon[1].setAlpha(on * (0.6 + 0.4 * Math.abs(Math.sin(a))));
  }

  /** The green screen: only when something on it has changed. */
  private draw() {
    const d = this.data, beat = Math.floor(this.blink * 1.5), cursor = beat % 2 ? '_' : ' ', jump = this.fit ? Math.ceil(this.fit * 14) : 0;
    const who = d ? d.who.toUpperCase().slice(0, 14) : 'CONNECTING', pot = d ? '$' + (d.pot >= 100 ? Math.round(d.pot).toLocaleString('en-US') : d.pot.toFixed(2)) : '--';
    const key = who + pot + beat + '/' + jump; if (key === this.drawn) return; this.drawn = key;
    const { w, h } = CONSOLE, s = standing(w, h, TALL, PAD), t = this.face.getContext(), c = s.ctx;
    onHood(s, () => {
      const { x, y, w: sw, h: sh } = GLASS;
      const g = c.createRadialGradient(x + sw / 2, y + sh / 2, 4, x + sw / 2, y + sh / 2, sw * 0.62); g.addColorStop(0, 'rgba(120,255,110,.27)'); g.addColorStop(1, 'rgba(40,120,50,.07)');
      c.fillStyle = g; c.beginPath(); c.roundRect(x, y, sw, sh, 5); c.fill();
      c.save(); c.clip();
      c.fillStyle = 'rgba(0,0,0,.16)'; for (let i = 0; i < sh; i += 3) c.fillRect(x, y + i, sw, 1);
      const sheen = c.createLinearGradient(x, y, x + sw, y + sh);
      sheen.addColorStop(0, '#bdffde22'); sheen.addColorStop(0.26, '#bdffde09');
      sheen.addColorStop(0.27, '#bdffde00'); sheen.addColorStop(0.91, '#bdffde00'); sheen.addColorStop(1, '#bdffde24');
      c.fillStyle = sheen; c.fillRect(x, y, sw, sh);
      // A long name is written smaller, so it stays on the glass.
      text(c, '', 0, 0, 14, '#d2ffb0', 'left'); const long = c.measureText(who + '_').width / (sw - 12);
      text(c, 'ON SHIFT', x + 6, y + 7.5, 7.5, '#99d989', 'left'); text(c, who + cursor, x + 6, y + 19.4, long > 1 ? 14 / long : 14, '#d2ffb0', 'left');
      text(c, 'JACKPOT', x + 6, y + 33.5, 7.5, '#99d989', 'left'); text(c, pot, x + 6, y + 46, 14, '#ffd070', 'left');
      c.restore();
      // The row of lamps: a few on, never the same few.
      for (let k = 0; k < 7; k++) if ((beat * 7 + k * k * 5 + k * beat) % 5 < 2) { c.fillStyle = k === 6 ? 'rgba(255,110,70,.3)' : 'rgba(255,200,90,.28)'; c.beginPath(); c.arc(24 + k * 14, 5.4, 4.6, 0, 7); c.fill(); c.fillStyle = k === 6 ? '#ff8a5a' : '#ffdf90'; c.beginPath(); c.arc(24 + k * 14, 5.4, 2.1, 0, 7); c.fill(); }
    });
    DIALS.forEach(({ r }, k) => {
      const [x, y] = dialAt(s.P, k), a = Math.PI * (k ? 1.32 : 1.62) + Math.sin(beat * 1.7 + k * 2) * 0.09 + (jump ? Math.sin(jump * 2.3 + k) * 0.75 : 0);
      c.strokeStyle = '#a02c18'; c.lineWidth = 1.8; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - Math.cos(a) * 2, y - Math.sin(a) * 2); c.lineTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78); c.stroke(); c.fillStyle = '#2a2018'; c.beginPath(); c.arc(x, y, 1.8, 0, 7); c.fill();
    });
    t.setTransform(1, 0, 0, 1, 0, 0); t.clearRect(0, 0, this.face.width, this.face.height); t.drawImage(s.c, 0, 0); this.face.refresh();
  }
}
