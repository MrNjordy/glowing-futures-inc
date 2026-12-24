import type { Now } from './queue';
import { onPage, tellPage, within } from './page';

// What he is told about his place in the shared bunker, whichever bunker he's in: the words, and where they
// are shown. In the website's frame the page round the game shows them, over any terminal that is open.

/** Why he's in his own bunker. `quiet`: he knows already. */
export type Why = 'full' | 'idle' | 'down' | 'version' | 'quiet';
export type Press = 'join' | 'pass' | 'leave' | 'reload' | 'sign' | 'look' | 'keep';
export type Words = { text: string; small?: boolean; buttons: { id: Press; text: string }[] };

const OWN = 'Management has provided a private one. Everything works here.';
const JOIN = { id: 'join', text: 'Join the others' } as const, LEAVE = { id: 'leave', text: 'Leave the queue' } as const;
/** In tens: read once, not every second. */
const seconds = (ms: number) => Math.max(10, Math.ceil(ms / 10_000) * 10);

/** `large`: he hasn't had time to read why he's here yet. */
export function wordsFor(now: Now, why: Why, large: boolean, time: number): Words {
  if (now.at === 'offer') return { text: `A place has opened in the shared bunker. It is yours for ${seconds(now.until - time)} seconds.`, buttons: [JOIN, { id: 'pass', text: 'Not now' }] };
  if (now.at === 'queue') return large && why === 'full'
    ? { text: `The shared bunker is full. ${OWN} You are number ${now.place} in the queue.`, buttons: [LEAVE] }
    : { text: `Private bunker. Number ${now.place} in the queue.`, small: true, buttons: [LEAVE] };
  if (now.at === 'down') return { text: `The line to the shared bunker is down. ${OWN}`, small: !large, buttons: [] };
  if (now.at === 'asking') return why === 'down' && large ? { text: `The line to the shared bunker is down. ${OWN}`, buttons: [] } : { text: 'Private bunker.', small: true, buttons: [] };
  switch (now.why) {
    case 'missed': return { text: 'Your place went to a colleague. The queue remains open.', buttons: [JOIN] };
    case 'full': return { text: `The shared bunker is full, and so is the queue. ${OWN}`, small: !large, buttons: [{ id: 'join', text: 'Try again' }] };
    case 'elsewhere': return { text: 'Your place in the queue is held in another tab.', buttons: [{ id: 'join', text: 'Continue here' }] };
    case 'version': return { text: 'Management has updated this page. Please reload.', buttons: [{ id: 'reload', text: 'Reload' }] };
  }
  if (why === 'idle' && large) return { text: 'You were away, so your place is free for a colleague. Management has provided a private bunker. Everything works here.', buttons: [JOIN] };
  return { text: 'Private bunker.', small: true, buttons: [JOIN] };
}
export const warning = (left: number, touch: boolean): Words => ({ text: `Still with us, employee? ${touch ? 'Tap' : 'Click'} or take a step within ${seconds(left)} seconds to keep your place.`, buttons: [] });

/** Shows one at a time; the same again is no news. */
export function setupNotice(pressed: (p: Press) => void) {
  let had = '';
  if (within) {
    onPage((m) => { if (m.type === 'pressed') pressed(m.id as Press); });
    return (w?: Words) => { const s = JSON.stringify(w ?? null); if (s === had) return; had = s; tellPage({ type: 'notice', notice: w ?? null }); };
  }
  const el = document.createElement('div'), words = document.createElement('span'), row = document.createElement('div');
  el.id = 'place'; el.setAttribute('role', 'status'); el.hidden = true; el.append(words, row);
  document.body.append(el);
  return (w?: Words) => {
    const s = JSON.stringify(w ?? null);
    if (s === had) return;
    had = s;
    el.hidden = !w; el.style.cssText = w ? 'position:fixed;left:50%;transform:translateX(-50%);z-index:31;box-sizing:border-box;display:flex;align-items:center;justify-content:center;background:#12302c;color:#efe6cf;border:2px solid #f0a83a;text-align:center;text-wrap:balance;'
      + (w.small ? 'bottom:calc(54px + env(safe-area-inset-bottom));gap:10px;width:max-content;' + (matchMedia('(max-width: 760px)').matches ? 'left:12px;transform:none;flex-wrap:wrap;justify-content:flex-start;text-align:left;max-width:calc(100vw - 136px);padding:6px 8px;' : 'max-width:calc(100vw - 24px);padding:4px 6px 4px 12px;') + 'font:15px/1.3 "Pixelify Sans",monospace;opacity:.92'
        : 'top:calc(84px + env(safe-area-inset-top));flex-direction:column;gap:10px;width:max-content;max-width:min(460px,calc(100vw - 140px));padding:12px 18px;box-shadow:0 0 0 2px #050a09,0 8px 30px #000a;font:17px/1.4 "Pixelify Sans",monospace') : 'display:none';
    words.textContent = w?.text ?? '';
    row.style.cssText = 'display:flex;gap:10px;flex-wrap:wrap;justify-content:center'; row.hidden = !w?.buttons.length; if (row.hidden) row.style.display = 'none';
    row.replaceChildren(...(w?.buttons ?? []).map(({ id, text }) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.addEventListener('click', () => pressed(id));
      b.style.cssText = `padding:6px 16px;min-height:44px;font:600 ${w!.small ? 15 : 16}px "Pixelify Sans",monospace;color:#12302c;background:#efe6cf;border:2px solid #f0a83a;cursor:pointer`; return b;
    }));
  };
}
