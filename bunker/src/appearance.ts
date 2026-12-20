import type { Employee, Trait } from './employee';

// Only include traits baked into pixels. Movement and scaling belong to the actor.
const body: Trait[] = ['outfit', 'skin', 'fabric', 'trim', 'boots'];
const head: Trait[] = [
  'face', 'skin', 'hair', 'colour', 'eyes', 'eyeColour', 'brow', 'nose', 'age',
  'facial', 'glasses', 'hat', 'mood', 'fabric', 'trim',
];
const signature = (e: Employee, traits: Trait[]) => traits.map(k => e.traits[k]).join('-');
export const bodyKey = (e: Employee) => 'crew-v1-' + signature(e, body);
export const headKey = (e: Employee, radius: number) => 'head-v1-' + radius + '-' + signature(e, head);

// Adjacent rooms can be asleep while still holding sprites. A scene owns one
// reference per key regardless of how many residents wear the same uniform.
const owners = new WeakMap<Phaser.Textures.TextureManager, Map<string, Set<Phaser.Scene>>>();
export function retain(scene: Phaser.Scene, key: string, release: () => void) {
  let keys = owners.get(scene.textures);
  if (!keys) owners.set(scene.textures, keys = new Map());
  let rooms = keys.get(key);
  if (!rooms) keys.set(key, rooms = new Set());
  if (rooms.has(scene)) return;
  rooms.add(scene);
  scene.events.once('shutdown', () => {
    rooms.delete(scene);
    if (rooms.size) return;
    keys.delete(key);
    release();
  });
}
