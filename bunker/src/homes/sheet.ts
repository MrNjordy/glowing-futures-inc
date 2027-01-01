import { el } from '../fishing/card';
import { isNoticeOpen } from '../posters';
import css from './homes.css?inline';

// The windows of this folder: a dark steel panel with screws in its corners, a title, a round button to close it. What is in one is
// inventory.ts's or directory.ts's to say. The bar for arranging a room (arrange.ts) is dressed by the same file.

export { el };
const svg = (path: string, o = '') => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" ${o}>${path}</svg>`;
const blade = (a: number) => `<path fill="currentColor" stroke="none" transform="rotate(${a} 12 12)" d="M9.9 8.4 6.8 3A10.4 10.4 0 0 1 17.2 3L14.1 8.4a4.2 4.2 0 0 0-4.2 0z"/>`;
export const ICON = {
  close: svg('<path stroke-width="3.4" d="M6 6l12 12M18 6 6 18"/>'),
  sign: svg(`${blade(0)}${blade(120)}${blade(240)}<circle cx="12" cy="12" r="2.3" fill="currentColor" stroke="none"/>`),
  fish: '<svg viewBox="0 0 48 24" aria-hidden="true" fill="currentColor"><path d="M1 13C7 4 16 2 24 5l3-3 2 5c3 1 6 3 8 5l9-8c-1 6-1 11 1 16l-10-6c-5 5-10 7-15 7l-3 3-2-4C10 19 5 17 1 13zm8-3a1.6 1.6 0 1 0 .1 0z" fill-rule="evenodd"/></svg>',
  chair: svg('<path d="M7 3h9l1 9H7.6zM7 12.5h11l.6 3H7.6zM9 16l-2 6M17 16l2 6M10 19h7"/>'),
  salvage: svg('<path d="M4 8.5 17 4l3 2.2v3L7 13.8l-3-2.2zM4 8.5l3 2.3 13-4.6M7 10.8v3M4 15l3 2.2L20 12.7v3L7 20.2 4 18z"/>'),
  hammer: svg('<path d="M13.5 9.5 5 18.2a2 2 0 0 0 2.8 2.8l8.6-8.6"/><path fill="currentColor" d="M9.6 5.6c2.4-2.6 5-2.9 7.3-2l-1.2 2.5 4.6 4.6-2.6 2.6-5-5-1 .2z"/>'),
  bag: svg('<path d="M5 8h14l1.4 13H3.6zM8.5 8V6a3.5 3.5 0 0 1 7 0v2M4.6 13h14.8"/>'),
  prev: svg('<path stroke-width="3.4" d="M15 5l-7 7 7 7"/>'), next: svg('<path stroke-width="3.4" d="M9 5l7 7-7 7"/>'),
  tick: svg('<path stroke-width="4" d="M4.5 12.5l5 5 10-11"/>'),
  turn: svg('<path d="M4.2 10A8.2 8.2 0 0 1 18.6 7M19.8 14A8.2 8.2 0 0 1 5.4 17"/><path fill="currentColor" stroke-width="1.4" d="M20.8 3.4v6h-6zM3.2 20.6v-6h6z"/>'),
  box: svg('<path d="M12 2.8l8.6 4.4v9.6L12 21.2l-8.6-4.4V7.2zM3.6 7.3 12 11.7l8.4-4.4M12 11.8v9.2M7.8 5l8.4 4.4v3.4"/>'),
  home: svg('<path d="M3 11.5 12 4l9 7.5M5.5 9.8V20h13V9.8M10 20v-6h4v6"/>'),
  move: svg('<path d="M12 2.5v19M2.5 12h19M9 5.5l3-3 3 3M9 18.5l3 3 3-3M5.5 9l-3 3 3 3M18.5 9l3 3-3 3"/>'),
  swap: svg('<path d="M4 13a8.5 8.5 0 0 1 14-6.5M20 11a8.5 8.5 0 0 1-14 6.5"/><path fill="currentColor" stroke-width="1.4" d="M20.4 3v6.6h-6.6zM3.6 21v-6.6h6.6z"/>'),
  cap: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${Array.from({ length: 36 }, (_, i) => { const a = (i / 36) * Math.PI * 2, r = i % 2 ? 9.8 : 11.4; return `${i ? 'L' : 'M'}${(12 + Math.cos(a) * r).toFixed(1)} ${(12 + Math.sin(a) * r).toFixed(1)}`; }).join('')}z" fill="#d9a441" stroke="#5a3a10"/><circle cx="12" cy="12" r="7.8" fill="#f0c868"/><g style="color:#5a3a10" transform="translate(12 12) scale(.62) translate(-12 -12)">${blade(0)}${blade(120)}${blade(240)}<circle cx="12" cy="12" r="2.4" fill="currentColor"/></g></svg>`,
  search: svg('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/>'),
} as const;
export function icon(name: keyof typeof ICON) { const i = el('span', 'icon'); i.innerHTML = ICON[name]; return i; }
/** A button: its picture, a line, its words. */
export function button(cls: string, pic: keyof typeof ICON | undefined, words: string, go: () => void) {
  const b = el('button', cls); b.type = 'button'; if (pic) b.append(icon(pic)); if (words) b.append(el('span', 'words', words)); b.addEventListener('click', () => { b.blur(); go(); }); return b;
}
export function dress() { if (document.getElementById('homes-css')) return; const s = el('style'); s.id = 'homes-css'; s.textContent = css; document.head.append(s); }

/** A window. `shown`: draw what is in it, as it opens. */
export function sheet(id: string, title: string, shown: () => void) {
  dress();
  const view = el('div', 'overlay hm'), box = el('div', 'hm-sheet'), hdr = el('div', 'hm-hdr'), body = el('div', 'hm-in'), x = el('button', 'hm-x'), h = el('h2', '', title); h.prepend(icon('sign'));
  view.id = id; view.hidden = true; box.tabIndex = -1; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', title); x.type = 'button'; x.innerHTML = ICON.close; x.setAttribute('aria-label', 'Close');
  hdr.append(h, x); box.append(hdr, body); view.append(box); document.getElementById('map-view')!.before(view);
  const close = () => { view.hidden = true; };
  view.addEventListener('click', (e) => { if (e.target === view || (e.target as HTMLElement).closest('.hm-x')) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !view.hidden) close(); });
  return { view, body, close, get open() { return !view.hidden; }, show() { if (isNoticeOpen()) return; view.hidden = false; shown(); body.scrollTop = 0; box.focus({ preventScroll: true }); } };
}
