import { staffLook } from './season';
import type Phaser from 'phaser';
import { bodyKey, retain } from './appearance';
import { buildDweller, Dweller, paintUniform } from './dweller';
import { useEmployee } from './polish';
import { phone } from './sharp';
import { shift } from './shift';

// Drawing a colleague, uniform and head, takes long enough to be felt, and he's already
// walking about when their sheets arrive (src/later.ts). So it's done a piece at a time,
// with a few frames free after each. On a phone it was also drawn again each time the last
// room holding it was freed: there, the pictures are kept for as long as the page is open.

let done = false;
const FREE = 45; // ms

function* draw(scene: Phaser.Scene): Generator<void, void> {
  // An owner that never leaves, so nothing it holds is ever let go.
  const always = { textures: scene.textures, events: { once() {} } } as unknown as Phaser.Scene;
  for (const assignment of shift) {
    const profile = staffLook(assignment.profile);
    yield* paintUniform(scene, profile);
    if (!phone) continue;
    const meta = buildDweller(scene, 'hybrid', profile);
    yield;
    if (!meta?.employee) continue;
    const actor = new Dweller(scene, meta);
    for (const key of [bodyKey(profile), actor.head?.texture.key]) if (key && scene.textures.exists(key)) retain(always, key, () => {});
    for (const s of [...actor.sprites, actor.shadow, actor.bubble]) s.destroy();
    yield;
  }
}

/** Draw the staff, then say they're `here`. */
export function readyCrew(scene: Phaser.Scene, here: () => void) {
  if (done || !useEmployee || new URLSearchParams(location.search).has('quiet')) { here(); return; }
  const work = draw(scene);
  let timer = 0;
  // (He may leave by the elevator meanwhile: then the next room starts it again.)
  scene.events.once('shutdown', () => clearTimeout(timer));
  const step = () => {
    if (work.next().done) { done = phone; here(); return; }
    timer = window.setTimeout(step, FREE);
  };
  step();
}
