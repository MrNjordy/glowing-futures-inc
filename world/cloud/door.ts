// The door of the private trial: nobody goes any further without a link of their own from Management. Who has one is asked before
// anything else, without the world hearing of it. The link's code is behind a #, so no browser sends it along by itself and it is
// in nobody's log; the page hands it in once, and from then on the browser has a cookie. Here there are only hashes of the
// codes (the secret INVITES): the names that go with them are nowhere but on Management's own computer (keeper.mjs).
import { createHash, randomBytes } from 'node:crypto';
import { bodyOf, say } from './http';
import { cookie } from '../server/signing';

export const DOOR = '__Host-gfi-door';
const LASTS = 30 * 86_400;                 // seconds a browser remembers it
const hash = (code: string) => createHash('sha256').update(code).digest('base64url');
const CODE = /^[\w-]{43}$/;

/** Whether that is one of the invitations there are now. */
function invited(code: string | undefined, env: Env) {
  if (code === undefined || !CODE.test(code)) return false;
  try { const all: unknown = JSON.parse(env.INVITES ?? '[]'); return Array.isArray(all) && all.includes(hash(code)); } catch { return false; }
}
export const inside = (q: Request, env: Env) => invited(cookie(DOOR, q.headers.get('cookie')), env);

/** The code from a link. Right: this browser is in from now on. */
export async function knock(q: Request, env: Env): Promise<Response> {
  let code: unknown;
  try { code = JSON.parse(await bodyOf(q, 200) ?? '')?.code; } catch { /* then it is none */ }
  if (typeof code !== 'string' || !invited(code, env)) return say(401);
  return say(200, {}, { 'set-cookie': `${DOOR}=${code}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${LASTS}` });
}

/** The door itself. `tries`: a link was followed, so the page hands in what came with it. (`no-transform`: nothing of Cloudflare's is put
 * in, least of all where a link is opened.) */
export function door(tries: boolean): Response {
  const nonce = randomBytes(16).toString('base64url');
  return new Response(PAGE.replace('<!--try-->', tries ? `<script nonce="${nonce}">${TRY}</script>` : '').replace('<style>', `<style nonce="${nonce}">`), { status: tries ? 200 : 403, headers: {
    'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store, no-transform', 'x-robots-tag': 'noindex, nofollow', 'referrer-policy': 'no-referrer', 'x-content-type-options': 'nosniff',
    'content-security-policy': `default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'; img-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'` } });
}
// (Out of the address bar at once: a link that is shown around lets somebody else in.)
const TRY = `const code = location.hash.slice(1); history.replaceState(null, "", "/invite");
if (code) fetch("/door", { method: "POST", body: JSON.stringify({ code }) }).then((r) => { if (r.ok) location.replace("/"); }, () => {});`;
const PAGE = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>Glowing Futures Inc.</title><link rel="icon" href="/favicon.png">
<style>
  html { color-scheme: dark; } body { margin: 0; min-height: 100vh; min-height: 100dvh; display: grid; place-items: center; background: #0c2624; color: #efe6cf; font: 19px/1.5 "Barlow Semi Condensed", "Arial Narrow", system-ui, sans-serif; }
  main { box-sizing: border-box; max-width: 30em; margin: 24px; padding: 28px 28px 24px; border: 2px solid #2f6c64; border-top: 6px solid #e07a26; background: #133b38; text-align: center; }
  img { width: min(220px, 60vw); height: auto; } p { margin: 18px 0 0; text-wrap: balance; } a { color: #f6b443; }
</style></head>
<body><main><img src="/assets/logo.webp" alt="Glowing Futures Inc."><p>Invited employees only. This door opens with a personal link from Management. The bunker at <a href="https://glowingfutures.xyz">glowingfutures.xyz</a> is open to everyone. ☢️</p></main><!--try--></body></html>`;
