import { atDoor, linksOf, ROOMS, FLOORS } from './roomData';
import { Routine, shift, type Stop } from './shift';

type Tile = [number, number];
// Walkable junctions and the bends between them and each exit. Door centres
// themselves come from the live floor plan, including gaps between the rooms.
const junctions: Record<string, Tile> = {
  lobby: [9, 6], west: [6, 1.5], pension: [5.5, 5.6], vault: [10, 6.3],
  mine: [10.9, 5.6], rail: [6.5, 1.6], hydroponics: [15.5, 2],
  cooling: [1.5, 1.5], reactor: [10.9, 4],
};
const bends: Record<string, Tile[]> = {
  'lobby-mine': [[11.8, 3], [18, 2]],
  'mine-lobby': [[14.5, 5.6]],
  'mine-rail': [[10.9, 9.95]],
  'reactor-cooling': [[3, 4], [3, 5.5]],
};
const lines: Record<string, string[]> = {
  west: ['Water break. Company policy. My idea.', 'That cooler hums in B flat.', 'News travels fast down this corridor.'],
  pension: ['I’m counting birthdays, not years.', 'I’ve got a drawer here. It sticks.', 'The oldest file in here is a lunch order.'],
  vault: ['I brought the valuables a little company.', 'Good door. Very little daylight.', 'The gold declined to comment.'],
  mine: ['The drill crew asked for a quieter birthday song.', 'That bit’s due for a rest. So am I.', 'I’m here for a scoop. They handed me a shovel.'],
  rail: ['One cart of good cheer, coming through.', 'Two rails. Both still parallel.', 'The freight edition runs on time.'],
  hydroponics: ['Kevin sent his regards to the tomatoes.', 'No leaks. Except the watering system, apparently by design.', 'Front page tomorrow. First red tomato.'],
  cooling: ['Excellent spot for keeping the cake.', 'Cold pipe on the left. Good.', 'I’m following a cold lead.'],
  reactor: ['I like the glow. Very restful.', 'The bubbles stop at the railing. I checked.', 'The light down here is murder on newsprint.'],
};

export function onRounds(index: number) {
  const job = shift[index], route: Stop[] = [];
  const office = ['lobby','west','pension','vault','pension','west','lobby'];
  // Keep the Mine visit even on floor plans where the rest of the Works is closed.
  const loop = ['mine','rail','hydroponics','cooling','reactor','mine'];
  const connected = loop.slice(1).every((to,i) => linksOf(loop[i]).some(link => link.to === to));
  const works = connected ? ['lobby', ...loop, 'lobby'] : ['lobby','mine','lobby'];
  if (index === 1) works.reverse();
  const tours = index === 1 ? [works, office] : [office, works];
  // Stagger departures. Everyone returns to the Lobby between errands.
  const split = [3, 2, 1][index];
  function add(room: string, tile: Tile, seconds = 0, line = lines[room]?.[index] ?? job.route[0].line) {
    const [x, y] = tile;
    route.push({room, x, y, hub: tile === junctions.lobby, seconds, face: 'NW', line});
  }
  for (const tour of tours) {
    route.push(...job.route.slice(0, split));
    add('lobby', junctions.lobby);
    for (let i = 1; i < tour.length; i++) {
      const from = tour[i-1], to = tour[i];
      const link = linksOf(from).find(l => l.to === to);
      const lift = !link && [from,to].every(id => ROOMS[id]?.elevator && FLOORS.some(f => f.arrive === id));
      if (!link && !lift) return new Routine(job); // unfinished connection
      for (const p of bends[from + '-' + to] ?? []) add(from, p);
      const threshold = (id: string, leaving: boolean): Tile => {
        if (!link) return [ROOMS[id].elevator!.at, -.5];
        const p = atDoor(ROOMS[id], leaving ? link.door : link.back, link.gap / 2);
        return [p.x, p.y];
      };
      add(from, threshold(from, true), lift ? 2.6 : 0);
      route[route.length - 1].exit = lift ? 'lift' : 'door';
      add(to, threshold(to, false));
      for (const p of [...(bends[to + '-' + from] ?? [])].reverse()) add(to, p);
      add(to, junctions[to], to === 'lobby' ? 0 : 3 + index);
    }
    route.push(...job.route.slice(split));
  }
  return new Routine({ ...job, route });
}
