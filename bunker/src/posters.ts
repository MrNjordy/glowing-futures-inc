// Our published posters (generated into public/posters/ by tools/posters.mjs) and the
// full-size viewing overlay.

import { isSmall } from './screen';
import { panel } from './site';

export type Poster = {
  id: string; group: string; category: string; title: string; date: string;
  wall: string; full: string; width: number; height: number;
};
export type Manifest = { generated: string; posters: Poster[] };

export const posterKey = (p: Poster) => 'poster:' + p.id;

export function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}

const el = document.getElementById('notice')!;
const img = document.getElementById('n-img') as HTMLImageElement;
const cat = document.getElementById('n-cat')!;
const title = document.getElementById('n-title')!;
const foot = document.getElementById('n-foot')!;

/** Whether a full-size view is open (a notice, the map, the company board, a service's screen): he stands still. */
export const isNoticeOpen = () => panel.open || !!document.querySelector('.overlay:not([hidden])');

export function openNotice(p: Poster) {
  openSheet({ cat: p.category, title: p.title, src: p.full, alt: `${p.category}: ${p.title}`,
    foot: 'POSTED ' + new Date(p.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).toUpperCase() + ' · MANAGEMENT THANKS YOU FOR READING' });
}

/** The same sheet for anything else worth reading full size (the map). */
export function openSheet(o: { cat: string; title: string; src: string; alt: string; foot: string }) {
  cat.textContent = o.cat.toUpperCase();
  title.textContent = o.title;
  foot.textContent = o.foot;
  img.src = o.src;
  img.alt = o.alt;
  el.hidden = false;
}

export function closeNotice() {
  el.hidden = true;
  img.removeAttribute('src');
}

// (On a phone: its button, or a tap beside it.)
el.addEventListener('click', (e) => { if (!isSmall() || e.target === el || (e.target as HTMLElement).closest('.x')) closeNotice(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !el.hidden) closeNotice(); });
