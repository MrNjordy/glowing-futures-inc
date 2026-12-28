// Doris's own lines (own-lines.ts), in a file on this Mac.
import { readFileSync } from 'node:fs';
import { ownLinesIn, REFUSED, type Found } from './own-lines';

export function ownLines(path: string | undefined, names?: readonly string[]): Found {
  if (path === undefined) return { state: 'none', lines: {} };
  let text: string;
  try { text = new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(path)); }
  catch (e) { return (e as { code?: unknown } | undefined)?.code === 'ENOENT' ? { state: 'none', lines: {} } : REFUSED; }
  return ownLinesIn(text, names);
}
