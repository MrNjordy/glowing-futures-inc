// What a browser and the world say to each other. Types only: nothing here runs, and
// nothing from the server is imported, so the browser can use this file as it is.
//
// Three audiences, kept apart by type:
//   ClientMessage   from one browser. Never trusted: the world checks every field.
//   PrivateMessage  to one connection. Never broadcast, never logged.
//   RoomMessage     to everyone in one room. Holds nothing about who is talking to whom.
//
// Marked "later": agreed, but the world doesn't answer it yet.

export const PROTOCOL = 1;

export type Dir = 'S' | 'W' | 'E' | 'N' | 'SW' | 'NW' | 'SE' | 'NE';
export type StaffId = 'bea' | 'len' | 'kit';
export type Npc = StaffId | 'doris';
/** An employee's look: the creator's traits, each a choice by number. No name, no wallet, no account. */
export type Look = Record<string, number>;

/** Every message carries `seq`, a whole number that only goes up on a connection.
 * `visit` is the number the world gave for this stay in this room (see `placed`), so a
 * message sent before a door or a journey can never act on the room after it.
 * `act` names one act, chosen by the browser and never reused: an act sent again, after a
 * lost connection or from another device, is refused as `repeated` and not done twice. */
export type ClientMessage =
  | { type: 'move'; seq: number; visit: number; x: number; y: number; facing: Dir; moving: boolean }
  | { type: 'door'; seq: number; visit: number; to: string }     // on foot, from beside that door. Send a move first
  | { type: 'travel'; seq: number; to: string }                  // from the map: any room open on it
  | { type: 'approach'; seq: number; visit: number; npc: Npc | null } // walking up to someone; null: changed my mind
  | { type: 'talk.request'; seq: number; visit: number; npc: 'doris' }
  | { type: 'talk.request'; seq: number; visit: number; npc: StaffId; act: string }
  | { type: 'talk.say'; seq: number; conv: number; text: string; act: string } // one short line a turn
  | { type: 'talk.end'; seq: number; conv: number }
  | { type: 'bell'; seq: number; visit: number };
  // later: hello{v, ticket}, emote{seq, id}, phrase{seq, id}, resync{seq}, and a place in Doris's queue

export type Refusal =
  | 'repeated'    // that seq has been used, or that act is already done
  | 'invalid'     // not a message this world understands
  | 'elsewhere'   // sent from an earlier visit, or for a room or person that isn't here
  | 'too-fast' | 'out-of-bounds' | 'too-far'
  | 'closed'      // no way through: not built, or not on the map
  | 'busy';       // neutral: never says with whom, or why

export type Clock = { utc: number; day: string; cycle: number; phase: number };

export type PrivateMessage =
  /** Here you are. `self` is your own actor in this room; it changes with every visit. */
  | { type: 'welcome'; permanent: boolean; clock: Clock; conv?: number }
  | { type: 'placed'; room: string; visit: number; self: string; x: number; y: number }
  /** After a refused move, stand at `at`. */
  | { type: 'refused'; seq: number; why: Refusal; at?: { x: number; y: number } }
  /** A colleague's answer to you alone. */
  | { type: 'answer'; seq: number; act: string; npc: StaffId; line: string }
  | { type: 'talk.grant'; seq: number; conv: number }
  | { type: 'talk.reply'; conv: number; act: string; line: string }
  | { type: 'talk.closed'; conv: number; why: 'done' | 'idle' | 'elsewhere' }
  | { type: 'bell'; seq: number; called: boolean }
  /** This employee is already here, on another connection: take it over by resuming. */
  | { type: 'taken' }
  /** The same employee is now on another connection. This one is finished. */
  | { type: 'replaced' }
  /** This connection is not in the world (never joined, or left). */
  | { type: 'gone' }
  /** The world has gone back to its last saved moment. Freeze, then join again. */
  | { type: 'stale' };

/** Everything a room may see of someone. `busy` means occupied, and nothing more. */
export type Actor =
  | { id: string; kind: 'human'; x: number; y: number; facing: Dir; moving: boolean; look: Look }
  | { id: StaffId; kind: 'staff'; x: number; y: number; facing: Dir; moving: boolean; busy: boolean }
  | { id: 'doris'; kind: 'doris'; x: number; y: number; facing: Dir; moving: boolean; busy: boolean }
  | { id: 'isotope'; kind: 'pet'; x: number; y: number; left: boolean; frame: number };

export type RoomView = { room: string; tick: number; actors: Actor[] };

export type RoomMessage =
  | { type: 'joined'; room: string; id: string }
  | { type: 'left'; room: string; id: string }
  /** Staff emotes last one tick, so they are sent, not found in a view. */
  | { type: 'emote'; room: string; id: string; emote: 'rad' | 'bang' | 'heart' }
  /** Something said aloud, once, as it starts. Views hold no words: whoever comes in late missed it. */
  | { type: 'line'; room: string; id: Npc; line: string };

/** To everyone, when the phase changes. */
export type ClockMessage = { type: 'clock' } & Clock;
