import Phaser from 'phaser';
import { ART, ensurePlaceholders, preloadArt } from './assets';
import { HH, HW, grid, iso } from './iso';
import { type RoomSpec, roomFromUrl } from './rooms';
import { Lobby } from './lobby';
import { makeDecals, makeNoticeBoard, makePlayer, makePosterDecal, makeProps, recolour } from './decor';
import { type Manifest, type Poster, isNoticeOpen, openNotice, posterKey, shuffle } from './posters';
import { PixelFX } from './pixelfx';
import { type Dir, Dweller, EMOTES, type Meta, type Variant, buildDweller, facing as dwFacing, preloadDweller } from './dweller';
import { buildToon } from './toon';
import { ART_HEIGHT, FACINGS, type Facing, buildPlayer, faceToward, hairdos, lookFromUrl, preloadPlayer, show } from './player';

type Rect = { x0: number; y0: number; x1: number; y1: number };
type Notice = { img: Phaser.GameObjects.Image; spot: { x: number; y: number }; poster: Poster; face: Facing };
type Lamp = {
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
// You play the bobblehead employee: a PVGames kit body with our round head (the `hybrid`
// pack). ?player=pixel brings back our pixel player (then the employee stands in the room);
// ?as=toon / ?as=dweller play the other experiments. ?compare=1 lines them all up.
const QUERY = new URLSearchParams(location.search);
const COMPARE = QUERY.has('compare');
const AS = QUERY.get('as') ?? (QUERY.get('player') === 'pixel' ? null : 'hybrid');
const AS_DWELLER = AS === 'dweller' || AS === 'toon' || AS === 'hybrid';
const DWELLER_SPOT = { x: 6.35, y: 7.75 };
// ?room=lobby opens the Lobby (src/rooms.ts); the Dormitory is the default.
const ROOM_SPEC: RoomSpec = roomFromUrl();
const DORM = ROOM_SPEC.id === 'dormitory';
// ?whole: the camera shows the whole room instead of following you closely.
const WHOLE = QUERY.has('whole');
// The one in the room: the hybrid (kit body, toon head) unless ?head=1.3 / 1.8 asks for a kit dweller.
const HEAD_Q = QUERY.get('head');
const ROOM_VARIANT: Variant | 'toon' = AS === 'toon' ? 'toon' : AS === 'dweller' || HEAD_Q ? (HEAD_Q === '1.8' ? 'dweller-18' : 'dweller-13') : 'hybrid';

export class BunkerScene extends Phaser.Scene {
  readonly solids: Rect[] = [];
  private lamps: Lamp[] = [];
  private tubes: { tube: Phaser.GameObjects.Image; light: Phaser.GameObjects.Light; pool: Phaser.GameObjects.Image; halo: Phaser.GameObjects.Image; flicky: boolean; off: number }[] = [];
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
  readonly room = ROOM_SPEC;
  private W = ROOM_SPEC.w;             // tiles along gx
  private H = ROOM_SPEC.h;             // tiles along gy
  private lobby?: Lobby;
  private pos = { ...ROOM_SPEC.spawn };
  private camAt = { x: 0, y: 0 };
  private path: { x: number; y: number }[] = [];
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private walkT = 0;
  private radEl = document.getElementById('rad');
  private radPos = { x: 8.5, y: 6.5 };
  private notices: Notice[] = [];
  private nearNotice: Notice | null = null;
  private promptEl = document.getElementById('prompt') as HTMLButtonElement;
  private leds: Phaser.GameObjects.Image[] = [];

  constructor() { super('bunker'); }

  preload() {
    preloadArt(this);
    if (!DORM) Lobby.preload(this);
    preloadPlayer(this);
    preloadDweller(this);
    // Our posters: the manifest, then each small wall copy. Missing manifest = code-drawn posters.
    this.load.json('posterManifest', 'posters/manifest.json');
    this.load.on('filecomplete-json-posterManifest', (_k: string, _t: string, data: Manifest) => {
      for (const p of data?.posters ?? []) this.load.image(posterKey(p), p.wall);
    });
  }

  create() {
    const realArt = ensurePlaceholders(this);
    if (!realArt) console.info('[bunker] PVGames art not found, using placeholder shapes.');
    this.makeFxTextures();
    recolour(this);
    makeDecals(this);
    makeProps(this);
    makePlayer(this);

    // Bright, readable room: the lamps add warmth on top rather than carving it out of the dark.
    this.lights.enable().setAmbientColor(this.room.ambient);
    const roomName = document.querySelector('#hud .room');
    if (roomName) roomName.textContent = this.room.name;

    this.buildFloor();
    if (DORM) {
      this.buildWalls();
      this.buildProps();
      this.buildDecor();
    } else this.lobby = new Lobby(this);
    this.buildPlayer();
    if (DORM) this.buildLights();
    this.setupInput();
    this.setupPixelFilter();
    this.fitCamera();
    this.scale.on('resize', () => this.fitCamera());
    (window as unknown as { __bunker: unknown }).__bunker = this; // handy in the devtools console
  }

  // ---------- room ----------

  private buildFloor() {
    const shape = this.make.graphics({}, false);
    const { W, H } = this;
    const c = [iso(0, 0), iso(W, 0), iso(W, H), iso(0, H)];
    shape.fillStyle(0xffffff).fillPoints(c.map((q) => new Phaser.Math.Vector2(q.x, q.y)), true);
    const mask = shape.createGeometryMask();
    for (let sx = 0; sx < Math.ceil(W / 4); sx++)
      for (let sy = 0; sy < Math.ceil(H / 4); sy++) {
        const t = iso(sx * 4, sy * 4);
        this.add.image(t.x, t.y, 'floor').setOrigin(0.5, 0).setDepth(-10000).setMask(mask).setPipeline('Light2D');
      }
    // Floor thickness along the open (front) edges, so the room reads as a cut-away.
    const lip = this.add.graphics().setDepth(-9900);
    const L = iso(0, H), B = iso(W, H), Rt = iso(W, 0), d = 22;
    lip.fillStyle(0x15130f).fillPoints([v(L.x, L.y), v(B.x, B.y), v(B.x, B.y + d), v(L.x, L.y + d)], true);
    lip.fillStyle(0x0d0c0a).fillPoints([v(B.x, B.y), v(Rt.x, Rt.y), v(Rt.x, Rt.y + d), v(B.x, B.y + d)], true);
    lip.lineStyle(2, 0xe07a26, 0.35).lineBetween(L.x, L.y, B.x, B.y).lineBetween(B.x, B.y, Rt.x, Rt.y);
  }

  private buildWalls() {
    // Back-right wall runs along gy = 0, back-left wall along gx = 0. Each PVGames wall
    // section spans 4 tiles; the last one is cropped to fit the room.
    const ROOM = this.W; // the Dormitory is square
    for (let k = 0; k * 4 < ROOM; k++) {
      const span = Math.min(4, ROOM - k * 4);
      const a = iso(k * 4, 0);
      const ne = this.add.image(a.x, a.y, 'wallNE').setDisplayOrigin(0, 153).setDepth(-5000).setPipeline('Light2D');
      if (span < 4) ne.setCrop(0, 0, span * HW + 1, ne.height);
      const b = iso(0, k * 4);
      const nw = this.add.image(b.x, b.y, 'wallNW').setDisplayOrigin(236, 152).setDepth(-5000).setPipeline('Light2D');
      if (span < 4) nw.setCrop(236 - span * HW - 1, 0, span * HW + 1, nw.height);
    }
    const door = iso(4.6, 0);
    this.add.image(door.x, door.y, 'door').setDisplayOrigin(0, 225 - 195 * (HH / HW)).setDepth(-4990).setPipeline('Light2D');
    const top = iso(0, 0);
    this.add.image(top.x, top.y + 4, 'corner').setOrigin(0.5, 1).setDepth(-4980).setPipeline('Light2D');
  }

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

  private buildProps() {
    // Back-left wall: bunks, then ration shelves.
    this.prop('bed', 0, 1.55, 1.05, 2.1);
    this.prop('bed2', 0, 3.75, 1.05, 2.1);
    this.prop('shelfFood', 0, 6.4, 1, 1);
    this.prop('shelfFood2', 0, 7.5, 1, 1);
    this.prop('vending', 0, 8.75, 0.75, 1.05);

    // Back-right wall: terminal, door, generator.
    this.prop('terminal', 1.7, 0, 1.1, 1);
    this.prop('crt', 2.95, 0, 1.1, 0.8);
    this.prop('generator', 7.9, 0, 2.1, 2.1);

    // Middle: mess table, radio, rations crates.
    this.prop('rug', 3.4, 3.4, 2.2, 2.2, { flat: true });
    this.prop('table', 4, 4, 1, 1);
    this.prop('chair', 3.3, 4.2, 0.55, 0.55);
    this.prop('chair', 4.3, 5.1, 0.55, 0.55);
    this.prop('radio', 4.45, 4.4, 0.15, 0.15, { solid: false, dy: -40, depth: 9.1 }).setScale(2.4);
    for (const [x, y, k] of [[1.3, 6.6, 'foodBox'], [1.5, 6.9, 'foodBox2'], [1.25, 7.1, 'foodBox'], [1.6, 7.35, 'carton'],
                             [1.35, 7.6, 'can'], [1.15, 8.0, 'foodBox2'], [6.9, 1.2, 'foodBox'], [7.1, 1.5, 'carton']] as const)
      this.prop(k, x, y, 0.16, 0.16, { solid: false }).setScale(1.5);
    this.solids.push({ x0: 1.1, y0: 6.5, x1: 1.75, y1: 8.15 });

    // The leaking machine, with a green floor panel and a grate.
    this.prop('radPanel', 7.3, 6.9, 1.2, 1.2, { flat: true }).setScale(1.6);
    this.prop('grate', 7.0, 5.0, 0.9, 0.9, { flat: true });
    this.prop('radMachine', 8.1, 6.2, 1, 1);
  }

  private buildDecor() {
    const put = (key: string, wall: 'ne' | 'nw', at: number, height: number) => {
      const p = wall === 'ne' ? iso(at, 0) : iso(0, at);
      return this.add.image(p.x, p.y - height, key).setDepth(-4950).setPipeline('Light2D');
    };
    const manifest = this.cache.json.get('posterManifest') as Manifest | undefined;
    const all = (manifest?.posters ?? []).filter((p) => this.textures.exists(posterKey(p)))
      .sort((a, b) => b.date.localeCompare(a.date));

    // The notice board always carries the newest poster.
    const newest = all[0] ?? null;
    makeNoticeBoard(this, newest && posterKey(newest));
    const board = put('noticeBoard', 'ne', 0.75, 102);
    if (newest) this.addNotice(board, 'ne', 0.75, newest);

    // Every other slot draws a different poster each visit, never one already on show.
    const used = new Set(newest ? [newest.id] : []);
    const pick = (want?: string) => {
      const pool = shuffle(all.filter((p) => !used.has(p.id)));
      const p = pool.find((q) => !want || q.group === want) ?? pool[0];
      if (p) used.add(p.id);
      return p;
    };
    const slots = [
      { wall: 'nw', at: 2.0, h: 100, tiles: 0.95, fallback: 'posterShareholder' },
      { wall: 'nw', at: 4.65, h: 100, tiles: 0.95, fallback: 'posterShift' },
      { wall: 'nw', at: 6.0, h: 100, tiles: 0.9, fallback: 'posterCap' },
      { wall: 'nw', at: 8.1, h: 106, tiles: 0.85, fallback: 'posterGlowCola', want: 'glowcola' }, // by the vending machine
    ] as const;
    for (const s of slots) {
      const p = pick('want' in s ? s.want : undefined);
      if (!p) { put(s.fallback, s.wall, s.at, s.h); continue; }
      const key = 'wall:' + p.id;
      makePosterDecal(this, key, posterKey(p), s.wall, s.tiles);
      this.addNotice(put(key, s.wall, s.at, s.h), s.wall, s.at, p);
    }

    put('incidentBoard', 'nw', 7.0, 112);
    put('clock', 'ne', 4.35, 118);
    put('sign', 'ne', 6.0, 126);
  }

  private addNotice(img: Phaser.GameObjects.Image, wall: 'ne' | 'nw', at: number, poster: Poster) {
    const n: Notice = { img, poster, spot: wall === 'ne' ? { x: at, y: 0.8 } : { x: 0.8, y: at }, face: wall === 'ne' ? 'NE' : 'NW' };
    img.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.read(n));
    this.notices.push(n);
  }

  /** Turn to the poster, stop, and open it. */
  private read(n: Notice) {
    this.path = [];
    this.face = n.face;
    openNotice(n.poster);
  }

  // ---------- player ----------

  private buildPlayer() {
    this.shadow = this.add.image(0, 0, 'glow').setTint(0x000000).setAlpha(0.55).setScale(0.22, 0.13).setDepth(-8400);
    // Our pixel player; the code-drawn placeholder if the sprites didn't load.
    const meta = buildPlayer(this, 'hero', lookFromUrl());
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
    // The Lobby has nobody else in it yet: only you.
    if (!DORM && !AS_DWELLER) return;
    const metas = { 'dweller-13': buildDweller(this, 'dweller-13'), 'dweller-18': buildDweller(this, 'dweller-18'), hybrid: buildDweller(this, 'hybrid') };
    // The toon is rendered at load, so only when it's asked for.
    const toon = COMPARE || AS === 'toon' ? buildToon(this) as Meta : null;
    const all: Record<string, Meta | null> = { ...metas, toon };
    if (!all[ROOM_VARIANT]) return;
    const add = (v: Variant | 'toon' = ROOM_VARIANT) => { const m = all[v] ?? all[ROOM_VARIANT]!, d = new Dweller(this, m); d.snap = (x, y) => this.snap(x, y); this.dwellers.push(d); this.unfiltered.push(d.bubble); this.props.push(...d.sprites); return d; };
    if (COMPARE && pixel && DORM) return this.buildCompare(add);
    const d = this.roomDweller = add();
    if (AS_DWELLER) {
      // You play him: our pixel player steps aside.
      for (const o of [this.player, this.rim, this.contact, this.shadow]) o.setVisible(false);
      return;
    }
    const s = iso(DWELLER_SPOT.x, DWELLER_SPOT.y);
    d.place(s.x, s.y, DWELLER_SPOT.x + DWELLER_SPOT.y);
    this.solids.push({ x0: DWELLER_SPOT.x - 0.12, y0: DWELLER_SPOT.y - 0.12, x1: DWELLER_SPOT.x + 0.12, y1: DWELLER_SPOT.y + 0.12 });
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
      d.walking = moving; d.facing = this.face as Dir;
      d.place(s.x, s.y, this.pos.x + this.pos.y);
    } else if (d) {
      // He turns to watch you when you come close, and says hello once per visit.
      const dist = Math.hypot(this.pos.x - DWELLER_SPOT.x, this.pos.y - DWELLER_SPOT.y);
      const me = iso(DWELLER_SPOT.x, DWELLER_SPOT.y), you = iso(this.pos.x, this.pos.y);
      d.facing = dist < 2.6 ? dwFacing(you.x - me.x, you.y - me.y) : 'S';
      if (dist < 1.3 && !this.greeted) { this.greeted = true; d.emote(Math.random() < 0.5 ? 'heart' : 'bang'); }
      if (dist > 2) this.greeted = false;
    }
    for (const dw of this.dwellers) dw.update(dt);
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
    if (x < R || y < R || x > this.W - R || y > this.H - R) return true;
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

  private setupInput() {
    const kb = this.input.keyboard!;
    this.keys = kb.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT') as Record<string, Phaser.Input.Keyboard.Key>;
    kb.on('keydown-E', () => {
      if (isNoticeOpen()) return;
      if (this.nearNotice) this.read(this.nearNotice);
      else if (this.lobby?.near(this.pos)) this.lobby.door.toggle();
    });
    // Dweller emotes, for testing: 1 radiation, 2 surprise, 3 love.
    EMOTES.forEach((e, i) => kb.on(`keydown-${['ONE', 'TWO', 'THREE'][i]}`, () => this.dwellers.forEach((d) => d.emote(e))));
    this.promptEl.addEventListener('click', () => {
      if (this.nearNotice) this.read(this.nearNotice);
      else if (this.lobby?.near(this.pos)) this.lobby.door.toggle();
    });
    this.input.on('pointerdown', (p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      if (over.length || isNoticeOpen()) return; // clicked a poster, or closing the overlay
      const g = grid(p.worldX, p.worldY);
      if (g.gx < 0 || g.gy < 0 || g.gx > this.W || g.gy > this.H) return;
      this.path = this.findPath(g.gx, g.gy);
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

  private buildLights() {
    // Fluorescent tubes high on both walls: a soft cool-white wash over the whole room.
    for (const [key, wall, at, floorAt, flicky] of [['tubeNW', 'nw', 6.7, iso(2.2, 6.7), true], ['tubeNE', 'ne', 3.9, iso(3.9, 2.2), false]] as const) {
      const p = wall === 'ne' ? iso(at, 0) : iso(0, at);
      const tube = this.add.image(p.x, p.y - 146, key).setDepth(-4940);
      const light = this.lights.addLight(floorAt.x, floorAt.y - 40, 700, 0xdcefff, 0.6);
      const pool = this.add.image(floorAt.x, floorAt.y, 'glow').setTint(0xcfe8ff).setBlendMode(Phaser.BlendModes.ADD)
        .setScale(3, 3 * 0.71).setAlpha(0.08).setDepth(-8000);
      const halo = this.add.image(p.x, p.y - 140, 'glow').setTint(0xe8f6ff).setBlendMode(Phaser.BlendModes.ADD)
        .setScale(1.1, 0.5).setAlpha(0.5).setDepth(-4930);
      this.tubes.push({ tube, light, pool, halo, flicky, off: 0 });
    }
    const warm = 0xffa850;
    // 1. Back-left wall, between the bunks.
    const a = iso(0, 3.7), af = iso(1.6, 3.7);
    this.add.image(a.x + 6, a.y - 128, 'lampNW').setDepth(-4900).setPipeline('Light2D');
    this.addLamp({ x: a.x + 8, y: a.y - 124 }, af, warm, { radius: 430, intensity: 2.1, pool: 1.7 });
    // 2. Back-right wall, over the terminal.
    const b = iso(2.65, 0), bf = iso(2.6, 1.8);
    this.add.image(b.x - 6, b.y - 128, 'lampNE').setDepth(-4900).setPipeline('Light2D');
    this.addLamp({ x: b.x - 8, y: b.y - 124 }, bf, warm, { radius: 420, intensity: 2.0, pool: 1.6 });
    // 3. A bare bulb hanging over the mess table.
    const c = iso(4.5, 4.5);
    // Hangs from the ceiling, which sits level with the top of the walls.
    const ceil = 156, bulb = 116;
    this.add.graphics().setDepth(4700).lineStyle(1.5, 0x2a2620, 0.9).lineBetween(c.x, c.y - bulb - 4, c.x, c.y - ceil)
      .fillStyle(0x3a352c).fillEllipse(c.x, c.y - ceil, 14, 6);
    this.add.image(c.x, c.y - bulb, 'lampNE').setDepth(4710).setScale(0.8).setTint(0xffd9a0);
    this.addLamp({ x: c.x, y: c.y - bulb + 6 }, c, 0xffb870, { radius: 460, intensity: 1.4, pool: 1.8 });
    // Radiation: sickly green from the leaking machine and its floor panel.
    const r = iso(this.radPos.x, this.radPos.y);
    this.addLamp(r, iso(8.0, 7.4), 0x8cff3a, { radius: 380, intensity: 1.7, pool: 1.5, halo: false, pulse: true });
    this.add.particles(r.x, r.y - 30, 'mote', {
      x: { min: -60, max: 60 }, lifespan: 2600, speedY: { min: -26, max: -10 }, alpha: { start: 0.8, end: 0 },
      scale: { min: 0.5, max: 1.1 }, frequency: 140, tint: 0xc8ff7a, blendMode: Phaser.BlendModes.ADD,
    }).setDepth(4500);
    // The CRT screen and the Glow-Cola window.
    const crt = iso(3.45, 0.9);
    this.addLamp({ x: crt.x, y: crt.y - 70 }, iso(3.55, 1.6), 0xb8ff70, { radius: 200, intensity: 0.8, pool: 0.7, halo: false });
    const vend = iso(0.9, 9.2);
    this.addLamp({ x: vend.x, y: vend.y - 80 }, iso(1.3, 9.2), 0xc8ff7a, { radius: 220, intensity: 0.7, pool: 0.8, halo: false });
    // Generator battery cells give off a low amber glow.
    const gpos = iso(8.9, 1.9);
    this.addLamp(gpos, iso(8.4, 2.6), 0xf0a83a, { radius: 260, intensity: 0.9, pool: 0.9, halo: false });
    // A few lit indicator panels on the blast door and the generator.
    const led = (gx: number, gy: number, h: number, color: number, depth: number) => {
      const p = iso(gx, gy);
      this.add.image(p.x, p.y - h, 'glow').setTint(color).setBlendMode(Phaser.BlendModes.ADD).setScale(0.1).setAlpha(0.7).setDepth(depth);
      this.leds.push(this.add.image(p.x, p.y - h, 'mote').setTint(color).setScale(1.3, 1).setDepth(depth + 0.01));
    };
    led(4.45, 0.05, 58, 0xc8ff7a, -4980); led(4.45, 0.05, 66, 0xe07a26, -4980); led(4.45, 0.05, 74, 0xf0a83a, -4980);
    led(8.6, 2.1, 62, 0xc8ff7a, 10.2); led(9.0, 2.1, 62, 0xf0a83a, 10.2); led(9.4, 2.1, 62, 0xe07a26, 10.2);
  }

  // ---------- camera / loop ----------

  /** "E · Read notice" when the player stands in front of a poster. */
  private updatePrompt() {
    let best: Notice | null = null, bd = 1.3;
    for (const n of this.notices) {
      const d = Math.hypot(this.pos.x - n.spot.x, this.pos.y - n.spot.y);
      if (d < bd) { bd = d; best = n; }
    }
    this.nearNotice = best && !isNoticeOpen() ? best : null;
    // In the Lobby: the door, when you're in front of it.
    if (!this.nearNotice && this.lobby?.near(this.pos) && !isNoticeOpen()) {
      const cam = this.cameras.main, wv = cam.worldView, at = this.lobby.promptAt();
      this.promptEl.textContent = this.lobby.door.opening ? 'E · Close door' : 'E · Open door';
      this.promptEl.hidden = false;
      this.promptEl.style.left = `${(at.x - wv.x) * cam.zoom}px`;
      this.promptEl.style.top = `${(at.y - wv.y) * cam.zoom}px`;
      return;
    }
    this.promptEl.textContent = 'E · Read notice';
    this.promptEl.hidden = !this.nearNotice;
    if (best && this.nearNotice) {
      const cam = this.cameras.main, wv = cam.worldView;
      this.promptEl.style.left = `${(best.img.x - wv.x) * cam.zoom}px`;
      this.promptEl.style.top = `${(best.img.y - best.img.height / 2 - wv.y) * cam.zoom - 6}px`;
    }
  }

  /**
   * ?px=2/3: the main camera draws the room through the pixel filter. The player (and his
   * rim) are drawn by a second, unfiltered camera on top, so his own pixels stay exact;
   * any prop standing in front of him is drawn again by that camera, filtered the same
   * way, so he still walks behind things.
   */
  private setupPixelFilter() {
    if (PX === 1 || !(this.renderer instanceof Phaser.Renderer.WebGL.WebGLRenderer)) return;
    PixelFX.size = PX ?? this.artPx;
    this.renderer.pipelines.addPostPipeline('PixelFX', PixelFX);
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
    const cam = this.cameras.main;
    const w = this.scale.width, h = this.scale.height;
    // The same scale in every room (the Dormitory's frame sets it), so he's always the same
    // size; ?compare=1 needs the whole Dormitory, ?whole shows the whole room.
    const f = this.room.frame;
    cam.setZoom(WHOLE ? Math.min(w / f.w, h / f.h) : Math.min(w / 1240, h / 1060) * (COMPARE ? 1 : CAM_ZOOM));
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
    const cam = this.cameras.main, z = cam.zoom, f = this.room.frame;
    const vw = this.scale.width / z, vh = this.scale.height / z;
    const p = iso(this.pos.x, this.pos.y);
    const keep = (v: number, c: number, frame: number, view: number) => view >= frame ? c : Phaser.Math.Clamp(v, c - (frame - view) / 2, c + (frame - view) / 2);
    const tx = keep(p.x, f.cx, f.w, vw), ty = keep(p.y - 60, f.cy, f.h, vh);
    const k = dt ? 1 - Math.exp(-dt * 4) : 1;
    this.camAt.x += (tx - this.camAt.x) * k; this.camAt.y += (ty - this.camAt.y) * k;
    cam.centerOn(this.camAt.x, this.camAt.y);
    this.topCam?.setScroll(cam.scrollX, cam.scrollY);
  }

  update(time: number, dtMs: number) {
    const dt = Math.min(dtMs, 50) / 1000;
    const k = this.keys;
    let mx = 0, my = 0;
    if (isNoticeOpen()) this.path = [];
    else if (k.W.isDown || k.UP.isDown) { mx -= 1; my -= 1; }
    if (k.S.isDown || k.DOWN.isDown) { mx += 1; my += 1; }
    if (k.A.isDown || k.LEFT.isDown) { mx -= 1; my += 1; }
    if (k.D.isDown || k.RIGHT.isDown) { mx += 1; my -= 1; }
    if (isNoticeOpen()) { /* reading: stand still */ }
    else if (mx || my) this.path = [];
    else if (this.path.length) {
      const t = this.path[0], dx = t.x - this.pos.x, dy = t.y - this.pos.y, d = Math.hypot(dx, dy);
      if (d < 0.06) this.path.shift(); else { mx = dx / d; my = dy / d; }
    }
    const len = Math.hypot(mx, my);
    if (len) {
      const step = (SPEED * dt) / len;
      const px = this.pos.x, py = this.pos.y;
      const nx = this.pos.x + mx * step, ny = this.pos.y + my * step;
      if (!this.collides(nx, this.pos.y)) this.pos.x = nx;
      if (!this.collides(this.pos.x, ny)) this.pos.y = ny;
      this.walkT += dt;
      // Face the way he actually moved on screen (sliding along a wall included);
      // if he's stuck, the way he's trying to go.
      let ux = this.pos.x - px, uy = this.pos.y - py;
      if (Math.hypot(ux, uy) < 1e-6) { ux = mx; uy = my; }
      const sx = (ux - uy) * HW, sy = (ux + uy) * HH;
      this.face = faceToward(sx, sy);
      if (!this.pixel && Math.abs(sx) > 0.01) this.player.setFlipX(sx < 0);
    } else this.walkT = 0;
    if (this.pixel) show(this.player, 'hero', this.face, !!len);
    this.placePlayer();
    this.updateDwellers(dt, !!len);
    this.lobby?.update(dt, time);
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

    // Now and then a tube stutters, the way they do.
    for (const t of this.tubes) {
      if (t.flicky && t.off <= 0 && Math.random() < 0.004) t.off = 0.25 + Math.random() * 0.35;
      t.off -= dt;
      const on = t.off > 0 ? (Math.random() < 0.5 ? 0.15 : 1) : 1;
      t.light.intensity = 0.6 * on; t.pool.setAlpha(0.08 * on); t.halo.setAlpha(0.5 * on); t.tube.setAlpha(on < 1 ? 0.6 : 1);
    }

    for (const [n, l] of this.leds.entries()) l.setAlpha(Math.sin(time / (300 + n * 170) + n) > -0.6 ? 1 : 0.25);
    this.updatePrompt();

    if (this.radEl) {
      const d2 = (this.pos.x - this.radPos.x) ** 2 + (this.pos.y - this.radPos.y) ** 2;
      const rad = this.lobby ? this.lobby.rad(this.pos) : 0.18 + 6 / (d2 + 2) + Math.random() * 0.04;
      this.radEl.textContent = rad.toFixed(2);
    }
  }
}

const v = (x: number, y: number) => new Phaser.Math.Vector2(x, y);

// Exported for the screenshot script / debugging.
export const ART_KEYS = Object.keys(ART);
