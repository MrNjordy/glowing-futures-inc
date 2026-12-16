import type Phaser from 'phaser';
import { ROOMS, type RoomId, roomFromUrl } from './rooms';

// Going from room to room inside the running game: no page reload, so whatever lives on
// the page (later, a connected wallet) carries on. Each room is a fresh scene: the old
// one is shut down and removed (its objects, timers, tweens, lights, listeners and the
// textures it drew go with it) and the next one is built. The address follows, so a
// room's link can be shared, and the browser's back button goes back to the last room.

/** How he comes into a room: by the elevator, from level `from` to level `to`. */
export type Arrival = { from: number; to: number };
export type RoomStart = { room: RoomId; arrival?: Arrival };

let game: Phaser.Game;
let make: (key: string) => Phaser.Scene;
let current = '';
let count = 0;
let roomNow: RoomId = 'lobby';
/** Set by the scene while it is up: the elevator's level for a room, for the back button's ride. */
let levelFor: (id: RoomId) => number | undefined = () => undefined;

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

/** At boot: the room in the address (?room=mine), or the Lobby. */
export function startWorld(g: Phaser.Game, factory: (key: string) => Phaser.Scene, levels: (id: RoomId) => number | undefined) {
  game = g; make = factory; levelFor = levels;
  const room = roomFromUrl().id;
  history.replaceState({ room }, '', urlFor(room));
  start({ room });
  window.addEventListener('popstate', (e) => {
    const id = (e.state?.room as RoomId | undefined) ?? roomFromUrl().id;
    if (!(id in ROOMS) || id === roomNow) return;
    const from = levelFor(roomNow), to = levelFor(id);
    // Back (or forward) by the elevator if both rooms have it; else straight in.
    setTimeout(() => start({ room: id, arrival: from !== undefined && to !== undefined ? { from, to } : undefined }));
  });
}

/** Take him to another room (the elevator calls this at the end of the ride). */
export function goTo(id: RoomId, arrival?: Arrival) {
  // Outside the game's own step, so the old scene is gone before the new one is built.
  setTimeout(() => {
    history.pushState({ room: id }, '', urlFor(id));
    start({ room: id, arrival });
  });
}
