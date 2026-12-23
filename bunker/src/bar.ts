import Phaser from 'phaser';
import type { BunkerScene } from './BunkerScene';
import { BarLife, DRUMS, preloadRegulars } from './barLife';
import { AMBER, MINT, PINK } from './barThings';
import { text } from './decor';
import { rng } from './draw';
import { iso } from './iso';
import { type Vein, bottleCap, jaggedTop, lift, paintRock, slab, timberSet } from './mine';
import type { RoomContent } from './rooms';
import { FT, U, type Ctx, layFloor, raiseWall } from './works';

// Rock Bottom: the bar behind the rocks in the Mine, and the one room the company doesn't run. It
// is on no map (src/rooms.ts), the way in is src/barDoor.ts, everything said is in src/barSecret.ts,
// what stands in it and happens in it is src/barLife.ts, drawn in src/barThings.ts.

const W = 12, H = 8, WALL_H = 200;
/** The dance floor: 4 by 4 squares. */
export const FLOOR = { x: 3.2, y: 3.9, n: 4, size: 0.75 };

export class Bar implements RoomContent {
  private life!: BarLife;
  static preload(scene: BunkerScene) { preloadRegulars(scene); }

  *build(scene: BunkerScene): Generator<void, void> {
    const rand = rng(137);
    layFloor(scene, 'barFloor', W, H, (ctx) => paintFloor(ctx, rng(13)));
    yield;
    const veins: Vein[] = [];
    raiseWall(scene, 'barWallNE', 'ne', W, WALL_H, (ctx, w, h) => { paintRock(ctx, w, h, rand, veins); for (const u of [2.6, 8.4]) timberSet(ctx, u * FT, h, rand, 188); lights(ctx, w, 5); jaggedTop(ctx, w, rand); lift(ctx); });
    yield;
    raiseWall(scene, 'barWallNW', 'nw', H, WALL_H, (ctx, w, h) => { paintRock(ctx, w, h, rand, veins); for (const gy of [3.4, 7.62]) timberSet(ctx, (H - gy) * FT, h, rand, 188); lights(ctx, w, 9); jaggedTop(ctx, w, rand); lift(ctx); });
    yield;
    this.life = new BarLife(scene);
    yield* this.life.build();
    // Light: amber over the bar, pink by the jukebox, a green vein nobody has mentioned.
    const lamp = (gx: number, gy: number, up: number, col: number, o: Parameters<BunkerScene['addLamp']>[3]) => { const f = iso(gx, gy); return scene.addLamp({ x: f.x, y: f.y - up }, f, col, o); };
    lamp(3.9, 1.9, 150, 0xffb867, { radius: 330, intensity: 1.15, pool: 1.3, poolAlpha: 0.17, halo: false });
    lamp(6.2, 1.9, 150, 0xffb867, { radius: 330, intensity: 1.05, pool: 1.3, poolAlpha: 0.15, halo: false });
    lamp(1.2, 1.4, 90, 0xff6ab4, { radius: 340, intensity: 1.3, pool: 1.4, poolAlpha: 0.2, halo: false, pulse: true });
    lamp(7.8, 2.0, 150, 0xffb867, { radius: 300, intensity: 0.8, pool: 1.0, poolAlpha: 0.12, halo: false });
    lamp(10.4, 2.7, 130, 0xffb870, { radius: 260, intensity: 0.75, pool: 0.8, poolAlpha: 0.12, halo: false });
    for (const [gx, gy] of DRUMS) lamp(gx, gy, 60, 0xffb45a, { radius: 210, intensity: 0.95, pool: 0.8, poolAlpha: 0.18, halo: false });
    lamp(8.4, 4.7, 120, 0xffc47a, { radius: 270, intensity: 1.2, pool: 1.0, poolAlpha: 0.16, halo: false });
    lamp(1.0, 6.2, 120, 0xffb060, { radius: 320, intensity: 1.2, pool: 1.2, poolAlpha: 0.17, halo: false });
    lamp(4.7, 5.4, 170, 0xd0a0ff, { radius: 380, intensity: 0.9, pool: 1.7, poolAlpha: 0.1, halo: false });
  }

  update(dt: number, time: number) { this.life.update(dt, time); }
}

/** Fairy lights along the top of a wall: old indicator bulbs, some of them still indicating. */
function lights(ctx: Ctx, w: number, seed: number) {
  const cols = [PINK, AMBER, MINT, '#ffeec8'], rand = rng(seed); ctx.strokeStyle = '#17100c'; ctx.lineWidth = 2;
  for(let x=0;x<w;x+=100) {
    ctx.save(); ctx.shadowColor='#160908'; ctx.shadowOffsetY=4; ctx.shadowBlur=3;
    ctx.beginPath(); ctx.moveTo(x,22); ctx.quadraticCurveTo(x+50,46,x+100,22); ctx.stroke();
    ctx.fillStyle='#b58347'; ctx.fillRect(x-3,19,6,6); ctx.restore();
    for(let k=0;k<5;k++) {
      const t=(k+.5)/5, u=x+t*100, y=26+48*t*(1-t), col=cols[Math.floor(rand()*4)];
      ctx.save(); ctx.fillStyle='#2c1912'; ctx.fillRect(u-3,y-6,6,6);
      ctx.fillStyle='#d39d57'; ctx.fillRect(u-3,y-4,6,1.5);
      const lit=rand()>=.15;
      if(lit) { ctx.shadowColor=col; ctx.shadowBlur=11; }
      ctx.fillStyle=lit?col:'#4a4038'; ctx.beginPath(); ctx.ellipse(u,y+2,3.2,4.4,0,0,Math.PI*2);
      ctx.fill(); ctx.fill(); ctx.shadowBlur=0;
      ctx.fillStyle=lit?'#fff8d8':'#85786a'; ctx.fillRect(u-1.8,y,1.6,3.2); ctx.restore();
    }
  }
}

function paintFloor(ctx: Ctx, rand: () => number) {
  ctx.fillStyle = '#4a3d34'; ctx.fillRect(0, 0, W * U, H * U);
  for (let n = 0; n < 80; n++) { const x = rand() * W * U, y = rand() * H * U, r = 50 + rand() * 110, g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, n % 2 ? 'rgba(96,78,62,.5)' : 'rgba(44,34,30,.5)'); g.addColorStop(1, 'rgba(60,48,40,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
  for (let n = 0; n < 18; n++) slab(ctx, rand() * W * U, rand() * H * U, 10 + rand() * 24, rand);
  // Planks in front of the bar, crate lids most of them.
  for (let k = 0; k < 6; k++) { const y = 1.8 * U + k * 24; ctx.fillStyle = ['#6e4c30', '#7a5636', '#634428'][k % 3]; ctx.fillRect(2.5 * U, y, 6.3 * U, 22); ctx.fillStyle = 'rgba(20,10,4,.6)'; ctx.fillRect(2.5 * U, y + 22, 6.3 * U, 2); for (let x = 2.5 * U + 60 + (k % 2) * 70; x < 8.7 * U; x += 150) ctx.fillRect(x, y, 2, 22); }
  ctx.save(); ctx.globalAlpha = 0.5; text(ctx, 'GRAVEL · THIS WAY UP', 4.6 * U, 2.94 * U, 13, '#2a1608'); ctx.restore();
  // A runner up to the boss's door, much stood on.
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(9.96 * U, 2.05 * U, 0.87 * U, 0.98 * U); ctx.fillStyle = '#26443c'; ctx.fillRect(9.94 * U, 2 * U, 0.85 * U, 0.98 * U); ctx.strokeStyle = '#94793c'; ctx.lineWidth = 2.4; ctx.strokeRect(9.99 * U, 2 * U, 0.75 * U, 0.92 * U);
  // The dance floor's frame and dark glass.
  const { x, y, n, size } = FLOOR, s = n * size * U; ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(x * U - 8, y * U - 4, s + 20, s + 18); ctx.fillStyle = '#b98528'; ctx.fillRect(x * U - 9, y * U - 9, s + 18, s + 18); ctx.fillStyle = '#2b2430'; ctx.fillRect(x * U, y * U, s, s);
  for (let k = 1; k < n; k++) { ctx.fillStyle = '#8a6424'; ctx.fillRect(x * U + k * size * U - 2, y * U, 4, s); ctx.fillRect(x * U, y * U + k * size * U - 2, s, 4); }
  ctx.strokeStyle='#ffe29a'; ctx.lineWidth=2;
  ctx.strokeRect(x*U-8,y*U-8,s+16,s+16);
  for(let k=0;k<=n;k++) for(const d of [-5,s+5]) {
    ctx.fillStyle='#432817';
    ctx.fillRect(x*U+k*size*U-2,y*U+d-2,4,4);
    ctx.fillRect(x*U+d-2,y*U+k*size*U-2,4,4);
  }
  for (const e of [0, 1]) { const g = e ? ctx.createLinearGradient(0, 0, 100, 0) : ctx.createLinearGradient(0, 0, 0, 100); g.addColorStop(0, 'rgba(8,5,8,.6)'); g.addColorStop(1, 'rgba(8,5,8,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W * U, H * U); }
  for (let k = 0; k < 12; k++) bottleCap(ctx, (1 + rand() * 10) * U, (2.6 + rand() * 5) * U, 7, rand() < 0.6, rand() * 3, 1);
}
