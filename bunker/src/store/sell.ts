import type { Refusal } from '../../../world/protocol';
import { CATCHES } from '../fishing/catches';
import type { Kind } from '../fishing/numbers';
import { till } from '../homes/noises';
import { type PieceId, isPiece, piece } from '../homes/pieces';
import { button, el, icon } from '../homes/sheet';
import { shared } from '../net/seam';
import { COSTS, type Goods, isDear, isRare, pays, worth } from './prices';

// What the inventory, the counter and the inspection card share about selling: the price is on the button before anybody says yes, and
// whoever sells a rare fish, their biggest of a kind or an expensive piece is asked again. The world has the last word (world/core/homes.ts).

export type Fish = { id: number; what: Kind; cm: number };
/** Whatever the counter buys: a fish, or a piece that came from the store. */
export type Ware = Fish | { id: number; what: PieceId; cm?: undefined };
export const caps = (n: number) => `${n.toLocaleString('en-US')} CAPS`;
export const TRY = 'That didn’t work. Try again.';
/** What a bunker account is, wherever its balance is shown. */
export const WAGES = 'Wages. They stay in the bunker: no paying in, no paying out. Your wallet isn’t involved.';
/** The biggest he ever caught of its kind, once there is another to compare it with. */
export const isBiggest = ({ what, cm }: Fish) => { const [n, best] = shared!.fish.book[what] ?? [0, 0]; return n > 1 && best === Math.round(cm * 10); };
/** Whether he is asked again. */
export const isSpecial = (w: Ware) => (w.cm === undefined ? isDear(w.what) : isRare(w.what) || isBiggest(w));
export const total = (all: readonly Ware[]) => all.reduce((n, w) => n + (pays(w.what) ?? 0), 0);
/** What is special among those, in a line. */
export function among(wares: readonly Ware[]) {
  const all = wares.filter((w): w is Fish => w.cm !== undefined), dear = wares.filter((w) => isPiece(w.what) && isDear(w.what)), [d] = dear, [f] = all, rare = all.filter((w) => isRare(w.what)).length, big = all.filter(isBiggest);
  if (d) return dear.length === 1 ? `${wares.length > 1 ? `Among them: your ${piece(d.what as PieceId).name}. ` : ''}Buying it again costs ${caps(COSTS[d.what as Goods])}.` : `Among them: ${dear.length} expensive pieces.`;
  if (all.length === 1) return isRare(f.what) ? `${CATCHES[f.what].name} is ${CATCHES[f.what].rarity}.${isBiggest(f) ? ' And this is your biggest.' : ''}` : `This is your biggest ${CATCHES[f.what].name}.`;
  return `Among them: ${[rare && `${rare} rare`, big.length && (big.length === 1 ? `your biggest ${CATCHES[big[0].what].name}` : `${big.length} of your biggest`)].filter(Boolean).join(' and ')}.`;
}
export const whyNot = (why: Refusal) => (why === 'changed' || why === 'invalid' ? 'Something was different by then. Have another look.' : TRY);

/** What is in his bunker account, for the top of a window. */
export function purse() {
  const p = el('div', 'hm-purse'), n = el('span'); p.append(icon('cap'), n); p.hidden = true;
  return { el: p, draw() { const { number, things } = shared!.homes; p.hidden = number === undefined; n.textContent = things ? things.caps.toLocaleString('en-US') : '…'; p.title = things ? `${caps(things.caps)} in your bunker account` : ''; p.setAttribute('aria-label', p.title); } };
}

/** For the card of a catch just landed, if it is his to sell. */
export function offer(kind: Kind, cm: number): HTMLElement | undefined {
  const { homes, fish } = shared!, id = fish.last; if (homes.number === undefined || id === undefined) return undefined;
  const f: Fish = { id, what: kind, cm }, price = worth(kind), box = el('div', 'fish-sell'), says = el('small'); let sure = false;
  const b = button('hm-plain', 'cap', `Sell for ${caps(price)}`, () => {
    if (shared!.frozen || homes.trading) return;
    if (!sure && isSpecial(f)) { sure = true; words.textContent = `Really sell for ${caps(price)}?`; says.textContent = among([f]); b.classList.add('sure'); return; }
    b.disabled = true; b.classList.remove('sure'); words.textContent = 'Selling…'; says.textContent = '';
    homes.sell([id], price, () => { words.textContent = `Sold for ${caps(price)}`; till(2); }, (why) => { b.disabled = false; sure = false; words.textContent = `Sell for ${caps(price)}`; says.textContent = whyNot(why); });
  }), words = b.querySelector<HTMLElement>('.words')!;
  box.append(b, says); return box;
}
