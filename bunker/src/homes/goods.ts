import { C, text } from '../decor';
import { rng } from '../draw';
import { HH, HW } from '../iso';
import { type Ctx, FT } from '../works';
import type { Art } from './art';
import { type Part, type Pen, type Space, type Tones, build } from './model';
import { down, rivet, rounded, trefoil } from './paint';

// What the seven pieces from the Company Store look like, from all four sides (art.ts has the list, and the six everybody starts with).
// What hangs on a wall is drawn as a box with its back against it: its front is the only side that counts.

const INK = '#123a35', CHERRY: Tones = ['#f34e31', '#bb261f', '#701119'], CHROME: Tones = ['#4d5a58', '#aebbb7', '#f4fbf6'], GLOW = '#a8f466';
const dot = (ctx: Ctx, x: number, y: number, rx: number, ry: number, col: string | CanvasGradient) => { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill(); };
/** Lettering that never runs off its plate. */
const fit = (ctx: Ctx, s: string, x: number, y: number, size: number, col: string, most: number) => { text(ctx, '', 0, 0, size, col); text(ctx, s, x, y, Math.min(size, (size * most) / ctx.measureText(s).width), col); };
const across = (ctx: Ctx, x0: number, x1: number, ...tones: string[]) => { const g = ctx.createLinearGradient(x0, 0, x1, 0); tones.forEach((t, i) => g.addColorStop(i / (tones.length - 1), t)); return g; };

/** What hangs on a wall: its middle, px above the floor. All at one height, under the pipes. */
export const HUNG = 84;
/** How far such a thing comes off the wall, in tiles. */
const OFF = 0.055;
/** A thing on a wall, `w` × `h` px, in the middle of its place: a shadow, its edge, and its front as one sees it. */
function hung(pen: Pen, w: number, h: number, edge: Tones, front: (ctx: Ctx, w: number, h: number) => void) {
  const mid = pen.size[0] / 2, half = w / FT / 2, at: Space = [mid - half, 0, HUNG - h / 2, mid + half, OFF, HUNG + h / 2];
  pen.side([at[0], 0, at[2] - 5, at[3] + 0.05, 0, at[5] - 3], 'front', (ctx, W, H) => { ctx.fillStyle = 'rgba(48,24,6,.32)'; rounded(ctx, 1, 1, W - 2, H - 2, 4); ctx.fill(); });
  pen.box(at, edge); pen.side(at, 'front', front);
}

// ---------- the poster frame ----------

/** The part of it a poster fills, in px of its front. */
const MOUNT = 5;
export const frame: Art = {
  tall: 122,
  draw(pen, _look, poster) {
    hung(pen, 66, 66, ['#f0c878', '#8a5a26', '#5c3814'], (ctx, w, h) => {
      ctx.fillStyle = down(ctx, 0, h, '#fff0ad', '#ad641e', '#ffde7e', '#83451a', '#d79d40'); ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(255,236,180,.75)'; ctx.lineWidth = 1; ctx.strokeRect(1, 1, w - 2, h - 2); ctx.fillStyle = '#2a1608'; ctx.fillRect(MOUNT - 1, MOUNT - 1, w - MOUNT * 2 + 2, h - MOUNT * 2 + 2);
      ctx.save(); ctx.translate(MOUNT, MOUNT); const s = w - MOUNT * 2; ctx.beginPath(); ctx.rect(0, 0, s, s); ctx.clip();
      if (poster) { ctx.imageSmoothingQuality = 'high'; ctx.drawImage(poster, 0, 0, s, s); } else anyPoster(ctx, s);
      ctx.strokeStyle = down(ctx, 0, s, '#291004aa', '#33160022'); ctx.lineWidth = 4; ctx.strokeRect(0, 0, s, s);
      // The glass in front of it.
      ctx.fillStyle = 'rgba(255,255,255,.13)'; ctx.beginPath(); ctx.moveTo(s * 0.12, 0); ctx.lineTo(s * 0.42, 0); ctx.lineTo(0, s * 0.62); ctx.lineTo(0, s * 0.18); ctx.fill(); ctx.restore();
      for (const x of [2.6, w - 2.6]) for (const y of [2.6, h - 2.6]) rivet(ctx, x, y, 1.55, '#fbe3a6');
    });
  },
};
/** Where our posters aren't at hand: rays, the company's sign, a line to read. */
function anyPoster(ctx: Ctx, s: number) {
  ctx.fillStyle = '#efdfb4'; ctx.fillRect(0, 0, s, s); const x = s / 2, y = s * 0.42;
  for (let i = 0; i < 16; i += 2) { const a = (i * Math.PI) / 8, b = ((i + 1) * Math.PI) / 8; ctx.fillStyle = '#e0862c'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s); ctx.lineTo(x + Math.cos(b) * s, y + Math.sin(b) * s); ctx.fill(); }
  dot(ctx, x, y, s * 0.27, s * 0.27, C.teal); trefoil(ctx, x, y, s * 0.2, C.glow);
  ctx.fillStyle = C.teal; ctx.fillRect(0, s * 0.8, s, s * 0.2); fit(ctx, 'GLOWING FUTURES', x, s * 0.91, s * 0.115, C.cream, s * 0.9);
}

// ---------- the Geiger counter ----------

/** Where its needle turns, px up from the floor over the middle of it, and how long that is. */
export const DIAL = { z: HUNG + 4, r: 15 } as const;
export const geiger: Art = {
  tall: 122,
  draw(pen, look) {
    hung(pen, 50, 58, ['#9cbd80', '#4b8062', '#223e32'], (ctx, w, h) => {
      ctx.fillStyle = down(ctx, 0, h, '#99bb87', '#386f59', '#133d35'); rounded(ctx, 0, 0, w, h, 3); ctx.fill(); ctx.strokeStyle = 'rgba(80,44,4,.7)'; ctx.lineWidth = 1.2; ctx.stroke();
      // The dial. (Its needle moves: stands.ts.)
      const x = w / 2, y = h / 2 - 7, r = DIAL.r; dot(ctx, x, y - 3, 21, 18.7, down(ctx, 0, 38, '#fff1b7', '#97561b', '#ffdf85')); dot(ctx, x, y - 3, 20, 17.5, '#33200a'); dot(ctx, x, y - 3, 18.6, 16.2, '#f8efcf');
      const arc = (a: number, b: number, col: string) => { ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y + 3, r - 1.4, a, b); ctx.stroke(); }; arc(Math.PI * 1.18, Math.PI * 1.5, '#5aa84a'); arc(Math.PI * 1.5, Math.PI * 1.68, '#e6b02c'); arc(Math.PI * 1.68, Math.PI * 1.82, '#c8402a');
      ctx.strokeStyle = '#33200a'; ctx.lineWidth = 0.8; for (let i = 0; i <= 8; i++) { const a = Math.PI * (1.18 + 0.08 * i); ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * (r - 3), y + 3 + Math.sin(a) * (r - 3)); ctx.lineTo(x + Math.cos(a) * (r + 0.4), y + 3 + Math.sin(a) * (r + 0.4)); ctx.stroke(); }
      if (look === 'preview') {
        ctx.beginPath(); ctx.moveTo(x, y + 3); ctx.lineTo(x - 7, y - 8); ctx.strokeStyle = '#8b150b'; ctx.lineWidth = 1.7; ctx.stroke();
        rivet(ctx, x, y + 3, 1.7, '#512516');
      }
      text(ctx, 'FINE', x, y + 9.4, 4.4, '#33200a');
      // Where it ticks, a lamp, and what it is for.
      for (let i = 0; i < 4; i++) { ctx.fillStyle = '#081c19'; rounded(ctx, 7, h - 19 + i * 3.4, 17, 1.7, 0.8); ctx.fill(); }
      trefoil(ctx, 30, h - 13.4, 4, '#15241f', '#ffbe41');
      ctx.save(); ctx.shadowColor = '#a0ff39'; ctx.shadowBlur = 10;
      dot(ctx, w - 10, h - 13.4, 4.8, 4.8, '#16291a'); dot(ctx, w - 10, h - 13.4, 3.6, 3.6, '#baff54'); ctx.restore(); dot(ctx, w - 11.2, h - 14.8, 1.2, 1, '#ffd0b8');
      ctx.fillStyle = 'rgba(255,250,214,.5)'; ctx.fillRect(3, 1.4, w - 6, 1.1); for (const a of [4, w - 4]) for (const b of [4, h - 4]) rivet(ctx, a, b, 1.1, '#fff0b8');
    });
    // Its probe, on a cord.
    const { ctx } = pen, a = pen.P(0.5 + 0.33, OFF, HUNG - 25), b = pen.P(0.5 + 0.43, OFF, HUNG - 12), low = pen.P(0.5 + 0.4, OFF, HUNG - 50);
    for (const [col, w] of [['#1a120a', 3], ['#5c5040', 1.2]] as const) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(...a); ctx.quadraticCurveTo(...low, ...b); ctx.stroke(); }
    pen.bar([[0.93, OFF, HUNG - 14], [0.93, OFF, HUNG + 14]], 6, ['#4d5a58', '#c4d0cb', '#ffffff']);
  },
};

// ---------- the painted window ----------

export const window_: Art = {
  tall: 126,
  draw(pen, look) {
    hung(pen, 132, 72, ['#fffaf0', '#e8dcc0', '#b8a888'], (ctx, w, h) => {
      ctx.fillStyle = down(ctx, 0, h, '#fffaf0', '#efe4c9', '#cbb994'); ctx.fillRect(0, 0, w, h);
      const f = 6, W = w - f * 2, H = h - f * 2; ctx.save(); ctx.translate(f, f); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip(); if (look === 'real') rock(ctx, W, H); else meadow(ctx, W, H); ctx.restore();
      ctx.strokeStyle = down(ctx, f, h, '#48220bc0', '#52260800'); ctx.lineWidth = 6; ctx.strokeRect(f, f, W, H);
      // Four panes, the sill, and light on the glass.
      const bar = (x: number, y: number, a: number, b: number) => { ctx.fillStyle = 'rgba(60,40,14,.35)'; ctx.fillRect(x + 1, y + 1.4, a, b); ctx.fillStyle = '#f6ecd4'; ctx.fillRect(x, y, a, b); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillRect(x, y, a > b ? a : 1, a > b ? 1 : b); };
      bar(w / 2 - 2.4, f, 4.8, H); bar(f, h / 2 - 2, W, 4); ctx.strokeStyle = 'rgba(70,46,16,.55)'; ctx.lineWidth = 1; ctx.strokeRect(f - 0.5, f - 0.5, W + 1, H + 1);
      ctx.fillStyle = look === 'real' ? 'rgba(255,255,255,.06)' : 'rgba(255,255,255,.2)'; for (const x of [f + 10, w / 2 + 12]) { ctx.beginPath(); ctx.moveTo(x + 14, f); ctx.lineTo(x + 26, f); ctx.lineTo(x + 6, h - f); ctx.lineTo(x - 6, h - f); ctx.fill(); }
      // Gingham, tied back.
      for (const s of [0, 1]) { ctx.save(); if (s) { ctx.translate(w, 0); ctx.scale(-1, 1); } ctx.beginPath(); ctx.moveTo(f - 2, 2); ctx.lineTo(f + 25, 2); ctx.quadraticCurveTo(f + 20, h * 0.42, f + 5, h * 0.6); ctx.quadraticCurveTo(f + 13, h * 0.8, f + 11, h - 2); ctx.lineTo(f - 2, h - 2); ctx.closePath(); ctx.clip();
        ctx.fillStyle = '#f7ead0'; ctx.fillRect(0, 0, 40, h); ctx.fillStyle = 'rgba(196,60,40,.5)'; for (let i = 0; i < 40; i += 8) ctx.fillRect(i, 0, 4, h); for (let i = 0; i < h; i += 8) ctx.fillRect(0, i, 40, 4); ctx.fillStyle = across(ctx, 0, 32, 'rgba(60,20,0,0)', 'rgba(60,20,0,.3)', 'rgba(255,240,210,.2)', 'rgba(60,20,0,.35)'); ctx.fillRect(0, 0, 40, h);
        ctx.restore(); }
      ctx.fillStyle = down(ctx, 0, 5, '#633519', '#ffe082', '#8c4d1c'); ctx.fillRect(2, 0, w - 4, 5);
      ctx.fillStyle = down(ctx, h - 6, h, '#fff2cb', '#e6ae67', '#764321'); ctx.fillRect(1, h - 6, w - 2, 6);
      rivet(ctx, w / 2, h / 2, 2.2, '#db9e41'); for (const x of [f + 6, w - f - 6]) { ctx.fillStyle = '#c4963e'; ctx.fillRect(x - 4, h * 0.6 - 1.6, 8, 3.2); }
    });
    pen.box([0.02, 0, HUNG - 40, 1.98, 0.13, HUNG - 35], ['#fffaf0', '#e0d2b0', '#b8a888']);
  },
};
/** Grass, a barn, a cow, and no weather to speak of. */
function meadow(ctx: Ctx, w: number, h: number) {
  const r = rng(58); ctx.fillStyle = down(ctx, 0, h * 0.62, '#58b4e4', '#a6def0', '#e8f6e0'); ctx.fillRect(0, 0, w, h);
  const sun = ctx.createRadialGradient(w * 0.71, h * 0.25, 2, w * 0.71, h * 0.25, 30); sun.addColorStop(0, '#fffbe0'); sun.addColorStop(0.24, '#ffec9a'); sun.addColorStop(0.27, 'rgba(255,236,150,.5)'); sun.addColorStop(1, 'rgba(255,236,150,0)'); ctx.fillStyle = sun; ctx.fillRect(0, 0, w, h);
  for (const [x, y, k] of [[0.33, 0.2, 1], [0.93, 0.36, 0.7], [0.12, 0.34, 0.6]]) for (const [dx, dy, q] of [[0, 0, 6], [7, 1.6, 4.6], [-7, 1.8, 4.4], [2, -3, 4.8]]) dot(ctx, w * x + dx * k, h * y + dy * k, q * 1.3 * k, q * 0.8 * k, 'rgba(255,255,255,.9)');
  const hill = (y0: number, y1: number, y2: number, ...tones: string[]) => { ctx.fillStyle = down(ctx, h * 0.45, h, ...tones); ctx.beginPath(); ctx.moveTo(0, h * y0); ctx.quadraticCurveTo(w * 0.35, h * y1, w, h * y2); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.fill(); };
  hill(0.64, 0.4, 0.62, '#a4d06a', '#7cb84a'); hill(0.58, 0.86, 0.6, '#84c44e', '#4f9a36');
  const bx = w * 0.29, by = h * 0.6; ctx.fillStyle = '#c23f2c'; ctx.fillRect(bx - 7, by - 9, 14, 9); ctx.fillStyle = '#7c2418'; ctx.beginPath(); ctx.moveTo(bx - 9, by - 8.6); ctx.lineTo(bx, by - 15); ctx.lineTo(bx + 9, by - 8.6); ctx.fill(); ctx.fillStyle = '#f7ead0'; ctx.fillRect(bx - 2.4, by - 6, 4.8, 6); // the barn
  const cx = w * 0.66, cy = h * 0.76; dot(ctx, cx, cy, 6.6, 3.8, '#fbf6ea'); dot(ctx, cx - 1.6, cy - 0.8, 2.4, 1.9, '#3a2a20'); dot(ctx, cx + 3.4, cy + 0.6, 1.6, 1.4, '#3a2a20'); dot(ctx, cx - 7.6, cy + 0.6, 2.4, 1.9, '#fbf6ea'); ctx.fillStyle = '#3a2a20'; for (const dx of [-4.6, -2.4, 2.6, 4.6]) ctx.fillRect(cx + dx, cy + 2.4, 1.1, 4);
  for (let i = 0; i < 74; i++) { const y = h * (0.72 + r() * 0.27); ctx.fillStyle = ['#ffffff', '#ffe25a', '#ff8fa6', '#fff3c0'][Math.floor(r() * 4)]; ctx.fillRect(r() * w, y, 1.5, 1.5); }
}
/** What there is outside. */
function rock(ctx: Ctx, w: number, h: number) {
  const r = rng(41); ctx.fillStyle = down(ctx, 0, h, '#4a4038', '#5b4d40', '#3a312a'); ctx.fillRect(0, 0, w, h);
  for (let k = 0; k < 6; k++) { const y = h * (k / 6) + r() * 5; ctx.fillStyle = ['#6a5a48', '#544638', '#473b31'][k % 3]; ctx.beginPath(); ctx.moveTo(0, y); for (let x = 0; x <= w; x += 12) ctx.lineTo(x, y + r() * 5 - x * 0.05); for (let x = w; x >= 0; x -= 12) ctx.lineTo(x, y + 6 + r() * 4 - x * 0.05); ctx.fill(); }
  for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h, q = 2 + r() * 6; ctx.fillStyle = r() < 0.5 ? 'rgba(24,18,14,.5)' : 'rgba(150,128,100,.32)'; ctx.beginPath(); for (let a = 0; a < 6; a++) ctx.lineTo(x + Math.cos(a) * q * (0.7 + r() * 0.4), y + Math.sin(a) * q * 0.7); ctx.fill(); }
  ctx.strokeStyle = 'rgba(18,12,8,.75)'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(w * 0.58, 0); ctx.lineTo(w * 0.63, h * 0.3); ctx.lineTo(w * 0.6, h * 0.5); ctx.lineTo(w * 0.68, h); ctx.stroke();
  // Somebody has been here before.
  ctx.save(); ctx.translate(w * 0.3, h * 0.66); ctx.rotate(-0.07); text(ctx, 'NICE DAY', 0, 0, 8, 'rgba(240,232,210,.62)'); ctx.restore();
  ctx.fillStyle = down(ctx, 0, h, 'rgba(10,6,4,.5)', 'rgba(10,6,4,.1)', 'rgba(10,6,4,.4)'); ctx.fillRect(0, 0, w, h);
}

// ---------- the stool ----------

/** How high one sits on it. */
export const STOOL = { z: 30 } as const;
/** A bottle cap, large, on a chrome foot. The same from every side. */
export const stool: Art = {
  tall: 46,
  draw(pen) {
    const { ctx } = pen, [x, y] = pen.P(0.25, 0.25), K = HH / HW, top = y - STOOL.z, R = 23;
    const s = ctx.createRadialGradient(0, 0, 3, 0, 0, 26); s.addColorStop(0, 'rgba(4,10,4,.55)'); s.addColorStop(1, 'rgba(4,10,4,0)'); ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.62); ctx.fillStyle = s; ctx.fillRect(-30, -30, 60, 60); ctx.restore();
    dot(ctx, x, y, 16, 16 * K, '#3a4644'); dot(ctx, x, y - 2.4, 16, 16 * K, across(ctx, x - 16, x + 16, ...CHROME, '#8b9994', '#4d5a58')); dot(ctx, x, y - 4, 11, 11 * K, across(ctx, x - 11, x + 11, '#8b9994', '#eef6f1', '#74827e'));
    ctx.fillStyle = '#33403d'; ctx.fillRect(x - 5, top + 4, 10, STOOL.z - 7); ctx.fillStyle = across(ctx, x - 4, x + 4, '#6c7a76', '#ffffff', '#c4d0cb', '#5b6965'); ctx.fillRect(x - 4, top + 4, 8, STOOL.z - 7);
    // Chrome foot rail, with the seat reflected in the upper edge.
    for (const [width, tone] of [[3.8, '#45332b'], [2.4, '#aba299'], [1, '#fff6ce']] as const) {
      ctx.beginPath(); ctx.ellipse(x, y - 10 - (width < 2 ? 0.6 : 0), 19, 19 * K, 0, 0, Math.PI);
      ctx.strokeStyle = tone; ctx.lineWidth = width; ctx.stroke();
    }
    // The cap: a crimped edge, and what it says on top.
    const n = 22, edge = (dz: number, k: number) => { ctx.beginPath(); for (let i = 0; i <= n * 4; i++) { const a = (i / (n * 4)) * Math.PI * 2, q = R * k + Math.cos(a * n) * 1.3; ctx.lineTo(x + Math.cos(a) * q, top + dz + Math.sin(a) * q * K); } ctx.closePath(); };
    edge(8, 1); ctx.fillStyle = '#5a1410'; ctx.fill(); for (let dz = 7; dz > 0; dz--) { edge(dz, 0.955 + dz * 0.006); ctx.fillStyle = across(ctx, x - R, x + R, '#5e1016', '#b01b19', '#ff8953', '#d71f13', '#820e11', '#4c0a13'); ctx.fill(); }
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; if (Math.sin(a) < -0.12) continue; const u = x + Math.cos(a) * R * 0.98, v = top + Math.sin(a) * R * 0.98 * K; ctx.strokeStyle = i % 2 ? 'rgba(70,10,4,.55)' : 'rgba(255,196,170,.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(u, v + 1); ctx.lineTo(u + Math.cos(a), v + 7.6); ctx.stroke(); }
    dot(ctx, x, top, R * 0.95, R * 0.95 * K, across(ctx, x - R, x + R, '#b41110', '#ff6945', '#ac100f')); dot(ctx, x, top, R * 0.79, R * 0.79 * K, '#fbf3da'); dot(ctx, x, top, R * 0.72, R * 0.72 * K, INK);
    ctx.save(); ctx.translate(x, top); ctx.scale(1, K); ctx.shadowColor = GLOW; ctx.shadowBlur = 5; text(ctx, 'GLOW', 0, -5, 9.4, GLOW); text(ctx, 'COLA', 0, 5, 9.4, GLOW); ctx.restore();
    ctx.strokeStyle = 'rgba(255,240,224,.7)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(x, top, R * 0.88, R * 0.88 * K, 0, Math.PI * 1.05, Math.PI * 1.55); ctx.stroke();
  },
};

// ---------- the fern ----------

export const nephew: Art = {
  tall: 92,
  draw(pen) {
    const { ctx } = pen, [cx, cy] = pen.P(0.25, 0.25), K = HH / HW, rx = 13.5, ry = rx * K, ph = 22, r = rng(73);
    pen.shadow([0.08, 0.08, 0, 0.44, 0.44, 0], 0.45, 8);
    // His pot: the family's, but smaller, in yellow enamel.
    ctx.beginPath(); ctx.ellipse(cx, cy, rx * 0.8, ry * 0.8, 0, 0, Math.PI); ctx.lineTo(cx - rx, cy - ph); ctx.ellipse(cx, cy - ph, rx, ry, 0, Math.PI, 0, true); ctx.closePath(); ctx.fillStyle = across(ctx, cx - rx, cx + rx, '#84490e', '#ffbd22', '#ffdf6a', '#e0920a', '#763708'); ctx.fill(); ctx.strokeStyle = 'rgba(60,14,4,.55)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.strokeStyle = '#f2e2b8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(cx, cy - ph + 5, rx * 0.95, ry * 0.95, 0, 0.1, Math.PI - 0.1); ctx.stroke(); dot(ctx, cx, cy - ph, rx, ry, '#ffde75'); dot(ctx, cx, cy - ph, rx * 0.86, ry * 0.86, '#3e2a1a');
    const fronds = Array.from({ length: 13 }, (_, i) => ({ a: (i / 13) * Math.PI * 2 + r() * 0.35, len: 21 + r() * 15, up: 20 + r() * 26 })).sort((p, q) => Math.sin(p.a) - Math.sin(q.a));
    fronds.forEach((f, i) => {
      const x0 = cx, y0 = cy - ph - 1, tx = x0 + Math.cos(f.a) * f.len, ty = y0 - f.up * 0.5 + Math.max(0, Math.sin(f.a)) * 7 + 4, mx = x0 + Math.cos(f.a) * f.len * 0.42, my = y0 - f.up, col = ['#7eb73c', '#95c536', '#438133'][i % 3];
      ctx.strokeStyle = '#2f6a2a'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(mx, my, tx, ty); ctx.stroke();
      for (let k = 1; k < 11; k++) {
        const t = k / 11, x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * mx + t * t * tx, y = (1 - t) ** 2 * y0 + 2 * (1 - t) * t * my + t * t * ty, dx = 2 * (1 - t) * (mx - x0) + 2 * t * (tx - mx), dy = 2 * (1 - t) * (my - y0) + 2 * t * (ty - my), l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, w = 5 * (1 - t * 0.7);
        for (const s of [-1, 1]) {
          ctx.fillStyle = s < 0 ? (t > 0.7 ? '#c9ea55' : col) : (i % 2 ? '#31642d' : '#588c1c');
          ctx.beginPath(); ctx.ellipse(x + nx * w * 0.6 * s, y + ny * w * 0.6 * s + 0.8, w * 0.56, 1.4, Math.atan2(ny * s, nx * s) + 0.5 * s, 0, 7); ctx.fill(); }
      }
    });
    // One new leaf, still curled up. And a tag like his uncle's.
    ctx.strokeStyle = '#9ade6e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx + 1, cy - ph - 2); ctx.quadraticCurveTo(cx + 3, cy - ph - 30, cx - 1, cy - ph - 43); ctx.stroke(); ctx.beginPath(); ctx.arc(cx - 4.2, cy - ph - 43, 3.2, 0, Math.PI * 1.6); ctx.stroke();
    ctx.save(); ctx.translate(cx + 2, cy - ph + 14); ctx.rotate(-0.06); ctx.fillStyle = '#5a3a1c'; ctx.fillRect(-13.5, -4.6, 27, 9.6); ctx.fillStyle = '#f4ecd4'; ctx.fillRect(-12.5, -3.6, 25, 7.6); fit(ctx, 'NEPHEW', 0, 0.8, 5.4, C.teal, 21); ctx.restore();
  },
};

// ---------- the cooler ----------

/** Where a bottle comes out of it, in its own tiles, and how high. */
export const COOLER = { at: [0.27, 0.25], z: 58 } as const;
export const cooler: Art = {
  tall: 84,
  draw(pen) {
    const w = 1, d = 0.5, H = 54, body: Space = [0.03, 0.03, 6, w - 0.03, d - 0.03, H]; pen.shadow([0.03, 0.03, 0, w - 0.01, d - 0.01, 0], 0.5);
    pen.box([0.06, 0.06, 0, w - 0.06, d - 0.06, 7], ['#26302d', '#26302d', '#161d1b']); pen.box(body, CHERRY);
    const band = (ctx: Ctx, W: number) => {
      ctx.fillStyle = across(ctx, 0, W, '#67101a', '#db3520', '#ff6241', '#cb261c', '#a2151e', '#780f16');
      ctx.fillRect(0, 0, W, 48);
      ctx.fillStyle = down(ctx, 0, 48, '#30010199', '#ffffff00', '#41060666'); ctx.fillRect(0, 0, W, 48);
      ctx.fillStyle = '#ffda85'; ctx.fillRect(0, 34, W, 1.2); ctx.fillRect(0, 42, W, 1.2); ctx.fillStyle = '#ffebbc'; ctx.fillRect(0, 35.2, W, 6.8); };
    pen.side(body, 'front', (ctx, W, h) => { band(ctx, W); ctx.fillStyle = '#73101a'; rounded(ctx, 5, 5, W - 10, 24, 4); ctx.fill(); ctx.fillStyle = '#f2f4e6'; rounded(ctx, 6.4, 6.4, W - 12.8, 21.2, 3); ctx.fill(); fit(ctx, 'GLOW-COLA', W / 2, 14.4, 12, '#ae1e18', W - 18); ctx.fillStyle = C.red; ctx.fillRect(12, 20.4, W - 24, 0.8); fit(ctx, 'HELP YOURSELF', W / 2, 24, 4.8, C.red, W - 26); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(1, 1, W - 2, 1); ctx.fillStyle = 'rgba(10,40,30,.2)'; ctx.fillRect(0, h - 5, W, 5); });
    pen.side(body, 'back', (ctx, W) => { band(ctx, W); for (let i = 0; i < 9; i++) { ctx.fillStyle = '#35564b'; ctx.fillRect(12 + i * 4.8, 8, 2.4, 20); } });
    for (const s of ['left', 'right'] as const) pen.side(body, s, (ctx, W) => { band(ctx, W); ctx.fillStyle = '#5e6e69'; rounded(ctx, W / 2 - 7, 14, 14, 5, 2); ctx.fill(); ctx.fillStyle = '#e8f1ec'; rounded(ctx, W / 2 - 7, 13, 14, 3.4, 1.7); ctx.fill(); });
    // One half open, on ice; the other under its lid.
    const rim: Space = [0.01, 0.01, H, w - 0.01, d - 0.01, H + 5]; pen.box(rim, ['#d5dfdb', '#aebbb7', '#7a8985']);
    pen.top([0.07, 0.07, 0, 0.5, d - 0.07, 0], H + 5, (ctx, W, D) => { ctx.fillStyle = '#0e231f'; ctx.fillRect(0, 0, W, D); const g = ctx.createRadialGradient(W / 2, D / 2, 2, W / 2, D / 2, 22); g.addColorStop(0, 'rgba(200,255,150,.95)'); g.addColorStop(1, 'rgba(90,190,120,.35)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, D); const r = rng(8); for (let i = 0; i < 26; i++) { ctx.fillStyle = `rgba(235,255,250,${0.3 + r() * 0.5})`; ctx.save(); ctx.translate(r() * W, r() * D); ctx.rotate(r() * 3); ctx.fillRect(-2.4, -2.4, 4.8, 4.8); ctx.restore(); } });
    const parts: Part[] = []; for (const [u, v, red] of [[0.16, 0.16, 1], [0.29, 0.15, 0], [0.42, 0.17, 1], [0.2, 0.34, 0], [0.38, 0.33, 1]] as const) parts.push({ at: [u - 0.03, v - 0.03, H + 4, u + 0.03, v + 0.03, H + 22], paint: (p) => { const [x, y] = p.P(u, v, H + 5); neck(p.ctx, x, y, red ? C.red : '#d9a42a'); } });
    const lid: Space = [0.52, 0.03, H + 5, w - 0.03, d - 0.03, H + 11]; parts.push({ at: lid, paint: (p) => { p.box(lid, CHERRY); p.top(lid, H + 11, (ctx, W, D) => { ctx.fillStyle = across(ctx, 0, W, '#93131a', '#fc6743', '#c52020'); ctx.fillRect(0, 0, W, D); ctx.strokeStyle = '#ffca86'; ctx.lineWidth = 1; ctx.strokeRect(2.5, 2.5, W - 5, D - 5); ctx.fillStyle = '#4d5a58'; rounded(ctx, W / 2 - 8, D / 2 - 2, 16, 5, 2.5); ctx.fill(); ctx.fillStyle = '#f4fbf6'; rounded(ctx, W / 2 - 8, D / 2 - 3, 16, 3.6, 1.8); ctx.fill(); }); } });
    build(pen, parts);
  },
};
/** The top of a bottle that stands in ice. */
function neck(ctx: Ctx, x: number, y: number, cap: string) {
  ctx.save(); ctx.shadowColor = GLOW; ctx.shadowBlur = 6; ctx.fillStyle = '#4fa83a'; ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.quadraticCurveTo(x - 4, y - 6, x - 1.8, y - 8); ctx.lineTo(x - 1.8, y - 13); ctx.lineTo(x + 1.8, y - 13); ctx.lineTo(x + 1.8, y - 8); ctx.quadraticCurveTo(x + 4, y - 6, x + 4, y); ctx.closePath(); ctx.fill(); ctx.restore();
  ctx.fillStyle = 'rgba(214,255,170,.9)'; ctx.fillRect(x - 1.1, y - 12.6, 1.1, 11); ctx.fillStyle = '#4a1a10'; rounded(ctx, x - 3, y - 16, 6, 3.8, 1); ctx.fill(); ctx.fillStyle = cap; rounded(ctx, x - 2.6, y - 15.8, 5.2, 2.8, 1); ctx.fill();
}
/** A whole one, its foot in the middle at the bottom. */
export const BOTTLE = { w: 20, h: 38 } as const;
export function bottle(ctx: Ctx) {
  const x = BOTTLE.w / 2, y = BOTTLE.h - 4; ctx.save(); ctx.shadowColor = GLOW; ctx.shadowBlur = 7; ctx.fillStyle = across(ctx, x - 5, x + 5, '#8ee05a', '#4fa83a', '#2c6e24'); ctx.beginPath(); ctx.moveTo(x - 5, y); ctx.lineTo(x - 5, y - 13); ctx.quadraticCurveTo(x - 5, y - 18, x - 2, y - 20); ctx.lineTo(x - 2, y - 27); ctx.lineTo(x + 2, y - 27); ctx.lineTo(x + 2, y - 20); ctx.quadraticCurveTo(x + 5, y - 18, x + 5, y - 13); ctx.lineTo(x + 5, y); ctx.closePath(); ctx.fill(); ctx.restore();
  ctx.strokeStyle = 'rgba(14,50,20,.8)'; ctx.lineWidth = 1; ctx.stroke(); ctx.fillStyle = '#f2f4e6'; ctx.fillRect(x - 5, y - 12, 10, 6); ctx.fillStyle = C.red; ctx.fillRect(x - 5, y - 9.6, 10, 1.6); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(x - 3.4, y - 18, 1.3, 16); ctx.fillStyle = '#d9a42a'; ctx.fillRect(x - 2.8, y - 30, 5.6, 3.2);
}

// ---------- the armchair ----------

/** How high one sits in it, how far its back goes over, and in how many pictures. */
export const ARMCHAIR = { z: 29, over: 0.3, steps: 8 } as const;
type Section = readonly (readonly [v: number, z: number])[];
/** Something with the same section all along it: from u0 to u1, the section in (v, z), round it from the front at the bottom, over the top, to the back. */
function along(pen: Pen, u0: number, u1: number, section: Section, [top, lit, shade]: Tones, edge = '#24100a') {
  const face = (pts: (readonly [number, number])[], col: string) => { let area = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; area += p[0] * q[1] - q[0] * p[1]; }); return { area, pts, col }; };
  const n = section.length, tone = (side: 'front' | 'back' | 'left' | 'right') => (pen.looks(side) === 0 ? lit : shade);
  const faces = section.map(([v, z], i) => { const [b, y] = section[(i + 1) % n], up = Math.abs(b - v) * FT > Math.abs(y - z) && z + y > 0, side = y > z ? 'front' : 'back'; return face([pen.P(u0, v, z), pen.P(u1, v, z), pen.P(u1, b, y), pen.P(u0, b, y)], up ? top : tone(side)); });
  faces.push(face(section.map(([v, z]) => pen.P(u1, v, z)).reverse(), tone('right')), face(section.map(([v, z]) => pen.P(u0, v, z)), tone('left')));
  for (const f of faces) if (f.area < -0.5) {
    const ys = f.pts.map(q => q[1]);
    pen.fill(f.pts, down(pen.ctx, Math.min(...ys), Math.max(...ys), top, f.col, shade), edge, 0.75);
  }
}
const HIDE: Tones = ['#bf5036', '#92271f', '#501314'];
const BRONZE: Tones = ['#542508', '#c88730', '#fff0a5'];

// The padding is painted in the plane of each panel, including the moving back.
function cushion(ctx: Ctx, x: number, y: number, w: number, h: number, radius: number) {
  ctx.save();
  rounded(ctx, x, y, w, h, radius);
  ctx.fillStyle = across(ctx, x, x + w, '#501018', '#ba4131', '#96271f', '#741b19', '#440e12'); ctx.fill();
  ctx.clip();
  ctx.fillStyle = down(ctx, y, y + h, '#ffbf8170', '#ffb78008', '#32070b00', '#30030bad'); ctx.fillRect(x, y, w, h);
  const r = rng(257);
  for (let i = 0; i < w * h / 8; i++) {
    ctx.fillStyle = i % 2 ? '#ffe5a825' : '#2f091031';
    ctx.fillRect(x + w * r(), y + h * r(), 0.7, 0.45);
  }
  ctx.strokeStyle = '#f6b677'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
}
/** `over` in looks: what is in front of whoever sits there. The number after it, or alone: how far it leans. */
export const armchair: Art = {
  tall: 108,
  draw(pen, look) {
    const only = look.startsWith('over'), k = Number(look.replace('over', '')) / ARMCHAIR.steps || 0, lean = ARMCHAIR.over * k, foot = 0.08 * k;
    const a = 0.13, b = 0.87, arm = 0.15, seat = ARMCHAIR.z;
    const back = (): Part => ({ at: [a, 0.1, seat - 6, b, 0.34, 100], paint: (p) => {
      // It goes over about its foot: further back at the top, and a little lower.
      const at = (v: number, z: number): [number, number] => { const h = (z - 20) / FT; return [v - Math.sin(lean) * h, 20 + (z - 20) * Math.cos(lean) + (v - 0.2) * FT * Math.sin(lean)]; };
      along(p, a + 0.04, b - 0.04, [at(0.31, 20), at(0.33, 60), at(0.29, 81), at(0.25, 84), at(0.18, 85), at(0.14, 82), at(0.1, 60), at(0.12, 20)], HIDE);
      const front = p.sees('front'), v = front ? 0.30 : 0.115, { ctx } = p;
      const o = p.P(0.18, ...at(v, 87)), x = p.P(0.82, ...at(v, 87)), y = p.P(0.18, ...at(front ? 0.33 : v, 26));
      ctx.save();
      ctx.transform((x[0] - o[0]) / 45, (x[1] - o[1]) / 45, (y[0] - o[0]) / 61, (y[1] - o[1]) / 61, ...o);
      if (front) {
        for (let n = 0; n < 3; n++) cushion(ctx, n * 15, 14, 15, 47, 5);
        cushion(ctx, -1, -5, 47, 24, 10);
        dot(ctx, 22.5, 7, 7, 7, '#54131a'); trefoil(ctx, 22.5, 7, 5.7, '#ffcf68');
      } else {
        cushion(ctx, 0, -4, 45, 63, 9);
        ctx.strokeStyle = '#ffc6858c'; ctx.lineWidth = 0.8;
        rounded(ctx, 4, 0, 37, 55, 7); ctx.stroke();
        for (let i = 0; i <= 8; i++) rivet(ctx, 2.5 + 5 * i, 61, 1.4, '#e6bc6a');
      }
      ctx.restore();
    } });
    const side = (right: boolean): Part => { const u0 = right ? b - arm + 0.03 : a - 0.03, u1 = u0 + arm; return { at: [u0, 0.14, 8, u1, 0.88, 47], paint: (p) => {
      along(p, u0, u1, [[0.86, 9], [0.9, 36], [0.88, 46], [0.8, 49], [0.22, 49], [0.14, 44], [0.14, 9]], HIDE);
      const outside = right ? 'right' : 'left';
      if (p.sees(outside)) {
        const u = right ? u1 : u0;
        p.side([u0, 0.16, 10, u1, 0.86, 40], outside, (ctx, w, h) => {
          rounded(ctx, 0, 0, w, h, 5);
          ctx.fillStyle = down(ctx, 0, h, '#401711', '#994524', '#743319', '#391611'); ctx.fill();
          ctx.strokeStyle = '#e19951'; ctx.lineWidth = 1; ctx.stroke(); ctx.clip();
          for (let i = 0; i < h; i += 2.1) {
            ctx.strokeStyle = i % 3 < 1 ? '#ffb55433' : '#260e0d55';
            ctx.beginPath(); ctx.moveTo(0, i); ctx.quadraticCurveTo(18, i + Math.sin(i) * 5, w, i - 1); ctx.stroke();
          }
        });
        if (right) {
          dot(p.ctx, ...p.P(u, 0.68, 20), 4, 4, '#38120a');
          p.bar([[u, 0.68, 20], [u, 0.45 + 0.24 * k, 31 + 3 * k]], 2.3, BRONZE);
          rivet(p.ctx, ...p.P(u, 0.45 + 0.24 * k, 31 + 3 * k), 2.7, '#ffd575');
        }
      }
      p.top([u0, 0.19, 0, u1, 0.87, 0], 49, (ctx, w, h) => cushion(ctx, 0, 0, w, h, 5));
      p.side([u0, 0.15, 10, u1, 0.89, 46], 'front', (ctx, w, h) => cushion(ctx, 0, 0, w, h, 4));
      if (p.sees('front')) for (const z of [14, 20, 26, 32]) rivet(p.ctx, ...p.P((u0 + u1) / 2, 0.885, z), 1.3, '#e6bc6a');
      p.ctx.strokeStyle = 'rgba(255,206,160,.4)'; p.ctx.lineWidth = 1.4; p.ctx.beginPath(); p.ctx.moveTo(...p.P((u0 + u1) / 2, 0.8, 49)); p.ctx.lineTo(...p.P((u0 + u1) / 2, 0.24, 49)); p.ctx.stroke();
    } }; };
    // The arm nearer to us, and from behind its back, come in front of whoever sits there.
    const right = pen.turn === 0 || pen.turn === 3, away = pen.turn > 1, all = (...parts: Part[]) => { for (const p of parts) p.paint(pen); };
    if (only) { all(side(right), ...(away ? [back()] : [])); return; }
    pen.shadow([0.12, 0.12, 0, 0.9, 0.92, 0], 0.5);
    all(
      { at: [a, 0.14, 0, b, 0.86, 8], paint: (p) => { for (let i = 0; i < 5; i++) {
          const t = i * Math.PI * 0.4;
          p.bar([[0.5, 0.5, 6], [0.5 + 0.48 * Math.cos(t), 0.5 + 0.48 * Math.sin(t), 3]], 5, BRONZE);
        }
        p.bar([[0.5, 0.5, 4], [0.5, 0.5, 13]], 13, BRONZE); } },
      ...(away ? [] : [back()]), side(!right),
      { at: [a + arm - 0.03, 0.24, 8, b - arm + 0.03, 0.9, seat], paint: (p) => {
        along(p, a + arm - 0.03, b - arm + 0.03, [[0.88, 8], [0.88 + foot, 20], [0.86, 21], [0.3, 21], [0.3, 8]], HIDE); // (its front comes up with whoever leans back)
        along(p, a + arm - 0.02, b - arm + 0.02, [[0.88 + foot, 20], [0.91 + foot, 26 + k * 3], [0.86, seat + k * 2], [0.3, seat - k * 2], [0.3, 20]], HIDE);
        const o = p.P(0.24, 0.3, seat - 2 * k), x = p.P(0.76, 0.3, seat - 2 * k), y = p.P(0.24, 0.86, seat + 2 * k);
        p.ctx.save(); p.ctx.transform((x[0] - o[0]) / 36, (x[1] - o[1]) / 36, (y[0] - o[0]) / 39, (y[1] - o[1]) / 39, ...o);
        cushion(p.ctx, 0, 0, 36, 39, 5); p.ctx.restore();
      } },
      side(right), ...(away ? [back()] : []),
    );
  },
};
