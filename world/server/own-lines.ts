// Lines of Doris's that are nowhere in the code: { "version": 1, "lines": { "<name>": "…" } }. The names are in
// world/character/words.ts. Without them she has her ordinary lines. With anything wrong in it, it is refused whole, and
// only that is said: not where, and nothing of what it holds.
import { exactly, record } from '../core/notes';
import { LINES, type OwnLines } from '../character/words';

export type Found = { state: 'none' | 'read' | 'refused'; lines: OwnLines };
const LONGEST = 400;
export const REFUSED: Found = { state: 'refused', lines: {} };

export function ownLinesIn(text: string, names: readonly string[] = LINES): Found {
  let file: unknown;
  // What JSON.parse throws quotes the text, so it goes no further than this.
  try { file = JSON.parse(text); } catch { return REFUSED; }
  if (!record(file) || !exactly(file, ['version', 'lines']) || file.version !== 1 || !record(file.lines)) return REFUSED;
  const fine = Object.entries(file.lines).every(([name, line]) =>
    names.includes(name) && typeof line === 'string' && line.trim() === line && line.length > 0 && line.length <= LONGEST && !/[\u0000-\u001f\u007f]/.test(line));
  return fine ? { state: 'read', lines: Object.freeze({ ...file.lines }) as OwnLines } : REFUSED;
}
