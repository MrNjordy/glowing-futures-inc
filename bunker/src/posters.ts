// Our published posters (generated into public/posters/ by tools/posters.mjs) and the
// full-size viewing overlay.

export type Poster = {
  id: string; group: string; category: string; title: string; date: string;
  wall: string; full: string; width: number; height: number;
};
export type Manifest = { generated: string; posters: Poster[] };

export const posterKey = (p: Poster) => 'poster:' + p.id;

export function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}

const el = document.getElementById('notice')!;
const img = document.getElementById('n-img') as HTMLImageElement;
const cat = document.getElementById('n-cat')!;
const title = document.getElementById('n-title')!;
const date = document.getElementById('n-date')!;

export const isNoticeOpen = () => !el.hidden;

export function openNotice(p: Poster) {
  cat.textContent = p.category.toUpperCase();
  title.textContent = p.title;
  date.textContent = new Date(p.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).toUpperCase();
  img.src = p.full;
  img.alt = `${p.category}: ${p.title}`;
  el.hidden = false;
}

export function closeNotice() {
  el.hidden = true;
  img.removeAttribute('src');
}

el.addEventListener('click', closeNotice);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isNoticeOpen()) closeNotice(); });
