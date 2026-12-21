import { atDoor, linksOf, ROOMS } from './roomData';
import type { Dir } from './actorTypes';

export const desk = { room: 'lobby', x: 3.42, y: 8.4 };
type Point = { x: number; y: number };
type Place = Point & { room: string };
type Errand = { path: Place[]; face: Dir; line: string; seconds: number };
const lobby = (x: number, y: number): Place => ({ room: 'lobby', x, y });

// Both sides use the same physical threshold as staff on rounds. A planned
// room without a working door never becomes a destination.
function through(path: Place[], to: string) {
  const room = path[path.length - 1].room;
  const link = linksOf(room).find(l => l.to === to);
  if (!link) return false;
  path.push({ room, ...atDoor(ROOMS[room], link.door, link.gap / 2) },
    { room: to, ...atDoor(ROOMS[to], link.back, link.gap / 2) });
  return true;
}

function errands(): Errand[] {
  // Staff-only space behind reception. Leave by the north end, clear of Kevin.
  const out = [desk, lobby(2.7, 8.4), lobby(2.7, 6)];
  const visits: Errand[] = [
    { path: [...out, lobby(1.1, 6.8), lobby(1.1, 10.25)], seconds: 7, face: 'NW',
      line: 'I put the good news at eye level. The radiation readings are just below.' },
    { path: [...out, lobby(5, 4.5), lobby(5, 1.7)], seconds: 8, face: 'NE',
      line: 'Two Glow-Colas. One for Bea, one for me. Kevin’s on water.' },
  ];
  const office = [...out];
  if (through(office, 'west') && through(office, 'pension')) {
    office.push({ room: 'pension', x: 5.5, y: 5.6 }, { room: 'pension', x: 2, y: 7.6 });
    visits.splice(1, 0, { path: office, seconds: 9, face: 'NW',
      line: 'I’m checking the birthday list. We’ve only got the one candle.' });
  }
  return visits;
}

export class DorisRounds {
  readonly position = { ...desk };
  private visits = errands();
  private next = 0;
  private trip?: Errand;
  private index = 0; // last reached waypoint on the outward path
  private wait = 22;
  private back = false;
  private called = false;
  private yieldTime = 0;
  private greeted = false;
  private speaking = 0;
  private visitor = false;
  get talkingToVisitor() { return this.visitor && this.speaking > 0; }
  interruptGreeting() {
    if (!this.visitor) { this.line = ''; this.speaking = 0; }
  }
  line = '';
  distance = 0;
  moving = false;
  heading: Point = { x: -1, y: 0 };
  routeStops() { return this.visits.map(({ path, seconds }) => ({ path, seconds })); }

  saveState() {
    const { position, next, index, wait, back, called, yieldTime, greeted, speaking, visitor,
      line, distance, moving, heading } = this;
    return { position, next, index, wait, back, called, yieldTime, greeted, speaking, visitor,
      line, distance, moving, heading, trip: this.trip && this.visits.indexOf(this.trip) };
  }

  restoreState(state: ReturnType<DorisRounds['saveState']>) {
    this.trip = state.trip === undefined ? undefined : this.visits[state.trip];
    if (state.trip !== undefined && (!this.trip || !this.trip.path[state.index]))
      throw new Error('Invalid checkpoint errand');
    Object.assign(this.position, state.position);
    this.next = state.next;
    this.index = state.index;
    this.wait = state.wait;
    this.back = state.back;
    this.called = state.called;
    this.yieldTime = state.yieldTime;
    this.greeted = state.greeted;
    this.speaking = state.speaking;
    this.visitor = state.visitor;
    this.line = state.line;
    this.distance = state.distance;
    this.moving = state.moving;
    this.heading = state.heading;
  }

  get home() { return !this.trip; }
  get recalled() { return this.called; }
  get resting() { return !!this.trip && this.wait > 0; }
  get face() { return this.trip?.face ?? 'SE'; }
  get behindDesk() {
    const p = this.position;
    return p.room === 'lobby' && p.x > 1.8 && p.x < 3.6 && p.y > 6.6;
  }
  ring() {
    if (!this.trip || this.called) return false;
    this.called = true;
    this.back = true;
    this.wait = 0;
    this.speaking = 0;
    this.line = '';
    return true;
  }
  talk() {
    this.visitor = true;
    this.line = this.called ? 'I heard the bell, dear. Walk with me.' :
      this.resting ? this.trip!.line :
      this.position.room === 'west' ? 'I take the long way. It gives the good news time to spread.' :
      this.position.room === 'pension' ? 'The birthday register is due for its annual dusting.' :
      'A little walk does wonders for morale. Even underground.';
    this.speaking = 4;
    this.moving = false;
  }
  greet(name: string) {
    if (this.home || this.greeted || this.called || this.speaking > 0 || this.behindDesk) return false;
    this.visitor = false;
    this.greeted = true;
    this.line = name === 'Bea' ? 'Bea, Kevin’s put out a leaf. Put him down for a commendation.' :
      name === 'Len' ? 'Lovely seal, Len. I can barely hear the surface.' :
      'Kit, save me a column. Kevin’s got news.';
    this.speaking = 3;
    this.moving = false;
    return true;
  }
  step(dt: number, hold = false, blocked = false, traffic: Point[] = []) {
    this.moving = false;
    this.speaking = Math.max(0, this.speaking - dt);
    if (!this.speaking) this.line = '';
    if (hold || this.speaking) return;
    if (this.wait > 0) {
      this.wait = Math.max(0, this.wait - dt);
      if (this.wait > 0) return;
      if (this.trip) this.back = true;
    }
    if (!this.trip) {
      this.trip = this.visits[this.next++ % this.visits.length];
      this.index = 0;
      this.greeted = false;
      this.distance = 0;
    }
    const p = this.position, path = this.trip.path;
    const goal = path[this.back ? this.index : this.index + 1];
    const dx = goal.x - p.x, dy = goal.y - p.y, d = Math.hypot(dx, dy);
    if (goal.room === p.room && d > .0001) {
      if (blocked) return;
      const ahead = traffic.some(q => {
        const x = q.x - p.x, y = q.y - p.y;
        return x*dx + y*dy > 0 && Math.hypot(x,y) < .85;
      });
      this.yieldTime = ahead ? this.yieldTime + dt : 0;
      if (ahead && this.yieldTime < .45) return;
      const step = Math.min(d, dt * (this.called ? 2.25 : 1.65));
      this.heading = { x: dx/d, y: dy/d };
      this.distance += step;
      this.moving = true;
      p.x += dx * step/d; p.y += dy * step/d;
      if (step < d) return;
    }
    Object.assign(p, goal);
    if (!this.back) {
      if (++this.index === path.length - 1) this.wait = this.trip.seconds;
    } else if (this.index > 0) {
      this.index--;
    } else {
      this.trip = undefined;
      this.back = this.called = this.moving = false;
      this.wait = 60;
    }
  }
}

const sessions = new WeakMap<object, DorisRounds>();
export function startRounds(game: object) {
  if (!sessions.has(game)) sessions.set(game, new DorisRounds());
  return sessions.get(game)!;
}
export function rounds(game: object) { return sessions.get(game); }
