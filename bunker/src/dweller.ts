import { SANTA_HAT } from './season';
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
import { HH, HW, iso } from './iso';
import type { Seat } from './seats';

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

/** The body sheet's rows (of 184) at the hips and the knees, and how many slices a thigh is drawn in. */
const HIP = 99, KNEE = 113, THIGH = 16;
/** The part of a seat that is drawn in front of whoever sits there, shown while anybody does: two may share a sofa's back. */
const sitters = new WeakMap<Phaser.GameObjects.Image, number>();
function front(s: Seat | undefined, by: 1 | -1) {
  if (!s?.over) return;
  const n = (sitters.get(s.over) ?? 0) + by;
  sitters.set(s.over, n); s.over.setVisible(n > 0);
}

/** Paint the lap once on sitting down. Coordinates are in the 152 × 184 uniform frame.
 * Keep the real cuffs and boots, but bend each leg separately. The hand hangs on
 * the outside of the near thigh and mustn't get dragged along with the cloth. */
function paintLap(ctx: CanvasRenderingContext2D, frame: Phaser.Textures.Frame, dx: number, dy: number, profile = false) {
  const copy = (x: number, y: number, w: number, h: number, tx = x, ty = y) =>
    ctx.drawImage(frame.source.image as CanvasImageSource, frame.cutX + x, frame.cutY + y, w, h, tx, ty, w, h);
  ctx.clearRect(0, 0, 152, 184);
  copy(70, 103, 1, 1);
  const [r, g, b] = ctx.getImageData(70, 103, 1, 1).data;
  ctx.clearRect(0, 0, 152, 184);
  const cloth = (light: number) => `rgb(${r * light},${g * light},${b * light})`;
  if (dy < 0) {
    // Seen over the shoulder. Round the seat of the trousers and stop the hand
    // at the hip. The boots are a separate sprite, behind the wooden slats.
    const left = dx < 0, x = left ? 71 : 81;
    const g = ctx.createLinearGradient(x, 91, x, 113);
    g.addColorStop(0, cloth(1.12)); g.addColorStop(1, cloth(.55));
    ctx.beginPath(); ctx.moveTo(x, 101); ctx.lineTo(x + dx, 101 + dy);
    ctx.lineCap = 'round'; ctx.lineWidth = 22; ctx.strokeStyle = g; ctx.stroke();
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(76, 101, 21, 10, 0, 0, Math.PI * 2); ctx.fill();
    copy(50, 87, 52, 14);
    copy(left ? 34 : 94, 88, 24, 26);
    return;
  }
  if (profile) {
    // The SE atlas has the near hand at the left and the far boot higher.
    // Move the cuffs with the boots, then join each ankle to its own hip.
    const reach = Math.min(36, dx);
    copy(47, 115, 65, 42, 47 + reach, 106 + dy);
    ctx.save(); ctx.beginPath(); ctx.moveTo(43, 99); ctx.lineTo(78, 100);
    ctx.lineTo(97, 93); ctx.lineTo(150, 107); ctx.lineTo(150, 166); ctx.lineTo(43, 166); ctx.closePath(); ctx.clip();
    for (const [hip, ankle, y, radius] of [[87, 91, 95, 9.5], [65, 66, 102, 10.5]]) {
      const kx = ankle + reach, ky = y + dy;
      const cuff = ctx.createLinearGradient(kx - 9, ky, kx + 9, ky);
      cuff.addColorStop(0, cloth(.52)); cuff.addColorStop(.36, cloth(1.05)); cuff.addColorStop(1, cloth(.55));
      ctx.beginPath(); ctx.moveTo(kx, ky + 2); ctx.lineTo(kx - 1, ky + 13);
      ctx.lineWidth = radius * 1.68; ctx.lineCap = 'butt'; ctx.strokeStyle = cuff; ctx.stroke();
      const folds = ctx.createLinearGradient(kx, ky - radius, kx - 5, ky + radius);
      folds.addColorStop(0, cloth(1.36)); folds.addColorStop(.38, cloth(1.04));
      folds.addColorStop(.78, cloth(.73)); folds.addColorStop(1, cloth(.45));
      ctx.beginPath();
      ctx.moveTo(hip, y - 3);
      ctx.quadraticCurveTo(hip + 5, ky - 5, kx, ky);
      ctx.lineTo(kx, ky + 2);
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.lineWidth = radius * 2 + 1.2; ctx.strokeStyle = 'rgba(10,18,14,.65)'; ctx.stroke();
      ctx.lineWidth = radius * 2; ctx.strokeStyle = folds; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(kx - 8, ky + 3); ctx.quadraticCurveTo(kx - 1, ky - 1, kx + 7, ky + 2);
      ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(240,234,175,.28)'; ctx.stroke();
    }
    ctx.restore();
    // Only the glove and sleeve. A rectangular patch also carries the standing leg.
    ctx.save(); ctx.beginPath(); ctx.moveTo(40, 86); ctx.lineTo(67, 86);
    ctx.lineTo(71, 107); ctx.lineTo(59, 116); ctx.lineTo(41, 114); ctx.closePath(); ctx.clip();
    copy(40, 86, 32, 31); ctx.restore();
    return;
  }
  // Keep both soles together in source space: the far boot crosses the centreline.
  copy(36, 116, 75, 44, 36 + dx, 102 + dy);
  for (const near of [false, true]) {
    const x = near ? 80 : 60, y = near ? 105 : 99;
    const kneeX = x + dx + (near ? 3 : -1), kneeY = y + dy;

    // A roll of cloth over each knee, with the light on its upper left.
    const shade = ctx.createLinearGradient(kneeX - 6, kneeY - 9, kneeX + 6, kneeY + 10);
    shade.addColorStop(0, cloth(0.8)); shade.addColorStop(0.27, cloth(1.23));
    shade.addColorStop(0.65, cloth(0.94)); shade.addColorStop(1, cloth(0.54));
    ctx.beginPath(); ctx.moveTo(x - 7, y - 5);
    ctx.quadraticCurveTo(x - 18, y - 2, kneeX - 7, kneeY - 7);
    ctx.bezierCurveTo(kneeX - 17, kneeY + 2, kneeX - 5, kneeY + 14, kneeX + 9, kneeY + 8);
    ctx.quadraticCurveTo(x + 16, y + 5, x + 10, y - 6);
    ctx.closePath(); ctx.fillStyle = shade; ctx.fill();
    ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(18,12,10,.38)'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(kneeX - 8, kneeY + 1);
    ctx.quadraticCurveTo(kneeX - 5, kneeY - 3, kneeX + 2, kneeY - 3);
    ctx.strokeStyle = 'rgba(255,230,185,.22)'; ctx.stroke();
  }
  copy(82, 97, 30, 19);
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
  hatY = 0;
  private emoteT = 0;
  private hopT = -1;
  private bubbleScale = 1;
  private blinkT = 2 + Math.random() * 2;
  readonly head?: Phaser.GameObjects.Sprite;
  private headInfo?: { above: number[] };
  /** Bubbles are drawn sharp, on the player's pixel grid: the scene passes its snapping. */
  snap: (x: number, y: number) => { x: number; y: number } = (x, y) => ({ x, y });

  /** Where they sit, if they do. Set before `update`. */
  seat?: Seat;
  /** Their thighs and shins while they sit: pieces of the same body, made the first time. */
  readonly parts: Phaser.GameObjects.Sprite[] = [];
  private lap?: Phaser.Textures.CanvasTexture;
  private satOn?: Seat;
  private abed = false;
  onPart?: (s: Phaser.GameObjects.Sprite) => void;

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
    // Keep the body full size under the tall hat. Bubbles still use the rendered top.
    if (this.headInfo && m.necks && m.employee?.traits.hat === SANTA_HAT)
      return (m.anchor.y - m.necks[i0].y + headRadius(m, i0) * 1.75) * scale;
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

  private leant = { x: 0, y: 0 }; // px: how far the body has gone aside, leaning
  /** Where their feet would be, standing, for their hips to be on the seat. */
  private seated(s: Seat) {
    const p = iso(s.x, s.y);
    this.body.setDepth(s.depth); this.badge.setDepth(s.depth + 0.0005); this.head?.setDepth(s.depth + 0.0006);
    return { x: p.x, y: p.y - s.z + (this.meta.anchor.y + 1 - HIP) * this.base * heightOf(this.meta.employee) };
  }

  /** Behind the bench the shins sort separately. On the sofa we see the entire lap. */
  private sitDown(s?: Seat) {
    const changed = this.satOn !== s;
    if (changed) {
      front(this.satOn, -1);
      this.satOn = s;
      front(s, 1);
    }

    const b = this.body, w = this.meta.frameWidth, h = this.meta.frameHeight;
    if (this.abed !== !!s?.lie) {
      // Under the blanket: all of them but the head.
      this.abed = !!s?.lie; b.setVisible(!this.abed); this.badge.setVisible(!this.abed && this.meta.overlays.length > 0); this.shadow.setVisible(!this.abed);
      if (this.abed) for (const p of this.parts) p.setVisible(false);
    }
    if (s?.lie) { if (b.isCropped) b.setCrop(); return; }
    if (!s) {
      if (b.isCropped) { b.setCrop(); for (const p of this.parts) p.setVisible(false); }
      return;
    }
    const dx = (s.knees.x - s.knees.y) * HW, dy = (s.knees.x + s.knees.y) * HH, up = (KNEE - HIP - 5) * b.scaleY;
    const uniform = w === 152 && h === 184 && !b.flipX;
    const rear = dy < 0;
    const hip = iso(s.x, s.y);
    this.shadow.setPosition(hip.x + dx * .24, hip.y - s.z + 3).setDepth(s.depth - .003);
    b.setCrop(0, 0, w, uniform && rear ? 99 : 103);
    const count = uniform ? (rear ? 2 : 1) : THIGH + 1;
    while (this.parts.length < count) {
      const p = this.scene.add.sprite(0, 0, b.texture.key, 0).setPipeline('Light2D');
      this.parts.push(p); this.onPart?.(p);
    }
    if (uniform) {
      if (!this.lap) {
        const tex = this.lap = this.scene.textures.createCanvas(Phaser.Utils.String.UUID(), w, h)!;
        this.parts[0].once('destroy', () => tex.manager.remove(tex.key));
      }
      if (changed) {
        paintLap(this.lap.getContext(), b.frame, dx * .86 / b.scaleX, dy * .8 / b.scaleY, s.openBench);
        this.lap.refresh();
        for (const p of this.parts) p.setVisible(false);
        this.parts[0].setTexture(this.lap.key).setCrop().setFlipX(false).setOrigin(b.originX, b.originY);
      }
      if (rear) {
        this.parts[1].setTexture(b.texture.key, b.frame.name).setOrigin(b.originX, b.originY)
          .setScale(b.scaleX, b.scaleY).setPosition(b.x - this.leant.x + dx * .86, b.y - this.leant.y + dy * .8 - up)
          .setCrop(0, 114, w, h - 114).setDepth(s.shins).setVisible(b.visible).setAlpha(b.alpha);
      }
      this.parts[0].setPosition(b.x - this.leant.x, b.y - this.leant.y).setScale(b.scaleX, b.scaleY).setDepth(s.depth + .0002)
        .setVisible(b.visible).setAlpha(b.alpha);
      return;
    }
    // Legacy sheets have different proportions. Retain their original sliced pose.
    this.parts.forEach((p, i) => {
      const shin = i === THIGH, k = shin ? 1 : i / (THIGH - 1);
      p.setTexture(b.texture.key, b.frame.name).setOrigin(b.originX, b.originY).setFlipX(b.flipX).setScale(b.scaleX, b.scaleY).setVisible(b.visible).setAlpha(b.alpha)
        .setPosition(b.x - this.leant.x + dx * k, b.y - this.leant.y + dy * k - (shin ? up : 0)).setDepth(shin ? s.shins : dy > 0 ? s.depth + 0.0001 * (i + 1) : s.depth - 0.0001 * (i + 1));
      if (shin) p.setCrop(0, KNEE - 2, w, h - KNEE + 2);
      else p.setCrop(0, HIP, w, 6);
    });
  }

  /** Off the seat at once: they're about to be taken away. */
  getUp() { this.seat = undefined; this.sitDown(); }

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
    const m = this.meta, seat = this.seat, at = seat ? this.seated(seat) : this.at;
    if (seat) { this.walking = false; this.hopT = -1; if (this.fidget?.kind === 'hop') this.fidget = null; }
    this.idleT = this.walking ? 0 : this.idleT + dt;
    this.walkT = this.walking ? this.walkT + dt * this.pace * paceOf(m.employee) : 0;

    // Idle fidgets now and then: a little hop, a look around, a stretch.
    let dir = this.facing;
    if (!seat && !this.walking && this.emoteT <= 0) {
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

    if (seat) { tilt = seat.lean ?? 0; shift = lift = 0; sy = 1; }
    // Leaning, it is their hips that stay where they are, not their feet.
    const hips = tilt && seat ? (m.anchor.y + 1 - HIP) * this.base * heightOf(m.employee) : 0; this.leant.x = -hips * Math.sin(tilt); this.leant.y = hips * (Math.cos(tilt) - 1);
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
    this.body.setPosition(at.x + shift * this.base + this.leant.x, at.y - lift + this.leant.y).setScale(this.base * sx * widthOf(m.employee), this.base * sy * heightOf(m.employee)).setFlipX(flip).setRotation(tilt);
    if (flip) this.body.setOrigin(1 - m.anchor.x / m.frameWidth, this.body.originY); else this.body.setOrigin(m.anchor.x / m.frameWidth, this.body.originY);
    this.badge.setFrame(frame).setFlipX(flip).setOrigin(this.body.originX, this.body.originY).setRotation(tilt)
      .setPosition(this.body.x, this.body.y).setScale(this.body.scaleX, this.body.scaleY);
    this.sitDown(seat);
    if (seat) this.shadow.setScale(.15, .067);
    else this.shadow.setScale((castPass ? .25 : .2) * (1 - lift / 40), (castPass ? .12 : .1) * (1 - lift / 40));

    // The hybrid's toon head, on the neck of this frame: blinks now and then, grins on emotes.
    let headTop: number | null = null;
    if (this.head && m.necks) {
      this.blinkT -= dt;
      if (this.blinkT < -0.13) this.blinkT = 2 + Math.random() * 3;
      const mood = this.emoteT > 0 ? 'grin' : this.blinkT < 0 || seat?.lie ? 'blink' : 'smile';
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
      if (seat?.lie) { const { x, y, angle } = seat.lie; this.head.setPosition(x, y).setRotation(angle).setScale(this.base * 0.86).setFlipX(false); headTop = y - 40; }
    }

    this.hatY = headTop ?? this.body.y - (m.anchor.y - m.headTop[+frame]) * this.body.scaleY;
    if (this.emoteT > 0) {
      this.emoteT -= dt;
      const age = 1.8 - this.emoteT;
      const pop = age < 0.12 ? age / 0.12 * 1.2 : age < 0.22 ? 1.2 - (age - 0.12) * 2 : 1;
      const p = this.snap(at.x + 6 * this.base * 3, this.hatY - 4);
      this.bubble.setPosition(p.x, p.y).setScale(this.bubbleScale * pop).setAlpha(this.emoteT < 0.25 ? this.emoteT / 0.25 : 1);
      if (this.emoteT <= 0) this.bubble.setVisible(false);
    }
  }
}
