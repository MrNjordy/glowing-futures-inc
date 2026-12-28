// The way in from the internet, for the trial site: the website with the shared bunker in it, at an address of its own.
// Everything that isn't a plain file comes through here first (wrangler.jsonc, `run_worker_first`).
import site from 'website';
import { ASKS } from '../server/signing';
import { door, inside, knock } from './door';
import { FROM, say, type Far } from './http';
import { keeper } from './keeper';
import { counted, dayOf } from './usage';
import type { Records } from './records';
import type { World } from './world';
export { World } from './world';
export { Records } from './records';

const US = { locationHint: 'wnam' } as const; // the western US. Only counts the very first time: from then on it stays where it is
const worldOf = (env: Env) => env.WORLD.get(env.WORLD.idFromName(env.NAME), US);

const recordsOf = (env: Env) => env.RECORDS.get(env.RECORDS.idFromName('records'), US) as unknown as Far<Records>;

// How many requests came here since that was last put on record, and the day that has had enough. (Each place Cloudflare runs this has
// a count of its own. What one still had when it stops is lost: a few.)
let came = 0, told = 0, closed: string | undefined;
async function count(env: Env) {
  const n = came;
  came = 0; told = Date.now();
  try { if (await recordsOf(env).spend({ worker: n })) closed = dayOf(told); } catch { came += n; }
}

/** A page to which nothing is added on its way. Otherwise Cloudflare puts its visitor counter in, of which "What we keep" says nothing.
 * Told that, it doesn't pack the page either, so that is done here: the front page is four times as long without. */
function asItIs(q: Request, got: Response): Response {
  const page = new Response(got.body, got), takes = (q.cf?.clientAcceptEncoding as string | undefined) ?? q.headers.get('accept-encoding') ?? '';
  page.headers.set('cache-control', [got.headers.get('cache-control'), 'no-transform'].filter(Boolean).join(', '));
  page.headers.append('vary', 'accept-encoding');
  if (got.body && /\bgzip\b/.test(takes)) { page.headers.set('content-encoding', 'gzip'); page.headers.delete('content-length'); }
  return page;
}

export default {
  async fetch(q: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(q.url), path = url.pathname, origin = q.headers.get('origin');
    if (++came >= 100 || Date.now() - told > 60_000) ctx.waitUntil(count(env));
    // Asked for at one of its own addresses, by the name it has there.
    if (!env.SITES.includes(url.origin)) return say(403);
    if (path === '/keeper') return keeper(q, env, worldOf(env) as unknown as Far<World>);
    const asks = path === '/world' || path === '/door' || path in ASKS;
    if (asks) {
      // By its own page: not by another site through somebody's browser.
      if (origin !== url.origin) return say(403);
      if (path !== '/world' && q.method !== 'POST') return say(405);
      if (path === '/door') return knock(q, env);
    }
    if (path === '/invite') return door(true);
    if (!inside(q, env)) return asks ? say(401, { why: 'door' }) : door(false);
    if (asks) {
      if ((path === '/world' || path === '/ticket') && closed === dayOf(Date.now())) return say(503, { why: 'unsure' });
      const headers = new Headers(q.headers);
      headers.set(FROM, q.headers.get('cf-connecting-ip') ?? '');
      return worldOf(env).fetch(new Request(q, { headers }));
    }
    const got = await site.fetch(q, env, ctx);
    if (!got.headers.get('content-type')?.startsWith('text/html')) return got;
    const page = asItIs(q, got);
    page.headers.set('x-robots-tag', 'noindex, nofollow');
    page.headers.set('content-security-policy', "frame-ancestors 'self'"); // (the game is in a frame of the site's own)
    return page;
  },

  /** Every hour. Whether there is anything to do is known without waking the world. */
  async scheduled(_, env) {
    const records = recordsOf(env);
    if (env.ACCOUNT && env.USAGE_TOKEN) {
      const account = await counted(env.ACCOUNT.trim(), env.USAGE_TOKEN.trim(), Date.now());
      if (account === undefined) await records.tell('usage', "I can't read how much the account has used today. The bunker's own counting goes on. ☢️"); else await records.spend({ account });
    }
    if ((await records.known()).world === undefined || !await records.due(Date.now())) return;
    try { await (worldOf(env) as unknown as Far<World>).tend(); } catch { await records.tell('copy', "Today's copy of the shared bunker couldn't be made. I try again every hour. ☢️"); }
  },
} satisfies ExportedHandler<Env>;
