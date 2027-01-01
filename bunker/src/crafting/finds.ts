import type { BunkerScene } from '../BunkerScene';
import { put } from '../draw';
import { found } from '../homes/noises';
import { piece } from '../homes/pieces';
import type { Entry } from '../interact';
import { iso } from '../iso';
import { shared } from '../net/seam';
import { FOUND } from './numbers';
import { Says } from './says';
import { NAMES } from './recipes';
import { SIZE, type Salvaged, paintGlint, paintSalvage } from './things';

// What lies in this room for him today, with a glint over each so it's seen from across the room. Where it lies and whether it's still there is the world's
// to say (net/household.ts); nobody else sees any of it. Walk up to one and pick it up, or click it.

/** How wide they are on the floor, px, and how large the glint. */
const WIDE = 54, STAR = 26;
/** Seconds: from one glint to the next, how long one lasts, how long something takes on its way up. */
const EVERY = 2.7, GLINTS = 1.15, UP = 0.45;
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
type Img = Phaser.GameObjects.Image;
type Lying = { img: Img; star: Img; entry: Entry; t: number; what: Salvaged };

export class Finds {
  private lying = new Map<string, Lying>();
  private going: { img: Img; t: number; y: number }[] = [];
  private says: Says;
  constructor(private scene: BunkerScene) {
    const { homes } = shared!, look = () => this.look(); this.says = new Says(scene); homes.hears.add(look); scene.life.addEventListener('abort', () => homes.hears.delete(look)); look();
  }

  private texture(name: string, paint: () => HTMLCanvasElement) {
    const { scene } = this, key = `${scene.room.id}:find:${name}`; if (!scene.textures.exists(key)) { put(scene, key, paint()); scene.life.addEventListener('abort', () => { if (scene.textures.exists(key)) scene.textures.remove(key); }); } return key;
  }
  /** As the world has it. */
  private look() {
    const { scene } = this, s = shared!.homes.salvage, here = s?.room === scene.room.id ? s.here : [], now = new Set(here.map((f) => `${s!.day} ${f.n}`));
    for (const [key, l] of this.lying) if (!now.has(key)) { scene.interact.remove(l.entry); l.star.destroy(); l.img.destroy(); this.lying.delete(key); }
    for (const { n, what, x, y } of here) {
      const key = `${s!.day} ${n}`; if (this.lying.has(key)) continue;
      const p = iso(x, y), up = SIZE.h * 0.74 / SIZE.h, img = scene.add.image(p.x, p.y, this.texture(what, () => paintSalvage(what, WIDE))).setOrigin(0.5, up).setDepth(x + y - 0.05).setPipeline('Light2D'), star = scene.add.image(p.x + WIDE * 0.3, p.y - WIDE * 0.5, this.texture('glint', paintGlint)).setDepth(x + y + 0.3).setBlendMode('ADD'); scene.flat(img); scene.flat(star);
      const entry = scene.interact.add({ name: what === 'recipe' ? 'Recipe' : NAMES[what], kind: 'object', shapes: [img], reach: 0.9, spot: () => ({ x, y }), available: () => !shared!.frozen, prompt: () => 'E · Pick up', verb: () => 'Pick up', use: () => this.pick(key, n) });
      this.lying.set(key, { img, star, entry, t: (n * 0.83 + x) % EVERY, what }); this.glint(this.lying.get(key)!);
    }
  }
  private pick(key: string, n: number) {
    const l = this.lying.get(key), { homes } = shared!; if (!l) return;
    const had = homes.salvage?.found ?? 0, { what, img } = l, ghost = this.scene.add.image(img.x, img.y, img.texture.key).setOrigin(img.originX, img.originY).setDepth(img.depth + 0.4); this.scene.flat(ghost); this.going.push({ img: ghost, t: 0, y: img.y });
    found(what); homes.find(n, () => this.says.say(what === 'recipe' ? `Recipe: ${piece(FOUND[had]?.what ?? 'crate').name}` : `+1 ${NAMES[what]}`, what), () => this.says.say('That didn’t work. Try again.'));
  }
  private glint(l: Lying) {
    const k = l.t % EVERY, a = still() ? 0.8 : k < GLINTS ? Math.sin((k / GLINTS) * Math.PI) : 0; l.star.setAlpha(0.28 + 0.72 * a).setScale((STAR / 34) * (0.55 + 0.75 * a)).setRotation(still() ? 0 : a * 0.35);
  }
  update(dt: number) {
    for (const l of this.lying.values()) { l.t += dt; this.glint(l); }
    this.going = this.going.filter((g) => { g.t += dt; const k = Math.min(1, g.t / UP); if (k === 1) { g.img.destroy(); return false; } g.img.setY(g.y - (still() ? 0 : 74 * k * (2 - k))).setAlpha(1 - k * k).setScale(still() ? 1 : 1 - 0.3 * k); return true; });
    this.says.update(dt);
  }
}
