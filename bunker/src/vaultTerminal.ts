import { fineCanvas } from './fine';
import { vaultSound } from './sound';
import { canvas } from './draw';

// The old terminal in the Vault. It is locked: ten words, four tries, and for each wrong one it
// says how many letters are right and in their place. Inside, it is playing noughts and crosses
// with itself, as it always has. Both sides are very good, so it is always a draw.
//
// Nothing here is real security and nothing is kept: reload the page and it is locked again.
// Its screen over the room is made here, with its own styles; the small one in the room is
// `picture`, drawn again whenever `version` changes.

const WORDS = ['BEANS', 'BEARS', 'BOARD', 'BONDS', 'BUNKS', 'DORIS', 'LUNCH', 'STEAM', 'TEAMS', 'TRUNK'];
const TRIES = 4;

// ---------- noughts and crosses, played perfectly ----------

type Board = string; // nine of ' ', 'X', 'O'
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const EMPTY = ' '.repeat(9);
const turn = (b: Board) => (b.replace(/ /g, '').length % 2 ? 'O' : 'X');
const put = (b: Board, i: number) => b.slice(0, i) + turn(b) + b.slice(i + 1);
const free = (b: Board) => [...b].flatMap((c, i) => (c === ' ' ? [i] : []));
const known = new Map<Board, number>();
/** How it ends for whoever is to move, if neither side makes a mistake: 1 won, 0 drawn, -1 lost. */
function worth(b: Board): number {
  let v = known.get(b);
  if (v === undefined) {
    v = LINES.some(([p, q, r]) => b[p] !== ' ' && b[p] === b[q] && b[q] === b[r]) ? -1 : !b.includes(' ') ? 0 : Math.max(...free(b).map((i) => -worth(put(b, i))));
    known.set(b, v);
  }
  return v;
}
/** One of the best moves. (Every first move draws, so an empty board needs no thought.) */
export function move(b: Board): Board {
  const all = free(b), best = b === EMPTY ? 0 : worth(b), good = b === EMPTY ? all : all.filter((i) => -worth(put(b, i)) === best);
  return put(b, good[Math.floor(Math.random() * good.length)]);
}

// ---------- the terminal ----------

const state = { open: false, word: '', tried: [] as string[], board: EMPTY, games: 41206, wait: 0.8 };
/** Goes up whenever the small screen has something new on it. */
export let version = 0;

const right = (w: string) => [...w].filter((c, i) => c === state.word[i]).length;
function lock() { state.word = WORDS[Math.floor(Math.random() * WORDS.length)]; state.tried = []; }
lock();

let el: HTMLElement | null = null, out: HTMLElement, words: HTMLElement, foot: HTMLElement;

const CSS = `
#vault-term { position: fixed; inset: 0; z-index: 10; display: grid; place-items: center; background: rgba(6,12,10,.72); font-family: 'Pixelify Sans', monospace; }
#vault-term[hidden] { display: none; }
#vault-term .sheet { width: min(92vw, 460px); background: #26473f; border: 3px solid var(--gold); box-shadow: 0 0 0 3px var(--teal), 0 20px 60px rgba(0,0,0,.6); }
#vault-term .hdr { display: flex; gap: 12px; align-items: center; background: var(--teal); color: var(--gold); font-weight: 700; padding: 8px 14px; font-size: 18px; letter-spacing: 1px; }
#vault-term .x { margin-left: auto; color: var(--orange); background: none; border: 0; padding: 0; font: 400 13px 'Pixelify Sans', monospace; letter-spacing: 1px; white-space: nowrap; cursor: pointer; }
#vault-term .crt { margin: 14px; padding: 18px; min-height: 330px; box-sizing: border-box; display: flex; flex-direction: column; gap: 14px; border-radius: 18px; color: var(--glow); font-size: 17px; line-height: 1.4; letter-spacing: .5px; text-shadow: 0 0 7px rgba(200,255,122,.45);
  background: repeating-linear-gradient(rgba(0,0,0,.22) 0 1px, transparent 1px 3px), radial-gradient(ellipse at center, #16321f, #07120b); box-shadow: inset 0 0 0 3px #0a1210, inset 0 0 40px rgba(0,0,0,.8); }
#vault-term .out { white-space: pre-line; }
#vault-term .words { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
#vault-term .words button { min-height: 44px; font: 600 19px 'Pixelify Sans', monospace; letter-spacing: 3px; color: var(--glow); background: rgba(200,255,122,.07); border: 1px solid rgba(200,255,122,.45); cursor: pointer; }
#vault-term .words button.wide { grid-column: 1 / -1; }
#vault-term .words button:is(:hover, :focus-visible) { background: var(--glow); color: #10240f; outline: none; }
#vault-term .words button:disabled { opacity: .45; background: none; color: var(--glow); cursor: default; letter-spacing: 1px; }
#vault-term .grid { align-self: center; display: grid; grid-template-columns: repeat(3, 62px); grid-auto-rows: 62px; gap: 4px; background: var(--glow); }
#vault-term .grid span { display: grid; place-items: center; background: #0d2013; font-size: 44px; line-height: 1; }
#vault-term .foot { margin-top: auto; padding: 0 !important; font-size: 15px; opacity: .85; }
.small #vault-term .sheet { width: 100%; height: 100%; border: 0; box-shadow: none; display: flex; flex-direction: column; }
.small #vault-term .hdr { border-bottom: 3px solid var(--gold); padding: calc(8px + env(safe-area-inset-top)) 10px 8px 16px; }
.small #vault-term .crt { flex: 1; min-height: 0; overflow: hidden auto; margin-bottom: calc(14px + env(safe-area-inset-bottom)); touch-action: pan-y; }
.small #vault-term .x { flex: none; width: 54px; height: 54px; border-radius: 50%; font-size: 0; display: grid; place-items: center; background: var(--orange); border: 2px solid var(--cream); }
`;

function make() {
  const style = document.createElement('style'); style.textContent = CSS; document.head.append(style);
  el = document.createElement('div'); el.id = 'vault-term'; el.className = 'overlay'; el.hidden = true;
  el.innerHTML = '<div class="sheet" role="dialog" aria-modal="true" aria-label="Old terminal"><div class="hdr"><span>OLD TERMINAL</span><button type="button" class="x" aria-label="Close">ESC · CLOSE</button></div><div class="crt"><div class="out" aria-live="polite"></div><div class="words"></div><div class="foot"></div></div></div>';
  document.body.append(el);
  const q = (s: string) => el!.querySelector(s) as HTMLElement; out = q('.out'); words = q('.words'); foot = q('.foot');
  el.addEventListener('click', (e) => { if (e.target === el || (e.target as HTMLElement).closest('.x')) closeTerminal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeTerminal(); });
}
export function openTerminal() { if (!el) make(); if (el!.hidden) vaultSound()?.terminal('wake'); el!.hidden = false; show(); }
export function closeTerminal() { if (el) el.hidden = true; }

function button(label: string, use: () => void, o: { off?: boolean; wide?: boolean } = {}) {
  const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.disabled = !!o.off; b.className = o.wide ? 'wide' : '';
  b.addEventListener('click', use); return b;
}

/** Put what it has to say on the big screen. */
function show() {
  if (!el || el.hidden) return;
  if (state.open) {
    out.textContent = 'WELCOME BACK, SIR OR MADAM.\nGAME IN PROGRESS. PLEASE DO NOT HELP.';
    if (!words.classList.contains('grid')) { words.className = 'grid'; words.replaceChildren(...Array.from({ length: 9 }, () => document.createElement('span'))); }
    [...state.board].forEach((c, i) => { words.children[i].textContent = c; });
    foot.textContent = `GAMES PLAYED: ${state.games.toLocaleString('en-GB')}. NEVER WON. NEVER LOST. VERY HAPPY.`;
    return;
  }
  words.className = 'words';
  const left = TRIES - state.tried.length, last = state.tried[state.tried.length - 1];
  if (!left) {
    out.textContent = `LOCKED. IT WAS ${state.word}.\nTHE PASSWORD HAS BEEN CHANGED FOR YOUR SAFETY.`;
    words.replaceChildren(button('START AGAIN', () => { vaultSound()?.terminal('reset'); lock(); show(); }, { wide: true })); foot.textContent = 'MANAGEMENT ADMIRES YOUR CONFIDENCE.';
    return;
  }
  out.textContent = last ? `${last}: NO. ${['NO LETTERS', 'ONE LETTER', 'TWO LETTERS', 'THREE LETTERS', 'FOUR LETTERS'][right(last)]} IN THE RIGHT PLACE.` : 'PASSWORD, PLEASE. IT IS ONE OF THESE.\nWE KEEP FORGETTING WHICH.';
  words.replaceChildren(...WORDS.map((w) => (state.tried.includes(w) ? button(`${w} · ${right(w)}`, () => {}, { off: true }) : button(w, () => guess(w)))));
  foot.textContent = `TRIES LEFT: ${left}`;
}
function guess(w: string) {
  if (w === state.word) { state.open = true; version++; } else state.tried.push(w);
  vaultSound()?.terminal(state.open ? 'unlock' : state.tried.length === TRIES ? 'locked' : 'wrong');
  show();
}

/** The game goes on, a move at a time, whether anybody is watching or not. */
export function play(dt: number) {
  if (!state.open || (state.wait -= dt) > 0) return;
  if (state.board.includes(' ')) {
    const mark = turn(state.board);
    state.board = move(state.board);
    const draw = !state.board.includes(' ');
    state.wait = draw ? 2.4 : 0.8;
    if (draw) state.games++;
    if (el && !el.hidden) vaultSound()?.terminal(draw ? 'draw' : mark);
  }
  else { state.board = EMPTY; state.wait = 0.8; }
  version++; show();
}

/** The small screen in the room, flat. */
export function picture(w: number, h: number) {
  const { c, ctx } = fineCanvas(w, h);
  ctx.beginPath(); ctx.roundRect(0, 0, w, h, 5); ctx.clip();
  const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w * 0.6); g.addColorStop(0, '#24502c'); g.addColorStop(1, '#0a1a0e'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = ctx.fillStyle = '#c8ff7a'; ctx.lineCap = 'round';
  const x0 = w / 2 - 15, y0 = h / 2 - 15;
  if (state.open) {
    ctx.lineWidth = 1.2; for (const k of [10, 20]) { ctx.beginPath(); ctx.moveTo(x0 + k, y0); ctx.lineTo(x0 + k, y0 + 30); ctx.moveTo(x0, y0 + k); ctx.lineTo(x0 + 30, y0 + k); ctx.stroke(); }
    ctx.lineWidth = 1.8;
    [...state.board].forEach((p, i) => { const x = x0 + 5 + (i % 3) * 10, y = y0 + 5 + Math.floor(i / 3) * 10; ctx.beginPath(); if (p === 'X') { ctx.moveTo(x - 2.6, y - 2.6); ctx.lineTo(x + 2.6, y + 2.6); ctx.moveTo(x + 2.6, y - 2.6); ctx.lineTo(x - 2.6, y + 2.6); } else if (p === 'O') ctx.arc(x, y, 2.9, 0, 7); ctx.stroke(); });
  } else { // a padlock, and a line waiting for a word
    ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(w / 2, h / 2 - 6, 5, Math.PI, 0); ctx.stroke(); ctx.fillRect(w / 2 - 8, h / 2 - 6, 16, 11);
    for (let k = 0; k < 5; k++) ctx.fillRect(w / 2 - 14 + k * 6, h - 7, 4, 1.6);
  }
  ctx.fillStyle = 'rgba(0,0,0,.2)'; for (let y = 0; y < h; y += 3) ctx.fillRect(0, y, w, 1);
  return c;
}
