import { keys, type Employee, type Trait } from './employee';
import type { Dir, Emote } from './dweller';

type Point = { x: number; y: number };
export type Stop = Point & { hub?: boolean; room?: string; exit?: 'lift' | 'door'; seconds: number; face: Dir; line: string };
type Assignment = {
  profile: Employee;
  speed: number;
  greeting: Emote;
  route: Stop[];
  alert: string;
};

// These IDs belong to the local cast. They never enter the player's saved roster.
function hire(id: number, name: string, job: string, traits: Partial<Employee['traits']>): Employee {
  return {
    version: 1, id: 'b0c00000-0000-4000-8000-' + String(id).padStart(12, '0'), name, job,
    traits: Object.fromEntries(keys.map(k => [k, traits[k] ?? 0])) as Record<Trait, number>,
  };
}

// Bea and Kit share the service uniform. Their heads, scale and gait are independent.
const service = { skin: 2, fabric: 0, trim: 0, outfit: 0, boots: 1 };
export const shift: Assignment[] = [
  {
    profile: hire(1, 'Bea Bell', 'Morale clerk', {
      ...service, hair: 2, colour: 2, glasses: 1, eyes: 1, face: 1, mood: 1, walk: 1,
    }),
    speed: 2.35, greeting: 'heart',
    alert: 'Fresh air! I’ll put it down as a staff benefit.',
    route: [
      { x: 5.8, y: 8.5, seconds: 4, face: 'NW', line: 'Doris gave me a gold star. I’m filing it under sunshine.' },
      { x: 5.1, y: 2, seconds: 7, face: 'N', line: 'One Glow-Cola for Doris. One for me. Kevin’s on water.' },
      { x: 7, y: 4.7, seconds: 3, face: 'SW', line: 'I take the long way back. It makes the lunch hour look bigger.' },
      { x: 5.1, y: 10, seconds: 8, face: 'NW', line: 'Kevin grew a leaf. That’s three promotions this quarter.' },
    ],
  },
  {
    profile: hire(2, 'Len Pike', 'Seal inspector', {
      outfit: 1, fabric: 1, trim: 3, skin: 4, build: 2, hair: 6, hat: 1, facial: 1,
      age: 2, glasses: 3, brow: 1, mood: 2, idle: 1, walk: 2,
    }),
    speed: 1.7, greeting: 'rad',
    alert: 'That’s the trouble with a door. Somebody always opens it.',
    route: [
      { x: 11.6, y: 5.9, seconds: 1, face: 'N', line: 'I count the teeth on that door twice a shift. Twenty-one so far.' },
      { x: 10.6, y: 2.1, seconds: 8, face: 'NE', line: 'No daylight around the seal. Best view in the building.' },
      { x: 7.8, y: 2.1, seconds: 5, face: 'N', line: 'The map says we’re here. That part checks out.' },
      { x: 9, y: 6.5, seconds: 4, face: 'E', line: 'I like a quiet hinge. Gives a man time to think.' },
    ],
  },
  {
    profile: hire(3, 'Kit Vale', 'Daily Glow copy editor', {
      ...service, hair: 4, colour: 3, hat: 3, glasses: 3, build: 1, height: 1,
      eyes: 2, nose: 1, walk: 3, idle: 2,
    }),
    speed: 2.1, greeting: 'bang',
    alert: 'Hold the presses. We’ve got weather.',
    route: [
      { x: 13.1, y: 8.9, seconds: 2.5, face: 'W', line: 'Got a tip? I’ve got half a column and a very small pencil.' },
      { x: 15, y: 7, seconds: 7, face: 'NE', line: 'Numbers from the shift board go on page one. Birthdays go above them.' },
      { x: 16.3, y: 9.8, seconds: 6, face: 'E', line: 'Yesterday’s typo is today’s crossword clue.' },
      { x: 12.4, y: 10, seconds: 3, face: 'NW', line: 'I’m covering the fern. Big story breaking on the lower branch.' },
    ],
  },
];

export class Routine {
  readonly position: Point;
  // A short excursion starts and ends at the same safe route junction.
  detour?: Point;
  stop = 0;
  walking = false;
  private wait: number;
  private talking = 0;
  private open = false;
  private alerted = false;
  constructor(readonly assignment: Assignment) {
    const { x, y, seconds } = this.station;
    this.position = { x, y };
    this.wait = seconds;
  }
  get station() { return this.assignment.route[this.stop]; }
  get room() { return this.station.room ?? 'lobby'; }
  get riding() { return this.station.exit === 'lift'; }
  get speaking() { return this.talking > 0; }
  talk(line = this.station.line) {
    this.talking = 5;
    this.walking = false;
    return this.open ? this.assignment.alert : line;
  }
  tick(dt: number, doorOpen: boolean, approached: boolean): Emote | undefined {
    this.talking = Math.max(0, this.talking - dt);
    this.walking = false;
    const opened = doorOpen && !this.open;
    this.open = doorOpen;
    if (opened && !this.speaking) {
      this.alerted = true;
      this.wait = 1.8;
    }
    if (this.speaking || approached) return;
    if (this.wait > 0) {
      this.wait = Math.max(0, this.wait - dt);
      return opened ? this.assignment.greeting : undefined;
    }
    this.alerted = false;
    const route = this.assignment.route, next = (this.stop + 1) % route.length;
    const target = this.detour ?? route[next], p = this.position;
    if (this.station.exit) {
      // Same threshold, expressed in the destination room’s coordinates.
      this.stop = next;
      p.x = target.x; p.y = target.y;
      this.wait = route[next].seconds;
      return;
    }
    const dx = target.x - p.x, dy = target.y - p.y, distance = Math.hypot(dx,dy);
    const step = dt * this.assignment.speed;
    if (distance <= step) {
      p.x = target.x; p.y = target.y;
      if (!this.detour) {
        this.stop = next;
        this.wait = route[next].seconds;
      }
    } else {
      this.walking = true;
      p.x += step * dx / distance;
      p.y += step * dy / distance;
    }
  }
  // Yield only if the player is ahead. Someone standing behind should not
  // prevent a colleague from setting off again.
  yieldingTo(me: Point) {
    if (this.station.exit) return false;
    const route = this.assignment.route, next = route[(this.stop + 1) % route.length];
    const p = this.position, dx = me.x - p.x, dy = me.y - p.y;
    const target = this.detour ?? next;
    return dx*dx + dy*dy < 1 && dx*(target.x-p.x) + dy*(target.y-p.y) > 0;
  }
  get watchingDoor() { return this.alerted; }
}
