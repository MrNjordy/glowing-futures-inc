import { isNoticeOpen } from '../posters';
import { isTouch } from '../screen';
import css from './book.css?inline';
import { cardFor, dressCard, el } from './card';
import { CATCHES, KINDS, type Kind } from './catches';
import { ONLY, SAYS } from './numbers';
import { picture, words } from './picture';
import { paintCatch } from './things';

// The Angler's Handbook: a page for each of the twenty, with the card of the biggest one he has caught and how many there
// were. It opens from a button that is there in every room once there is something in it, and in the Reactor Room always.
// A card can be sent on as a picture (picture.ts). Only he does that: nothing leaves the page by itself.

export type Source = {
  /** How many of each, and the biggest in millimetres. */
  readonly book: Partial<Record<Kind, readonly [n: number, best: number]>>;
  /** Whether it is still there next time. Undefined: nobody has said. */
  readonly kept?: boolean;
  changed?: () => void;
};
const SITE = 'https://glowingfutures.xyz';
const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4.5h6.5L12 6l1.5-1.5H20v14h-6.5L12 20l-1.5-1.5H4zM12 6v14" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M14.4 11.5q1.7-1.9 3.4 0q-1.7 1.9-3.4 0z" fill="currentColor"/></svg>';

/** In the order of their numbers. (Asked, not kept: what is worked out as a file loads would be in the ordinary build too.) */
const all = () => [...KINDS].sort((a, b) => CATCHES[a].no - CATCHES[b].no);

let of: Source | undefined, here = () => false;
/** Once: the button and the book. `inRoom`: whether he is where the fish are. */
export function setupHandbook(source: Source, inRoom: () => boolean) {
  of = source; here = inRoom;
  if (document.getElementById('book-btn')) return;
  dressCard(); const s = el('style'); s.textContent = css; document.head.append(s);
  const btn = el('button'), view = el('div', 'overlay'), sheet = el('div', 'sheet'), hdr = el('div', 'hdr'), x = el('button', 'x', 'ESC · CLOSE'), body = el('div', 'in'), list = el('div', 'list'), page = el('div', 'page'), foot = el('div', 'foot');
  btn.id = 'book-btn'; btn.type = x.type = 'button'; btn.innerHTML = ICON; btn.append(el('span', '', 'HANDBOOK')); btn.setAttribute('aria-label', "Angler's Handbook"); btn.hidden = true;
  view.id = 'book-view'; view.hidden = true; sheet.tabIndex = -1; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true'); sheet.setAttribute('aria-label', "Angler's Handbook"); x.setAttribute('aria-label', 'Close');
  hdr.append(el('span', 'cat', 'ANGLING CLUB'), el('span', '', "ANGLER'S HANDBOOK"), x); body.append(list, page); sheet.append(hdr, body, foot); view.append(sheet);
  document.getElementById('map-btn')!.before(btn); document.getElementById('map-view')!.before(view);

  let on: Kind | undefined, made = 0;
  const open = (kind?: Kind) => { if (isNoticeOpen()) return; view.hidden = false; on = kind; draw(); sheet.focus({ preventScroll: true }); }; // (not its cross: Space, pressed out of habit, would close it again)
  const close = () => { view.hidden = true; made++; list.replaceChildren(); page.replaceChildren(); };
  const count = () => { const got = Object.values(of!.book) as (readonly [number, number])[]; return { kinds: got.length, fish: got.reduce((n, c) => n + c[0], 0) }; };

  function draw() {
    const { kinds, fish } = count();
    list.replaceChildren(...all().map((k) => {
      const c = CATCHES[k], got = of!.book[k], b = el('button', got ? 'got' : ''), pic = got ? paintCatch(k, 1) : el('i', '', '?'); b.type = 'button';
      b.append(el('small', '', `No. ${c.no}`), pic, el('b', '', got ? c.name : 'Not yet')); if (got) b.append(el('em', '', `×${got[0]}`));
      b.setAttribute('aria-label', got ? `No. ${c.no}, ${c.name}, ${got[0]} caught` : `No. ${c.no}, not yet caught`); b.setAttribute('aria-pressed', String(k === on)); b.addEventListener('click', () => { on = k; draw(); });
      return b;
    }));
    view.classList.toggle('one', !!on); page.scrollTop = 0; turn();
    foot.textContent = `${kinds} OF ${KINDS.length} KINDS · ${fish} CAUGHT${of!.kept === false ? ' · YOU ARE VISITING: THIS BOOK GOES WHEN YOU DO. SIGN IN AT THE SERVICE DESK TO KEEP ONE' : ''}`;
  }

  /** The page he has it open at. */
  function turn() {
    const mine = ++made, k = on; page.replaceChildren();
    if (!k) { page.append(el('p', 'say', count().kinds ? 'Choose a page to see its card.' : 'Nothing in here yet. The rods are in the Reactor Room, by the pool.')); return; }
    const back = el('button', 'back', 'ALL PAGES'); back.type = 'button'; back.addEventListener('click', () => { on = undefined; draw(); }); page.append(back);
    const c = CATCHES[k], got = of!.book[k], card = el('div', got ? 'fish-card' : 'fish-card none');
    if (!got) {
      const top = el('div', 'top'), only = ONLY[k]; top.append(el('span', '', 'Inspection card'), el('span', '', `No. ${c.no}`));
      card.append(top, el('div', 'blank', '?'), el('h3', '', 'Not yet caught'), el('div', 'kind', c.rarity), el('p', '', only ? `Bites only while the core is ${SAYS[only].toLowerCase()}.` : 'Bites whatever the core is doing.')); page.append(card); return;
    }
    const [n, best] = got, cm = best / 10, say = el('p', 'told'), row = el('div', 'send'); say.setAttribute('role', 'status');
    card.append(...cardFor(k, cm)); page.append(card, el('p', 'say', n === 1 ? 'The only one so far.' : `Your biggest of ${n}.`), row, say);
    // Made now, so that it's there when he presses: a phone only shares what it's given at once.
    const name = `glowing-futures-${c.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.png`, post = `https://x.com/intent/post?text=${encodeURIComponent(words(k, cm))}&url=${encodeURIComponent(SITE)}`;
    const button = (t: string, says: string, go: () => void) => { const b = el('button', '', t); b.type = 'button'; if (says) b.setAttribute('aria-label', says); b.addEventListener('click', go); return b; };
    void picture(k, cm).then((blob) => {
      if (mine !== made) return;
      const file = new File([blob], name, { type: 'image/png' }), can = !!navigator.canShare?.({ files: [file] });
      const save = () => { const a = el('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60_000); say.textContent = 'Saved with your downloads. Add it to your post.'; };
      if (isTouch() && can) { row.append(button('Share', '', () => { navigator.share({ files: [file], text: `${words(k, cm)} ${SITE}` }).catch((e: Error) => { if (e.name !== 'AbortError') show(blob); }); })); return; }
      const x = el('a', '', 'Post on X'); x.href = post; x.target = '_blank'; x.rel = 'noopener';
      // (A page inside a wallet's app can neither share nor save: there he holds the picture itself.)
      if (isTouch()) { row.append(button('Show picture', '', () => show(blob)), x); return; }
      if (navigator.clipboard?.write && typeof ClipboardItem !== 'undefined') row.append(button('Copy', 'Copy the picture', () => { navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]).then(() => { say.textContent = 'Copied. Paste it into your post.'; }, () => { say.textContent = "This browser won't copy it. Save it instead."; }); }));
      row.append(button('Save', 'Save the picture', save), x);
    }, () => { if (mine === made) say.textContent = "The picture couldn't be made."; });
    const show = (blob: Blob) => { if (mine !== made) return; const i = el('img', 'whole'); i.src = URL.createObjectURL(blob); i.alt = `${c.name}, ${cm.toFixed(1)} cm`; i.onload = () => URL.revokeObjectURL(i.src); card.replaceWith(i); say.textContent = 'Hold the picture to save it.'; };
  }

  btn.addEventListener('click', () => { btn.blur(); open(); });
  view.addEventListener('click', (e) => { if (e.target === view || (e.target as HTMLElement).closest('.x')) close(); });
  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    if (e.key === 'Escape' && !view.hidden) { if (on && getComputedStyle(list).display === 'none') { on = undefined; draw(); } else close(); }
    else if (e.key.toLowerCase() === 'b' && !btn.hidden && !(e.target as HTMLElement).closest?.('input, textarea, dialog')) { if (view.hidden) open(); else close(); }
  });
  /** There once there's something in it, or he's where the fish are. */
  const there = () => { btn.hidden = !here() && !count().kinds; };
  source.changed = () => { there(); if (!view.hidden) draw(); }; there(); setInterval(there, 500);
}
