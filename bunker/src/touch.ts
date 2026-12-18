import { isNoticeOpen } from './posters';

// Walking by thumb. Put one anywhere on the floor and drag: a soft round joystick appears
// under it, and he walks that way, slower for a small drag, faster for a big one, until it
// lifts. A short tap, without dragging, is a tap: on something usable he goes and uses it
// (src/interact.ts). One thumb at a time; a second finger can still press the page's buttons.
//
// It belongs to the page, not to a room, so it carries on as he walks from one into the next.

const DEAD = 10;         // px a finger may wander and still be a tap
const REACH = 56;        // px from the middle to full speed (the ring's edge)
const TAP = 400;         // ms: longer than this is not a tap
const SLOW = 0.35, FAST = 1.2; // of his usual speed, at the smallest and the biggest drag

/** The way the thumb points, on the screen (length 1), and how fast he goes (0: not walking). */
export const stick = { x: 0, y: 0, pace: 0 };

let id: number | undefined, at = { x: 0, y: 0 }, since = 0, dragging = false;
let tapped: (x: number, y: number) => void = () => {};
/** Who hears of taps (page px): the room he's in. */
export function onTap(f: (x: number, y: number) => void) { tapped = f; }

let ring: HTMLElement, knob: HTMLElement;

/** Let go of it (the thumb lifted, or something opened over the game). */
export function dropStick() { id = undefined; dragging = false; stick.pace = 0; ring.classList.remove('on'); }

export function setupTouch() {
  const game = document.getElementById('game')!;
  ring = document.getElementById('stick')!; knob = ring.firstElementChild as HTMLElement;
  game.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch' || id !== undefined || isNoticeOpen()) return;
    id = e.pointerId; at = { x: e.clientX, y: e.clientY }; since = e.timeStamp; dragging = false;
  });
  window.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return;
    let dx = e.clientX - at.x, dy = e.clientY - at.y, d = Math.hypot(dx, dy);
    if (!dragging) { if (d < DEAD) return; dragging = true; ring.classList.add('on'); }
    // Dragged past the edge, the ring comes along, so turning back is always a short way.
    if (d > REACH) { at.x += dx * (1 - REACH / d); at.y += dy * (1 - REACH / d); dx *= REACH / d; dy *= REACH / d; d = REACH; }
    ring.style.transform = `translate(${at.x}px, ${at.y}px)`; knob.style.transform = `translate(${dx}px, ${dy}px)`;
    if (d < DEAD * 0.6) { stick.pace = 0; return; }
    stick.x = dx / d; stick.y = dy / d;
    stick.pace = SLOW + (FAST - SLOW) * Math.max(0, (d - DEAD) / (REACH - DEAD));
  });
  const up = (e: PointerEvent) => {
    if (e.pointerId !== id) return;
    const tap = e.type === 'pointerup' && !dragging && e.timeStamp - since < TAP, { x, y } = at;
    dropStick();
    if (tap && !isNoticeOpen()) tapped(x, y);
  };
  window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  window.addEventListener('blur', dropStick);
  document.addEventListener('visibilitychange', () => { if (document.hidden) dropStick(); });
  // No mouse click made up out of a tap (it would land on whatever the tap just opened).
  game.addEventListener('touchend', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
}
