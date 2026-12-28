// So that one computer can't keep everybody out: how much may come from one internet address. In memory alone and never in a
// log, and by the time it gets here an address is a code that means nothing after the next start. A family behind one address
// goes well under all of these. Places and lines have a limit each of their own, in the gateway.

/** What each may be asked: at once, and then one more every so many ms. */
export const RATES = {
  ask: [60, 1_000],                        // anything about signing in or getting a ticket
  sign: [20, 10_000],                      // a text to sign, and what comes back: two for each time somebody signs in
  line: [30, 2_000],                       // a new connection. A page whose line went tries every few seconds
  forged: [5, 120_000],                    // signatures that weren't his. Each one costs a question to the chain
} as const;
const AT_ONCE = 2;                         // signatures being looked at, from one address: the others wait for nobody
const MOST = 20_000;                       // addresses in mind at once
export type Rate = keyof typeof RATES;

/** The networks an address belongs to, the nearest first. A home gets a whole block of the newer kind (IPv6): all of it counts as
 * one, and a block of blocks, which anybody can rent, may have twice as much together. */
export function networks(ip: string): string[] {
  const old = /(?:^|:)(\d{1,3}(?:\.\d{1,3}){3})$/.exec(ip);
  if (old) return [old[1]];
  const [head, tail] = ip.toLowerCase().split('%')[0].split('::'), a = head ? head.split(':') : [], b = tail ? tail.split(':') : [];
  const all = [...a, ...Array<string>(Math.max(0, 8 - a.length - b.length)).fill('0'), ...b].map((x) => (parseInt(x, 16) || 0).toString(16));
  return [all.slice(0, 4).join(':') + '/64', all.slice(0, 3).join(':') + '/48'];
}

export class Limits {
  #buckets = new Map<string, { left: number; at: number }>();
  #checking = new Map<string, number>();
  constructor(private now: () => number) {}

  /** Whether they may, now: and then it counts. `from`: networks, the nearest first. */
  may(from: readonly string[], what: Rate) {
    const all = from.map((net, i) => this.#at(net, i, what));
    if (all.some((b) => b.left < 1)) return false;
    for (const b of all) b.left--;
    return true;
  }
  /** The same, without counting it. */
  could(from: readonly string[], what: Rate) { return from.every((net, i) => this.#at(net, i, what).left >= 1); }

  #at(net: string, i: number, what: Rate) {
    const [burst, each] = RATES[what], most = burst * 2 ** i, name = `${what} ${net}`, now = this.now(), known = this.#buckets.get(name);
    const b = { left: known ? Math.min(most, known.left + (2 ** i * (now - known.at)) / each) : most, at: now };
    this.#buckets.delete(name); this.#buckets.set(name, b); // (the last one asked for at the end)
    if (this.#buckets.size > MOST) for (const old of this.#buckets.keys()) { this.#buckets.delete(old); if (this.#buckets.size <= MOST * 0.9) break; }
    return b;
  }

  /** While a signature of theirs is looked at. Undefined: not now. `work` says whether it was somebody else's. */
  async check<T>(from: readonly string[], work: () => Promise<T>, forged: (got: T) => boolean): Promise<T | undefined> {
    if (from.some((net, i) => (this.#checking.get(net) ?? 0) >= AT_ONCE * 2 ** i) || !this.could(from, 'forged')) return undefined;
    for (const net of from) this.#checking.set(net, (this.#checking.get(net) ?? 0) + 1);
    try {
      const got = await work();
      if (forged(got)) this.may(from, 'forged');
      return got;
    } finally { for (const net of from) { const n = this.#checking.get(net)! - 1; if (n) this.#checking.set(net, n); else this.#checking.delete(net); } }
  }
}
