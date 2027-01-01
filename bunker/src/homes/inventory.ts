import type { Fry, Thing } from '../../../world/protocol';
import { dress, plated, recipes, stock, today, total as materials } from '../crafting/recipes';
import { CATCHES } from '../fishing/catches';
import type { Kind } from '../fishing/numbers';
import { paintCatch } from '../fishing/things';
import { shared } from '../net/seam';
import { isCrafted } from '../crafting/numbers';
import { isDear, isRare, pays } from '../store/prices';
import { type Fish, TRY, WAGES, type Ware, among, caps, isBiggest, isSpecial, purse, total, whyNot } from '../store/sell';
import { isNoticeOpen } from '../posters';
import { goTo, inTransit } from '../world';
import { thumbnail } from './arrange';
import { till } from './noises';
import { MOST, type PieceId, isPiece, piece, roomFor } from './pieces';
import { home } from './plan';
import { button, el, icon, sheet } from './sheet';

// What he owns and hasn't put anywhere: his fish, and the furniture that is put away. Everything in it is the world's to say
// (net/household.ts). A fish goes from here into the tank in his room, or back in the water for good. It opens from a button that is
// there in every room, for whoever has a room of their own, and from the tank itself. Fish, and pieces that came
// from the Company Store, can be sold from here too, one or several at once; at the counter there that is what it opens for (src/store).
// What he has found lying around is on a page of its own, with the recipes (src/crafting): it can't be sold, and is used at the workbench.

type Tab = 'fish' | 'chair' | 'salvage';
type Order = 'new' | 'big' | 'kind';
const EACH = 16;
const isFish = (t: Thing): t is Thing & Fish => t.cm !== undefined;
/** Whether the counter buys it. */
const isWare = (t: Thing): t is Thing & Ware => pays(t.what as Ware['what']) !== undefined;
const named = (t: Thing) => (isPiece(t.what) ? piece(t.what).name : CATCHES[t.what as Kind].name);

const HALF = 'The store pays half of what it cost.';

let win: ReturnType<typeof sheet> | undefined, draw = () => {};
let tab: Tab = 'fish', order: Order = 'new', at = 0, chosen: number | undefined, tank: number | undefined, sure = 0, says = '';
/** Which of several in one tank. */
let lodger: number | undefined;
/** Several are being picked to sell; at the counter of the store; and which, and for which of them he has been asked again. */
let many = false, counter = false, really = ''; const ticked = new Set<number>();
/** Set by the room he is in, if it is his own: its furniture can be moved from there. */
export const own: { arrange?: () => void } = {};

/** `into`: the tank he is standing at. `selling`: he is at the counter. `page`: the one it opens on, if not where it was. */
export function openInventory(into?: number, selling = false, page?: Tab) {
  if (!shared || shared.homes.number === undefined || isNoticeOpen()) return;
  make(); tank = into; if (into !== undefined || selling) tab = 'fish'; else if (page) tab = page; many = counter = selling; ticked.clear(); really = ''; at = 0; chosen = undefined; sure = 0; says = ''; shared.homes.look(); win!.show();
}

function make() {
  if (win) return;
  const { homes } = shared!, tabs = el('div', 'tabs'), bar = el('div', 'sort'), grid = el('div', 'grid'), plate = el('div', 'plate'), acts = el('div', 'acts'), note = el('p', 'note'), inside = el('div', 'inside'), foot = el('div', 'door'), wages = el('p', 'wages', WAGES), purseOf = purse(), left = el('div', 'left'), right = el('div', 'right');
  const pick = (t: Tab) => { tab = t; at = 0; chosen = undefined; sure = 0; says = ''; many = counter; ticked.clear(); really = ''; draw(); };
  const tabOf = (t: Tab) => { const b = button('tab', t, '', () => pick(t)), n = el('b'); b.append(el('span', 'words', { fish: 'Fish', chair: 'Furniture', salvage: 'Salvage' }[t]), n); b.setAttribute('role', 'tab'); return { b, n }; }, fishT = tabOf('fish'), chairT = tabOf('chair'), salvageT = tabOf('salvage'), list6 = el('div', 'recipes');
  tabs.setAttribute('role', 'tablist'); tabs.append(fishT.b, chairT.b, salvageT.b);
  const by = el('select'); by.setAttribute('aria-label', 'Order'); for (const [v, w] of [['new', 'Newest'], ['big', 'Biggest'], ['kind', 'By kind']]) by.append(new Option(w, v)); by.addEventListener('change', () => { order = by.value as Order; at = 0; chosen = undefined; draw(); });
  const sorter = el('label', 'by'); sorter.append(by); const turn = (n: number) => { at += n; chosen = undefined; sure = 0; draw(); }, prev = button('page', 'prev', '', () => turn(-1)), next = button('page', 'next', '', () => turn(1)), count = el('span', 'count'); prev.setAttribute('aria-label', 'Previous page'); next.setAttribute('aria-label', 'Next page'); bar.append(sorter, prev, count, next);
  left.append(bar, grid); right.append(plate, list6, acts, inside, note, foot, wages);
  // The name on his door: only if he says so, each way at once.
  const name = button('switch', undefined, '', () => homes.name(homes.things?.name !== 'on', () => { says = 'That didn’t work. Try again.'; draw(); })); name.setAttribute('role', 'switch'); name.append(el('i'), el('span', 'words', 'Show my name on my door. Everybody can read it, and it can lead to your wallet.')); foot.append(name);

  const failed = () => { says = TRY; draw(); };
  /** Those, for what the button says. Asked again first, if there is something special among them. */
  const sell = (all: readonly Ware[]) => {
    if (!all.length || homes.trading || shared!.frozen) return;
    const key = all.map((w) => w.id).join(), sum = total(all); if (all.some(isSpecial) && really !== key) { really = key; says = ''; draw(); return; }
    really = ''; sure = 0; says = '';
    homes.sell(all.map((w) => w.id), sum, () => { says = `Sold for ${caps(sum)}.`; ticked.clear(); chosen = undefined; till(all.length + 1); draw(); }, (why) => { says = whyNot(why); draw(); }); draw();
  };
  draw = () => {
    if (!win?.open) return;
    if (homes.number === undefined) { win.close(); return; }
    for (const [t, b] of [['fish', fishT.b], ['chair', chairT.b], ['salvage', salvageT.b]] as const) b.setAttribute('aria-selected', String(t === tab));
    const { things } = homes, all = things?.all ?? [], fish = all.filter(isFish), chairs = all.filter((t) => isPiece(t.what)), is = tab === 'fish', list = [...(is ? fish : chairs)].sort((a, b) => (many ? Number(isWare(b)) - Number(isWare(a)) : 0) || (is && order === 'big' ? b.cm! - a.cm! : order === 'kind' ? named(a).localeCompare(named(b)) || (b.cm ?? 0) - (a.cm ?? 0) : 0) || b.id - a.id);
    const wares = list.filter(isWare), picks = wares.filter((w) => ticked.has(w.id)), several = many; purseOf.draw(); for (const id of ticked) if (!wares.some((w) => w.id === id)) ticked.delete(id);
    fishT.n.textContent = things ? String(fish.length) : ''; chairT.n.textContent = things ? String(chairs.length) : ''; salvageT.n.textContent = String(materials() ?? '');
    const salvage = tab === 'salvage'; grid.classList.toggle('stock', salvage); win.view.classList.toggle('salvage', salvage); list6.hidden = !salvage;
    if (salvage) {
      bar.hidden = plate.hidden = inside.hidden = foot.hidden = true; grid.hidden = note.hidden = false; acts.replaceChildren(); win.view.classList.remove('empty');
      grid.replaceChildren(...stock()); list6.replaceChildren(...recipes()); note.textContent = `${today()} The workbench is in the Workshop, off the Mine.`; return;
    }
    const pages = Math.max(1, Math.ceil(list.length / EACH)); at = Math.max(0, Math.min(pages - 1, at)); const shown = list.slice(at * EACH, (at + 1) * EACH); if (!shown.some((t) => t.id === chosen)) { chosen = shown[0]?.id; sure = 0; } const it = shown.find((t) => t.id === chosen);
    bar.hidden = !list.length; sorter.style.visibility = is ? '' : 'hidden'; count.textContent = `${at + 1} / ${pages}`; prev.disabled = at === 0; next.disabled = at === pages - 1;
    grid.replaceChildren(...shown.map((t) => {
      const b = button('card', undefined, '', () => { chosen = t.id; sure = 0; really = ''; says = ''; if (several && !isWare(t)) says = isCrafted(t.what) ? 'You made that. The store buys back only what it sold.' : 'That came with the room. The store buys back only what it sold.'; else if (several && !ticked.delete(t.id) && ticked.size < MOST.fish) ticked.add(t.id); draw(); }), on = several ? ticked.has(t.id) : t.id === chosen; b.dataset.id = String(t.id); b.setAttribute('aria-pressed', String(on)); b.append(drawing(t), el('span', 'cm', isFish(t) ? `${t.cm.toFixed(1)} cm` : ({ geiger: 'Geiger', crate: 'Crate', mushroom: 'Mushroom' } as Record<string, string>)[t.what] ?? named(t).replace(/^(Hazmat|Mine Cart|Drinks|Corner|Company|Small|Standing|Canteen|Trefoil|Glow-Cola|Painted|Executive|Poster|Kevin’s) (Glass )?/, ''))); b.setAttribute('aria-label', isFish(t) ? `${named(t)}, ${t.cm.toFixed(1)} cm` : named(t));
      if (on) b.append(icon('tick')); if (t.plate) { b.append(plated(26)); b.setAttribute('aria-label', `${named(t)}, with the maker’s plate`); } b.classList.toggle('piece', !isFish(t)); if (several && !isWare(t)) b.classList.add('kept'); if (several && isWare(t)) { const tag = el('span', 'tag'); tag.append(el('span', `pay${(isFish(t) ? isRare(t.what) : isDear(t.what)) ? ' rare' : ''}`, total([t]).toLocaleString('en-US')), ...(isFish(t) && isBiggest(t) ? [el('span', 'big', 'Biggest')] : [])); b.append(tag); } return b;
    }));
    grid.hidden = !list.length; plate.hidden = !it || several;
    if (it && !several) { const words = el('div', 'words'); words.append(el('h3', '', named(it))); if (isFish(it)) words.append(el('div', 'cm', `${it.cm.toFixed(1)} cm`)); if (it.plate) words.append(el('div', 'cm', 'Maker’s plate')); plate.replaceChildren(drawing(it, true), words); }
    // What can be done with it, from here.
    const mine = homes.mine && homes.view, tanks = mine ? mine.pieces.filter((p) => piece(p.what).tank) : [], takes = (p: (typeof tanks)[number]) => !it || !isFish(it) || !(piece(p.what).tank!.not as readonly string[]).includes(it.what), free = (p: (typeof tanks)[number]) => roomFor(p.what) - (p.fish?.length ?? 0);
    // The tank he stands at; or else one with room that takes this fish, or one that takes it.
    const to = tanks.find((p) => p.id === tank) ?? tanks.find((p) => takes(p) && free(p) > 0) ?? tanks.find(takes) ?? tanks[0], holds = to ? roomFor(to.what) : 0, lives: Fry[] = to ? (things?.tanks ?? []).filter((f) => f.in === to.id).sort((a, b) => b.cm - a.cm) : [], full = !!to && holds > 1 && free(to) <= 0;
    if (!lives.some((f) => f.id === lodger)) lodger = lives[0]?.id; const go: HTMLElement[] = [];
    const main = (pic: Parameters<typeof button>[1], w: string, f: () => void, off = false) => { const b = button('hm-go', pic, w, f); b.disabled = off || shared!.frozen; go.push(b); return b; };
    const plain = (w: string, f: () => void) => { const b = button('hm-plain', undefined, w, f); b.disabled = shared!.frozen; return b; }, pair = (...all: HTMLElement[]) => { const d = el('div', 'pair'); d.append(...all); go.push(d); };
    let ask = '';
    /** Only this one, and the way to several. */
    const offer = (w: Ware) => {
      const again = really === String(w.id), sum = caps(total([w])), one = plain(homes.trading ? 'Selling…' : again ? `Really? ${sum}` : `Sell for ${sum}`, () => sell([w])); if (again) { one.classList.add('sure'); ask = among([w]); } one.disabled ||= homes.trading;
      pair(one, ...(wares.length > 1 ? [plain('Sell several', () => { many = true; ticked.clear(); really = says = ''; draw(); })] : [])); if (!again && !isFish(w as Thing)) ask = HALF;
    };
    if (several) {
      if (list.length) {
        const sum = total(picks), again = !!picks.length && really === picks.map((w) => w.id).join(), b = main('cap', homes.trading ? 'Selling…' : again ? `Really sell for ${caps(sum)}?` : picks.length ? `Sell ${picks.length} for ${caps(sum)}` : wares.length ? 'Tap what to sell' : 'Nothing to sell', () => sell(picks), !picks.length || homes.trading); if (again) { b.classList.add('sure'); ask = among(picks); } else if (!is) ask = wares.length ? HALF : 'The store buys back only what it sold, once you’ve put it away.';
        // Many at a tap: never his biggest, nor a rare one. Those he picks himself.
        const all = (rarity: string) => () => { says = really = ''; for (const f of fish) if (CATCHES[f.what].rarity === rarity && !isBiggest(f)) ticked.add(f.id); draw(); };
        const none = plain('None', () => { says = really = ''; ticked.clear(); draw(); }); none.setAttribute('aria-label', 'Pick none'); if (!is) none.disabled ||= !picks.length;
        const row = is ? [plain('Common', all('common')), plain('Uncommon', all('uncommon')), none] : [none]; if (is) { row[0].setAttribute('aria-label', 'Pick all common ones'); row[1].setAttribute('aria-label', 'Pick all uncommon ones'); } if (is || wares.length) pair(...row);
      }
      if (!counter) go.push(plain('Back', () => { many = false; ticked.clear(); really = says = ''; draw(); }));
    } else if (it && isFish(it)) {
      const no = to && !takes(to);
      if (!mine) main('home', 'Go to my room', () => { win!.close(); goTo(home(homes.number!), { kind: 'jump' }); });
      else { const b = main(undefined, no ? 'Needs a larger tank' : !to ? 'No tank in the room' : full ? 'Swap them' : 'Put in tank', () => { homes.fill(to!.id, it.id, failed, full ? lodger : undefined); tank = to!.id; chosen = undefined; draw(); }, !to || no || (full && lodger === undefined)); b.prepend(tankIcon()); }
      offer(it); const loose = plain(sure === it.id ? 'Let it go for good?' : 'Let it go', () => { if (sure !== it.id) { sure = it.id; really = ''; draw(); return; } sure = 0; homes.free(it.id, failed); draw(); }); if (sure === it.id) loose.classList.add('sure'); go.push(loose);
    } else if (!is) {
      if (!mine) main('home', 'Go to my room', () => { win!.close(); goTo(home(homes.number!), { kind: 'jump' }); });
      else main('move', 'Arrange the room', () => { win!.close(); own.arrange?.(); });
      if (it && isWare(it)) offer(it);
    }
    if (full && is && !several && it && mine && !ask) ask = 'The tank is full. The marked one comes out.';
    acts.replaceChildren(...go);
    // Whoever is in the tank already; in a larger one, which of them.
    const home_ = is && !several && !!to?.fish?.length; inside.hidden = !home_; inside.classList.toggle('many', holds > 1);
    if (home_) {
      const who = lives.find((f) => f.id === lodger), one = to.fish![0], out = button('hm-plain', undefined, 'Take it out', () => { homes.fill(to.id, null, failed, holds > 1 ? who?.id : undefined); draw(); }); out.disabled = shared!.frozen || (holds > 1 && !who);
      const w = el('div', 'words', holds > 1 ? `In the tank, ${to.fish!.length} of ${holds}` : 'In the tank'), at_ = who ?? { what: one.kind as Kind, cm: one.cm }; w.append(el('small', '', `${CATCHES[at_.what].name} · ${at_.cm.toFixed(1)} cm`));
      if (holds > 1) { const row = el('div', 'lodgers'); for (const f of lives) { const b = button('lodger', undefined, '', () => { lodger = f.id; draw(); }); b.append(drawing(f)); b.setAttribute('aria-pressed', String(f.id === lodger)); b.setAttribute('aria-label', `${CATCHES[f.what].name}, ${f.cm.toFixed(1)} cm`); row.append(b); } inside.replaceChildren(row, w, out); }
      else inside.replaceChildren(tankIcon(), w, out);
    }
    note.textContent = says || ask || (!things ? 'Looking…' : is ? (!list.length ? (home_ ? 'No other fish.' : 'No fish yet. They live in the Reactor Room’s pool.') : things.fish >= MOST.fish - 10 ? `${things.fish} of ${MOST.fish} fish. When it’s full, new ones go back in the water.` : '') : list.length ? '' : counter ? 'Nothing is put away. To sell a piece, put it away first.' : 'Nothing is put away. All your furniture stands in your room.'); note.hidden = !note.textContent;
    foot.hidden = is || several || !things || things.name === 'none'; name.setAttribute('aria-checked', String(things?.name === 'on')); name.disabled = shared!.frozen;
    win.view.classList.toggle('empty', !list.length);
  };
  dress(); win = sheet('things-view', 'Inventory', () => draw()); win.view.querySelector('.hm-hdr')!.prepend(purseOf.el); win.body.append(tabs, left, right); homes.hears.add(() => draw());
}

const pics = new Map<string, HTMLCanvasElement>();
/** A thing's picture: painted once, copied for each card. */
function drawing(t: Pick<Thing, 'what' | 'look' | 'plate'>, large = false) {
  const key = `${t.what}${large}${t.look ?? ''}${t.plate ?? ''}`; let from = pics.get(key); if (!from) pics.set(key, from = isPiece(t.what) ? thumbnail(t.what as PieceId, large ? 130 : 80, t.look, t.plate) : paintCatch(t.what as Kind, large ? 2 : 1));
  const c = el('canvas'); c.width = from.width; c.height = from.height; c.getContext('2d')!.drawImage(from, 0, 0); c.setAttribute('aria-hidden', 'true'); return c;
}
function tankIcon() { const i = el('span', 'icon tank'); i.innerHTML = '<svg viewBox="0 0 40 34" aria-hidden="true"><path d="M3 6h34v24H3z" fill="#1c7f7a"/><path d="M3 11q4-2 8.5 0t8.5 0 8.5 0 8.5 0V30H3z" fill="#33b3a6"/><path d="M4 28q4-3 8-1t8 0 8 0 8 0v3H4z" fill="#e8ecd2"/><path d="M12 19q6-6 13-1l4-3v7l-4-3q-7 5-13 0z" fill="#ffc25a"/><path d="M2 4h36v5H2zM2 29h36v3H2z" fill="#f1e2c2"/><path d="M3 5v26M37 5v26" stroke="#f1e2c2" stroke-width="2.4"/></svg>'; return i; }

/** Once: the button, there in every room for whoever has one of their own (and I). */
export function setupInventory() {
  const b = button('hm-open', 'bag', 'Inventory', () => openInventory()), show = () => { b.hidden = shared!.homes.number === undefined; };
  b.id = 'things-btn'; b.setAttribute('aria-label', 'Inventory'); document.getElementById('map-btn')!.before(b); shared!.homes.hears.add(show); show(); make();
  document.addEventListener('keydown', (e) => { if (e.key.toLowerCase() === 'i' && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && !inTransit() && !document.documentElement.classList.contains('arranging')) openInventory(); });
}
