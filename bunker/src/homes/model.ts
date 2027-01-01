import { fineCanvas } from '../fine';
import { HH, HW } from '../iso';
import type { Pt } from '../draw';
import { type Ctx, FT } from '../works';
import type { Turn } from './pieces';

// A piece of furniture is described once, in its own tiles, with its front toward us, and drawn from here whichever way it is turned.
// It is made of parts; each says what space it takes, so that the ones further off are painted first. A side is painted flat, 70 px to a
// tile, only when it can be seen; `front`, `back`, `left` and `right` are the piece's own sides, whichever way it stands.

/** From (u0, v0) at height z0 to (u1, v1) at z1. u along its front, v toward it. */
export type Space = readonly [u0: number, v0: number, z0: number, u1: number, v1: number, z1: number];
export type Side = 'front' | 'back' | 'left' | 'right';
export type Flat = (ctx: Ctx, w: number, h: number) => void;
export type Part = { at: Space; paint: (pen: Pen) => void };
/** Colours of a box: its top, the side lit from the left, the side in shade. */
export type Tones = readonly [top: string, lit: string, shade: string];
/** The room's way a side looks, for a turn: 0 lit (to the lower left), 1 in shade (to the lower right), 2 and 3 away from us. */
const LOOKS: Record<Side, number> = { front: 0, right: 1, back: 2, left: 3 };

export class Pen {
  readonly ctx: Ctx;
  readonly c: HTMLCanvasElement;
  /** Where the piece's corner nearest the back of the room is on the picture. */
  readonly ox: number; readonly oy: number;
  /** What goes on it once it is done: the maker's plate (crafted.ts). A piece that has something in front of that puts it on itself, before then. */
  brass?: (pen: Pen) => void;
  constructor(readonly size: readonly [number, number], readonly tall: number, readonly turn: Turn, readonly pad = 14) {
    const [w, d] = turn % 2 ? [size[1], size[0]] : size, made = fineCanvas((w + d) * HW + pad * 2, (w + d) * HH + tall + pad * 2);
    this.c = made.c; this.ctx = made.ctx; this.ox = d * HW + pad; this.oy = tall + pad;
    this.ctx.lineJoin = this.ctx.lineCap = 'round';
  }
  /** Its own tiles, in the room's (as `inRoom` in pieces.ts). */
  room(u: number, v: number): [number, number] {
    const [w, d] = this.size;
    return this.turn === 0 ? [u, v] : this.turn === 1 ? [v, w - u] : this.turn === 2 ? [w - u, d - v] : [d - v, u];
  }
  P(u: number, v: number, z = 0): Pt { const [a, b] = this.room(u, v); return [this.ox + (a - b) * HW, this.oy + (a + b) * HH - z]; }
  sees(side: Side) { return this.looks(side) < 2; }
  /** 0: to the lower left. 1: to the lower right. (Turning it once more brings its front from the one to the other.) */
  looks(side: Side) { return (LOOKS[side] + this.turn) % 4; }

  fill(pts: readonly Pt[], col: string | CanvasGradient, edge?: string, width = 1) {
    const { ctx } = this; ctx.beginPath(); for (const p of pts) ctx.lineTo(...p); ctx.closePath(); ctx.fillStyle = col; ctx.fill();
    if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = width; ctx.stroke(); }
  }
  /** Paint on something lying flat at height z: `draw` has u to the right and v down, 70 px to a tile. */
  top([u0, v0, , u1, v1]: Space, z: number, draw: Flat) {
    const { ctx } = this, o = this.P(u0, v0, z), a = this.P(u0 + 1, v0, z), b = this.P(u0, v0 + 1, z);
    ctx.save(); ctx.transform((a[0] - o[0]) / FT, (a[1] - o[1]) / FT, (b[0] - o[0]) / FT, (b[1] - o[1]) / FT, o[0], o[1]); within(ctx, (u1 - u0) * FT, (v1 - v0) * FT, draw); ctx.restore();
  }
  /** Paint on one of its sides, if it can be seen: `draw` has it upright, as if one stood in front of it. */
  side(at: Space, side: Side, draw: Flat) {
    const look = this.looks(side); if (look > 1) return;
    const [u0, v0, z0, u1, v1, z1] = at, [a, b] = side === 'front' ? [[u0, v1], [u1, v1]] : side === 'back' ? [[u1, v0], [u0, v0]] : side === 'left' ? [[u0, v0], [u0, v1]] : [[u1, v1], [u1, v0]];
    const p = this.P(a[0], a[1], z1), q = this.P(b[0], b[1], z1), len = Math.hypot(b[0] - a[0], b[1] - a[1]) * FT, { ctx } = this;
    ctx.save(); ctx.transform((q[0] - p[0]) / len, (q[1] - p[1]) / len, 0, 1, p[0], p[1]); within(ctx, len, z1 - z0, draw); ctx.restore();
  }
  /** A box with its two sides toward us. */
  box(at: Space, tones: Tones, edge = 'rgba(8,16,12,.55)') {
    const [u0, v0, z0, u1, v1, z1] = at;
    for (const s of ['front', 'right', 'back', 'left'] as const) { const look = this.looks(s); if (look < 2) this.side(at, s, (ctx, w, h) => { ctx.fillStyle = tones[look + 1]; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = edge; ctx.lineWidth = 0.9; ctx.strokeRect(0, 0, w, h); }); }
    this.fill([this.P(u0, v0, z1), this.P(u1, v0, z1), this.P(u1, v1, z1), this.P(u0, v1, z1)], tones[0], edge, 0.9); void z0;
  }
  /** A round bar from point to point, `w` thick, lit along its upper left. */
  bar(pts: readonly (readonly [number, number, number])[], w: number, [dark, mid, hi]: Tones, round = 0) {
    const { ctx } = this, at = pts.map((p) => this.P(...p));
    const run = (col: string, width: number, dx = 0, dy = 0) => {
      ctx.strokeStyle = col; ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(at[0][0] + dx, at[0][1] + dy);
      for (let i = 1; i < at.length - 1; i++) if (round) ctx.arcTo(at[i][0] + dx, at[i][1] + dy, at[i + 1][0] + dx, at[i + 1][1] + dy, round); else ctx.lineTo(at[i][0] + dx, at[i][1] + dy);
      const z = at[at.length - 1]; ctx.lineTo(z[0] + dx, z[1] + dy); ctx.stroke();
    };
    run(dark, w + 1.4); run(mid, w); run(hi, Math.max(0.8, w * 0.26), -w * 0.2, -w * 0.2);
  }
  /** A soft shadow on the floor under a space. */
  shadow([u0, v0, , u1, v1]: Space, strong = 0.45, soft = 9) {
    const { ctx } = this; ctx.save(); ctx.shadowBlur = soft; ctx.shadowColor = `rgba(4,10,4,${strong})`; this.fill([this.P(u0, v0), this.P(u1, v0), this.P(u1, v1), this.P(u0, v1)], `rgba(6,12,6,${strong * 0.8})`); ctx.restore();
  }
}

/** Nothing painted on a side goes over its edge. (Half a px does: no line is left open between two sides.) */
function within(ctx: Ctx, w: number, h: number, draw: Flat) { ctx.beginPath(); ctx.rect(-0.5, -0.5, w + 1, h + 1); ctx.clip(); draw(ctx, w, h); }

/** Which of two parts is painted later, if they cover each other: over 0, the first. In the room's tiles. */
function nearer(a: Space, b: Space) {
  const E = 0.001;
  if (a[0] >= b[3] - E || a[1] >= b[4] - E || a[2] >= b[5] - E) return 1;
  if (b[0] >= a[3] - E || b[1] >= a[4] - E || b[2] >= a[5] - E) return -1;
  return 0;
}
/** Paint the parts, the ones further off first. */
export function build(pen: Pen, parts: readonly Part[]) {
  const all = parts.map((p) => { const [a, b] = [pen.room(p.at[0], p.at[1]), pen.room(p.at[3], p.at[4])]; return { p, at: [Math.min(a[0], b[0]), Math.min(a[1], b[1]), p.at[2], Math.max(a[0], b[0]), Math.max(a[1], b[1]), p.at[5]] as Space }; });
  while (all.length) {
    let i = all.findIndex((a) => all.every((b) => b === a || nearer(a.at, b.at) <= 0)); if (i < 0) i = 0;
    all.splice(i, 1)[0].p.paint(pen);
  }
}
