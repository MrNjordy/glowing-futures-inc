import type Phaser from 'phaser';
import type { BunkerScene } from './BunkerScene';
import { preloadCrew } from './lobbyCrew';
import { readyCrew } from './ready';
import { walkKey } from './dorisView';
import { useEmployee } from './polish';
import { KEEP, canvas } from './draw';
import { letGo, repainted } from './spare';

// What a room can do without for its first moments. It shows as soon as the player's own
// sheet is there; the staff and the cat walk in once theirs are, and Doris's walk is put in
// place well before her first round (she's at her desk for the first 22 seconds).

/** The staff's sheets, the first time he's in a room, while it is already running; then Doris's. `here` once the staff can walk in. */
export function callCrew(scene: BunkerScene, here: () => void) {
  const then = () => { readyCrew(scene, here); if (fillDoris(scene)) scene.load.start(); };
  preloadCrew(scene);
  if (!scene.load.list.size) { then(); return; }
  scene.load.once('complete', then);
  scene.load.start();
}

const W = 104, H = 184, COLUMNS = 19, ROWS = 11, FILE = walkKey + '-file';
/**
 * Doris's walk sheet, blank for now, so the Lobby (src/lobby.ts, src/reception.ts) finds it
 * and gives her her rounds. `fillDoris` paints it when the file has come.
 */
export function blankDoris(scene: Phaser.Scene) {
  if (!useEmployee || new URLSearchParams(location.search).has('quiet') || scene.textures.exists(walkKey)) return;
  const { c } = canvas(W * COLUMNS, H * ROWS);
  repainted.add(c);
  const tex = scene.textures.addCanvas(walkKey, c)!;
  for (let i = 0; i < 200; i++) tex.add(i, 0, (i % COLUMNS) * W, Math.floor(i / COLUMNS) * H, W, H);
  KEEP.add(walkKey);
}
let painted = false;
function fillDoris(scene: Phaser.Scene) {
  if (painted || !scene.textures.exists(walkKey)) return false;
  scene.load.image(FILE, 'sprites/doris-walk.webp');
  scene.load.once(`filecomplete-image-${FILE}`, () => {
    painted = true;
    const tex = scene.textures.get(walkKey) as Phaser.Textures.CanvasTexture;
    tex.context.drawImage(scene.textures.get(FILE).getSourceImage() as HTMLImageElement, 0, 0);
    tex.refresh();
    scene.textures.remove(FILE);
    letGo(tex);
  });
  return true;
}
