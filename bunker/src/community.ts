import { SocialLife, type Exchange, type Staff } from './social';
import type { Routine } from './shift';
import type { Emote } from './actorTypes';

// Independent of appearance, player saves and the active room. Positions are
// spokes off the Lobby rug, so a detour never cuts across a doorway or desk.
const roles = [
  { id: 'bea' as const, ambition: 'Become Doris’s deputy', sociability: 1.4, diligence: .8,
    focus: { x: 4, y: 8 }, duty: 'I’m minding Reception. Kevin’s on his tea break.',
    task: { x: 5.8, y: 8.5 }, line: 'I’m collecting good news for Doris. Kevin has a new leaf.',
    rest: { x: 5.4, y: 2 }, pause: 'My own break! I nearly gave it away.' },
  { id: 'len' as const, ambition: 'A faultless inspection record', sociability: .6, diligence: 1.4,
    focus: { x: 10, y: 0 }, duty: 'Second inspection. The door has two sides.',
    task: { x: 10.6, y: 2.1 }, line: 'One more seal check for a spotless record.',
    rest: { x: 7, y: 3 }, pause: 'I’m giving the hinges five minutes to themselves.' },
  { id: 'kit' as const, ambition: 'A front-page exclusive', sociability: 1.1, diligence: 1,
    focus: { x: 18, y: 9 }, duty: 'I’m proofreading the corrections. We’ve had a busy morning.',
    task: { x: 16, y: 9 }, line: 'I’ve left room above the fold for a scoop.',
    rest: { x: 11.6, y: 9.6 }, pause: 'Off the record, I needed a break.' },
];

const spots = [{ x: 8, y: 8 }, { x: 9.4, y: 7.4 }];
type Activity = 'rounds' | 'work' | 'break' | 'meet' | 'return';
type Needs = { energy: number; social: number; morale: number; fulfilment: number };
const limit = (n: number) => Math.min(100, Math.max(0, n));

export class Resident {
  readonly role;
  readonly needs: Needs = { energy: 82, social: 45, morale: 75, fulfilment: 65 };
  activity: Activity = 'rounds';
  remaining = 0;
  covering = false;
  cooldown = 0;
  line = '';
  facing?: Routine['position'];
  emote?: Emote;
  readonly before;
  approached = false;

  constructor(readonly route: Routine, readonly index: number, private readonly social: SocialLife) {
    this.role = roles[index];
    this.before = { ...route.position };
  }

  saveState() {
    const { needs, activity, remaining, covering, cooldown, line, emote, before, approached } = this;
    return { needs, activity, remaining, covering, cooldown, line, emote, before, approached,
      route: this.route.saveState() };
  }

  restoreState(state: ReturnType<Resident['saveState']>) {
    this.route.restoreState(state.route);
    Object.assign(this.needs, state.needs);
    Object.assign(this.before, state.before);
    this.activity = state.activity;
    this.remaining = state.remaining;
    this.covering = state.covering;
    this.cooldown = state.cooldown;
    this.line = state.line;
    this.emote = state.emote;
    this.approached = state.approached;
  }

  get arrived() {
    const { position: p, detour: d } = this.route;
    return d && p.x === d.x && p.y === d.y;
  }

  choose(canMeet: boolean, invited: boolean, host?: Staff): Activity {
    const n = this.needs;
    const rest = 100 - n.energy + (100 - n.morale) * .35;
    const work = (100 - n.fulfilment) * this.role.diligence;
    const meet = (100 - n.social) * (.65 + .35 * this.role.sociability) + (invited ? 45 : 0)
      + (host ? this.social.invitation(this.role.id, host) : 0);
    if (canMeet && this.cooldown <= 0 && meet > Math.max(rest, work)) return 'meet';
    return rest > work ? 'break' : 'work';
  }

  resume() {
    this.activity = 'return';
    this.route.detour = this.route.returnPoint;
    this.line = '';
    this.facing = undefined;
  }

  advance(dt: number, minutes: number) {
    const n = this.needs;
    this.cooldown = Math.max(0, this.cooldown - dt);
    n.energy = limit(n.energy - minutes * (this.route.walking ? .85 : .45));
    n.social = limit(n.social - minutes * this.role.sociability * .65);
    n.fulfilment = limit(n.fulfilment - minutes * .65);
    n.morale = limit(n.morale - minutes * (n.social < 25 ? .65 : .2));
    if (!this.arrived) return;
    if (this.activity === 'return') {
      this.route.detour = undefined;
      this.activity = 'rounds';
    } else if (this.activity === 'work' || this.activity === 'break') {
      if (this.remaining === (this.covering ? 20 : 5)) this.emote = this.activity === 'work' ? this.route.assignment.greeting : 'heart';
      this.remaining -= dt;
      if (this.remaining <= 0) {
        if (this.activity === 'work') n.fulfilment = limit(n.fulfilment + 80);
        else n.energy = limit(n.energy + 85);
        n.morale = limit(n.morale + 18);
        this.resume();
      }
    }
  }

  talk(visitorKey?: string) {
    const greeting = this.route.watchingDoor || this.route.speaking
      ? undefined : this.social.visit(this.role.id, visitorKey);
    if (this.activity === 'work') return this.route.talk(this.covering ? this.role.duty : this.role.line);
    if (this.activity === 'break') return this.route.talk(this.role.pause);
    return this.route.talk(greeting);
  }
}

type Meeting = { host: Resident; guest?: Resident; wait: number; elapsed: number; exchange?: Exchange };
type Input = { open?: boolean; approached?: boolean; blocked?: boolean; visitor?: Routine['position'] };

// One conversation on the rug at a time. Simulation minutes affect needs only.
// Walking, player input and speech always keep their normal real-time pace.
export class Community {
  readonly residents: Resident[];
  completed?: ReturnType<SocialLife['complete']>;
  private meeting?: Meeting;
  readonly social = new SocialLife();
  constructor(routes: Routine[], readonly minutesPerSecond = .5) {
    this.residents = routes.map((r, i) => new Resident(r, i, this.social));
  }

  saveState() {
    const m = this.meeting;
    return {
      staff: this.residents.map(p => p.saveState()),
      meeting: m && { host: m.host.index, guest: m.guest?.index, wait: m.wait,
        elapsed: m.elapsed, exchange: m.exchange },
    };
  }

  // Called on a fresh community. Reconnect the live actors, including the
  // positions used for facing, rather than retaining checkpoint coordinates.
  restoreState(state: ReturnType<Community['saveState']>) {
    if (state.staff.length !== this.residents.length) throw new Error('Invalid checkpoint cast');
    this.residents.forEach((person, i) => person.restoreState(state.staff[i]));
    const m = state.meeting;
    if (!m) return;
    const host = this.residents[m.host];
    const guest = m.guest === undefined ? undefined : this.residents[m.guest];
    if (!host || host === guest || ((m.exchange || m.guest !== undefined) && !guest))
      throw new Error('Invalid checkpoint meeting');
    this.meeting = { host, guest, wait: m.wait, elapsed: m.elapsed, exchange: m.exchange };
    if (m.exchange && guest) {
      host.facing = guest.route.position;
      guest.facing = host.route.position;
    }
  }

  lobbySpots() {
    return { meeting: spots, duties: roles.map(({ task, rest, focus }) => ({ task, rest, focus })) };
  }

  get exchanging() { return !!this.meeting?.exchange; }

  private decide(person: Resident) {
    const pending = this.meeting;
    const company = this.residents.some(other => other !== person && other.route.room === 'lobby'
      && !other.route.riding && other.cooldown <= 0 && other.activity === 'rounds');
    person.activity = person.choose(pending ? !pending.guest : company, !!pending, pending?.host.role.id);
    if (person.activity === 'meet') {
      if (pending) pending.guest = person;
      else this.meeting = { host: person, wait: 15, elapsed: 0 };
      person.route.detour = spots[pending ? 1 : 0];
    } else {
      person.route.detour = person.activity === 'work' ? person.role.task : person.role.rest;
      person.remaining = 5;
    }
  }

  private converse(dt: number, finishExchange: boolean) {
    const m = this.meeting!;
    const { host, guest } = m;
    const interrupted = (p: Resident) => p.route.speaking || p.approached || p.route.watchingDoor;
    if ((finishExchange && m.exchange) || (!interrupted(host) && !(guest && interrupted(guest)))) {
      if (guest && host.arrived && guest.arrived) {
        const [first, second] = host.index < guest.index ? [host, guest] : [guest, host];
        const { event, lines } = m.exchange ??= this.social.plan(first.role.id, second.role.id);
        first.facing = second.route.position;
        second.facing = first.route.position;
        if (m.elapsed === 0) second.emote = second.route.assignment.greeting;
        if (m.elapsed < 3 && m.elapsed + dt >= 3) first.emote = first.route.assignment.greeting;
        m.elapsed += dt;
        first.line = m.elapsed < 3 ? lines[0] : '';
        second.line = m.elapsed >= 3 ? lines[1] : '';
        if (m.elapsed < 6) return;
        this.completed = this.social.complete(event);
        // Covering a duty takes work off the recipient's next round.
        const helped = event.kind === 'cover' ? second : event.kind === 'repay' ? first : undefined;
        if (helped) helped.needs.fulfilment = limit(helped.needs.fulfilment + 35);
      } else {
        m.wait -= dt;
        if (m.wait > 0) return;
      }
    }
    for (const p of [host, guest]) {
      if (!p) continue;
      if (m.elapsed >= 6) {
        p.needs.social = limit(p.needs.social + 90);
        p.needs.morale = limit(p.needs.morale + 25);
      }
      p.cooldown = m.elapsed >= 6 ? 45 : 12;
      p.resume();
    }
    this.meeting = undefined;
  }

  step(dt: number, input?: (p: Resident) => Input | undefined, finishExchange = false) {
    this.completed = undefined;
    for (const p of this.residents) {
      const r = p.route, control = input?.(p);
      p.before.x = r.position.x;
      p.before.y = r.position.y;
      p.approached = !!control?.approached;
      const previous = r.stop;
      // Keep right of way deterministic even when two routes converge.
      const ahead = this.residents.find(q => q !== p && !q.route.riding && q.route.room === r.room &&
        (q.index < p.index || !q.route.walking) && r.yieldingTo(q.route.position));
      p.emote = r.tick(dt, !!control?.open, p.approached || !!control?.blocked,
        control?.visitor, ahead?.route.position);
      const returning = p.activity === 'return';
      p.advance(dt, dt * this.minutesPerSecond);
      // Before leaving the Lobby, cover one extra duty if both colleagues
      // are away. Never keep anyone on the desk indefinitely.
      if (returning && p.activity === 'rounds' && !p.covering &&
          !this.residents.some(q => q !== p && q.route.room === 'lobby' && !q.route.riding)) {
        p.covering = true;
        p.activity = 'work';
        p.remaining = 20;
        r.detour = p.role.task;
      }
      if (previous !== r.stop && r.station.hub) {
        p.covering = false;
        this.decide(p);
      }
    }
    if (this.meeting) this.converse(dt, finishExchange);
  }
}
