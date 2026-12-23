import type Phaser from 'phaser';
import { tellDark } from './site';

// A phone may take the graphics card away from a page: when it runs short of memory, or while
// another app is in front. The browser gives it back empty, and the rooms, which are drawn once
// and kept there, would stay black. So the game starts again, in the room he was in (its address
// says which). The page round it stays as it is, with the wallet and any screen that's open.
//
// If it happens again and again, starting over won't help: the page says so instead.

const KEY = 'gfi.relit', MOST = 3, WITHIN = 90e3; // times, in ms
const WAIT = 2500; // ms for the browser to give it back by itself

/** Whether to start again: not if it has just been done `MOST` times. */
function mayStart() {
  try {
    const now = Date.now(), had = (JSON.parse(sessionStorage.getItem(KEY) ?? '[]') as number[]).filter((t) => now - t < WITHIN);
    if (had.length >= MOST) return false;
    sessionStorage.setItem(KEY, JSON.stringify([...had, now]));
  } catch { /* private mode */ }
  return true;
}

/** Once, when the game is ready. */
export function setupRelight(game: Phaser.Game) {
  let lost = false, back = false, over = false, told = false, timer = 0;
  const again = () => {
    clearTimeout(timer);
    if (!lost || over || document.hidden) return; // (out of sight, it waits until he's back)
    if (!told) { told = true; tellDark(); } // (at once: the picture is already gone)
    if (!back) { timer = window.setTimeout(() => { back = true; again(); }, WAIT); return; }
    over = true;
    if (mayStart()) location.reload(); else tellDark(true);
  };
  game.canvas.addEventListener('webglcontextlost', () => { lost = true; back = false; again(); });
  game.canvas.addEventListener('webglcontextrestored', () => { back = true; again(); });
  document.addEventListener('visibilitychange', again);
}
