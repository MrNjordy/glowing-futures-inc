import Phaser from 'phaser';
import type { Look } from '../../../world/protocol';
import { setupHandbook } from '../fishing/book';
import { bodyKey, retain } from '../appearance';
import { BunkerScene } from '../BunkerScene';
import { paintPeople, setupMapButton } from '../map';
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
import { door, Nobody, passNow, type Pass, type Signing } from './door';
import { Idle } from './idle';
import { setupNotice, warning, wordsFor, type Press, type Why } from './notice';
import { onPage, tellPage, within } from './page';
import { standing } from './household';
import { Queue } from './queue';
import { share, type Place, type Whereabouts } from './seam';
import { Session, type Phase, type Wire } from './session';
import { setupSign } from './sign';
import { answers, firstOf } from './ticket';
import { Timeline } from './timeline';
import { setupInventory } from '../homes/inventory';
import { openWing } from '../homes/rooms';
import { seeTextures } from '../homes/stands';
import { offer } from '../store/sell';

// The shared bunker's page: like src/main.ts, but the world on the server says who is where.
// Only `vite build -c vite.world.config.ts` starts from here, for trying it on this machine.
// He is in the shared bunker (`together`) or in his own (`alone`): the ordinary game, from src/main.ts, with a line
// to the server for his place in the queue at most. He gets his own when the shared one is full or can't be
// reached, or if nobody was there for a while; and goes back by a click, never by itself. Going from one to
// the other starts this page again, in the same room. The website round it, with the wallet and whatever
// terminal is open, stays as it is, and nothing is started again while something waits in the wallet.
// He comes in with his own wallet, or as a visitor (net/door.ts). On a server for the tests instead:
// ?who=alice, bob, carol or dave: one of the made-up employees. Nothing: a new visitor.
// (Not ?as=, which picks how the player is drawn.)

const asked = new URLSearchParams(location.search).get('who'), as = asked && ['alice', 'bob', 'carol', 'dave'].includes(asked) ? asked : undefined;

// The secret for coming back belongs to this tab, this server and this employee. A copied
// tab gets a copy of it too, so each tab also holds a lock of its own for as long as it's
// open: if somebody has it already, this is the copy, and it comes in like anyone else.
const KEY = `gfi.world.${location.host}.${as ?? 'visitor'}`, ON_MAP = 'gfi.on-the-map';
/** `own`: he's in his own bunker, and why. `wait`: his secret for the queue, or for the place held for him. */
type Kept = { tab: string; claim?: string; secret?: string; own?: Why; wait?: string;
  /** How he comes in here: as the employee this browser is signed in as, or as a visitor. None: he hasn't said. */
  kind?: 'own' | 'visitor';
  /** Signed in: whose secrets these are, so they never open anything for whoever signs in here next. Only in this tab. */
  who?: string;
  /** Who he was here until his sign-in was over: back at the door. Only the same one goes straight in from there. Whoever else has
   * signed in here meanwhile, in another tab, is asked first. */
  was?: string;
  /** What to say at the door first. */
  said?: string };
const read = (): Kept | undefined => { try { const k = JSON.parse(sessionStorage.getItem(KEY) ?? 'null'); return k && typeof k.tab === 'string' ? k : undefined; } catch { return undefined; } };
const hold = (tab: string) => new Promise<boolean>((ok) => {
  if (!navigator.locks) { ok(false); return; }
  navigator.locks.request('gfi.world.tab.' + tab, { ifAvailable: true }, (lock) => { ok(!!lock); return lock ? new Promise<void>(() => {}) : undefined; }).catch(() => ok(false));
});
async function thisTab(): Promise<Kept> {
  const kept = read();
  // (Reloading: the page before may take a moment to let go.)
  if (kept) for (let i = 0; i < 6; i++) { if (await hold(kept.tab)) return kept; await new Promise((ok) => setTimeout(ok, 50)); }
  // A copy, or a browser without locks, which can't tell: nothing that opens a place goes with it. Only who was here, and what to say of it.
  const tab = crypto.randomUUID();
  await hold(tab);
  return { tab, was: kept?.was, said: kept?.said };
}

/** Whether this server has made-up employees only: known once it has answered. */
let pretend = false;
/** It couldn't be reached as this page opened: the website is told who he is as soon as it can be. */
let untold = false;
const tellPass = (pass: Pass) => { if (pass.is === 'in' || pass.is === 'out') tellPage({ type: 'pass', wallet: pass.is === 'in' ? pass.wallet : null }); };
/** The website is told now, if it couldn't be before. */
const tellLate = () => { if (untold) { untold = false; void passNow().then(tellPass); } };
const ticket = (tab: Kept) => firstOf(async (signal) => {
  const r = await fetch('/ticket', { method: 'POST', body: JSON.stringify(pretend ? (as ? { as } : {}) : tab.kind === 'visitor' ? { visitor: true } : {}), signal });
  if (r.status === 401) throw new Nobody();
  if (r.ok) tellLate();
  if (!r.ok) throw new Error(`No ticket: ${r.status}`);
  return (await r.json()) as { ticket: string; wallet?: string };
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
/** The website has put the bunker away for another of its pages, or taken it out again. */
let rested = (_on: boolean) => {};
/** How a signature is going, for whoever stands at the door. */
let atDoor: ((s: Signing) => void) | undefined;
/** Let go of the place, or the spot in the queue, he has as somebody else. */
let depart = () => {};
/** Start this page again, but never while something waits in his wallet. Whoever serves it may be away as well: a page
 * that can't come back isn't let go of. */
let restarting = false;
const restart = () => {
  if (restarting) return;
  restarting = true; depart();
  let trying = false;
  const go = async () => {
    if (busy || trying) return;
    trying = true;
    await new Promise((ok) => setTimeout(ok, SENT));
    const there = await answers(location.href);
    trying = false;
    if (!there) setTimeout(go, 3000); else if (!busy) location.reload();
  };
  onBusy.add(go); void go();
};

/** Come in as another: signed in, or back at the door. */
let become: (kind: Kept['kind'], text?: string) => void = () => {};
/** Somebody else signed in here in another tab. Nothing more is asked for in this one: whoever sits here chooses. */
const toTheDoor = (): never => { become(undefined); throw new Error('Somebody else by now'); };

async function boot() {
  // Nothing to read, or to walk, until he's in.
  const hud = document.getElementById('hud')!;
  hud.style.visibility = 'hidden';
  onPage((m) => {
    if (m.type === 'busy') { busy = m.on; onBusy.forEach((f) => f()); }
    else if (m.type === 'active') touched();
    else if (m.type === 'rest') rested(!!m.on);
    else if (m.type === 'signing') atDoor?.(m);
    else if (m.type === 'entered') { if (atDoor) atDoor(m); else become('own'); }
    else if (m.type === 'left') become(undefined, m.text);
  });
  for (const what of ['pointerdown', 'keydown', 'touchstart']) window.addEventListener(what, () => touched(), { capture: true, passive: true });
  tellPage({ type: 'shared' });
  show = setupNotice((p) => press(p));

  const tab = await thisTab(); tab.claim ??= crypto.randomUUID();
  const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(tab)); } catch { /* full, or not allowed: a reload comes in afresh */ } };
  save();
  /** Somebody else from here on: what this tab held was the other's. His own bunker stays his own if he's in it. */
  const other = (kind: Kept['kind']) => { tab.kind = kind; tab.who = tab.secret = tab.wait = undefined; if (tab.own) tab.own = 'quiet'; };
  become = (kind, text) => { const was = tab.who ?? tab.was; depart(); depart = () => {}; other(kind); tab.was = kind ? undefined : was; if (!kind) { tab.own = undefined; tab.said = text; } save(); restart(); };
  const pass = await passNow();
  untold = pass.is === 'unknown'; pretend = pass.is === 'pretend' || (untold && !!as);
  if (pass.is === 'in' || pass.is === 'out') {
    tellPass(pass);
    // (Another tab may have signed in as somebody else since: then what this one kept is not his.)
    const stranger = pass.is === 'in' && !tab.kind && !!tab.was && tab.was !== pass.wallet; // (then he is asked at the door)
    if (pass.is === 'in' && !stranger && (tab.kind !== 'own' || tab.who !== pass.wallet)) { other('own'); tab.who = pass.wallet; tab.was = undefined; }
    if (pass.is === 'out' && tab.kind === 'own') { other(undefined); tab.own = undefined; }
    if (!tab.kind) {
      if (!within) tab.kind = 'visitor'; // (no website, so no wallet)
      else {
        tab.own = undefined;
        tellPage({ type: 'asking' }); tellPage({ type: 'door', on: true });
        const kind = await door(show, { press: (f) => { press = f; }, signing: (f) => { atDoor = f; } }, tab.said);
        atDoor = undefined; press = () => {}; show(); tellPage({ type: 'door', on: false });
        tab.kind = kind; tab.said = tab.was = undefined;
      }
    }
    save();
  }
  if (tab.own) await alone(tab, save, tab.own); else await together(tab, save);
}

/** What both kinds of line to the server need. */
const lines = (tab: Kept, save: () => void, nobody: () => void, another: () => void) => ({
  open: () => new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/world`) as unknown as Wire,
  ticket: async () => {
    const got = await ticket(tab).catch((why) => { if (why instanceof Nobody && !restarting) nobody(); throw why; }), { wallet } = got;
    // On the way out, as nobody or as somebody else: an answer that comes only now says nothing about who that is, or what he is told.
    if (restarting) throw new Error('On the way out');
    if (tab.kind !== 'visitor' && wallet && wallet !== tab.who) {
      if (tab.who) another();
      tab.kind = 'own'; tab.who = wallet; save(); tellPass({ is: 'in', wallet });
    }
    return got.ticket;
  },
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
    // His sign-in was over while he waited: to the door, whoever else is signed in here by now. Found out only as he asks for a
    // place: nobody any more, he stays where he is, and is asked at the door when he wants to go back; as another, he waits as that one.
    ...lines(tab, save, () => { if (queue.ended) { become(undefined); return; } tab.kind = undefined; why = tab.own = 'quiet'; save(); queue.quit(); }, () => { if (queue.ended) toTheDoor(); }),
    changed: () => draw(),
    go: () => { tab.own = undefined; save(); location.reload(); },
  });
  press = (p) => {
    if (p === 'reload') { location.reload(); return; }
    if (p === 'join' && !pretend && !tab.kind) { tab.own = undefined; save(); restart(); return; }
    if (p === 'join') { queue.join(); return; }
    why = tab.own = 'quiet'; save(); // out of the queue: a reload doesn't put him back in it
    queue.quit();
  };
  onBusy.add(() => queue.hold(busy)); queue.hold(busy);
  depart = () => queue.quit();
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
    if (why === 'full' && tab.wait) { spot = new Queue({ ...lines(tab, save, () => become(undefined), toTheDoor), changed: () => {}, go: () => {} }); spot.hold(busy); spot.start(); } // (his number is kept meanwhile)
    let trying = false;
    const swap = async () => {
      spot?.hold(busy);
      if (trying || busy || document.hidden) return;
      trying = true;
      await new Promise((ok) => setTimeout(ok, SENT));
      const there = await answers(location.href);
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
    paintPeople(); // (without a line, nobody knows)
    quiet = false; sign.phase(p === 'idle' && going === 'quiet' && busy ? 'down' : p); // (on his way out, and held up by his wallet: nothing moves here till then)
    if (p === 'here') { tellLate(); without = 0; if (!known) known = session.active(); came(true); }
    else if (p === 'full' || p === 'idle') home(p);
    else if (p === 'version' && !begun) home('version');
    else if (p === 'taken' && !begun) tellPage({ type: 'asking' });
  };

  // Whether he is counted in his room on everybody's map: remembered in this browser, and said on every line. He is, unless he says no.
  let shown = true;
  try { shown = localStorage.getItem(ON_MAP) !== 'no'; } catch { /* private mode */ }
  const whereabouts: Whereabouts = {
    get crowd() { return session.crowd; }, get shown() { return shown; },
    show: (on) => { shown = on; try { localStorage.setItem(ON_MAP, on ? 'yes' : 'no'); } catch { /* private mode */ } session.tellMap(); },
  };
  const session: Session = new Session({
    // As another since: the room, his look and what Doris said are the last one's, so the game starts again. He was in, or asked: at the
    // door, as that was another tab's doing. Else this page has only just been opened: as that one.
    ...lines(tab, save, () => become(undefined), () => { if (known || session.ended) toTheDoor(); become('own'); throw new Error('Somebody else by now'); }),
    secret: { get: () => tab.secret, set: (s) => { tab.secret = s; save(); } },
    away: () => idle.away(),
    act: () => crypto.randomUUID(),
    // (Out of sight, he misses it.)
    said: (id, line) => { if (!document.hidden) air.say(id, line); },
    emoted: (id, emote) => { if (!document.hidden) air.show(id, emote); },
    placed: (p) => { timeline.clear(); air.clear(); desk.clear(); if (p.back) timeline.snap(); sign.placed({ ...p, room: session.room }); },
    onMap: () => whereabouts.shown, crowd: paintPeople,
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
  // The same when the website shows another of its pages: the game is put to sleep in the middle of a step (src/site.ts).
  rested = (on) => { if (on) session.still(); else timeline.snap(); };
  depart = () => { going ??= 'quiet'; clearInterval(ticking); spot?.stop(); session.leave(); };
  session.start();

  const [came_] = await Promise.all([first, fonts]);
  if (!came_) { await alone(tab, save, going!); return; }
  begun = true;
  setupScreen();
  setupSound(true); // (music and the rooms' own sounds, as in his own bunker: each page makes its own, nothing of it goes over the line)
  setupTouch();
  setupShaders();
  // A room's own address: the world says where he is, so he asks to be taken there.
  openWing();
  const wanted = roomFromUrl().id;
  let start: Place = { room: session.room as RoomId, at: { ...session.pose } };
  if (new URLSearchParams(location.search).has('room') && wanted !== start.room) start = await session.travel(wanted).catch(() => ({ room: session.room, at: { ...session.pose } })) as Place;
  while (!session.whole) await new Promise((ok) => setTimeout(ok, 20));
  const seen = session.actors.get(session.self);
  if (seen?.kind !== 'human' || !(start.room in ROOMS)) throw new Error('The world has nobody here');

  const me = { ...employee(seen.look), id: 'me' };
  share({
    me, start, whereabouts,
    get frozen() { return session.frozen; },
    get between() { return session.between; },
    get line() { return session.line; },
    desk,
    get surface() { return session.room === 'lobby' ? session.surface : undefined; },
    openSurface: (open) => session.openSurface(open),
    doris: session.doris,
    fish: session.fish, offer,
    homes: session.homes,
    people: () => standing(session.actors.values()),
    chat: (over) => session.doris.chat(over),
    crew: () => new SharedCrew(session, timeline, wardrobe, air, desk, sheet),
    opened: (scene) => {
      seeTextures(scene.textures);
      // His own uniform stays for good: no room has to wait for it over a line that has just dropped.
      retain({ textures: scene.textures, events: { once() {} } } as unknown as Phaser.Scene, bodyKey(me), () => {});
    },
    moved: (here, at, facing, moving, seat) => session.moved(here, at, facing, moving, seat),
    taken: (seat) => session.taken(seat),
    get upright() { return session.upright; },
    walked: (to) => session.walked(to),
    travel: (to, by) => session.travel(to, by) as Promise<Place>,
    correction: (here) => session.correction(here) as Place | undefined,
  });
  session.fish.look(); setupHandbook(session.fish, () => session.room === 'reactor'); setupInventory();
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
