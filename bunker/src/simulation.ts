import { Community } from './community';
import { onRounds } from './travel';
import { DorisRounds } from './doris';
import { DorisMemory, type BondChanges, type PreparedReply } from './dorisMemory';
import { CatRoutine } from './catRoutine';
import type { Staff } from './social';
import type { BuiltId } from './roomData';

export const TICKS_PER_SECOND = 30;
const dt = 1 / TICKS_PER_SECOND;
type Point = Readonly<{ x: number; y: number }>;
type Actor = Staff | 'doris';

// World-internal input only. The core supplies unique opaque keys and validates
// movement, proximity and interaction targets before building this frame.
export type Visitor = Point & Readonly<{ key: string; room: BuiltId; approaching?: Actor }>;
export type Frame = Readonly<{
  visitors: readonly Visitor[];
  blocked?: readonly Actor[];
  surfaceOpen?: boolean;
  listener?: string;
}>;

function nearest(point: Point, visitors: readonly Visitor[], eligible: (v: Visitor) => boolean) {
  let best: Visitor | undefined;
  let distance = Infinity;
  for (const v of visitors) {
    if (!eligible(v)) continue;
    const d = (point.x - v.x) ** 2 + (point.y - v.y) ** 2;
    if (d < distance || (d === distance && best && v.key < best.key)) {
      best = v;
      distance = d;
    }
  }
  return best;
}

// One instance per world. Never serialize this object as a public snapshot.
export class Simulation {
  readonly community = new Community([0, 1, 2].map(onRounds));
  readonly doris = new DorisRounds();
  readonly cat = new CatRoutine();
  #memory = new DorisMemory();
  #witnesses?: Set<string>;
  #listening = false;
  #listener?: string;
  #tick = 0;

  get tick() { return this.#tick; }

  recall(key: string) {
    return { visits: this.community.social.recognition(key), ...this.#memory.recall(key) };
  }

  prepare(key: string, input: string, changes?: BondChanges) {
    if (this.#listener === key) return this.#memory.prepare(key, input, changes);
  }

  complete(key: string, reply: PreparedReply) {
    return this.#listener === key && this.#memory.complete(key, reply);
  }

  cancel(key: string) { this.#memory.cancel(key); }

  forget(key: string) {
    this.#witnesses?.delete(key);
    if (key === this.#listener) this.#listener = undefined;
    this.community.social.forget(key);
    this.#memory.forget(key);
  }

  // One fixed tick. Consume the result immediately, including inside a batch.
  step({ visitors, blocked, surfaceOpen, listener }: Frame) {
    if (new Set(visitors.map(v => v.key)).size !== visitors.length)
      throw new Error('Duplicate visitor in simulation frame');
    this.#tick++;
    const { community, doris, cat } = this;
    const lobby = visitors.filter(v => v.room === 'lobby');
    cat.tick(dt, nearest(cat, lobby, () => true));
    community.step(dt, person => {
      const r = person.route;
      if (r.riding) return;
      const here = visitors.filter(v => v.room === r.room);
      return {
        open: r.room === 'lobby' && surfaceOpen,
        blocked: blocked?.includes(person.role.id),
        approached: here.some(v => v.approaching === person.role.id),
        visitor: nearest(r.position, here, v => r.yieldingTo(v)),
      };
    });

    const room = doris.position.room;
    const nearby = visitors.filter(v => v.room === room);
    const active = nearby.some(v => v.key === listener) ? listener : undefined;
    if (this.#listener !== undefined && this.#listener !== active) this.#memory.cancel(this.#listener);
    this.#listener = active;
    const busy = active !== undefined;
    const event = community.completed;
    // Only credit the full exchange to someone present throughout both lines.
    // Discard the audience on interruption, including an abandoned first line.
    if (community.exchanging || event) {
      const present = new Set(lobby.map(v => v.key));
      if (!this.#witnesses) {
        this.#witnesses = present;
        this.#listening = true;
      } else {
        for (const key of this.#witnesses) if (!present.has(key)) this.#witnesses.delete(key);
      }
      this.#listening &&= room === 'lobby' && !busy;
    } else this.#witnesses = undefined;
    if (event && this.#listening) this.#memory.overhear(event);
    const traffic = community.residents.filter(p => !p.route.riding && p.route.room === room)
      .map(p => p.route.position);
    doris.step(dt, busy || nearby.some(v => v.approaching === 'doris'),
      blocked?.includes('doris'), [...traffic, ...nearby]);

    if (!event) return;
    const observers = [...(this.#witnesses ?? [])].sort();
    this.#witnesses = undefined;
    return { tick: this.tick, event, dorisHeard: this.#listening, observers };
  }
}
