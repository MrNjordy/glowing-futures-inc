import Phaser from 'phaser';

// Our pixel-art player (the "round-head family" style), drawn by tools/player-sprites.mjs
// into public/sprites/. Two views are drawn, front-¾ (SE) and back-¾ (NE); SW and NW
// are the same frames flipped. Hair is its own layer, and skin and hair colours are
// swapped at load time, so customising the player later is just new options.

export type Look = { hairdo?: string; hairColour?: string; skinColour?: string };
export type Facing = { front: boolean; right: boolean };

type Meta = {
  frameWidth: number; frameHeight: number; anchor: { x: number; y: number };
  views: ['SE', 'NE']; perView: number; idle: number[]; walk: number[];
  hairdos: string[]; defaultHair: string;
  skin: string[]; hair: string[]; skinMid: string; hairMid: string;
};

export const ART_HEIGHT = 28; // the figure, in art pixels

export function preloadPlayer(scene: Phaser.Scene) {
  scene.load.json('playerMeta', 'sprites/player.json');
  scene.load.image('playerBody', 'sprites/player-body.png');
  scene.load.image('playerHair', 'sprites/player-hair.png');
}

export function hairdos(scene: Phaser.Scene): string[] {
  return (scene.cache.json.get('playerMeta') as Meta | undefined)?.hairdos ?? [];
}

/** The look asked for in the URL: ?hair=quiff&hairColour=7a4a2a&skin=c68a5e */
export function lookFromUrl(): Look {
  const q = new URLSearchParams(location.search);
  const hex = (v: string | null) => (v && /^#?[0-9a-f]{6}$/i.test(v) ? '#' + v.replace('#', '') : undefined);
  return { hairdo: q.get('hair') ?? undefined, hairColour: hex(q.get('hairColour')), skinColour: hex(q.get('skin')) };
}

// ---- colour: keep each tone's lightness and saturation relative to the mid tone ----
type HSL = [number, number, number];
const toHSL = (hex: string): HSL => {
  const c = Phaser.Display.Color.HexStringToColor(hex);
  const o = Phaser.Display.Color.RGBToHSV(c.red, c.green, c.blue); // only for the hue
  const r = c.red / 255, g = c.green / 255, b = c.blue / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  const s = max === min ? 0 : (max - min) / (1 - Math.abs(2 * l - 1));
  return [o.h, s, l];
};
const fromHSL = ([h, s, l]: HSL): [number, number, number] => {
  const c = Phaser.Display.Color.HSLToColor(h, Phaser.Math.Clamp(s, 0, 1), Phaser.Math.Clamp(l, 0, 1));
  return [c.red, c.green, c.blue];
};
/** For each tone in `tones`, the same tone moved from `mid` onto `target`. */
function shift(tones: string[], mid: string, target: string): Map<number, [number, number, number]> {
  const m = toHSL(mid), t = toHSL(target), out = new Map<number, [number, number, number]>();
  for (const tone of tones) {
    const [, s, l] = toHSL(tone);
    out.set(parseInt(tone.slice(1), 16), fromHSL([t[0], t[1] * (m[1] ? s / m[1] : 1), t[2] + (l - m[2])]));
  }
  return out;
}

/**
 * Bakes one look into a texture `key` (body + chosen hair, recoloured) and makes its
 * animations `${key}-idle-SE`, `${key}-walk-SE`, `${key}-idle-NE`, `${key}-walk-NE`.
 * Returns null if the sprites didn't load.
 */
export function buildPlayer(scene: Phaser.Scene, key: string, look: Look = {}): Meta | null {
  const meta = scene.cache.json.get('playerMeta') as Meta | undefined;
  if (!meta || !scene.textures.exists('playerBody') || !scene.textures.exists('playerHair')) return null;
  const body = scene.textures.get('playerBody').getSourceImage() as HTMLImageElement;
  const hair = scene.textures.get('playerHair').getSourceImage() as HTMLImageElement;
  const row = Math.max(0, meta.hairdos.indexOf(look.hairdo ?? meta.defaultHair));
  const fh = meta.frameHeight;

  const c = document.createElement('canvas');
  c.width = body.width; c.height = body.height;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(body, 0, 0);
  ctx.drawImage(hair, 0, row * fh, hair.width, fh, 0, 0, hair.width, fh);

  const swaps = new Map<number, [number, number, number]>();
  if (look.skinColour) shift(meta.skin, meta.skinMid, look.skinColour).forEach((v, k) => swaps.set(k, v));
  if (look.hairColour) shift(meta.hair, meta.hairMid, look.hairColour).forEach((v, k) => swaps.set(k, v));
  if (swaps.size) {
    const img = ctx.getImageData(0, 0, c.width, c.height), d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const to = d[i + 3] && swaps.get((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
      if (to) { d[i] = to[0]; d[i + 1] = to[1]; d[i + 2] = to[2]; }
    }
    ctx.putImageData(img, 0, 0);
  }

  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.addCanvas(key, c)!;
  tex.setFilter(Phaser.Textures.FilterMode.NEAREST); // crisp pixels
  const n = c.width / meta.frameWidth;
  for (let i = 0; i < n; i++) tex.add(i, 0, i * meta.frameWidth, 0, meta.frameWidth, fh);

  meta.views.forEach((view, v) => {
    const at = (i: number) => v * meta.perView + i;
    const [open, shut] = meta.idle.map(at);
    // Idle: eyes open, then a quick blink. The back view has nothing to blink.
    scene.anims.create({
      key: `${key}-idle-${view}`, repeat: -1, frameRate: 10,
      frames: view === 'SE' ? [{ key, frame: open, duration: 2500 }, { key, frame: shut, duration: 40 }] : [{ key, frame: open }],
    });
    scene.anims.create({ key: `${key}-walk-${view}`, repeat: -1, frameRate: 8, frames: meta.walk.map((i) => ({ key, frame: at(i) })) });
  });
  return meta;
}

/**
 * Which drawn view a screen-space movement shows. Diagonals map straight on; the
 * straight directions keep whichever half of the last facing they share.
 */
export function faceToward(dx: number, dy: number, last: Facing): Facing {
  const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)); // 0 east, 2 south
  switch ((a + 8) % 8) {
    case 0: return { front: last.front, right: true };   // E
    case 1: return { front: true, right: true };         // SE
    case 2: return { front: true, right: last.right };   // S
    case 3: return { front: true, right: false };        // SW
    case 4: return { front: last.front, right: false };  // W
    case 5: return { front: false, right: false };       // NW
    case 6: return { front: false, right: last.right };  // N
    default: return { front: false, right: true };       // NE
  }
}

/** Plays the right animation; SW and NW are the SE and NE frames flipped. */
export function show(sprite: Phaser.GameObjects.Sprite, key: string, f: Facing, walking: boolean) {
  sprite.setFlipX(!f.right);
  sprite.play(`${key}-${walking ? 'walk' : 'idle'}-${f.front ? 'SE' : 'NE'}`, true);
}
