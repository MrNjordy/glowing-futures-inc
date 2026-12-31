import { C, text } from './decor';
import { FLOORS, PLACES, ROOMS, type Place, doorsOf, sizeOf } from './rooms';
import { isSmall } from './screen';
import { goTo, inTransit, isHidden, roomHere } from './world';
import { isNoticeOpen } from './posters';
import { shared } from './net/seam';

// The shelter map: a real floor plan, drawn from the layout (FLOORS and PLACES in
// src/rooms.ts), so it's right by itself when rooms are moved, resized or opened. North is
// up; both levels are to one scale, one above the other as they stand. Open
// rooms are lit, the others dashed. Small on the wall (paintMapFace), large to read
// (openMap), where a click on an open room takes him straight there; on a small screen
// the rooms on the plan are numbered, with a list to tap under it. In the shared bunker it
// also says how many people are in each room, and he can leave himself out (`people`).

type Ctx = CanvasRenderingContext2D;
/** Where he is on the plan: every stretch of the Residential Wing, and every room in it, is the wing there (src/homes/plan.ts). */
const onMap = (id: string) => (shared && /^(wing|home)-\d+$/.test(id) ? 'wing-1' : id);
type Box = { x: number; y: number; w: number; h: number };
const on = (n: number) => PLACES.filter((p) => p.floor === n && p.at && sizeOf(p));
const boxOf = (p: Place): Box => ({ ...p.at!, ...((s) => ({ w: s.w, h: s.h }))(sizeOf(p)!) });
/** The ground a floor covers, in tiles: across, the whole shelter's unless it's `alone`. */
function groundOf(n: number, alone = false): Box {
  const own = on(n).map(boxOf), wide = alone ? own : PLACES.filter((p) => p.at && sizeOf(p)).map(boxOf), m = 0.8;
  const x0 = Math.min(...wide.map((b) => b.x)), x1 = Math.max(...wide.map((b) => b.x + b.w)), y0 = Math.min(...own.map((b) => b.y)), y1 = Math.max(...own.map((b) => b.y + b.h));
  return { x: x0 - m, y: y0 - m, w: x1 - x0 + m * 2, h: y1 - y0 + m * 2 };
}
/** A corridor or a tunnel (a function's enough: rooms.ts imports the rooms, which import this). */
const isWay = (p: Place) => sizeOf(p)!.h <= 3;

/** What each room is known by, a few marks in tiles, faint. */
const MARKS: Record<string, (c: Ctx) => void> = {
  vault: (c) => { c.strokeRect(1.2, 1.2, 14.6, 9.6); },
  mine: (c) => { for (const y of [9.6, 10.3]) line(c, 0, y, 12, y); for (let x = 0.5; x < 12; x += 1) line(c, x, 9.3, x, 10.6); },
  rail: (c) => { for (const y of [1.15, 1.85]) line(c, 0, y, 10, y); for (let x = 0.5; x < 10; x += 1) line(c, x, 0.85, x, 2.15); },
  hydroponics: (c) => { for (const y of [2.75, 4.95, 7.15]) for (const x of y > 7 ? [9.3] : [4.1, 9.3]) c.strokeRect(x, y, 4.2, 0.85); },
  reactor: (c) => { for (const [x, y, r] of [[7.3, 8, 2.45], [7.3, 8, 1], [12.1, 10.9, 1.15]]) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke(); } },
  cooling: (c) => { for (const y of [0.35, 0.75]) line(c, 3.3, y, 16, y); c.strokeRect(7.9, 1, 2, 1.6); },
};
const line = (c: Ctx, x0: number, y0: number, x1: number, y1: number) => { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };

/** A floor's plan at `k` px a tile, its ground's corner at the canvas's corner. */
function paintPlan(c: Ctx, n: number, g: Box, k: number, here: string) {
  c.save(); c.scale(k, k); c.translate(-g.x, -g.y); c.lineJoin = 'miter';
  const wall = Math.max(0.28, 1.1 / k), places = on(n), open = places.filter((p) => p.room);
  const trace = (p: Place) => { const b = boxOf(p); c.beginPath(); for (const [x, y] of p.room?.look.outline ?? [[0, 0], [b.w, 0], [b.w, b.h], [0, b.h]]) c.lineTo(b.x + x, b.y + y); c.closePath(); };
  for (const p of places) {
    trace(p); c.fillStyle = p.id === here ? '#ffe6a0' : p.room ? '#f2c46a' : 'rgba(190,184,160,0.55)'; c.fill();
    if (p.room && MARKS[p.id]) { c.save(); c.translate(p.at!.x, p.at!.y); c.strokeStyle = 'rgba(23,58,52,0.28)'; c.lineWidth = Math.max(0.1, 0.8 / k); MARKS[p.id](c); c.restore(); }
  }
  for (const p of places) { if (!p.room) c.setLineDash([0.9, 0.6]); trace(p); c.strokeStyle = p.room ? '#173a34' : '#8a8468'; c.lineWidth = p.room ? wall : wall * 0.7; c.stroke(); c.setLineDash([]); }
  // The doorways: an opening through the walls (a bar across the ones that lead nowhere yet).
  for (const p of open) for (const d of doorsOf(p.id)) {
    const b = boxOf(p), to = open.find((q) => q.id === d.to), side = d.side === 'west' || d.side === 'east', gap = wall * 1.5, across = d.half * 1.5;
    const x = d.side === 'west' ? b.x : d.side === 'east' ? b.x + b.w : b.x + d.at, y = d.side === 'north' ? b.y : d.side === 'south' ? b.y + b.h : b.y + d.at;
    const q = to && boxOf(to), far = !q ? 0 : d.side === 'east' ? q.x - x : d.side === 'south' ? q.y - y : 0; // (and the short passage, if the walls don't touch)
    c.fillStyle = to ? '#fff3cc' : C.red;
    if (side) c.fillRect(x - gap / 2, y - across / 2, gap + Math.max(0, far), across); else c.fillRect(x - across / 2, y - gap / 2, across, gap + Math.max(0, far));
  }
  // The elevator's shaft, where it stands in the back wall.
  for (const p of open) if (p.room!.elevator && FLOORS.some((f) => f.arrive === p.id)) {
    const x = p.at!.x + p.room!.elevator.at, y = p.at!.y, w = 2.2, h = 1.5; c.fillStyle = '#173a34'; c.fillRect(x - w / 2, y, w, h); c.fillStyle = '#ffd890';
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x - 0.38, y + h / 2 + s * 0.14); c.lineTo(x + 0.38, y + h / 2 + s * 0.14); c.lineTo(x, y + h / 2 + s * 0.56); c.fill(); }
  }
  c.restore();
}

/** The map, flat, `bw` × `bh` px: for the frame on the wall. */
export function paintMapFace(f: Ctx, bw: number, bh: number, here: string, rand: () => number) {
  f.fillStyle = '#2a1e12'; f.fillRect(0, 0, bw, bh);
  f.fillStyle = C.teal; f.fillRect(3, 3, bw - 6, bh - 6);
  f.strokeStyle = C.gold; f.lineWidth = 1.5; f.strokeRect(5.5, 5.5, bw - 11, bh - 11);
  text(f, 'SHELTER BLOCK C · DIRECTORY', bw / 2, 13, 6, C.gold);
  const x0 = 9, y0 = 20, w = bw - 18, h = bh - 29;
  f.fillStyle = '#e8dfc4'; f.fillRect(x0, y0, w, h);
  f.strokeStyle = 'rgba(47,108,97,0.18)'; f.lineWidth = 0.6;
  for (let x = x0; x < x0 + w; x += 6) { f.beginPath(); f.moveTo(x, y0); f.lineTo(x, y0 + h); f.stroke(); }
  for (let y = y0; y < y0 + h; y += 6) { f.beginPath(); f.moveTo(x0, y); f.lineTo(x0 + w, y); f.stroke(); }
  const built = FLOORS.filter((l) => on(l.n).length), tall = built.reduce((a, l) => a + groundOf(l.n).h, 0), label = 4.4, strip = 5;
  const k = Math.min((w - 4) / groundOf(0).w, (h - 4 - strip - built.length * label) / tall);
  let y = y0 + 1.5;
  for (const l of FLOORS) {
    if (!on(l.n).length) { // sealed
      f.fillStyle = '#3a2a1a'; f.fillRect(x0 + 3, y + 1, w - 6, strip); text(f, `${l.n} · ${l.closed ?? ''}`, x0 + w / 2, y + 1 + strip / 2, 3.4, '#e0b0a0'); y += strip + 1; continue;
    }
    text(f, `${l.n} · ${l.name}`, x0 + 3, y + 2.4, 3.6, C.teal, 'left'); y += label;
    const g = groundOf(l.n), left = x0 + (w - g.w * k) / 2;
    f.save(); f.translate(left, y); paintPlan(f, l.n, g, k, here); f.restore();
    for (const p of on(l.n)) {
      const b = boxOf(p), cx = left + (b.x + b.w / 2 - g.x) * k, cy = y + (b.y + b.h / 2 - g.y) * k;
      if (p.room && !isWay(p)) text(f, p.name.replace(/^The /, '').split(' ')[0].toUpperCase(), cx, cy, 3, '#173a34');
      if (p.id === here) { f.fillStyle = C.red; f.beginPath(); f.arc(cx, cy + 3.4, 1.4, 0, Math.PI * 2); f.fill(); }
    }
    y += g.h * k;
  }
  for (let n = 0; n < 60; n++) { f.fillStyle = `rgba(80,60,30,${rand() * 0.16})`; f.fillRect(x0 + rand() * w, y0 + rand() * h, 2, 2); }
  f.fillStyle = 'rgba(255,255,255,0.12)'; f.fillRect(x0, y0, w, 6);
}

const view = () => document.getElementById('map-view')!;
const make = (tag: string, cls: string, words = '') => { const e = document.createElement(tag); e.className = cls; e.textContent = words; return e; };
let wired = false;

/** The map large. `here`: the room he's in. */
export function openMap(at: string) {
  const here = onMap(at); // (a room of somebody's own isn't drawn: the wing it is in)
  const el = view(), plan = el.querySelector('.plan')!, small = isSmall(); let n = 0;
  plan.replaceChildren(...people());
  if (isHidden(at)) { const e = make('div', 'sealed', 'YOU ARE NOT HERE'); e.style.cssText = 'text-align:center;margin:0 0 10px'; plan.append(e); }
  for (const fl of FLOORS) {
    const floor = make('div', 'floor'), places = on(fl.n);
    floor.append(make('div', 'flabel', `LEVEL ${fl.n} · ${fl.name}`)); plan.append(floor);
    if (!places.length) { floor.append(make('div', 'sealed', fl.closed)); continue; }
    const g = groundOf(fl.n, small), ground = make('div', 'ground'), c = document.createElement('canvas'), k = 1800 / g.w;
    c.width = 1800; c.height = Math.round(g.h * k); ground.style.aspectRatio = `${g.w} / ${g.h}`;
    paintPlan(c.getContext('2d')!, fl.n, g, k, here); ground.append(c); floor.append(ground);
    const list = small ? make('div', 'list') : ground; if (small) floor.append(list);
    for (const p of places) {
      const b = boxOf(p), go = !!p.room && p.id !== here, num = String(++n);
      const spot = (e: HTMLElement) => { e.style.left = `${(100 * (b.x - g.x)) / g.w}%`; e.style.top = `${(100 * (b.y - g.y)) / g.h}%`; e.style.width = `${(100 * b.w) / g.w}%`; e.style.height = `${(100 * b.h) / g.h}%`; };
      const e = make(go ? 'button' : 'div', 'place' + (isWay(p) ? ' way' : '') + (p.room ? ' open' : '') + (p.id === here ? ' here' : ''));
      if (small) {
        const dot = make('span', 'num' + (p.room ? '' : ' shut') + (p.id === here ? ' here' : ''), num); spot(dot); ground.append(dot);
        e.append(make('b', '', num));
      } else spot(e);
      e.append(make('span', 'name', p.name.toUpperCase()));
      if (shared && p.room) { const who = make('span', 'who'); who.dataset.room = p.id; who.hidden = true; e.append(who); }
      if (!p.room) { e.append(make('small', '', 'UNDER CONSTRUCTION')); e.title = `${p.name}: under construction`; }
      if (p.room?.elevator && fl.arrive === p.id) e.append(make('span', 'lift', '⇅ ELEVATOR'));
      if (p.id === here) e.append(make('small', 'me', 'YOU ARE HERE'));
      if (e instanceof HTMLButtonElement) { e.type = 'button'; e.addEventListener('click', () => { closeMap(); goTo(p.id, { kind: 'jump' }); }); }
      list.append(e);
    }
  }
  if (!wired) {
    wired = true;
    el.addEventListener('click', (e) => { if (e.target === el || (e.target as HTMLElement).closest('.x')) closeMap(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !el.hidden) closeMap(); });
  }
  paintPeople(); el.hidden = false; el.scrollTop = 0;
}
export function closeMap() { view().hidden = true; }

const FIGURE = '<svg viewBox="0 0 12 14" aria-hidden="true"><circle cx="6" cy="3.4" r="3"/><path d="M0.6 14c0-4.2 2-6.4 5.4-6.4s5.4 2.2 5.4 6.4z"/></svg>';
/** The shared bunker's line above the plan: how many there are, and whether he is counted in his room. Nothing in his own bunker. */
function people() {
  if (!shared) return [];
  const { whereabouts } = shared, bar = make('div', 'people'), me = make('button', 'show') as HTMLButtonElement;
  const say = () => {
    me.setAttribute('aria-pressed', String(whereabouts.shown)); me.textContent = `SHOW ME ON THE MAP: ${whereabouts.shown ? 'ON' : 'OFF'}`;
    note.textContent = whereabouts.shown ? '' : 'ONLY THE TOTAL COUNTS YOU';
  };
  const note = make('small', 'note');
  me.type = 'button'; me.addEventListener('click', () => { whereabouts.show(!whereabouts.shown); say(); }); say();
  bar.append(make('span', 'total'), note, me);
  const n = shared.homes.number, to = `home-${n}`;
  if (n !== undefined) { const b = make('button', 'show mine', 'MY ROOM') as HTMLButtonElement; b.type = 'button'; b.disabled = roomHere() === to; b.addEventListener('click', () => { closeMap(); goTo(to, { kind: 'jump' }); }); bar.append(b); }
  return [bar];
}
/** The numbers on the map, if it's open: they may change while he looks at it. */
export function paintPeople() {
  const crowd = shared?.whereabouts.crowd, total = view().querySelector('.people .total');
  if (!shared || !total) return;
  total.textContent = crowd ? `${crowd.all} ${crowd.all === 1 ? 'PERSON' : 'PEOPLE'} IN THE BUNKER` : '';
  view().querySelectorAll<HTMLElement>('.who').forEach((e) => {
    const n = crowd?.rooms[e.dataset.room!] ?? 0;
    e.hidden = !n; e.innerHTML = FIGURE; e.append(String(n)); e.title = `${n} ${n === 1 ? 'person' : 'people'} here`; e.setAttribute('aria-label', e.title);
  });
}

/** Once, at boot: the MAP button, there in every room (and M). */
export function setupMapButton() {
  const open = () => { if (!isNoticeOpen() && !inTransit()) openMap(roomHere()); };
  const button = document.getElementById('map-btn')!;
  button.addEventListener('click', () => { button.blur(); open(); });
  document.addEventListener('keydown', (e) => { if (e.key.toLowerCase() === 'm' && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) open(); });
}
