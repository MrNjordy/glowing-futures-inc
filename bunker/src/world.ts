import type Phaser from 'phaser';
import { ROOMS, type RoomId, doorFrom, levelOf, roomFromUrl } from './rooms';

// Going from room to room inside the running game: no page reload, so whatever lives on
// the page (later, a connected wallet) carries on. Each room is a fresh scene: the old
// one is shut down and removed (its objects, timers, tweens, lights, listeners and the
// textures it drew go with it) and the next one is built. The address follows, so a
// room's link can be shared, and the browser's back button goes back to the last room.
//
// Three ways in: by the elevator (the ride covers the change), through a doorway (a short
// fade, and he comes in at the doorway leading back), or straight there from the map.

/** How he comes into a room. */
export type Arrival =
  | { kind: 'lift'; from: number; to: number }   // by the elevator, from floor `from` to floor `to`
  | { kind: 'door'; from: RoomId }               // through the doorway that leads back to `from`
  | { kind: 'jump' };                            // from the map (or the back button): at its usual spot
export type RoomStart = { room: RoomId; arrival?: Arrival };

/** The fade's half, in ms: out, the room changes, in. About half a second in all. */
export const FADE = 240;

let game: Phaser.Game;
let make: (key: string) => Phaser.Scene;
let current = '';
let count = 0;
let roomNow: RoomId = 'lobby';
let busy = false;
const fadeEl = () => document.getElementById('fade')!;

function urlFor(id: RoomId) {
  const q = new URLSearchParams(location.search);
  if (id === 'lobby') q.delete('room'); else q.set('room', id);
  const s = q.toString();
  return location.pathname + (s ? '?' + s : '') + location.hash;
}

function start(s: RoomStart) {
  const old = current;
  current = `room-${++count}`;
  roomNow = s.room;
  if (old) { game.scene.stop(old); game.scene.remove(old); }
  game.scene.add(current, make(current), true, s);
}

/** The room is built: lift the fade (the scene calls this at the end of its create). */
export function roomReady() { fadeEl().classList.remove('on'); busy = false; }

/** How to get from the room he's in to `id`, for the back button: the doorway, the elevator, or straight. */
function arrivalFor(id: RoomId): Arrival {
  if (doorFrom(id, roomNow)) return { kind: 'door', from: roomNow };
  const a = levelOf(roomNow), b = levelOf(id);
  if (a && b && a.n !== b.n && ROOMS[id]?.elevator && ROOMS[roomNow]?.elevator) return { kind: 'lift', from: a.n, to: b.n };
  return { kind: 'jump' };
}

function change(id: RoomId, arrival: Arrival, push: boolean) {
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
  const room = roomFromUrl().id;
  history.replaceState({ room }, '', urlFor(room));
  start({ room });
  window.addEventListener('popstate', (e) => {
    const id = (e.state?.room as RoomId | undefined) ?? roomFromUrl().id;
    if (!(id in ROOMS) || id === roomNow) return;
    change(id, arrivalFor(id), false);
  });
}

/** Take him to another room: the elevator at the end of its ride, a doorway, the map. */
export function goTo(id: RoomId, arrival: Arrival) {
  if (busy || !(id in ROOMS)) return;
  change(id, arrival, true);
}

export const roomHere = () => roomNow;
