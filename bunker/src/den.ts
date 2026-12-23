import { smallPrint } from './barPrint';
import { airCue } from './barAudio';
import Phaser from 'phaser';
import type { BunkerScene } from './BunkerScene';
import { Aside } from './aside';
import { CUSHION, DRAPE, JARS, LABEL, LANTERN, RULE, TANK, TRAY, paintCloths, paintCushion, paintDrape, paintJars, paintLabel, paintLantern, paintPillow, paintRule, paintSky, paintSwag, paintTank, paintTray } from './barThings';
import { DenMusic } from './barMusic';
import { decal } from './decor';
import { canvas, put, rng } from './draw';
import { HW, iso } from './iso';
import { type Vein, jaggedTop, lift, paintRock } from './mine';
import { line } from './mineThings';
import type { RoomContent } from './rooms';
import { U, type Ctx, layFloor, raiseWall } from './works';
import { slip } from './world';

// Behind the hats in Rock Bottom (src/barLife.ts), for regulars Mabel has vouched for: cushions, a
// curtain and a brass tank of what everybody down here misses. One puff, and for a few seconds the
// rock is sky. Then it's rock. One clock runs all of it, so it always ends as it began.

const W = 5, H = 4, WALL_H = 170;
const TANK_AT = { gx: 2.05, gy: 0.12 }, SEATS = [{ x: 0.75, y: 1.55, col: ['#8a4a9a', '#4a2458', '#b878c4'] }, { x: 4.1, y: 0.95, col: ['#c8703a', '#743a1a', '#eca468'] }, { x: 4.05, y: 2.7, col: ['#2f8478', '#184a44', '#64b8a8'] }];
const PUFF = { in: 1.1, sky: 2.2, out: 14, end: 16.5 }, SAYS = ['“That was a Tuesday. 1956.”', '“Hints of grass. Somebody’s barbecue.”', '“One puff each. You’ve had yours. Again.”', '“It’s mostly nostalgia. The rest is nitrogen.”'];
/** Where the painted sky shows between the cloths, in px along the wall. */
const VIEW: [number, number] = [128, 236];
const TEA = { x: 2.65, y: 2.65 }, LAMPS = [[1.0, 1.0, 138, '#ff9a4a', 0xff9a4a], [3.66, 0.84, 142, '#e86aa0', 0xe86aa0], [0.15, 1.95, 128, '#ffc85a', 0xffc85a]] as const;
type Pic = Phaser.GameObjects.Image;
const ease = (k: number) => { const q = Phaser.Math.Clamp(k, 0, 1); return q * q * (3 - 2 * q); };

export class Den implements RoomContent {
  private aside!: Aside; private scene!: BunkerScene; private t = -1; private said = 0;
  private sky: Pic[] = []; private haze!: Pic; private eye!: Pic; private tank!: Pic; private hoses: Pic[] = []; private motes: { img: Pic; x: number; y: number; s: number }[] = []; private tankX = 0;
  private music = new DenMusic();
  private lanterns: Pic[] = []; private halos: Pic[] = []; private wisps: Pic[] = []; private steam = 9; private wispAt = { x: 0, y: 0 };
  private wait = 5; private burp = -1; private bubble!: Pic;

  *build(scene: BunkerScene): Generator<void, void> {
    this.scene = scene; this.aside = new Aside(scene); scene.events.once('shutdown', () => this.music.hush()); const rand = rng(173), lit = (i: Pic) => i.setPipeline('Light2D');
    layFloor(scene, 'denFloor', W, H, (ctx) => paintFloor(ctx, rng(3))); yield;
    const veins: Vein[] = [];
    raiseWall(scene, 'denWallNE', 'ne', W, WALL_H, (ctx, w, h) => { paintRock(ctx, w, h, rand, veins); jaggedTop(ctx, w, rand); lift(ctx); });
    raiseWall(scene, 'denWallNW', 'nw', H, WALL_H, (ctx, w, h) => { paintRock(ctx, w, h, rand, veins); jaggedTop(ctx, w, rand); lift(ctx); }); yield;
    // A stretch of sky somebody painted behind the tank, always there; the cloths part for it.
    raiseWall(scene, 'denMural', 'ne', W, WALL_H, (ctx, w, h) => { ctx.save(); ctx.beginPath(); ctx.rect(VIEW[0], 26, VIEW[1] - VIEW[0], h - 26); ctx.clip(); paintSky(ctx, w, h); ctx.restore(); ctx.globalCompositeOperation = 'source-atop'; for (let n = 0; n < 260; n++) { ctx.fillStyle = `rgba(90,74,60,${rand() * 0.16})`; ctx.fillRect(VIEW[0] + rand() * (VIEW[1] - VIEW[0]), rand() * h, 2 + rand() * 9, 1 + rand() * 4); } }, { depth: -4995, lit: false }).setTint(0xd8d2c8);
    // Cloths over the rock, so that it's a room and not a hole.
    raiseWall(scene, 'denClothNE', 'ne', W, WALL_H, (ctx, w, h) => paintCloths(ctx, w, h, 2, VIEW), { depth: -4990 }); raiseWall(scene, 'denClothNW', 'nw', H, WALL_H, (ctx, w, h) => paintCloths(ctx, w, h, 5), { depth: -4990 }); yield;
    // The sky, over the rock and under everything hung on it.
    this.sky = [raiseWall(scene, 'denSkyNE', 'ne', W, WALL_H, paintSky, { depth: -4980, lit: false }), raiseWall(scene, 'denSkyNW', 'nw', H, WALL_H, paintSky, { depth: -4980, lit: false })];
    raiseWall(scene, 'denSwagNE', 'ne', W, WALL_H, (ctx, w) => paintSwag(ctx, w), { depth: -4975 }); raiseWall(scene, 'denSwagNW', 'nw', H, WALL_H, (ctx, w) => paintSwag(ctx, w), { depth: -4975 }); yield;

    decal(scene, 'denDrape', 'nw', DRAPE.tiles, DRAPE.h, paintDrape); const drape = scene.onWall('denDrape', 'nw', 2.85, DRAPE.h / 2);
    scene.interact.add({ name: 'Curtain', kind: 'object', shapes: [drape], reach: 0.75, spot: () => ({ x: 0.9, y: 2.9 }), prompt: () => 'E · Back to the bar', verb: () => 'Leave', use: () => slip('bar', { x: 1.2, y: 4.4 }) });
    decal(scene, 'denRule', 'ne', RULE.tiles, RULE.h, paintRule); scene.onWall('denRule', 'ne', 3.95, 118);

    const k = paintTank(); put(scene, 'denTank', k.c); this.tank = scene.prop('denTank', TANK_AT.gx, TANK_AT.gy, TANK.w, TANK.h, { dy: TANK.pad }); this.tankX = this.tank.x;
    const px = (p: { x: number; y: number }) => ({ x: this.tank.x - k.c.width / 2 + p.x, y: this.tank.y - k.c.height + p.y }), eye = px(k.eye), tap = px(k.tap);
    this.eye = scene.add.image(eye.x, eye.y, 'glow').setTint(0x9fe6ff).setBlendMode(Phaser.BlendModes.ADD).setScale(0.13, 0.14).setDepth(this.tank.depth + 0.01);
    this.bubble = scene.add.image(eye.x, eye.y, 'mote').setDepth(this.tank.depth + 0.02).setScale(1).setAlpha(0);
    // (Before the cushions: sitting on one, E is for the air.)
    scene.interact.add({ name: 'Fresh air', kind: 'object', shapes: [this.tank], reach: 0.8, spot: () => (scene.sitting ? scene.here : { x: 2.5, y: 1.6 }), available: () => this.t < 0, quiet: () => this.aside.speaks('air'), prompt: () => 'E · One puff', verb: () => 'Puff', use: () => { this.t = 0; airCue('puff'); } });
    // Cushions, a hose to each.
    SEATS.forEach(({ x, y, col }, i) => {
      put(scene, 'denCushion' + i, paintCushion(col[0], col[1], col[2])); const f = iso(x, y), img = lit(scene.add.image(f.x, f.y + 20, 'denCushion' + i).setOrigin(0.5, 1).setDepth(x + y - 0.2));
      const to = { x: f.x + (x < 2 ? 24 : -26), y: f.y + 4 }, x0 = Math.min(tap.x, to.x) - 20, y0 = Math.min(tap.y, to.y) - 20, { c, ctx } = canvas(Math.abs(tap.x - to.x) + 40, Math.abs(tap.y - to.y) + 60);
      const pts = Array.from({ length: 25 }, (_, n) => { const u = n / 24; return [tap.x + (to.x - tap.x) * u - x0, tap.y + (to.y - tap.y) * u - y0 + Math.sin(u * Math.PI) * 26 + Math.sin(u * 11) * 3] as const; });
      line(ctx, pts.map(([a, b]) => [a + 2, b + 4] as const), 'rgba(0,0,0,.35)', 5); line(ctx, [...pts], '#5a2c1c', 5); line(ctx, [...pts], '#c88a4a', 2);
      line(ctx,pts.map(([a,b])=>[a,b-1] as const),'#fce295',.85);
      for(const k of [2,3,21,22]) {
        const [a,b]=pts[k], [u,v]=pts[k+1], len=Math.hypot(u-a,v-b)||1;
        const dx=3*(b-v)/len,dy=3*(u-a)/len;
        line(ctx,[[a-dx,b-dy],[a+dx,b+dy]],'#573018',2.8);
        line(ctx,[[a-dx,b-dy-1],[a+dx,b+dy-1]],'#eed383',1.4);
      }
      const [ex, ey] = pts[24]; line(ctx, [[ex, ey], [ex + (x < 2 ? -9 : 9), ey - 5]], '#f0c466', 5);
      put(scene, 'denHose' + i, c); this.hoses.push(lit(scene.add.image(x0, y0, 'denHose' + i).setOrigin(0, 0).setDepth(-8200)));
      const at = { x: x < 2 ? 1.5 : 3.3, y: y < 2 ? 1.6 : 2.7 }, face = x < 2 ? 'SE' as const : 'SW' as const;
      scene.addSeats('Cushion', [img], at, [{ x, y, z: CUSHION.seat, face, knees: x < 2 ? { x: 0.3, y: 0 } : { x: 0, y: 0.3 }, depth: x + y + 0.05, shins: x + y + 0.06 }]);
      scene.solids.push({ x0: x - 0.35, y0: y - 0.35, x1: x + 0.35, y1: y + 0.35 });
    });
    yield;

    // Pillows heaped in the corners, a tray for the tea, the cellar, and three lanterns.
    ([[0.35, 0.95, '#c8903a', '#fbe0a0', -0.3], [0.3, 1.95, '#2f7a80', '#a8e0d8', 0.35], [3.5, 0.35, '#8a3a6a', '#f0a8c8', 0.25], [4.65, 0.4, '#c86a3a', '#ffd8a0', -0.2], [4.7, 1.8, '#5a4a9a', '#c8b8f0', 0.4], [4.7, 3.4, '#b88a30', '#fff0b8', -0.35], [0.4, 0.4, '#8a3a4a', '#f0b8a0', 0.1]] as const).forEach(([x, y, a, b, turn], i) => { put(scene, 'denPillow' + i, paintPillow(a, b, turn)); const f = iso(x, y); lit(scene.add.image(f.x, f.y + 8, 'denPillow' + i).setOrigin(0.5, 1).setDepth(x + y - 0.4)); scene.solids.push({ x0: x - 0.2, y0: y - 0.2, x1: x + 0.2, y1: y + 0.2 }); });
    scene.solids.push({ x0: 4.4, y0: 2, x1: 5, y1: 3 }, { x0: 3.7, y0: 0, x1: 4.5, y1: 0.4 }); // (nor behind the cushions)
    put(scene, 'denTray', paintTray()); const tr = iso(TEA.x, TEA.y), tray = lit(scene.add.image(tr.x, tr.y + TRAY.h - 44, 'denTray').setOrigin(0.5, 1).setDepth(TEA.x + TEA.y)); scene.solids.push({ x0: TEA.x - 0.25, y0: TEA.y - 0.25, x1: TEA.x + 0.25, y1: TEA.y + 0.25 });
    let cups = 0; scene.interact.add({ name: 'Tea', kind: 'object', shapes: [tray], reach: 0.7, spot: () => ({ x: 2.5, y: 3.5 }), quiet: () => this.aside.speaks('tea'), prompt: () => 'E · Pour', verb: () => 'Pour', use: () => { this.steam = 0; airCue('tea'); this.aside.say('tea', ['Still warm. Nobody admits to making it.', 'The biscuits were a rumour.', 'It’s gravel tea. Mabel signed for it.'][cups++ % 3], TEA.x, TEA.y, 84); } });
    // The rug. Everybody down here is very attached to it.
    put(scene, 'denLabel', paintLabel()); const lb = iso(1.18, 2.86), label = lit(scene.add.image(lb.x, lb.y, 'denLabel').setOrigin((LABEL.h * HW / 100 + 2) / ((LABEL.w + LABEL.h) * HW / 100 + 4), 0).setDepth(-8300)); let asked = 0;
    scene.interact.add({ name: 'The rug', kind: 'object', shapes: [label], reach: 0.6, spot: () => ({ x: 1.5, y: 3.5 }), quiet: () => this.aside.speaks('rug'), prompt: () => 'E · Read', verb: () => 'Read', use: () => this.aside.say('rug', ['It’s holding the whole room together.', 'Somebody borrowed it once. They were asked, very calmly, to bring it back.', 'Please don’t spill anything on it. It’s been through enough.'][asked++ % 3], 1.8, 3, 40) });
    const jp = paintJars(); put(scene, 'denJars', jp.c); const ja = iso(0.32, 0), jars = lit(scene.add.image(ja.x, ja.y - 70, 'denJars').setOrigin((JARS.d * HW + JARS.pad) / jp.c.width, (JARS.tall + JARS.pad) / jp.c.height).setDepth(-4890)); let years = 0;
    scene.interact.add({ name: 'The cellar', kind: 'object', shapes: [jars], reach: 0.7, spot: () => ({ x: 1.5, y: 0.75 }), quiet: () => this.aside.speaks('jars'), prompt: () => 'E · Read', verb: () => 'Read', use: () => this.aside.say('jars', ['1956. A good year. The last one.', '1953: spring, with a dog in it.', 'Do not open. Do not even think of opening.'][years++ % 3], 1.05, 0, 130) });
    LAMPS.forEach(([x, y, up, col, tint], i) => { const f = iso(x, y); put(scene, 'denLantern' + i, paintLantern(col)); this.lanterns.push(scene.add.image(f.x, f.y - up - 104, 'denLantern' + i).setOrigin(0.5, 0).setDepth(4899)); this.halos.push(scene.add.image(f.x, f.y - up, 'glow').setTint(tint).setBlendMode(Phaser.BlendModes.ADD).setScale(0.42).setDepth(4900)); });
    for (let i = 0; i < 4; i++) this.wisps.push(scene.add.image(tr.x - 2, tr.y - 34, 'glow').setScale(0.05).setDepth(4600).setAlpha(0));
    this.wispAt = { x: tr.x + 4, y: tr.y - 32 }; yield;

    // What drifts about while it lasts: soft light, seeds.
    const mid = iso(W / 2, H / 2); this.haze = scene.add.image(mid.x, mid.y - 50, 'glow').setTint(0xffd8f2).setBlendMode(Phaser.BlendModes.ADD).setScale(1.9, 1.35).setDepth(4700).setAlpha(0);
    for (let i = 0; i < 26; i++) this.motes.push({ img: scene.add.image(0, 0, 'mote').setTint([0xffffff, 0xfff0b0, 0xc8ffe0][i % 3]).setDepth(4710).setAlpha(0), x: mid.x + (rand() - 0.5) * 460, y: mid.y - 160 + rand() * 260, s: 0.7 + rand() * 1.2 });
    const lamp = (gx: number, gy: number, col: number, r: number, i: number, a: number) => { const f = iso(gx, gy); scene.addLamp({ x: f.x, y: f.y - 90 }, f, col, { radius: r, intensity: i, pool: r / 260, poolAlpha: a, halo: false }); };
    lamp(2.4, 1.3, 0xffb060, 300, 1.1, 0.17); lamp(1.0, 1.6, 0xff9a4a, 260, 1.1, 0.18); lamp(4.0, 1.4, 0xff7a9a, 260, 1.05, 0.15); lamp(3.0, 3.1, 0xffb84a, 260, 0.6, 0.12);
    this.readPrint=smallPrint(scene,[
      [1.05,0,92,67,'1953   1954   1955   1956'],
      [3.95,0,118,90,'WHAT IS BREATHED HERE\nSTAYS HERE'],
      [2.45,.6,34,38,'FRESH AIR\nPRE-INCIDENT\nONE PUFF EACH'],
      [1.82,3.01,0,68,'THE RUG STAYS'],
    ]);
    this.pose(0);
  }

  get idle() { return this.t < 0 && this.burp < 0; }
  /** The tank burps now and then, by itself. */
  act(what: string) { if (what !== 'burp' || !this.idle) return false; this.burp = 0; airCue('burp'); return true; }

  update(dt: number, time: number) {
    this.aside.update(dt);
    if (this.idle && (this.wait -= dt) < 0) { this.act('burp'); this.wait = 9 + Math.random() * 7; }
    this.steam = Math.min(9, this.steam + dt);
    if (this.burp >= 0 && (this.burp += dt) > 1.6) this.burp = -1;
    if (this.t >= 0) {
      const was = this.t; this.t += dt; const past = (at: number) => was < at && this.t >= at;
      if (past(PUFF.in)) { airCue('release'); this.scene.me?.emote('heart'); }
      if (past(PUFF.out)) this.aside.say('air', SAYS[this.said++ % SAYS.length], 2.5, 0.5, 138);
      if (this.t >= PUFF.end) this.t = -1;
    }
    this.pose(time / 1000);
  }

  private readPrint?: () => void;
  private pose(time: number) {
    this.readPrint?.();
    this.lanterns.forEach((l, i) => { const a = Math.sin(time * 0.8 + i * 2) * 0.035; l.setRotation(a); this.halos[i].setPosition(l.x - Math.sin(a) * 104, l.y + 104).setAlpha(0.62 + 0.08 * Math.sin(time * 5.3 + i * 2.6) * Math.sin(time * 3.1 + i)); });
    this.wisps.forEach((w, i) => { const k = this.steam - i * 0.35, on = k > 0 && k < 1.8; w.setAlpha(on ? 0.5 * Math.sin((k / 1.8) * Math.PI) : 0); if (on) w.setPosition(this.wispAt.x + Math.sin(k * 3 + i) * 5, this.wispAt.y - k * 20).setScale(0.05 + k * 0.05); });
    const t = this.t, far = t < 0 ? 0 : ease((t - PUFF.in) / (PUFF.sky - PUFF.in)) * (1 - ease((t - PUFF.out) / (PUFF.end - PUFF.out))), draw = t >= 0 && t < PUFF.in ? Math.sin((t / PUFF.in) * Math.PI) : 0;
    this.music.update(far);
    for (const s of this.sky) s.setAlpha(far * 0.94);
    this.haze.setAlpha(far * 0.42); this.eye.setAlpha(0.35 + 0.1 * Math.sin(time * 2) + draw * 0.5);
    for (const [i, m] of this.motes.entries()) m.img.setPosition(m.x + Math.sin(time * 0.6 + i) * 26, m.y + Math.sin(time * 0.43 + i * 2.1) * 20).setScale(m.s).setAlpha(far * (0.55 + 0.35 * Math.sin(time * 1.4 + i)));
    const b = this.burp; this.tank.setX(this.tankX + (b >= 0 ? Math.sin(b * 38) * 1.6 * (1 - ease(b / 0.7)) : 0) + draw * Math.sin(time * 50) * 0.8);
    this.bubble.setPosition(this.eye.x, this.eye.y + 5 - (b >= 0 ? b * 7 : 0)).setAlpha(b >= 0 ? 1 - ease(b / 1.6) : 0);
    for (const h of this.hoses) h.setTint(draw > 0.3 ? 0xffffff : 0xe8d8c8);
  }
}

function paintFloor(ctx: Ctx, rand: () => number) {
  ctx.fillStyle = '#43362f'; ctx.fillRect(0, 0, W * U, H * U);
  for (let n = 0; n < 700; n++) { ctx.fillStyle = `rgba(${rand() < 0.5 ? '30,22,18' : '130,108,88'},.35)`; ctx.fillRect(rand() * W * U, rand() * H * U, 3, 2); }
  // Two rugs that weren't on the manifest either.
  const rug = (x: number, y: number, w: number, h: number, a: string, b: string) => { ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(x + 6, y + 6, w, h); ctx.fillStyle = a; ctx.fillRect(x, y, w, h); ctx.strokeStyle = '#e0b050'; ctx.lineWidth = 4; ctx.strokeRect(x + 12, y + 12, w - 24, h - 24); ctx.fillStyle = b; for (let u = x + 40; u < x + w - 24; u += 46) for (let v = y + 42; v < y + h - 24; v += 46) { ctx.beginPath(); ctx.moveTo(u, v - 13); ctx.lineTo(u + 13, v); ctx.lineTo(u, v + 13); ctx.lineTo(u - 13, v); ctx.fill(); } };
  rug(100, 125, 300, 205, '#5a1e38', '#b87848');
  for(const x of [100,400]) for(let y=126;y<329;y+=5)
    line(ctx,[[x,y],[x+(x===100?-1:1)*(6+y%4),y+1]],'#cea35e',1.9);
  for(const inset of [3,7,19,22]) {
    ctx.lineWidth=1.6; ctx.strokeStyle=inset%2?'#db9863':'#311324';
    ctx.strokeRect(100+inset,125+inset,300-2*inset,205-2*inset);
  }
  for(let x=140;x<376;x+=46) for(let y=167;y<306;y+=46) {
    line(ctx,[[x,y-8],[x+8,y],[x,y+8],[x-8,y],[x,y-8]],'#6c2b38',2.5);
    ctx.fillStyle='#ffe19a'; ctx.fillRect(x-2,y-2,4,4);
  }
  for(let y=128;y<329;y+=3) {
    ctx.fillStyle=y%2?'#ffc97212':'#23091d21'; ctx.fillRect(100,y,300,1);
  }
  const g = ctx.createLinearGradient(0, 0, 0, 80); g.addColorStop(0, 'rgba(8,5,8,.6)'); g.addColorStop(1, 'rgba(8,5,8,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W * U, 80);
}
