import type { BunkerScene } from '../BunkerScene';
import type { Door } from '../doors';
import type { Dir, Dweller } from '../dweller';
import type { Employee } from '../employee';
import type { Kind } from '../fishing/numbers';
import type { RoomId } from '../rooms';
import type { Rod } from '../../../world/protocol';
import type { Angler } from './angler';
import type { Household } from './household';
import type { Chat, Talk } from './talk';

// Where the shared bunker plugs into the game. The ordinary game imports this file and no
// other in this folder: `shared` stays empty, and everything runs as it always has. Only the
// shared build (vite.world.config.ts) starts from src/net/boot.ts, which fills it in.

type Point = { x: number; y: number };
export type Place = { room: RoomId; at: Point };

/** Everyone in a room but the player: the staff who live in this page (src/lobbyCrew.ts), or whoever the world says. */
export interface Crew {
  readonly doris: { desk?: { busy(): boolean; hide(): void } };
  surfaceOpen: boolean;
  hide(): void;
  near(door: Door): boolean;
  /** Whoever else is fishing in this room: where they stand, on which seat (by its number in the room), and what their rod is doing. */
  anglers?(): Iterable<{ id: string; at: Point; seat?: number; rod: Rod }>;
  /** Whoever has that number, as they are drawn in this room, he too. */
  figureOf?(scene: BunkerScene, id: string): Dweller | undefined;
  update(scene: BunkerScene, dt: number, me: Point, doors: Door[]): void;
}

/** Doris's desk in the Lobby, as the world has it (src/reception.ts). */
export interface Desk {
  /** Whether she's at it. Undefined: the world hasn't said, so neither she nor the bell is offered. */
  readonly home: boolean | undefined;
  /** What the bell's prompt says, to this player only. */
  readonly prompt: string;
  /** `heard`: once the world has called her, never before. */
  ring(heard: () => void): void;
  /** Whom she looks at: whoever is nearest, the same on every page. */
  visitor(me: Point): Point;
}

/** For the map (src/map.ts): who is where, in numbers, and whether he is counted in his room himself. */
export interface Whereabouts {
  /** `all`: everybody in the bunker, whoever isn't to be found included. Undefined: the world hasn't said, or there's no line. */
  readonly crowd: { all: number; rooms: Record<string, number> } | undefined;
  readonly shown: boolean;
  show(on: boolean): void;
}

export interface Shared {
  readonly whereabouts: Whereabouts;
  /** The player, as everyone else sees them. */
  readonly me: Employee;
  /** Where the world put them, coming in. */
  readonly start: Place;
  /** Nobody moves: the line is down, or the world hasn't answered. */
  readonly frozen: boolean;
  /** On the way through a door or on a journey: one at a time. */
  readonly between: boolean;
  /** Which line they are on, never the same again once it has gone; 0 while there is none. */
  readonly line: number;
  readonly desk: Desk;
  /** The Lobby's door to the surface, the same for everybody. Undefined: the world hasn't said. */
  readonly surface: boolean | undefined;
  openSurface(open: boolean): void;
  /** This player's fishing: what a cast brings is the server's to say (src/fishing/railing.ts). */
  readonly fish: Angler;
  /** Something for the foot of his card: what the Company Store pays for the one he has just landed (src/store). */
  offer(kind: Kind, cm: number): HTMLElement | undefined;
  /** The Residential Wing, whoever's room he is in, and what is his own (src/homes). */
  readonly homes: Household;
  /** Where everybody in this room stands, he too, as the world has it. */
  people(): Point[];
  /** This player's time with Doris: the one there is, on the server. Never src/dorisConversation.ts. */
  readonly doris: Talk;
  /** The conversation just granted, for the panel (src/dorisChat.ts). Undefined: there is none. */
  chat(over: () => void): Chat | undefined;
  crew(scene: BunkerScene): Crew;
  /** A room is being made. */
  opened(scene: BunkerScene): void;
  /** Once a frame, in the room on screen. Nowhere: the lift has hold of them. */
  moved(here: RoomId, at: Point | undefined, facing: Dir, moving: boolean, seat?: number): void;
  /** Somebody else sits there: a seat by its number in the room (`seats` in src/BunkerScene.ts). */
  taken(seat: number): boolean;
  /** He sat down, and the world has him on his feet: somebody else was there first. */
  readonly upright: boolean;
  /** Through a doorway, already done on screen. */
  walked(to: RoomId): void;
  /** Fails if the world says no, or can't be reached. */
  travel(to: RoomId, by?: 'lift' | 'door'): Promise<Place>;
  /** Where the world has them, if the screen is wrong. */
  correction(here: RoomId): Place | undefined;
}

export let shared: Shared | undefined;
export function share(s: Shared) { shared = s; }
