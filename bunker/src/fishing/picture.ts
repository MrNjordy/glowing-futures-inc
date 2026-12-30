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
  const lines = (t: string, y: number, step: number, font: string, color: string, most: number) => {
    if ('letterSpacing' in g) g.letterSpacing = '0px'; g.font = font;
    const fill = (wide: number) => t.split(' ').reduce<string[]>((all, word) => { const last = all[all.length - 1], more = last ? `${last} ${word}` : word; if (last !== undefined && g.measureText(more).width <= wide) all[all.length - 1] = more; else all.push(word); return all; }, []);
    let best = fill(most); for (let wide = most - 20, n = best.length; wide > 200; wide -= 20) { const l = fill(wide); if (l.length > n || l.some((q) => g.measureText(q).width > most)) break; best = l; }
    best.forEach((l, k) => text(l, W / 2, y + k * step, font, color)); return y + (best.length - 1) * step;
  };
  // The wall it hangs on, and the company's name.
  const wall = g.createRadialGradient(W / 2, H * 0.4, 100, W / 2, H * 0.4, 900); wall.addColorStop(0, '#23584e'); wall.addColorStop(1, TEAL);
  g.fillStyle = wall; g.fillRect(0, 0, W, H); g.strokeStyle = GOLD; g.lineWidth = 6; g.strokeRect(26, 26, W - 52, H - 52);
  text('GLOWING FUTURES INC.', W / 2, 118, `64px ${BEBAS}`, GOLD, { space: 6 }); text('COMPANY ANGLING CLUB', W / 2, 160, `32px ${BEBAS}`, CREAM, { space: 5 });
  // The card.
  const x = 110, y = 196, w = W - 220, h = 1014;
  g.save(); g.shadowColor = 'rgba(3,20,16,.6)'; g.shadowBlur = 40; g.shadowOffsetY = 18; g.fillStyle = '#f7ebca'; g.fillRect(x, y, w, h); g.restore();
  const paper = g.createLinearGradient(x, y, x + w, y + h); paper.addColorStop(0, '#fff4d7'); paper.addColorStop(0.75, '#f4e6c1'); paper.addColorStop(1, '#e8d5a4'); g.fillStyle = paper; g.fillRect(x, y, w, h);
  g.fillStyle = '#dd9935'; g.fillRect(x, y, w, 14); g.fillStyle = 'rgba(172,149,102,1)'; g.fillRect(x, y + 82, w, 3);
  text('INSPECTION CARD', x + 34, y + 60, `bold 32px ${TYPED}`, '#66451e', { align: 'left', space: 2 }); text(`No. ${it.no}`, x + w - 34, y + 60, `bold 32px ${TYPED}`, '#66451e', { align: 'right', space: 2 });
  const mid = y + 272; g.fillStyle = '#aca275'; g.beginPath(); g.ellipse(W / 2, mid, 336, 172, 0, 0, 7); g.fill();
  const lit = g.createRadialGradient(W / 2, mid, 40, W / 2, mid, 330); lit.addColorStop(0, '#f1e8cc'); lit.addColorStop(1, '#dfd8b5'); g.fillStyle = lit; g.beginPath(); g.ellipse(W / 2, mid, 328, 165, 0, 0, 7); g.fill();
  const big = 2.68, pic = paintCatch(kind, big); g.drawImage(pic, W / 2 - (PLATE.w * big) / 2, mid - (PLATE.h * big) / 2);
  text(it.name, W / 2, y + 526, `bold 68px ${SERIF}`, INK, { most: w - 70 }); text(it.rarity.toUpperCase(), W / 2, y + 576, `bold 32px ${TYPED}`, '#704618', { space: 5 });
  const said = lines(it.line, y + 642, 48, `40px ${SERIF}`, INK, w - 90), foot = Math.max(said + 118, y + 806);
  text(`${cm.toFixed(1)} cm`, W / 2 - 190, foot, `76px ${BEBAS}`, INK, { space: 3 }); g.fillStyle = '#90764f'; g.fillRect(W / 2 - 320, foot + 16, 260, 5);
  g.save(); g.translate(W / 2 + 185, foot - 22); g.rotate(-0.07); g.strokeStyle = '#8c3224'; g.lineWidth = 4; g.strokeRect(-165, -62, 330, 124); g.strokeRect(-156, -53, 312, 106);
  const words = STAMP[it.use].split(' '), cut = words.length > 3 && words[words.length - 1] === 'USE' ? 2 : words.length - 2;
  [words.slice(0, cut).join(' '), words.slice(cut).join(' ')].forEach((t, k) => text(t, 0, -6 + k * 42, `42px ${BEBAS}`, '#8c3224', { space: 2, most: 290 })); g.restore();
  g.strokeStyle = 'rgba(119,91,51,.4)'; g.lineWidth = 4; g.setLineDash([12, 9]); g.beginPath(); g.moveTo(x + 40, foot + 74); g.lineTo(x + w - 40, foot + 74); g.stroke(); g.setLineDash([]);
  lines(remark(kind, cm), foot + 126, 44, `italic 36px ${SERIF}`, INK, w - 90);
  text('CAUGHT IN THE REACTOR POOL · GLOWINGFUTURES.XYZ', W / 2, H - 66, `34px ${BEBAS}`, CREAM, { space: 3 });
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('No picture'))), 'image/png'));
}
/** What a post about it says to begin with. He can change it before he sends it. */
export const words = (kind: Kind, cm: number) => { const s = STAMP[CATCHES[kind].use]; return `Caught in the reactor pool: ${CATCHES[kind].name}, ${cm.toFixed(1)} cm. ${s[0]}${s.slice(1).toLowerCase()}.`; };
