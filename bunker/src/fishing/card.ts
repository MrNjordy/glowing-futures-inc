import css from './panel.css?inline';
import { CATCHES, type Kind } from './catches';
import { remark } from './remarks';
import { paintCatch } from './things';

// The Reactor Department's inspection card for a catch: the same one beside him as he lands it (panel.ts) and in his handbook (book.ts).

export const STAMP = { eat: 'CLEARED FOR THE CANTEEN', keep: 'CLEARED FOR THE AQUARIUM', sell: 'CLEARED FOR INDUSTRIAL USE' } as const;
export const el = <K extends keyof HTMLElementTagNameMap>(tag: K, name = '', words = '') => { const e = document.createElement(tag); e.className = name; e.textContent = words; return e; };

/** How it looks, on the page once. */
export function dressCard() {
  if (document.getElementById('fishing-css')) return;
  const s = el('style'); s.id = 'fishing-css'; s.textContent = css; document.head.append(s);
}

/** What's on it. The first is its top line, with room for a button at the end. */
export function cardFor(kind: Kind, cm: number): HTMLElement[] {
  const c = CATCHES[kind], top = el('div', 'top'), pic = paintCatch(kind);
  top.append(el('span', '', 'Inspection card'), el('span', '', `No. ${c.no}`)); pic.className = 'pic'; pic.setAttribute('aria-hidden', 'true');
  const foot = el('div', 'foot'); foot.append(el('div', 'cm', `${cm.toFixed(1)} cm`), el('div', 'stamp', STAMP[c.use]));
  return [top, pic, el('h3', '', c.name), el('div', 'kind', c.rarity), el('p', '', c.line), foot, el('p', 'size', remark(kind, cm))];
}
