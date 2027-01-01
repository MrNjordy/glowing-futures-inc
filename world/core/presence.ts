// Who is here, on which connection, and whether what they ask is possible from where they
// stand. Nothing in this file is kept: after a restart everyone comes in again.
import { atDoor, pastDoor } from '../../bunker/src/roomData';
import { FLOORS, PLACES, linksOf, parse, roomOf, wing } from '../../bunker/src/homes/plan';
import type { Settled } from '../../bunker/src/fishing/catches';
import type { Dir, Look, Npc, Refusal } from '../protocol';
import type { Rod } from './angling';
import { seconds } from './clock';
import { blocked, inside, type Ground } from './furniture';
import { bySeat } from './seats';
import { OUT, free, inRoom } from './spots';

type Point = { x: number; y: number };

export const GRACE = 15_000;               // ms of the steady clock a lost connection keeps its place
const SPEED = 3.4 * 1.2;                   // tiles a second: as the game walks, with a thumb at the pad's edge (bunker/src/touch.ts)
const PER_TICK = (SPEED * 1.05) / seconds(1);
const SLACK = 0.35;                        // rounding, and a first step on arrival
// The most he can have in hand. A page walks on for a second and a half after the last it heard (SILENT in
// bunker/src/net/session.ts), and what it sent then may come all at once, or when he is back.
const SAVED_UP = SPEED * 1.8 + SLACK;
const NEXT_DOOR = SPEED * 0.6 + SLACK;     // and through a door: he walks on in the next room while the world is asked
const PASSAGE = 0.8;                       // past the middle of a passage: one update late
export const REST_BETWEEN_JOURNEYS = seconds(2);
// The lift: where the game walks him in from, and where it leaves him (bunker/src/elevator.ts).
const LIFT = { in: 0.95, out: 1.15, reach: 2.5 };

export type Person = {
  readonly key: string;                    // internal. Never leaves the world
  readonly permanent: boolean;
  readonly look: Look;
  /** Whether the map may show them (their page says so, on every line). */
  shown?: boolean;
  /** The number on their door. A session employee has no room. */
  home?: number;
  /** What their employee is called, if the server knows. It goes on their door if they want that, and nowhere else. */
  readonly name?: string;
  readonly occupation: number;             // this time in the bunker, from coming in to leaving for good. Never used again
  conn?: string;                           // undefined while the connection is lost
  id: string;                              // what the room calls them, new with every visit
  visit: number;
  seq: number;
  room: string;
  x: number; y: number;
  facing: Dir;
  moving: boolean;
  seat?: number;                           // the one they sit on, by its number in this room. Standing: none
  rod?: Rod;                               // fishing (angling.ts)
  fish?: Settled;                          // what is on the line for him, until it is landed or missed. Never told as such
  allowance: number;                       // tiles he may cover now
  moved: number;                           // seq of the last move accepted on this visit
  placedIn: number;                        // the pass that last put him in a room
  lostAt?: number;                         // when the server saw the connection go, in steady ms
  morale?: import('../morale').Cooldown;
  travelledAt?: number;
  /** How much they may still do in their room for now (`Hands`), and when they last touched a lamp, or took a bottle. */
  hands?: { left: number; at: number }; lampAt?: number; bottleAt?: number;
  approach?: { npc: Npc; until: number };
};

export const built = (id: string) => !!roomOf(id);

/** A room you can pick on the map: on the plan, built, on a floor that's open. */
export const onTheMap = (id: string) =>
  PLACES.some((p) => p.id === id && !!p.room && FLOORS[p.floor]?.arrive !== undefined);

/** Where somebody in that room is on the map, if anywhere: all the rooms in the Residential Wing are one place there. */
export const mapped = (room: string) => { const id = parse(room) ? wing(1) : room; return onTheMap(id) ? id : undefined; };

/** By the lift, from beside it: where it leaves you, beside whoever is there already, or why it can't take you. */
export function byLift(from: string, to: string, p: Point, others: (room: string) => Iterable<Point>): { room: string; at: Point } | Refusal {
  const stops = (id: string) => Object.values(FLOORS).some((f) => f.arrive === id);
  if (!stops(from) || !stops(to)) return 'closed';
  const here = roomOf(from)?.elevator, there = roomOf(to)?.elevator;
  if (!here || !there) return 'closed';
  if (Math.hypot(p.x - here.at, p.y - LIFT.in) > LIFT.reach) return 'too-far';
  return { room: to, at: free(to, OUT[to] ?? [[there.at, LIFT.out]], others(to)) };
}

/** On the room's floor and not in its furniture, or in the way through one of its open doors. `ground`: what stands there, if that changes. */
export function standable(id: string, p: Point, ground?: Ground) {
  const room = roomOf(id)!, { w, h } = ground?.size ?? room;
  if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return false;
  if (p.x >= 0 && p.x <= w && p.y >= 0 && p.y <= h && (!room.outline || inside(room.outline, p)) && !blocked(id, p, undefined, ground?.solids)) return true;
  return linksOf(id).some((l) => {
    const { out, along } = pastDoor(room, l.door, p);
    return Math.abs(along) <= Math.min(l.door.half, l.back.half) && out > -1 && out <= l.gap / 2 + PASSAGE;
  });
}

/** Through a doorway: where that leaves you in the next room, or why you can't. */
export function through(from: string, to: string, p: Point): { room: string; at: Point } | Refusal {
  const link = linksOf(from).find((l) => l.to === to);
  if (!link || !built(to)) return 'closed';
  const { out, along } = pastDoor(roomOf(from)!, link.door, p), half = Math.min(link.door.half, link.back.half);
  if (Math.abs(along) > half || out < -1) return 'too-far';
  // The same spot, in the next room's tiles, no further back than the middle of the passage.
  const there = pastDoor(roomOf(to)!, link.back, { x: p.x - link.offset.x, y: p.y - link.offset.y });
  return { room: to, at: atDoor(roomOf(to)!, link.back, Math.min(there.out, link.gap / 2), Math.max(-half, Math.min(half, there.along))) };
}

/** Everyone in the bunker, by key and by connection. */
export class Presence {
  #people = new Map<string, Person>();
  #conns = new Map<string, Person>();
  /** `ground`: what stands in a room where that changes, and where one sits there (homes.ts). Undefined: a room like any other. */
  constructor(private ground: (room: string) => (Ground & { sits(seat: number, p: Point): boolean }) | undefined = () => undefined) {}

  get all(): Iterable<Person> { return this.#people.values(); }
  get connections() { return [...this.#conns.keys()]; }
  get(key: string) { return this.#people.get(key); }
  on(conn: string) { return this.#conns.get(conn); }
  in(room: string) { return [...this.#people.values()].filter((p) => p.room === room); }

  add(who: Pick<Person, 'key' | 'permanent' | 'look' | 'occupation' | 'home' | 'name'>, conn: string, id: string, room: string): Person {
    const { x, y } = inRoom(room, this.in(room));
    const p: Person = { ...who, conn, id, visit: 1, seq: 0, moved: 0, placedIn: 0, room, x, y, facing: 'S', moving: false, allowance: SLACK };
    this.#people.set(p.key, p);
    this.#conns.set(conn, p);
    return p;
  }

  /** Put someone in a room: a new visit under a new name. The speed check starts again there, unless he came on foot (`walking`). */
  arrive(p: Person, id: string, room: string, at: Point, walking: boolean) {
    Object.assign(p, { id, room, x: at.x, y: at.y, moving: walking && p.moving, seat: undefined, rod: undefined, allowance: walking ? Math.min(p.allowance, NEXT_DOOR) : SLACK, approach: undefined, moved: 0 });
    p.visit++;
  }

  /** Hand someone to a new connection. Returns the one it replaces, if it was still up. */
  connect(p: Person, conn: string) {
    const old = p.conn;
    if (old !== undefined) this.#conns.delete(old);
    p.conn = conn;
    p.seq = p.moved = 0;
    p.lostAt = p.shown = undefined; // (this page's to say)
    this.#conns.set(conn, p);
    return old;
  }

  lose(p: Person, at: number) {
    if (p.conn !== undefined) this.#conns.delete(p.conn);
    Object.assign(p, { conn: undefined, lostAt: at, moving: false, approach: undefined, shown: undefined });
  }

  remove(p: Person) {
    if (p.conn !== undefined) this.#conns.delete(p.conn);
    this.#people.delete(p.key);
  }

  /** One tick of walking saved up. */
  tick() {
    for (const p of this.#people.values()) p.allowance = Math.min(SAVED_UP, p.allowance + PER_TICK);
  }

  /** `seat`: his, if he stands by it and nobody else has it. Somebody whose line is lost keeps theirs, as they keep their place. */
  move(p: Person, to: Point, facing: Dir, moving: boolean, seat?: number): Refusal | undefined {
    const ground = this.ground(p.room);
    if (!standable(p.room, to, ground)) return 'out-of-bounds';
    const far = Math.hypot(to.x - p.x, to.y - p.y);
    if (far > p.allowance) return 'too-fast';
    p.allowance -= far;
    p.x = to.x; p.y = to.y;
    p.facing = facing; p.moving = moving;
    p.seat = seat !== undefined && (ground ? ground.sits(seat, p) : bySeat(p.room, seat, p)) && !this.in(p.room).some((q) => q !== p && q.seat === seat) ? seat : undefined;
    return undefined;
  }
}
