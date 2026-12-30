import { shared } from '../net/seam';
import type { Pace } from './numbers';

// Whether there's any fishing at all. `__FISHING__` is false in the ordinary build (vite.config.ts), which then leaves everything
// in this folder out. Where it's true:
// - In the shared bunker (vite.world.config.ts), always: the server settles what is caught, and keeps it. His own bunker, in the
//   same page, has none.
// - Alone it's a test (`npm run dev`, `npm run build:fishing`): it needs ?fishing in the address, on this machine or one on the
//   same Wi-Fi. Never on a website.
const alone = __FISHING__ === true && new URLSearchParams(location.search).has('fishing')
  && /^(localhost|127\.\d+\.\d+\.\d+|\[::1\]|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|[^.]+\.local)$/.test(location.hostname);
/** Asked when a room is made: by then it's known whether the bunker is shared. Never asked where `__FISHING__` is false. */
export const fishing = () => !!shared || alone;
/**
 * How it's tried out. `?fishing`: kind odds, and a core that goes through its three conditions in minutes. `?fishing=real`: the
 * odds and the seven hours decided on. `?fishing=each`: one of each in turn, by number, whatever the core does, to look at them.
 */
const how = alone ? new URLSearchParams(location.search).get('fishing') : '';
export const pace = (): Pace => (shared || how === 'real' ? 'real' : 'trial');
export const each = how === 'each';
