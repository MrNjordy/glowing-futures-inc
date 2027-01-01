import { salvaged } from '../crafting/rooms';
import { type RoomSpec, fill, frameOf, replan } from '../rooms';
import { shared } from '../net/seam';
import type { RoomId } from '../roomData';
import { Store } from '../store/room';
import { SHARED_PLAN, STORE, bones, parse, wing } from './plan';
import { Home } from './room';
import { Wing } from './wing';

// The Residential Wing's stretches and everybody's own room, as rooms of the game: they are all alike, so they are made when somebody asks
// for one, by its id. Only the shared bunker has them (net/boot.ts).

const made = new Map<string, RoomSpec>();
function spec(id: RoomId): RoomSpec | undefined {
  // (How large somebody's room is, the world says as it lets him in.)
  const at = parse(id), view = at?.is === 'home' ? shared?.homes.view : undefined, as = (view && view.n === at?.n && view.as) || 'single', data = bones(id, as), key = `${id} ${as}`; if (!at || !data) return undefined;
  if (!made.has(key)) made.set(key, at.is === 'wing' ? {
    ...data,
    look: { floor: 'own', ambient: 0xaea48c, vignette: 0.35, lip: { left: 0x5b4030, right: 0x3b281d, line: false }, playerLight: { color: 0xffe6c0, radius: 200, intensity: 0.3 }, landmark: 'a door for everybody who works here' },
    frame: frameOf(data.w, data.h, data.wallH, 140), build: (scene) => fill(new Wing(at.n), scene),
  } : {
    ...data,
    look: { floor: 'own', ambient: 0x9a9282, vignette: 0.45, lip: { left: 0x6b4a35, right: 0x452e20, line: false }, playerLight: { color: 0xffe6c0, radius: 190, intensity: 0.3 }, landmark: as === 'standard' ? 'STANDARD RESIDENCE. Formerly two broom cupboards.' : 'STANDARD SINGLE RESIDENCE. Formerly a broom cupboard.' },
    frame: frameOf(data.w, data.h, data.wallH, 120), build: (scene) => fill(new Home(at.n, as), scene),
  });
  return made.get(key);
}
const store: RoomSpec = {
  ...STORE,
  look: { floor: 'own', ambient: 0xb4a88e, vignette: 0.32, lip: { left: 0x5b3026, right: 0x3b1f19, line: false }, playerLight: { color: 0xffe6c0, radius: 200, intensity: 0.3 }, landmark: 'COMPANY STORE, in red enamel' },
  frame: frameOf(STORE.w, STORE.h, STORE.wallH, 130), build: (scene) => fill(new Store(), scene),
};
/** Before the game starts, and only in the shared bunker. */
export const openWing = () => replan(SHARED_PLAN, { [wing(1)]: spec(wing(1))!, [STORE.id]: store, ...salvaged() }, spec);
