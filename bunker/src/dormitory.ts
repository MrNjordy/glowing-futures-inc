import Phaser from 'phaser';
import { HH, HW, iso } from './iso';
import type { BunkerScene } from './BunkerScene';
import type { RoomContent } from './rooms';

// The Dormitory (?room=dormitory): the first test room, kept as it was until it is
// deleted. Everything that is only its own lives here; delete this file and its entry in
// src/rooms.ts and the rest of the game still builds. The pieces other rooms reuse (the
// Glow-Cola machine, posters, the notice board, lamps) are shared, in decor.ts and the
// scene.

type Tube = { tube: Phaser.GameObjects.Image; light: Phaser.GameObjects.Light; pool: Phaser.GameObjects.Image; halo: Phaser.GameObjects.Image; flicky: boolean; off: number };

export class Dormitory implements RoomContent {
  private scene: BunkerScene;
  private tubes: Tube[] = [];
  private leds: Phaser.GameObjects.Image[] = [];
  private radPos = { x: 8.5, y: 6.5 };

  constructor(scene: BunkerScene) {
    this.scene = scene;
    this.buildWalls();
    this.buildProps();
    this.buildDecor();
    this.buildLights();
  }

  private buildWalls() {
    const s = this.scene;
    // Back-right wall runs along gy = 0, back-left wall along gx = 0. Each PVGames wall
    // section spans 4 tiles; the last one is cropped to fit the room.
    const ROOM = s.room.w; // the Dormitory is square
    for (let k = 0; k * 4 < ROOM; k++) {
      const span = Math.min(4, ROOM - k * 4);
      const a = iso(k * 4, 0);
      const ne = s.add.image(a.x, a.y, 'wallNE').setDisplayOrigin(0, 153).setDepth(-5000).setPipeline('Light2D');
      if (span < 4) ne.setCrop(0, 0, span * HW + 1, ne.height);
      const b = iso(0, k * 4);
      const nw = s.add.image(b.x, b.y, 'wallNW').setDisplayOrigin(236, 152).setDepth(-5000).setPipeline('Light2D');
      if (span < 4) nw.setCrop(236 - span * HW - 1, 0, span * HW + 1, nw.height);
    }
    const door = iso(4.6, 0);
    s.add.image(door.x, door.y, 'door').setDisplayOrigin(0, 225 - 195 * (HH / HW)).setDepth(-4990).setPipeline('Light2D');
    const top = iso(0, 0);
    s.add.image(top.x, top.y + 4, 'corner').setOrigin(0.5, 1).setDepth(-4980).setPipeline('Light2D');
  }

  private buildProps() {
    const s = this.scene;
    // Back-left wall: bunks, then ration shelves.
    s.prop('bed', 0, 1.55, 1.05, 2.1);
    s.prop('bed2', 0, 3.75, 1.05, 2.1);
    s.prop('shelfFood', 0, 6.4, 1, 1);
    s.prop('shelfFood2', 0, 7.5, 1, 1);
    s.prop('vending', 0, 8.75, 0.75, 1.05);

    // Back-right wall: terminal, door, generator.
    s.prop('terminal', 1.7, 0, 1.1, 1);
    s.prop('crt', 2.95, 0, 1.1, 0.8);
    s.prop('generator', 7.9, 0, 2.1, 2.1);

    // Middle: mess table, radio, rations crates.
    s.prop('rug', 3.4, 3.4, 2.2, 2.2, { flat: true });
    s.prop('table', 4, 4, 1, 1);
    s.prop('chair', 3.3, 4.2, 0.55, 0.55);
    s.prop('chair', 4.3, 5.1, 0.55, 0.55);
    s.prop('radio', 4.45, 4.4, 0.15, 0.15, { solid: false, dy: -40, depth: 9.1 }).setScale(2.4);
    for (const [x, y, k] of [[1.3, 6.6, 'foodBox'], [1.5, 6.9, 'foodBox2'], [1.25, 7.1, 'foodBox'], [1.6, 7.35, 'carton'],
                             [1.35, 7.6, 'can'], [1.15, 8.0, 'foodBox2'], [6.9, 1.2, 'foodBox'], [7.1, 1.5, 'carton']] as const)
      s.prop(k, x, y, 0.16, 0.16, { solid: false }).setScale(1.5);
    s.solids.push({ x0: 1.1, y0: 6.5, x1: 1.75, y1: 8.15 });

    // The leaking machine, with a green floor panel and a grate.
    s.prop('radPanel', 7.3, 6.9, 1.2, 1.2, { flat: true }).setScale(1.6);
    s.prop('grate', 7.0, 5.0, 0.9, 0.9, { flat: true });
    s.prop('radMachine', 8.1, 6.2, 1, 1);
  }

  private buildDecor() {
    const s = this.scene;
    // The notice board carries the newest poster; every other slot a different one each visit.
    s.hangNoticeBoard('ne', 0.75, 102);
    s.hangPoster('nw', 2.0, 100, 0.95, { fallback: 'posterShareholder' });
    s.hangPoster('nw', 4.65, 100, 0.95, { fallback: 'posterShift' });
    s.hangPoster('nw', 6.0, 100, 0.9, { fallback: 'posterCap' });
    s.hangPoster('nw', 8.1, 106, 0.85, { fallback: 'posterGlowCola', want: 'glowcola' }); // by the vending machine
    s.onWall('incidentBoard', 'nw', 7.0, 112);
    s.onWall('clock', 'ne', 4.35, 118);
    s.onWall('sign', 'ne', 6.0, 126);
  }

  private buildLights() {
    const s = this.scene;
    // Fluorescent tubes high on both walls: a soft cool-white wash over the whole room.
    for (const [key, wall, at, floorAt, flicky] of [['tubeNW', 'nw', 6.7, iso(2.2, 6.7), true], ['tubeNE', 'ne', 3.9, iso(3.9, 2.2), false]] as const) {
      const p = wall === 'ne' ? iso(at, 0) : iso(0, at);
      const tube = s.add.image(p.x, p.y - 146, key).setDepth(-4940);
      const light = s.lights.addLight(floorAt.x, floorAt.y - 40, 700, 0xdcefff, 0.6);
      const pool = s.add.image(floorAt.x, floorAt.y, 'glow').setTint(0xcfe8ff).setBlendMode(Phaser.BlendModes.ADD)
        .setScale(3, 3 * 0.71).setAlpha(0.08).setDepth(-8000);
      const halo = s.add.image(p.x, p.y - 140, 'glow').setTint(0xe8f6ff).setBlendMode(Phaser.BlendModes.ADD)
        .setScale(1.1, 0.5).setAlpha(0.5).setDepth(-4930);
      this.tubes.push({ tube, light, pool, halo, flicky, off: 0 });
    }
    const warm = 0xffa850;
    // 1. Back-left wall, between the bunks.
    const a = iso(0, 3.7), af = iso(1.6, 3.7);
    s.add.image(a.x + 6, a.y - 128, 'lampNW').setDepth(-4900).setPipeline('Light2D');
    s.addLamp({ x: a.x + 8, y: a.y - 124 }, af, warm, { radius: 430, intensity: 2.1, pool: 1.7 });
    // 2. Back-right wall, over the terminal.
    const b = iso(2.65, 0), bf = iso(2.6, 1.8);
    s.add.image(b.x - 6, b.y - 128, 'lampNE').setDepth(-4900).setPipeline('Light2D');
    s.addLamp({ x: b.x - 8, y: b.y - 124 }, bf, warm, { radius: 420, intensity: 2.0, pool: 1.6 });
    // 3. A bare bulb hanging over the mess table.
    const c = iso(4.5, 4.5);
    // Hangs from the ceiling, which sits level with the top of the walls.
    const ceil = 156, bulb = 116;
    s.add.graphics().setDepth(4700).lineStyle(1.5, 0x2a2620, 0.9).lineBetween(c.x, c.y - bulb - 4, c.x, c.y - ceil)
      .fillStyle(0x3a352c).fillEllipse(c.x, c.y - ceil, 14, 6);
    s.add.image(c.x, c.y - bulb, 'lampNE').setDepth(4710).setScale(0.8).setTint(0xffd9a0);
    s.addLamp({ x: c.x, y: c.y - bulb + 6 }, c, 0xffb870, { radius: 460, intensity: 1.4, pool: 1.8 });
    // Radiation: sickly green from the leaking machine and its floor panel.
    const r = iso(this.radPos.x, this.radPos.y);
    s.addLamp(r, iso(8.0, 7.4), 0x8cff3a, { radius: 380, intensity: 1.7, pool: 1.5, halo: false, pulse: true });
    s.add.particles(r.x, r.y - 30, 'mote', {
      x: { min: -60, max: 60 }, lifespan: 2600, speedY: { min: -26, max: -10 }, alpha: { start: 0.8, end: 0 },
      scale: { min: 0.5, max: 1.1 }, frequency: 140, tint: 0xc8ff7a, blendMode: Phaser.BlendModes.ADD,
    }).setDepth(4500);
    // The CRT screen and the Glow-Cola window.
    const crt = iso(3.45, 0.9);
    s.addLamp({ x: crt.x, y: crt.y - 70 }, iso(3.55, 1.6), 0xb8ff70, { radius: 200, intensity: 0.8, pool: 0.7, halo: false });
    const vend = iso(0.9, 9.2);
    s.addLamp({ x: vend.x, y: vend.y - 80 }, iso(1.3, 9.2), 0xc8ff7a, { radius: 220, intensity: 0.7, pool: 0.8, halo: false });
    // Generator battery cells give off a low amber glow.
    const gpos = iso(8.9, 1.9);
    s.addLamp(gpos, iso(8.4, 2.6), 0xf0a83a, { radius: 260, intensity: 0.9, pool: 0.9, halo: false });
    // A few lit indicator panels on the blast door and the generator.
    const led = (gx: number, gy: number, h: number, color: number, depth: number) => {
      const p = iso(gx, gy);
      s.add.image(p.x, p.y - h, 'glow').setTint(color).setBlendMode(Phaser.BlendModes.ADD).setScale(0.1).setAlpha(0.7).setDepth(depth);
      this.leds.push(s.add.image(p.x, p.y - h, 'mote').setTint(color).setScale(1.3, 1).setDepth(depth + 0.01));
    };
    led(4.45, 0.05, 58, 0xc8ff7a, -4980); led(4.45, 0.05, 66, 0xe07a26, -4980); led(4.45, 0.05, 74, 0xf0a83a, -4980);
    led(8.6, 2.1, 62, 0xc8ff7a, 10.2); led(9.0, 2.1, 62, 0xf0a83a, 10.2); led(9.4, 2.1, 62, 0xe07a26, 10.2);
  }

  update(dt: number, time: number, _p?: { x: number; y: number }) {
    // Now and then a tube stutters, the way they do.
    for (const t of this.tubes) {
      if (t.flicky && t.off <= 0 && Math.random() < 0.004) t.off = 0.25 + Math.random() * 0.35;
      t.off -= dt;
      const on = t.off > 0 ? (Math.random() < 0.5 ? 0.15 : 1) : 1;
      t.light.intensity = 0.6 * on; t.pool.setAlpha(0.08 * on); t.halo.setAlpha(0.5 * on); t.tube.setAlpha(on < 1 ? 0.6 : 1);
    }
    for (const [n, l] of this.leds.entries()) l.setAlpha(Math.sin(time / (300 + n * 170) + n) > -0.6 ? 1 : 0.25);
  }

  rad(p: { x: number; y: number }) {
    const d2 = (p.x - this.radPos.x) ** 2 + (p.y - this.radPos.y) ** 2;
    return 0.18 + 6 / (d2 + 2) + Math.random() * 0.04;
  }
}
