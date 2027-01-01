import { thumbnail } from '../homes/arrange';
import { piece } from '../homes/pieces';
import { button, el, icon, dress as windows } from '../homes/sheet';
import { shared } from '../net/seam';
import { CRAFTED, EVERY, LIES, MATERIALS, RECIPES, type Crafted, type Material, enough, knows } from './numbers';
import css from './crafting.css?inline';
import { makersPlate } from './furniture';
import { paintSalvage } from './things';

// What the Salvage page of the inventory and the workbench both show: a material's picture and how many there are, and the six recipes with what each
// takes. The ones not found yet keep to themselves what they are.

export const NAMES: Record<Material, string> = { planks: 'Planks', scrap: 'Scrap', glass: 'Glass', moss: 'Glow-moss' };
const ROOMS: Record<string, string> = { rail: 'Rail Tunnel', mine: 'Mine', cooling: 'Cooling Tunnel', hydroponics: 'Hydroponics' };

/** The looks of all of this, once, and always after the windows' own, whatever is opened first: it changes some of it. */
export function dress() { if (document.getElementById('crafting-css')) return; windows(); const s = el('style'); s.id = 'crafting-css'; s.textContent = css; document.head.append(s); }

const pics = new Map<string, HTMLCanvasElement>();
function copy(key: string, make: () => HTMLCanvasElement) { let from = pics.get(key); if (!from) pics.set(key, from = make()); const c = el('canvas'); c.width = from.width * 2; c.height = from.height * 2; c.getContext('2d')!.drawImage(from, 0, 0, c.width, c.height); c.setAttribute('aria-hidden', 'true'); return c; }
export const picture = (what: Material | 'recipe', px = 96) => copy(`${what} ${px}`, () => paintSalvage(what, px));
export const shown = (what: Crafted, px = 80) => copy(`${what} ${px}`, () => thumbnail(what, px));
/** The maker's plate, for a card. */
export const plated = (px = 40) => { const c = copy(`plate ${px}`, () => { const q = el('canvas'); q.width = px; q.height = px * 0.56; const ctx = q.getContext('2d')!; makersPlate(ctx, px / 2, px * 0.27, px * 0.94); return q; }); c.className = 'plated'; return c; };
const has = () => shared!.homes.salvage;

/** The four, how many of each, and the room each lies in. */
export function stock() {
  dress();
  const have = has()?.have ?? {};
  return MATERIALS.map((m) => { const d = el('div', 'mat'), n = have[m] ?? 0; d.dataset.what = m; d.append(picture(m), el('b', '', has() ? String(n) : '…'), el('span', 'words', NAMES[m]), el('small', '', ROOMS[LIES[m]])); d.setAttribute('role', 'img'); d.setAttribute('aria-label', `${NAMES[m]}: ${n}. ${ROOMS[LIES[m]]}.`); return d; });
}
/** What one of them takes: a small picture, how many there are, how many it needs. */
export function needs(what: Crafted) {
  const have = has()?.have ?? {}, box = el('span', 'needs');
  for (const [m, n] of Object.entries(RECIPES[what]) as [Material, number][]) { const got = Math.min(have[m] ?? 0, n), d = el('span', `need${got >= n ? ' ok' : ''}`); d.append(picture(m, 40), el('span', '', `${got}/${n}`)); d.title = NAMES[m]; d.setAttribute('role', 'img'); d.setAttribute('aria-label', `${NAMES[m]}: ${got} of ${n}`); box.append(d); }
  return box;
}
/** All six, the ones he can make first. `pick`: they can be chosen. */
export function recipes(chosen?: Crafted, pick?: (what: Crafted) => void) {
  dress();
  const s = has(), known = knows(s?.found ?? 0), rows = known.map((what) => {
    const ok = !!s && enough(s.have, what), row = pick ? button(`recipe${ok ? ' ok' : ''}`, undefined, '', () => pick(what)) : el('div', `recipe${ok ? ' ok' : ''}`), words = el('span', 'words'); row.dataset.what = what;
    words.append(el('span', 'name', piece(what).name), needs(what)); row.append(shown(what), words, ...(ok ? [icon('tick')] : [])); if (pick) row.setAttribute('aria-pressed', String(what === chosen)); return row;
  });
  const left = CRAFTED.length - known.length; if (left) { const d = el('div', 'recipe not'), words = el('span', 'words'); words.append(el('span', 'name', left === 1 ? 'One recipe to find' : `${left} recipes to find`), el('small', '', s && s.here.some((f) => f.what === 'recipe') ? 'One lies in this room.' : `They turn up in the four rooms, one every ${EVERY === 2 ? 'second' : `${EVERY}th`} day you pick something up.`)); d.append(picture('recipe', 80), words); rows.push(d); }
  return rows;
}
/** How today is going, in a line. */
export function today() { const s = has(); return !s ? 'Looking…' : s.left ? `${s.left === s.all ? `${s.all} things lie around today.` : s.left === 1 ? `One of today’s ${s.all} finds still lies around.` : `${s.left} of today’s ${s.all} finds still lie around.`} Only you see them.` : 'You’ve found everything for today. More after midnight UTC.'; }
export const total = () => { const s = has(); return s ? MATERIALS.reduce((n, m) => n + (s.have[m] ?? 0), 0) : undefined; };
