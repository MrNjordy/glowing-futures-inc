import { C, text } from '../decor';
import { canvas } from '../draw';
import { type Ctx, sidePipe } from '../works';

// What the Residential Wing and everybody's room are painted with: panelled walls, the round-cornered steel doors with their plates and
// wheels, the AT HOME lamps, caged lamps, copper pipe. All of it flat, 70 px to a tile; the walls it hangs on are sheared into place by
// `decal` (src/decor.ts). Only pictures in here: where things are is in wing.ts and room.ts.

export type Copper = [string, string, string];
export const COPPER: Copper = ['#5f2814', '#b05a33', '#f0a678'];
const BRASS = '#b08a4a', GREEN = { hi: '#4f8d72', mid: '#3a7059', lo: '#255042', ink: '#12291f' };

export function rounded(ctx: Ctx, x: number, y: number, w: number, h: number, r: number | number[]) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
export const down = (ctx: Ctx, y0: number, y1: number, ...tones: string[]) => { const g = ctx.createLinearGradient(0, y0, 0, y1); tones.forEach((t, i) => g.addColorStop(i / (tones.length - 1), t)); return g; };
export function rivet(ctx: Ctx, x: number, y: number, r = 1.7, col = '#c4a86a') {
  ctx.fillStyle = 'rgba(10,24,18,.6)'; ctx.beginPath(); ctx.arc(x + 0.5, y + 0.8, r + 0.5, 0, 7); ctx.fill();
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,246,214,.75)'; ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.35, r * 0.4, 0, 7); ctx.fill();
}
const screws = (ctx: Ctx, x: number, y: number, w: number, h: number, d: number, r: number) => { for (const [a, b] of [[x + d, y + d], [x + w - d, y + d], [x + d, y + h - d], [x + w - d, y + h - d]]) rivet(ctx, a, b, r, '#9a8252'); };

/** How high the green goes. */
export const GREEN_H = 78;
/** Cream panels over green steel, a post at each of `posts` (px), a rail along the top. */
export function panels(ctx: Ctx, w: number, h: number, posts: number[], rand: () => number) {
  ctx.fillStyle = down(ctx, 0, h - GREEN_H, '#b69a71', '#edd8ae', '#f2dfb7', '#dfc496', '#bd9c6a'); ctx.fillRect(0, 0, w, h - GREEN_H);
  for (let n = 0; n < w / 5; n++) { ctx.fillStyle = `rgba(110,70,30,${rand() * 0.05})`; ctx.fillRect(rand() * w, rand() * (h - GREEN_H), 2 + rand() * 24, 1 + rand() * 9); }
  const y = h - GREEN_H;
  ctx.fillStyle = down(ctx, y, h, GREEN.hi, '#275c4b', '#356550', '#163a31'); ctx.fillRect(0, y, w, GREEN_H);
  for (let n = 0; n < w / 9; n++) { ctx.fillStyle = `rgba(8,32,24,${rand() * 0.09})`; ctx.fillRect(rand() * w, y + rand() * GREEN_H, 2 + rand() * 20, 1 + rand() * 6); }
  // Recessed steel sheets between the ribs. Keep the broad faces free for posters.
  const edges = [0, ...posts.filter(x => x > 0 && x < w).sort((a, b) => a - b), w];
  for (let i = 1; i < edges.length; i++) {
    const left = edges[i - 1], width = edges[i] - left;
    if (width < 28) continue;
    const shade = ctx.createLinearGradient(left, 0, left + width, 0);
    shade.addColorStop(0, '#291b0f80'); shade.addColorStop(0.15, '#291b0f00');
    shade.addColorStop(0.85, '#ffeac900'); shade.addColorStop(1, '#fff0ce50');
    ctx.fillStyle = shade; ctx.fillRect(left, 0, width, h);
    // A folded seam on the longer sheets and a shadow below the retaining rail.
    for (let x = left + 87; x < left + width - 32; x += 87) {
      ctx.fillStyle = '#49371966'; ctx.fillRect(x, 10, 1.5, h - 23);
      ctx.fillStyle = '#fff5ca7a'; ctx.fillRect(x + 1.5, 10, 1.5, h - 23);
      for (const at of [18, y - 8, y + 19, h - 22]) rivet(ctx, x - 5, at, 1.5);
    }
    ctx.fillStyle = down(ctx, y + 8, y + 23, '#061c1899', '#061c1800');
    ctx.fillRect(left, y + 8, width, 15);
    rounded(ctx, left + 10, y + 12, width - 20, GREEN_H - 29, 3);
    ctx.strokeStyle = '#13372999'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#b4dbad66'; ctx.fillRect(left + 13, h - 16, width - 26, 1.5);
  }
  // The rails: along the top of the green, and at its foot.
  for (const [at, tall] of [[y, 9], [h - 13, 13]]) {
    ctx.fillStyle = 'rgba(6,28,20,.4)'; ctx.fillRect(0, at + tall, w, 2);
    ctx.fillStyle = down(ctx, at, at + tall, '#94be94', GREEN.mid, GREEN.lo); ctx.fillRect(0, at, w, tall);
    for (let x = 11; x < w; x += 23.4) rivet(ctx, x, at + tall / 2, 1.3, '#93b58f');
  }
  for (const x of posts) {
    ctx.fillStyle = 'rgba(70,40,14,.28)'; ctx.fillRect(x + 7, 0, 3, y);
    const g = ctx.createLinearGradient(x - 7, 0, x + 7, 0); g.addColorStop(0, '#f4e2bd'); g.addColorStop(0.5, '#e6cd9f'); g.addColorStop(1, '#c4a578'); ctx.fillStyle = g; ctx.fillRect(x - 7, 0, 14, y);
    const k = ctx.createLinearGradient(x - 8, 0, x + 8, 0); k.addColorStop(0, '#6cab8d'); k.addColorStop(0.5, GREEN.mid); k.addColorStop(1, GREEN.lo); ctx.fillStyle = k; ctx.fillRect(x - 8, y - 3, 16, GREEN_H + 3);
    for (const at of [26, y - 14]) rivet(ctx, x, at, 1.6, '#b89a62');
    for (const at of [y + 12, h - 24]) rivet(ctx, x, at, 1.6, '#93b58f');
  }
  // Capped, where the wall is cut away.
  ctx.fillStyle = down(ctx, 0, 10, '#d9c4a0', '#a98f69'); ctx.fillRect(0, 0, w, 9);
  ctx.fillStyle = 'rgba(60,32,10,.35)'; ctx.fillRect(0, 9, w, 2.5);
}

/** Copper pipe along a wall, held by a bracket at each of `posts`. */
export function pipe(ctx: Ctx, x0: number, x1: number, y: number, posts: number[] = [], d = 7) {
  sidePipe(ctx, x0, x1, y, d, COPPER, 1e6);
  for (const x of posts) if (x > x0 && x < x1) bracket(ctx, x, y, d);
}
export function bracket(ctx: Ctx, x: number, y: number, d = 7) {
  ctx.fillStyle = '#321b0ca8'; rounded(ctx, x - 5, y - d / 2 - 4, 13, d + 12, 3); ctx.fill();
  ctx.fillStyle = '#4a2a18'; rounded(ctx, x - 4.5, y - d / 2 - 3, 9, d + 6, 2); ctx.fill();
  ctx.fillStyle = down(ctx, y - d, y + d, '#6b361c', '#ffce88', '#ad592c', '#522513'); rounded(ctx, x - 3.5, y - d / 2 - 2.4, 5.4, d + 4.2, 1.6); ctx.fill();
}
/** The same pipe round corners: from point to point. */
export function pipeRun(ctx: Ctx, pts: readonly (readonly [number, number])[], d = 7) {
  const run = (col: string, w: number, dx = 0, dy = 0) => {
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'butt'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(pts[0][0] + dx, pts[0][1] + dy);
    for (let i = 1; i < pts.length - 1; i++) ctx.arcTo(pts[i][0] + dx, pts[i][1] + dy, pts[i + 1][0] + dx, pts[i + 1][1] + dy, 9);
    const z = pts[pts.length - 1]; ctx.lineTo(z[0] + dx, z[1] + dy); ctx.stroke();
  };
  run('rgba(40,18,4,.42)', d + 2, 2, 4.5); run(COPPER[0], d + 1.4); run(COPPER[1], d - 1); run(COPPER[2], 1.7, -1.1, -1.3);
}

/** A steel door with round corners: its size with the frame, its hinges on the right. */
export const HATCH = { w: 100, h: 140 } as const;
export function hatch(ctx: Ctx, cx: number, floor: number) {
  const { w, h } = HATCH, x = cx - w / 2, y = floor - h;
  ctx.fillStyle = 'rgba(40,20,4,.3)'; rounded(ctx, x + 3, y + 3, w, h - 3, [26, 26, 0, 0]); ctx.fill();
  const g = ctx.createLinearGradient(x, y, x + w, floor);
  g.addColorStop(0, '#98ac7c'); g.addColorStop(0.24, '#547d57');
  g.addColorStop(0.78, '#274f3d'); g.addColorStop(1, '#0f3028');
  ctx.fillStyle = g; rounded(ctx, x, y, w, h, [25, 25, 4, 4]); ctx.fill(); ctx.strokeStyle = GREEN.ink; ctx.lineWidth = 1.6; ctx.stroke();
  // The casting rolls back into the rubber seal.
  rounded(ctx, x + 2, y + 2, w - 4, h - 5, [23, 23, 3, 3]);
  ctx.strokeStyle = down(ctx, y, floor, '#fff1b591', '#e5f8cc26', '#0b1d18bd'); ctx.lineWidth = 2.5; ctx.stroke();
  rounded(ctx, x + 9, y + 9, w - 18, h - 13, [19, 19, 3, 3]);
  ctx.strokeStyle = down(ctx, y, floor, '#152718', '#10261db3', '#9dba87'); ctx.lineWidth = 4; ctx.stroke();
  // Studs, going round the frame.
  const a = 5.2, r = 20; for (let n = 0; n < 6; n++) for (const s of [x + a, x + w - a]) rivet(ctx, s, floor - 9 - n * 19, 1.35, '#a9a06c');
  for (const t of [0.22, 0.62]) for (const s of [-1, 1]) rivet(ctx, cx + s * (w / 2 - a - r + Math.cos(t * 1.57) * r), y + a + r - Math.sin(t * 1.57) * r, 1.35, '#a9a06c');
  for (const s of [-19, 0, 19]) rivet(ctx, cx + s, y + a, 1.35, '#a9a06c');
  // The leaf, in its rubber.
  ctx.fillStyle = '#0f241c'; rounded(ctx, x + 9.5, y + 9.5, w - 19, h - 13, [18, 18, 3, 3]); ctx.fill();
  const f = ctx.createLinearGradient(x, y, x + w * 0.7, floor);
  f.addColorStop(0, '#152f29'); f.addColorStop(0.28, '#426d55'); f.addColorStop(0.8, '#204636'); f.addColorStop(1, '#102f27');
  ctx.fillStyle = f; rounded(ctx, x + 11.5, y + 11.5, w - 23, h - 16, [16, 16, 2, 2]); ctx.fill();
  ctx.strokeStyle = 'rgba(166,196,146,.42)'; ctx.lineWidth = 1.1; rounded(ctx, x + 14, y + 14, w - 28, h - 21, [14, 14, 2, 2]); ctx.stroke();
  // Raised kick plate and a few scuffs at boot height.
  ctx.fillStyle = down(ctx, floor - 20, floor - 7, '#698064', '#364e3d', '#182e25');
  rounded(ctx, x + 16, floor - 20, w - 32, 13, 2); ctx.fill();
  for (const side of [-1, 1]) rivet(ctx, cx + side * 29, floor - 14, 1.5);
  ctx.fillStyle = '#e7ddb75e';
  for (const [a, b, len] of [[-21, 13, 9], [-6, 16, 15], [-5, 12, 6], [11, 14, 8]]) ctx.fillRect(cx + a, floor - b, len, 1.4);
  for (const at of [y + 32, floor - 40]) {
    const X = x + w - 17, k = ctx.createLinearGradient(X, 0, X + 15, 0); k.addColorStop(0, '#5f9a7d'); k.addColorStop(0.45, '#7db595'); k.addColorStop(1, '#22483a');
    ctx.fillStyle = 'rgba(4,18,12,.5)'; ctx.fillRect(X + 1, at + 2, 16, 22); ctx.fillStyle = k; rounded(ctx, X, at, 15, 22, 2); ctx.fill(); ctx.strokeStyle = GREEN.ink; ctx.lineWidth = 1; ctx.stroke();
    const pin = ctx.createLinearGradient(X + 8, 0, X + 16, 0);
    pin.addColorStop(0, '#1b3128'); pin.addColorStop(0.38, '#b3bc90'); pin.addColorStop(1, '#1a352d');
    ctx.fillStyle = pin; rounded(ctx, X + 8, at - 2, 8, 26, 2); ctx.fill();
    ctx.fillStyle = '#142e26'; for (const dy of [4, 16]) ctx.fillRect(X + 8, at + dy, 8, 2);
    for (const s of [5, 17]) rivet(ctx, X + 4.6, at + s, 1.2, '#a9a06c');
  }
}
/** Its wheel, bronze, five spokes. */
export function wheel(ctx: Ctx, x: number, y: number, r = 15) {
  const ring = (dx: number, dy: number, col: string | CanvasGradient, w: number) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, 7); ctx.stroke(); };
  ctx.save(); ctx.shadowColor = '#030c08a8'; ctx.shadowBlur = 6;
  ring(3, 5, '#07180fb8', 6.5); ctx.restore();
  ctx.fillStyle = down(ctx, y - 10, y + 10, '#828671', '#293c32', '#131e18');
  ctx.beginPath(); ctx.arc(x, y, 10, 0, 7); ctx.fill();
  ring(0, 1.6, '#4b2f15', 6.8); ring(0, 0, '#33281a', 5.6);
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * Math.PI * 2) / 5, q = [x + Math.cos(a) * r, y + Math.sin(a) * r] as const; for (const [c, w] of [['#33281a', 5], ['#9c8158', 3], ['#d8bd8a', 0.9]] as const) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(...q); ctx.stroke(); } }
  ring(0, 0, down(ctx, y - r, y + r, '#ffe2a2', '#99642c', '#563318', '#d3a762'), 4);
  ring(-0.6, -0.8, '#ffe2a3ab', 1.1);
  ctx.fillStyle = '#33281a'; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); rivet(ctx, x, y, 3.2, '#c2a26a');
}
/** A cream plate with a screw in each corner. */
export function plate(ctx: Ctx, cx: number, cy: number, w: number, h: number) {
  const x = cx - w / 2, y = cy - h / 2;
  ctx.fillStyle = 'rgba(6,20,14,.45)'; rounded(ctx, x + 1.6, y + 2.2, w, h, 3); ctx.fill();
  ctx.fillStyle = down(ctx, y, y + h, '#ffda85', '#765023', '#392a17'); rounded(ctx, x - 1, y - 1, w + 2, h + 2, 3.6); ctx.fill();
  ctx.fillStyle = down(ctx, y, y + h, '#fbeccb', '#efdcb2', '#dcc391'); rounded(ctx, x, y, w, h, 3); ctx.fill();
  screws(ctx, x, y, w, h, 4, 1.2);
}
export const INK = '#1b2320';
export const two = (n: number) => String(n).padStart(2, '0');
/** The number on a door. */
export function numberPlate(ctx: Ctx, cx: number, cy: number, n: number) { plate(ctx, cx, cy, 51, 33); const s = two(n); text(ctx, s, cx, cy + 1.6, s.length > 3 ? 15 : s.length > 2 ? 19 : 25, INK); }

/** The brass frame for a name. Empty: they'd rather not say. `none`: nobody lives there. */
export const NAME = { w: 62, h: 18 } as const;
export function namePlate(ctx: Ctx, name: string | undefined, none = false) {
  const { w, h } = NAME;
  ctx.fillStyle = '#3c2c14'; rounded(ctx, 1, 1, w - 2, h - 2, 4); ctx.fill();
  ctx.fillStyle = down(ctx, 0, h, '#e4c07a', BRASS, '#6f5226'); rounded(ctx, 2, 2, w - 4, h - 4, 3.4); ctx.fill();
  ctx.fillStyle = none ? '#8d9c86' : down(ctx, 3, h - 3, '#c19558', '#fff2cd', '#f1d49b'); ctx.fillRect(6.5, 3.2, w - 13, h - 6.4);
  for (const x of [4, w - 4]) rivet(ctx, x, h / 2, 1.2, '#f0d08c');
  const s = none ? 'VACANT' : (name ?? '').toUpperCase(); if (!s) return;
  let size = 9; do { text(ctx, '', 0, 0, size, INK); size -= 0.4; } while (ctx.measureText(s).width > w - 16 && size > 3.6);
  ctx.save(); ctx.beginPath(); ctx.rect(6.5, 3, w - 13, h - 6); ctx.clip(); ctx.fillStyle = none ? '#3e5146' : INK; ctx.fillText(s, w / 2, h / 2 + 0.7); ctx.restore();
}

/** AT HOME, over a door: lit while they are in. */
export const HOME_LAMP = { w: 86, h: 26 } as const;
export function homeLamp(ctx: Ctx, lit: boolean) {
  const { w, h } = HOME_LAMP;
  ctx.fillStyle = '#2b2114'; rounded(ctx, 1, 1, w - 2, h - 2, 12); ctx.fill();
  ctx.fillStyle = down(ctx, 0, h, lit ? '#f7d58a' : '#8a744c', lit ? '#b57a24' : '#4d3d24'); rounded(ctx, 2, 2, w - 4, h - 4, 11); ctx.fill();
  if (!lit) {
    ctx.fillStyle = '#17191a'; rounded(ctx, 5, 5, w - 10, h - 10, 8); ctx.fill();
    ctx.save(); rounded(ctx, 5, 5, w - 10, h - 10, 8); ctx.clip();
    for (let y = 6; y < h - 5; y += 3.4) { ctx.fillStyle = '#3a3d3c'; ctx.fillRect(5, y, w - 10, 1.5); }
    ctx.restore(); for (const x of [8, w - 8]) rivet(ctx, x, h / 2, 1.3, '#8d9088'); return;
  }
  const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); g.addColorStop(0, '#fff0a8'); g.addColorStop(0.55, '#ffc93f'); g.addColorStop(1, '#f39a16');
  ctx.fillStyle = g; rounded(ctx, 5, 5, w - 10, h - 10, 8); ctx.fill();
  ctx.fillStyle = '#3a2408'; const x = 19, y = h / 2; ctx.beginPath(); ctx.moveTo(x - 7, y + 0.6); ctx.lineTo(x, y - 6); ctx.lineTo(x + 7, y + 0.6); ctx.lineTo(x + 4.8, y + 0.6); ctx.lineTo(x + 4.8, y + 5.6); ctx.lineTo(x + 1.5, y + 5.6); ctx.lineTo(x + 1.5, y + 2); ctx.lineTo(x - 1.5, y + 2); ctx.lineTo(x - 1.5, y + 5.6); ctx.lineTo(x - 4.8, y + 5.6); ctx.lineTo(x - 4.8, y + 0.6); ctx.fill();
  text(ctx, 'AT HOME', 52, h / 2 + 1, 11.8, '#241706');
}

/** A lamp in a cage, upright (or lying), its middle at (x, y). */
export function cageLamp(ctx: Ctx, x: number, y: number, lying = false, k = 1) {
  ctx.save(); ctx.translate(x, y); if (lying) ctx.rotate(Math.PI / 2); ctx.scale(k, k);
  ctx.fillStyle = 'rgba(60,24,0,.35)'; rounded(ctx, -7, -15, 18, 34, 8); ctx.fill();
  ctx.fillStyle = '#4c3920'; rounded(ctx, -8.5, -17, 17, 34, 8); ctx.fill(); ctx.strokeStyle = '#b8935a'; ctx.lineWidth = 1.5; ctx.stroke();
  const g = ctx.createRadialGradient(0, 0, 1, 0, 0, 15); g.addColorStop(0, '#fffbe0'); g.addColorStop(0.45, '#ffdc74'); g.addColorStop(1, '#f59a1e');
  ctx.fillStyle = g; rounded(ctx, -5.6, -12.5, 11.2, 25, 5.4); ctx.fill();
  ctx.strokeStyle = '#7c5a2c'; ctx.lineWidth = 1.2; for (const a of [-6, 0, 6]) { ctx.beginPath(); ctx.moveTo(-7, a); ctx.lineTo(7, a); ctx.stroke(); }
  for (const a of [-2.6, 2.6]) { ctx.beginPath(); ctx.moveTo(a, -13); ctx.lineTo(a, 13); ctx.stroke(); }
  rivet(ctx, 0, -14.6, 1.1); rivet(ctx, 0, 14.6, 1.1);
  ctx.restore();
}

/** Our three blades. */
export function trefoil(ctx: Ctx, x: number, y: number, r: number, ink: string, ground?: string) {
  if (ground) { ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(x, y, r * 1.18, 0, 7); ctx.fill(); ctx.fillStyle = ground; ctx.beginPath(); ctx.arc(x, y, r * 1.08, 0, 7); ctx.fill(); }
  ctx.fillStyle = ink; for (let i = 0; i < 3; i++) { const a = Math.PI / 6 + (i * Math.PI * 2) / 3 + Math.PI / 3; ctx.beginPath(); ctx.arc(x, y, r, a - Math.PI / 6, a + Math.PI / 6); ctx.arc(x, y, r * 0.3, a + Math.PI / 6, a - Math.PI / 6, true); ctx.fill(); }
  ctx.beginPath(); ctx.arc(x, y, r * 0.19, 0, 7); ctx.fill();
}

/** Green and cream lino, half a tile each, `w` by `h` tiles (100 units a tile, as `layFloor` has it). */
export function lino(ctx: Ctx, w: number, h: number, rand: () => number) {
  const D = 50;
  for (let i = 0; i < w * 2; i++) for (let j = 0; j < h * 2; j++) {
    const x = i * D, y = j * D, v = rand() * 22 - 11, dark = (i + j) % 2 === 0;
    ctx.fillStyle = dark ? `rgb(${117 + v},${122 + v},${85 + v})` : `rgb(${139 + v},${139 + v},${97 + v})`;
    ctx.fillRect(x, y, D, D);
    const buff = ctx.createRadialGradient(x + 18, y + 19, 1, x + 22, y + 22, 35);
    buff.addColorStop(0, '#ffebb22b'); buff.addColorStop(0.62, '#ffe29f0c'); buff.addColorStop(1, '#32200247');
    ctx.fillStyle = buff; ctx.fillRect(x, y, D, D);
    for (let n = 0; n < 5; n++) {
      ctx.fillStyle = rand() < 0.5 ? '#f8e9bc5c' : '#2b261d49';
      ctx.fillRect(x + 2 + rand() * 40, y + 2 + rand() * 4, 1 + rand() * 6, 1.3);
    }
    ctx.fillStyle = 'rgba(255,248,210,.24)'; ctx.fillRect(i * D + 1, j * D + 1, D - 2, 1.4); ctx.fillRect(i * D + 1, j * D + 1, 1.4, D - 2);
    ctx.strokeStyle = 'rgba(46,50,30,.34)'; ctx.lineWidth = 1.1; ctx.strokeRect(i * D, j * D, D, D);
  }
  for (let n = 0; n < w * h * 36; n++) { ctx.fillStyle = rand() < 0.5 ? `rgba(30,34,18,${rand() * 0.12})` : `rgba(255,250,214,${rand() * 0.1})`; ctx.fillRect(rand() * w * 100, rand() * h * 100, 1 + rand() * 5, 1 + rand() * 2); }
}
/** Darker where the walls stand on it. */
export function footOfWalls(ctx: Ctx, w: number, h: number) {
  for (const [x1, y1, W, H] of [[0, 82, w * 100, 82], [82, 0, 82, h * 100]] as const) { const g = ctx.createLinearGradient(0, 0, x1, y1); g.addColorStop(0, 'rgba(14,20,8,.68)'); g.addColorStop(1, 'rgba(14,20,8,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
}
/** The rubber mat in front of a door, its middle at (x, y). */
export function mat(ctx: Ctx, x: number, y: number, w = 96, h = 40) {
  ctx.fillStyle = 'rgba(8,10,4,.4)'; rounded(ctx, x - w / 2 + 2, y - h / 2 + 3, w, h, 7); ctx.fill();
  ctx.fillStyle = '#6a5a44'; rounded(ctx, x - w / 2, y - h / 2, w, h, 7); ctx.fill(); ctx.fillStyle = '#332b22'; rounded(ctx, x - w / 2 + 3, y - h / 2 + 3, w - 6, h - 6, 5); ctx.fill();
  ctx.fillStyle = '#66523c'; ctx.save(); ctx.shadowColor = '#120f09'; ctx.shadowOffsetY = 2;
  for (let i = 0; i < 11; i++) for (let j = 0; j < 4; j++) { ctx.beginPath(); ctx.arc(x - w / 2 + 9 + i * ((w - 18) / 10), y - h / 2 + 8.5 + j * ((h - 17) / 3), 2.6, 0, 7); ctx.fill(); }
  ctx.restore();
}

/** A soft pool of colour, for light on the floor or the wall. (Made once: `glow` is the scene's own round one.) */
export function strip(w: number, h: number) {
  const { c, ctx } = canvas(w, h), g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#fff4b8'); g.addColorStop(0.08, '#ffc448f0'); g.addColorStop(0.3, 'rgba(255,170,40,.5)'); g.addColorStop(1, 'rgba(255,150,20,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); return c;
}
export const RED = C.red;

/** A valve's red wheel, on its pipe, `turn`ed so far. */
export function wheelOf(ctx: Ctx, x: number, y: number, turn = 0) {
  // Socket and packing nut behind the shutoff wheel.
  ctx.fillStyle = '#50291b'; ctx.fillRect(x - 10, y - 7, 20, 14);
  ctx.fillStyle = '#d59856'; ctx.fillRect(x - 9, y - 5, 18, 3);
  for (const a of [-14, 14]) bracket(ctx, x + a, y, 8);
  ctx.fillStyle = 'rgba(40,10,4,.35)'; ctx.beginPath(); ctx.arc(x + 2, y + 3.4, 13, 0, 7); ctx.fill();
  for (const [col, w] of [['#4c100c', 5.4], ['#b8332a', 3.4], ['#f08a78', 0.9]] as const) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.stroke(); if (w > 1) { ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = turn + (i * Math.PI) / 3; ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 10, y + Math.sin(a) * 10); } ctx.lineWidth = w * 0.62; ctx.stroke(); } }
  ctx.fillStyle = '#5a1712'; ctx.beginPath(); ctx.arc(x, y, 3.4, 0, 7); ctx.fill(); ctx.fillStyle = '#e0b46a'; ctx.beginPath(); ctx.arc(x, y, 1.7, 0, 7); ctx.fill();
}
/** The round vent, its slats in front of the dark. */
export function vent(ctx: Ctx, x: number, y: number) {
  const dot = (r: number, col: string) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };
  ctx.save(); ctx.shadowColor = '#331d0f99'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 3;
  dot(22, '#453924'); ctx.restore();
  dot(20.5, '#d1ba87'); dot(18.8, '#8e7853'); dot(16.4, '#463a26'); dot(15, '#14170f');
  ctx.beginPath(); ctx.arc(x, y, 20, Math.PI, Math.PI * 1.82);
  ctx.strokeStyle = '#fff0c2'; ctx.lineWidth = 2; ctx.stroke();
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, 15, 0, 7); ctx.clip(); for (let i = -13; i < 15; i += 5) { ctx.fillStyle = '#8f8365'; ctx.fillRect(x - 16, y + i, 32, 2.6); ctx.fillStyle = '#c8bb95'; ctx.fillRect(x - 16, y + i, 32, 0.8); } ctx.restore();
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2; rivet(ctx, x + Math.cos(a) * 18, y + Math.sin(a) * 18, 1.5, '#786744'); }
}
