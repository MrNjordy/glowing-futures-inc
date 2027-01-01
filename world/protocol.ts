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

export const PROTOCOL = 14;

import type { Kind, Pull } from '../bunker/src/fishing/catches';
import type { Crafted, Material, Stock } from '../bunker/src/crafting/numbers';
import type { PieceId, Turn } from '../bunker/src/homes/pieces';
import type { Residence } from '../bunker/src/homes/plan';
import type { Goods } from '../bunker/src/store/prices';

export type Dir = 'S' | 'W' | 'E' | 'N' | 'SW' | 'NW' | 'SE' | 'NE';
export type StaffId = 'bea' | 'len' | 'kit';
export type Npc = StaffId | 'doris';
/** Somebody's fishing rod, as the room sees it: up, the line out, reeling in, or with what they caught on it (its length in cm). */
export type Rod = { is: 'up' | 'out' | 'reel' } | { is: 'shown'; kind: Kind; cm: number };
/** An employee's look: the creator's traits, each a choice by number. No name, no wallet, no account. */
export type Look = Record<string, number>;

/** Somebody's room, as everybody in it sees it: its number, the name if they want it on the door, and what stands there. A tank has the
 * fish in it. `as`: a larger room than everybody starts with. `open`: somebody has opened it. `look`: what a frame or a window shows, if not the first there is. `plate`: its owner
 * hammered it together without a mistake, and it has the maker's plate. Nothing about what they've
 * put away or what is in their account, or who is there. */
export type HomeView = { n: number; name?: string; as?: Residence; pieces: { id: number; what: PieceId; x: number; y: number; turn: Turn; off?: true; open?: true; look?: string; plate?: true; fish?: { kind: Kind; cm: number }[] }[] };
/** A stretch of the Residential Wing (`k` counts them): whose doors there are, and whether it goes on. A number that isn't there is
 * vacant. `in`: they are in their room just now. Only of somebody who lets the map show them. */
export type WingView = { k: number; more: boolean; doors: { n: number; name?: string; in?: true }[] };
/** Where a piece is to stand: its corner nearest the back of the room, in half tiles. */
export type Spot = { id: number; x: number; y: number; turn: Turn };
/** One thing in somebody's own inventory. `cm`: a fish. */
export type Thing = { id: number; what: PieceId | Kind; cm?: number; look?: string; plate?: true };
/** One of their own fish in one of their own tanks, by both their numbers. */
export type Fry = { id: number; in: number; what: Kind; cm: number };
/** What they have found, made of it and planted, for them alone. `day`: today, as the world counts days. `have`: their materials. `found`: how many of the recipes that
 * are found (bunker/src/crafting/numbers.ts). `all`, `left`: how many things lie in the whole bunker for them today, and how many still do. `here`: the ones in this
 * room. `bed`: the day they planted the mushrooms that are in theirs. */
export type Salvage = { day: number; have: Stock; found: number; all: number; left: number; here: { n: number; what: Material | 'recipe'; x: number; y: number }[]; bed?: number };

/** Every message carries `seq`, a whole number that only goes up on a connection.
 * `visit` is the number the world gave for this stay in this room (see `placed`), so a
 * message sent before a door or a journey can never act on the room after it.
 * `act` names one act, chosen by the browser and never reused: an act sent again, after a
 * lost connection or from another device, is refused as `repeated` and not done twice. */
export type ClientMessage =
  /** Where they stand. `seat`: and that they sit, on that one (world/core/seats.ts). Left out: they're on their feet. If it
   * can't be had, or somebody else is on it, the rest counts all the same: the next frame has them without one. */
  | { type: 'move'; seq: number; visit: number; x: number; y: number; facing: Dir; moving: boolean; seat?: number }
  /** On foot, from beside that door. Send the last move first: `after` is its seq, and if
   * that move wasn't accepted the door is refused too. */
  | { type: 'door'; seq: number; visit: number; to: string; after: number }
  /** From the map: any room open on it, and any employee's own room. `by: 'lift'`: to another floor, from beside the lift. `door`: into
   * somebody's room or out of it, or along the wing, from in front of that door. */
  | { type: 'travel'; seq: number; visit: number; to: string; by?: 'lift' | 'door' }
  | { type: 'approach'; seq: number; visit: number; npc: Npc | null } // walking up to someone; null: changed my mind
  | { type: 'talk.request'; seq: number; visit: number; npc: 'doris' }
  | { type: 'talk.request'; seq: number; visit: number; npc: StaffId; act: string }
  /** Out of the line for Doris. */
  | { type: 'talk.leave'; seq: number; visit: number }
  /** Yes or no to `talk.offer`, by its number. */
  | { type: 'talk.accept' | 'talk.pass'; seq: number; offer: number }
  /** One short line a turn. `turn` counts them, from 1 in each conversation. `retry`: the turn this
   * one is instead of, which stalled or was cut off. If that one was answered after all, the same
   * answer comes again and nothing is done twice. */
  | { type: 'talk.say'; seq: number; conv: number; turn: number; text: string; act: string; retry?: number }
  /** That answer is on the screen. `turn: 0`: that the conversation is over. Until then it's kept, and
   * said again to the same person if their line is lost. */
  | { type: 'talk.heard'; seq: number; conv: number; turn: number }
  | { type: 'talk.end'; seq: number; conv: number }
  | { type: 'morale'; seq: number; visit: number; code: import('./morale').Choice }
  | { type: 'bell'; seq: number; visit: number }
  /** A rod taken up at the Reactor Room's pool, where they stand or sit, or put down. A step puts it down too. */
  | { type: 'fish.rod'; seq: number; visit: number; on: boolean }
  /** A cast, by the page's own number for it: 1, and one more each time while they hold that rod. Said again with the same number, it gets
   * the same answer, and so do the two after it. `strike`: in time, as the page saw it. `land`: it's out of the water. `miss`: too late.
   * `swim`: the occupant this cast was to bring is passing now. */
  | { type: 'fish.cast' | 'fish.strike' | 'fish.land' | 'fish.miss' | 'fish.swim'; seq: number; visit: number; cast: number }
  /** What have I caught so far? */
  | { type: 'fish.book'; seq: number; visit: number }
  /** In their own room: that piece there, from their inventory or from where it stands, and turned like that. `and`: another in the same move, as
   * the two change places: both, or neither. Back into the inventory. That fish into that tank, or `null`: none, and `out` is the one that comes out, or
   * all of them without it. Each says how it is to be, so said twice it's done once. */
  | ({ type: 'home.put'; seq: number; visit: number; and?: Spot } & Spot)
  | { type: 'home.away'; seq: number; visit: number; id: number }
  | { type: 'home.fill'; seq: number; visit: number; id: number; fish: number | null; out?: number }
  /** What a frame or a window of theirs shows. */
  | { type: 'home.look'; seq: number; visit: number; id: number; look: string }
  /** A lamp, in whichever room they're in. Something that opens. A bottle, from beside a cooler there. */
  | { type: 'home.lamp'; seq: number; visit: number; id: number; on: boolean }
  | { type: 'home.open'; seq: number; visit: number; id: number; open: boolean }
  | { type: 'home.bottle'; seq: number; visit: number; id: number }
  /** Wherever they are: what is in my inventory? A fish of mine back in the water. My name on my door, or not. Who has their name on theirs? */
  | { type: 'things'; seq: number }
  | { type: 'things.free'; seq: number; id: number }
  /** Those things of mine for that much, fish or pieces from the store, all of them or none, into my bunker account. Each has a number of its own that is never used again, so said twice they are
   * sold once. */
  | { type: 'things.sell'; seq: number; ids: number[]; caps: number }
  /** In the Company Store: that, for the price it says there. The act is this one purchase. */
  | { type: 'buy'; seq: number; visit: number; what: Goods; caps: number; act: string }
  /** From beside it: one of today's finds, by its number for that day. At the workbench: that, out of my materials; the act is this one piece, and `clean`: there
   * was no mistake in it, so it gets the maker's plate. (How it was hammered is the page's word: see world/README.md.) At the bathtub:
   * mushrooms into my bed, or the ones I planted that day out of it. Each is done once, however often it is said. */
  | { type: 'find'; seq: number; visit: number; day: number; n: number }
  | { type: 'craft'; seq: number; visit: number; what: Crafted; clean: boolean; act: string }
  | { type: 'bed.plant'; seq: number; visit: number }
  | { type: 'bed.pick'; seq: number; visit: number; planted: number }
  | { type: 'home.name'; seq: number; on: boolean }
  | { type: 'homes'; seq: number }
  /** The big door in the Lobby, from beside it. The same door for everybody. */
  | { type: 'surface'; seq: number; visit: number; open: boolean };

export type Refusal =
  | 'repeated'    // that seq has been used, or that act is already done
  | 'invalid'     // not a message this world understands
  | 'elsewhere'   // sent from an earlier visit, or for a room or person that isn't here
  | 'too-fast' | 'out-of-bounds' | 'too-far'
  | 'closed'      // no way through: not built, or not on the map. In their room: somebody couldn't get out any more
  | 'full'        // as many as there can be
  | 'changed'     // not for that price, or not on sale today, or another day has begun
  | 'short'       // there isn't as much in their account, or not the materials
  | 'busy';       // neutral: never says with whom, or why

export type Clock = { utc: number; day: string; cycle: number; phase: number };

export type PrivateMessage =
  /** Here you are. `self` is your own actor in this room; it changes with every visit. `home`: the number of their own room. */
  | { type: 'welcome'; permanent: boolean; clock: Clock; home?: number }
  /** `seq`: the door or journey this answers. None on coming in, or if they were put there. `home`, `wing`: what is there, if it's such a
   * room. `mine`: it's their own. `salvage`: what they have found, and what lies here for them; a visitor has none. */
  | { type: 'placed'; room: string; visit: number; self: string; x: number; y: number; seq?: number; home?: HomeView; wing?: WingView; mine?: true; salvage?: Salvage }
  /** After a refused move, stand at `at`. */
  | { type: 'refused'; seq: number; why: Refusal; at?: { x: number; y: number } }
  /** A colleague's answer to you alone. */
  | { type: 'answer'; seq: number; act: string; npc: StaffId; line: string }
  /** All of Doris's from here on is for one connection. In the line: your own position, and nothing about
   * anybody else's. `line`: if she says something about it. */
  | { type: 'talk.place'; place: number; line?: string }
  /** She has time for you: `accept` or `pass` within `ms`. `back`: she'd like a word herself. */
  | { type: 'talk.offer'; offer: number; kind: 'turn' | 'back'; ms: number }
  /** `seq`: what this answers, if she could at once. */
  | { type: 'talk.grant'; seq?: number; conv: number; line: string }
  | { type: 'talk.reply'; conv: number; turn: number; act: string; line: string }
  /** No answer in time. She hasn't refused: ask again, or leave it. */
  | { type: 'talk.stalled'; conv: number; turn: number }
  /** Back in the same conversation, after `turn` turns. `retry`: the last was cut off, or stalled. */
  | { type: 'talk.resumed'; conv: number; turn: number; retry?: number }
  /** Over. `conv: 0`: a place in the line, or an offer. `later`: she's needed elsewhere. `no`: she'd rather
   * not. `turn`: somebody else's. `line`: her last word, if she has one. */
  | { type: 'talk.closed'; conv: number; why: 'done' | 'idle' | 'elsewhere' | 'expired' | 'later' | 'no' | 'turn'; line?: string }
  | { type: 'bell'; seq: number; called: boolean }
  /** What a cast is like to play: seconds to the bite, to strike in, and to reel. `shadow`: about how big it is. Not what it is. */
  | { type: 'fish.line'; cast: number; wait: number; bite: number; reel: number; shadow: number; pulls: Pull[]; occupant?: number }
  /** Struck: this is on the line. */
  | { type: 'fish.on'; cast: number; kind: Kind; cm: number }
  /** Landed, and counted: how many of that kind it makes, and the biggest, in millimetres. `put`: into their inventory, or back in the water because
   * that's full. Left out: they have none. `id`: its number there. */
  | { type: 'fish.card'; cast: number; kind: Kind; cm: number; n: number; best: number; put?: 'kept' | 'back'; id?: number }
  /** Everything caught: how many of each kind, and the biggest in millimetres. `kept`: it is still there next time. */
  | { type: 'fish.book'; kept: boolean; all: Partial<Record<Kind, readonly [n: number, best: number]>> }
  /** What they have found is different, or another day has begun. */
  | { type: 'salvage'; salvage: Salvage }
  /** What is in their inventory. `tanks`: the fish in their tanks. `fish`: how many they have, those included. `caps`: what is in their bunker account. `as`: what they live in. `name`: whether it's on their door; `none`: there is none to put there. */
  | { type: 'things'; home: number; all: Thing[]; tanks: Fry[]; fish: number; caps: number; as: Residence; name: 'on' | 'off' | 'none' }
  /** Who has their name on their door, and the highest number there is. */
  | { type: 'homes'; last: number; names: { n: number; name: string }[] }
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
  /** `seat`: they sit, on that one. Nobody else does. */
  | { id: string; kind: 'human'; x: number; y: number; facing: Dir; moving: boolean; seat?: number; rod?: Rod; look: Look }
  | { id: StaffId; kind: 'staff'; x: number; y: number; facing: Dir; moving: boolean; busy: boolean }
  | { id: 'doris'; kind: 'doris'; x: number; y: number; facing: Dir; moving: boolean; busy: boolean }
  | { id: 'isotope'; kind: 'pet'; x: number; y: number; left: boolean; frame: number };

export type RoomView = { room: string; tick: number; actors: Actor[] };

export type RoomMessage =
  | { type: 'morale'; room: string; id: string; code: import('./morale').Choice }
  | { type: 'joined'; room: string; id: string }
  | { type: 'left'; room: string; id: string }
  /** Staff emotes last one tick, so they are sent, not found in a view. */
  | { type: 'emote'; room: string; id: string; emote: 'rad' | 'bang' | 'heart' }
  /** The nine-metre occupant passes, in the pool. */
  | { type: 'swim'; room: string }
  /** Somebody there took a bottle from that cooler. */
  | { type: 'bottle'; room: string; id: string; from: number }
  /** Something in that room, or on the doors of that stretch, is different: all of it, as it is now. */
  | { type: 'home'; room: string; home: HomeView }
  | { type: 'wing'; room: string; wing: WingView }
  /** Something said aloud, once, as it starts. Views hold no words: whoever comes in late missed it. */
  | { type: 'line'; room: string; id: Npc; line: string };

/** To everyone, when the phase changes. */
export type ClockMessage = { type: 'clock' } & Clock;

// ---------- on the wire ----------

/** The way in. Nothing else is heard before it.
 * A ticket works once. `resume` is the secret from the last `session`, for the same place.
 * `claim` is a secret the tab made for itself, the same on every line it opens. If the place
 * was last given to that tab, and nothing was heard from it since, the tab never got its
 * answer: it is let in again, without asking anyone.
 * `queue`: what to do about a full bunker. `full`: in if there is room, else into the line for a place.
 * `always`: into the line either way, so nobody comes in on this connection. Left out: it is closed.
 * `wait` is the secret from `waiting`: back to that spot in the line. With `take`, on the place held for
 * them, if one is. */
export type Opening =
  | { type: 'hello'; v: number; ticket: string; look?: Look; claim?: string; queue?: 'full' | 'always' }
  | { type: 'hello'; v: number; wait: string; look?: Look; claim?: string; take?: true }
  | { type: 'hello'; v: number; resume: string; claim?: string }
  /** "Continue here": only when someone asked for it, never by itself. */
  | { type: 'takeover'; challenge: string };

export type FromBrowser = Opening | ClientMessage
  /** The answer to `ping`, at once, wherever they are on the way in. */
  | { type: 'pong'; n: number }
  /** The new secret is kept. Anything else sent after `session` says so too. */
  | { type: 'ready' }
  /** A frame was missed: one whole snapshot, please. */
  | { type: 'resync'; visit: number }
  /** Somebody is there: a click, a key or a touch lately, or something of theirs that mustn't be disturbed. Which, and
   * what, isn't said. Nothing for a quarter of an hour, and the place goes to somebody else. */
  | { type: 'active' }
  /** Whether they may be counted in their room on everybody's map. Said once they're in, on every line: until then, only
   * the total counts them. */
  | { type: 'map'; on: boolean }
  /** Out of the bunker, for good and at once. */
  | { type: 'leave' }
  /** In the line. Yes to the place held for them: it is kept while their page starts again. */
  | { type: 'take' }
  /** Out of the line, offered a place or not. */
  | { type: 'quit' }
  /** Not just now: they keep their spot, and offers go to the next. */
  | { type: 'hold'; on: boolean };

/** An actor in a frame. Doris's says whether she is seated at her desk. */
export type FrameActor = Exclude<Actor, { kind: 'doris' }> | (Extract<Actor, { kind: 'doris' }> & { home: boolean });
/** In a delta, someone already shown comes without their look: it can't change under one id. */
export type ActorChange = FrameActor | Omit<Extract<Actor, { kind: 'human' }>, 'look'>;

/** `rev` goes up by one with every frame sent, and starts again with every visit.
 * `ack`: the last seq the world dealt with, accepted or not.
 * `moved`: the last move accepted on this visit (0: none), and `pose` is where it left you.
 * After a refused move, go back to `pose` unless a later move has been accepted.
 * `surface`: the door to the surface is open, in the room it's in. Left out: it's shut. */
type Frame = { visit: number; rev: number; tick: number; ack: number; moved: number; pose: { x: number; y: number }; surface?: true };
export type FrameMessage =
  | ({ type: 'snapshot'; actors: FrameActor[] } & Frame)
  /** What changed since `base`. If that isn't the frame you have, ask to `resync`. */
  | ({ type: 'delta'; base: number; changed: ActorChange[]; gone: string[] } & Frame);

type OfVisit<T> = T extends unknown ? T & { visit: number } : never;
type NoVisit = 'welcome' | 'placed' | 'taken' | 'replaced' | 'gone' | 'stale';
export type Crowd = { all: number; rooms: Record<string, number> };
export type FromServer =
  /** Is anybody there? `n` is another number each time, that nobody can guess. The answer says too that everything before it has arrived. */
  | { type: 'ping'; n: number }
  /** You're in. Keep this secret for this tab only: the one before stops working.
   * `fresh`: a new start, and no tab is known to have heard of it yet. Said again if the answer was
   * lost; never of a place that is only gone back to, or taken over from another tab. */
  | { type: 'session'; v: number; resume: string; fresh: boolean }
  | { type: 'version'; need: number }
  /** Full: in the line for a place. `wait` gives this spot back after a cut, for two minutes. */
  | { type: 'waiting'; wait: string }
  /** In the line: their own number, and nothing about anybody else. */
  | { type: 'queue'; place: number }
  /** A place is held for them, for `ms`. `held`: longer, now they have said yes. */
  | { type: 'offer'; ms: number }
  | { type: 'held' }
  /** That place went to somebody else, and they are out of the line. */
  | { type: 'missed' }
  /** Nobody was there for too long: their place is somebody else's now. */
  | { type: 'idle' }
  /** For the map, when it changes: how many are in the bunker, whoever isn't on the map included, and in which of its rooms. Numbers
   * alone, and a room with nobody to show isn't there. */
  | ({ type: 'crowd' } & Crowd)
  /** Already here, somewhere else. `challenge` is for a `takeover` on this connection, once.
   * `holder` names whoever has the place: the same for as long as that tab has it, its line lost
   * and found included, and never the same for another. A click is for that one, and no other. */
  | { type: 'taken'; challenge: string; holder: string }
  /** The same employee is now on another connection, `holder`. This one is finished. */
  | { type: 'replaced'; holder: string }
  | Extract<PrivateMessage, { type: 'welcome' | 'placed' | 'gone' | 'stale' }>
  | OfVisit<Exclude<PrivateMessage, { type: NoVisit }>>
  | OfVisit<RoomMessage> | ClockMessage | FrameMessage;

/** Why the server closed a connection. `ended`: what this browser was signed in with as it opened the line is over. Whether
 * somebody is signed in there now, and who, the page has to find out: it comes back in the same place only as the same employee. */
export const CLOSED = { invalid: 4000, replaced: 4001, version: 4002, gone: 4003, flooded: 4004, waited: 4005, slow: 4006, full: 4007, idle: 4008, missed: 4009, stale: 4010, stopping: 4011, ended: 4012 } as const;
