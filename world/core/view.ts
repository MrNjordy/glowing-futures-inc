// What a room may see. Every field is written out by hand: nothing is copied whole from
// the simulation or from a person, so a new private field can't slip into a view.
import { iso } from '../../bunker/src/iso';
import type { Simulation } from '../../bunker/src/simulation';
import type { Actor, Dir, FrameActor, Npc, RoomView } from '../protocol';
import { seen } from './angling';
import type { Person } from './presence';

type Point = { x: number; y: number };

/** The way to face, as drawn on screen, to look along (dx, dy) in tiles. */
function toward(dx: number, dy: number): Dir {
  const s = iso(dx, dy), eighth = Math.round(Math.atan2(s.y, s.x) / (Math.PI / 4));
  return (['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'] as const)[(eighth + 8) % 8];
}
const LOOKS = 3.5; // tiles: as far as a conversation with her goes
const look = (from: Point, to: Point, otherwise: Dir) =>
  Math.hypot(to.x - from.x, to.y - from.y) < 0.001 ? otherwise : toward(to.x - from.x, to.y - from.y);

/** Who is answering whom, inside the world only: here it just turns heads and sets `busy`. Of Doris only
 * that somebody has her time (`held`), never who. */
export type Attention = { held: boolean; asking: ReadonlyMap<Npc, Person> };

/** Whoever stands nearest, whoever that is to her. Two as near: always the same one. */
export function nearest(at: Point, people: readonly { id: string; x: number; y: number }[]) {
  const far = (p: Point) => Math.hypot(p.x - at.x, p.y - at.y);
  return people.reduce<(typeof people)[number] | undefined>((a, b) => (!a || far(b) < far(a) || (far(b) === far(a) && b.id < a.id) ? b : a), undefined);
}

export function roomView(sim: Simulation, people: readonly Person[], { held, asking }: Attention, room: string): RoomView {
  const actors: Actor[] = [];
  const partner = sim.community.residents.find((r) => r.role.id === sim.greeting?.staff);
  for (const p of people) actors.push({ id: p.id, kind: 'human', x: p.x, y: p.y, facing: p.facing, moving: p.moving, ...(p.seat !== undefined && { seat: p.seat }), ...(p.rod && { rod: seen(p.rod) }), look: { ...p.look } });
  for (const r of sim.community.residents) {
    const { route, role } = r, at = route.position;
    if (route.riding || route.room !== room) continue;
    const speaking = route.speaking, visitor = speaking || r.approached ? asking.get(role.id) : undefined;
    const focus = visitor ?? (route.watchingDoor ? { x: 10, y: 0 } : r === partner ? sim.doris.position
      : r.facing ?? (r.activity === 'work' && r.arrived ? role.focus : undefined));
    actors.push({ id: role.id, kind: 'staff', x: at.x, y: at.y, moving: route.walking, busy: speaking || !!r.facing || r === partner,
      facing: focus ? look(at, focus, route.station.face) : route.walking ? look(r.before, at, route.station.face) : route.station.face });
  }
  const d = sim.doris;
  if (d.position.room === room) {
    // Standing still, she looks at whoever is nearest, free or not: that she has somebody's time doesn't show in it.
    const close = d.moving && !held && !asking.has('doris') ? undefined : nearest(d.position, people.filter((p) => Math.hypot(p.x - d.position.x, p.y - d.position.y) <= LOOKS));
    const focus = held ? close : partner?.route.position ?? close;
    actors.push({ id: 'doris', kind: 'doris', x: d.position.x, y: d.position.y, moving: d.moving, busy: held || !!partner,
      facing: focus ? look(d.position, focus, d.face) : d.moving ? toward(d.heading.x, d.heading.y) : d.face });
  }
  if (room === 'lobby') actors.push({ id: 'isotope', kind: 'pet', x: sim.cat.x, y: sim.cat.y, left: sim.cat.left, frame: sim.cat.frame });
  return { room, tick: sim.tick, actors };
}

/** The same view as a browser gets it: with Doris at her desk or not, which the room can see. */
export const framed = (sim: Simulation, view: RoomView): FrameActor[] =>
  view.actors.map((a) => (a.kind === 'doris' ? { ...a, home: sim.doris.home } : a));

/** What is being said aloud, and where. A conversation with Doris is never here. */
export function spoken(sim: Simulation) {
  const greeting = sim.greeting;
  const out: { id: Npc; room: string; line: string }[] = sim.community.residents.map((r) => ({ id: r.role.id, room: r.route.room,
    line: r.line || (greeting?.staff === r.role.id ? greeting.reply : '') }));
  out.push({ id: 'doris', room: sim.doris.position.room, line: sim.doris.line });
  return out;
}
