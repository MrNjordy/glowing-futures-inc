import type { Employee } from './employee';
import { framed } from './site';

// The creator's line to the wallet. The game never holds one: the page round it (website/bunker-entrance.js) checks a
// name, asks the wallet for a free signature that keeps the employee with it, and for the transaction that reserves the
// name. Opened on its own there's no page round it, and an employee is only saved in the browser.

/** The rule of the Shift Names contract. */
export const NAME_MAX = 20;
export const allowedName = (name: string) => name.length <= NAME_MAX && /^[A-Za-z0-9._-]+( [A-Za-z0-9._-]+)*$/.test(name);

export type Wallet = { address: string; short: string; name: string };
/** `ok`: free. `mine`: already theirs. */
export type NameState = 'ok' | 'mine' | 'taken' | 'bad' | 'unknown';
export type Outcome = { ok: boolean; words: string };

type Hear = { wallet: (w: Wallet | null) => void; name: (name: string, state: NameState) => void; step: (words: string) => void; saved: (o: Outcome) => void };

export function setupWallet(hear: Hear) {
  const tell = (m: object) => { if (framed) window.parent.postMessage({ gf: 'game', ...m }, location.origin); };
  window.addEventListener('message', (e) => {
    if (e.origin !== location.origin || e.source !== window.parent || e.data?.gf !== 'page') return;
    const m = e.data;
    if (m.type === 'wallet') hear.wallet(m.wallet as Wallet | null);
    else if (m.type === 'name') hear.name(String(m.name), m.state as NameState);
    else if (m.type === 'saving') hear.step(String(m.words));
    else if (m.type === 'saved') hear.saved({ ok: !!m.ok, words: String(m.words) });
  });
  tell({ type: 'creator' });
  return {
    connect: () => tell({ type: 'connect' }),
    check: (name: string) => tell({ type: 'name-check', name }),
    save: (employee: Employee) => tell({ type: 'employee-save', employee }),
  };
}
