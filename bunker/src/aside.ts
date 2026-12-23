import { iso } from './iso';
import { placeSpeech } from './screen';
import type { BunkerScene } from './BunkerScene';

/** One speech bubble for a room's small things (a jar, a sign, two bottles): it says a line
 * where it's asked to, stays a few seconds and goes. The room calls `update` every frame. */
export class Aside {
  private el = document.createElement('div');
  private left = 0;
  private who = '';
  private at = { x: 0, y: 0 };

  constructor(private scene: BunkerScene) {
    this.el.className = 'speech'; this.el.hidden = true;
    scene.hud.append(this.el);
  }

  /** Whether it's speaking for this thing now (its tag and prompt make way: `quiet` in src/interact.ts). */
  speaks(who: string) { return this.left > 0 && this.who === who; }

  /** `who` says it, `up` px above the floor at a point (tiles). */
  say(who: string, line: string, gx: number, gy: number, up: number) {
    const p = iso(gx, gy);
    this.who = who;
    this.at = { x: p.x, y: p.y - up };
    this.el.textContent = line; this.el.hidden = false;
    this.left = 3 + line.length * 0.035;
  }

  update(dt: number) {
    if (this.left <= 0) return;
    this.left -= dt;
    if (this.left <= 0) { this.el.hidden = true; return; }
    const cam = this.scene.cameras.main, wv = cam.worldView, z = cam.zoom;
    placeSpeech(this.el, (this.at.x - wv.x) * z, (this.at.y - wv.y) * z);
  }
}
