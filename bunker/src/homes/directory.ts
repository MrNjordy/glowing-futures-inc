import { shared } from '../net/seam';
import { goTo } from '../world';
import { two } from './paint';
import { home } from './plan';
import { button, el, icon, sheet } from './sheet';

// Who lives where: everybody who has put their name on their door, by name or by number, and every other room by its number. The list is
// the world's, asked for each time it opens. Names are other people's words: only ever shown as text.

const SHOWN = 60; // rows at a time: whoever looks for somebody types a letter or two
let win: ReturnType<typeof sheet> | undefined;

export function openDirectory() {
  if (!shared) return;
  if (!win) {
    const { homes } = shared, find = el('input'), rows = el('div', 'rows'), note = el('p', 'note'), mine = button('hm-go', 'home', 'My room', () => go(homes.number!)), bar = el('label', 'find');
    const go = (n: number) => { win!.close(); goTo(home(n), { kind: 'jump' }); };
    const draw = () => {
      if (!win?.open) return;
      const { list } = homes, asked = find.value.trim().toLowerCase(), n = /^\d+$/.test(asked) ? +asked : 0; mine.hidden = homes.number === undefined;
      const row = (n: number, name?: string) => { const b = button('row', undefined, '', () => go(n)); b.append(el('b', '', two(n)), el('span', 'words', name ?? 'No name on the door')); if (n === homes.number) b.append(el('em', '', 'You')); return b; };
      const found = (list?.names ?? []).filter((q) => !asked || q.name.toLowerCase().includes(asked) || (n > 0 && q.n === n)).sort((a, b) => (asked && !n ? a.name.localeCompare(b.name) : a.n - b.n));
      const all = found.slice(0, SHOWN).map((q) => row(q.n, q.name));
      if (n && list && n <= list.last && !found.some((q) => q.n === n)) all.unshift(row(n));
      rows.replaceChildren(...all);
      note.textContent = !list ? 'Looking it up…' : asked && !all.length ? (n ? `There is no room ${two(n)} yet.` : 'Nobody by that name has it on their door.')
        : found.length > SHOWN ? `${found.length} names. Type a few letters.` : `${list.last} ${list.last === 1 ? 'room' : 'rooms'}. A room without a name is found by its number.`;
    };
    find.type = 'search'; find.placeholder = 'Name or number'; find.maxLength = 40; find.autocomplete = 'off'; find.spellcheck = false; find.setAttribute('aria-label', 'Name or number');
    find.addEventListener('input', draw);
    // (What is typed here doesn't walk him about.)
    find.addEventListener('keydown', (e) => { if (e.key === 'Escape') return; e.stopPropagation(); if (e.key === 'Enter') rows.querySelector('button')?.click(); });
    win = sheet('homes-list', 'Who lives where', () => { find.value = ''; homes.directory(); draw(); });
    bar.append(icon('search'), find); win.body.append(bar, mine, rows, note); homes.hears.add(draw);
  }
  win.show();
}
