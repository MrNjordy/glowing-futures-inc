// Draws the player as pixel art into public/sprites/ (our own art, committed).
//
//   npm run sprites
//
// Source: tools/player-ref.mjs (our reference figure, front / side / back, read pixel
// for pixel) and tools/player-hairdos.mjs (the hairdos, drawn in the same style).
// Five views are drawn, head, hair and body turning together:
//   S  the front view            SE front-¾: the front turned a pixel toward the side
//   E  the side view             NE back-¾:  the back turned a pixel the other way
//   N  the back view
// The game flips SE, E and NE for SW, W and NW. Each view gets an idle (with a blink
// where there are eyes) and a 4-frame walk (bob, stride, arm swing).
// The figure is split into a bald body and one hair layer per hairdo, and written as:
//   player-body.png   30 frames: 6 per view (idle ×2, walk ×4), views S SE E NE N
//   player-hair.png   the same 30 frames, one row per hairdo
//   player.json       frame size, anchor, views, hairdos, palette groups
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { HAIR, HAIR_MID, PALETTE, REF, SKIN, SKIN_MID } from './player-ref.mjs';
import { HAIRDOS as CUTS } from './player-hairdos.mjs';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'sprites');
const HAIRDOS = Object.keys(CUTS);
const W = 20, H = 28;                   // the figure
const TOP = 2;                          // rows of hair allowed above the head
const FW = 24, FH = 32, OX = 2, OY = 3; // the frame: room for tall hair, the bob and the stride
const PER = 6;                          // frames per view

const blank = () => Array(W).fill('.');
const clone = (g) => g.map((r) => r.slice());

// ---- whole figures: grids of TOP + H rows (index 0 is row -2) ----
/** The figure seen from `view` with hairdo `name`: its head rows over the reference body. */
function figure(view, name) {
  const cut = CUTS[name][view];
  return [-2, -1, ...Array.from({ length: H }, (_, y) => y)].map((y) => {
    const r = cut[y] ?? (y >= 0 ? REF[view][y] : null);
    if (r && r.length !== W) throw new Error(`${name} ${view} row ${y} is ${r.length} wide`);
    return r ? r.split('') : blank();
  });
}

/**
 * Turns a figure a little: in each row from the crown to the hands, everything between
 * the outer outlines slides one pixel (dir -1 left, +1 right). The near cheek, arm and
 * hair narrow, the far side widens, and eyes, nose, collar and badge move toward the turn.
 */
function turn(fig, dir) {
  const g = clone(fig);
  for (let y = 3; y <= 22; y++) {
    const row = fig[y + TOP], lo = row.indexOf('a'), hi = row.lastIndexOf('a');
    if (lo < 0 || hi - lo < 4) continue;
    const r = g[y + TOP];
    if (dir < 0) for (let x = lo + 1; x <= hi - 2; x++) r[x] = row[x + 1];
    else for (let x = hi - 1; x >= lo + 2; x--) r[x] = row[x - 1];
  }
  return g;
}

/** Drawn views, each facing left or at us; `mirror` stores it facing right. */
const VIEWS = [
  { name: 'S', fig: (n) => figure('front', n), mirror: false, walk: 'front' },
  { name: 'SE', fig: (n) => turn(figure('front', n), -1), mirror: true, walk: 'front' },
  { name: 'E', fig: (n) => figure('side', n), mirror: true, walk: 'side' },
  { name: 'NE', fig: (n) => turn(figure('back', n), +1), mirror: true, walk: 'front' },
  { name: 'N', fig: (n) => figure('back', n), mirror: false, walk: 'front' },
];

/** Splits one view's figures (one per hairdo) into a bald body and hair layers. */
function split(figs) {
  // The bald body: only what every hairdo covers, in its most common non-hair colour.
  const base = Array.from({ length: H }, () => blank());
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const px = figs.map((f) => f[y + TOP][x]);
    if (px.includes('.')) continue;
    const counts = {};
    for (const p of px) if (!HAIR.includes(p)) counts[p] = (counts[p] || 0) + 1;
    const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    base[y][x] = best ? best[0] : 'g'; // under the hair, plain skin
  }
  // Each hair layer is whatever its figure has that the bald body doesn't.
  const hair = figs.map((f) => f.map((r, i) => r.map((p, x) => {
    const b = i >= TOP ? base[i - TOP][x] : '.';
    return p !== '.' && p !== b ? p : '.';
  })));
  return { base, hair };
}

// ---- animation (on the bald body; grids padded with one row on top for the bob) ----
const pad = (g) => [blank(), ...clone(g)];
const put = (g, y, x0, s) => { for (let i = 0; i < s.length; i++) if (s[i] !== ' ') g[y + 1][x0 + i] = s[i]; };

// Legs, figure rows 24-27, columns 4-15.
const LEGS = {
  // profile: 'o' is the near leg, 'r' the far one
  side: {
    stand: ['...aoorra...', '...assaaa...', '...assaa....', '....aaa.....'],
    a: ['..aooaarra..', '.assa..ara..', '.assa..aaa..', '..aa........'], // near foot forward
    b: ['...aoaoorra.', '..aara.assa.', '..aaa..assa.', '........aa..'], // far foot forward
  },
  // facing us or away: each foot lifts in turn
  front: {
    stand: ['..aooaarra..', '..assaassa..', '..asa..asa..', '...a....a...'],
    a: ['..assaarra..', '..asaaassa..', '...a...asa..', '........a...'], // left foot up
    b: ['..aooaassa..', '..assaaasa..', '..asa...a...', '...a........'], // right foot up
  },
};

// In profile the near hand (rows 22-23, columns 9-10) swings ±1.
function swingHand(g, dx) {
  put(g, 22, 8, 'rrrr'); put(g, 23, 8, 'oorr');
  put(g, 22, 9 + dx, 'fg'); put(g, 23, 9 + dx, 'gg');
}
/**
 * Facing us or away, the hands (the skin at each end of row 22) swing a pixel: the
 * arm going back lifts its hand, the arm coming forward drops it. `left` is +1 when the
 * left hand drops, -1 when it lifts.
 */
function swingArms(g, base, left) {
  const row = base[22], runs = [];
  for (let x = 0; x < W; x++) if (SKIN.includes(row[x]) && !(x > 0 && SKIN.includes(row[x - 1]))) runs.push([x]);
  for (const r of runs) { let x = r[0]; while (x + 1 < W && SKIN.includes(row[x + 1])) x++; r.push(x); }
  if (runs.length < 2) return;
  const set = (y, x, p) => { g[y + 1][x] = p; };
  [[runs[0], left], [runs[runs.length - 1], -left]].forEach(([[x0, x1], dir]) => {
    for (let x = x0; x <= x1; x++) {
      if (dir < 0) { // back: hand up a row, outline under it, nothing below that
        set(21, x, row[x]); set(22, x, 'a'); set(23, x, '.');
      } else {       // forward: hand down a row, sleeve where it was, outline under it
        set(23, x, row[x]); set(22, x, base[21][x]); set(24, x, 'a');
      }
    }
  });
}
/** Eyes close to their lower row: any eye pixel sitting on another eye pixel becomes skin. */
function blink(g, base) {
  for (let y = 8; y <= 14; y++) for (let x = 0; x < W; x++) {
    if ('ij'.includes(base[y][x]) && base[y + 1][x] === 'j') g[y + 1][x] = x < W / 2 ? 'f' : 'g';
  }
}
/** Passing step: rows 0-23 rise a pixel; the top of the legs stretches to meet them. */
function rise(g, base) {
  for (let y = 0; y <= 23; y++) g[y] = g[y + 1];
  g[24] = base[24].slice();
}
// [legs, hand swing, rises] for the 4 walk frames
const WALK = [['a', 1, false], ['stand', 0, true], ['b', -1, false], ['stand', 0, true]];
const RISES = [false, false, ...WALK.map((w) => w[2])];

/** The frames of one view: idle, idle with a blink, walk ×4. */
function frames(base, kind) {
  const idle = pad(base), shut = pad(base);
  blink(shut, base);
  return [idle, shut, ...WALK.map(([legs, hand, up]) => {
    const g = pad(base);
    if (kind === 'side') swingHand(g, hand);
    if (up) rise(g, base);
    LEGS[kind][legs].forEach((row, i) => put(g, 24 + i, 4, row));
    if (kind === 'front' && !up) swingArms(g, base, legs === 'a' ? -1 : 1); // left foot up: left arm back
    return g;
  })];
}

// ---- paint ----
const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const sheet = (cols, rows) => ({ cols, rows, data: Buffer.alloc(cols * FW * rows * FH * 4) });
/** Paint grid `g` into a frame; grid index 0 is figure row `top`. */
function blit(sh, col, row, g, mirror, top) {
  const stride = sh.cols * FW;
  g.forEach((r, y) => r.forEach((p, x) => {
    if (p === '.') return;
    const fx = mirror ? FW - 1 - (OX + x) : OX + x;
    const fy = OY + top + y;
    const i = ((row * FH + fy) * stride + col * FW + fx) * 4;
    const [R, G, B] = rgb(PALETTE[p]);
    sh.data[i] = R; sh.data[i + 1] = G; sh.data[i + 2] = B; sh.data[i + 3] = 255;
  }));
}
const save = (sh, file) => sharp(sh.data, { raw: { width: sh.cols * FW, height: sh.rows * FH, channels: 4 } }).png().toFile(join(OUT, file));

mkdirSync(OUT, { recursive: true });
const cols = VIEWS.length * PER;
const body = sheet(cols, 1), hair = sheet(cols, HAIRDOS.length);
const blinks = {};
VIEWS.forEach((v, vi) => {
  const { base, hair: layers } = split(HAIRDOS.map(v.fig));
  blinks[v.name] = base.some((r) => r.includes('j'));
  frames(base, v.walk).forEach((g, i) => blit(body, vi * PER + i, 0, g, v.mirror, -1)); // padded: starts at row -1
  // Hair rides on the head, rising with it on the passing steps.
  layers.forEach((hg, hi) => RISES.forEach((up, i) => blit(hair, vi * PER + i, hi, hg, v.mirror, up ? -TOP - 1 : -TOP)));
});
await save(body, 'player-body.png');
await save(hair, 'player-hair.png');

const hexes = (letters) => [...letters].map((l) => PALETTE[l]);
writeFileSync(join(OUT, 'player.json'), JSON.stringify({
  frameWidth: FW, frameHeight: FH,
  anchor: { x: FW / 2, y: OY + H - 1 }, // the bottom of the shoes
  views: VIEWS.map((v) => v.name), perView: PER, idle: [0, 1], walk: [2, 3, 4, 5], blinks,
  hairdos: HAIRDOS, defaultHair: 'mop',
  skin: hexes(SKIN), hair: hexes(HAIR), skinMid: PALETTE[SKIN_MID], hairMid: PALETTE[HAIR_MID],
}, null, 1) + '\n');
console.log(`player sprites: ${cols} frames of ${FW}×${FH}, ${VIEWS.length} views, ${HAIRDOS.length} hairdos -> public/sprites/`);
