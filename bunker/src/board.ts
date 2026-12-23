import { fineCanvas, fineTexture } from './fine';
import Phaser from 'phaser';
import { HH, HW, iso } from './iso';
import { C, text } from './decor';
import { box, canvas, rng, standing } from './draw';
import type { BunkerScene } from './BunkerScene';
import { isSmall } from './screen';
import { type Company, LABELS, boardLines, companyFeed } from './company';
import { framed, service } from './site';
import { audio, environment, soundOn } from './sound';

// The Production Office board: a 1950s station split-flap board on two steel posts, in
// the Lobby right of the big rug. It shows who is on shift at the mine, for how long, the
// jackpot pot and what the shift costs now, read live from the chain (src/company.ts). A flap
// turns only when its letter changes, rippling left to right, with a soft clatter if the
// sound is on. When a new worker takes the shift the lamp on top turns for a few seconds.
// E (or a click) opens it full size, with the way to the shift terminal.

const FT = 70;                      // flat px per tile (as the walls)
const SX = HW / FT, K = HH / HW;
export const BOARD = { gx: 13.0, gy: 5.0, L: 4.7, D: 0.3, pad: 16, tall: 236 };
const FACE = { w: Math.round(BOARD.L * FT), h: 156, z: 206, v: 0.2 };   // the face, sheared onto v = const
const N = 14;                       // flaps a row (a longer Shift Name ends in … here; the large view shows all 20)
const VIEW_N = 20;
const PRICED = 30_000;               // ms: the price falls all the time, but the flaps only follow it this often (the large view does every second)
/** The lines as the flaps show them. */
const flapLines = (c: Company | null) => { const l = boardLines(c); l[3] = boardLines(c, Math.floor(Date.now() / PRICED) * PRICED)[3]; return l; };
const ROW0 = 39, ROW_H = 28.5, FX0 = 96, FW = 15.6, FH = 24;
const FLIP = 0.075;                 // seconds a flap takes to fall
const CHARS = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789$.,-…!?&\'_';
const FONT = '"Bebas Neue", Impact, "Arial Narrow", sans-serif';
const SUPERVISOR = 'We have a new supervisor. Do be encouraging.';

type Cell = { cur: string; queue: string[]; t: number; wait: number };

/** One flap with a letter on it: the black card, its hinge, the cream letter. */
function flapGlyph(ch: string) {
  const s = 3, { c, ctx } = canvas(Math.ceil(FW * s), FH * s);
  ctx.scale(s, s);
  const w = FW - 1.2;
  ctx.fillStyle = '#101112'; ctx.beginPath(); ctx.roundRect(0, 0, w, FH, 1.4); ctx.fill();
  ctx.fillStyle = '#1b1c1e'; ctx.beginPath(); ctx.roundRect(0, 0, w, FH / 2, [1.4, 1.4, 0, 0]); ctx.fill();
  if (ch !== ' ') {
    ctx.font = `400 22px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#efe6cf';
    ctx.fillText(ch, w / 2, FH / 2 + 1);
  }
  ctx.fillStyle = '#000'; ctx.fillRect(0, FH / 2 - 0.4, w, 0.8);
  ctx.fillStyle = '#5a5e60'; ctx.fillRect(-0.2, FH / 2 - 1, 0.9, 2); ctx.fillRect(w - 0.7, FH / 2 - 1, 0.9, 2);
  return c;
}

/** The board without its flaps: posts, case, gold stripe, labels, brass plate, lamp, rust. */
function paintBoard(rand: () => number) {
  const { L, D, pad, tall } = BOARD, s = standing(L, D, tall, pad), { ctx, P } = s;
  const steel: [string, string, string] = ['#8fa29e', '#6c807c', '#4a5c58'];
  // Two steel posts on wide feet, a little rust at the bottom.
  for (const u of [0.55, L - 0.7]) {
    box(ctx, P, u - 0.12, -0.02, u + 0.27, D + 0.02, 0, 6, ['#5a6a66', '#465652', '#33403d']);
    box(ctx, P, u, 0.09, u + 0.15, 0.21, 6, FACE.z - FACE.h + 2, steel);
    for (let n = 0; n < 6; n++) { const [x, y] = P(u + 0.08, 0.21, 6 + rand() * 14); ctx.fillStyle = `rgba(150,72,28,${0.25 + rand() * 0.3})`; ctx.fillRect(x - 3 + rand() * 4, y - 2, 2 + rand() * 3, 2 + rand() * 4); }
  }
  // The case: deep, dark teal, its top and sides showing.
  box(ctx, P, 0, 0.02, L, FACE.v, FACE.z - FACE.h - 4, FACE.z + 4, ['#2a5a53', '#1d4640', '#14302c']);
  // The lamp on top, in the middle: a brass base and an amber dome.
  const [lx, ly] = P(L / 2, 0.11, FACE.z + 4);
  ctx.fillStyle = '#7a5a22'; ctx.fillRect(lx - 7, ly - 4, 14, 4);
  ctx.fillStyle = '#c9963c'; ctx.fillRect(lx - 6, ly - 5, 12, 2);
  const dome = ctx.createRadialGradient(lx - 2, ly - 12, 1, lx, ly - 9, 9);
  dome.addColorStop(0, '#ffe2a0'); dome.addColorStop(0.5, '#f0902a'); dome.addColorStop(1, '#8a3a12');
  ctx.fillStyle = dome; ctx.beginPath(); ctx.ellipse(lx, ly - 5, 6.5, 2.5, 0, 0, Math.PI); ctx.lineTo(lx - 6.5, ly - 5); ctx.arc(lx, ly - 10, 6.5, Math.PI, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(60,30,10,0.6)'; ctx.lineWidth = 0.8; for (const d of [-3, 0, 3]) { ctx.beginPath(); ctx.moveTo(lx + d, ly - 16); ctx.lineTo(lx + d * 1.1, ly - 5); ctx.stroke(); }
  return { ...s, lamp: { x: lx, y: ly - 9 } };
}

/** The face's fixed parts, flat (they're sheared onto the board when drawn). */
function paintFace(rand: () => number) {
  const { w, h } = FACE, { c, ctx } = fineCanvas(w, h);
  ctx.fillStyle = '#122a26'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#1d463f'; ctx.fillRect(3, 3, w - 6, h - 6);
  // The gold stripe under the header, and a fine gold rule round the edge.
  ctx.strokeStyle = C.gold; ctx.lineWidth = 1; ctx.strokeRect(5.5, 5.5, w - 11, h - 11);
  ctx.fillStyle = C.gold; ctx.fillRect(6, 29, w - 12, 3);
  ctx.fillStyle = '#8a5a18'; ctx.fillRect(6, 32, w - 12, 1);
  text(ctx, 'SHIFT BOARD · MINE NO. 1', 14, 18, 11, '#efe6cf', 'left');
  // The brass plate, screwed on at the top right.
  const px = w - 112, py = 10, pw = 98, ph = 14;
  const brass = ctx.createLinearGradient(0, py, 0, py + ph);
  brass.addColorStop(0, '#f2d58a'); brass.addColorStop(0.5, '#c99a3c'); brass.addColorStop(1, '#8a6420');
  ctx.fillStyle = '#4a3410'; ctx.fillRect(px - 1, py - 1, pw + 2, ph + 2);
  ctx.fillStyle = brass; ctx.fillRect(px, py, pw, ph);
  for (const x of [px + 3, px + pw - 3]) { ctx.fillStyle = '#6a4a14'; ctx.beginPath(); ctx.arc(x, py + ph / 2, 1.2, 0, Math.PI * 2); ctx.fill(); }
  text(ctx, 'PRODUCTION OFFICE', px + pw / 2, py + ph / 2 + 0.5, 8.5, '#3a2608');
  // The row labels, and the dark slot each row of flaps sits in.
  LABELS.forEach((l, r) => {
    const y = ROW0 + r * ROW_H;
    text(ctx, l, 14, y + FH / 2 + 1, 11, '#efe6cf', 'left');
    ctx.fillStyle = '#0a1513'; ctx.fillRect(FX0 - 3, y - 2, N * FW + 4.8, FH + 4);
  });
  // Wear: rust along the bottom edge and round the screws, scuffs on the paint.
  for (let n = 0; n < 40; n++) { ctx.fillStyle = `rgba(150,72,28,${0.15 + rand() * 0.35})`; const x = rand() * w; ctx.fillRect(x, h - 4 - rand() * 5, 2 + rand() * 5, 1 + rand() * 3); }
  for (const [x, y] of [[8, 8], [w - 8, 8], [8, h - 8], [w - 8, h - 8]]) {
    ctx.fillStyle = 'rgba(150,72,28,0.45)'; ctx.beginPath(); ctx.arc(x, y, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a9a96'; ctx.beginPath(); ctx.arc(x, y, 1.5, 0, Math.PI * 2); ctx.fill();
  }
  for (let n = 0; n < 30; n++) { ctx.fillStyle = `rgba(255,255,255,${rand() * 0.05})`; ctx.fillRect(rand() * w, 34 + rand() * (h - 40), 3 + rand() * 8, 1); }
  return c;
}

/** A soft click, like a card dropping; off unless the HUD's switch is on (src/sound.ts). */
class Clatter {
  private noise: AudioBuffer | null = null;
  private last = 0;
  click() {
    if (!soundOn()) return;
    const a = audio();
    if (!a || a.state !== 'running') return;
    if (!this.noise) {
      const n = this.noise = a.createBuffer(1, Math.round(a.sampleRate * 0.03), a.sampleRate), d = n.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
    }
    const now = a.currentTime;
    if (now - this.last < 0.018) return;
    this.last = now;
    const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    src.buffer = this.noise; src.playbackRate.value = 0.8 + Math.random() * 0.5;
    f.type = 'bandpass'; f.frequency.value = 1800 + Math.random() * 900; f.Q.value = 1.4;
    g.gain.value = 0.05;
    src.connect(f).connect(g).connect(environment(a)); src.start();
  }
}

export class CompanyBoard {
  private tex: Phaser.Textures.CanvasTexture;
  private base: HTMLCanvasElement;
  private face: HTMLCanvasElement;
  private glyphs = new Map<string, HTMLCanvasElement>();
  private rows: Cell[][] = LABELS.map(() => Array.from({ length: N }, () => ({ cur: ' ', queue: [], t: 0, wait: 0 })));
  private data: Company | null = null;
  private lines: string[] = LABELS.map(() => '');
  private dirty = true;
  private ox: number; private oy: number;
  private lamp: { x: number; y: number };
  private beams: Phaser.GameObjects.Image[] = [];
  private spin = 0;
  private clatter = new Clatter();
  private stop: () => void;
  private view = document.getElementById('board-view')!;
  readonly slices: Phaser.GameObjects.Image[] = [];
  /** Doris's extra line when someone new takes the shift. */
  onNewShift?: (line: string) => void;

  constructor(private scene: BunkerScene) {
    const rand = rng(91), b = BOARD;
    const s = paintBoard(rand);
    this.base = s.c; this.face = paintFace(rand);
    this.lamp = s.lamp;
    this.tex = fineTexture(scene, 'lobbyBoard', s.c.width, s.c.height);
    // Cut along its length, each slice sorted on its own.
    const w = s.c.width, h = s.c.height;
    this.ox = b.D * HW + b.pad; this.oy = h - b.pad - (b.L + b.D) * HH;
    const at = iso(b.gx, b.gy), n = Math.ceil(b.L / 0.5);
    for (let k = 0; k < n; k++) {
      const u0 = (k * b.L) / n, u1 = ((k + 1) * b.L) / n;
      const x0 = k === 0 ? 0 : Math.round(this.ox + (u0 - b.D / 2) * HW), x1 = k === n - 1 ? w : Math.round(this.ox + (u1 - b.D / 2) * HW);
      this.slices.push(scene.add.image(at.x, at.y, 'lobbyBoard').setOrigin(this.ox / w, this.oy / h).setCrop(x0, 0, x1 - x0, h)
        .setDepth(b.gx + (u0 + u1) / 2 + b.gy + b.D / 2).setPipeline('Light2D'));
    }
    scene.solids.push({ x0: b.gx, y0: b.gy, x1: b.gx + b.L, y1: b.gy + b.D });
    // The lamp's turning beam and its glow (not a light: the room has as many as it can take).
    const lw = this.world(this.lamp);
    for (let i = 0; i < 2; i++) this.beams.push(scene.add.image(lw.x, lw.y, 'glow').setTint(0xffa030).setBlendMode(Phaser.BlendModes.ADD).setScale(1.2, 0.13).setAlpha(0).setDepth(b.gx + b.L / 2 + b.gy + 0.6));
    this.beams.push(scene.add.image(lw.x, lw.y, 'glow').setTint(0xffc060).setBlendMode(Phaser.BlendModes.ADD).setScale(0.16).setAlpha(0).setDepth(b.gx + b.L / 2 + b.gy + 0.61));

    // The flaps start blank; LINE DOWN only if the chain hasn't answered after a while.
    // (The feed is the game's one, src/company.ts: back in the room, the last reading shows at once.)
    // In the website, reporting for a shift opens the Mine's console, not another page.
    if (framed) this.view.querySelector('.report')?.addEventListener('click', (e) => { e.preventDefault(); this.close(); service('shift'); }, { signal: scene.life });
    this.stop = companyFeed((c) => this.take(c));
    const late = window.setTimeout(() => { if (!this.data) this.show(); }, 9000);
    scene.events.once('shutdown', () => { this.stop(); clearTimeout(late); this.view.hidden = true; });
    this.view.addEventListener('click', (e) => { const t = e.target as HTMLElement; if (isSmall() ? t.closest('.x') : !t.closest('a')) this.close(); }, { signal: scene.life });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') this.close(); }, { signal: scene.life });
    this.draw();
  }

  /** A point in the board's texture, in the world. */
  private world(p: { x: number; y: number }) {
    const at = iso(BOARD.gx, BOARD.gy);
    return { x: at.x + p.x - this.ox, y: at.y + p.y - this.oy };
  }
  /** Above its middle, for the tag and the prompt. */
  get top() { return this.world({ x: this.lamp.x, y: this.lamp.y - 22 }); }
  /** Where he stands to read it: in front of its middle. */
  get spot() { return { x: BOARD.gx + BOARD.L / 2, y: BOARD.gy + BOARD.D + 0.9 }; }

  private take(c: Company) {
    const fresh = this.data && c.epoch !== this.data.epoch;
    this.data = c;
    if (fresh) {
      this.spin = 5;
      this.onNewShift?.(SUPERVISOR);
    }
    this.show();
  }

  /** Spell the current lines; only letters that change are queued to flip. */
  private show() {
    const lines = flapLines(this.data);
    lines.forEach((line, r) => {
      if (line === this.lines[r]) return;
      this.lines[r] = line;
      const want = (line.length > N ? line.slice(0, N - 1) + '…' : line).padEnd(N, ' ');
      this.rows[r].forEach((cell, i) => {
        const ch = CHARS.includes(want[i]) ? want[i] : ' ';
        const last = cell.queue.length ? cell.queue[cell.queue.length - 1] : cell.cur;
        if (ch === last) return;
        // A couple of letters on the way, as the real ones do; the ripple runs left to right.
        const via = Array.from({ length: 2 }, () => CHARS[1 + Math.floor(Math.random() * 36)]);
        if (!cell.queue.length) { cell.wait = i * 0.035 + r * 0.05; cell.t = 0; }
        cell.queue.push(...via, ch);
      });
    });
    this.fillView();
  }

  private glyph(ch: string) {
    let g = this.glyphs.get(ch);
    if (!g) { g = flapGlyph(ch); this.glyphs.set(ch, g); }
    return g;
  }

  /** Redraw the face (flaps in their current state) onto the board. */
  private draw() {
    const f = this.face;
    const flat = fineCanvas(f.width, f.height), ctx = flat.ctx;
    ctx.drawImage(f, 0, 0);
    this.rows.forEach((row, r) => row.forEach((cell, i) => {
      const x = FX0 + i * FW, y = ROW0 + r * ROW_H, s = 3, half = FH / 2;
      const from = this.glyph(cell.cur), to = cell.queue.length && cell.wait <= 0 ? this.glyph(cell.queue[0]) : null;
      const gw = from.width / s;
      if (!to) { ctx.drawImage(from, x, y, gw, FH); return; }
      const p = Math.min(1, cell.t / FLIP);
      // Behind: the new letter's top, the old letter's bottom.
      ctx.drawImage(to, 0, 0, from.width, half * s, x, y, gw, half);
      ctx.drawImage(from, 0, half * s, from.width, half * s, x, y + half, gw, half);
      if (p < 0.5) {   // the old top falls toward the hinge
        const k = 1 - p * 2;
        ctx.drawImage(from, 0, 0, from.width, half * s, x, y + half * (1 - k), gw, half * k);
        ctx.fillStyle = `rgba(0,0,0,${p})`; ctx.fillRect(x, y + half * (1 - k), gw, half * k);
      } else {         // the new bottom swings down into place
        const k = p * 2 - 1;
        ctx.drawImage(to, 0, half * s, from.width, half * s, x, y + half, gw, half * k);
        ctx.fillStyle = `rgba(0,0,0,${(1 - k) * 0.5})`; ctx.fillRect(x, y + half, gw, half * k);
      }
    }));
    const t = this.tex.getContext();
    t.setTransform(1, 0, 0, 1, 0, 0); t.clearRect(0, 0, this.tex.width, this.tex.height);
    t.drawImage(this.base, 0, 0);
    // The face onto the plane v = const.
    const P = (u: number, v: number, z: number) => [this.ox + (u - v) * HW, this.oy + (u + v) * HH - z] as const;
    const [x0, y0] = P(0, FACE.v, FACE.z);
    t.setTransform(SX, SX * K, 0, 1, x0, y0); t.drawImage(flat.c, 0, 0);
    t.setTransform(1, 0, 0, 1, 0, 0);
    this.tex.refresh();
    this.dirty = false;
  }

  update(dt: number) {
    // Between readings the minutes on shift count up, and the price comes down.
    if (this.data) { const l = flapLines(this.data); if (l[1] !== this.lines[1] || l[3] !== this.lines[3]) this.show(); }
    let moving = false;
    for (const row of this.rows) for (const cell of row) {
      if (!cell.queue.length) continue;
      moving = true;
      if (cell.wait > 0) { cell.wait -= dt; continue; }
      cell.t += dt;
      if (cell.t >= FLIP) { cell.cur = cell.queue.shift()!; cell.t = 0; this.clatter.click(); }
    }
    if (moving || this.dirty) { this.draw(); this.dirty = moving; }
    // The lamp turns for a few seconds after a new worker takes the shift.
    this.spin = Math.max(0, this.spin - dt);
    const on = Math.min(1, this.spin), a = this.scene.time.now / 140;
    this.beams[0].setRotation(a).setAlpha(0.6 * on);
    this.beams[1].setRotation(a + Math.PI).setAlpha(0.35 * on);
    this.beams[2].setAlpha(on * (0.6 + 0.4 * Math.abs(Math.sin(a))));
    if (!this.view.hidden) this.fillView();
  }

  // ---------- the full-size view ----------

  isOpen() { return !this.view.hidden; }
  open() { this.fillView(); this.view.hidden = false; }
  close() { this.view.hidden = true; }

  private fillView() {
    const rows = this.view.querySelector('.rows');
    if (!rows) return;
    const lines = boardLines(this.data);
    if (!rows.children.length) {
      for (const l of LABELS) {
        const row = document.createElement('div'); row.className = 'row';
        const lab = document.createElement('div'); lab.className = 'lab'; lab.textContent = l;
        const val = document.createElement('div'); val.className = 'val';
        row.append(lab, val); rows.append(row);
      }
    }
    lines.forEach((line, r) => {
      const val = rows.children[r].querySelector('.val')!;
      const want = line.slice(0, VIEW_N);
      if (val.getAttribute('data-v') === want) return;
      val.setAttribute('data-v', want);
      val.replaceChildren(...[...want].map((ch) => { const s = document.createElement('span'); s.className = 'flap'; s.textContent = ch === ' ' ? ' ' : ch; return s; }));
    });
    const when = this.view.querySelector('.when');
    if (when) when.textContent = this.data ? 'READ FROM ROBINHOOD CHAIN AT ' + new Date(this.data.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : 'THE LINE TO THE MINE IS DOWN · TRYING AGAIN';
  }
}

