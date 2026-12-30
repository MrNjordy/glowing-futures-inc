import { shared } from '../net/seam';
import type { Pace } from './numbers';

// Whether there's any fishing at all. A test, solo, on this machine only:
// - `__FISHING__` is false in the ordinary build (vite.config.ts), which then leaves everything in this folder out;
//   `npm run dev` and `npm run build:fishing` have it. The shared bunker never does (vite.world.config.ts).
// - Even then it needs ?fishing in the address, on this machine or one on the same Wi-Fi. Never on a website.
declare const __FISHING__: boolean;
export const fishing = __FISHING__ && !shared && new URLSearchParams(location.search).has('fishing')
  && /^(localhost|127\.\d+\.\d+\.\d+|\[::1\]|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|[^.]+\.local)$/.test(location.hostname);
/**
 * How it's tried out. `?fishing`: kind odds, and a core that goes through its three conditions in minutes. `?fishing=real`: the
 * odds and the seven hours decided on. `?fishing=each`: one of each in turn, by number, whatever the core does, to look at them.
 */
const how = fishing ? new URLSearchParams(location.search).get('fishing') : '';
export const pace: Pace = how === 'real' ? 'real' : 'trial';
export const each = how === 'each';
