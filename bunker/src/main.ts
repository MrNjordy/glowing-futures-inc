import Phaser from 'phaser';
import { BunkerScene } from './BunkerScene';

async function boot() {
  // Wait for the pixel font so the HUD never flashes a fallback face.
  try { await document.fonts.load('16px "Pixelify Sans"'); } catch { /* offline: fallback font */ }
  new Phaser.Game({
    type: Phaser.WEBGL,
    parent: 'game',
    backgroundColor: '#060807',
    scale: { mode: Phaser.Scale.RESIZE, width: window.innerWidth, height: window.innerHeight },
    audio: { noAudio: true },
    render: { antialias: true, roundPixels: false },
    scene: [BunkerScene],
  });
}
boot();
