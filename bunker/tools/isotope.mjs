// Run from bunker. Bake with the employee renderer so phones only animate a sheet.
import { createServer } from 'vite';
import sharp from 'sharp';
globalThis.location = { pathname: '/', search: '' };
const vite = await createServer({
  configFile: false, server: { middlewareMode: true, watch: null, ws: false },
  optimizeDeps: { noDiscovery: true, include: [] },
  plugins: [{
    name: 'offline-portrait', enforce: 'pre',
    resolveId(id) { if (id === 'phaser' || id === './dweller') return '\0offline'; },
    load(id) { if (id === '\0offline') return 'export default {}; export const DIRS = [];'; },
  }],
});
const { render, hex } = await vite.ssrLoadModule('/src/toon.ts').finally(() => vite.close());
const W = 96, H = 88, feet = 65, pitch = .38;
const [fur, gold, rust, milk, ink, pink, teal, brass, lime, white] =
  ['#ed802e','#ffab46','#a8431c','#fff0cd','#301e22','#fa8774','#168475','#ffbf36','#c6ff68','#ffffff'].map(hex);
const tau = 2*Math.PI;

// Model axes are right, up, forward. Each row has eight idle, twelve walk,
// two nap, five stretch and five paw-wash frames.
function pose(frame) {
  const parts = [];
  const add = (c,r,base,shade,spec=.04) => parts.push({c,r,base,shade,spec});
  const walk = frame >= 8 && frame < 20, nap = frame === 20 || frame === 21;
  const stretch = frame >= 22 && frame < 27 ? (frame-21)/5 : 0;
  const wash = frame >= 27 ? (frame-26)/5 : 0;
  const phase = walk ? tau*(frame-8)/12 : tau*frame/8;
  const breath = nap ? frame-20 : walk ? -.85*Math.cos(2*phase) : .5*Math.sin(phase);
  const rump = nap ? 9 : 17 + breath + 3*stretch;
  const chest = nap ? 9 : 18 + breath - 10*stretch;
  const stripe = ([x,y,z]) => y > -.15 && Math.cos(z*13+Math.abs(x)*2) > .58 ? rust : null;
  add([0,(rump+chest)/2,0],[10,10,17],fur,stripe);
  add([0,rump,-10],[10.5,10,10],fur,stripe);
  add([0,chest,10],[10,10,10],fur);
  add([0,chest-2,15],[8,8,6],milk);

  // Four staggered footfalls. Move a planted paw back as the body advances.
  for (const front of [false,true]) for (const side of [-1,1]) {
    const t = (phase + (side < 0 ? Math.PI : 0) + (front ? 1.4 : 0)) % tau;
    const stride = walk ? 7*Math.cos(t) : 0;
    const raise = front && side === -1 ? wash*15 : 0;
    const lift = raise + (walk ? Math.max(0,-5*Math.sin(t)) : 0);
    const hip = front ? chest : rump, x = side*6, z = front ? 11 : -11;
    const toe = z + stride + (front ? 20*stretch + wash*18 : 0);
    if (!nap) {
      add([x,hip-3+lift*.22,z+stride*.35],[4.9,7.5,5],fur);
      for (let i=1;i<=4;i++) {
        const u = i/4;
        add([x,hip-3+(lift+6-hip)*u,z+(toe-z)*u],[3.1,3.7,3.3],i===4?milk:fur);
      }
      add([x,2.7+lift,toe+1],[3.6,2.8,4.4],milk);
    }
  }
  const sway = walk ? Math.sin(phase) : Math.sin(phase+.8);
  for (let i=0;i<=20;i++) {
    const u = i/20;
    const pos = nap
      ? [-14*Math.sin(u*2.55),5,-14+u*34]
      : [u*(10+7*sway),rump+23*u-5*Math.sin(tau*u),-15-15*Math.sin(2.5*u)];
    add(pos,[3.6,3.7,3.6],i>16 ? lime : i%6<2 ? rust : fur,undefined,.09);
  }

  const head = nap ? 13+breath*.55 : 29+breath-15*stretch-6*wash;
  const nose = nap ? 14 : 15+5*stretch+wash*2;
  const tilt = nap ? -4 : -3*wash;
  add([0,head-9,nose],[10,3,9],teal);
  add([0,head-11,nose+9],[3,3,1.7],brass,undefined,.35);
  add([tilt,head,nose],[15,13.7,13],gold,([x,y,z]) => {
    if (y > .38+Math.abs(x)*.65 && Math.abs(x)<.44 && Math.cos(x*20)>.1) return rust;
    if (z < .34 && y > -.4 && Math.cos(y*17-z*3) > .55) return rust;
    return y < -.2 && z > .35 ? milk : null;
  });
  const blink = nap || frame===7 || wash>.55 || stretch>.7;
  for (const side of [-1,1]) {
    // Rounded tapered ears with a recessed pink centre.
    const twitch = frame===3 && side===1 ? 4 : 0;
    for (let i=0;i<=7;i++) {
      const u = i/7, r = 6.3-5.1*u;
      const x = tilt+side*(9+(4+twitch)*u), y = head+8+(10-twitch)*u;
      add([x,y,nose],[r,3-u,r*.78],fur);
      if (i<6) add([x,y,nose+r*.55],[r*.64,1.7,r*.3],pink);
    }
    const eye = tilt+side*6.5;
    add([eye,head+1,nose+11],[3.5,blink ? .68 : 4,1.6],ink);
    if (!blink) {
      add([eye,head+1,nose+12],[2.8,3.3,1.1],lime);
      add([eye,head+1,nose+12.8],[1.65,2.8,.8],ink);
      add([eye-.65,head+2.35,nose+13.5],[.93,.93,.6],white);
    }
    add([tilt+side*3.3,head-4.7,nose+11],[5.4,4.1,4.5],milk);
    for (const h of [-1,1]) add([tilt+side*5,head-5+h,nose+15],[.45,.42,.42],rust);
  }
  add([tilt,head-2.8,nose+15],[2.1,1.35,1.25],ink);
  return parts;
}

function bake(frame,yaw) {
  const pixels = Buffer.from(render(pose(frame),yaw,W,H,feet,pitch));
  const c = Math.cos(yaw), s = Math.sin(yaw);
  // Feather the contact shadow and bleed a little light from exposed lime areas.
  const glow = new Float32Array(W*H);
  for (let i=0;i<W*H;i++) {
    const k = i*4;
    if (pixels[k+1]<190 || pixels[k+1]-pixels[k]<28 || pixels[k+2]>150) continue;
    for (let y=-8;y<=8;y++) for (let x=-8;x<=8;x++)
      glow[i+y*W+x] += .009*Math.exp(-(x*x+y*y)/28);
  }
  for (let i=0;i<W*H;i++) {
    const x = i%W-W/2, y = (Math.floor(i/W)-feet)/Math.sin(pitch);
    const radius = ((x*c-y*s)/12)**2+((x*s+y*c)/21)**2;
    const shadow = .46*Math.exp(-radius*1.45);
    const light = Math.min(.3,glow[i]);
    const k = i*4, alpha = pixels[k+3]/255;
    const a = alpha+(1-alpha)*(light+shadow*(1-light));
    if (a < .005) continue;
    for (let j=0;j<3;j++) pixels[k+j] = Math.min(255, Math.round(
      (pixels[k+j]*alpha*(1-light*.5)+lime[j]*light*(1-alpha*.5)+20*shadow*(1-light)*(1-alpha))/a));
    pixels[k+3] = Math.round(a*255);
  }
  return pixels;
}

const tiles = [];
for (const yaw of [0,.72,Math.PI/2,2.4,Math.PI]) {
  for (let i=0;i<32;i++) {
    const index = tiles.length;
    tiles.push({ input:bake(i,yaw), raw:{width:W,height:H,channels:4},
      left:index%16*W, top:Math.floor(index/16)*H });
  }
}
await sharp({create:{width:16*W,height:10*H,channels:4,background:'#00000000'}})
  .composite(tiles).png().toFile('public/sprites/isotope.png');
