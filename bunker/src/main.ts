import Phaser from 'phaser';
import { BunkerScene } from './BunkerScene';

async function boot() {
  // Wait for the fonts: the pixel font for the HUD and speech, Bebas Neue (the website's
  // headline face) for every sign painted in the world, which is drawn once at load.
  try { await Promise.all([document.fonts.load('16px "Pixelify Sans"'), document.fonts.load('16px "Bebas Neue"')]); } catch { /* offline: fallback font */ }
  new Phaser.Game({
    type: Phaser.WEBGL,
    parent: 'game',
    backgroundColor: '#0b100e',
    scale: { mode: Phaser.Scale.RESIZE, width: window.innerWidth, height: window.innerHeight },
    audio: { noAudio: true },
    render: { antialias: true, roundPixels: false },
    scene: [BunkerScene],
  });
}
boot();
