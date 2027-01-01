import type { BunkerScene } from '../BunkerScene';
import { put } from '../draw';
import { fineCanvas } from '../fine';
import { plucked, soil, till } from '../homes/noises';
import { upright } from '../homes/stands';
import { iso } from '../iso';
import { shared } from '../net/seam';
import { painted } from './bench';
import { type Bed, SHADE, bathtub, shade } from './furniture';
import { BED } from './numbers';
import { TUB } from './places';
import { Says } from './says';

// The mushroom bed in Hydroponics: a bathtub with a lamp over it. There is one, and everybody sees their own mushrooms in it. Planted today they are
// ready tomorrow, as the world counts days, and wait for as long as it takes. The company buys them. (world/core/homes.ts has the rules.)

const HANGS = 158; // px above the floor
const PAYS = `${BED.pays} CAPS`;
export class Bathtub {
  private shapes: Phaser.GameObjects.Image[]; private says: Says; private bed: Bed = 'empty'; private glow: Phaser.GameObjects.Image; private t = 0;
  constructor(private scene: BunkerScene) {
    const [x0, y0, x1, y1] = TUB.box, { homes } = shared!, { key, pen } = painted(scene, 'tub-empty', () => bathtub('empty')); for (const b of ['planted', 'ready'] as const) painted(scene, `tub-${b}`, () => bathtub(b)); this.says = new Says(scene);
    const p = iso(x0, y0); this.shapes = upright(scene, key, { x: p.x - pen.ox, y: p.y - pen.oy }, x0, y0, [x1 - x0, y1 - y0]); scene.solids.push({ x0, y0, x1, y1 });
    const m = iso((x0 + x1) / 2, (y0 + y1) / 2), s = fineCanvas(SHADE.w, SHADE.h), lamp = `${scene.room.id}:tub-lamp`; shade(s.ctx); put(scene, lamp, s.c); scene.life.addEventListener('abort', () => { if (scene.textures.exists(lamp)) scene.textures.remove(lamp); });
    scene.flat(scene.add.image(m.x, m.y - HANGS, lamp).setOrigin(0.5, SHADE.y / SHADE.h).setDepth(3400)); scene.flat(scene.add.image(m.x, m.y - HANGS + 2, 'glow').setTint(0xffd070).setBlendMode('ADD').setScale(0.6, 0.36).setAlpha(0.7).setDepth(3401));
    scene.addLamp({ x: m.x, y: m.y - HANGS }, { x: m.x, y: m.y + 10 }, 0xffd590, { radius: 300, intensity: 0.85, pool: 1.3, poolAlpha: 0.13, halo: false, steady: true });
    this.glow = scene.add.image(m.x, m.y - 54, 'glow').setTint(0xffc838).setBlendMode('ADD').setScale(1.15, 0.72).setAlpha(0).setDepth(x1 + y1 + 0.05); scene.flat(this.glow);
    const look = () => this.look(); homes.hears.add(look); scene.life.addEventListener('abort', () => homes.hears.delete(look)); look();
    const ready = () => this.bed === 'ready', busy = () => homes.making || shared!.frozen;
    scene.interact.add({
      name: 'Mushroom bed', kind: 'object', shapes: this.shapes, reach: TUB.reach, spot: () => TUB.spot, quiet: () => this.says.on, tagAt: () => ({ x: m.x, y: m.y - HANGS - 46 }), promptAt: () => ({ x: m.x, y: m.y - HANGS - 68 }), version: () => ['empty', 'planted', 'ready'].indexOf(this.bed),
      prompt: () => (homes.number === undefined ? 'For whoever is signed in' : busy() ? 'One moment…' : ready() ? `E · Pick them for ${PAYS}` : this.bed === 'planted' ? 'Ready after midnight UTC' : 'E · Plant mushrooms'), verb: () => (ready() ? 'Pick' : 'Plant'),
      use: () => {
        const s = homes.salvage, no = () => this.says.say('That didn’t work. Try again.'); if (!s || busy()) return;
        if (s.bed === undefined) homes.plant(() => { soil(); this.says.say('Planted'); }, no);
        else if (ready()) homes.pick(s.bed, () => { plucked(); till(4); this.says.say(`+${PAYS} from the company`); }, no);
      },
    });
  }
  private look() {
    const s = shared!.homes.salvage, bed: Bed = s?.bed === undefined ? 'empty' : s.bed < s.day ? 'ready' : 'planted'; if (bed === this.bed) return;
    this.bed = bed; for (const i of this.shapes) { const { x, width } = (i as unknown as { _crop: { x: number; width: number } })._crop; i.setTexture(`${this.scene.room.id}:tub-${bed}`).setCrop(x, 0, width, 1e4); }
  }
  update(dt: number) {
    this.t += dt; const on = this.bed === 'ready' ? 0.3 + (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 0.05 * Math.sin(this.t * 1.7)) : 0; this.glow.setAlpha(this.glow.alpha + (on - this.glow.alpha) * Math.min(1, dt * 4)); this.says.update(dt);
  }
}
