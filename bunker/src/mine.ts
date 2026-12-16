import Phaser from 'phaser';
import logoUrl from '../../website/assets/logo.webp';
import { C, decal, text } from './decor';
import { HH, HW, iso } from './iso';
import { type Pt, canvas, poly, put, rng, standing } from './draw';
import { Elevator, cutLift } from './elevator';
import type { BunkerScene } from './BunkerScene';
import type { RoomContent } from './rooms';

// Mine Shaft No. 1, down the elevator: a cave cut into the rock, nothing like the Lobby.
// The floor is packed earth and stone with worn plank walkways and a rail track across
// the front, coming out of a timbered tunnel in the left wall. Rough rock walls, held up
// with heavy timber sets and steel props, pipes and cables along them, faint green veins
// glowing in the rock; the gold stripe only on a few steel plates. It's dark: warm work
// lamps strung across on cables make pools of light, the veins add green, dust hangs in
// the air, and a soft light goes where he goes, so he's always easy to see.
//
// The landmark, at the back: the old deep borer that dug the place, half buried in the
// rock face, our badge on its side, its bit still slowly turning, bottle caps glinting
// in the rock round it. The middle is left clear for a desk and a shift terminal.

const FT = 70, K = HH / HW, SX = HW / FT;
const WALL_H = 280;
const U = 100; // floor drawing units per tile
const W = 18, H = 13;

/** The floor: cut into the rock, uneven all round (clockwise on screen, from the back corner). */
const OUTLINE: [number, number][] = [
  [0, 0], [16.8, 0], [17.3, 0.6], [17.9, 1.5], [17.6, 2.9], [18, 4.2], [17.5, 5.6], [17.9, 7.0], [17.2, 8.3], [18, 9.2],
  [18, 11.2], [17.1, 11.9], [15.6, 12.6], [13.8, 12.1], [12.0, 12.9], [10.1, 12.4], [8.2, 13], [6.4, 12.5], [4.6, 12.9],
  [3.0, 12.2], [1.6, 12.4], [0.6, 11.7], [0, 11.3],
];
const NE_LEN = 16.8, NW_LEN = 11.3;
/** The rail track, along gx, and the tunnel it comes out of in the left wall. */
const RAIL = { gy: 9.95, gauge: 0.6, tunnel: { half: 0.8, h: 150 } };
/** The deep borer: its body comes out of the back wall at `gx` and lies along gy. */
const BORER = { gx: 7.4, r: 108, zc: 92, body: 2.3, collar: 0.2, bit: 2.3 };
const ELEV = 14.5;
/** Plank walkways, as runs from one point to the next (tiles). */
const WALKS: [number, number][][] = [
  [[ELEV, 0.25], [ELEV, 5.6], [4.4, 5.6]],
  [[10.9, 5.6], [10.9, 11.9]],
  [[2.2, 7.4], [4.4, 7.4], [4.4, 5.6]],
];
/** The work lamps (bulb position, tiles, and height px), strung on cables from the walls. */
const LAMPS: [number, number, number][] = [[3.6, 3.0, 168], [11.6, 2.6, 176], [15.8, 5.0, 170], [3.4, 8.8, 164], [9.4, 7.0, 178], [14.6, 9.8, 168]];
const WARM = 0xffb867;

export class Mine implements RoomContent {
  static OUTLINE = OUTLINE;
  private scene: BunkerScene;
  private bit: Phaser.Textures.CanvasTexture;
  private bitCv: ReturnType<typeof standing>;
  private turn = 0;
  private veins: Phaser.GameObjects.Image[] = [];
  private glints: { img: Phaser.GameObjects.Image; t: number; next: number }[] = [];
  private redraw = 0;

  static preload(scene: Phaser.Scene) { scene.load.image('mineLogo', logoUrl); }

  constructor(scene: BunkerScene) {
    this.scene = scene;
    const rand = rng(41);
    const logo = scene.textures.exists('mineLogo') ? scene.textures.get('mineLogo').getSourceImage() as HTMLImageElement : null;

    // The floor.
    put(scene, 'mineFloor', paintFloor(rng(5)));
    scene.add.image(iso(0, H).x, 0, 'mineFloor').setOrigin(0, 0).setDepth(-10000).setPipeline('Light2D');

    // The tunnel the rails come out of, behind its opening in the left wall.
    const nwOrigin = { x: iso(0, NW_LEN).x, y: -WALL_H };
    put(scene, 'mineTunnel', paintTunnel(nwOrigin));
    scene.add.image(nwOrigin.x, nwOrigin.y, 'mineTunnel').setOrigin(0, 0).setDepth(-5001).setPipeline('Light2D');

    // The walls: rock, timber, steel, pipes, cables, and the veins (drawn again, glowing, on top).
    const veinsNE: Vein[] = [], veinsNW: Vein[] = [], caps: { x: number; y: number }[] = [];
    decal(scene, 'mineWallNE', 'ne', NE_LEN, WALL_H, (ctx, w, h) => {
      paintRock(ctx, w, h, rand, veinsNE);
      crater(ctx, BORER.gx * FT, h - BORER.zc, BORER.r + 26, rand, caps);
      for (const u of [1.6, 4.4, 10.6, 12.4]) timberSet(ctx, u * FT, h, rand);
      steelProp(ctx, 16.2 * FT, h, rand);
      plate(ctx, 2.9 * FT, h - 150, 54, 64, rand, true);
      plate(ctx, (ELEV - 1.55) * FT, h - 268, 3.1 * FT, 268, rand, true);
      pipes(ctx, w, h, rand, [[0, 5.6], [9.2, 13.0], [15.9, NE_LEN]]);
      cables(ctx, [[0.2, 1.6], [1.6, 4.4], [10.6, 12.4]], h, rand);
      jaggedTop(ctx, w, rand);
      cutLift(ctx, ELEV, h);
    });
    decal(scene, 'mineWallNW', 'nw', NW_LEN, WALL_H, (ctx, w, h) => {
      paintRock(ctx, w, h, rand, veinsNW);
      const tu = (NW_LEN - RAIL.gy) * FT;
      for (const gy of [2.6, 6.0]) timberSet(ctx, (NW_LEN - gy) * FT, h, rand);
      plate(ctx, (NW_LEN - 4.3) * FT, h - 150, 54, 64, rand, true);
      steelProp(ctx, (NW_LEN - 7.9) * FT, h, rand);
      pipes(ctx, w, h, rand, [[0, NW_LEN]]);
      cables(ctx, [[NW_LEN - 6.0, NW_LEN - 2.6]], h, rand);
      jaggedTop(ctx, w, rand);
      ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.fillRect(tu - RAIL.tunnel.half * FT, h - RAIL.tunnel.h, RAIL.tunnel.half * 2 * FT, RAIL.tunnel.h); ctx.restore();
      portal(ctx, tu, h, rand);
    });
    scene.add.image(0, -WALL_H, 'mineWallNE').setOrigin(0, 0).setDepth(-5000).setPipeline('Light2D');
    scene.add.image(nwOrigin.x, nwOrigin.y, 'mineWallNW').setOrigin(0, 0).setDepth(-5000).setPipeline('Light2D');
    decal(scene, 'mineVeinsNE', 'ne', NE_LEN, WALL_H, (ctx) => glowVeins(ctx, veinsNE));
    decal(scene, 'mineVeinsNW', 'nw', NW_LEN, WALL_H, (ctx) => glowVeins(ctx, veinsNW));
    this.veins.push(
      scene.add.image(0, -WALL_H, 'mineVeinsNE').setOrigin(0, 0).setDepth(-4990).setBlendMode(Phaser.BlendModes.ADD),
      scene.add.image(nwOrigin.x, nwOrigin.y, 'mineVeinsNW').setOrigin(0, 0).setDepth(-4990).setBlendMode(Phaser.BlendModes.ADD),
    );
    // Caps in the rock round the borer catch the light now and then.
    for (const c of caps) {
      const p = iso(c.x / FT, 0);
      const img = scene.add.image(p.x, p.y - (WALL_H - c.y), 'glow').setTint(0xfff6d0).setBlendMode(Phaser.BlendModes.ADD).setScale(0.05).setAlpha(0).setDepth(-4980);
      this.glints.push({ img, t: 0, next: Math.random() * 4 });
    }

    // The deep borer: its body (drawn once) and its bit (turning, drawn as it goes).
    const body = paintBorerBody(logo, rng(13));
    put(scene, 'mineBorer', body.c);
    const at = iso(BORER.gx, 0);
    const ox = BORER_BOX.ox, oy = BORER_BOX.oy;
    scene.add.image(at.x, at.y, 'mineBorer').setOrigin(ox / body.c.width, oy / body.c.height).setDepth(BORER.gx + 1.2).setPipeline('Light2D');
    this.bitCv = borerCanvas();
    this.bit = scene.textures.createCanvas('mineBit', this.bitCv.c.width, this.bitCv.c.height)!;
    scene.add.image(at.x, at.y, 'mineBit').setOrigin(ox / this.bitCv.c.width, oy / this.bitCv.c.height).setDepth(BORER.gx + BORER.body + 1.0).setPipeline('Light2D');
    this.drawBit();
    const rb = BORER.r / FT;
    scene.solids.push({ x0: BORER.gx - rb, y0: 0, x1: BORER.gx + rb, y1: BORER.body + BORER.collar }, { x0: BORER.gx - 0.75, y0: BORER.body, x1: BORER.gx + 0.75, y1: BORER.body + BORER.bit - 0.3 });
    // Its sign, on a stake by the bit.
    const sign = paintSign();
    put(scene, 'mineSign', sign.c);
    const sp = iso(BORER.gx + rb + 0.55, 2.9);
    scene.add.image(sp.x, sp.y, 'mineSign').setOrigin(SIGN.ox / sign.c.width, SIGN.oy / sign.c.height).setDepth(BORER.gx + rb + 0.55 + 2.9).setPipeline('Light2D');
    scene.solids.push({ x0: BORER.gx + rb + 0.45, y0: 2.8, x1: BORER.gx + rb + 0.65, y1: 3.0 });

    // Rock left where the cave was cut: at the end of the back wall, in the corners.
    const piles: [number, number, number, number, number][] = [[16.15, 0.05, 1.3, 1.0, 120], [0.05, 10.75, 0.8, 0.6, 70], [1.7, 11.35, 1.3, 0.75, 60], [16.55, 6.6, 1.0, 1.0, 95], [0.05, 0.05, 1.0, 1.1, 150]];
    piles.forEach(([gx, gy, fw, fh, tall], i) => {
      const s = paintRocks(fw, fh, tall, rng(70 + i));
      put(scene, `mineRocks${i}`, s.c);
      scene.prop(`mineRocks${i}`, gx, gy, fw, fh, { dy: 14 });
    });

    // The elevator, the same car as upstairs.
    new Elevator(scene, ELEV);

    // Light: work lamps hanging on their cords from the rock overhead, pools of warm
    // light under them, dust drifting through.
    const bulbs = LAMPS.map(([gx, gy, z]) => { const p = iso(gx, gy); return { x: p.x, y: p.y - z }; });
    put(scene, 'mineCord', cord());
    const g = scene.add.graphics().setDepth(4900);
    LAMPS.forEach(([gx, gy], i) => {
      const b = bulbs[i], f = iso(gx, gy);
      scene.add.image(b.x, b.y - 4, 'mineCord').setOrigin(0.5, 1).setDepth(4899);
      g.fillStyle(0x2a3a30).fillTriangle(b.x - 10, b.y + 2, b.x + 10, b.y + 2, b.x, b.y - 6);
      g.fillStyle(0x1a2620).fillRect(b.x - 10, b.y + 1, 20, 2);
      g.fillStyle(0xfff2cc).fillCircle(b.x, b.y + 5, 3.6);
      g.lineStyle(1, 0x3a2e20, 0.9).strokeCircle(b.x, b.y + 5, 5);
      scene.addLamp({ x: b.x, y: b.y + 5 }, f, WARM, { radius: 330, intensity: 1.55, pool: 1.25, poolAlpha: 0.22 });
    });
    // The veins' green: by the borer, and along the left wall.
    const v1 = iso(3.0, 1.0), v2 = iso(1.0, 5.2);
    scene.addLamp({ x: v1.x, y: v1.y - 120 }, v1, 0x7dff5a, { radius: 420, intensity: 0.5, pool: 1.6, poolAlpha: 0.07, halo: false, pulse: true });
    scene.addLamp({ x: v2.x, y: v2.y - 120 }, v2, 0x7dff5a, { radius: 380, intensity: 0.42, pool: 1.4, poolAlpha: 0.06, halo: false, pulse: true });
    // Dust in the air, all over, slow.
    const mid = iso(9, 6.5);
    scene.add.particles(mid.x, mid.y - 120, 'mote', {
      x: { min: -700, max: 700 }, y: { min: -260, max: 260 }, lifespan: 9000, speedY: { min: -3, max: 3 }, speedX: { min: -4, max: 4 },
      alpha: { start: 0, end: 0, ease: (t: number) => Math.sin(t * Math.PI) * 0.5 }, scale: { min: 0.3, max: 0.8 },
      frequency: 60, tint: [0xd8c0a0, 0xb8a080], blendMode: Phaser.BlendModes.ADD,
    }).setDepth(4600);
  }

  rad(p: { x: number; y: number }) {
    // Higher by the veins and the borer.
    const d = Math.min(Math.hypot(p.x - BORER.gx, p.y - 1.2), Math.hypot(p.x - 1, p.y - 5));
    return 0.21 + 0.9 / (d * d + 2) + Math.random() * 0.04;
  }

  update(dt: number, time: number) {
    this.turn += dt * 0.55;
    if ((this.redraw -= dt) <= 0) { this.redraw = 1 / 30; this.drawBit(); }
    const pulse = 0.55 + 0.25 * Math.sin(time / 900) + 0.08 * Math.sin(time / 210);
    for (const v of this.veins) v.setAlpha(pulse);
    for (const g of this.glints) {
      g.next -= dt;
      if (g.next <= 0 && g.t <= 0) { g.t = 0.5; g.next = 2 + Math.random() * 6; }
      if (g.t > 0) { g.t -= dt; const k = Math.sin((1 - g.t / 0.5) * Math.PI); g.img.setAlpha(0.9 * k).setScale(0.03 + 0.05 * k, 0.02 + 0.03 * k); } else g.img.setAlpha(0);
    }
  }

  private drawBit() {
    const { ctx, c } = this.bitCv;
    ctx.clearRect(0, 0, c.width, c.height);
    paintBit(ctx, this.bitCv.P, this.turn);
    const t = this.bit.getContext(); t.clearRect(0, 0, c.width, c.height); t.drawImage(c, 0, 0); this.bit.refresh();
  }
}

// ---------- floor ----------

function paintFloor(rand: () => number) {
  const { c, ctx } = canvas((W + H) * HW, (W + H) * HH);
  ctx.setTransform(HW / U, HH / U, -HW / U, HH / U, H * HW, 0);
  ctx.beginPath(); OUTLINE.forEach(([x, y]) => ctx.lineTo(x * U, y * U)); ctx.closePath(); ctx.clip();
  // Packed earth, darker and lighter patches, grey stone showing through.
  ctx.fillStyle = '#4a3d31'; ctx.fillRect(0, 0, W * U, H * U);
  for (let n = 0; n < 140; n++) {
    const x = rand() * W * U, y = rand() * H * U, r = 40 + rand() * 160;
    const col = [[60, 48, 38], [88, 72, 56], [70, 68, 62], [52, 44, 36]][Math.floor(rand() * 4)];
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${col.join(',')},${0.35 + rand() * 0.3})`); g.addColorStop(1, `rgba(${col.join(',')},0)`);
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let n = 0; n < 34; n++) slab(ctx, rand() * W * U, rand() * H * U, 18 + rand() * 40, rand);
  for (let n = 0; n < 2600; n++) { // gravel
    const x = rand() * W * U, y = rand() * H * U, r = 1.2 + rand() * 3.2;
    ctx.fillStyle = `rgba(${rand() < 0.5 ? '30,24,18' : '130,118,100'},${0.3 + rand() * 0.4})`;
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.8, rand() * 3, 0, Math.PI * 2); ctx.fill();
  }
  // Boot-worn tracks along the walkways and the rails.
  ctx.lineCap = 'round';
  for (const run of WALKS) { ctx.strokeStyle = 'rgba(30,22,16,0.28)'; ctx.lineWidth = 150; ctx.beginPath(); run.forEach(([x, y]) => ctx.lineTo(x * U, y * U)); ctx.stroke(); }
  // Darker along the foot of the walls.
  const shade = (x0: number, y0: number, x1: number, y1: number) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, 'rgba(10,8,6,0.55)'); g.addColorStop(1, 'rgba(10,8,6,0)'); return g; };
  ctx.fillStyle = shade(0, 0, 0, 120); ctx.fillRect(0, 0, W * U, 120);
  ctx.fillStyle = shade(0, 0, 120, 0); ctx.fillRect(0, 0, 120, H * U);
  // The rails: sleepers, then the two rails, a little rust.
  const r0 = (RAIL.gy - RAIL.gauge / 2) * U, r1 = (RAIL.gy + RAIL.gauge / 2) * U;
  for (let x = 6; x < W * U; x += 44 + rand() * 6) {
    const j = (rand() - 0.5) * 6, wd = 18 + rand() * 4;
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x + 3, r0 - 22 + j + 3, wd, r1 - r0 + 44);
    ctx.fillStyle = rand() < 0.15 ? '#5a4632' : '#3e2e20'; ctx.fillRect(x, r0 - 22 + j, wd, r1 - r0 + 44);
    ctx.fillStyle = 'rgba(255,230,190,0.08)'; ctx.fillRect(x, r0 - 22 + j, 3, r1 - r0 + 44);
  }
  for (const y of [r0, r1]) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, y - 1, W * U, 9);
    ctx.fillStyle = '#4a4440'; ctx.fillRect(0, y - 4, W * U, 8);
    ctx.fillStyle = '#b8b0a0'; ctx.fillRect(0, y - 4, W * U, 2.5);
    for (let x = 0; x < W * U; x += 6) if (rand() < 0.25) { ctx.fillStyle = `rgba(140,66,24,${0.3 + rand() * 0.4})`; ctx.fillRect(x, y - 2, 5, 4); }
    for (let x = 0; x < W * U; x += 300) { ctx.fillStyle = '#2a2622'; ctx.fillRect(x, y - 5, 4, 10); }
  }
  // Plank walkways, laid across the way they go, some loose, one or two missing.
  for (const run of WALKS) for (let i = 0; i + 1 < run.length; i++) walkway(ctx, run[i], run[i + 1], rand);
  // Stones along the cut edges at the front.
  OUTLINE.forEach(([ax, ay], i) => {
    const [bx, by] = OUTLINE[(i + 1) % OUTLINE.length];
    if ((by - ay) - (bx - ax) <= 0.001 && !(ax === 0 && bx === 0)) { /* back edges */ }
    const nx = by - ay, ny = -(bx - ax);
    if (nx + ny <= 0.001) return;
    const len = Math.hypot(bx - ax, by - ay);
    for (let t = 0; t < len; t += 0.18) {
      const k = t / len, x = (ax + (bx - ax) * k) * U - (nx / len) * (10 + rand() * 18), y = (ay + (by - ay) * k) * U - (ny / len) * (10 + rand() * 18);
      slab(ctx, x, y, 8 + rand() * 14, rand, true);
    }
  });
  return c;
}

function slab(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rand: () => number, dark = false) {
  const n = 6 + Math.floor(rand() * 3), pts: Pt[] = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, rr = r * (0.7 + rand() * 0.45); pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
  const v = dark ? 50 + rand() * 20 : 76 + rand() * 30;
  poly(ctx, pts.map(([px, py]) => [px + 3, py + 3] as Pt), 'rgba(0,0,0,0.35)');
  poly(ctx, pts, `rgb(${v},${v - 4},${v - 10})`);
  ctx.strokeStyle = 'rgba(255,240,220,0.12)'; ctx.lineWidth = 2; ctx.beginPath(); pts.slice(n / 2).forEach(([px, py]) => ctx.lineTo(px, py)); ctx.stroke();
}

function walkway(ctx: CanvasRenderingContext2D, a: [number, number], b: [number, number], rand: () => number) {
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) * U, ux = dx / Math.hypot(dx, dy), uy = dy / Math.hypot(dx, dy);
  ctx.save(); ctx.translate(a[0] * U, a[1] * U); ctx.transform(ux, uy, -uy, ux, 0, 0);
  const half = 44;
  for (let s = -half; s < len + half; s += 24 + rand() * 3) {
    if (rand() < 0.04) continue; // one gone
    const wd = 20 + rand() * 3, j = (rand() - 0.5) * 8, rot = (rand() - 0.5) * 0.06;
    ctx.save(); ctx.translate(s, j); ctx.rotate(rot);
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(3, -half + 3, wd, half * 2);
    const v = [[120, 88, 56], [104, 76, 48], [134, 100, 64], [96, 72, 48]][Math.floor(rand() * 4)];
    ctx.fillStyle = `rgb(${v.join(',')})`; ctx.fillRect(0, -half, wd, half * 2);
    for (let k = 0; k < 4; k++) { ctx.fillStyle = 'rgba(40,26,14,0.3)'; ctx.fillRect(1 + rand() * (wd - 2), -half, 1, half * 2); }
    ctx.fillStyle = 'rgba(255,230,190,0.1)'; ctx.fillRect(0, -half, 2, half * 2);
    ctx.fillStyle = 'rgba(30,20,12,0.5)'; ctx.fillRect(0, -half, wd, 3); ctx.fillRect(0, half - 3, wd, 3);
    ctx.fillStyle = '#2a2620'; for (const y of [-half + 8, half - 8]) { ctx.beginPath(); ctx.arc(wd / 2, y, 2, 0, Math.PI * 2); ctx.fill(); }
    // Mud worn into the middle.
    ctx.fillStyle = 'rgba(60,44,30,0.25)'; ctx.fillRect(0, -14 + (rand() - 0.5) * 10, wd, 28);
    ctx.restore();
  }
  ctx.restore();
}

// ---------- walls ----------

type Vein = Pt[];

function paintRock(ctx: CanvasRenderingContext2D, w: number, h: number, rand: () => number, veins: Vein[]) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#1d1814'); g.addColorStop(0.5, '#2e2620'); g.addColorStop(1, '#3a3028');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  // Rough faces of rock, each lit from above.
  const tones = ['#3b332c', '#453b32', '#2f2823', '#4d433a', '#36302b', '#403a34'];
  for (let n = 0; n < (w * h) / 700; n++) {
    const x = rand() * w, y = rand() * h, r = 12 + rand() * 30, m = 5 + Math.floor(rand() * 3), pts: Pt[] = [];
    for (let i = 0; i < m; i++) { const a = (i / m) * Math.PI * 2 + rand() * 0.5, rr = r * (0.6 + rand() * 0.5); pts.push([x + Math.cos(a) * rr * 1.3, y + Math.sin(a) * rr * 0.8]); }
    poly(ctx, pts, tones[Math.floor(rand() * tones.length)]);
    ctx.strokeStyle = 'rgba(255,235,210,0.09)'; ctx.lineWidth = 1.5; ctx.beginPath();
    pts.filter(([, py]) => py < y).forEach(([px, py]) => ctx.lineTo(px, py)); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1.2; ctx.beginPath();
    pts.filter(([, py]) => py >= y).forEach(([px, py]) => ctx.lineTo(px, py)); ctx.stroke();
  }
  // Strata, sloping a little, and cracks.
  for (let n = 0; n < 6; n++) {
    const y = 40 + rand() * (h - 60), s = (rand() - 0.5) * 0.08;
    ctx.fillStyle = 'rgba(120,100,80,0.07)'; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y + s * w); ctx.lineTo(w, y + s * w + 10 + rand() * 12); ctx.lineTo(0, y + 12); ctx.fill();
  }
  for (let n = 0; n < w / 40; n++) {
    let x = rand() * w, y = rand() * h; ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1 + rand(); ctx.beginPath(); ctx.moveTo(x, y);
    for (let k = 0; k < 6; k++) { x += (rand() - 0.5) * 22; y += 6 + rand() * 12; ctx.lineTo(x, y); } ctx.stroke();
  }
  // Veins of something green, faint in the rock (their glow goes on top).
  for (let n = 0; n < w / 210; n++) {
    let x = rand() * w, y = 40 + rand() * (h - 90); const v: Pt[] = [[x, y]];
    for (let k = 0; k < 9; k++) { x += 8 + rand() * 18; y += (rand() - 0.5) * 22; v.push([x, y]); }
    veins.push(v);
    ctx.strokeStyle = '#3d5a2a'; ctx.lineWidth = 2.2; ctx.beginPath(); v.forEach(([px, py]) => ctx.lineTo(px, py)); ctx.stroke();
  }
  // Dust and earth gathered at the foot.
  const foot = ctx.createLinearGradient(0, h - 40, 0, h);
  foot.addColorStop(0, 'rgba(70,56,42,0)'); foot.addColorStop(1, 'rgba(70,56,42,0.8)');
  ctx.fillStyle = foot; ctx.fillRect(0, h - 40, w, 40);
}

function glowVeins(ctx: CanvasRenderingContext2D, veins: Vein[]) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const v of veins) {
    ctx.shadowColor = '#7dff5a'; ctx.shadowBlur = 10;
    ctx.strokeStyle = 'rgba(110,230,80,0.55)'; ctx.lineWidth = 2.4; ctx.beginPath(); v.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.stroke();
    ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(200,255,170,0.7)'; ctx.lineWidth = 0.9; ctx.beginPath(); v.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.stroke();
  }
}

/** The broken rock round where the borer comes out, and bottle caps stuck in it. */
function crater(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, rand: () => number, caps: { x: number; y: number }[]) {
  const g = ctx.createRadialGradient(cx, cy, r * 0.6, cx, cy, r * 1.25);
  g.addColorStop(0, 'rgba(8,6,4,0.9)'); g.addColorStop(0.55, 'rgba(20,15,10,0.6)'); g.addColorStop(1, 'rgba(20,15,10,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r * 1.25, 0, Math.PI * 2); ctx.fill();
  for (let n = 0; n < 18; n++) { // cracks going out
    const a = rand() * Math.PI * 2; let x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y);
    for (let k = 0; k < 4; k++) { x += Math.cos(a) * (8 + rand() * 14) + (rand() - 0.5) * 8; y += Math.sin(a) * (8 + rand() * 14) + (rand() - 0.5) * 8; ctx.lineTo(x, y); } ctx.stroke();
  }
  for (let n = 0; n < 30; n++) { // loose rock round the rim
    const a = rand() * Math.PI * 2, d = r * (0.95 + rand() * 0.3), x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
    const v = 55 + rand() * 30; ctx.fillStyle = `rgb(${v},${v - 6},${v - 12})`; ctx.beginPath(); ctx.ellipse(x, y, 4 + rand() * 7, 3 + rand() * 5, rand() * 3, 0, Math.PI * 2); ctx.fill();
  }
  // The caps: in the rock round it, out to a fair way.
  for (let n = 0; n < 26; n++) {
    const a = Math.PI + rand() * Math.PI * 1.15 - 0.1, d = r * (1.05 + rand() * 1.1), x = cx + Math.cos(a) * d * 1.4, y = cy + Math.sin(a) * d * 0.85;
    if (y > ctx.canvas.height - 8 || y < 30) continue;
    const col = ['#c8c6bc', '#e0b040', C.red, '#c8c6bc', '#5aa0a8'][Math.floor(rand() * 5)], cr = 3.5 + rand() * 1.8;
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.beginPath(); ctx.arc(x + 1, y + 1.2, cr + 1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = col; ctx.beginPath(); for (let k = 0; k < 21; k++) { const t = (k / 21) * Math.PI * 2, rr = cr * (k % 2 ? 0.86 : 1); ctx.lineTo(x + Math.cos(t) * rr, y + Math.sin(t) * rr); } ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.arc(x - cr * 0.3, y - cr * 0.3, cr * 0.35, 0, Math.PI * 2); ctx.fill();
    caps.push({ x: x - cr * 0.3, y: y - cr * 0.3 });
  }
}

/** A timber set: two heavy posts and a cap across them, iron straps, a bit of wear. */
function timberSet(ctx: CanvasRenderingContext2D, x: number, h: number, rand: () => number) {
  const top = h - 238, span = 62;
  const wood = (x0: number, y0: number, w: number, hh: number, vertical: boolean) => {
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(x0 + 4, y0 + 3, w, hh);
    ctx.fillStyle = '#5e4128'; ctx.fillRect(x0, y0, w, hh);
    for (let k = 0; k < (vertical ? w : hh) / 2.5; k++) {
      ctx.fillStyle = rand() < 0.5 ? 'rgba(30,18,8,0.3)' : 'rgba(180,140,90,0.12)';
      if (vertical) ctx.fillRect(x0 + rand() * w, y0, 1, hh); else ctx.fillRect(x0, y0 + rand() * hh, w, 1);
    }
    ctx.fillStyle = 'rgba(255,220,170,0.12)'; if (vertical) ctx.fillRect(x0, y0, 3, hh); else ctx.fillRect(x0, y0, w, 3);
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; if (vertical) ctx.fillRect(x0 + w - 3, y0, 3, hh); else ctx.fillRect(x0, y0 + hh - 3, w, 3);
  };
  for (const s of [-1, 1]) wood(x + s * span - 9, top + 10, 18, h - top - 10, true);
  wood(x - span - 16, top, span * 2 + 32, 20, false);
  for (const s of [-1, 1]) { // straps where they meet, and one lower down
    for (const y of [top + 6, top + 120]) { ctx.fillStyle = '#2a2826'; ctx.fillRect(x + s * span - 11, y, 22, 6); ctx.fillStyle = '#6a6460'; ctx.fillRect(x + s * span - 11, y, 22, 1.5); ctx.fillStyle = '#1a1816'; ctx.beginPath(); ctx.arc(x + s * span, y + 3, 1.8, 0, Math.PI * 2); ctx.fill(); }
  }
  // Wedges packed in over the cap.
  for (let k = 0; k < 5; k++) { ctx.fillStyle = '#4a3420'; ctx.fillRect(x - span + k * 30 + rand() * 6, top - 6, 16, 6); }
}

/** A steel prop: an I-beam, riveted, rust at its foot. */
function steelProp(ctx: CanvasRenderingContext2D, x: number, h: number, rand: () => number) {
  const top = h - 250;
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(x - 8, top, 20, h - top);
  ctx.fillStyle = '#4e524e'; ctx.fillRect(x - 10, top, 20, h - top);
  ctx.fillStyle = '#6a706a'; ctx.fillRect(x - 10, top, 4, h - top); ctx.fillRect(x + 6, top, 4, h - top);
  ctx.fillStyle = '#3a3e3a'; ctx.fillRect(x - 2, top, 4, h - top);
  for (let y = top + 10; y < h; y += 22) { ctx.fillStyle = '#2a2c2a'; ctx.beginPath(); ctx.arc(x - 8, y, 1.6, 0, Math.PI * 2); ctx.arc(x + 8, y, 1.6, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#3a3e3a'; ctx.fillRect(x - 16, h - 8, 32, 8); ctx.fillRect(x - 16, top, 32, 6);
  for (let n = 0; n < 40; n++) { ctx.fillStyle = `rgba(140,66,24,${0.3 + rand() * 0.4})`; ctx.fillRect(x - 10 + rand() * 20, h - rand() ** 2 * 50, 2, 2); }
}

/** A riveted steel plate bolted to the rock; `stripe`: with the gold band every room has. */
function plate(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, hh: number, rand: () => number, stripe: boolean) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x + 4, y + 4, w, hh);
  ctx.fillStyle = '#2b5a52'; ctx.fillRect(x, y, w, hh);
  const g = ctx.createLinearGradient(x, y, x + w, y + hh); g.addColorStop(0, 'rgba(255,255,255,0.07)'); g.addColorStop(1, 'rgba(0,0,0,0.25)');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, hh);
  if (stripe) { const sy = y + hh - 162 > y + 6 ? y + hh - 162 : y + hh * 0.42; ctx.fillStyle = C.gold; ctx.fillRect(x, sy, w, 14); ctx.fillStyle = 'rgba(255,240,200,0.35)'; ctx.fillRect(x, sy, w, 2); }
  for (let px = x + 6; px < x + w - 2; px += 14) for (const py of [y + 6, y + hh - 6]) { ctx.fillStyle = '#0f221e'; ctx.beginPath(); ctx.arc(px, py, 1.9, 0, Math.PI * 2); ctx.fill(); }
  for (let py = y + 20; py < y + hh - 10; py += 16) for (const px of [x + 6, x + w - 6]) { ctx.fillStyle = '#0f221e'; ctx.beginPath(); ctx.arc(px, py, 1.9, 0, Math.PI * 2); ctx.fill(); }
  for (let n = 0; n < w * hh / 120; n++) { ctx.fillStyle = `rgba(140,66,24,${0.2 + rand() * 0.4})`; ctx.fillRect(x + rand() * w, y + hh - rand() ** 2 * hh, 1 + rand() * 3, 1 + rand() * 3); }
}

/** A pipe run along the wall, on brackets, in pieces. */
function pipes(ctx: CanvasRenderingContext2D, w: number, h: number, rand: () => number, runs: [number, number][]) {
  void w;
  const y = h - 206;
  for (const [a, b] of runs) {
    const x0 = a * FT, x1 = b * FT;
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(x0, y + 4, x1 - x0, 12);
    ctx.fillStyle = '#4a524c'; ctx.fillRect(x0, y, x1 - x0, 12);
    ctx.fillStyle = '#7a847c'; ctx.fillRect(x0, y + 2, x1 - x0, 2.5);
    ctx.fillStyle = '#2e3430'; ctx.fillRect(x0, y + 10, x1 - x0, 2);
    for (let x = x0 + 30; x < x1; x += 110) { ctx.fillStyle = '#2a2c2a'; ctx.fillRect(x, y - 3, 8, 18); ctx.fillStyle = `rgba(140,66,24,${0.3 + rand() * 0.3})`; ctx.fillRect(x, y + 10, 8, 4 + rand() * 10); }
  }
  // A thinner one below, with a valve wheel.
  const y2 = h - 186;
  ctx.fillStyle = '#5a4a30'; ctx.fillRect(runs[0][0] * FT, y2, (runs[0][1] - runs[0][0]) * FT, 6);
  const vx = (runs[0][0] + (runs[0][1] - runs[0][0]) * 0.6) * FT;
  ctx.strokeStyle = C.red; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(vx, y2 + 3, 8, 0, Math.PI * 2); ctx.stroke();
}

/** Cables slung between the timber sets. */
function cables(ctx: CanvasRenderingContext2D, spans: [number, number][], h: number, rand: () => number) {
  for (const [a, b] of spans) for (const [y, sag, col] of [[h - 228, 14, '#141210'], [h - 222, 22, '#2a1c14']] as const) {
    ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(a * FT, y); ctx.quadraticCurveTo((a + b) / 2 * FT, y + sag + rand() * 6, b * FT, y); ctx.stroke();
  }
}

/** The top of a rock wall isn't straight. */
function jaggedTop(ctx: CanvasRenderingContext2D, w: number, rand: () => number) {
  ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath(); ctx.moveTo(0, 0);
  let y = 6;
  for (let x = 0; x <= w; x += 10) { y = Math.max(0, Math.min(16, y + (rand() - 0.5) * 8)); ctx.lineTo(x, y); }
  ctx.lineTo(w, 0); ctx.closePath(); ctx.fill(); ctx.restore();
}

/** The timbered portal round the rail tunnel. */
function portal(ctx: CanvasRenderingContext2D, cx: number, h: number, rand: () => number) {
  const half = RAIL.tunnel.half * FT, top = h - RAIL.tunnel.h;
  const post = (x: number) => { ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x + 4, top, 20, RAIL.tunnel.h); ctx.fillStyle = '#5e4128'; ctx.fillRect(x, top, 20, RAIL.tunnel.h); ctx.fillStyle = 'rgba(255,220,170,0.12)'; ctx.fillRect(x, top, 3, RAIL.tunnel.h); };
  post(cx - half - 20); post(cx + half);
  ctx.fillStyle = '#4e3620'; ctx.fillRect(cx - half - 30, top - 22, half * 2 + 60, 24);
  ctx.fillStyle = 'rgba(255,220,170,0.12)'; ctx.fillRect(cx - half - 30, top - 22, half * 2 + 60, 3);
  ctx.fillStyle = '#e8dcbc'; ctx.fillRect(cx - 40, top - 18, 80, 16);
  text(ctx, 'HAULAGE · No. 3 DRIFT', cx, top - 9.5, 7, C.teal);
  for (let n = 0; n < 20; n++) { ctx.fillStyle = `rgba(30,18,8,${0.3 + rand() * 0.3})`; ctx.fillRect(cx - half - 20 + rand() * (half * 2 + 40), top + rand() * 10, 2, 2); }
}

/** Beyond the portal: the rails going off into the dark. */
/** A lamp's cord, going up into the dark. */
function cord() {
  const { c, ctx } = canvas(4, 170), g = ctx.createLinearGradient(0, 0, 0, 170);
  g.addColorStop(0, 'rgba(20,16,12,0)'); g.addColorStop(0.6, 'rgba(20,16,12,0.85)'); g.addColorStop(1, 'rgba(20,16,12,1)');
  ctx.fillStyle = g; ctx.fillRect(1, 0, 2, 170);
  return c;
}

function paintTunnel(origin: { x: number; y: number }) {
  const { c, ctx } = canvas(NW_LEN * HW, WALL_H + NW_LEN * HH);
  const Q = (gx: number, gy: number, z = 0): Pt => { const p = iso(gx, gy); return [p.x - origin.x, p.y - z - origin.y]; };
  const a = RAIL.gy - RAIL.tunnel.half, b = RAIL.gy + RAIL.tunnel.half, D = 3.5;
  poly(ctx, [Q(0, a, 0), Q(0, b, 0), Q(0, b, RAIL.tunnel.h), Q(0, a, RAIL.tunnel.h)], '#000');
  const fade = ctx.createLinearGradient(...Q(0, RAIL.gy), ...Q(-D, RAIL.gy));
  fade.addColorStop(0, '#1a1410'); fade.addColorStop(1, '#030202');
  poly(ctx, [Q(0, a), Q(0, b), Q(-D, b), Q(-D, a)], '#000');
  ctx.fillStyle = fade; ctx.beginPath(); for (const p of [Q(0, a), Q(0, b), Q(-D, b), Q(-D, a)]) ctx.lineTo(...p); ctx.fill();
  const wall = ctx.createLinearGradient(...Q(0, a, 60), ...Q(-D, a, 60));
  wall.addColorStop(0, '#16120e'); wall.addColorStop(1, '#030202');
  ctx.fillStyle = wall; ctx.beginPath(); for (const p of [Q(0, a), Q(-D, a), Q(-D, a, RAIL.tunnel.h + 30), Q(0, a, RAIL.tunnel.h + 30)]) ctx.lineTo(...p); ctx.fill();
  for (let d = 0.4; d < D; d += 0.9) { // timber sets going back
    const k = 1 - d / D;
    ctx.strokeStyle = `rgba(60,42,26,${0.8 * k})`; ctx.lineWidth = 5 * k + 1;
    ctx.beginPath(); ctx.moveTo(...Q(-d, a, 0)); ctx.lineTo(...Q(-d, a, RAIL.tunnel.h - 10)); ctx.stroke();
  }
  for (const r of [RAIL.gy - RAIL.gauge / 2, RAIL.gy + RAIL.gauge / 2]) {
    const g = ctx.createLinearGradient(...Q(0, r), ...Q(-D, r)); g.addColorStop(0, 'rgba(90,84,76,0.9)'); g.addColorStop(1, 'rgba(90,84,76,0)');
    ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(...Q(0, r)); ctx.lineTo(...Q(-D, r)); ctx.stroke();
  }
  return c;
}

// ---------- the deep borer ----------

// One canvas frame for its body and its bit, so they line up: (u, v, z) round its axis,
// u across it (tiles), v out of the wall along it (tiles), z up (px).
const BORER_BOX = (() => {
  const rb = BORER.r / FT, len = BORER.body + BORER.collar + BORER.bit, pad = 30;
  const w = (rb * 2 + len) * HW + pad * 2, h = (rb * 2 + len) * HH + BORER.zc + BORER.r + 70 + pad * 2;
  return { w, h, ox: (rb + len) * HW + pad, oy: BORER.zc + BORER.r + 70 + rb * HH + pad };
})();
function borerCanvas() {
  const { c, ctx } = canvas(BORER_BOX.w, BORER_BOX.h);
  const P = (u: number, v: number, z = 0): Pt => [BORER_BOX.ox + (u - v) * HW, BORER_BOX.oy + (u + v) * HH - z];
  return { c, ctx, P };
}
/** A point on the round of it: `r` px from the axis at angle `a` (0 = toward +u, π/2 = up), `v` along. */
const ring = (P: (u: number, v: number, z?: number) => Pt, r: number, a: number, v: number): Pt => P((Math.cos(a) * r) / FT, v, Math.max(0, BORER.zc + Math.sin(a) * r));
/** Visible from the camera: the top and the +u side of the round. */
const seen = (a: number) => Math.cos(a - Math.PI * 0.3) > -0.25;

function disc(ctx: CanvasRenderingContext2D, P: (u: number, v: number, z?: number) => Pt, r: number, v: number, light: string, dark: string) {
  const pts: Pt[] = []; for (let i = 0; i < 40; i++) pts.push(ring(P, r, (i / 40) * Math.PI * 2, v));
  const a = ring(P, r, Math.PI * 0.62, v), b = ring(P, r, -Math.PI * 0.4, v);
  const g = ctx.createLinearGradient(a[0], a[1], b[0], b[1]); g.addColorStop(0, light); g.addColorStop(1, dark);
  ctx.fillStyle = g; ctx.beginPath(); pts.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.closePath(); ctx.fill();
}

function paintBorerBody(logo: CanvasImageSource | null, rand: () => number) {
  const s = borerCanvas(), { ctx, P } = s, R = BORER.r, L = BORER.body;
  // Its shadow on the floor.
  const sh = ctx.createRadialGradient(...P(0.4, L / 2 + 0.4), 10, ...P(0.4, L / 2 + 0.4), 170);
  sh.addColorStop(0, 'rgba(0,0,0,0.55)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = sh; ctx.fillRect(0, 0, s.c.width, s.c.height);
  // Rubble heaped where it comes out of the rock: the far side first, under the body.
  const rubble = (side: number) => { for (let n = 0; n < 17; n++) { const u = side * (R / FT) * (0.7 + rand() * 0.5), v = rand() * 0.6, z = rand() * 24; rock(ctx, P(u, v, z), 6 + rand() * 13, rand); } };
  rubble(-1);
  // The body: worn mustard paint, teal bands with rivets.
  const bands = [0.3, 1.15, 2.0];
  for (let v = 0; v <= L; v += 0.015) {
    const band = bands.some((b) => Math.abs(v - b) < 0.07);
    disc(ctx, P, band ? R + 3 : R, v, band ? '#3a7468' : '#d6a446', band ? '#10302a' : '#5a3c12');
  }
  for (const b of bands) for (let a = -1.4; a < 3.2; a += 0.22) if (seen(a)) {
    const [x, y] = ring(P, R + 3, a, b); ctx.fillStyle = '#0c201c'; ctx.beginPath(); ctx.arc(x + 0.6, y + 0.6, 2.4, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#8ab8ae'; ctx.beginPath(); ctx.arc(x, y, 1.6, 0, Math.PI * 2); ctx.fill();
  }
  // Its end cap and collar, where the bit turns.
  for (let v = L; v <= L + BORER.collar; v += 0.012) disc(ctx, P, R + 8, v, '#7a8078', '#262a28');
  for (let a = -1.4; a < 3.2; a += 0.3) if (seen(a)) { const [x, y] = ring(P, R + 8, a, L + BORER.collar); ctx.fillStyle = '#16100a'; ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill(); }
  disc(ctx, P, R - 6, L + BORER.collar + 0.001, '#4a4e4a', '#1e201e');
  // Rust, scrapes and dents on the paint.
  for (let n = 0; n < 900; n++) {
    const a = -1.3 + rand() * 4.4, v = 0.05 + rand() * (L - 0.1);
    if (!seen(a) || bands.some((b) => Math.abs(v - b) < 0.08)) continue;
    const [x, y] = ring(P, R, a, v);
    ctx.fillStyle = rand() < 0.7 ? `rgba(120,56,20,${0.2 + rand() * 0.45})` : `rgba(255,240,200,${0.08 + rand() * 0.1})`;
    ctx.fillRect(x, y, 1 + rand() * 4, 1 + rand() * 2.5);
  }
  for (let n = 0; n < 9; n++) { // runs of rust down its side
    const a = 0.1 + rand() * 1.2, v = 0.2 + rand() * (L - 0.4); let [x, y] = ring(P, R, a, v);
    ctx.strokeStyle = 'rgba(110,50,18,0.45)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); for (let k = 0; k < 6; k++) { y += 6; x += (rand() - 0.5) * 2; ctx.lineTo(x, y); } ctx.stroke();
  }
  // Our badge on its side, with its name plate under it.
  const a = 0.32, v1 = 1.95, [bx, by] = ring(P, R + 1, a, v1);
  ctx.save(); ctx.setTransform(SX, -SX * K, 0, 1, bx, by);
  ctx.fillStyle = '#1a3a34'; ctx.beginPath(); ctx.arc(30, 8, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(30, 8, 27, 0, Math.PI * 2); ctx.fill();
  if (logo) { ctx.save(); ctx.beginPath(); ctx.arc(30, 8, 25, 0, Math.PI * 2); ctx.clip(); ctx.drawImage(logo, 5, -17, 50, 50); ctx.restore(); }
  else { ctx.fillStyle = C.teal; ctx.beginPath(); ctx.arc(30, 8, 25, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#2a1e12'; ctx.fillRect(-6, 44, 72, 16); ctx.fillStyle = '#efe2c0'; ctx.fillRect(-4, 46, 68, 12);
  text(ctx, 'DEEP BORER · No. 1', 30, 52.5, 6.5, C.teal);
  ctx.restore();
  // The exhaust stack on top, sooty, and a hose going back into the rock.
  const [ex, ey] = ring(P, R, Math.PI / 2, 0.7);
  ctx.fillStyle = '#2a2826'; ctx.fillRect(ex - 7, ey - 56, 14, 58); ctx.fillStyle = '#5a5650'; ctx.fillRect(ex - 7, ey - 56, 4, 58);
  ctx.fillStyle = '#1a1816'; ctx.fillRect(ex - 10, ey - 60, 20, 7);
  const soot = ctx.createRadialGradient(ex, ey - 64, 0, ex, ey - 64, 22); soot.addColorStop(0, 'rgba(20,18,16,0.5)'); soot.addColorStop(1, 'rgba(20,18,16,0)'); ctx.fillStyle = soot; ctx.fillRect(ex - 22, ey - 86, 44, 44);
  const [hx, hy] = ring(P, R, Math.PI * 0.8, 1.4), [hx2, hy2] = P(-R / FT - 0.4, 0, 120);
  ctx.strokeStyle = '#141210'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo(hx - 30, hy - 50, hx2, hy2); ctx.stroke();
  ctx.strokeStyle = '#3a3632'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(hx, hy - 2); ctx.quadraticCurveTo(hx - 30, hy - 52, hx2, hy2 - 2); ctx.stroke();
  // And on the near side, over its foot.
  rubble(1);
  return s;
}

/** The bit: a long cone with two spiral flutes and teeth round its base, turned by `t`. */
function paintBit(ctx: CanvasRenderingContext2D, P: (u: number, v: number, z?: number) => Pt, t: number) {
  const v0 = BORER.body + BORER.collar, len = BORER.bit, R0 = BORER.r - 10;
  const rad = (v: number) => R0 * (1 - (v - v0) / len) ** 1.15;
  for (let v = v0; v <= v0 + len; v += 0.02) {
    // Banded where the flutes have worn it bright.
    const k = (v - v0) / len, bright = Math.sin((v - v0) * 9 + t * 2) > 0.6;
    disc(ctx, P, Math.max(1, rad(v)), v, bright ? '#c8ccc2' : '#9a9e96', k > 0.9 ? '#3a3e3a' : '#22261f');
  }
  // Flutes: two helices, drawn where they face the camera.
  for (const off of [0, Math.PI]) {
    let last: Pt | null = null, lastSeen = false;
    for (let v = v0; v <= v0 + len - 0.04; v += 0.01) {
      const a = off + t + (v - v0) * 5.5, r = rad(v), p = ring(P, r + 1, a, v), ok = seen(a);
      if (last && ok && lastSeen) {
        ctx.strokeStyle = '#0c0e0c'; ctx.lineWidth = Math.max(1.5, 11 * r / R0); ctx.beginPath(); ctx.moveTo(...last); ctx.lineTo(...p); ctx.stroke();
        const q = ring(P, r + 1, a - 0.16, v);
        ctx.strokeStyle = 'rgba(245,248,236,0.85)'; ctx.lineWidth = Math.max(1, 3 * r / R0); ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.lineTo(q[0] + (p[0] - last[0]), q[1] + (p[1] - last[1])); ctx.stroke();
      }
      last = p; lastSeen = ok;
    }
  }
  // Teeth round the base, turning with it.
  for (let i = 0; i < 12; i++) {
    const a = t + (i / 12) * Math.PI * 2;
    if (!seen(a)) continue;
    const p = ring(P, R0 + 6, a, v0 + 0.04), q = ring(P, R0 + 6, a, v0 + 0.16);
    ctx.fillStyle = '#d8d4c4'; ctx.beginPath(); ctx.moveTo(...p); ctx.lineTo(...q); ctx.lineTo(...ring(P, R0 - 4, a + 0.12, v0 + 0.1)); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#2a2622'; ctx.lineWidth = 1; ctx.stroke();
  }
  // The tip, polished by the rock.
  const tip = P(0, v0 + len, BORER.zc);
  ctx.fillStyle = 'rgba(255,255,240,0.6)'; ctx.beginPath(); ctx.arc(tip[0], tip[1], 2.2, 0, Math.PI * 2); ctx.fill();
}

function rock(ctx: CanvasRenderingContext2D, [x, y]: Pt, r: number, rand: () => number) {
  const n = 7, pts: Pt[] = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + rand() * 0.4, rr = r * (0.7 + rand() * 0.4); pts.push([x + Math.cos(a) * rr * 1.2, y + Math.sin(a) * rr * 0.8]); }
  poly(ctx, pts.map(([px, py]) => [px + 3, py + 4] as Pt), 'rgba(0,0,0,0.4)');
  const v = 50 + rand() * 34, g = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
  g.addColorStop(0, `rgb(${v + 30},${v + 24},${v + 16})`); g.addColorStop(1, `rgb(${v - 20},${v - 24},${v - 28})`);
  ctx.fillStyle = g; ctx.beginPath(); pts.forEach(([px, py]) => ctx.lineTo(px, py)); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1; ctx.stroke();
}

/** A heap of rock on a footprint fw × fh tiles, `tall` px at its highest. */
function paintRocks(fw: number, fh: number, tall: number, rand: () => number) {
  const s = standing(fw, fh, tall, 14), { ctx, P } = s;
  const sh = ctx.createRadialGradient(...P(fw / 2, fh / 2), 4, ...P(fw / 2, fh / 2), (fw + fh) * 40);
  sh.addColorStop(0, 'rgba(0,0,0,0.5)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = sh; ctx.fillRect(0, 0, s.c.width, s.c.height);
  // Biggest at the back, built up, smaller ones spilling to the front.
  for (let n = 0; n < 26; n++) {
    const k = n / 26, u = fw * (0.15 + rand() * 0.7), v = fh * (0.1 + k * 0.8), z = (1 - k) * tall * (0.3 + rand() * 0.5);
    rock(ctx, P(u, v, z), (1 - k * 0.6) * Math.min(tall * 0.35, 30) + rand() * 8, rand);
  }
  return s;
}

// The borer's sign, on a stake.
const SIGN = { w: 92, h: 120, ox: 46, oy: 112 };
function paintSign() {
  const { c, ctx } = canvas(SIGN.w, SIGN.h);
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(SIGN.ox + 6, SIGN.oy, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4a3420'; ctx.fillRect(SIGN.ox - 3, 40, 6, SIGN.oy - 40);
  ctx.save(); ctx.translate(SIGN.ox, 38); ctx.rotate(-0.04);
  ctx.fillStyle = '#2a1e12'; ctx.fillRect(-42, -30, 84, 44);
  ctx.fillStyle = '#d8ccaa'; ctx.fillRect(-40, -28, 80, 40);
  text(ctx, 'BORER No. 1', 0, -18, 10, C.teal);
  text(ctx, 'RUNNING SINCE 1957', 0, -6, 6.5, C.teal);
  text(ctx, 'PLEASE DO NOT FEED', 0, 4.5, 6.5, C.red);
  ctx.restore();
  return { c };
}
