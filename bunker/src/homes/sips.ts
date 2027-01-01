import type { BunkerScene } from '../BunkerScene';
import type { Dweller } from '../dweller';
import { put } from '../draw';
import { fineCanvas } from '../fine';
import { iso } from '../iso';
import { BOTTLE, COOLER, bottle } from './goods';
import { clunk } from './noises';
import { inRoom } from './pieces';
import type { Item } from './stands';

// Somebody takes a bottle from a cooler: it comes out of the ice, goes to their hand, and they drink it. Everybody in the room sees it.

const FLY = 0.55, DONE = 3.9; // seconds: until it is in their hand, and until it's gone
/** Where somebody's hand is, in world px, and how deep in the room a bottle in it is drawn. */
type Hand = { x: number; y: number; depth: number } | undefined;
type Sip = { who: string; t: number; img: Phaser.GameObjects.Image; from: { x: number; y: number } };

/** The hand of somebody as they are drawn now: on the side they look to, lower while they sit. */
export function handOf(d: Dweller | undefined): Hand {
  if (!d) return undefined; const { facing } = d, right = facing.includes('E') || facing === 'S';
  return { x: d.body.x + (right ? 13 : -13), y: d.hatY + 56, depth: d.body.depth + (facing.startsWith('N') ? -0.012 : 0.012) };
}

export class Sips {
  private all: Sip[] = [];
  /** `hand`: where the hand of whoever has that number is now. */
  constructor(private scene: BunkerScene, private hand: (who: string) => Hand) {}

  pour(who: string, from: Item) {
    const { scene } = this, key = `${scene.room.id}:bottle`; if (!scene.textures.exists(key)) { const { c, ctx } = fineCanvas(BOTTLE.w, BOTTLE.h); bottle(ctx); put(scene, key, c); scene.life.addEventListener('abort', () => { if (scene.textures.exists(key)) scene.textures.remove(key); }); }
    this.all = this.all.filter((s) => { if (s.who === who) s.img.destroy(); return s.who !== who; });
    const p = inRoom(from, COOLER.at), q = iso(p.x, p.y), at = { x: q.x, y: q.y - COOLER.z }, me = scene.here, img = scene.add.image(at.x, at.y, key).setOrigin(0.5, 0.7).setDepth(p.x + p.y + 0.5); scene.flat(img);
    clunk(1 / (1 + 0.1 * ((me.x - p.x) ** 2 + (me.y - p.y) ** 2))); this.all.push({ who, t: 0, img, from: at });
  }

  update(dt: number) {
    if (!this.all.length) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.all = this.all.filter((s) => {
      s.t += dt; const h = this.hand(s.who); if (!h || s.t > DONE) { s.img.destroy(); return false; }
      const k = still ? 1 : Math.min(1, s.t / FLY), e = k * k * (3 - 2 * k), up = Math.sin(k * Math.PI) * 26;
      // Twice to the mouth.
      const sip = still ? 0 : Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (s.t - 1) / 0.9))), Math.sin(Math.PI * Math.min(1, Math.max(0, (s.t - 2.4) / 0.9))));
      s.img.setPosition(s.from.x + (h.x - s.from.x) * e - 7 * sip, s.from.y + (h.y - s.from.y) * e - up - 19 * sip).setRotation(-1.9 * sip).setScale(0.82).setDepth(k < 1 ? Math.max(s.img.depth, h.depth) : h.depth).setAlpha(Math.min(1, (DONE - s.t) / 0.3));
      return true;
    });
  }
  clear() { for (const s of this.all) s.img.destroy(); this.all = []; }
}
