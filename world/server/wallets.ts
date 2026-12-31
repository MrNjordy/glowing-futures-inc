// Signing in with one's own wallet: a text to sign (EIP-4361, which wallets know and check the address of), once, for one
// purpose, on one site; and then a pass for that browser, good for a week. Behind the same `Tickets` as the pretend sign-in.
// Nothing of Node's is used here, and no wallet leaves it: not to the world, not to the log.
//
// What anybody can ask for without a signature costs no memory here, so asking without end pushes nobody else out: a
// text to sign, and a visitor's ticket, carry their own seal and are only noted once they have been used. The seal's
// key is new each time the server starts, so nothing used before a restart can be used after it.
import { proper } from '../core/homes';
import type { Look } from '../protocol';
import { UNIFORM, VISITOR, type Identity, type Secrets, type Tickets } from './tickets';

export const PASS = 7 * 86_400_000;      // ms a browser stays signed in
export const SIGNING = 10 * 60_000;      // ms to sign: a phone goes to another app and back for it
const TICKET = 60_000;                   // ms to come in with a ticket
const EACH = 4;                          // unused tickets of one employee
const CHAIN = 4663;
export const CHECKS = { atOnce: 8, burst: 20, second: 5, wait: 8000 }; // signatures looked at: at once, saved up, a second; ms for one
const LOOKUP = 1500, FRESH = 5000;       // ms to wait for the employee a wallet keeps, and to go by the same answer

export type Purpose = 'in' | 'forget';
/** `late`: used, too old, or not ours. `unsure`: it couldn't be looked at now. `forged`: not signed by that wallet.
 * `other`: this browser is signed in with another wallet than the one to be forgotten. */
export type Why = 'late' | 'unsure' | 'forged' | 'other';
/** What is kept of who is who: accounts.ts. */
export interface Book {
  of(wallet: string): string | undefined; has(key: string): boolean; open(wallet: string): string;
  /** Both may take a moment, where what is kept beside the world isn't at hand. */
  admit(key: string, hash: string, until: number, now: number): void | Promise<void>;
  pass(hash: string, wallet: string, now: number): string | undefined; end(hash: string): void | Promise<void>;
}
export type Options = {
  book: Book; secrets: Secrets;
  /** A seal in hexadecimal, with a key nobody else has and that is new at each start. */
  seal(text: string): string;
  /** Steady milliseconds, and the calendar. */
  now(): number; utc(): number;
  later(f: () => void, ms: number): unknown;
  /** keccak-256 in hexadecimal, and whether that wallet signed that text (null: it can't be said now): the site's own, website/_worker.js. */
  keccak(bytes: Uint8Array): string;
  signed(wallet: string, text: string, signature: string): Promise<boolean | null>;
  /** The employee kept with a wallet: how they look, and what they're called. Undefined: none, or it can't be read now. */
  kept(wallet: string): Promise<Employee | undefined | null>;
};
export type Employee = { traits: Look; name?: string };

const SAYS: Record<Purpose, string> = {
  in: 'Sign in to the shared bunker. This is gasless and sends no transaction.',
  forget: 'Forget me in the shared bunker, for good. This is gasless and sends no transaction.',
};
const WALLET = /^0x[0-9a-f]{40}$/;
export const walletFrom = (v: unknown) => { const w = typeof v === 'string' ? v.toLowerCase() : ''; return WALLET.test(w) ? w : undefined; };

export class WalletTickets implements Tickets {
  #out = new Map<string, { who: Identity; until: number; pass: string }>(); // (each only as good as the pass it was given for)
  #used = new Map<string, number>();            // seals that have been used, until they would have run out
  #visitors = new Map<string, number>();
  #checking = new Set<string>();
  #tokens = CHECKS.burst; #filledAt: number;
  #looks = new Map<string, Promise<Employee | undefined>>();
  #going = new Set<string>();                   // being erased: nobody comes in as them any more
  constructor(private o: Options) { this.#filledAt = o.now(); }

  // ---------- a text to sign ----------

  /** `site`: the address this was asked at, as the server knows it. */
  challenge(wallet: string, purpose: Purpose, site: string) {
    const at = this.o.utc(), nonce = this.o.seal('nonce ' + this.o.secrets.make()).slice(0, 32);
    return { token: [purpose, wallet, at, nonce, this.#seal(purpose, wallet, at, nonce, site, this.#about(purpose, wallet))].join('.'), text: this.#text(wallet, purpose, at, nonce, site) };
  }
  /** To be forgotten is about whoever that wallet is as it is asked for, or about nobody: never about somebody who came since. */
  #about(purpose: Purpose, wallet: string) { return (purpose === 'forget' && this.o.book.of(wallet)) || ''; }
  #seal(...parts: (string | number)[]) { return this.o.seal('challenge ' + JSON.stringify(parts)); }
  #text(wallet: string, purpose: Purpose, at: number, nonce: string, site: string) {
    const { host } = split(site), time = (ms: number) => new Date(ms).toISOString();
    return `${host} wants you to sign in with your Ethereum account:\n${this.#proper(wallet)}\n\n${SAYS[purpose]}\n\n`
      + `URI: ${site}\nVersion: 1\nChain ID: ${CHAIN}\nNonce: ${nonce}\nIssued At: ${time(at)}\nExpiration Time: ${time(at + SIGNING)}`;
  }
  /** With the capitals that let a wallet see a typing mistake (EIP-55). */
  #proper(wallet: string) {
    const plain = wallet.slice(2), hash = this.o.keccak(Uint8Array.from(plain, (c) => c.charCodeAt(0)));
    return '0x' + [...plain].map((c, i) => (parseInt(hash[i], 16) > 7 ? c.toUpperCase() : c)).join('');
  }

  /** The wallet that signed it, for this and on this site. Good once. */
  async #signer(token: string, signature: string, purpose: Purpose, site: string): Promise<{ wallet: string } | { why: Why }> {
    const m = /^(in|forget)\.(0x[0-9a-f]{40})\.(\d{1,15})\.([0-9a-f]{32})\.([0-9a-f]{64})$/.exec(token), { secrets, now, utc } = this.o;
    if (!m || m[1] !== purpose) return { why: 'late' };
    const [, , wallet, issued, nonce, seal] = m, at = Number(issued), about = this.#about(purpose, wallet), over = () => utc() >= at + SIGNING || utc() < at - 1000;
    if (secrets.hash(seal) !== secrets.hash(this.#seal(purpose, wallet, at, nonce, site, about)) || over() || this.#used.has(seal)) return { why: 'late' };
    // Each is a sum to work out, and for a smart wallet a question to the chain, so there's a limit for everybody together. Whoever is signed in already asks none.
    this.#tokens = Math.min(CHECKS.burst, this.#tokens + ((now() - this.#filledAt) * CHECKS.second) / 1000); this.#filledAt = now();
    if (this.#checking.has(seal) || this.#checking.size >= CHECKS.atOnce || this.#tokens < 1) return { why: 'unsure' };
    this.#tokens--; this.#checking.add(seal);
    try {
      const said = await within(this.o.signed(wallet, this.#text(wallet, purpose, at, nonce, site), signature), CHECKS.wait, this.o.later).catch(() => null);
      if (said !== true) return { why: said === false ? 'forged' : 'unsure' };
      if (over() || this.#about(purpose, wallet) !== about) return { why: 'late' };
      for (const [old, until] of this.#used) if (utc() >= until) this.#used.delete(old);
      this.#used.set(seal, at + SIGNING);
      return { wallet };
    } finally { this.#checking.delete(seal); }
  }

  // ---------- signed in ----------

  /** A pass for this browser, instead of the one it had. */
  async signIn(token: string, signature: string, site: string, before?: string): Promise<{ pass: string; wallet: string } | { why: Why }> {
    const by = await this.#signer(token, signature, 'in', site);
    if ('why' in by) return by;
    const { book, secrets, utc } = this.o, key = book.open(by.wallet);
    if (this.#going.has(key)) return { why: 'unsure' };
    const secret = secrets.make();
    if (before) await this.signOut(before);
    // (Erased while that took a moment: there is nobody to sign in as any more.)
    if (this.#going.has(key) || !book.has(key)) return { why: 'unsure' };
    await book.admit(key, secrets.hash(secret), utc() + PASS, utc());
    return { pass: `${secret}.${by.wallet}`, wallet: by.wallet };
  }
  /** Whose pass it is. It holds the wallet itself, which is kept nowhere else. */
  #who(pass: string) {
    const [secret, wallet, more] = pass.split('.');
    if (more !== undefined || !walletFrom(wallet)) return undefined;
    const key = this.o.book.pass(this.o.secrets.hash(secret), wallet, this.o.utc());
    return key === undefined || this.#going.has(key) ? undefined : { key, wallet };
  }
  wallet(pass: string) { return this.#who(pass)?.wallet; }
  known(pass: string) { return !!this.#who(pass); }
  /** A secret for a place, or for a spot in the queue, is no pass: signed out since, or in as another, it opens nothing. */
  still(who: Identity, pass?: string) { return !who.permanent || (pass !== undefined && this.#who(pass)?.key === who.key); }
  signOut(pass: string) { return this.o.book.end(this.o.secrets.hash(pass.split('.')[0])); }

  /** For good, by a signature for just that. `erase`: from the world and everything kept beside it. `pass`: this browser's. Whoever is
   * signed in here is the only one it can be about: another wallet that happens to be connected is somebody else. */
  async forget(token: string, signature: string, site: string, erase: (key: string) => Promise<boolean>, pass?: string): Promise<true | { why: Why }> {
    const here = pass === undefined ? undefined : this.wallet(pass);
    if (here !== undefined && here !== token.split('.')[1]) return { why: 'other' };
    const by = await this.#signer(token, signature, 'forget', site);
    if ('why' in by) return by;
    if (here !== undefined && this.wallet(pass!) !== here) return { why: 'other' }; // signed out meanwhile, or in as another: in another tab
    const key = this.o.book.of(by.wallet);
    if (key === undefined) return true; // nothing is kept of them
    if (this.#going.has(key)) return { why: 'unsure' };
    this.#going.add(key);
    try {
      for (const [hash, t] of this.#out) if (t.who.key === key) this.#out.delete(hash);
      this.#looks.delete(key);
      // (By then the account has gone with the rest: see `strike`.)
      return (await erase(key)) && !this.o.book.has(key) ? true : { why: 'unsure' };
    } finally { this.#going.delete(key); }
  }

  // ---------- tickets ----------

  /** With a pass: that employee, or undefined if it is nobody's (any more). Without: a visitor, for this visit only. */
  async issue(pass?: string) {
    const { secrets, now } = this.o;
    if (pass === undefined) {
      const until = Math.ceil(now() + TICKET), body = `v-${until}-${this.o.seal('visitor ' + secrets.make()).slice(0, 32)}`;
      return { ticket: `${body}-${this.o.seal(body)}`, permanent: false, look: { ...UNIFORM } };
    }
    const found = this.#who(pass);
    if (!found) return undefined;
    const { key, wallet } = found, { traits: look, name } = (await this.#look(key, wallet)) ?? {};
    if (!this.#who(pass)) return undefined; // meanwhile signed out, or erased
    const who: Identity = { key, permanent: true, look: look ?? UNIFORM, ...(look && { kept: true }), ...(proper(name) && { name }) }, ticket = secrets.make();
    for (const [hash, t] of this.#out) if (now() >= t.until) this.#out.delete(hash);
    const mine = [...this.#out].filter(([, t]) => t.who.key === key);
    for (const [hash] of mine.slice(0, Math.max(0, mine.length + 1 - EACH))) this.#out.delete(hash);
    this.#out.set(secrets.hash(ticket), { who, until: now() + TICKET, pass });
    return { ticket, permanent: true, look: { ...who.look } };
  }
  /** As the wallet keeps it now: asked once for everything that comes in the same few seconds. */
  #look(key: string, wallet: string) {
    let look = this.#looks.get(key);
    if (!look) {
      look = within(this.o.kept(wallet), LOOKUP, this.o.later).then((l) => l ?? undefined, () => undefined);
      this.#looks.set(key, look);
      this.o.later(() => { if (this.#looks.get(key) === look) this.#looks.delete(key); }, FRESH);
    }
    return look;
  }

  redeem(ticket: string): Identity | undefined {
    const { secrets, now } = this.o, m = /^(v-(\d{1,15})-[0-9a-f]{32})-([0-9a-f]{64})$/.exec(ticket);
    if (m) {
      const [, body, until, seal] = m;
      if (secrets.hash(seal) !== secrets.hash(this.o.seal(body)) || now() >= Number(until) || this.#visitors.has(seal)) return undefined;
      for (const [old, end] of this.#visitors) { if (now() < end) break; this.#visitors.delete(old); }
      this.#visitors.set(seal, now() + TICKET);
      return { key: VISITOR + secrets.hash(ticket), permanent: false, look: { ...UNIFORM } };
    }
    const hash = secrets.hash(ticket), t = this.#out.get(hash);
    this.#out.delete(hash);
    return t && now() < t.until && this.#who(t.pass)?.key === t.who.key ? t.who : undefined;
  }
  /** How much is remembered of what was asked, for the tests. */
  get held() { return this.#out.size + this.#used.size + this.#visitors.size + this.#checking.size + this.#looks.size; }
}

const split = (site: string) => ({ host: site.replace(/^https?:\/\//, '') });
/** Null if it takes longer than that. */
function within<T>(work: Promise<T>, ms: number, later: Options['later']) {
  return new Promise<T | null>((ok, no) => { later(() => ok(null), ms); work.then(ok, no); });
}
