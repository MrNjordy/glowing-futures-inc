import Phaser from 'phaser';
import { HH, HW, iso } from './iso';
import { C, text } from './decor';
import { type Pt, box, canvas, poly, put, rng, standing } from './draw';
import type { BunkerScene } from './BunkerScene';
import type { Poster } from './posters';

// The Daily Glow: a small 1950s street kiosk at the front right of the Lobby, between the
// floor exit and the front corner, its open side to the camera. Teal wood, a striped cream
// and orange awning, papers on racks, magazines pegged on a string, a stack of papers tied
// with twine, an honesty tin for 1 CAP, and nobody behind it. E (or a click) opens its
// reading view: the Company Bulletin, the Whitepaper, and every poster in the game.

const FT = 70;
const SX = HW / FT, K = HH / HW;
export const KIOSK = { gx: 18.05, gy: 8.6, fu: 1.5, fv: 1.15, pad: 18, tall: 150 };
const BODY = 0.78;        // how deep the booth is; the stack of papers stands in front of it
const OPEN = 98;          // the top of the opening (the sign is above it)
const COUNTER = 42;

const WOOD: [string, string, string] = ['#2f7a6c', '#246357', '#184840'];
const WOOD_IN: [string, string, string] = ['#1d4c44', '#173e37', '#11302a'];

type Draw = (g: CanvasRenderingContext2D) => void;
/** Draw flat onto the face v = `v` (facing +v), flat x = (u - u0) tiles · 70, flat y = down from `z`. */
function onV(ctx: CanvasRenderingContext2D, P: (u: number, v: number, z?: number) => Pt, u0: number, v: number, z: number, draw: Draw) {
  const [x, y] = P(u0, v, z);
  ctx.save(); ctx.setTransform(SX, SX * K, 0, 1, x, y); draw(ctx); ctx.restore();
}
/** Draw flat onto the face u = `u` (facing +u), reading from v = `v1` toward smaller v. */
function onU(ctx: CanvasRenderingContext2D, P: (u: number, v: number, z?: number) => Pt, u: number, v1: number, z: number, draw: Draw) {
  const [x, y] = P(u, v1, z);
  ctx.save(); ctx.setTransform(SX, -SX * K, 0, 1, x, y); draw(ctx); ctx.restore();
}
/** Wooden planks with dark seams, a little wear. */
function planks(g: CanvasRenderingContext2D, w: number, h: number, col: string, rand: () => number, across = false) {
  g.fillStyle = col; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(0,0,0,0.28)'; g.lineWidth = 1;
  if (across) for (let y = 8; y < h; y += 9) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  else for (let x = 9; x < w; x += 10) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  for (let n = 0; n < (w * h) / 90; n++) { g.fillStyle = `rgba(255,255,255,${rand() * 0.06})`; g.fillRect(rand() * w, rand() * h, 3 + rand() * 6, 1); }
  // Rust and grime along the bottom.
  for (let n = 0; n < w / 4; n++) { g.fillStyle = `rgba(140,66,24,${0.15 + rand() * 0.35})`; g.fillRect(rand() * w, h - 2 - rand() * 7, 1 + rand() * 4, 1 + rand() * 3); }
}

function paintKiosk(rand: () => number) {
  const { fu, fv, pad, tall } = KIOSK, s = standing(fu, fv, tall, pad), { ctx, P } = s;
  const W = Math.round(fu * FT);
  // Its shadow on the floor.
  poly(ctx, [P(-0.02, -0.02), P(fu + 0.04, -0.02), P(fu + 0.04, fv + 0.02), P(-0.02, fv + 0.02)], 'rgba(0,0,0,0.3)');
  // Inside: the back wall with its racks of papers, and the inside of the left wall.
  box(ctx, P, 0, 0, fu, 0.1, 0, OPEN + 20, WOOD_IN);
  onV(ctx, P, 0, 0.1, OPEN + 20, (g) => {
    planks(g, W, OPEN + 20, '#173e37', rand);
    // Three rows of racks: folded papers, their mastheads showing.
    for (const [y, n] of [[40, 7], [62, 6], [84, 7]] as const) {
      g.fillStyle = '#5a3a1c'; g.fillRect(4, y + 13, W - 8, 2.5);
      for (let i = 0; i < n; i++) {
        const w = (W - 14) / n, x = 7 + i * w + rand() * 2, tint = 225 + rand() * 25;
        g.fillStyle = `rgb(${tint},${tint - 6},${tint - 24})`; g.fillRect(x, y + rand() * 2, w - 3, 13);
        g.fillStyle = i % 3 ? C.teal : C.red; g.fillRect(x + 1, y + 2, w - 5, 2.2);
        g.fillStyle = 'rgba(40,40,40,0.35)'; for (let l = 0; l < 3; l++) g.fillRect(x + 1.5, y + 6 + l * 2.2, (w - 6) * (0.6 + rand() * 0.4), 0.8);
      }
    }
  });
  box(ctx, P, 0, 0, 0.08, BODY, 0, OPEN + 20, WOOD_IN);
  // The counter across the front, planked, with a patch and the stencil.
  box(ctx, P, 0, BODY - 0.24, fu, BODY, 0, COUNTER, WOOD);
  onV(ctx, P, 0, BODY, COUNTER, (g) => {
    planks(g, W, COUNTER, WOOD[1], rand, true);
    g.fillStyle = '#3a8a78'; g.fillRect(64, 18, 22, 10);                       // a newer plank let in
    g.fillStyle = '#8a9a96'; for (const [x, y] of [[65, 19], [84, 19], [65, 26], [84, 26]]) g.fillRect(x, y, 1.4, 1.4);
    text(g, 'THE DAILY GLOW', 34, 12, 7, '#f2e6c6');
    text(g, 'EST. 1957', 34, 22, 5, C.gold);
  });
  poly(ctx, [P(-0.03, BODY - 0.27, COUNTER), P(fu + 0.03, BODY - 0.27, COUNTER), P(fu + 0.03, BODY + 0.03, COUNTER), P(-0.03, BODY + 0.03, COUNTER)], '#7a5230');
  // On the counter: the honesty tin and the card.
  box(ctx, P, 0.22, BODY - 0.16, 0.36, BODY - 0.04, COUNTER, COUNTER + 11, ['#c9c4b4', '#a8a090', '#7a7466']);
  onV(ctx, P, 0.22, BODY - 0.04, COUNTER + 10, (g) => {
    g.fillStyle = C.red; g.fillRect(0, 1.5, 10, 6);
    text(g, '1 CAP', 5, 4.6, 3.6, '#fff2dc');
    g.fillStyle = 'rgba(120,60,20,0.5)'; g.fillRect(7, 7, 3, 2);
  });
  { const [x, y] = P(0.29, BODY - 0.1, COUNTER + 11); ctx.fillStyle = '#2a2622'; ctx.fillRect(x - 3, y - 0.6, 6, 1.4); }   // its slot
  onV(ctx, P, 0.62, BODY - 0.1, COUNTER + 22, (g) => {
    g.fillStyle = '#5a3a1c'; g.fillRect(-1, -1, 44, 24);
    g.fillStyle = '#f4ecd4'; g.fillRect(0, 0, 42, 22);
    g.fillStyle = 'rgba(160,120,60,0.18)'; g.fillRect(0, 15, 42, 7);
    text(g, 'BACK IN 5 MINUTES.', 21, 7, 4.8, C.teal);
    text(g, 'SINCE 1957.', 21, 15, 4.8, C.red);
  });
  // The right-hand wall (seen from outside): planks, a patch, a pasted front page.
  box(ctx, P, fu - 0.08, 0, fu, BODY, 0, OPEN + 20, WOOD);
  onU(ctx, P, fu, BODY, OPEN + 20, (g) => {
    const w = Math.round(BODY * FT);
    planks(g, w, OPEN + 20, WOOD[2], rand);
    g.fillStyle = '#e8e0c8'; g.fillRect(14, 30, 26, 34);
    g.fillStyle = C.teal; g.fillRect(16, 32, 22, 4);
    text(g, 'ALL IS WELL', 27, 40.5, 4.2, C.red);
    g.fillStyle = 'rgba(40,40,40,0.35)'; for (let l = 0; l < 7; l++) g.fillRect(17, 45 + l * 2.4, 20 * (0.5 + rand() * 0.5), 0.8);
    g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(14, 30, 26, 2);
    g.fillStyle = '#3a8a78'; g.fillRect(4, 80, 30, 9);                         // patched
  });
  // Magazines pegged on a string across the front, under the sign.
  const string: [Pt, Pt] = [P(0.06, BODY - 0.02, OPEN - 3), P(fu - 0.06, BODY - 0.02, OPEN - 3)];
  ctx.strokeStyle = '#d8c89a'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(...string[0]); ctx.quadraticCurveTo((string[0][0] + string[1][0]) / 2, (string[0][1] + string[1][1]) / 2 + 3, ...string[1]); ctx.stroke();
  const covers = ['#c23a2a', '#f0a83a', '#2f6c61', '#e8d8a8', '#7a3a6a', '#3a6aa0', '#f2c33c'];
  for (let i = 0; i < 6; i++) {
    const u = 0.16 + i * 0.22;
    onV(ctx, P, u, BODY - 0.02, OPEN - 3 + (i % 2 ? 1 : 0), (g) => {
      g.fillStyle = covers[(i * 3) % covers.length]; g.fillRect(0, 1, 11, 15);
      g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillRect(1, 2.5, 9, 2.4);
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(2, 7, 7, 6);
      g.fillStyle = '#c9963c'; g.fillRect(4.5, -0.5, 2, 2.5);                  // the peg
    });
  }
  // Above the opening: the sign board.
  box(ctx, P, -0.03, BODY - 0.05, fu + 0.03, BODY + 0.02, OPEN, OPEN + 18, ['#2a5a50', '#1d463f', '#14302c']);
  onV(ctx, P, -0.03, BODY + 0.02, OPEN + 18, (g) => {
    const w = (fu + 0.06) * FT;
    g.fillStyle = '#f2e6c6'; g.fillRect(2, 2, w - 4, 14);
    g.strokeStyle = C.red; g.lineWidth = 0.8; g.strokeRect(3.5, 3.5, w - 7, 11);
    text(g, 'THE DAILY GLOW', w / 2, 9.6, 9, C.teal);
    for (let n = 0; n < 10; n++) { g.fillStyle = `rgba(150,72,28,${0.2 + rand() * 0.3})`; g.fillRect(rand() * w, rand() < 0.5 ? 1 : 14, 2 + rand() * 3, 1.5); }
  });
  // The awning: cream and orange stripes, pitched back to the wall, scalloped at the front.
  const z0 = OPEN + 30, z1 = OPEN + 18, n = 9;
  for (let i = 0; i < n; i++) {
    const u0 = -0.06 + (i * (fu + 0.12)) / n, u1 = -0.06 + ((i + 1) * (fu + 0.12)) / n;
    poly(ctx, [P(u0, -0.04, z0), P(u1, -0.04, z0), P(u1, BODY + 0.08, z1), P(u0, BODY + 0.08, z1)], i % 2 ? '#e07a26' : '#f2e6c6');
    const [ax, ay] = P(u0, BODY + 0.08, z1), [bx, by] = P(u1, BODY + 0.08, z1);
    ctx.fillStyle = i % 2 ? '#c86a1e' : '#ded0aa';
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + 9, bx, by); ctx.closePath(); ctx.fill();
  }
  // Its right edge, and wear: a darned patch and a weathered streak.
  poly(ctx, [P(fu + 0.06, -0.04, z0), P(fu + 0.06, BODY + 0.08, z1), P(fu + 0.06, BODY + 0.08, z1 - 4), P(fu + 0.06, -0.04, z0 - 4)], '#a8541a');
  poly(ctx, [P(0.6, 0.25, z0 - 4), P(0.8, 0.25, z0 - 4), P(0.8, 0.45, z0 - 6), P(0.6, 0.45, z0 - 6)], '#d8b888');
  ctx.strokeStyle = 'rgba(90,60,30,0.5)'; ctx.lineWidth = 0.6;
  { const a = P(0.6, 0.25, z0 - 4), b = P(0.8, 0.45, z0 - 6); ctx.strokeRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); }
  // On the floor in front: yesterday's papers, a stack tied with twine.
  const s0 = { u: 1.0, v: BODY + 0.08 };
  for (let k = 0; k < 6; k++) {
    const d = (rand() - 0.5) * 0.03;
    box(ctx, P, s0.u + d, s0.v + d, s0.u + 0.34 + d, s0.v + 0.26 + d, k * 3, k * 3 + 3, k % 2 ? ['#e8e0c8', '#d8cfb4', '#b8ae94'] : ['#f0e8d2', '#ddd4ba', '#bdb398']);
  }
  ctx.strokeStyle = '#b08850'; ctx.lineWidth = 1.2;
  for (const [a, b] of [[P(s0.u + 0.17, s0.v + 0.26, 0), P(s0.u + 0.17, s0.v + 0.26, 18)], [P(s0.u + 0.34, s0.v + 0.13, 0), P(s0.u + 0.34, s0.v + 0.13, 18)]] as const) {
    ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke();
  }
  { const a = P(s0.u + 0.17, s0.v, 18), b = P(s0.u + 0.17, s0.v + 0.26, 18), c = P(s0.u, s0.v + 0.13, 18), d = P(s0.u + 0.34, s0.v + 0.13, 18);
    ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.moveTo(...c); ctx.lineTo(...d); ctx.stroke(); }
  return s;
}

/** The newspaper box beside the kiosk: a mustard coin-op box on short legs, the latest
 *  paper behind its glass. */
export const BOX = { gx: 17.3, gy: 9.0, fu: 0.55, fv: 0.42, pad: 10, tall: 96 };
function paintBox(latest: CanvasImageSource | null, rand: () => number) {
  const { fu, fv, pad, tall } = BOX, s = standing(fu, fv, tall, pad), { ctx, P } = s;
  const W = Math.round(fu * FT), top = 84, base = 10;
  poly(ctx, [P(0, 0), P(fu + 0.03, 0), P(fu + 0.03, fv + 0.03), P(0, fv + 0.03)], 'rgba(0,0,0,0.28)');
  for (const [u, v] of [[0.06, 0.06], [fu - 0.08, 0.06], [0.06, fv - 0.08], [fu - 0.08, fv - 0.08]]) box(ctx, P, u, v, u + 0.03, v + 0.03, 0, base, ['#3a3a38', '#2a2a28', '#1c1c1a']);
  box(ctx, P, 0, 0, fu, fv, base, top, ['#f0c24a', '#d9a22c', '#a8781c']);
  // The domed top, a little lighter, and the coin slot on it.
  box(ctx, P, -0.02, -0.02, fu + 0.02, fv + 0.02, top, top + 5, ['#f6d26a', '#e0b040', '#b08020']);
  { const [x, y] = P(fu * 0.7, fv * 0.5, top + 5); ctx.fillStyle = '#3a2a10'; ctx.fillRect(x - 4, y - 1, 8, 2); }
  onV(ctx, P, 0, fv, top, (g) => {
    g.fillStyle = C.teal; g.fillRect(2, 3, W - 4, 11);
    text(g, 'THE DAILY GLOW', W / 2, 8.8, 6, '#f2e6c6');
    // The window: the latest paper behind glass.
    g.fillStyle = '#2a2a28'; g.fillRect(3, 17, W - 6, W - 4);
    if (latest) g.drawImage(latest, 5, 19, W - 10, W - 8);
    else { g.fillStyle = '#efe6cf'; g.fillRect(5, 19, W - 10, W - 8); text(g, 'SOLD OUT', W / 2, 19 + (W - 8) / 2, 5, C.red); }
    g.fillStyle = 'rgba(255,255,255,0.16)'; g.beginPath(); g.moveTo(5, 19); g.lineTo(18, 19); g.lineTo(5, 34); g.closePath(); g.fill();
    g.fillStyle = '#5a4210'; g.fillRect(W / 2 - 6, 17 + W - 2, 12, 2.5);   // the handle
    text(g, 'LATEST EDITION · 1 CAP', W / 2, top - base - 6, 4.2, '#3a2a10');
    for (let n = 0; n < 14; n++) { g.fillStyle = `rgba(150,72,28,${0.2 + rand() * 0.35})`; g.fillRect(rand() * W, top - base - 3 - rand() * 4, 1 + rand() * 3, 1 + rand() * 2); }
  });
  onU(ctx, P, fu, fv, top, (g) => {
    const w = Math.round(fv * FT);
    g.fillStyle = 'rgba(0,0,0,0.0)'; g.fillRect(0, 0, w, top - base);
    text(g, 'NEWS', w / 2, 24, 9, '#8a5a12');
    for (let n = 0; n < 10; n++) { g.fillStyle = `rgba(150,72,28,${0.2 + rand() * 0.3})`; g.fillRect(rand() * w, top - base - 2 - rand() * 6, 1 + rand() * 3, 1.5); }
  });
  return s;
}

/** The kiosk in the room, its newspaper box, and its reading view. */
export class Newsstand {
  readonly slices: Phaser.GameObjects.Image[] = [];
  private view = document.getElementById('news-view')!;
  private menu = this.view.querySelector('.menu') as HTMLElement;
  private gallery = this.view.querySelector('.gallery') as HTMLElement;
  private posters: Poster[] = [];
  private papers: Poster[] = [];
  private list: Poster[] = [];
  private at = 0;

  constructor(scene: BunkerScene) {
    const k = KIOSK, s = paintKiosk(rng(77));
    put(scene, 'lobbyKiosk', s.c);
    // Cut along its width, each slice sorted on its own (he can pass behind one end).
    const w = s.c.width, h = s.c.height, ox = k.fv * HW + k.pad, oy = k.tall + k.pad;
    const at = iso(k.gx, k.gy), n = 3;
    for (let i = 0; i < n; i++) {
      const u0 = (i * k.fu) / n, u1 = ((i + 1) * k.fu) / n;
      const x0 = i === 0 ? 0 : Math.round(ox + (u0 - k.fv / 2) * HW), x1 = i === n - 1 ? w : Math.round(ox + (u1 - k.fv / 2) * HW);
      this.slices.push(scene.add.image(at.x, at.y, 'lobbyKiosk').setOrigin(ox / w, oy / h).setCrop(x0, 0, x1 - x0, h)
        .setDepth(k.gx + (u0 + u1) / 2 + k.gy + k.fv / 2).setPipeline('Light2D'));
    }
    scene.solids.push({ x0: k.gx, y0: k.gy, x1: k.gx + k.fu, y1: k.gy + BODY });
    scene.solids.push({ x0: k.gx + 0.95, y0: k.gy + BODY, x1: k.gx + 1.4, y1: k.gy + k.fv });   // the stack of papers

    this.posters = scene.posters();
    this.papers = scene.papers();

    // The newspaper box: its window shows the newest paper; E (or a click) reads them all.
    const latest = this.papers[0] ? scene.textures.get('paper:' + this.papers[0].id).getSourceImage() as HTMLImageElement : null;
    const b = paintBox(latest, rng(83));
    put(scene, 'lobbyNewsBox', b.c);
    const bAt = iso(BOX.gx, BOX.gy);
    const boxImg = scene.add.image(bAt.x, bAt.y, 'lobbyNewsBox').setOrigin((BOX.fv * HW + BOX.pad) / b.c.width, (BOX.tall + BOX.pad) / b.c.height)
      .setDepth(BOX.gx + BOX.fu / 2 + BOX.gy + BOX.fv / 2).setPipeline('Light2D');
    scene.solids.push({ x0: BOX.gx, y0: BOX.gy, x1: BOX.gx + BOX.fu, y1: BOX.gy + BOX.fv });
    scene.interact.add({
      name: 'Latest papers', kind: 'object', shapes: [boxImg], reach: 1.1,
      spot: () => ({ x: BOX.gx + BOX.fu / 2, y: BOX.gy + BOX.fv + 0.6 }),
      prompt: () => 'E · Read the papers',
      use: () => { this.view.hidden = false; this.browse(this.papers, 0); },
    });

    scene.interact.add({
      name: 'The Daily Glow', kind: 'object', shapes: this.slices, reach: 1.4,
      spot: () => ({ x: k.gx + 0.55, y: k.gy + k.fv + 0.55 }),
      prompt: () => 'E · Browse the papers',
      use: () => this.open(),
    });

    // The view: the two papers open on the website in a new tab; the posters page through here.
    const on = { signal: scene.life }; // (gone when he leaves the room)
    this.view.addEventListener('click', (e) => { if (e.target === this.view || (e.target as HTMLElement).closest('.x')) this.close(); }, on);
    this.view.querySelector('.posters')!.addEventListener('click', () => this.browse(this.posters), on);
    this.view.querySelector('.papers')!.addEventListener('click', () => this.browse(this.papers, 0), on);
    this.view.querySelector('.prev')!.addEventListener('click', () => this.turn(-1), on);
    this.view.querySelector('.next')!.addEventListener('click', () => this.turn(1), on);
    this.view.querySelector('.back')!.addEventListener('click', () => this.showMenu(), on);
    const keys = (e: KeyboardEvent) => {
      if (this.view.hidden) return;
      if (e.key === 'Escape') { if (!this.gallery.hidden) this.showMenu(); else this.close(); }
      else if (!this.gallery.hidden && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) this.turn(e.key === 'ArrowLeft' ? -1 : 1);
    };
    document.addEventListener('keydown', keys, on);
    scene.events.once('shutdown', () => this.close());
    const count = this.view.querySelector('.posters small');
    if (count) count.textContent = this.posters.length ? `${this.posters.length} on file, full size` : 'None on file today';
    const pc = this.view.querySelector('.papers small');
    if (pc) pc.textContent = this.papers.length ? `Wasteland Weather, shift reports, notices and memos: ${this.papers.length} on file` : 'Sold out';
  }

  open() { this.showMenu(); this.view.hidden = false; }
  close() { this.view.hidden = true; (this.gallery.querySelector('img') as HTMLImageElement).removeAttribute('src'); }
  private showMenu() { this.menu.hidden = false; this.gallery.hidden = true; }
  /** Page through a set (the posters, or the papers from the newest), full size. */
  private browse(list: Poster[], from?: number) {
    if (!list.length) return;
    if (this.list !== list || from !== undefined) { this.list = list; this.at = from ?? 0; }
    this.menu.hidden = true; this.gallery.hidden = false;
    this.turn(0);
  }
  private turn(d: number) {
    const n = this.list.length;
    if (!n) return;
    this.at = (this.at + d + n) % n;
    const p = this.list[this.at], img = this.gallery.querySelector('img') as HTMLImageElement;
    img.src = p.full; img.alt = `${p.category}: ${p.title}`;
    this.gallery.querySelector('.cap')!.textContent = `${p.category.toUpperCase()} · ${p.title}`;
    this.gallery.querySelector('.num')!.textContent = `${this.at + 1} / ${n}`;
  }
}
