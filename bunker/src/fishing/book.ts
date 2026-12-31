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
const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M5 2h15v16H6a2 2 0 0 0 0 4h14M4 20V4q0-2 2-2M7 2v16M19 18v4"/><path fill="currentColor" stroke="none" d="M8 10Q11 5 15 9l3-3v8l-3-3q-4 4-7-1"/></svg>';

// The club die, in gilt on the cloth and in printer's ink on the facing page.
function seal() {
  const mark = el('span', 'seal');
  mark.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2">
    <circle cx="50" cy="50" r="47"/><circle cx="50" cy="50" r="42" stroke-dasharray="2 3"/>
    <ellipse cx="50" cy="50" rx="15" ry="37" transform="rotate(-36 50 50)"/>
    <ellipse cx="50" cy="50" rx="15" ry="37" transform="rotate(36 50 50)"/>
    <path fill="currentColor" stroke="none" fill-rule="evenodd" d="M16 50Q39 22 65 47L81 36Q76 50 81 64L65 53Q39 78 16 50M30 46a3 3 0 1 0 .1 0M38 40q9 10 0 20 15-10 0-20"/>
    <path fill="currentColor" d="M50 12v10m-5-5h10M50 78v10m-5-5h10"/></svg>`;
  return mark;
}

function glyph(path: string) {
  const icon = el('span');
  icon.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="2"><path d="${path}"/></svg>`;
  return icon;
}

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
  hdr.append(seal(), el('span', 'cat', 'ANGLING CLUB'), el('span', 'book-title', "ANGLER'S HANDBOOK"), x); body.append(list, page); sheet.append(hdr, body, foot); view.append(sheet);
  document.getElementById('map-btn')!.before(btn); document.getElementById('map-view')!.before(view);

  let on: Kind | undefined, made = 0;
  const open = (kind?: Kind) => { if (isNoticeOpen()) return; view.hidden = false; on = kind; draw(); sheet.focus({ preventScroll: true }); }; // (not its cross: Space, pressed out of habit, would close it again)
  const close = () => { view.hidden = true; made++; list.replaceChildren(); page.replaceChildren(); };
  const count = () => { const got = Object.values(of!.book) as (readonly [number, number])[]; return { kinds: got.length, fish: got.reduce((n, c) => n + c[0], 0) }; };

  let indexScroll = 0;
  function draw() {
    const { kinds, fish } = count();
    view.classList.toggle('complete', kinds === KINDS.length);
    if (on && !view.classList.contains('one')) indexScroll = sheet.scrollTop;
    list.replaceChildren(...all().map((k) => {
      const c = CATCHES[k], got = of!.book[k], b = el('button', got ? 'got' : ''), pic = got ? paintCatch(k, 1) : el('i', '', '?'); b.type = 'button';
      b.append(el('small', '', `No. ${c.no}`), pic, el('b', '', got ? c.name : 'Not yet')); if (got) b.append(el('em', '', `×${got[0]}`));
      b.setAttribute('aria-label', got ? `No. ${c.no}, ${c.name}, ${got[0]} caught` : `No. ${c.no}, not yet caught`); b.setAttribute('aria-pressed', String(k === on)); b.addEventListener('click', () => { on = k; draw(); });
      return b;
    }));
    view.classList.toggle('one', !!on); page.scrollTop = 0; turn();
    sheet.scrollTop = on ? 0 : indexScroll;
    const tally = el('span', 'tally');
    tally.setAttribute('aria-hidden', 'true');
    for (const k of all()) tally.append(el('i', of!.book[k] ? 'filled' : ''));
    foot.textContent = `${kinds} OF ${KINDS.length} KINDS · ${fish} CAUGHT${of!.kept === false ? ' · YOU ARE VISITING: THIS BOOK GOES WHEN YOU DO. SIGN IN AT THE SERVICE DESK TO KEEP ONE' : ''}`;
    foot.prepend(tally);
  }

  /** The page he has it open at. */
  function turn() {
    const mine = ++made, k = on; page.replaceChildren();
    if (!k) { page.append(seal(), el('p', 'say', count().kinds ? 'Choose a page to see its card.' : 'Nothing in here yet. The rods are in the Reactor Room, by the pool.')); return; }
    const back = el('button', 'back', 'ALL PAGES'); back.prepend(glyph('M11 5l-7 7 7 7M4 12h16')); back.type = 'button'; back.addEventListener('click', () => { on = undefined; draw(); }); page.append(back);
    const c = CATCHES[k], got = of!.book[k], card = el('div', got ? 'fish-card' : 'fish-card none');
    if (!got) {
      const top = el('div', 'top'), only = ONLY[k]; top.append(el('span', '', 'Inspection card'), el('span', '', `No. ${c.no}`));
      card.append(top, el('div', 'blank', '?'), el('h3', '', 'Not yet caught'), el('div', 'kind', c.rarity), el('p', '', only ? `Bites only while the core is ${SAYS[only].toLowerCase()}.` : 'Bites whatever the core is doing.')); page.append(card); return;
    }
    const [n, best] = got, cm = best / 10, say = el('p', 'told'), row = el('div', 'send'); say.setAttribute('role', 'status');
    card.append(...cardFor(k, cm)); page.append(card, el('p', 'say', n === 1 ? 'The only one so far.' : `Your biggest of ${n}.`), row, say);
    // Made now, so that it's there when he presses: a phone only shares what it's given at once.
    const name = `glowing-futures-${c.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.png`, post = `https://x.com/intent/post?text=${encodeURIComponent(words(k, cm))}&url=${encodeURIComponent(SITE)}`;
    const icons = {
      Copy: 'M8 8h12v13H8zM4 16V3h12v2',
      Save: 'M12 2v13m-6-6 6 6 6-6M4 15v6h16v-6',
      Share: 'M12 15V3M6 9l6-6 6 6M6 12H4v9h16v-9h-2',
      'Show picture': 'M3 4h18v16H3zM3 17l6-6 4 4 3-3 5 5M15 8h2',
    };
    const button = (t: keyof typeof icons, says: string, go: () => void) => { const b = el('button', '', t); b.prepend(glyph(icons[t])); b.type = 'button'; if (says) b.setAttribute('aria-label', says); b.addEventListener('click', go); return b; };
    void picture(k, cm).then((blob) => {
      if (mine !== made) return;
      const file = new File([blob], name, { type: 'image/png' }), can = !!navigator.canShare?.({ files: [file] });
      const save = () => { const a = el('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60_000); say.textContent = 'Saved with your downloads. Add it to your post.'; };
      if (isTouch() && can) { row.append(button('Share', '', () => { navigator.share({ files: [file], text: `${words(k, cm)} ${SITE}` }).catch((e: Error) => { if (e.name !== 'AbortError') show(blob); }); })); return; }
      const x = el('a', '', 'Post on X'); x.prepend(glyph('M10 5H4v15h15v-6M13 3h8v8M21 3 10 14')); x.href = post; x.target = '_blank'; x.rel = 'noopener';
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
