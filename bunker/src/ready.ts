import { staffLook } from './season';
import type Phaser from 'phaser';
import { bodyKey, retain } from './appearance';
import { buildDweller, Dweller, paintUniform, readyHead } from './dweller';
import { useEmployee } from './polish';
import { shift } from './shift';
import { timed } from './timing';

// Drawing a colleague, uniform and head, takes long enough to be felt, and he's already
// walking about when their sheets arrive (src/later.ts). So it's done a piece at a time,
// with a few frames free after each, and a head a face at a time. It was also drawn again each
// time the last room holding it was freed, so the pictures are kept for as long as the page is open.

let done = false;
const FREE = 45, SOON = 16; // ms, after a big piece and after a face

function* draw(scene: Phaser.Scene): Generator<number | void, void> {
  // An owner that never leaves, so nothing it holds is ever let go.
  const always = { textures: scene.textures, events: { once() {} } } as unknown as Phaser.Scene;
  for (const assignment of shift) {
    const profile = staffLook(assignment.profile);
    yield* paintUniform(scene, profile);
    const meta = buildDweller(scene, 'hybrid', profile);
    yield;
    if (!meta?.employee) continue;
    for (const _ of readyHead(scene, meta)) yield SOON;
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
    const next = timed('staff', () => work.next()); // (so the sharpness isn't judged by it: src/sharp.ts)
    if (next.done) { done = true; here(); return; }
    timer = window.setTimeout(step, next.value ?? FREE);
  };
  step();
}
