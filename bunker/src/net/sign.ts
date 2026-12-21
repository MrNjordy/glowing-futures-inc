import type { Phase } from './session';

// What the page says about the line to the shared bunker, over the game.

const WORDS: Partial<Record<Phase, [string, string?]>> = {
  down: ['The line to Management is down. Please hold.'],
  taken: ['You are already on shift in another tab.', 'Continue here'],
  replaced: ['Your shift continues in another tab.', 'Continue here'],
  version: ['Management has updated this page. Please reload.', 'Reload'],
};
const RESTORED = 'Connection restored. Please report to the Lobby.';

export function setupSign(pressed: (p: Phase) => void) {
  const el = document.createElement('div'), words = document.createElement('span'), button = document.createElement('button');
  let now: Phase = 'joining', timer = 0;
  el.id = 'line'; el.setAttribute('role', 'status'); el.hidden = true;
  // (On a phone it leaves the round buttons free: the map can still be read.)
  el.style.cssText = 'position:fixed;left:50%;top:calc(84px + env(safe-area-inset-top));transform:translateX(-50%);z-index:30;width:max-content;max-width:min(440px,calc(100vw - 140px));box-sizing:border-box;padding:12px 18px;'
    + 'background:#12302c;color:#efe6cf;border:2px solid #f0a83a;box-shadow:0 0 0 2px #050a09,0 8px 30px #000a;font:17px/1.4 "Pixelify Sans",monospace;text-align:center;text-wrap:balance';
  button.type = 'button';
  button.style.cssText = 'display:block;margin:10px auto 0;padding:6px 16px;min-height:44px;font:600 16px "Pixelify Sans",monospace;color:#12302c;background:#efe6cf;border:2px solid #f0a83a;cursor:pointer';
  button.addEventListener('click', () => pressed(now));
  el.append(words, button);
  document.body.append(el);
  const show = (text?: string, press?: string) => {
    clearTimeout(timer);
    // `display` too: an element with a style of its own ignores `hidden` otherwise.
    el.hidden = !text; words.textContent = text ?? ''; button.textContent = press ?? ''; button.style.display = press ? 'block' : 'none';
  };
  return {
    phase(p: Phase) { now = p; show(...(WORDS[p] ?? [])); },
    restored() { show(RESTORED); timer = window.setTimeout(() => show(), 6000); },
    /** No frame for a moment, though the line hasn't closed. */
    quiet(on: boolean) { if (now === 'here') show(on ? WORDS.down![0] : undefined); },
  };
}
