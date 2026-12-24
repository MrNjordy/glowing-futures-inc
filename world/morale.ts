// Only the keys travel. Labels and pictures are always supplied by the game.
export const choices = {
  rad: 'Glowing', bang: 'Surprise', heart: 'Lovely',
  morning: 'Morning, shift!', thanks: 'Thanks, all.', off: 'Clocking off.',
  glowing: 'Still glowing.', coffee: 'Coffee’s glowing too.', ceiling: 'Ceiling’s holding.',
} as const;
export type Choice = keyof typeof choices;
export const codes = Object.keys(choices) as Choice[];
export const isChoice = (code: unknown): code is Choice =>
  typeof code === 'string' && Object.prototype.hasOwnProperty.call(choices, code);

export class Cooldown {
  private last = -Infinity;
  private sent = new Map<Choice, number>();
  remaining(code: Choice, now: number) {
    return Math.max(0, this.last + 5000 - now, (this.sent.get(code) ?? -Infinity) + 30000 - now);
  }
  mark(code: Choice, now: number) {
    this.last = now;
    this.sent.set(code, now);
  }
}
