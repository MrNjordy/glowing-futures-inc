import { restSound } from './sound';
import type Phaser from 'phaser';
import type { Company } from './company';
import { validate } from './employee';
import { updateRoster } from './roster';

// The game inside the website (website/bunker-entrance.js shows it in a frame).
//
// The game has no wallet and never asks for one. A terminal, or the shift board, names a
// service; the page opens it as a game screen over the frame. The page tells the game when
// a screen is open (he stands still, and the camera makes room for it), where to take him,
// the company's figures it has read anyway, and when something happened to react to.
//
// Opened on its own (npm run dev, or /bunker/ directly) there's no page round it: a service
// opens the website instead. Only messages from the page that holds the frame are heard.

export const framed = window.parent !== window && (() => { try { return window.parent.location.origin === location.origin; } catch { return false; } })();

/** A screen the page has open over the game: what part of the view it leaves free (px covered on each side), and which service it is. */
export const panel = { open: false, right: 0, bottom: 0, service: '' };

const tell = (m: object) => { if (framed) window.parent.postMessage({ gf: 'game', ...m }, location.origin); };

/** Open a service: 'shift' (the Mine console), 'pension' (the savings book), 'farm' (the mixing tank), 'vault' (the treasury desk), 'bonds' (the reactor controls). */
export function service(id: string) {
  if (framed) tell({ type: 'service', id });
  else window.open(`https://glowingfutures.xyz/#${id}`, '_blank', 'noopener');
}
/** The room he's in has changed (or the game has just started in it). */
export const tellRoom = (id: string) => tell({ type: 'room', id });

/** Who the visitor is playing: the employee they made, if any. The page offers that name for the shift log. */
export const tellEmployee = (name?: string) => tell({ type: 'employee', name: name ?? '' });

/** The phone took the game's graphics away (src/relight.ts): it starts again, or, if that keeps happening (`stuck`), it doesn't. */
export const tellDark = (stuck = false) => tell({ type: 'dark', stuck });

/** Bring back the employee the player's wallet keeps (the page asked them first if this browser had another), and start again as them. */
function bringBack(kept: unknown) {
  try { const e = validate(kept); updateRoster(localStorage, e.id, e); location.reload(); }
  catch { console.error('[bunker] the employee kept with the wallet could not be read'); }
}

type Happening = 'shift-taken' | 'shift-change' | 'pension-stake' | 'pension-claim' | 'pension-withdraw' | 'farm-zap' | 'farm-stake' | 'farm-claim' | 'farm-withdraw' | 'vault-fill' | 'vault-run' | 'bonds-bond' | 'bonds-redeem' | 'bonds-claim';
const hearers = new Set<(what: Happening) => void>();
/** Hear when something happened at a service; stops when `life` ends. */
export function onHappening(f: (what: Happening) => void, life: AbortSignal) {
  hearers.add(f); life.addEventListener('abort', () => hearers.delete(f), { once: true });
}
let figures: (c: Company) => void = () => {};
/** Who takes the figures the page has read. */
export function onFigures(f: (c: Company) => void) { figures = f; tell({ type: 'figures' }); }

/** Once, at boot. `goTo` takes him to a room, false if it can't just now (it's asked again). */
export function setupSite(game: Phaser.Game, goTo: (id: string) => boolean) {
  if (!framed) return;
  document.documentElement.classList.add('framed');
  let going = 0;
  window.addEventListener('message', (e) => {
    if (e.origin !== location.origin || e.source !== window.parent || e.data?.gf !== 'page') return;
    const m = e.data;
    if (m.type === 'panel') { panel.open = !!m.open; panel.right = m.right || 0; panel.bottom = m.bottom || 0; panel.service = m.open ? String(m.service || '') : ''; }
    else if (m.type === 'go') {
      clearInterval(going);
      let tries = 0;
      const go = () => { if (goTo(String(m.room)) || ++tries > 40) clearInterval(going); };
      going = window.setInterval(go, 150); go();
    } else if (m.type === 'figures') figures(m.company as Company);
    else if (m.type === 'happened') hearers.forEach((f) => f(m.what));
    else if (m.type === 'employee-back') bringBack(m.employee);
    // Out of sight (the classic site is up): it stops drawing altogether.
    else if (m.type === 'rest') { restSound(!!m.on); if (m.on) game.loop.sleep(); else game.loop.wake(); }
  });
  tell({ type: 'ready' });
  // Something to read is open over the game (a poster, the map): the page puts its own button away on a phone.
  let reading = false;
  new MutationObserver(() => {
    const now = !!document.querySelector('.overlay:not([hidden])');
    if (now !== reading) tell({ type: 'reading', on: reading = now });
  }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden'] });
}
