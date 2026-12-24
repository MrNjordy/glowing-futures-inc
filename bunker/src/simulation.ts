import { Community } from './community';
import { onRounds } from './travel';
import { DorisRounds } from './doris';
import { DorisMemory, type BondChanges, type PreparedReply } from './dorisMemory';
import { CatRoutine } from './catRoutine';
import type { Staff } from './social';
import { ROOMS, doorsOf, type BuiltId } from './roomData';

export const TICKS_PER_SECOND = 30;
const dt = 1 / TICKS_PER_SECOND;
type Point = Readonly<{ x: number; y: number }>;
type Actor = Staff | 'doris';

// World-internal input only. The core supplies unique opaque keys and validates
// movement, proximity and interaction targets before building this frame.
export type Visitor = Point & Readonly<{ key: string; room: BuiltId; approaching?: Actor; away?: true }>;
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

const approachLimit = TICKS_PER_SECOND;
const greetingTicks = 159; // Three seconds for Doris and 2.3 for the reply.
type Greeting = { staff: Staff; remaining: number };

export type Checkpoint = {
  greeting?: Greeting;
  approaches: Record<Actor, number>;
  version: 2;
  tick: number;
  routes: string;
  community: ReturnType<Community['saveState']>;
  social: ReturnType<Community['social']['saveState']>;
  doris: ReturnType<DorisRounds['saveState']>;
  cat: ReturnType<CatRoutine['saveState']>;
  memory: ReturnType<DorisMemory['saveState']>;
  listening: boolean;
};

const count = (n: number) => Number.isSafeInteger(n) && n >= 0;
const point = (p: Point) => Number.isFinite(p.x) && Number.isFinite(p.y);

// Durable records are never eligible for movement recovery. Validate before
// constructing maps (duplicate rows would otherwise silently replace data).
function validateHistory({ social, memory }: Checkpoint) {
  const cast: Staff[] = ['bea', 'len', 'kit'];
  const subjects = [...cast, 'staff'];
  const validId = (n: number) => count(n) && n <= social.sequence;
  const validKey = (key: string) => typeof key === 'string' && key.length > 0;
  const fact = (f: NonNullable<typeof social.owed>) =>
    validId(f.id) && f.id > 0 && cast.includes(f.actor) && cast.includes(f.recipient) && f.actor !== f.recipient;
  const report = (r: typeof memory.heard[number][1]) =>
    validId(r.id) && r.id > 0 && cast.includes(r.first) && cast.includes(r.second) && r.first !== r.second &&
    ['cover', 'repay', 'gossip', 'rivalry', 'truce', 'friendship', 'chat'].includes(r.kind) &&
    (r.source === undefined ? r.kind !== 'repay' && r.kind !== 'gossip' : fact(r.source) && r.source.id < r.id);
  function rows<K, V>(items: [K, V][], valid: (key: K, value: V) => boolean) {
    return Array.isArray(items) && items.every(row => Array.isArray(row) && row.length === 2 && valid(...row))
      && new Map(items).size === items.length;
  }
  if (!count(social.sequence) || !validId(social.lastReported) ||
      (social.owed !== undefined && !fact(social.owed)) ||
      !rows(social.visits, (key, visits) => validKey(key) && cast.every(id => count(visits[id]))) ||
      !rows(memory.heard, (key, r) => subjects.includes(key) && report(r)) ||
      !Array.isArray(memory.people) || new Set(memory.people.map(p => p.key)).size !== memory.people.length)
    throw new Error('Invalid checkpoint history');
  for (const id of cast) {
    const j = social.journals[id];
    if (!j || !count(j.visits) || !Array.isArray(j.recent) || !j.recent.every(report) ||
        !cast.every(other => Number.isInteger(j.opinion[other]) && Math.abs(j.opinion[other]) <= 3))
      throw new Error('Invalid checkpoint journal');
  }
  // Personal rows are stored independently. The core checks their world and revision.
  for (const { key, bond, last } of memory.people) {
    const dimensions = ['familiarity', 'affection', 'trust', 'respect', 'attraction',
      'gratitude', 'resentment', 'curiosity', 'discretion'] as const;
    if (!validKey(key) || !dimensions.every(name => Number.isSafeInteger(bond[name])) ||
        !rows(last, (subject, id) => subjects.includes(subject) && count(id)))
      throw new Error('Invalid checkpoint personal history');
  }
}

function validateMovement({ community, cat, doris, listening }: Checkpoint) {
  if (!point(cat) || !point(doris.position) || !point(doris.heading) ||
      !Object.prototype.hasOwnProperty.call(ROOMS, doris.position.room) ||
      !count(doris.next) || !count(doris.index) || typeof listening !== 'boolean' ||
      ![cat.wait, cat.phase, cat.stride, cat.view, cat.pose, doris.wait, doris.yieldTime,
        doris.speaking, doris.distance].every(Number.isFinite)) throw new Error('Invalid actor state');
  for (const p of community.staff) {
    const r = p.route;
    if (!point(r.position) || !point(p.before) || (r.detour !== undefined && !point(r.detour)) ||
        (r.junction !== undefined && !point(r.junction)) ||
        !['work', 'break', 'meet', 'return', 'rounds'].includes(p.activity) ||
        ![p.remaining, p.cooldown, p.needs.energy, p.needs.morale, p.needs.social,
          p.needs.fulfilment, r.wait, r.talking, r.yieldTime].every(Number.isFinite))
      throw new Error('Invalid staff state');
  }
  const m = community.meeting;
  if (m && (!count(m.host) || (m.guest !== undefined && !count(m.guest)) ||
      !Number.isFinite(m.elapsed) || !Number.isFinite(m.wait) ||
      (m.exchange && (!m.exchange.event || m.exchange.lines.length !== 2))))
    throw new Error('Invalid meeting state');
}

// Compatibility checksum only. Include physical geometry and the ordered stops,
// so a change to a line of dialogue alone never sends the cast back home.
function routeFingerprint({ community, doris, cat }: Simulation) {
  const rooms = Object.values(ROOMS).map(({ id, w, h, elevator, outline }) =>
    [id, w, h, elevator, outline, doorsOf(id).map(d => [d.side, d.at, d.half, d.to])]);
  const routes = community.residents.map(p => [p.role.id, p.route.assignment.route.map(
    ({ room, x, y, exit, hub }) => [room, x, y, exit, hub])]);
  const data = JSON.stringify([rooms, routes, community.lobbySpots(), doris.routeStops(), cat.routeStops()]);
  let hash = 2166136261;
  for (let i = 0; i < data.length; i++) hash = Math.imul(hash ^ data.charCodeAt(i), 16777619);
  return data.length + '-' + (hash >>> 0).toString(16);
}

// Detach both directions. A checkpoint can be held while the world advances
// and can seed multiple independent worlds without sharing mutable records.
function copy(data: Checkpoint): Checkpoint {
  return JSON.parse(JSON.stringify(data));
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
  #reserved?: string;
  #greeting?: Greeting;
  #approaches: Record<Actor, number> = { bea: 0, len: 0, kit: 0, doris: 0 };
  #tick = 0;

  #movementReset?: 'routes-changed' | 'invalid-movement';
  get movementReset() { return this.#movementReset; }

  get tick() { return this.#tick; }

  save(keep: (key: string) => boolean): Checkpoint {
    return copy({
      greeting: this.#greeting, approaches: this.#approaches,
      version: 2, tick: this.tick, routes: routeFingerprint(this),
      community: this.community.saveState(), social: this.community.social.saveState(keep),
      doris: this.doris.saveState(), cat: this.cat.saveState(), memory: this.#memory.saveState(keep),
      listening: this.community.exchanging && this.#listening,
    });
  }

  // Trusted internal checkpoint only. No sockets, listeners or live replies
  // survive restart. The core commits this with the corresponding event.
  static restore(data: Checkpoint): Simulation {
    if (data?.version !== 2) throw new Error('Unsupported simulation checkpoint version');
    if (!Number.isSafeInteger(data.tick) || data.tick < 0) throw new Error('Invalid checkpoint tick');
    const state = copy(data);
    validateHistory(state);
    let sim = new Simulation();
    if (state.routes !== routeFingerprint(sim)) {
      sim.#movementReset = 'routes-changed';
    } else {
      try {
        validateMovement(state);
        sim.community.restoreState(state.community);
        sim.doris.restoreState(state.doris);
        sim.cat.restoreState(state.cat);
        for (const actor of Object.keys(sim.#approaches) as Actor[]) {
          const ticks = state.approaches[actor];
          if (!count(ticks) || ticks > approachLimit + 1) throw new Error('Invalid approach');
          sim.#approaches[actor] = ticks;
        }
        const g = state.greeting;
        if (g) {
          const partner = sim.community.residents.find(p => p.role.id === g.staff);
          if (!partner || partner.route.room !== sim.doris.position.room || sim.doris.home ||
              !count(g.remaining) || !g.remaining || g.remaining > greetingTicks)
            throw new Error('Invalid greeting');
          sim.#greeting = g;
        }
        if (sim.community.exchanging) {
          // Empty, never absent. A late arrival cannot inherit the exchange.
          sim.#witnesses = new Set();
          sim.#listening = state.listening;
        }
      } catch {
        // Even the last actor can fail. Discard every partially restored actor.
        sim = new Simulation();
        sim.#movementReset = 'invalid-movement';
      }
    }
    sim.#tick = state.tick;
    sim.community.social.restoreState(state.social);
    sim.#memory.restoreState(state.memory);
    return sim;
  }

  // The core checks reach and generation. Busy never identifies the listener.
  ring(): 'busy' | 'called' | 'unavailable' {
    if (this.#reserved !== undefined || this.doris.talkingToVisitor) return 'busy';
    if (!this.doris.ring()) return 'unavailable';
    this.endGreeting();
    return 'called';
  }

  talk(staff: Staff, key: string) {
    const p = this.community.residents.find(person => person.role.id === staff);
    if (!p || p.route.riding || p.route.speaking ||
        (p.activity === 'meet' && this.community.exchanging)) return;
    if (this.#greeting?.staff === staff) this.endGreeting();
    return p.talk(key);
  }

  private endGreeting() {
    if (this.#greeting) this.doris.interruptGreeting();
    this.#greeting = undefined;
  }

  // Public staff speech only. The core emits a line once when its turn starts.
  get greeting() {
    const g = this.#greeting;
    if (!g) return;
    const replies = { bea: 'Already on the form, Doris.', len: 'I’ll give it another turn.',
      kit: 'Above the fold, naturally.' };
    return { staff: g.staff, reply: g.remaining <= 69 ? replies[g.staff] : '' };
  }

  // A held approach must be released before it can stop this actor again.
  private approach(actor: Actor, requested: boolean) {
    const ticks = requested ? Math.min(approachLimit + 1, this.#approaches[actor] + 1) : 0;
    this.#approaches[actor] = ticks;
    return requested && ticks <= approachLimit;
  }

  recall(key: string) {
    return { visits: this.community.social.recognition(key), ...this.#memory.recall(key) };
  }

  // For the core alone: what Doris overheard, and what one of her own replies left behind.
  overheard() { return this.#memory.heard(); }
  remember(key: string, changes: BondChanges, told?: { id: number; about: readonly Staff[] }) {
    this.#memory.remember(key, changes, told);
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
    if (key === this.#reserved) this.#reserved = undefined;
    if (key === this.#listener) this.#listener = undefined;
    this.community.social.forget(key);
    this.#memory.forget(key);
  }

  // One fixed tick. Consume the result immediately, including inside a batch.
  step({ visitors: roster, blocked, surfaceOpen, listener }: Frame) {
    if (new Set(roster.map(v => v.key)).size !== roster.length)
      throw new Error('Duplicate visitor in simulation frame');
    this.#tick++;
    const { community, doris, cat } = this;
    const visitors = roster.filter(v => !v.away);
    const lobby = visitors.filter(v => v.room === 'lobby');
    cat.tick(dt, nearest(cat, lobby, () => true));
    community.step(dt, person => {
      const r = person.route;
      const id = person.role.id;
      const protectedTurn = community.exchanging && person.activity === 'meet';
      const approached = this.approach(id, !r.riding && !protectedTurn &&
        visitors.some(v => v.room === r.room && v.approaching === id));
      if (r.riding) return;
      const here = visitors.filter(v => v.room === r.room);
      return {
        open: r.room === 'lobby' && surfaceOpen,
        blocked: this.#greeting?.staff === id || blocked?.includes(id),
        approached,
        visitor: nearest(r.position, here, v => r.yieldingTo(v)),
      };
    }, true);

    const room = doris.position.room;
    const nearby = visitors.filter(v => v.room === room);
    // The core retains a disconnected listener for the 15 s lease grace.
    // Only the reservation survives. No turn can be prepared or delivered.
    const reserved = roster.find(v => v.key === listener && v.room === room);
    const active = reserved?.away ? undefined : reserved?.key;
    if (this.#listener !== undefined && this.#listener !== active) this.#memory.cancel(this.#listener);
    this.#listener = active;
    this.#reserved = reserved?.key;
    const busy = reserved !== undefined;
    const approached = this.approach('doris', nearby.some(v => v.approaching === 'doris'));
    const g = this.#greeting;
    if (g) {
      const p = community.residents.find(person => person.role.id === g.staff)!;
      if (--g.remaining === 0 || busy || approached || doris.recalled || doris.talkingToVisitor ||
          p.approached || p.route.speaking || p.route.watchingDoor || p.activity !== 'rounds' ||
          p.route.room !== room || p.line) this.endGreeting();
      else if (g.remaining === 69) doris.interruptGreeting();
    }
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
      this.#listening &&= room === 'lobby' && !busy && !this.#greeting;
    } else this.#witnesses = undefined;
    if (event && this.#listening) this.#memory.overhear(event);
    const traffic = community.residents.filter(p => !p.route.riding && p.route.room === room)
      .map(p => p.route.position);
    doris.step(dt, busy || approached || !!this.#greeting,
      blocked?.includes('doris'), [...traffic, ...nearby]);

    if (!this.#greeting && !busy && !approached && !doris.home && !doris.recalled &&
        !blocked?.includes('doris') && room === doris.position.room) {
      const partner = community.residents.find(p => p.activity === 'rounds' && !p.line && !p.approached &&
        p.route.room === room && !p.route.riding && !p.route.station.exit && !p.route.speaking &&
        !p.route.watchingDoor && !blocked?.includes(p.role.id) &&
        Math.hypot(p.route.position.x - doris.position.x, p.route.position.y - doris.position.y) < 1.7);
      if (partner && doris.greet(partner.route.assignment.profile.name.split(' ')[0])) {
        partner.route.walking = false;
        this.#greeting = { staff: partner.role.id, remaining: greetingTicks };
      }
    }

    if (!event) return;
    const observers = [...(this.#witnesses ?? [])].sort();
    this.#witnesses = undefined;
    return { tick: this.tick, event, dorisHeard: this.#listening, observers };
  }
}
