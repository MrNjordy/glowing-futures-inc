// What a page may ask of the way in with a wallet, and the answers: the same wherever the server is. Who may ask at all, and
// how the cookie is sent, is for whoever carries this (node.ts, cloud/world.ts).
import type { Gateway } from './gateway';
import { walletFrom, type WalletTickets } from './wallets';

export const MOST = 16_384;                // bytes: a smart wallet's signature can be long
/** What may be asked, and with exactly which words. `?`: may be left out. */
export const ASKS: Record<string, string> = { '/pass': 'clear?', '/challenge': 'wallet for', '/sign-in': 'token signature', '/sign-out': 'wallet', '/forget': 'token signature', '/ticket': 'visitor?' };

export function fields(body: string, names: string): Record<string, unknown> | undefined {
  try {
    const m = JSON.parse(body || '{}'), all = names.split(' ').filter(Boolean);
    if (!m || typeof m !== 'object' || Array.isArray(m)) return undefined;
    if (Object.keys(m).some((k) => !all.includes(k) && !all.includes(k + '?'))) return undefined;
    return all.every((k) => k.endsWith('?') || typeof m[k] === 'string') ? m : undefined;
  } catch { return undefined; }
}
export const cookie = (name: string, header: string | null | undefined) => (header ?? '').split(/; */).find((c) => c.startsWith(name + '='))?.slice(name.length + 1) || undefined;

export type Answer = [code: number, body: object, cookie?: string];
const CODES = { late: 410, unsure: 503, forged: 401, other: 409 } as const;
/** `site`: this server's own address, as it was asked for: checked before. The third part is the cookie to set, '' to take it away. */
export async function answer(tickets: WalletTickets, gateway: Pick<Gateway, 'erase'>, path: string, m: Record<string, unknown>, site: string, pass: string | undefined): Promise<Answer> {
  if (path === '/pass') {
    const wallet = pass === undefined ? undefined : tickets.wallet(pass); // back to the browser that holds it, and nobody else
    if (m.clear !== undefined && m.clear !== true) return [400, {}];
    if (wallet) return [200, { in: true, wallet }];
    return m.clear && pass !== undefined ? [200, { in: false }, ''] : [200, { in: false }]; // (`clear`: one that is good for nothing goes)
  }
  if (path === '/ticket') {
    if (m.visitor !== undefined && m.visitor !== true) return [400, {}];
    const ticket = m.visitor ? await tickets.issue() : pass === undefined ? undefined : await tickets.issue(pass);
    // (Whose it is, to the browser that holds the pass: another tab may have changed it since the page last asked.)
    return ticket ? [200, m.visitor ? ticket : { ...ticket, wallet: tickets.wallet(pass!) }] : [401, { why: 'nobody' }];
  }
  if (path === '/sign-out') {
    const expected = walletFrom(m.wallet);
    if (!expected) return [400, {}];
    if (!pass || tickets.wallet(pass) !== expected) return [409, { why: 'other' }];
    await tickets.signOut(pass);
    return [200, {}]; // Never overwrite a newer cookie in a late response.
  }
  if (path === '/challenge') {
    const wallet = walletFrom(m.wallet);
    return wallet && (m.for === 'in' || m.for === 'forget') ? [200, tickets.challenge(wallet, m.for, site)] : [400, {}];
  }
  const token = String(m.token), signature = String(m.signature);
  if (!/^0x([0-9a-f]{2}){64,6000}$/i.test(signature)) return [401, { why: 'forged' }];
  if (path === '/sign-in') {
    const got = await tickets.signIn(token, signature, site, pass);
    return 'why' in got ? [CODES[got.why], got] : [200, { wallet: got.wallet }, got.pass];
  }
  const got = await tickets.forget(token, signature, site, (key) => gateway.erase(key), pass);
  // Nothing about the cookie: another tab may have been given a new one meanwhile. The old one is worth nothing any more.
  return got === true ? [200, {}] : [CODES[got.why], got];
}
