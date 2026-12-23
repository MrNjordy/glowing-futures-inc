import { isNoticeOpen } from './posters';

// Walking by thumb. Put one anywhere on the floor and drag: a soft round joystick appears
// under it, and he walks that way, slower for a small drag, faster for a big one, until it
// lifts. A short tap, without dragging, is a tap: on something usable he goes and uses it
// (src/interact.ts). One thumb at a time; a second finger can still press the page's buttons.
// Two fingers put down together pinch: closer, or further away, remembered on the device.
//
// It belongs to the page, not to a room, so it carries on as he walks from one into the next.

const DEAD = 10;         // px a finger may wander and still be a tap
const REACH = 56;        // px from the middle to full speed (the ring's edge)
const TAP = 400;         // ms: longer than this is not a tap
const EDGE = 24;         // px at either side of the screen where a drag doesn't walk him: to a phone's browser it means "back"
const SLOW = 0.35, FAST = 1.2; // of his usual speed, at the smallest and the biggest drag

/** The way the thumb points, on the screen (length 1), and how fast he goes (0: not walking). */
export const stick = { x: 0, y: 0, pace: 0 };

let id: number | undefined, at = { x: 0, y: 0 }, last = at, since = 0, dragging = false, edge = false;
let tapped: (x: number, y: number) => void = () => {};
/** Who hears of taps (page px): the room he's in. */
export function onTap(f: (x: number, y: number) => void) { tapped = f; }

// ---------- two fingers ----------

/** How far a pinch can go: this many times further away, or closer, than usual. */
const FAR = 0.6, NEAR = 1.7, KEY = 'bunker-zoom';
/** ms: a finger that has been walking him longer than this goes on walking, whatever else lands on the glass. */
const TOGETHER = 250;
const within = (v: number) => Math.max(FAR, Math.min(NEAR, v));
let near = 1;
try { const had = Number(localStorage.getItem(KEY)); if (had) near = within(had); } catch { /* private mode */ }
/** How much closer than usual he wants to look (1: as usual). */
export const closeness = () => near;
/** While pinching: where each finger is, and how far apart they and the view were at first. */
let pinch: { fingers: Map<number, { x: number; y: number }>; apart: number; from: number } | undefined;
const apart = (m: Map<number, { x: number; y: number }>) => { const [a, b] = [...m.values()]; return Math.max(30, Math.hypot(a.x - b.x, a.y - b.y)); };

let ring: HTMLElement, knob: HTMLElement;

/** Let go of it (the thumb lifted, or something opened over the game). */
export function dropStick() { id = undefined; dragging = false; stick.pace = 0; ring.classList.remove('on'); }

/** Every finger, off. */
function letGo() { dropStick(); pinch = undefined; }

export function setupTouch() {
  const game = document.getElementById('game')!;
  ring = document.getElementById('stick')!; knob = ring.firstElementChild as HTMLElement;
  game.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch' || isNoticeOpen() || pinch) return;
    if (id !== undefined) {
      if (dragging && e.timeStamp - since > TOGETHER) return;
      const fingers = new Map([[id, last], [e.pointerId, { x: e.clientX, y: e.clientY }]]);
      dropStick(); pinch = { fingers, apart: apart(fingers), from: near }; return;
    }
    last = { x: e.clientX, y: e.clientY };
    id = e.pointerId; at = { x: e.clientX, y: e.clientY }; since = e.timeStamp; dragging = false;
    edge = e.clientX < EDGE || e.clientX > innerWidth - EDGE;
  });
  window.addEventListener('pointermove', (e) => {
    if (pinch?.fingers.has(e.pointerId)) {
      pinch.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch.fingers.size === 2) near = within(pinch.from * apart(pinch.fingers) / pinch.apart);
      return;
    }
    if (e.pointerId !== id) return;
    last = { x: e.clientX, y: e.clientY };
    let dx = e.clientX - at.x, dy = e.clientY - at.y, d = Math.hypot(dx, dy);
    if (!dragging) { if (d < DEAD) return; if (edge) { dropStick(); return; } dragging = true; ring.classList.add('on'); }
    // Dragged past the edge, the ring comes along, so turning back is always a short way.
    if (d > REACH) { at.x += dx * (1 - REACH / d); at.y += dy * (1 - REACH / d); dx *= REACH / d; dy *= REACH / d; d = REACH; }
    ring.style.transform = `translate(${at.x}px, ${at.y}px)`; knob.style.transform = `translate(${dx}px, ${dy}px)`;
    if (d < DEAD * 0.6) { stick.pace = 0; return; }
    stick.x = dx / d; stick.y = dy / d;
    stick.pace = SLOW + (FAST - SLOW) * Math.max(0, (d - DEAD) / (REACH - DEAD));
  });
  const up = (e: PointerEvent) => {
    // (The one still down does nothing more until it lifts too.)
    if (pinch?.fingers.delete(e.pointerId)) { if (!pinch.fingers.size) pinch = undefined; try { localStorage.setItem(KEY, near.toFixed(3)); } catch { /* private mode */ } return; }
    if (e.pointerId !== id) return;
    const tap = e.type === 'pointerup' && !dragging && e.timeStamp - since < TAP, { x, y } = at;
    dropStick();
    if (tap && !isNoticeOpen()) tapped(x, y);
  };
  window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  window.addEventListener('blur', letGo);
  document.addEventListener('visibilitychange', () => { if (document.hidden) letGo(); });
  // No mouse click made up out of a tap (it would land on whatever the tap just opened).
  game.addEventListener('touchend', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
}
