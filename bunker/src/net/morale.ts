import { choices, codes, type Choice } from '../../../world/morale';
import type { BunkerScene } from '../BunkerScene';
import type { Dweller } from '../dweller';
import { iso } from '../iso';
import { isNoticeOpen } from '../posters';
import { above, speaker, type Point, type Box } from './placement';
import type { Session } from './session';
import './morale.css';

function element<K extends keyof HTMLElementTagNameMap>(tag: K, name: string, parent: HTMLElement) {
  const el = document.createElement(tag);
  el.className = 'shift-' + name;
  parent.append(el);
  return el;
}
function button(parent: HTMLElement, name: string, label: string, action: () => void) {
  const b = element('button', name, parent);
  b.type = 'button';
  b.textContent = label;
  b.onclick = action;
  return b;
}
const position = (el: HTMLElement, p: Point) => { el.style.transform = `translate(${p.x}px,${p.y}px)`; };
const picture = (c: Choice) => c === 'rad' || c === 'heart' || c === 'bang';

export class Morale {
  private root = element('div', 'words', document.body);
  private call = button(this.root, 'call', 'Morale', () => this.open());
  private picker = element('dialog', 'picker', this.root);
  private strip = element('div', 'strip', this.picker);
  private scroll = element('div', 'scroll', this.strip);
  private quiet = button(this.scroll, 'quiet', 'Quiet', () => this.mode(!this.choosing));
  private buttons = new Map<Choice, HTMLButtonElement>();
  private notes = new Map<string, { el: HTMLElement; until: number; level?: number }>();
  private speakers = new Map<string, { b: HTMLButtonElement; line: HTMLElement }>();
  private choosing = false;
  private tickUntil = 0;
  private life = new AbortController();
  private self: string;
  private line: number;

  /** `muted`: kept by the room, so a line that is gone for a moment restores nobody. */
  constructor(private scene: BunkerScene, private session: Session, private muted = new Set<string>()) {
    this.self = session.self;
    this.line = session.line;
    this.call.setAttribute('aria-haspopup', 'dialog');
    this.picker.setAttribute('aria-label', 'Morale');
    this.picker.onclick = e => { if (e.target === this.picker) this.close(); };
    this.picker.oncancel = e => { e.preventDefault(); this.close(); };
    let start: Point | undefined, dragged = false;
    this.picker.onpointerdown = e => { start = e; dragged = false; };
    this.picker.onpointermove = e => { if (start && Math.hypot(e.x - start.x, e.y - start.y) > 7) dragged = true; };
    this.picker.onpointercancel = () => { dragged = true; };
    this.picker.addEventListener('click', e => { if (e.detail && dragged) e.stopImmediatePropagation(); }, true);
    for (const code of codes) {
      const b = button(this.scroll, 'choice', choices[code], () => {
        if (!this.picker.open || !this.available()) return;
        this.close();
        session.morale(code);
      });
      if (picture(code)) b.prepend(this.icon(code));
      b.append(document.createElement('small'));
      this.buttons.set(code, b);
    }
    this.scroll.append(this.quiet);
    this.scroll.tabIndex = -1;
    button(this.strip, 'close', 'Close', () => this.close());
    const key = (e: KeyboardEvent) => {
      if (!this.picker.open && e.target !== this.call) return;
      if (!this.picker.open && !['Enter', ' '].includes(e.key)) return;
      e.stopImmediatePropagation();
      if (e.repeat || e.key === 'Escape') e.preventDefault();
      if (e.key === 'Escape') this.close();
    };
    for (const type of ['keydown', 'keyup'] as const) window.addEventListener(type, key, { capture: true, signal: this.life.signal });
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.clear(); }, { signal: this.life.signal });
    session.onMorale = this.receive;
  }

  private icon(code: Choice) {
    const img = new Image();
    img.alt = '';
    img.src = this.scene.textures.getBase64('emote-' + code);
    return img;
  }
  private available() {
    const { session: s, scene } = this;
    return !document.hidden && !scene.hud.hidden && !scene.hold && !scene.arriving && !s.frozen && !s.between && s.whole &&
      s.room === scene.room.id && s.self === this.self && s.line === this.line && !isNoticeOpen() &&
      !['offered', 'talking'].includes(s.doris.now.at) && !document.querySelector('dialog[open]:not(.shift-picker), #geiger.open, #ride:not([hidden])');
  }
  private open() {
    if (!this.available()) return;
    this.scene.releaseMovement();
    this.countdown();
    this.call.hidden = true;
    this.picker.showModal();
    ([...this.buttons.values()].find(b => !b.disabled) ?? this.quiet).focus(); // (not the strip itself, which can be scrolled)
    this.scroll.scrollLeft = 0;
    this.scene.stripHeight = this.strip.offsetHeight;
  }
  private close() {
    if (!this.picker.open) return;
    this.mode(false);
    this.picker.close();
    this.call.hidden = false;
    this.scene.stripHeight = 0;
    if (this.available()) {
      const canvas = this.scene.game.canvas;
      canvas.tabIndex = -1;
      canvas.focus({ preventScroll: true });
    }
  }
  private mode(on: boolean) {
    this.choosing = on;
    this.quiet.setAttribute('aria-pressed', String(on));
    for (const b of this.buttons.values()) b.hidden = on;
    for (const { b, line } of this.speakers.values()) { b.remove(); line.remove(); }
    this.speakers.clear();
  }
  private countdown() {
    for (const [code, b] of this.buttons) {
      const seconds = Math.ceil(this.session.cooldown.remaining(code, performance.now()) / 1000);
      const text = seconds ? ' ' + seconds + 's' : '';
      if (b.lastChild!.textContent !== text) b.lastChild!.textContent = text;
      if (b.disabled !== !!seconds) b.disabled = !!seconds;
    }
  }
  private clear() {
    this.close();
    for (const { el } of this.notes.values()) el.remove();
    this.notes.clear();
    this.tickUntil = 0;
    this.root.hidden = true;
  }
  destroy() {
    this.clear();
    this.life.abort();
    this.root.remove();
    if (this.session.onMorale === this.receive) this.session.onMorale = undefined;
  }
  private missed(id: string) {
    if (id === this.self) { this.tickUntil = performance.now() + 900; this.call.textContent = 'Morale ✓'; }
  }
  private receive = (id: string, code: Choice) => {
    if (!this.available() || this.muted.has(id) || this.notes.has(id)) return;
    // Only visible, placed notes count. Resolve a simultaneous burst in order on this frame.
    const el = element('div', 'note', this.root);
    if (picture(code)) {
      const img = this.icon(code);
      img.alt = choices[code];
      el.append(img);
    } else el.textContent = choices[code];
    el.style.visibility = 'hidden';
    this.notes.set(id, { el, until: performance.now() + (picture(code) ? 1800 : 3000) });
  };

  private toggle(id: string) {
    if (!this.available() || !this.session.actors.has(id)) return;
    if (!this.muted.delete(id)) this.muted.add(id);
    this.notes.get(id)?.el.remove();
    this.notes.delete(id);
    this.close();
  }
  private mark(id: string, at: Point, box: Box) {
    let mark = this.speakers.get(id);
    if (!mark) {
      const b = button(this.picker, 'speaker', '', () => this.toggle(id));
      const muted = this.muted.has(id);
      b.setAttribute('aria-label', (muted ? 'Restore' : 'Quiet') + ' colleague ' + id);
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M2 9h4l6-5v16l-6-5H2z"/><path fill="none" stroke="currentColor" stroke-width="2" d="' +
        (muted ? 'M15 8l7 8m0-8-7 8' : 'M15 8q4 4 0 8M18 5q7 7 0 14') + '"/></svg>';
      mark = { b, line: element('i', 'link', this.picker) };
      this.speakers.set(id, mark);
    }
    position(mark.b, box);
    const x = box.x + 22, y = box.y + 22;
    mark.line.style.width = Math.hypot(at.x - x, at.y - y) + 'px';
    mark.line.style.transform = `translate(${x}px,${y}px) rotate(${Math.atan2(at.y - y, at.x - x)}rad)`;
  }

  update(guests: ReadonlyMap<string, { here: boolean; figure?: Dweller }>) {
    const s = this.session;
    if (s.self !== this.self || s.line !== this.line) {
      this.clear(); if (s.self !== this.self) this.muted.clear(); this.self = s.self; this.line = s.line;
    }
    if (!this.available()) { if (!this.root.hidden) this.clear(); return; }
    if (this.root.hidden) this.root.hidden = false;
    const now = performance.now(), label = now < this.tickUntil ? 'Morale ✓' : 'Morale';
    if (this.call.textContent !== label) this.call.textContent = label;
    for (const id of this.muted) if (!s.actors.has(id)) this.muted.delete(id);
    if (this.picker.open) { this.countdown(); this.scene.stripHeight = this.strip.offsetHeight; }
    if (!this.notes.size && !this.choosing) return;
    const cam = this.scene.cameras.main, z = cam.zoom;
    const hats = new Map<string, Point>(), blocks: Box[] = [];
    const width = innerWidth, height = innerHeight - this.scene.stripHeight;
    // The website's Service Desk sits outside this frame.
    if (window.parent && window.parent !== window) blocks.push(width <= 760
      ? { x: width - 60, y: 124, width: 54, height: 54 }
      : { x: width - 332, y: innerHeight - 66, width: 214, height: 54 });
    for (const a of s.actors.values()) {
      const human = a.kind === 'human', guest = guests.get(a.id);
      const d = a.id === s.self ? this.scene.figure : guest?.here ? guest.figure : undefined;
      if (human && !d) continue;
      const p = d ? { x: d.body.x, y: d.hatY } : iso(a.x, a.y);
      const tall = a.kind === 'pet' ? 40 : 104, x = (p.x - cam.worldView.x) * z, y = (p.y - cam.worldView.y - (d ? 0 : tall)) * z;
      blocks.push({ x: x - 30*z, y, width: 60*z, height: Math.min(62, tall)*z });
      if (human && x >= 0 && x <= width && y >= 0 && y <= height) hats.set(a.id, { x, y });
    }
    document.querySelectorAll('.speech, #prompt, #map-btn, #act, #geiger, .panel, .shift-call, .nametag, #line, .hint').forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.width && r.height && getComputedStyle(el).visibility !== 'hidden') blocks.push(r);
    });
    let shown = 0;
    for (const [id, n] of this.notes) {
      const at = hats.get(id);
      const box = shown < 3 && at && now < n.until && above(at, n.el.offsetWidth, n.el.offsetHeight, blocks, width, height, n.level);
      if (!box) {
        if (n.level === undefined) this.missed(id);
        n.el.remove(); this.notes.delete(id); continue;
      }
      shown++;
      n.level = box.rise;
      position(n.el, box);
      n.el.style.visibility = 'visible';
      blocks.push(box);
    }
    if (!this.choosing) return;
    const left = new Set(this.speakers.keys());
    for (const [id, at] of hats) if (id !== s.self) {
      const box = speaker(at, blocks, width, height);
      if (box) { this.mark(id, at, box); blocks.push(box); left.delete(id); }
    }
    for (const id of left) {
      const mark = this.speakers.get(id)!;
      mark.b.remove(); mark.line.remove(); this.speakers.delete(id);
    }
  }
}
