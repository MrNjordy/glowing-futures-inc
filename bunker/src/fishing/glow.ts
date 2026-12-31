import type Phaser from 'phaser';
import type { BunkerScene } from '../BunkerScene';
import { put } from '../draw';
import { fineCanvas } from '../fine';
import { glowAt } from './catches';

// The pool's light goes by the core's condition: blue, the green it always had, amber. The water is painted green, and a tint would
// only make that muddy: so the blue and the amber are the same painting in other colours, laid over it and faded in and out.

/** The pool as the room has it (src/reactor.ts): its picture, where the water is in that, the core's two lights and the lamp over it. */
export type Pool = { picture: HTMLCanvasElement; water: Phaser.GameObjects.Image; at: { x: number; y: number; rx: number; ry: number }; core: Phaser.GameObjects.Image[]; lamp: ReturnType<BunkerScene['addLamp']> };

type Hue = 'cool' | 'steady' | 'warm';
/** From the middle outwards; and the core's light, and the lamp's (the middle one is what the room has anyway). */
const WATER = { cool: ['#9adcff', '#3fb0ee', '#2a86cc'], warm: ['#ffe08a', '#ffb648', '#e08a30'] } as const;
const CORE: Record<Hue, number> = { cool: 0x8fd6ff, steady: 0x9dffb0, warm: 0xffbe62 }, LAMP: Record<Hue, number> = { cool: 0x58b4ff, steady: 0x7dffa0, warm: 0xffa048 };

function paintOver({ picture, at }: Pool, [mid, out, rim]: readonly [string, string, string]) {
  const w = picture.width, h = picture.height, { c, ctx } = fineCanvas(w, h);
  ctx.beginPath(); ctx.ellipse(at.x, at.y, at.rx, at.ry, 0, 0, Math.PI * 2); ctx.clip(); ctx.drawImage(picture, 0, 0, w, h);
  const g = ctx.createRadialGradient(at.x, at.y + 50, 20, at.x, at.y + 30, at.rx); g.addColorStop(0, mid); g.addColorStop(0.45, out); g.addColorStop(1, rim); ctx.fillStyle = g;
  // Its own light and dark, in this colour; then a little of the colour itself, so that it's deep at the rim.
  ctx.globalCompositeOperation = 'color'; ctx.fillRect(0, 0, w, h); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 0.35; ctx.fillRect(0, 0, w, h);
  return c;
}

export class Glow {
  private over: Record<'cool' | 'warm', Phaser.GameObjects.Image>; private was = '';
  constructor(scene: BunkerScene, private pool: Pool) {
    const { water } = pool, lay = (key: string, c: HTMLCanvasElement) => { put(scene, key, c); return scene.add.image(water.x, water.y, key).setOrigin(water.originX, water.originY).setDepth(water.depth + 1).setAlpha(0); };
    this.over = { cool: lay('fishPoolCool', paintOver(pool, WATER.cool)), warm: lay('fishPoolWarm', paintOver(pool, WATER.warm)) };
  }
  /** `heat`: how far through its three conditions the core is, 0 to 1. */
  update(heat: number) {
    const { cool, warm } = glowAt(heat), now = `${cool.toFixed(3)} ${warm.toFixed(3)}`; if (now === this.was) return; this.was = now;
    const mix = (of: Record<Hue, number>) => [16, 8, 0].reduce((n, s) => { const [a, b, c] = [of.cool, of.steady, of.warm].map((q) => (q >> s) & 255); return n | (Math.round(a * cool + b * (1 - cool - warm) + c * warm) << s); }, 0);
    // (Half of each, as amber turns to blue, would let the green through: the one below stays whole until the other is.)
    this.over.cool.setAlpha(cool > 0 ? cool : 0).setVisible(cool > 0); this.over.warm.setAlpha(warm > 0 && cool > 0 ? 1 : warm).setVisible(warm > 0); this.over.cool.setDepth(this.pool.water.depth + 2);
    const { core, lamp } = this.pool, light = mix(LAMP); for (const c of core) c.setTint(mix(CORE));
    lamp.color = light; lamp.light.setColor(light); lamp.pool.setTint(light);
  }
}
