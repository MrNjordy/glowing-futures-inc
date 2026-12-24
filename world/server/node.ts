// The gateway on this machine: one address for the page, the way in and the socket. For
// trying things out only: it answers to this machine alone. People sign in with their own
// wallet, or, for the tests, as made-up employees (`mock`).
import { createHash, createHmac, randomBytes, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { createServer, type Request, type Response } from 'node:http';
import { basename, dirname, extname, join, resolve, sep } from 'node:path';
import { rules } from '../character/doris';
import { internal, World, type LogEntry } from '../core/world';
import { Erased } from './erased';
import { Gateway, LIMITS, type Entry, type Wire } from './gateway';
import { ownLines } from './lines';
import { openFile, SqliteStore } from './sqlite';
import { Accounts } from './accounts';
import { MockTickets, remembered, type Secrets } from './tickets';
import { PASS, walletFrom, WalletTickets, type Options as Signing } from './wallets';

const HOST = '127.0.0.1';                  // not a setting
const EVERY = 100;                         // ms between passes
const MARK = 'local-';                     // how a world made here is called, so no other is ever opened
const TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };

/** What is used of `ws`. Handed in, so only what starts this needs it installed. */
type Socket = {
  readonly bufferedAmount: number;
  send(text: string): void; ping(): void; close(code: number, why: string): void; terminate(): void;
  on(event: 'message', heard: (data: { toString(): string }, binary: boolean) => void): void;
  on(event: 'pong' | 'close' | 'error', heard: () => void): void;
};
export type Sockets = new (options: { noServer: true; maxPayload: number; perMessageDeflate: false }) => {
  handleUpgrade(q: Request, socket: unknown, head: unknown, ready: (ws: Socket) => void): void;
};

export type Settings = {
  Sockets: Sockets;
  /** Anyone can be anyone. Has to be said out loud. */
  mock?: true;
  /** Or people sign in with their own wallet. One of the two. */
  wallets?: Wallets;
  /** 0: any free one. */
  port: number;
  /** The file the world is kept in. */
  data: string;
  /** The built page, if there is one. Nothing outside it is ever served. */
  site?: string;
  /** The file with Doris's private lines. It needn't be there. */
  lines?: string;
  log?: (entry: Entry | LogEntry | { type: 'started' | 'stopped' | 'private-lines'; [more: string]: unknown }) => void;
};

/** What signing in takes from the website, so that it is there only once (website/_worker.js, handed in by run.mjs). */
export type Wallets = Pick<Signing, 'keccak' | 'signed' | 'kept'> & {
  /** The site's own `/employee`. */
  employee(q: { method: string; url: string; origin?: string; body?: string }): Promise<{ status: number; body: string }>;
};

const secrets: Secrets = { make: () => randomBytes(32).toString('base64url'), hash: (s) => createHash('sha256').update(s).digest('base64url') };
const steady = () => performance.now();
const within = (dir: string, path: string) => path === dir || path.startsWith(dir + sep);

export async function start({ Sockets, mock, wallets, port, data, site, lines, log }: Settings) {
  if ((mock === true) === !!wallets) throw new Error('Say how people sign in: --wallets for their own wallet, or --mock to let anyone in as a made-up employee');
  mkdirSync(dirname(resolve(data)), { recursive: true });
  const file = kept(data);
  const root = site === undefined ? undefined : realpathSync(resolve(site));
  if (root && within(root, file)) throw new Error('The world can\'t be kept inside the folder that is served');
  if (root && lines !== undefined && within(root, real(lines))) throw new Error('Private lines can\'t be kept inside the folder that is served');

  const pretend = mock ? new MockTickets(secrets, steady) : undefined;
  let signedIn: WalletTickets | undefined;
  let gateway: Gateway | undefined, own: string[] = [];
  /** Asked for by the name it has, from its own page: not by another site through this browser. */
  const expected = (q: Request, page: boolean) => {
    const { host, origin } = q.headers;
    return own.includes(host ?? '') && (page ? origin === undefined || origin === `http://${host}` : origin === `http://${host}`);
  };
  const say = (r: Response, code: number, body: string | object = '', more: Record<string, string> = {}) => {
    r.writeHead(code, { ...more, 'content-type': typeof body === 'string' ? 'text/plain' : 'application/json', 'cache-control': 'no-store',
      ...(code === 413 && { connection: 'close' }) }); // the rest isn't read, so nothing else can come this way
    r.end(typeof body === 'string' ? body : JSON.stringify(body));
  };

  /** What was sent, once it is all there. */
  const whole = (q: Request, r: Response, most: number, then: (body: string) => void) => {
    let body = '';
    q.on('data', (part) => { if (r.writableEnded) return; body += part; if (body.length > most) say(r, 413); });
    q.on('end', () => { if (!r.writableEnded) then(body); });
  };
  /** The way in with a wallet. False: this is something else. */
  const signing = (q: Request, r: Response, path: string) => {
    if (!wallets || !(path in ASKS || path === '/employee')) return false;
    const origin = `http://${q.headers.host}`, fail = () => { if (!r.writableEnded) say(r, 503, { why: 'unsure' }); };
    if (path === '/employee') {
      whole(q, r, MOST, (body) => void wallets.employee({ method: q.method ?? '', url: origin + q.url, origin: q.headers.origin, ...(q.method === 'POST' && { body }) })
        .then(({ status, body: text }) => { r.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' }); r.end(text); }).catch(fail));
      return true;
    }
    if (q.method !== 'POST') { say(r, 405); return true; }
    whole(q, r, MOST, (body) => {
      const m = fields(body, ASKS[path]);
      if (!m) return say(r, 400);
      if (!signedIn || !gateway) return fail();
      void answer(signedIn, gateway, path, m, origin, cookie(q)).then(([code, text, set]) => say(r, code, text, set === undefined ? {} : { 'set-cookie': `${COOKIE}=${set}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${set ? PASS / 1000 : 0}` })).catch(fail);
    });
    return true;
  };

  const server = createServer((q, r) => {
    if (!expected(q, q.method === 'GET' || q.method === 'HEAD')) return say(r, 403);
    const path = (q.url ?? '/').split('?')[0];
    if (signing(q, r, path)) return;
    if (path === '/ticket') {
      if (q.method !== 'POST') return say(r, 405);
      whole(q, r, 256, (body) => {
        let as: unknown;
        try {
          const asked = JSON.parse(body || '{}');
          if (!asked || typeof asked !== 'object' || Object.keys(asked).some((k) => k !== 'as')) return say(r, 400);
          ({ as } = asked);
        } catch { return say(r, 400); }
        if (as !== undefined && typeof as !== 'string') return say(r, 400);
        const ticket = gateway && pretend!.issue(as as string | undefined);
        return ticket ? say(r, 200, ticket) : say(r, 403);
      });
      return;
    }
    if (q.method !== 'GET' && q.method !== 'HEAD') return say(r, 405);
    const found = root && served(root, path);
    if (!found) return say(r, 404);
    r.writeHead(200, { 'content-type': TYPES[extname(found)] ?? 'application/octet-stream', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' });
    r.end(q.method === 'HEAD' ? undefined : readFileSync(found));
  });
  server.headersTimeout = server.requestTimeout = 5000;
  server.maxConnections = 256; // (a page takes up to six to load, and one for its line)

  const sockets = new Sockets({ noServer: true, maxPayload: LIMITS.message, perMessageDeflate: false }); // (the gateway has the last word: here a long one isn't even read)
  server.on('upgrade', (q, socket, head) => {
    const refuse = (what: string) => { socket.on('error', () => {}); socket.end(`HTTP/1.1 ${what}\r\nConnection: close\r\n\r\n`); };
    if (!expected(q, false) || (q.url ?? '') !== '/world') return refuse('403 Forbidden');
    if (!gateway || gateway.full) return refuse('503 Service Unavailable');
    sockets.handleUpgrade(q, socket, head, (ws) => {
      const wire: Wire = {
        send: (text) => ws.send(text), ping: () => ws.ping(), cut: () => ws.terminate(),
        // Two seconds to say goodbye properly.
        close: (code, why) => { ws.close(code, why); setTimeout(() => ws.terminate(), 2000).unref(); },
        get buffered() { return ws.bufferedAmount; },
      };
      const line = gateway!.open(wire, cookie(q));
      ws.on('message', (text, binary) => line.text(binary ? '' : text.toString()));
      ws.on('pong', () => line.pong());
      ws.on('close', () => line.lost());
      ws.on('error', () => {}); // a close always follows
    });
  });

  // The address first, then the file: a second server stops here, before it could touch it.
  await new Promise<void>((ok, no) => { server.once('error', no); server.listen(port, HOST, () => { server.off('error', no); ok(); }); });
  const at = server.address().port;
  own = [`${HOST}:${at}`, `localhost:${at}`];
  let db: ReturnType<typeof openFile> | undefined;
  try {
    db = openFile(file);
    const list = listed(file), store = new SqliteStore(db, file, list), saved = store.load();
    if (saved) made(saved.world.id);
    let first = !saved;
    const ids = () => { const id = randomUUID(); if (!first) return id; first = false; return MARK + id; };
    const hers = ownLines(lines);
    log?.({ type: 'private-lines', state: hers.state });
    // Not even the world is handed on to her rules: what they know of anyone comes from the desk, one person at a time.
    if (wallets) {
      const accounts = new Accounts(db, join(dirname(file), 'wallets.key'), `${file}.passes`), key = randomBytes(32).toString('base64url');
      const idle = accounts.tidy(Date.now());
      if (saved && idle.length) { list.add(saved.world.id, idle); store.load(); } // (reading it does what is on the list)
      signedIn = new WalletTickets({ ...wallets, book: accounts, secrets, now: steady, utc: () => Date.now(), later: (f, ms) => setTimeout(f, ms).unref(),
        seal: (text) => createHmac('sha256', key).update(text).digest('hex') });
    }
    gateway = new Gateway(World.open(store, { ids, log, rules: () => rules(hers.lines) }), { tickets: (signedIn ?? pretend)!, secrets, now: steady, utc: () => Date.now(), log });
  } catch (e) { server.close(); db?.close(); throw e; }

  const timer = setInterval(() => gateway!.pass(), EVERY);
  gateway.pass();
  log?.({ type: 'started', port: at });
  let stopping: Promise<boolean> | undefined;
  return {
    port: at,
    /** Save, say goodbye, and stop. False if the last save failed. */
    stop: () => stopping ??= (async () => {
      clearInterval(timer);
      const saved = gateway!.stop();
      const closed = new Promise<void>((ok) => server.close(() => ok()));
      setTimeout(() => server.closeAllConnections(), 500).unref();
      await closed;
      db!.close();
      log?.({ type: 'stopped', saved });
      return saved;
    })(),
  };
}

/** Erase a made-up employee: from the world in this file, from the copies beside it, and from any older one put back
 * later. The server may be running: it finds the store has moved on, and reads it again before it tells anyone anything. */
export function erase({ mock, data, who }: { mock?: boolean; data: string; who: string }) {
  if (mock !== true) throw new Error('Only made-up employees can be erased here: say so with --mock');
  const key = remembered(who);
  if (key === undefined) throw new Error('Nothing is kept of anyone by that name');
  if (!existsSync(data)) throw new Error('There is no world in that file');
  const file = kept(data), list = listed(file), db = openFile(file);
  try {
    const store = new SqliteStore(db, file, list), saved = store.load();
    if (!saved) throw new Error('There is no world in that file');
    made(saved.world.id);
    list.add(saved.world.id, [internal(key, true)]);
    try { store.load(); } catch (e) { throw new Error(`Not finished. The server won't start before it is: ${e instanceof Error ? e.message : e}`); }
  } finally { db.close(); }
}

// ---------- signing in ----------

const MOST = 16_384;                       // bytes: a smart wallet's signature can be long
const COOKIE = 'gfi-pass';                 // no script can read it, and no other site can send it
/** What may be asked, and with exactly which words. `?`: may be left out. */
const ASKS: Record<string, string> = { '/pass': 'clear?', '/challenge': 'wallet for', '/sign-in': 'token signature', '/sign-out': 'wallet', '/forget': 'token signature', '/ticket': 'visitor?' };

function fields(body: string, names: string): Record<string, unknown> | undefined {
  try {
    const m = JSON.parse(body || '{}'), all = names.split(' ').filter(Boolean);
    if (!m || typeof m !== 'object' || Array.isArray(m)) return undefined;
    if (Object.keys(m).some((k) => !all.includes(k) && !all.includes(k + '?'))) return undefined;
    return all.every((k) => k.endsWith('?') || typeof m[k] === 'string') ? m : undefined;
  } catch { return undefined; }
}
const cookie = (q: Request) => (q.headers.cookie ?? '').split(/; */).find((c) => c.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1) || undefined;

type Answer = [code: number, body: object, cookie?: string];
const CODES = { late: 410, unsure: 503, forged: 401, other: 409 } as const;
/** `site`: this server's own address, as it was asked for: checked before. The third part is the cookie to set, '' to take it away. */
async function answer(tickets: WalletTickets, gateway: Gateway, path: string, m: Record<string, unknown>, site: string, pass: string | undefined): Promise<Answer> {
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
    tickets.signOut(pass);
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

/** The file a world is kept in, by its real name. */
const kept = (data: string) => join(realpathSync(dirname(resolve(data))), basename(resolve(data)));
/** One list for every world in a folder, so a copy put back under another name there is covered too. */
function listed(file: string) {
  const path = join(dirname(file), 'erased.sqlite');
  if (path === file) throw new Error('That is the list of erased employees, not a world');
  return new Erased(path);
}
function made(id: string) { if (!id.startsWith(MARK)) throw new Error('That file holds a world this server didn\'t make'); }

/** Where a file really is, or would be. */
function real(path: string) { try { return realpathSync(resolve(path)); } catch { return resolve(path); } }

/** The file for a path, if it is really inside the folder: no way out by dots or by links. */
function served(root: string, path: string) {
  try {
    const asked = decodeURIComponent(path);
    if (asked.includes('\0') || asked.split(/[\\/]/).some((part) => part.startsWith('.'))) return undefined;
    let found = realpathSync(join(root, asked));
    if (within(root, found) && statSync(found).isDirectory()) found = realpathSync(join(found, 'index.html'));
    return within(root, found) && statSync(found).isFile() ? found : undefined;
  } catch { return undefined; }
}
