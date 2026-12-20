import { useLocalArt } from './localArt';
import Phaser from 'phaser';
import { C } from './decor';

// The player character, packed from the PVGames Doomsday Character Creator Kit by
// tools/character.mjs into assets/pvgames/chars/packed/ (gitignored). Each layer is
// recoloured here at load time and the layers are stacked into one sprite sheet.
const DIR = 'assets/pvgames/chars/packed/';
export const DIRS = ['S', 'W', 'E', 'N', 'SW', 'NW', 'SE', 'NE'] as const;
export type Dir = (typeof DIRS)[number];

type Meta = {
  name: string; frameWidth: number; frameHeight: number; columns: number; frames: number;
  anchor: { x: number; y: number }; layers: string[];
  anims: Record<'walk' | 'idle', Record<Dir, number[]>>;
};

export function preloadCharacter(scene: Phaser.Scene) {
  if (!useLocalArt) return; // preview the no-pack fallback
  scene.load.json('charMeta', DIR + 'employee.json');
  scene.load.on('filecomplete-json-charMeta', (_k: string, _t: string, meta: Meta) => {
    for (const l of meta.layers) scene.load.image('char-' + l, DIR + `${meta.name}-${l}.png`);
  });
}

type RGB = [number, number, number];
const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const TEAL: RGB[] = [hex('#0c2622'), hex('#1b5048'), hex('#2f7a6c'), hex('#7fbfae')];
const GOLD: RGB[] = [hex('#6a4210'), hex('#c07f1e'), hex(C.gold), hex('#ffe0a0')];
function ramp(stops: RGB[], t: number): RGB {
  const x = Phaser.Math.Clamp(t, 0, 1) * (stops.length - 1.001), i = Math.floor(x), f = x - i;
  return [0, 1, 2].map((j) => stops[i][j] + (stops[i + 1][j] - stops[i][j]) * f) as RGB;
}

/** Recolour each layer, stack them, and register the sheet and its animations. Null if the pack is missing. */
export function buildCharacter(scene: Phaser.Scene): Meta | null {
  const meta = scene.cache.json.get('charMeta') as Meta | undefined;
  if (!meta || !meta.layers.every((l) => scene.textures.exists('char-' + l))) return null;
  const { frameWidth: fw, frameHeight: fh, anchor } = meta;
  const first = scene.textures.get('char-' + meta.layers[0]).getSourceImage() as HTMLImageElement;
  const out = document.createElement('canvas');
  out.width = first.width; out.height = first.height;
  const octx = out.getContext('2d')!;

  for (const layer of meta.layers) {
    const src = scene.textures.get('char-' + layer).getSourceImage() as HTMLImageElement;
    const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(src, 0, 0);
    const img = ctx.getImageData(0, 0, c.width, c.height), d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const lum = 0.3 * r + 0.59 * g + 0.11 * b;
      const max = Math.max(r, g, b), min = Math.min(r, g, b), sat = max ? (max - min) / max : 0;
      let col: RGB | null = null;
      if (layer === 'tops') {
        // The orange vest straps become gold trim; everything else is jumpsuit teal.
        col = sat > 0.38 && r > g && g > b ? ramp(GOLD, lum / 170) : ramp(TEAL, lum / 95);
      } else if (layer === 'bottoms') {
        const p = i / 4, y = Math.floor(p / c.width) % fh;
        col = y > anchor.y - 13 ? [lum * 0.55, lum * 0.5, lum * 0.45] : ramp(TEAL, lum / 95); // keep the boots dark
      } else if (layer === 'hair') {
        col = [lum * 0.78, lum * 0.5, lum * 0.3]; // chestnut, from the kit's greyscale hair
      }
      if (col) { d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; }
    }
    ctx.putImageData(img, 0, 0);
    octx.drawImage(c, 0, 0);
  }

  if (scene.textures.exists('employee')) scene.textures.remove('employee');
  const tex = scene.textures.addCanvas('employee', out)!;
  for (let i = 0; i < meta.frames; i++) tex.add(i, 0, (i % meta.columns) * fw, Math.floor(i / meta.columns) * fh, fw, fh);
  for (const d of DIRS) {
    scene.anims.create({ key: `walk-${d}`, frames: meta.anims.walk[d].map((frame) => ({ key: 'employee', frame })), frameRate: 13, repeat: -1 });
    scene.anims.create({ key: `idle-${d}`, frames: meta.anims.idle[d].map((frame) => ({ key: 'employee', frame })), frameRate: 5, repeat: -1 });
  }
  return meta;
}

/** Which of the 8 facings a screen-space movement vector points to. */
export function facing(dx: number, dy: number): Dir {
  const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)); // 0 = east, 2 = south (screen y grows down)
  return (['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'] as const)[(a + 8) % 8];
}
