// The website with the shared bunker in it, for trying it and for the tests: website/ as it is, but for the
// game in its frame. Copied, as the server gives out nothing from outside its folder.
//   node world/tests/website.mjs <build> <folder>
import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const site = fileURLToPath(new URL('../../website', import.meta.url));
export function website(build, to) {
  rmSync(join(to, 'bunker'), { recursive: true, force: true }); mkdirSync(to, { recursive: true });
  cpSync(site, to, { recursive: true, filter: (f) => f !== join(site, 'bunker') && !/_worker\.js$|\.DS_Store$/.test(f) });
  cpSync(build, join(to, 'bunker'), { recursive: true }); return to;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [build, to] = process.argv.slice(2).map((p) => resolve(p));
  if (!build || !to || to === site || to.startsWith(site + '/')) throw new Error('Say which build, and a folder of its own to put it in');
  website(build, to); console.log(to);
}
