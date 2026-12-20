import { useLocalArt } from './localArt';
import Phaser from 'phaser';
import { HW, HH } from './iso';

// Art from the PVGames "Doomsday Tiles Bunker" pack, bought separately and kept out
// of git. If a file is missing, a flat-shaded placeholder of the same size is drawn.
const DIR = 'assets/pvgames/Doomsday Tiles Bunker/';

type Spec =
  | { kind: 'floor'; color: number }
  | { kind: 'wall'; dir: 'ne' | 'nw'; w: number; h: number; color: number }
  | { kind: 'box'; fw: number; fh: number; height: number; color: number; accent?: number };

export const ART: Record<string, { file: string; spec: Spec }> = {
  floor:     { file: 'Interior_Floor9_3.png', spec: { kind: 'floor', color: 0x3a3530 } },
  wallNE:    { file: 'Interior_Wall8_3.png',  spec: { kind: 'wall', dir: 'ne', w: 235, h: 310, color: 0x2b2824 } },
  wallNW:    { file: 'Interior_Wall8_4.png',  spec: { kind: 'wall', dir: 'nw', w: 236, h: 309, color: 0x24211e } },
  door:      { file: 'WallDoor2_3.png',       spec: { kind: 'wall', dir: 'ne', w: 195, h: 225, color: 0x3d3630 } },
  corner:    { file: 'WallCorner1_8.png',     spec: { kind: 'box', fw: 0.6, fh: 0.6, height: 120, color: 0x2a2724 } },
  bed:       { file: 'Bed1_6.png',            spec: { kind: 'box', fw: 1, fh: 2, height: 90, color: 0x8a4a22, accent: 0xe07a26 } },
  bed2:      { file: 'Bed1_6.png',            spec: { kind: 'box', fw: 1, fh: 2, height: 90, color: 0x8a4a22, accent: 0xe07a26 } },
  terminal:  { file: 'Computer1_5.png',       spec: { kind: 'box', fw: 1, fh: 1, height: 95, color: 0xb8a888, accent: 0xc8ff7a } },
  shelfFood: { file: 'Shelf2_6.png',          spec: { kind: 'box', fw: 1, fh: 1, height: 100, color: 0x7a4a2a, accent: 0xf0a83a } },
  shelfFood2:{ file: 'Shelf1_6.png',          spec: { kind: 'box', fw: 1, fh: 1, height: 100, color: 0x7a4a2a, accent: 0xf0a83a } },
  locker:    { file: 'Locker1_5.png',         spec: { kind: 'box', fw: 0.6, fh: 0.6, height: 90, color: 0x2e3a22 } },
  bin:       { file: 'TrashBin1_5.png',       spec: { kind: 'box', fw: 0.3, fh: 0.3, height: 30, color: 0x5a6a66 } },
  // The Lobby's lounge (recoloured there). The TV and its stand: _5 faces +gx.
  sideTable: { file: 'Table1_5.png',          spec: { kind: 'box', fw: 0.6, fh: 0.5, height: 30, color: 0x6a4428 } },
  tvWood:    { file: 'TV2_5.png',             spec: { kind: 'box', fw: 0.5, fh: 0.4, height: 40, color: 0x7a4a26 } },
  tvStand:   { file: 'Table2_5.png',          spec: { kind: 'box', fw: 0.5, fh: 0.9, height: 30, color: 0x8a5a30 } },
  generator: { file: 'Machine4_5.png',        spec: { kind: 'box', fw: 2, fh: 2, height: 120, color: 0x2a2826, accent: 0xf0a83a } },
  radMachine:{ file: 'Machine2_5.png',        spec: { kind: 'box', fw: 1, fh: 1, height: 115, color: 0x1e2420, accent: 0xc8ff7a } },
  table:     { file: 'Table1_5.png',          spec: { kind: 'box', fw: 1, fh: 1, height: 40, color: 0x5a4a3a } },
  chair:     { file: 'Chair1_5.png',          spec: { kind: 'box', fw: 0.5, fh: 0.5, height: 45, color: 0x4a4038 } },
  radio:     { file: 'Radio1_5.png',          spec: { kind: 'box', fw: 0.15, fh: 0.15, height: 10, color: 0x6a5a40 } },
  lampNE:    { file: 'MountedLight1_5.png',   spec: { kind: 'box', fw: 0.3, fh: 0.3, height: 14, color: 0xf0a83a } },
  lampNW:    { file: 'MountedLight1_6.png',   spec: { kind: 'box', fw: 0.3, fh: 0.3, height: 14, color: 0xf0a83a } },
  radPanel:  { file: 'LightPanel1_3.png',     spec: { kind: 'box', fw: 0.6, fh: 0.6, height: 2, color: 0x5aff3a } },
  grate:     { file: 'FloorGrate1_5.png',     spec: { kind: 'box', fw: 0.6, fh: 0.6, height: 2, color: 0x2a2a2a } },
  rug:       { file: 'Rug1_3.png',            spec: { kind: 'box', fw: 0.7, fh: 0.5, height: 1, color: 0x3a2e26 } },
  foodBox:   { file: 'FoodBox1_5.png',        spec: { kind: 'box', fw: 0.16, fh: 0.16, height: 12, color: 0x9a7a4a } },
  foodBox2:  { file: 'FoodBox4_5.png',        spec: { kind: 'box', fw: 0.16, fh: 0.16, height: 12, color: 0x8a6a3a } },
  carton:    { file: 'FoodCarton2_5.png',     spec: { kind: 'box', fw: 0.1, fh: 0.1, height: 8, color: 0xd0c0a0 } },
  can:       { file: 'FoodCan1_3.png',        spec: { kind: 'box', fw: 0.1, fh: 0.1, height: 6, color: 0x9a9a9a } },
};

export function preloadArt(scene: Phaser.Scene) {
  scene.load.setPath('');
  // ?noart previews the placeholder look even when the pack is installed.
  if (!useLocalArt) return;
  for (const [key, { file }] of Object.entries(ART)) scene.load.image(key, encodeURI(DIR + file));
  // A missing pack is expected for anyone who cloned the repo without buying it.
  scene.load.on('loaderror', () => { /* handled by ensurePlaceholders */ });
}

/** Draw a stand-in for every texture that did not load. Returns true if the real art is present. */
export function ensurePlaceholders(scene: Phaser.Scene): boolean {
  let real = true;
  for (const [key, { spec }] of Object.entries(ART)) {
    if (scene.textures.exists(key)) continue;
    real = false;
    const g = scene.make.graphics({}, false);
    if (spec.kind === 'floor') {
      const w = 442, h = 314;
      g.fillStyle(spec.color).fillPoints([p(w / 2, 0), p(w, h / 2), p(w / 2, h), p(0, h / 2)], true);
      g.lineStyle(1, 0x000000, 0.35);
      for (let i = 1; i < 4; i++) {
        g.lineBetween(w / 2 + (i * w) / 8, (i * h) / 8, (i * w) / 8, h / 2 + (i * h) / 8);
        g.lineBetween(w / 2 - (i * w) / 8, (i * h) / 8, w - (i * w) / 8, h / 2 + (i * h) / 8);
      }
      g.generateTexture(key, w, h);
    } else if (spec.kind === 'wall') {
      const { w, h } = spec, drop = (w - 14) * (HH / HW);
      const pts = spec.dir === 'ne'
        ? [p(0, 0), p(w - 14, drop), p(w - 14, h), p(0, h - drop)]
        : [p(14, drop), p(w, 0), p(w, h - drop), p(14, h)];
      g.fillStyle(spec.color).fillPoints(pts, true);
      g.lineStyle(2, 0x000000, 0.4).strokePoints(pts, true);
      g.generateTexture(key, w, h);
    } else {
      const bw = (spec.fw + spec.fh) * HW, top = spec.height;
      const bh = (spec.fw + spec.fh) * HH + top;
      const a = p(spec.fw * HW, 0), b = p(bw, spec.fw * HH), c = p(spec.fh * HW, (spec.fw + spec.fh) * HH), d = p(0, spec.fh * HH);
      const down = (q: Phaser.Math.Vector2) => p(q.x, q.y + top);
      g.fillStyle(shade(spec.color, 0.7)).fillPoints([d, c, down(c), down(d)], true);
      g.fillStyle(shade(spec.color, 0.5)).fillPoints([c, b, down(b), down(c)], true);
      g.fillStyle(spec.color).fillPoints([a, b, c, d], true);
      if (spec.accent !== undefined) g.fillStyle(spec.accent).fillRect(d.x + 4, d.y + top * 0.3, Math.max(3, (c.x - d.x) * 0.5), 4);
      g.generateTexture(key, Math.ceil(bw), Math.ceil(bh));
    }
    g.destroy();
  }
  return real;
}

const p = (x: number, y: number) => new Phaser.Math.Vector2(x, y);
function shade(c: number, k: number) {
  const r = ((c >> 16) & 255) * k, g = ((c >> 8) & 255) * k, b = (c & 255) * k;
  return (r << 16) | (g << 8) | b;
}
