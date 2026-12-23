import { useEmployee } from './polish';
import {player} from './roster';
import Phaser from 'phaser';
import { BunkerScene } from './BunkerScene';
import { setupScreen } from './screen';
import { setupShaders, setupSharpness } from './sharp';
import { setupSound } from './sound';
import { setupSpare } from './spare';
import { setupSpeed } from './speed';
import { setupTouch } from './touch';
import { setupMapButton } from './map';
import { setupSite, tellEmployee } from './site';
import { setupRelight } from './relight';
import { startWorld, summon } from './world';

async function boot() {
  // Wait for the fonts: the pixel font for the HUD and speech, Bebas Neue (the website's
  // headline face) for every sign painted in the world, which is drawn once at load.
  try { await Promise.all([document.fonts.load('16px "Pixelify Sans"'), document.fonts.load('16px "Bebas Neue"')]); } catch { /* offline: fallback font */ }
  setupScreen();
  setupSound(true);
  setupTouch();
  setupShaders();
  const game = new Phaser.Game({
    type: Phaser.WEBGL,
    parent: 'game',
    backgroundColor: '#0b100e',
    scale: { mode: Phaser.Scale.RESIZE, width: window.innerWidth, height: window.innerHeight },
    audio: { noAudio: true },
    render: { antialias: true, roundPixels: false },
  });
  // The rooms come and go as scenes (src/world.ts), the page stays.
  game.events.once(Phaser.Core.Events.READY, () => {
    setupSpare(game);
    setupSharpness(game);
    setupRelight(game);
    setupSpeed(game);
    startWorld(game, (key) => new BunkerScene(key));
    setupMapButton();
    setupSite(game, summon);
    tellEmployee(player?.name);
  });
}
boot();

if(useEmployee){
 const badge=document.createElement('a');
 badge.href='creator.html';badge.textContent=player ? '✎  '+player.name : 'Create employee';
 badge.title=player ? player.job+' · Edit employee' : 'Create your bunker employee';
 badge.style.cssText='position:fixed;left:calc(12px + env(safe-area-inset-left));bottom:calc(12px + env(safe-area-inset-bottom));z-index:4;padding:7px 10px;background:#102a29ed;color:#ffdb90;border:1px solid #dfb768;border-radius:5px;font:14px system-ui;max-width:34vw;overflow:hidden;white-space:nowrap;text-overflow:ellipsis';
 document.body.append(badge)
}
