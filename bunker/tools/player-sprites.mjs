// Draws the player as pixel art into public/sprites/ (our own art, committed).
//
//   npm run sprites
//
// Source: tools/player-ref.mjs, our reference figure read pixel for pixel. The
// script takes the hairdos in tools/player-hairdos.mjs, splits the figure into a
// bald body and one hair layer per hairdo, animates the body (idle with a blink,
// 4-frame walk with bob, stride and arm swing) and writes:
//   player-body.png   12 frames: SE idle ×2, SE walk ×4, NE idle ×2, NE walk ×4
//   player-hair.png   the same 12 frames, one row per hairdo
//   player.json       frame size, anchor, hairdos, palette groups
// SW and NW are the same frames flipped in the game.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { HAIR, HAIR_MID, PALETTE, REF, SKIN, SKIN_MID } from './player-ref.mjs';
import { HAIRDOS as CUTS } from './player-hairdos.mjs';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'sprites');
const HAIRDOS = Object.keys(CUTS);
const W = 20, H = 28;             // the figure
const FW = 24, FH = 32, OX = 2, OY = 3; // the frame: room for tall hair, the bob and the stride
const TOP = 2; // rows of hair allowed above the head

const grid = (rows) => rows.map((r) => r.split(''));
const clone = (g) => g.map((r) => r.slice());

// ---- split the figure into a bald body + one hair layer per hairdo ----
function split(view) {
  const blank = () => Array(W).fill('.');
  // Each hairdo as a whole figure: its head rows over the reference body, plus rows above.
  const figs = HAIRDOS.map((name) => {
    const cut = CUTS[name][view];
    const rows = [-2, -1, ...Array.from({ length: H }, (_, y) => y)].map((y) => {
      const r = cut[y] ?? (y >= 0 ? REF[view][y] : null);
      if (r && r.length !== W) throw new Error(`${name} ${view} row ${y} is ${r.length} wide`);
      return r ? r.split('') : blank();
    });
    return rows; // index 0 is row -2
  });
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
const side = split('side');
const back = split('back');

// The back-¾ view: the head from behind on the turned (side) body, gold collar at the back.
const backBase = [...clone(back.base).slice(0, 18), ...clone(side.base).slice(18)];
backBase[18] = '......annnnnna.......'.split('').slice(0, W);

// A small gold badge on the chest of the front-¾ view.
side.base[19][9] = 'q';

// ---- animation: everything is drawn facing left, then mirrored ----
// Frames are 29-row grids: one row of top padding so the bob can rise, so figure
// row y lives at index y + 1.
const pad = (g) => [Array(W).fill('.'), ...clone(g)];
const put = (g, y, x0, s) => { for (let i = 0; i < s.length; i++) if (s[i] !== ' ') g[y + 1][x0 + i] = s[i]; };

// Legs, figure rows 24-27, columns 4-15. 'o' is the near leg, 'r' the far one.
const LEGS = {
  stand: ['...aoorra...', '...assaaa...', '...assaa....', '....aaa.....'],
  near:  ['..aooaarra..', '.assa..ara..', '.assa..aaa..', '..aa........'], // near foot forward
  far:   ['...aoaoorra.', '..aara.assa.', '..aaa..assa.', '........aa..'], // far foot forward
};
const setLegs = (g, legs) => legs.forEach((row, i) => put(g, 24 + i, 4, row));

// The near hand sits on rows 22-23 at columns 9-10; swing it ±1.
function setHand(g, dx) {
  put(g, 22, 8, 'rrrr'); put(g, 23, 8, 'oorr');
  put(g, 22, 9 + dx, 'fg'); put(g, 23, 9 + dx, 'gg');
}
const blink = (g) => put(g, 11, 4, 'ff'); // the eye closes to its lower row
/** Passing step: rows 0-23 rise a pixel; the hips stretch down to meet the legs. */
function rise(g) {
  for (let y = 0; y <= 23; y++) g[y] = g[y + 1];
  g[24] = '.......aoorra.......'.split('');
}
// [legs, hand swing, rises] for the 4 walk frames
const WALK = [['near', 1, false], ['stand', 0, true], ['far', -1, false], ['stand', 0, true]];

/** The frames of one view: idle, idle with a blink, walk ×4. */
function frames(base, canBlink) {
  const idle = pad(base), shut = pad(base);
  if (canBlink) blink(shut);
  return [idle, shut, ...WALK.map(([legs, hand, up]) => {
    const g = pad(base);
    setHand(g, hand);
    if (up) rise(g);
    setLegs(g, LEGS[legs]);
    return g;
  })];
}
const RISES = [false, false, ...WALK.map((w) => w[2])];

// ---- paint ----
const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
function sheet(cols, rows) { return { cols, rows, data: Buffer.alloc(cols * FW * rows * FH * 4) }; }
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
const body = sheet(12, 1), hair = sheet(12, HAIRDOS.length);
const views = [{ base: side.base, hair: side.hair, blink: true }, { base: backBase, hair: back.hair, blink: false }];
views.forEach((v, vi) => {
  frames(v.base, v.blink).forEach((g, i) => blit(body, vi * 6 + i, 0, g, true, -1)); // padded: starts at row -1
  // Hair rides on the head, rising with it on the passing steps.
  v.hair.forEach((hg, hi) => RISES.forEach((up, i) => blit(hair, vi * 6 + i, hi, hg, true, up ? -TOP - 1 : -TOP)));
});
await save(body, 'player-body.png');
await save(hair, 'player-hair.png');

const hexes = (letters) => [...letters].map((l) => PALETTE[l]);
writeFileSync(join(OUT, 'player.json'), JSON.stringify({
  frameWidth: FW, frameHeight: FH,
  anchor: { x: FW / 2, y: OY + H - 1 }, // the bottom of the shoes
  views: ['SE', 'NE'], perView: 6, idle: [0, 1], walk: [2, 3, 4, 5],
  hairdos: HAIRDOS, defaultHair: 'mop',
  skin: hexes(SKIN), hair: hexes(HAIR), skinMid: PALETTE[SKIN_MID], hairMid: PALETTE[HAIR_MID],
}, null, 1) + '\n');
console.log(`player sprites: 12 frames of ${FW}×${FH}, ${HAIRDOS.length} hairdos -> public/sprites/`);
