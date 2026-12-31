import type { Thing } from '../../../world/protocol';
import { CATCHES } from '../fishing/catches';
import type { Kind } from '../fishing/numbers';
import { paintCatch } from '../fishing/things';
import { shared } from '../net/seam';
import { isNoticeOpen } from '../posters';
import { goTo, inTransit } from '../world';
import { thumbnail } from './arrange';
import { MOST, type PieceId, isPiece, piece } from './pieces';
import { home } from './plan';
import { button, el, icon, sheet } from './sheet';

// What he owns and hasn't put anywhere: his fish, and the furniture that is put away. Everything in it is the world's to say
// (net/household.ts). A fish goes from here into the tank in his room, or back in the water for good. It opens from a button that is
// there in every room, for whoever has a room of their own, and from the tank itself.

type Tab = 'fish' | 'chair';
type Order = 'new' | 'big' | 'kind';
const EACH = 16;
const isFish = (t: Thing): t is Thing & { cm: number } => t.cm !== undefined;
const named = (t: Thing) => (isPiece(t.what) ? piece(t.what).name : CATCHES[t.what as Kind].name);

let win: ReturnType<typeof sheet> | undefined, draw = () => {};
let tab: Tab = 'fish', order: Order = 'new', at = 0, chosen: number | undefined, tank: number | undefined, sure = 0, says = '';
/** Set by the room he is in, if it is his own: its furniture can be moved from there. */
export const own: { arrange?: () => void } = {};

/** `into`: the tank he is standing at. */
export function openInventory(into?: number) {
  if (!shared || shared.homes.number === undefined || isNoticeOpen()) return;
  make(); tank = into; if (into !== undefined) tab = 'fish'; at = 0; chosen = undefined; sure = 0; says = ''; shared.homes.look(); win!.show();
}

function make() {
  if (win) return;
  const { homes } = shared!, tabs = el('div', 'tabs'), bar = el('div', 'sort'), grid = el('div', 'grid'), plate = el('div', 'plate'), acts = el('div', 'acts'), note = el('p', 'note'), inside = el('div', 'inside'), foot = el('div', 'door'), left = el('div', 'left'), right = el('div', 'right');
  const pick = (t: Tab) => { tab = t; at = 0; chosen = undefined; sure = 0; says = ''; draw(); };
  const tabOf = (t: Tab) => { const b = button('tab', t, '', () => pick(t)), n = el('b'); b.append(el('span', 'words', t === 'fish' ? 'Fish' : 'Furniture'), n); b.setAttribute('role', 'tab'); return { b, n }; }, fishT = tabOf('fish'), chairT = tabOf('chair');
  tabs.setAttribute('role', 'tablist'); tabs.append(fishT.b, chairT.b);
  const by = el('select'); by.setAttribute('aria-label', 'Order'); for (const [v, w] of [['new', 'Newest'], ['big', 'Biggest'], ['kind', 'By kind']]) by.append(new Option(w, v)); by.addEventListener('change', () => { order = by.value as Order; at = 0; chosen = undefined; draw(); });
  const sorter = el('label', 'by'); sorter.append(by); const turn = (n: number) => { at += n; chosen = undefined; sure = 0; draw(); }, prev = button('page', 'prev', '', () => turn(-1)), next = button('page', 'next', '', () => turn(1)), count = el('span', 'count'); prev.setAttribute('aria-label', 'Previous page'); next.setAttribute('aria-label', 'Next page'); bar.append(sorter, prev, count, next);
  left.append(bar, grid); right.append(plate, acts, inside, note, foot);
  // The name on his door: only if he says so, each way at once.
  const name = button('switch', undefined, '', () => homes.name(homes.things?.name !== 'on', () => { says = 'That didn’t work. Try again.'; draw(); })); name.setAttribute('role', 'switch'); name.append(el('i'), el('span', 'words', 'Show my name on my door. Everybody can read it, and it can lead to your wallet.')); foot.append(name);

  const failed = () => { says = 'That didn’t work. Try again.'; draw(); };
  draw = () => {
    if (!win?.open) return;
    if (homes.number === undefined) { win.close(); return; }
    const { things } = homes, all = things?.all ?? [], fish = all.filter(isFish), chairs = all.filter((t) => isPiece(t.what)), is = tab === 'fish', list = [...(is ? fish : chairs)].sort((a, b) => (is && order === 'big' ? b.cm! - a.cm! : order === 'kind' ? named(a).localeCompare(named(b)) || (b.cm ?? 0) - (a.cm ?? 0) : 0) || b.id - a.id);
    fishT.n.textContent = things ? String(fish.length) : ''; chairT.n.textContent = things ? String(chairs.length) : ''; for (const [t, b] of [['fish', fishT.b], ['chair', chairT.b]] as const) b.setAttribute('aria-selected', String(t === tab));
    const pages = Math.max(1, Math.ceil(list.length / EACH)); at = Math.max(0, Math.min(pages - 1, at)); const shown = list.slice(at * EACH, (at + 1) * EACH); if (!shown.some((t) => t.id === chosen)) { chosen = shown[0]?.id; sure = 0; } const it = shown.find((t) => t.id === chosen);
    bar.hidden = !list.length; sorter.style.visibility = is ? '' : 'hidden'; count.textContent = `${at + 1} / ${pages}`; prev.disabled = at === 0; next.disabled = at === pages - 1;
    grid.replaceChildren(...shown.map((t) => {
      const b = button('card', undefined, '', () => { chosen = t.id; sure = 0; says = ''; draw(); }); b.dataset.id = String(t.id); b.setAttribute('aria-pressed', String(t.id === chosen)); b.append(drawing(t), el('span', 'cm', isFish(t) ? `${t.cm.toFixed(1)} cm` : named(t).replace(/^(Company|Small|Standing|Canteen|Trefoil) (Glass )?/, ''))); b.setAttribute('aria-label', isFish(t) ? `${named(t)}, ${t.cm.toFixed(1)} cm` : named(t));
      if (t.id === chosen) b.append(icon('tick')); return b;
    }));
    grid.hidden = !list.length; plate.hidden = !it;
    if (it) { const words = el('div', 'words'); words.append(el('h3', '', named(it))); if (isFish(it)) words.append(el('div', 'cm', `${it.cm.toFixed(1)} cm`)); plate.replaceChildren(drawing(it, true), words); }
    // What can be done with it, from here.
    const mine = homes.mine && homes.view, tanks = mine ? mine.pieces.filter((p) => piece(p.what).tank) : [], to = tanks.find((p) => p.id === tank) ?? tanks.find((p) => !p.fish) ?? tanks[0], go: HTMLElement[] = [];
    const main = (pic: Parameters<typeof button>[1], w: string, f: () => void, off = false) => { const b = button('hm-go', pic, w, f); b.disabled = off || shared!.frozen; go.push(b); return b; };
    if (it && isFish(it)) {
      const no = to && (piece(to.what).tank!.not as readonly string[]).includes(it.what);
      if (!mine) main('home', 'Go to my room', () => { win!.close(); goTo(home(homes.number!), { kind: 'jump' }); });
      else { const b = main(undefined, no ? 'Needs a larger tank' : to ? 'Put in tank' : 'No tank in the room', () => { homes.fill(to!.id, it.id, failed); tank = to!.id; chosen = undefined; draw(); }, !to || no); b.prepend(tankIcon()); }
      const free = button('hm-plain', undefined, sure === it.id ? 'Let it go for good?' : 'Let it go', () => { if (sure !== it.id) { sure = it.id; draw(); return; } sure = 0; homes.free(it.id, failed); draw(); }); if (sure === it.id) free.classList.add('sure'); free.disabled = shared!.frozen; go.push(free);
    } else if (!is) {
      if (!mine) main('home', 'Go to my room', () => { win!.close(); goTo(home(homes.number!), { kind: 'jump' }); });
      else main('move', 'Arrange the room', () => { win!.close(); own.arrange?.(); });
    }
    acts.replaceChildren(...go);
    // Whoever is in the tank already.
    const lives = is && to?.fish; inside.hidden = !lives;
    if (lives) { const out = button('hm-plain', undefined, 'Take it out', () => { homes.fill(to.id, null, failed); draw(); }); out.disabled = shared!.frozen; const w = el('div', 'words', 'In the tank'); w.append(el('small', '', `${CATCHES[lives.kind as Kind].name} · ${lives.cm.toFixed(1)} cm`)); inside.replaceChildren(tankIcon(), w, out); }
    note.textContent = says || (!things ? 'Looking…' : is ? (!list.length ? (lives ? 'No other fish.' : 'No fish yet. They live in the Reactor Room’s pool.') : things.fish >= MOST.fish - 10 ? `${things.fish} of ${MOST.fish} fish. When it’s full, new ones go back in the water.` : '') : list.length ? '' : 'Nothing is put away. All your furniture stands in your room.'); note.hidden = !note.textContent;
    foot.hidden = is || !things || things.name === 'none'; name.setAttribute('aria-checked', String(things?.name === 'on')); name.disabled = shared!.frozen;
    win.view.classList.toggle('empty', !list.length);
  };
  win = sheet('things-view', 'Inventory', () => draw()); win.body.append(tabs, left, right); homes.hears.add(() => draw());
}

const pics = new Map<string, HTMLCanvasElement>();
/** A thing's picture: painted once, copied for each card. */
function drawing(t: Thing, large = false) {
  const key = `${t.what}${large}`; let from = pics.get(key); if (!from) pics.set(key, from = isPiece(t.what) ? thumbnail(t.what as PieceId, large ? 130 : 80) : paintCatch(t.what as Kind, large ? 2 : 1));
  const c = el('canvas'); c.width = from.width; c.height = from.height; c.getContext('2d')!.drawImage(from, 0, 0); c.setAttribute('aria-hidden', 'true'); return c;
}
function tankIcon() { const i = el('span', 'icon tank'); i.innerHTML = '<svg viewBox="0 0 40 34" aria-hidden="true"><path d="M3 6h34v24H3z" fill="#1c7f7a"/><path d="M3 11q4-2 8.5 0t8.5 0 8.5 0 8.5 0V30H3z" fill="#33b3a6"/><path d="M4 28q4-3 8-1t8 0 8 0 8 0v3H4z" fill="#e8ecd2"/><path d="M12 19q6-6 13-1l4-3v7l-4-3q-7 5-13 0z" fill="#ffc25a"/><path d="M2 4h36v5H2zM2 29h36v3H2z" fill="#f1e2c2"/><path d="M3 5v26M37 5v26" stroke="#f1e2c2" stroke-width="2.4"/></svg>'; return i; }

/** Once: the button, there in every room for whoever has one of their own (and I). */
export function setupInventory() {
  const b = button('hm-open', 'bag', 'Inventory', () => openInventory()), show = () => { b.hidden = shared!.homes.number === undefined; };
  b.id = 'things-btn'; b.setAttribute('aria-label', 'Inventory'); document.getElementById('map-btn')!.before(b); shared!.homes.hears.add(show); show(); make();
  document.addEventListener('keydown', (e) => { if (e.key.toLowerCase() === 'i' && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && !inTransit() && !document.documentElement.classList.contains('arranging')) openInventory(); });
}
