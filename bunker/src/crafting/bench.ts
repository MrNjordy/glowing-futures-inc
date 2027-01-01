import type { BunkerScene } from '../BunkerScene';
import { put } from '../draw';
import type { Pen } from '../homes/model';
import { upright } from '../homes/stands';
import { iso } from '../iso';
import { type Pic, redress } from '../quirks/kit';
import { DESKLAMP, marking, workbench } from './furniture';
import { openBench } from './hammer';
import { BENCH } from './places';

// The workbench at the back of the Workshop: where what was found is made into something (hammer.ts has the window).

/** Painted once for each time the room is made; gone with it. */
export function painted(scene: BunkerScene, name: string, pen: () => Pen) { const key = `${scene.room.id}:${name}`, p = pen(); put(scene, key, p.c); scene.life.addEventListener('abort', () => { if (scene.textures.exists(key)) scene.textures.remove(key); }); return { key, pen: p }; }

export class Workbench {
  private shapes: Pic[]; private looks: string[]; private sways = 0;
  constructor(scene: BunkerScene) {
    const [x0, y0, x1, y1] = BENCH.box, { key, pen } = painted(scene, 'bench', () => workbench()), p = iso(x0, y0), shapes = upright(scene, key, { x: p.x - pen.ox, y: p.y - pen.oy }, x0, y0, [x1 - x0, y1 - y0]); scene.solids.push({ x0, y0, x1, y1 });
    this.shapes = shapes; this.looks = [painted(scene, 'bench-left', () => workbench(-0.07)).key, key, painted(scene, 'bench-right', () => workbench(0.07)).key];
    const edge = 0.14, floor = painted(scene, 'bench-line', () => marking(x1 - x0 + edge * 2, 1.28)), q = iso(x0 - edge, y0 + 0.1); scene.flat(scene.add.image(q.x - floor.pen.ox, q.y - floor.pen.oy, floor.key).setOrigin(0, 0).setDepth(-8690).setPipeline('Light2D').setAlpha(0.55));
    const lamp = iso(x0 + DESKLAMP.u, y0 + DESKLAMP.v), under = iso(x0 + 1, y0 + 0.9); scene.addLamp({ x: lamp.x, y: lamp.y - DESKLAMP.z }, under, 0xffd48a, { radius: 300, intensity: 0.6, pool: 1.05, poolAlpha: 0.1, halo: false, steady: true });
    scene.flat(scene.add.image(lamp.x - 4, lamp.y - DESKLAMP.z + 4, 'glow').setTint(0xffc860).setBlendMode('ADD').setScale(0.4).setAlpha(0.45).setDepth(x1 + y1 + 0.1));
    scene.interact.add({ name: 'Workbench', kind: 'object', shapes, reach: BENCH.reach, spot: () => BENCH.spot, prompt: () => 'E · Make something', verb: () => 'Make', use: openBench });
  }
  /** The tools over it, after a knock on the anvil: -1 to one side, 1 to the other, 0 as they hang. */
  shake(to: -1 | 0 | 1) { if (to !== this.sways) { this.sways = to; redress(this.shapes, this.looks[to + 1]); } }
}
