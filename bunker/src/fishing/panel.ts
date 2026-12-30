import css from './panel.css?inline';
import { CATCHES, type Cast, type Kind } from './catches';
import { remark } from './remarks';
import type { Round } from './round';

// What fishing puts on the page: the one large button (Cast, Strike, Reel), the gauge above it, a small button to
// get up, and the inspection card. How it looks is in panel.css. It only shows the round and passes on the button.

const STAMP = { eat: 'CLEARED FOR THE CANTEEN', keep: 'CLEARED FOR THE AQUARIUM', sell: 'CLEARED FOR INDUSTRIAL USE' } as const;
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, name = '', words = '') => { const e = document.createElement(tag); e.className = name; e.textContent = words; return e; };

export class Panel {
  private root = el('div', 'fish'); private hand = el('div', 'fish-hand');
  private btn = el('button', 'fish-btn'); private word = el('span'); private hint = el('small');
  private gauge = el('div', 'fish-gauge away'); private needle = el('i'); private parts: HTMLElement[];
  private card = el('div', 'fish-card'); private upWord = el('span'); private cover = el('div', 'fish-cover');
  private heat = el('div', 'fish-core'); private heatWord = el('b');
  private was = ''; private noteT = 0; private shown = -1;

  /** `press`, `release`: the button, by mouse, thumb or keyboard. `up`: he wants to stop. `busy`: something is open over the game. */
  constructor(layer: HTMLElement, life: AbortSignal, private paint: (kind: Kind) => HTMLCanvasElement, o: { press(): void; release(): void; up(): void; busy(): boolean }) {
    if (!document.getElementById('fishing-css')) { const s = el('style'); s.id = 'fishing-css'; s.textContent = css; document.head.append(s); }
    const dial = el('div', 'dial'); this.parts = ['SLACK', 'LOVELY', 'STEADY NOW'].map((w) => el('span', '', w)); dial.append(...this.parts);
    this.gauge.append(dial, this.needle); this.gauge.setAttribute('aria-hidden', 'true');
    this.btn.type = 'button'; this.btn.append(this.word, this.hint);
    const up = el('button', 'fish-up'); up.type = 'button'; up.append(this.upWord, el('span', 'key', ' · Esc'));
    this.heat.append(el('i'), el('i'), el('i'), el('span', '', 'Core'), this.heatWord);
    this.hand.append(this.heat, this.gauge, this.btn, up); this.card.setAttribute('role', 'status'); this.card.hidden = true;
    this.root.append(this.card, this.hand); this.root.hidden = this.cover.hidden = true; layer.append(this.root);
    // Over the picture, under the page's own buttons: a click or a tap beside the button does nothing to him. It only puts the card away.
    document.getElementById('game')!.after(this.cover);

    const on = { signal: life };
    this.btn.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); this.btn.setPointerCapture(e.pointerId); o.press(); }, on);
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) this.btn.addEventListener(t, () => o.release(), on);
    up.addEventListener('click', () => { up.blur(); o.up(); }, on);
    this.cover.addEventListener('pointerdown', () => this.clear(), on);
    // (The game hears of every mouse click on the page, on its buttons and sliders too, and would walk him there. Not now.)
    window.addEventListener('mousedown', (e) => { if (!this.root.hidden && !o.busy()) e.stopPropagation(); }, { signal: life, capture: true });
    // (A button or a slider clicked by mouse lets go of the keyboard again, or Space would go on pressing that one.)
    window.addEventListener('click', (e) => { if (e.detail && !this.root.hidden && !o.busy()) (document.activeElement as HTMLElement | null)?.blur(); }, { signal: life, capture: true });
    // Space, Enter and E all do what the button does. (Not while the keyboard is on another button: then they're for that one.)
    const keys = ['Space', 'Enter', 'NumpadEnter'], button = (e: KeyboardEvent) => keys.includes(e.code) || e.key === 'e' || e.key === 'E';
    const free = (e: KeyboardEvent) => !this.root.hidden && !o.busy() && !e.metaKey && !e.ctrlKey && !e.altKey;
    const mine = (e: KeyboardEvent) => free(e) && button(e) && (e.target === this.btn || !(e.target instanceof Element && e.target !== document.body && e.target.matches(':focus-visible')));
    window.addEventListener('keydown', (e) => {
      const esc = e.key === 'Escape' && free(e); if (!esc && !mine(e)) return;
      e.preventDefault(); e.stopPropagation(); if (e.repeat) return;
      if (!esc) o.press(); else if (this.card.hidden) o.up(); else this.clear(); // (Esc: the card first, then the rod)
    }, { signal: life, capture: true });
    window.addEventListener('keyup', (e) => { if (!button(e)) return; if (mine(e)) e.preventDefault(); o.release(); }, { signal: life, capture: true });
    window.addEventListener('blur', () => o.release(), on);
    document.addEventListener('visibilitychange', () => o.release(), on);
    life.addEventListener('abort', () => { this.show(false); this.root.remove(); this.cover.remove(); }, { once: true });
  }

  /** He starts, or stops. `up`: what the button to stop says. */
  show(on: boolean, up = '') {
    this.root.hidden = this.cover.hidden = !on; if (on) this.upWord.textContent = up; document.documentElement.classList.toggle('fishing', on);
    if (on) (document.activeElement as HTMLElement | null)?.blur?.(); // (else Space would press whatever was clicked last)
    else { this.card.hidden = true; this.noteT = 0; this.was = ''; }
  }

  /** What the core's gauge says (a few only bite in one of its conditions). It's shown whenever the line's own gauge isn't. */
  core(which: string, says: string) { if (this.heatWord.textContent !== says) { this.heat.dataset.core = which; this.heatWord.textContent = says; } }

  update(dt: number, r: Round, touch: boolean) {
    const reel = r.phase === 'reel', bite = r.phase === 'bite', waiting = r.label === 'Strike' && !bite;
    const hint = bite ? 'NOW' : waiting ? 'WAIT FOR IT' : reel ? (r.pull ? 'EASE OFF' : 'HOLD') : !r.live ? 'INSPECTION' : touch ? '' : 'SPACE or E';
    const look = `fish-btn${r.live ? '' : ' off'}${bite ? ' bite' : ''}${reel ? ' reel' : ''}${reel && r.held ? ' held' : ''}${reel && r.pull ? ' pull' : ''}`;
    const now = `${look}|${r.label}|${hint}`;
    if (now !== this.was) { this.was = now; this.btn.className = look; this.word.textContent = r.label; this.hint.textContent = hint; this.hint.hidden = !hint; this.gauge.classList.toggle('away', !reel); this.heat.hidden = reel; }
    if (reel) {
      this.btn.style.setProperty('--out', r.out.toFixed(3)); this.needle.style.transform = `translateX(${(r.tension * 244).toFixed(1)}px)`;
      const part = ['SLACK', 'LOVELY', 'STEADY NOW'].indexOf(r.gauge); if (part !== this.shown) { this.shown = part; this.parts.forEach((p, k) => p.classList.toggle('on', k === part)); }
    }
    if (this.noteT > 0 && (this.noteT -= dt) <= 0) this.card.hidden = true;
  }

  /** The machine's card for a catch. It stays until the next cast. */
  inspected({ kind, cm }: Cast) {
    const c = CATCHES[kind], top = el('div', 'top'), pic = this.paint(kind);
    top.append(el('span', '', 'Inspection card'), el('span', '', `No. ${c.no}`)); pic.className = 'pic'; pic.setAttribute('aria-hidden', 'true');
    const foot = el('div', 'foot'); foot.append(el('div', 'cm', `${cm.toFixed(1)} cm`), el('div', 'stamp', STAMP[c.use]));
    this.put('fish-card', top, pic, el('h3', '', c.name), el('div', 'kind', c.rarity), el('p', '', c.line), foot, el('p', 'size', remark(kind, cm)));
    this.noteT = 0;
  }
  /** Its card about somebody who isn't a catch. */
  occupied() {
    const top = el('div', 'top'); top.append(el('span', '', 'Inspection card'));
    this.put('fish-card note', top, el('h3', '', 'Occupancy confirmed'), el('p', '', 'Fishing may resume.')); this.noteT = 3.6;
  }
  private put(name: string, ...all: HTMLElement[]) {
    const x = el('button', 'x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Close the card'); x.addEventListener('click', () => this.clear()); all[0].append(x);
    this.card.className = name; this.card.replaceChildren(...all); this.card.hidden = false; this.card.style.animationName = 'none'; void this.card.offsetWidth; this.card.style.animationName = '';
  }
  /** The card goes: he's casting, or he's read it. */
  clear() { this.card.hidden = true; this.noteT = 0; }
}
