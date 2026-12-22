// The game's own way from room to room (bunker/src/world.ts) without anything drawn: the real
// file, on a page's real line, with scenes that are only a name and a place. The screen can
// sleep while the line goes on, as in a tab nobody is looking at.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { Page } from './page.mjs';

const req = createRequire(new URL('../../bunker/package.json', import.meta.url)), { build } = createRequire(req.resolve('vite'))('esbuild'), dir = fileURLToPath(new URL('../../bunker/src', import.meta.url));
const STUBS = {
  rooms: "export * from './roomData'; import { ROOMS } from './roomData'; export const roomFromUrl = () => ROOMS[new URLSearchParams(location.search).get('room')] ?? ROOMS.lobby;",
  doors: 'export const SWAP = 0.5;', sharp: 'export const phone = false;', site: 'export const tellRoom = () => {};',
  neighbours: 'export const droppedWalls = () => ({}), dropStill = () => {}, takeStill = () => ({});', timing: 'export const timed = (_, f) => f(), noteCrossing = () => {};',
};
const { outputFiles: [{ text }] } = await build({ stdin: { contents: "export * from './world'; export { share } from './net/seam';", resolveDir: dir, loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'neutral',
  plugins: [{ name: 'nothing drawn', setup(b) {
    b.onResolve({ filter: /^\.\/(rooms|doors|sharp|site|neighbours|timing)$/ }, (a) => (a.importer.endsWith('/world.ts') ? { path: a.path.slice(2), namespace: 'stub' } : undefined));
    b.onLoad({ filter: /.*/, namespace: 'stub' }, (a) => ({ contents: STUBS[a.path], loader: 'ts', resolveDir: dir }));
  } }] });

/** A page with the game's own rooms on it. Call once it is in. */
export class Screen {
  asleep = false; overlay = { hidden: true }; trips = [];
  constructor(page) {
    const { street, session } = page, listen = {}, fade = new Set(), screen = this; let poststep, address = '/', state = null; this.page = page;
    const m = { exports: {} }, move = (s, _, url) => { state = s; address = url; }, tidy = { classList: { add: (c) => fade.add(c), remove: (c) => fade.delete(c) } };
    new Function('module', 'exports', 'window', 'document', 'history', 'location', 'setTimeout', text)(m, m.exports, { addEventListener: (n, f) => { listen[n] = f; } },
      { getElementById: () => tidy, querySelectorAll: () => [this.overlay] }, { pushState: move, replaceState: move }, { get search() { return address.includes('?') ? address.slice(address.indexOf('?')) : ''; }, pathname: '/', hash: '' }, (f, ms = 0) => street.later(f, ms));
    this.game = m.exports; this.fade = fade;
    const real = session.travel.bind(session); session.travel = (to, by) => { this.trips.push([to, street.t]); return real(to, by); };
    // As net/boot.ts hands them over.
    this.game.share({ start: { room: session.room, at: { ...session.pose } }, get frozen() { return session.frozen; }, get between() { return session.between; }, get line() { return session.line; }, moved: (...a) => session.moved(...a), walked: (to) => session.walked(to), travel: (to, by) => session.travel(to, by), correction: (here) => session.correction(here) });
    const scenes = { add: (key, scene, _, s) => { Object.assign(scene, { sys: { settings: { key }, sleep() {}, wake() {} }, room: page.lib.ROOMS[s.room], beside: [], at: { ...(s.at ?? session.pose) }, buildMore: () => true, showBeside() {}, pull(at) { scene.at = { ...at }; } }); street.later(() => { if (!s.standby) screen.scene = scene; screen.game.roomReady(scene, !!s.standby); }, 30); }, stop() {}, remove() {} };
    this.game.startWorld({ events: { on: (n, f) => { poststep = f; } }, scene: scenes }, () => ({}));
    this.back = (room) => { state = { room }; address = room === 'lobby' ? '/' : '/?room=' + room; listen.popstate({ state }); };
    page.hidden = true; // its own pretend walker is out of this
    let n = 0; page.frame = () => { if (++n % 6 === 0) session.tick(); if (this.asleep) return; if (this.scene && !this.game.inTransit()) session.moved(this.game.roomHere(), this.scene.at, 'S', false); poststep(0, 1000 / 60); };
  }
  get room() { return this.game.roomHere(); }
  get still() { return !this.game.inTransit() && !this.fade.size; }
}
export { Page };
