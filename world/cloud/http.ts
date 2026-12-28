// Small things both the way in and the world need of a request and an answer.

/** No script can read it, no other site can send it, and nobody on another part of this address can set it (`__Host-`). */
export const COOKIE = '__Host-gfi-pass';

/** Where a request comes from: worker.ts puts it there, whatever the browser said. */
export const FROM = 'gfi-from';

export function say(code: number, body: string | object = '', more: Record<string, string> = {}) {
  return new Response(code === 101 || code === 204 ? null : typeof body === 'string' ? body : JSON.stringify(body), { status: code,
    headers: { 'content-type': typeof body === 'string' ? 'text/plain; charset=utf-8' : 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...more } });
}

/** What was sent, if it is no longer than that: the rest isn't read. */
export async function bodyOf(q: Request, most: number): Promise<string | undefined> {
  if (Number(q.headers.get('content-length') ?? 0) > most) return undefined;
  if (!q.body) return '';
  const reader = q.body.getReader(), decoder = new TextDecoder();
  let text = '', bytes = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    bytes += value.byteLength;
    if (bytes > most) { void reader.cancel(); return undefined; }
    text += decoder.decode(value, { stream: true });
  }
}

/** What another object does, asked from here. */
export type Far<T> = { [K in keyof T]: T[K] extends (...a: infer A) => infer R ? (...a: A) => Promise<Awaited<R>> : never };
