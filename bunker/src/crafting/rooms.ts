import { WORKSHOP } from '../homes/plan';
import { ROOMS, type RoomSpec, fill, frameOf } from '../rooms';
import { Bathtub } from './bathtub';
import { Finds } from './finds';
import { LIES } from './numbers';
import { TUB } from './places';
import { Workshop } from './workshop';

// The four rooms things lie in, for the shared bunker: each as it is in the ordinary game, and then what is found there, and the bathtub in
// Hydroponics, on top; and the Workshop, which only it has. The rooms themselves know nothing of it, so the ordinary game has none of this (src/homes/rooms.ts asks for them).

function withFinds(spec: RoomSpec): RoomSpec {
  return { ...spec, build: function* (scene) {
    const content = yield* spec.build(scene), all = [new Finds(scene), ...(spec.id === TUB.room ? [new Bathtub(scene)] : [])], update = content.update?.bind(content);
    content.update = (dt, time, p) => { update?.(dt, time, p); for (const x of all) x.update(dt); };
    return content;
  } };
}
/** Before the plan of the shared bunker is made. */
export const salvaged = (): Record<string, RoomSpec> => ({ ...Object.fromEntries([...new Set(Object.values(LIES))].map((id) => [id, withFinds(ROOMS[id])])), [WORKSHOP.id]: workshop });
const workshop: RoomSpec = {
  ...WORKSHOP,
  look: { floor: 'own', ambient: 0x9c8f7c, vignette: 0.4, lip: { left: 0x3b2a1a, right: 0x26190f, line: false }, playerLight: { color: 0xffe2b0, radius: 210, intensity: 0.4 }, landmark: 'the workbench, and what is left of the rails' },
  frame: frameOf(WORKSHOP.w, WORKSHOP.h, WORKSHOP.wallH, 130), build: (scene) => fill(new Workshop(), scene),
};
