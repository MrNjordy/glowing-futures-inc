import type { BunkerScene } from '../BunkerScene';
import { shared } from '../net/seam';
import { openNotice } from '../posters';
import { POSTERS } from './pieces';
import { button, el, icon, sheet } from './sheet';
import { lookOf } from './stands';

// Which of the company's posters hangs in a frame: whoever lives there picks one. Everybody in the room sees it change, and can read it.

let win: ReturnType<typeof sheet> | undefined, draw = () => {}, id = 0, here: BunkerScene | undefined, says = '';

/** `frame`: the piece's number in his room. */
export function openFrame(scene: BunkerScene, frame: number) {
  id = frame; here = scene; says = '';
  if (!win) {
    const { homes } = shared!, all = el('div', 'posters'), note = el('p', 'note'), read = button('hm-plain', undefined, 'Read it', () => { const p = shown(); win!.close(); if (p) openNotice(p); });
    const now = () => { const it = homes.mine ? homes.view?.pieces.find((p) => p.id === id && p.what === 'frame') : undefined; return it && lookOf(it); }, shown = () => here?.posters().find((p) => p.id === now());
    draw = () => {
      if (!win?.open) return;
      const look = now(); if (look === undefined) { win.close(); return; }
      const can = here!.posters().filter((p) => (POSTERS as readonly string[]).includes(p.id)), had = all.scrollTop;
      all.replaceChildren(...can.map((p) => {
        const b = button('poster', undefined, '', () => { says = ''; if (p.id !== now()) homes.dress(id, p.id, () => { says = 'That didn’t work. Try again.'; draw(); }); draw(); }), pic = el('img');
        pic.src = p.wall; pic.alt = ''; pic.draggable = false; b.append(pic); b.setAttribute('aria-label', p.title); b.title = p.title; b.setAttribute('aria-pressed', String(p.id === look)); b.disabled = shared!.frozen; if (p.id === look) b.append(icon('tick')); return b;
      }));
      all.scrollTop = had; note.textContent = says || shown()?.title || (can.length ? '' : 'The posters haven’t arrived.'); read.disabled = !shown();
    };
    win = sheet('frame-view', 'Poster Frame', () => draw()); win.body.append(all, note, read); homes.hears.add(() => draw());
  }
  win.show();
}
