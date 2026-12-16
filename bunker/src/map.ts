import { C, text } from './decor';
import { FLOORS, PLACES, type Place } from './rooms';
import { goTo } from './world';

// The shelter map, drawn from the layout (FLOORS and PLACES in src/rooms.ts): floor by
// floor, west to east, every place on it, lit if it's open, "UNDER CONSTRUCTION" if not,
// the elevator's stops marked. Small on the wall (paintMapFace), large to read (openMap),
// where a click on an open room takes him straight there.

const isWay = (p: Place) => /corridor|tunnel/i.test(p.name);
/** Where the elevator stops (a function: rooms.ts imports the rooms, which import this). */
const stops = () => new Set(FLOORS.flatMap((f) => (f.arrive ? [f.arrive] : [])));

/** The map, flat, `bw` × `bh` px: for the frame on the wall. */
export function paintMapFace(f: CanvasRenderingContext2D, bw: number, bh: number, here: string, rand: () => number) {
  f.fillStyle = '#2a1e12'; f.fillRect(0, 0, bw, bh);
  f.fillStyle = C.teal; f.fillRect(3, 3, bw - 6, bh - 6);
  f.strokeStyle = C.gold; f.lineWidth = 1.5; f.strokeRect(5.5, 5.5, bw - 11, bh - 11);
  text(f, 'SHELTER BLOCK C · DIRECTORY', bw / 2, 13, 6, C.gold);
  const x0 = 9, y0 = 20, w = bw - 18, h = bh - 29;
  f.fillStyle = '#e8dfc4'; f.fillRect(x0, y0, w, h);
  f.strokeStyle = 'rgba(47,108,97,0.18)'; f.lineWidth = 0.6;
  for (let x = x0; x < x0 + w; x += 6) { f.beginPath(); f.moveTo(x, y0); f.lineTo(x, y0 + h); f.stroke(); }
  for (let y = y0; y < y0 + h; y += 6) { f.beginPath(); f.moveTo(x0, y); f.lineTo(x0 + w, y); f.stroke(); }
  const rowH = h / FLOORS.length;
  FLOORS.forEach((fl, i) => {
    const y = y0 + i * rowH + 3;
    text(f, `${fl.n} · ${fl.name}`, x0 + 3, y + 2, 3.4, C.teal, 'left');
    const places = PLACES.filter((p) => p.floor === fl.n);
    const by = y + 6, bh2 = rowH - 11;
    if (!places.length) { // sealed
      f.fillStyle = '#3a2a1a'; f.fillRect(x0 + 3, by, w - 6, bh2);
      text(f, fl.closed ?? '', x0 + w / 2, by + bh2 / 2, 3.6, '#e0b0a0');
      return;
    }
    const weights = places.map((p) => (isWay(p) ? 0.55 : 1)), total = weights.reduce((a, b) => a + b, 0), gap = 2;
    let x = x0 + 3;
    const unit = (w - 6 - gap * (places.length - 1)) / total;
    places.forEach((p, k) => {
      const pw = weights[k] * unit;
      if (k) { f.fillStyle = '#2f6c61'; f.fillRect(x - gap, by + bh2 / 2 - 1, gap, 2); }
      f.fillStyle = p.id === here ? '#f7d98c' : p.room ? '#f2c46a' : '#c9c3ad';
      f.fillRect(x, by, pw, bh2); f.strokeStyle = '#173a34'; f.lineWidth = 0.6; f.strokeRect(x, by, pw, bh2);
      const words = p.name.toUpperCase().split(' ');
      words.forEach((wd, j) => text(f, wd, x + pw / 2, by + bh2 / 2 + (j - (words.length - 1) / 2) * 3.6, 2.6, p.room ? C.teal : '#7a7462'));
      if (p.id === here) { f.fillStyle = C.red; f.beginPath(); f.arc(x + pw / 2, by + 1.6, 1.4, 0, Math.PI * 2); f.fill(); }
      x += pw + gap;
    });
  });
  for (let n = 0; n < 60; n++) { f.fillStyle = `rgba(80,60,30,${rand() * 0.16})`; f.fillRect(x0 + rand() * w, y0 + rand() * h, 2, 2); }
  f.fillStyle = 'rgba(255,255,255,0.12)'; f.fillRect(x0, y0, w, 6);
}

const view = () => document.getElementById('map-view')!;
let wired = false;

/** The map large. `here`: the room he's in. */
export function openMap(here: string) {
  const el = view(), plan = el.querySelector('.plan')!;
  plan.replaceChildren();
  for (const fl of FLOORS) {
    const floor = document.createElement('div'); floor.className = 'floor';
    const label = document.createElement('div'); label.className = 'flabel'; label.textContent = `LEVEL ${fl.n} · ${fl.name}`;
    const row = document.createElement('div'); row.className = 'row';
    const places = PLACES.filter((p) => p.floor === fl.n);
    if (!places.length) { const s = document.createElement('div'); s.className = 'sealed'; s.textContent = fl.closed ?? ''; row.append(s); }
    places.forEach((p, k) => {
      if (k) { const l = document.createElement('div'); l.className = 'link'; row.append(l); }
      const b = document.createElement(p.room && p.id !== here ? 'button' : 'div');
      b.className = 'place' + (isWay(p) ? ' way' : '') + (p.room ? ' open' : '') + (p.id === here ? ' here' : '');
      b.append(p.name.toUpperCase());
      const small = document.createElement('small'); small.textContent = p.room ? (p.id === here ? '' : 'OPEN') : 'UNDER CONSTRUCTION';
      if (small.textContent) b.append(small);
      if (stops().has(p.id)) { const l = document.createElement('span'); l.className = 'lift'; l.textContent = '⇅ ELEVATOR'; b.append(l); }
      if (b instanceof HTMLButtonElement) { b.type = 'button'; b.addEventListener('click', () => { closeMap(); goTo(p.id, { kind: 'jump' }); }); }
      row.append(b);
    });
    floor.append(label, row);
    plan.append(floor);
  }
  if (!wired) {
    wired = true;
    el.addEventListener('click', (e) => { if (e.target === el || (e.target as HTMLElement).closest('.x')) closeMap(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !el.hidden) closeMap(); });
  }
  el.hidden = false;
}
export function closeMap() { view().hidden = true; }
