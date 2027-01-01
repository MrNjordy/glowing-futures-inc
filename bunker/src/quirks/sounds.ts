import { hit } from '../homes/noises';

// What the quirks sound like (kit.ts). `v`: how near, 1 beside it. All through the ENVIRONMENT slider and the sound switch.

const some = (n: number, each: (i: number) => void) => { for (let i = 0; i < n; i++) each(i); };

// ---------- the Workshop ----------
/** Rods and tubes in a barrel. */
export const rattle = (v: number, hard = 1) => some(7, (i) => { hit(700 + ((i * 613) % 1500), 0.026 * v * hard, 0.1, i * 0.055); hit(-1900, 0.05 * v * hard, 0.025, i * 0.055); });
export function clang(v: number) { hit(-2130, 0.105 * v, 0.045); hit(-680, 0.09 * v, 0.16); hit(329, 0.043 * v, 0.24, 0, 313); for (const [hz, much, len] of [[612, 0.042, 1.5], [1374, 0.033, 1.1], [2290, 0.018, 0.8], [3480, 0.008, 0.5]] as const) hit(hz, much * v, len, 0, hz * 0.997); hit(110, 0.088 * v, 0.1, 0, 70); }
/** Every tool on the wall, a little late. */
export const jingle = (v: number) => some(11, (i) => hit(1190 + ((i * 911) % 1830), (0.015 - i * 0.001) * v, 0.32, i * 0.07));
export const creak = (v: number) => { hit(330, 0.03 * v, 0.34, 0, 262); hit(498, 0.012 * v, 0.3, 0.05, 410); };
/** Iron wheels over the joints, for so many seconds. */
export const rolls = (v: number, long: number, delay = 0) => { some(Math.ceil(long / 0.14), (i) => hit(-170 - (i % 3) * 30, 0.1 * v, 0.17, delay + i * 0.14)); some(Math.ceil(long / 0.36), (i) => { hit(-1500, 0.06 * v, 0.02, delay + i * 0.36); hit(820, 0.014 * v, 0.06, delay + i * 0.36 + 0.07); }); };
export const bump = (v: number) => { hit(84, 0.115 * v, 0.24, 0, 52); hit(-620, 0.112 * v, 0.1); hit(415, 0.05 * v, 0.7); hit(1130, 0.022 * v, 0.5); };
/** What a small robot says. */
export const beep = (v: number, sad = false) => { hit(sad ? 880 : 740, 0.035 * v, 0.12, 0, sad ? 700 : 990); hit(sad ? 660 : 1180, 0.035 * v, 0.2, 0.15, sad ? 440 : 1480); };
/** An engine that isn't there. It nearly starts. */
export const engine = (v: number) => { some(13, (i) => { const at = i * (0.11 - i * 0.0035); hit(58 + i * 3, 0.10 * v, 0.1, at, 44); hit(-260, 0.1 * v, 0.07, at); }); hit(-700, 0.16 * v, 0.1, 1.12); hit(70, 0.16 * v, 0.2, 1.12, 40); hit(-340, 0.08 * v, 0.5, 1.3, -160); };
export const snip = (v: number) => { hit(1700, 0.016 * v, 0.1, 0, 2100); hit(-3800, 0.03 * v, 0.06, 0.12); };

// ---------- the Company Store ----------
export const ding = (v: number) => { for (const [hz, much] of [[1431, 0.042], [1455, 0.011], [2988, 0.013], [3860, 0.005]] as const) hit(hz, much * v, 1.5); hit(-2700, 0.042 * v, 0.015); hit(398, 0.028 * v, 0.08, 0, 270); };
/** A ticket, out of nowhere. */
export const prints = (v: number) => some(8, (i) => { hit(-3600, 0.05 * v, 0.03, i * 0.05); hit(260, 0.016 * v, 0.03, i * 0.05); });
/** Once round, and then something inside it lets go. */
export const gaveUp = (v: number) => { some(12, (i) => hit(1500 + i * 60, 0.02 * v, 0.02, i * 0.06)); hit(240, 0.07 * v, 0.5, 0.86, 620); hit(360, 0.035 * v, 0.6, 0.94, 190); };
export const springs = (v: number) => { hit(-900, 0.08 * v, 0.06); hit(1870, 0.04 * v, 0.7, 0.03); hit(3130, 0.02 * v, 0.5, 0.04); hit(310, 0.05 * v, 0.1, 0.02, 220); };
export const shuts = (v: number) => { hit(-500, 0.09 * v, 0.08); hit(150, 0.09 * v, 0.1, 0.01, 95); };
/** One letter that has had enough. */
export const buzz = (v: number) => some(3, (i) => { hit(120, 0.02 * v, 0.05, i * 0.09); hit(-3900, 0.016 * v, 0.04, i * 0.09); });
export const shades = (v: number, on: boolean) => { hit(-2200, 0.05 * v, 0.05); hit(on ? 196 : 392, 0.04 * v, 1.1, 0.06, on ? 98 : 523); hit(on ? 147 : 587, 0.03 * v, 1.3, 0.1, on ? 73 : 784); };
export const no = (v: number) => { hit(196, 0.06 * v, 0.16); hit(147, 0.06 * v, 0.34, 0.19); };
export const pops = (v: number) => { hit(430, 0.07 * v, 0.07, 0, 980); hit(-1500, 0.05 * v, 0.05); };
export const sits = (v: number) => { hit(190, 0.08 * v, 0.1, 0, 110); hit(-420, 0.08 * v, 0.09); };

// ---------- the Residential Wing ----------
/** On a steel door; `through` it, from the other side. */
export const knock = (v: number, n: number, through = false) => some(n, (i) => { const at = i * (through ? 0.24 : 0.19); hit(through ? 118 : 172, (through ? 0.085 : 0.116) * v, 0.1, at, through ? 76 : 104); hit(through ? -410 : -950, 0.08 * v, 0.05, at); if (!through) hit(640, 0.014 * v, 0.24, at); });
/** A lamp, off or on again. */
export const relay = (v: number, on: boolean) => { hit(-1300, 0.07 * v, 0.025); hit(on ? 300 : 210, 0.05 * v, 0.07, 0, on ? 360 : 130); };
export const hiss = (v: number, long = 1.1) => { hit(-3700, 0.032 * v, long, 0, -1800); hit(-1450, 0.05 * v, long * 0.8, 0.03, -820);
  hit(-2550, 0.026 * v, long * 0.7, long * 0.18, -1100); };
export const murmur = (v: number) => { for (const [hz, at] of [[150, 0], [186, 0.13], [140, 0.27]] as const) { hit(hz, 0.06 * v, 0.14, at, hz * 1.12); hit(-420, 0.02 * v, 0.1, at); } };

// ---------- everybody's own room ----------
export const groan = (v: number) => { hit(74, 0.065 * v, 1.5, 0, 51); hit(149, 0.037 * v, 1.3, 0.1, 109); hit(223, 0.03 * v, 1.1, 0.4, 301); some(5, (i) => hit(520 + i * 70, 0.02 * v, 0.12, 0.3 + i * 0.27)); };
export const grille = (v: number) => { hit(940, 0.04 * v, 0.3); hit(1510, 0.02 * v, 0.3, 0.02); hit(-1600, 0.07 * v, 0.04); };
export const flop = (v: number) => hit(-480, 0.1 * v, 0.1, 0, -240);
/** Something soft, straight up. */
export const sucked = (v: number) => { hit(-420, 0.09 * v, 0.34, 0, -2300); hit(310, 0.06 * v, 0.06, 0.34, 190); };
export const rustle = (v: number) => { hit(-2300, 0.05 * v, 0.14, 0, -1300); hit(-1700, 0.03 * v, 0.1, 0.16, -2600); };
export const watered = (v: number) => { some(6, (i) => hit(620 + ((i * 271) % 500), 0.03 * v, 0.07, i * 0.09, 1250 + ((i * 190) % 400))); hit(240, 0.03 * v, 0.7, 0.7, 520); };
