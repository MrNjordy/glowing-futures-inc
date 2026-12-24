// Lines of Doris's that are in a file on this Mac and nowhere in the code: { "version": 1, "lines": { "<name>": "…" } }.
// The names are in world/character/words.ts. Without the file she has her ordinary lines. With anything wrong in it, it
// is refused whole, and only that is said: not where, and nothing of what it holds.
import { readFileSync } from 'node:fs';
import { exactly, record } from '../core/notes';
import { LINES, type OwnLines } from '../character/words';

export type Found = { state: 'none' | 'read' | 'refused'; lines: OwnLines };
const LONGEST = 400;

export function ownLines(path: string | undefined, names: readonly string[] = LINES): Found {
  const refused: Found = { state: 'refused', lines: {} };
  if (path === undefined) return { state: 'none', lines: {} };
  let text: string;
  try { text = new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(path)); }
  catch (e) { return (e as { code?: unknown } | undefined)?.code === 'ENOENT' ? { state: 'none', lines: {} } : refused; }
  let file: unknown;
  // What JSON.parse throws quotes the text, so it goes no further than this.
  try { file = JSON.parse(text); } catch { return refused; }
  if (!record(file) || !exactly(file, ['version', 'lines']) || file.version !== 1 || !record(file.lines)) return refused;
  const fine = Object.entries(file.lines).every(([name, line]) =>
    names.includes(name) && typeof line === 'string' && line.trim() === line && line.length > 0 && line.length <= LONGEST && !/[\u0000-\u001f\u007f]/.test(line));
  return fine ? { state: 'read', lines: Object.freeze({ ...file.lines }) } : refused;
}
