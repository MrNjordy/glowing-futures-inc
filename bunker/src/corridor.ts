import { corridorSound } from './sound';
import Phaser from 'phaser';
import { C, decal, text } from './decor';
import { Aside } from './aside';
import { CASE, FIXTURE, paintBench, paintBubble, paintCage, paintCase, paintClock, paintCooler, paintDave, paintFixture, paintGlassSign } from './corridorThings';
import { HH, HW, iso } from './iso';
import { canvas, poly, put, rng } from './draw';
import { openNotice, posterKey } from './posters';
import { cutWest, paintDoorFrame } from './doors';
import type { BunkerScene, Lamp } from './BunkerScene';
import type { RoomContent } from './rooms';

// The West Corridor, from the Lobby to the offices: long and narrow, tidy and official,
// but old. Cream walls over a teal dado with the gold stripe between, dark green lino with
// a long worn runner down the middle, pipes along the top of the walls, and one light on
// short chains that flickers. Everything stands against the back wall, so the way through
// and the open front edge stay free. From the offices' end: one big poster, Dave's
// cupboard under the stopped clock, the long window down into the mine shaft with a bench
// under it, the water cooler, and the cinema case kept for Chet's film poster.
// About five seconds end to end. The furniture is drawn in src/corridorThings.ts.

const FT = 70, U = 100;
const W = 12, H = 3, WALL_H = 200; // long, narrow and low: the rooms either end are 280 and up
/** The dado's height (the teal below, the gold stripe on top of it). */
const DADO = 86;
/** The window down into the shaft, along the back wall (tiles) and up it (px). */
const WIN = { a: 3.4, b: 8.0, lo: 92, hi: 160 };
/** The light, high and close to the wall, so on screen it clears the window. `drop`: its chains. */
const LIGHT = { gx: 5.7, gy: 0.5, z: 226, drop: 30 };
const POSTER = 1.05, DAVE = 2.55, CHET = 10;
/** Chet's film poster hangs here as soon as public/posters/ has it (docs: `poster-high-noon`). */
const FILM = 'poster-high-noon';
const BENCH = { gx: 3.65, gy: 0.05, w: 1.8, h: 0.42 };
const COOLER = { gx: 8.35, gy: 0.08 };
/** The mine lift passes the window here: where, and between which heights (px). */
const LIFT = { gx: 6.28, from: 174, stop: 127, to: 62 };

const DAVE_SAYS = ['“Good morning! Is it twelve yet?”', '“All fine in here, thank you. How are the others?”', '“I did ask for a chair. They are thinking about it.”', '“No need to open. It is mostly shelves.”'];
const COOLER_SAYS = ['Cold, clear and only slightly luminous.', 'It hums in B flat. You hum back.', 'One cup per employee. You have had yours.'];

export class Corridor implements RoomContent {
  private lamp!: Lamp;
  private tube!: Phaser.GameObjects.Image;
  private stutter = 0;
  private next = 2;
  private shaftGlow!: Phaser.GameObjects.Image;
  private twinkles: Phaser.GameObjects.Image[] = [];
  private aside!: Aside;
  private dave!: Phaser.GameObjects.Image;
  private knocked = 0;
  private bubbles: Phaser.GameObjects.Image[] = [];
  private bottle = iso(COOLER.gx + 0.3, COOLER.gy + 0.25);
  private gulp = -0.6;
  private cage!: Phaser.GameObjects.Image;
  /** The lift: how high it is, whether somebody called it, and how long until it next passes. */
  private lift = { z: LIFT.from, on: false, called: false, stay: 0, wait: 25 };
  private taps = 0;
  private wink = 0;

  *build(scene: BunkerScene): Generator<void, void> {
    const rand = rng(61);
    this.aside = new Aside(scene);
    const aside = this.aside;
    put(scene, 'westFloor', paintFloor(rng(7)));
    scene.add.image(iso(0, H).x, 0, 'westFloor').setOrigin(0, 0).setDepth(-10000).setPipeline('Light2D');
    yield;

    // What the window looks down on: the shaft, far below, dark.
    decal(scene, 'westShaft', 'ne', WIN.b - WIN.a, WIN.hi - WIN.lo, (ctx, w, h) => paintShaft(ctx, w, h, rng(19)));
    const mid = (WIN.a + WIN.b) / 2, up = (WIN.lo + WIN.hi) / 2;
    const glass = scene.onWall('westShaft', 'ne', mid, up).setDepth(-5001);
    glass.resetPipeline(); // The distant rock is lit from below, independent of the corridor tube.
    // Its slow green glow, and the lamps down there.
    const g = iso(mid, 0);
    this.shaftGlow = scene.add.image(g.x, g.y - up + 26, 'glow').setTint(0x7dff5a).setBlendMode(Phaser.BlendModes.ADD).setScale(2.4, 0.5).setAlpha(0.2).setDepth(-5000.5);
    for (let k = 0; k < 9; k++) {
      const at = WIN.a + 0.4 + rand() * (WIN.b - WIN.a - 0.8), p = iso(at, 0), z = WIN.lo + 8 + rand() * (WIN.hi - WIN.lo - 16);
      this.twinkles.push(scene.add.image(p.x, p.y - z, 'glow').setTint(0xffc070).setBlendMode(Phaser.BlendModes.ADD).setScale(0.03 + rand() * 0.03).setAlpha(0.8).setDepth(-5000.4));
    }
    // The lift, passing behind the glass now and then.
    for (const wave of [false, true]) decal(scene, wave ? 'westCageWave' : 'westCage', 'ne', 60 / FT, 50, (ctx, w, h) => paintCage(ctx, w, h, wave));
    this.cage = scene.onWall('westCage', 'ne', LIFT.gx, LIFT.from).setDepth(-5000.3).setVisible(false);
    this.cage.resetPipeline(); // (it carries its own lamp)
    yield;

    // The walls.
    const pal = { upper: '#e4dcc4', lower: '#2f5f57', trim: '#22433c' };
    decal(scene, 'westWallNE', 'ne', W, WALL_H, (ctx, w, h) => {
      paintWall(ctx, w, h, rand, pal);
      // The window: its opening, steel frame and mullions, the glass.
      const x0 = WIN.a * FT, x1 = WIN.b * FT, y0 = h - WIN.hi, y1 = h - WIN.lo;
      ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = '#000'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); ctx.restore();
      ctx.fillStyle = 'rgba(160,200,190,0.07)'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);   // the glass, faintly
      ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip();
      for (let n = 0; n < 6; n++) { const x = x0 + rand() * (x1 - x0); ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x + 30, y0); ctx.lineTo(x - 10, y1); ctx.lineTo(x - 40, y1); ctx.fill(); }
      ctx.restore();
      const steel = (x: number, y: number, ww: number, hh: number) => { ctx.fillStyle = '#1d3a34'; ctx.fillRect(x, y, ww, hh); ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fillRect(x, y, ww, 1.5); };
      steel(x0 - 8, y0 - 10, x1 - x0 + 16, 10); steel(x0 - 8, y1, x1 - x0 + 16, 12); steel(x0 - 8, y0, 8, y1 - y0); steel(x1, y0, 8, y1 - y0);
      for (let x = x0 + (x1 - x0) / 4; x < x1 - 4; x += (x1 - x0) / 4) steel(x - 3, y0, 6, y1 - y0);
      for (let i = 0; i <= 4; i++) {
        const x = x0 + i * (x1 - x0) / 4;
        for (const y of [y0 - 6, y1 + 5]) {
          ctx.fillStyle = '#112721'; ctx.fillRect(x - 2, y - 1, 4, 4);
          ctx.fillStyle = '#819589'; ctx.fillRect(x - 1.5, y - 1, 3, 2);
        }
      }
      ctx.fillStyle = '#c9bf9f'; ctx.fillRect(x0 - 12, y1 + 10, x1 - x0 + 24, 5);   // the sill
      paintClock(ctx, DAVE * FT, h - 146, 14);
      arrow(ctx, 6.65 * FT, h - 44);
      pipes(ctx, w, h, rand);
    });
    yield;
    decal(scene, 'westWallNW', 'nw', H, WALL_H, (ctx, w, h) => {
      paintWall(ctx, w, h, rand, pal);
      cutWest(ctx, scene.room, h);
      paintDoorFrame(ctx, scene.room, h, { jamb: '#244a43', lintel: '#1d3a34', ink: C.gold, trim: C.gold });
      pipes(ctx, w, h, rand);
    });
    yield;
    scene.add.image(0, -WALL_H, 'westWallNE').setOrigin(0, 0).setDepth(-5000).setPipeline('Light2D');
    scene.add.image(iso(0, H).x, -WALL_H, 'westWallNW').setOrigin(0, 0).setDepth(-5000).setPipeline('Light2D');

    // One poster, big enough to read (ours, or a code-drawn one without them).
    scene.hangPoster('ne', POSTER, 111, 1.45, { fallback: 'posterShareholder' });

    // Dave's cupboard. It stays shut.
    decal(scene, 'westDave', 'ne', 1, 118, (ctx, w, h) => paintDave(ctx, w, h, rng(23)));
    this.dave = scene.onWall('westDave', 'ne', DAVE, 59);
    let said = 0;
    scene.interact.add({
      name: 'Dave', kind: 'object', shapes: [this.dave], reach: 0.9, spot: () => ({ x: DAVE, y: 0.9 }),
      prompt: () => 'E · Knock', quiet: () => aside.speaks('dave'),
      use: () => { corridorSound()?.knock(); this.knocked = 0.45; aside.say('dave', DAVE_SAYS[said++ % DAVE_SAYS.length], DAVE, 0, 128); },
    });
    yield;

    // Chet's place, first thing on the way in from the Lobby: his film poster, or the case still waiting for it.
    const film = scene.posters().find((p) => p.id === FILM);
    decal(scene, 'westCase', 'ne', CASE.tiles, CASE.h, (ctx, w, h) => paintCase(ctx, w, h, film && scene.textures.get(posterKey(film)).getSourceImage() as CanvasImageSource));
    const chet = scene.onWall('westCase', 'ne', CHET, 103);
    scene.interact.add({
      name: 'Coming attraction', kind: 'object', shapes: [chet], reach: 1, spot: () => ({ x: CHET, y: 0.95 }),
      prompt: () => film ? 'E · Read poster' : 'E · Read the notice', verb: () => 'Read', quiet: () => aside.speaks('case'),
      use: () => film ? openNotice(film) : aside.say('case', 'Next attraction. It has been next for some time.', CHET, 0, 170),
    });
    const cl = iso(CHET, 0);
    scene.add.image(cl.x, cl.y - 156, 'glow').setTint(0xffd890).setBlendMode(Phaser.BlendModes.ADD).setScale(0.6, 0.3).setAlpha(0.3).setDepth(-4940);

    // On the glass. Tap it anyway and the lamps below wink; three times, and somebody comes to look.
    decal(scene, 'westGlass', 'ne', 0.94, 46, paintGlassSign);
    const sign = scene.onWall('westGlass', 'ne', 7.42, 126);
    scene.interact.add({
      name: 'Mine shaft No. 1', kind: 'object', shapes: [sign, glass], outline: [sign], reach: 0.8, spot: () => ({ x: 7.3, y: 1.05 }),
      prompt: () => 'E · Tap the glass', quiet: () => aside.speaks('glass'),
      use: () => {
        this.wink = 1.2;
        corridorSound()?.glass(this.taps % 3 + 1);
        if (++this.taps % 3) aside.say('glass', this.taps % 3 === 1 ? 'Tap. Far below, something taps back.' : 'Tap, tap. It taps back twice. Good manners.', 7.42, 0, 164);
        else Object.assign(this.lift, { called: true, stay: 5 }, this.lift.on ? {} : { on: true, z: LIFT.from });
      },
    });
    yield;

    // The bench under the window. (Nobody can get behind it, so it's drawn first.)
    put(scene, 'westBench', paintBench(BENCH.w, BENCH.h).c);
    const bench = scene.prop('westBench', BENCH.gx, BENCH.gy, BENCH.w, BENCH.h, { dy: 10, depth: BENCH.gx });
    scene.addSeats('Bench', [bench], { x: BENCH.gx + BENCH.w / 2, y: 1.05 }, [0.45, 1.35].map((u) => ({
      x: BENCH.gx + u, y: 0.32, z: 24, face: 'SW' as const, knees: { x: 0, y: 0.32 }, depth: BENCH.gx + u + 1.1, shins: BENCH.gx + u + 1.09 })));

    // The water cooler, only its water glowing, and only a little.
    put(scene, 'westCooler', paintCooler(rng(3)).c);
    const cooler = scene.prop('westCooler', COOLER.gx, COOLER.gy, 0.6, 0.5, { dy: 10 });
    const cp = this.bottle;
    put(scene, 'westBubble', paintBubble());
    for (let i = 0; i < 3; i++) {
      this.bubbles.push(scene.add.image(cp.x, cp.y, 'westBubble').setDepth(cooler.depth + .01).setVisible(false));
    }
    scene.addLamp({ x: cp.x, y: cp.y - 90 }, cp, 0x8dff5a, { radius: 130, intensity: 0.14, pool: 0.5, poolAlpha: 0.05, halo: false, pulse: true });
    let drinks = 0;
    scene.interact.add({
      name: 'Water cooler', kind: 'object', shapes: [cooler], reach: 0.8, spot: () => ({ x: COOLER.gx + 0.3, y: 1.05 }),
      prompt: () => 'E · Have a drink', verb: () => 'Drink', quiet: () => aside.speaks('cooler'),
      use: () => {
        corridorSound()?.drink();
        this.gulp = 0;
        aside.say('cooler', COOLER_SAYS[drinks++ % COOLER_SAYS.length], COOLER.gx + 0.3, COOLER.gy + 0.25, 134);
      },
    });

    // The one light, on short chains from a rail along the ceiling, that flickers.
    const L = iso(LIGHT.gx, LIGHT.gy), f = iso(LIGHT.gx, 1.2);
    put(scene, 'westFixture', paintFixture(LIGHT.drop, LIGHT.gy));
    scene.add.image(L.x, L.y - LIGHT.z, 'westFixture').setOrigin(FIXTURE.x / FIXTURE.w, FIXTURE.y / FIXTURE.h).setDepth(4900);
    this.tube = scene.add.image(L.x, L.y - LIGHT.z + 2, 'glow').setTint(0xf2fff6).setBlendMode(Phaser.BlendModes.ADD).setScale(0.9, 0.12).setRotation(Math.atan(HH / HW)).setAlpha(0.9).setDepth(4901);
    this.lamp = scene.addLamp({ x: L.x, y: L.y - LIGHT.z + 8 }, f, 0xeef6e8, { radius: 560, intensity: 1.3, pool: 2.4, poolAlpha: 0.14, halo: false });
    // Softer fill from each end, so he's always easy to see.
    for (const gx of [1.8, 10.2]) { const p = iso(gx, 1.5); scene.addLamp({ x: p.x, y: p.y - 170 }, p, 0xe8e0c8, { radius: 330, intensity: 0.42, pool: 1.2, poolAlpha: 0.06, halo: false, steady: true }); }
  }

  update(dt: number, time: number) {
    // Every few seconds the tube stutters: off, on, off, on.
    this.next -= dt;
    if (this.next <= 0) { corridorSound()?.flicker(); this.next = 3 + Math.random() * 5; this.stutter = 0.5 + Math.random() * 0.4; }
    if (this.stutter > 0) { this.stutter -= dt; if (Math.sin(this.stutter * 55) > 0.2) this.lamp.dip = 0.03; }
    const k = this.lamp.light.intensity / this.lamp.base;
    this.tube.setAlpha(0.25 + 0.7 * k);
    this.shaftGlow.setAlpha(0.14 + 0.08 * Math.sin(time / 1300));
    // Tapped: the lamps far below go out and on again, twice.
    this.wink = Math.max(0, this.wink - dt);
    const out = this.wink > 0 && Math.sin(this.wink * 10.5) > 0;
    this.twinkles.forEach((t, i) => t.setAlpha(out ? 0.05 : 0.55 + 0.35 * Math.sin(time / (700 + i * 90) + i)));
    // Knocked: the door gives a little on its chains.
    this.knocked = Math.max(0, this.knocked - dt);
    this.dave.x = iso(DAVE, 0).x + Math.sin(this.knocked * 70) * this.knocked * 3;
    this.bubbleUp(dt);
    this.moveLift(dt);
    this.aside.update(dt);
  }

  // A short glug, then quiet. Flatten each bubble into a ring at the water line.
  private bubbleUp(dt: number) {
    this.gulp += dt;
    if (this.gulp < 0) return;
    const { x, y } = this.bottle;
    for (let i = 0; i < this.bubbles.length; i++) {
      const bubble = this.bubbles[i];
      const t = this.gulp - i * .23;
      if (t < 0 || t >= 1.2) { bubble.setVisible(false); continue; }
      if (t >= 1 && t - dt < 1) corridorSound()?.bubble(i);
      const rise = Math.min(t, 1), ring = Math.max(0, t - 1) * 5;
      const size = (6.5 - i) * (.7 + .3 * rise);
      const drift = (i - 1) * 5 + 2 * Math.sin(7 * rise + i);
      bubble.setVisible(true).setPosition(x + drift, y - 83 - 34 * rise)
        .setDisplaySize(size + ring * 8, size * (1 - .75 * ring))
        .setAlpha(.8 * Math.min(1, t * 8) * (1 - ring));
    }
    if (this.gulp >= 1.66) this.gulp = -3.5;
  }

  /** Down past the window every minute or so; called by three taps, it stops to see who it was. */
  private moveLift(dt: number) {
    const l = this.lift;
    if (!l.on) { l.wait -= dt; if (l.wait <= 0) { l.on = true; l.z = LIFT.from; } else return; }
    // A late call brings the cage back up, even if it has already passed the sill.
    const answering = l.called && l.stay > 0;
    const here = answering && l.z === LIFT.stop;
    corridorSound()?.lift(l.z, here);
    if (here) {
      if (l.stay === 5) corridorSound()?.brake();
      if (l.stay === 5) this.aside.say('glass', 'Somebody has come to see who it was.', 7.42, 0, 164);
      l.stay -= dt;
    } else if (answering) {
      const distance = LIFT.stop - l.z;
      l.z += Math.sign(distance) * Math.min(Math.abs(distance), dt * 22);
    } else l.z -= dt * 22;
    const p = iso(LIFT.gx, 0);
    // (Out of the dark at the top; the wall hides it at the bottom.)
    this.cage.setTexture(here ? 'westCageWave' : 'westCage').setPosition(p.x, p.y - l.z).setAlpha(Math.min(1, (LIFT.from - l.z) / 16)).setVisible(true);
    if (l.z < LIFT.to) { corridorSound()?.lift(l.z, true); this.cage.setVisible(false); this.lift = { z: LIFT.from, on: false, called: false, stay: 0, wait: 50 + Math.random() * 40 }; }
  }
}

// ---------- floor ----------

function paintFloor(rand: () => number) {
  const { c, ctx } = canvas((W + H) * HW, (W + H) * HH);
  ctx.setTransform(HW / U, HH / U, -HW / U, HH / U, H * HW, 0);
  // Polished dark green lino, in big tiles, a path worn paler down the middle.
  ctx.fillStyle = '#1f3b33'; ctx.fillRect(0, 0, W * U, H * U);
  for (let x = 0; x < W * U; x += 50) for (let y = 0; y < H * U; y += 50) {
    const v = rand() * 10 - 5; ctx.fillStyle = `rgb(${31 + v},${59 + v},${51 + v})`; ctx.fillRect(x + 1, y + 1, 48, 48);
  }
  const worn = ctx.createLinearGradient(0, 0.4 * U, 0, (H - 0.4) * U);
  worn.addColorStop(0, 'rgba(120,140,120,0)'); worn.addColorStop(0.5, 'rgba(120,140,120,0.32)'); worn.addColorStop(1, 'rgba(120,140,120,0)');
  ctx.fillStyle = worn; ctx.fillRect(0, 0.4 * U, W * U, (H - 0.8) * U);
  for (let n = 0; n < 500; n++) { ctx.fillStyle = `rgba(200,210,190,${rand() * 0.06})`; ctx.fillRect(rand() * W * U, (H / 2 - 0.6 + rand() * 1.2) * U, 4 + rand() * 30, 1); } // scuffs along the path
  // The polish: long soft streaks of shine.
  for (let n = 0; n < 16; n++) { const x = rand() * W * U, g = ctx.createLinearGradient(x, 0, x + 120, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.07)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(x, 0, 120, H * U); }
  // The runner: long, teal, gold at the edges, worn thin along the middle.
  const x0 = 0.7 * U, x1 = (W - 0.7) * U, y0 = 0.98 * U, y1 = 2.02 * U;
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x0 + 2, y0 + 3, x1 - x0, y1 - y0);
  ctx.fillStyle = '#cfc19a'; for (let y = y0 + 2; y < y1; y += 5) { ctx.fillRect(x0 - 8, y, 8, 2); ctx.fillRect(x1, y, 8, 2); }
  ctx.fillStyle = '#23595a'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  ctx.fillStyle = '#b98a34'; for (const y of [y0 + 6, y1 - 11]) ctx.fillRect(x0 + 6, y, x1 - x0 - 12, 5); for (const x of [x0 + 6, x1 - 11]) ctx.fillRect(x, y0 + 6, 5, y1 - y0 - 12);
  ctx.fillStyle = 'rgba(185,138,52,0.45)'; for (const y of [y0 + 15, y1 - 17]) ctx.fillRect(x0 + 15, y, x1 - x0 - 30, 2);
  // Faded four-point atomic stars, woven into the pile.
  const cy = H * U / 2;
  for (let x = x0 + 53; x < x1; x += 106) {
    poly(ctx, [[x, cy-24], [x+5, cy-5], [x+28, cy], [x+5, cy+5],
      [x, cy+24], [x-5, cy+5], [x-28, cy], [x-5, cy-5]], 'rgba(230,193,114,.44)');
    ctx.fillStyle = '#245456'; ctx.beginPath(); ctx.arc(x, cy, 5, 0, Math.PI*2); ctx.fill();
    for (const dx of [-36,36]) { ctx.fillStyle = '#948457'; ctx.fillRect(x+dx-2, cy-2, 4, 4); }
  }
  for (const y of [y0+2, y1-4]) {
    ctx.fillStyle = 'rgba(240,212,146,.45)';
    for (let x = x0+2; x < x1-5; x += 8) ctx.fillRect(x,y,4,2);
  }
  const thin = ctx.createLinearGradient(0, y0 + 14, 0, y1 - 14); thin.addColorStop(0, 'rgba(150,170,150,0)'); thin.addColorStop(0.5, 'rgba(150,170,150,0.3)'); thin.addColorStop(1, 'rgba(150,170,150,0)');
  ctx.fillStyle = thin; ctx.fillRect(x0 + 12, y0 + 14, x1 - x0 - 24, y1 - y0 - 28);
  for (let n = 0; n < 900; n++) { ctx.fillStyle = rand() < 0.5 ? 'rgba(10,30,30,0.16)' : 'rgba(210,220,190,0.09)'; ctx.fillRect(x0 + rand() * (x1 - x0 - 12), y0 + rand() * (y1 - y0 - 2), 2 + rand() * 10, 1.4); }
  // Skirting shadows and a cream border strip along the walls.
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(0, 0, W * U, 14); ctx.fillRect(0, 0, 14, H * U);
  ctx.fillStyle = '#b9ae8c'; ctx.fillRect(0, 14, W * U, 6); ctx.fillRect(14, 0, 6, H * U);
  // Thresholds at both ends.
  ctx.fillStyle = '#8a8670'; ctx.fillRect(0, (H / 2 - 0.8) * U, 0.3 * U, 1.6 * U); ctx.fillRect((W - 0.3) * U, (H / 2 - 0.8) * U, 0.3 * U, 1.6 * U);
  return c;
}

// ---------- walls ----------

function paintWall(ctx: CanvasRenderingContext2D, w: number, h: number, rand: () => number, pal: { upper: string; lower: string; trim: string }) {
  ctx.fillStyle = pal.upper; ctx.fillRect(0, 0, w, h);
  for (let n = 0; n < w / 4; n++) { ctx.fillStyle = `rgba(120,100,70,${rand() * 0.06})`; ctx.fillRect(rand() * w, rand() * (h - DADO), 2 + rand() * 20, 2 + rand() * 30); }
  // Teal dado below, the gold stripe on top of it, a dark skirting.
  ctx.fillStyle = pal.lower; ctx.fillRect(0, h - DADO, w, DADO);
  for (let x = 0; x < w; x += 70) { ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(x, h - DADO, 1.5, DADO); }
  ctx.fillStyle = C.gold; ctx.fillRect(0, h - DADO - 12, w, 12); ctx.fillStyle = 'rgba(255,240,200,0.4)'; ctx.fillRect(0, h - DADO - 12, w, 2);
  ctx.fillStyle = pal.trim; ctx.fillRect(0, h - 12, w, 12);
  // A cornice.
  ctx.fillStyle = '#c9bf9f'; ctx.fillRect(0, 0, w, 8); ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fillRect(0, 8, w, 3);
  for (let n = 0; n < w / 60; n++) { ctx.fillStyle = 'rgba(130,62,22,0.25)'; ctx.fillRect(rand() * w, h - 14 - rand() * 18, 2, 4 + rand() * 10); }
}

function pipes(ctx: CanvasRenderingContext2D, w: number, h: number, rand: () => number) {
  for (const [y, d, a, b] of [[12, 11, '#5a6460', '#8a948e'], [27, 7, '#7a5a34', '#b0884a']] as const) {
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(0, y + 3, w, d);
    ctx.fillStyle = a; ctx.fillRect(0, y, w, d); ctx.fillStyle = b; ctx.fillRect(0, y + 2, w, 2);
    for (let x = 40; x < w; x += 140) { ctx.fillStyle = '#2a2c2a'; ctx.fillRect(x, y - 3, 6, d + 6); }
  }
  void h; void rand;
}

/** PATIENCE THIS WAY, stencilled on the dado, pointing down the corridor to the offices. */
function arrow(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = '#c3b796'; ctx.beginPath(); ctx.moveTo(x - 80, y); ctx.lineTo(x - 52, y - 22); ctx.lineTo(x + 80, y - 22); ctx.lineTo(x + 80, y + 22); ctx.lineTo(x - 52, y + 22); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = C.teal; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 74, y); ctx.lineTo(x - 50, y - 18); ctx.lineTo(x + 76, y - 18); ctx.lineTo(x + 76, y + 18); ctx.lineTo(x - 50, y + 18); ctx.closePath(); ctx.stroke();
  text(ctx, 'PATIENCE THIS WAY', x + 10, y + 1, 12, C.teal);
  ctx.fillStyle = 'rgba(47,95,87,0.5)'; ctx.fillRect(x + 40, y + 22, 2, 9); // where the paint ran
}

/** Down the shaft: dark rock going down, cables, and work lamps far below. */
function paintShaft(ctx: CanvasRenderingContext2D, w: number, h: number, rand: () => number) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#0e100f'); g.addColorStop(0.6, '#0a0c0b'); g.addColorStop(1, '#141a12');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  // Broken rock ledges recede behind the far gantries.
  for (let row = 0; row < 3; row++) {
    for (let x = -18; x < w; x += 31) {
      const y = row * 24 + rand() * 11;
      poly(ctx, [[x,y], [x+27,y-8], [x+42,y+4], [x+25,y+19], [x+7,y+23]], '#1a2523');
      poly(ctx, [[x,y], [x+27,y-8], [x+7,y+23]], '#23332e');
    }
  }
  for (const [x,y,len] of [[-4,38,67],[56,56,99],[99,22,54],[235,44,92]]) {
    ctx.fillStyle = '#101916'; ctx.fillRect(x,y,len,4); ctx.fillRect(x,y-8,len,1);
    for (let i = 4; i < len; i += 16) {
      ctx.fillRect(x+i,y-8,1,9);
      poly(ctx, [[x+i,y+3],[x+i+12,y+3],[x+i,y+15]], '#101916');
    }
    ctx.fillStyle = '#80633d'; ctx.fillRect(x,y,len,1);
    ctx.fillStyle = '#ffc374'; ctx.fillRect(x+12,y-10,3,2);
  }
  const centre = (LIFT.gx - WIN.a) * FT;
  for (const x of [24, 90, 95, centre-31, centre, centre+31, w-36]) {
    ctx.fillStyle = '#0c1412'; ctx.fillRect(x-1,0,3,h);
    ctx.fillStyle = '#48554a'; ctx.fillRect(x,0,.8,h);
  }
  const deep = ctx.createRadialGradient(w * 0.55, h * 1.1, 4, w * 0.55, h * 1.1, h * 0.9);
  deep.addColorStop(0, 'rgba(110,230,80,0.48)'); deep.addColorStop(1, 'rgba(110,230,80,0)');
  ctx.fillStyle = deep; ctx.fillRect(0, 0, w, h);
}
