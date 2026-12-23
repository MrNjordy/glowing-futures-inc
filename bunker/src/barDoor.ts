import { fineCanvas } from './fine';
import { stone } from './barAudio';
import Phaser from 'phaser';
import type { BunkerScene } from './BunkerScene';
import { Aside } from './aside';
import { noteVisit, secret } from './barSecret';
import { canvas, put } from './draw';
import { dot, line } from './mineThings';
import { slip } from './world';

// The rocks by the canary, in the Mine's corner. Light shows in a crack between them: three
// blinks. Knock three times, however fast or slow, and they open (src/bar.ts). They say they're
// rocks until then. Once he has been in, one knock will do. The pile itself is the Mine's own and goes back exactly as it was.

const AT = { x: 1.5, y: 1.6 }, SAYS = { gx: 0.6, gy: 0.6, up: 150 };
/** When the light shows, in seconds round its cycle, and for how long. */
const BLINKS = [0, 0.5, 1.0], LIT = 0.26, CYCLE = 4.5;
/** What they say to the first knocks; the next one opens them. */
const NO = ['“These are rocks.”', '“Still rocks.”'];
const OPEN = { eyes: 0.9, part: 1.1, in: 1.9, end: 3 };
const ease = (k: number) => { const q = Phaser.Math.Clamp(k, 0, 1); return q * q * (3 - 2 * q); };

export class BarDoor {
  private aside: Aside; private crack: Phaser.GameObjects.Image; private halo: Phaser.GameObjects.Image; private eyes: Phaser.GameObjects.Image; private hole: Phaser.GameObjects.Image;
  private halves: Phaser.GameObjects.Image[];
  private t = 2; private quiet = 0; private flash = 0; private bump = 0; private knocks = 0; private open = -1;
  private at: { x: number; y: number };

  constructor(private scene: BunkerScene, private pile: Phaser.GameObjects.Image) {
    this.aside = new Aside(scene); this.at = { x: pile.x, y: pile.y };
    const w = pile.width, h = pile.height, mid = w / 2, zig: [number, number][] = [[mid + 3, h * 0.36], [mid - 5, h * 0.46], [mid + 4, h * 0.55], [mid - 3, h * 0.66], [mid + 2, h * 0.76]];
    const layer = (key: string, draw: (ctx: CanvasRenderingContext2D) => void, d: number) => { const { c, ctx } = fineCanvas(w, h); draw(ctx); put(scene, key, c); return scene.add.image(pile.x, pile.y, key).setOrigin(0.5, 1).setDepth(pile.depth + d).setAlpha(0); };
    // Behind the stones as they part: the dark, and a warm light on the first steps down.
    this.hole = layer('barHole', (ctx) => { dot(ctx, mid, h * 0.66, 27, 44, '#080504'); for (let k = 0; k < 4; k++) { ctx.fillStyle = `rgba(255,${150 + k * 12},${110 + k * 20},${0.75 - k * 0.16})`; ctx.fillRect(mid - 17 + k * 2, h * 0.86 - k * 9, 34 - k * 4, 4); } }, -0.002);
    this.crack = layer('barCrack', (ctx) => { line(ctx, zig, 'rgba(255,96,176,.45)', 7); line(ctx, zig, '#ff86c4', 3.4); line(ctx, zig, '#ffe6f4', 1.3); }, 0.002);
    this.eyes = layer('barEyes', (ctx) => { ctx.fillStyle = '#0a0605'; ctx.fillRect(mid - 19, h * 0.5 - 8, 38, 16); ctx.strokeStyle = '#6a5a4a'; ctx.lineWidth = 2; ctx.strokeRect(mid - 19, h * 0.5 - 8, 38, 16); for (const s of [-1, 1]) { dot(ctx, mid + s * 8, h * 0.5, 5.4, 4.4, '#fff4dc'); dot(ctx, mid + s * 8 + 1, h * 0.5 + 0.6, 2.4, 2.8, '#22140c'); line(ctx, [[mid + s * 3, h * 0.5 - 6.4], [mid + s * 13, h * 0.5 - 5]], '#8a7a68', 2.4); } }, 0.003);
    this.halo = scene.add.image(pile.x, pile.y - h * 0.44, 'glow').setTint(0xff6ab4).setBlendMode(Phaser.BlendModes.ADD).setScale(0.3, 0.42).setDepth(pile.depth + 0.004).setAlpha(0);
    this.halves = [0, 1].map((k) => scene.add.image(pile.x, pile.y, pile.texture.key).setOrigin(0.5, 1).setPipeline('Light2D').setDepth(pile.depth).setCrop(k ? mid : 0, 0, mid, h).setVisible(false));
    scene.interact.add({
      name: 'Rocks', kind: 'object', shapes: [pile], reach: 0.8, spot: () => AT, available: () => this.open < 0, quiet: () => this.aside.speaks('rocks'),
      prompt: () => 'E · Knock', verb: () => 'Knock', use: () => this.knock(),
    });
  }

  private knock() {
    stone(); this.bump = 0.22; this.flash = 0.3; this.quiet = 2.2;
    if (secret.found || ++this.knocks > NO.length) this.begin(); else this.aside.say('rocks', NO[this.knocks - 1], SAYS.gx, SAYS.gy, SAYS.up);
  }
  private begin() { this.knocks = 0; this.open = 0; this.aside.say('rocks', secret.found ? '“Mind your head.”' : '“Fine. Mind your head.”', SAYS.gx, SAYS.gy, SAYS.up); }

  update(dt: number) {
    this.aside.update(dt);
    this.bump = Math.max(0, this.bump - dt); this.flash = Math.max(0, this.flash - dt);
    // He walked off before the third: they were only ever rocks.
    if (this.knocks && Math.hypot(this.scene.here.x - AT.x, this.scene.here.y - AT.y) > 2.2) this.knocks = 0;
    if ((this.quiet = Math.max(0, this.quiet - dt)) > 0) this.t = -0.4; else this.t = (this.t + dt) % CYCLE;
    if (this.open >= 0) this.opening(dt);
    const lit = this.open >= 0 ? 1 : this.flash > 0 ? 1 : BLINKS.some((b) => this.t >= b && this.t < b + LIT) ? 1 : 0.1;
    this.crack.setAlpha(lit * (this.open > OPEN.part ? 0 : 1)); this.halo.setAlpha(lit * 0.5);
    this.eyes.setAlpha(this.open >= 0 ? ease(this.open / 0.2) * (1 - ease((this.open - OPEN.eyes) / 0.2)) : 0);
    const x = this.at.x + (this.bump ? Math.sin(this.bump * 60) * 1.4 : 0); this.pile.setX(x); this.crack.setX(x);
  }

  private opening(dt: number) {
    const { x, y } = this.scene.here, near = Math.hypot(x - AT.x, y - AT.y) < 1.6, was = this.open;
    this.open += dt;
    // He walked off: they close again.
    if (!near && this.open < OPEN.in) this.open = OPEN.in + (OPEN.end - OPEN.in) * 0.5;
    if (near && was < OPEN.part && this.open >= OPEN.part) stone(true);
    if (near && was < OPEN.in && this.open >= OPEN.in) { noteVisit(); slip('bar'); }
    const apart = ease((this.open - OPEN.part) / 0.7) * (1 - ease((this.open - OPEN.in - 0.5) / 0.6));
    this.pile.setAlpha(apart ? 0.004 : 1); this.hole.setAlpha(apart);
    this.halves.forEach((p, k) => p.setVisible(apart > 0).setPosition(this.at.x + (k ? 1 : -1) * 15 * apart, this.at.y + 3 * apart));
    if (this.open >= OPEN.end) { this.open = -1; this.pile.setAlpha(1); this.hole.setAlpha(0); for (const p of this.halves) p.setVisible(false); }
  }
}
