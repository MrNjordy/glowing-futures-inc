import type Phaser from 'phaser';
import type { BunkerScene, Lamp } from '../BunkerScene';
import { decal, text } from '../decor';
import { cutWest, paintDoorFrame } from '../doors';
import { put, rng } from '../draw';
import type { Usable } from '../interact';
import { HH, HW, iso } from '../iso';
import type { WingView } from '../../../world/protocol';
import { shared } from '../net/seam';
import { WingQuirks } from '../quirks/wing';
import type { RoomContent } from '../rooms';
import { FT, layFloor } from '../works';
import { goTo } from '../world';
import { openDirectory } from './directory';
import { HATCH, HOME_LAMP, INK, NAME, cageLamp, footOfWalls, hatch, homeLamp, lino, mat, namePlate, numberPlate, panels, pipe, plate, rounded, strip, trefoil, two, wheel } from './paint';
import { BOARD, DOOR, DOORS, ON, STORE_DOORS, TO_STORE, before, doorAt, home, numbersIn, wing } from './plan';

// The Residential Wing: a long corridor with a door for everybody who works here. A stretch has eight of them; when they are taken there
// is a door to the next one at the far end. Whose door it is, and whether they are in, is the world's to say (net/household.ts): until it
// has, the plates are empty. By the way in hangs the board where one can look somebody up (directory.ts).

const W = 20, H = 3, WALL_H = 200, TILES = 5; // (the long wall is hung in pieces: one picture of it would take twice the room)
const POSTS = Array.from({ length: DOORS.each + 1 }, (_, i) => doorAt(i) - DOORS.apart / 2);
const UP = { number: 103, name: 76, wheel: 45, lamp: 157, cage: 124 } as const;
const AMBER = 0xffa938;
type Slot = { n: number; plate: Phaser.GameObjects.Image; lamp: Phaser.GameObjects.Image; light: Phaser.GameObjects.Image[]; tag: HTMLElement; said: string; there: boolean };

export class Wing implements RoomContent {
  private slots: Slot[] = [];
  private more = false;
  private ways: Phaser.GameObjects.Image[] = [];
  private lit: Phaser.GameObjects.Image[] = [];
  /** Whether the world has said whose doors these are. */
  private known = false;
  quirks!: WingQuirks;
  constructor(private k: number) {}

  *build(scene: BunkerScene): Generator<void, void> {
    const { k } = this, id = scene.room.id, key = (s: string) => `${id}:${s}`, numbers = numbersIn(k);
    layFloor(scene, key('floor'), W, H, (ctx) => {
      lino(ctx, W, H, rng(41 + k)); footOfWalls(ctx, W, H);
      for (let i = 0; i < DOORS.each; i++) mat(ctx, doorAt(i) * 100, 40);
      mat(ctx, ON.at * 100, 40);
      if (k === 1) toStore(ctx);
    });
    yield;

    // The long wall, with everything on it that never changes.
    const wall = (ctx: CanvasRenderingContext2D, h: number) => {
      const posts = POSTS.map((p) => p * FT); panels(ctx, W * FT, h, [...posts, W * FT - 6], rng(5 + k)); pipe(ctx, 0, W * FT, 21, posts);
      numbers.forEach((n, i) => { const x = doorAt(i) * FT; hatch(ctx, x, h); numberPlate(ctx, x, h - UP.number, n); wheel(ctx, x, h - UP.wheel); });
      for (const p of posts) {
        // A conduit feeds each bulkhead lamp from the main, even in an empty stretch.
        const end = h - UP.cage;
        ctx.fillStyle = '#2f1b12a6'; ctx.fillRect(p - 2, 24, 8, end - 24);
        ctx.fillStyle = '#884222'; ctx.fillRect(p - 3, 24, 6, end - 24);
        ctx.fillStyle = '#e1a364'; ctx.fillRect(p - 2, 24, 1.7, end - 24);
        ctx.fillStyle = '#3d3222'; ctx.fillRect(p - 5, end - 22, 10, 8);
        cageLamp(ctx, p, end, false, 1.12);
      }
      board(ctx, BOARD.at * FT - 6, h - 112, k);
      // The door to the next stretch: there from the start, and shut until somebody lives beyond it.
      hatch(ctx, ON.at * FT, h); wheel(ctx, ON.at * FT, h - UP.wheel);
    };
    for (let at = 0; at < W; at += TILES) {
      const tiles = Math.min(TILES + 0.06, W - at), name = key(`wall${at}`), p = iso(at, 0); // (a little over the next: no seam)
      decal(scene, name, 'ne', tiles, WALL_H, (ctx, _w, h) => { ctx.translate(-at * FT, 0); wall(ctx, h); });
      scene.add.image(p.x, p.y - WALL_H, name).setOrigin(0, 0).setDepth(-5000 + at / 1000).setPipeline('Light2D').setName('ne');
      yield;
    }
    // The short one: the way in from the Lobby, or back to the last stretch.
    decal(scene, key('west'), 'nw', H, WALL_H, (ctx, w, h) => {
      panels(ctx, w, h, k > 1 ? [18, w - 18] : [], rng(9 + k)); pipe(ctx, 0, w, 21, [18, w - 18]);
      if (k > 1) { const x = (H - DOOR.at) * FT; hatch(ctx, x, h); wheel(ctx, x, h - UP.wheel); }
      else { cutWest(ctx, scene.room, h); paintDoorFrame(ctx, scene.room, h, { jamb: '#2f6350', lintel: '#1d3f33', ink: '#f3e2b9', trim: '#b08a4a' }); }
    });
    scene.add.image(iso(0, H).x, -WALL_H, key('west')).setOrigin(0, 0).setDepth(-5000).setPipeline('Light2D');
    yield;

    for (const p of POSTS) {
      const s = iso(p, 0);
      this.lit.push(scene.add.image(s.x, s.y - UP.cage, 'glow').setTint(AMBER).setBlendMode('ADD').setScale(0.55, 0.6).setAlpha(0.42).setDepth(-4940));
    }
    // (As many real lights as a room may have; the lamps between them only look it.)
    const lights: { x: number; lamp: Lamp }[] = []; for (const x of [1.2, 5.2, 9.2, 13.2, 17.2]) { const f = iso(x, 1.1); lights.push({ x, lamp: scene.addLamp({ x: f.x, y: f.y - 130 }, f, 0xffcc88, { radius: 350, intensity: 0.77, pool: 1.85, poolAlpha: 0.09, halo: false, steady: true }) }); }

    // What changes: whose name, and who is in.
    for (const on of [false, true]) decal(scene, key(on ? 'home' : 'away'), 'ne', HOME_LAMP.w / FT, HOME_LAMP.h, (ctx) => homeLamp(ctx, on));
    put(scene, key('under'), under());
    this.outline(scene, key('door'));
    numbers.forEach((n, i) => this.door(scene, key, n, i));
    this.quirks = new WingQuirks(scene, { posts: POSTS, glows: this.lit, lights, up: { lamp: UP.cage, vent: UP.lamp }, first: k === 1, dark: (i) => !this.slots[i].light[0].visible });
    yield;
    this.others(scene, key);

    const redraw = () => this.draw(scene, key); redraw();
    const hears = shared!.homes.hears; hears.add(redraw); scene.life.addEventListener('abort', () => hears.delete(redraw));
  }

  /** A door's whole shape, for its glow and the cursor. */
  private outline(scene: BunkerScene, key: string) { decal(scene, key, 'ne', HATCH.w / FT, HATCH.h, (ctx, w, h) => { ctx.fillStyle = '#fff'; rounded(ctx, 0, 0, w, h, [25, 25, 4, 4]); ctx.fill(); }); }

  private door(scene: BunkerScene, key: (s: string) => string, n: number, i: number) {
    const x = doorAt(i), sil = scene.onWall(key('door'), 'ne', x, HATCH.h / 2).setAlpha(0.001).setDepth(-4949);
    decal(scene, key(`name${i}`), 'ne', NAME.w / FT, NAME.h, (ctx) => namePlate(ctx, undefined));
    const plate = scene.onWall(key(`name${i}`), 'ne', x, UP.name), lamp = scene.onWall(key('away'), 'ne', x, UP.lamp).setDepth(-4948);
    const foot = iso(x, 0), out = iso(x, 0.45);
    const light = [
      scene.add.image(foot.x, foot.y - UP.lamp, 'glow').setScale(0.93, 0.52).setAlpha(0.46).setDepth(-4949),
      scene.add.image(out.x, out.y, 'glow').setScale(1.16, 0.63).setAlpha(0.44).setDepth(-8200),
    ].map((g) => g.setTint(AMBER).setBlendMode('ADD').setVisible(false));
    // Under the door, and out over the mat.
    light.push(scene.add.image(foot.x, foot.y, key('under')).setOrigin(0.5, UNDER.oy / UNDER.h).setBlendMode('ADD').setVisible(false).setDepth(-8190));
    const slot: Slot = { n, plate, lamp, light, tag: undefined!, said: '', there: false };
    const { homes } = shared!, own = () => homes.number === n;
    const e = scene.interact.add({
      name: `No. ${two(n)}`, kind: 'object', shapes: [sil], outline: [sil], reach: 0.85, spot: () => before.door(n), available: () => slot.there || (this.known && !this.quirks.knocking),
      // (Nobody lives there: then one can only knock.)
      prompt: () => (!slot.there ? 'E · Knock' : own() ? 'E · Go home' : 'E · Go in'), verb: () => (!slot.there ? 'Knock' : own() ? 'Home' : 'Go in'),
      use: () => { if (slot.there) goTo(home(n), { kind: 'hatch', face: 'SE' }); else this.quirks.knock(i, !this.slots.slice(i + 1).some((s) => !s.there)); },
    });
    slot.tag = e.tag; this.slots.push(slot);
  }

  private others(scene: BunkerScene, key: (s: string) => string) {
    const { k } = this, nw = key('back');
    const sil = scene.onWall(key('door'), 'ne', ON.at, HATCH.h / 2).setAlpha(0.001).setDepth(-4949), way = (o: Partial<Usable> & Pick<Usable, 'name' | 'shapes' | 'spot' | 'use'>) => scene.interact.add({ kind: 'object', outline: o.shapes, reach: 0.85, prompt: () => 'E · Go on', verb: () => 'Go on', ...o });
    decal(scene, key('on'), 'ne', 60 / FT, 42, (ctx) => sign(ctx, k + 1, true)); decal(scene, key('shut'), 'ne', 60 / FT, 42, (ctx) => { plate(ctx, 30, 21, 58, 28); text(ctx, 'STORES', 30, 22, 11, INK); });
    this.ways.push(scene.onWall(key('on'), 'ne', ON.at, 98).setVisible(false), scene.onWall(key('shut'), 'ne', ON.at, 98));
    way({ name: `Rooms ${range(k + 1)}`, shapes: [sil], spot: () => before.next, available: () => this.more, use: () => goTo(wing(k + 1), { kind: 'hatch', face: 'SE' }) });
    if (k > 1) {
      decal(scene, nw, 'nw', HATCH.w / FT, HATCH.h, (ctx, w, h) => { ctx.fillStyle = '#fff'; rounded(ctx, 0, 0, w, h, [25, 25, 4, 4]); ctx.fill(); });
      decal(scene, key('last'), 'nw', 60 / FT, 42, (ctx) => sign(ctx, k - 1, false)); scene.onWall(key('last'), 'nw', DOOR.at, 98);
      way({ name: `Rooms ${range(k - 1)}`, shapes: [scene.onWall(nw, 'nw', DOOR.at, HATCH.h / 2).setAlpha(0.001).setDepth(-4949)], spot: () => before.last, prompt: () => 'E · Go back', verb: () => 'Go back', use: () => goTo(wing(k - 1), { kind: 'hatch', face: 'SW' }) });
    }
    decal(scene, key('board'), 'ne', 128 / FT, 104, (ctx, w, h) => { ctx.fillStyle = '#fff'; rounded(ctx, 0, 0, w, h, 5); ctx.fill(); });
    way({ name: 'Who lives where', shapes: [scene.onWall(key('board'), 'ne', BOARD.at - 6 / FT, 112).setAlpha(0.001).setDepth(-4949)], spot: () => ({ x: BOARD.at, y: 0.8 }), reach: 0.95, prompt: () => 'E · Look somebody up', verb: () => 'Look up', use: () => openDirectory() });
  }

  /** The doors as the world has them. */
  private draw(scene: BunkerScene, key: (s: string) => string) {
    const { homes } = shared!, view: WingView | undefined = homes.wing?.k === this.k ? homes.wing : undefined;
    if (!view) return; // (not here, or not said yet: as it was)
    this.known = true; this.more = view.more; this.ways[0].setVisible(view.more); this.ways[1].setVisible(!view.more);
    this.slots.forEach((s, i) => {
      const d = view.doors.find((q) => q.n === s.n), own = homes.number === s.n, said = d ? `+${d.name ?? ''}` : '-';
      s.there = !!d;
      if (said !== s.said) { s.said = said; decal(scene, key(`name${i}`), 'ne', NAME.w / FT, NAME.h, (ctx) => namePlate(ctx, d?.name, !d)); s.plate.setTexture(key(`name${i}`)); }
      s.lamp.setTexture(key(d?.in ? 'home' : 'away')); for (const l of s.light) l.setVisible(!!d?.in);
      s.tag.textContent = own ? 'My room' : `No. ${two(s.n)}${!d ? ' · vacant' : d.name ? ` · ${d.name}` : ''}`;
    });
  }

  update(dt: number, time: number) { this.lit.forEach((g, i) => g.setAlpha(0.4 + 0.035 * Math.sin(time / 240 + i * 1.7))); this.quirks.update(dt, time); }
}

/** On the floor in front of the way to the Company Store, which is on the open side. */
function toStore(ctx: CanvasRenderingContext2D) {
  const x = TO_STORE.wing * 100, half = STORE_DOORS.wing.half * 100, y = H * 100;
  ctx.fillStyle = '#7a531a'; ctx.fillRect(x - half, y - 16, half * 2, 16); ctx.fillStyle = '#d8b050'; ctx.fillRect(x - half, y - 16, half * 2, 4);
  ctx.save(); ctx.globalAlpha = 0.85; text(ctx, 'COMPANY STORE', x, y - 38, 19, '#f3e2b9'); ctx.restore();
}
const range = (k: number) => { const all = numbersIn(k); return `${two(all[0])}–${two(all[all.length - 1])}`; };
/** Which rooms are through that door. */
function sign(ctx: CanvasRenderingContext2D, k: number, on: boolean) {
  plate(ctx, 30, 21, 58, 38); text(ctx, 'ROOMS', 30, 11.5, 8, INK); text(ctx, range(k), 30, 22, 11, INK);
  ctx.fillStyle = INK; ctx.fillRect(16, 32, 28, 2.4); const x = on ? 47 : 13, s = on ? -1 : 1; ctx.beginPath(); ctx.moveTo(x, 33.2); ctx.lineTo(x + 8 * s, 29); ctx.lineTo(x + 8 * s, 37.4); ctx.fill();
}
/** RESIDENTIAL WING, and under it the list of who lives where. */
function board(ctx: CanvasRenderingContext2D, x: number, y: number, k: number) {
  plate(ctx, x, y - 25, 128, 52);
  ctx.save(); trefoil(ctx, x - 47, y - 26, 10, INK, '#f0a83a'); ctx.restore();
  text(ctx, 'RESIDENTIAL', x + 14, y - 39, 12, INK); text(ctx, 'WING', x + 14, y - 25, 12, INK);
  ctx.fillStyle = INK; ctx.fillRect(x - 18, y - 12.6, 58, 3); ctx.beginPath(); ctx.moveTo(x + 48, y - 11); ctx.lineTo(x + 37, y - 16.5); ctx.lineTo(x + 37, y - 5.5); ctx.fill();
  plate(ctx, x, y + 27, 128, 48); text(ctx, 'WHO LIVES WHERE', x, y + 11.5, 8, INK);
  const n0 = numbersIn(k)[0];
  for (let i = 0; i < 6; i++) { const cx = x - 50 + (i % 2) * 52, cy = y + 23 + Math.floor(i / 2) * 9.6; ctx.fillStyle = '#1d4035'; rounded(ctx, cx, cy - 3.6, 48, 7.4, 1.5); ctx.fill(); text(ctx, two(n0 + i), cx + 7, cy + 0.6, 4.6, '#f3e2b9'); ctx.fillStyle = 'rgba(243,226,185,.5)'; ctx.fillRect(cx + 15, cy - 0.6, 28, 1.3); }
}
/** The light that comes out under a door, laid on the floor. */
const UNDER = { w: 2.6 * HW, h: 1.9 * HH + 8, oy: 0.55 * HH + 4 };
function under() {
  const c = document.createElement('canvas'), ctx = c.getContext('2d')!, len = 78; c.width = Math.ceil(UNDER.w); c.height = Math.ceil(UNDER.h);
  ctx.setTransform(HW / 100, HH / 100, -HW / 100, HH / 100, UNDER.w / 2, UNDER.oy); ctx.drawImage(strip(len, 60), -len / 2, 0);
  // Light fans out from the gap, across the rubber rather than up the door.
  const spill = ctx.createLinearGradient(0, 0, 0, 72);
  spill.addColorStop(0, '#ff9d20ac'); spill.addColorStop(1, '#ffae2400');
  ctx.fillStyle = spill; ctx.beginPath(); ctx.moveTo(-35, 0); ctx.lineTo(35, 0);
  ctx.lineTo(54, 72); ctx.lineTo(-54, 72); ctx.closePath(); ctx.fill();
  // A thin bright seam at the threshold, fading at the jambs.
  const seam = ctx.createLinearGradient(-len / 2, 0, len / 2, 0);
  seam.addColorStop(0, '#ff942200'); seam.addColorStop(0.5, '#fff0ac'); seam.addColorStop(1, '#ff942200');
  ctx.fillStyle = seam; ctx.fillRect(-len / 2, 0, len, 4); return c;
}
