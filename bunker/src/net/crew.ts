import Phaser from 'phaser';
import type { FrameActor, Look, Rod } from '../../../world/protocol';
import { bodyKey } from '../appearance';
import type { BunkerScene } from '../BunkerScene';
import type { Door } from '../doors';
import { buildDweller, Dweller, paintUniform, preloadEmployee, readyHead } from '../dweller';
import type { Employee } from '../employee';
import { iso } from '../iso';
import type { Seat } from '../seats';
import { desk as DORIS_AT } from '../doris';
import { openChat } from '../dorisChat';
import { catKey, makeCat, placeCat, preloadCat } from '../isotope';
import { Aside } from './apart';
import { type Air, Colleague, DorisSheet, type SharedDesk, STAFF, Walker } from './cast';
import { Morale } from './morale';
import { Layers } from './layers';
import type { Crew } from './seam';
import type { Session } from './session';
import type { Timeline } from './timeline';

// Everyone else in the room, drawn where the world says they are. Nothing here decides
// anything: no staff, no Doris and no cat live in this page (src/net/cast.ts draws them).

type Point = { x: number; y: number };
const FADE = 0.12;        // s to go, and to come
const AGAIN = 4;          // s before the cat's picture is asked for once more
const SPARE = 4;          // looks kept for when somebody comes back

/** A look, as the drawing code wants it. */
export const employee = (look: Look): Employee => ({ version: 1, id: 'visitor', name: '', job: '', traits: look as Employee['traits'] });

type Owner = { textures: Phaser.Textures.TextureManager; anims: Phaser.Animations.AnimationManager; events: Phaser.Events.EventEmitter; load: Phaser.Loader.LoaderPlugin; add: Phaser.GameObjects.GameObjectFactory };
export type Outfit = { who: Employee; owner: Owner; worn: number; asked?: BunkerScene; painting?: Generator<void, void>; painted: boolean; kept?: boolean };

/** What people wear, drawn once however many wear it, and let go soon after nobody does:
 * a room can be open for hours with strangers coming and going. */
export class Wardrobe {
  private outfits = new Map<string, Outfit>();
  private missing = new Set<string>();             // sheets that wouldn't load
  private heard = new WeakSet<BunkerScene>();
  get size() { return this.outfits.size; }

  /** `keep`: for good, as the staff's are, who come and go all day. */
  take(scene: BunkerScene, look: Look, keep = false) {
    const key = Object.keys(look).sort().map((k) => look[k]).join('-');
    let o = this.outfits.get(key);
    // It owns its pictures itself, as a room would, so they can go without the room going.
    if (!o) o = { who: employee(look), worn: 0, painted: false, owner: { textures: scene.textures, anims: scene.anims, events: new Phaser.Events.EventEmitter(), load: scene.load, add: scene.add } };
    this.outfits.delete(key); this.outfits.set(key, o); // the last ones used are at the end
    o.worn++;
    if (keep && !o.kept) { o.kept = true; o.worn++; }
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
  at: Point = { x: 0, y: 0 };       // as the world has them
  drawn: Point = { x: 0, y: 0 };    // and a step aside from anybody on the same spot, or on their seat
  private aside = new Aside();
  private outfit: Outfit;
  private actor?: Dweller;
  private shown = 0;
  private going?: { t: number; to: Point };
  private seat?: Seat;
  rod?: { seat?: number; rod: Rod }; // fishing

  constructor(private scene: BunkerScene, private wardrobe: Wardrobe, look: Look) { this.outfit = wardrobe.take(scene, look); }

  get figure() { return this.actor; }
  get here() { return !this.going; }
  get gone() { return !!this.going && this.going.t >= FADE; }
  get ready() { return !!this.actor; }
  dress() {
    this.actor = this.wardrobe.dress(this.scene, this.outfit);
    if (!this.actor) return;
    for (const s of [...this.actor.sprites, this.actor.shadow, this.actor.bubble]) this.scene.flat(s);
    this.actor.onPart = (s) => this.scene.flat(s);
    this.actor.setScale(88 * 1.12 / this.actor.heightAt(1)); // as BunkerScene draws the player
  }
  /** They've left the room: a last step the way they were heading, and out of sight. */
  leave(to: Point) { this.going = { t: 0, to }; }

  update(dt: number, timeline: Timeline, id: string, layers: Layers, others: Iterable<readonly [string, Point]>, free: (p: Point) => boolean) {
    const { actor: d, going } = this, w = timeline.where(id);
    if (!going) this.seat = w?.seat === undefined ? undefined : this.scene.seatBy(w.seat); // (none yet: the room is still being made)
    this.rod = !going && w?.rod && !w.moving ? { seat: w.seat, rod: w.rod } : undefined;
    if (going) {
      going.t += dt;
      const dx = going.to.x - this.at.x, dy = going.to.y - this.at.y, far = Math.hypot(dx, dy), k = far > 0.001 ? Math.min(1, 3.4 * dt / far) : 0;
      this.at = { x: this.at.x + dx * k, y: this.at.y + dy * k };
    } else if (w) {
      this.at = { x: w.x, y: w.y };
      if (d) { d.facing = this.seat?.face ?? w.facing; d.walking = w.moving; d.pace = w.speed ? Phaser.Math.Clamp(w.speed / 3.4, 0.35, 1.2) : 1; }
    }
    // Sitting, he has a place to himself. On his feet he may have to step aside.
    this.drawn = this.seat ? { x: this.seat.x, y: this.seat.y } : this.aside.step(dt, this.at, others, free);
    if (!d) return;
    d.seat = this.seat;
    this.shown = Phaser.Math.Clamp(this.shown + (going ? -dt : dt) / FADE, 0, 1);
    const s = iso(this.drawn.x, this.drawn.y);
    d.place(s.x, s.y, layers.take(this.drawn.x + this.drawn.y));
    d.update(dt);
    for (const o of [...d.sprites, ...d.parts]) o.setAlpha(this.shown);
    d.shadow.setAlpha(0.81 * this.shown);
  }

  destroy() {
    this.actor?.getUp();
    if (this.actor) for (const s of [...this.actor.sprites, ...this.actor.parts, this.actor.shadow, this.actor.bubble]) s.destroy();
    this.actor = undefined;
    this.wardrobe.leave(this.outfit);
  }
}

const isHuman = (a: FrameActor): a is Extract<FrameActor, { kind: 'human' }> => a.kind === 'human';

export class SharedCrew implements Crew {
  readonly doris: Crew['doris'] = {};
  surfaceOpen = false;
  readonly guests = new Map<string, Guest>();
  readonly staff = new Map<string, Colleague>();
  walker?: Walker;                  // Doris, when she's not at her desk
  cat?: ReturnType<typeof makeCat>;
  private again = 0;
  private wired = false;
  private layers = new Layers();
  private morale?: Morale;
  private quiet = { self: '', ids: new Set<string>() };

  constructor(private session: Session, private timeline: Timeline, private wardrobe: Wardrobe, private air: Air, private desk: SharedDesk, private sheet: DorisSheet) {}

  hide() {
    this.morale?.destroy(); this.morale = undefined;
    for (const g of this.guests.values()) g.destroy();
    this.guests.clear();
    for (const c of this.staff.values()) c.hide();
    this.walker?.hide();
    this.cat?.setVisible(false);
    this.desk.see(undefined);
    this.doris.desk?.hide();
  }
  private close() {
    this.hide();
    for (const c of this.staff.values()) c.destroy();
    this.staff.clear();
    this.walker = this.cat = undefined;
  }

  near(door: Door) {
    for (const g of this.guests.values()) if (g.here && door.isNear(g.at)) return true;
    for (const c of this.staff.values()) if (c.at && door.isNear(c.at)) return true;
    return !!this.walker?.at && door.isNear(this.walker.at);
  }

  figureOf(scene: BunkerScene, id: string) { if (id === this.session.self) return scene.figure; const g = this.guests.get(id); return g?.here ? g.figure : undefined; }
  *anglers() { for (const [id, g] of this.guests) if (g.rod && g.ready) yield { id, at: g.at, ...g.rod }; }

  update(scene: BunkerScene, dt: number, me: Point) {
    const { session, timeline } = this;
    if (!this.wired) { this.wired = true; scene.events.once('shutdown', () => this.close()); if (scene.room.id === 'lobby') { scene.load.on('loaderror', (f: { key: string }) => { if (f.key === catKey) this.again = AGAIN; }); preloadCat(scene); scene.load.start(); } }
    // (Its picture didn't come: the server may have been starting again.)
    if (this.again > 0 && (this.again -= dt) <= 0) { preloadCat(scene); scene.load.start(); }
    // The world has them in another room, or hasn't answered yet: nobody from the last one here.
    if (session.room !== scene.room.id || session.between) { this.hide(); return; }
    // The line is down, or has only just come back: everyone stands as they were.
    if (session.silent || !session.whole) { this.morale?.destroy(); this.morale = undefined; return; }
    let dressing = false;
    const sat = scene.sat, mine = sat ? { x: sat.x, y: sat.y } : me; // where he is seen
    this.layers.start(sat ? sat.depth : me.x + me.y);
    for (const [id, g] of this.guests) if (g.here && !session.actors.has(id)) g.leave(timeline.end(id) ?? g.at);
    for (const a of session.actors.values()) {
      if (!isHuman(a) || a.id === session.self) continue;
      let g = this.guests.get(a.id);
      if (!g) this.guests.set(a.id, g = new Guest(scene, this.wardrobe, a.look));
      if (!g.ready && !dressing) { dressing = true; g.dress(); }
    }
    // In the same order every time, so two of them don't both make way: each does for the player and whoever is before them.
    const there: [string, Point][] = [['me', mine]], free = (p: Point) => !scene['collides'](p.x, p.y);
    for (const [id, g] of [...this.guests].sort(([a], [b]) => (a < b ? -1 : 1))) {
      g.update(dt, timeline, id, this.layers, there, free);
      if (g.here) there.push([id, g.drawn]);
      if (g.gone) { g.destroy(); this.guests.delete(id); }
    }
    for (const id of STAFF) {
      const w = timeline.where(id);
      let c = this.staff.get(id);
      if (!c && w) this.staff.set(id, c = new Colleague(scene, this.wardrobe, session, id));
      if (c && w && !c.ready && !dressing) { dressing = true; c.dress(); }
      c?.update(dt, w, me, this.air, this.layers);
    }
    // At her desk she's src/reception.ts's to draw; anywhere else, here. Never both.
    const d = timeline.where('doris'), lobby = scene.room.id === 'lobby', ready = this.sheet.ready(scene);
    if (lobby) { this.desk.people = () => [...this.guests.values()].filter((g) => g.here).map((g) => g.at); this.desk.see(!!d?.home); }
    if (d && !d.home && ready) (this.walker ??= new Walker(scene, session, this.sheet.key)).show(d, this.air.line('doris'), me, this.layers, this.sheet.key); else this.walker?.hide();
    // He has her time and no panel yet: just granted, or here again after a reload or from another tab.
    if (d && session.doris.bare) openChat(scene, session.doris.first, d.home ? DORIS_AT : { x: d.x, y: d.y });
    const cat = timeline.where('isotope');
    if (cat && scene.textures.exists(catKey)) placeCat(this.cat ??= makeCat(scene), { x: cat.x, y: cat.y, left: !!cat.left, frame: cat.frame ?? 0 });
    else this.cat?.setVisible(false);
    if (this.quiet.self !== session.self) this.quiet = { self: session.self, ids: new Set() };
    (this.morale ??= new Morale(scene, session, this.quiet.ids)).update(this.guests);
  }
}
