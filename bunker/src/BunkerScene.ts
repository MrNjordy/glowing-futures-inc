import Phaser from 'phaser';
import { listen, enterSound, leaveSound } from './sound';
import { chatShot, composeShot, talking } from './dorisChat';
import { RoomCrew } from './lobbyCrew';
import { shared, type Crew } from './net/seam';
import type { Seat } from './seats';
import { blankDoris, callCrew } from './later';
import { ART, ensurePlaceholders, preloadArt } from './assets';
import { HH, HW, grid, iso } from './iso';
import { type Link, ROOMS, type RoomContent, type RoomId, type RoomSpec, atDoor, linksOf } from './rooms';
import { panel } from './site';
import { type Arrival, type RoomStart, cross, isReady, roomReady } from './world';
import { type Door, inDoorway, setupDoors } from './doors';
import { Neighbours, type Still, behindWall, buildLowWalls, droppedWalls } from './neighbours';
import { Cover } from './cover';
import { layEarth } from './earth';
import { fallbackPoster, makeDecals, makeNoticeBoard, makePlayer, makePosterDecal, makeProps, recolour } from './decor';
import { type Manifest, type Poster, isNoticeOpen, openNotice, posterKey, shuffle } from './posters';
import { Interact } from './interact';
import { isSmall, isTouch, isUpright, showRoomName } from './screen';
import { phone } from './sharp';
import { closeness, dropStick, onTap, stick } from './touch';
import { KEEP } from './draw';
import { PixelFX } from './pixelfx';
import { type Dir, Dweller, EMOTES, type Meta, type Variant, buildDweller, facing as dwFacing, preloadDweller, preloadEmployee } from './dweller';
import { buildToon } from './toon';
import { ART_HEIGHT, FACINGS, type Facing, buildPlayer, faceToward, hairdos, lookFromUrl, preloadPlayer, show } from './player';

type Rect = { x0: number; y0: number; x1: number; y1: number };
export type Lamp = {
  light: Phaser.GameObjects.Light;
  color: number;
  pool: Phaser.GameObjects.Image;
  halo?: Phaser.GameObjects.Image;
  base: number;
  poolAlpha: number;
  seed: number;
  dip: number;
  pulse?: boolean;
  steady?: boolean; // no brownout dips (the Lobby's lamps are looked after)
};

const R = 0.28;     // player radius, in tiles
const SPEED = 3.4;  // tiles per second
const PIXEL_TINT = 0xf3ead8;
// The pixel filter (the room drawn in blocks matching the pixel player's pixels) is off
// unless asked for, for testing: ?px=2..6 forces a block size, ?px=auto follows his scale.
const PX_PARAM = new URLSearchParams(location.search).get('px');
const PX: number | null = !PX_PARAM ? 1 : PX_PARAM === 'auto' ? null : Phaser.Math.Clamp(parseInt(PX_PARAM, 10) || 1, 1, 6); // null = follow him
// The camera, this much closer than the whole room (it follows the player, within the room).
const CAM_ZOOM = 1.25;
// On a phone: this many tiles across the screen, upright; at least this zoom, on its side.
const PHONE = { across: 6.1, zoom: 0.6, low: 0.07 }; // (low: how far below the middle he stands, of the screen's height)
/** Every room's base light, this much over what its own colours say: phones show the dark darker. */
const LIFT = 1.25;
// You play the bobblehead employee: a PVGames kit body with our round head (the `hybrid`
// pack). ?player=pixel brings back our pixel player (then the employee stands in the room);
// ?as=toon / ?as=dweller play the other experiments. ?compare=1 lines them all up.
const QUERY = new URLSearchParams(location.search);
const COMPARE = QUERY.has('compare');
const AS = QUERY.get('as') ?? (QUERY.get('player') === 'pixel' ? null : 'hybrid');
const AS_DWELLER = AS === 'dweller' || AS === 'toon' || AS === 'hybrid';
// ?whole: the camera shows the whole room instead of following you closely.
const WHOLE = QUERY.has('whole');
// The one in the room: the hybrid (kit body, toon head) unless ?head=1.3 / 1.8 asks for a kit dweller.
const HEAD_Q = QUERY.get('head');
const ROOM_VARIANT: Variant | 'toon' = AS === 'toon' ? 'toon' : AS === 'dweller' || HEAD_Q ? (HEAD_Q === '1.8' ? 'dweller-18' : 'dweller-13') : 'hybrid';

export class BunkerScene extends Phaser.Scene {
  readonly solids: Rect[] = [];
  readonly crew: Crew = shared?.crew(this) ?? new RoomCrew();
  private lamps: Lamp[] = [];
  private player!: Phaser.GameObjects.Sprite;
  private pixel = false;                 // our pixel-art player (else the code-drawn placeholder)
  private face: Facing = 'S';
  private lineup: Phaser.GameObjects.Sprite[] = [];
  private walkStrip: Phaser.GameObjects.Sprite[] = [];
  private shadow!: Phaser.GameObjects.Image;
  private contact!: Phaser.GameObjects.Image;  // tight dark shadow right under his feet
  private rim!: Phaser.GameObjects.Sprite;      // his silhouette in lamp colour, a pixel toward the light
  private artPx = 3;                            // screen pixels per art pixel
  private props: (Phaser.GameObjects.Image | Phaser.GameObjects.Sprite)[] = [];
  private unfiltered: Phaser.GameObjects.GameObject[] = []; // drawn sharp by the top camera
  private dwellers: Dweller[] = [];
  private roomDweller?: Dweller;   // the one standing in the room (or the one you play)
  private greeted = false;
  private compareHeroes: { spr: Phaser.GameObjects.Sprite; at: { x: number; y: number } }[] = [];
  private topCam?: Phaser.Cameras.Scene2D.Camera; // draws the player unfiltered when the room is pixelated
  private occluding = new Set<Phaser.GameObjects.Image | Phaser.GameObjects.Sprite>();
  private marker!: Phaser.GameObjects.Image;
  /** The room this scene is (src/rooms.ts); a new scene for every room he goes into (src/world.ts). */
  room!: RoomSpec;
  /** How he came in, if by the elevator. */
  arrival?: Arrival;
  /** Aborted when he leaves the room: page listeners added with `{ signal: scene.life }` go with it. */
  readonly life: AbortSignal;
  private ending = new AbortController();
  private W = 0;             // tiles along gx
  private H = 0;             // tiles along gy
  private content!: RoomContent;
  private pos = { x: 0, y: 0 };
  private dialogueZoom = false;
  /** What two fingers had asked for when the camera was last set. */
  private close = closeness();
  private instantReturn = false;
  private camAt = { x: 0, y: 0 };
  private path: { x: number; y: number }[] = [];
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private walkT = 0;
  private radEl = document.getElementById('rad');
  private radT = 0;
  /** Everything that can be used, lit and tagged the same way in every room (src/interact.ts). */
  interact!: Interact;
  /** While true (riding the elevator) he's moved by whoever set it, not by the keys or clicks. */
  hold = false;
  follow?: Phaser.GameObjects.Light;   // the room's light that goes where he goes
  private postersUsed = new Set<string>();
  private groupsShown = new Set<string>();
  /** The doors to the rooms next door, and how he gets through them. */
  private doors: Door[] = [];
  /** What stands between this room and a neighbour (doors, passages): drawn by whichever room he's in. */
  readonly between: { to: RoomId; obj: Phaser.GameObjects.Image }[] = [];
  /** The low edges that stand in for its back walls when they're dropped. */
  low!: { nw: Phaser.GameObjects.Graphics; ne: Phaser.GameObjects.Graphics };
  /** The rooms next door showing now. */
  beside: { id: RoomId; still: Still }[] = [];
  /** The last picture taken of this room, for when he walks in. */
  lastStill?: Still;
  /** Where he was headed as he walked out. */
  heading?: { link: Link; at: { x: number; y: number } };
  /** The earth round the floor's rooms, under everything (src/earth.ts). */
  private earth?: Phaser.GameObjects.Image;
  private neighbours = new Neighbours(this);
  private cover!: Cover;
  /** Where he's headed in the next room, once through the doorway (that room's tiles). */
  private onward?: { link: Link; at: { x: number; y: number } };
  private entering = 0;     // seconds since he walked in, while the room lights up
  private standby = false;
  private making?: Generator<void, RoomContent>;
  /** This room's own tags and bubbles on the page, shown only while he's in it. */
  readonly hud = document.createElement('div');
  private made = { tex: new Set<string>(), anim: new Set<string>() };

  constructor(key = 'bunker') { super(key); this.life = this.ending.signal; }

  init(data: RoomStart) {
    this.room = ROOMS[data.room] ?? ROOMS.lobby;
    this.arrival = data.arrival;
    this.W = this.room.w; this.H = this.room.h;
    this.standby = !!data.standby;
    this.pos = { ...(data.at ?? this.room.spawn) };
    // By the back button, through a doorway: in at the one that leads back, a step inside.
    const from = data.arrival?.kind === 'door' ? data.arrival.from : undefined, l = from && linksOf(this.room.id).find((k) => k.to === from);
    if (l) { this.pos = atDoor(this.room, l.door, -0.35); this.path = [atDoor(this.room, l.door, -1.8)]; }
    if (data.arrival?.kind === 'hatch') this.face = data.arrival.face;
    this.hud.className = 'room-hud'; this.hud.hidden = this.standby;
    document.getElementById('hud')!.append(this.hud);
  }

  /** Walk him through a doorway and on to a spot in the room there (or just inside it). */
  goThrough(l: Link, at = atDoor(l.place.room!, l.back, -1.8)) {
    if (!this.walkTo(atDoor(this.room, l.door, -0.6))) return false;
    this.path.push(atDoor(this.room, l.door, l.gap / 2 + 0.6));
    this.onward = { link: l, at };
    return true;
  }
  /** The doorway he's in, and how far out through it he is. */
  private doorway(x: number, y: number) {
    for (const door of this.doors) { const out = inDoorway(this.room, door.link, { x, y }, R); if (out !== undefined) return { door, out }; }
    return undefined;
  }

  /** Everything of him (and the earth outside), for pictures of the room without them in it. */
  himself(): Phaser.GameObjects.GameObject[] {
    return [...(this.earth ? [this.earth] : []), this.player, this.shadow, this.contact, this.rim, this.marker, ...(AS_DWELLER ? this.dwellers.flatMap((d) => [...d.sprites, d.shadow, d.bubble]) : [])];
  }
  /** The usual zoom for this screen (for a room that isn't showing yet too). */
  zoomNow() {
    const { width: w, height: h } = this.scale, usual = Math.min(w / 1240, h / 1060) * CAM_ZOOM;
    return (!isSmall() ? usual : isUpright() ? w / (PHONE.across * 2 * HW) : Math.max(usual, PHONE.zoom)) * (isTouch() ? closeness() : 1); // (two fingers: src/touch.ts)
  }
  /** Something added after the room was set up: with the pixel filter on, only the filtered camera draws it. */
  flat(o: Phaser.GameObjects.GameObject) { this.topCam?.ignore(o); }

  showBeside(id: RoomId, still: Still, o: { lit?: number; alpha?: number } = {}) { this.neighbours.show(id, still, o); this.beside.push({ id, still }); }

  /** He's walking out: hush the room for its picture. */
  leave() {
    this.crew.hide();
    this.interact.rest(); this.neighbours.clear();
    this.hud.hidden = true; this.path = [];
    this.heading = this.onward; this.onward = undefined;
  }

  /**
   * He walks in from the room next door, `from`, this frame: he carries on where he was,
   * and over half a second this room lights up, that one dims, walls rise and sink, and
   * the camera glides over.
   */
  enter(from: BunkerScene, l: Link, still: Still, sinks: { wall: 'nw' | 'ne'; still: Still }[], props?: Still) {
    const { x, y } = l.offset, off = iso(x, y), mine = this.lastStill;
    this.pos = { x: from.pos.x - x, y: from.pos.y - y };
    this.face = from.face; this.walkT = from.walkT;
    if (from.roomDweller && this.roomDweller) this.roomDweller.like(from.roomDweller);
    for (const k in this.keys) { this.keys[k].isDown = from.keys[k].isDown; from.keys[k].reset(); }
    this.goLive();
    this.camAt = { x: from.camAt.x - off.x, y: from.camAt.y - off.y };
    this.followCamera(1e-6);
    // Where he was headed: first clear of the doorway, then there.
    const next = from.heading; from.heading = undefined;
    this.path = []; this.onward = undefined;
    if (next?.link.to === this.room.id) this.route(next.at, atDoor(this.room, l.back, -0.9));
    this.entering = 1e-6;
    this.neighbours.clear(); this.beside = [];
    this.showBeside(from.room.id, still, { lit: 1, alpha: 1 });
    for (const b of from.beside) if (b.id !== this.room.id && b.still) this.neighbours.show(b.id, b.still, { alpha: 1, gone: true });
    if (mine) this.neighbours.lightUp(mine);
    const rose = droppedWalls(this.room.id, from.room.id);
    for (const w of ['nw', 'ne'] as const) if (rose[w]) this.neighbours.rise(w);
    for (const s of sinks) this.neighbours.sink(from.room.id, s.wall, s.still);
    if (props) this.neighbours.standing(from.room.id, props);
    this.doors.find((d) => d.link.to === from.room.id)?.settle();
    // Drawn this very frame, before the room's next step.
    this.updateDwellers(1e-6, true);
  }

  preload() {
    preloadArt(this);
    if (this.room.id === 'lobby' && !shared) blankDoris(this);
    this.room.preload?.(this);
    preloadPlayer(this);
    if (shared) preloadEmployee(this, shared.me); else preloadDweller(this);
    // Our posters: the manifest, then each small wall copy. Missing manifest = code-drawn posters.
    this.load.json('posterManifest', 'posters/manifest.json');
    this.load.on('filecomplete-json-posterManifest', (_k: string, _t: string, data: Manifest) => {
      for (const p of data?.posters ?? []) this.load.image(posterKey(p), p.wall);
    });
    // The papers (Doris's weather, shift reports, notices...) for The Daily Glow's box.
    this.load.json('newsManifest', 'news/manifest.json');
    this.load.on('filecomplete-json-newsManifest', (_k: string, _t: string, data: Manifest) => {
      for (const p of data?.posters ?? []) this.load.image('paper:' + p.id, p.wall);
    });
  }

  create() {
    // What this room draws and animates is its own: dropped when the room is freed (what was
    // loaded from files stays, for the next visit).
    this.events.once('shutdown', () => {
      leaveSound(this.life);
      this.ending.abort();
      this.hud.remove();
      this.scale.off('resize', this.fitCamera, this);
      for (const k of this.made.tex) if (!KEEP.has(k) && this.textures.exists(k)) this.textures.remove(k);
      for (const k of this.made.anim) this.anims.remove(k)?.destroy(); // (destroy: else the manager keeps it)
    });
    // Made once, for every room: the shared pictures, and him.
    if (!this.textures.exists('glow')) this.shared(() => {
      if (!ensurePlaceholders(this)) console.info('[bunker] PVGames art not found, using placeholder shapes.');
      this.makeFxTextures(); recolour(this); makeDecals(this); makeProps(this); makePlayer(this);
    });

    // Bright, readable room: the lamps add warmth on top rather than carving it out of the dark.
    const base = Phaser.Display.Color.IntegerToRGB(this.room.look.ambient);
    this.lights.enable().ambientColor.set((base.r / 255) * LIFT, (base.g / 255) * LIFT, (base.b / 255) * LIFT);
    this.interact = new Interact(this, (p) => { this.onward = undefined; return this.walkTo(p); }, () => isNoticeOpen() || this.hold || this.entering > 0 || !!shared?.frozen, this.hud);
    shared?.opened(this);
    this.interact.sparing = phone;
    this.cover = new Cover(this, () => this.mine);
    this.making = this.pieces();
    if (this.standby) {
      // Asleep beside the room he's in: built a piece at a time (buildMore), shown as a picture.
      this.events.once('create', () => this.sys.sleep());
    } else { while (!this.buildMore()); this.goLive(); }
    roomReady(this, this.standby);
  }

  /** The room's own pieces, then what every room has. */
  private *pieces(): Generator<void, RoomContent> {
    const content = yield* this.room.build(this);
    yield;
    this.buildFloor();
    this.doors = setupDoors(this, { eastFloor: this.room.look.passage });
    this.low = buildLowWalls(this);
    yield;
    if (phone) while (this.interact.ready()) yield;
    return content;
  }

  /** Build the next piece of the room; true once it's all there. */
  buildMore(): boolean {
    const tex = new Set(this.textures.getTextureKeys()), anim = new Set(this.anims.toJSON().anims.map((a) => a.key));
    const step = this.making!.next();
    if (step.done) {
      this.content = step.value;
      this.earth = layEarth(this);
    }
    for (const k of this.textures.getTextureKeys()) if (!tex.has(k)) this.made.tex.add(k);
    for (const a of this.anims.toJSON().anims) if (!anim.has(a.key)) this.made.anim.add(a.key);
    if (!step.done) return false;
    this.making = undefined;
    this.shared(() => this.buildPlayer());
    this.mine = new Set(this.himself());
    const pl = this.room.look.playerLight;
    if (pl) this.follow = this.lights.addLight(0, 0, pl.radius, pl.color, pl.intensity);
    this.setupInput();
    this.setupPixelFilter();
    this.fitCamera();
    this.scale.on('resize', this.fitCamera, this);
    this.content.update?.(0.001, 1, this.pos); // settle it, for its picture
    return true;
  }
  private mine = new Set<unknown>();
  /** The staff's sheets have been sent for, and are here (src/later.ts). */
  private called = false;
  private staffed = false;

  /** Draw something every room uses: kept for as long as the page is open. */
  private shared(draw: () => void) {
    const had = new Set(this.textures.getTextureKeys());
    draw();
    for (const k of this.textures.getTextureKeys()) if (!had.has(k)) KEEP.add(k);
  }

  /** He's in this room now: its name, its light on the screen's edges, its tags. */
  private goLive() {
    enterSound(this.room.id, this.life);
    const vignette = document.getElementById('vignette');
    if (vignette) vignette.style.opacity = String(this.room.look.vignette);
    showRoomName(this.room.name);
    onTap((x, y) => this.tap(x, y));
    this.hud.hidden = false;
    this.fitCamera();
    if (!this.called) { this.called = true; if (shared) this.staffed = true; else callCrew(this, () => { this.staffed = true; }); }
    if (!this.room.elevator) document.getElementById('ride')!.hidden = true; // (came back here by the back button)
    (window as unknown as { __bunker: unknown }).__bunker = this; // handy in the devtools console
  }

  // ---------- room ----------

  /** The floor's outline, in tiles (the room's own, or its rectangle), going round clockwise on screen. */
  private get outline(): [number, number][] {
    return this.room.look.outline ?? [[0, 0], [this.W, 0], [this.W, this.H], [0, this.H]];
  }

  private buildFloor() {
    const shape = this.make.graphics({}, false);
    const { W, H } = this;
    const c = this.outline.map(([x, y]) => iso(x, y));
    shape.fillStyle(0xffffff).fillPoints(c.map((q) => new Phaser.Math.Vector2(q.x, q.y)), true);
    const mask = shape.createGeometryMask();
    this.events.once('shutdown', () => { mask.destroy(); shape.destroy(); }); // (not in the room's display list)
    if (this.room.look.floor === 'checker') for (let sx = 0; sx < Math.ceil(W / 4); sx++)
      for (let sy = 0; sy < Math.ceil(H / 4); sy++) {
        const t = iso(sx * 4, sy * 4);
        this.add.image(t.x, t.y, 'floor').setOrigin(0.5, 0).setDepth(-10000).setMask(mask).setPipeline('Light2D');
      }
    // Floor thickness along the open (front) edges, so the room reads as a cut-away: every
    // edge of the outline that faces the camera.
    const lip = this.add.graphics().setDepth(-9900), d = 22, col = this.room.look.lip ?? { left: 0x15130f, right: 0x0d0c0a, line: true };
    const pts = this.outline;
    pts.forEach(([ax, ay], i) => {
      const [bx, by] = pts[(i + 1) % pts.length];
      // Outward normal of a clockwise (on screen) outline, in tiles: (dy, -dx).
      const nx = by - ay, ny = -(bx - ax);
      if (nx + ny <= 0.001) return; // faces away, behind the floor
      const A = iso(ax, ay), B = iso(bx, by);
      lip.fillStyle(nx - ny < 0 ? col.left : col.right).fillPoints([v(A.x, A.y), v(B.x, B.y), v(B.x, B.y + d), v(A.x, A.y + d)], true);
      if (col.line !== false) lip.lineStyle(2, 0xe07a26, 0.35).lineBetween(A.x, A.y, B.x, B.y);
    });
    void W; void H;
  }

  /** How far he is from a spot (tiles). */
  distanceTo(p: { x: number; y: number }) { return Math.hypot(this.pos.x - p.x, this.pos.y - p.y); }

  /** Put him somewhere (tiles), facing a way: for whoever holds him (the elevator). */
  place(p: { x: number; y: number }, face?: Facing) {
    this.pos.x = p.x; this.pos.y = p.y; this.path = [];
    if (face) this.face = face;
  }
  /** In front of a terminal opened from elsewhere (tiles). In the shared bunker nobody is put anywhere: he walks, once. */
  stepUp(p: { x: number; y: number }, face: Facing, service: string) {
    if (!shared) { this.place(p, face); return; }
    if (shared.frozen || this.called_ === service) return;
    this.called_ = service; this.path = this.findPath(p.x, p.y); this.led = this.path.length > 0;
  }
  private called_ = '';
  private led = false;
  /** The shared world has him somewhere else: eased there if it's close, else simply there. */
  pull(p: { x: number; y: number }) {
    const x = p.x - this.pos.x, y = p.y - this.pos.y;
    if (this.hold || Math.hypot(x, y) < 0.02) return;
    if (Math.hypot(x, y) < 0.5) { this.path = []; this.owed = { x, y, t: 0.15 }; } else { this.owed = this.seat = undefined; this.place(p); }
  }
  private owed?: { x: number; y: number; t: number };

  prop(key: string, gx: number, gy: number, fw: number, fh: number,
               o: { solid?: boolean; dy?: number; dx?: number; flat?: boolean; depth?: number } = {}) {
    const c = iso(gx + fw / 2, gy + fh / 2);
    const f = iso(gx + fw, gy + fh);
    const img = this.add.image(c.x + (o.dx ?? 0), f.y + (o.dy ?? 0), key).setOrigin(0.5, 1).setPipeline('Light2D');
    img.setDepth(o.flat ? -9000 : o.depth ?? gx + fw / 2 + gy + fh / 2);
    if (!o.flat) this.props.push(img);
    if (o.solid ?? !o.flat) this.solids.push({ x0: gx, y0: gy, x1: gx + fw, y1: gy + fh });
    return img;
  }

  // ---------- shared wall decor: posters, the notice board, anything hung on a wall ----------

  /** Hang a wall texture: centred `at` tiles along the wall, `up` px above the floor. */
  onWall(key: string, wall: 'ne' | 'nw', at: number, up: number) {
    const p = wall === 'ne' ? iso(at, 0) : iso(0, at);
    return this.add.image(p.x, p.y - up, key).setDepth(-4950).setPipeline('Light2D');
  }

  /** Our posters (posters/manifest.json) that loaded, newest first. */
  posters(): Poster[] { return this.allPosters(); }
  /** The papers (public/news/manifest.json) that loaded, newest first. */
  papers(): Poster[] {
    const manifest = this.cache.json.get('newsManifest') as Manifest | undefined;
    return (manifest?.posters ?? []).filter((p) => this.textures.exists('paper:' + p.id)).sort((a, b) => b.date.localeCompare(a.date));
  }
  private allPosters(): Poster[] {
    const manifest = this.cache.json.get('posterManifest') as Manifest | undefined;
    return (manifest?.posters ?? []).filter((p) => this.textures.exists(posterKey(p))).sort((a, b) => b.date.localeCompare(a.date));
  }

  /** The Company Notice Board, carrying the newest poster (readable with E). `not`: a group that belongs elsewhere (adverts). */
  hangNoticeBoard(wall: 'ne' | 'nw', at: number, up: number, o: { tiles?: number; not?: string } = {}) {
    const all = this.allPosters(), newest = all.find((p) => p.group !== o.not) ?? all[0] ?? null;
    const key = wall === 'ne' ? 'noticeBoard' : 'noticeBoardNW';
    makeNoticeBoard(this, newest && posterKey(newest), wall, key, o.tiles);
    const img = this.onWall(key, wall, at, up);
    if (newest) { this.postersUsed.add(newest.id); this.groupsShown.add(newest.group); this.addNotice(img, wall, at, newest, 'Notice board'); }
    return img;
  }

  /**
   * A framed poster: a different one each visit, never one already on show in the room:
   * one from `want`'s group if asked, else from a group not on show yet if it can.
   * Without the manifest, a code-drawn one.
   */
  hangPoster(wall: 'ne' | 'nw', at: number, up: number, tiles: number, o: { fallback: string; want?: string; spot?: { x: number; y: number } }) {
    const pool = shuffle(this.allPosters().filter((p) => !this.postersUsed.has(p.id)));
    const p = (o.want && pool.find((q) => q.group === o.want)) || pool.find((q) => !this.groupsShown.has(q.group)) || pool[0];
    if (!p) return this.onWall(fallbackPoster(o.fallback, wall), wall, at, up);
    this.postersUsed.add(p.id); this.groupsShown.add(p.group);
    const key = `wall:${this.room.id}:${p.id}`;
    makePosterDecal(this, key, posterKey(p), wall, tiles);
    const img = this.onWall(key, wall, at, up);
    this.addNotice(img, wall, at, p, 'Poster', o.spot);
    return img;
  }

  /** A poster or the notice board: walk up, E (or a click) to read it full size. */
  private addNotice(img: Phaser.GameObjects.Image, wall: 'ne' | 'nw', at: number, poster: Poster, name: string, stand?: { x: number; y: number }) {
    const spot = stand ?? (wall === 'ne' ? { x: at, y: 0.8 } : { x: 0.8, y: at });
    this.interact.add({
      name, kind: 'object', shapes: [img], spot: () => spot, reach: 1.3,
      prompt: () => name === 'Poster' ? 'E · Read poster' : 'E · Read notice',
      use: () => { this.path = []; this.face = wall === 'ne' ? 'NE' : 'NW'; openNotice(poster); },
    });
  }

  /** Where he's sitting, if he is. He still stands at its spot as far as walking goes: any step gets him up. */
  private seat?: Seat;
  /** Every place to sit in this room, in the order it is made. In the shared bunker a seat goes by its number here (world/core/seats.ts). */
  readonly seats: Seat[] = [];
  /**
   * Something to sit on: E (or a click, or a tap) sits him down on the nearest place, E
   * again or walking off gets him up. In the shared bunker, on the nearest that nobody has.
   */
  addSeats(name: string, shapes: Phaser.GameObjects.Image[], spot: { x: number; y: number } | (() => { x: number; y: number }), seats: Seat[], allowed = () => true) {
    if (!AS_DWELLER) return undefined;
    this.seats.push(...seats);
    const mine = () => !!this.seat && seats.includes(this.seat), free = () => (shared ? seats.filter((s) => !shared!.taken(this.seatNo(s))) : seats), lie = !!seats[0]?.lie;
    return this.interact.add({
      name, kind: 'object', shapes, reach: 0.8, spot: () => mine() ? this.pos : typeof spot === 'function' ? spot() : spot,
      available: () => mine() || (!this.seat && allowed() && free().length > 0), quiet: mine,
      prompt: () => mine() ? (lie ? 'E · Get up' : 'E · Stand up') : lie ? 'E · Lie down' : 'E · Sit down', verb: () => mine() ? (lie ? 'Get up' : 'Stand') : lie ? 'Lie' : 'Sit',
      use: () => { this.path = []; const far = (s: Seat) => Math.hypot(s.x - this.pos.x, s.y - this.pos.y); this.seat = mine() ? undefined : [...free()].sort((a, b) => far(a) - far(b))[0]; },
    });
  }

  /** A seat's number in this room, and the seat that has it. */
  private seatNo(s: Seat) { return s.n ?? this.seats.indexOf(s); }
  seatBy(n: number) { return this.seats.find((s, i) => (s.n ?? i) === n); }
  /** Those are gone from the room, or stand elsewhere now: whoever sat there is on his feet. */
  dropSeats(seats: readonly Seat[]) {
    for (const s of seats) { const i = this.seats.indexOf(s); if (i >= 0) this.seats.splice(i, 1); }
    if (this.seat && seats.includes(this.seat)) this.seat = undefined;
  }
  /** Him on that seat, as he was before it was drawn again. */
  sitOn(s: Seat) { this.seat = s; }

  /** Him, as he's drawn (none with the older figures). */
  get me() { return AS_DWELLER ? this.roomDweller : undefined; }
  /** Whether he's sitting on something, and on what. */
  get sitting() { return !!this.seat; }
  get sat() { return this.seat; }
  /** Seconds he's been dancing, or 0. Any step, a seat or a second E stops him. */
  dancing = 0;

  /** Where he stands, in tiles. */
  get here() { return this.pos; }

  /** Set off for a point (tiles), or the nearest free spot by it. False if there's no way. */
  walkTo(p: { x: number; y: number }) {
    for (const r of [0, 0.5, 1, 1.5]) for (let a = 0; a < (r ? 8 : 1); a++) {
      const x = p.x + Math.cos(a * Math.PI / 4) * r, y = p.y + Math.sin(a * Math.PI / 4) * r;
      if (this.collides(x, y)) continue;
      const path = this.findPath(x, y);
      if (path.length || Math.hypot(x - this.pos.x, y - this.pos.y) < 0.1) { this.path = path; return true; }
    }
    return false;
  }

  /** Set off for a point from a doorway: first to `via`, clear of it, then on. */
  private route(p: { x: number; y: number }, via: { x: number; y: number }) {
    const was = this.pos;
    this.pos = via;
    const ok = this.walkTo(p);
    this.pos = was;
    this.path = ok ? [via, ...this.path] : [via];
  }

  // ---------- player ----------

  private buildPlayer() {
    this.shadow = this.add.image(0, 0, 'glow').setTint(0x000000).setAlpha(0.55).setScale(0.22, 0.13).setDepth(-8400);
    // Our pixel player; the code-drawn placeholder if the sprites didn't load.
    const meta = buildPlayer(this, 'hero', lookFromUrl(), true);
    this.pixel = !!meta;
    this.player = meta
      ? this.add.sprite(0, 0, 'hero', 0).setOrigin(meta.anchor.x / meta.frameWidth, (meta.anchor.y + 1) / meta.frameHeight)
      : this.add.sprite(0, 0, 'player').setOrigin(0.5, 0.96);
    // The lamps would blow out his flat pixel colours, so he's drawn unlit with a warm room tint.
    if (meta) this.player.setTint(PIXEL_TINT); else this.player.setPipeline('Light2D');
    if (meta) this.shadow.setScale(0.17, 0.09).setAlpha(0.5);
    this.contact = this.add.image(0, 0, 'glow').setTint(0x000000).setAlpha(meta ? 0.45 : 0).setScale(0.075, 0.032).setDepth(-8390);
    this.rim = this.add.sprite(0, 0, meta ? 'hero' : 'player', 0).setOrigin(this.player.originX, this.player.originY).setVisible(!!meta);
    const q = new URLSearchParams(location.search);
    if (meta && q.has('lineup')) this.buildLineup();
    if (meta && q.has('facings')) this.buildFacings();
    this.buildDwellers(!!meta);
    this.marker = this.add.image(0, 0, 'ring').setTint(0xc8ff7a).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0).setDepth(-8300);
    this.placePlayer();
  }

  private placePlayer() {
    const s = iso(this.pos.x, this.pos.y);
    const moving = this.walkT > 0;
    const bob = moving && !this.pixel ? Math.abs(Math.sin(this.walkT * 11)) * 3 : 0;
    let x = s.x, y = s.y - bob;
    if (this.pixel) ({ x, y } = this.snap(x, y)); // the same grid the pixel filter uses
    this.player.setPosition(x, y).setDepth(this.pos.x + this.pos.y);
    this.shadow.setPosition(s.x, s.y);
    this.contact.setPosition(s.x, s.y + 1);
    if (this.pixel && this.player.visible) this.lightPlayer(); // (hidden when you play someone else)
  }

  /**
   * Lights him without touching his palette: the lamps near him tint him a little (the
   * side toward the light warmer and brighter, the far side dimmer), and a one-pixel
   * rim of the strongest lamp's colour shows on his lit edge. All of it fades with distance.
   */
  private lightPlayer() {
    const p = this.player, cx = p.x, cy = p.y - 40;
    let total = 0, best: { w: number; lamp: Lamp } | null = null, side = 0;
    const mix = [0, 0, 0];
    for (const lamp of this.lamps) {
      const L = lamp.light, d = Math.hypot(L.x - cx, (L.y - cy) * 1.4);
      const w = Math.max(0, 1 - d / (L.radius * 1.1)) ** 2 * (L.intensity / Math.max(0.01, lamp.base)) * (lamp.pulse ? 1.3 : 1);
      if (w <= 0) continue;
      total += w; side += Math.sign(L.x - cx) * w;
      const c = Phaser.Display.Color.IntegerToRGB(lamp.color);
      mix[0] += c.r * w; mix[1] += c.g * w; mix[2] += c.b * w;
      if (!best || w > best.w) best = { w, lamp };
    }
    const base = Phaser.Display.Color.IntegerToRGB(PIXEL_TINT);
    const light = Math.min(1, total);
    const tone = (k: number) => {
      // From a dim room tint toward the lamps' colour; k is how much this side faces them.
      const lift = 0.86 + 0.14 * light * k;
      const rgb = [base.r, base.g, base.b].map((v, i) => {
        const lc = total ? mix[i] / total : 255;
        return Phaser.Math.Clamp((v * (1 - 0.18 * light * k) + lc * 0.18 * light * k) * lift, 0, 255);
      });
      return Phaser.Display.Color.GetColor(rgb[0], rgb[1], rgb[2]);
    };
    const toRight = total ? Phaser.Math.Clamp(side / total, -1, 1) : 0;
    const lit = tone(1), dim = tone(0.15);
    const [l, r] = toRight >= 0 ? [dim, lit] : [lit, dim];
    p.setTint(l, r, l, r);

    const rim = this.rim;
    if (!best || best.w < 0.04) { rim.setVisible(false); return; }
    const L = best.lamp.light, step = this.artPx / this.cameras.main.zoom;
    rim.setVisible(true).setTexture(p.texture.key, p.frame.name).setFlipX(p.flipX).setScale(p.scaleX, p.scaleY)
      .setTintFill(best.lamp.color).setAlpha(Math.min(0.55, best.w * 0.8))
      .setPosition(p.x + Math.sign(L.x - p.x) * step, p.y + (L.y < p.y - 60 ? -step : 0))
      .setDepth(p.depth - 0.001);
  }

  // ---------- the dweller experiment ----------

  private buildDwellers(pixel: boolean) {
    // Only rooms with a dweller spot have anyone else in them (the Lobby has nobody yet).
    const spot = this.room.dwellerSpot;
    if (!spot && !AS_DWELLER) return;
    const metas = { 'dweller-13': buildDweller(this, 'dweller-13'), 'dweller-18': buildDweller(this, 'dweller-18'), hybrid: buildDweller(this, 'hybrid', shared?.me) };
    // The toon is rendered at load, so only when it's asked for.
    const toon = COMPARE || AS === 'toon' ? buildToon(this) as Meta : null;
    const all: Record<string, Meta | null> = { ...metas, toon };
    if (!all[ROOM_VARIANT]) return;
    const add = (v: Variant | 'toon' = ROOM_VARIANT) => { const m = all[v] ?? all[ROOM_VARIANT]!, d = new Dweller(this, m); d.snap = (x, y) => this.snap(x, y); this.dwellers.push(d); this.unfiltered.push(d.bubble); this.props.push(...d.sprites); return d; };
    if (COMPARE && pixel && spot) return this.buildCompare(add);
    const d = this.roomDweller = add();
    d.onPart = (s) => this.flat(s);
    if (AS_DWELLER) {
      // You play him: our pixel player steps aside.
      for (const o of [this.player, this.rim, this.contact, this.shadow]) o.setVisible(false);
      return;
    }
    if (!spot) return;
    const s = iso(spot.x, spot.y);
    d.place(s.x, s.y, spot.x + spot.y);
    this.solids.push({ x0: spot.x - 0.12, y0: spot.y - 0.12, x1: spot.x + 0.12, y1: spot.y + 0.12 });
  }

  /** ?compare=1: our pixel player and the dweller side by side: front, walking SE, back. */
  private buildCompare(add: (v?: Variant | 'toon') => Dweller) {
    this.player.setVisible(false); this.shadow.setVisible(false); this.contact.setVisible(false); this.rim.setVisible(false);
    const pairs: [string, Facing, boolean][] = [['front', 'S', false], ['walking SE', 'SE', true], ['back', 'N', false]];
    pairs.forEach(([label, f, walking], i) => {
      const t = i * 2.2, a = { x: 1.5 + t, y: 9.0 - t };
      const sa = iso(a.x, a.y);
      this.add.image(sa.x, sa.y, 'glow').setTint(0x000000).setAlpha(0.5).setScale(0.17, 0.09).setDepth(-8400);
      const spr = this.add.sprite(sa.x, sa.y, 'hero', 0).setOrigin(this.player.originX, this.player.originY).setTint(PIXEL_TINT).setDepth(a.x + a.y);
      show(spr, 'hero', f, walking);
      this.compareHeroes.push({ spr, at: sa });
      this.unfiltered.push(spr);
      // Then the round-headed toon, the hybrid (kit body, toon head), and the kit dweller at 1.8x.
      (['toon', 'hybrid', 'dweller-18'] as const).forEach((v, k) => {
        const b = { x: a.x + 0.55 * (k + 1), y: a.y - 0.55 * (k + 1) }, sb = iso(b.x, b.y);
        const d = add(v);
        d.calm = true; d.facing = f as Dir; d.walking = walking;
        d.place(sb.x, sb.y, b.x + b.y);
      });
      const mid = iso(a.x + 0.82 + 0.35, a.y - 0.82 + 0.35);
      this.unfiltered.push(this.add.text(mid.x, mid.y, label, { fontFamily: '"Pixelify Sans"', fontSize: '15px', color: '#efe6cf', stroke: '#12302c', strokeThickness: 4 })
        .setOrigin(0.5, 0).setDepth(9000));
    });
  }

  /** A world point moved onto the screen's art-pixel grid (the grid the pixel filter uses). */
  private snap(x: number, y: number) {
    const cam = this.cameras.main, n = this.artPx, z = cam.zoom;
    return {
      x: cam.worldView.x + (Math.round((x - cam.worldView.x) * z / n) * n) / z,
      y: cam.worldView.y + (Math.round((y - cam.worldView.y) * z / n) * n) / z,
    };
  }

  private updateDwellers(dt: number, moving: boolean) {
    const d = this.roomDweller;
    if (d && AS_DWELLER) {
      const s = iso(this.pos.x, this.pos.y);
      d.walking = moving; d.pace = stick.pace || 1; d.facing = this.seat?.face ?? this.face as Dir; d.seat = this.seat;
      // (Over the picture that fades as the room lights up.)
      d.place(s.x, s.y, this.pos.x + this.pos.y + (this.entering && this.entering < 0.6 ? 8100 : 0));
    } else if (d && this.room.dwellerSpot) {
      const spot = this.room.dwellerSpot;
      // He turns to watch you when you come close, and says hello once per visit.
      const dist = Math.hypot(this.pos.x - spot.x, this.pos.y - spot.y);
      const me = iso(spot.x, spot.y), you = iso(this.pos.x, this.pos.y);
      d.facing = dist < 2.6 ? dwFacing(you.x - me.x, you.y - me.y) : 'S';
      if (dist < 1.3 && !this.greeted) { this.greeted = true; d.emote(Math.random() < 0.5 ? 'heart' : 'bang'); }
      if (dist > 2) this.greeted = false;
    }
    // Dancing: a turn on every beat, and a hop.
    const steps = ['S', 'SE', 'S', 'SW', 'E', 'N', 'W', 'S'] as const, beat = 0.46;
    if (d && this.dancing) { this.dancing += dt; d.facing = steps[Math.floor(this.dancing / beat) % steps.length]; }
    for (const dw of this.dwellers) dw.update(dt);
    if (d && this.dancing) { const up = Math.abs(Math.sin(this.dancing / beat * Math.PI)) * 9; for (const s of d.sprites) s.y -= up; }
  }

  /** ?lineup: every hairdo standing in a row, to pick one. */
  private buildLineup() {
    this.player.setVisible(false); this.shadow.setVisible(false);
    hairdos(this).forEach((name, i) => {
      const key = `look-${name}`, meta = buildPlayer(this, key, { hairdo: name })!;
      const at = { x: 3.2 + i * 0.75, y: 8.4 - i * 0.75 }, s = iso(at.x, at.y);
      this.add.image(s.x, s.y, 'glow').setTint(0x000000).setAlpha(0.5).setScale(0.17, 0.09).setDepth(-8400);
      const spr = this.add.sprite(s.x, s.y, key, 0).setOrigin(meta.anchor.x / meta.frameWidth, (meta.anchor.y + 1) / meta.frameHeight)
        .setTint(PIXEL_TINT).setDepth(at.x + at.y);
      show(spr, key, 'S', false);
      spr.anims.setProgress(i / 6); // don't all blink at once
      this.lineup.push(spr);
      this.add.text(s.x, s.y + 6, name, { fontFamily: '"Pixelify Sans"', fontSize: '15px', color: '#efe6cf', stroke: '#12302c', strokeThickness: 4 })
        .setOrigin(0.5, 0).setDepth(9000);
    });
  }

  /** ?facings: the 8 facings standing in a row, and below them the front-¾ walk frames held still. */
  private buildFacings() {
    this.player.setVisible(false); this.shadow.setVisible(false);
    const meta = buildPlayer(this, 'facing', lookFromUrl())!;
    const origin = [meta.anchor.x / meta.frameWidth, (meta.anchor.y + 1) / meta.frameHeight] as const;
    const stand = (at: { x: number; y: number }, label: string) => {
      const s = iso(at.x, at.y);
      this.add.image(s.x, s.y, 'glow').setTint(0x000000).setAlpha(0.5).setScale(0.17, 0.09).setDepth(-8400);
      this.add.text(s.x, s.y + 6, label, { fontFamily: '"Pixelify Sans"', fontSize: '15px', color: '#efe6cf', stroke: '#12302c', strokeThickness: 4 })
        .setOrigin(0.5, 0).setDepth(9000);
      return this.add.sprite(s.x, s.y, 'facing', 0).setOrigin(...origin).setTint(PIXEL_TINT).setDepth(at.x + at.y);
    };
    FACINGS.forEach((f, i) => {
      const spr = stand({ x: 2.2 + i * 0.7, y: 7.4 - i * 0.7 }, f);
      show(spr, 'facing', f, false);
      spr.anims.pause(); // eyes open
      this.lineup.push(spr);
    });
    const walk = this.anims.get('facing-walk-SE').frames;
    walk.forEach((fr, i) => {
      const spr = stand({ x: 4.6 + i * 0.7, y: 8.6 - i * 0.7 }, `walk ${i + 1}`);
      spr.setFrame(fr.frame.name);
      this.walkStrip.push(spr);
    });
  }

  /** Whole screen pixels per art pixel, so he stays crisp: about 3x at the usual window size. */
  private pixelScale() {
    // At least 1: on a phone the room is so small that 1 art pixel per screen pixel fits it
    // (the pixel filter then does nothing, its blocks being single pixels).
    const zoom = this.cameras.main.zoom, n = Math.max(1, Math.round((88 / ART_HEIGHT) * zoom));
    this.artPx = n;
    if (PX === null) PixelFX.size = n; // the room's pixels follow his
    // The dweller stands a head taller than our player (the bobblehead), bubbles in art pixels.
    for (const d of this.dwellers) {
      d.setScale(88 * 1.12 / d.heightAt(1)); // a head taller than the pixel player (about 88 world units)
      d.setBubbleScale(n / zoom);
    }
    if (!this.pixel) return;
    for (const s of [this.player, ...this.lineup, ...this.walkStrip]) s.setScale(n / zoom);
    for (const { spr, at } of this.compareHeroes) { const p = this.snap(at.x, at.y); spr.setScale(n / zoom).setPosition(p.x, p.y); }
  }

  private collides(x: number, y: number) {
    // In a doorway: free, unless its door is shut in front of him.
    const way = this.doorway(x, y);
    if (way) return !way.door.clear && way.out > way.door.plane - R - 0.1 && way.out < way.door.plane + R + 0.1;
    if (x < R || y < R || x > this.W - R || y > this.H - R) return true;
    if (this.room.look.outline && !insideBy(this.room.look.outline, x, y, R)) return true;
    return this.solids.some((r) => {
      const cx = Phaser.Math.Clamp(x, r.x0, r.x1), cy = Phaser.Math.Clamp(y, r.y0, r.y1);
      return (x - cx) ** 2 + (y - cy) ** 2 < R * R;
    });
  }

  private segmentFree(x0: number, y0: number, x1: number, y1: number) {
    for (let t = 0; t <= 1; t += 0.125) if (this.collides(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t)) return false;
    return true;
  }

  private findPath(tx: number, ty: number) {
    if (this.content?.path) return this.content.path(this.pos, { x: tx, y: ty }, (x, y) => !this.collides(x, y));
    const W = this.W, H = this.H;
    const free = (i: number, j: number) => i >= 0 && j >= 0 && i < W && j < H && !this.collides(i + 0.5, j + 0.5);
    const si = Math.floor(this.pos.x), sj = Math.floor(this.pos.y), ti = Math.floor(tx), tj = Math.floor(ty);
    if (!free(ti, tj)) return [];
    const prev = new Map<number, number>(), id = (i: number, j: number) => i * H + j;
    const q = [[si, sj]]; prev.set(id(si, sj), -1);
    while (q.length) {
      const [i, j] = q.shift()!;
      if (i === ti && j === tj) break;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const ni = i + di, nj = j + dj;
        if (!free(ni, nj) || prev.has(id(ni, nj))) continue;
        if (di && dj && !this.segmentFree(i + 0.5, j + 0.5, ni + 0.5, nj + 0.5)) continue; // diagonal must be clear
        prev.set(id(ni, nj), id(i, j)); q.push([ni, nj]);
      }
    }
    if (!prev.has(id(ti, tj))) return [];
    const out: { x: number; y: number }[] = [];
    for (let n = id(ti, tj); n !== id(si, sj) && n !== -1; n = prev.get(n)!) out.unshift({ x: Math.floor(n / H) + 0.5, y: (n % H) + 0.5 });
    if (out.length) out[out.length - 1] = { x: tx, y: ty };
    return out;
  }

  /** A short tap (page px): on something usable, he goes there and uses it. */
  private tap(x: number, y: number) {
    if (this.hold || this.entering || shared?.frozen) return;
    const cam = this.cameras.main, r = this.game.canvas.getBoundingClientRect(), wv = cam.worldView;
    this.interact.tap(wv.x + (x - r.left) / cam.zoom, wv.y + (y - r.top) / cam.zoom);
  }

  /**
   * One step (tiles) by joystick: that way if he can, else the nearest way to it he can,
   * so he slides along walls and round corners; square on beside a doorway, into it.
   */
  private slide(dx: number, dy: number) {
    const { x, y } = this.pos, go = (a: number, k = Math.cos(a)) => {
      const nx = x + (dx * Math.cos(a) - dy * Math.sin(a)) * k, ny = y + (dx * Math.sin(a) + dy * Math.cos(a)) * k;
      if (this.collides(nx, ny)) return false;
      this.pos.x = nx; this.pos.y = ny; return true;
    };
    if (go(0)) return;
    for (let a = 0.2; a < 1.45; a += 0.2) for (const s of [this.veer, -this.veer]) if (go(a * s)) { this.veer = s; return; }
    const step = Math.hypot(dx, dy);
    for (const d of this.doors) {
      const to = atDoor(this.room, d.link.door, 0.6), ux = to.x - x, uy = to.y - y, far = Math.hypot(ux, uy);
      if (far > 1.7 || dx * ux + dy * uy < 0.5 * far * step) continue;
      const mid = atDoor(this.room, d.link.door, -0.35), mx = mid.x - x, my = mid.y - y, m = Math.hypot(mx, my);
      if (m > 0.02 && !this.collides(x + (mx / m) * step, y + (my / m) * step)) { const k = Math.min(1, step / m); this.pos.x += mx * k; this.pos.y += my * k; }
      return;
    }
  }
  private veer = 1; // the side he last slid to: kept to, so he doesn't shiver in a corner

  stripHeight = 0;
  get arriving() { return !!this.entering; }
  get figure() { return this.roomDweller; }
  releaseMovement() {
    for (const key of Object.values(this.keys)) key.reset();
    dropStick();
    this.path = []; this.onward = undefined;
    this.interact.cancel();
  }

  private setupInput() {
    const kb = this.input.keyboard!;
    this.keys = kb.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT') as Record<string, Phaser.Input.Keyboard.Key>;
    // On a Mac nobody is told of a key let go while ⌘ is down (a screenshot, ⌘D), and he'd walk on for good.
    kb.on('keydown', (e: KeyboardEvent) => { if (e.metaKey) for (const key of Object.values(this.keys)) key.reset(); });
    kb.on('keydown-E', () => { if (!this.hold) this.interact.useNear(); });
    // Dweller emotes, for testing: 1 radiation, 2 surprise, 3 love.
    EMOTES.forEach((e, i) => kb.on(`keydown-${['ONE', 'TWO', 'THREE'][i]}`, () => this.dwellers.forEach((d) => d.emote(e))));
    document.getElementById('prompt')!.addEventListener('click', () => { if (!this.hud.hidden) this.interact.useNear(); }, { signal: this.life });
    const act = document.getElementById('act')!, use = () => { if (!this.hud.hidden) this.interact.useNear(); };
    act.addEventListener('click', use, { signal: this.life });
    // (Each finger's own: he can be walking with the other thumb. And no click made up after it.)
    act.addEventListener('touchend', (e) => { e.preventDefault(); use(); }, { signal: this.life, passive: false });
    this.input.on('pointerdown', (p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      if (p.wasTouch) return; // by thumb: src/touch.ts
      if (over.length || isNoticeOpen() || this.hold || shared?.frozen) return; // clicked something usable, closing an overlay, or riding
      this.interact.cancel(); this.onward = undefined;
      const g = grid(p.worldX, p.worldY);
      const way = this.doorway(this.pos.x, this.pos.y);
      if (g.gx < 0 || g.gy < 0 || g.gx > this.W || g.gy > this.H) {
        // A spot he can see in a room next door: through the doorway, and on to it.
        if (behindWall(this, g)) return;
        const l = linksOf(this.room.id).find(({ to, offset: o, place: { room: r } }) => isReady(to) && g.gx >= o.x && g.gy >= o.y && g.gx <= o.x + r!.w && g.gy <= o.y + r!.h);
        if (!l || !this.goThrough(l, { x: g.gx - l.offset.x, y: g.gy - l.offset.y })) return;
      } else if (way && way.out > -0.3) this.route({ x: g.gx, y: g.gy }, atDoor(this.room, way.door.link.door, -0.9));
      else this.path = this.findPath(g.gx, g.gy);
      if (!this.path.length) return;
      const s = iso(g.gx, g.gy);
      this.marker.setPosition(s.x, s.y).setAlpha(0.9).setScale(0.5, 0.35);
      this.tweens.add({ targets: this.marker, alpha: 0, scaleX: 0.8, scaleY: 0.56, duration: 700 });
    });
  }

  // ---------- lighting ----------

  private makeFxTextures() {
    const tex = this.textures.createCanvas('glow', 256, 256)!;
    const ctx = tex.getContext();
    const grd = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.35, 'rgba(255,255,255,0.45)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grd; ctx.fillRect(0, 0, 256, 256); tex.refresh();

    const ring = this.make.graphics({}, false);
    ring.lineStyle(10, 0xffffff, 1).strokeCircle(64, 64, 56);
    ring.generateTexture('ring', 128, 128); ring.destroy();

    const dot = this.make.graphics({}, false);
    dot.fillStyle(0xffffff).fillCircle(2, 2, 2); dot.generateTexture('mote', 4, 4); dot.destroy();

  }

  addLamp(at: { x: number; y: number }, floor: { x: number; y: number }, color: number,
          o: { radius?: number; intensity?: number; pool?: number; poolAlpha?: number; halo?: boolean; pulse?: boolean; motes?: boolean; steady?: boolean } = {}) {
    const light = this.lights.addLight(floor.x, floor.y - 30, o.radius ?? 420, color, o.intensity ?? 1.8);
    const poolAlpha = o.poolAlpha ?? 0.26;
    const pool = this.add.image(floor.x, floor.y, 'glow').setTint(color).setBlendMode(Phaser.BlendModes.ADD)
      .setScale((o.pool ?? 1.6), (o.pool ?? 1.6) * 0.71).setAlpha(poolAlpha).setDepth(-8000);
    let halo: Phaser.GameObjects.Image | undefined;
    if (o.halo !== false) {
      halo = this.add.image(at.x, at.y, 'glow').setTint(color).setBlendMode(Phaser.BlendModes.ADD).setScale(0.45).setAlpha(0.9).setDepth(5000);
      // A faint shaft from the lamp down to its pool.
      const sh = this.add.image((at.x + floor.x) / 2, (at.y + floor.y) / 2, 'glow').setTint(color)
        .setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.07).setDepth(4000);
      sh.setScale(0.9, Math.max(0.6, Math.abs(floor.y - at.y) / 140)).setRotation(Math.atan2(floor.x - at.x, at.y - floor.y) * -1);
      if (o.motes !== false) this.add.particles(floor.x, floor.y - 90, 'mote', {
        x: { min: -90, max: 90 }, y: { min: -80, max: 80 }, lifespan: 5000, speedY: { min: -6, max: 4 }, speedX: { min: -5, max: 5 },
        alpha: { start: 0, end: 0, ease: (t: number) => Math.sin(t * Math.PI) * 4 }, scale: { min: 0.4, max: 0.9 },
        frequency: 260, tint: color, blendMode: Phaser.BlendModes.ADD,
      }).setDepth(4500).setAlpha(0.5);
    }
    const lamp: Lamp = { light, color, pool, halo, base: o.intensity ?? 1.8, poolAlpha, seed: Math.random() * 100, dip: 0, pulse: o.pulse, steady: o.steady };
    this.lamps.push(lamp);
    return lamp;
  }

  /** A lamp taken away again. */
  dropLamp(lamp: Lamp) { this.lamps = this.lamps.filter((l) => l !== lamp); this.lights.removeLight(lamp.light); lamp.pool.destroy(); lamp.halo?.destroy(); }

  // ---------- camera / loop ----------

  /**
   * ?px=2/3: the main camera draws the room through the pixel filter. The player (and his
   * rim) are drawn by a second, unfiltered camera on top, so his own pixels stay exact;
   * any prop standing in front of him is drawn again by that camera, filtered the same
   * way, so he still walks behind things.
   */
  private setupPixelFilter() {
    if (PX === 1 || !(this.renderer instanceof Phaser.Renderer.WebGL.WebGLRenderer)) return;
    PixelFX.size = PX ?? this.artPx;
    if (!this.renderer.pipelines.postPipelineClasses.has('PixelFX')) this.renderer.pipelines.addPostPipeline('PixelFX', PixelFX);
    const main = this.cameras.main;
    main.setPostPipeline(PixelFX);
    const top = this.topCam = this.cameras.add(0, 0, this.scale.width, this.scale.height);
    const mine = new Set<Phaser.GameObjects.GameObject>([this.player, this.rim, ...this.unfiltered]);
    for (const o of this.children.list) if (!mine.has(o)) top.ignore(o);
    main.ignore([...mine]);
  }

  /** With the pixel filter on: hand the props in front of him to the top camera, filtered. */
  private updateOccluders() {
    const top = this.topCam;
    if (!top || !this.player.visible) return;
    const pb = this.player.getBounds();
    for (const img of this.props) {
      const over = img.depth > this.player.depth && Phaser.Geom.Intersects.RectangleToRectangle(pb, img.getBounds());
      if (over === this.occluding.has(img)) continue;
      if (over) {
        this.occluding.add(img);
        img.cameraFilter &= ~top.id;
        img.setPostPipeline(PixelFX);
      } else {
        this.occluding.delete(img);
        img.cameraFilter |= top.id;
        img.removePostPipeline('PixelFX');
      }
    }
  }

  private fitCamera() {
    this.close = closeness();
    const cam = this.cameras.main;
    const w = this.scale.width, h = this.scale.height;
    // The same scale in every room (the Dormitory's frame sets it), so he's always the same
    // size; ?compare=1 needs the whole Dormitory, ?whole shows the whole room.
    const f = this.room.frame;
    if (!this.player) return;
    cam.setZoom(WHOLE ? Math.min(w / f.w, h / f.h) : COMPARE ? Math.min(w / 1240, h / 1060) : this.zoomNow());
    if (this.topCam) this.topCam.setSize(w, h).setZoom(cam.zoom);
    this.followCamera(0);
    this.pixelScale();
  }

  /**
   * Keeps the player in view, easing after him, without showing more than the room's
   * frame (src/rooms.ts). Where the screen is wider (or taller) than that frame, it stays
   * centred that way.
   */
  private followCamera(dt: number) {
    if (this.close !== closeness()) { this.fitCamera(); return; }
    if (__FISHING__ && this.content?.view?.(dt, this.camAt)) return;
    const cam = this.cameras.main, f = this.room.frame;
    const p = iso(this.pos.x, this.pos.y);
    const shot = panel.open || WHOLE || COMPARE ? undefined : chatShot(this);
    const instant = shot?.reduced ?? this.instantReturn;
    this.instantReturn = !!shot?.reduced;
    const base = shot || this.dialogueZoom ? this.zoomNow() : cam.zoom;
    const focus = shot && composeShot(shot, p, this.scale.width, this.scale.height, base);
    if (focus || this.dialogueZoom) {
      const target = focus?.zoom ?? base;
      const ease = !dt || panel.open || instant ? 1 : 1 - Math.exp(-dt * 6);
      const next = cam.zoom + (target - cam.zoom) * ease;
      const z = Math.abs(next - target) < .0005 ? target : next;
      cam.setZoom(z);
      this.topCam?.setZoom(z);
      this.dialogueZoom = z !== base;
    }
    const z = cam.zoom, vw = this.scale.width / z, vh = this.scale.height / z;
    const more = linksOf(this.room.id).length ? 440 : 0; // room to see the rooms next door
    const keep = (v: number, c: number, frame: number, view: number) => view >= frame ? c : Phaser.Math.Clamp(v, c - (frame - view) / 2, c + (frame - view) / 2);
    // (On an upright phone he's always in the same place: a little below the middle.)
    const own = isSmall() && isUpright() && !WHOLE;
    const tx = own ? p.x : keep(p.x, f.cx, f.w + more, vw), ty = own ? p.y - 45 - vh * PHONE.low : keep(p.y - 60, f.cy, f.h + more * 0.5, vh);
    // A service's screen is open over part of the view (src/site.ts): he's kept in what's left of it.
    const ox = panel.open ? p.x - tx + panel.right / 2 / z : 0, oy = panel.open ? p.y - 60 - ty + panel.bottom / 2 / z : this.stripHeight ? p.y - 60 - ty + this.stripHeight / 2 / z : 0;
    const k = dt && !instant ? 1 - Math.exp(-dt * 4) : 1;
    this.camAt.x += ((focus?.x ?? tx + ox) - this.camAt.x) * k;
    this.camAt.y += ((focus?.y ?? ty + oy) - this.camAt.y) * k;
    cam.centerOn(this.camAt.x, this.camAt.y);
    this.topCam?.setScroll(cam.scrollX, cam.scrollY);
  }

  update(time: number, dtMs: number) {
    const dt = Math.min(dtMs, 50) / 1000;
    const k = this.keys;
    let mx = 0, my = 0;
    const still = !!this.stripHeight || isNoticeOpen() || this.hold || !!shared?.frozen;
    if (shared && (!panel.open || shared.frozen)) { this.called_ = ''; this.led = false; }
    this.led &&= !this.hold && this.path.length > 0; // (on his way to a terminal that is open already)
    if (still && stick.pace) dropStick();
    const thumb = !still && stick.pace > 0;
    if (still) { if (!this.led) this.path = []; }
    else if (k.W.isDown || k.UP.isDown) { mx -= 1; my -= 1; }
    if (k.S.isDown || k.DOWN.isDown) { mx += 1; my += 1; }
    if (k.A.isDown || k.LEFT.isDown) { mx -= 1; my += 1; }
    if (k.D.isDown || k.RIGHT.isDown) { mx += 1; my -= 1; }
    if (still) mx = my = 0; // reading, or riding: the keys do nothing
    if (!still && (thumb || mx || my)) { this.path = []; this.onward = undefined; this.interact.cancel(); }
    else if (this.path.length) {
      const t = this.path[0], dx = t.x - this.pos.x, dy = t.y - this.pos.y, d = Math.hypot(dx, dy);
      if (d < 0.06) this.path.shift(); else { mx = dx / d; my = dy / d; }
    }
    if (thumb) { const g = grid(stick.x, stick.y); mx = g.gx; my = g.gy; }
    const len = Math.hypot(mx, my);
    if (len || this.hold) this.seat = undefined;
    if (len || this.hold || this.seat) this.dancing = 0;
    if (len) {
      const step = (SPEED * dt) / len;
      const px = this.pos.x, py = this.pos.y;
      const nx = this.pos.x + mx * step, ny = this.pos.y + my * step;
      if (thumb) this.slide(mx * step * stick.pace, my * step * stick.pace); // (the shared world allows for the fastest: world/core/presence.ts)
      else {
        if (!this.collides(nx, this.pos.y)) this.pos.x = nx;
        if (!this.collides(this.pos.x, ny)) this.pos.y = ny;
      }
      this.walkT += dt;
      // Face the way he actually moved on screen (sliding along a wall included);
      // if he's stuck, the way he's trying to go.
      let ux = this.pos.x - px, uy = this.pos.y - py;
      if (Math.hypot(ux, uy) < 1e-6) { ux = mx; uy = my; }
      const sx = (ux - uy) * HW, sy = (ux + uy) * HH;
      this.face = faceToward(sx, sy);
      if (!this.pixel && Math.abs(sx) > 0.01) this.player.setFlipX(sx < 0);
    } else this.walkT = 0;
    if (this.owed) {
      const o = this.owed, k = Math.min(1, dt / o.t), x = o.x * k, y = o.y * k;
      this.pos.x += x; this.pos.y += y;
      this.owed = k < 1 ? { x: o.x - x, y: o.y - y, t: o.t - dt } : undefined;
    }
    shared?.moved(this.room.id, this.hold ? undefined : this.pos, this.face as Dir, !!len, this.seat && this.seatNo(this.seat));
    if (shared?.upright) this.seat = undefined;
    if (this.staffed) this.crew.update(this, dt, this.pos, this.doors);
    // The doors open as he comes close. Half way through one, he's in the next room.
    for (const d of this.doors) d.update(dt, isReady(d.link.to) && (d.isNear(this.pos) || this.crew.near(d) || this.doorway(this.pos.x, this.pos.y)?.door === d));
    const way = this.hold ? undefined : this.doorway(this.pos.x, this.pos.y);
    if (way && way.out > way.door.link.gap / 2 + 0.12 && isReady(way.door.link.to) && !shared?.between) cross(way.door.link);
    this.neighbours.update(dt);
    if (this.entering) { this.entering += dt; if (this.entering > 0.9) this.entering = 0; }
    if (this.pixel) show(this.player, 'hero', this.face, !!len);
    this.placePlayer();
    if (this.follow) { const s = iso(this.pos.x, this.pos.y); this.follow.setPosition(s.x, s.y - 70); }
    this.updateDwellers(dt, !!len);
    listen(this.room.id, this.pos, talking(this), !!this.seat);
    this.content.update?.(dt, time, this.pos);
    this.cover.update(dt, this.pos, this.hold || !!this.seat);
    this.followCamera(dt);
    this.updateOccluders();

    // Lamps flicker: slow wobble, rare brownout dips. Radiation pulses.
    for (const l of this.lamps) {
      let f: number;
      if (l.pulse) f = 0.8 + 0.2 * Math.sin(time / 520 + l.seed) + 0.05 * Math.sin(time / 97);
      else {
        if (!l.steady && l.dip <= 0 && Math.random() < 0.0035) l.dip = 0.06 + Math.random() * 0.12;
        l.dip -= dt;
        f = 0.93 + 0.05 * Math.sin(time / 130 + l.seed) + 0.03 * Math.sin(time / 47 + l.seed * 3);
        if (l.dip > 0) f *= 0.45 + Math.random() * 0.2;
      }
      l.light.intensity = l.base * f;
      l.pool.setAlpha(l.poolAlpha * f);
      l.halo?.setAlpha(0.9 * f);
    }

    this.interact.update(dt, this.pos, this.path.length > 0);

    // (On a phone, eight times a second is plenty: each change has the page drawn again.)
    if (this.radEl && (!phone || (this.radT -= dt) <= 0)) {
      this.radT = 0.125;
      const rad = this.content.rad?.(this.pos) ?? 0.12 + Math.random() * 0.03;
      this.radEl.textContent = rad.toFixed(2);
      document.getElementById('geiger')!.style.setProperty('--rad', `${Math.round(Math.min(1, rad / 1.2) * 110 - 60)}deg`);
    }
  }
}

const v = (x: number, y: number) => new Phaser.Math.Vector2(x, y);

/** Inside the outline, and at least `r` from every edge of it. */
function insideBy(poly: [number, number][], x: number, y: number, r: number) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    const dx = xi - xj, dy = yi - yj, t = Phaser.Math.Clamp(((x - xj) * dx + (y - yj) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    if ((x - xj - t * dx) ** 2 + (y - yj - t * dy) ** 2 < r * r) return false;
  }
  return inside;
}

// Exported for the screenshot script / debugging.
export const ART_KEYS = Object.keys(ART);
