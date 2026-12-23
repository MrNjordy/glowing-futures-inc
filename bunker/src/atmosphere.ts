import type Phaser from 'phaser';
import type { BunkerScene } from './BunkerScene';
import { rng } from './draw';

type Point = { x: number; y: number };
type Flight = {
  life: number;
  vx: number; vy: number; gravity: number; drift: number;
  start: number; growth: number; opacity: number;
};

type Fleck = Flight & Point & { image: Phaser.GameObjects.Image; age: number; vapour: boolean };

/** Small room-local effects. Reuse the room's two light textures, in the ordinary
 * display list. The scene owns all images and only the room clock advances them. */
export class Atmosphere {
  private readonly random = rng(53917);
  private readonly pool: Fleck[] = [];
  private readonly timers: { left: number; min: number; range: number; run: () => void }[] = [];

  constructor(private scene: BunkerScene, readonly small: boolean) {}

  every(first: number, min: number, max: number, run: () => void) {
    this.timers.push({ left: first, min, range: max - min, run });
  }

  private emit(p: Point, depth: number, vapour: boolean, tint: number, delay: number, flight: Flight) {
    let f = this.pool.find(item => item.age >= item.life);
    const key = vapour ? 'glow' : 'mote';
    if (!f) {
      if (this.pool.length >= (this.small ? 14 : 30)) return;
      const image = this.scene.add.image(p.x, p.y, key);
      this.scene.flat(image); // created after camera setup, so explicitly exclude the actor camera
      f = { image, ...flight, x: p.x, y: p.y, age: -delay, vapour };
      this.pool.push(f);
    } else {
      Object.assign(f, flight);
      f.age = -delay; f.x = p.x; f.y = p.y; f.vapour = vapour;
    }
    f.image.setTexture(key).setTint(tint).setDepth(depth).setVisible(false);
  }

  /** A short jet loses pressure quickly, then curls up and disperses. */
  plume(p: Point, kind: 'pipe' | 'vent' | 'seal', side: number) {
    const vent = kind === 'vent', seal = kind === 'seal';
    const count = (vent ? 4 : seal ? 6 : 10) / (this.small ? 2 : 1);
    for (let i = 0; i < count; i++) {
      const spread = this.random() - .5;
      this.emit(p, vent ? -6000 : -4870, true, vent ? 0xc7f3ef : 0xfff8ea,
        i * (vent ? .21 : .07), {
          life: .95 + this.random() * .65,
          vx: side * (vent ? 7 : seal ? 30 : 21) + 14 * spread,
          vy: -(vent ? 14 : 24) - this.random() * 11, gravity: -8, drift: spread * 16,
          start: vent ? 12 : 7, growth: vent ? 29 : 43, opacity: vent ? .16 : .38,
        });
    }
  }

  shower(p: Point, sparks: boolean) {
    const count = (sparks ? 4 : 10) / (this.small ? 2 : 1);
    for (let i = 0; i < count; i++) {
      const s = this.random() - .5;
      this.emit(p, -4870, false, sparks ? 0xffce72 : 0xd5ba89, i * .025, {
        life: sparks ? .28 + this.random() * .23 : .85 + this.random() * .65,
        vx: s * (sparks ? 86 : 55), vy: -(sparks ? 8 : 20) * this.random(),
        gravity: sparks ? 340 : 56, drift: 0,
        start: sparks ? 3 : 2.4, growth: -1.6, opacity: sparks ? .98 : .64,
      });
    }
  }

  update(dt: number) {
    for (const t of this.timers) {
      t.left -= dt;
      if (t.left <= 0) { t.run(); t.left = t.min + this.random()*t.range; }
    }
    for (const f of this.pool) {
      if (f.age >= f.life) continue;
      f.age += dt;
      if (f.age < 0) continue;
      if (f.age >= f.life) { f.image.setVisible(false); continue; }
      const t = f.age / f.life, size = f.start + f.growth*t;
      const dx = f.vapour ? f.vx*(1-Math.exp(-3*t)) + f.drift*t*Math.sin(6*t) : f.vx*f.age;
      f.image.setVisible(true).setPosition(f.x+dx, f.y+f.age*(f.vy+.5*f.gravity*f.age))
        .setDisplaySize(size, f.vapour ? size*1.16 : size)
        .setAlpha(f.opacity * Math.min(1,t*9) * (1-t)**1.4);
    }
  }
}
