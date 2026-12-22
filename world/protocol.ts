// What a browser and the world say to each other. Types only: nothing here runs, and
// nothing from the server is imported, so the browser can use this file as it is.
//
// Three audiences, kept apart by type:
//   ClientMessage   from one browser. Never trusted: the world checks every field.
//   PrivateMessage  to one connection. Never broadcast, never logged.
//   RoomMessage     to everyone in one room. Holds nothing about who is talking to whom.
//
// Those are the world's own words. What really travels is at the end of this file:
// FromBrowser and FromServer, with the way in, the frames, and the visit on everything
// that belongs to one.
//
// Marked "later": agreed, but the server doesn't answer it yet.

export const PROTOCOL = 4;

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
  /** On foot, from beside that door. Send the last move first: `after` is its seq, and if
   * that move wasn't accepted the door is refused too. */
  | { type: 'door'; seq: number; visit: number; to: string; after: number }
  /** From the map: any room open on it. `by: 'lift'`: to another floor, from beside the lift. */
  | { type: 'travel'; seq: number; visit: number; to: string; by?: 'lift' }
  | { type: 'approach'; seq: number; visit: number; npc: Npc | null } // walking up to someone; null: changed my mind
  | { type: 'talk.request'; seq: number; visit: number; npc: 'doris' }
  | { type: 'talk.request'; seq: number; visit: number; npc: StaffId; act: string }
  | { type: 'talk.say'; seq: number; conv: number; text: string; act: string } // one short line a turn
  | { type: 'talk.end'; seq: number; conv: number }
  | { type: 'bell'; seq: number; visit: number };
  // later: emote{seq, id}, phrase{seq, id}, and a place in Doris's queue

export type Refusal =
  | 'repeated'    // that seq has been used, or that act is already done
  | 'invalid'     // not a message this world understands
  | 'elsewhere'   // sent from an earlier visit, or for a room or person that isn't here
  | 'too-fast' | 'out-of-bounds' | 'too-far'
  | 'closed'      // no way through: not built, or not on the map
  | 'busy'        // neutral: never says with whom, or why
  | 'unavailable'; // agreed, but not open yet: talking to Doris

export type Clock = { utc: number; day: string; cycle: number; phase: number };

export type PrivateMessage =
  /** Here you are. `self` is your own actor in this room; it changes with every visit. */
  | { type: 'welcome'; permanent: boolean; clock: Clock; conv?: number }
  /** `seq`: the door or journey this answers. None on coming in. */
  | { type: 'placed'; room: string; visit: number; self: string; x: number; y: number; seq?: number }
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

// ---------- on the wire ----------

/** The way in. Nothing else is heard before it.
 * A ticket works once. `resume` is the secret from the last `session`, for the same place.
 * `claim` is a secret the tab made for itself, the same on every line it opens. If the place
 * was last given to that tab, and nothing was heard from it since, the tab never got its
 * answer: it is let in again, without asking anyone. */
export type Opening =
  | { type: 'hello'; v: number; ticket: string; look?: Look; claim?: string }
  | { type: 'hello'; v: number; resume: string; claim?: string }
  /** "Continue here": only when someone asked for it, never by itself. */
  | { type: 'takeover'; challenge: string };

export type FromBrowser = Opening | ClientMessage
  /** The new secret is kept. Anything else sent after `session` says so too. */
  | { type: 'ready' }
  /** A frame was missed: one whole snapshot, please. */
  | { type: 'resync'; visit: number };

/** An actor in a frame. Doris's says whether she is seated at her desk. */
export type FrameActor = Exclude<Actor, { kind: 'doris' }> | (Extract<Actor, { kind: 'doris' }> & { home: boolean });
/** In a delta, someone already shown comes without their look: it can't change under one id. */
export type ActorChange = FrameActor | Omit<Extract<Actor, { kind: 'human' }>, 'look'>;

/** `rev` goes up by one with every frame sent, and starts again with every visit.
 * `ack`: the last seq the world dealt with, accepted or not.
 * `moved`: the last move accepted on this visit (0: none), and `pose` is where it left you.
 * After a refused move, go back to `pose` unless a later move has been accepted. */
type Frame = { visit: number; rev: number; tick: number; ack: number; moved: number; pose: { x: number; y: number } };
export type FrameMessage =
  | ({ type: 'snapshot'; actors: FrameActor[] } & Frame)
  /** What changed since `base`. If that isn't the frame you have, ask to `resync`. */
  | ({ type: 'delta'; base: number; changed: ActorChange[]; gone: string[] } & Frame);

type OfVisit<T> = T extends unknown ? T & { visit: number } : never;
type NoVisit = 'welcome' | 'placed' | 'taken' | 'replaced' | 'gone' | 'stale' | 'talk.grant' | 'talk.reply' | 'talk.closed';
export type FromServer =
  /** You're in. Keep this secret for this tab only: the one before stops working.
   * `fresh`: a new start, and no tab is known to have heard of it yet. Said again if the answer was
   * lost; never of a place that is only gone back to, or taken over from another tab. */
  | { type: 'session'; v: number; resume: string; fresh: boolean }
  | { type: 'version'; need: number }
  /** Already here, somewhere else. `challenge` is for a `takeover` on this connection, once.
   * `holder` names whoever has the place: the same for as long as that tab has it, its line lost
   * and found included, and never the same for another. A click is for that one, and no other. */
  | { type: 'taken'; challenge: string; holder: string }
  /** The same employee is now on another connection, `holder`. This one is finished. */
  | { type: 'replaced'; holder: string }
  | { type: 'welcome'; permanent: boolean; clock: Clock }
  | Extract<PrivateMessage, { type: 'placed' | 'gone' | 'stale' }>
  | OfVisit<Exclude<PrivateMessage, { type: NoVisit }>>
  | OfVisit<RoomMessage> | ClockMessage | FrameMessage;

/** Why the server closed a connection. */
export const CLOSED = { invalid: 4000, replaced: 4001, version: 4002, gone: 4003, flooded: 4004, waited: 4005, slow: 4006, full: 4007, stale: 4010, stopping: 4011 } as const;
