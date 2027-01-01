import type { BunkerScene } from '../BunkerScene';
import { el } from '../homes/sheet';
import { iso } from '../iso';
import { dress, picture } from './recipes';
import type { Salvaged } from './things';

// A few words over his head, for him alone: what he has just picked up, planted or been paid.
const LASTS = 2.1;
export class Says {
  /** Something is being said: the tag and the prompt of what it's about make way. */
  get on() { return this.t > 0; }
  private el = el('div', 'salvaged'); private t = 0;
  constructor(private scene: BunkerScene) { dress(); this.el.hidden = true; this.el.setAttribute('role', 'status'); scene.hud.append(this.el); }
  say(words: string, what?: Salvaged) { this.el.replaceChildren(...(what ? [picture(what, 40)] : []), el('span', '', words)); this.el.hidden = false; this.t = LASTS; this.place(); }
  private place() { const { scene } = this, cam = scene.cameras.main, p = iso(scene.here.x, scene.here.y); this.el.style.left = `${(p.x - cam.worldView.x) * cam.zoom}px`; this.el.style.top = `${(p.y - 196 - cam.worldView.y) * cam.zoom}px`; this.el.style.opacity = String(Math.min(1, this.t / 0.35)); }
  update(dt: number) { if (this.t <= 0) return; this.t -= dt; if (this.t <= 0) this.el.hidden = true; else this.place(); }
}
