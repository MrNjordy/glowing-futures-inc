import { type Ctx, FT } from '../works';
import { rng } from '../draw';
import { type Part, type Space, type Tones, Pen, build } from './model';
import { down, rivet, rounded, trefoil } from './paint';
import { type PieceId, type Turn, piece } from './pieces';
import { PLATES, aquarium, cabinet, crate, locker, mushroom, sofa } from './crafted';
import { armchair, cooler, frame, geiger, nephew, stool, window_ } from './goods';

// What each piece of furniture looks like, from all four sides. One entry for each in the list of pieces.ts. `tall`: px above the floor.
// A picture may have a few states (`Look`): a lamp that is lit, a bed with somebody in it. `over` is only the part of a piece that comes
// in front of whoever sits on it, when they have their back to us. Others are what a window is painted with (pieces.ts, `looks`), or how
// far an armchair leans. The pieces from the Company Store are in goods.ts, those made at the workbench in crafted.ts.

export type Look = string;
/** `pic`: the poster in a frame. */
export type Art = { tall: number; looks?: readonly Look[]; draw(pen: Pen, look: Look, pic?: CanvasImageSource): void };

const BLACK: Tones = ['#131817', '#2f3735', '#8b9791'];
const speck = (ctx: Ctx, w: number, h: number, n: number, seed: number, dark = 'rgba(20,8,0,', a = 0.12) => { const r = rng(seed); for (let i = 0; i < n; i++) { ctx.fillStyle = `${dark}${r() * a})`; ctx.fillRect(r() * w, r() * h, 1 + r() * 6, 0.8 + r() * 1.4); } };

// ---------- the bed ----------

/** Heights: the mattress, its top, the rails at its ends. The pillow is at the right-hand end, seen from the front. */
export const BED = { rail: 13, top: 30, head: 54, foot: 44, z: 37 } as const;
/** Orange plaid, woven along the bed. */
function plaid(ctx: Ctx, w: number, h: number, [ground, dark, light]: readonly [string, string, string], step = 21) {
  ctx.fillStyle = ground; ctx.fillRect(0, 0, w, h);
  const bands = (len: number, across: number, along: boolean) => {
    for (let x = 4; x < len; x += step) for (const [d, t, col] of [[0, 5.4, dark], [9.4, 2.2, light], [13.6, 1.4, dark]] as const) { ctx.fillStyle = col; if (along) ctx.fillRect(x + d, 0, t, across); else ctx.fillRect(0, x + d, across, t); }
  };
  bands(w, h, true); bands(h, w, false);
}
const WOOL = ['#c76632', 'rgba(87,36,16,.41)', 'rgba(255,205,135,.38)'] as const, SHEET = ['#cdbda0', 'rgba(92,70,52,.36)', 'rgba(255,250,232,.5)'] as const;
const bunk: Art = {
  tall: 78, looks: ['', 'used', 'over'],
  draw(pen, look) {
    const used = look === 'used', L = 2, a = 0.06, b = 0.94, fold = L - (used ? 0.62 : 0.72), top = BED.top;
    if (look !== 'over') pen.shadow([0.05, 0.08, 0, 1.95, 0.95, 0], 0.5);
    const end = (u: number, z: number): Part => ({ at: [u - 0.02, a, 0, u + 0.02, b, z], paint: (p) => {
      p.bar([[u, a, 1], [u, a, z], [u, b, z], [u, b, 1]], 5, BLACK, 9); p.bar([[u, a, z * 0.55], [u, b, z * 0.55]], 3, BLACK);
      for (const v of [a, b]) { const [x, y] = p.P(u, v, 1); p.ctx.fillStyle = '#0c100f'; p.ctx.beginPath(); p.ctx.ellipse(x, y, 4.2, 2.6, 0, 0, 7); p.ctx.fill(); }
    } });
    const mattress: Space = [0.07, 0.09, BED.rail, L - 0.07, 0.91, top - 3];
    if (look === 'over') return end(L - 0.05, BED.head).paint(pen); // (whoever lies there has their head behind it)
    build(pen, [
      end(L - 0.05, BED.head), end(0.05, BED.foot),
      // The drawer is on one long side: the one to the right of whoever lies there.
      { at: [0.18, 0.86, 1, 1.76, 0.93, BED.rail], paint: (p) => {
        const box: Space = [0.2, 0.12, 2, 1.72, 0.93, BED.rail - 1]; p.box(box, ['#2a5344', '#3f7f67', '#2f6350']);
        p.side(box, 'front', (ctx, w, h) => { ctx.strokeStyle = 'rgba(190,226,190,.35)'; ctx.strokeRect(3, 1.5, w - 6, h - 3); ctx.fillStyle = '#4b3514'; ctx.beginPath(); ctx.ellipse(w / 2, h / 2, 9, 3.7, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#819288'; ctx.beginPath(); ctx.ellipse(w / 2, h / 2 - 0.6, 7.4, 2.6, 0, 0, 7); ctx.fill(); });
        p.side(box, 'back', (ctx, w, h) => { ctx.fillStyle = '#222927'; ctx.fillRect(0, 0, w, h); });
      } },
      { at: mattress, paint: (p) => {
        const rail: Space = [0.05, 0.07, BED.rail - 4, L - 0.05, 0.93, BED.rail + 4]; p.box(rail, ['#20282a', '#39433f', '#262e2c']);
        for (const s of ['front', 'back'] as const) p.side(rail, s, (ctx, w, h) => { for (const x of [w * 0.12, w / 2, w * 0.88]) rivet(ctx, x, h / 2, 1.2, '#7c8a84'); });
        // The mattress, its blanket hanging over the sides.
        p.box([0.08, 0.1, BED.rail + 2, L - 0.08, 0.9, top], ['#d8c8a8', '#c4b190', '#a8967a']);
        const wool: Space = [0.07, 0.07, BED.rail, fold, 0.93, top + 1.5], tuck: Space = [fold, 0.08, BED.rail + 1, L - 0.4, 0.92, top + 0.6];
        for (const [part, col] of [[tuck, SHEET], [wool, WOOL]] as const) {
          for (const s of ['front', 'back', 'right', 'left'] as const) if (s === 'front' || s === 'back' || (part === wool && s === 'left')) p.side(part, s, (ctx, w, h) => {
            plaid(ctx, w, h, col); const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(30,8,0,.1)'); g.addColorStop(1, p.looks(s) ? 'rgba(30,8,0,.55)' : 'rgba(30,8,0,.34)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
          });
          p.top(part, part[5], (ctx, w, h) => { plaid(ctx, w, h, col); const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(40,10,0,.26)'); g.addColorStop(0.2, 'rgba(255,214,140,.1)'); g.addColorStop(0.8, 'rgba(255,214,140,.06)'); g.addColorStop(1, 'rgba(40,10,0,.24)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); speck(ctx, w, h, 85, 3);
            if (part === wool) {
              // A thin stitched hem, with the fold casting a narrow shadow.
              ctx.fillStyle = down(ctx, 0, h, '#35170f55', '#fff1ca24', '#421e1444');
              ctx.fillRect(w - 6, 0, 6, h);
              ctx.fillStyle = '#552813aa'; ctx.fillRect(w - 7, 0, 1.6, h);
              ctx.fillStyle = '#f2c799'; for (let y = 1; y < h; y += 5) ctx.fillRect(w - 4, y, 1, 2.5);
            } });
        }
        pillow(p, L - 0.27, 0.5, top + 5);
      } },
      ...(used ? [{ at: [0.2, 0.05, top + 2, 1.4, 0.95, top + 20] as Space, paint: hump }] : []),
    ]);
  },
};
/** Soft, square, a dent where a head goes. */
function pillow(p: Pen, u: number, v: number, z: number) {
  const W = 0.17, D = 0.31, { ctx } = p, c = (a: number, b: number, up = 0) => p.P(u + a * W, v + b * D, z + up);
  const round = (dz: number, k: number) => {
    const q = [c(-k, -k, dz), c(k, -k, dz), c(k, k, dz), c(-k, k, dz)], part = (A: readonly number[], B: readonly number[], t: number) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t] as const, mid = c(0, 0, dz);
    ctx.beginPath(); q.forEach((A, i) => { const B = q[(i + 1) % 4], Z = q[(i + 2) % 4], in_ = part(part(A, B, 0.5), mid, 0.07); if (!i) ctx.moveTo(...part(A, B, 0.22)); ctx.quadraticCurveTo(...in_, ...part(A, B, 0.78)); ctx.quadraticCurveTo(B[0], B[1], ...part(B, Z, 0.22)); }); ctx.closePath();
  };
  round(-4, 1.12); ctx.fillStyle = 'rgba(40,24,8,.35)'; ctx.fill();
  round(-1, 1.18); ctx.fillStyle = '#b9a685'; ctx.fill(); round(3, 1.12);
  const [x, y] = c(0, 0, 3), g = ctx.createRadialGradient(x - 6, y - 5, 2, x, y, 30); g.addColorStop(0, '#fffaea'); g.addColorStop(0.6, '#efe2c6'); g.addColorStop(1, '#cdbb98'); ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = 'rgba(120,96,62,.55)'; ctx.lineWidth = 1; ctx.stroke();
}
/** Somebody under the blanket. */
function hump(p: Pen) {
  const { ctx } = p, line = (z: number, w: number) => [[1.34, 0.5 - w], [0.28, 0.5 - w * 0.62], [0.22, 0.5], [0.28, 0.5 + w * 0.62], [1.34, 0.5 + w]].map(([u, v]) => p.P(u, v, z));
  ctx.save(); const low = line(BED.top + 1, 0.34), up = line(BED.top + 17, 0.17);
  const shape = new Path2D(), all = [...low, ...up], x0 = Math.min(...all.map((q) => q[0])), x1 = Math.max(...all.map((q) => q[0])), y0 = Math.min(...all.map((q) => q[1])), y1 = Math.max(...all.map((q) => q[1]));
  // Round the outside of both, softly.
  const hull = convex(all as [number, number][]); hull.forEach((q, i) => { const n = hull[(i + 1) % hull.length], m = [(q[0] + n[0]) / 2, (q[1] + n[1]) / 2] as const; if (i) shape.quadraticCurveTo(q[0], q[1], ...m); else shape.moveTo(...m); });
  { const q = hull[0], n = hull[1]; shape.quadraticCurveTo(q[0], q[1], (q[0] + n[0]) / 2, (q[1] + n[1]) / 2); } shape.closePath();
  ctx.clip(shape); p.top([0, 0, 0, 1.5, 1, 0], BED.top + 11, (c, w, h) => plaid(c, w, h, WOOL));
  const g = ctx.createLinearGradient(x0, y0, x0 + (x1 - x0) * 0.25, y1); g.addColorStop(0, 'rgba(255,220,160,.42)'); g.addColorStop(0.45, 'rgba(255,190,110,.08)'); g.addColorStop(1, 'rgba(50,12,0,.62)'); ctx.fillStyle = g; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  ctx.strokeStyle = 'rgba(70,20,0,.45)'; ctx.lineWidth = 1.6; ctx.stroke(shape); ctx.restore();
}
function convex(pts: [number, number][]) {
  const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (q: [number, number][]) => { const o: [number, number][] = []; for (const p of q) { while (o.length > 1 && (o[o.length - 1][0] - o[o.length - 2][0]) * (p[1] - o[o.length - 2][1]) - (o[o.length - 1][1] - o[o.length - 2][1]) * (p[0] - o[o.length - 2][0]) <= 0) o.pop(); o.push(p); } o.pop(); return o; };
  return [...half(s), ...half(s.reverse())];
}

// ---------- the lamp ----------

/** The middle of its light, px above the floor. */
export const LAMP = { z: 108 } as const;
const lamp: Art = {
  tall: 138, looks: ['', 'lit'],
  draw(pen, look) {
    const { ctx } = pen, on = look === 'lit', [x, y] = pen.P(0.25, 0.25), dot = (dy: number, rx: number, ry: number, col: string | CanvasGradient) => { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y + dy, rx, ry, 0, 0, 7); ctx.fill(); };
    // Painted steel, even when the bulb is on.
    const metal = (r: number) => {
      const g = ctx.createLinearGradient(x - r, 0, x + r, 0);
      g.addColorStop(0, '#182f29'); g.addColorStop(0.3, on ? '#b5b589' : '#93a696');
      g.addColorStop(0.55, '#55715e'); g.addColorStop(1, '#233d33'); return g;
    };
    pen.shadow([0.1, 0.1, 0, 0.42, 0.42, 0], 0.5, 8);
    dot(0, 17, 10.4, '#182921'); dot(-3, 17, 10.4, metal(17)); dot(-4.4, 14, 8.2, down(ctx, y - 13, y + 4, '#829679', '#385447')); dot(-7, 8.4, 5, metal(9)); dot(-9, 6, 3.4, '#9ca897');
    ctx.fillStyle = '#1a3028'; ctx.fillRect(x - 2.7, y - 96, 5.4, 88); ctx.fillStyle = metal(2.6); ctx.fillRect(x - 2.2, y - 96, 4.4, 88);
    dot(-10, 4, 2.6, metal(4));
    // The shade: pleats, a trim at top and foot.
    const top = y - 130, foot = y - 92, a = 15, b = 25, side = (dx: number) => [[x + dx * a, top], [x + dx * b, foot]] as const;
    const body = new Path2D(); body.moveTo(...side(-1)[0]); body.quadraticCurveTo(x, top + 7, ...side(1)[0]); body.lineTo(...side(1)[1]); body.quadraticCurveTo(x, foot + 15, ...side(-1)[1]); body.closePath();
    const g = ctx.createLinearGradient(x - b, 0, x + b, 0); for (const [at, c] of (on ? [[0, '#e08a1e'], [0.4, '#ffe9a0'], [0.65, '#ffd05a'], [1, '#cf7414']] : [[0, '#a6875a'], [0.35, '#f6e6c2'], [0.6, '#e2cba0'], [1, '#8d7046']]) as [number, string][]) g.addColorStop(at, c);
    ctx.fillStyle = g; ctx.fill(body); ctx.save(); ctx.clip(body); ctx.strokeStyle = on ? 'rgba(168,82,8,.42)' : 'rgba(104,74,36,.4)'; ctx.lineWidth = 1.2; for (let i = -5; i <= 5; i++) { const k = Math.sin((i / 5) * 1.45); ctx.beginPath(); ctx.moveTo(x + k * a, top - 2); ctx.lineTo(x + k * b, foot + 14); ctx.stroke(); } ctx.restore();
    ctx.lineWidth = 2.6; ctx.strokeStyle = on ? '#fff0b4' : '#c9a869'; ctx.beginPath(); ctx.moveTo(...side(-1)[1]); ctx.quadraticCurveTo(x, foot + 15, ...side(1)[1]); ctx.stroke();
    dot(top - y, a, 4.6, '#6b4a1c'); dot(top - y - 0.6, a - 1.6, 3.6, on ? '#fff2bc' : '#d9c191'); dot(top - y - 3, 3, 3, metal(3));
    ctx.strokeStyle = 'rgba(60,34,8,.55)'; ctx.lineWidth = 1.1; ctx.stroke(body);
  },
};

// ---------- the chair ----------

/** How high one sits on it. */
export const CHAIR = { z: 27 } as const;
/** Red leather, orange piping, a steel foot. Drawn twice, looking to the right: toward us and away; the other two ways are those, turned over. */
const chair: Art = {
  tall: 80, looks: ['', 'over'],
  draw(pen, look) {
    const { ctx } = pen, [x, y] = pen.P(0.25, 0.25), away = pen.turn > 1, flip = pen.turn === 0 || pen.turn === 3;
    ctx.save(); ctx.translate(x, y); if (flip) ctx.scale(-1, 1);
    const leather = (d: string, x0: number, y0: number, x1: number, y1: number, ...tones: string[]) => { const p = new Path2D(d), g = ctx.createLinearGradient(x0, y0, x1, y1); tones.forEach((t, i) => g.addColorStop(i / (tones.length - 1), t)); ctx.fillStyle = g; ctx.fill(p); ctx.strokeStyle = '#360b0b'; ctx.lineWidth = 1.3; ctx.stroke(p); return p; };
    const piping = (d: string) => { ctx.strokeStyle = '#7a2a0c'; ctx.lineWidth = 2.6; ctx.stroke(new Path2D(d)); ctx.strokeStyle = '#d67153'; ctx.lineWidth = 1.5; ctx.stroke(new Path2D(d)); };
    const seams = (...ds: string[]) => { for (const d of ds) { ctx.strokeStyle = 'rgba(60,6,6,.5)'; ctx.lineWidth = 1; ctx.stroke(new Path2D(d)); } };
    if (look !== 'over') {
      const s = ctx.createRadialGradient(0, 0, 3, 0, 0, 30); s.addColorStop(0, 'rgba(4,10,4,.55)'); s.addColorStop(1, 'rgba(4,10,4,0)'); ctx.save(); ctx.scale(1, 0.62); ctx.fillStyle = s; ctx.fillRect(-32, -32, 64, 64); ctx.restore();
      for (const [dx, dy] of [[-25, -3], [6, -11], [25, 3], [-6, 11]]) for (const [col, w] of [['#24292a', 5.4], ['#8e9898', 3.8], ['#eef4f0', 1.1]] as const) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(0, -9 - (w < 2 ? 1 : 0)); ctx.lineTo(dx, dy - 3 - (w < 2 ? 1 : 0)); ctx.stroke(); }
      for (const [dx, dy] of [[-25, -3], [25, 3], [-6, 11]]) { ctx.fillStyle = '#14181a'; ctx.beginPath(); ctx.ellipse(dx, dy, 3, 2.1, 0, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#24292a'; ctx.fillRect(-3.6, -25, 7.2, 17); const g = ctx.createLinearGradient(-3, 0, 3, 0); g.addColorStop(0, '#dfe8e4'); g.addColorStop(1, '#5d6666'); ctx.fillStyle = g; ctx.fillRect(-2.8, -25, 5.6, 16);
    }
    if (!away) { if (look === '') {
      leather('M-30 -58 C-30 -70 -22 -77 -12 -76 C0 -76 8 -70 10 -60 C12 -56 20 -56 26 -52 C30 -49 29 -42 27 -36 C24 -29 12 -23 2 -22 C-10 -23 -24 -34 -27 -42 C-29 -47 -30 -52 -30 -58 Z', -28, -74, 20, -24, '#a42b29', '#7c1c1c', '#521010');
      leather('M-24 -56 C-24 -67 -18 -72 -11 -71 C-2 -71 4 -66 5 -58 C6 -50 4 -46 2 -42 L-18 -36 C-22 -42 -24 -48 -24 -56 Z', -22, -70, 4, -40, '#cd5546', '#a9372c', '#651c17'); seams('M-16 -70 C-18 -60 -17 -50 -14 -40', 'M-6 -71 C-6 -60 -5 -52 -4 -43');
      leather('M5 -58 C12 -52 20 -52 25 -49 C27 -46 26 -42 24 -37 L3 -41 Z', 6, -56, 24, -38, '#8e2323', '#a62d2b', '#741919');
      leather('M-18 -39 C-8 -47 9 -47 24 -39 C25 -34 14 -28 4 -27 C-5 -28 -15 -33 -18 -39 Z', -14, -45, 14, -28, '#da6251', '#b0392c', '#761c15'); seams('M-9 -41 C-1 -37 8 -34 14 -32', 'M4 -44 C7 -41 14 -38 20 -36');
      leather('M-30 -58 C-32 -52 -31 -44 -27 -39 C-20 -31 -8 -23 2 -21 C8 -21 9 -28 5 -31 C-6 -33 -16 -39 -20 -46 C-23 -52 -25 -60 -30 -58 Z', -30, -56, 4, -22, '#d04842', '#a42b2a', '#6e1818');
      piping('M-30 -58 C-30 -70 -22 -77 -12 -76 C0 -76 8 -70 10 -60 C12 -56 20 -56 26 -52 C30 -49 29 -42 26 -35'); piping('M-29 -58 C-25 -59 -23 -52 -20 -46 C-16 -39 -5 -33 5 -31');
      ctx.strokeStyle = 'rgba(255,196,166,.42)'; ctx.lineWidth = 1.5; ctx.stroke(new Path2D('M-29 -49 C-26 -40 -12 -29 1 -25')); ctx.stroke(new Path2D('M-11 -42 C0 -45 10 -44 18 -40'));
    } }
    else {
      if (look === '') { leather('M-4 -52 C2 -62 14 -67 22 -64 C28 -61 29 -55 27 -49 L10 -40 Z', 0, -62, 24, -46, '#c23c38', '#962727', '#6c1717'); piping('M2 -57 C8 -65 18 -67 23 -63 C27 -61 28 -56 28 -52'); }
      leather('M-31 -66 C-32 -74 -26 -78 -19 -76 C-9 -73 -3 -67 0 -58 C3 -51 10 -51 17 -54 C26 -57 32 -53 31 -45 C30 -36 20 -28 8 -24 C2 -22 -6 -24 -12 -29 C-22 -38 -30 -52 -31 -66 Z', -28, -72, 24, -26, '#bb3a36', '#952727', '#5a1212');
      const side = new Path2D('M0 -58 C3 -51 10 -51 17 -54 C26 -57 32 -53 31 -45 C30 -36 20 -28 8 -24 C5 -23 4 -30 3 -38 C2 -46 1 -52 0 -58 Z'), g = ctx.createLinearGradient(2, 0, 30, 0); g.addColorStop(0, 'rgba(50,4,4,.5)'); g.addColorStop(1, 'rgba(50,4,4,.12)'); ctx.fillStyle = g; ctx.fill(side);
      seams('M-22 -76 C-22 -58 -14 -40 -5 -26', 'M-12 -73 C-10 -56 -4 -38 2 -23', 'M0 -58 C2 -46 4 -34 7 -25'); piping('M-31 -62 C-33 -74 -26 -78 -19 -76 C-9 -73 -3 -67 0 -58 C3 -51 10 -51 17 -54 C26 -57 32 -53 31 -45');
      ctx.strokeStyle = 'rgba(255,176,146,.4)'; ctx.lineWidth = 1.7; ctx.stroke(new Path2D('M-27 -62 C-24 -50 -18 -40 -11 -33'));
    }
    ctx.restore();
  },
};

// ---------- the rug ----------

const rug: Art = {
  tall: 2,
  draw(pen) {
    pen.top([0, 0, 0, 2, 2, 0], 1, (ctx) => {
      const c = FT, r = FT * 0.94, rand = rng(17), ring = (q: number, col: string) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(c, c, q, 0, 7); ctx.fill(); };
      ctx.save(); ctx.shadowBlur = 5; ctx.shadowColor = 'rgba(0,8,2,.6)'; ring(r - 3, '#0c2416'); ctx.restore();
      // Short binding around the company mat.
      for (let i = 0; i < 96; i++) { const a = (i / 96) * Math.PI * 2; ctx.strokeStyle = i % 2 ? '#897342' : '#c4a666'; ctx.lineWidth = 3.2; ctx.beginPath(); ctx.moveTo(c + Math.cos(a) * (r - 7), c + Math.sin(a) * (r - 7)); ctx.lineTo(c + Math.cos(a + 0.012) * r, c + Math.sin(a + 0.012) * r); ctx.stroke(); }
      ring(r - 7, '#7d5a1c'); ring(r - 9, '#143a24'); ring(r - 13, '#ad9258'); ring(r - 15, '#143d2a');
      ctx.save(); ctx.translate(c, c); ctx.rotate(-Math.PI / 4); ctx.shadowColor = '#b7ed42a6'; ctx.shadowBlur = 9; trefoil(ctx, 0, 0, r * 0.62, '#b6ec3a'); ctx.restore();
      // The pile.
      for (let i = 0; i < 2600; i++) { const a = rand() * 7, q = Math.sqrt(rand()) * (r - 9), x = c + Math.cos(a) * q, y = c + Math.sin(a) * q; ctx.fillStyle = rand() < 0.5 ? `rgba(0,14,4,${rand() * 0.3})` : `rgba(214,255,150,${rand() * 0.13})`; ctx.fillRect(x, y, 1.6, 1.6); }
    });
  },
};

// ---------- the shelf ----------

const shelf: Art = {
  tall: 150,
  draw(pen) {
    const [w, d] = piece('shelf').size, H = 142, u = [0.05, w - 0.05], v = [0.05, d - 0.05], away = !pen.sees('front');
    pen.shadow([0.04, 0.04, 0, w - 0.02, d - 0.02, 0], 0.5);
    const parts: Part[] = [12, 42, 72, 102, 134].map((z, i) => ({ at: [0.06, 0.06, z, w - 0.06, d - 0.06, z + 5], paint: (p) => {
      const at: Space = [0.05, 0.05, z, w - 0.05, d - 0.05, z + 5]; p.box(at, ['#be915e', '#95653b', '#674328'], 'rgba(40,16,2,.7)');
      p.top(at, z + 5, (ctx, W, D) => { const r = rng(31 + i); for (let n = 0; n < 34; n++) { ctx.fillStyle = r() < 0.5 ? `rgba(70,28,4,${r() * 0.3})` : `rgba(255,186,104,${r() * 0.24})`; ctx.fillRect(r() * W, r() * D, 6 + r() * 26, 0.9); } if (i < 4) {
          ctx.fillStyle = down(ctx, 0, D, '#24120799', '#341d0d44', '#341d0d08');
          ctx.fillRect(0, 0, W, D);
        }
        ctx.fillStyle = '#ffe1a783'; ctx.fillRect(0, D - 1.5, W, 1.5); });
    } }));
    for (const a of u) for (const b of v) parts.push({ at: [a - 0.012, b - 0.012, 0, a + 0.012, b + 0.012, H], paint: (p) => { p.bar([[a, b, 2], [a, b, H]], 4.4, BLACK); const [x, y] = p.P(a, b, H); rivet(p.ctx, x, y, 2.4, '#6a7571'); const f = p.P(a, b, 1); p.ctx.fillStyle = '#0c100f'; p.ctx.beginPath(); p.ctx.ellipse(f[0], f[1], 4, 2.5, 0, 0, 7); p.ctx.fill(); } });
    build(pen, parts);
    // Braced behind.
    if (away) { const b = 0.03; pen.bar([[u[0], b, 24], [u[1], b, H - 14]], 1.8, BLACK); pen.bar([[u[1], b, 24], [u[0], b, H - 14]], 1.8, BLACK); for (const [a, z] of [[u[0], 24], [u[1], 24], [u[0], H - 14], [u[1], H - 14], [w / 2, (H + 10) / 2]]) rivet(pen.ctx, ...pen.P(a, b, z), 2.5, '#d0aa62'); }
  },
};

// ---------- the tank ----------

/** The water, in its own tiles and px up: the fish is drawn in it by room.ts. */
export const TANK = { water: [0.07, 0.07, 48, 0.93, 0.43, 93] as Space } as const;
const tank: Art = {
  tall: 116, looks: ['', 'over'],
  draw(pen, look) {
    if (look === 'over') return behind(pen);
    const [w, d] = piece('tank').size, steel: Tones = ['#5b8a6d', '#416e56', '#2f5644'], [u0, v0, z0, u1, v1, z1] = TANK.water;
    pen.shadow([0.03, 0.03, 0, w - 0.01, d - 0.01, 0], 0.5);
    const bolts = (at: Space, inset = 5) => { for (const s of ['front', 'right', 'left', 'back'] as const) pen.side(at, s, (ctx, W, H) => { for (const x of [inset, W - inset]) for (const y of [inset, H - inset]) rivet(ctx, x, y, 1.2, '#d0aa62'); }); };
    const cabinet: Space = [0.03, 0.03, 3, w - 0.03, d - 0.03, 43]; pen.box([0.02, 0.02, 0, w - 0.02, d - 0.02, 4], ['#2a4a3a', '#2f5441', '#234234']); pen.box(cabinet, steel);
    pen.side(cabinet, 'front', (ctx, W, H) => { ctx.fillStyle = 'rgba(255,255,220,.05)'; rounded(ctx, 6, 6, W - 12, H - 11, 3); ctx.fill(); ctx.strokeStyle = 'rgba(8,28,18,.75)'; ctx.lineWidth = 1.4; ctx.stroke(); ctx.strokeStyle = 'rgba(190,220,170,.28)'; ctx.lineWidth = 0.8; rounded(ctx, 7.4, 7.4, W - 14.8, H - 13.8, 2.4); ctx.stroke(); }); bolts(cabinet, 9.5);
    pen.box([0.02, 0.02, 42, w - 0.02, d - 0.02, 48], ['#6b9a7b', '#4e7f65', '#386350']);
    // Water behind glass: teal, lighter where the lamp in the lid shines in.
    const at = (z: number) => [pen.P(u0, v0, z), pen.P(u1, v0, z), pen.P(u1, v1, z), pen.P(u0, v1, z)];
    pen.fill(at(z0), '#cfe0c4');
    for (const s of ['front', 'right', 'back', 'left'] as const) pen.side(TANK.water, s, (ctx, W, H) => {
      const g = ctx.createLinearGradient(0, 0, 0, H), k = pen.looks(s); g.addColorStop(0, k ? '#2aa79a' : '#5fe0cc'); g.addColorStop(0.4, k ? '#157a76' : '#1fa79c'); g.addColorStop(1, k ? '#0c5a5c' : '#118078'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      const r = rng(s.length + 11); // the gravel, seen through it
      for (let i = 0; i < W * 1.5; i++) { const y = H - 1 - r() * 9; ctx.fillStyle = ['#f4f7e6', '#d5e6cf', '#aecbb4'][Math.floor(r() * 3)]; ctx.beginPath(); ctx.ellipse(r() * W, y, 2.2, 1.7, 0, 0, 7); ctx.fill(); }
      for (let i = 0; i < 16; i++) { ctx.strokeStyle = `rgba(225,255,246,${0.3 + r() * 0.5})`; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.arc(W * (0.3 + 0.1 * r()) + (i % 2) * W * 0.3, 8 + r() * (H - 18), 0.7 + r() * 1.4, 0, 7); ctx.stroke(); }
      // (Somebody small is down there, and wants it known.)
      if (s === 'front' || s === 'back') torch(ctx, W * (s === 'front' ? 0.17 : 0.83), H - 6, s === 'front' ? 1 : -1);
      // The lip shades the water. Narrow reflections leave the fish clear.
      ctx.fillStyle = down(ctx, 0, 10, '#032429b3', '#03242900'); ctx.fillRect(0, 0, W, 10);
      ctx.fillStyle = '#c6fff3bf'; ctx.fillRect(0, 5, W, 1.4);
      ctx.fillStyle = '#b2fff7a6'; ctx.fillRect(1, 0, 1.6, H);
      ctx.fillStyle = '#072b31a6'; ctx.fillRect(W - 2, 0, 2, H);
      ctx.transform(1, 0, -0.36, 1, W * 0.27, 0);
      ctx.fillStyle = '#defffa33'; ctx.fillRect(0, 0, 5, H); ctx.fillRect(8, 0, 1.5, H);
    });
    const lid: Space = [0.01, 0.01, 93, w - 0.01, d - 0.01, 106]; pen.box(lid, ['#6fa07f', '#4e7f65', '#386350']);
    pen.top(lid, 106, (ctx, W, H) => { ctx.strokeStyle = 'rgba(214,240,196,.4)'; ctx.lineWidth = 1; ctx.strokeRect(2, 2, W - 4, H - 4); for (const x of [6, W - 6]) for (const y of [6, H - 6]) rivet(ctx, x, y, 1.3, '#d0aa62'); });
  },
};

/** An arm out of the gravel, in green copper, and a torch held up: its elbow at (x, y), leaning that way. */
function torch(ctx: Ctx, x: number, y: number, way: 1 | -1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(way, 1); ctx.rotate(0.3); ctx.lineCap = 'round';
  for (const [col, w] of [['#0d3b33', 5.4], ['#7fc4a8', 3.6], ['#d2f2de', 1]] as const) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(w === 1 ? -0.9 : 0, 2); ctx.lineTo(w === 1 ? -0.9 : 0, -10); ctx.stroke(); }
  ctx.fillStyle = '#0d3b33'; ctx.fillRect(-2, -18, 4, 8); ctx.fillStyle = '#9fd8bd'; ctx.fillRect(-1.1, -18, 2.2, 7); for (const [r, col] of [[3.5, '#0d3b33'], [2.6, '#8fcfb2']] as const) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, -11.4, r, 0, 7); ctx.fill(); } ctx.fillStyle = '#0d3b33'; ctx.fillRect(-4, -20.4, 8, 3); ctx.fillStyle = '#b9e6cf'; ctx.fillRect(-3.2, -19.8, 6.4, 1.6);
  ctx.shadowColor = '#ffd24a'; ctx.shadowBlur = 5; ctx.fillStyle = '#f0a41f'; ctx.beginPath(); ctx.moveTo(-3, -20.4); ctx.quadraticCurveTo(-4, -25, 0.4, -29); ctx.quadraticCurveTo(4, -24.6, 3, -20.4); ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0; ctx.fillStyle = '#fff0a8'; ctx.beginPath(); ctx.ellipse(0.1, -22.6, 1.3, 2.4, 0, 0, 7); ctx.fill(); ctx.restore();
}

/** The works, on its back: in front of whoever swims there. */
function behind(pen: Pen) {
  pen.side([0.07, 0.03, 34, 0.93, 0.03, 97], 'back', (ctx, W, H) => {
      ctx.fillStyle = 'rgba(4,20,14,.5)'; ctx.fillRect(W * 0.32 + 2, 2, W * 0.36, H - 2); ctx.fillStyle = '#35604c'; ctx.fillRect(W * 0.32, 0, W * 0.36, H - 2); ctx.strokeStyle = '#14301f'; ctx.lineWidth = 1; ctx.strokeRect(W * 0.32, 0, W * 0.36, H - 2);
      for (const y0 of [9, H - 25]) for (let i = 0; i < 4; i++) { ctx.fillStyle = '#0c1f17'; ctx.fillRect(W * 0.38, y0 + i * 3.8, W * 0.24, 2); }
      for (const x of [W * 0.35, W * 0.65]) for (const y of [4, H - 6]) rivet(ctx, x, y, 1.1, '#d0aa62');
      ctx.strokeStyle = '#101514'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(W * 0.5, H - 8); ctx.quadraticCurveTo(W * 0.52, H + 12, W * 0.62, H + 28); ctx.stroke();
    });
}

const ALL = { bunk, lamp, chair, rug, shelf, tank, frame, stool, nephew, geiger, window: window_, cooler, armchair, crate, mushroom, locker, sofa, cabinet, aquarium } satisfies Record<PieceId, Art>;
export const artOf = (what: PieceId): Art => ALL[what];
/** A piece's picture, turned that way. The pen says where its corner is on it. */
/** `plate`: with the maker's plate on it. */
export function paint(what: PieceId, turn: Turn, look: Look = '', pic?: CanvasImageSource, plate = false): Pen { const a = artOf(what), pen = new Pen(piece(what).size, a.tall, turn); if (plate) pen.brass = PLATES[what]; a.draw(pen, look, pic); pen.brass?.(pen); return pen; }
