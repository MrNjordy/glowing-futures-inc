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

// Labels stay in screen pixels as the camera zooms. Share one set of obstacles
// for the frame, and only measure the controls while a catch is being named.
type Box = { left: number; top: number; right: number; bottom: number };
function controls() {
  return Array.from(document.querySelectorAll('#prompt, #act, .fish-hand, .fish-card:not([hidden]), #book-btn, #map-btn'),
    el => el.getBoundingClientRect()).filter(r => r.width && r.height);
}

class Other {
  private plate: Phaser.GameObjects.Graphics;
  private rod: Phaser.GameObjects.Graphics; private float: Phaser.GameObjects.Image; private fish: Phaser.GameObjects.Image; private tag: Phaser.GameObjects.Text;
  private is: Rod['is'] = 'up'; private t = 9; private bend = 0; private turned = 0; private beat = Math.random() * 9;
  stool = -1; private place = -1; // (which of the places round his fish its name has)

  constructor(private scene: BunkerScene, private water: Water, private side: number) {
    this.rod = scene.add.graphics(); this.float = scene.add.image(0, 0, 'fishFloat'); this.fish = scene.add.image(0, 0, 'fishFloat').setVisible(false);
    this.plate = scene.add.graphics().setDepth(9000);
    this.tag = scene.add.text(0, 0, '', { fontFamily: 'Georgia, serif', fontStyle: 'bold', fontSize: '15px', color: '#fff3d2', align: 'center', resolution: 2, lineSpacing: 2 }).setOrigin(0.5, 0).setVisible(false).setDepth(9001);
  }

  update(dt: number, time: number, a: Angler, occupied: () => Box[]) {
    this.plate.clear();
    this.stool = STOOLS.findIndex((s) => a.seat !== undefined && s.seat === this.scene.seatBy(a.seat!));
    const s: Stand | undefined = STOOLS[this.stool]?.stand ?? standAt(a.at, () => false);
    if (!s) { this.show(false); return; }
    const calm = this.water.still.matches, { rod } = a, base = up(s.tip), butt = up(s.butt), wave = calm ? 0 : Math.sin(time / 520 + this.beat);
    // (Their float a little to one side, so that two beside each other don't share a spot.)
    const target = up({ gx: s.out.gx + 0.16 * this.side, gy: s.out.gy - 0.16 * this.side }, WATER), near = up(s.in, WATER);
    if (rod.is !== this.is) {
      const was = this.is; this.is = rod.is; this.t = 0;
      if (rod.is === 'reel') { this.water.ring(target, 1.1); this.water.splash(target, 4); }
      if (rod.is === 'shown') { dressCatch(this.scene, this.fish, rod.kind, rod.cm); this.tag.setText(`${CATCHES[rod.kind].name}\n${rod.cm.toFixed(1)} cm`); if (was !== 'up') { this.water.ring(near, 1.5); this.water.splash(near, 9); } else this.t = BEAT.land; }
      else this.fish.setVisible(false);
    }
    const landed = this.t < BEAT.flight && this.t + dt >= BEAT.flight && this.is === 'out'; this.t += dt;
    if (landed) { this.water.ring(target, 1); this.water.splash(target, 5); }
    // How it goes for them, nobody sees: the rod works, and the line comes in, never quite all of it.
    const reel = this.is === 'reel', tug = calm ? 0.4 : 0.5 + 0.35 * Math.sin(time / 430 + this.beat) + 0.05 * Math.sin(time / 31);
    this.bend += ((reel ? tug : 0.03) - this.bend) * (1 - Math.exp(-dt * 9)); this.turned += reel && !calm ? dt * 9 : 0;
    const end = reel ? mix(target, near, 0.7 * (1 - Math.exp(-this.t / 6))) : target, tip = mix(base, { x: end.x * 0.55 + base.x * 0.45, y: end.y - 26 }, 0.62 * this.bend);
    const hang = { x: tip.x + 3 * wave, y: tip.y + 44 }; let at = hang, sag = 3, wet = false;
    if (this.is === 'out' && this.t < BEAT.flight) { const k = ease((this.t - 0.1) / (BEAT.flight - 0.1)), q = mix(hang, target, k); at = { x: q.x, y: q.y - 74 * Math.sin(Math.PI * k) }; sag = 18 * k; }
    else if (this.is === 'out' || reel) { wet = true; at = { x: end.x + (reel && !calm ? 9 * Math.sin(time / 390) : 0), y: end.y + 1.6 * wave + (reel ? 7 : 0) }; sag = reel ? 24 * Math.max(0, 1 - this.bend * 2.2) : 26; }
    const k = calm ? 1 : ease(this.t / BEAT.land);
    if (rod.is === 'shown') {
      at = mix(near, { x: hang.x, y: tip.y + 52 }, k);
      sag = 0;
      this.fish.setVisible(true).setPosition(at.x, at.y).setRotation((hangs(rod.kind) + 0.06 * wave) * k).setDepth(s.catch);
    }
    this.float.setVisible(rod.is !== 'shown').setPosition(at.x, at.y).setDepth(wet ? DEPTH.float : s.rod + 0.01);
    if (wet) this.float.setCrop(0, 0, FLOAT.w, FLOAT.h * (reel ? 0.32 : 0.62)); else this.float.setCrop();
    this.rod.clear().setVisible(true).setDepth(s.rod);
    const hook = rod.is === 'shown' ? at : { x: at.x, y: at.y + (wet ? -8 : -FLOAT.h / 2 + 2) };
    // A dark edge along the nylon keeps the fine white strand visible over the core.
    const g = this.rod, z = this.scene.cameras.main.zoom;
    g.lineStyle(Math.max(3, 2 / z), 0x103f36, 0.68).beginPath().moveTo(tip.x, tip.y);
    for (let i = 1; i <= 12; i++) {
      const t = i / 12, p = mix(tip, hook, t);
      g.lineTo(p.x, p.y + sag * 4 * t * (1 - t));
    }
    g.strokePath();
    drawLine(g, tip, hook, sag); drawRod(g, butt, tip, Math.max(0, this.bend), this.turned);
    if (wet) {
      const y = at.y + FLOAT.h * (reel ? -0.18 : 0.12);
      g.lineStyle(2, 0x154539, 0.6).strokeEllipse(at.x, y, 23, 8);
      g.lineStyle(1.5, 0xfff8ca, 0.9).strokeEllipse(at.x, y - 1, 19, 6);
    }
    this.tag.setVisible(rod.is === 'shown' && this.t > BEAT.land && this.t < NAMED);
    if (this.tag.visible) this.label(occupied()); else this.place = -1;
  }

  /** Where his fish is on the screen, while it's up: nobody else's name goes over it. */
  get caught(): Box[] {
    if (this.is !== 'shown' || !this.fish.visible) return [];
    const { worldView: v, zoom: z } = this.scene.cameras.main, b = this.fish.getBounds();
    return [{ left: (b.left - v.x) * z, right: (b.right - v.x) * z, top: (b.top - v.y) * z, bottom: (b.bottom - v.y) * z }];
  }

  private label(occupied: Box[]) {
    const cam = this.scene.cameras.main, v = cam.worldView, z = cam.zoom, b = this.fish.getBounds();
    const cx = (b.centerX - v.x) * z, cy = (b.centerY - v.y) * z;
    if (b.right < v.left || b.left > v.right || b.bottom < v.top || b.top > v.bottom) {
      this.tag.setVisible(false);
      return;
    }
    const w = this.tag.width + 22, h = this.tag.height + 12;
    const dx = (b.width * z + w) / 2 + 9, dy = (b.height * z + h) / 2 + 9;
    const choices = [[0, dy], [dx, 0], [-dx, 0], [0, -dy], [dx, dy], [-dx, dy], [dx, -dy], [-dx, -dy]];
    const fish = { left: (b.left - v.x) * z, right: (b.right - v.x) * z, top: (b.top - v.y) * z, bottom: (b.bottom - v.y) * z };
    // Prefer just under the fish, then either side. On a crowded phone
    // use the least covered position that fits inside the screen.
    // It stays where it is unless that gets clearly worse: a swinging fish would have it hop between two places.
    let score = Infinity, x = 0, y = 0, best = -1;
    for (const [i, [u, d]] of choices.entries()) {
      const l = Math.max(6, Math.min(cam.width - w - 6, cx + u - w / 2));
      const t = Math.max(6, Math.min(cam.height - h - 6, cy + d - h / 2));
      const overlap = (r: Box) => Math.max(0, Math.min(l+w, r.right+4) - Math.max(l, r.left-4)) *
        Math.max(0, Math.min(t+h, r.bottom+4) - Math.max(t, r.top-4));
      const cost = occupied.reduce((sum, r) => sum + overlap(r), overlap(fish)) + (i === this.place ? 0 : w * h * 0.1);
      if (cost < score) { score = cost; best = i; x = Math.round(l); y = Math.round(t); }
    }
    this.place = best;
    occupied.push({ left: x, top: y, right: x+w, bottom: y+h });
    const left = v.x + x/z, top = v.y + y/z;
    const plate = this.plate.setPosition(left, top).setScale(1/z);
    // A short brass pointer ties the plate to its own fish when anglers stand together.
    const px = Math.max(8, Math.min(w - 8, cx - x)), py = Math.max(8, Math.min(h - 8, cy - y));
    const angle = Math.atan2(cy - y - py, cx - x - px);
    plate.fillStyle(0xf4bd5d).fillTriangle(px - 8*Math.sin(angle), py + 8*Math.cos(angle),
      px + 8*Math.sin(angle), py - 8*Math.cos(angle), px + 16*Math.cos(angle), py + 16*Math.sin(angle));
    plate.fillStyle(0x081d1c, 0.55).fillRoundedRect(-2, 0, w+4, h+4, 8);
    plate.fillStyle(0x10332e).fillRoundedRect(0, 0, w, h, 6);
    plate.lineStyle(2, 0xf4bd5d).strokeRoundedRect(0, 0, w, h, 6);
    this.tag.setScale(1/z).setPosition(left + w/(2*z), top + 6/z);
  }

  private show(on: boolean) { for (const o of [this.rod, this.float, this.fish, this.tag]) o.setVisible(on); }
  destroy() { for (const o of [this.rod, this.float, this.fish, this.tag, this.plate]) o.destroy(); }
}

export class Others {
  private all = new Map<string, Other>();
  constructor(private scene: BunkerScene, private water: Water) {}
  /** Whether somebody else has that stool, and so its rod. */
  on(stool: number) { for (const o of this.all.values()) if (o.stool === stool) return true; return false; }
  update(dt: number, time: number, anglers: Iterable<Angler>) {
    const here = new Set<string>();
    let boxes: Box[] | undefined;
    const occupied = () => boxes ??= [...controls(), ...[...this.all.values()].flatMap((o) => o.caught)];
    for (const a of anglers) { here.add(a.id); let o = this.all.get(a.id); if (!o) this.all.set(a.id, o = new Other(this.scene, this.water, this.all.size % 2 ? 1 : -1)); o.update(dt, time, a, occupied); }
    for (const [id, o] of this.all) if (!here.has(id)) { o.destroy(); this.all.delete(id); }
  }
}
