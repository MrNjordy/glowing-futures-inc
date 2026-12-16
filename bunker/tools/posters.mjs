// Copies our published visuals into the game: the posters into public/posters/ and the
// papers (Doris's weather, shift reports, notices, memos, investor notes, the Gazette)
// into public/news/.
//
//   npm run posters                     (source: ~/Desktop/Glowing Futures Inc)
//   npm run posters -- /path/to/folder  (any other source folder)
//
// Posters: only files named propaganda-*, glowcola-* or poster-*. Papers: weather-*,
// shift-report-*, report-*, notice-*, memo-*, ceo-memo-*, investor-note-*,
// decommissioned-* and meme-gazette. The source folder is
// only read, never changed. Each poster gets a small wall texture and a larger viewing
// copy, both WebP, plus an entry in public/posters/manifest.json. Re-running rebuilds
// everything, so new posters with those prefixes are picked up and removed ones dropped.
import { readdirSync, statSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, extname, basename } from 'node:path';
import { homedir } from 'node:os';
import sharp from 'sharp';

const SRC = process.argv[2] ?? join(homedir(), 'Desktop', 'Glowing Futures Inc');
const IMAGE = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const titleCase = (s) => s.replace(/\b\w/g, (c) => c.toUpperCase());

// Two sets, the same way: the posters for the walls, and the papers for The Daily Glow's
// newspaper box (Doris's weather, shift reports, notices, memos, investor notes, the Gazette).
const SETS = [
  { dir: 'posters', key: 'posters', prefixes: { propaganda: 'Propaganda', glowcola: 'Glow-Cola', poster: 'Poster' } },
  { dir: 'news', key: 'papers', prefixes: {
    weather: 'Wasteland Weather', 'shift-report': 'Shift Report', report: 'Report', notice: 'Notice', 'ceo-memo': 'Memo from the CEO',
    memo: 'Memo', 'investor-note': 'Investor Note', decommissioned: 'Decommissioned', 'meme-gazette': 'The Bunker Gazette' } },
];

for (const set of SETS) {
  const OUT = new URL(`../public/${set.dir}/`, import.meta.url).pathname;
  // Longest prefix first ("shift-report" before "report").
  const prefixes = Object.keys(set.prefixes).sort((a, b) => b.length - a.length);
  const files = readdirSync(SRC)
    .filter((f) => IMAGE.has(extname(f).toLowerCase()))
    .filter((f) => prefixes.some((p) => f.startsWith(p + '-') || basename(f, extname(f)) === p))
    .sort();
  if (!files.length) { console.error(`No ${prefixes.join('-/')}- images found in ${SRC}`); process.exit(1); }

  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(join(OUT, 'wall'), { recursive: true });
  mkdirSync(join(OUT, 'full'), { recursive: true });

  const items = [];
  for (const file of files) {
    const id = basename(file, extname(file));
    const group = prefixes.find((p) => id.startsWith(p + '-') || id === p);
    // "propaganda-2-neighbour" -> "Neighbour II", "glowcola-garden-v3" -> "Garden"
    let rest = id.slice(group.length + 1).replace(/-v\d+$/, '');
    const num = rest.match(/^(\d+)-/);
    if (num) rest = rest.slice(num[0].length);
    const roman = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'][Number(num?.[1])] ?? num?.[1];
    // "week2" -> "Week 2", a bare "1" -> "No. 1"
    let title = (titleCase(rest.replace(/-/g, ' ').replace(/([a-z])(\d)/gi, '$1 $2')) + (num ? ` ${roman}` : '')) || set.prefixes[group];
    if (/^\d+$/.test(title)) title = `No. ${title}`;

    const src = join(SRC, file);
    const wall = `${set.dir}/wall/${id}.webp`, full = `${set.dir}/full/${id}.webp`;
    await sharp(src).resize(256, 256, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toFile(join(OUT, '..', wall));
    const info = await sharp(src).resize(1200, 1200, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 86 }).toFile(join(OUT, '..', full));
    items.push({ id, group, category: set.prefixes[group], title, date: statSync(src).mtime.toISOString(), wall, full, width: info.width, height: info.height });
    console.log(`  ${id.padEnd(28)} ${set.prefixes[group].padEnd(18)} ${title}`);
  }

  items.sort((a, b) => b.date.localeCompare(a.date)); // newest first
  // Both manifests list their items under "posters" (the game reads them the same way).
  writeFileSync(join(OUT, 'manifest.json'), JSON.stringify({ generated: new Date().toISOString(), posters: items }, null, 2) + '\n');
  console.log(`${items.length} ${set.key} -> public/${set.dir}/ (newest: ${items[0].id})`);
}
