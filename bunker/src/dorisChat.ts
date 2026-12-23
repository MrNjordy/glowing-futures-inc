import type { BunkerScene } from './BunkerScene';
import { conversation } from './dorisConversation';
import { audio, environment } from './sound';
import { iso } from './iso';
import type { Now, Talk } from './net/talk';
import { shared } from './net/seam';
import './dorisChat.css';

type Point = { x: number; y: number };
type Shot = { speaker: Point; top: number; bottom: number; reduced: boolean };
let active: BunkerScene | undefined;
let shot: Shot | undefined;
// Called once per visible scene frame, including before a conversation is granted.
export function chatShot(scene: BunkerScene) {
  if (shared && !scene.hud.hidden && !scene.life.aborted) deskNotice(scene, shared.doris);
  return active === scene ? shot : undefined;
}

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
  if (active || shared?.doris.held || !dialog.showModal || scene.hud.hidden || scene.life.aborted) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // In the shared bunker she's the server's: that conversation, or none at all.
  let lastAnswer: string | undefined;
  const theirs = shared?.chat(() => {
    const n = shared?.doris.now;
    // A final reply can be followed by a close without its own line.
    if (n?.at === 'none' && n.why === 'no' && !n.line && lastAnswer) finalWords.set(n, lastAnswer);
    close();
  });
  if (shared && !theirs) return;
  const session = theirs ?? conversation(scene.game);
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
    if (theirs) retryQuestion = undefined;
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
  dialog.oncancel = e => {
    if (shared?.doris.held) e.preventDefault();
    else close();
  };
  dialog.querySelector('button')!.onclick = () => { if (!shared?.doris.held) close(); };
  // Phaser captures movement keys at window level, including ordinary letters.
  window.addEventListener('keydown', e => {
    if (notice && e.target instanceof Node && notice.contains(e.target)) return;
    e.stopImmediatePropagation();
    if (shared?.doris.held) { e.preventDefault(); return; }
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
  async function send(text: string, retry = false) {
    if (busy || !text.trim() || shared?.doris.held) return;
    const n = shared?.doris.now;
    if (n && (n.at !== 'talking' || (n.quiet !== undefined && !retry))) return;
    finish?.();
    busy = true;
    buttons.forEach(b => b.disabled = true);
    if (!retry) append(text.trim(), true);
    const line = append(theirs ? 'One moment…' : 'One moment, dear…');
    const answer = await session.ask(text);
    if (theirs && answer) lastAnswer = answer;
    if (signal.aborted) return;
    if (theirs && answer === undefined) line.remove();
    else speak(line, answer ?? 'Would you say that again, dear?');
    log.scrollTop = log.scrollHeight;
    buttons.forEach(b => b.disabled = false);
    busy = false;
  }
  if (theirs) retryQuestion = text => void send(text, true);
  form.onsubmit = e => {
    e.preventDefault();
    if (busy || shared?.doris.held || (shared?.doris.now.at === 'talking' && shared.doris.now.quiet !== undefined)) return;
    void send(input.value);
    input.value = '';
    input.focus();
  };
  dialog.querySelectorAll('nav button').forEach(b => b.addEventListener('click', () => void send(b.textContent!)));
  document.body.append(dialog);
  dialog.showModal();
  if (!theirs || greeting) speak(append(''), greeting);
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

// A private slip over the desk. Leave the conversation mounted behind it during a
// short interruption so focus, the draft and the outstanding question survive.
const finalWords = new WeakMap<Now, string>();
let notice: HTMLDialogElement | undefined;
let retryQuestion: ((question: string) => void) | undefined;
let previous: Now | undefined;
let holding = false;
let countdown: HTMLElement | undefined;

function deskNotice(scene: BunkerScene, talk: Talk) {
  const n = talk.now;
  const remaining = () => n.at === 'offered' ? Math.max(0, Math.ceil((n.until - performance.now()) / 1000)) : 0;
  if (previous === n && holding === talk.held) {
    if (countdown) {
      const seconds = remaining();
      if (countdown.textContent !== seconds + ' s') countdown.textContent = seconds + ' s';
      if (!seconds) notice?.querySelectorAll('button').forEach(b => b.disabled = true);
    }
    return;
  }
  notice?.close();
  notice?.remove();
  notice = countdown = undefined;
  previous = n;
  holding = talk.held;
  let message: string, primary: [string, () => void] | undefined, dismiss: [string, () => void] | undefined;
  if (holding) message = 'The line to Management is down. Please hold.';
  else if (n.at === 'waiting') {
    const place = n.place === 1 ? 'You’re first in line.' : 'Your place in line is ' + n.place + '.';
    message = (n.line || 'Doris is busy.') + ' ' + place;
    dismiss = ['Leave line', () => talk.leave()];
  } else if (n.at === 'offered') {
    message = n.answered ? 'One moment…' : n.kind === 'back' ? 'Have you got a minute?' : 'Doris is free. Talk now?';
    if (!n.answered) {
      primary = ['Talk now', () => talk.accept()];
      dismiss = ['Pass', () => talk.pass()];
    }
  } else if (n.at === 'talking' && n.quiet !== undefined) {
    const question = n.quiet;
    message = 'The line went quiet. Try again?';
    primary = ['Retry', () => retryQuestion?.(question)];
    dismiss = ['Done', () => talk.end()];
  } else if (n.at === 'none' && n.why) {
    const end = {
      done: '', lost: '', idle: 'The conversation ended while you were away.',
      elsewhere: 'You’ve left reception.', expired: 'Your turn has passed.',
      later: 'Please come back later.', no: '', turn: 'Time for the next person.',
      busy: 'Doris is busy.', 'too-far': 'Step a little closer to Doris.', late: 'No answer. Please try again.',
    };
    message = n.line || finalWords.get(n) || end[n.why];
    if (!message) return;
    dismiss = ['Done', () => { slip.close(); slip.remove(); notice = undefined; }];
  } else return;

  const slip = notice = document.createElement('dialog');
  slip.className = 'overlay morale desk-note';
  slip.setAttribute('aria-label', 'Doris Atwell');
  slip.innerHTML = '<header><div class="plate"><strong>Doris Atwell</strong><span>DIRECTOR OF MORALE</span></div></header>' +
    '<section role="status" tabindex="0"></section><footer></footer>';
  const body = slip.querySelector('section')!, foot = slip.querySelector('footer')!;
  body.textContent = message;
  if (n.at === 'offered' && primary) {
    countdown = document.createElement('time');
    countdown.textContent = remaining() + ' s';
    foot.append(countdown);
  }
  const run = (action?: () => void) => {
    if (notice === slip && !talk.held && talk.now === n && (n.at !== 'offered' || remaining())) action?.();
  };
  for (const item of [primary, dismiss]) {
    if (!item) continue;
    const button = document.createElement('button');
    button.textContent = item[0];
    button.onclick = () => run(item[1]);
    foot.append(button);
  }
  slip.oncancel = e => { e.preventDefault(); run(dismiss?.[1]); };
  slip.onkeydown = e => {
    e.stopPropagation();
    if (e.key === 'Escape') { e.preventDefault(); run(dismiss?.[1]); }
  };
  const life = new AbortController();
  const clear = () => {
    life.abort();
    scene.sys.events.off('sleep', clear);
    if (notice === slip) {
      notice = countdown = undefined;
      if (n.at !== 'none') previous = undefined;
      slip.close();
      slip.remove();
    }
  };
  slip.onclose = clear;
  scene.sys.events.once('sleep', clear);
  scene.life.addEventListener('abort', clear, { signal: life.signal });
  const v = document.documentElement.classList.contains('framed') ? window.parent.visualViewport : window.visualViewport;
  const fit = () => {
    slip.style.setProperty('--available', (v?.height ?? innerHeight) + 'px');
    slip.style.setProperty('--offset', (v?.offsetTop ?? 0) + 'px');
  };
  fit();
  v?.addEventListener('resize', fit, { signal: life.signal });
  v?.addEventListener('scroll', fit, { signal: life.signal });
  document.body.append(slip);
  slip.showModal();
  (foot.querySelector('button') ?? body).focus();
  scene.input.keyboard?.resetKeys();
}
