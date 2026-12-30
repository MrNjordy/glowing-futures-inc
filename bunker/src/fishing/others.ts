import Phaser from 'phaser';
import type { Rod } from '../../../world/protocol';
import type { BunkerScene } from '../BunkerScene';
import { put } from '../draw';
import { CATCHES, type Kind } from './catches';
import { BEAT } from './numbers';
import { DEPTH, WATER, ease, mix, up } from './railing';
import { STOOLS, standAt, type Stand } from './stands';
import { FLOAT, MOUTH, PLATE, drawLine, drawRod, paintCatch, type P2 } from './things';

// Everybody else who is fishing, in the shared bunker: their rod, float and line, and what they pull out, by the little the
// world says of it (`Rod` in world/protocol.ts). Nobody's fight is shown as it is: the rod bends and the line comes in.

type Angler = { id: string; at: { x: number; y: number }; seat?: number; rod: Rod };
type Water = { ring(p: P2, size: number): void; splash(p: P2, n: number): void; still: { readonly matches: boolean } };
const NAMED = 7; // s their catch has its name under it

/** The catch, the size it is drawn on a rod or in the tray. */
export function dressCatch(scene: Phaser.Scene, img: Phaser.GameObjects.Image, kind: Kind, cm: number) {
  const key = 'fish-' + kind, m = MOUTH[kind], long = Math.min(118, 30 + cm * 0.95);
  if (!scene.textures.exists(key)) put(scene, key, paintCatch(kind));
  img.setTexture(key).setOrigin(m.x / PLATE.w, m.y / PLATE.h).setScale(long / (PLATE.w * 0.86)).setVisible(true).setAlpha(1);
}
/** How it hangs: by the mouth, or a boot by its top. */
export const hangs = (kind?: Kind) => (kind === 'wellington' ? 0.1 : kind === 'rightBoot' ? -0.1 : 1.35);

class Other {
  private rod: Phaser.GameObjects.Graphics; private float: Phaser.GameObjects.Image; private fish: Phaser.GameObjects.Image; private tag: Phaser.GameObjects.Text;
  private is: Rod['is'] = 'up'; private t = 9; private bend = 0; private turned = 0; private beat = Math.random() * 9;
  stool = -1;

  constructor(private scene: BunkerScene, private water: Water, private side: number) {
    this.rod = scene.add.graphics(); this.float = scene.add.image(0, 0, 'fishFloat'); this.fish = scene.add.image(0, 0, 'fishFloat').setVisible(false);
    this.tag = scene.add.text(0, 0, '', { fontFamily: '"Pixelify Sans"', fontSize: '15px', color: '#efe6cf', stroke: '#12302c', strokeThickness: 4, align: 'center' }).setOrigin(0.5, 0).setVisible(false).setDepth(9001);
  }

  update(dt: number, time: number, a: Angler) {
    this.stool = STOOLS.findIndex((s) => a.seat !== undefined && s.seat === this.scene.seats[a.seat]);
    const s: Stand | undefined = STOOLS[this.stool]?.stand ?? standAt(a.at, () => false);
    if (!s) { this.show(false); return; }
    const calm = this.water.still.matches, { rod } = a, base = up(s.tip), butt = up(s.butt), wave = calm ? 0 : Math.sin(time / 520 + this.beat);
    // (Their float a little to one side, so that two beside each other don't share a spot.)
    const target = up({ gx: s.out.gx + 0.16 * this.side, gy: s.out.gy - 0.16 * this.side }, WATER), near = up(s.in, WATER);
    if (rod.is !== this.is) {
      const was = this.is; this.is = rod.is; this.t = 0;
      if (rod.is === 'reel') { this.water.ring(target, 1.1); this.water.splash(target, 4); }
      if (rod.is === 'shown') { dressCatch(this.scene, this.fish, rod.kind, rod.cm); this.tag.setText(`${CATCHES[rod.kind].name}\n${rod.cm.toFixed(1)} cm`); if (was !== 'up') { this.water.ring(near, 1.5); this.water.splash(near, 9); } else this.t = 9; }
      else this.fish.setVisible(false);
    }
    const landed = this.t < BEAT.flight && this.t + dt >= BEAT.flight && this.is === 'out'; this.t += dt;
    if (landed) { this.water.ring(target, 1); this.water.splash(target, 5); }
    // How it goes for them, nobody sees: the rod works, and the line comes in, never quite all of it.
    const reel = this.is === 'reel', tug = calm ? 0.4 : 0.5 + 0.35 * Math.sin(time / 430 + this.beat) + 0.05 * Math.sin(time / 31);
    this.bend += ((reel ? tug : 0.03) - this.bend) * (1 - Math.exp(-dt * 9)); this.turned += reel ? dt * 9 : 0;
    const end = reel ? mix(target, near, 0.7 * (1 - Math.exp(-this.t / 6))) : target, tip = mix(base, { x: end.x * 0.55 + base.x * 0.45, y: end.y - 26 }, 0.62 * this.bend);
    const hang = { x: tip.x + 3 * wave, y: tip.y + 44 }; let at = hang, sag = 3, wet = false;
    if (this.is === 'out' && this.t < BEAT.flight) { const k = ease((this.t - 0.1) / (BEAT.flight - 0.1)), q = mix(hang, target, k); at = { x: q.x, y: q.y - 74 * Math.sin(Math.PI * k) }; sag = 18 * k; }
    else if (this.is === 'out' || reel) { wet = true; at = { x: end.x + (reel && !calm ? 9 * Math.sin(time / 390) : 0), y: end.y + 1.6 * wave + (reel ? 7 : 0) }; sag = reel ? 24 * Math.max(0, 1 - this.bend * 2.2) : 26; }
    this.float.setVisible(true).setPosition(at.x, at.y).setDepth(wet ? DEPTH.float : s.rod + 0.01);
    if (wet) this.float.setCrop(0, 0, FLOAT.w, FLOAT.h * (reel ? 0.32 : 0.62)); else this.float.setCrop();
    this.rod.clear().setVisible(true).setDepth(s.rod);
    drawLine(this.rod, tip, { x: at.x, y: at.y + (wet ? -8 : -FLOAT.h / 2 + 2) }, sag); drawRod(this.rod, butt, tip, Math.max(0, this.bend), this.turned);
    if (rod.is !== 'shown') { this.tag.setVisible(false); return; }
    const k = ease(this.t / BEAT.land), out = { x: tip.x, y: tip.y + 52 }, q = mix(near, out, k);
    this.fish.setPosition(q.x, q.y).setRotation((hangs(rod.kind) + (calm ? 0 : 0.06 * Math.sin(time / 420 + this.beat))) * k).setDepth(s.catch);
    const b = this.fish.getBounds(); this.tag.setVisible(this.t > BEAT.land && this.t < NAMED).setPosition(b.centerX, b.bottom + 5);
  }

  private show(on: boolean) { for (const o of [this.rod, this.float, this.fish, this.tag]) o.setVisible(on); }
  destroy() { for (const o of [this.rod, this.float, this.fish, this.tag]) o.destroy(); }
}

export class Others {
  private all = new Map<string, Other>();
  constructor(private scene: BunkerScene, private water: Water) {}
  /** Whether somebody else has that stool, and so its rod. */
  on(stool: number) { for (const o of this.all.values()) if (o.stool === stool) return true; return false; }
  update(dt: number, time: number, anglers: Iterable<Angler>) {
    const here = new Set<string>();
    for (const a of anglers) { here.add(a.id); let o = this.all.get(a.id); if (!o) this.all.set(a.id, o = new Other(this.scene, this.water, this.all.size % 2 ? 1 : -1)); o.update(dt, time, a); }
    for (const [id, o] of this.all) if (!here.has(id)) { o.destroy(); this.all.delete(id); }
  }
}
