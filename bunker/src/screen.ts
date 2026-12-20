import { setWash } from './sharp';

// The page round the game, on any screen: whether it's a small one, or a touch one; the
// room's name, the readings panel, and the brightness slider. The rest is in style.css,
// hung on two classes of <html>: `small` (a phone, or a window as narrow as one) and
// `touch` (the last thing used was a finger, not a mouse).

const root = document.documentElement, $ = (id: string) => document.getElementById(id)!;

let finger = matchMedia('(hover: none) and (pointer: coarse)').matches;
/** Whether he's being played by touch. */
export const isTouch = () => finger;
/** Whether the screen is a phone's (either way up). */
export const isSmall = () => little;
// (Kept, not asked for each time: reading the window's size can have the whole page laid out again.)
let little = false;
const measure = () => { little = innerWidth <= 640 || (finger && Math.min(innerWidth, innerHeight) <= 600); };
measure();
export const isUpright = () => innerHeight > innerWidth;

function classes() { measure(); root.classList.toggle('touch', finger); root.classList.toggle('small', isSmall()); }

// ---------- the room's name ----------

let gone = 0;
/** He's come into a room: its name. On a small screen it slides in, stays two seconds, and goes. */
export function showRoomName(name: string) {
  document.querySelector('#hud .room')!.textContent = name;
  const el = document.querySelector('#hud .title')!;
  el.classList.add('in');
  clearTimeout(gone);
  gone = window.setTimeout(() => el.classList.remove('in'), 2300); // (0.3 s of it sliding in)
}

/** Put a speech bubble at (x, y), page px, its tail there; kept whole on a small screen (a little higher, if it has to move over). */
export function placeSpeech(el: HTMLElement, x: number, y: number) {
  if (isSmall() && !el.hidden) {
    const w = el.offsetWidth, left = el.classList.contains('left'), at = Math.max(left ? w + 8 : 8, Math.min(left ? innerWidth - 8 : innerWidth - w - 8, x));
    if (Math.abs(at - x) > 12) y -= 30;
    x = at;
  }
  el.style.left = `${x}px`; el.style.top = `${y}px`;
}

// ---------- brightness ----------

const KEY = 'bunker-brightness', MIN = 80, MAX = 180;

function setupBrightness() {
  const slider = $('bright') as HTMLInputElement, game = $('game');
  let v = 100;
  try { const had = Number(localStorage.getItem(KEY)); if (had) v = Math.max(MIN, Math.min(MAX, had)); } catch { /* private mode */ }
  // (On a phone the game brightens its own picture; elsewhere the page does.)
  const apply = () => { if (!setWash(v / 100)) game.style.filter = v === 100 ? '' : `brightness(${v / 100})`; slider.setAttribute('aria-valuetext', `${v}%`); };
  slider.min = String(MIN); slider.max = String(MAX); slider.step = '5'; slider.value = String(v); apply();
  slider.addEventListener('input', () => { v = Number(slider.value); apply(); try { localStorage.setItem(KEY, String(v)); } catch { /* private mode */ } });
  // Its arrow keys don't walk him about; let go of, it gives the keys back.
  slider.addEventListener('keydown', (e) => e.stopPropagation());
  slider.addEventListener('pointerup', () => slider.blur());
}

/** Once, at boot. */
export function setupScreen() {
  classes();
  window.addEventListener('resize', classes);
  window.addEventListener('pointerdown', (e) => {
    const now = e.pointerType === 'touch';
    if (now !== finger) { finger = now; classes(); window.dispatchEvent(new Event('resize')); }
  }, { capture: true });
  // The page itself never moves: no pinching, no double-tap zoom, no menu under a held thumb.
  for (const t of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(t, (e) => e.preventDefault(), { passive: false });
  document.addEventListener('contextmenu', (e) => { if (finger) e.preventDefault(); });
  // The readings, behind the Geiger button on a small screen.
  const geiger = $('geiger'), status = document.querySelector('#hud .status')!;
  geiger.addEventListener('click', () => {
    const open = status.classList.toggle('open');
    geiger.setAttribute('aria-expanded', String(open)); geiger.classList.toggle('open', open); geiger.blur();
  });
  setupBrightness();
}
