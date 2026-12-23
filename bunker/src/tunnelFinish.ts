import { type Ctx, dot, line } from './mineThings';
import { rng } from './draw';

/** Light from the upper left, with a narrow return in shadow. */
export function metal(ctx: Ctx, x: number, y: number, w: number, h: number, colours: string[]) {
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  colours.forEach((col, i) => g.addColorStop(i / (colours.length - 1), col));
  return g;
}

export function bolt(ctx: Ctx, x: number, y: number, r = 1.8) {
  dot(ctx, x, y + 0.8, r + 0.5, r + 0.5, '#182022');
  dot(ctx, x, y, r, r, '#78817b');
  dot(ctx, x - r * 0.25, y - r * 0.4, r * 0.6, r * 0.35, '#fff1c8');
}

export function bevel(ctx: Ctx, x: number, y: number, w: number, h: number, pins = true) {
  ctx.fillStyle = metal(ctx, x, y, w * 0.55, h, ['#fff8d64d', '#ffffff00', '#34160338']);
  ctx.fillRect(x, y, w, h);
  line(ctx, [[x, y + h], [x, y], [x + w, y]], '#fff9d995', 1.4);
  line(ctx, [[x + w, y], [x + w, y + h], [x, y + h]], '#130e09a6', 2);
  if (pins) for (const u of [x + 3, x + w - 3]) for (const v of [y + 3, y + h - 3]) bolt(ctx, u, v, 1.1);
}

/** The same stocky animal in two jobs. Each oval follows the axis of a limb. */
export function bear(ctx: Ctx, x: number, seated: boolean) {
  const rand = rng(436), brown = ['#edb66a', '#a06333', '#482717'],
    hot = ['#ffb56f', '#c7572d', '#702719'], cold = ['#ddfaff', '#79acc9', '#25455d'];
  function coat(u: number, y: number, a: number, b: number, tilt = 0, tones = brown) {
    ctx.save(); ctx.translate(x + u, y); ctx.rotate(tilt); ctx.scale(1, b / a);
    const g = ctx.createRadialGradient(-a * 0.32, -a * 0.42, 0, 0, 0, a);
    tones.forEach((c, i) => g.addColorStop(i / 2, c));
    dot(ctx, 0, 0, a, a, g);
    for (let i = 0; i < a * 3; i++) {
      const t = rand() * 6.28, r = Math.sqrt(rand()) * (a - 1);
      const p = Math.cos(t) * r, q = Math.sin(t) * r;
      line(ctx, [[p, q], [p + p / a, q + 1.3]], i % 2 ? '#ffefba4a' : '#25150840', 0.8);
    }
    ctx.restore();
  }
  const y = seated ? 21 : 42, face = seated ? hot : brown;
  dot(ctx, x, seated ? 60 : 89, 22, 3, '#1e161080');
  for (const s of [-1, 1]) {
    if (!seated) {
      coat(s * 20, 44, 8, 19, s * 0.29);
      coat(s * 21, 24, 6.7, 19, -s * 0.32);
      coat(s * 14, 8, 8, 6);
      for (const i of [-4, 0, 4]) coat(s * 14 + i, 5, 2.3, 3);
    }
    coat(s * 10, seated ? 57 : 75, 10, 13, -s * 0.2, seated ? cold : brown);
    if (seated) coat(s * 11, 68, 8, 12, -s * 0.16, cold);
    const foot = seated ? 75 : 86;
    coat(s * 13, foot, 10, 6, 0, seated ? cold : brown);
    for (const i of [-4, 0, 4]) dot(ctx, s * 13 + x + i, foot + 2, 1.1, 1.7, seated ? '#ecfcff' : '#362219');
  }
  coat(0, y + 19, 18, 20, 0, seated ? ['#f68d49', '#aa745c', '#394f61'] : brown);
  coat(-1, y + 23, 12, 12, 0, ['#ffd992', '#cf955d', '#87512c']);
  for (const s of [-1, 1]) {
    if (seated) {
      coat(s * 16, 42, 7, 14, -s * 0.25, face);
      coat(s * 12, 52, 7, 10, s * 1.12);
      coat(s * 6, 54, 6, 5, 0, cold);
    }
    coat(s * 14, y - 10, 6, 6, 0, face);
    dot(ctx, x + s * 14, y - 10, 3.5, 3.4, '#602d20');
  }
  coat(0, y, 17.5, 15.5, 0, face);
  for (const s of [-1, 1]) {
    const u = x + s * 7;
    if (seated) line(ctx, [[u - 3, y - 2], [u, y - 1], [u + 3, y - 2]], '#351712', 1.8);
    else {
      dot(ctx, u, y, 2, 2.3, '#1f130c'); dot(ctx, u - 0.5, y - 0.7, 0.8, 0.8, '#fff7d8');
      line(ctx, [[u - s * 2, y - 4], [u + s * 3, y - 3]], '#53351d', 1.6);
    }
  }
  coat(-1, y + 7, 9, 7, 0, ['#ffe4b8', '#e8b780', '#905433']);
  dot(ctx, x - 1, y + 4, 4.3, 3, '#291b13');
  dot(ctx, x - 2, y + 3, 1.9, 0.8, '#ab9582');
  line(ctx, [[x - 1, y + 6], [x - 1, y + 9], [x + 3, y + (seated ? 7 : 9)]], '#502b18', 1.2);
  if (seated) return;
  const brass = metal(ctx, x - 16, 0, 32, 0, ['#935215', '#ffe785', '#dc9424', '#854011']);
  ctx.fillStyle = brass; ctx.beginPath(); ctx.ellipse(x, 32, 16, 14, 0, Math.PI, 0); ctx.fill();
  dot(ctx, x, 34, 19, 4, '#412412'); dot(ctx, x, 32, 19, 3.5, brass);
  line(ctx, [[x - 2, 19], [x - 3, 29]], '#ffdb72', 3);
  bolt(ctx, x - 3, 27, 4);
  dot(ctx, x - 3, 27, 2.8, 2.8, '#fff2bb');
}
