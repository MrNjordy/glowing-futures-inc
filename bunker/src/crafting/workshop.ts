import type Phaser from 'phaser';
import type { BunkerScene } from '../BunkerScene';
import { text } from '../decor';
import { cutWest, paintDoorFrame } from '../doors';
import { put, rng } from '../draw';
import { openInventory } from '../homes/inventory';
import type { Pen } from '../homes/model';
import { cageLamp, down, footOfWalls, rivet, rounded, trefoil } from '../homes/paint';
import { type Point, piece } from '../homes/pieces';
import { WORKSHOP, WORKSHOP_DOOR } from '../homes/plan';
import { upright } from '../homes/stands';
import { across } from '../homes/way';
import { iso } from '../iso';
import { rails } from '../mine';
import { shared } from '../net/seam';
import { WorkshopQuirks } from '../quirks/workshop';
import type { RoomContent } from '../rooms';
import { type Ctx, FT, U, layFloor, raiseWall } from '../works';
import { Workbench } from './bench';
import { ANVIL, BARREL, RECIPE_BOARD, SHADE, SHELVES, anvil, barrel, recipeBoard, shade, shelves } from './furniture';
import { CRAFTED, MATERIALS, knows } from './numbers';
import { NAMES, shown } from './recipes';
import { paintSalvage } from './things';
import { fineCanvas } from '../fine';

// The Workshop: a small room off the Mine, where the rails end. Only the shared bunker has it. The workbench stands at the back (bench.ts). On the
// shelves beside it lies what he has found himself, and on the left wall hang the recipes he knows: everybody sees their own.

const { w: W, h: H, wallH: WALL_H } = WORKSHOP;
/** Where each stands, its corner nearest the back of the room; and the board, along the left wall. */
const AT = { shelves: { x: 4.3, y: 0.04 }, anvil: { x: 4.6, y: 3.5 }, barrel: { x: 7.15, y: 4.9 }, board: { y: 0.55 } } as const;
/** The lamp on its cord, between the bench and the shelves; and the one on the left wall, by the door. */
const LAMP = { x: 4.9, y: 1.35, up: 158 } as const, CAGE = { y: 5.62, z: 132 } as const;
const BRICK = '#8a6a4e', STEEL = '#3b665d', BRASS = '#c4963e';
/** The green steel goes this high. */
const LOW = 70;

export class Workshop implements RoomContent {
  private scene!: BunkerScene; private bench!: Workbench; private glow!: Phaser.GameObjects.Image;
  private beam!: Phaser.GameObjects.Image; quirks!: WorkshopQuirks;
  private store: Phaser.GameObjects.Image[] = []; private board!: Phaser.GameObjects.Image; private has = ''; private known = '';

  *build(scene: BunkerScene): Generator<void, void> {
    this.scene = scene; const key = (s: string) => `${scene.room.id}:${s}`;
    layFloor(scene, key('floor'), W, H, (ctx) => { floor(ctx, rng(31)); footOfWalls(ctx, W, H); });
    yield;
    raiseWall(scene, key('ne'), 'ne', W, WALL_H, (ctx, w, h) => { wall(ctx, w, h, rng(5)); sign(ctx, 3.72 * FT, 38); });
    raiseWall(scene, key('nw'), 'nw', H, WALL_H, (ctx, w, h) => {
      wall(ctx, w, h, rng(6)); cageLamp(ctx, (H - CAGE.y) * FT, h - CAGE.z); cutWest(ctx, scene.room, h); paintDoorFrame(ctx, scene.room, h, { jamb: '#5c4228', lintel: '#2e2013', ink: '#f6dfa8', trim: BRASS });
    });
    yield;
    this.bench = new Workbench(scene); const stands = this.furnish(), lamp = this.light(); this.quirks = new WorkshopQuirks(scene, { ...stands, barrelAt: AT.barrel, anvilAt: AT.anvil, lamp, bench: this.bench });
    const { homes } = shared!, look = () => this.look(); homes.hears.add(look); scene.life.addEventListener('abort', () => homes.hears.delete(look)); look();
  }

  private paint(name: string, pen: Pen) { const key = `${this.scene.room.id}:${name}`; put(this.scene, key, pen.c); return key; }
  private furnish() {
    const { scene } = this, stand = (name: string, pen: Pen, { x, y }: Point) => { const p = iso(x, y), [w, d] = pen.size; scene.solids.push({ x0: x, y0: y, x1: x + w, y1: y + d }); return upright(scene, this.paint(name, pen), { x: p.x - pen.ox, y: p.y - pen.oy }, x, y, pen.size); };
    const near = (all: readonly Point[]) => () => all.reduce((a, p) => (Math.hypot(p.x - scene.here.x, p.y - scene.here.y) < Math.hypot(a.x - scene.here.x, a.y - scene.here.y) ? p : a)), own = () => shared!.homes.number !== undefined;
    this.store = stand('shelves', this.filled(), AT.shelves); const block = stand('anvil', anvil(), AT.anvil), drum = stand('barrel', barrel('drum'), AT.barrel);
    { const pen = this.pinned(), p = iso(0, AT.board.y); this.board = scene.add.image(p.x - pen.ox, p.y - pen.oy, this.paint('recipes', pen)).setOrigin(0, 0).setPipeline('Light2D').setDepth(-4938); scene.flat(this.board); }
    // (A visitor has neither. The bench says where to sign in.)
    const { x } = AT.shelves, y = AT.shelves.y + SHELVES.d + 0.5;
    scene.interact.add({ name: 'Shelves', kind: 'object', shapes: this.store, reach: 0.55, spot: near([{ x: x + 0.6, y }, { x: x + 1.5, y }, { x: x + 2.4, y }]), available: own, prompt: () => 'E · My materials', verb: () => 'Look', use: () => openInventory(undefined, false, 'salvage') });
    scene.interact.add({ name: 'Recipes', kind: 'object', shapes: [this.board], reach: 0.55, spot: near([1.4, 2.1, 2.8].map((v) => ({ x: 0.5, y: v }))), available: own, prompt: () => 'E · My recipes', verb: () => 'Look', use: () => openInventory(undefined, false, 'salvage') });
    return { anvil: block, barrel: drum };
  }
  private light() {
    const { scene } = this, f = iso(LAMP.x, LAMP.y), { c, ctx } = fineCanvas(SHADE.w, SHADE.h), key = `${scene.room.id}:shade`; shade(ctx as Ctx); put(scene, key, c);
    const shape = scene.add.image(f.x, f.y - LAMP.up, key).setOrigin(0.5, SHADE.y / SHADE.h).setDepth(3400).setName('ne'); this.glow = scene.add.image(f.x, f.y - LAMP.up + 2, 'glow').setTint(0xffd27a).setBlendMode('ADD').setScale(0.6, 0.4).setAlpha(0.7).setDepth(3401).setName('ne');
    // Airborne dust in the pendant light. The beam and floor pool share a moving axis.
    const air = fineCanvas(236, LAMP.up + 36);
    shaft(air.ctx as Ctx);
    put(scene, key + ':air', air.c);
    this.beam = scene.add.image(f.x, f.y - LAMP.up, key + ':air').setOrigin(0.5, 0)
      .setBlendMode('ADD').setDepth(3399).setName('ne').setAlpha(0.64);
    const light = scene.addLamp({ x: f.x, y: f.y - LAMP.up }, f, 0xffce82, { radius: 310, intensity: 0.85, pool: 1.48, poolAlpha: 0.24, halo: false, steady: true });
    const g = iso(0.1, CAGE.y), on = iso(0.9, CAGE.y - 0.3); scene.addLamp({ x: g.x + 10, y: g.y - CAGE.z }, on, 0xffad60, { radius: 308, intensity: 0.62, pool: 1.1, poolAlpha: 0.08, halo: false, steady: true });
    // Cool bounce from the track, warm reflected light at the far end.
    for (const [x, y, much, colour] of [[4.2, 3.6, 0.51, 0xa8d5eb], [6.6, 4.4, 0.37, 0xffc282]] as const) {
      const p = iso(x, y);
      scene.addLamp(p, p, colour, { radius: 332, intensity: much, pool: 1.62, poolAlpha: 0.07, halo: false, steady: true });
    }
    return { shade: shape, glow: this.glow, light };
  }

  private filled() { const have = shared!.homes.salvage?.have ?? {}; return shelves(MATERIALS.map((m) => ({ name: NAMES[m], n: have[m] ?? 0, pic: paintSalvage(m, 96) }))); }
  private pinned() { const s = shared!.homes.salvage, known = shared!.homes.number === undefined ? [] : knows(s?.found ?? 0); return recipeBoard(CRAFTED.map((w) => (known.includes(w) ? { name: piece(w).name.toUpperCase(), pic: shown(w) } : undefined))); }
  /** What he has found since, or used up. Only the picture changes: whatever shows it goes on doing so. */
  private look() {
    const s = shared!.homes.salvage, has = JSON.stringify(MATERIALS.map((m) => s?.have[m] ?? 0)), known = `${shared!.homes.number !== undefined} ${s?.found ?? 0}`;
    if (has !== this.has) { if (this.has) this.swap(this.store, 'shelves', this.filled()); this.has = has; }
    if (known !== this.known) { if (this.known) this.swap([this.board], 'recipes', this.pinned()); this.known = known; }
  }
  private turn = 0;
  private swap(all: Phaser.GameObjects.Image[], name: string, pen: Pen) {
    const { scene } = this, was = all[0].texture.key, key = this.paint(`${name}:${++this.turn}`, pen);
    for (const i of all) { const c = i.isCropped ? (i as unknown as { _crop: { x: number; width: number } })._crop : undefined, from = c?.x, w = c?.width; i.setTexture(key); if (from !== undefined) i.setCrop(from, 0, w!, 1e4); }
    scene.textures.remove(was); scene.life.addEventListener('abort', () => { if (scene.textures.exists(key)) scene.textures.remove(key); });
  }

  path(from: Point, to: Point, free: (x: number, y: number) => boolean) { return across(W, H, from, to, free); }
  update(dt: number, time: number) { this.quirks.update(dt, time);
    this.beam.setPosition(this.glow.x, this.glow.y).setRotation(-Math.atan2(1.4 * (this.glow.x - iso(LAMP.x, LAMP.y).x), LAMP.up));
    this.glow.setAlpha(0.45 + 0.025 * Math.sin(time / 1250)); }
}

/** Oiled boards, black with use, steel plates where the work is done, and the rails in from the Mine as far as they go. */
function shaft(ctx: Ctx) {
  const r = rng(903);
  ctx.save(); ctx.translate(118, 0);
  const glow = ctx.createLinearGradient(0, 0, 0, LAMP.up + 30);
  glow.addColorStop(0, '#ffdb8794'); glow.addColorStop(0.18, '#ffbe5f4a');
  glow.addColorStop(0.8, '#fda64f17'); glow.addColorStop(1, '#ffb54400');
  ctx.fillStyle = glow;
  for (let i = 0; i < 12; i++) {
    const w = 59 + i * 5;
    ctx.globalAlpha = 0.074;
    ctx.beginPath(); ctx.moveTo(-22 - i, 0); ctx.lineTo(22 + i, 0);
    ctx.lineTo(w, 174); ctx.quadraticCurveTo(0, 210, -w, 174); ctx.fill();
  }
  ctx.fillStyle = '#fff1ba';
  for (let i = 0; i < 39; i++) {
    const y = 6 + r() * 143, s = 0.55 + r() * 1.5;
    ctx.globalAlpha = 0.25 + r() * 0.65;
    ctx.fillRect((r() - 0.5) * (47 + y * 0.65), y, s, s);
  }
  ctx.restore();
}

function floor(ctx: Ctx, rand: () => number) {
  const w = W * U, h = H * U, wide = 50, grain = rng(94);
  for (let y = 0; y < h; y += wide) for (let x = -rand() * 200; x < w;) {
    const len = 190 + rand() * 210, v = rand() * 18 - 9; ctx.fillStyle = `rgb(${96 + v},${70 + v * 0.9},${46 + v * 0.7})`; ctx.fillRect(x, y, len, wide); ctx.fillStyle = 'rgba(255,226,170,.1)'; ctx.fillRect(x, y + 1, len, 1.6); ctx.fillStyle = 'rgba(18,8,2,.7)'; ctx.fillRect(x, y + wide - 2, len, 2.4); ctx.fillRect(x + len - 2, y, 2.4, wide);
    if (grain() < 0.38) {
      const knot = x + len * (0.26 + grain() * 0.48), middle = y + wide * (0.28 + grain() * 0.44);
      ctx.save(); ctx.translate(knot, middle); ctx.scale(1, 0.32);
      for (const radius of [5, 10, 16, 24]) {
        ctx.beginPath(); ctx.ellipse(0, 0, radius * 1.7, radius, 0, 0, 7);
        ctx.strokeStyle = 'rgba(50,20,4,.28)'; ctx.lineWidth = 2; ctx.stroke();
      }
      ctx.restore();
    }
    for (let i = 0; i < len / 12; i++) { ctx.fillStyle = `rgba(30,14,4,${rand() * 0.24})`; ctx.fillRect(x + rand() * len, y + 3 + rand() * (wide - 7), 12 + rand() * 50, 1); } for (const a of [7, len - 9]) for (const b of [12, wide - 14]) { ctx.fillStyle = 'rgba(16,8,2,.75)'; ctx.fillRect(x + a, y + b, 3.4, 3.4); } x += len;
  }
  for (const [x, y, a, b] of [[95, 84, 220, 110], [425, 322, 170, 150]] as const) { ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(x + 3, y + 4, a, b); ctx.fillStyle = down(ctx, y, y + b, '#5d6865', '#4a5452'); ctx.fillRect(x, y, a, b); ctx.strokeStyle = 'rgba(220,240,232,.1)'; ctx.lineWidth = 2; for (let k = -b; k < a; k += 13) { ctx.save(); ctx.beginPath(); ctx.rect(x, y, a, b); ctx.clip(); ctx.beginPath(); ctx.moveTo(x + k, y + b); ctx.lineTo(x + k + b, y); ctx.stroke(); ctx.restore(); } ctx.strokeStyle = '#232a28'; ctx.lineWidth = 2.4; ctx.strokeRect(x, y, a, b); for (const u of [8, a - 8]) for (const v of [8, b - 8]) rivet(ctx, x + u, y + v, 3, '#aab4b3'); }
  // Slotted heat register next to the striking block. Reflected heat on the steel, dark lips on the slots.
  ctx.save(); ctx.translate(425, 322);
  const heat = ctx.createRadialGradient(145, 68, 7, 145, 68, 98);
  heat.addColorStop(0, '#ff7b28ac'); heat.addColorStop(0.52, '#fc60273c'); heat.addColorStop(1, '#e8531900');
  ctx.fillStyle = heat; ctx.fillRect(47, -30, 196, 196);
  ctx.fillStyle = '#181a1c'; rounded(ctx, 121, 14, 36, 120, 5); ctx.fill();
  for (let i = 0; i < 10; i++) {
    const y = 19 + i * 11;
    ctx.fillStyle = down(ctx, y, y + 9, '#230d09', '#ad3411', i % 3 ? '#ffab34' : '#ffe596');
    rounded(ctx, 125, y, 28, 8, 2); ctx.fill();
    ctx.fillStyle = '#9c6446'; ctx.fillRect(125, y + 9, 28, 1.6);
  }
  ctx.fillStyle = '#302421'; ctx.fillRect(137, 15, 4, 117);
  ctx.restore();
  // Anchor plates, worn safety paint and a few curls of bright swarf.
  for (const [x, y, length] of [[425, 322, 170], [95, 84, 220]]) {
    ctx.save(); ctx.translate(x, y);
    for (const t of [0, length - 18]) {
      ctx.fillStyle = '#362d22'; ctx.fillRect(t, 0, 18, 18);
      rivet(ctx, t + 9, 9, 5, '#d9b477');
    }
    for (let i = 20; i < length - 26; i += 14) {
      ctx.fillStyle = '#deb149';
      ctx.beginPath(); ctx.moveTo(i, 1); ctx.lineTo(i + 8, 1); ctx.lineTo(i + 3, 9); ctx.lineTo(i - 5, 9); ctx.fill();
    }
    ctx.restore();
  }
  for (let i = 0; i < 18; i++) {
    const a = grain() * Math.PI * 2, radius = 45 + grain() * 24;
    ctx.beginPath(); ctx.arc(490 + Math.cos(a) * radius, 395 + Math.sin(a) * radius, 1.6 + grain() * 2.5, a, a + 4);
    ctx.strokeStyle = '#181b1b'; ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = '#d3c6a5'; ctx.lineWidth = 1.2; ctx.stroke();
  }
  // (Somebody meant to lay more of them.)
  rails(ctx, WORKSHOP_DOOR.at, 2.35, rand); ctx.fillStyle = '#b8892e'; ctx.fillRect(238, WORKSHOP_DOOR.at * U - 62, 15, 124); ctx.fillStyle = '#1d1a14'; for (let y = -62; y < 62; y += 31) ctx.fillRect(238, WORKSHOP_DOOR.at * U + y, 15, 15);
  // Oil, and chalk, and light where the lamps hang.
  for (let i = 0; i < 13; i++) { const x = rand() * w, y = 90 + rand() * (h - 110), r = 9 + rand() * 30; ctx.fillStyle = `rgba(10,6,4,${0.12 + rand() * 0.2})`; ctx.beginPath(); ctx.ellipse(x, y, r * 1.3, r, rand() * 3, 0, 7); ctx.fill(); }
  for (let n = 0; n < W * H * 24; n++) { ctx.fillStyle = rand() < 0.6 ? `rgba(20,10,4,${rand() * 0.2})` : `rgba(255,232,190,${rand() * 0.1})`; ctx.fillRect(rand() * w, rand() * h, 1 + rand() * 7, 1 + rand() * 2); }
  // Grazing light on the worn path, contact shadows at the skirting.
  // Worn gear stencil between the end of the track and the bench.
  ctx.save(); ctx.translate(347, 282);
  ctx.strokeStyle = '#ffd78856'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.arc(0, 0, 50, 0, 7); ctx.stroke();
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6); ctx.fillStyle = '#ffd78856'; ctx.fillRect(-7, -64, 14, 10);
  }
  trefoil(ctx, 0, 0, 35, '#ffd7885c');
  ctx.restore();
  const wear = ctx.createRadialGradient(320, 295, 28, 320, 295, 300);
  wear.addColorStop(0, '#f1b8792b'); wear.addColorStop(1, '#ecab6800');
  ctx.fillStyle = wear; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = down(ctx, 0, 60, '#160c07b8', '#160c0700'); ctx.fillRect(0, 0, w, 60);
  // Light falls across the steel mats. Cast shadows lean away from the desk and pendant.
  const patch = (x: number, y: number, rx: number, ry: number, colour: string) => {
    ctx.save(); ctx.translate(x, y); ctx.scale(rx, ry);
    const g = ctx.createRadialGradient(0, 0, 0.16, 0, 0, 1);
    g.addColorStop(0, colour); g.addColorStop(1, colour.slice(0, 7) + '00');
    ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2); ctx.restore();
  };
  patch(208, 85, 168, 145, '#ffbd555c');
  patch(40, WORKSHOP_DOOR.at * U, 236, 144, '#70b4dc44');
  patch(AT.shelves.x * U + 145, 38, 205, 71, '#100a08df');
  for (const [place, radius] of [[AT.anvil, 40], [AT.barrel, 35]] as const) {
    const x = place.x * U + U * 0.32, y = place.y * U + U * 0.3;
    patch(x + 9, y + 30, radius, 64, '#130e0abb');
    patch(x, y, radius * 1.44, radius * 1.4, '#100b09cd');
  }
  const fade = ctx.createRadialGradient(390, 250, 170, 390, 250, 560); fade.addColorStop(0, '#1a0f0800'); fade.addColorStop(1, '#0c0c0ab0'); ctx.fillStyle = fade; ctx.fillRect(0, 0, w, h);
}

/** Bricks over green steel, timber at the corners, a pipe along the top. */
function wall(ctx: Ctx, w: number, h: number, rand: () => number) {
  const y = h - LOW; ctx.fillStyle = '#4a382a'; ctx.fillRect(0, 0, w, y);
  for (let row = 0, t = 0; t < y; row++, t += 13) for (let x = row % 2 ? -14 : 0; x < w; x += 29) { const v = rand() * 26 - 13, old = rand() < 0.16; ctx.fillStyle = old ? `rgb(${176 + v},${152 + v},${118 + v})` : `rgb(${151 + v},${94 + v},${65 + v * 0.8})`; ctx.fillRect(x, t, 27, 11); ctx.fillStyle = 'rgba(255,220,166,.29)'; ctx.fillRect(x, t, 27, 1.4); ctx.fillStyle = 'rgba(28,12,4,.39)'; ctx.fillRect(x, t + 9.6, 27, 1.4); }
  const brickDust = rng(61);
  for (let i = 0; i < w * y / 52; i++) {
    ctx.fillStyle = i % 2 ? '#fad49c29' : '#200e0938';
    ctx.fillRect(brickDust() * w, brickDust() * y, brickDust() * 5, 1 + brickDust() * 2);
  }
  const soot = ctx.createLinearGradient(0, 0, 0, y); soot.addColorStop(0, 'rgba(14,8,4,.5)'); soot.addColorStop(0.5, 'rgba(14,8,4,.08)'); soot.addColorStop(1, 'rgba(14,8,4,.2)'); ctx.fillStyle = soot; ctx.fillRect(0, 0, w, y);
  ctx.fillStyle = down(ctx, y, h, '#4f8377', STEEL, '#23443d'); ctx.fillRect(0, y, w, LOW); for (let x = 0; x < w; x += FT) { ctx.fillStyle = 'rgba(8,24,20,.55)'; ctx.fillRect(x, y, 2, LOW); ctx.fillStyle = 'rgba(210,240,226,.16)'; ctx.fillRect(x + 2, y, 1.2, LOW); for (const b of [y + 10, h - 20]) { rivet(ctx, x + 8, b, 1.5, '#b9c9c2'); rivet(ctx, x + FT - 6, b, 1.5, '#b9c9c2'); } }
  for (let n = 0; n < w / 9; n++) { ctx.fillStyle = `rgba(150,82,36,${0.1 + rand() * 0.3})`; ctx.fillRect(rand() * w, y + 14 + rand() * (LOW - 30), 2 + rand() * 6, 1 + rand() * 9); }
  ctx.fillStyle = down(ctx, y, y + 18, '#0e1b16aa', '#0e1b1600'); ctx.fillRect(0, y, w, 18);
  ctx.fillStyle = down(ctx, y - 6, y + 4, '#e8c06a', '#7a571f'); ctx.fillRect(0, y - 5, w, 7); ctx.fillStyle = down(ctx, h - 11, h, '#3a2a1a', '#1c130a'); ctx.fillRect(0, h - 11, w, 11);
  for (const x of [0, w - 13]) { ctx.fillStyle = '#241608'; ctx.fillRect(x, 0, 14, h); ctx.fillStyle = down(ctx, 0, h, '#8a6238', BRICK, '#5c4228'); ctx.fillRect(x + 1.4, 0, 11, h); ctx.fillStyle = 'rgba(40,20,6,.5)'; for (let i = 0; i < 9; i++) ctx.fillRect(x + 2 + rand() * 9, rand() * h, 0.9, 20 + rand() * 40); }
  // Loops of armoured cable hung from the ceiling rail.
  for (let u = 0; u < w - 2 * FT; u += 2 * FT) {
    for (const d of [24, 38]) {
      ctx.beginPath(); ctx.moveTo(u, 9); ctx.quadraticCurveTo(u + FT * 1.3, d + (u ? 0 : 17), u + 2 * FT, 9);
      ctx.strokeStyle = '#160f0b'; ctx.lineWidth = 4; ctx.stroke();
      ctx.strokeStyle = '#76644f'; ctx.lineWidth = 1.25; ctx.stroke();
    }
  }
  // Heavy channel uprights, with the pipe held clear of the masonry.
  for (let x = 2 * FT; x < w - 18; x += 2 * FT) {
    ctx.fillStyle = '#190f0a69'; ctx.fillRect(x - 4, 0, 15, y);
    ctx.fillStyle = '#202827'; ctx.fillRect(x - 5, 0, 10, y - 4);
    ctx.fillStyle = '#56635e'; ctx.fillRect(x - 4, 0, 6, y - 5);
    ctx.fillStyle = '#afaa85'; ctx.fillRect(x - 4, 0, 1.3, y - 5);
    for (const v of [27, y - 16]) rivet(ctx, x - 1, v, 2.1, '#c2ae84');
  }
  ctx.fillStyle = '#160a0788'; ctx.fillRect(0, 14, w, 8);
  ctx.fillStyle = '#2a1408'; ctx.fillRect(0, 9, w, 9); ctx.fillStyle = down(ctx, 10, 17, '#f0a678', '#b05a33', '#5f2814'); ctx.fillRect(0, 10, w, 7); for (let x = 46; x < w; x += 128) { ctx.fillStyle = '#2b3132'; ctx.fillRect(x, 6, 7, 15); ctx.fillStyle = '#8f9a9a'; ctx.fillRect(x + 1, 7, 2, 13); }
}

/** WORKSHOP, in enamel, its middle at (x, y). */
function sign(ctx: Ctx, x: number, y: number) {
  const w = 92, h = 27, l = x - w / 2, t = y - h / 2; ctx.fillStyle = 'rgba(20,8,0,.5)'; rounded(ctx, l + 2, t + 3, w, h, 5); ctx.fill(); ctx.fillStyle = down(ctx, t, t + h, '#f4dc98', BRASS, '#7a571f'); rounded(ctx, l, t, w, h, 5); ctx.fill(); ctx.fillStyle = down(ctx, t, t + h, '#3f8474', '#1f4d45'); rounded(ctx, l + 2.4, t + 2.4, w - 4.8, h - 4.8, 3.4); ctx.fill();
  ctx.fillStyle = '#fbecb938'; ctx.fillRect(l + 4, t + 3, w - 8, 2);
  for (const u of [l + 5, l + w - 5]) for (const v of [t + 5, t + h - 5]) rivet(ctx, u, v, 1.45, '#ffe9a2');
  trefoil(ctx, l + 14, y, 6.6, '#f0b41f'); text(ctx, 'WORKSHOP', x + 8.5, y + 1, 14, '#fff5d8');
}
