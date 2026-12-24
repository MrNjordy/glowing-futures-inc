import Phaser from 'phaser';
import type { Look } from '../../../world/protocol';
import { bodyKey, retain } from '../appearance';
import { BunkerScene } from '../BunkerScene';
import { setupMapButton } from '../map';
import { player } from '../roster';
import { ROOMS, roomFromUrl, type RoomId } from '../rooms';
import { setupScreen } from '../screen';
import { setupShaders, setupSharpness } from '../sharp';
import { setupSound } from '../sound';
import { setupSpare } from '../spare';
import { setupSpeed } from '../speed';
import { setupTouch } from '../touch';
import { startWorld } from '../world';
import { Air, DorisSheet, SharedDesk } from './cast';
import { SharedCrew, Wardrobe, employee } from './crew';
import { share, type Place } from './seam';
import { Session, type Wire } from './session';
import { setupSign } from './sign';
import { firstOf } from './ticket';
import { Timeline } from './timeline';

// The shared bunker's page: like src/main.ts, but the world on the server says who is where.
// Only `vite build -c vite.world.config.ts` starts from here, for trying it on this machine.
// ?who=alice, bob, carol or dave: one of the made-up employees. Nothing: a new visitor.
// (Not ?as=, which picks how the player is drawn.)

const asked = new URLSearchParams(location.search).get('who'), as = asked && ['alice', 'bob', 'carol', 'dave'].includes(asked) ? asked : undefined;

// The secret for coming back belongs to this tab, this server and this employee. A copied
// tab gets a copy of it too, so each tab also holds a lock of its own for as long as it's
// open: if somebody has it already, this is the copy, and it comes in like anyone else.
const KEY = `gfi.world.${location.host}.${as ?? 'visitor'}`;
type Kept = { tab: string; claim?: string; secret?: string };
const read = (): Kept | undefined => { try { const k = JSON.parse(sessionStorage.getItem(KEY) ?? 'null'); return k && typeof k.tab === 'string' ? k : undefined; } catch { return undefined; } };
const hold = (tab: string) => new Promise<boolean>((ok) => {
  if (!navigator.locks) { ok(false); return; }
  navigator.locks.request('gfi.world.tab.' + tab, { ifAvailable: true }, (lock) => { ok(!!lock); return lock ? new Promise<void>(() => {}) : undefined; }).catch(() => ok(false));
});
async function thisTab(): Promise<Kept> {
  const kept = read();
  // (Reloading: the page before may take a moment to let go.)
  if (kept) for (let i = 0; i < 6; i++) { if (await hold(kept.tab)) return kept; await new Promise((ok) => setTimeout(ok, 50)); }
  const tab = crypto.randomUUID();
  await hold(tab);
  return { tab };
}

const ticket = () => firstOf(async (signal) => {
  const r = await fetch('/ticket', { method: 'POST', body: JSON.stringify(as ? { as } : {}), signal });
  if (!r.ok) throw new Error(`No ticket: ${r.status}`);
  return ((await r.json()) as { ticket: string }).ticket;
}, (f, ms) => setTimeout(f, ms));

/** A picture that never comes doesn't hold a room shut: after this long, it opens without it. */
const PATIENCE = 20_000; // ms
class Room extends BunkerScene {
  preload() {
    // (On each file: its own setting, "no limit", wins over the game's.)
    this.load.on(Phaser.Loader.Events.ADD, (_k: string, _t: string, _l: unknown, file: { xhrSettings: { timeout: number } }) => { file.xhrSettings.timeout = PATIENCE; });
    super.preload();
  }
}

async function boot() {
  const fonts = Promise.all([document.fonts.load('16px "Pixelify Sans"'), document.fonts.load('16px "Bebas Neue"')]).catch(() => {});
  setupScreen();
  setupSound();
  setupTouch();
  setupShaders();

  // Nothing to read, or to walk, until he's in.
  const hud = document.getElementById('hud')!;
  hud.style.visibility = 'hidden';

  const tab = await thisTab(), claim = tab.claim ??= crypto.randomUUID();
  const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(tab)); } catch { /* full, or not allowed: a reload comes in afresh */ } };
  save();
  const timeline = new Timeline(), wardrobe = new Wardrobe();
  let came: () => void = () => {};
  const first = new Promise<void>((ok) => { came = ok; });
  const session = new Session({
    open: () => new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/world`) as unknown as Wire,
    ticket,
    look: player?.traits as Look | undefined,
    secret: { get: () => tab.secret, set: (s) => { tab.secret = s; save(); } },
    claim,
    now: () => performance.now(),
    later: (f, ms) => setTimeout(f, ms),
    random: Math.random,
    act: () => crypto.randomUUID(),
    // (Out of sight, he misses it.)
    said: (id, line) => { if (!document.hidden) air.say(id, line); },
    emoted: (id, emote) => { if (!document.hidden) air.show(id, emote); },
    placed: (p) => { timeline.clear(); air.clear(); desk.clear(); if (p.back) timeline.snap(); sign.placed({ ...p, room: session.room }); },
    frame: (tick, actors) => { timeline.frame(tick, performance.now(), [...actors].filter((a) => a.id !== session.self)); },
    phase: (p) => { quiet = false; sign.phase(p); if (p === 'here') came(); },
  });
  const now = () => performance.now(), air = new Air(now, (id) => session.actors.get(id)), desk = new SharedDesk(session, now), sheet = new DorisSheet();
  let quiet = false;
  const sign = setupSign((p) => { if (p === 'version') location.reload(); else session.continueHere(); });
  const tick = () => {
    session.tick();
    if (session.phase === 'here' && session.silent !== quiet) { quiet = session.silent; sign.quiet(quiet); if (!quiet) timeline.snap(); }
  };
  setInterval(tick, 100);
  // Out of sight, nothing is drawn: he stops, and on coming back everyone is where they are now.
  document.addEventListener('visibilitychange', () => { if (document.hidden) session.still(); else timeline.snap(); });
  session.start();

  await Promise.all([first, fonts]);
  // A room's own address: the world says where he is, so he asks to be taken there.
  const wanted = roomFromUrl().id;
  let start: Place = { room: session.room as RoomId, at: { ...session.pose } };
  if (new URLSearchParams(location.search).has('room') && wanted !== start.room) start = await session.travel(wanted).catch(() => ({ room: session.room, at: { ...session.pose } })) as Place;
  while (!session.whole) await new Promise((ok) => setTimeout(ok, 20));
  const seen = session.actors.get(session.self);
  if (seen?.kind !== 'human' || !(start.room in ROOMS)) throw new Error('The world has nobody here');

  const me = { ...employee(seen.look), id: 'me' };
  share({
    me, start,
    get frozen() { return session.frozen; },
    get between() { return session.between; },
    get line() { return session.line; },
    desk,
    get surface() { return session.room === 'lobby' ? session.surface : undefined; },
    openSurface: (open) => session.openSurface(open),
    doris: session.doris,
    chat: (over) => session.doris.chat(over),
    crew: () => new SharedCrew(session, timeline, wardrobe, air, desk, sheet),
    opened: (scene) => {
      // His own uniform stays for good: no room has to wait for it over a line that has just dropped.
      retain({ textures: scene.textures, events: { once() {} } } as unknown as Phaser.Scene, bodyKey(me), () => {});
    },
    moved: (here, at, facing, moving) => session.moved(here, at, facing, moving),
    walked: (to) => session.walked(to),
    travel: (to, by) => session.travel(to, by) as Promise<Place>,
    correction: (here) => session.correction(here) as Place | undefined,
  });
  hud.style.visibility = '';
  const game = new Phaser.Game({
    type: Phaser.WEBGL,
    parent: 'game',
    backgroundColor: '#0b100e',
    scale: { mode: Phaser.Scale.RESIZE, width: window.innerWidth, height: window.innerHeight },
    audio: { noAudio: true },
    render: { antialias: true, roundPixels: false },
  });
  game.events.on(Phaser.Core.Events.PRE_STEP, () => { if (!session.silent) timeline.advance(performance.now()); });
  game.events.once(Phaser.Core.Events.READY, () => {
    setupSpare(game);
    setupSharpness(game);
    setupSpeed(game);
    startWorld(game, (key) => new Room(key));
    setupMapButton();
  });
  (window as unknown as { __world: unknown }).__world = { session, timeline, wardrobe, air, desk, game }; // handy in the devtools console
}
void boot();
