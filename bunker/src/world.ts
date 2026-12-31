import type Phaser from 'phaser';
import type { BunkerScene } from './BunkerScene';
import type { Facing } from './player';
import { type Link, ROOMS, type RoomId, levelOf, linksOf, planProblems, roomFromUrl } from './rooms';
import { SWAP } from './doors';
import { droppedWalls, dropStill, takeStill } from './neighbours';
import { phone } from './sharp';
import { noteCrossing, timed } from './timing';
import { tellRoom } from './site';
import { shared, type Place } from './net/seam';

// Going from room to room inside the running game: no page reload, so whatever lives on
// the page (later, a connected wallet) carries on. The address follows, so a room's link
// can be shared, and the browser's back button goes back to the last room.
//
// A floor is one continuous place. Each room is its own scene; the one he's in runs, and
// the rooms it opens onto stand ready beside it, built a little at a time and then asleep,
// shown as still pictures (src/neighbours.ts). Walking through a doorway wakes the next
// room and puts the last one to sleep in the same frame: nothing fades, nothing loads.
// Rooms further off are freed: their objects, timers, tweens, lights, listeners and the
// textures they drew go with them.
//
// The other ways in start afresh: by the elevator (the ride covers the change), or
// straight there from the map or the back button (a quick fade).

/** How he comes into a room, other than on foot. */
export type Arrival =
  | { kind: 'lift'; from: number; to: number; at?: { x: number; y: number } } // by the elevator, from floor `from` to floor `to`, and out to `at` if the shared world says where
  | { kind: 'door'; from: RoomId }               // the back button: at the doorway that leads back to `from`
  | { kind: 'hatch'; face: Facing }              // shared: by a door in the Residential Wing, and which way he looks then
  | { kind: 'jump' };                            // from the map: at its usual spot
export type RoomStart = { room: RoomId; arrival?: Arrival; standby?: boolean; /** Not at its usual spot: where the shared world says. */ at?: { x: number; y: number } };

/** The fade's half, in ms: out, the room changes, in. About half a second in all. */
export const FADE = 240;

/** Rooms that are on no plan (src/bar.ts, src/den.ts): the address, the page round the game and the map go on saying he's in the Mine. */
const HIDDEN: readonly RoomId[] = ['bar', 'den'];
export const isHidden = (id: RoomId) => HIDDEN.includes(id);
/** In front of the rocks: where he comes back up, or finds himself if the page was opened again while he was down there. */
const ROCKS = { x: 1.6, y: 1.7 }, DOWN = 'gfi.down-there';
const wasDown = () => { try { return sessionStorage.getItem(DOWN) !== null; } catch { return false; } };
const noteDown = (down: boolean) => { try { if (down) sessionStorage.setItem(DOWN, '1'); else sessionStorage.removeItem(DOWN); } catch { /* private mode */ } };

let game: Phaser.Game;
let make: (key: string) => Phaser.Scene;
let count = 0;
let roomNow: RoomId = 'lobby';
let busy = false;
/** The room he's in, the ones ready beside it, the one being made ready, and what to free once it's out of sight. */
let live: BunkerScene | undefined;
const ready = new Map<RoomId, BunkerScene>();
let making: { id: RoomId; key: string; scene?: BunkerScene } | undefined;
let since = 0;
let crossing: Link | undefined;
const fadeEl = () => document.getElementById('fade')!;

function urlFor(id: RoomId) {
  const q = new URLSearchParams(location.search);
  if (id === 'lobby') q.delete('room'); else q.set('room', id);
  const s = q.toString();
  return location.pathname + (s ? '?' + s : '') + location.hash;
}

function add(s: RoomStart) {
  const key = `room-${++count}`;
  game.scene.add(key, make(key), true, s);
  return key;
}
function free(key: string, id: RoomId) { game.scene.stop(key); game.scene.remove(key); dropStill(game, id); }

/** Leave everything and start in a room. */
function start(s: RoomStart) {
  if (live) free(live.sys.settings.key, live.room.id);
  ready.forEach((r, id) => free(r.sys.settings.key, id)); ready.clear();
  if (making) free(making.key, making.id);
  live = making = crossing = undefined;
  roomNow = s.room;
  add(s);
}

/** A room is built (the scene calls this at the end of its create): he's in it, or it stands by. */
export function roomReady(scene: BunkerScene, standby: boolean) {
  if (standby) { if (making) making.scene = scene; return; }
  live = scene; since = 0;
  noteDown(isHidden(scene.room.id));
  tellRoom(isHidden(scene.room.id) ? 'mine' : scene.room.id);
  fadeEl().classList.remove('on'); busy = false;
}

/** Whether the room through a doorway is there to walk into (its door stays shut until it is). */
export const isReady = (id: RoomId) => ready.has(id);

/** He's through a doorway: the two rooms swap at the end of this frame. */
export function cross(l: Link) { crossing = l; }

function swap(l: Link) {
  const from = live!, to = ready.get(l.to);
  if (!to) return;
  const id = from.room.id, drop = droppedWalls(id, to.room.id);
  from.leave();
  const still = takeStill(from, to.room.id);
  const sinks = (['nw', 'ne'] as const).filter((w) => drop[w]).map((w) => ({ wall: w, still: takeStill(from, to.room.id, w) }));
  const lit = from.beside.map((b) => b.id);
  to.enter(from, l, still, sinks, sinks.length ? takeStill(from, to.room.id, 'props') : undefined);
  from.beside = [];
  from.sys.sleep(); to.sys.wake();
  ready.delete(l.to); ready.set(id, from);
  // The rooms beside the last one go dark; the ones beside this one, if they're ready, show.
  for (const b of ready.values()) {
    if (b === from) continue;
    const next = linksOf(l.to).some((k) => k.to === b.room.id);
    if (next) to.showBeside(b.room.id, takeStill(b, to.room.id), { alpha: lit.includes(b.room.id) ? 1 : 0 });
  }
  live = to; since = 0;
  roomNow = to.room.id;
  shared?.walked(roomNow);
  history.pushState({ room: roomNow }, '', urlFor(roomNow));
  tellRoom(roomNow);
}

/** On a phone, frames to leave free after a piece that took a while, so one slow frame never follows another. */
const REST = 3, LONG = 3; // (frames; ms)
let rest = 0;

/** Once a frame, after the game's own step: the swap, then the rooms next door, a piece at a time. */
function tend(dt: number) {
  if (!live) return;
  if (shared) { if (busy) { crossing = undefined; return; } settle(live); }
  if (crossing) { const l = crossing; crossing = undefined; timed(`into ${l.to}`, () => swap(l)); noteCrossing(l.to); return; }
  since += dt;
  if (rest > 0) { rest--; return; }
  if (since < SWAP + 0.15 || live.hold) return; // not while he's on his way in
  const wanted = new Set(linksOf(live.room.id).map((l) => l.to));
  for (const [id, r] of ready) if (!wanted.has(id)) { ready.delete(id); timed(`free ${id}`, () => free(r.sys.settings.key, id)); return; }
  if (making) {
    const { scene, id, key } = making;
    if (!scene) return; // still loading its pictures
    if (!wanted.has(id)) { making = undefined; free(key, id); return; }
    const began = performance.now(), all = timed(`build ${id}`, () => scene.buildMore());
    if (phone && performance.now() - began > LONG) rest = REST;
    if (!all) return;
    making = undefined; ready.set(id, scene);
    const here = live;
    timed(`picture ${id}`, () => here.showBeside(id, takeStill(scene, here.room.id)));
    return;
  }
  for (const id of wanted) if (!ready.has(id)) { making = { id, key: '' }; making.key = add({ room: id, standby: true }); return; }
}

/** How to get from the room he's in to `id`, for the back button: the doorway, the elevator, or straight. */
function arrivalFor(id: RoomId): Arrival {
  if (linksOf(id).some((l) => l.to === roomNow)) return { kind: 'door', from: roomNow };
  const a = levelOf(roomNow), b = levelOf(id);
  if (a && b && a.n !== b.n && ROOMS[id]?.elevator && ROOMS[roomNow]?.elevator) return { kind: 'lift', from: a.n, to: b.n };
  return { kind: 'jump' };
}

/** Shared: a room asked for (by the back button) while he was already on his way somewhere, and on
 * which line: once that has gone he may be a new arrival, whether or not anything was drawn meanwhile. */
let wish: { id: RoomId; line: number } | undefined;

/**
 * Shared: the world is asked first, and says where he is. The screen stays dark, or the
 * elevator's doors shut, until it has; if it says no, or can't be reached, he's where he was.
 */
async function journey(place: Promise<Place>, arrival: Arrival, push: boolean) {
  const lift = arrival.kind === 'lift';
  busy = true;
  if (!lift) fadeEl().classList.add('on');
  const [to] = await Promise.all([place.catch(() => undefined), new Promise((ok) => setTimeout(ok, lift ? 0 : FADE))]);
  const room = to?.room ?? roomNow;
  if (to && push) history.pushState({ room }, '', urlFor(room)); else history.replaceState({ room }, '', urlFor(room));
  if (to) start({ room, arrival: lift ? { ...arrival, at: to.at } : arrival, at: to.at });
  else if (live?.hold) { const n = levelOf(room)!.n; start({ room, arrival: { kind: 'lift', from: n, to: n } }); } // out of the elevator, where he got in
  else { fadeEl().classList.remove('on'); busy = false; }
}

/** Whatever is open over the game (the map, a poster) is about the room he was in. */
const shut = () => document.querySelectorAll<HTMLElement>('.overlay').forEach((o) => { o.hidden = true; });

/** Shared, once a frame: put right whatever the world sees differently. */
function settle(here: BunkerScene) {
  if (crossing) return;
  const c = shared!.correction(roomNow);
  if (c && c.room !== roomNow) { shut(); void journey(Promise.resolve(c), { kind: 'jump' }, false); return; }
  if (c) here.pull(c.at);
  if (!wish || shared!.frozen || wish.line !== shared!.line) { wish = undefined; return; }
  const { id } = wish; wish = undefined;
  if (id !== roomNow) void journey(shared!.travel(id), { kind: 'jump' }, false);
}

function change(id: RoomId, arrival: Arrival, push: boolean) {
  if (shared) { void journey(shared.travel(id, arrival.kind === 'lift' ? 'lift' : arrival.kind === 'hatch' ? 'door' : undefined), arrival, push); return; }
  const go = () => { if (push) history.pushState({ room: id }, '', urlFor(id)); start({ room: id, arrival }); };
  // Outside the game's own step, so the old scene is gone before the new one is built.
  if (arrival.kind === 'lift') { setTimeout(go); return; }
  busy = true;
  fadeEl().classList.add('on');
  setTimeout(go, FADE);
}

/** At boot: the room in the address (?room=mine), or the Lobby. */
export function startWorld(g: Phaser.Game, factory: (key: string) => Phaser.Scene) {
  game = g; make = factory;
  for (const p of planProblems()) console.error(`[bunker] floor plan: ${p}`);
  g.events.on('poststep', (_t: number, dtMs: number) => tend(Math.min(dtMs, 50) / 1000));
  const room = shared?.start.room ?? roomFromUrl().id;
  history.replaceState({ room }, '', urlFor(room));
  start({ room, at: shared?.start.at ?? (room === 'mine' && wasDown() ? ROCKS : undefined) });
  window.addEventListener('popstate', (e) => {
    const id = (e.state?.room as RoomId | undefined) ?? roomFromUrl().id;
    if (shared) {
      // Always as from the map: he may be nowhere near the door or the elevator that once led there.
      const { line } = shared;
      wish = id in ROOMS && id !== roomNow && line && !(shared.frozen && !busy) ? { id, line } : undefined;
      if (!busy) history.replaceState({ room: roomNow }, '', urlFor(roomNow));
      return;
    }
    if (!(id in ROOMS) || isHidden(id) || id === roomNow) return;
    change(id, arrivalFor(id), false);
  });
}

/** Take him straight to another room: the elevator at the end of its ride, or the map. */
export function goTo(id: RoomId, arrival: Arrival) {
  if (busy || !(id in ROOMS)) return;
  if (shared?.frozen && arrival.kind !== 'lift') return; // (the elevator opens its doors again)
  change(id, arrival, true);
}

/** Through the rocks, the stairs or the curtain: a fade, and the address says nothing. */
export function slip(to: 'bar' | 'den' | 'mine', at: { x: number; y: number } | undefined = to === 'mine' ? ROCKS : undefined) {
  if (busy || shared) return;
  busy = true;
  fadeEl().classList.add('on');
  setTimeout(() => start({ room: to, arrival: { kind: 'jump' }, at }), FADE);
}

export const roomHere = () => roomNow;

/** For the website round the game: take him to a room, wherever he is; false if it has to wait (a ride, a fade). */
export function summon(id: string) {
  if (!(id in ROOMS) || isHidden(id)) return true; // no such room: nothing to wait for
  if (busy || !live || live.hold) return false;
  // Shared: the world is asked, and may say no, or not just now. So it isn't done until he's there.
  if (shared) { if (id === roomNow) return true; if (shared.frozen) return false; shut(); goTo(id as RoomId, { kind: 'jump' }); return false; }
  shut();
  if (id !== roomNow) goTo(id, { kind: 'jump' });
  return true;
}
/** Whether something has hold of him (an elevator ride, a fade between rooms). */
export const inTransit = () => busy || !live || live.hold;
