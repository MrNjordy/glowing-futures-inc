// Experiment: a bobblehead "dweller" built from the PVGames Doomsday Character Creator Kit.
//
//   npm run dweller
//
// Like tools/character.mjs it reads the kit (bought separately, never committed) from
// assets/pvgames/chars/ and writes small sheets into assets/pvgames/chars/packed/
// (gitignored). On top of that, per frame:
//   - finds the neck (the narrowest row under the head, at a fixed place on the head per
//     direction so it never jitters) and scales the head and hair up from that point, so
//     the bigger head stays on the neck in every frame and direction; the original head
//     stays underneath on the body layer, so there is no seam at the cut;
//   - for the directions facing us (S, SE, SW), trims the kit's fringe back off the
//     forehead (a pompadour) and draws a bottle-cap badge on the chest, as an overlay
//     layer so the load-time recolour leaves it alone. The face is the kit's own.
// Two head sizes are packed, for comparing: dweller-13 (1.3×) and dweller-18 (1.8×).
// HEADS=1.3,2 npm run dweller packs others. A third, `hybrid`, has no head at all: its
// body is made shorter and chunkier (closer to the round-headed toon), and the game puts
// a toon head with a face on its neck (src/toon.ts). Each gets its layers (body, bottoms, tops,
// head, hair, badge) and a JSON description.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const KIT = new URL('../assets/pvgames/chars/', import.meta.url).pathname;
const OUT = join(KIT, 'packed');
const ROOT = join(KIT, 'Doomsday Character Creator Kit Pt 2', 'Male');
const SRC = {
  base: 'Base/Apocalypse_2', bottoms: 'Bottoms/Apocalypse_2', tops: 'Tops/Apocalypse_1',
  hair: 'Hair/Apocalypse_2', // swept-back volume: a pompadour once it's dark
  suit: 'Tops/Apocalypse_6', // the hybrid's: a one-piece coverall, sleeves and legs (its hood is cut off)
};
const ANIMS = { walk: { start: 0, per: 8 }, idle: { start: 128, per: 5 } };
const DIRS = ['S', 'W', 'E', 'N', 'SW', 'NW', 'SE', 'NE'];
const FRONT = new Set(['S', 'SE', 'SW']);
const HEADS = (process.env.HEADS ?? '1.3,1.8').split(',').map(Number);
let HEAD = HEADS[0];

const F = 200, GRID = 50, PAD = 14; // work in 200×200 kit frames with room above for the bigger head

// ---- read ----
const list = []; // { kit frame, dir }
for (const a of Object.values(ANIMS)) DIRS.forEach((d, di) => { for (let j = 0; j < a.per; j++) list.push({ f: a.start + di * a.per + j, dir: d }); });
const rows = Math.floor(Math.max(...list.map((l) => l.f)) / GRID) + 1;
for (const [k, rel] of Object.entries(SRC))
  if (!existsSync(join(ROOT, rel, 'Spritesheet.png'))) {
    console.error(`Missing ${k}: unzip both kit parts into assets/pvgames/chars/ first.`); process.exit(1);
  }
const sheets = {};
for (const [k, rel] of Object.entries(SRC))
  sheets[k] = await sharp(join(ROOT, rel, 'Spritesheet.png'), { limitInputPixels: false })
    .extract({ left: 0, top: 0, width: GRID * F, height: rows * F }).ensureAlpha().raw().toBuffer();
const SW = GRID * F;

// A frame is an RGBA Uint8ClampedArray of FW×FH (the kit frame plus PAD on top and sides).
const FW = F + 2 * PAD, FH = F + PAD;
const blank = () => new Uint8ClampedArray(FW * FH * 4);
function grab(k, f) {
  const out = blank(), buf = sheets[k], gx = (f % GRID) * F, gy = Math.floor(f / GRID) * F;
  for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) {
    const s = ((gy + y) * SW + gx + x) * 4, d = ((y + PAD) * FW + x + PAD) * 4;
    for (let c = 0; c < 4; c++) out[d + c] = buf[s + c];
  }
  return out;
}
const A = (img, x, y) => (x < 0 || y < 0 || x >= FW || y >= FH ? 0 : img[(y * FW + x) * 4 + 3]);

// ---- the bobblehead ----
/** Head: top row and centre of the base layer's top 6 rows. */
function headOf(base) {
  let top = FH;
  for (let y = 0; y < FH && top === FH; y++) for (let x = 0; x < FW; x++) if (A(base, x, y) > 60) { top = y; break; }
  let sx = 0, n = 0;
  for (let y = top; y < top + 6; y++) for (let x = 0; x < FW; x++) if (A(base, x, y) > 60) { sx += x; n++; }
  return { top, x: sx / n };
}
/** The run of opaque pixels on row y that contains x (or the nearest one). */
function runAt(img, x, y) {
  x = Math.round(x);
  if (A(img, x, y) <= 60) return null;
  let a = x, b = x;
  while (A(img, a - 1, y) > 60) a--;
  while (A(img, b + 1, y) > 60) b++;
  return { a, b, w: b - a + 1, c: (a + b) / 2 };
}
/** Neck: the narrowest row of the body under the head, and its centre. */
function neckOf(base) {
  const h = headOf(base);
  let best = null;
  let cx = h.x;
  for (let y = h.top + 10; y < h.top + 30; y++) {
    const r = runAt(base, cx, y);
    if (!r) continue;
    cx = r.c;
    if (!best || r.w < best.w) best = { w: r.w, y, x: r.c };
  }
  return { x: best.x, y: best.y + 1, top: h.top, hx: h.x };
}
/** Pixels above the neck joined to the head (so a raised hand stays on the body). */
function headMask(base, neck) {
  const m = new Uint8Array(FW * FH), stack = [[Math.round(neck.hx), neck.top]];
  while (stack.length) {
    const [x, y] = stack.pop();
    if (x < 0 || y < 0 || x >= FW || y >= neck.y || m[y * FW + x] || A(base, x, y) <= 8) continue;
    m[y * FW + x] = 1;
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  return m;
}
const masked = (img, m, keep) => { const out = blank(); for (let i = 0; i < FW * FH; i++) if (!!m[i] === keep) out.set(img.subarray(i * 4, i * 4 + 4), i * 4); return out; };

/** Bicubic (Catmull-Rom) sample of the rows above `cut`, premultiplied so edges stay
 *  clean; sharper than bilinear, so the bigger head keeps the kit's crisp painting. */
const cr = (t) => { t = Math.abs(t); return t < 1 ? 1.5 * t ** 3 - 2.5 * t ** 2 + 1 : t < 2 ? -0.5 * t ** 3 + 2.5 * t ** 2 - 4 * t + 2 : 0; };
function sample(img, x, y, cut) {
  const x0 = Math.floor(x), y0 = Math.floor(y), out = [0, 0, 0, 0];
  for (let j = -1; j <= 2; j++) {
    const py = y0 + j, wy = cr(y - py);
    if (py < 0 || py >= cut || !wy) continue;
    for (let i = -1; i <= 2; i++) {
      const px = x0 + i, w = wy * cr(x - px);
      if (px < 0 || px >= FW || !w) continue;
      const k = (py * FW + px) * 4, a = img[k + 3] / 255;
      out[0] += img[k] * a * w; out[1] += img[k + 1] * a * w; out[2] += img[k + 2] * a * w; out[3] += img[k + 3] * w;
    }
  }
  if (out[3] < 6) return [0, 0, 0, 0];
  const a = out[3] / 255;
  return [out[0] / a, out[1] / a, out[2] / a, out[3]];
}
/** The part of `img` above the neck, scaled HEAD× about the neck point, then sharpened
 *  a little (unsharp mask) to win back the crispness the upscale softens. */
function scaleHead(img, neck) {
  const out = blank();
  for (let y = 0; y < neck.y; y++) for (let x = 0; x < FW; x++) {
    const p = sample(img, neck.x + (x + 0.5 - neck.x) / HEAD - 0.5, neck.y + (y + 0.5 - neck.y) / HEAD - 0.5, neck.y);
    out.set(p, (y * FW + x) * 4);
  }
  const k = 0.25 * (HEAD - 1) / 0.3, sharp = out.slice();
  for (let y = 1; y < neck.y - 1; y++) for (let x = 1; x < FW - 1; x++) {
    const i = (y * FW + x) * 4;
    if (out[i + 3] < 200) continue;
    for (let c = 0; c < 3; c++) {
      let s = 0, n = 0;
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const j = ((y + dy) * FW + x + dx) * 4; if (out[j + 3] > 200) { s += out[j + c]; n++; } }
      if (n) sharp[i + c] = out[i + c] + k * (out[i + c] - s / n);
    }
  }
  return sharp;
}

// ---- the face: trim the fringe ----
const lum = (r, g, b) => 0.3 * r + 0.59 * g + 0.11 * b;
/**
 * The face, from the shape of the scaled head (not from the skin that shows, which the
 * kit's fringe hides): its top, chin and width, the face's centre turned toward where he
 * looks in the ¾ views, and the hairline. Below the hairline the hair is trimmed off the
 * face: a 1950s pompadour is swept up and back, the forehead shows.
 */
function faceOf(head, hair, neck, dir) {
  let top = -1;
  for (let y = 0; y < neck.y && top < 0; y++) for (let x = 0; x < FW; x++) if (head[(y * FW + x) * 4 + 3] > 120) { top = y; break; }
  const chin = neck.y - 2, H = chin - top, mid = Math.round(top + H * 0.55);
  let x0 = FW, x1 = 0;
  for (let x = 0; x < FW; x++) if (head[(mid * FW + x) * 4 + 3] > 120) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
  const w = x1 - x0, turn = dir === 'SE' ? 1 : dir === 'SW' ? -1 : 0;
  const cx = (x0 + x1) / 2 + turn * w * 0.17;
  const hairline = top + H * 0.36, half = w * (turn ? 0.36 : 0.42);
  for (let y = Math.floor(hairline); y < neck.y; y++) for (let x = 0; x < FW; x++) {
    const d = Math.abs(x - cx) / half, i = (y * FW + x) * 4;
    if (d >= 1) continue;
    const fade = Math.min(1, (y - hairline) / 2.5) * Math.min(1, (1 - d) * 4);
    hair[i + 3] *= 1 - fade;
  }
  return { top: Math.round(hairline), chin, x0: Math.round(cx - half), x1: Math.round(cx + half), cx, w, H, headTop: top, turn };
}
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const CAP = { rim: hex('#7a4a14'), gold: hex('#e89f36'), light: hex('#ffd06a') };
function px(img, x, y, rgb, a = 255) {
  x = Math.round(x); y = Math.round(y);
  if (x < 0 || y < 0 || x >= FW || y >= FH) return;
  const i = (y * FW + x) * 4; img[i] = rgb[0]; img[i + 1] = rgb[1]; img[i + 2] = rgb[2]; img[i + 3] = a;
}
/** Draws a pattern: rows of chars, '.' empty, keys from `pal`, top-left at (x, y). */
function stamp(img, x, y, rows, pal, flip = false) {
  rows.forEach((r, j) => [...r].forEach((ch, i) => {
    const c = pal[ch]; if (!c) return;
    px(img, x + (flip ? r.length - 1 - i : i), y + j, c[0], c[1] ?? 255);
  }));
}
const CAP_ART = ['.rgr.', 'rgygr', 'gyyyg', 'rgygr', '.rgr.'];
const CAPPAL = { r: [CAP.rim], g: [CAP.gold], y: [CAP.light] };
// The hybrid's, a size up so it reads at the normal zoom: a crimped edge round a bright face.
const CAP_BIG = ['.r.r.r.', 'rgggggr', '.gyyyg.', 'rgyyygr', '.gyyyg.', 'rgggggr', '.r.r.r.'];

// ---- build every frame ----
// The neck sits at a fixed place on the head, so per direction (and animation) it is
// taken as the head's position plus the most common offset: no jitter from one frame
// to the next where the measurement wobbles.
const loaded = list.map(({ f, dir }) => ({ f, dir, base: grab('base', f) }));
const measured = loaded.map((l) => neckOf(l.base));
const mode = (xs) => { const c = new Map(); for (const x of xs) c.set(x, (c.get(x) ?? 0) + 1); return [...c].sort((a, b) => b[1] - a[1])[0][0]; };
const groupOf = (i) => `${list[i].dir}:${list[i].f >= ANIMS.idle.start ? 'idle' : 'walk'}`;
const offs = {};
measured.forEach((n, i) => { (offs[groupOf(i)] ??= []).push(n); });
const fixed = Object.fromEntries(Object.entries(offs).map(([g, ns]) => [g, {
  dy: mode(ns.map((n) => n.y - n.top)), dx: mode(ns.map((n) => Math.round((n.x - n.hx) * 2) / 2)),
}]));

// The hybrid's proportions: a compact, friendly body rather than the kit's heroic one.
// Squashed toward the feet; shoulders and arms brought in toward the body's centre; the
// legs a little slimmer, and in the side and diagonal views (where a step shows as a
// sideways spread) pulled in more, for a shorter stride. Every factor is taken from fixed
// anchors (the feet row and centre of the first idle frame, the hip row), never per frame,
// so nothing jitters.
const SQUASH = 0.7, UPPER = 0.87, LEGS = 0.95, STRIDE = 0.8;
const ground = (() => {
  const i0 = loaded.findIndex((l) => l.f === ANIMS.idle.start), b = loaded[i0].base;
  let feet = 0; for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) if (A(b, x, y) > 40) feet = Math.max(feet, y);
  let sx = 0, n = 0; for (let y = feet - 6; y <= feet; y++) for (let x = 0; x < FW; x++) if (A(b, x, y) > 40) { sx += x; n++; }
  const neckY = measured[i0].top + fixed[groupOf(i0)].dy;
  return { y: feet + 1, x: sx / n, hip: neckY + (feet + 1 - neckY) * 0.45 };
})();
/** Width factor for a source row: the upper body's below the shoulders, easing into the legs' at the hip. */
function widthAt(y, dir) {
  const legs = dir === 'S' || dir === 'N' ? LEGS : LEGS * STRIDE;
  const t = Math.max(0, Math.min(1, (y - (ground.hip - 3)) / 8));
  return UPPER + (legs - UPPER) * t * t * (3 - 2 * t);
}
const reshapeXY = (x, y, dir) => ({ x: ground.x + (x - ground.x) * widthAt(y, dir), y: ground.y - (ground.y - y) * SQUASH });
function reshape(img, dir) {
  const out = blank();
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
    const sy = ground.y - (ground.y - (y + 0.5)) / SQUASH - 0.5;
    if (sy < -2) continue;
    const sx = ground.x + (x + 0.5 - ground.x) / widthAt(sy, dir) - 0.5;
    out.set(sample(img, sx, sy, FH), (y * FW + x) * 4);
  }
  return out;
}

/**
 * Where the jumpsuit's gold trim goes, as a mask (the game colours it, with the suit's own
 * shading): a belt at the waist and a zip down the front in the views facing us. The belt
 * only spans the torso, not the arms beside it. (The collar is drawn with the head.)
 */
function trimOf(suit, neck, dir) {
  const m = blank(), put = (x, y) => { if (A(suit, x, y) > 60) m.set([255, 255, 255, 255], (y * FW + x) * 4); };
  const zipX = neck.x + (dir === 'SE' ? 2 : dir === 'SW' ? -2 : 0);
  const waist = neck.y + Math.round((ground.y - neck.y) * 0.4);
  const band = (y0, rows) => {
    for (let y = y0; y < y0 + rows; y++) {
      const r = runAt(suit, zipX, y);
      if (r) for (let x = r.a; x <= r.b; x++) put(x, y);
    }
  };
  let top = neck.y;
  while (top < waist && !runAt(suit, zipX, top)) top++;
  band(waist, 3); // a belt thick enough to read at the normal zoom (the collar is on the game's head)
  if (FRONT.has(dir)) for (let y = top + 5; y < waist; y++) { put(Math.round(zipX), y); }
  return m;
}

const VARIANTS = [...HEADS.map((h) => ({ name: `dweller-${Math.round(h * 10)}`, head: h })), { name: 'hybrid', head: 0 }];
for (const V of VARIANTS) {
  const NAME = V.name, hybrid = !V.head;
  HEAD = V.head || 1;
  const out = { body: [], bottoms: [], tops: [], head: [], hair: [], badge: [], trim: [] };
  const neckLog = [];
  for (const [i, { f, dir, base }] of loaded.entries()) {
    const bottoms = grab('bottoms', f), tops = grab('tops', f), hair0 = grab('hair', f);
    const m = measured[i], o = fixed[groupOf(i)];
    let neck = { x: m.hx + o.dx, y: m.top + o.dy, top: m.top, hx: m.hx };
    const mask = headMask(base, neck);
    let head, hair, body = base, bot = bottoms, top = tops, trim = blank();
    if (hybrid) {
      // No head (the game adds the toon's); the coverall for a jumpsuit, without its hood;
      // all of it shorter and chunkier.
      head = blank(); hair = blank();
      const suit = grab('suit', f);
      for (let y = 0; y < neck.y; y++) suit.fill(0, y * FW * 4, (y + 1) * FW * 4);
      body = reshape(masked(base, mask, false), dir); bot = reshape(bottoms, dir); top = reshape(suit, dir);
      const n2 = reshapeXY(neck.x, neck.y, dir);
      neck = { ...neck, x: n2.x, y: Math.round(n2.y) };
      trim = trimOf(top, neck, dir);
    } else {
      head = scaleHead(masked(base, mask, true), neck); hair = scaleHead(hair0, neck);
    }
    const tops2 = top;
    const badge = blank();
    if (FRONT.has(dir)) {
      if (!hybrid) faceOf(head, hair, neck, dir);
      // Chest: on his left (our right when he faces us), a few rows under the collar.
      let x0 = FW, x1 = 0;
      const down = hybrid ? 8 : 9;
      for (let x = 0; x < FW; x++) if (A(tops2, x, neck.y + down) > 60) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
      const chest = { x: neck.x + (x1 - x0) * (dir === 'S' ? 0.24 : dir === 'SE' ? 0.3 : 0.12), y: neck.y + down };
      if (hybrid) stamp(badge, chest.x - 3, chest.y - 3, CAP_BIG, CAPPAL);
      else stamp(badge, chest.x - 2, chest.y - 2, CAP_ART, CAPPAL);
    }
    neckLog.push({ dir, f, neck });
    out.body.push(body); out.bottoms.push(bot); out.tops.push(top);
    out.head.push(head); out.hair.push(hair); out.badge.push(badge); out.trim.push(trim);
  }

  // One crop box for every frame and layer.
  let x0 = FW, y0 = FH, x1 = 0, y1 = 0;
  for (const frames of Object.values(out)) for (const img of frames)
    for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) if (img[(y * FW + x) * 4 + 3] > 8) {
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
    }
  x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1);
  const fw = x1 - x0 + 2, fh = y1 - y0 + 2, cols = 13, outRows = Math.ceil(list.length / cols);

  // Feet: bottom of the body in the first idle frame (facing south), centred on the soles.
  const idle0 = list.findIndex((l) => l.f === ANIMS.idle.start), b0 = out.body[idle0];
  let feet = 0; for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) if (A(b0, x, y) > 40) feet = Math.max(feet, y);
  let sx = 0, n = 0; for (let y = feet - 6; y <= feet; y++) for (let x = 0; x < FW; x++) if (A(b0, x, y) > 40) { sx += x; n++; }
  const anchor = { x: Math.round(sx / n) - x0, y: feet - 2 - y0 };

  mkdirSync(OUT, { recursive: true });
  for (const [k, frames] of Object.entries(out)) {
    if (hybrid ? k === 'head' || k === 'hair' : k === 'trim') continue;
    const sheet = Buffer.alloc(cols * fw * outRows * fh * 4);
    frames.forEach((img, i) => {
      const ox = (i % cols) * fw, oy = Math.floor(i / cols) * fh;
      for (let y = 0; y < fh && y0 + y < FH; y++) for (let x = 0; x < fw && x0 + x < FW; x++) {
        const s = ((y0 + y) * FW + x0 + x) * 4, d = ((oy + y) * cols * fw + ox + x) * 4;
        for (let c = 0; c < 4; c++) sheet[d + c] = Math.round(Math.max(0, Math.min(255, img[s + c])));
      }
    });
    await sharp(sheet, { raw: { width: cols * fw, height: outRows * fh, channels: 4 } }).png({ compressionLevel: 9 }).toFile(join(OUT, `${NAME}-${k}.png`));
  }
  const anims = {};
  let at = 0;
  for (const [name, a] of Object.entries(ANIMS)) {
    anims[name] = Object.fromEntries(DIRS.map((d, i) => [d, Array.from({ length: a.per }, (_, j) => at + i * a.per + j)]));
    at += a.per * DIRS.length;
  }
  // Where the top of the head (hair included) is, per frame, for emote bubbles (the
  // hybrid's is its neck: the game knows how tall the toon head on it is).
  const headTop = hybrid ? neckLog.map(({ neck }) => neck.y - y0) : out.hair.map((hair, i) => {
    for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) if (hair[(y * FW + x) * 4 + 3] > 60 || out.head[i][(y * FW + x) * 4 + 3] > 60) return y - y0;
    return 0;
  });
  const necks = neckLog.map(({ neck }) => ({ x: +(neck.x - x0).toFixed(1), y: neck.y - y0 }));
  writeFileSync(join(OUT, `${NAME}.json`), JSON.stringify({
    name: NAME, head: HEAD, frameWidth: fw, frameHeight: fh, columns: cols, frames: list.length, anchor,
    layers: hybrid ? ['body', 'bottoms', 'tops'] : ['body', 'bottoms', 'tops', 'head', 'hair'], overlays: ['badge'], anims, headTop, necks,
    ...(hybrid ? { masks: { tops: 'trim' } } : {}),
    toonHead: hybrid,
  }) + '\n');
  console.log(`${list.length} frames of ${fw}×${fh} -> assets/pvgames/chars/packed/${NAME}-* (anchor ${anchor.x},${anchor.y}, ${hybrid ? 'toon head' : `head ×${HEAD}`})`);
}
