import { castPass, relaxed } from './polish';
import Phaser from 'phaser';
import { KEEP } from './draw';
import { type Shader, type Shape, type V, hex, lonlat, mix, renderBy, sq } from './toon';

// The cast: people who live in the rooms, in the player's style (the round toon head, the
// same eyes and shading), each built from layers: body, outfit, head, hair, accessories.
// A layer adds shapes (ellipsoids, as the toon renderer draws them) and can paint onto a
// named surface another layer made: the face on the head, a dress on the torso, a scarf
// over the hair. Later layers paint over earlier ones, so a new character is mostly a new
// outfit, hair and accessories on the same body and head.
//
// Each character is two sprites: the body (rendered in a few poses) and the head on its
// neck (rendered at several turns, eyes open and shut), so the head can turn on its own.
// Everything is rendered once, the first time it's needed (a few ms a frame if that's for a
// room next door), and kept; nothing comes from the art pack.

export type Arms = 'rest' | 'lift' | 'tap';
export type Pose = { arms: Arms; blink: boolean };
export type Part = 'body' | 'head';
type LayerShape = Shape & { surface?: string };
export type Layer = {
  part: Part;
  /** In world units: the body's feet at the origin; the head's neck at the origin. */
  shapes?: (pose: Pose) => LayerShape[];
  paint?: Record<string, (pose: Pose) => Shader>;
};
export type CastSpec = {
  name: string;
  neckY: number;          // the neck's height above the feet
  bodyYaw: number;        // which way the body faces (0 = the camera, + = screen right)
  body: Layer; outfit: Layer; head: Layer; hair: Layer; accessories: Layer[];
};

const RES = 2;            // rendered at twice the size and shown at half, for clean edges
export const PITCH = 0.42;       // seen from as high up as the player's head
const ARMS: Arms[] = ['rest', 'lift', 'tap'];
/** The head's turns, from looking screen-left to screen-right. */
export const TURNS = [-0.75, -0.5, -0.25, 0, 0.22, 0.44, 0.66, 0.88, 1.1];

export function compose(spec: CastSpec, part: Part, pose: Pose): Shape[] {
  const layers = [spec.body, spec.outfit, spec.head, spec.hair, ...spec.accessories].filter((l) => l.part === part);
  const paints: Record<string, Shader[]> = {};
  for (const l of layers) for (const [s, fn] of Object.entries(l.paint ?? {})) (paints[s] ??= []).unshift(fn(pose)); // last layer first
  const scale = (v: V): V => [v[0] * RES, v[1] * RES, v[2] * RES];
  return layers.flatMap((l) => l.shapes?.(pose) ?? []).map((s) => {
    const own = s.shade, over = s.surface ? paints[s.surface] ?? [] : [];
    const shade: Shader = (q, n) => { for (const p of over) { const c = p(q, n); if (c) return c; } return own?.(q, n) ?? null; };
    return { ...s, c: scale(s.c), r: scale(s.r), shade };
  });
}

/** A soft dark edge round the body, like the outline on the player's kit body. */
export function outline(px: Uint8ClampedArray, w: number, h: number) {
  const a = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : px[(y * w + x) * 4 + 3]);
  const out = new Uint8ClampedArray(px);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = (y * w + x) * 4;
    const m = Math.max(a(x - 1, y), a(x + 1, y), a(x, y - 1), a(x, y + 1), a(x - 2, y) * 0.6, a(x + 2, y) * 0.6, a(x, y + 2) * 0.6, a(x, y - 2) * 0.6);
    if (px[k + 3] >= 250 || m < 40) continue;
    const t = px[k + 3] / 255, e = m / 255 * 0.85;
    out[k] = px[k] * t + 42 * (1 - t); out[k + 1] = px[k + 1] * t + 28 * (1 - t); out[k + 2] = px[k + 2] * t + 22 * (1 - t);
    out[k + 3] = Math.max(px[k + 3], e * 255);
  }
  return out;
}

export type Built = { bodyKey: string; name: string; bw: number; bh: number; feetY: number; neck: { x: number; y: number }; hw: number; hh: number; neckY: number };

const deskKey = 'doris-desk';
export function preloadDoris(scene: Phaser.Scene) {
  if (relaxed && !scene.textures.exists(deskKey)) {
    scene.load.spritesheet(deskKey, 'sprites/doris-desk.png', { frameWidth: 152, frameHeight: 184 });
  }
}

/** Renders a character's body poses and head turns into two textures (once per name). */
export function* buildCast(scene: Phaser.Scene, spec: CastSpec): Generator<void, Built> {
  // The walk study and the three desk poses use the same garment mesh.
  // Keep the procedural body for legacy mode and failed asset loads.
  const dressed = (spec === DORIS || spec === winterDoris) && relaxed && scene.textures.exists(deskKey);
  const bw = dressed ? 152 : 64 * RES, bh = dressed ? 184 : 120 * RES;
  const feetY = dressed ? 144 : bh - 4 * RES;
  const hw = 80 * RES, hh = 82 * RES, neckY = hh - 14 * RES;
  const neck = { x: bw / 2, y: feetY - spec.neckY * RES * Math.cos(PITCH) };
  const bodyKey = dressed ? deskKey : `${spec.name}-body`;
  const built = { bodyKey, name: spec.name, bw, bh, feetY, neck, hw, hh, neckY };
  if (scene.textures.exists(bodyKey) && scene.textures.exists(`${spec.name}-head`)) return built;
  const sheet = (key: string, fw: number, fh: number, frames: Uint8ClampedArray[]) => {
    const c = document.createElement('canvas'); c.width = fw * frames.length; c.height = fh;
    const ctx = c.getContext('2d')!;
    frames.forEach((px, i) => ctx.putImageData(new ImageData(px, fw, fh), i * fw, 0));
    if (scene.textures.exists(key)) return;
    const tex = scene.textures.addCanvas(key, c)!; KEEP.add(key);
    frames.forEach((_, i) => tex.add(i, 0, i * fw, 0, fw, fh));
  };
  const bodies: Uint8ClampedArray[] = [], heads: Uint8ClampedArray[] = [];
  for (const yaw of TURNS) for (const blink of [false, true]) heads.push(yield* renderBy(compose(spec, 'head', { arms: 'rest', blink }), yaw, hw, hh, neckY, PITCH));
  if (!dressed) for (const arms of ARMS) { bodies.push(outline(yield* renderBy(compose(spec, 'body', { arms, blink: false }), spec.bodyYaw, bw, bh, feetY, PITCH), bw, bh)); yield; }
  sheet(`${spec.name}-head`, hw, hh, heads);
  if (!dressed) sheet(bodyKey, bw, bh, bodies);
  return built;
}

/** A character standing in a room: breathes, blinks, turns its head, now and then tidies. */
export class Castmember {
  readonly body: Phaser.GameObjects.Sprite;
  readonly head: Phaser.GameObjects.Sprite;
  private t = Math.random() * 10;
  private blinkT = 2 + Math.random() * 2;
  private tidyT = 4 + Math.random() * 4;
  private tidy = -1;
  private yaw: number;
  private target: number;
  private glance = 0;

  constructor(scene: Phaser.Scene, private b: Built, private x: number, private y: number, depth: number, private rest: number) {
    this.yaw = this.target = rest;
    this.body = scene.add.sprite(x, y, b.bodyKey, 0).setOrigin(0.5, b.feetY / b.bh).setScale(1 / RES).setDepth(depth).setPipeline('Light2D');
    this.head = scene.add.sprite(x, y, `${b.name}-head`, 0).setOrigin(0.5, b.neckY / b.hh).setScale(1 / RES).setDepth(depth + 0.001).setPipeline('Light2D');
  }

  /** Where the top of the head is (for bubbles and name tags). */
  get top() { return { x: this.head.x, y: this.head.y - (this.b.neckY - 6 * RES) / RES }; }

  /** Look at a screen point, or (null) back into the room. */
  lookAt(p: { x: number; y: number } | null) {
    if (!p) { this.target = this.rest + this.glance; return; }
    const dx = p.x - this.head.x, dy = p.y - this.head.y + 40;
    this.target = Phaser.Math.Clamp(Math.atan2(dx, Math.max(1, dy)) * 0.7, TURNS[0], TURNS[TURNS.length - 1]);
  }

  update(dt: number, calm = false) {
    this.t += dt;
    // Blink every few seconds.
    this.blinkT -= dt;
    if (this.blinkT < -0.13) this.blinkT = 2 + Math.random() * 3.5;
    // Now and then (not while someone talks to her): lift the papers and tap them straight.
    let arms: Arms = 'rest';
    if (this.tidy >= 0) {
      this.tidy += dt;
      const k = this.tidy;
      arms = k < 0.35 ? 'lift' : k < 0.5 ? 'tap' : k < 0.68 ? 'lift' : k < 0.84 ? 'tap' : k < 1.1 ? 'lift' : 'rest';
      if (k > 1.1) this.tidy = -1;
    } else if (!calm && (this.tidyT -= dt) <= 0) {
      this.tidy = 0; this.tidyT = 7 + Math.random() * 8;
      this.glance = (Math.random() - 0.5) * 0.5;
    }
    // The head turns smoothly to whatever she's looking at.
    this.yaw += (this.target - this.yaw) * Math.min(1, dt * 6);
    let best = 0;
    TURNS.forEach((y, i) => { if (Math.abs(y - this.yaw) < Math.abs(TURNS[best] - this.yaw)) best = i; });
    // Breathing: a slow rise and fall; the head rides on it.
    const br = Math.sin(this.t * 2.2), sy = 1 + br * 0.012;
    this.body.setFrame(ARMS.indexOf(arms)).setScale(1 / RES, sy / RES);
    const nx = this.x + (this.b.neck.x - this.b.bw / 2) / RES, ny = this.y - (this.b.feetY - this.b.neck.y) * sy / RES;
    this.head.setFrame(best * 2 + (this.blinkT < 0 ? 1 : 0)).setPosition(nx, ny + (arms === 'tap' ? 0.6 : 0));
  }
}

// ---------- Doris Atwell, Director of Morale ----------

const SKIN = hex('#f6d0b0'), SKIN_DARK = hex('#e3a588'), INK = hex('#2a1c16'), WHITE = hex('#ffffff'), BLUSH = hex('#ef9a8c');
const HAIR = hex('#8a2a18'), HAIR_LIGHT = hex('#b4472a'), HAIR_DARK = hex('#4a120a'), BROW = hex('#5a1a10');
const LIPS = hex('#cc2436'), LIPS_LIGHT = hex('#e0485a'), LIPS_DARK = hex('#7e1224');
const SCARF = hex('#1e8f80'), SCARF_DARK = hex('#126458'), SCARF_LIGHT = hex('#3cb3a2');
const DRESS = hex('#f2c33c'), DRESS_DARK = hex('#d29a1c'), DOT = hex('#fff6dc');
const COLLAR = hex('#fbf3e1');

/** Polka dots, painted by longitude/latitude so they wrap round her. */
const dots = (q: V, rows = 6, cols = 6.5) => {
  const { lon, lat } = lonlat(q);
  const v = lat * rows, row = Math.round(v), u = lon * cols + (row % 2 ? 0.5 : 0);
  return sq(u - Math.round(u)) + sq(v - row) < 0.055;
};

const HEAD_R = 26;
const CY = HEAD_R * 0.9;                 // the head sits up on a visible neck
const HX = 0.86, HY = 0.98, HZ = 0.9;    // a slimmer, longer face than the player's
/** The scarf: a band round her head, across the front of her hair at the hairline. */
const band = (lat: number, lon: number) => {
  const mid = 0.48 - 0.2 * (1 - Math.cos(lon)) / 2;  // high at the front, lower round the back
  return Math.abs(lat - mid) < 0.11 ? (lat - mid) / 0.11 : null;
};
/** A victory roll: auburn, curling round its own length, with dark lines between the curls. */
const curl = (side: number) => (q: V) => {
  const a = Math.atan2(q[1], q[0] * side);
  if (q[2] > 0.72) { // its end, at the front: the spiral
    const r = Math.hypot(q[0], q[1]), t = Math.atan2(q[1], q[0] * side);
    return Math.sin(r * 16 - t * 1.0) > 0.55 ? HAIR_DARK : mix(HAIR, HAIR_LIGHT, 0.5 * r);
  }
  if (Math.abs(Math.sin(a * 1.0 + q[2] * 7.5)) < 0.2) return HAIR_DARK;
  return mix(HAIR, HAIR_LIGHT, Math.max(0, q[1]) * 0.6);
};

export const DORIS: CastSpec = {
  name: 'doris',
  neckY: 64,
  bodyYaw: 0.55,
  // Body: neck, arms and hands (the rest is under the dress). She stands tall: the desk
  // comes to her waist, so the dress shows from there up.
  body: {
    part: 'body',
    shapes: ({ arms }) => {
      const up = arms === 'rest' ? 0 : arms === 'lift' ? 8 : 3, fwd = arms === 'rest' ? 0 : 2;
      const hx = arms === 'rest' ? 10.5 : 8;
      return [
        { c: [0, 61, -0.5], r: [5, 7.5, 4.8], base: SKIN },
        ...[-1, 1].flatMap((s): LayerShape[] => [
          { c: [s * 16.5, 49, 2], r: [4.3, 6.8, 4.6], base: SKIN },
          { c: [s * 13.5, 43 + up * 0.6, 8 + fwd], r: [3.8, 4.2, 7.5], base: SKIN },
          { c: [s * hx, 42 + up, 14.5 + fwd], r: [4.2, 3.9, 4.4], base: SKIN },
        ]),
      ];
    },
  },
  // Outfit: a yellow polka-dot dress with a round white collar, puffed sleeves and a red
  // belt; when she tidies, the stack of papers in her hands.
  outfit: {
    part: 'body',
    shapes: ({ arms }) => [
      { c: [0, 28, 0], r: [17, 15, 12.5], base: DRESS, surface: 'dress' },
      { c: [0, 47, 0], r: [14, 16.5, 10.5], base: DRESS, surface: 'torso' },
      ...[-1, 1].map((s): LayerShape => ({ c: [s * 15, 56, 0], r: [7, 6.5, 7], base: DRESS, surface: 'dress' })),
      ...(arms === 'rest' ? [] : [{ c: [0, 44 + (arms === 'lift' ? 9 : 3), 17], r: [10, 8, 1.4], base: hex('#f4efe2'), shade: (q: V) => (Math.abs(q[1] * 8 - Math.round(q[1] * 8)) < 0.12 && Math.abs(q[0]) < 0.7 ? hex('#a8a090') : null) } as LayerShape]),
    ],
    paint: {
      torso: () => (q) => {
        const { lon, lat } = lonlat(q);
        // The collar: two rounded white flaps at the front of the neck.
        if (lat > 0.66 && Math.cos(lon) > 0.25) return Math.abs(lon) < 0.06 ? hex('#d9cfb8') : COLLAR;
        if (Math.abs(lon) < 0.03 && Math.cos(lon) > 0 && lat > -0.2) return DRESS_DARK; // the front seam
        if (lat < -0.42 && lat > -0.6) return lat > -0.45 ? hex('#5e1a12') : hex('#a8321f'); // a red belt
        return dots(q) ? DOT : null;
      },
      dress: () => (q) => (dots(q) ? DOT : null),
    },
  },
  // Head: the player's toon head made grown-up: slimmer, smaller eyes with lashes,
  // defined brows, red lips.
  head: {
    part: 'head',
    shapes: () => [
      ...(relaxed ? [-1, 1].flatMap((s): LayerShape[] => [
        { c: [s * 21, 20, 1], r: [3.6, 5.1, 3.5], base: SKIN },
        { c: [s * 22, 16, 3], r: [2.6, 2.6, 2.6], base: COLLAR, spec: .55 },
      ]) : []),
      { c: [0, CY, 0], r: [HEAD_R * HX, HEAD_R * HY, HEAD_R * HZ], base: SKIN, surface: 'head' }],
    paint: {
      head: ({ blink }) => (q) => {
        const { lon, lat } = lonlat(q);
        for (const s of [-1, 1]) {
          const el = lon - s * 0.34, ea = lat + 0.06, o = s * el; // o > 0: the outer side
          if (blink) {
            if (Math.abs(el) < 0.12 && Math.abs(ea + 0.02 - 0.6 * sq(el)) < 0.026) return INK;
            if (o > 0.07 && o < 0.17 && Math.abs(ea + 0.04 + (o - 0.07) * 0.7) < 0.018) return INK; // lashes, down
          } else {
            if (sq(el / (relaxed ? .139 : castPass ? .118 : .105)) + sq(ea / (relaxed ? .184 : castPass ? .153 : .14)) < 1) {
              if (sq((el + 0.03) / (castPass ? .05 : .04)) + sq((ea - 0.045) / (castPass ? .056 : .045)) < 1) return WHITE;
              if (relaxed && sq((el - .045) / .025) + sq((ea + .087) / .028) < 1) return COLLAR;
              return relaxed && ea < -.04 ? BROW : INK;
            }
            // The lid line, heavier on top, and three lashes flicking out at the corner.
            if (sq(el / 0.125) + sq(ea / 0.165) < 1 && ea > 0.035) return INK;
            for (const k of [0, 1, 2]) {
              const bx = 0.06 + k * 0.03, by = 0.1 + k * 0.012, fx = o - bx, fy = ea - by;
              if (fx > 0 && fx < 0.06 && Math.abs(fy - fx * (1.3 - k * 0.35)) < 0.013) return INK;
            }
          }
          // Brows: defined, arched, darker than her hair.
          const bw = (el + s * 0.02) / 0.13;
          if (Math.abs(bw) < 1 && Math.abs(lat - 0.19 - 0.06 * (1 - sq(bw)) + s * el * 0.05) < 0.03 * (1 - 0.5 * Math.abs(bw))) return BROW;
          const b = sq((lon - s * 0.5) / (castPass ? .17 : .12)) + sq((lat + 0.27) / (castPass ? .095 : .06));
          if (b < 1) return mix(SKIN, BLUSH, 0.45 * (1 - b * b));
        }
        // Red lips: a cupid's-bow top lip, a fuller lower lip, a smile at the corners.
        const w = 0.17, x = lon / w;
        if (Math.abs(x) < 1) {
          const mid = -0.38 + 0.08 * sq(x) * Math.abs(x) * 0 + 0.05 * sq(x);  // the line between them, turning up
          const top = mid + 0.05 * (1 - sq(x)) - 0.015 * Math.exp(-sq(x / 0.15)); // the bow's dip
          const bot = mid - 0.065 * (1 - sq(x));
          if (lat < top && lat > mid + 0.006) return LIPS;
          if (lat <= mid + 0.006 && lat > mid - 0.008) return LIPS_DARK;
          if (lat <= mid - 0.008 && lat > bot) return lat > bot + 0.035 && Math.abs(x) < 0.4 ? LIPS_LIGHT : LIPS;
        }
        if (sq(lon / 0.04) + sq((lat + 0.23) / 0.03) < 1) return SKIN_DARK; // nose
        return null;
      },
    },
  },
  // Hair: deep auburn. Two victory rolls above the scarf band, the rest tucked behind it,
  // curls at the nape.
  hair: {
    part: 'head',
    shapes: () => [
      ...[-1, 1].map((s): LayerShape => ({ c: [s * HEAD_R * 0.34, CY + HEAD_R * 0.8, HEAD_R * 0.16], r: [HEAD_R * 0.31, HEAD_R * 0.3, HEAD_R * 0.58], base: HAIR, spec: 0.45, shade: curl(s) })),
      ...[-1, 1].map((s): LayerShape => ({ c: [s * HEAD_R * 0.6, CY - HEAD_R * 0.5, -HEAD_R * 0.36], r: [HEAD_R * 0.3, HEAD_R * 0.26, HEAD_R * 0.3], base: HAIR, shade: curl(s) })),
    ],
    paint: {
      head: () => (q) => {
        const { lon, lat } = lonlat(q), c = Math.cos(lon);
        const above = lat > 0.48 - 0.2 * (1 - c) / 2;
        if (above) return Math.abs(q[0]) < 0.035 && q[2] > 0 ? HAIR_DARK : mix(HAIR, HAIR_LIGHT, Math.max(0, Math.sin(lon * 18)) * 0.25); // the parting
        if (c < 0.3 && lat > -0.5) return Math.sin(lat * 22 + lon * 4) > 0.75 ? HAIR_DARK : HAIR; // sides and back, curled
        return null;
      },
    },
  },
  // Accessories: the teal headscarf, a band across the front of her hair, tied in a bow on
  // her right side.
  accessories: [{
    part: 'head',
    shapes: () => {
      const bx = -HEAD_R * 0.9, by = CY + HEAD_R * 0.36, z = HEAD_R * 0.12;
      return [
        { c: [bx - HEAD_R * 0.04, by, z], r: [HEAD_R * 0.15, HEAD_R * 0.14, HEAD_R * 0.14], base: SCARF_DARK },
        // Two loops, up and back, and two tails hanging down.
        { c: [bx - HEAD_R * 0.12, by + HEAD_R * 0.26, z + HEAD_R * 0.08], r: [HEAD_R * 0.13, HEAD_R * 0.26, HEAD_R * 0.18], base: SCARF, spec: 0.35 },
        { c: [bx - HEAD_R * 0.12, by + HEAD_R * 0.1, z - HEAD_R * 0.26], r: [HEAD_R * 0.12, HEAD_R * 0.18, HEAD_R * 0.24], base: SCARF, spec: 0.35 },
        { c: [bx - HEAD_R * 0.1, by - HEAD_R * 0.3, z + HEAD_R * 0.04], r: [HEAD_R * 0.09, HEAD_R * 0.24, HEAD_R * 0.11], base: SCARF_LIGHT },
      ];
    },
    paint: {
      head: () => (q) => {
        const { lon, lat } = lonlat(q), t = band(lat, lon);
        if (t === null) return null;
        if (Math.abs(t) > 0.8) return SCARF_DARK;                         // its hems
        return Math.sin(lon * 10 + t * 2) > 0.7 ? SCARF_LIGHT : SCARF;  // soft folds
      },
    },
  }],
};

// The Christmas brim replaces the scarf at the hairline. Keep the nape curls.
export const winterCap: Layer = {
  part: 'head',
  shapes: () => {
    const felt = hex('#d52e24'), fur = hex('#fff0d3');
    return [
      { c: [0, 43, -1], r: [22, 14, 22], base: felt },
      { c: [6, 51, -1], r: [15, 10, 15], base: felt },
      { c: [17, 49, 2], r: [10, 8, 9], base: felt },
      { c: [0, 36, 0], r: [24, 6, 25], base: fur },
      { c: [25, 40, 8], r: [6.5, 6.5, 6.5], base: fur },
    ];
  },
};

export const winterDoris: CastSpec = {
  ...DORIS, name: 'doris-winter',
  hair: {
    ...DORIS.hair,
    shapes: pose => [
      ...DORIS.hair.shapes!(pose).filter(s => s.c[1] < CY),
      // A little auburn curl visible under either end of the brim.
      ...[-1, 1].map((s): LayerShape => ({
        c: [s * 15, 31, 14], r: [6, 7, 6], base: HAIR, shade: curl(s),
      })),
    ],
  },
  accessories: [winterCap],
};
