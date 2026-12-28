// What whoever looks after the server may ask of it from outside, with a key of their own (keeper.mjs): how it is, and the copies.
// Numbers only: nobody's name, wallet or code comes out here, and nothing can be read of anybody.
import { createHash } from 'node:crypto';
import { bodyOf, say, type Far } from './http';
import type { World } from './world';

export async function keeper(q: Request, env: Env, world: Far<Pick<World, 'state' | 'tend' | 'back' | 'accept'>>): Promise<Response> {
  const key = /^Bearer ([\w-]{43})$/.exec(q.headers.get('authorization') ?? '')?.[1];
  if (!env.KEEPER || !key || createHash('sha256').update(key).digest('base64url') !== env.KEEPER.trim() || q.method !== 'POST') return say(404); // as if there were nothing here
  let m: { do?: unknown; copy?: unknown };
  try { m = JSON.parse(await bodyOf(q, 1000) ?? ''); } catch { return say(400); }
  try {
    switch (m?.do) {
      case 'status': break;
      case 'copy': await world.tend('by hand'); break;
      case 'back': if (!Number.isSafeInteger(m.copy)) return say(400); await world.back(m.copy as number); break;
      case 'accept': await world.accept(); break;
      default: return say(400);
    }
    return say(200, await world.state());
  } catch (e) { return say(409, { why: e instanceof Error ? e.message : 'unknown' }); }
}
