// What this has used today. Cloudflare's paid plan has no end to it: what goes over costs more. So there is a point at which the
// shared bunker closes until the day is over, saved and in good order, and everybody has their own; and at half and at four fifths
// of it somebody hears of it. The numbers are settings (wrangler.jsonc, DAILY).
export type Kind = 'worker' | 'requests' | 'written' | 'read' | 'account';
export type Spent = Record<Kind, number>;
export const KINDS: Record<Kind, string> = {
  worker: 'requests to the trial address',             // whoever asks, invited or not
  requests: 'requests and messages in the bunker',     // twenty messages count as one
  written: 'rows written',
  read: 'rows read',
  account: 'requests of the website and the trial together', // as Cloudflare counts them
};
/** What the bunker closes by: only what goes on inside. Not by requests, as anybody at all can send those, and closing stops none. */
export const CLOSES: readonly Kind[] = ['requests', 'written', 'read'];
export const LEVELS = [0.5, 0.8, 1];

/** Cloudflare's day: midnight in London's winter, 13:00 in New Zealand's summer. */
export const dayOf = (now: number) => new Date(now).toISOString().slice(0, 10);
const again = (now: number) => new Date(Date.parse(dayOf(now)) + 86_400_000).toLocaleTimeString('en-NZ', { timeZone: 'Pacific/Auckland', hour: '2-digit', minute: '2-digit', hour12: false, timeZoneName: 'short' });
const n = (x: number) => Math.round(x).toLocaleString('en-US');

export function word(kind: Kind, spent: number, most: number, level: number, now: number) {
  const over = level < 1 ? ` It starts again at ${again(now)}.` : CLOSES.includes(kind) ? ` The shared bunker is closed until ${again(now)}. Everybody has their own.` : ' Nothing closes. If it goes on for days it costs a little more.';
  return `${Math.round(level * 100)}% of today's ${KINDS[kind]}: ${n(spent)} of ${n(most)}.${over} ☢️`;
}

/** To whoever looks after it: the Discord channel. Nothing of anybody is ever in `text`. Whether it got there. */
export const alert = (env: Env, text: string) => fetch(env.ALERTS!.trim(), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ content: text, allowed_mentions: { parse: [] } }), signal: AbortSignal.timeout(10_000) }).then((r) => r.ok, () => false);

/** What Cloudflare itself has counted today, for the whole account. Undefined: it can't be read. */
export async function counted(account: string, token: string, now: number): Promise<number | undefined> {
  const some = (name: string) => `${name}(limit: 10000, filter: { datetime_geq: $from, datetime_leq: $to }) { sum { requests } }`;
  try {
    const r = await fetch('https://api.cloudflare.com/client/v4/graphql', { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, signal: AbortSignal.timeout(10_000),
      body: JSON.stringify({ query: `query ($account: string!, $from: Time!, $to: Time!) { viewer { accounts(filter: { accountTag: $account }) { a: ${some('workersInvocationsAdaptive')} b: ${some('pagesFunctionsInvocationsAdaptiveGroups')} } } }`,
        variables: { account, from: dayOf(now) + 'T00:00:00Z', to: new Date(now).toISOString() } }) });
    const got = await r.json() as { data?: { viewer?: { accounts?: Record<'a' | 'b', { sum: { requests: number } }[]>[] } } }, all = got.data?.viewer?.accounts?.[0];
    if (!all) return undefined;
    const total = [...all.a, ...all.b].reduce((sum, x) => sum + x.sum.requests, 0);
    return Number.isFinite(total) ? total : undefined;
  } catch { return undefined; }
}
