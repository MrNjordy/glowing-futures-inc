export type Point = { x: number; y: number };
export type Box = Point & { width: number; height: number };
export function free(b: Box, blocks: Box[], width: number, height: number) {
  return b.x >= 3 && b.y >= 3 && b.x + b.width <= width - 3 && b.y + b.height <= height - 3 &&
    !blocks.some(a => a.x < b.x + b.width + 2 && b.x < a.x + a.width + 2 && a.y < b.y + b.height + 2 && b.y < a.y + a.height + 2);
}
// Keep an earlier bubble's level. A new one can try once more above its neighbour.
export function above(hat: Point, w: number, h: number, blocks: Box[], width: number, height: number, level?: number) {
  for (const rise of level === undefined ? [0, 1] : [level]) {
    const box = { x: Math.round(hat.x - w / 2), y: Math.round(hat.y - h - 8 - rise * 24), width: w, height: h };
    if (free(box, blocks, width, height)) return { ...box, rise };
  }
}
// Nearest clear button first, then the next ring of places around the hat.
export function speaker(p: Point, blocks: Box[], width: number, height: number) {
  const x = Math.max(4, Math.min(width - 48, Math.round(p.x) - 22));
  const y = Math.max(4, Math.min(height - 48, Math.round(p.y) - 54));
  for (let r = 0; r * 48 <= Math.max(width, height); r++) {
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
      const b = { x: x + 48 * i, y: y + 48 * j, width: 44, height: 44 };
      if (free(b, blocks, width, height)) return b;
    }
  }
}
