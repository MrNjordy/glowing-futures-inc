import type { BunkerScene } from './BunkerScene';
import type Phaser from 'phaser';
import { iso } from './iso';

import { CatRoutine } from './catRoutine';
export { CatRoutine };

export const catKey = 'isotope-tabby';

export function preloadCat(scene: Phaser.Scene) {
  if (!scene.textures.exists(catKey)) {
    scene.load.spritesheet(catKey, 'sprites/isotope.png', {frameWidth:96, frameHeight:88});
  }
}

export function makeCat(scene: BunkerScene) {
  const sprite = scene.add.image(0,0,catKey,0).setOrigin(.5,65/88).setScale(.88);
  scene.flat(sprite);
  return sprite;
}

export function placeCat(sprite: ReturnType<typeof makeCat>, cat: Pick<CatRoutine, 'x' | 'y' | 'left' | 'frame'>) {
  const p = iso(cat.x,cat.y);
  sprite.setPosition(p.x,p.y).setDepth(cat.x+cat.y).setFlipX(cat.left).setFrame(cat.frame).setVisible(true);
}
