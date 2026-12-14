// Isometric helpers. The art is rendered with a 45° camera, so a tile diamond is
// ~1.41:1 (not the usual 2:1). One PVGames floor slab (442×314) = 4×4 tiles.
export const HW = 442 / 8; // half tile width  (55.25)
export const HH = 314 / 8; // half tile height (39.25)
export const ROOM = 10;    // room is ROOM × ROOM tiles

export function iso(gx: number, gy: number): { x: number; y: number } {
  return { x: (gx - gy) * HW, y: (gx + gy) * HH };
}

export function grid(x: number, y: number): { gx: number; gy: number } {
  return { gx: (x / HW + y / HH) / 2, gy: (y / HH - x / HW) / 2 };
}
