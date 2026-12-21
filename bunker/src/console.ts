import Phaser from 'phaser';
import type { BunkerScene } from './BunkerScene';
import { type Company, companyFeed } from './company';
import { C, text } from './decor';
import { type Pt, box, poly, put, rng, standing } from './draw';
import { HH, HW, iso } from './iso';
import { onHappening, panel, service } from './site';

// The Shift Console in the Mine: where a shift is reported for. This file is only how it
// looks and what it lights up; what it does is one line, service('shift'), and the website
// opens the working screen (website/bunker-entrance.js). A steel desk with a green
// screen (who's on shift and the jackpot, live), a row of keys, the big red lever, and a
// lamp on top that turns when somebody takes the shift.
//
// It stands clear of the staff's rounds (src/travel.ts): they keep to the planks (gy 5.6,
// gx 10.9) and the rails (gy 9.95).

/** Where it stands and the ground it covers, in tiles; he stands at `spot`. */
export const CONSOLE = { gx: 6.3, gy: 6.75, w: 2, h: 0.8, spot: { x: 7.3, y: 8.25 } };
const TALL = 150, PAD = 14, FT = 70; // FT: drawing units a tile, on its front
const DESK = 58, BACK = 0.42;        // the desk's height, px; how deep the upright part is, tiles
const SCREEN = { u: 0.16, w: 1.16, z: 74, h: 56 };

/** Draw on a face that looks toward him (v = const): x along it in units of FT a tile, y down from the floor line. */
function onFront(ctx: CanvasRenderingContext2D, P: (u: number, v: number, z?: number) => Pt, v: number, draw: () => void) {
  const [x, y] = P(0, v, 0);
  ctx.save(); ctx.transform(HW / FT, HH / FT, 0, 1, x, y); draw(); ctx.restore();
}

function paintConsole() {
  const { w, h } = CONSOLE, s = standing(w, h, TALL, PAD), { ctx, P } = s, rand = rng(19);
  const steel: [string, string, string] = ['#4f867b', '#2f6259', '#1d423b'], dark: [string, string, string] = ['#3c4a46', '#25302d', '#171f1d'];
  // The desk: a plinth, the body, a worn cream top.
  box(ctx, P, 0.03, 0.05, w - 0.03, h - 0.03, 0, 8, dark);
  box(ctx, P, 0, 0, w, h, 8, DESK, steel);
  box(ctx, P, -0.02, BACK - 0.02, w + 0.02, h + 0.03, DESK, DESK + 5, ['#e6d9b4', '#bba877', '#8d7a4e']);
  onFront(ctx, P, h, () => {
    ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fillRect(8, -50, 58, 34); ctx.fillRect(74, -50, 58, 34);
    ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 1; ctx.strokeRect(8.5, -49.5, 57, 33); ctx.strokeRect(74.5, -49.5, 57, 33);
    ctx.fillStyle = C.gold; ctx.fillRect(0, -14, w * FT, 3);
    text(ctx, 'MINE No. 1', 37, -33, 11, C.cream); text(ctx, 'EST. 1957', 103, -33, 9, C.gold);
    for (let x = 5; x < w * FT; x += 13) { ctx.fillStyle = 'rgba(10,20,18,.6)'; ctx.beginPath(); ctx.arc(x, -54, 1.2, 0, 7); ctx.fill(); }
  });
  // The upright: the housing, the screen's dark glass, a jackpot dial beside it.
  box(ctx, P, 0, 0, w - 0.42, BACK, DESK, TALL - 14, steel);
  onFront(ctx, P, BACK, () => {
    const x = SCREEN.u * FT, y = -SCREEN.z - SCREEN.h, sw = SCREEN.w * FT;
    ctx.fillStyle = '#c9b98a'; ctx.beginPath(); ctx.roundRect(x - 5, y - 5, sw + 10, SCREEN.h + 10, 8); ctx.fill();
    ctx.fillStyle = '#0a1a10'; ctx.beginPath(); ctx.roundRect(x, y, sw, SCREEN.h, 6); ctx.fill();
    ctx.fillStyle = C.gold; ctx.fillRect(0, -TALL + 14, (w - 0.42) * FT, 3);
  });
  // The sign along the top.
  box(ctx, P, 0.1, 0.12, w - 0.52, 0.3, TALL - 14, TALL + 6, ['#f3cc78', C.gold, '#9a6a1c']);
  onFront(ctx, P, 0.3, () => text(ctx, 'SHIFT CONSOLE', 0.1 * FT + (w - 0.62) * FT / 2, -TALL + 4.5, 13, C.teal));
  // Keys on the desk.
  for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) {
    const u = 0.2 + i * 0.13, v = BACK + 0.1 + j * 0.12, on = rand() < 0.2;
    box(ctx, P, u, v, u + 0.09, v + 0.08, DESK + 5, DESK + 9, on ? ['#d8ff9a', '#9bd052', '#6a9a30'] : ['#f4ecd2', '#c9bb90', '#97895f']);
  }
  // The lever, on its own box at the end: up, waiting.
  box(ctx, P, w - 0.4, 0.06, w - 0.04, BACK + 0.12, DESK, DESK + 24, dark);
  const [lx, ly] = P(w - 0.22, 0.28, DESK + 24), [tx, ty] = [lx + 4, ly - 58];
  ctx.lineCap = 'round'; ctx.strokeStyle = '#20302c'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(tx, ty); ctx.stroke();
  ctx.strokeStyle = '#d5dcd4'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(tx, ty); ctx.stroke();
  const knob = ctx.createRadialGradient(tx - 4, ty - 5, 1, tx, ty, 13); knob.addColorStop(0, '#ff9a7a'); knob.addColorStop(0.4, C.red); knob.addColorStop(1, '#6a1a10');
  ctx.fillStyle = knob; ctx.beginPath(); ctx.arc(tx, ty, 12, 0, 7); ctx.fill();
  poly(ctx, [P(w - 0.3, 0.2, DESK + 24.5), P(w - 0.14, 0.2, DESK + 24.5), P(w - 0.14, 0.36, DESK + 24.5), P(w - 0.3, 0.36, DESK + 24.5)], '#0c1412');
  // A little wear.
  ctx.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 70; i++) { const [x, y] = P(rand() * w, h, rand() * DESK); ctx.fillStyle = `rgba(120,70,30,${rand() * 0.3})`; ctx.fillRect(x, y, 1 + rand() * 3, 1 + rand() * 2); }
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

  constructor(private scene: BunkerScene) {
    const { gx, gy, w, h, spot } = CONSOLE;
    const s = paintConsole(); put(scene, 'mineConsole', s.c);
    const body = scene.prop('mineConsole', gx, gy, w, h, { dy: PAD });
    // What glows is drawn on top, not lit by the lamps.
    this.face = scene.textures.createCanvas('mineConsoleFace', s.c.width, s.c.height)!;
    scene.add.image(body.x, body.y, 'mineConsoleFace').setOrigin(0.5, 1).setDepth(body.depth + 0.0002);
    const at = iso(gx, gy), floor = iso(gx + w / 2, gy + h + 0.5);
    scene.addLamp({ x: at.x + 40, y: at.y - 80 }, floor, 0x9dff7a, { radius: 230, intensity: 0.7, pool: 0.8, poolAlpha: 0.12, halo: false, steady: true });
    const top = iso(gx + 0.8, gy + 0.2);
    for (let i = 0; i < 2; i++) this.beacon.push(scene.add.image(top.x, top.y - TALL - 12, 'glow').setTint(0xffa030).setBlendMode(Phaser.BlendModes.ADD).setScale(i ? 0.2 : 1.1, i ? 0.2 : 0.14).setAlpha(0).setDepth(body.depth + 0.001));
    scene.interact.add({
      name: 'Shift Console', kind: 'object', shapes: [body], reach: 1.5, spot: () => spot,
      prompt: () => 'E · Report for your shift', verb: () => 'Shift', use: () => service('shift'),
    });
    this.draw();
    const stop = companyFeed((c) => { this.data = c; this.draw(); });
    scene.life.addEventListener('abort', stop, { once: true });
    onHappening(() => { this.spin = 6; }, scene.life);
  }

  /** Whether somebody has just taken the shift (the borer works harder for a moment). */
  get busy() { return this.spin > 0; }

  update(dt: number) {
    this.blink += dt;
    this.draw();
    // Opened from the Service Desk, or from an address: he's put in front of it.
    if (panel.service === 'shift' && !this.scene.hold && this.scene.distanceTo(CONSOLE.spot) > 2) this.scene.place(CONSOLE.spot, 'NW');
    this.spin = Math.max(0, this.spin - dt);
    const on = Math.min(1, this.spin), a = this.blink * 7;
    this.beacon[0].setRotation(a).setAlpha(0.7 * on); this.beacon[1].setAlpha(on * (0.6 + 0.4 * Math.abs(Math.sin(a))));
  }

  /** The green screen: only when something on it has changed. */
  private draw() {
    const d = this.data, cursor = Math.floor(this.blink * 1.5) % 2 ? '_' : ' ';
    const who = d ? d.who.toUpperCase().slice(0, 14) : 'CONNECTING', pot = d ? '$' + (d.pot >= 100 ? Math.round(d.pot).toLocaleString('en-US') : d.pot.toFixed(2)) : '--';
    const key = who + pot + cursor; if (key === this.drawn) return; this.drawn = key;
    const { w, h } = CONSOLE, s = standing(w, h, TALL, PAD), t = this.face.getContext();
    onFront(s.ctx, s.P, BACK, () => {
      const c = s.ctx, x = SCREEN.u * FT, y = -SCREEN.z - SCREEN.h, sw = SCREEN.w * FT;
      const g = c.createRadialGradient(x + sw / 2, y + SCREEN.h / 2, 4, x + sw / 2, y + SCREEN.h / 2, sw * 0.7); g.addColorStop(0, 'rgba(120,255,110,.28)'); g.addColorStop(1, 'rgba(40,120,50,.06)');
      c.fillStyle = g; c.beginPath(); c.roundRect(x, y, sw, SCREEN.h, 6); c.fill();
      text(c, 'ON SHIFT', x + 5, y + 9, 8, '#7fc070', 'left'); text(c, who + cursor, x + 5, y + 21, 13, '#d2ffb0', 'left');
      text(c, 'JACKPOT', x + 5, y + 34, 8, '#7fc070', 'left'); text(c, pot, x + 5, y + 46, 15, '#ffd070', 'left');
      c.fillStyle = 'rgba(0,0,0,.2)'; for (let i = 0; i < SCREEN.h; i += 3) c.fillRect(x, y + i, sw, 1);
    });
    t.setTransform(1, 0, 0, 1, 0, 0); t.clearRect(0, 0, this.face.width, this.face.height); t.drawImage(s.c, 0, 0); this.face.refresh();
  }
}
