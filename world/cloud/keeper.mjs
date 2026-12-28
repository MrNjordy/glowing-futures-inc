// For whoever looks after the trial, on their own Mac. Keys, invitations and copies.
//   node world/cloud/keeper.mjs                      what it can do
// Everything it makes is in private/cloud/, which Git doesn't see and nothing is ever built from. It puts nothing online: the
// secrets go up by hand, with Cloudflare's own command (it says which). A link is shown once, here, and is kept nowhere.
import { createHash, randomBytes } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url)), SITE = 'https://trial.glowingfutures.xyz', MOST = 5000; // bytes in one secret
const make = () => randomBytes(32).toString('base64url'), hash = (s) => createHash('sha256').update(s).digest('base64url');
const HELP = `node world/cloud/keeper.mjs …
  keys                 make the server's keys, once
  invite <name> …      a personal link for each of them (again: a new one, and the old one is over)
  cancel <name> …      their link is over, and so is their way in
  invited              who has a link
  secrets              write down what goes up to Cloudflare, and how
  status               how the server is
  copy                 make a copy of the world now
  back <number>        put that copy back. What happened since is gone for good, and so are the newer copies. It asks first
  accept               go on from what is there, after Cloudflare's own history was used on the world. It asks first`;

/** `ask`: how the server is asked. `say`: a line on the screen. `sure`: what whoever sits there types. */
export async function keeper([what, ...rest], { dir = join(root, 'private/cloud'), lines = join(root, 'private/doris.json'), say = console.log, ask = far, sure = typed } = {}) {
  const at = (f) => join(dir, f), read = (f) => (existsSync(at(f)) ? readFileSync(at(f), 'utf8').trim() : undefined);
  /** Whole or not at all, and nobody else's on this Mac to read. */
  const write = (f, text) => { mkdirSync(dir, { recursive: true, mode: 0o700 }); writeFileSync(at(f) + '.new', text + '\n', { mode: 0o600 }); chmodSync(at(f) + '.new', 0o600); renameSync(at(f) + '.new', at(f)); };
  const stop = (why) => { throw new Error(why); }, people = () => { try { return JSON.parse(read('invited.json') ?? '{}'); } catch { stop('The list of who is invited (private/cloud/invited.json) can\'t be read: something in that file is broken. Nothing was changed.'); } };
  const names = () => { const all = rest.map((n) => n.trim()).filter(Boolean); if (!all.length) stop('Who?'); return all; };
  const up = 'Then: node world/cloud/keeper.mjs secrets';
  const asked = async (m) => { const key = read('keeper.key') ?? stop('There are no keys yet: node world/cloud/keeper.mjs keys'), r = await ask(m, key); if (r.code !== 200) stop(r.why ?? `The server says ${r.code}`); return r; };
  const server = async (m) => show(await asked(m), say);
  /** Only by that very word, typed there and then. */
  const really = async (word) => { if ((await sure(`Type ${word} to go on, or nothing to leave it as it is: `)).trim() !== word) stop('Nothing was changed.'); };
  switch (what) {
    case 'keys': {
      if (read('wallets.key') || read('keeper.key')) stop('There are keys already. With another one the server would know nobody any more.');
      if (read('invited.json')) stop('There is a list of who is invited, so there were keys once. New ones would open nothing. Put your own copy of wallets.key and keeper.key back in private/cloud/');
      write('wallets.key', make()); write('keeper.key', make());
      say('Made, in private/cloud/. Keep a copy of wallets.key somewhere safe, away from this Mac: without it nobody is known any more, and no copy can be put back.'); say(up); return;
    }
    case 'invite': {
      const all = people(), now = names(); // (nobody is lost from the list by a name typed wrong)
      if (new Set([...Object.keys(all), ...now]).size > 90) stop('No more than 90 at a time');
      const links = now.map((name) => { const code = make(); all[name] = { hash: hash(code), at: new Date().toISOString().slice(0, 10) }; return [name, `${SITE}/invite#${code}`]; });
      write('invited.json', JSON.stringify(all, undefined, 1));
      for (const [name, link] of links) say(`${name}: ${link}`);
      say('Each is for that person alone, and is shown only this once. It works when the secrets are up.'); say(up); return;
    }
    case 'cancel': { const all = people(), who = names(); for (const n of who) if (!Object.hasOwn(all, n)) stop(`Nobody called ${n} has a link`); for (const n of who) delete all[n]; write('invited.json', JSON.stringify(all, undefined, 1)); say(`Over: ${who.join(', ')}, as soon as the secrets are up.`); say(up); return; }
    case 'invited': { const all = Object.entries(people()); say(all.length ? all.map(([n, { at }]) => `${n}, since ${at}`).join('\n') : 'Nobody yet'); return; }
    case 'secrets': {
      // Nothing that is lost goes up as if it had never been there.
      const [key, own] = ['wallets.key', 'keeper.key'].map((f) => read(f) || stop(`There are no keys yet, or ${f} is lost. Never made any: node world/cloud/keeper.mjs keys. Otherwise put your own copy of it back in private/cloud/`));
      if (!read('invited.json')) stop('The list of who is invited (private/cloud/invited.json) isn\'t there. Without it everybody would be shut out. Nobody invited yet: node world/cloud/keeper.mjs invite <name>. Otherwise put it back, or invite everybody again.');
      const invited = Object.values(people()).map((p) => p.hash), all = { WALLETS_KEY: key, KEEPER: hash(own), INVITES: JSON.stringify(invited) };
      if (existsSync(lines)) { try { all.LINES = JSON.stringify(JSON.parse(readFileSync(lines, 'utf8'))); } catch { stop('Doris\'s own lines (private/doris.json) can\'t be read: something in that file is broken.'); } }
      for (const [k, v] of Object.entries(all)) if (Buffer.byteLength(v) > MOST) stop(`${k} is too long for Cloudflare`);
      write('secrets.json', JSON.stringify(all));
      const tool = `cd "${join(root, 'world/cloud')}" && export PATH="${dirname(process.execPath)}:$PATH" && npx wrangler`; // (with this very Node: an older one won't do)
      say(`Written down in private/cloud/secrets.json (${Object.keys(all).join(', ')}).`);
      say(invited.length ? `Invited: ${invited.length}. Nobody else gets in.` : 'CAREFUL: nobody is invited. With this everybody is shut out.');
      if (!all.LINES) say('CAREFUL: Doris\'s own lines (private/doris.json) aren\'t there, so they don\'t go up. The ones that are up stay as they are. If none ever went up, she has only her ordinary ones.');
      say(`The very first time it goes up together with the server:\n  ${tool} deploy --secrets-file ../../private/cloud/secrets.json`);
      // (`secret bulk` would let the server run on as it was for up to five minutes, with whoever was cancelled still in it. And `deploy`
      // would send up whatever is being built on this Mac just then.)
      const tag = 's' + Date.now().toString(36);
      say(`After that by itself, and nothing else goes up. The bunker starts again at once, whoever is still invited is back by themselves, and whoever was cancelled is out:\n  ${tool} versions secret bulk ../../private/cloud/secrets.json --tag ${tag} && npx wrangler versions deploy --version-tag ${tag}@100 --durable-objects-code-update-mode immediate --yes`);
      say('And then: node world/cloud/keeper.mjs tidy'); return;
    }
    case 'tidy': rmSync(at('secrets.json'), { force: true }); say('That file is gone. The keys and the list of names stay.'); return;
    case 'status': return server({ do: 'status' });
    case 'copy': return server({ do: 'copy' });
    case 'accept':
      say('The world goes on from what is in its storage now. What happened after that moment is gone for good, and so are the copies made after it. Everybody signs in once more.');
      await really('accept'); return server({ do: 'accept' });
    case 'back': {
      const copy = Number(rest[0]); if (rest.length !== 1 || !Number.isSafeInteger(copy) || copy < 1) stop('Which copy? One number: it is in the status');
      const { apart: { copies }, people: n } = await asked({ do: 'status' }), it = copies.find((c) => c.id === copy) ?? stop('There is no such copy. Their numbers are in the status'), newer = copies.filter((c) => c.id > copy).map((c) => c.id);
      say(`Copy ${copy}: ${when(it.at)}, ${it.people} people, ${it.why}.`);
      // (A copy made now would go with the newer ones: nothing that was left behind may ever come back, or it would bring back whoever is forgotten from here on.)
      say(`Everything that happened after it is gone for good.${newer.length ? ` So ${newer.length > 1 ? 'are the newer copies' : 'is the newer copy'}: ${newer.reverse().join(', ')}.` : ''} There is no way back from this, and a copy made now wouldn't help: it would go too.`);
      say(`Everybody signs in once more.${n ? ` ${n} in at the moment: they are out for a few seconds.` : ''}`);
      await really(String(copy)); return server({ do: 'back', copy });
    }
    default: say(HELP);
  }
}

const when = (ms) => new Date(ms).toLocaleString('en-NZ', { dateStyle: 'medium', timeStyle: 'short' });
function show(r, say) {
  const { apart: { today, copies, erased, bytes } } = r, kb = (n) => `${Math.ceil(n / 1024)} KB`;
  say(r.open ? `Open${r.awake ? '' : ', and asleep'}. ${r.people ?? 0} in, ${r.waiting ?? 0} waiting.` : `Shut: ${r.why}. Everybody has their own bunker.`);
  if (today) say(`Today: ${Math.round(today.worker)} requests to the address, ${Math.round(today.requests)} in the bunker, ${Math.round(today.written)} rows written, ${Math.round(today.read)} read.${today.account ? ` The whole account: ${today.account}.` : ''}`);
  say(`Kept: ${kb(r.bytes)}, and ${kb(bytes)} with the copies. ${erased} forgotten so far.`);
  say(copies.length ? 'Copies:' : 'No copies yet.');
  for (const c of copies) say(`  ${c.id}  ${when(c.at)}, ${c.people} people, ${c.why}`);
}
async function typed(question) {
  if (!process.stdin.isTTY) return ''; // (nobody there to ask)
  const line = createInterface({ input: process.stdin, output: process.stdout });
  try { return await line.question(question); } finally { line.close(); }
}
async function far(m, key) {
  const r = await fetch(SITE + '/keeper', { method: 'POST', headers: { authorization: `Bearer ${key}` }, body: JSON.stringify(m) }), text = await r.text();
  try { return { code: r.status, ...JSON.parse(text) }; } catch { return { code: r.status }; }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) (+process.versions.node.split('.')[0] < 22 ? Promise.reject(new Error('This needs Node 22 or later: .runtime/node/bin/node world/cloud/keeper.mjs …')) : keeper(process.argv.slice(2))).catch((e) => { console.error(e.message); process.exitCode = 1; });
