import { fineCanvas } from './fine';
import { C, text } from './decor';
import { type Pt, box, canvas, onFront, poly, standing } from './draw';
import { HH, HW } from './iso';

// What the West Corridor is furnished with, all drawn in code: the bench under the window,
// the water cooler, the light and the ceiling rail it hangs from, Dave's cupboard, the
// clock over it, the cinema case that is kept for Chet's film poster, the sign on the
// glass, and the bear who works the mine lift.

type Ctx = CanvasRenderingContext2D;
const ink = 'rgba(37,17,10,.65)';

const round = (ctx: Ctx, x: number, y: number, w: number, h: number, r: number, col: string) => { ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); };
const dot = (ctx: Ctx, x: number, y: number, rx: number, ry: number, col: string) => { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); };
function line(ctx: Ctx, pts: Pt[], col: string, width = 1) {
  ctx.strokeStyle = col; ctx.lineWidth = width; ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath(); for (const p of pts) ctx.lineTo(...p); ctx.stroke();
}

// Rounded projected faces, with a warm edge where the enamel or vinyl catches the tube.
function finish(ctx: Ctx, corners: Pt[], radius: number, colours: string[]) {
  const [a,b,c,d] = corners;
  const g = ctx.createLinearGradient(...a, ...c);
  colours.forEach((colour, i) => g.addColorStop(i / (colours.length - 1), colour));
  ctx.beginPath(); ctx.moveTo((a[0]+d[0])/2, (a[1]+d[1])/2);
  corners.forEach((p,i) => ctx.arcTo(...p, ...corners[(i+1)%4], radius));
  ctx.closePath(); ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = ink; ctx.lineWidth = 1.2; ctx.stroke();
}

function stud(ctx: Ctx, x: number, y: number, r = 1.6) {
  dot(ctx,x,y,r,r,ink); dot(ctx,x-.3,y-.5,r*.68,r*.58,'#f6d890');
}

/** The bench: brass legs, two brick-red cushions, one of them mended. Its front looks into the corridor. */
export function paintBench(w: number, h: number) {
  const s = standing(w, h, 34, 10), { ctx, P } = s;
  ctx.save(); ctx.shadowBlur = 6; ctx.shadowColor = 'rgba(8,16,13,.7)';
  poly(ctx, [P(0, 0), P(w + 0.04, 0), P(w + 0.04, h + 0.05), P(0, h + 0.05)], 'rgba(10,18,15,.35)'); ctx.restore();
  for (const u of [0.08, w / 2 - 0.03, w - 0.14]) for (const v of [0.04, h - 0.1]) {
    dot(ctx, ...P(u+.03,v+.03), 5, 2.6, 'rgba(12,18,13,.55)');
    box(ctx, P, u, v, u + 0.06, v + 0.06, 0, 15, ['#d8a94c', '#a87a2c', '#7a561c']);
    line(ctx, [P(u+.01,v+.06,2),P(u+.01,v+.06,12)], '#ffe0a0', 1.3);
  }
  box(ctx, P, 0, 0, w, h, 14, 18, ['#7a4a26', '#6a4022', '#4a2a14']);
  for (const [a, b] of [[0.02, w / 2 - 0.015], [w / 2 + 0.015, w - 0.02]]) {
    const top = (u: number, v: number) => P(u,v,24);
    const front = h-.01;
    finish(ctx, [top(a,front),top(b,front),P(b,front,18),P(a,front,18)], 2, ['#963e2c','#582018']);
    finish(ctx, [top(b,front),top(b,.02),P(b,.02,18),P(b,front,18)], 2, ['#742819','#401714']);
    finish(ctx, [top(a,.02),top(b,.02),top(b,front),top(a,front)], 4, ['#d87552','#a64331','#76291f']);
    line(ctx, [top(a+.06,front),top(b-.06,front)], '#f4a677', 1.2);
    ctx.save(); ctx.setLineDash([2,2]);
    line(ctx,[top(a+.06,.07),top(b-.06,.07),top(b-.06,h-.07),top(a+.06,h-.07),top(a+.06,.07)],'rgba(255,212,162,.65)',.85);
    ctx.restore();
    for (const t of [.3,.7]) {
      const [x,y] = top(a+(b-a)*t,h/2);
      dot(ctx,x,y+1,2.8,1.8,'#d47954'); dot(ctx,x,y,2.6,1.6,'#65251b');
    }
  }
  const u = w * 0.76, v = h * 0.62; // the mend
  poly(ctx, [P(u, v - 0.07, 24.5), P(u + 0.15, v - 0.07, 24.5), P(u + 0.15, v + 0.06, 24.5), P(u, v + 0.06, 24.5)], '#3f7d70');
  for (const du of [.02,.08,.14]) line(ctx,[P(u+du,v-.09,25),P(u+du,v-.04,25)],'#f4ca86');
  return s;
}

// One small transparent sprite shared by the rising bubbles and their surface rings.
export function paintBubble() {
  const { c, ctx } = canvas(12, 12);
  dot(ctx, 6, 6, 4.5, 4.5, 'rgba(30,74,53,.35)');
  ctx.lineWidth = 1.5; ctx.strokeStyle = '#d8f8bd'; ctx.stroke();
  dot(ctx, 4.5, 4, 1.4, 1.2, '#f6ffeb');
  return c;
}

/** The water cooler: dark enamel, a glass bottle of faintly green water, paper cups on its side. */
export function paintCooler(rand: () => number) {
  const s = standing(0.6, 0.5, 132, 10), { ctx, P } = s;
  dot(ctx, ...P(0.32, 0.32), 30, 12, 'rgba(0,0,0,0.35)');
  box(ctx, P, 0.05, 0.05, 0.55, 0.45, 0, 6, ['#22332f', '#1b2a26', '#131e1b']);
  box(ctx, P, 0.05, 0.05, 0.55, 0.45, 6, 74, ['#7d9088', '#5f746c', '#42544e']);
  finish(ctx, [P(.05,.45,74),P(.55,.45,74),P(.55,.45,6),P(.05,.45,6)], 3, ['#889b90','#566f68','#344c47']);
  finish(ctx, [P(.55,.45,74),P(.55,.05,74),P(.55,.05,6),P(.55,.45,6)], 3, ['#516961','#243935']);
  line(ctx, [P(0.05, 0.45, 74), P(0.55, 0.45, 74), P(0.55, 0.05, 74)], 'rgba(230,240,220,.45)', 1.4);
  line(ctx, [P(0.55, 0.45, 6), P(0.55, 0.45, 74)], 'rgba(230,240,220,.25)');
  onFront(ctx, P, 0.45, () => {
    ctx.fillStyle = '#b98a34'; ctx.fillRect(3.5, -66, 35, 3);
    for (const y of [-14,-11,-8]) line(ctx,[[12,y],[30,y]],'#263f39',1.5);
    for (const x of [6,36]) stud(ctx,x,-64.5,1.2);
    round(ctx, 9, -58, 24, 22, 3, '#1f302c');                                    // the recess, its tap and tray
    round(ctx, 17, -57, 8, 6, 2, '#a9b2a8'); round(ctx, 19, -52, 4, 5, 1, C.red);
    ctx.fillStyle = '#8c9a92'; ctx.fillRect(11, -38, 20, 2);
    round(ctx, 7, -30, 28, 13, 1.5, '#d6cba8'); text(ctx, 'MOSTLY', 21, -26.4, 4.6, C.teal); text(ctx, 'WATER', 21, -20.8, 4.6, C.teal);
  });
  // The bottle.
  const [x, y] = P(0.3, 0.25, 74);
  dot(ctx, x, y, 14, 8, '#2c3f39');
  const g = ctx.createLinearGradient(x - 17, 0, x + 17, 0); g.addColorStop(0, 'rgba(74,132,84,.85)'); g.addColorStop(0.4, 'rgba(122,186,108,.85)'); g.addColorStop(1, 'rgba(46,96,64,.9)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 10, y - 2); ctx.lineTo(x - 17, y - 11); ctx.lineTo(x - 17, y - 40); ctx.quadraticCurveTo(x - 17, y - 53, x, y - 54); ctx.quadraticCurveTo(x + 17, y - 53, x + 17, y - 40); ctx.lineTo(x + 17, y - 11); ctx.lineTo(x + 10, y - 2); ctx.closePath(); ctx.fill();
  ctx.lineWidth = 1.4; ctx.strokeStyle = 'rgba(20,50,34,.8)'; ctx.stroke();
  dot(ctx, x, y - 43, 15, 5, 'rgba(188,226,160,.45)');                            // the water line
  for (const k of [18, 30]) line(ctx, [[x - 16, y - k], [x, y - k + 3], [x + 16, y - k]], 'rgba(20,60,40,.3)');
  line(ctx, [[x - 11, y - 42], [x - 11, y - 14]], 'rgba(255,255,255,.4)', 2.4);
  for (let n = 0; n < 3; n++) dot(ctx, x - 6 + rand() * 16, y - 12 - rand() * 26, .85, .85, 'rgba(226,255,210,.45)');
  for (const k of [18,30]) {
    ctx.beginPath(); ctx.ellipse(x,y-k,16,4,0,0,Math.PI);
    ctx.strokeStyle = 'rgba(204,238,193,.36)'; ctx.lineWidth = 1.2; ctx.stroke();
  }
  line(ctx,[[x+12,y-37],[x+12,y-32]],'rgba(210,235,202,.4)',1.4);
  // The cups, in their tube.
  const [cx, cy] = P(0.55, 0.22, 66);
  round(ctx, cx - 1, cy - 2, 8, 26, 3, '#c9bf9f'); round(ctx, cx, cy + 20, 6, 7, 1, '#f0e8d0'); line(ctx, [[cx + 1, cy], [cx + 1, cy + 18]], 'rgba(255,255,255,.5)');
  round(ctx,cx-2,cy-3,10,4,1.5,'#263a36');
  for (let i=0; i<4; i++) line(ctx,[[cx,cy+11+3*i],[cx+6,cy+11+3*i]],'#95876d');
  return s;
}

/** The light, seen along the corridor: a rail on two arms off the top of the wall, two short
 * chains, a long enamel shade and its tube. The point it is placed by is the tube's middle. */
export const FIXTURE = { w: 170, h: 170, x: 85, y: 112 };
export function paintFixture(drop: number, out: number) {
  const { w, h, x: x0, y: y0 } = FIXTURE, { c, ctx } = fineCanvas(w, h), k = HH / HW;
  const at = (x: number, dy: number): Pt => [x, y0 + (x - x0) * k + dy];
  // The arms: from the wall's top (behind it, up to the right) out to the rail.
  for (const x of [38, 122]) { const [ax, ay] = at(x, -drop), bx = ax + out * HW, by = ay - out * HH + 60; line(ctx, [[bx, by], [bx, by - 44], [ax, ay]], '#1d2c28', 5); line(ctx, [[bx, by], [bx, by - 44], [ax, ay]], '#6d827a', 2); round(ctx, bx - 5, by - 3, 10, 7, 1.5, '#33453f'); }
  poly(ctx, [at(8, -drop - 4), at(162, -drop - 4), at(162, -drop + 4), at(8, -drop + 4)], '#1d2c28');
  poly(ctx, [at(8, -drop - 4), at(162, -drop - 4), at(162, -drop - 1), at(8, -drop - 1)], '#6d827a');
  line(ctx,[at(9,-drop-4),at(161,-drop-4)],'#a7b8a7',1.3);
  for (const x of [14,38,122,156]) stud(ctx,...at(x,-drop),1.9);
  for (const x of [46, 124]) { line(ctx, [at(x, -drop + 3), at(x, -12)], '#1d2c28', 4); for (let z = -drop + 6, i = 0; z < -11; z += 4, i++) { const [cx, cy] = at(x, z); ctx.strokeStyle = '#d8c48c'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.ellipse(cx, cy, i % 2 ? 0.9 : 2.2, 2.8, 0, 0, Math.PI * 2); ctx.stroke(); } }
  poly(ctx, [at(20, -13), at(150, -13), at(157, 0), at(13, 0)], '#2f5f57');
  poly(ctx, [at(20, -13), at(150, -13), at(151, -10.5), at(19, -10.5)], '#8fb5a5');
  line(ctx, [at(20, -13), at(150, -13), at(157, 0), at(13, 0), at(20, -13)], 'rgba(12,26,22,.8)', 1.2);
  for (const x of [46,124]) {
    stud(ctx,...at(x,-12),2.6);
    for (let i=-2; i<=2; i++) line(ctx,[at(x+i*4,-8),at(x+i*4-1,-5)],'#193a32',1.6);
  }
  line(ctx,[at(16,-2),at(154,-2)],'#9bc6ad',1.2);
  for (const x of [22,148]) stud(ctx,...at(x,-6));
  poly(ctx, [at(18, 0), at(152, 0), at(150, 3.5), at(20, 3.5)], '#f2fff6');
  return c;
}

/** Dave's cupboard: a low steel door, chained both ways, a hatch for his meals. 70×118. */
export function paintDave(ctx: Ctx, w: number, h: number, rand: () => number) {
  // In wall coordinates the top and right returns run back towards the upper right.
  round(ctx, 1, 2, w-1, h-2, 3, '#10221e');
  poly(ctx, [[1,7],[6,0],[w-1,0],[w-6,7]], '#b8c6ae');
  poly(ctx, [[w-6,7],[w-1,0],[w-1,h-7],[w-6,h]], '#2d4941');
  line(ctx, [[6,1],[w-2,1]], '#ebdfb9', 1.4);
  round(ctx, 0, 6, w-5, h-6, 3, '#1a302b');
  finish(ctx, [[2,7],[w-7,7],[w-7,h-2],[2,h-2]], 3, ['#b3c0a9','#778f83','#425b52']);
  // Pressed steel with a recessed centre and a bright lower bevel.
  round(ctx, 8, 12, w-20, h-18, 4, '#a4b59f');
  round(ctx, 8, 11, w-20, h-19, 4, '#273d36');
  finish(ctx, [[11,14],[w-13,14],[w-13,h-9],[11,h-9]], 3, ['#445e55','#779081','#50655a']);
  for (let n = 0; n < 16; n++) {
    ctx.fillStyle = `rgba(130,62,22,${0.15 + rand() * 0.3})`;
    ctx.fillRect(5 + rand() * (w - 16), h - 14 - rand() * 20, 1.5, 3 + rand() * 9);
  }
  for (const y of [20, h-30]) {
    round(ctx, 1, y+2, 8, 17, 2, '#21352f');
    const barrel = ctx.createLinearGradient(0,0,7,0);
    barrel.addColorStop(0,'#40564f'); barrel.addColorStop(.35,'#d5d6b9'); barrel.addColorStop(1,'#354840');
    ctx.fillStyle = barrel; ctx.fillRect(0,y,7,17);
    for (const dy of [0,5,12,17]) line(ctx,[[0,y+dy],[7,y+dy]],'#243830',1.2);
  }
  for (const x of [5,w-5]) for (const y of [58,86]) stud(ctx,x,y,4);
  for (const y of [49,52,55]) line(ctx,[[13,y],[35,y]],'#273d38',1.8);
  // The hatch, and yesterday's plate on its ledge.
  round(ctx, 16, h-28, 38, 18, 2, '#b3bda8');
  round(ctx, 16, h-29, 38, 17, 2, '#1e302c');
  round(ctx, 19, h-27, 33, 13, 1, '#0c1715');
  poly(ctx, [[19,h-27],[23,h-24],[23,h-16],[19,h-13]], '#50685d');
  poly(ctx, [[14,h-11],[19,h-17],[53,h-17],[49,h-11]], '#a9b2a8');
  round(ctx, 14, h-11, 35, 4, 1, '#31463e');
  line(ctx, [[14,h-11],[49,h-11]], '#e9e0bc', 1.4);
  dot(ctx, 34, h-14, 10, 3, '#7d7156');
  dot(ctx, 34, h-15, 10, 2.6, '#efe6cf'); dot(ctx, 34, h-15.5, 6, 1.4, '#c9bf9f');
  // The chains, corner to corner, and the lock.
  const chain = (x0: number, y0: number, x1: number, y1: number) => { const n = 13, a = Math.atan2(y1 - y0, x1 - x0); for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n; ctx.lineWidth = 3.4; ctx.strokeStyle = '#1a2320'; ctx.beginPath(); ctx.ellipse(x, y, 3.8, i % 2 ? 1 : 2.4, a, 0, Math.PI * 2); ctx.stroke(); ctx.lineWidth = 1.7; ctx.strokeStyle = '#c3cabd'; ctx.stroke(); } };
  ctx.save(); ctx.shadowOffsetY = 2; ctx.shadowColor = 'rgba(15,19,14,.55)';
  chain(5, 58, w - 5, 86); chain(5, 86, w - 5, 58);
  ctx.strokeStyle = '#d8dccf'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(w / 2, 70, 4.5, Math.PI, 0); ctx.stroke();
  round(ctx, w / 2 - 7.5, 70, 15, 12, 2, '#7a561c'); round(ctx, w / 2 - 6.5, 70.8, 13, 10, 1.5, '#e2b45a'); dot(ctx, w / 2, 75, 1.5, 1.5, '#3a2410'); ctx.fillStyle = '#3a2410'; ctx.fillRect(w / 2 - 0.6, 75, 1.2, 3.6);
  ctx.restore();
  line(ctx,[[30,72],[40,72]],'#ffe49b');
  // The sign, and Dave's own note.
  round(ctx, 8, 11, w - 13, 36, 1, 'rgba(0,0,0,.45)');
  poly(ctx, [[w-6,8],[w-4,6],[w-4,42],[w-6,44]], '#816141');
  round(ctx, 6, 8, w - 12, 36, 1, '#efe6cf'); ctx.fillStyle = C.red; ctx.fillRect(6, 8, w - 12, 18);
  line(ctx, [[7,8],[w-7,8]], '#ffd3a1', 1.2);
  for (const x of [9,w-9]) for (const y of [11,41]) stud(ctx,x,y,1.3);
  text(ctx, 'DO NOT OPEN', w / 2, 17.8, 11, '#fff6dc'); text(ctx, 'DAVE INSIDE', w / 2, 35.8, 11.4, '#22433c');
  ctx.save(); ctx.translate(53, 53); ctx.rotate(0.07); round(ctx, -13, -6, 26, 15, 0.5, '#f4dc84'); text(ctx, "DAVE'S LUNCH", 0, -1.6, 4.4, '#4a2a16'); text(ctx, '12:00', 0, 4.6, 6.2, C.red); ctx.restore();
}

/** The clock: round, cream face, brass rim, stopped at 11:57. */
export function paintClock(ctx: Ctx, x: number, y: number, r: number) {
  dot(ctx, x + 2, y + 3, r + 3, r + 3, 'rgba(0,0,0,.35)'); dot(ctx, x, y, r + 2.6, r + 2.6, '#b8892e'); dot(ctx, x, y, r, r, '#f2ead2');
  for (const [radius,colour] of [[r+2.6,ink],[r+1.6,'#ffe3a4'],[r,'#694921']] as const) {
    ctx.strokeStyle = colour; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x,y,radius,0,Math.PI*2); ctx.stroke();
  }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; ctx.fillStyle = C.teal; ctx.fillRect(x + Math.sin(a) * (r - 3) - 0.8, y - Math.cos(a) * (r - 3) - 0.8, 1.6, 1.6); }
  const hand = (a: number, len: number, wd: number) => line(ctx, [[x, y], [x + Math.sin(a) * len, y - Math.cos(a) * len]], '#1a1a18', wd);
  hand(((11 + 57 / 60) / 12) * Math.PI * 2, r * 0.55, 2.2); hand((57 / 60) * Math.PI * 2, r * 0.82, 1.4);
  dot(ctx, x, y, 1.5, 1.5, C.red); dot(ctx, x - r * 0.3, y - r * 0.35, r * 0.4, r * 0.4, 'rgba(255,255,255,.2)');
  round(ctx, x+r+6, y-5, 25, 16, 1, ink);
  round(ctx, x + r + 5, y - 7, 25, 16, 1, '#e8dcbc'); text(ctx, 'OUT OF', x + r + 17.5, y - 2.4, 5.4, C.red); text(ctx, 'ORDER', x + r + 17.5, y + 4.6, 5.4, C.red);
}

/** The cinema case, 112×124: brass, bulbs along the top, a square picture inside.
 * `picture` is Chet's film poster; until there is one, the stage waits for it. */
export const CASE = { tiles: 1.6, h: 124, pic: 98 };
export function paintCase(ctx: Ctx, w: number, h: number, picture?: CanvasImageSource) {
  round(ctx, 2, 3, w - 2, h - 3, 3, 'rgba(0,0,0,.35)'); round(ctx, 0, 0, w - 1, h - 1, 3, '#4a2f12'); round(ctx, 1.5, 1.5, w - 4, h - 4, 2.5, '#c08e36'); round(ctx, 4, 4, w - 9, h - 9, 1.5, '#3a1512');
  line(ctx,[[2,h-6],[2,3],[w-6,3]],'#ffe19a',1.5);
  line(ctx,[[w-3,5],[w-3,h-3],[5,h-3]],'#734116',1.4);
  for (const side of [2.5,w-3.5]) for (let y=25; y<h-5; y+=22) stud(ctx,side,y,1.4);
  text(ctx, picture ? 'NOW SHOWING' : 'NEXT ATTRACTION', w / 2, 13, 10.5, '#ffe2a0');
  for (const x of [9, w - 10]) { dot(ctx, x, 12.5, 3.2, 3.2, '#7a561c'); dot(ctx, x, 12.5, 2.2, 2.2, '#fff3c4'); }
  const s = CASE.pic, x = (w - s) / 2, y = 20;
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, s, s); ctx.clip();
  if (picture) { ctx.imageSmoothingQuality = 'high'; ctx.drawImage(picture, x, y, s, s); }
  else {
    ctx.translate(x, y); ctx.fillStyle = '#1a0f12'; ctx.fillRect(0, 0, s, s);
    poly(ctx, [[42, 0], [56, 0], [80, 84], [18, 84]], 'rgba(255,236,170,.2)');
    ctx.fillStyle = '#6a4022'; ctx.fillRect(0, 80, s, 18); ctx.fillStyle = '#8a5a30'; ctx.fillRect(0, 80, s, 2);
    dot(ctx, 49, 84, 27, 4.5, 'rgba(255,236,170,.4)');
    // A stool, and a hat on it. Whoever it belongs to is running late.
    for (const dx of [-7, 7]) line(ctx, [[49 + dx * 0.7, 66], [49 + dx, 84]], '#2a160c', 2.4);
    round(ctx, 39, 63, 20, 4, 1.5, '#2a160c');
    dot(ctx, 49, 61.5, 18, 4, '#7a4a26'); dot(ctx, 49, 60.5, 17, 3, '#b57a42');
    ctx.fillStyle = '#b57a42'; ctx.beginPath(); ctx.moveTo(39.5, 60); ctx.lineTo(41, 48); ctx.quadraticCurveTo(45, 44, 49, 49); ctx.quadraticCurveTo(53, 44, 57, 48); ctx.lineTo(58.5, 60); ctx.closePath(); ctx.fill();
    ctx.fillStyle = C.red; ctx.fillRect(39.8, 56, 18.4, 3.4); line(ctx, [[43, 50], [42, 55]], 'rgba(255,230,180,.6)', 1.4);
    // The curtains.
    for (const [a, b] of [[0, 21], [s - 21, s]]) for (let i = 0; i < 4; i++) { const cx = a + ((b - a) / 4) * i; ctx.fillStyle = i % 2 ? '#7a2018' : '#a83426'; ctx.fillRect(cx, 0, 5.4, 88 - (i % 2) * 2); }
    ctx.fillStyle = '#8e281c'; ctx.fillRect(0, 0, s, 9); for (let i = 0; i < 7; i++) dot(ctx, 7 + i * 14, 9, 7.4, 6, i % 2 ? '#8e281c' : '#a83426');
    for (const side of [0,s-21]) {
      for (let i=0; i<4; i++) line(ctx,[[side+1+5*i,14],[side+1+5*i,84]],'rgba(255,164,94,.38)');
      round(ctx,side,46,21,4,1,'#d89d43');
      line(ctx,[[side,84],[side+20,84]],'#d89d43',2);
    }
    for (let i=0; i<7; i++) stud(ctx,7+i*14,12);
    round(ctx, 23, 22, 52, 17, 1, 'rgba(26,15,18,.75)'); text(ctx, 'STILL NEXT', 49, 31.5, 13.5, '#ffe2a0');
  }
  ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, s, s); ctx.clip(); poly(ctx, [[x + 8, y], [x + 24, y], [x + 2, y + 50], [x - 14, y + 50]], 'rgba(255,255,255,.08)'); ctx.restore();
}

/** On the glass, in the last pane. */
export function paintGlassSign(ctx: Ctx, w: number, h: number) {
  round(ctx, 0, 0, w, h, 2, '#22433c'); round(ctx, 1.5, 1.5, w - 3, h - 3, 1.5, '#efe6cf');
  for (const x of [4,w-4]) for (const y of [4,h-4]) stud(ctx,x,y);
  for (const x of [7,w-19]) for (const y of [22,25]) line(ctx,[[x,y],[x+12,y]],'#ab792e',1.3);
  text(ctx, 'PLEASE DO NOT', w / 2, 10, 8, C.teal); text(ctx, 'TAP', w / 2, 23.5, 15, C.red); text(ctx, 'THE GLASS', w / 2, 37, 8.6, C.teal);
}

/** The mine lift's cage, 60×50, its lamp on, a bear in a hard hat at the lever. `wave`: he has seen somebody. */
export function paintCage(ctx: Ctx, w: number, h: number, wave: boolean) {
  const g = ctx.createRadialGradient(w / 2, 12, 2, w / 2, 24, 34); g.addColorStop(0, '#8a6a34'); g.addColorStop(1, '#2c2114'); ctx.fillStyle = g; ctx.fillRect(3, 6, w - 6, h - 9);
  const x = w / 2, fur = '#b57a42', light = '#dc9952';
  dot(ctx, x, 42, 10, 9, fur); dot(ctx, x, 43, 6, 6, '#e6b57a');
  line(ctx,[[x-8,34],[x+8,34]],C.red,3);
  for (const side of [-1,1]) {
    dot(ctx,x+side*10,20,4,4,fur); dot(ctx,x+side*10,20,2.5,2.5,'#632f1a');
    line(ctx,[[x+side*6,36],[x+side*5,44]],'#21524e',3);
    stud(ctx,x+side*5,40,1.3);
  }
  dot(ctx,x,25.5,11.5,10,'#683017');
  dot(ctx, x, 25, 10.5, 9.5, light); dot(ctx, x, 28.5, 5, 3.6, '#ffe0aa'); dot(ctx, x, 27, 1.8, 1.4, '#28180e');
  for (const s of [-1, 1]) dot(ctx, x + s * 4.4, 23.5, 1.4, 1.6, '#26170e');
  for (const side of [-1,1]) dot(ctx,x+side*4.4-.45,23,.65,.65,'#fffbea');
  line(ctx,[[x,28],[x,30],[x+2,29.5]],'#673620',.9);
  ctx.fillStyle = '#f0ac29'; ctx.beginPath(); ctx.ellipse(x, 18.5, 10, 8.5, 0, Math.PI, 0); ctx.fill(); round(ctx, x - 12, 17.4, 24, 2.8, 1.4, '#c9801c'); dot(ctx, x, 14, 2.4, 2.4, '#fff6cf');
  line(ctx,[[x-10,18],[x+10,18]],'#ffe18b',1.2);
  dot(ctx,x,14,3.6,3.6,'#463724'); dot(ctx,x,14,2.5,2.5,'#fff7cd');
  line(ctx, [[w - 11, 44], [w - 13, 32]], '#a9b2a8', 2); dot(ctx, w - 13, 31, 2.4, 2.4, C.red);                // the lever
  line(ctx, [[x + 8, 38], [w - 13, 34]], fur, 5);
  line(ctx, wave ? [[x - 8, 38], [x - 16, 28]] : [[x - 8, 38], [x - 11, 45]], fur, 5); if (wave) dot(ctx, x - 16.5, 27, 3.4, 3.4, light);
  if (wave) {
    dot(ctx,x-16.5,27,2,1.7,'#793f24');
    for (const dx of [-2,0,2]) dot(ctx,x-16.5+dx,24,.95,1.2,light);
  }
  ctx.fillStyle = '#4c5a54'; ctx.fillRect(0, 2, w, 5); ctx.fillRect(0, h - 5, w, 5); ctx.fillRect(1, 2, 3, h - 4); ctx.fillRect(w - 4, 2, 3, h - 4); ctx.fillStyle = '#8fa098'; ctx.fillRect(0, 2, w, 1.4);
  for (const x of [3,w-3]) for (const y of [5,h-3]) stud(ctx,x,y);
  for (let i=7; i<w-7; i+=8) line(ctx,[[i,h-1],[i+3,h-4]],'#edb853',2.5);
  ctx.fillStyle = 'rgba(12,18,16,.45)'; ctx.fillRect(4, h - 11, w - 8, 1.6);
}
