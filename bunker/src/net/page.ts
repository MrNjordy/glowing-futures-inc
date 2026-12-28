import { framed as within } from '../site';

// The shared bunker's own words with the website round it (website/bunker-entrance.js), beside the game's
// (src/site.ts). That page says none of them until this one has said `shared`, which the ordinary game never does.
//   from here:  shared   it's the shared bunker in the frame
//               asking   there's a question on the screen and no game behind it: lift the loading screen
//               pass     which wallet this browser is signed in with, or none (nothing at all with made-up employees)
//               door     he is at the door, choosing how to come in, or no longer
//               notice   show this over everything, or nothing
//   to here:    active   a click, a key or a touch outside the frame
//               busy     something waits in the wallet or on the chain, or no longer
//               pressed  a button on the notice
//               signing  how the signature is going, for the notice at the door
//               entered  he has signed in. left: he has signed out, or been forgotten (`text`: what to say about it)

export { within };
type FromPage = { type: 'active' } | { type: 'busy'; on: boolean } | { type: 'rest'; on: boolean } | { type: 'pressed'; id: string } | { type: 'signing'; text: string; waiting: boolean } | { type: 'entered' } | { type: 'left'; text?: string } | { type: 'other' };
export const tellPage = (m: object) => { if (within) window.parent.postMessage({ gf: 'game', ...m }, location.origin); };
export function onPage(f: (m: FromPage) => void) {
  if (within) window.addEventListener('message', (e) => { if (e.origin === location.origin && e.source === window.parent && e.data?.gf === 'page') f(e.data as FromPage); });
}
