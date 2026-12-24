import type { Press, Words } from './notice';

// The way into the shared bunker: signed in with a wallet, or as a visitor. This page asks nothing of the wallet and never sees the
// pass (a cookie no script can read). It does hear which wallet its own browser is signed in with (`/pass`), only to tell the website:
// it goes nowhere else, and to nobody else. The website round it asks for the signature and says how that went
// (website/bunker-entrance.js, "signing in"). The words are approved: change none without asking.

/** `pretend`: this server has made-up employees only, and no door. `unknown`: it can't be reached. */
export type Pass = { is: 'in'; wallet: string } | { is: 'out' | 'pretend' | 'unknown' };
export async function passNow(): Promise<Pass> {
  try {
    const r = await fetch('/pass', { method: 'POST', body: '{}', signal: AbortSignal.timeout(4000) });
    if (r.status === 404 || r.status === 405) return { is: 'pretend' };
    if (!r.ok) return { is: 'unknown' };
    const said = (await r.json()) as { in: boolean; wallet?: string };
    return said.in && said.wallet ? { is: 'in', wallet: said.wallet } : { is: 'out' };
  } catch { return { is: 'unknown' }; }
}

/** The server knows nobody by this browser's pass: it ran out, or was given up, or he has been forgotten. */
export class Nobody extends Error {}

const WELCOME = "Welcome to the shared bunker. Sign in with your wallet and you'll be remembered. It's gasless. Visitors are forgotten when they leave.";
const SIGN = { id: 'sign', text: 'Sign in' } as const, LOOK = { id: 'look', text: 'Look around' } as const, KEEP = { id: 'keep', text: 'What we keep' } as const;
export const doorWords = (text = WELCOME, waiting = false): Words => ({ text, buttons: waiting ? [LOOK] : [SIGN, LOOK, KEEP] });

export type Signing = { type: 'signing'; text: string; waiting: boolean } | { type: 'entered' };
/** Stands at the door until he has chosen. (`sign` and `keep` are the website's to answer.) */
export function door(show: (w?: Words) => void, hear: { press(f: (p: Press) => void): void; signing(f: (s: Signing) => void): void }, text?: string) {
  return new Promise<'own' | 'visitor'>((ok) => {
    show(doorWords(text));
    hear.press((p) => { if (p === 'look') ok('visitor'); });
    hear.signing((s) => { if (s.type === 'entered') ok('own'); else show(doorWords(s.text, s.waiting)); });
  });
}
