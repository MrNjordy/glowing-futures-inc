import Phaser from 'phaser';
import { HH, HW } from './iso';
import { fineCanvas } from './fine';
import { forReading } from './sharp';

// Everything here is generated at load time on canvases: recoloured copies of the
// pack sprites (the files are never edited) and code-drawn decor and props.

export const C = {
  teal: '#12302c', gold: '#f0a83a', orange: '#e07a26', glow: '#c8ff7a', cream: '#efe6cf',
  paleTeal: '#9cc8bb', midTeal: '#2f6c61', wallCream: '#e6dcc0', red: '#c8432b',
};
/** Signs and lettering painted in the world: Bebas Neue, the website's headline face. */
const FONT = '"Bebas Neue", Impact, "Arial Narrow", sans-serif';
const K = HH / HW; // iso slope (~0.71)

type RGB = [number, number, number];
const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

function canvas(w: number, h: number, read = false) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
  return { c, ctx: c.getContext('2d', read ? forReading : undefined)! };
}

function replaceTexture(scene: Phaser.Scene, key: string, c: HTMLCanvasElement) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  scene.textures.addCanvas(key, c);
}

/** Run a per-pixel function over a texture and swap in the result. */
function remap(scene: Phaser.Scene, key: string, fn: (px: Uint8ClampedArray, i: number, x: number, y: number, w: number, h: number, mean: number) => void) {
  if (!scene.textures.exists(key)) return;
  const src = scene.textures.get(key).getSourceImage() as CanvasImageSource & { width: number; height: number };
  const { c, ctx } = canvas(src.width, src.height, true);
  ctx.drawImage(src, 0, 0);
  const img = ctx.getImageData(0, 0, c.width, c.height), d = img.data;
  let sum = 0, n = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 10) { sum += lum(d, i); n++; }
  const mean = n ? sum / n : 128;
  for (let y = 0; y < c.height; y++)
    for (let x = 0; x < c.width; x++) {
      const i = (y * c.width + x) * 4;
      if (d[i + 3] > 0) fn(d, i, x, y, c.width, c.height, mean);
    }
  ctx.putImageData(img, 0, 0);
  replaceTexture(scene, key, c);
}
const lum = (d: Uint8ClampedArray, i: number) => 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];

/** Paint `col` while keeping the original's light/dark detail as grime. */
function paint(d: Uint8ClampedArray, i: number, col: RGB, mean: number, grime = 0.9) {
  const k = Phaser.Math.Clamp(1 + ((lum(d, i) - mean) / 90) * grime, 0.55, 1.2);
  d[i] = col[0] * k; d[i + 1] = col[1] * k; d[i + 2] = col[2] * k;
}

export function recolour(scene: Phaser.Scene) {
  // Floor: cream / teal checkerboard, one check per tile, with the original texture as grime.
  const cream = hex('#ddd2b4'), teal = hex('#4f8f80'), grout = hex('#5c574a');
  remap(scene, 'floor', (d, i, x, y, w, _h, mean) => {
    const dx = x - w / 2;
    const gx = (dx / HW + y / HH) / 2, gy = (y / HH - dx / HW) / 2;
    const fx = gx - Math.floor(gx), fy = gy - Math.floor(gy);
    const edge = Math.min(fx, 1 - fx, fy, 1 - fy) < 0.025;
    paint(d, i, edge ? grout : (Math.floor(gx) + Math.floor(gy)) % 2 ? teal : cream, mean, 0.7);
  });

  // Walls: teal wainscot, gold stripe, pale cream upper wall. "Height" is measured
  // up from each wall's floor line, which slopes with the iso angle.
  const lower = hex('#3f7d70'), stripe = hex(C.gold), upper = hex(C.wallCream), trim = hex('#2a4d45');
  const wall = (key: string, floorY: (x: number, w: number, h: number) => number) =>
    remap(scene, key, (d, i, x, y, w, h, mean) => {
      const up = floorY(x, w, h) - y;
      const col = up < 6 ? trim : up < 58 ? lower : up < 68 ? stripe : up < 72 ? trim : upper;
      paint(d, i, col, mean, 0.8);
    });
  wall('wallNE', (x, w, h) => h - 157 + (x / w) * 157);
  wall('wallNW', (x, w, h) => h - (x / w) * 157);
  // Corner pillar: same teal as the wainscot.
  remap(scene, 'corner', (d, i, _x, _y, _w, _h, mean) => paint(d, i, hex('#356e62'), mean, 0.9));
  // Blast door and generator: repainted teal with gold highlights, but their own
  // indicator lights (red/green on the door, yellow cells in the generator) are kept.
  const ramp = [hex('#1d4a42'), hex('#3f7d70'), hex('#6aa594'), hex(C.gold)];
  const repaint = (keep: (r: number, g: number, b: number) => boolean) =>
    (d: Uint8ClampedArray, i: number) => {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      if (keep(r, g, b)) { for (let j = 0; j < 3; j++) d[i + j] = Math.min(255, d[i + j] * 1.4 + 20); return; }
      const t = Phaser.Math.Clamp(lum(d, i) / 75, 0, 1) * (ramp.length - 1.001);
      const a = ramp[Math.floor(t)], c = ramp[Math.floor(t) + 1], f = t - Math.floor(t);
      for (let j = 0; j < 3; j++) d[i + j] = a[j] + (c[j] - a[j]) * f;
    };
  remap(scene, 'door', repaint((r, g, b) => (r > 110 && r > g * 1.8 && r > b * 1.8) || (g > 110 && g > r * 1.6)));
  remap(scene, 'generator', repaint((r, g, b) => r > 140 && g > 110 && b < r * 0.6));

  // Furniture: a bit brighter and more saturated.
  for (const key of ['bed', 'bed2', 'terminal', 'shelfFood', 'shelfFood2', 'locker', 'radMachine',
                     'table', 'chair', 'radio', 'foodBox', 'foodBox2', 'carton', 'can', 'lampNE', 'lampNW', 'rug', 'grate'])
    remap(scene, key, (d, i) => {
      const l = lum(d, i);
      for (let j = 0; j < 3; j++) d[i + j] = Math.min(255, (l + (d[i + j] - l) * 1.35) * 1.18 + 10);
    });
}

// ---------- wall decals (drawn flat, then sheared onto the iso wall) ----------

/** A code-drawn poster, made for both walls: hang it with fallbackPoster(name, wall). */
function poster(scene: Phaser.Scene, name: string, tiles: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void) {
  for (const wall of ['ne', 'nw'] as const) decal(scene, fallbackPoster(name, wall), wall, tiles, h, draw);
}
/** The key of a code-drawn poster for one wall (used when our real posters aren't there). */
export const fallbackPoster = (name: string, wall: Wall) => `${name}@${wall}`;

type Wall = 'ne' | 'nw';
export function decal(scene: Phaser.Scene, key: string, wall: Wall, tiles: number, h: number,
               draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void) {
  const fw = Math.round(tiles * 70);
  const flat = fineCanvas(fw, h);
  draw(flat.ctx, fw, h);
  const sx = (tiles * HW) / fw, shear = sx * K * (wall === 'ne' ? 1 : -1);
  const out = fineCanvas(tiles * HW, h + tiles * HH);
  out.ctx.setTransform(sx, shear, 0, 1, 0, wall === 'ne' ? 0 : tiles * HH);
  out.ctx.drawImage(flat.c, 0, 0);
  replaceTexture(scene, key, out.c);
}

export function frame(ctx: CanvasRenderingContext2D, w: number, h: number, bg: string) {
  ctx.fillStyle = '#3a2a1a'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = C.gold; ctx.fillRect(2, 2, w - 4, h - 4);
  ctx.fillStyle = bg; ctx.fillRect(5, 5, w - 10, h - 10);
}

export function text(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, col: string, align: CanvasTextAlign = 'center') {
  // Bebas is narrow and tall: a quarter larger fills the same width as before.
  ctx.font = `400 ${Math.round(size * 1.25 * 10) / 10}px ${FONT}`; ctx.fillStyle = col; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

export function grime(ctx: CanvasRenderingContext2D, w: number, h: number, amount = 40) {
  for (let n = 0; n < amount; n++) {
    ctx.fillStyle = `rgba(60,40,20,${Math.random() * 0.18})`;
    ctx.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3);
  }
  const g = ctx.createLinearGradient(0, h * 0.6, 0, h);
  g.addColorStop(0, 'rgba(70,50,20,0)'); g.addColorStop(1, 'rgba(70,50,20,0.22)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
}

function atom(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, col: string) {
  ctx.strokeStyle = col; ctx.lineWidth = 2;
  for (let a = 0; a < 3; a++) { ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.36, (a * Math.PI) / 3, 0, Math.PI * 2); ctx.stroke(); }
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r * 0.18, 0, Math.PI * 2); ctx.fill();
}

function cap(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.fillStyle = C.gold; ctx.beginPath();
  for (let i = 0; i < 42; i++) { const a = (i / 42) * Math.PI * 2, rr = i % 2 ? r : r * 0.86; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.fill();
  ctx.fillStyle = C.orange; ctx.beginPath(); ctx.arc(x, y, r * 0.62, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = C.cream; ctx.beginPath(); ctx.arc(x, y, r * 0.22, 0, Math.PI * 2); ctx.fill();
}

export function makeDecals(scene: Phaser.Scene) {
  // Fluorescent tube fixtures along the top of the walls.
  for (const wall of ['ne', 'nw'] as const)
    decal(scene, 'tube' + wall.toUpperCase(), wall, 1.7, 12, (ctx, w, h) => {
      ctx.fillStyle = '#5d5a52'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#8a867a'; ctx.fillRect(0, 0, w, 2);
      ctx.fillStyle = '#f6fcff'; ctx.fillRect(4, 3, w - 8, 3); ctx.fillRect(4, 7, w - 8, 3);
      ctx.fillStyle = '#3a3630'; for (let x = 10; x < w - 4; x += 12) ctx.fillRect(x, 2, 1, h - 2);
    });

  poster(scene, 'posterShareholder', 0.95, 82, (ctx, w, h) => {
    frame(ctx, w, h, C.teal);
    const g = ctx.createRadialGradient(w / 2, 36, 2, w / 2, 36, 30);
    g.addColorStop(0, C.gold); g.addColorStop(1, 'rgba(240,168,58,0)');
    ctx.fillStyle = g; ctx.fillRect(5, 5, w - 10, 50);
    atom(ctx, w / 2, 32, 15, C.cream);
    text(ctx, 'A GLOWING FUTURE', w / 2, 60, 8, C.gold);
    text(ctx, 'FOR EVERY SHAREHOLDER', w / 2, 70, 6, C.cream);
    grime(ctx, w, h);
  });
  poster(scene, 'posterShift', 0.95, 82, (ctx, w, h) => {
    frame(ctx, w, h, C.orange);
    ctx.fillStyle = C.cream; ctx.beginPath(); ctx.arc(w / 2, 32, 18, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = C.teal; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(w / 2, 32); ctx.lineTo(w / 2, 19); ctx.moveTo(w / 2, 32); ctx.lineTo(w / 2 + 10, 36); ctx.stroke();
    text(ctx, 'REPORT FOR', w / 2, 60, 9, C.teal);
    text(ctx, 'YOUR SHIFT.', w / 2, 71, 9, C.cream);
    grime(ctx, w, h);
  });
  poster(scene, 'posterDug', 0.9, 82, (ctx, w, h) => {
    frame(ctx, w, h, C.cream);
    ctx.fillStyle = C.teal; ctx.fillRect(5, 44, w - 10, 33);
    // A cheerful little shovel and a sun over the dirt.
    ctx.fillStyle = C.orange; ctx.beginPath(); ctx.arc(w / 2, 44, 16, Math.PI, 0); ctx.fill();
    text(ctx, 'OLD MONEY HID.', w / 2, 13, 7, C.teal);
    text(ctx, 'WE DUG.', w / 2, 58, 11, C.gold);
    text(ctx, 'GLOWING FUTURES INC.', w / 2, 70, 5, C.cream);
    grime(ctx, w, h);
  });
  poster(scene, 'posterCap', 0.9, 82, (ctx, w, h) => {
    frame(ctx, w, h, C.teal);
    cap(ctx, w / 2, 30, 17);
    text(ctx, 'THE SURFACE', w / 2, 58, 8, C.cream);
    text(ctx, 'SENDS ITS REGARDS', w / 2, 69, 6, C.glow);
    grime(ctx, w, h);
  });
  poster(scene, 'posterGlowCola', 0.85, 66, (ctx, w, h) => {
    frame(ctx, w, h, C.orange);
    ctx.fillStyle = C.glow; ctx.fillRect(w / 2 - 6, 14, 12, 26); ctx.fillRect(w / 2 - 3, 8, 6, 6);
    text(ctx, 'GLOW-COLA', w / 2, 48, 8, C.cream);
    text(ctx, 'DRINK THE GLOW', w / 2, 57, 5.5, C.teal);
    grime(ctx, w, h);
  });
  decal(scene, 'sign', 'ne', 2.9, 26, (ctx, w, h) => {
    ctx.fillStyle = '#2a1e12'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = C.teal; ctx.fillRect(2, 2, w - 4, h - 4);
    ctx.strokeStyle = C.gold; ctx.lineWidth = 1.5; ctx.strokeRect(4, 4, w - 8, h - 8);
    cap(ctx, 15, h / 2, 8);
    text(ctx, 'GLOWING FUTURES INC. — SHELTER BLOCK C', w / 2 + 8, h / 2 + 1, 9.5, C.gold);
  });
  decal(scene, 'incidentBoard', 'nw', 1.1, 58, (ctx, w, h) => {
    ctx.fillStyle = '#2a1e12'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = C.cream; ctx.fillRect(2, 2, w - 4, h - 4);
    ctx.fillStyle = C.teal; ctx.fillRect(2, 2, w - 4, 14);
    text(ctx, 'DAYS WITHOUT', w / 2, 9.5, 7.5, C.gold);
    text(ctx, 'INCIDENT', w / 2, 23, 8, C.teal);
    ctx.fillStyle = C.teal; ctx.fillRect(w / 2 - 12, 30, 24, 24);
    text(ctx, '0', w / 2, 43, 20, C.orange);
  });
  decal(scene, 'clock', 'ne', 0.5, 36, (ctx, w, h) => {
    const r = Math.min(w, h) / 2 - 1, x = w / 2, y = h / 2;
    ctx.fillStyle = '#3a2a1a'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.cream; ctx.beginPath(); ctx.arc(x, y, r - 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.teal;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; ctx.fillRect(x + Math.cos(a) * (r - 6) - 1, y + Math.sin(a) * (r - 6) - 1, 2, 2); }
    // Stopped at 4:51. Nobody has noticed.
    const hand = (a: number, len: number, wdt: number, col: string) => {
      ctx.strokeStyle = col; ctx.lineWidth = wdt; ctx.beginPath(); ctx.moveTo(x, y);
      ctx.lineTo(x + Math.sin(a) * len, y - Math.cos(a) * len); ctx.stroke();
    };
    hand(((4 + 51 / 60) / 12) * Math.PI * 2, r * 0.5, 2.2, C.teal);
    hand((51 / 60) * Math.PI * 2, r * 0.75, 1.5, C.orange);
  });
}

// ---------- code-drawn iso props ----------

/**
 * Draws an iso box of fu × fv tiles and `H` px tall. Faces get a flat-canvas painter,
 * sheared into place. Returns a canvas whose bottom-centre sits on the footprint centre.
 */
function isoBox(fu: number, fv: number, H: number, paint: {
  top: string; u?: (ctx: CanvasRenderingContext2D, w: number, h: number) => void; v?: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  uCol: string; vCol: string;
}, into?: { ctx: CanvasRenderingContext2D; ox: number; oy: number }) {
  const W = (fu + fv) * HW, Hh = (fu + fv) * HH + H;
  const own = into ? null : canvas(W, Hh);
  const ctx = into?.ctx ?? own!.ctx;
  const ox = into ? into.ox : fv * HW, oy = into ? into.oy : H;
  const P = (u: number, v: number, z: number) => [ox + (u - v) * HW, oy + (u + v) * HH - z] as const;
  const poly = (pts: (readonly [number, number])[], col: string) => {
    ctx.fillStyle = col; ctx.beginPath(); pts.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.closePath(); ctx.fill();
  };
  // +v face (looks down-left), spans u.
  poly([P(0, fv, 0), P(fu, fv, 0), P(fu, fv, H), P(0, fv, H)], paint.vCol);
  if (paint.v) faceTex(ctx, P(0, fv, H), [HW, HH], fu, H, paint.v);
  // +u face (looks down-right), spans v.
  poly([P(fu, 0, 0), P(fu, fv, 0), P(fu, fv, H), P(fu, 0, H)], paint.uCol);
  if (paint.u) faceTex(ctx, P(fu, fv, H), [HW, -HH], fv, H, paint.u);
  poly([P(0, 0, H), P(fu, 0, H), P(fu, fv, H), P(0, fv, H)], paint.top);
  return own?.c;
}

function faceTex(ctx: CanvasRenderingContext2D, origin: readonly [number, number], dir: [number, number], tiles: number, H: number,
                 draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void) {
  const fw = Math.round(tiles * 70), flat = canvas(fw, H);
  draw(flat.ctx, fw, H);
  ctx.save();
  ctx.setTransform((dir[0] * tiles) / fw, (dir[1] * tiles) / fw, 0, 1, origin[0], origin[1]);
  ctx.drawImage(flat.c, 0, 0);
  ctx.restore();
}

export function makeProps(scene: Phaser.Scene) {
  // Glow-Cola vending machine: back to the left wall (front facing +u), and the same
  // machine for the right wall (front facing +v).
  makeGlowCola(scene, 'vending', 'u');
  makeGlowCola(scene, 'vendingNE', 'v');

  // Green CRT terminal on a little cream desk, back against the right wall, screen facing +v.
  const crtW = (1.1 + 0.8) * HW, crtH = (1.1 + 0.8) * HH + 112;
  const crt = canvas(crtW, crtH);
  isoBox(1.1, 0.8, 48, {
    top: '#d9cfb3', uCol: '#a89c80', vCol: '#c7bb9d',
    v: (ctx, w, h) => { ctx.fillStyle = '#c7bb9d'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = C.teal; ctx.fillRect(0, 8, w, 4);
      ctx.fillStyle = '#8a7e64'; ctx.fillRect(8, 18, w / 2 - 12, 24); ctx.fillRect(w / 2 + 4, 18, w / 2 - 12, 24);
      ctx.fillStyle = C.gold; ctx.fillRect(w / 4 - 4, 28, 8, 3); ctx.fillRect((3 * w) / 4 - 4, 28, 8, 3); grime(ctx, w, h, 30); },
  }, { ctx: crt.ctx, ox: 0.8 * HW, oy: 112 });
  // Monitor sits on the desk, pulled to the front edge.
  const mox = 0.8 * HW + (0.2 - 0.25) * HW, moy = 112 - 48 + (0.2 + 0.25) * HH - 0;
  isoBox(0.7, 0.5, 52, {
    top: '#d9cfb3', uCol: '#a89c80', vCol: '#e0d6ba',
    v: (ctx, w, h) => {
      ctx.fillStyle = '#e0d6ba'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#0d1f14'; ctx.fillRect(5, 5, w - 10, h - 16);
      ctx.fillStyle = C.glow;
      ctx.font = `400 7px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ['> SHIFT 0451', '> MORALE: OK', '> RADS: FINE', '> _'].forEach((l, i) => ctx.fillText(l, 8, 8 + i * 7));
      ctx.fillStyle = 'rgba(200,255,122,0.12)'; for (let y = 5; y < h - 11; y += 2) ctx.fillRect(5, y, w - 10, 1);
      ctx.fillStyle = C.orange; ctx.fillRect(w - 12, h - 8, 4, 3);
    },
  }, { ctx: crt.ctx, ox: mox, oy: moy });
  replaceTexture(scene, 'crt', crt.c);

  // Bottle-cap badge for the character's chest.
  const b = canvas(12, 12); cap(b.ctx, 6, 6, 5.5); replaceTexture(scene, 'capBadge', b.c);
}

/** The Glow-Cola machine (shared by every room): `front` is the face its window is on. */
export function makeGlowCola(scene: Phaser.Scene, key: string, front: 'u' | 'v', embossed = false) {
  // In the brand's colours (as on its posters): pale mint and cream, dark teal lettering,
  // a red tagline, a teal band, and the bottles glowing green behind the glass.
  type Face = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  const MINT = '#cfe4d1', INK = '#123a35', TEAL = '#1f6b60', CHROME = '#c9d3d0', RED = '#c23a2a';
  const body: Face = (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#d4e9d6'); g.addColorStop(1, '#afcab4');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  };
  const face: Face = (ctx, w, h) => {
    body(ctx, w, h);
    ctx.fillStyle = CHROME; ctx.fillRect(0, 0, 2, h); ctx.fillRect(w - 2, 0, 2, h);
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(0.5, 0, 0.8, h);
    // The header: cream, dark teal letters, the red tagline.
    ctx.fillStyle = INK; ctx.beginPath(); ctx.roundRect(3, 3, w - 6, 27, 4); ctx.fill();
    ctx.fillStyle = '#f2f4e6'; ctx.beginPath(); ctx.roundRect(4.5, 4.5, w - 9, 24, 3); ctx.fill();
    text(ctx, 'GLOW-COLA', w / 2, 13.5, 12.5, INK);
    ctx.fillStyle = RED; ctx.fillRect(9, 20, w - 18, 0.8);
    text(ctx, 'REFRESHINGLY RADIOACTIVE', w / 2, 24.5, 4.6, RED);
    // The window: a lit cabinet of bottles on chrome shelves.
    const wx = 5, wy = 33, ww = w * 0.64, wh = 76;
    ctx.fillStyle = CHROME; ctx.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);
    ctx.fillStyle = '#0e231f'; ctx.fillRect(wx, wy, ww, wh);
    const glow = ctx.createRadialGradient(wx + ww / 2, wy + wh / 2, 4, wx + ww / 2, wy + wh / 2, wh * 0.7);
    glow.addColorStop(0, 'rgba(170,255,120,0.35)'); glow.addColorStop(1, 'rgba(120,220,90,0.05)');
    ctx.fillStyle = glow; ctx.fillRect(wx, wy, ww, wh);
    for (let r = 0; r < 4; r++) {
      const sy = wy + 18 + r * 19;
      for (let b = 0; b < 5; b++) {
        if (r === 2 && b === 3) continue; // one gone
        const bx = wx + 4 + b * (ww - 8) / 5;
        ctx.fillStyle = '#4fa83a'; ctx.beginPath(); ctx.roundRect(bx, sy - 11, 5.5, 11, 1.5); ctx.fill();
        ctx.fillStyle = '#a8f466'; ctx.fillRect(bx + 1, sy - 10, 1.6, 8);       // the glow in the glass
        ctx.fillStyle = '#4fa83a'; ctx.fillRect(bx + 1.7, sy - 15, 2.2, 4);     // neck
        ctx.fillStyle = r % 2 ? RED : '#d9a42a'; ctx.fillRect(bx + 1.3, sy - 16.5, 3, 1.6); // cap
        ctx.fillStyle = '#f2f4e6'; ctx.fillRect(bx + 0.6, sy - 7, 4.3, 2.2);    // label
      }
      ctx.fillStyle = CHROME; ctx.fillRect(wx, sy, ww, 1.5);
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(wx, sy + 1.5, ww, 1);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.13)'; // a reflection across the glass
    ctx.beginPath(); ctx.moveTo(wx + 6, wy); ctx.lineTo(wx + 16, wy); ctx.lineTo(wx + 2, wy + wh); ctx.lineTo(wx, wy + wh); ctx.lineTo(wx, wy + 14); ctx.fill();
    // The panel: price, coin slot, buttons, coin return.
    const px = wx + ww + 4, pw = w - px - 4;
    ctx.fillStyle = '#b9c4c0'; ctx.fillRect(px, wy - 2, pw, wh + 4);
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(px, wy - 2, pw, 1);
    ctx.fillStyle = INK; ctx.fillRect(px + 2, wy + 1, pw - 4, 9);
    text(ctx, '1 CAP', px + pw / 2, wy + 5.8, 5, '#a8f466');
    ctx.fillStyle = '#6a7470'; ctx.fillRect(px + pw / 2 - 3, wy + 14, 6, 8);
    ctx.fillStyle = '#111'; ctx.fillRect(px + pw / 2 - 0.8, wy + 15, 1.6, 6);  // coin slot
    for (let i = 0; i < 4; i++) {
      const by = wy + 29 + i * 9;
      ctx.fillStyle = '#7a8480'; ctx.beginPath(); ctx.arc(px + pw / 2, by, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = i === 1 ? '#e8d84a' : RED; ctx.beginPath(); ctx.arc(px + pw / 2, by - 0.4, 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(px + pw / 2 - 1.2, by - 2, 1.2, 1);
    }
    ctx.fillStyle = '#5e6864'; ctx.fillRect(px + 3, wy + 66, pw - 6, 6);
    ctx.fillStyle = '#1a1a1a'; ctx.fillRect(px + 4, wy + 67.5, pw - 8, 3);       // coin return
    // The band.
    ctx.fillStyle = '#d9a42a'; ctx.fillRect(0, 113, w, 1.2); ctx.fillRect(0, 126, w, 1.2);
    ctx.fillStyle = TEAL; ctx.fillRect(0, 114.2, w, 11.8);
    text(ctx, 'DRINK THE GLOW', w / 2, 120.5, 7.5, '#f2f4e6');
    // The dispenser: a bottle waiting in it; the cap catcher beside it, full.
    ctx.fillStyle = CHROME; ctx.beginPath(); ctx.roundRect(8, 130, 42, 14, 3); ctx.fill();
    ctx.fillStyle = '#121816'; ctx.beginPath(); ctx.roundRect(10, 132, 38, 10, 2); ctx.fill();
    ctx.fillStyle = '#4fa83a'; ctx.beginPath(); ctx.roundRect(16, 136, 14, 5, 2); ctx.fill(); ctx.fillRect(30, 137.3, 5, 2.4);
    ctx.fillStyle = '#a8f466'; ctx.fillRect(18, 136.8, 9, 1.2);
    ctx.fillStyle = CHROME; ctx.fillRect(54, 131, 15, 12);
    ctx.fillStyle = '#2a2a26'; ctx.fillRect(55.5, 134, 12, 8);
    for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? '#d9a42a' : '#c9d3d0'; ctx.beginPath(); ctx.arc(57.5 + i * 2.1, 140 - (i % 2) * 1.5, 1.3, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#26302d'; ctx.fillRect(0, h - 5, w, 5);                    // kick plate
    if (embossed) {
      // The enamel curves down at the sides. The glass sits behind a chrome gasket.
      const sweep = (x: number, width: number, stops: string[]) => {
        const g = ctx.createLinearGradient(x,0,x+width,0);
        stops.forEach((c,i) => g.addColorStop(i/(stops.length-1),c)); return g;
      };
      ctx.fillStyle = sweep(0,6,['#46645b','#faffde','rgba(244,255,222,0)']);
      ctx.fillRect(0,0,6,h-5);
      ctx.fillStyle = sweep(w-7,7,['rgba(26,53,48,0)','rgba(28,64,57,.24)','#243c35']);
      ctx.fillRect(w-7,0,7,h-5);
      const chrome = sweep(wx-2,ww+4,['#455551','#fffde5','#859993','#f1fff5','#566e68']);
      const rim = (x: number,y: number,width: number,height: number,r: number) => {
        ctx.beginPath(); ctx.roundRect(x,y,width,height,r);
        ctx.lineWidth = 4; ctx.strokeStyle = '#30433e'; ctx.stroke();
        ctx.lineWidth = 2.3; ctx.strokeStyle = chrome; ctx.stroke();
      };
      ctx.save(); ctx.beginPath(); ctx.roundRect(wx,wy,ww,wh,5); ctx.clip();
      const recess = ctx.createLinearGradient(0,wy,0,wy+wh);
      recess.addColorStop(0,'#081e1b'); recess.addColorStop(.12,'rgba(7,33,28,0)');
      recess.addColorStop(.85,'rgba(7,33,28,0)'); recess.addColorStop(1,'rgba(8,29,27,.75)');
      ctx.fillStyle = recess; ctx.fillRect(wx,wy,ww,wh);
      ctx.fillStyle = sweep(wx,ww,['#09231e','rgba(13,43,31,0)','rgba(180,254,138,.08)','rgba(6,42,28,0)','#071c16']);
      ctx.fillRect(wx,wy,ww,wh);
      ctx.fillStyle = 'rgba(232,255,255,.2)'; ctx.beginPath();
      ctx.moveTo(36,33); ctx.lineTo(45,33); ctx.lineTo(5,98); ctx.lineTo(5,83); ctx.fill();
      ctx.restore();
      rim(wx,wy,ww,wh,5); rim(9,131,40,12,3);
      ctx.fillStyle = 'rgba(28,46,40,.54)'; ctx.fillRect(px,wy,pw,2); ctx.fillRect(px,wy,2,wh);
      ctx.fillStyle = '#f3ffe6'; ctx.fillRect(px+pw-1,wy,1,wh);
      for (let i=0; i<3; i++) {
        const x = px+pw/2, y = wy+29+i*9;
        ctx.fillStyle = '#223d36'; ctx.beginPath(); ctx.arc(x,y+1,4,0,Math.PI*2); ctx.fill();
        const button = ctx.createRadialGradient(x-1,y-2,.4,x,y,3.5);
        button.addColorStop(0,'#fff9ca'); button.addColorStop(.45,i===1 ? '#ffcf3d' : '#ff6346');
        button.addColorStop(1,i===1 ? '#966417' : '#892111');
        ctx.fillStyle = button; ctx.beginPath(); ctx.arc(x,y-.5,3.4,0,Math.PI*2); ctx.fill();
      }
      ctx.fillStyle = 'rgba(18,46,37,.5)'; ctx.fillRect(3,29,w-6,2.4);
      ctx.fillStyle = '#fffce5'; ctx.fillRect(7,4,w-14,1.5);
      ctx.fillStyle = '#46675e'; ctx.fillRect(8,144,43,1.5);
    }
    // Wear: a dent, a scuffed corner, rust where the mop goes, a hand-written note.
    ctx.fillStyle = 'rgba(60,80,70,0.25)'; ctx.beginPath(); ctx.ellipse(w - 9, 100, 3, 4.5, 0.4, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 26; i++) { ctx.fillStyle = `rgba(140,66,24,${0.3 + (i % 3) * 0.2})`; ctx.fillRect((i * 37) % w, h - 6 - ((i * 13) % 7), 1.5, 1.2); }
    ctx.save(); ctx.translate(w - 13, 84); ctx.rotate(0.12);
    ctx.fillStyle = '#f4e9b8'; ctx.fillRect(-8, -5, 13, 10);
    ctx.fillStyle = '#2a3a8a'; ctx.fillRect(-6, -2.5, 8, 0.7); ctx.fillRect(-6, 0, 6, 0.7); ctx.fillRect(-6, 2.5, 7, 0.7);
    ctx.restore();
    grime(ctx, w, h, 45);
  };
  const side: Face = (ctx, w, h) => {
    body(ctx, w, h);
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(0, 0, w, h);                   // in shade
    ctx.fillStyle = RED; ctx.fillRect(w - 6, 0, 2.5, 110);
    ctx.save(); ctx.translate(w / 2 - 3, 58); ctx.rotate(-Math.PI / 2); text(ctx, 'GLOW-COLA', 0, 0, 17, INK); ctx.restore();
    ctx.fillStyle = '#d9a42a'; ctx.fillRect(0, 113, w, 1.2); ctx.fillRect(0, 126, w, 1.2);
    ctx.fillStyle = TEAL; ctx.fillRect(0, 114.2, w, 11.8);
    for (let i = 0; i < 6; i++) { ctx.fillStyle = '#3a4a44'; ctx.fillRect(8 + i * 6.5, 132, 3, 10); }  // vents
    ctx.fillStyle = '#26302d'; ctx.fillRect(0, h - 5, w, 5);
    grime(ctx, w, h, 40);
  };
  replaceTexture(scene, key, front === 'u'
    ? isoBox(0.75, 1.05, 150, { top: '#c2d8c4', uCol: MINT, vCol: '#adc6b0', u: face, v: side })!
    : isoBox(1.05, 0.75, 150, { top: '#c2d8c4', vCol: MINT, uCol: '#adc6b0', v: face, u: side })!);
}

/**
 * A copy of a pack sprite under a new key, repainted along a colour ramp by its
 * brightness (dark to light), keeping its shading, dents and grime. Soft shadow pixels
 * (faint and grey) are left as they are.
 */
export function recolourCopy(scene: Phaser.Scene, src: string, dst: string, ramp: string[]) {
  if (!scene.textures.exists(src)) return;
  const img = source(scene, src), { c, ctx } = canvas(img.width, img.height, true);
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, c.width, c.height), d = data.data, cols = ramp.map(hex);
  let lo = 255, hi = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { const l = lum(d, i); lo = Math.min(lo, l); hi = Math.max(hi, l); }
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] <= 200) continue;
    const t = Phaser.Math.Clamp((lum(d, i) - lo) / Math.max(1, hi - lo), 0, 1) * (cols.length - 1.001);
    const a = cols[Math.floor(t)], b = cols[Math.floor(t) + 1], f = t - Math.floor(t);
    for (let k = 0; k < 3; k++) d[i + k] = a[k] + (b[k] - a[k]) * f;
  }
  ctx.putImageData(data, 0, 0);
  replaceTexture(scene, dst, c);
}

/** Placeholder character: teal jumpsuit, gold trim, bottle-cap badge. */
export function makePlayer(scene: Phaser.Scene) {
  const { c, ctx } = canvas(40, 96);
  const r = (x: number, y: number, w: number, h: number, col: string, rad = 2) => {
    ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x, y, w, h, rad); ctx.fill();
  };
  r(12, 58, 7, 32, '#1d4f47', 3); r(21, 58, 7, 32, '#1d4f47', 3);      // legs
  r(12, 74, 7, 2, C.gold, 0); r(21, 74, 7, 2, C.gold, 0);              // knee piping
  r(11, 87, 9, 7, '#4a3020'); r(20, 87, 9, 7, '#4a3020');              // boots
  r(9, 24, 22, 38, '#1f5a50', 6);                                       // torso
  r(9, 24, 22, 5, C.gold, 3);                                           // collar
  r(19, 29, 2, 21, C.gold, 0);                                          // zip
  r(9, 50, 22, 4, C.gold, 0);                                           // belt
  r(18, 50, 4, 4, C.orange, 0);                                         // buckle
  r(4, 27, 6, 26, '#1f5a50', 3); r(30, 27, 6, 26, '#1f5a50', 3);       // arms
  r(4, 49, 6, 3, C.gold, 0); r(30, 49, 6, 3, C.gold, 0);               // cuffs
  r(4, 52, 6, 4, '#e8c9a0', 2); r(30, 52, 6, 4, '#e8c9a0', 2);         // hands
  cap(ctx, 13.5, 35, 3.6);                                              // badge
  ctx.fillStyle = '#e8c9a0'; ctx.beginPath(); ctx.arc(20, 14, 10, 0, Math.PI * 2); ctx.fill(); // head
  r(10, 3, 20, 8, '#6a3a1c', 4);                                        // hair
  ctx.fillStyle = '#2a1a10'; ctx.fillRect(16, 14, 2, 2); ctx.fillRect(23, 14, 2, 2);          // eyes
  ctx.fillStyle = '#a0502a'; ctx.fillRect(17, 19, 7, 1.5);              // a company smile
  replaceTexture(scene, 'player', c);
}

type Img = CanvasImageSource & { width: number; height: number };
const source = (scene: Phaser.Scene, key: string) => scene.textures.get(key).getSourceImage() as Img;

/** One of our real posters in a gold frame, sheared onto the wall. */
export function makePosterDecal(scene: Phaser.Scene, key: string, srcKey: string, wall: Wall, tiles: number) {
  const fw = Math.round(tiles * 70);
  decal(scene, key, wall, tiles, fw + 6, (ctx, w, h) => {
    frame(ctx, w, h, '#1b1410');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source(scene, srcKey), 5, 5, w - 10, h - 10);
    grime(ctx, w, h, 25);
  });
}

/** Company Notice Board: cork board with the newest poster pinned to it. */
export function makeNoticeBoard(scene: Phaser.Scene, srcKey: string | null, wall: Wall = 'ne', key = 'noticeBoard', tiles = 1.2) {
  const k = tiles / 1.2;
  decal(scene, key, wall, tiles, 92 * k, (ctx) => {
    ctx.scale(k, k); const w = 84, h = 92;
    ctx.fillStyle = '#3a2a1a'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#b48a58'; ctx.fillRect(3, 3, w - 6, h - 6);
    for (let n = 0; n < 160; n++) { ctx.fillStyle = `rgba(80,50,20,${Math.random() * 0.35})`; ctx.fillRect(3 + Math.random() * (w - 8), 3 + Math.random() * (h - 8), 1.5, 1.5); }
    ctx.fillStyle = C.teal; ctx.fillRect(3, 3, w - 6, 15);
    text(ctx, 'COMPANY NOTICES', w / 2, 11, 7.5, C.gold);
    const s = h - 30, x = (w - s) / 2, y = 22;
    if (srcKey) {
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x + 2, y + 2, s, s);
      ctx.drawImage(source(scene, srcKey), x, y, s, s);
      ctx.fillStyle = C.orange; ctx.fillRect(w - 24, y - 3, 20, 9);
      text(ctx, 'NEW', w - 14, y + 1.5, 6.5, C.cream);
    } else {
      ctx.fillStyle = C.cream; ctx.fillRect(x, y, s, s);
      text(ctx, 'NO NOTICES', w / 2, y + s / 2 - 5, 7, C.teal);
      text(ctx, 'TODAY', w / 2, y + s / 2 + 5, 7, C.teal);
    }
    ctx.fillStyle = C.red; for (const [px, py] of [[x + 3, y + 2], [x + s - 3, y + 2]]) { ctx.beginPath(); ctx.arc(px, py, 2, 0, Math.PI * 2); ctx.fill(); }
  });
}
