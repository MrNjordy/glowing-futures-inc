import { bevel, bolt } from './tunnelFinish';
import Phaser from 'phaser';
import { C, text } from './decor';
import { HH, HW, iso } from './iso';
import { type Pt, box, canvas, poly, put, rng, standing } from './draw';
import { cutWest, paintDoorFrame } from './doors';
import { SHADE, type Vein, bottleCap, cables, cord, glowVeins, jaggedTop, lift, paintRock, paintShade, rails, slab, timberSet } from './mine';
import { FT, U, type Ctx, layFloor, raiseWall } from './works';
import { RailLife } from './railLife';
import type { BunkerScene, Lamp } from './BunkerScene';
import type { RoomContent } from './rooms';

// The Rail Tunnel, from the mine to Hydroponics: rough rock held up with timber, the
// mine's rails running through it, one lamp swinging on its cord, and a cart of caps
// parked on a siding by the wall. Violet light comes in from the Hydroponics end. Its
// furniture is in src/railLife.ts, drawn in src/railThings.ts.

const W = 10, H = 3, WALL_H = 210;
const MAIN = 1.5, SIDING = { gy: 0.64, a: 2.1, b: 7.9, bend: 1.5 }; // (the main line carries on the mine's)
const CART = { gx: 4.1, gy: 0.26, fw: 1.55, fh: 0.76 };
const LAMP = { gx: 7.3, gy: 1.35, z: 150, cord: 168 };

export class RailTunnel implements RoomContent {
  private lamp!: Lamp;
  private swing: Phaser.GameObjects.Image[] = [];
  private halo!: Phaser.GameObjects.Image;
  private life!: RailLife;

  *build(scene: BunkerScene): Generator<void, void> {
    const rand = rng(211);
    layFloor(scene, 'railFloor', W, H, (ctx) => paintFloor(ctx, rng(17)));
    yield;
    const veins: Vein[] = [];
    raiseWall(scene, 'railWallNE', 'ne', W, WALL_H, (ctx, w, h) => {
      paintRock(ctx, w, h, rand, veins);
      for (const u of [1.3, 3.6, 5.9, 8.2]) timberSet(ctx, u * FT, h, rand, 196);
      cables(ctx, [[0, 1.3], [1.3, 3.6], [3.6, 5.9], [5.9, 8.2], [8.2, 10]], h + 42, rand);
      for (const u of [1.3, 3.6, 5.9, 8.2]) {
        const x = u * FT;
        ctx.fillStyle = '#22160850'; ctx.fillRect(x + 9, 34, 8, h - 34);
        for (const y of [23, h - 32]) {
          ctx.fillStyle = '#564c3e'; ctx.fillRect(x - 11, y, 22, 13);
          bevel(ctx, x - 11, y, 22, 13, false);
          for (const dx of [-6, 6]) bolt(ctx, x + dx, y + 6);
        }
      }
      signs(ctx, h);
      jaggedTop(ctx, w, rand); lift(ctx);
    });
    yield;
    raiseWall(scene, 'railVeins', 'ne', W, WALL_H, (ctx) => glowVeins(ctx, veins), { depth: -4990, lit: false }).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.5);
    raiseWall(scene, 'railWallNW', 'nw', H, WALL_H, (ctx, w, h) => {
      paintRock(ctx, w, h, rand, []); jaggedTop(ctx, w, rand); lift(ctx);
      cutWest(ctx, scene.room, h);
      paintDoorFrame(ctx, scene.room, h, { jamb: '#6a4a2c', lintel: '#4e3620', ink: '#ffd890', trim: C.gold });
    });
    yield;

    put(scene, 'railCart', paintCart(rng(9)).c);
    const cart = scene.prop('railCart', CART.gx, CART.gy, CART.fw, CART.fh, { dy: 12 });
    const { c, ctx } = canvas(120, 80), sh = ctx.createRadialGradient(60, 60, 6, 60, 60, 54); sh.addColorStop(0, 'rgba(12,7,3,0.6)'); sh.addColorStop(1, 'rgba(12,7,3,0)');
    ctx.scale(1, 0.66); ctx.fillStyle = sh; ctx.fillRect(0, 0, 120, 120); put(scene, 'railShadow', c);
    this.life = new RailLife(scene, cart); yield* this.life.build();
    yield;

    // The one lamp, swinging: its cord, shade, light and pool go together.
    const top = { x: iso(LAMP.gx, LAMP.gy).x, y: iso(LAMP.gx, LAMP.gy).y - LAMP.z - LAMP.cord };
    put(scene, 'railCord', cord()); const shade = paintShade();
    for (const y of [7, 11]) bevel(shade.c.getContext('2d')!, SHADE.ox - 5, y, 10, 3, false);
    put(scene, 'railShade', shade.c);
    this.swing = [
      scene.add.image(top.x, top.y, 'railCord').setOrigin(0.5, 0).setDepth(4899),
      scene.add.image(top.x, top.y, 'railShade').setOrigin(SHADE.ox / SHADE.w, (SHADE.bulb - LAMP.cord) / SHADE.h).setDepth(4900),
    ];
    const f = iso(LAMP.gx, LAMP.gy);
    this.halo = scene.add.image(f.x, f.y - LAMP.z, 'glow').setTint(0xffb867).setBlendMode(Phaser.BlendModes.ADD).setScale(0.45).setAlpha(0.9).setDepth(5000);
    this.lamp = scene.addLamp({ x: f.x, y: f.y - LAMP.z }, f, 0xffb867, { radius: 430, intensity: 1.7, pool: 1.9, poolAlpha: 0.24, halo: false });
    // The violet from the farm, spilling in by the door; a little of the mine's warmth at the other end.
    for (const [gx, r, i, pool, a] of [[0.5, 420, 1.5, 1.7, 0.26], [2.2, 360, 0.6, 1.5, 0.1]] as const) { const p = iso(gx, 1.5); scene.addLamp({ x: p.x, y: p.y - 100 }, p, 0xb478ff, { radius: r, intensity: i, pool, poolAlpha: a, halo: false, steady: true }); }
    const m = iso(9.7, 1.5); scene.addLamp({ x: m.x, y: m.y - 100 }, m, 0xffc078, { radius: 300, intensity: 0.8, pool: 1.0, poolAlpha: 0.1, halo: false, steady: true });
    const mid = iso(5, 1.5);
    scene.add.particles(mid.x, mid.y - 90, 'mote', {
      x: { min: -380, max: 380 }, y: { min: -160, max: 160 }, lifespan: 8000, speedY: { min: -3, max: 3 }, speedX: { min: -5, max: 5 },
      alpha: { start: 0, end: 0, ease: (t: number) => Math.sin(t * Math.PI) * 0.5 }, scale: { min: 0.3, max: 0.8 }, frequency: 160, tint: [0xd8c0a0, 0xc0a0e0], blendMode: Phaser.BlendModes.ADD,
    }).setDepth(4600);
  }

  update(dt: number, time: number) {
    this.life.update(dt);
    const a = (0.16 + 0.12 * this.life.shiver) * Math.sin(time / 900) + (0.03 + 0.05 * this.life.shiver) * Math.sin(time / 310);
    for (const s of this.swing) s.setRotation(a);
    const f = iso(LAMP.gx, LAMP.gy), dx = -Math.sin(a) * LAMP.cord, dy = (Math.cos(a) - 1) * LAMP.cord;
    this.halo.setPosition(f.x + dx, f.y - LAMP.z + dy);
    this.lamp.light.x = f.x + dx * 2; this.lamp.pool.x = f.x + dx * 2.2;
  }
}

function signs(ctx: Ctx, h: number) {
  const x = 7.05 * FT, y = h - 150;
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(x - 46 + 3, y + 3, 92, 44);
  ctx.fillStyle = '#2a1e12'; ctx.fillRect(x - 46, y, 92, 44); ctx.fillStyle = '#d8ccaa'; ctx.fillRect(x - 44, y + 2, 88, 40);
  bevel(ctx, x - 44, y + 2, 88, 40);
  text(ctx, 'CARTS HAVE', x, y + 13, 11, C.red); text(ctx, 'RIGHT OF WAY', x, y + 29, 11, C.teal);
}

function paintFloor(ctx: Ctx, rand: () => number) {
  ctx.fillStyle = '#5a4b3c'; ctx.fillRect(0, 0, W * U, H * U);
  for (let n = 0; n < 60; n++) {
    const x = rand() * W * U, y = rand() * H * U, r = 40 + rand() * 120, col = [[70, 56, 44], [104, 86, 66], [88, 84, 76], [60, 50, 40]][n % 4], g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${col},0.5)`); g.addColorStop(1, `rgba(${col},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let n = 0; n < 26; n++) slab(ctx, rand() * W * U, (rand() < 0.5 ? rand() * 0.8 : 2.2 + rand() * 0.8) * U, 10 + rand() * 26, rand);
  for (let n = 0; n < 1500; n++) { ctx.fillStyle = `rgba(${rand() < 0.5 ? '40,32,24' : '160,146,122'},${0.25 + rand() * 0.35})`; ctx.fillRect(rand() * W * U, rand() * H * U, 2 + rand() * 4, 2 + rand() * 3); }
  // The siding for the cart: it leaves the main line, runs by the wall, and comes back.
  const { gy, a, b, bend } = SIDING, way = (x: number) => { const t = x < a + bend ? (x - a) / bend : x > b - bend ? (b - x) / bend : 1, k = t * t * (3 - 2 * t); return MAIN + (gy - MAIN) * k; };
  for (let x = a + 0.5; x < b - 0.4; x += 0.46) { ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x * U + 3, (way(x) - 0.45) * U + 3, 18, 90); ctx.fillStyle = '#4a3826'; ctx.fillRect(x * U, (way(x) - 0.45) * U, 18, 90); bevel(ctx, x * U, (way(x) - 0.45) * U, 18, 90, false);
    for (const s of [-0.37, 0.37]) bolt(ctx, x * U + 9, (way(x) + s) * U, 2.6);
  }
  for (const s of [-0.3, 0.3]) for (const [dy, col, w] of [[3, 'rgba(0,0,0,0.5)', 9], [0, '#5a524c', 8], [-2, '#b8b0a0', 2.5]] as const) {
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); for (let x = a; x <= b + 0.01; x += 0.1) ctx.lineTo(x * U, (way(x) + s) * U + dy); ctx.stroke();
  }
  rails(ctx, MAIN, W, rand);
  const g = ctx.createLinearGradient(0, 0, 0, 90); g.addColorStop(0, 'rgba(10,8,6,0.5)'); g.addColorStop(1, 'rgba(10,8,6,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W * U, 90);
  // A few caps that bounced out.
  for (let n = 0; n < 9; n++) bottleCap(ctx, (3.2 + rand() * 3.4) * U, (1.15 + rand() * 1.5) * U, 7, rand() < 0.6, rand() * 3, 1);
}

/** The ore cart: a riveted iron tub on four wheels, caps heaped over its rim. */
function paintCart(rand: () => number) {
  const { fw, fh } = CART, s = standing(fw, fh, 120, 14), { ctx, P } = s;
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.ellipse(...P(fw / 2 + 0.05, fh / 2 + 0.05), 78, 40, 0.3, 0, Math.PI * 2); ctx.fill();
  const wheel = (u: number, v: number) => { const [x, y] = P(u, v, 10); for (const [r, col] of [[12, '#1e1c1a'], [10, '#b8a88c'], [8.5, '#514c44'], [5, '#252422'], [3.5, '#988c73'], [1.6, '#211b17']] as const) { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, r * 0.82, r, 0.2, 0, Math.PI * 2); ctx.fill(); } };
  wheel(0.36, 0.06); wheel(1.2, 0.06);
  box(ctx, P, 0.16, 0.1, fw - 0.16, fh - 0.1, 12, 22, ['#4a4238', '#3a332b', '#2a251f']);
  // The tub: wider at the top.
  const a = 0.2, b = 0.04, z0 = 22, z1 = 70, V = fh, G = (u: number, v: number, z: number): Pt => P(u, v, z);
  poly(ctx, [G(a, V - a * 0.6, z0), G(fw - a, V - a * 0.6, z0), G(fw - b, V - b, z1), G(b, V - b, z1)], '#4f7a70');
  poly(ctx, [G(fw - a, a * 0.6, z0), G(fw - a, V - a * 0.6, z0), G(fw - b, V - b, z1), G(fw - b, b, z1)], '#35584f');
  for (const k of [0.12, 0.5, 0.88]) { const u = (z: number) => a + (fw - 2 * a) * k + (z === z1 ? (k - 0.5) * 2 * (a - b) : 0), p = G(u(z0), V - a * 0.6, z0), q = G(u(z1), V - b, z1); ctx.strokeStyle = '#223e37'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(...p); ctx.lineTo(...q); ctx.stroke();
    ctx.strokeStyle = '#85a89a'; ctx.lineWidth = 1.5; ctx.stroke();
    bolt(ctx, p[0], p[1] - 4); bolt(ctx, q[0], q[1] + 5);
  }
  for (let n = 0; n < 70; n++) { const k = rand(), [x, y] = G(0.2 + rand() * (fw - 0.4), V - 0.1, z0 + k * k * 46); ctx.fillStyle = `rgba(150,76,30,${0.25 + rand() * 0.4})`; ctx.fillRect(x, y, 1 + rand() * 3, 1 + rand() * 3); }
  poly(ctx, [G(b, b, z1), G(fw - b, b, z1), G(fw - b, V - b, z1), G(b, V - b, z1)], '#1a1612');
  const side = (v: number, z: number) => {
    const t = (z - z0) / (z1 - z0);
    return G(fw - a + t * (a - b), v, z);
  };
  for (const v of [0.18, fh - 0.18]) {
    ctx.beginPath(); ctx.moveTo(...side(v, z0)); ctx.lineTo(...side(v, z1));
    ctx.strokeStyle = '#203e35'; ctx.lineWidth = 5; ctx.stroke();
    ctx.strokeStyle = '#63887c'; ctx.lineWidth = 1.5; ctx.stroke();
    for (const z of [28, 62]) bolt(ctx, ...side(v, z));
  }
  // The caps.
  const pts: [number, number, number][] = []; for (let n = 0; n < 130; n++) { const u = 0.12 + rand() * (fw - 0.24), v = 0.1 + rand() * (V - 0.2); pts.push([u, v, (1 - Math.abs(u / fw - 0.5) * 1.8) * (1 - Math.abs(v / V - 0.5) * 1.5) * 30 + rand() * 4]); }
  pts.sort((p, q) => p[0] + p[1] - q[0] - q[1]).forEach(([u, v, z]) => { const [x, y] = G(u, v, z1 + z); bottleCap(ctx, x, y, 6.6 + rand() * 1.6, rand() < 0.62, rand() * Math.PI, 0.55 + rand() * 0.35); });
  for (const [p, q] of [[G(b, V - b, z1), G(fw - b, V - b, z1)], [G(fw - b, V - b, z1), G(fw - b, b, z1)]] as [Pt, Pt][]) { ctx.strokeStyle = '#24443c'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(...p); ctx.lineTo(...q); ctx.stroke(); ctx.strokeStyle = C.gold; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(p[0], p[1] - 2); ctx.lineTo(q[0], q[1] - 2); ctx.stroke(); }
  const [px, py] = G(fw / 2, V - 0.06, 45); ctx.save(); ctx.transform(1, HH / HW, 0, 1, px, py); ctx.fillStyle = '#efe2c0'; ctx.fillRect(-34, -9, 68, 18); bevel(ctx, -34, -9, 68, 18, false); text(ctx, 'CAPS · CART 7', 0, 0.5, 9.5, C.teal); ctx.restore();
  wheel(0.36, fh - 0.06); wheel(1.2, fh - 0.06);
  return s;
}
