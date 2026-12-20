import type { BunkerScene } from './BunkerScene';
import type Phaser from 'phaser';
import { iso } from './iso';

// A short circuit on clear Lobby floor. The cat naps by the warm vending
// machine, watches reception and comes back to the rug between excursions.
const stops = [
  { x: 10.8, y: 7.4, wait: 4 }, { x: 7, y: 5, wait: 0 },
  { x: 5.8, y: 2.5, wait: 13 }, { x: 6.2, y: 5, wait: 0 },
  { x: 5.5, y: 9.5, wait: 6 }, { x: 7.2, y: 9, wait: 0 },
  { x: 11.4, y: 8.7, wait: 9 },
];
type Point = { x: number; y: number };

export class CatRoutine {
  x = stops[0].x;
  y = stops[0].y;
  private stop = 0;
  private wait = stops[0].wait;
  private phase = 0;
  private stride = 0;
  private view = 1;
  left = true;
  pose = 0;

  // Five rendered views from front to back. Mirror the three leftward views.
  get frame() { return this.view * 32 + this.pose; }

  private face(dx: number, dy: number) {
    const v = iso(dx,dy);
    if (Math.abs(v.x) + Math.abs(v.y) < .01) return;
    this.view = Math.round(Math.atan2(Math.abs(v.x),v.y) * 4/Math.PI);
    this.left = v.x < 0;
  }

  tick(dt: number, visitor?: Point) {
    this.phase += dt;
    if (this.wait > 0) {
      this.wait -= dt;
      const close = visitor && Math.hypot(visitor.x-this.x, visitor.y-this.y) < 1.6;
      const nap = this.stop === 2 || this.stop === 6;
      const elapsed = stops[this.stop].wait - this.wait;
      this.pose = Math.floor(this.phase * 2.6) % 8;
      if (!close && (nap || this.stop === 4)) {
        this.view = 1;
        this.left = this.stop === 6;
      }
      if (close) {
        this.face(visitor.x-this.x, visitor.y-this.y);
      } else if (nap) {
        if (this.wait > 1.6) this.pose = 20 + Number(Math.sin(this.phase * 3) > 0);
        else this.pose = 22 + Math.round(4*Math.sin(Math.max(0,this.wait)*Math.PI/1.6));
      } else if (this.stop === 4 && elapsed > 1 && elapsed < 4) {
        this.pose = 27 + Math.round(4*Math.abs(Math.sin((elapsed-1)*Math.PI)));
      }
      return;
    }

    const next = (this.stop + 1) % stops.length, goal = stops[next];
    const dx = goal.x-this.x, dy = goal.y-this.y, d = Math.hypot(dx,dy);
    const step = Math.min(2.55 * dt, d);
    this.face(dx,dy);
    // Drive the gait by distance travelled so rests never advance the legs.
    this.stride = (this.stride + step) % 1.1;
    this.pose = 8 + Math.floor(12 * this.stride / 1.1);
    if (d <= step) {
      this.x = goal.x; this.y = goal.y;
      this.stop = next;
      this.wait = goal.wait;
    } else {
      this.x += step * dx/d; this.y += step * dy/d;
    }
  }
}

export const catKey = 'isotope-tabby';

export function preloadCat(scene: Phaser.Scene) {
  if (!scene.textures.exists(catKey)) {
    scene.load.spritesheet(catKey, 'sprites/isotope.png', {frameWidth:96, frameHeight:88});
  }
}

export function makeCat(scene: BunkerScene) {
  const sprite = scene.add.image(0,0,catKey,0).setOrigin(.5,65/88).setScale(.88);
  scene.flat(sprite);
  return sprite;
}

export function placeCat(sprite: ReturnType<typeof makeCat>, cat: CatRoutine) {
  const p = iso(cat.x,cat.y);
  sprite.setPosition(p.x,p.y).setDepth(cat.x+cat.y).setFlipX(cat.left).setFrame(cat.frame).setVisible(true);
}
