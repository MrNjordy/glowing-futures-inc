// Copies our published poster visuals into public/posters/ for the game.
//
//   npm run posters                     (source: ~/Desktop/Glowing Futures Inc)
//   npm run posters -- /path/to/folder  (any other source folder)
//
// Only files named propaganda-*, glowcola-* or poster-* are used. The source folder is
// only read, never changed. Each poster gets a small wall texture and a larger viewing
// copy, both WebP, plus an entry in public/posters/manifest.json. Re-running rebuilds
// everything, so new posters with those prefixes are picked up and removed ones dropped.
import { readdirSync, statSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, extname, basename } from 'node:path';
import { homedir } from 'node:os';
import sharp from 'sharp';

const SRC = process.argv[2] ?? join(homedir(), 'Desktop', 'Glowing Futures Inc');
const OUT = new URL('../public/posters/', import.meta.url).pathname;
const PREFIXES = { propaganda: 'Propaganda', glowcola: 'Glow-Cola', poster: 'Poster' };
const IMAGE = new Set(['.jpg', '.jpeg', '.png', '.webp']);

const files = readdirSync(SRC)
  .filter((f) => IMAGE.has(extname(f).toLowerCase()))
  .filter((f) => Object.keys(PREFIXES).some((p) => f.startsWith(p + '-')))
  .sort();
if (!files.length) {
  console.error(`No propaganda-/glowcola-/poster- images found in ${SRC}`);
  process.exit(1);
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(join(OUT, 'wall'), { recursive: true });
mkdirSync(join(OUT, 'full'), { recursive: true });

const titleCase = (s) => s.replace(/\b\w/g, (c) => c.toUpperCase());
const posters = [];
for (const file of files) {
  const id = basename(file, extname(file));
  const group = Object.keys(PREFIXES).find((p) => id.startsWith(p + '-'));
  // "propaganda-2-neighbour" -> "Neighbour II", "glowcola-garden-v3" -> "Garden"
  let rest = id.slice(group.length + 1).replace(/-v\d+$/, '');
  const num = rest.match(/^(\d+)-/);
  if (num) rest = rest.slice(num[0].length);
  const roman = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'][Number(num?.[1])] ?? num?.[1];
  const title = titleCase(rest.replace(/-/g, ' ')) + (num ? ` ${roman}` : '');

  const src = join(SRC, file);
  const wall = `posters/wall/${id}.webp`, full = `posters/full/${id}.webp`;
  await sharp(src).resize(256, 256, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toFile(join(OUT, '..', wall));
  const info = await sharp(src).resize(1200, 1200, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 86 }).toFile(join(OUT, '..', full));
  posters.push({ id, group, category: PREFIXES[group], title, date: statSync(src).mtime.toISOString(), wall, full, width: info.width, height: info.height });
  console.log(`  ${id.padEnd(28)} ${PREFIXES[group].padEnd(11)} ${title}`);
}

posters.sort((a, b) => b.date.localeCompare(a.date)); // newest first
writeFileSync(join(OUT, 'manifest.json'), JSON.stringify({ generated: new Date().toISOString(), posters }, null, 2) + '\n');
console.log(`${posters.length} posters -> public/posters/ (newest: ${posters[0].id})`);
