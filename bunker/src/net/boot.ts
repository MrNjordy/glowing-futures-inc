import Phaser from 'phaser';
import type { Look } from '../../../world/protocol';
import { bodyKey, retain } from '../appearance';
import { BunkerScene } from '../BunkerScene';
import { setupMapButton } from '../map';
import { setupRelight } from '../relight';
import { player } from '../roster';
import { ROOMS, roomFromUrl, type RoomId } from '../rooms';
import { isTouch, setupScreen } from '../screen';
import { setupSite, tellEmployee } from '../site';
import { setupShaders, setupSharpness } from '../sharp';
import { setupSound } from '../sound';
import { setupSpare } from '../spare';
import { setupSpeed } from '../speed';
import { setupTouch } from '../touch';
import { startWorld, summon } from '../world';
import { Air, DorisSheet, SharedDesk } from './cast';
import { SharedCrew, Wardrobe, employee } from './crew';
import { Idle } from './idle';
import { setupNotice, warning, wordsFor, type Press, type Why } from './notice';
import { onPage, tellPage } from './page';
import { Queue } from './queue';
import { share, type Place } from './seam';
import { Session, type Phase, type Wire } from './session';
import { setupSign } from './sign';
import { firstOf } from './ticket';
import { Timeline } from './timeline';

// The shared bunker's page: like src/main.ts, but the world on the server says who is where.
// Only `vite build -c vite.world.config.ts` starts from here, for trying it on this machine.
// He is in the shared bunker (`together`) or in his own (`alone`): the ordinary game, from src/main.ts, with a line
// to the server for his place in the queue at most. He gets his own when the shared one is full or can't be
// reached, or if nobody was there for a while; and goes back by a click, never by itself. Going from one to
// the other starts this page again, in the same room. The website round it, with the wallet and whatever
// terminal is open, stays as it is, and nothing is started again while something waits in the wallet.
// ?who=alice, bob, carol or dave: one of the made-up employees. Nothing: a new visitor.
// (Not ?as=, which picks how the player is drawn.)

const asked = new URLSearchParams(location.search).get('who'), as = asked && ['alice', 'bob', 'carol', 'dave'].includes(asked) ? asked : undefined;

// The secret for coming back belongs to this tab, this server and this employee. A copied
// tab gets a copy of it too, so each tab also holds a lock of its own for as long as it's
// open: if somebody has it already, this is the copy, and it comes in like anyone else.
const KEY = `gfi.world.${location.host}.${as ?? 'visitor'}`;
/** `own`: he's in his own bunker, and why. `wait`: his secret for the queue, or for the place held for him. */
type Kept = { tab: string; claim?: string; secret?: string; own?: Why; wait?: string };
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

const DOOR = 10_000;       // ms at the door without getting in, and he has his own bunker
const DOWN = 30_000;       // and once he has been in, without the line
const READ = 15_000;       // ms, in sight, that a notice stays large
const SENT = 300;          // ms for the last word to get away before the page starts again

/** Whether something waits in his wallet or on the chain: the website round the game says so. */
let busy = false;
const onBusy = new Set<() => void>();
/** The notice, wherever it is shown, and who hears of its buttons. */
let show: ReturnType<typeof setupNotice>, press: (p: Press) => void = () => {};
/** A click, a key or a touch in the frame; the website tells of the ones outside it. */
let touched = () => {};

async function boot() {
  // Nothing to read, or to walk, until he's in.
  const hud = document.getElementById('hud')!;
  hud.style.visibility = 'hidden';
  onPage((m) => {
    if (m.type === 'busy') { busy = m.on; onBusy.forEach((f) => f()); }
    else if (m.type === 'active') touched();
  });
  for (const what of ['pointerdown', 'keydown', 'touchstart']) window.addEventListener(what, () => touched(), { capture: true, passive: true });
  tellPage({ type: 'shared' });
  show = setupNotice((p) => press(p));

  const tab = await thisTab(); tab.claim ??= crypto.randomUUID();
  const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(tab)); } catch { /* full, or not allowed: a reload comes in afresh */ } };
  save();
  if (tab.own) await alone(tab, save, tab.own); else await together(tab, save);
}

/** What both kinds of line to the server need. */
const lines = (tab: Kept, save: () => void) => ({
  open: () => new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/world`) as unknown as Wire,
  ticket,
  look: player?.traits as Look | undefined,
  claim: tab.claim!,
  wait: { get: () => tab.wait, set: (s: string | undefined) => { tab.wait = s; save(); } },
  now: () => performance.now(),
  later: (f: () => void, ms: number) => setTimeout(f, ms),
  random: Math.random,
});

// ---------- his own bunker ----------

/** The ordinary game, and his place in the queue over it. */
async function alone(tab: Kept, save: () => void, why: Why) {
  // Said large once: if he opens this page again he knows it already, unless he's still being kept out.
  tab.own = why === 'idle' ? 'quiet' : why; save();
  let seen = 0, large = true;
  const draw = () => show(wordsFor(queue.now, why, large, performance.now()));
  const queue: Queue = new Queue({
    ...lines(tab, save),
    changed: () => draw(),
    go: () => { tab.own = undefined; save(); location.reload(); },
  });
  press = (p) => {
    if (p === 'reload') { location.reload(); return; }
    if (p === 'join') { queue.join(); return; }
    why = tab.own = 'quiet'; save(); // out of the queue: a reload doesn't put him back in it
    queue.quit();
  };
  onBusy.add(() => queue.hold(busy)); queue.hold(busy);
  (window as unknown as { __own: unknown }).__own = { queue, tab }; // handy in the devtools console
  let at = performance.now();
  setInterval(() => {
    const now = performance.now();
    if (large && !document.hidden && (seen += Math.min(1000, now - at)) > READ) large = false;
    at = now; queue.tick(); draw();
  }, 500);
  await import('../main');
  document.getElementById('hud')!.style.visibility = '';
  if (why === 'version') queue.now = { at: 'home', why: 'version' };
  else if (why === 'full' && !tab.wait) queue.now = { at: 'home', why: 'full' };
  else if (why === 'full' || why === 'down') queue.start();
  draw();
}

// ---------- the shared bunker ----------

async function together(tab: Kept, save: () => void) {
  const fonts = Promise.all([document.fonts.load('16px "Pixelify Sans"'), document.fonts.load('16px "Bebas Neue"')]).catch(() => {});
  const timeline = new Timeline(), wardrobe = new Wardrobe();
  /** The game has begun: from here on, going to his own bunker starts the page again. */
  let begun = false, going: Why | undefined, spot: Queue | undefined;
  let came: (in_: boolean) => void = () => {};
  const first = new Promise<boolean>((ok) => { came = ok; });

  /** To his own bunker. Not before the wallet is done, and out of sight not before he looks. */
  const home = (why: Why) => {
    if (going) return;
    going = why; tab.own = why; tab.secret = undefined; save();
    clearInterval(ticking); show();
    if (why === 'down' || !begun) session.leave();
    if (!begun) { came(false); return; }
    if (why === 'full' && tab.wait) { spot = new Queue({ ...lines(tab, save), changed: () => {}, go: () => {} }); spot.hold(busy); spot.start(); } // (his number is kept meanwhile)
    let trying = false;
    const swap = async () => {
      spot?.hold(busy);
      if (trying || busy || document.hidden) return;
      trying = true;
      await new Promise((ok) => setTimeout(ok, SENT));
      // (Whoever serves this page may be away as well: a page that can't come back isn't let go of.)
      const there = await fetch(location.href, { method: 'HEAD', cache: 'no-store' }).then((r) => r.ok, () => false);
      trying = false;
      if (!there) setTimeout(swap, 3000); else if (!busy && !document.hidden) { spot?.stop(); location.reload(); }
    };
    onBusy.add(swap); document.addEventListener('visibilitychange', swap); void swap();
  };
  const idle: Idle = new Idle({
    now: () => Date.now(), say: () => session.active(),
    warn: (left) => show(left === undefined ? undefined : warning(left, isTouch())),
    out: () => { session.leave(); home('idle'); },
  });
  touched = () => idle.touch(); onBusy.add(() => idle.busy(busy)); idle.busy(busy);
  /** How long there has been no line. This page standing still doesn't count. */
  let without = 0, looked = performance.now(), known = false;
  const phase = (p: Phase) => {
    quiet = false; sign.phase(p);
    if (p === 'here') { without = 0; if (!known) known = session.active(); came(true); }
    else if (p === 'full' || p === 'idle') home(p);
    else if (p === 'version' && !begun) home('version');
    else if (p === 'taken' && !begun) tellPage({ type: 'asking' });
  };

  const session: Session = new Session({
    ...lines(tab, save),
    secret: { get: () => tab.secret, set: (s) => { tab.secret = s; save(); } },
    away: () => idle.away(),
    act: () => crypto.randomUUID(),
    // (Out of sight, he misses it.)
    said: (id, line) => { if (!document.hidden) air.say(id, line); },
    emoted: (id, emote) => { if (!document.hidden) air.show(id, emote); },
    placed: (p) => { timeline.clear(); air.clear(); desk.clear(); if (p.back) timeline.snap(); sign.placed({ ...p, room: session.room }); },
    frame: (tick, actors) => { timeline.frame(tick, performance.now(), [...actors].filter((a) => a.id !== session.self)); },
    phase,
  });
  const now = () => performance.now(), air = new Air(now, (id) => session.actors.get(id)), desk = new SharedDesk(session, now), sheet = new DorisSheet();
  let quiet = false;
  const sign = setupSign((p) => { if (p === 'version') location.reload(); else session.continueHere(); });
  const tick = () => {
    session.tick();
    const t = now(), lost = session.phase === 'down' || session.phase === 'joining';
    if (lost) without += Math.min(1000, t - looked);
    looked = t;
    if (session.phase === 'here' && session.silent !== quiet) { quiet = session.silent; sign.quiet(quiet); if (!quiet) timeline.snap(); }
    if (session.phase === 'here' || (known && lost)) idle.tick();
    if (lost && without > (begun ? DOWN : DOOR) && !busy) home('down');
  };
  const ticking = setInterval(tick, 100);
  // Out of sight, nothing is drawn: he stops, and on coming back everyone is where they are now.
  document.addEventListener('visibilitychange', () => { if (document.hidden) session.still(); else timeline.snap(); });
  session.start();

  const [came_] = await Promise.all([first, fonts]);
  if (!came_) { await alone(tab, save, going!); return; }
  begun = true;
  setupScreen();
  setupSound();
  setupTouch();
  setupShaders();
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
  document.getElementById('hud')!.style.visibility = '';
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
    setupRelight(game);
    setupSpeed(game);
    startWorld(game, (key) => new Room(key));
    setupMapButton();
    setupSite(game, summon);
    tellEmployee(player?.name);
  });
  (window as unknown as { __world: unknown }).__world = { session, timeline, wardrobe, air, desk, game, idle }; // handy in the devtools console
}
void boot();
