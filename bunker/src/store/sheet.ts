import { paint } from '../homes/art';
import { fitted, thumbnail } from '../homes/arrange';
import { till } from '../homes/noises';
import { piece } from '../homes/pieces';
import { home } from '../homes/plan';
import { button, el, sheet } from '../homes/sheet';
import { shared } from '../net/seam';
import { goTo } from '../world';
import { model } from './furniture';
import { ALWAYS, COSTS, DAY, type Goods, dayOf, onSale } from './prices';
import { TRY, WAGES, caps, purse } from './sell';

// Something in the Company Store, looked at from close by: what it is, what it does, what it costs. The price on the button is what one says
// yes to. Everything is paid from the bunker account, and only the world can say what is in that.

let win: ReturnType<typeof sheet> | undefined, draw = () => {}, what: Goods | 'counter' = 'frame', sit: (() => void) | undefined, says = '', bought = false;

/** `try_`: sit down on it. `counter`: a visitor at the counter. */
export function openGoods(w: Goods | 'counter', try_?: () => void) {
  what = w; sit = try_; says = ''; bought = false; make(); shared!.homes.look(); win!.show();
}
/** Until midnight by the world's calendar, when the platform has others. */
const left = () => { const ms = DAY - (shared!.fish.utc % DAY), h = Math.floor(ms / 3_600_000); return h > 1 ? `${h} more hours` : h ? 'one more hour' : 'less than an hour'; };
/** Its picture, large. */
function picture(w: Goods) {
  // Trim the empty space reserved for movement (especially the recliner).
  if (w === 'standard') return fitted(model().c, 210, true);
  if (w === 'frame' || w === 'window') return thumbnail(w, 210);
  return fitted(paint(w, 0, w === 'geiger' ? 'preview' : '').c, 210, true);
}

function make() {
  if (win) return;
  const { homes } = shared!, show = el('div', 'show'), words = el('div', 'words'), pic = el('div', 'pic'), acts = el('div', 'acts'), note = el('p', 'note'), wages = el('p', 'wages', WAGES), purseOf = purse(); let drawn = ''; show.append(pic, words);
  draw = () => {
    if (!win?.open) return;
    purseOf.draw(); const visitor = homes.number === undefined, { things } = homes; wages.hidden = visitor; show.hidden = what === 'counter';
    if (what === 'counter') { drawn = ''; acts.replaceChildren(); note.textContent = 'The counter buys fish and furniture from whoever is signed in. You can do that at the Service Desk.'; return; }
    const w = what, large = w === 'standard', price = COSTS[w], there = onSale(w, dayOf(shared!.fish.utc)), daily = !(ALWAYS as readonly Goods[]).includes(w), has = large && things?.as === 'standard', short = things ? price - things.caps : 0;
    if (drawn !== w) { drawn = w; pic.replaceChildren(picture(w)); }
    words.replaceChildren(...(large ? [el('p', 'kind', 'Room upgrade')] : []), el('h3', '', large ? 'Standard Residence' : piece(w).name), el('p', '', large ? 'Eight tiles by six. Formerly two broom cupboards. Everything in your room comes along.' : piece(w).line ?? ''), ...(daily && there ? [el('p', 'today', `Here for ${left()}. It comes back.`)] : []));
    const go = button('hm-go', has ? 'tick' : 'cap', has ? 'Yours already' : homes.trading ? 'One moment…' : `${large ? 'Upgrade' : 'Buy'} for ${caps(price)}`, () => {
      if (homes.trading || shared!.frozen) return; says = ''; bought = false;
      homes.buy(w, price, () => { if (what === w) { says = large ? 'Yours. Everything came along.' : 'Yours. It’s in your inventory.'; bought = true; } till(6); draw(); },
        (why) => { if (what === w) says = why === 'short' ? 'There isn’t enough in your account.' : why === 'changed' ? 'The store has others by now.' : why === 'full' ? 'Your inventory is full.' : TRY; draw(); }); draw();
    }); go.disabled = visitor || !there || has || !things || short > 0 || homes.trading || shared!.frozen;
    const more = [...(sit ? [button('hm-plain', undefined, 'Try it', () => { win!.close(); sit?.(); })] : []), ...(bought || has ? [button('hm-plain', 'home', 'Go to my room', () => { win!.close(); goTo(home(homes.number!), { kind: 'jump' }); })] : [])];
    acts.replaceChildren(go, ...more);
    note.textContent = says || (visitor ? 'Sign in at the Service Desk to have a bunker account. Trying is free.' : !there ? 'Gone for today. It comes back.' : !things ? 'Looking…' : !has && short > 0 ? `${caps(short)} short.` : ''); note.hidden = !note.textContent; note.classList.toggle('good', bought);
  };
  win = sheet('store-view', 'Company Store', () => draw()); win.view.querySelector('.hm-hdr')!.prepend(purseOf.el); win.body.append(show, acts, note, wages); homes.hears.add(() => draw());
  setInterval(() => { if (win?.open && !homes.trading) draw(); }, 20_000); // (the hours, and midnight)
}
