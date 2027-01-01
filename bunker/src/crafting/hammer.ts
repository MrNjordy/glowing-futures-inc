import type { Refusal } from '../../../world/protocol';
import { rng } from '../draw';
import { beat, hammer as strikes, made } from '../homes/noises';
import { piece } from '../homes/pieces';
import { home } from '../homes/plan';
import { button, el, sheet } from '../homes/sheet';
import { down, rivet } from '../homes/paint';
import { shared } from '../net/seam';
import { isTouch } from '../screen';
import { type Ctx } from '../works';
import { goTo } from '../world';
import { bulb, hammer, makersPlate, plate, tools } from './furniture';
import { type Crafted, RECIPES, RHYTHM, type Material, enough, knows } from './numbers';
import { dress, needs, plated, recipes, shown, stock } from './recipes';
import { Rhythm, type Struck } from './rhythm';
import { paintSalvage } from './things';

// At the workbench: choose a recipe, put the materials in, and hammer it together in rhythm. Lamps light up one after the other, as many as the piece takes
// blows (numbers.ts); a ring closes on each as its moment comes, and a blow then turns it green. One that is missed, or struck at too early, comes round
// again (rhythm.ts), for as long as it takes, and nothing is ever lost by it: the materials are only used by the world at the last blow. Without a single mistake the
// piece gets the maker's plate; whoever wants one on a piece that has none makes another, and pays for it again. Everything that matters can be seen, so it
// works without sound. Space, a click or a thumb.

type Stage = 'choose' | 'hammer' | 'made';
let win: ReturnType<typeof sheet> | undefined, draw = () => {}, stage: Stage = 'choose', what: Crafted = 'crate', rhythm = new Rhythm(), says = '', waiting = false;
/** Whether there was no mistake in the last one. */
let clean = false;
/** With a thumb, or about to. */
const thumb = () => isTouch() || window.matchMedia('(pointer: coarse)').matches;
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function openBench() {
  const s = shared!.homes.salvage, known = knows(s?.found ?? 0); make(); if (stage !== 'hammer' || !waiting) stage = 'choose'; says = ''; if (!known.includes(what) || !s || !enough(s.have, what)) what = known.find((w) => s && enough(s.have, w)) ?? (known.includes(what) ? what : known[0]); win!.show();
}

function make() {
  if (win) return; dress();
  const { homes } = shared!, list = el('div', 'recipes'), have = el('div', 'grid stock'), left = el('div', 'left'), plateOf = el('div', 'chosen'), acts = el('div', 'acts'), note = el('p', 'note'), right = el('div', 'right'), bench = el('div', 'bench'), view = el('canvas'), go = button('strike', undefined, '', () => {}), hint = el('p', 'note');
  left.append(have, list); right.append(plateOf, acts, note); bench.append(view, go, hint); view.width = VIEW.w * 2; view.height = VIEW.h * 2; view.setAttribute('role', 'img'); hint.setAttribute('role', 'status');
  let raf = 0, last = 0, swing = 9, good = false, lay: HTMLCanvasElement | undefined;

  const begin = () => { stage = 'hammer'; says = ''; waiting = false; rhythm = new Rhythm(RHYTHM[what]); swing = 9; lay = laid(what); draw(); win!.body.scrollTop = 0; go.focus({ preventScroll: true }); last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); };
  const failed = (why: Refusal) => { waiting = false; stage = 'choose'; says = why === 'short' ? 'There wasn’t enough of everything.' : why === 'full' ? 'Your inventory is full.' : 'That didn’t work. Nothing was used. Try again.'; draw(); };
  const strike = () => {
    if (stage !== 'hammer' || waiting || rhythm.done || shared!.frozen) return;
    const how = rhythm.strike(); if (!how) return; good = how === 'good'; swing = 0; strikes(good); tell(how); if (!rhythm.done) return;
    clean = rhythm.clean; const over = () => { waiting = false; stage = 'made'; made(); draw(); };
    waiting = true; homes.craft(what, clean, over, failed); tell();
  };
  const tell = (how?: Struck | 'missed') => { const n = rhythm.hit.filter(Boolean).length, w = waiting ? 'Almost…' : how === 'early' ? 'Too early. That lamp comes round again.' : how === 'late' ? 'Too late. That lamp comes round again.' : how === 'missed' ? 'Missed. That lamp comes round again.' : n ? `${n} of ${rhythm.hit.length}` : `${thumb() ? 'Tap' : 'Strike'} as the ring closes on a lamp.`; if (hint.textContent !== w) hint.textContent = w; };
  /** The ones of that kind he made that have no plate. */
  const frame = (now: number) => {
    if (stage !== 'hammer' || !win!.open) return; const dt = Math.min(0.1, (now - last) / 1000); last = now; swing += dt; const gone = rhythm.missed; if (!shared!.frozen && rhythm.step(dt)) beat(); if (rhythm.missed > gone) tell('missed');
    paint(view.getContext('2d')!, lay!, rhythm, still() ? (swing < 0.16 ? 0.5 : 9) : swing, good); bench.classList.toggle('now', rhythm.open); raf = requestAnimationFrame(frame);
  };
  // The moment it goes down counts, not when it comes up again. (A click without a finger or a mouse is somebody's screen reader.)
  for (const t of [go, view] as HTMLElement[]) t.addEventListener('pointerdown', (e) => { if (e.button === 0) { e.preventDefault(); strike(); } });
  go.addEventListener('click', (e) => { if (e.detail === 0) strike(); });
  for (const type of ['keydown', 'keyup'] as const) document.addEventListener(type, (e) => { if (!win?.open || stage !== 'hammer' || ![' ', 'Enter'].includes(e.key) || (e.target as HTMLElement).closest?.('.hm-x')) return; e.preventDefault(); e.stopPropagation(); if (type === 'keydown' && !e.repeat) strike(); }, { capture: true });

  draw = () => {
    if (!win?.open) return; const s = homes.salvage, visitor = homes.number === undefined, hitting = stage === 'hammer'; win.view.dataset.stage = stage; left.hidden = right.hidden = hitting; bench.hidden = !hitting; if (hitting) { const w = thumb() ? 'Tap' : 'Strike'; go.querySelector('.words')?.remove(); go.append(el('span', 'words', w)); go.setAttribute('aria-label', w); view.setAttribute('aria-label', `${piece(what).name} on the workbench`); tell(); return; }
    have.replaceChildren(...stock()); list.replaceChildren(...recipes(what, (w) => { what = w; stage = 'choose'; says = ''; draw(); win!.body.scrollTop = 0; }));
    const words = el('div', 'words'), done = stage === 'made', ok = !!s && enough(s.have, what), blows = el('span', 'blows', `${RHYTHM[what].every.length} blows`), list6 = needs(what); list6.append(blows);
    words.append(...(done ? [el('p', 'kind', 'Made')] : []), el('h3', '', piece(what).name), el('p', '', !done ? piece(what).line ?? '' : clean ? 'It’s in your inventory, with the maker’s plate on it.' : 'It’s in your inventory.'), ...(done ? [] : [list6])); const pic = el('div', 'pic'); pic.append(shown(what, 150), ...(done && clean ? [plated(64)] : [])); plateOf.replaceChildren(pic, words);
    const main = (w: string, pic: Parameters<typeof button>[1], f: () => void, off = false) => { const b = button('hm-go', pic, w, f); b.disabled = off || shared!.frozen; return b; }, other = (w: string, f: () => void) => { const b = button('hm-plain', undefined, w, f); b.disabled = shared!.frozen || homes.making; return b; };
    acts.replaceChildren(...(done ? [main('Go to my room', 'home', () => { win!.close(); goTo(home(homes.number!), { kind: 'jump' }); }), other('Make something else', () => { stage = 'choose'; draw(); })] : [main('Put the materials in', 'hammer', () => begin(), visitor || !ok || homes.making)]));
    note.textContent = says || (visitor ? 'Sign in at the Service Desk to find materials and make things.' : done ? '' : !s ? 'Looking…' : ok ? 'They’re only used at the last blow. No mistakes, and it gets the maker’s plate.' : 'Not enough yet. Materials lie in the Rail Tunnel, the Mine, the Cooling Tunnel and Hydroponics.'); note.hidden = !note.textContent;
  };
  win = sheet('bench-view', 'Workbench', () => draw()); win.body.append(left, right, bench); homes.hears.add(() => { if (stage !== 'hammer') draw(); });
}

const VIEW = { w: 440, h: 290 } as const;
/** The bench as one stands at it, with what goes into the piece lying ready. */
function laid(w: Crafted) {
  const c = el('canvas'); c.width = VIEW.w * 2; c.height = VIEW.h * 2; const ctx = c.getContext('2d')! as Ctx; ctx.scale(2, 2); const { w: W, h: H } = VIEW, r = rng(9);
  ctx.fillStyle = down(ctx, 0, 190, '#4a3d2e', '#2d241a'); ctx.fillRect(0, 0, W, H); ctx.fillStyle = down(ctx, 128, 180, '#2f5a50', '#1d3d36'); ctx.fillRect(0, 128, W, 60); for (let x = 30; x < W; x += 74) { ctx.fillStyle = 'rgba(8,24,20,.6)'; ctx.fillRect(x, 128, 2, 60); }
  ctx.save(); ctx.translate(22, 8); tools(ctx, W - 44, 118); ctx.restore();
  // The top, going away from us.
  ctx.save(); ctx.beginPath(); ctx.moveTo(24, 168); ctx.lineTo(W - 24, 168); ctx.lineTo(W + 20, H); ctx.lineTo(-20, H); ctx.closePath(); ctx.fillStyle = down(ctx, 168, H, '#a5682c', '#cf8d45', '#dc9d54'); ctx.fill(); ctx.clip();
  for (const k of [0.2, 0.46, 0.76]) { ctx.fillStyle = 'rgba(60,26,4,.6)'; ctx.fillRect(0, 168 + (H - 168) * k, W, 1.6); } for (let i = 0; i < 190; i++) { ctx.fillStyle = r() < 0.6 ? `rgba(84,38,8,${r() * 0.3})` : `rgba(255,232,178,${r() * 0.28})`; ctx.fillRect(r() * W, 169 + r() * (H - 170), 12 + r() * 60, 0.9); } ctx.restore(); ctx.fillStyle = 'rgba(30,12,2,.5)'; ctx.fillRect(24, 166, W - 48, 2.4);
  const pool = ctx.createRadialGradient(W * 0.48, 211, 40, W * 0.48, 211, 245);
  pool.addColorStop(0, '#ffda8e42'); pool.addColorStop(0.58, '#e285300a'); pool.addColorStop(1, '#1b0a0888');
  ctx.fillStyle = pool; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#221a15'; ctx.fill(new Path2D('M118 268 H322 L320 275 H120 Z'));
  ctx.fillStyle = '#b6c1b7'; ctx.fillRect(119, 267, 202, 2);
  // The plate, and the materials on both sides of it, as many pictures as there are kinds.
  ctx.save(); ctx.beginPath(); ctx.moveTo(138, 186); ctx.lineTo(302, 186); ctx.lineTo(322, 268); ctx.lineTo(118, 268); ctx.closePath(); ctx.shadowColor = 'rgba(20,8,0,.6)'; ctx.shadowBlur = 10; ctx.fillStyle = '#4c5453'; ctx.fill(); ctx.shadowBlur = 0; ctx.clip(); ctx.translate(118, 186); plate(ctx, 204, 82); ctx.restore(); ctx.strokeStyle = '#1d2322'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(138, 186); ctx.lineTo(302, 186); ctx.lineTo(322, 268); ctx.lineTo(118, 268); ctx.closePath(); ctx.stroke();
  for (const [x, y, k] of [[150, 196, 4], [290, 196, 4], [134, 257, 5.4], [306, 257, 5.4]] as const) rivet(ctx, x, y, k, '#c9d2d0');
  const all = Object.keys(RECIPES[w]) as Material[], where = all.length > 2 ? [[16, 196, 104], [322, 166, 84], [342, 216, 90]] as const : [[16, 196, 104], [326, 194, 100]] as const; all.forEach((m, i) => { const [x, y, px] = where[i]; ctx.save(); ctx.shadowColor = '#251407c4'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 5;
    ctx.drawImage(paintSalvage(m, px), x, y); ctx.restore(); });
  return c;
}
/** One moment of it. `swing`: seconds since the last blow, and whether that was a good one. */
function paint(ctx: CanvasRenderingContext2D, lay: HTMLCanvasElement, r: Rhythm, swing: number, good: boolean) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(lay, 0, 0); ctx.scale(2, 2);
  // The strip, in front of everything: the lamps are what one goes by.
  const n = r.hit.length, each = n > 7 ? 47 : 50, R = n > 6 ? 15.5 : 17, wide = n * each + 28, x0 = (VIEW.w - wide) / 2, y0 = 84; ctx.fillStyle = '#12302b'; ctx.beginPath(); ctx.roundRect(x0, y0, wide, 62, 12); ctx.fill(); ctx.fillStyle = down(ctx, y0, y0 + 62, '#548a7d', '#2c5d54'); ctx.beginPath(); ctx.roundRect(x0 + 2.4, y0 + 2.4, wide - 4.8, 57.2, 10); ctx.fill(); ctx.fillStyle = '#15332e'; ctx.beginPath(); ctx.roundRect(x0 + 12, y0 + 7, wide - 24, 48, 8); ctx.fill();
  r.hit.forEach((hit, i) => {
    const x = x0 + 14 + (i + 0.5) * each, y = y0 + 31, now = i === r.at && !hit && !r.done, lit = hit ? -1 : now ? r.bright : 0; bulb(ctx, x, y, R, lit); if (!now) return; ctx.lineCap = 'round';
    // Not this time round: struck while it was dark.
    if (r.spoilt) { ctx.strokeStyle = '#e8583c'; ctx.lineWidth = 3.4; ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(x - 8, y - 8 * s); ctx.lineTo(x + 8, y + 8 * s); } ctx.stroke(); return; }
    // The ring closes on it: when it is on its edge, that's the moment.
    const k = Math.max(0, r.left) / 0.62; if (k < 1) {
      ctx.beginPath(); ctx.arc(x, y, R + 2 + k * 24, 0, 7);
      ctx.strokeStyle = '#101910de'; ctx.lineWidth = r.open ? 8 : 6; ctx.stroke();
      ctx.strokeStyle = r.open ? '#fffce2' : '#ffdb67'; ctx.lineWidth = r.open ? 5 : 3.4; ctx.stroke();
    }
  });
  // The plate it gets, if it goes on like this.
  makersPlate(ctx as Ctx, 152, 229, 47, !r.clean);
  // Up, and down on the rivet in the middle; then it comes back, no higher than the lamps.
  const X = 196, Y = 226, k = swing < 0.05 ? 1 : Math.max(0, 1 - (swing - 0.05) / 0.28); rivet(ctx, X, Y, 9, good && swing < 0.3 ? '#ffe08a' : '#d6dedc');
  if (good && swing < 0.34) { const q = swing / 0.34; ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(X, Y, 2, X, Y, 52); g.addColorStop(0, `rgba(255,220,110,${0.9 * (1 - q)})`); g.addColorStop(1, 'rgba(255,170,40,0)'); ctx.fillStyle = g; ctx.fillRect(X - 52, Y - 52, 104, 104); ctx.strokeStyle = `rgba(255,214,96,${1 - q})`; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; for (let i = 0; i < 13; i++) { const a = -Math.PI * (0.02 + (i / 12) * 0.96) - Math.PI * 0.02, d = 16 + (20 + ((i * 29) % 30)) * (0.4 + q); ctx.beginPath(); ctx.moveTo(X + Math.cos(a) * d, Y + Math.sin(a) * d * 0.9); ctx.lineTo(X + Math.cos(a) * (d + 12), Y + Math.sin(a) * (d + 12) * 0.9); ctx.stroke(); } ctx.restore(); }
  ctx.save(); ctx.translate(X + 128, Y - 10); ctx.rotate(0.34 * (1 - k) + 0.05); ctx.translate(-126, 0); ctx.scale(1.04, 1.04); ctx.shadowColor = 'rgba(16,6,0,.45)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 10; hammer(ctx as Ctx); ctx.restore();
}
