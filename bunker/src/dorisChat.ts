import type { BunkerScene } from './BunkerScene';
import { conversation } from './dorisConversation';
import { audio, environment } from './sound';
import { iso } from './iso';
import './dorisChat.css';

type Point = { x: number; y: number };
type Shot = { speaker: Point; top: number; bottom: number; reduced: boolean };
let active: BunkerScene | undefined;
let shot: Shot | undefined;
export const chatShot = (scene: BunkerScene) => active === scene ? shot : undefined;

// Position both figures in the space above the panel, including when a
// soft keyboard has shifted or shortened the visible part of the frame.
export function composeShot(s: Shot, visitor: Point, width: number, height: number, base: number) {
  const d = s.speaker;
  const zoom = Math.min(base * (s.reduced ? 1 : 1.32),
    width / (Math.abs(d.x - visitor.x) + 135),
    Math.max(80, s.bottom - s.top) / (Math.abs(d.y - visitor.y) + 164));
  return { x: (d.x + visitor.x) / 2, y: (d.y + visitor.y) / 2 - 54 +
    (height - s.top - s.bottom) / (2 * zoom), zoom };
}

function tick() {
  const ctx = audio();
  if (!ctx) return;
  const tone = ctx.createOscillator(), gain = ctx.createGain(), now = ctx.currentTime;
  tone.type = 'triangle';
  tone.frequency.setValueAtTime(780, now);
  tone.frequency.exponentialRampToValueAtTime(260, now + .025);
  gain.gain.setValueAtTime(.024, now);
  gain.gain.exponentialRampToValueAtTime(.0001, now + .028);
  tone.connect(gain).connect(environment(ctx));
  tone.start(now);
  tone.stop(now + .03);
}
export const talking = (scene: BunkerScene) => active === scene;

export function openChat(scene: BunkerScene, greeting: string, speaker: Point) {
  const dialog = document.createElement('dialog');
  if (active || !dialog.showModal || scene.hud.hidden || scene.life.aborted) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const session = conversation(scene.game);
  const controller = new AbortController(), signal = controller.signal;
  const keys = scene.input.keyboard;
  keys?.resetKeys();
  dialog.className = 'overlay morale';
  dialog.setAttribute('aria-labelledby', 'morale-name');
  dialog.innerHTML = `
    <header><div class="plate"><strong id="morale-name">Doris Atwell</strong>
      <span>DIRECTOR OF MORALE</span></div>
      <button type="button" aria-label="End conversation">Done</button></header>
    <section role="log" aria-label="Conversation"></section>
    <nav aria-label="Suggested questions">
      <button>Staff news</button><button>Where’s the Mine?</button><button>Who’s Kevin?</button>
    </nav>
    <form autocomplete="off"><input aria-label="Ask Doris" maxlength="180" placeholder="Ask about bunker life…" enterkeyhint="send">
      <button>Send</button></form>`;
  const log = dialog.querySelector('section')!, form = dialog.querySelector('form')!;
  const input = dialog.querySelector('input')!;
  const close = () => {
    if (signal.aborted) return;
    controller.abort();
    session.cancel();
    active = undefined;
    shot = undefined;
    dialog.close();
    dialog.remove();
    keys?.resetKeys();
  };
  active = scene;
  scene.life.addEventListener('abort', close, { signal });
  scene.sys.events.once('sleep', close);
  signal.addEventListener('abort', () => scene.sys.events.off('sleep', close));
  dialog.oncancel = close;
  dialog.querySelector('button')!.onclick = close;
  // Phaser captures movement keys at window level, including ordinary letters.
  window.addEventListener('keydown', e => {
    e.stopImmediatePropagation();
    if (e.key === ' ' && e.target === log && finish) { e.preventDefault(); finish(); }
    if (e.key === 'Escape' && !e.isComposing) { e.preventDefault(); close(); }
  }, { signal, capture: true });
  window.addEventListener('keyup', e => e.stopImmediatePropagation(), { signal, capture: true });
  window.addEventListener('message', e => {
    if (e.source !== window.parent || e.origin !== location.origin || e.data?.gf !== 'page') return;
    const m = e.data;
    if (m.type === 'go' || (m.type === 'panel' && m.open) || (m.type === 'rest' && m.on)) close();
  }, { signal });

  let finish: (() => void) | undefined;
  log.tabIndex = 0;
  log.onclick = () => finish?.();
  function speak(row: HTMLElement, text: string) {
    if (reduced) { row.textContent = text; log.scrollTop = log.scrollHeight; return; }
    const letters = Array.from(text);
    row.setAttribute('aria-label', text);
    row.className = 'typing';
    row.textContent = '';
    const start = performance.now();
    let frame = 0, count = 0, lastTick = -100;
    const stop = () => {
      cancelAnimationFrame(frame);
      signal.removeEventListener('abort', stop);
      finish = undefined;
      row.className = '';
      row.textContent = text;
      log.scrollTop = log.scrollHeight;
    };
    const write = (now: number) => {
      const next = 1 + Math.floor((now - start) / 19);
      if (next >= letters.length) { stop(); return; }
      if (next > count) {
        row.textContent = letters.slice(0, next).join('');
        if (now - lastTick > 90 && letters[next-1].trim()) { tick(); lastTick = now; }
        count = next;
        log.scrollTop = log.scrollHeight;
      }
      frame = requestAnimationFrame(write);
    };
    signal.addEventListener('abort', stop);
    finish = stop;
    write(start);
  }
  function append(text: string, visitor = false) {
    const row = document.createElement('p');
    row.textContent = text;
    row.className = visitor ? 'visitor' : '';
    if (log.childElementCount >= 24) log.firstElementChild!.remove();
    log.append(row);
    log.scrollTop = log.scrollHeight;
    return row;
  }
  const buttons = dialog.querySelectorAll<HTMLButtonElement>('nav button, form button');
  let busy = false;
  async function send(text: string) {
    if (busy || !text.trim()) return;
    finish?.();
    busy = true;
    buttons.forEach(b => b.disabled = true);
    append(text.trim(), true);
    const line = append('One moment, dear…');
    const answer = await session.ask(text);
    if (signal.aborted) return;
    speak(line, answer ?? 'Would you say that again, dear?');
    log.scrollTop = log.scrollHeight;
    buttons.forEach(b => b.disabled = false);
    busy = false;
  }
  form.onsubmit = e => {
    e.preventDefault();
    if (busy) return;
    void send(input.value);
    input.value = '';
    input.focus();
  };
  dialog.querySelectorAll('nav button').forEach(b => b.addEventListener('click', () => void send(b.textContent!)));
  document.body.append(dialog);
  dialog.showModal();
  speak(append(''), greeting);
  if (window.matchMedia('(pointer: fine)').matches) input.focus();
  const viewport = document.documentElement.classList.contains('framed')
    ? window.parent.visualViewport ?? window.visualViewport : window.visualViewport;
  const fit = () => {
    // Same-origin embedded game: the parent sees the phone keyboard resize.
    const v = viewport;
    dialog.style.setProperty('--available', (v?.height ?? innerHeight) + 'px');
    dialog.style.setProperty('--offset', (v?.offsetTop ?? 0) + 'px');
    dialog.classList.toggle('compact', (v?.height ?? innerHeight) < 345 ||
      ((v?.height ?? innerHeight) < 480 && (v?.height ?? innerHeight) < innerHeight - 80));
    shot = { speaker: iso(speaker.x, speaker.y), top: v?.offsetTop ?? 0,
      bottom: dialog.offsetTop - 22, reduced };
    log.scrollTop = log.scrollHeight;
  };
  fit();
  window.addEventListener('resize', fit, { signal });
  viewport?.addEventListener('resize', fit, { signal });
  viewport?.addEventListener('scroll', fit, { signal });
}
