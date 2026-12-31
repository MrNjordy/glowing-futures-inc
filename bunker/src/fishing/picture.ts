import { canvas } from '../draw';
import { STAMP } from './card';
import { CATCHES, type Kind } from './catches';
import { remark } from './remarks';
import { PLATE, paintCatch } from './things';

// An inspection card as a picture, to send to somebody or to post: 1080 by 1350, which X and the rest show whole. On it are
// the fish, its length and the company's name, and nothing about who caught it.

const W = 1080, H = 1350, TEAL = '#12302c', CREAM = '#efe6cf', GOLD = '#f0a83a', INK = '#16362e';
const BEBAS = "'Bebas Neue', Impact, sans-serif", SERIF = 'Georgia, serif', TYPED = "'Courier New', monospace";

export async function picture(kind: Kind, cm: number): Promise<Blob> {
  await document.fonts.load(`40px ${BEBAS}`).catch(() => undefined);
  const { c, ctx: g } = canvas(W, H), it = CATCHES[kind];
  const text = (t: string, x: number, y: number, font: string, color: string, o: { align?: CanvasTextAlign; space?: number; most?: number } = {}) => {
    g.fillStyle = color; g.textAlign = o.align ?? 'center'; g.textBaseline = 'alphabetic'; if ('letterSpacing' in g) g.letterSpacing = `${o.space ?? 0}px`; g.font = font;
    let size = Number(/(\d+)px/.exec(font)![1]); while (o.most && size > 20 && g.measureText(t).width > o.most) g.font = font.replace(/\d+px/, `${size -= 2}px`);
    g.fillText(t, x, y);
  };
  /** In lines of about the same length. How far down the last one is. */
  const lines = (t: string, y: number, step: number, font: string, color: string, most: number): number => {
    if ('letterSpacing' in g) g.letterSpacing = '0px'; g.font = font;
    const fill = (wide: number) => t.split(' ').reduce<string[]>((all, word) => { const last = all[all.length - 1], more = last ? `${last} ${word}` : word; if (last !== undefined && g.measureText(more).width <= wide) all[all.length - 1] = more; else all.push(word); return all; }, []);
    let best = fill(most); for (let wide = most - 20, n = best.length; wide > 200; wide -= 20) { const l = fill(wide); if (l.length > n || l.some((q) => g.measureText(q).width > most)) break; best = l; }
    if (best.length > 3) return lines(t, y, step, font.replace(/(\d+)px/, (_, size) => `${Number(size) - 2}px`), color, most);
    best.forEach((l, k) => text(l, W / 2, y + k * step, font, color)); return y + (best.length - 1) * step;
  };
  // A club exhibition print. Keep the specimen and its two main readings together in the centre.
  const paper = g.createLinearGradient(0, 0, W, H);
  paper.addColorStop(0, '#fff4d7'); paper.addColorStop(0.72, '#f7e9c3'); paper.addColorStop(1, '#e3cd97');
  g.fillStyle = TEAL; g.fillRect(0, 0, W, H);
  g.strokeStyle = GOLD; g.lineWidth = 4; g.strokeRect(19, 19, W - 38, H - 38);
  g.fillStyle = paper; g.fillRect(36, 151, 1008, 1094);
  g.fillStyle = GOLD; g.fillRect(36, 145, 1008, 9);
  text('GLOWING FUTURES INC.', 540, 85, `66px ${BEBAS}`, GOLD, { space: 6, most: 936 });
  text('COMPANY ANGLING CLUB', 540, 127, `32px ${BEBAS}`, CREAM, { space: 6 });
  const type = `bold 30px ${TYPED}`;
  text('INSPECTION CARD', 68, 204, type, '#66451e', { align: 'left', space: 2 });
  text(`No. ${it.no}`, 1012, 204, type, '#66451e', { align: 'right', space: 2 });
  // A tinted oval with fine engraved lines, behind the same painting as the inspection card.
  g.save(); g.beginPath(); g.ellipse(540, 453, 459, 220, 0, 0, Math.PI * 2);
  g.strokeStyle = '#ad975e'; g.lineWidth = 5; g.stroke(); g.clip();
  const wash = g.createLinearGradient(0, 235, 0, 673);
  wash.addColorStop(0, '#b9d5b9'); wash.addColorStop(0.54, '#fff6d4'); wash.addColorStop(1, '#9cb99e');
  g.fillStyle = wash; g.fillRect(80, 230, 920, 450);
  g.fillStyle = '#35584519';
  for (let y = 233; y < 674; y += 9) g.fillRect(80, y, 920, 2);
  g.restore();
  const big = 3.65, pic = paintCatch(kind, big);
  g.save(); g.shadowColor = '#472a1255'; g.shadowOffsetY = 10; g.shadowBlur = 12;
  g.drawImage(pic, 540 - PLATE.w * big / 2, 444 - PLATE.h * big / 2); g.restore();
  text(it.name, 540, 782, `100px ${BEBAS}`, INK, { most: 950, space: 2 });
  g.fillStyle = TEAL; g.fillRect(36, 811, 1008, 161);
  for (let i = 0; i <= 60; i++) {
    g.fillStyle = GOLD; g.fillRect(58 + i * 16, 811, 4, i % 5 ? 12 : 25);
  }
  text(`${cm.toFixed(1)} cm`, 540, 950, `132px ${BEBAS}`, '#ffc65a', { space: 3, most: 800 });
  text(it.rarity.toUpperCase(), 244, 1034, type, '#704618', { space: 4 });
  g.save(); g.translate(244, 1135); g.rotate(-0.07);
  g.strokeStyle = '#8c3224'; g.lineWidth = 4; g.strokeRect(-165, -62, 330, 124); g.strokeRect(-156, -53, 312, 106);
  const words = STAMP[it.use].split(' '), cut = words.length > 3 && words[words.length - 1] === 'USE' ? 2 : words.length - 2;
  [words.slice(0, cut).join(' '), words.slice(cut).join(' ')].forEach((t, k) => text(t, 0, -6 + k * 42, `42px ${BEBAS}`, '#8c3224', { space: 2, most: 290 })); g.restore();
  g.save(); g.translate(190, 0);
  const end = lines(it.line, 1028, 40, `34px ${SERIF}`, INK, 554);
  lines(remark(kind, cm), Math.max(1144, end + 46), 38, `italic 32px ${SERIF}`, INK, 554);
  g.restore();
  text('CAUGHT IN THE REACTOR POOL · GLOWINGFUTURES.XYZ', 540, 1306, `34px ${BEBAS}`, CREAM, { space: 3, most: 960 });
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('No picture'))), 'image/png'));
}
/** What a post about it says to begin with. He can change it before he sends it. */
export const words = (kind: Kind, cm: number) => { const s = STAMP[CATCHES[kind].use]; return `Caught in the reactor pool: ${CATCHES[kind].name}, ${cm.toFixed(1)} cm. ${s[0]}${s.slice(1).toLowerCase()}.`; };
