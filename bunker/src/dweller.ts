import { DIRS, EMOTES, type Dir, type Emote } from './actorTypes';
import { useLocalArt } from './localArt';
import { player } from './roster';
import { bodyKey, headKey, retain } from './appearance';
import {type Employee,paintSuit,atlasPath,widthOf,heightOf,paceOf,idleOf} from './employee';
import { tailor, shiftC } from './tailor'; import { studio, optionC, relaxed } from './polish';
import { castPass } from './polish';
import Phaser from 'phaser';
import { C } from './decor';
import { HEAD_VIEWS, MOODS, buildToonHead, paintHead } from './toon';
import { KEEP } from './draw';

// Experiment (A/B with our pixel player): a bobblehead "dweller" made from the PVGames
// Doomsday Character Creator Kit. tools/dweller.mjs packs it into
// assets/pvgames/chars/packed/ (gitignored) with the head and hair scaled 1.3× from the
// neck, the kit's own face kept, and a bottle-cap badge as an overlay. Two head sizes are
// packed: dweller-13 (1.3×) and dweller-18 (1.8×). Here the layers are
// recoloured (teal jumpsuit, gold trim, dark 1950s hair), stacked into one sheet, and
// given some personality: a bouncy walk, idle fidgets and emote bubbles.
const DIR = 'assets/pvgames/chars/packed/';
export { DIRS, EMOTES, type Dir, type Emote } from './actorTypes';
export const VARIANTS = ['dweller-13', 'dweller-18', 'hybrid'] as const;
export type Variant = (typeof VARIANTS)[number];

export type Meta = {
  employee?: Employee;
  shiftUniform?: boolean;
  name: string; head: number; frameWidth: number; frameHeight: number; columns: number; frames: number;
  anchor: { x: number; y: number }; layers: string[]; overlays: string[];
  anims: Record<'walk' | 'idle', Record<Dir, number[]>>; headTop: number[];
  mirror?: boolean; // W, SW, NW are drawn as E, SE, NE flipped
  necks?: { x: number; y: number }[];
  masks?: Record<string, string>; // per layer, a mask layer: the hybrid's gold trim on its suit
  toonHead?: boolean; // the hybrid: a headless kit body, the toon's head goes on its neck
};

function retainBody(scene: Phaser.Scene, key: string) {
  retain(scene, key, () => {
    for (const dir of DIRS) for (const mode of ['idle', 'walk']) {
      scene.anims.remove(key + '-' + mode + '-' + dir)?.destroy();
    }
    KEEP.delete(key);
    if (scene.textures.exists(key)) scene.textures.remove(key);
    if (scene.textures.exists(key + '-material')) scene.textures.remove(key + '-material');
  });
}

export function preloadEmployee(scene: Phaser.Scene, employee: Employee) {
  const key = bodyKey(employee);
  retainBody(scene, key);
  if (!scene.textures.exists(key) && !scene.textures.exists(key + '-material')) {
    scene.load.image(key + '-material', atlasPath(employee));
  }
}

export function preloadDweller(scene: Phaser.Scene) {
  if (player) preloadEmployee(scene, player);
  else if (optionC && !scene.textures.exists('shiftC')) {
    scene.load.spritesheet('shiftC', relaxed ? 'sprites/stride.webp' : 'sprites/shift-c.png', {frameWidth:152,frameHeight:184});
  }
  if (!useLocalArt) return;
  for (const v of VARIANTS) {
    scene.load.json(`${v}-meta`, DIR + `${v}.json`);
    scene.load.on(`filecomplete-json-${v}-meta`, (_k: string, _t: string, meta: Meta) => {
      for (const l of [...meta.layers, ...meta.overlays, ...Object.values(meta.masks ?? {})]) scene.load.image(`${v}-src-${l}`, DIR + `${v}-${l}.png`);
    });
  }
  scene.load.on('loaderror', () => {}); // a missing pack just means no dweller
}

type RGB = [number, number, number];
const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const TEAL: RGB[] = [hex('#0b3634'), hex('#137266'), hex('#1fa392'), hex('#56d2bd'), hex('#b4f4e6')];
// The employee's jumpsuit: the brand's deep teal (#12302c), lit enough for its folds to show.
const SUIT: RGB[] = [hex('#07181a'), hex('#0e2725'), hex('#12302c'), hex('#1c4a43'), hex('#2e6c62'), hex('#4f9488')];
const GOLD: RGB[] = [hex('#6a4210'), hex('#c07f1e'), hex(C.gold), hex('#ffe6a8')];
const HAIR: RGB[] = [hex('#0d0907'), hex('#22150e'), hex('#3d2618'), hex('#6e4a33'), hex('#b08866')];
const BOOT: RGB[] = [hex('#1a120c'), hex('#3a2618'), hex('#6a4a30')];
function ramp(stops: RGB[], t: number): RGB {
  const x = Phaser.Math.Clamp(t, 0, 1) * (stops.length - 1.001), i = Math.floor(x), f = x - i;
  return [0, 1, 2].map((j) => stops[i][j] + (stops[i + 1][j] - stops[i][j]) * f) as RGB;
}

/**
 * Brightness of every pixel of a layer, blurred a little within the figure: the kit's
 * grime and creases soften into clean shading (the suit is new, not scavenged).
 */
function smoothLum(d: Uint8ClampedArray, w: number, h: number, r: number) {
  const lum = new Float32Array(w * h), out = new Float32Array(w * h);
  for (let p = 0; p < w * h; p++) lum[p] = 0.3 * d[p * 4] + 0.59 * d[p * 4 + 1] + 0.11 * d[p * 4 + 2];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = y * w + x;
    if (!d[p * 4 + 3]) continue;
    let s = 0, n = 0;
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      const q = (y + j) * w + x + i;
      if (x + i < 0 || x + i >= w || y + j < 0 || y + j >= h || d[q * 4 + 3] < 128) continue;
      s += lum[q]; n++;
    }
    out[p] = n ? lum[p] * 0.35 + (s / n) * 0.65 : lum[p];
  }
  return out;
}

function recolourLayer(layer: string, src: HTMLImageElement, meta: Meta, mask?: HTMLImageElement): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(src, 0, 0);
  if (!['tops', 'bottoms', 'hair'].includes(layer)) return c;
  const img = ctx.getImageData(0, 0, c.width, c.height), d = img.data;
  let trim: Uint8ClampedArray | null = null;
  if (mask) {
    const mc = document.createElement('canvas'); mc.width = mask.width; mc.height = mask.height;
    const mx = mc.getContext('2d', { willReadFrequently: true })!; mx.drawImage(mask, 0, 0);
    trim = mx.getImageData(0, 0, mc.width, mc.height).data;
  }
  // The hybrid's coverall is camouflage: smooth it hard, so only the folds' shading is left.
  const suit = !!meta.toonHead && layer === 'tops';
  const lum = smoothLum(d, c.width, c.height, layer === 'hair' ? 0 : suit ? 2 : 1);
  // The kit's hair can be any shade (this one is white): stretch its own range to the ramp.
  const seen = Array.from(lum).filter((_, p) => d[p * 4 + 3] > 128).sort((a, b) => a - b);
  const lo = seen[Math.floor(seen.length * 0.05)] ?? 0, hi = seen[Math.floor(seen.length * 0.97)] ?? 255;
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    if (!d[i + 3]) continue;
    const r = d[i], g = d[i + 1], b = d[i + 2], L = lum[p];
    const max = Math.max(r, g, b), min = Math.min(r, g, b), sat = max ? (max - min) / max : 0;
    let col: RGB;
    const row = Math.floor(p / c.width) % meta.frameHeight;
    if (suit) {
      const t = Phaser.Math.Clamp((L - lo) / Math.max(1, hi - lo), 0, 1);
      if (trim && trim[i + 3] > 128) col = ramp(GOLD, 0.5 + t * 0.45);                 // collar, zip, belt: bright
      else if (row > meta.anchor.y - 7) col = ramp(BOOT, 0.25 + t * 0.6);              // its own boots
      else col = ramp(SUIT, 0.3 + t * 0.42);                                           // flat, clean brand teal
    } else if (layer === 'hair') col = ramp(HAIR, Phaser.Math.Clamp((L - lo) / Math.max(1, hi - lo), 0, 1) ** 1.4 * 0.85); // glossy near-black, light catching the top
    else if (layer === 'tops' && sat > 0.38 && r > g && g > b) col = ramp(GOLD, 0.15 + L / 190); // vest straps -> gold trim
    else if (layer === 'bottoms' && row > meta.anchor.y - (meta.toonHead ? 10 : 13)) col = ramp(BOOT, L / 90);
    else col = ramp(TEAL, 0.2 + Math.min(1, L / 120) * 0.5);              // the jumpsuit: bright, even teal
    d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2];
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

/** Colour an employee's uniform sheet, a row of frames at a time: all at once is felt on a phone (src/ready.ts spreads it). */
export function* paintUniform(scene: Phaser.Scene, employee: Employee): Generator<void, void> {
  const name = bodyKey(employee), material = name + '-material';
  if (scene.textures.exists(name) || !scene.textures.exists(material)) return;
  const img = scene.textures.get(material).getSourceImage() as HTMLImageElement;
  const sheet = document.createElement('canvas');
  sheet.width = img.width;
  sheet.height = img.height;
  const ctx = sheet.getContext('2d', { willReadFrequently: true })!;
  for (let y = 0; y < img.height; y += 184) {
    ctx.drawImage(img, 0, y, img.width, 184, 0, y, img.width, 184);
    ctx.putImageData(paintSuit(ctx.getImageData(0, y, img.width, 184), employee), 0, y);
    yield;
  }
  // (Somebody who couldn't wait may have painted it meanwhile.)
  if (scene.textures.exists(name) || !scene.textures.exists(material)) return;
  const tex = scene.textures.addCanvas(name, sheet)!;
  for (let i = 0; i < 200; i++) tex.add(i, 0, (i % 25) * 152, Math.floor(i / 25) * 184, 152, 184);
  scene.textures.remove(material);
}

/** Recolour and stack the layers, register the sheets and animations. Null if the pack is missing. */
export function buildDweller(scene: Phaser.Scene, v: Variant, employee = player): Meta | null {
  if (studio && v === 'hybrid') {
    makeBubbles(scene);
    const name = employee ? bodyKey(employee) : 'shiftC';
    if (employee) for (const _ of paintUniform(scene, employee)) { /* all of it now */ }
    if (!optionC || !scene.textures.exists(name)) return tailor(scene, DIRS);
    if (employee) retainBody(scene, name);
    return { ...shiftC(scene, DIRS, name), employee };
  }
  const meta = scene.cache.json.get(`${v}-meta`) as Meta | undefined;
  const src = (l: string) => `${v}-src-${l}`;
  if (!meta || ![...meta.layers, ...meta.overlays, ...Object.values(meta.masks ?? {})].every((l) => scene.textures.exists(src(l)))) return null;
  if (scene.textures.exists(v)) return meta;
  const first = scene.textures.get(src(meta.layers[0])).getSourceImage() as HTMLImageElement;
  const out = document.createElement('canvas');
  out.width = first.width; out.height = first.height;
  const octx = out.getContext('2d')!;
  const img = (l: string) => scene.textures.get(src(l)).getSourceImage() as HTMLImageElement;
  for (const layer of meta.layers) {
    const m = meta.masks?.[layer];
    octx.drawImage(recolourLayer(layer, img(layer), meta, m ? img(m) : undefined), 0, 0);
  }

  const sheet = (key: string, canvas: HTMLCanvasElement | HTMLImageElement) => {
    const tex = canvas instanceof HTMLCanvasElement ? scene.textures.addCanvas(key, canvas)! : scene.textures.addImage(key, canvas)!;
    for (let i = 0; i < meta.frames; i++)
      tex.add(i, 0, (i % meta.columns) * meta.frameWidth, Math.floor(i / meta.columns) * meta.frameHeight, meta.frameWidth, meta.frameHeight);
  };
  sheet(v, out);
  for (const o of meta.overlays) {
    const c = document.createElement('canvas'), img = scene.textures.get(src(o)).getSourceImage() as HTMLImageElement;
    c.width = img.width; c.height = img.height; c.getContext('2d')!.drawImage(img, 0, 0);
    sheet(`${v}-${o}`, c);
  }
  for (const d of DIRS) {
    // The hybrid takes short, quick steps (its stride is shortened in the pack).
    scene.anims.create({ key: `${v}-walk-${d}`, frames: meta.anims.walk[d].map((frame) => ({ key: v, frame })), frameRate: meta.toonHead ? 15 : 13, repeat: -1 });
    scene.anims.create({ key: `${v}-idle-${d}`, frames: meta.anims.idle[d].map((frame) => ({ key: v, frame })), frameRate: 5, repeat: -1 });
  }
  makeBubbles(scene);
  return meta;
}

// ---- emote bubbles: little pixel-art speech bubbles ----
const BUBBLE = [
  '..aaaaaaaaaaa..',
  '.awwwwwwwwwwwa.',
  'awwwwwwwwwwwwwa',
  'awwwwwwwwwwwwwa',
  'awwwwwwwwwwwwwa',
  'awwwwwwwwwwwwwa',
  'awwwwwwwwwwwwwa',
  'awwwwwwwwwwwwwa',
  'awwwwwwwwwwwwwa',
  'awwwwwwwwwwwwwa',
  'awwwwwwwwwwwwwa',
  '.awwwwwwwwwwwa.',
  '..aaaawwaaaaa..',
  '.....awa.......',
  '......a........',
];
const ICONS: Record<Emote, string[]> = {
  rad: [ // a radiation trefoil: three blades round a hub, on yellow
    '..aaaaaaa..',
    '.ayyyyyyya.',
    'aykkyyykkya',
    'aykkkykkkya',
    'ayykkkkkyya',
    'ayyyykyyyya',
    'ayyykkkyyya',
    '.ayykkkyya.',
    '..aaaaaaa..',
  ],
  bang: ['..rr..', '..rr..', '..rr..', '..rr..', '..rr..', '......', '..rr..', '..rr..'],
  heart: ['.rr.rr.', 'rpprrrr', 'rprrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'],
};
const BUBBLE_PAL: Record<string, string> = { a: '#2e1c13', w: '#fbf3e1', k: '#1d1511', y: '#f2c23a', r: '#d8402c', p: '#ff9a8a' };

function makeBubbles(scene: Phaser.Scene) {
  for (const e of EMOTES) {
    const key = 'emote-' + e;
    if (scene.textures.exists(key)) continue;
    const W = BUBBLE[0].length, H = BUBBLE.length;
    const tex = scene.textures.createCanvas(key, W, H)!, ctx = tex.getContext();
    const put = (rows: string[], ox: number, oy: number) => rows.forEach((r, y) => [...r].forEach((ch, x) => {
      if (!BUBBLE_PAL[ch]) return;
      ctx.fillStyle = BUBBLE_PAL[ch]; ctx.fillRect(ox + x, oy + y, 1, 1);
    }));
    put(BUBBLE, 0, 0);
    const icon = ICONS[e];
    put(icon, Math.floor((W - icon[0].length) / 2), Math.floor((12 - icon.length) / 2) + 1);
    tex.refresh();
    tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
}

/** Which of the 8 facings a screen-space vector points to. */
export function facing(dx: number, dy: number): Dir {
  const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4));
  return (['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'] as const)[(a + 8) % 8];
}

type Fidget = { kind: 'hop' | 'look' | 'stretch'; t: number };

const headCaches = new WeakMap<Phaser.Textures.TextureManager, Map<string, ReturnType<typeof buildToonHead>>>();
function headCache(scene: Phaser.Scene) {
  let cache = headCaches.get(scene.textures);
  if (!cache) headCaches.set(scene.textures, cache = new Map());
  return cache;
}
const headRadius = (meta: Meta, i0: number) => (meta.anchor.y - meta.necks![i0].y) * 0.47;
function holdHead(scene: Phaser.Scene, key: string) {
  KEEP.add(key);
  retain(scene, key, () => {
    headCache(scene).delete(key);
    KEEP.delete(key);
    scene.textures.remove(key);
  });
}

/** Draw somebody's head a face at a time, before they're made: all at once it takes several frames. */
export function* readyHead(scene: Phaser.Scene, meta: Meta): Generator<void, void> {
  if (!meta.toonHead || !meta.necks || !meta.employee) return;
  const R = headRadius(meta, meta.anims.idle.S[0]), key = headKey(meta.employee, R), cache = headCache(scene);
  const work = paintHead(scene, key, R, meta.employee);
  while (!cache.has(key) || !scene.textures.exists(key)) { // (somebody else may have drawn it meanwhile)
    const step = work.next();
    if (step.done) { cache.set(key, step.value); break; }
    yield;
  }
  holdHead(scene, key);
}

/** One dweller: body sheet, badge overlay, shadow and an emote bubble (and a toon head on the hybrid). */
export class Dweller {
  readonly body: Phaser.GameObjects.Sprite;
  readonly badge: Phaser.GameObjects.Sprite;
  readonly shadow: Phaser.GameObjects.Image;
  readonly bubble: Phaser.GameObjects.Image;
  facing: Dir = 'S';
  walking = false;
  /** How fast he's walking, of his usual speed: his steps keep time. */
  pace = 1;
  calm = false;                 // no idle fidgets (for side-by-side comparisons)
  private base = 1;             // world scale
  private at = { x: 0, y: 0 };
  private walkT = 0;
  private idleT = 0;
  private nextFidget = 2 + Math.random() * 2;
  private fidget: Fidget | null = null;
  private emoteT = 0;
  private hopT = -1;
  private bubbleScale = 1;
  private blinkT = 2 + Math.random() * 2;
  readonly head?: Phaser.GameObjects.Sprite;
  private headInfo?: { above: number[] };
  /** Bubbles are drawn sharp, on the player's pixel grid: the scene passes its snapping. */
  snap: (x: number, y: number) => { x: number; y: number } = (x, y) => ({ x, y });

  get actorId() { return this.meta.employee?.id; }

  constructor(private scene: Phaser.Scene, private meta: Meta) {
    const ox = meta.anchor.x / meta.frameWidth, oy = (meta.anchor.y + 1) / meta.frameHeight;
    this.shadow = scene.add.image(0, 0, 'glow').setTint(0x000000).setAlpha(castPass ? .81 : .5).setScale(0.2, 0.1);
    this.body = scene.add.sprite(0, 0, meta.name, 0).setOrigin(ox, oy).setPipeline('Light2D');
    const overlay = meta.overlays.length ? `${meta.name}-badge` : meta.name;
    this.badge = scene.add.sprite(0, 0, overlay, 0).setOrigin(ox, oy).setPipeline('Light2D').setVisible(meta.overlays.length > 0);
    this.bubble = scene.add.image(0, 0, 'emote-bang').setOrigin(0.4, 1).setVisible(false).setDepth(9500);
    this.body.play(`${meta.name}-idle-S`);
    if (meta.toonHead && meta.necks) {
      // The toon head, sized to the body like the toon: about 0.42 of the body's height as radius.
      const i0 = meta.anims.idle.S[0];
      const R = headRadius(meta, i0);
      const key = meta.employee ? headKey(meta.employee, R) : meta.name + '-toonhead';
      const cache = headCache(scene);
      let info = cache.get(key);
      if (!info || !scene.textures.exists(key)) {
        info = buildToonHead(scene, key, R, meta.employee);
        cache.set(key, info);
      }
      if (meta.employee) holdHead(scene, key); else KEEP.add(key);
      this.headInfo = info;
      this.head = scene.add.sprite(0, 0, key, 0).setOrigin(0.5, info.neckY / info.fh).setPipeline('Light2D');
    }
  }

  get sprites() { return this.head ? [this.body, this.badge, this.head] : [this.body, this.badge]; }

  /** Height in world units of the figure from feet to the top of the hair (idle, front). */
  heightAt(scale: number) {
    const m = this.meta, i0 = m.anims.idle.S[0];
    if (this.headInfo && m.necks) return (m.anchor.y - m.necks[i0].y + this.headInfo.above[0]) * scale;
    return (m.anchor.y - m.headTop[i0]) * scale;
  }

  setScale(s: number) { this.base = s; this.bubbleScale = 1; }
  setBubbleScale(s: number) { this.bubbleScale = s; }

  place(x: number, y: number, depth: number) {
    this.at = { x, y };
    this.body.setDepth(depth); this.badge.setDepth(depth + 0.0005); this.head?.setDepth(depth + 0.0006);
    this.shadow.setPosition(x, y).setDepth(-8400);
  }

  /** Carry on as another one was: mid-step, the same way round (he's walked into the next room). */
  like(o: Dweller) {
    const a = o.body.anims, b = this.body.anims;
    this.facing = o.facing; this.walking = o.walking; this.walkT = o.walkT; this.idleT = 0; this.fidget = null; this.blinkT = o.blinkT;
    if (a.currentAnim) { this.body.play(a.currentAnim.key); b.setProgress(a.getProgress()); }
  }

  emote(e: Emote) {
    this.bubble.setTexture('emote-' + e).setVisible(true);
    this.emoteT = 1.8;
    this.hopT = 0;
    this.fidget = null;
  }

  update(dt: number) {
    const m = this.meta;
    this.idleT = this.walking ? 0 : this.idleT + dt;
    this.walkT = this.walking ? this.walkT + dt * this.pace * paceOf(m.employee) : 0;

    // Idle fidgets now and then: a little hop, a look around, a stretch.
    let dir = this.facing;
    if (!this.walking && this.emoteT <= 0) {
      if (!this.fidget && !this.calm && this.idleT > this.nextFidget) {
        this.fidget = { kind: (['hop', 'look', 'stretch'] as const)[Math.floor(Math.random() * 3)], t: 0 };
        this.nextFidget = this.idleT + 3 + Math.random() * 3;
      }
    } else this.fidget = null;
    let sx = 1, sy = 1, lift = 0, tilt = 0, shift = 0;
    if (this.fidget) {
      const f = this.fidget; f.t += dt;
      if (f.kind === 'look') {
        if (this.facing === 'S' || this.facing === 'SE' || this.facing === 'SW') dir = f.t < 0.7 ? 'SE' : f.t < 1.4 ? 'SW' : this.facing;
        if (f.t > 1.6) this.fidget = null;
      } else if (f.kind === 'stretch') {
        const k = Math.sin(Math.min(1, f.t / 0.8) * Math.PI);
        sy += 0.05 * k; sx -= 0.03 * k;
        if (f.t > 0.8) this.fidget = null;
      } else if (f.kind === 'hop' && this.hopT < 0) { this.hopT = 0; this.fidget = null; }
    }
    // Hops (fidget or emote): up and down with a squash on take-off and landing.
    if (this.hopT >= 0) {
      this.hopT += dt;
      const T = 0.34, t = this.hopT / T;
      if (t < 1) { lift = Math.sin(t * Math.PI) * 9; const s = t < 0.15 || t > 0.85 ? 0.08 : -0.04; sy -= s; sx += s * 0.7; }
      else if (t < 1.35) { const k = Math.sin(((t - 1) / 0.35) * Math.PI) * 0.06; sy -= k; sx += k * 0.8; }
      else this.hopT = -1;
    }
    // Bouncy walk: up on every step, a little squash as each foot lands, a waddle from
    // foot to foot.
    if (this.walking) {
      const ph = this.walkT * Math.PI * (relaxed ? 2.76 : 3.6), b = Math.abs(Math.sin(ph));
      lift += m.shiftUniform ? 0 : b * (m.name==='shiftSuit' ? 2.8 : 5);
      const sq = m.shiftUniform ? 0 : (1 - b) ** 3 * 0.07;
      sy -= sq; sx += sq * 0.8;
      if (m.toonHead) tilt = Math.sin(ph) * (m.shiftUniform ? (relaxed ? 0 : .012) : .05);
    } else {
      sy += Math.sin(this.idleT * 2.4) * 0.008; // breathing
      // Relaxed, not standing to attention: the weight shifts slowly from foot to foot.
      if (m.toonHead && !this.calm) { const w = Math.sin(this.idleT * 1.15 * idleOf(m.employee)); tilt = w * 0.028 * idleOf(m.employee); shift = w * 1.2 * idleOf(m.employee); }
    }

    const key = `${m.name}-${this.walking ? 'walk' : 'idle'}-${dir}`;
    if (this.body.anims.currentAnim?.key !== key) this.body.play({ key, startFrame: 0 });
    // Synchronise the shoe contact with the bob even when the thumb slows him down.
    if(m.shiftUniform && this.walking){
      this.body.setFrame(m.anims.walk[dir][relaxed ? Math.round(this.walkT*1.38*24)%24 : Math.round(this.walkT*28.8)%16]);
    }
    if(m.name==='shiftSuit' && this.walking){
      const step=Math.round(this.walkT*14.4)%8;
      this.body.setFrame(m.anims.walk[dir][step]);
    }
    const frame = this.body.frame.name;
    const flip = !!m.mirror && (dir === 'W' || dir === 'SW' || dir === 'NW');
    this.body.setPosition(this.at.x + shift * this.base, this.at.y - lift).setScale(this.base * sx * widthOf(m.employee), this.base * sy * heightOf(m.employee)).setFlipX(flip).setRotation(tilt);
    if (flip) this.body.setOrigin(1 - m.anchor.x / m.frameWidth, this.body.originY); else this.body.setOrigin(m.anchor.x / m.frameWidth, this.body.originY);
    this.badge.setFrame(frame).setFlipX(flip).setOrigin(this.body.originX, this.body.originY).setRotation(tilt)
      .setPosition(this.body.x, this.body.y).setScale(this.body.scaleX, this.body.scaleY);
    this.shadow.setScale((castPass ? .25 : .2) * (1 - lift / 40), (castPass ? .12 : .1) * (1 - lift / 40));

    // The hybrid's toon head, on the neck of this frame: blinks now and then, grins on emotes.
    let headTop: number | null = null;
    if (this.head && m.necks) {
      this.blinkT -= dt;
      if (this.blinkT < -0.13) this.blinkT = 2 + Math.random() * 3;
      const mood = this.emoteT > 0 ? 'grin' : this.blinkT < 0 ? 'blink' : 'smile';
      const view = ({ S: 'S', SE: 'SE', E: 'E', NE: 'NE', N: 'N', SW: 'SE', W: 'E', NW: 'NE' } as const)[dir];
      const v = HEAD_VIEWS.indexOf(view), neck = m.necks[+frame];
      // Keep the gaze level while the shoulders move beneath it.
      const strideAngle=this.walkT*2*Math.PI*1.38;
      const nod=relaxed && this.walking && m.shiftUniform
        ? .024*Math.sin(strideAngle-.7)-.026+.008*Math.sin(2*strideAngle-.4) : 0;
      const hs = 1 + (sy - 1) * 0.5;
      // The neck's offset from the feet, turned with the body's sway; the head leans a bit more.
      const ox = (neck.x - m.anchor.x) * this.body.scaleX, oy = (neck.y - m.anchor.y - 1) * this.body.scaleY;
      const cs = Math.cos(tilt), sn = Math.sin(tilt);
      this.head.setFrame(v * MOODS.length + MOODS.indexOf(mood)).setFlipX(dir === 'SW' || dir === 'W' || dir === 'NW')
        .setPosition(this.body.x + ox * cs - oy * sn, this.body.y + ox * sn + oy * cs)
        .setScale(this.base * (2 - hs), this.base * hs).setRotation(nod + tilt * (castPass ? 1.72 : 1.4));
      headTop = this.head.y - this.headInfo!.above[v] * this.head.scaleY;
    }

    if (this.emoteT > 0) {
      this.emoteT -= dt;
      const age = 1.8 - this.emoteT;
      const pop = age < 0.12 ? age / 0.12 * 1.2 : age < 0.22 ? 1.2 - (age - 0.12) * 2 : 1;
      const top = headTop ?? this.body.y - (m.anchor.y - m.headTop[+frame]) * this.body.scaleY;
      const p = this.snap(this.at.x + 6 * this.base * 3, top - 4);
      this.bubble.setPosition(p.x, p.y).setScale(this.bubbleScale * pop).setAlpha(this.emoteT < 0.25 ? this.emoteT / 0.25 : 1);
      if (this.emoteT <= 0) this.bubble.setVisible(false);
    }
  }
}
