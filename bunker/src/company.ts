// The company's live figures for the Production Office board, read from Robinhood Chain.
//
// Read only: plain eth_call reads on the public endpoint, no wallet, no transactions, no
// keys. The contracts and the calls are the ones the website's shift terminal uses
// (website/index.html, "Live stats"). It asks every 30 seconds while the tab is showing,
// never waits more than 8 seconds for an answer, and if the chain doesn't answer keeps
// what it had. Nothing in here can throw into the game.

import { framed, onFigures } from './site';

const RPC = 'https://rpc.mainnet.chain.robinhood.com';
const MINE = '0x01AFa96Afccde2039073039B00A9631b74aE7465';
const CAPS = '0xA8614a2307c7Abb82Db0AB5193391deD5Beb6eF9';
const VAULT = '0xc1Ef638D273dA79F3C2A51652eE0Fe3b9F490FEE';      // the vault, the fund's treasury: CAPS it holds are retired
const JACKPOT = '0xFA7ecd27051281fcEF2b7f39be9Af8D3075222E8';
const SPLITTER = '0xF0B86628962695C6cb2d8c4f01e711E3fef3A264';   // the jackpot's share waits here until distributed
const NAMES = '0x0cB8e2872974a8472C138a203F82e6A88A8FC70b';      // Shift Names
const EVERY = 30_000;

export type Company = {
  /** The worker's address, or null when the shift is vacant. */
  worker: string | null;
  /** What to call them: their Shift Name if it's fit to show, else the short address. */
  who: string;
  /** Unix seconds the shift started. */
  since: number;
  /** Shift number: changes when someone new takes it. */
  epoch: number;
  /** The jackpot pot, in dollars (what a hit would pay now). */
  pot: number;
  /** What taking the shift costs, in dollars, falling to nothing over `period` seconds (null: not read). `linear`: it has been seen to fall that way; else it's the last price read. */
  price?: { read: number; init: number; start: number; period: number; linear: boolean } | null;
  /** CAPS retired: burned, plus held by the vault for good. */
  retired: number;
  /** When these were read (ms). */
  at: number;
};

const pad = (a: string) => a.toLowerCase().replace(/^0x/, '').padStart(64, '0');
const call = (id: string, to: string, data: string) => ({ jsonrpc: '2.0', id, method: 'eth_call', params: [{ to, data }, 'latest'] });
const big = (h: unknown) => (typeof h === 'string' && h.length > 2 ? BigInt(h) : null);
const units = (v: bigint | null, d: number) => (v == null ? null : Number(v) / 10 ** d);

async function rpc(batch: object[]): Promise<Record<string, string> | null> {
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 8000);
  try {
    const r = await fetch(RPC, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(batch), signal: ctl.signal });
    if (!r.ok) return null;
    const j = await r.json();
    if (!Array.isArray(j)) return null;
    const out: Record<string, string> = {};
    for (const x of j) if (x && typeof x.result === 'string') out[x.id] = x.result;
    return out;
  } catch { return null; } finally { clearTimeout(timer); }
}

const short = (a: string) => a.slice(0, 6) + '…' + a.slice(-4);
const decode = (hex: string) => new TextDecoder().decode(new Uint8Array((hex.match(/../g) ?? []).map((x) => parseInt(x, 16))));

// Names are typed by strangers: only plain letters, digits and simple punctuation, at
// most 20 characters, and nothing rude (then the address instead).
// Squashed to letters (so "f.u c-k" is caught too), then looked for anywhere in the name;
// a few shorter words only on their own. A false alarm just shows the address.
const RUDE_IN = /fuck|fuk|shit|cunt|nigg|fagg|retard|whore|slut|bitch|asshole|wank|twat|cock|penis|pussy|vagina|porn|rapist|nazi|hitler|dildo|cum(shot|slut)/;
const RUDE_WORD = /\b(ass|arse|sex|rape|dick|tits?|kys|scam|rug|rugpull|xxx|fag)\b/;
export function fitName(raw: string) {
  const s = raw.normalize('NFKC').replace(/[^A-Za-z0-9 .,'!?&_-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20).trim();
  if (!s || !/[A-Za-z0-9]/.test(s)) return '';
  const low = s.toLowerCase(), squashed = low.replace(/[^a-z]/g, '').replace(/0/g, 'o');
  const leet = low.replace(/[01345@$]/g, (c) => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', '@': 'a', $: 's' } as Record<string, string>)[c]);
  if (RUDE_IN.test(squashed) || RUDE_IN.test(leet.replace(/[^a-z]/g, '')) || RUDE_WORD.test(leet)) return '';
  return s;
}

let decay = 0, usdgDec: number | null = null, capsDec: number | null = null, usdg: string | null = null;

/** One reading of everything the board shows, or null if the chain didn't answer. */
export async function readCompany(): Promise<Company | null> {
  const b = [
    call('slot', MINE, '0x1a88bc66'),                       // the shift: epoch, prices, start, worker, message
    call('price', MINE, '0x9d1b464a'),                      // the shift's price now
    call('burn', CAPS, '0x1eedc93c'),                       // CAPS burned
    call('vc', CAPS, '0x70a08231' + pad(VAULT)),            // CAPS held by the vault
    call('pot', JACKPOT, '0x4ba2363a'),                     // the pot
    call('spMine', MINE, '0xe7452fbe' + pad(SPLITTER)),     // the splitter's fees waiting at the mine
    call('spOwed', SPLITTER, '0xe2016d20'),                 // owed to the jackpot already
    call('spBps', SPLITTER, '0xc0395821'),                  // the jackpot's share of the rest
  ];
  if (!decay) b.push(call('decay', MINE, '0xd3b30cd2'));   // seconds it takes to fall to nothing
  if (capsDec == null) b.push(call('dc', CAPS, '0x313ce567'));
  if (!usdg) b.push(call('usdg', MINE, '0xf5b91b7b'));
  else b.push(call('spBal', usdg, '0x70a08231' + pad(SPLITTER)));
  const r = await rpc(b);
  if (!r || !r.slot) return null;
  try {
    if (capsDec == null) capsDec = Number(big(r.dc) ?? 18n);
    if (!usdg && r.usdg) {
      usdg = '0x' + r.usdg.slice(-40);
      const d = await rpc([call('ud', usdg, '0x313ce567'), call('spBal', usdg, '0x70a08231' + pad(SPLITTER))]);
      if (!d) return null;
      usdgDec = Number(big(d.ud) ?? 6n);
      r.spBal = d.spBal;
    }
    // The shift slot: a tuple behind an offset (epoch, initPrice, startTime, ..., miner, message).
    const hx = r.slot.slice(2), w = (i: number) => BigInt('0x' + hx.slice(i * 64, i * 64 + 64));
    const base = Number(w(0)) / 32;
    const epoch = Number(w(base)), since = Number(w(base + 2));
    const miner = '0x' + hx.slice((base + 4) * 64, (base + 5) * 64).slice(24);
    const vacant = /^0x0{40}$/.test(miner);
    // The pot plus the jackpot's share of fees not distributed yet: what a hit pays.
    const owed = big(r.spOwed) ?? 0n, waiting = (big(r.spMine) ?? 0n) + (big(r.spBal) ?? 0n) - owed;
    const share = waiting > 0n ? (waiting * (big(r.spBps) ?? 0n)) / 10000n : 0n;
    const pot = units((big(r.pot) ?? 0n) + owed + share, usdgDec ?? 6) ?? 0;
    const retired = (units(big(r.burn), capsDec) ?? 0) + (units(big(r.vc), capsDec) ?? 0);
    if (r.decay) decay = Number(big(r.decay) ?? 0n);
    const read = units(big(r.price), usdgDec ?? 6), init = units(w(base + 1), usdgDec ?? 6) ?? 0;
    const price = read == null ? null : { read, init, start: since, period: decay, linear: false };
    if (price && decay) {   // (the same test as the website's: only counted down if that matches what was read)
      const guess = falling(price, Date.now());
      price.linear = read === 0 ? guess < init * 0.01 : Math.abs(guess - price.read) / price.read < 0.02 + 2 / decay;
    }
    let who = vacant ? 'VACANT' : short(miner);
    if (!vacant) {
      const n = await rpc([call('name', NAMES, '0xf5c57382' + pad(miner))]);   // nameOf(worker)
      const h = n?.name?.slice(2) ?? '', len = h.length >= 128 ? parseInt(h.slice(64, 128), 16) : 0;
      const name = len ? fitName(decode(h.slice(128, 128 + len * 2))) : '';
      if (name) who = name;
    }
    return { worker: vacant ? null : miner, who, since, epoch, pot, price, retired, at: Date.now() };
  } catch { return null; }
}

/**
 * Read now and every 30 seconds while the page is showing; `on` gets every good reading.
 * Returns a stop function.
 */
export function watchCompany(on: (c: Company) => void): () => void {
  let busy = false, last = 0, stopped = false;
  const tick = async () => {
    if (busy || stopped || document.hidden) return;
    busy = true;
    try { const c = await readCompany(); if (c && !stopped) on(c); } catch { /* keep what we had */ }
    finally { busy = false; last = Date.now(); }
  };
  const id = window.setInterval(tick, EVERY);
  const back = () => { if (!document.hidden && Date.now() - last > EVERY) tick(); };
  document.addEventListener('visibilitychange', back);
  tick();
  return () => { stopped = true; clearInterval(id); document.removeEventListener('visibilitychange', back); };
}

/**
 * The one company feed for the whole game: read from the first room that asks, and kept
 * going (every 30 seconds while the page shows) for as long as the page is open, whatever
 * room he's in. A room listens while it's up; it gets the last reading straight away.
 * Returns the function that stops listening.
 */
const listeners = new Set<(c: Company) => void>();
let lastReading: Company | null = null, feeding = false;
export function companyFeed(on: (c: Company) => void): () => void {
  listeners.add(on);
  if (lastReading) on(lastReading);
  if (!feeding) {
    feeding = true;
    const take = (c: Company) => { lastReading = c; listeners.forEach((l) => l(c)); };
    if (framed) {
      // In the website, the page has read these already: no second set of reads. (If it hasn't after a while, ask the chain.)
      const alone = setTimeout(() => watchCompany(take), 45_000);
      onFigures((c) => { clearTimeout(alone); take({ ...c, who: c.worker ? fitName(c.who) || short(c.worker) : 'VACANT' }); });
    } else watchCompany(take);
  }
  return () => { listeners.delete(on); };
}

const falling = (p: { init: number; start: number; period: number }, now: number) => p.init * Math.min(1, Math.max(0, 1 - (now / 1000 - p.start) / p.period));
/** What the shift costs at that moment, in dollars; null if it isn't known. */
export function shiftPrice(c: Company, now = Date.now()) {
  const p = c.price;
  return !p || !Number.isFinite(p.read) ? null : p.linear && p.period > 0 ? falling(p, now) : p.read;
}

/** The four lines, as the board spells them. */
export function boardLines(c: Company | null, now = Date.now()) {
  if (!c) return ['LINE DOWN', 'LINE DOWN', 'LINE DOWN', 'LINE DOWN'];
  const mins = c.worker ? Math.max(0, Math.floor((now / 1000 - c.since) / 60)) : 0;
  const money = (v: number) => '$' + (v >= 100 ? Math.round(v).toLocaleString('en-US') : v.toFixed(2)), price = shiftPrice(c, now);
  return [c.who.toUpperCase(), c.worker ? `${mins} MIN` : '—', money(c.pot), price == null ? '-' : money(price)];
}
export const LABELS = ['ON SHIFT NOW', 'TIME ON SHIFT', 'JACKPOT POT', 'SHIFT PRICE'];
