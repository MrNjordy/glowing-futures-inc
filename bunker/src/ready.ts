import type Phaser from 'phaser';
import { bodyKey, retain } from './appearance';
import { buildDweller, Dweller } from './dweller';
import { useEmployee } from './polish';
import { phone } from './sharp';
import { shift } from './shift';

// On a phone, drawing a colleague's head takes long enough to be felt, and it was drawn again
// each time the last room holding it was freed. So the staff are drawn once, while the first
// room is still loading, and their pictures are kept for as long as the page is open.

let done = false;

export function readyCrew(scene: Phaser.Scene) {
  if (!phone || done || !useEmployee || new URLSearchParams(location.search).has('quiet')) return;
  done = true;
  // An owner that never leaves, so nothing it holds is ever let go.
  const always = { textures: scene.textures, events: { once() {} } } as unknown as Phaser.Scene;
  for (const { profile } of shift) {
    const meta = buildDweller(scene, 'hybrid', profile);
    if (!meta?.employee) continue;
    const actor = new Dweller(scene, meta);
    for (const key of [bodyKey(profile), actor.head?.texture.key]) if (key && scene.textures.exists(key)) retain(always, key, () => {});
    for (const s of [...actor.sprites, actor.shadow, actor.bubble]) s.destroy();
  }
}
