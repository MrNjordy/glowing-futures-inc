// Packs the player character from the PVGames "Doomsday Character Creator Kit".
//
//   npm run character
//
// The kit (bought separately, never committed) is unzipped into assets/pvgames/chars/.
// Each layer is a 10000×10000 sheet: a 50×50 grid of 200×200 frames, 8 directions per
// animation (S, W, E, N, SW, NW, SE, NE). This script takes only the frames we use
// (walk + idle), crops them to the character, and writes one small sheet per layer plus
// a JSON description into assets/pvgames/chars/packed/ (also gitignored). The game
// recolours the layers at load time and stacks them.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const KIT = new URL('../assets/pvgames/chars/', import.meta.url).pathname;
const OUT = join(KIT, 'packed');
const NAME = 'employee';

// The outfit. Order = draw order (bottom first). The kit's own shadow layer (a black
// silhouette with a hard cast shadow) is not used: the game draws a soft one instead.
const SEX = 'Male';
const ROOT = join(KIT, 'Doomsday Character Creator Kit Pt 2', SEX);
const LAYERS = {
  base: 'Base/Apocalypse_2',
  bottoms: 'Bottoms/Apocalypse_2',
  tops: 'Tops/Apocalypse_1',
  hair: 'Hair/Apocalypse_8',
};
// Animations we use: first frame index in the kit (0-based) and frames per direction.
const ANIMS = { walk: { start: 0, per: 8 }, idle: { start: 128, per: 5 } };
const DIRS = ['S', 'W', 'E', 'N', 'SW', 'NW', 'SE', 'NE'];

const F = 200, GRID = 50;
const frames = []; // kit frame indices, in packed order
for (const a of Object.values(ANIMS)) for (let i = 0; i < a.per * DIRS.length; i++) frames.push(a.start + i);
const rows = Math.floor(Math.max(...frames) / GRID) + 1;

for (const [k, rel] of Object.entries(LAYERS))
  if (!existsSync(join(ROOT, rel, 'Spritesheet.png'))) {
    console.error(`Missing ${k}: ${join(ROOT, rel, 'Spritesheet.png')}\nUnzip both kit parts into assets/pvgames/chars/ first.`);
    process.exit(1);
  }

// Decode only the top rows of each sheet (all our frames live there), once per layer.
const raw = {};
for (const [k, rel] of Object.entries(LAYERS)) {
  raw[k] = await sharp(join(ROOT, rel, 'Spritesheet.png'), { limitInputPixels: false })
    .extract({ left: 0, top: 0, width: GRID * F, height: rows * F }).ensureAlpha().raw().toBuffer();
  console.log(`  read ${k}`);
}
const W = GRID * F;
const alphaAt = (buf, f, x, y) => buf[(((Math.floor(f / GRID) * F + y) * W) + (f % GRID) * F + x) * 4 + 3];

// One crop box that fits the character in every frame and layer.
let x0 = F, y0 = F, x1 = 0, y1 = 0;
for (const buf of Object.values(raw))
  for (const f of frames)
    for (let y = 0; y < F; y++) for (let x = 0; x < F; x++)
      if (alphaAt(buf, f, x, y) > 8) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1);
const fw = x1 - x0 + 2, fh = y1 - y0 + 2;

// Feet = bottom of the body in the first idle frame (facing south), centred on the soles.
let feet = 0;
for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) if (alphaAt(raw.base, ANIMS.idle.start, x, y) > 40) feet = Math.max(feet, y);
let sx = 0, n = 0;
for (let y = feet - 6; y <= feet; y++) for (let x = 0; x < F; x++) if (alphaAt(raw.base, ANIMS.idle.start, x, y) > 40) { sx += x; n++; }
const anchor = { x: Math.round(sx / n) - x0, y: feet - 2 - y0 };

const cols = 13, outRows = Math.ceil(frames.length / cols);
mkdirSync(OUT, { recursive: true });
for (const [k, buf] of Object.entries(raw)) {
  const sheet = Buffer.alloc(cols * fw * outRows * fh * 4);
  frames.forEach((f, i) => {
    const ox = (i % cols) * fw, oy = Math.floor(i / cols) * fh;
    for (let y = 0; y < fh && y0 + y < F; y++) {
      const src = (((Math.floor(f / GRID) * F + y0 + y) * W) + (f % GRID) * F + x0) * 4;
      const dst = ((oy + y) * cols * fw + ox) * 4;
      buf.copy(sheet, dst, src, src + Math.min(fw, F - x0) * 4);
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
const meta = { name: NAME, frameWidth: fw, frameHeight: fh, columns: cols, frames: frames.length, anchor, layers: Object.keys(LAYERS), anims };
writeFileSync(join(OUT, `${NAME}.json`), JSON.stringify(meta, null, 2) + '\n');
console.log(`${frames.length} frames of ${fw}×${fh} per layer -> assets/pvgames/chars/packed/ (anchor ${anchor.x},${anchor.y})`);
