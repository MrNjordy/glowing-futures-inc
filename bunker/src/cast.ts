import Phaser from 'phaser';
import { type Shader, type Shape, type V, hex, lonlat, mix, render, sq } from './toon';

// The cast: people who live in the rooms, in the player's style (the round toon head, the
// same eyes and shading), each built from layers: body, outfit, head, hair, accessories.
// A layer adds shapes (ellipsoids, as the toon renderer draws them) and can paint onto a
// named surface another layer made: the face on the head, a dress on the torso, a scarf
// over the hair. Later layers paint over earlier ones, so a new character is mostly a new
// outfit, hair and accessories on the same body and head.
//
// Each character is two sprites: the body (rendered in a few poses) and the head on its
// neck (rendered at several turns, eyes open and shut), so the head can turn on its own.
// Everything is rendered once at load; nothing comes from the art pack.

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
const PITCH = 0.42;       // seen from as high up as the player's head
const ARMS: Arms[] = ['rest', 'lift', 'tap'];
/** The head's turns, from looking screen-left to screen-right. */
export const TURNS = [-0.75, -0.5, -0.25, 0, 0.22, 0.44, 0.66, 0.88, 1.1];

function compose(spec: CastSpec, part: Part, pose: Pose): Shape[] {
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
function outline(px: Uint8ClampedArray, w: number, h: number) {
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

export type Built = { name: string; bw: number; bh: number; feetY: number; neck: { x: number; y: number }; hw: number; hh: number; neckY: number };

/** Renders a character's body poses and head turns into two textures (once per name). */
export function buildCast(scene: Phaser.Scene, spec: CastSpec): Built {
  const bw = 64 * RES, bh = 120 * RES, feetY = bh - 4 * RES, hw = 80 * RES, hh = 82 * RES, neckY = hh - 14 * RES;
  const neck = { x: bw / 2, y: feetY - spec.neckY * RES * Math.cos(PITCH) };
  const built = { name: spec.name, bw, bh, feetY, neck, hw, hh, neckY };
  if (scene.textures.exists(`${spec.name}-body`)) return built;
  const sheet = (key: string, fw: number, fh: number, frames: Uint8ClampedArray[]) => {
    const c = document.createElement('canvas'); c.width = fw * frames.length; c.height = fh;
    const ctx = c.getContext('2d')!;
    frames.forEach((px, i) => ctx.putImageData(new ImageData(px, fw, fh), i * fw, 0));
    const tex = scene.textures.addCanvas(key, c)!;
    frames.forEach((_, i) => tex.add(i, 0, i * fw, 0, fw, fh));
  };
  sheet(`${spec.name}-body`, bw, bh, ARMS.map((arms) => outline(render(compose(spec, 'body', { arms, blink: false }), spec.bodyYaw, bw, bh, feetY, PITCH), bw, bh)));
  sheet(`${spec.name}-head`, hw, hh, TURNS.flatMap((yaw) => [false, true].map((blink) => render(compose(spec, 'head', { arms: 'rest', blink }), yaw, hw, hh, neckY, PITCH))));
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
    this.body = scene.add.sprite(x, y, `${b.name}-body`, 0).setOrigin(0.5, b.feetY / b.bh).setScale(1 / RES).setDepth(depth).setPipeline('Light2D');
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

const SKIN = hex('#f6d0b0'), SKIN_DARK = hex('#e3a588'), INK = hex('#2a1c16'), WHITE = hex('#ffffff'), BLUSH = hex('#f2968a');
const RED = hex('#b8402a'), RED_LIGHT = hex('#e06a3e'), RED_DARK = hex('#7c2618');
const LIPS = hex('#c8283a'), LIPS_DARK = hex('#7e1426');
const SCARF = hex('#1e8f80'), SCARF_DARK = hex('#136a5e');
const DRESS = hex('#f2c33c'), DRESS_DARK = hex('#d29a1c'), DOT = hex('#fff6dc');
const COLLAR = hex('#fbf3e1');

/** Polka dots, painted by longitude/latitude so they wrap round her. */
const dots = (q: V, rows = 5.5, cols = 6) => {
  const { lon, lat } = lonlat(q);
  const v = lat * rows, row = Math.round(v), u = lon * cols + (row % 2 ? 0.5 : 0);
  return sq(u - Math.round(u)) + sq(v - row) < 0.06;
};

const HEAD_R = 27.5;
const CY = HEAD_R * 0.72;

export const DORIS: CastSpec = {
  name: 'doris',
  neckY: 55,
  bodyYaw: 0.55,
  // Body: neck, forearms and hands (the rest is under the dress).
  body: {
    part: 'body',
    shapes: ({ arms }) => {
      const up = arms === 'rest' ? 0 : arms === 'lift' ? 8 : 3, fwd = arms === 'rest' ? 0 : 2;
      const hx = arms === 'rest' ? 11 : 8.5;
      return [
        { c: [0, 54, 0], r: [6, 6, 5.5], base: SKIN },
        ...[-1, 1].flatMap((s): LayerShape[] => [
          { c: [s * 15, 40 + up * 0.6, 7 + fwd], r: [4.2, 4.6, 8], base: SKIN },
          { c: [s * hx, 38.5 + up, 14 + fwd], r: [4.8, 4.4, 4.8], base: SKIN },
        ]),
      ];
    },
  },
  // Outfit: a yellow polka-dot dress with a round white collar and puffed sleeves; when she
  // tidies, the stack of papers in her hands.
  outfit: {
    part: 'body',
    shapes: ({ arms }) => [
      { c: [0, 22, 0], r: [18, 16, 13], base: DRESS, surface: 'dress' },
      { c: [0, 40, 0], r: [15.5, 16, 11.5], base: DRESS, surface: 'torso' },
      ...[-1, 1].map((s): LayerShape => ({ c: [s * 16.5, 48.5, 0], r: [7.5, 7, 7.5], base: DRESS, surface: 'dress' })),
      ...[-1, 1].map((s): LayerShape => ({ c: [s * 17.5, 43, 2.5], r: [4.8, 6.5, 5], base: SKIN })),
      ...(arms === 'rest' ? [] : [{ c: [0, 40 + (arms === 'lift' ? 9 : 3), 17], r: [10, 8, 1.4], base: hex('#f4efe2'), shade: (q: V) => (Math.abs(q[1] * 8 - Math.round(q[1] * 8)) < 0.12 && Math.abs(q[0]) < 0.7 ? hex('#a8a090') : null) } as LayerShape]),
    ],
    paint: {
      torso: () => (q) => {
        const { lon, lat } = lonlat(q);
        // The collar: two rounded white flaps at the front of the neck.
        if (lat > 0.62 && Math.cos(lon) > 0.2) return Math.abs(lon) < 0.06 ? hex('#d9cfb8') : COLLAR;
        if (Math.abs(lon) < 0.03 && Math.cos(lon) > 0 && lat > -0.2) return DRESS_DARK; // the front seam
        if (lat < -0.55) return hex('#8c2a1e'); // a red belt
        return dots(q) ? DOT : null;
      },
      dress: () => (q) => (dots(q) ? DOT : null),
    },
  },
  // Head: the player's toon head, with her face: the same big eyes with lashes, red lips.
  head: {
    part: 'head',
    shapes: () => [{ c: [0, CY, 0], r: [HEAD_R, HEAD_R * 0.95, HEAD_R], base: SKIN, surface: 'head' }],
    paint: {
      head: ({ blink }) => (q) => {
        const { lon, lat } = lonlat(q);
        for (const s of [-1, 1]) {
          const el = lon - s * 0.36, ea = lat + 0.1;
          if (blink) {
            // Shut: a curved lid line with the lashes down.
            if (Math.abs(el) < 0.14 && Math.abs(ea + 0.03 - 0.5 * sq(el)) < 0.03) return INK;
            if (s * el > 0.08 && s * el < 0.17 && ea < -0.02 && ea > -0.08 && Math.abs(ea + 0.05 + (s * el - 0.12) * 0.6) < 0.02) return INK;
          } else {
            if (sq(el / 0.15) + sq(ea / 0.22) < 1) {
              if (sq((el + 0.05) / 0.06) + sq((ea - 0.08) / 0.07) < 1) return WHITE;
              if (sq((el - 0.055) / 0.028) + sq((ea + 0.09) / 0.028) < 1) return mix(INK, WHITE, 0.7);
              return INK;
            }
            // Lashes: a heavier upper lid and a flick at the outer corner.
            if (sq(el / 0.17) + sq(ea / 0.25) < 1 && ea > 0.06) return INK;
            const fx = s * el - 0.14, fy = ea - 0.17;
            if (fx > 0 && fx < 0.08 && Math.abs(fy - fx * 0.9) < 0.022) return INK;
          }
          // Brows: fine, arched, auburn.
          if (Math.abs(el) < 0.13 && Math.abs(lat - 0.22 - 0.05 * (1 - sq(el / 0.13))) < 0.022) return RED_DARK;
          const b = sq((lon - s * 0.6) / 0.13) + sq((lat + 0.3) / 0.065);
          if (b < 1) return mix(SKIN, BLUSH, 0.6 * (1 - b * b));
        }
        // A warm, brisk smile in red lipstick.
        const w = 0.2, top = -0.35 + 0.9 * sq(lon), bot = top - 0.1 * (1 - sq(lon / w));
        if (Math.abs(lon) < w && lat < top && lat > bot) return Math.abs(lat - (top - 0.042)) < 0.012 ? LIPS_DARK : LIPS;
        if (sq(lon / 0.045) + sq((lat + 0.23) / 0.035) < 1) return SKIN_DARK;
        return null;
      },
    },
  },
  // Hair: red victory rolls on top, the rest tucked under the scarf, curls at the nape.
  hair: {
    part: 'head',
    shapes: () => {
      const roll = (q: V) => mix(RED, RED_LIGHT, Math.max(0, Math.sin(q[2] * 9 + q[1] * 3)) * 0.4);
      return [
        ...[-1, 1].map((s): LayerShape => ({ c: [s * HEAD_R * 0.38, CY + HEAD_R * 0.64, HEAD_R * 0.3], r: [HEAD_R * 0.33, HEAD_R * 0.31, HEAD_R * 0.46], base: RED, spec: 0.5, shade: roll })),
        ...[-1, 1].map((s): LayerShape => ({ c: [s * HEAD_R * 0.66, CY - HEAD_R * 0.5, -HEAD_R * 0.32], r: [HEAD_R * 0.3, HEAD_R * 0.26, HEAD_R * 0.3], base: RED, shade: roll })),
      ];
    },
    paint: {
      head: () => (q) => {
        const { lat } = lonlat(q);
        if (q[2] > 0.15 && lat > 0.5) return RED;                  // the front, under the rolls
        if (q[2] <= 0.15 && lat > -0.5 && lat < -0.12) return mix(RED, RED_DARK, 0.3); // below the scarf
        return null;
      },
    },
  },
  // Accessories: a teal headscarf over the back of her head, tied in a bow on top.
  accessories: [{
    part: 'head',
    shapes: () => [
      { c: [0, CY + HEAD_R * 0.96, -HEAD_R * 0.12], r: [HEAD_R * 0.15, HEAD_R * 0.13, HEAD_R * 0.13], base: SCARF_DARK },
      ...[-1, 1].map((s): LayerShape => ({ c: [s * HEAD_R * 0.3, CY + HEAD_R * 1.02, -HEAD_R * 0.16], r: [HEAD_R * 0.27, HEAD_R * 0.15, HEAD_R * 0.11], base: SCARF, spec: 0.3 })),
    ],
    paint: {
      head: () => (q) => {
        const { lat } = lonlat(q);
        if (q[2] <= 0.15 && lat >= -0.12) return Math.sin(q[0] * 14 + q[1] * 6) > 0.85 ? SCARF_DARK : SCARF; // folds
        if (Math.abs(q[2] - 0.15) < 0.05 && lat > -0.12) return SCARF_DARK; // its edge
        return null;
      },
    },
  }],
};
