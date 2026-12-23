import { vaultSound } from './sound';
import Phaser from 'phaser';
import { C, decal, text } from './decor';
import { HH, HW, iso } from './iso';
import { type Pt, box, canvas, poly, put, rng, standing } from './draw';
import type { BunkerScene } from './BunkerScene';
import { type RoomContent, doorOn } from './rooms';
import { TreasuryDesk } from './treasury';
import { Aside } from './aside';
import { openSheet } from './posters';
import { companyFeed } from './company';
import { sheen, SCREEN, leanRight, paintBenchHalf, paintCase, paintLodger, paintTerminal } from './vaultThings';
import { openTerminal, picture, play, version } from './vaultTerminal';

// The Vault: the company's treasure room. Grand, silent and proud. Dark polished steel
// underfoot, softly reflecting, the company seal inlaid in brass at the centre; dark teal
// steel walls lined with safe-deposit boxes under a thick gold stripe, rivets and welded
// patches. No warm lamps: a dark room, gold spotlights from above.
//
// The landmark: five tall glass display columns in a half circle round the seal, each on
// a steel base with a brass plate and something glowing inside: POWER, PROTECTION, PEACE
// OF MIND, PORTABLE POWER, THINKING MACHINES. Each opens the card of its holding
// (public/cards/, fetched only then). A line of brass in the floor joins the five, and two
// more lead in from the door to the seal.
//
// Few other things, on purpose, drawn in src/vaultThings.ts: against the back wall the treasury
// desk (src/treasury.ts), facing the way in; along the left wall the case of retired caps and the
// old terminal (src/vaultTerminal.ts); a bench on the open side, to sit and look. And a box that
// isn't quite shut. The way in is the open square bank door from the Pension Office: gy 6, and
// the staff's stop at (10, 6.3), stay clear.

const FT = 70, U = 100;
const W = 16, H = 12, WALL_H = 390; // tall: he should feel small in here
const SEAL = { gx: 8.0, gy: 6.3, r: 1.45 };
const RING = 3.5;
type Exhibit = { name: string; no: number; ticker: string; company: string; color: number; paint: (ctx: CanvasRenderingContext2D, rand: () => number) => void };
const EXHIBITS: Exhibit[] = [
  { name: 'POWER', no: 1, ticker: 'OKLO', company: 'Oklo Inc.', color: 0x9dff6a, paint: reactorCore },
  { name: 'PROTECTION', no: 2, ticker: 'LMT', company: 'Lockheed Martin', color: 0xb8dcff, paint: shield },
  { name: 'PEACE OF MIND', no: 3, ticker: 'PLTR', company: 'Palantir', color: 0xffb070, paint: lens },
  { name: 'PORTABLE POWER', no: 4, ticker: 'NNE', company: 'Nano Nuclear Energy', color: 0xc8ff7a, paint: suitcase },
  { name: 'THINKING MACHINES', no: 5, ticker: 'ANT', company: 'Anthropic', color: 0xffa040, paint: tubes },
];
const COL = { fw: 0.9, base: 46, glass: 196, cap: 214, r: 0.36, obj: 120 };
const OBJ = 76; // an exhibit's canvas, px square
/** The case of retired caps and the terminal, along the left wall; the bench, looking across the seal. */
const CASE = { gx: 0.45, gy: 8.2, w: 0.9, h: 2.2 }, TERMINAL = { gx: 0.4, gy: 4.6, w: 0.8, h: 0.9 };
const BENCH = { gx: 7.0, gy: 10.3, w: 2.0, h: 0.44 };
/** The box that isn't quite shut: along the back wall, px up it, its size (flat px). */
const LODGER = { gx: 3.8, up: 84, w: 50, h: 46 };
const CASE_SAYS = ['They have earned the quiet.', 'All facing the same way. It took a weekend.', 'One place is kept free. He is still thinking about it.'];
const LODGER_SAYS = ['He has a 99-year lease.', 'Chapter 12. He would like the door shut.', 'He asked for a quiet box. This is the quiet box.'];

export class Vault implements RoomContent {
  private items: { img: Phaser.GameObjects.Image; y: number; k: number }[] = [];
  private lens?: Phaser.GameObjects.Image;
  private lensIris?: Phaser.GameObjects.Image;
  private lensAt = { x: 0, y: 0 };
  private desk?: TreasuryDesk;
  private aside!: Aside;
  private screen!: Phaser.GameObjects.Image;
  private drawn = -1;
  private lodger!: Phaser.GameObjects.Image;
  private lodgerGlow!: Phaser.GameObjects.Image;
  private lodgerOpen = 0;

  *build(scene: BunkerScene): Generator<void, void> {
    const rand = rng(97);
    this.aside = new Aside(scene);
    put(scene, 'vaultFloor', paintFloor(rng(13)));
    scene.add.image(iso(0, H).x, 0, 'vaultFloor').setOrigin(0, 0).setDepth(-10000).setPipeline('Light2D');

    yield;
    decal(scene, 'vaultWallNE', 'ne', W, WALL_H, (ctx, w, h) => paintWall(ctx, w, h, rand, 1));
    yield;
    decal(scene, 'vaultWallNW', 'nw', H, WALL_H, (ctx, w, h) => paintWall(ctx, w, h, rand, 5001));
    scene.add.image(0, -WALL_H, 'vaultWallNE').setOrigin(0, 0).setDepth(-5000).setPipeline('Light2D');
    scene.add.image(iso(0, H).x, -WALL_H, 'vaultWallNW').setOrigin(0, 0).setDepth(-5000).setPipeline('Light2D');
    yield;

    // The five columns, in a half circle behind the seal.
    if (!scene.textures.exists('vaultCone')) put(scene, 'vaultCone', paintCone());
    put(scene, 'vaultColShape', paintColumnShape());
    for (const [i, ex] of EXHIBITS.entries()) {
      const a = Math.PI * (0.75 + i * 0.25), gx = SEAL.gx + Math.cos(a) * RING, gy = SEAL.gy + Math.sin(a) * RING;
      const key = `vaultCol${i}`, front = `vaultColFront${i}`, obj = `vaultObj${i}`;
      const col = paintColumn(ex.name, ex.color, rng(20 + i));
      put(scene, key, col.back.c); put(scene, front, col.front.c);
      const base = scene.prop(key, gx - COL.fw / 2, gy - COL.fw / 2, COL.fw, COL.fw, { dy: 14 });
      const d = base.depth;
      const c = iso(gx, gy);
      // What's inside, floating a little; the glass in front of it.
      const o = canvas(OBJ, OBJ); ex.paint(o.ctx, rng(60 + i)); put(scene, obj, o.c);
      const img = scene.add.image(c.x, c.y - COL.obj, obj).setDepth(d + 0.01);
      this.items.push({ img, y: c.y - COL.obj, k: i });
      scene.add.image(base.x, base.y, front).setOrigin(0.5, 1).setDepth(d + 0.02);
      // The whole of it, glass and all, is what's clicked and what lights up (never seen itself).
      const shape = scene.add.image(base.x, base.y, 'vaultColShape').setOrigin(0.5, 1).setDepth(d + 0.03).setAlpha(0.001);
      const spot = { x: gx - Math.cos(a) * 1.2, y: gy - Math.sin(a) * 1.2 }; // on the seal's side
      scene.interact.add({
        name: ex.name, kind: 'object', shapes: [shape], outline: [shape], reach: 0.9, spot: () => spot,
        prompt: () => 'E · Read the card', verb: () => 'Read',
        use: () => { vaultSound()?.exhibit(ex.no, gx, gy); openSheet({ cat: `Holding No. ${ex.no}`, title: `${ex.name} · ${ex.ticker}`, src: `cards/${ex.ticker.toLowerCase()}.webp`, alt: `The company's card for ${ex.company} (${ex.ticker})`, foot: 'ON PERMANENT DISPLAY · PLEASE DO NOT TAP THE GLASS' }); },
      });
      // Backlight the exhibit between the rear glass and the object (d + 0.01).
      // Additive light in front bleaches the metal and glass highlights.
      scene.add.image(c.x, c.y - COL.obj, 'glow').setTint(ex.color).setBlendMode(Phaser.BlendModes.ADD).setScale(0.5, 0.7).setAlpha(0.24).setDepth(d + 0.005);
      scene.add.image(c.x, c.y + 70, 'glow').setTint(ex.color).setBlendMode(Phaser.BlendModes.ADD).setScale(0.22, 0.75).setAlpha(0.12).setDepth(-8500);
      scene.lights.addLight(c.x, c.y - COL.obj, 190, ex.color, 0.44);
      if (i === 2) { this.lens = img; this.lensAt = { x: c.x, y: c.y - COL.obj }; this.lensIris = scene.add.image(c.x, c.y - COL.obj, 'glow').setTint(0xff6a3a).setBlendMode(Phaser.BlendModes.ADD).setScale(0.065).setAlpha(0.55).setDepth(d + 0.016); }
      yield;
    }

    // The way in: the bank door's frame, as thick as a wall, at the front right.
    const dd = doorOn(scene.room.id, 'east')!;
    // (The near side is cut away low, like the room's front, so he's never hidden behind it.)
    put(scene, 'vaultJamb', paintJamb(222, true).c);
    put(scene, 'vaultJambCut', paintJamb(34, false).c);
    scene.prop('vaultJamb', W - 0.6, dd.at - dd.half - 0.55, 0.6, 0.55, { dy: 10 });
    scene.prop('vaultJambCut', W - 0.6, dd.at + dd.half, 0.6, 0.55, { dy: 10 });

    // The gold spotlights from above: on the seal, the desk and the case.
    const spot = (gx: number, gy: number, intensity: number, radius: number, sx = 1) => {
      const p = iso(gx, gy);
      // Project the beam over the walls and floor, behind the lens and the brass plates.
      scene.add.image(p.x, p.y - WALL_H, 'vaultCone').setOrigin(0.5, 0).setTint(0xffc860).setBlendMode(Phaser.BlendModes.ADD).setScale(sx, WALL_H / 330).setAlpha(0.36).setDepth(-4900);
      scene.addLamp({ x: p.x, y: p.y - WALL_H + 10 }, p, 0xffc860, { radius, intensity, pool: 1.6 * sx, poolAlpha: 0.13, halo: false, steady: true });
    };
    spot(SEAL.gx, SEAL.gy, 1.15, 380, 1.3);
    spot(11.4, 1.5, 0.5, 320);
    spot(1.4, 9.3, 0.72, 320);
    yield;
    this.desk = new TreasuryDesk(scene);
    yield;
    this.furnish(scene);
  }

  private furnish(scene: BunkerScene) {
    // The retired caps. (Nobody gets behind it, so it's drawn before anyone in front.)
    put(scene, 'vaultCase', paintCase(CASE.w, CASE.h).c);
    const box = scene.prop('vaultCase', CASE.gx, CASE.gy, CASE.w, CASE.h, { dy: 10, depth: 9.5 });
    // It says how many there really are, to the cap: the figure on the Lobby's board (src/company.ts).
    let retired = 0, n = 0;
    scene.life.addEventListener('abort', companyFeed((c) => { retired = c.retired; }));
    scene.interact.add({
      name: 'Retired caps', kind: 'object', shapes: [box], reach: 0.9, spot: () => ({ x: 2.2, y: 9.3 }),
      prompt: () => 'E · Pay your respects', verb: () => 'Look', quiet: () => this.aside.speaks('caps'),
      use: () => { vaultSound()?.caps(); this.aside.say('caps', retired > 0 ? `${Math.floor(retired).toLocaleString('en-US')} CAPS retired so far. ${CASE_SAYS[n++ % CASE_SAYS.length]}` : 'Still being counted. Ask again in a moment.', 0.9, 9.3, 118); },
    });

    // The terminal, and its screen, which lights itself.
    put(scene, 'vaultTerminal', paintTerminal(TERMINAL.w, TERMINAL.h).c);
    const set = scene.prop('vaultTerminal', TERMINAL.gx, TERMINAL.gy, TERMINAL.w, TERMINAL.h, { dy: 10 });
    const at = iso(TERMINAL.gx + SCREEN.u, TERMINAL.gy + SCREEN.v), lean = this.lean(scene);
    this.screen = scene.add.image(at.x, at.y - SCREEN.z, 'vaultScreen').setOrigin(0, lean.down / lean.c.height).setDepth(set.depth + 0.01);
    scene.add.image(at.x + 20, at.y - SCREEN.z + 4, 'glow').setTint(0xa8ff7a).setBlendMode(Phaser.BlendModes.ADD).setScale(0.4, 0.4).setAlpha(0.22).setDepth(set.depth + 0.02);
    const tl = iso(1.6, 5.05); scene.lights.addLight(tl.x, tl.y - 60, 170, 0xb8ff8a, 0.55);
    scene.interact.add({ name: 'Old terminal', kind: 'object', shapes: [set], reach: 0.9, spot: () => ({ x: 1.9, y: 5.05 }), prompt: () => 'E · Use the terminal', verb: () => 'Use', use: openTerminal });

    // The bench, in two halves.
    const half = BENCH.w / 2; put(scene, 'vaultBench', paintBenchHalf(half, BENCH.h).c);
    const bench = [0, 1].map((k) => scene.prop('vaultBench', BENCH.gx + k * half, BENCH.gy, half, BENCH.h, { dy: 10 }));
    scene.addSeats('Bench', bench, { x: 8, y: 9.6 }, bench.map((b, k) => ({
      x: BENCH.gx + (k + 0.5) * half, y: BENCH.gy + 0.2, z: 24, face: 'NE' as const, knees: { x: 0, y: -0.3 }, depth: b.depth + 0.02, shins: b.depth - 0.4 })));

    // The box somebody lives in.
    for (const open of [false, true]) decal(scene, open ? 'vaultLodgerOpen' : 'vaultLodger', 'ne', LODGER.w / FT, LODGER.h, (ctx, w, h) => paintLodger(ctx, w, h, open));
    this.lodger = scene.onWall('vaultLodger', 'ne', LODGER.gx, LODGER.up);
    this.lodgerGlow = scene.add.image(this.lodger.x, this.lodger.y, 'glow').setTint(0xffc860).setBlendMode(Phaser.BlendModes.ADD).setScale(0.3).setAlpha(0.1).setDepth(-4949);
    let look = 0;
    scene.interact.add({
      name: 'Box 1957', kind: 'object', shapes: [this.lodger], reach: 0.8, spot: () => ({ x: LODGER.gx, y: 1.0 }), available: () => this.lodgerOpen <= 0,
      prompt: () => 'E · Look inside', verb: () => 'Look', quiet: () => this.aside.speaks('lodger'),
      use: () => { vaultSound()?.box(LODGER.gx, true); this.lodgerOpen = 6; this.lodger.setTexture('vaultLodgerOpen'); this.lodgerGlow.setAlpha(0.32); this.aside.say('lodger', LODGER_SAYS[look++ % LODGER_SAYS.length], LODGER.gx, 0, LODGER.up + 34); },
    });
  }

  /** The terminal's small screen, as it is now. */
  private lean(scene: BunkerScene) {
    const l = leanRight(picture(SCREEN.w, SCREEN.h)); this.drawn = version;
    if (scene.textures.exists('vaultScreen')) { const t = scene.textures.get('vaultScreen') as Phaser.Textures.CanvasTexture; t.context.clearRect(0, 0, l.c.width, l.c.height); t.context.drawImage(l.c, 0, 0); t.refresh(); }
    else scene.textures.addCanvas('vaultScreen', l.c);
    return l;
  }

  update(dt: number, time: number) {
    this.desk?.update(dt, time);
    this.aside.update(dt);
    play(dt); if (this.screen && this.drawn !== version) this.lean(this.screen.scene as BunkerScene);
    if (this.lodgerOpen > 0 && (this.lodgerOpen -= dt) <= 0) { vaultSound()?.box(LODGER.gx, false); this.lodger.setTexture('vaultLodger'); this.lodgerGlow.setAlpha(0.1); }
    for (const it of this.items) it.img.y = it.y + Math.sin(time / 900 + it.k * 1.3) * 2.2;
    // The lens turns, slowly, to look round the room.
    if (this.lens && this.lensIris) {
      const t = Math.sin(time / 2600);
      this.lens.setScale(0.82 + 0.18 * Math.cos(time / 2600 * 0.5), 1);
      this.lensIris.x = this.lensAt.x + t * 9;
      this.lensIris.y = this.lens.y + Math.sin(time / 3700) * 3;
      this.lensIris.setAlpha(0.48 + 0.14 * Math.sin(time / 500));
    }
  }
}

// ---------- floor ----------

function paintFloor(rand: () => number) {
  const { c, ctx } = canvas((W + H) * HW, (W + H) * HH);
  ctx.setTransform(HW / U, HH / U, -HW / U, HH / U, H * HW, 0);
  ctx.fillStyle = '#26312f'; ctx.fillRect(0, 0, W * U, H * U);
  // Big steel plates, each a slightly different polish, seams and rivets.
  for (let x = 0; x < W * U; x += 200) for (let y = 0; y < H * U; y += 200) {
    const v = rand() * 8 - 4, g = ctx.createLinearGradient(x, y, x + 200, y + 200);
    g.addColorStop(0, `rgb(${86 + v * 2},${102 + v * 2},${102 + v * 2})`); g.addColorStop(0.5, `rgb(${66 + v * 2},${80 + v * 2},${82 + v * 2})`); g.addColorStop(1, `rgb(${80 + v * 2},${95 + v * 2},${96 + v * 2})`);
    ctx.fillStyle = g; ctx.fillRect(x + 2, y + 2, 196, 196);
    ctx.fillStyle = '#d9f4e933'; ctx.fillRect(x + 2, y + 2, 196, 2); ctx.fillRect(x + 2, y + 4, 2, 194);
    ctx.fillStyle = '#0b171937'; ctx.fillRect(x + 4, y + 196, 194, 2); ctx.fillRect(x + 196, y + 3, 2, 193);
    for (const [rx, ry] of [[10, 10], [190, 10], [10, 190], [190, 190], [100, 10], [10, 100], [190, 100], [100, 190]]) { ctx.fillStyle = '#26302f'; ctx.beginPath(); ctx.arc(x + rx, y + ry, 3, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(200,220,215,0.25)'; ctx.fillRect(x + rx - 1.5, y + ry - 1.5, 1.5, 1.5); }
  }
  // The polish: long soft sheens.
  for (let n = 0; n < 14; n++) { const x = rand() * W * U, g = ctx.createLinearGradient(x, 0, x + 160, 0); g.addColorStop(0, 'rgba(200,230,225,0)'); g.addColorStop(0.5, 'rgba(200,230,225,0.06)'); g.addColorStop(1, 'rgba(200,230,225,0)'); ctx.fillStyle = g; ctx.fillRect(x, 0, 160, H * U); }
  // Soft contact shade under the deposit banks.
  for (const [dx, dy] of [[105, 0], [0, 105]]) {
    ctx.fillStyle = sheen(ctx, 0, 0, dx, dy, '#07171698', '#07171628', '#07171600');
    ctx.fillRect(0, 0, W * U, H * U);
  }
  // Brass let into the steel: an arc through the five columns, and the way from the door to the seal.
  for (const [col, wide] of [['rgba(0,0,0,0.45)', 11], ['#a87c30', 7], ['#d8ac54', 2]] as const) {
    ctx.strokeStyle = col; ctx.lineWidth = wide; ctx.beginPath(); ctx.arc(SEAL.gx * U, SEAL.gy * U, RING * U, Math.PI * 0.75, Math.PI * 1.75); ctx.stroke();
    for (const y of [5.2, 6.8]) { const dy = y - SEAL.gy, x = SEAL.gx + Math.sqrt((SEAL.r + 0.05) ** 2 - dy * dy); ctx.beginPath(); ctx.moveTo(x * U, y * U); ctx.lineTo((W - 0.35) * U, y * U); ctx.stroke(); }
  }
  // The seal, inlaid in brass.
  seal(ctx, SEAL.gx * U, SEAL.gy * U, SEAL.r * U);
  // A brass threshold at the way in.
  ctx.fillStyle = '#8a6a2a'; ctx.fillRect((W - 0.35) * U, 4.75 * U, 0.35 * U, 2.5 * U); ctx.fillStyle = 'rgba(255,220,140,0.3)'; for (let y = 4.8 * U; y < 7.2 * U; y += 12) ctx.fillRect((W - 0.3) * U, y, 0.25 * U, 2);
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, 0, W * U, 14); ctx.fillRect(0, 0, 14, H * U);
  return c;
}

/** The company seal: brass rings, the lettering round them, a rising sun with an orbit across it. */
function seal(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  const brass = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 4, x, y, r);
  brass.addColorStop(0, '#f0c870'); brass.addColorStop(0.6, '#b8892e'); brass.addColorStop(1, '#7a5418');
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.arc(x + 4, y + 4, r + 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = brass; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1c2626'; ctx.beginPath(); ctx.arc(x, y, r - 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = brass; ctx.beginPath(); ctx.arc(x, y, r - 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1c2626'; ctx.beginPath(); ctx.arc(x, y, r - 40, 0, Math.PI * 2); ctx.fill();
  // The lettering, in brass, round the band.
  const words = 'GLOWING FUTURES INC. · PATIENCE IS PAID · ', n = words.length;
  ctx.fillStyle = '#d8a848'; ctx.font = '400 19px "Bebas Neue", Impact, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 - Math.PI / 2; ctx.save(); ctx.translate(x + Math.cos(a) * (r - 22), y + Math.sin(a) * (r - 22)); ctx.rotate(a + Math.PI / 2); ctx.fillText(words[i], 0, 0); ctx.restore(); }
  // The sun rising over a horizon, its rays, an orbit round it.
  const ri = r - 40;
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, ri, 0, Math.PI * 2); ctx.clip();
  for (let i = 0; i < 13; i++) { const a = Math.PI + (i / 12) * Math.PI; ctx.strokeStyle = '#b8892e'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * 26, y + 8 + Math.sin(a) * 26); ctx.lineTo(x + Math.cos(a) * ri, y + 8 + Math.sin(a) * ri); ctx.stroke(); }
  ctx.fillStyle = brass; ctx.beginPath(); ctx.arc(x, y + 8, 22, Math.PI, 0); ctx.fill();
  ctx.fillRect(x - ri, y + 8, ri * 2, 5);
  for (let k = 1; k < 4; k++) { ctx.fillStyle = '#b8892e'; ctx.fillRect(x - ri * (1 - k * 0.18), y + 8 + k * 11, ri * 2 * (1 - k * 0.18), 3); }
  ctx.restore();
  ctx.strokeStyle = '#e0b860'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(x, y + 2, ri * 0.82, ri * 0.3, -0.35, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#f0d080'; ctx.beginPath(); ctx.arc(x + ri * 0.62, y - 10, 4, 0, Math.PI * 2); ctx.fill();
}

// ---------- walls ----------

function paintWall(ctx: CanvasRenderingContext2D, w: number, h: number, rand: () => number, first: number) {
  ctx.fillStyle = '#2c5852'; ctx.fillRect(0, 0, w, h);
  // Steel plates, riveted.
  for (let x = 0; x < w; x += 140) {
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x, 0, 2, h);
    for (let y = 8; y < h - 60; y += 18) { ctx.fillStyle = '#173430'; ctx.beginPath(); ctx.arc(x + 7, y, 2, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(150,200,190,0.25)'; ctx.fillRect(x + 6, y - 1.4, 1.2, 1); }
  }
  for (let n = 0; n < w / 4; n++) { ctx.fillStyle = `rgba(0,0,0,${rand() * 0.12})`; ctx.fillRect(rand() * w, rand() * h, 3 + rand() * 30, 1 + rand() * 6); }
  // The thick gold stripe.
  const sy = h - 262;
  ctx.fillStyle = '#7a5418'; ctx.fillRect(0, sy - 2, w, 26);
  const g = ctx.createLinearGradient(0, sy, 0, sy + 22); g.addColorStop(0, '#ffd880'); g.addColorStop(0.5, C.gold); g.addColorStop(1, '#a8701e');
  ctx.fillStyle = g; ctx.fillRect(0, sy, w, 22);
  for (let x = 12; x < w; x += 36) { ctx.fillStyle = '#6a4410'; ctx.beginPath(); ctx.arc(x, sy + 11, 2.2, 0, Math.PI * 2); ctx.fill(); }
  // Rows of safe-deposit boxes, in banks: big ones below the stripe, then small ones rising
  // above it into the dark.
  const banks = Math.round((w - 24) / 226), bank = (w - 24) / banks - 16; // (they fill the wall)
  let n = first;
  const boxes = (top: number, bot: number, sizes: number[][]) => {
    for (let bx = 14; bx + bank <= w - 10; bx += bank + 16) {
      ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(bx + 4, top + 4, bank, bot - top);
      ctx.fillStyle = '#1c3531'; ctx.fillRect(bx, top, bank, bot - top);
      ctx.strokeStyle = '#86aea273'; ctx.lineWidth = 1.5; ctx.strokeRect(bx, top, bank, bot - top);
      const steel = sheen(ctx, bx, top, bank, 36, '#102a2e60', '#d0fff51f', '#102a2e36', '#ffe4aa12', '#14262752');
      let y = top + 4, k = 0;
      for (;;) {
        const [least, bh] = sizes[Math.min(k++, sizes.length - 1)], many = Math.floor((bank - 5) / (least + 2)), bw = (bank - 8 - (many - 1) * 2) / many;
        if (y + bh > bot - 4) break;
        for (let q = 0, x = bx + 4; q < many; q++, x += bw + 2, n++) {
          const v = rand() * 10 - 5;
          ctx.fillStyle = `rgb(${104 + v * 1.6},${136 + v * 1.6},${129 + v * 1.6})`; ctx.fillRect(x, y, bw, bh);
          ctx.fillStyle = steel; ctx.fillRect(x, y, bw, bh);
          ctx.fillStyle = '#14262259'; ctx.fillRect(x + bw - 2, y, 2, bh);
          ctx.fillStyle = 'rgba(200,230,225,0.36)'; ctx.fillRect(x, y, bw, 1); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x, y + bh - 1, bw, 1);
          ctx.fillStyle = '#c8a050'; ctx.fillRect(x + 3, y + 3, 11, 5);
          text(ctx, String(n), x + 8.5, y + 5.6, 2.4, '#2a1a08');
          ctx.fillStyle = '#233932'; ctx.beginPath(); ctx.arc(x + bw - 7, y + bh / 2 + 0.6, 3.6, 0, 7); ctx.fill();
          ctx.fillStyle = '#d8b060'; ctx.beginPath(); ctx.arc(x + bw - 7, y + bh / 2, 2.6, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#1a1208'; ctx.fillRect(x + bw - 7.5, y + bh / 2 - 0.5, 1, 2.5);
        }
        y += bh + 2;
      }
    }
  };
  boxes(sy + 34, h - 18, [[34, 22], [34, 22], [34, 22], [52, 30], [52, 30], [70, 44]]);
  boxes(18, sy - 10, [[34, 22]]);
  // Welded patches: a plate let in, its seam burnt blue and straw.
  // Each repair spans a pair of small doors within a separate bank.
  const count = Math.min(banks, Math.ceil(w / 360));
  const many = Math.floor((bank - 5) / 36), pitch = (bank - 6) / many;
  for (let k = 0; k < count; k++) {
    const bx = 14 + Math.floor(k * banks / count) * (bank + 16);
    const x = bx + 4 + Math.floor(rand() * (many - 1)) * pitch;
    const y = 22 + ((k + first) % 3) * 24, pw = pitch * 2 - 2, ph = 46;
    ctx.fillStyle = sheen(ctx, x, y, pw, ph, '#244e48', '#528078', '#254744'); ctx.fillRect(x, y, pw, ph);
    ctx.strokeStyle = 'rgba(200,160,90,0.55)'; ctx.lineWidth = 3; ctx.strokeRect(x, y, pw, ph);
    ctx.strokeStyle = 'rgba(90,110,180,0.35)'; ctx.lineWidth = 6; ctx.strokeRect(x - 3, y - 3, pw + 6, ph + 6);
    for (let t = 0; t < pw; t += 5) { ctx.fillStyle = 'rgba(240,220,170,0.4)'; ctx.fillRect(x + t, y - 1, 3, 2); }
  }
  // The top goes up into the dark.
  const dark = ctx.createLinearGradient(0, 0, 0, sy);
  dark.addColorStop(0, 'rgba(4,8,8,0.72)'); dark.addColorStop(0.55, 'rgba(4,8,8,0.3)'); dark.addColorStop(1, 'rgba(4,8,8,0)');
  ctx.fillStyle = dark; ctx.fillRect(0, 0, w, sy);
  // Skirting, and the spotlights' fixtures along the top.
  ctx.fillStyle = '#0a1414'; ctx.fillRect(0, h - 14, w, 14);
  ctx.fillStyle = '#0a1414'; ctx.fillRect(0, 0, w, 10);
}

// ---------- the columns ----------

function paintColumn(name: string, color: number, rand: () => number) {
  const fw = COL.fw, tall = COL.cap + 10;
  const back = standing(fw, fw, tall, 14), front = standing(fw, fw, tall, 14);
  const { ctx, P } = back;
  const [cx, cy] = P(fw / 2, fw / 2), rx = COL.r * HW * Math.SQRT2, ry = COL.r * HH * Math.SQRT2;
  const hex = '#' + color.toString(16).padStart(6, '0');
  // Shadow, the steel base, its brass trims and plate.
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.ellipse(cx + 6, cy + 4, rx * 1.9, ry * 1.6, 0, 0, Math.PI * 2); ctx.fill();
  box(ctx, P, 0, 0, fw, fw, 0, 4, ['#b8892e', '#8a6420', '#6a4a18']);
  box(ctx, P, 0, 0, fw, fw, 4, COL.base, ['#2a3434', '#1e2828', '#141c1c']);
  box(ctx, P, 0, 0, fw, fw, COL.base - 5, COL.base, ['#323e3c', '#b8892e', '#8a6420']);
  const edge = P(fw, fw, 0)[0];
  poly(ctx, [P(fw, 0, 6), P(fw, fw, 6), P(fw, fw, 40), P(fw, 0, 40)], '#32423f');
  ctx.save(); ctx.translate(edge, P(fw, fw, 0)[1]); ctx.transform(1, -HH / HW, 0, 1, 0, 0);
  ctx.fillStyle = sheen(ctx, 0, -36, fw * HW, 15, '#101b1c', '#283635', '#152120');
  ctx.fillRect(3, -37, fw * HW - 6, 28);
  ctx.strokeStyle = '#070f10'; ctx.strokeRect(3, -37, fw * HW - 6, 28); ctx.restore();
  const F = (u: number, z: number): Pt => P(u, fw, z);
  poly(ctx, [F(0.08, 12), F(fw - 0.08, 12), F(fw - 0.08, 34), F(0.08, 34)], '#c8983a');
  const [px, py] = F(fw / 2, 23);
  const lines = name.includes(' ') && name.length > 10 ? [name.slice(0, name.lastIndexOf(' ')), name.slice(name.lastIndexOf(' ') + 1)] : [name];
  ctx.save(); ctx.setTransform(1, HH / HW, 0, 1, px, py);
  const width = (fw - 0.16) * HW;
  ctx.fillStyle = sheen(ctx, -width / 2, -10, width, 10, '#bf8530', '#ffe195', '#ca9233');
  ctx.fillRect(-width / 2, -11, width, 22);
  lines.forEach((l, i) => text(ctx, l, 0, 0.5 + (i - (lines.length - 1) / 2) * 8.5, lines.length > 1 ? 7.4 : 7.5, '#2a1a08'));
  ctx.restore();
  for (let n = 0; n < 8; n++) { const [x, y] = F(0.05 + rand() * (fw - 0.1), 6 + rand() * 30); ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fillRect(x, y, 2, 1); }
  // Inside the glass: its floor, the back of the tube, tinted by what's in it.
  const z0 = COL.base, z1 = COL.glass;
  ctx.fillStyle = '#b8892e'; ctx.beginPath(); ctx.ellipse(cx, cy - z0, rx + 3, ry + 2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a4644'; ctx.beginPath(); ctx.ellipse(cx, cy - z0, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = sheen(ctx, cx - rx, cy - z0, rx * 2, 4, '#0a1518', '#233236', '#0d191a');
  ctx.beginPath(); ctx.ellipse(cx, cy - z0, rx - 3, ry - 2, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = hex; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = sheen(ctx, cx - rx, 0, rx * 2, 0, '#082127ae', '#14302c40', '#14302c30', '#0d21234f', '#071d20aa');
  ctx.fillRect(cx - rx, cy - z1, 2 * rx, z1 - z0);
  ctx.beginPath(); ctx.ellipse(cx, cy - z0, rx, ry, 0, 0, Math.PI); ctx.fill();
  const tint = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0);
  tint.addColorStop(0, `${hex}22`); tint.addColorStop(0.5, `${hex}10`); tint.addColorStop(1, `${hex}2a`);
  ctx.fillStyle = tint; ctx.fillRect(cx - rx, cy - z1, rx * 2, z1 - z0);
  ctx.beginPath(); ctx.ellipse(cx, cy - z1, rx, ry, 0, Math.PI, 0); ctx.fill();
  ctx.strokeStyle = 'rgba(200,240,230,0.3)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(cx, cy - z1, rx, ry, 0, Math.PI, 0); ctx.stroke();
  // In front: the glass's edges and highlights, its brass lid.
  const f = front.ctx;
  f.strokeStyle = 'rgba(200,240,230,0.45)'; f.lineWidth = 1.5;
  f.beginPath(); f.moveTo(cx - rx, cy - z0); f.lineTo(cx - rx, cy - z1); f.moveTo(cx + rx, cy - z0); f.lineTo(cx + rx, cy - z1); f.stroke();
  f.beginPath(); f.ellipse(cx, cy - z0, rx, ry, 0, 0, Math.PI); f.stroke();
  f.fillStyle = sheen(f, cx - rx, 0, 2 * rx, 0, '#dcffff59', '#dcffff08', '#dcffff00', '#dcffff08', '#d9ffff33');
  f.fillRect(cx - rx, cy - z1, rx * 2, z1 - z0);
  for (const [offset, width, alpha] of [[-0.83, 2, 0.52], [-0.7, 4, 0.19], [0.8, 1, 0.46]]) {
    f.fillStyle = sheen(f, 0, cy - z1, 0, z1 - z0, '#fff0', '#fff', '#fff3', '#fff9', '#fff0');
    f.globalAlpha = alpha; f.fillRect(cx + offset * rx, cy - z1, width, z1 - z0);
  }
  f.globalAlpha = 1;
  // Turned brass. All bands stay within the existing drum silhouette.
  const metal = sheen(f, cx - rx - 4, 0, 2 * rx + 8, 0, '#654019', '#d6a240', '#ffe59b', '#b88129', '#81501c', '#d2a143', '#714418');
  const lid = (z: number, col: string | CanvasGradient, inset = 0) => {
    f.fillStyle = col; f.beginPath(); f.ellipse(cx, cy - z, rx + 4 - inset, ry + 3 - inset * 0.6, 0, 0, 7); f.fill();
  };
  lid(z1, '#543518'); lid(z1 + 2, metal);
  f.fillRect(cx - rx - 4, cy - COL.cap, (rx + 4) * 2, COL.cap - z1 - 2);
  lid(COL.cap - 4, '#72461a'); lid(COL.cap - 2, metal);
  lid(COL.cap, sheen(f, cx - rx, cy - COL.cap, 2 * rx, 9, '#b87c28', '#ffdf83', '#c78a2d'));
  lid(COL.cap, '#89591f', 5);
  lid(COL.cap, sheen(f, cx, cy - COL.cap - ry, 5, 2 * ry, '#a47226', '#e7b954', '#ffdd85'), 7);
  return { back, front };
}

/** A column's outline, filled: its base, its glass and its lid. */
function paintColumnShape() {
  const s = standing(COL.fw, COL.fw, COL.cap + 10, 14), { ctx, P } = s, [cx, cy] = P(COL.fw / 2, COL.fw / 2), rx = COL.r * HW * Math.SQRT2 + 4, ry = COL.r * HH * Math.SQRT2 + 3;
  box(ctx, P, 0, 0, COL.fw, COL.fw, 0, COL.base, ['#fff', '#fff', '#fff']);
  ctx.fillRect(cx - rx, cy - COL.cap, rx * 2, COL.cap - COL.base); ctx.beginPath(); ctx.ellipse(cx, cy - COL.cap, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  return s.c;
}

/** POWER: a small reactor core, glowing, in a cradle of three rings. */
function reactorCore(ctx: CanvasRenderingContext2D) {
  const c = OBJ / 2;
  ctx.fillStyle = sheen(ctx, c - 12, c, 24, 0, '#233233', '#bacbc2', '#162022'); ctx.fillRect(c - 12, c + 18, 24, 8); ctx.fillRect(c - 3, c + 8, 6, 12);
  const rings = [[0.5, '#c8d4d0'], [-0.5, '#a8b4b0'], [1.57, '#d8a848']] as const;
  const orbit = (start: number) => {
    for (const [a, col] of rings) {
      ctx.strokeStyle = sheen(ctx, c - 20, c - 15, 36, 36, '#405052', col, '#ffffff', col, '#526062');
      ctx.lineWidth = 2.4; ctx.beginPath(); ctx.ellipse(c, c, 25, 8, a, start, start + Math.PI); ctx.stroke();
    }
  };
  orbit(Math.PI);
  const g = ctx.createRadialGradient(c - 4, c - 5, 2, c, c, 16); g.addColorStop(0, '#f4ffe0'); g.addColorStop(0.4, '#a8ff6a'); g.addColorStop(1, '#2e8a20');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c, c, 15, 0, Math.PI * 2); ctx.fill();
  orbit(0);
}

/** PROTECTION: a polished, riveted shield. */
function shield(ctx: CanvasRenderingContext2D) {
  const c = OBJ / 2;
  const path = () => { ctx.beginPath(); ctx.moveTo(c - 22, c - 24); ctx.lineTo(c + 22, c - 24); ctx.lineTo(c + 22, c + 2); ctx.quadraticCurveTo(c + 18, c + 22, c, c + 32); ctx.quadraticCurveTo(c - 18, c + 22, c - 22, c + 2); ctx.closePath(); };
  path(); const g = ctx.createLinearGradient(c - 22, c - 24, c + 22, c + 30); g.addColorStop(0, '#f0f6f8'); g.addColorStop(0.35, '#a8b8c0'); g.addColorStop(0.6, '#d8e4ea'); g.addColorStop(1, '#6a7a82');
  ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#b8892e'; ctx.lineWidth = 3; ctx.stroke();
  ctx.save(); path(); ctx.clip();
  ctx.fillStyle = sheen(ctx, c, c, 23, 0, '#122b4388', '#17446920', '#122b4399'); ctx.fillRect(c, c - 22, 20, 52);
  ctx.restore();
  ctx.strokeStyle = '#637884'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(c, c - 22); ctx.lineTo(c, c + 28); ctx.moveTo(c - 20, c - 4); ctx.lineTo(c + 20, c - 4); ctx.stroke();
  for (const [x, y] of [[-18, -20], [-6, -20], [6, -20], [18, -20], [-19, -8], [19, -8], [-17, 6], [17, 6], [-10, 18], [10, 18], [0, 26]]) { ctx.fillStyle = '#4a5a62'; ctx.beginPath(); ctx.arc(c + x, c + y, 1.8, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(c + x - 1, c + y - 1, 0.8, 0.8); }
  ctx.fillStyle = sheen(ctx, c - 5, c - 10, 10, 10, '#fff6a2', '#eaaa34', '#804012'); ctx.beginPath(); ctx.arc(c, c - 4, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.ellipse(c - 9, c - 12, 4, 10, 0.3, 0, Math.PI * 2); ctx.fill();
}

/** PEACE OF MIND: a large watching lens in a brass housing. (Its iris is a glow that moves.) */
function lens(ctx: CanvasRenderingContext2D) {
  const c = OBJ / 2;
  ctx.fillStyle = '#5a4418'; ctx.beginPath(); ctx.arc(c, c, 30, 0, Math.PI * 2); ctx.fill();
  const g = ctx.createRadialGradient(c - 6, c - 8, 3, c, c, 27); g.addColorStop(0, '#f0c870'); g.addColorStop(1, '#8a6420');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c, c, 27, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; ctx.fillStyle = '#5a4418'; ctx.beginPath(); ctx.arc(c + Math.cos(a) * 24, c + Math.sin(a) * 24, 1.6, 0, Math.PI * 2); ctx.fill(); }
  ctx.strokeStyle = '#ffda8c'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(c, c, 28, 3.3, 5.4); ctx.stroke();
  const gl = ctx.createRadialGradient(c - 5, c - 6, 2, c, c, 20); gl.addColorStop(0, '#427397'); gl.addColorStop(0.6, '#1a2a3a'); gl.addColorStop(1, '#0a1018');
  ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(c, c, 20, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(160,200,230,0.35)'; ctx.lineWidth = 1; for (const r of [8, 14]) { ctx.beginPath(); ctx.arc(c, c, r, 0, Math.PI * 2); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.ellipse(c - 8, c - 9, 5, 3, -0.6, 0, Math.PI * 2); ctx.fill();
}

/** PORTABLE POWER: a reactor in a suitcase, its window glowing, a handle to carry it by. */
function suitcase(ctx: CanvasRenderingContext2D) {
  const c = OBJ / 2;
  // Foreshorten the broad face between the two glass highlights.
  ctx.save(); ctx.translate(c, 0); ctx.scale((COL.r * HW * Math.SQRT2 - 3) / 28, 1); ctx.translate(-c, 0);
  ctx.strokeStyle = '#2a2a28'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(c - 10, c - 16); ctx.lineTo(c - 10, c - 24); ctx.lineTo(c + 10, c - 24); ctx.lineTo(c + 10, c - 16); ctx.stroke();
  ctx.fillStyle = sheen(ctx, c, c - 16, 3, 38, '#ba7941', '#603715', '#392218'); ctx.fillRect(c - 28, c - 16, 56, 38);
  ctx.fillStyle = '#c88d49'; ctx.fillRect(c - 28, c - 16, 56, 4);
  ctx.fillStyle = '#b8892e'; for (const x of [c - 28, c + 24]) ctx.fillRect(x, c - 16, 4, 38); ctx.fillRect(c - 4, c - 16, 8, 6);
  const g = ctx.createRadialGradient(c, c + 4, 2, c, c + 4, 14); g.addColorStop(0, '#f4ffe0'); g.addColorStop(0.5, '#a8ff6a'); g.addColorStop(1, '#2e6a20');
  ctx.fillStyle = '#1a2a1a'; ctx.beginPath(); ctx.arc(c, c + 4, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c, c + 4, 9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c8d4d0'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(c, c + 4, 12, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 4; i++) { ctx.fillStyle = '#2a1a0e'; ctx.fillRect(c + 16, c - 6 + i * 6, 8, 2); ctx.fillRect(c - 24, c - 6 + i * 6, 8, 2); }
  ctx.fillStyle = '#efe6cf'; ctx.fillRect(c - 22, c + 14, 14, 6); ctx.fillStyle = C.red; ctx.fillRect(c - 21, c + 15, 4, 4);
  ctx.fillStyle = '#ffe295'; for (const x of [c - 27, c + 25]) ctx.fillRect(x, c - 16, 1, 36);
  ctx.restore();
}

/** THINKING MACHINES: a bundle of vacuum tubes, packed into the shape of a brain, glowing. */
function tubes(ctx: CanvasRenderingContext2D, rand: () => number) {
  const c = OBJ / 2;
  ctx.fillStyle = '#3a3230'; ctx.beginPath(); ctx.ellipse(c, c + 22, 24, 6, 0, 0, Math.PI * 2); ctx.fill();
  const pts: [number, number][] = [];
  for (const side of [-1, 1]) for (let row = -2; row <= 2; row++) {
    const count = Math.abs(row) === 2 ? 2 : 3;
    for (let i = 0; i < count; i++) {
      pts.push([c + side * (5 + i * 8 + (count === 2 ? 2 : 0)), c + row * 8 - 2 + rand() * 2]);
    }
  }
  pts.sort((p, q) => p[1] - q[1]);
  for (const [x, y] of pts) {
    ctx.fillStyle = '#442719'; ctx.beginPath(); ctx.ellipse(x, y, 4, 7, 0, 0, 7); ctx.fill();
    ctx.fillStyle = sheen(ctx, x - 4, y, 8, 0, '#37261f', '#ad8568', '#5c3e2b'); ctx.beginPath(); ctx.ellipse(x, y, 3.6, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe58b'; ctx.fillRect(x - 0.8, y - 2, 1.6, 4);
    ctx.fillStyle = 'rgba(255,200,120,0.35)'; ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5a5250'; ctx.fillRect(x - 3, y + 5, 6, 2);
  }
  ctx.strokeStyle = 'rgba(200,120,60,0.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(c - 6, c + 18); ctx.quadraticCurveTo(c - 20, c + 28, c - 28, c + 24); ctx.moveTo(c + 6, c + 18); ctx.quadraticCurveTo(c + 20, c + 28, c + 30, c + 22); ctx.stroke();
}

/** One side of the bank door's frame: a thick steel block, bolted (`tall`: cut away lower on the near side). */
function paintJamb(tall: number, sign: boolean) {
  const s = standing(0.6, 0.55, tall + 14, 10), { ctx, P } = s;
  box(ctx, P, 0, 0, 0.6, 0.55, 0, tall, ['#4a5a56', '#34423f', '#26302e']);
  if (!sign) { poly(ctx, [P(0, 0, tall), P(0.6, 0, tall), P(0.6, 0.55, tall), P(0, 0.55, tall)], '#6a7a76'); return s; } // the cut, bright steel
  for (let z = 14; z < tall - 8; z += 22) for (const u of [0.1, 0.5]) { const [x, y] = P(u, 0.55, z); ctx.fillStyle = '#141a18'; ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fill(); }
  for (let z = 14; z < tall - 8; z += 22) for (const v of [0.12, 0.43]) { const [x, y] = P(0.6, v, z); ctx.fillStyle = '#141a18'; ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fill(); }
  poly(ctx, [P(0, 0.55, 120), P(0.6, 0.55, 120), P(0.6, 0.55, 130), P(0, 0.55, 130)], C.gold);
  poly(ctx, [P(0.6, 0, 120), P(0.6, 0.55, 120), P(0.6, 0.55, 130), P(0.6, 0, 130)], '#a8701e');
  // Its plate, on the side facing in: where the way leads.
  const [x, y] = P(0.3, 0.55, 160);
  ctx.save(); ctx.setTransform(1, HH / HW, 0, 1, x, y); ctx.fillStyle = '#122624'; ctx.fillRect(-14, -20, 28, 40); ctx.strokeStyle = C.gold; ctx.lineWidth = 1; ctx.strokeRect(-12.5, -18.5, 25, 37);
  text(ctx, 'PENSION', 0, -6, 4.4, C.gold); text(ctx, 'OFFICE', 0, 3, 4.4, C.gold); text(ctx, '→', 0, 12, 6, C.gold); ctx.restore();
  return s;
}

/** A spotlight's beam from the ceiling: narrow at the top, wide and gone at the floor. */
function paintCone() {
  const w = 200, h = 330, { c, ctx } = canvas(w, h);
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(w / 2 - 8, 0); ctx.lineTo(w / 2 + 8, 0); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
  ctx.globalCompositeOperation = 'destination-in';
  const e = ctx.createLinearGradient(0, 0, w, 0); e.addColorStop(0, 'rgba(0,0,0,0)'); e.addColorStop(0.5, 'rgba(0,0,0,1)'); e.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = e; ctx.fillRect(0, 0, w, h);
  return c;
}
