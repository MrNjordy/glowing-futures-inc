// Gets ready what the trial site is made of, in a folder Git doesn't see: the website's files with the shared bunker in them, and
// the website's own worker with its inner parts within reach. Run by wrangler before it does anything (wrangler.jsonc).
//   node world/cloud/build.mjs [<the shared bunker's build>]       (made by: npx vite build -c vite.world.config.ts, in bunker/)
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url)), to = process.env.CLOUD_BUILD ?? join(root, '.runtime/cloud');
const build = resolve(process.argv[2] ?? process.env.WORLD_SITE_BUILD ?? join(root, '.runtime/world-build')), website = join(root, 'website');
if (!existsSync(join(build, 'index.html'))) throw new Error('There is no build of the shared bunker yet: in bunker/, npx vite build -c vite.world.config.ts');
mkdirSync(to, { recursive: true });
writeFileSync(join(to, 'website.mjs'), readFileSync(join(website, '_worker.js'), 'utf8') + '\nexport { signedBy, keccak, readEmployee };\n');
rmSync(join(to, 'site'), { recursive: true, force: true });
// (The website's worker and its settings are no files to give out.)
cpSync(website, join(to, 'site'), { recursive: true, filter: (f) => f !== join(website, 'bunker') && !/[\\/](_[^\\/]*|\.DS_Store)$/.test(f) });
cpSync(build, join(to, 'site/bunker'), { recursive: true });
