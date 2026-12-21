import Phaser from 'phaser';
import type { FrameActor, Look } from '../../../world/protocol';
import { bodyKey } from '../appearance';
import type { BunkerScene } from '../BunkerScene';
import type { Door } from '../doors';
import { buildDweller, Dweller, paintUniform, preloadEmployee, readyHead } from '../dweller';
import type { Employee } from '../employee';
import { iso } from '../iso';
import type { Crew } from './seam';
import type { Session } from './session';
import type { Timeline } from './timeline';

// The others in the room, drawn where the world says they are. Nothing here decides
// anything: no staff, no Doris and no cat live in this page (they come in the next part).

type Point = { x: number; y: number };
const FADE = 0.12;        // s to go, and to come
const SPARE = 4;          // looks kept for when somebody comes back

/** A look, as the drawing code wants it. */
export const employee = (look: Look): Employee => ({ version: 1, id: 'visitor', name: '', job: '', traits: look as Employee['traits'] });

type Owner = { textures: Phaser.Textures.TextureManager; anims: Phaser.Animations.AnimationManager; events: Phaser.Events.EventEmitter; load: Phaser.Loader.LoaderPlugin; add: Phaser.GameObjects.GameObjectFactory };
type Outfit = { who: Employee; owner: Owner; worn: number; asked?: BunkerScene; painting?: Generator<void, void>; painted: boolean };

/** What people wear, drawn once however many wear it, and let go soon after nobody does:
 * a room can be open for hours with strangers coming and going. */
export class Wardrobe {
  private outfits = new Map<string, Outfit>();
  private missing = new Set<string>();             // sheets that wouldn't load
  private heard = new WeakSet<BunkerScene>();
  get size() { return this.outfits.size; }

  take(scene: BunkerScene, look: Look) {
    const key = Object.keys(look).sort().map((k) => look[k]).join('-');
    let o = this.outfits.get(key);
    // It owns its pictures itself, as a room would, so they can go without the room going.
    if (!o) o = { who: employee(look), worn: 0, painted: false, owner: { textures: scene.textures, anims: scene.anims, events: new Phaser.Events.EventEmitter(), load: scene.load, add: scene.add } };
    this.outfits.delete(key); this.outfits.set(key, o); // the last ones used are at the end
    o.worn++;
    return o;
  }
  leave(o: Outfit) {
    o.worn--;
    const spare = [...this.outfits].filter(([, q]) => !q.worn);
    for (const [key, q] of spare.slice(0, Math.max(0, spare.length - SPARE))) { this.outfits.delete(key); q.owner.events.emit('shutdown'); }
  }

  /** A little of the work each time; the person once it's all done. */
  dress(scene: BunkerScene, o: Outfit): Dweller | undefined {
    const { who, owner } = o, as = owner as unknown as Phaser.Scene, body = bodyKey(who), has = (k: string) => owner.textures.exists(k);
    Object.assign(owner, { load: scene.load, add: scene.add });
    const failed = this.missing.has(body + '-material');
    if (!has(body) && !has(body + '-material') && !failed) {
      if (o.asked === scene) return undefined;
      o.asked = scene;
      if (!this.heard.has(scene)) { this.heard.add(scene); scene.load.on('loaderror', (f: { key: string }) => this.missing.add(f.key)); }
      preloadEmployee(as, who);
      scene.load.start();
      return undefined;
    }
    // (Also when the picture was there already, for somebody else: this keeps it for them too.)
    if (!o.painted) {
      if (!o.painting) { if (!failed) preloadEmployee(as, who); o.painting = this.paint(as, who, failed); }
      if (!o.painting.next().done) return undefined;
      o.painting = undefined; o.painted = true;
      return undefined;
    }
    const meta = this.pattern(as, who);
    return meta ? new Dweller(as, meta) : undefined;
  }
  /** Without the sheet he wears the plain suit; the face is still theirs. */
  private pattern(as: Phaser.Scene, who: Employee) {
    const meta = buildDweller(as, 'hybrid', who);
    return meta && (meta.employee ? meta : { ...meta, employee: who });
  }
  private *paint(as: Phaser.Scene, who: Employee, failed: boolean): Generator<void, void> {
    yield; // (its picture has only just come: that was enough for one frame)
    if (!failed) yield* paintUniform(as, who);
    yield;
    const meta = this.pattern(as, who);
    yield;
    if (meta) yield* readyHead(as, meta);
  }
}

class Guest {
  at: Point = { x: 0, y: 0 };
  private outfit: Outfit;
  private actor?: Dweller;
  private shown = 0;
  private going?: { t: number; to: Point };

  constructor(private scene: BunkerScene, private wardrobe: Wardrobe, look: Look) { this.outfit = wardrobe.take(scene, look); }

  get here() { return !this.going; }
  get gone() { return !!this.going && this.going.t >= FADE; }
  get ready() { return !!this.actor; }
  dress() {
    this.actor = this.wardrobe.dress(this.scene, this.outfit);
    if (!this.actor) return;
    for (const s of [...this.actor.sprites, this.actor.shadow, this.actor.bubble]) this.scene.flat(s);
    this.actor.setScale(88 * 1.12 / this.actor.heightAt(1)); // as BunkerScene draws the player
  }
  /** They've left the room: a last step the way they were heading, and out of sight. */
  leave(to: Point) { this.going = { t: 0, to }; }

  update(dt: number, timeline: Timeline, id: string) {
    const { actor: d, going } = this, w = timeline.where(id);
    if (going) {
      going.t += dt;
      const dx = going.to.x - this.at.x, dy = going.to.y - this.at.y, far = Math.hypot(dx, dy), k = far > 0.001 ? Math.min(1, 3.4 * dt / far) : 0;
      this.at = { x: this.at.x + dx * k, y: this.at.y + dy * k };
    } else if (w) {
      this.at = { x: w.x, y: w.y };
      if (d) { d.facing = w.facing; d.walking = w.moving; d.pace = w.speed ? Phaser.Math.Clamp(w.speed / 3.4, 0.35, 1.2) : 1; }
    }
    if (!d) return;
    this.shown = Phaser.Math.Clamp(this.shown + (going ? -dt : dt) / FADE, 0, 1);
    const s = iso(this.at.x, this.at.y);
    d.place(s.x, s.y, this.at.x + this.at.y);
    d.update(dt);
    for (const o of d.sprites) o.setAlpha(this.shown);
    d.shadow.setAlpha(0.81 * this.shown);
  }

  destroy() {
    if (this.actor) for (const s of [...this.actor.sprites, this.actor.shadow, this.actor.bubble]) s.destroy();
    this.actor = undefined;
    this.wardrobe.leave(this.outfit);
  }
}

const isHuman = (a: FrameActor): a is Extract<FrameActor, { kind: 'human' }> => a.kind === 'human';

export class SharedCrew implements Crew {
  readonly doris: Crew['doris'] = {};
  surfaceOpen = false;
  readonly guests = new Map<string, Guest>();
  private wired = false;

  constructor(private session: Session, private timeline: Timeline, private wardrobe: Wardrobe) {}

  hide() { for (const g of this.guests.values()) g.destroy(); this.guests.clear(); }

  near(door: Door) { for (const g of this.guests.values()) if (g.here && door.isNear(g.at)) return true; return false; }

  update(scene: BunkerScene, dt: number) {
    const { session, timeline } = this;
    if (!this.wired) { this.wired = true; scene.events.once('shutdown', () => this.hide()); }
    // The world has them in another room, or hasn't answered yet: nobody from the last one here.
    if (session.room !== scene.room.id || session.between) { this.hide(); return; }
    // The line is down, or has only just come back: everyone stands as they were.
    if (session.silent || !session.whole) return;
    let dressing = false;
    for (const [id, g] of this.guests) if (g.here && !session.actors.has(id)) g.leave(timeline.end(id) ?? g.at);
    for (const a of session.actors.values()) {
      if (!isHuman(a) || a.id === session.self) continue;
      let g = this.guests.get(a.id);
      if (!g) this.guests.set(a.id, g = new Guest(scene, this.wardrobe, a.look));
      if (!g.ready && !dressing) { dressing = true; g.dress(); }
    }
    for (const [id, g] of this.guests) {
      g.update(dt, timeline, id);
      if (g.gone) { g.destroy(); this.guests.delete(id); }
    }
  }
}
