// The sign over the game (bunker/src/net/sign.ts) without a browser: the real file on a page's real
// line, with a document that is only a few words, and out of sight when the test says so.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const req = createRequire(new URL('../../bunker/package.json', import.meta.url)), { buildSync } = createRequire(req.resolve('vite'))('esbuild');
const { outputFiles: [{ text }] } = buildSync({ entryPoints: [fileURLToPath(new URL('../../bunker/src/net/sign.ts', import.meta.url))], bundle: true, write: false, format: 'cjs', platform: 'neutral' });

/** On a page made a moment ago. `hidden`: nobody is looking. `read`: ms the notice has been in sight, in all. */
export class Sign {
  read = 0; #hidden = false; #listen = [];
  constructor(page) {
    const { street, session: { o }, session } = page, m = { exports: {} }, off = new Set(), made = []; let id = 0, at = street.t, quiet = false;
    const el = () => { const e = { style: {}, textContent: '', hidden: false, setAttribute() {}, addEventListener() {}, append() {} }; made.push(e); return e; }, later = (f, ms) => { const n = ++id; street.later(() => { if (!off.has(n)) f(); }, ms); return n; };
    this.page = page; const sign = this, document = { get hidden() { return sign.#hidden; }, createElement: el, body: { append() {} }, addEventListener: (_, f) => this.#listen.push(f) };
    new Function('module', 'exports', 'window', 'document', 'clearTimeout', text)(m, m.exports, { setTimeout: later }, document, (n) => off.add(n));
    const it = this.it = m.exports.setupSign(() => session.continueHere()); [this.el, this.words] = made;
    // As net/boot.ts does.
    const { placed, phase } = o; o.placed = (p) => { placed(p); it.placed({ ...p, room: session.room }); }; o.phase = (p) => { phase(p); quiet = false; it.phase(p); };
    const tick = () => { session.tick(); if (session.phase === 'here' && session.silent !== quiet) { quiet = session.silent; it.quiet(quiet); } street.later(tick, 100); }; tick();
    const { frame } = page; page.frame = () => { frame.call(page); if (!this.#hidden && /Connection restored/.test(this.says)) this.read += street.t - at; at = street.t; };
  }
  get says() { return this.el.hidden ? '' : this.words.textContent; }
  get hidden() { return this.#hidden; }
  set hidden(on) { this.#hidden = on; this.page.hidden = on; if (on) this.page.session.still(); for (const f of this.#listen) f(); }
}
