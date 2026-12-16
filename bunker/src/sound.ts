// The bunker's one sound switch (the HUD's SOUND ON / OFF) and its one audio context,
// shared by every room for as long as the page is open: rooms come and go, the sound
// doesn't pile up. Off unless switched on; the choice is kept in localStorage.

const btn = () => document.getElementById('sound') as HTMLButtonElement | null;
let on = false;
try { on = localStorage.getItem('bunker-sound') === 'on'; } catch { /* private mode */ }
let ctx: AudioContext | null = null;

/** Whether the switch is on. */
export const soundOn = () => on;

/** The audio context, woken if it can be (browsers wait for a click or a key); null while off. */
export function audio(): AudioContext | null {
  if (!on) return null;
  try { ctx ??= new AudioContext(); if (ctx.state === 'suspended') void ctx.resume(); } catch { ctx = null; }
  return ctx && ctx.state !== 'closed' ? ctx : null;
}

function show() { const b = btn(); if (b) { b.textContent = on ? 'SOUND ON' : 'SOUND OFF'; b.setAttribute('aria-pressed', String(on)); } }

/** Once, at boot: the switch, and waking the sound on the first click or key. */
export function setupSound() {
  show();
  btn()?.addEventListener('click', (e) => {
    e.stopPropagation();
    on = !on;
    try { localStorage.setItem('bunker-sound', on ? 'on' : 'off'); } catch { /* private mode */ }
    if (on) audio(); else void ctx?.suspend();
    show();
  });
  const wake = () => { if (on) audio(); };
  window.addEventListener('pointerdown', wake, { capture: true });
  window.addEventListener('keydown', wake, { capture: true });
}
