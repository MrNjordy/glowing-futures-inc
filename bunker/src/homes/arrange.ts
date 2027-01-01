import { isCrafted } from '../crafting/numbers';
import type Phaser from 'phaser';
import type { BunkerScene } from '../BunkerScene';
import type { Refusal } from '../../../world/protocol';
import { HW, grid, iso } from '../iso';
import { shared } from '../net/seam';
import { paint } from './art';
import { HUNG } from './goods';
import { type Box, MOST, type Point, type Standing, type Trouble, type Turn, boxOf, exchange, isPiece, layer, piece, sizeOf, trouble } from './pieces';
import { HANG, before } from './plan';
import { button, dress, el, icon } from './sheet';
import { type Item, type Stand, cornerOf, lookOf, picture, posterOf } from './stands';

// Arranging one's own room: the furniture moves instead of whoever lives there. A piece is dragged, by mouse or by thumb (then it hangs
// above the thumb, where it can be seen), half a tile at a time. The floor under it says whether it fits, by the same sums the world
// does (pieces.ts). Dropped on another piece, the two change places, if both fit; else it goes back where it was. The bar turns a piece,
// puts it away, and has whatever is put away, to be dragged in again. Everybody in the room sees every change as it is made.
// What hangs on a wall goes along the two at the back instead, all at one height; Turn takes it to the other one.

type Spot = Standing & { id: number };
/** What letting go now would do. */
type Aim = { is: 'fits'; to: Spot } | { is: 'swap'; to: Spot; and: Spot } | { is: 'no'; to: Spot; why: string } | { is: 'away' };
type Hand = { pointer: number; id: number; what: Spot['what']; turn: Turn; from?: Spot; grip: Point; start: Point; at: Point; since: number; moving: boolean; thumb: boolean; aim?: Aim };

const NO: Record<Trouble, string> = { wall: 'Outside the room', pipes: 'Too wide for that wall', piece: 'No room there', door: 'Door blocked', somebody: 'Somebody stands there', shut: 'Nobody could get past' };
const LATE: Partial<Record<Refusal, string>> = { busy: NO.somebody, closed: NO.shut, full: `${MOST.placed} pieces is all it holds` };
const LIFT = 58; // px over the thumb
const GREEN = 0x57c232, RED = 0xb8301e, ORANGE = 0xf08a24, WHITE = 0xfff6dc;
const asSpot = ({ id, what, x, y, turn }: Item): Spot => ({ id, what, x, y, turn });
/** How much of one is over the other. (What hangs on a wall has no depth: then it is how long.) */
const area = (a: Box, b: Box) => { const w = Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])), h = Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])); return w * h || w + h; };
const middle = (b: Box): Point => ({ x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2 }), holds = (b: Box, p: Point) => p.x >= b[0] && p.x <= b[2] && p.y >= b[1] && p.y <= b[3];

export class Arrange {
  on = false;
  private view = el('div', 'hm-arrange'); private bar = el('div', 'hm-bar'); private says = el('div', 'hm-says'); private kept = el('div', 'kept');
  private turnB = button('hm-tool', 'turn', 'Turn', () => this.turn()); private awayB = button('hm-tool', 'box', 'Put away', () => this.putAway()); private doneB = button('hm-tool done', 'tick', 'Done', () => this.stop());
  private hand?: Hand;
  private chosen?: number;
  private floor?: Phaser.GameObjects.Graphics; private wall?: Phaser.GameObjects.Graphics; private sky?: Phaser.GameObjects.Graphics;
  private ghosts: Phaser.GameObjects.Image[] = [];
  private back?: { img: Phaser.GameObjects.Image; to: Point; t: number; id: number };
  private note?: { words: string; until: number };
  private drawn = '-'; private looked = 0; private free = { x0: 0, x1: 0, y0: 0, y1: 0 }; private said = ''; private walking = 0; private lifted = new Set<number>(); private zoomed = false;

  constructor(private scene: BunkerScene, private stands: ReadonlyMap<number, Stand>) {
    dress(); const { view, bar, says, kept } = this;
    says.setAttribute('role', 'status'); kept.setAttribute('aria-label', 'Put away'); const tools = el('div', 'tools'); tools.append(this.turnB, this.awayB, this.doneB); bar.append(kept, tools); view.append(says, bar); view.hidden = true;
    document.getElementById('hud')!.append(view);
    const { life } = scene, o = { signal: life }, page = (e: PointerEvent): Point => ({ x: e.clientX, y: e.clientY });
    view.addEventListener('pointerdown', (e) => {
      if (this.hand || !this.live || bar.contains(e.target as Node) || (e.pointerType === 'mouse' && e.button)) return;
      e.preventDefault(); const id = this.under(page(e), e.pointerType === 'touch'), it = id === undefined ? undefined : stands.get(id)?.item; this.chosen = id; this.refresh();
      if (it) this.take(e, asSpot(it), true);
    }, o);
    window.addEventListener('pointermove', (e) => { if (e.pointerId === this.hand?.pointer) { this.hand.at = page(e); this.move(); } }, o);
    window.addEventListener('pointerup', (e) => { if (e.pointerId === this.hand?.pointer) { this.hand.at = page(e); this.move(); this.drop(); } }, o);
    window.addEventListener('pointercancel', (e) => { if (e.pointerId === this.hand?.pointer) this.letGo(); }, o);
    window.addEventListener('blur', () => this.letGo(), o);
    document.addEventListener('keydown', (e) => {
      if (!this.on || e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toLowerCase(); if (key === 'escape') { if (this.hand?.moving) this.letGo(); else this.stop(); } else if (key === 'r') this.turn(); else if (key === 'delete' || key === 'backspace') this.putAway(); else return;
      e.preventDefault(); e.stopPropagation();
    }, { signal: life, capture: true });
    life.addEventListener('abort', () => { this.stop(true); view.remove(); });
  }
  /** Nothing is moved while the line is down. */
  private get live() { return this.on && !shared!.frozen && shared!.homes.mine; }

  start() {
    const { scene } = this; if (this.on || !shared!.homes.mine) return;
    this.on = true; this.view.hidden = false; document.documentElement.classList.add('arranging'); shared!.homes.look();
    this.floor = scene.add.graphics().setDepth(-8950); this.wall = scene.add.graphics().setDepth(-4939); this.sky = scene.add.graphics().setDepth(6000); for (const g of [this.floor, this.wall, this.sky]) scene.flat(g);
    // He waits by his door, out of the way: that spot is always clear.
    scene.releaseMovement(); this.walking = scene.distanceTo(before.out) > 0.1 && scene.walkTo(before.out) ? 3 : 0.01;
    this.sync();
  }
  /** `gone`: the room is being left, and its pictures with it. */
  stop(gone = false) {
    if (!this.on) return;
    this.letGo(); this.on = false; this.chosen = undefined; this.view.hidden = true; document.documentElement.classList.remove('arranging'); this.scene.hold = false; this.walking = 0;
    this.clearGhosts(); if (this.back) { this.back.img.destroy(); this.back = undefined; } if (!gone) for (const id of this.lifted) this.stands.get(id)?.lift(false); this.lifted.clear();
    for (const g of [this.floor, this.wall, this.sky]) g?.destroy(); this.floor = this.wall = this.sky = undefined; this.drawn = '-';
  }

  // ---------- taking hold ----------

  private world(p: Point): Point { const cam = this.scene.cameras.main, r = this.scene.game.canvas.getBoundingClientRect(), v = cam.worldView; return { x: v.x + (p.x - r.left) / cam.zoom, y: v.y + (p.y - r.top) / cam.zoom }; }
  /** The piece under there: the nearest to us that is drawn there, or for a thumb close by; else the one whose floor it is. */
  private under(p: Point, thumb: boolean) {
    const w = this.world(p), z = this.scene.cameras.main.zoom, all = [...this.stands.values()];
    for (const r of thumb ? [0, 9, 18] : [0]) {
      let best: Stand | undefined, top = -Infinity;
      for (let a = 0; a < (r ? 8 : 1); a++) for (const s of all) if (s.top > top && s.covers(w.x + (Math.cos(a * Math.PI / 4) * r) / z, w.y + (Math.sin(a * Math.PI / 4) * r) / z)) { best = s; top = s.top; }
      if (best) return best.item.id;
    }
    const g = grid(w.x, w.y); return all.find((s) => holds(s.box, { x: g.gx, y: g.gy }))?.item.id;
  }
  private take(e: PointerEvent, s: Spot, placed: boolean) {
    const p = { x: e.clientX, y: e.clientY }, w = this.world(p), g = grid(w.x, w.y), m = middle(boxOf(s)), hangs = !!piece(s.what).wall;
    this.hand = { pointer: e.pointerId, id: s.id, what: s.what, turn: s.turn, from: placed ? s : undefined, grip: !placed ? { x: 0, y: 0 } : hangs ? { x: w.x - iso(m.x, m.y).x, y: 0 } : { x: g.gx - m.x, y: g.gy - m.y }, start: p, at: p, since: performance.now(), moving: false, thumb: e.pointerType === 'touch' };
  }

  private move() {
    const h = this.hand; if (!h) return;
    if (!h.moving) {
      if (Math.hypot(h.at.x - h.start.x, h.at.y - h.start.y) < (h.thumb ? 9 : 4)) return;
      h.moving = true; h.since = performance.now(); if (h.from) this.raise(h.id, true); this.refresh();
    }
    this.aim();
  }
  /** Every place along that wall for one that size: 0 the right-hand one, 1 the left-hand one. (If it is too wide, where it would start.) */
  private along(what: Spot['what'], turn: 0 | 1): Point[] {
    const { w, h } = this.scene.room, from = HANG.from[turn], to = (turn ? h : w) - HANG.end[turn] - piece(what).size[0], all: Point[] = [];
    for (let n: number = from; n <= Math.max(from, to); n += 0.5) all.push(turn ? { x: 0, y: n } : { x: n, y: 0 }); return all;
  }
  /** Where that would be, with the middle of it there (world px). */
  private place(h: Hand, w: Point): Spot {
    const { room } = this.scene;
    if (piece(h.what).wall) {
      const x = w.x - h.grip.x, turn = x < 0 ? 1 : 0, from = Math.abs(x) / HW - piece(h.what).size[0] / 2, off = (p: Point) => Math.abs(p.x + p.y - from);
      return { id: h.id, what: h.what, turn, ...this.along(h.what, turn).reduce((a, p) => (off(p) < off(a) ? p : a)) };
    }
    const g = grid(w.x, w.y), [sw, sd] = sizeOf(h.what, h.turn), half = (v: number, most: number) => Math.max(0, Math.min(most, Math.round(v * 2) / 2));
    return { id: h.id, what: h.what, turn: h.turn, x: half(g.gx - h.grip.x - sw / 2, room.w - sw), y: half(g.gy - h.grip.y - sd / 2, room.h - sd) };
  }
  private others(...without: number[]): Spot[] { return (shared!.homes.view?.pieces ?? []).filter((p) => !without.includes(p.id)).map(asSpot); }

  /** Where it would stand, and whether it can. */
  private aim() {
    const h = this.hand; if (!h?.moving) return;
    const r = this.bar.getBoundingClientRect(); if (h.at.y > r.top && h.at.y < r.bottom + 40 && h.at.x > r.left && h.at.x < r.right) { h.aim = { is: 'away' }; return; }
    const up = h.thumb ? LIFT * Math.min(1, (performance.now() - h.since) / 140) : 0, to = this.place(h, this.world({ x: h.at.x, y: h.at.y - up }));
    if (h.aim && h.aim.is !== 'away' && h.aim.to.x === to.x && h.aim.to.y === to.y && h.aim.to.turn === to.turn && performance.now() - this.looked < 200) return;
    this.looked = performance.now(); // (a few times a second also where it is: somebody may have walked by)
    const people = shared!.people(), rest = this.others(h.id), why = trouble(to, rest, people, this.scene.room); if (!why) { h.aim = { is: 'fits', to }; return; }
    // On top of another: those two change places, if they can. (Only pieces that both stand, or both hang: there is no place to go for one that is put away.)
    const box = boxOf(to), on = rest.filter((o) => layer(o.what) === layer(h.what) && (holds(boxOf(o), middle(box)) || holds(box, middle(boxOf(o))))).sort((a, b) => area(boxOf(b), box) - area(boxOf(a), box))[0];
    if (on && h.from) { const both = exchange({ ...h.from, turn: piece(h.what).wall ? h.from.turn : h.turn }, on, this.others(h.id, on.id), people, this.scene.room); h.aim = both ? { is: 'swap', to: both[0], and: both[1] } : { is: 'no', to, why: 'They don’t fit in each other’s place' }; }
    else h.aim = { is: 'no', to, why: NO[why] };
  }

  private drop() {
    const h = this.hand; if (!h) return;
    if (!h.moving) { this.hand = undefined; if (!h.from) this.bring(h); this.refresh(); return; }
    const { aim } = h, no = (why: Refusal) => { this.tell(LATE[why] ?? 'It doesn’t fit there after all'); };
    if (aim?.is === 'away') { this.end(); if (h.from) this.putAway(h.id); return; }
    if (!aim || aim.is === 'no' || !this.live) { this.slide(); return; }
    this.end(); this.chosen = h.id;
    if (aim.is === 'swap') shared!.homes.put(aim.to, aim.and, no);
    else if (!h.from || h.from.x !== aim.to.x || h.from.y !== aim.to.y || h.from.turn !== aim.to.turn) shared!.homes.put(aim.to, undefined, no);
    this.refresh();
  }
  private end() { const h = this.hand; this.hand = undefined; this.clearGhosts(); if (h) this.raise(h.id, false); for (const id of [...this.lifted]) this.raise(id, false); }
  /** Back where it was. */
  private slide() {
    const h = this.hand; if (!h) return; const g = this.ghosts[0]; this.ghosts = this.ghosts.slice(1); this.hand = undefined; this.clearGhosts();
    if (this.back) { this.back.img.destroy(); this.raise(this.back.id, false); this.back = undefined; }
    if (h.from && g) { g.setTexture(picture(this.scene, h.what, h.from.turn, this.look(h.id), this.plated(h.id))); this.back = { img: g, to: cornerOf(h.from), t: 0, id: h.id }; } else { g?.destroy(); this.raise(h.id, false); }
    for (const id of [...this.lifted]) if (id !== h.id) this.raise(id, false);
    this.refresh();
  }
  private letGo() { if (this.hand?.moving) this.slide(); this.hand = undefined; }
  private raise(id: number, up: boolean) { if (up) this.lifted.add(id); else this.lifted.delete(id); this.stands.get(id)?.lift(up); }

  // ---------- the bar ----------

  /** Round to the next side on which it fits, about the same middle. There and back again it is where it was. */
  private turn() {
    if (!this.live) return;
    const h = this.hand; if (h) { if (piece(h.what).wall) return; h.turn = ((h.turn + 1) % 4) as Turn; if (h.moving) this.aim(); return; }
    const it = shared!.homes.view?.pieces.find((p) => p.id === this.chosen); if (!it) return;
    const others = this.others(it.id), people = shared!.people(), [w, d] = sizeOf(it.what, it.turn); let first: Trouble | undefined;
    // On the other wall, as far from the corner as it is now, or as near to that as there is room.
    if (piece(it.what).wall) {
      const turn = it.turn ? 0 : 1, was = it.x + it.y, to = this.along(it.what, turn).map((p): Spot => ({ id: it.id, what: it.what, turn, ...p })).sort((a, b) => Math.abs(a.x + a.y - was) - Math.abs(b.x + b.y - was)).find((s) => { const why = trouble(s, others, people, this.scene.room); first ??= why; return !why; });
      if (to) shared!.homes.put(to, undefined, (r) => this.tell(LATE[r] ?? NO.piece)); else this.tell(first === 'pipes' ? NO.pipes : 'No room on the other wall'); return;
    }
    for (const by of [1, 2, 3]) {
      const turn = ((it.turn + by) % 4) as Turn, [a, b] = sizeOf(it.what, turn), odd = turn % 2 === 1, snap = (v: number, o: boolean) => [o ? Math.floor(v * 2) / 2 : Math.ceil(v * 2) / 2, o ? Math.ceil(v * 2) / 2 : Math.floor(v * 2) / 2];
      for (const x of snap(it.x + (w - a) / 2, odd)) for (const y of snap(it.y + (d - b) / 2, odd)) {
        const to: Spot = { id: it.id, what: it.what, x, y, turn }, why = trouble(to, others, people, this.scene.room); first ??= why;
        if (!why) { shared!.homes.put(to, undefined, (r) => this.tell(LATE[r] ?? 'It doesn’t turn there')); return; }
      }
    }
    this.tell(first ? NO[first] : 'It doesn’t turn there');
  }
  private putAway(id = this.chosen) {
    if (!this.live || id === undefined || this.hand || !this.stands.has(id)) return;
    this.chosen = undefined; shared!.homes.away(id, () => this.tell('That didn’t work. Try again.')); this.refresh();
  }
  /** Tapped in the bar: into the room by itself, on the free spot nearest the middle. */
  private bring(h: Hand) {
    if (!this.live) return;
    const { room } = this.scene, others = this.others(), people = shared!.people(), [w, d] = sizeOf(h.what, 0), spots: Spot[] = [];
    if (piece(h.what).wall) for (const turn of [0, 1] as const) spots.push(...this.along(h.what, turn).map((p): Spot => ({ id: h.id, what: h.what, turn, ...p })));
    else for (let x = 0; x <= room.w - w; x += 0.5) for (let y = 0; y <= room.h - d; y += 0.5) spots.push({ id: h.id, what: h.what, x, y, turn: 0 });
    const far = (s: Spot) => Math.hypot(s.x + w / 2 - room.w / 2 - 0.2, s.y + d / 2 - room.h / 2 - 0.3), to = spots.sort((a, b) => far(a) - far(b)).find((s) => !trouble(s, others, people, room));
    if (!to) { this.tell(piece(h.what).wall ? 'No room on the walls' : 'No room for it'); return; }
    this.chosen = h.id; shared!.homes.put(to, undefined, (r) => this.tell(LATE[r] ?? NO.piece));
  }
  private tell(words: string) { this.note = { words, until: performance.now() + 2600 }; }

  /** The room, or what is put away, is different. */
  sync() {
    if (!this.on) return;
    if (!shared!.homes.mine) { this.stop(); return; }
    for (const id of [...this.lifted]) this.stands.get(id)?.lift(true);
    if (this.hand?.from && !this.stands.has(this.hand.id)) { this.end(); }
    if (this.hand) { const a = this.hand.aim; if (a && a.is !== 'away') this.hand.aim = undefined; this.aim(); }
    this.refresh();
  }
  private refresh() {
    if (!this.on) return;
    const { homes } = shared!, there = new Set((homes.view?.pieces ?? []).map((p) => p.id)), loose = (homes.things?.all ?? []).filter((t) => isPiece(t.what) && !there.has(t.id)), has = this.chosen !== undefined && there.has(this.chosen);
    this.turnB.disabled = this.awayB.disabled = !has && !this.hand;
    const now = loose.map((t) => t.id).join(); if (now === this.drawn) return; this.drawn = now; this.kept.hidden = !loose.length;
    this.kept.replaceChildren(...loose.map((t) => {
      const what = t.what as Spot['what'], b = el('button'), pic = thumbnail(what, 76, t.look, t.plate); b.type = 'button'; b.dataset.id = String(t.id); b.append(pic); b.title = piece(what).name; b.setAttribute('aria-label', `Bring in: ${piece(what).name}`);
      b.addEventListener('pointerdown', (e) => { if (this.hand || !this.live || (e.pointerType === 'mouse' && e.button)) return; this.take(e, { id: t.id, what, x: 0, y: 0, turn: 0 }, false); });
      // (By keyboard: a press that no pointer made.)
      b.addEventListener('click', (e) => { if (!e.detail && this.live) this.bring({ id: t.id, what } as Hand); });
      b.addEventListener('dragstart', (e) => e.preventDefault());
      return b;
    }));
  }

  // ---------- what it looks like ----------

  private plated(id: number) { return !!(this.stands.get(id)?.item ?? shared!.homes.things?.all.find((x) => x.id === id))?.plate; }
  private look(id: number) { const it = this.stands.get(id)?.item, t = it ?? shared!.homes.things?.all.find((x) => x.id === id); return t && isPiece(t.what) ? lookOf({ what: t.what, look: t.look, off: it ? it.off : true }) : ''; }
  private clearGhosts() { for (const g of this.ghosts) g.destroy(); this.ghosts = []; }
  private ghost(i: number, s: Spot, dt: number) {
    const key = picture(this.scene, s.what, s.turn, this.look(s.id), this.plated(s.id)), to = cornerOf(s), y = to.y - (layer(s.what) === 'stands' ? 9 : 3); let g = this.ghosts[i];
    if (!g) { g = this.ghosts[i] = this.scene.add.image(to.x, y, key).setOrigin(0, 0).setPipeline('Light2D'); this.scene.flat(g); }
    const k = 1 - Math.exp(-dt * 26), turned = g.texture.key !== key; g.setTexture(key).setDepth(5000 + i + (s.x + s.y) / 100).setAlpha(0.93); if (turned) g.setPosition(to.x, y); else g.setPosition(g.x + (to.x - g.x) * k, g.y + (y - g.y) * k);
  }

  update(dt: number) {
    if (!this.on) return;
    const { scene, hand: h } = this;
    if (this.walking > 0) { this.walking -= dt; if (this.walking <= 0 || scene.distanceTo(before.out) < 0.08) { this.walking = 0; scene.hold = true; } }
    if (h?.moving) this.aim(); // (what hangs over a thumb comes up to it)
    const aim = h?.moving ? h.aim : undefined, s = this.sky!, on = (p: Spot) => (piece(p.what).wall ? this.wall! : this.floor!); for (const g of [this.floor!, this.wall!, s]) g.clear();
    if (this.back) {
      const b = this.back; b.t += dt; const k = 1 - Math.exp(-dt * 16); b.img.setPosition(b.img.x + (b.to.x - b.img.x) * k, b.img.y + (b.to.y - b.img.y) * k);
      if (b.t > 0.26 || !this.stands.has(b.id)) { b.img.destroy(); this.back = undefined; if (this.hand?.id !== b.id) this.raise(b.id, false); }
    }
    if (h?.moving && aim?.is === 'away') { this.clearGhosts(); for (const id of [...this.lifted]) if (id !== h.id) this.raise(id, false); }
    else if (aim && aim.is !== 'away') {
      this.ghost(0, aim.to, dt); const other = aim.is === 'swap' ? aim.and : undefined;
      if (other) { if (!this.lifted.has(other.id)) this.raise(other.id, true); this.ghost(1, other, dt); } else if (this.ghosts[1]) { this.ghosts.splice(1).forEach((g) => g.destroy()); }
      for (const id of [...this.lifted]) if (id !== h!.id && id !== other?.id && id !== this.back?.id) this.raise(id, false);
      if (aim.is === 'fits') tile(on(aim.to), patch(aim.to), GREEN, 0.8, WHITE);
      else if (aim.is === 'no') { const g = on(aim.to), p = patch(aim.to); tile(g, p, RED, 0.5, undefined); stripes(g, p, 0xff8a6a); dashes(g, p, WHITE); }
      else { for (const p of [aim.to, aim.and]) tile(on(p), patch(p), ORANGE, 0.3, ORANGE, 5); arrows(s, middle(boxOf(aim.and)), middle(boxOf(aim.to)), piece(aim.to.what).wall ? HUNG : 46); }
    } else { const it = this.chosen === undefined ? undefined : this.stands.get(this.chosen)?.item; if (it) tile(on(asSpot(it)), patch(it), ORANGE, 0.22, 0xffc46a, 3); }
    this.view.style.cursor = h?.moving ? 'grabbing' : '';
    this.word(aim);
  }
  /** The plate at the top: what would happen now, or what to do. */
  private word(aim: Aim | undefined) {
    if (this.note && (this.note.until < performance.now() || aim)) this.note = undefined;
    const [cls, pic, words, more] = aim?.is === 'fits' ? ['ok', 'tick', 'Fits here', ''] as const : aim?.is === 'swap' ? ['swap', 'swap', 'Swap places', ''] as const : aim?.is === 'no' ? ['no', 'close', aim.why, ''] as const : aim?.is === 'away' ? ['swap', 'box', this.hand?.from ? 'Put away' : 'Leave it put away', ''] as const
      : this.note ? ['no', 'close', this.note.words, ''] as const : ['', 'move', 'Drag the furniture', 'Drop one on another to swap'] as const;
    if (this.said === cls + words) return; this.said = cls + words;
    const t = el('span', 'words', words); if (more) t.append(el('small', '', more)); this.says.className = `hm-says ${cls}`; this.says.replaceChildren(icon(pic), t);
  }

  /** The whole room in view, between the plate and the bar; afterwards only the zoom goes back. */
  camera(dt: number, at: Point) {
    const { scene } = this, cam = scene.cameras.main, usual = scene.zoomNow(), still = matchMedia('(prefers-reduced-motion: reduce)').matches, k = dt && !still ? 1 - Math.exp(-dt * 6) : 1;
    if (!this.on) { if (this.zoomed) { const z = cam.zoom + (usual - cam.zoom) * k, done = Math.abs(z - usual) < 0.002; cam.setZoom(done ? usual : z); this.zoomed = !done; } return false; }
    this.zoomed = true;
    // What is left of the screen: over the bar, or beside it on a phone on its side.
    const { w, h } = scene.room, W = scene.scale.width, H = scene.scale.height, bar = this.bar.getBoundingClientRect(), says = this.says.getBoundingClientRect(), side = bar.left > W / 2;
    // (While something is in his hand the room stays where it is, whatever the plate says.)
    if (!this.hand) this.free = { x0: side ? says.right : 0, x1: side ? bar.left : W, y0: side ? 0 : says.bottom, y1: side ? H : bar.top };
    const { x0, x1, y0, y1 } = this.free, wide = iso(w, 0).x - iso(0, h).x, tall = scene.room.wallH + iso(w, h).y + 22;
    const z = cam.zoom + (Math.min((x1 - x0 - 16) / wide, (y1 - y0 - 18) / tall, usual * 1.35) - cam.zoom) * k; cam.setZoom(z);
    const x = (iso(w, 0).x + iso(0, h).x) / 2 - ((x0 + x1) / 2 - W / 2) / z, y = tall / 2 - scene.room.wallH - ((y0 + y1) / 2 - H / 2) / z; at.x += (x - at.x) * k; at.y += (y - at.y) * k; cam.centerOn(at.x, at.y); return true;
  }
}

/** A piece's own picture, small, for a card. */
export function thumbnail(what: Spot['what'], px: number, show?: string, plate = false) {
  const look = piece(what).looks ? lookOf({ what, look: show }) : '', from = paint(what, 0, look, what === 'frame' ? posterOf(look) : undefined, plate).c; return fitted(from, px, !!piece(what).wall || isCrafted(what)); // (what opens has room over it for its lid)
}
/** A picture in a square that size, as large as it goes. `trim`: only the part with something on it (under what hangs on a wall there is nothing).
 * That is looked for in a plain copy: the picture itself is finer than it says, see src/fine.ts. */
export function fitted(from: HTMLCanvasElement, px: number, trim: boolean) {
  const c = el('canvas'); c.width = c.height = px * 2; let [x, y, w, h] = [12, 12, from.width - 24, from.height - 24];
  if (trim) { const plain = el('canvas'), ctx = plain.getContext('2d')!; plain.width = from.width; plain.height = from.height; ctx.drawImage(from, 0, 0, from.width, from.height); const { data } = ctx.getImageData(0, 0, from.width, from.height); let x0 = from.width, y0 = from.height, x1 = 0, y1 = 0; for (let i = 3, n = 0; i < data.length; i += 4, n++) if (data[i] > 120) { const a = n % from.width, b = Math.floor(n / from.width); x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); } [x, y, w, h] = [x0, y0, x1 - x0 + 1, y1 - y0 + 1]; }
  const k = (px * 2 - 10) / Math.max(w, h); c.getContext('2d')!.drawImage(from, px - (x + w / 2) * k, px - (y + h / 2) * k, from.width * k, from.height * k); return c;
}

type G = Phaser.GameObjects.Graphics;
/** The part of the floor or of the wall a piece takes: its four corners, and how long its sides are, in tiles. */
type Patch = { c: Point[]; w: number; h: number };
const TALL = 80; // px of the wall
function patch(s: Standing): Patch {
  const [x0, y0, x1, y1] = boxOf(s); if (!piece(s.what).wall) return { c: [iso(x0, y0), iso(x1, y0), iso(x1, y1), iso(x0, y1)], w: x1 - x0, h: y1 - y0 };
  const a = iso(x0, y0), b = iso(x1, y1), up = (p: Point, z: number) => ({ x: p.x, y: p.y - z }), hi = HUNG + TALL / 2, lo = HUNG - TALL / 2; return { c: [up(a, hi), up(b, hi), up(b, lo), up(a, lo)], w: piece(s.what).size[0], h: TALL / 70 };
}
function tile(g: G, { c: at }: Patch, col: number, alpha: number, edge?: number, w = 3) { const c = at as Phaser.Types.Math.Vector2Like[]; g.fillStyle(col, alpha).fillPoints(c as Phaser.Math.Vector2[], true); if (edge !== undefined) g.lineStyle(w + 3, 0x1c1206, 0.55).strokePoints(c as Phaser.Math.Vector2[], true, true).lineStyle(w, edge, 1).strokePoints(c as Phaser.Math.Vector2[], true, true); }
function stripes(g: G, { c: [o, p, , q], w, h }: Patch, col: number) {
  g.lineStyle(5, col, 0.6); const k = 0.45, at = (x: number, y: number) => ({ x: o.x + ((p.x - o.x) * x) / w + ((q.x - o.x) * y) / h, y: o.y + ((p.y - o.y) * x) / w + ((q.y - o.y) * y) / h });
  for (let s = 0.1; s < w + k * h; s += 0.17) { const ya = Math.max(0, (s - w) / k), yb = Math.min(h, s / k); if (yb > ya) { const a = at(s - k * ya, ya), b = at(s - k * yb, yb); g.lineBetween(a.x, a.y, b.x, b.y); } }
}
function dashes(g: G, { c }: Patch, col: number) {
  g.lineStyle(3, col, 1);
  c.forEach((p, i) => { const q = c[(i + 1) % 4], n = Math.max(2, Math.round(Math.hypot(q.x - p.x, q.y - p.y) / 13)); for (let j = 0; j < n; j++) { const a = (j + 0.2) / n, e = (j + 0.8) / n; g.lineBetween(p.x + (q.x - p.x) * a, p.y + (q.y - p.y) * a, p.x + (q.x - p.x) * e, p.y + (q.y - p.y) * e); } });
}
/** From each of the two spots to the other, over the furniture. */
function arrows(g: G, a: Point, b: Point, up: number) {
  const p = iso(a.x, a.y), q = iso(b.x, b.y), dx = q.x - p.x, dy = q.y - p.y, d = Math.max(1, Math.hypot(dx, dy)), nx = -dy / d, ny = dx / d, bend = Math.min(46, 20 + d * 0.16), gap = Math.min(22, d * 0.16);
  for (const [from, to, s] of [[p, q, 1], [q, p, 1]] as const) {
    const sx = to.x - from.x, sy = to.y - from.y, side = from === p ? s : -s, cx = (from.x + to.x) / 2 + nx * bend * side, cy = (from.y + to.y) / 2 + ny * bend * side - up, ux = sx / d, uy = sy / d;
    const A = { x: from.x + ux * gap + nx * 7 * side, y: from.y + uy * gap + ny * 7 * side - up }, B = { x: to.x - ux * gap + nx * 7 * side, y: to.y - uy * gap + ny * 7 * side - up }, at = (t: number) => ({ x: (1 - t) ** 2 * A.x + 2 * t * (1 - t) * cx + t * t * B.x, y: (1 - t) ** 2 * A.y + 2 * t * (1 - t) * cy + t * t * B.y });
    const e = at(0.86), tx = B.x - e.x, ty = B.y - e.y, l = Math.max(1, Math.hypot(tx, ty)), vx = tx / l, vy = ty / l, pts = Array.from({ length: 15 }, (_, i) => at((i / 14) * 0.88)) as Phaser.Math.Vector2[];
    const head = (k: number) => [{ x: B.x + vx * k * 0.4, y: B.y + vy * k * 0.4 }, { x: B.x - vx * k * 1.25 - vy * k, y: B.y - vy * k * 1.25 + vx * k }, { x: B.x - vx * k * 1.25 + vy * k, y: B.y - vy * k * 1.25 - vx * k }] as Phaser.Math.Vector2[];
    g.lineStyle(12, 0x14211d, 0.9).strokePoints(pts).fillStyle(0x14211d, 0.9).fillPoints(head(18), true); g.lineStyle(7, WHITE, 1).strokePoints(pts).fillStyle(WHITE, 1).fillPoints(head(13.5), true);
  }
}
