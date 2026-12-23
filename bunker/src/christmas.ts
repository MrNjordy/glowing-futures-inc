import { render } from './toon';
import { winterCap } from './cast';
import type { BunkerScene } from './BunkerScene';
import { canvas, put, KEEP } from './draw';
import { CHRISTMAS } from './season';

type Pen = CanvasRenderingContext2D;
const enamel = ['#e43929', '#ffc550', '#52e6d0', '#fff1b7'];

function oval(p: Pen, x: number, y: number, w: number, h: number, colour: string | CanvasGradient, a = 0) {
  p.beginPath(); p.ellipse(x, y, w, h, a, 0, Math.PI * 2);
  p.fillStyle = colour; p.fill();
}

function stripe(p: Pen, left: number, right: number, light: string, mid: string, dark: string) {
  const g = p.createLinearGradient(left, 0, right, 0);
  g.addColorStop(0, mid); g.addColorStop(.26, light); g.addColorStop(.58, mid); g.addColorStop(1, dark);
  return g;
}

function bulb(p: Pen, x: number, y: number, i: number, r: number) {
  const colour = enamel[i % 4];
  oval(p, x, y + 1, r + .8, r + 1, '#13251ee0');
  p.shadowBlur = r * 2; p.shadowColor = colour;
  oval(p, x, y, r, r, colour); p.shadowBlur = 0;
  oval(p, x - r * .3, y - r * .32, r * .39, r * .32, '#fff9db');
}

// Painted into the existing wall decals, above the lamps and pipework.
export function garland(p: Pen, width: number, spans: number) {
  p.save();
  const length = (width - 44) / spans;
  for (let n = 0; n < spans; n++) {
    const x = 22 + n * length, drop = (t: number) => 8 + 72 * t * (1 - t);
    for (let i = 0; i <= 56; i++) {
      const t = i / 56, u = x + length * t, v = drop(t);
      oval(p, u, v + 3, 8, 6, '#142e24aa');
      oval(p, u, v, 8, 4, i % 2 ? '#165041' : '#237456', i % 2 ? .56 : -.56);
      oval(p, u, v - 3, 5, 1.7, '#67a86a', -.35);
    }
    for (let i = 0; i < 9; i++) {
      const t = (i + .5) / 9;
      bulb(p, x + length * t, drop(t) + 5, i + n, 3.5);
    }
    if (!n) continue;
    for (const side of [-1, 1]) {
      oval(p, x + side * 5, 19, 4, 10, '#a02721', -side * .4);
      oval(p, x + side * 8, 11, 10, 7, '#da382a', -side * .27);
      oval(p, x + side * 10, 9, 6, 2, '#ff8062', -side * .27);
    }
    bulb(p, x, 12, 1, 5);
  }
  p.restore();
}

// Local origin is the centre of the soil. The planter keeps its solid and shadow.
export function spruce(p: Pen, x: number, y: number) {
  p.save(); p.translate(x, y); p.scale(1.32, 1.32);
  oval(p, 0, 0, 15, 6, '#261c13');
  p.fillStyle = stripe(p, -6, 6, '#b16b38', '#81421e', '#3a2216');
  p.fillRect(-6, -28, 12, 29);
  p.lineJoin = 'round';
  for (let k = 0; k < 4; k++) {
    const w = 46 - k * 8, base = -18 - k * 24;
    const green = stripe(p, -w, w, '#51aa70', '#197050', '#0b382f');
    p.beginPath(); p.moveTo(0, base - 51);
    p.quadraticCurveTo(-w * .6, base - 19, -w, base);
    for (let i = 0; i < 7; i++) {
      const a = i / 7, b = (i + 1) / 7;
      p.quadraticCurveTo(w * (a + b - 1), base + 8 + 20 * a * (1-a), w * (2*b - 1), base + 20*b*(1-b));
    }
    p.quadraticCurveTo(w * .6, base - 19, 0, base - 51);
    p.strokeStyle = '#102f28'; p.lineWidth = 3; p.stroke(); p.fillStyle = green; p.fill();
    for (let j = -3; j <= 3; j++) {
      const u = j * w / 4, v = base - Math.abs(j) * 2;
      oval(p, u, v - 5, 4, 10, j < 1 ? '#66b97088' : '#36856499', -j * .22);
      oval(p, u - 2, v - 6, 1, 6, '#96dc854d', -j * .22);
    }
    p.beginPath();
    for (let i = 0; i <= 32; i++) {
      const t = i / 32;
      p.lineTo(w * (t * 1.58 - .79), base - 13 + 6 * Math.sin(Math.PI * t) + (k % 2 ? 1 : -1) * (t - .5) * 7);
    }
    p.strokeStyle = '#703618'; p.lineWidth = 4; p.stroke();
    p.strokeStyle = '#ffdc75'; p.lineWidth = 2.5; p.stroke();
    for (let i = 0; i < 7 - k; i++) {
      const t = i / (6 - k);
      const bx = w * (t * 1.58 - .79);
      const by = base - 11 + 6 * Math.sin(Math.PI * t) + (k % 2 ? 1 : -1) * (t - .5) * 7;
      if ((i + k) % 2 === 0) {
        // Lacquered red baubles hanging below the string of lights.
        p.fillStyle = '#ffe495'; p.fillRect(bx - 2, by - 2, 4, 5);
        oval(p, bx, by + 6, 5.6, 6, '#491d1b');
        oval(p, bx, by + 5, 5, 5.3, stripe(p, bx-5, bx+5, '#ff6951', '#e51f22', '#850e1d'));
        oval(p, bx - 1.6, by + 3, 1.3, 1.6, '#fff6de');
      } else bulb(p, bx, by, (i + k) % 4 === 1 ? 3 : 1, 3.6);
    }
  }
  p.translate(0, -135);
  const halo = p.createRadialGradient(0, 0, 3, 0, 0, 29);
  halo.addColorStop(0, '#fff9acdd'); halo.addColorStop(1, '#ffac2300');
  oval(p, 0, 0, 29, 29, halo);
  p.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5, r = i % 2 ? 9 : 21;
    p.lineTo(Math.sin(a) * r, -Math.cos(a) * r);
  }
  p.lineWidth = 3; p.strokeStyle = '#864518'; p.stroke();
  p.shadowColor = '#ffc137'; p.shadowBlur = 11;
  p.fillStyle = stripe(p, -14, 14, '#fff7ae', '#ffc13e', '#e98324'); p.fill();
  bulb(p, 0, 0, 3, 5);
  p.restore();
}

function feltHat(p: Pen) {
  p.lineJoin = 'round'; p.lineWidth = 4; p.strokeStyle = '#69221c';
  p.beginPath(); p.moveTo(14, 64);
  p.quadraticCurveTo(24, 5, 69, 6); p.quadraticCurveTo(99, 5, 112, 47);
  p.quadraticCurveTo(98, 38, 88, 36); p.lineTo(104, 66); p.closePath();
  p.stroke(); p.fillStyle = stripe(p, 13, 105, '#ff5741', '#d73124', '#921e19'); p.fill();
  oval(p, 87, 41, 4, 17, '#951a18', -.4);
  oval(p, 39, 26, 4, 13, '#ff9770', .83);
  oval(p, 58, 69, 54, 18, '#55271cc9');
  oval(p, 58, 67, 52, 16, '#ceb592');
  oval(p, 58, 64, 51, 14, stripe(p, 5, 110, '#fffdeb', '#fff1ce', '#ddb992'));
  oval(p, 110, 49, 15, 15, '#a77959');
  oval(p, 109, 47, 14, 14, '#ffedc9');
  oval(p, 105, 43, 7, 6, '#fffef0');
}

// Doris and Isotope have their own sprite sheets. Follow the head in each view,
// including the cat's mirrored walk, nap, stretch and grooming frames.
export function fitHat(scene: BunkerScene, target: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite, kind: 'walking' | 'cat') {
  if (!CHRISTMAS || target.scene !== scene) return;
  const cat = kind === 'cat', key = cat ? 'christmasFelt' : 'christmasDoris';
  if (!scene.textures.exists(key)) {
    if (cat) {
      const { c, ctx } = canvas(128, 90);
      feltHat(ctx); put(scene, key, c);
    } else {
      // Render the same cap from the eight bearings of the walk sheet.
      const { c, ctx } = canvas(80 * 8, 64);
      const shapes = winterCap.shapes!({ arms: 'rest', blink: false });
      for (const [v, turn] of [0,-2,2,4,-1,-3,1,3].entries()) {
        const pixels = render(shapes, turn * Math.PI / 4, 80, 64, 72, .42);
        ctx.putImageData(new ImageData(pixels, 80, 64), v * 80, 0);
      }
      put(scene, key, c);
      const tex = scene.textures.get(key);
      for (let i = 0; i < 8; i++) tex.add(i, 0, i * 80, 0, 80, 64);
    }
    KEEP.add(key);
  }
  const hat = scene.add.image(0, 0, key).setVisible(false);
  if (cat) hat.setOrigin(58/128, 67/90);
  else hat.setOrigin(.5, 36/64).setPipeline('Light2D');
  scene.flat(hat);
  // Sync immediately, including when a neighbour snapshot hides the crew.
  return () => {
    hat.setVisible(target.visible);
    if (!target.visible) return;
    const frame = Number(target.frame.name);
    let dx, dy, size;
    if (kind === 'walking') {
      const v = Math.floor(frame / 25);
      dx = ([52,46,58,52,44,51,60,50][v] - 52) * target.scaleX;
      dy = ([36,31,31,31,33,30,33,30][v] - target.displayOriginY) * target.scaleY;
      hat.setFrame(v);
      size = .96;
    } else {
      const v = Math.floor(frame / 32), pose = frame % 32;
      let x = [48,54,63,56,48][v], y = [31,30,29,24,23][v];
      if (pose >= 20) {
        x = [56,56,54,56,58,63,67,54,55,57,57,56][pose-20];
        y = [51,51,30,33,38,42,46,30,32,34,36,38][pose-20];
      }
      dx = (x - 48) * target.scaleX * (target.flipX ? -1 : 1);
      dy = (y - 65) * target.scaleY;
      size = .18;
    }
    hat.setPosition(target.x + dx, target.y + dy).setScale(size).setFlipX(target.flipX)
      .setDepth(target.depth + .0001).setAlpha(target.alpha);
  };
}
