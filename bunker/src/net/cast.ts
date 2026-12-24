import Phaser from 'phaser';
import type { Look, Npc, StaffId } from '../../../world/protocol';
import type { BunkerScene } from '../BunkerScene';
import { buildCast, compose, DORIS, outline, PITCH, TURNS } from '../cast';
import { canvas, KEEP } from '../draw';
import { DIRS, type Dweller } from '../dweller';
import { paceOf } from '../employee';
import { iso } from '../iso';
import { placeSpeech } from '../screen';
import { shift } from '../shift';
import { renderBy } from '../toon';
import type { Outfit, Wardrobe } from './crew';
import type { Layers } from './layers';
import type { Desk } from './seam';
import type { Session } from './session';
import { DELAY, type Shown } from './timeline';

// The staff and Doris, drawn where the world says they are, and what passes between them and
// the player. They live on the server: nothing here moves anybody or decides anything.

type Point = { x: number; y: number };
export const STAFF: readonly StaffId[] = ['bea', 'len', 'kit']; // as in src/shift.ts
const FADE = 0.12;       // s to come and go
const ALOUD = 3000;      // ms: as long as they stand still for it (src/community.ts, src/doris.ts)
const ANSWERED = 5000;   // and for an answer (src/shift.ts)

/** What is said in the room, shown as the picture gets there: once, and never again. */
export class Air {
  private lines = new Map<string, { line: string; from: number; until: number }>();
  private emotes = new Map<string, { emote: 'rad' | 'bang' | 'heart'; from: number }>();
  constructor(private now: () => number, private where: (id: string) => Point | undefined) {}

  say(id: Npc, line: string) {
    const from = this.now() + DELAY * 1000, at = this.where(id);
    // The answer to a line ends it: one of them speaks at a time.
    for (const [other, l] of this.lines) { const p = this.where(other); if (at && p && Math.hypot(p.x - at.x, p.y - at.y) < 3) l.until = Math.min(l.until, from); }
    this.lines.set(id, { line, from, until: from + ALOUD });
  }
  show(id: string, emote: 'rad' | 'bang' | 'heart') { this.emotes.set(id, { emote, from: this.now() + DELAY * 1000 }); }
  line(id: string) { const l = this.lines.get(id), now = this.now(); return l && now >= l.from && now < l.until ? l.line : ''; }
  emote(id: string) {
    const e = this.emotes.get(id), now = this.now();
    if (!e || now < e.from) return undefined;
    this.emotes.delete(id);
    return now < e.from + 1000 ? e.emote : undefined;
  }
  /** Another room, or a new line to the world. */
  clear() { this.lines.clear(); this.emotes.clear(); }
}

/** The reception bell, and whether Doris is there to need it. */
export class SharedDesk implements Desk {
  home: boolean | undefined;
  people: () => Iterable<Point> = () => [];
  private says = '';
  private until = 0;
  private turn = 0;
  constructor(private session: Session, private now: () => number) {}

  get prompt() { return this.now() < this.until ? this.says : 'E · Ring for Doris'; }
  private tell(says: string, ms: number) { this.says = says; this.until = this.now() + ms; }
  ring(heard: () => void) {
    if (this.now() < this.until) return;
    const turn = ++this.turn, mine = () => turn === this.turn;
    this.tell('', 10_000);
    this.session.ring().then((called) => {
      if (!mine()) return;
      if (called) { heard(); this.tell('Doris is on her way', 90_000); } else this.tell('Doris has been called', 5000);
    }, (e: Error) => { if (mine()) this.tell(e.message === 'busy' ? 'Doris is busy. Please wait.' : '', e.message === 'busy' ? 3000 : 0); });
  }
  /** She's back, he's left the room, or the line went. */
  clear() { this.turn++; this.until = 0; }
  see(home: boolean | undefined) { if (home && !this.home) this.clear(); this.home = home; }
  visitor(me: Point) {
    const far = (p: Point) => Math.hypot(p.x - 3.42, p.y - 8.4);
    let best = me;
    for (const p of this.people()) if (far(p) < far(best)) best = p;
    return best;
  }
}

/** A speech bubble over somebody. */
class Bubble {
  private el = document.createElement('div');
  constructor(private scene: BunkerScene) { this.el.className = 'speech'; this.el.hidden = true; scene.hud.append(this.el); }
  hide() { this.el.hidden = true; }
  show(text: string, at: Point, up: number, me: Point) {
    const { el, scene } = this;
    el.hidden = !text;
    if (!text) return;
    if (el.textContent !== text) el.textContent = text;
    const { worldView, zoom } = scene.cameras.main, x = (at.x - worldView.x) * zoom, mine = (iso(me.x, me.y).x - worldView.x) * zoom;
    // Pointing away from the player, where it fits on either side.
    const margin = 250 + 32, left = x >= margin && x <= innerWidth - margin ? mine > x : x > innerWidth / 2;
    el.classList.toggle('left', left);
    placeSpeech(el, x + (left ? -24 : 24), (at.y - worldView.y - up) * zoom);
  }
}

/** Bea, Len or Kit. Made once for a room and kept while it's open, there or not. */
export class Colleague {
  at?: Point;                       // on screen
  private outfit: Outfit;
  private actor?: Dweller;
  private bubble: Bubble;
  private shown = 0;
  private busy = false;
  private asking = false;
  private refused = 0;
  private answer = { text: '', until: 0 };
  private going?: { aim: Point; next: number; told: boolean };
  private readonly profile;
  private readonly first: string;

  constructor(private scene: BunkerScene, private wardrobe: Wardrobe, private session: Session, private id: StaffId) {
    this.profile = shift[STAFF.indexOf(id)].profile;
    this.first = this.profile.name.split(' ')[0];
    this.outfit = wardrobe.take(scene, this.profile.traits as Look, true);
    this.bubble = new Bubble(scene);
  }

  get ready() { return !!this.actor; }
  dress() {
    const d = this.actor = this.wardrobe.dress(this.scene, this.outfit);
    if (!d) return;
    for (const s of [...d.sprites, d.shadow, d.bubble]) this.scene.flat(s);
    d.setScale(98 / d.heightAt(1)); // as src/lobbyCrew.ts draws them
    d.pace = shift[STAFF.indexOf(this.id)].speed / (3.4 * paceOf(this.profile));
    this.visible(false);
    this.scene.interact.add({
      name: this.profile.name, kind: 'character', shapes: [d.body, d.head!],
      available: () => !!this.at && d.body.visible && this.session.actors.has(this.id),
      // Where the world has them now, which is what it will judge by.
      spot: () => this.now() ?? this.at!, reach: 1.35, standOff: 1.05,
      tagAt: () => ({ x: d.body.x, y: d.body.y + 12 }),
      prompt: () => this.asking || performance.now() < this.answer.until + 1000 ? ''
        : this.busy || performance.now() < this.refused ? `${this.first} is busy` : `E · Talk to ${this.first}`,
      use: () => this.talk(),
    });
  }
  private now(): Point | undefined { return this.session.actors.get(this.id); }

  private talk() {
    if (this.asking || this.busy) return;
    this.asking = true;
    this.going = undefined;
    this.session.talk(this.id).then((line) => { this.answer = { text: `${this.profile.job} · “${line}”`, until: performance.now() + ANSWERED }; },
      (e: Error) => { if (e.message === 'busy') this.refused = performance.now() + 1500; }).finally(() => { this.asking = false; });
  }

  /** He's on his way over: they wait for him, if the world agrees, and he follows if they don't. */
  private meet(me: Point) {
    const p = this.now(), t = performance.now(), body = this.actor!.body;
    if (!p || !this.scene.interact.approaching(body)) {
      if (this.going?.told) this.session.approach(null);
      this.going = undefined;
      return;
    }
    const g = this.going ??= { aim: { x: p.x, y: p.y }, next: 0, told: false };
    if (!g.told && !this.busy && Math.hypot(p.x - me.x, p.y - me.y) < 2.6) { g.told = true; this.session.approach(this.id); }
    if (t < g.next || Math.hypot(p.x - g.aim.x, p.y - g.aim.y) < 0.4) return;
    g.aim = { x: p.x, y: p.y }; g.next = t + 250;
    this.scene.interact.follow(body);
  }

  update(dt: number, w: Shown | undefined, me: Point, air: Air, layers: Layers) {
    if (w) this.at = { x: w.x, y: w.y };
    const d = this.actor, emote = air.emote(this.id);
    if (!d) { if (!w) this.at = undefined; return; }
    this.shown = Phaser.Math.Clamp(this.shown + (w ? dt : -dt) / FADE, 0, 1);
    this.busy = !!w?.busy;
    if (!this.shown || !this.at) { this.hide(); return; }
    this.visible(true);
    if (w) { d.facing = w.facing; d.walking = w.moving; if (emote) d.emote(emote); }
    const s = iso(this.at.x, this.at.y);
    d.place(s.x, s.y, layers.take(this.at.x + this.at.y));
    d.update(dt);
    for (const o of d.sprites) o.setAlpha(this.shown);
    d.shadow.setAlpha(0.81 * this.shown);
    this.meet(me);
    this.bubble.show(!w ? '' : performance.now() < this.answer.until ? this.answer.text : air.line(this.id), s, 72, me);
  }

  private visible(on: boolean) {
    const d = this.actor!;
    d.body.setVisible(on); d.head?.setVisible(on); d.shadow.setVisible(on);
    if (!on) { d.badge.setVisible(false); d.bubble.setVisible(false); }
  }
  /** Not here, or nobody is looking. An answer isn't kept for when he's back. */
  hide() {
    this.at = undefined; this.shown = 0; this.going = undefined; this.answer = { text: '', until: 0 };
    this.bubble.hide();
    if (this.actor) this.visible(false);
  }
  /** The room is closing for good. */
  destroy() { this.wardrobe.leave(this.outfit); }
}

const SHEET = 'shared-doris', STAND = 'shared-doris-stand', W = 104, H = 184, COLUMNS = 19, ROWS = 11, FRAMES = 25;
const SOON = 1500;      // ms for her picture to come, before one is made here
const BACK = { N: Math.PI, NE: 0.75 * Math.PI, NW: -0.75 * Math.PI } as Partial<Record<(typeof DIRS)[number], number>>;
/** Doris's walk. Until its picture comes, if it ever does, she's put together here from what
 * she's made of at her desk: a line that stalls must not make her invisible. */
export class DorisSheet {
  private asked?: BunkerScene;
  private from?: number;
  private failed = false;
  private came?: number;
  private work?: Generator<void, void>;
  constructor(private now: () => number = () => performance.now()) {}

  /** The one to draw her with. */
  key = SHEET;

  ready(scene: BunkerScene) {
    const { textures } = scene, now = this.now();
    if (textures.exists(SHEET)) {
      this.key = SHEET; this.work = undefined;
      // The one made here has done its work. (Not at once: something may still be drawn with it.)
      if (textures.exists(STAND) && now - (this.came ??= now) > 1000) { KEEP.delete(STAND); textures.remove(STAND); }
      return true;
    }
    if (this.asked !== scene && !this.failed) {
      this.asked = scene; this.from ??= now;
      KEEP.add(SHEET);
      scene.load.on('loaderror', (f: { key: string }) => { if (f.key === SHEET) this.failed = true; });
      scene.load.spritesheet(SHEET, 'sprites/doris-walk.webp', { frameWidth: W, frameHeight: H });
      scene.load.start();
      return textures.exists(STAND);
    }
    if (textures.exists(STAND)) { this.key = STAND; return true; }
    if (!this.failed && now - this.from! < SOON) return false;
    this.work ??= this.stand(scene);
    if (!this.work.next().done) return false;
    this.work = undefined;
    if (!textures.exists(STAND)) return false;
    this.key = STAND;
    return true;
  }
  /** Drawn out of sight, a direction at a time, whatever room he goes to meanwhile. It becomes a
   * picture of the game only once it's whole: `ready` goes by that. */
  private *stand(scene: BunkerScene): Generator<void, void> {
    const { textures } = scene, b = yield* buildCast(scene, DORIS), k = 0.5 * W / 76, x = W / 2, feet = H * 236 / 268;
    const { c, ctx } = canvas(W * COLUMNS, H * ROWS), picture = (key: string) => textures.getFrame(key, 0).source.image as CanvasImageSource;
    const body = picture(b.bodyKey), head = picture(`${b.name}-head`), all = DIRS.length * FRAMES;
    // At her desk nobody sees her back: that's drawn here, down to the belt. Skirt and shoes are the same from behind.
    const skirt = b.bodyKey === 'doris-desk', belt = 59; // dots above the floor
    const bw = 128, bh = 240, feetY = 232, backs: Partial<Record<string, [CanvasImageSource, CanvasImageSource]>> = {};
    const still = { arms: 'rest', blink: false } as const, pic = (px: Uint8ClampedArray, w: number, h: number) => { const p = canvas(w, h); p.ctx.putImageData(new ImageData(px, w, h), 0, 0); return p.c; };
    for (const dir of DIRS) {
      const yaw = BACK[dir];
      if (yaw === undefined) continue;
      let back = yield* renderBy(compose(DORIS, 'body', still).filter((s) => !skirt || s.c[1] !== 28), yaw, bw, bh, feetY, PITCH);
      if (!skirt) back = outline(back, bw, bh);
      else for (let i = 0; i < back.length; i++) if (i % 4 !== 3) back[i] *= 0.86; /* as dark as her picture */ else if (i >= (feetY - belt) * bw * 4) back[i] = 0;
      yield;
      backs[dir] = [pic(back, bw, bh), pic(yield* renderBy(compose(DORIS, 'head', still), yaw, b.hw, b.hh, b.neckY, PITCH), b.hw, b.hh)];
      yield;
    }
    for (let i = 0; i < all; i++) {
      const cx = (i % COLUMNS) * W, cy = Math.floor(i / COLUMNS) * H, dir = DIRS[Math.floor(i / FRAMES)], step = i % FRAMES, back = backs[dir];
      const lift = step ? 2 * Math.abs(Math.sin((step / 24) * Math.PI * 2)) : 0;
      const turn = dir.includes('W') ? 0 : dir.includes('E') ? TURNS.length - 1 : 3;
      const put = (from: CanvasImageSource, n: number, w: number, h: number, left: number, top: number) => ctx.drawImage(from, n * w, 0, w, h, cx + left, cy + top - lift, w * k, h * k);
      ctx.save(); ctx.beginPath(); ctx.rect(cx, cy, W, H); ctx.clip();
      if (back) {
        if (skirt) { const from = b.feetY - belt - 2, h = b.bh - from; ctx.drawImage(body, 0, from, b.bw, h, cx + x - (b.bw / 2) * k, cy + feet - (b.feetY - from) * k - lift, b.bw * k, h * k); }
        put(back[0], 0, bw, bh, x - (bw / 2) * k, feet - feetY * k);
      } else put(body, 0, b.bw, b.bh, x - (b.bw / 2) * k, feet - b.feetY * k);
      put(back ? back[1] : head, back ? 0 : turn * 2, b.hw, b.hh, x + (b.neck.x - b.bw / 2 - b.hw / 2) * k, feet - (b.feetY - b.neck.y + b.neckY) * k);
      ctx.restore();
      if (step === FRAMES - 1) yield;
    }
    if (textures.exists(STAND) || textures.exists(SHEET)) return;
    KEEP.add(STAND);
    const tex = textures.addCanvas(STAND, c)!; // (and to the graphics card, all of it)
    for (let i = 0; i < all; i++) tex.add(i, 0, (i % COLUMNS) * W, Math.floor(i / COLUMNS) * H, W, H);
  }
}

const COUNTER = { x: 4.75, y: 8.4 }; // where a visitor stands
/** Doris away from her desk: src/dorisView.ts draws the solo game's the same way. */
export class Walker {
  at?: Point;
  private sprite;
  private shadow;
  private bubble: Bubble;
  private far = 0;
  private going?: { aim: Point; next: number; told: boolean };
  private wanted = 0;
  private readonly entry;

  constructor(private scene: BunkerScene, private session: Session, key: string) {
    const sprite = this.sprite = scene.add.sprite(0, 0, key, 0).setOrigin(0.5, 236 / 268).setScale(76 / 104, 134 / 184).setPipeline('Light2D');
    this.shadow = scene.add.image(0, 0, 'glow').setTint(0x100b08).setAlpha(0.72).setScale(0.22, 0.105).setDepth(-8400);
    scene.flat(this.sprite); scene.flat(this.shadow);
    this.bubble = new Bubble(scene);
    this.hide();
    // Away from her desk she can be talked to as well, as in the solo game (src/dorisView.ts).
    this.entry = scene.interact.add({
      name: 'Doris', kind: 'character', shapes: [sprite],
      available: () => sprite.visible && !!this.now(),
      spot: () => (this.behind ? COUNTER : this.now() ?? this.at!), reach: 1.4, standOff: 0.92,
      tagAt: () => ({ x: sprite.x, y: sprite.y + 12 }),
      prompt: () => 'E · Talk to Doris',
      use: () => {
        this.going = undefined;
        // Behind the desk, and still too far along it: he goes to the counter, and has a moment for her to come by.
        const p = this.now(), { here } = scene as unknown as { here: Point };
        if (p && this.behind && Math.hypot(p.x - here.x, p.y - here.y) > 2.8) { this.wanted = performance.now() + 8000; scene.walkTo(COUNTER); } else session.doris.request();
      },
    });
  }
  private now(): Point | undefined { return this.session.actors.get('doris'); }
  private get behind() { const p = this.now(); return this.scene.room.id === 'lobby' && !!p && p.x > 1.8 && p.x < 3.6 && p.y > 6.6; }
  /** He's on his way over: she waits for him, if the world agrees, and he follows if not. */
  private meet(me: Point) {
    const p = this.now(), t = performance.now();
    if (this.wanted) {
      // Out from behind it: after her, as if he'd clicked her now.
      if (p && !this.behind) { this.wanted = 0; this.scene.interact['activate'](this.entry); }
      else if (!p || t > this.wanted || Math.hypot(COUNTER.x - me.x, COUNTER.y - me.y) > 2) this.wanted = 0;
      else if (Math.hypot(p.x - me.x, p.y - me.y) <= 2.8) { this.wanted = 0; this.session.doris.request(); }
      return;
    }
    if (!p || !this.scene.interact.approaching(this.sprite)) { if (this.going?.told) this.session.approach(null); this.going = undefined; return; }
    const g = this.going ??= { aim: { x: p.x, y: p.y }, next: 0, told: false };
    if (!g.told && Math.hypot(p.x - me.x, p.y - me.y) < 2.6) { g.told = true; this.session.approach('doris'); }
    if (t < g.next || Math.hypot(p.x - g.aim.x, p.y - g.aim.y) < 0.4) return;
    g.aim = { x: p.x, y: p.y }; g.next = t + 250;
    this.scene.interact.follow(this.sprite);
  }
  hide() { this.at = undefined; this.going = undefined; this.wanted = 0; this.sprite.setVisible(false); this.shadow.setVisible(false); this.bubble.hide(); }

  show(w: Shown, line: string, me: Point, layers: Layers, key: string) {
    const { scene } = this, s = iso(w.x, w.y);
    this.far = w.moving ? this.far + (this.at ? Math.hypot(w.x - this.at.x, w.y - this.at.y) : 0) : 0;
    this.at = { x: w.x, y: w.y };
    // Behind the desk, as far as src/doris.ts has it, she's drawn behind all of it.
    const behind = scene.room.id === 'lobby' && w.x > 1.8 && w.x < 3.6 && w.y > 6.6;
    if (this.sprite.texture.key !== key) this.sprite.setTexture(key, 0); // (the real one has come)
    this.sprite.setVisible(true).setPosition(s.x, s.y).setDepth(layers.take(behind ? 10.5 : w.x + w.y))
      .setFrame(DIRS.indexOf(w.facing) * FRAMES + (w.moving ? 1 + (Math.floor(this.far * 16) % 24) : 0));
    this.shadow.setVisible(true).setPosition(s.x, s.y);
    this.meet(me);
    this.bubble.show(line, s, 86, me);
  }
}
