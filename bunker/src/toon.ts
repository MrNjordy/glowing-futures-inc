import { SANTA_HAT } from './season';
import {colours, type Employee} from './employee';
import { studio, castPass } from './polish';
import Phaser from 'phaser';
import { DIRS, type Dir } from './dweller';

// Experiment: a smooth, round-headed character in a cosy life-sim style (big round head,
// dot eyes with a shine, blush, a small smile), to sit in the painted room without a
// pixel filter. Nothing is drawn by hand: at load, a tiny ray tracer renders a few
// ellipsoids (head, pompadour, ears, body, arms, hands, legs, boots) with soft toon
// shading, seen from a little above like the room. The face, the jumpsuit's gold trim
// and the bottle-cap badge are painted onto the surfaces by their own coordinates, so
// they turn with him in every view. 5 views (S, SE, E, NE, N; the rest are mirrored),
// a 4-frame walk and an idle with a blink.

export type V = [number, number, number];
export type Shader = (q: V, n: V) => V | null; // q: point on the unit sphere of the shape; null = keep base
export type Shape = { c: V; r: V; base: V; shade?: Shader; spec?: number };

export const hex = (h: string): V => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const SKIN = hex('#f8d4b4'), SKIN_DARK = hex('#e7a98c'), HAIR = hex('#3a2418'), HAIR_LIGHT = hex('#7b5236');
const TEAL = hex('#1e9c8b'), TEAL_DARK = hex('#147366'), GOLD = hex('#eab23c'), GOLD_DARK = hex('#b07a1c');
const BOOT = hex('#5b3a24'), INK = hex('#2a1c16'), WHITE = hex('#ffffff'), BLUSH = hex('#f49a8c'), MOUTH = hex('#9a3b2e');
export const mix = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const sq = (x: number) => x * x;

// ---- the figure, in model units (1 unit = 1 texture pixel), feet at the origin ----
const HEAD_Y = 94, HEAD_R = 33;
const FRAME = hex('#121012'), LENS = hex('#1b2027'), LENS_LIGHT = hex('#3c4d5c');
export const lonlat = (q: V) => ({ lon: Math.atan2(q[0], q[2]), lat: Math.asin(Math.max(-1, Math.min(1, q[1]))) });

/** The face and hair, painted on the head by longitude/latitude. */
type Mood = 'smile' | 'blink' | 'grin';
function palette(e?:Employee){
 if(!e)return {SKIN,SKIN_DARK,HAIR,HAIR_LIGHT};
 const skin=hex(colours(e,'skin')),hair=hex(colours(e,'colour'));
 return {SKIN:skin, SKIN_DARK:mix(skin,hex('#652919'),.32),HAIR:hair,HAIR_LIGHT:mix(hair,hex('#ffdfad'),.32)}
}
function headShader(mood: Mood | boolean,e?:Employee): Shader {
  const t=e?.traits,{SKIN,SKIN_DARK,HAIR,HAIR_LIGHT}=palette(e);
  const iris=e?hex(colours(e,'eyeColour')):INK;
  const framed=!t||!t.glasses;
  const round=t?.glasses===1, goggles=t?.glasses===2;
  const brow=mix(HAIR,INK,.4);
  const eyeY=[.235,.265,.155][t?.eyes||0];
  const age=t?.age||0;
  const nose=[.046,.03,.079][t?.nose||0];
  const blink = mood === true || mood === 'blink', grin = mood === 'grin';
  return (q) => {
    const { lon, lat } = lonlat(q), c = Math.cos(lon);
    if(t){
      const x=Math.abs(lon);
      if((round||goggles)&&lat<.27&&lat>-.44){
        const d=Math.hypot(x-.37,lat+.07);
        if(d<.323 && d>(goggles?.219:.272))return goggles?GOLD:FRAME;
        if(goggles&&d<=.219)return Math.abs(x-.37+lat*.65)<.04?WHITE:TEAL_DARK;
        if((x<.1&&Math.abs(lat+.035)<.025)||(x>.665&&x<1.48&&Math.abs(lat)<.025))return FRAME;
      }
      if(t.facial===1&&x<.38&&Math.abs(lat+.336+.36*x*x)<.045+.014*Math.cos(11*x))return HAIR;
      if(t.facial===2&&lat<-.35-.12*Math.cos(lon*4)&&x<1.42&&(x>.31||lat<-.66))return HAIR;
      if(age===2&&x>.61&&x<.81&&Math.abs(lat+.17-(x-.61)*.22)<.017)return SKIN_DARK;
      if(age===1&&x>.42&&x<.74&&lat<-.26&&lat>-.37&&Math.sin(lon*67+lat*14)>.56&&Math.cos(lat*68)>.4)return SKIN_DARK;
      if(x<.16&&lat<-.18&&lat>-.35&&sq(lon/nose)+sq((lat+.27)/.039)<1)return SKIN_DARK;
    }
    if(studio && framed && lat<.26 && lat>-.43){
      const u=Math.abs(lon)-.37, y=lat+.04-u*.085;
      const d=(Math.abs(u)/(.302+y*.1))**4+(Math.abs(y)/.235)**4;
      if(d<1){
        if(d>.46)return y>.165 ? [98,57,31] : [26,21,23];
        const t=(lon>0?u:-u)+y*.58;
        if(y>.133)return [252,194,98];
        if(Math.abs(t+.108)<.035)return [133,208,197];
        if(Math.abs(t+.024)<.013)return [83,145,143];
        return mix([13,25,37],[43,101,104],Math.max(0,.48-y*3));
      }
      if(Math.abs(lon)<.14 && Math.abs(lat-.008)<.041)return FRAME;
      if(u>.28 && u<1.06 && Math.abs(lat-.047)<.041)return u<.42?GOLD:FRAME;
      if(Math.abs(lon)<.08 && Math.abs(lat+.285)<.042)return SKIN_DARK;
    }
    // Hair: an adult 1950s cut. A high hairline on the forehead, short sides well clear of
    // the ears, a tidy short back; a side part on his left, combed back from it.
    // (receding a little at the temples, so the front isn't a straight fringe)
    const hairline = c > 0 ? 0.2 + 0.3 * c ** 1.4 + 0.15 * Math.exp(-sq((Math.abs(lon) - 0.55) / 0.2)) : 0.2 + 0.42 * c; // down to the nape at the back
    if(t?.hair===4 && Math.abs(lon)>1.1 && lat>-.68)return HAIR;
    if (t?.hair!==7 && lat > hairline+(t?.hair===6?.32:0)) {
      // The clipped sides and back fade into the skin over a short band.
      const fade = Math.min(1, (lat - hairline) / 0.12), sides = 1 - Math.max(0, c) ** 2;
      if (fade < 1 && sides > 0.35) return mix(SKIN_DARK, HAIR, 0.45 + 0.55 * fade);
      if (Math.abs(lon - 0.42) < 0.035 && c > 0 && lat < 1.25) return mix(HAIR, SKIN, 0.6); // the parting
      return mix(HAIR, HAIR_LIGHT, Math.max(0, Math.sin(lon * 16 + lat * 2)) * 0.14 * Math.max(0, q[1]));
    }
    if(framed){
    // Sunglasses: 1950s thick-rimmed frames, dark lenses with a glint, a bridge, and arms
    // back to the ears.
    for (const s of [-1, 1]) {
      const gx = Math.abs(lon - s * 0.37), gy = lat + 0.08, hy = gy > 0 ? 0.17 : 0.22; // wider at the top
      if ((gx / 0.24) ** 4 + (Math.abs(gy) / hy) ** 4 < 1) {
        if ((gx / 0.2) ** 4 + (Math.abs(gy) / (hy - 0.045)) ** 4 >= 1) return FRAME;
        if (castPass) {
          const u=lon-s*.37, stripe=u+.68*gy;
          const glass=mix(LENS,[42,124,126],Math.max(0,.42+gy*3.2));
          if(gy>.092 && Math.abs(u)<.155) return [246,186,87];
          if(Math.abs(stripe+.066)<.032) return mix(glass,[187,253,245],.76);
          if(Math.abs(stripe-.015)<.013) return mix(glass,WHITE,.4);
          return glass;
        }
        const glint = Math.abs((lon - s * 0.37) + gy * 0.9 + 0.05) < 0.03;
        return glint ? mix(LENS, WHITE, 0.45) : mix(LENS, LENS_LIGHT, Math.max(0, gy / hy) * 0.6);
      }
    }
    if (Math.abs(lon) < 0.15 && Math.abs(lat - 0.03) < 0.03) return FRAME;                         // bridge
    if (Math.abs(lon) > 0.6 && Math.abs(lon) < 1.42 && Math.abs(lat - 0.05) < 0.02) return FRAME; // arms
    }
    for (const s of [-1, 1]) {
      const el = lon - s * 0.37, ea = lat + 0.1;
      // Eyes: tall ovals with a shine (or closed arcs when blinking).
      if (grin) {
        // Happy closed eyes: little upturned arches.
        if (Math.abs(el) < 0.14 && Math.abs(ea - 0.02 + 5 * sq(el)) < 0.036) return INK;
      } else if (blink) {
        if (Math.abs(el) < 0.13 && Math.abs(ea + 0.03 - 0.5 * sq(el)) < 0.03) return INK;
      } else if (sq(el / 0.16) + sq(ea / eyeY) < 1) {
        // Big tall eyes, a large shine up top and a small one below, so they sparkle at a distance.
        if (sq((el + 0.05) / 0.065) + sq((ea - 0.085) / 0.075) < 1) return WHITE;
        if (sq((el - 0.06) / 0.03) + sq((ea + 0.1) / 0.03) < 1) return mix(INK, WHITE, 0.7);
        return ea<-.04?iris:INK;
      }
      // Brows: bold, dark, lifted arches (friendly, not cross).
      if (Math.abs(el) < 0.13 && Math.abs(lat - (t?.brow===2?.27:.205) - (t?.brow===1?0:.045) * (1 - sq(el / 0.13))) < 0.036) return brow;
      // Blush.
      const b = sq((lon - s * 0.6) / (castPass ? .18 : .13)) + sq((lat + 0.31) / (castPass ? .11 : .065));
      if (b < 1) return mix(SKIN, BLUSH, 0.55 * (1 - b * b));
    }
    // A friendly open grin (wider and deeper on emotes), teeth along the top, and a hint of a nose.
    {
      if(t?.mood===2&&!grin&&Math.abs(lon)<.28&&lat<-.35)return Math.abs(lon)<.18&&Math.abs(lat+.43)<.024?MOUTH:null;
      const w = studio ? (grin ? .335 : .24) : castPass ? (grin ? .34 : .245) : grin ? 0.28 : 0.25, top = (studio ? -.38 : -.33) + 1.0 * sq(lon) + (castPass ? lon*.16 : 0), bottom = (studio ? -.38 : -.33) - (grin ? 0.27 : 0.21) * (1 - sq(lon / w));
      if (Math.abs(lon) < w && lat < top && lat > bottom) {
        if (lat > top - (castPass ? .077 : grin ? 0.045 : 0.035)) return WHITE;
        return lat < bottom + 0.05 && Math.abs(lon) < w * 0.5 ? mix(MOUTH, BLUSH, 0.55) : MOUTH; // a bit of tongue
      }
    }
    if (!t && sq(lon / 0.045) + sq((lat + 0.24) / 0.035) < 1) return SKIN_DARK;
    return null;
  };
}

/** Jumpsuit: gold collar and centre trim, a belt, and the bottle-cap badge on his chest. */
const bodyShader: Shader = (q) => {
  const { lon, lat } = lonlat(q);
  if (lat > 0.78) return GOLD;                                          // collar
  if (lat > -0.52 && lat < -0.38) return Math.abs(lon) < 0.14 && Math.cos(lon) > 0 ? GOLD : TEAL_DARK; // belt and buckle
  if (Math.abs(lon) < 0.045 && lat < 0.78 && lat > -0.38) return GOLD; // front trim
  const bx = lon - 0.48, by = lat - 0.3, d = Math.hypot(bx, by * 1.1);
  if (d < 0.16) {
    if (d > 0.125) return Math.cos(Math.atan2(by, bx) * 21) > 0 ? GOLD_DARK : GOLD; // crimped edge
    return d < 0.07 ? mix(GOLD, WHITE, 0.35) : GOLD;
  }
  return null;
};

/** Head, ears and pompadour, the head's centre at (0, cy, 0), radius R. */
function headShapes(R: number, cy: number, mood: Mood | boolean,e?:Employee): Shape[] {
  const {SKIN,SKIN_DARK,HAIR,HAIR_LIGHT}=palette(e),t=e?.traits;
  const width=[1,1.07,.9][t?.face||0];
  const shapes:Shape[]=[
    { c: [0, cy, 0], r: [R*width, R * 0.95, R], base: SKIN, shade: headShader(mood,e) },
    { c: [-R*width + R * 0.03, cy - R * 0.09, -R * 0.06], r: [R * 0.18, R * 0.27, R * 0.15], base: SKIN_DARK },
    { c: [R*width - R * 0.03, cy - R * 0.09, -R * 0.06], r: [R * 0.18, R * 0.27, R * 0.15], base: SKIN_DARK },
    // A small pompadour: a short wave lifted off the high forehead, on the larger side of
    // the parting, combed up and back.
    { c: [-R * 0.1, cy + R * 0.58, R * 0.7], r: studio ? [R*.54,R*.245,R*.31] : [R * 0.44, R * 0.17, R * 0.26], base: HAIR, spec: studio ? .26 : .55,
      shade: (q) => mix(HAIR, HAIR_LIGHT, Math.max(0, Math.sin(q[0] * 10 + q[2] * 4)) * (castPass ? .58 : .28) * Math.max(0, q[1])) },
  ];
  if(!t||!e)return shapes;
  function piece(x:number,y:number,z:number,a:number,b:number,d:number,base:V=HAIR){
    shapes.push({c:[R*x,cy+R*y,R*z],r:[R*a,R*b,R*d],base,spec:.14})
  }
  const santa=t.hat===SANTA_HAT;
  if(t.hair||t.hat===1||t.hat===3||santa)shapes.pop();
  if(t.hair===4||t.hair===2)for(const side of [-1,1])piece(side*.79,santa?-.09:.04,-.25,.31,santa?.55:.76,.56);
  if(t.hair===5&&!santa)piece(0,.68,-.82,.48,.45,.44);
  if(t.hat!==1&&t.hat!==3&&!santa){
    if(t.hair===1)piece(.19,.6,.62,.62,.18,.36);
    if(t.hair===2)for(const side of [-1,1])piece(side*.35,.7,.61,.395,.33,.36);
    if(t.hair===3)for(let i=0;i<12;i++){
      const a=i*Math.PI/6;piece(.77*Math.sin(a),.53+.09*Math.cos(2*a),.73*Math.cos(a),.32,.34,.31,i%2?HAIR:mix(HAIR,HAIR_LIGHT,.16));
    }
  }
  const cloth=hex(colours(e,'fabric')),trim=hex(colours(e,'trim'));
  if(santa){
    const felt=hex('#d53528'), fur=hex('#fff0cd');
    piece(0,.78,0,.99,.6,.98,felt);
    piece(.28,1,0,.68,.47,.67,felt);
    piece(.77,1.04,.09,.4,.29,.36,felt);
    piece(0,.51,0,1.13,.275,1.12,fur);
    piece(1.06,.78,.26,.25,.26,.25,fur);
  }
  if(t.hat===1){piece(0,.59,0,1.04,.59,1.04,trim);piece(0,.43,.1,1.13,.108,1.11,trim);piece(0,.85,0,.1,.37,.86,trim)}
  if(t.hat===2){piece(0,.58,-.05,.99,.225,.94,cloth);piece(.54,.78,.62,.27,.2,.18,cloth);piece(.86,.64,.55,.23,.24,.18,cloth);piece(.71,.68,.68,.14,.14,.12,trim)}
  if(t.hat===3){piece(0,.66,0,1.06,.48,1.07,cloth);piece(0,.46,.71,.83,.106,.57,INK);piece(0,.69,1.02,.14,.14,.06,trim)}
  return shapes;
}

function figure(pose: { legs: number; lift: number; arms: number; bob: number; blink: boolean }): Shape[] {
  const { legs, lift, arms, bob, blink } = pose;
  const y = (v: number) => v + bob;
  return [
    // Boots and legs: one forward, one back.
    { c: [-8, 5 + Math.max(0, lift), 3 + legs], r: [8, 5.5, 10], base: BOOT, spec: 0.3 },
    { c: [8, 5 + Math.max(0, -lift), 3 - legs], r: [8, 5.5, 10], base: BOOT, spec: 0.3 },
    { c: [-8, 16 + Math.max(0, lift), legs * 0.6], r: [7.5, 11, 7.5], base: TEAL },
    { c: [8, 16 + Math.max(0, -lift), -legs * 0.6], r: [7.5, 11, 7.5], base: TEAL },
    // Body.
    { c: [0, y(44), 0], r: [21, 22, 16], base: TEAL, shade: bodyShader },
    // Shoulders, then arms and hands swinging against the legs: the arms start inside the
    // shoulders so they read as attached.
    { c: [-17, y(57), 0], r: [8, 7.5, 8], base: TEAL },
    { c: [17, y(57), 0], r: [8, 7.5, 8], base: TEAL },
    { c: [-21, y(47), -arms * 0.6], r: [6.5, 13, 6.5], base: TEAL },
    { c: [21, y(47), arms * 0.6], r: [6.5, 13, 6.5], base: TEAL },
    { c: [-22, y(34), -arms], r: [6, 6, 6], base: SKIN },
    { c: [22, y(34), arms], r: [6, 6, 6], base: SKIN },
    ...headShapes(HEAD_R, y(HEAD_Y), blink),
  ];
}

// ---- the ray tracer: orthographic, seen from a little above ----
const PITCH = 0.32;           // how far the camera looks down
const LIGHT: V = norm([-0.45, 0.7, 0.55]);
function norm(v: V): V { const l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; }

export function render(...a: Parameters<typeof renderBy>): Uint8ClampedArray {
  const g = renderBy(...a);
  for (;;) { const s = g.next(); if (s.done) return s.value; }
}

/** The same, stopping (`yield`) after every few ms of work, to be spread over frames. */
export function* renderBy(shapes: Shape[], yaw: number, fw: number, fh: number, feetY: number, pitch = PITCH): Generator<void, Uint8ClampedArray> {
  const out = new Uint8ClampedArray(fw * fh * 4);
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  // camera -> model: undo the pitch (about x), then the yaw (about y)
  const toModel = (v: V): V => {
    const y1 = v[1] * cp + v[2] * sp, z1 = -v[1] * sp + v[2] * cp;
    return [v[0] * cy - z1 * sy, y1, v[0] * sy + z1 * cy];
  };
  const toCam = (v: V): V => {
    const x1 = v[0] * cy + v[2] * sy, z1 = -v[0] * sy + v[2] * cy;
    return [x1, v[1] * cp - z1 * sp, v[1] * sp + z1 * cp];
  };
  const dir = toModel([0, 0, -1]);
  // Screen-space bounds of each shape, to skip most rays.
  const boxes = shapes.map((s) => { const c = toCam(s.c), R = Math.max(...s.r) + 1; return { x: c[0], y: c[1], R }; });
  const SS = studio && fw>130 ? 2 : 3; // 3×3 samples a pixel: smooth edges
  let since = performance.now();
  for (let py = 0; py < fh; py++) for (let px = 0; px < fw; px++) {
    if (!px && performance.now() - since > 7) { yield; since = performance.now(); }
    let r = 0, g = 0, b = 0, a = 0;
    for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) {
      const X = px + (i + 0.5) / SS - fw / 2, Y = feetY - (py + (j + 0.5) / SS);
      const o = toModel([X, Y, 400]);
      let best = Infinity, hit: { s: Shape; q: V } | null = null;
      for (let k = 0; k < shapes.length; k++) {
        const bx = boxes[k];
        if (sq(X - bx.x) + sq(Y - bx.y) > sq(bx.R)) continue;
        const s = shapes[k];
        const oq: V = [(o[0] - s.c[0]) / s.r[0], (o[1] - s.c[1]) / s.r[1], (o[2] - s.c[2]) / s.r[2]];
        const dq: V = [dir[0] / s.r[0], dir[1] / s.r[1], dir[2] / s.r[2]];
        const A = dq[0] ** 2 + dq[1] ** 2 + dq[2] ** 2, B = 2 * (oq[0] * dq[0] + oq[1] * dq[1] + oq[2] * dq[2]), C = oq[0] ** 2 + oq[1] ** 2 + oq[2] ** 2 - 1;
        const disc = B * B - 4 * A * C;
        if (disc < 0) continue;
        const t = (-B - Math.sqrt(disc)) / (2 * A);
        if (t < best) { best = t; hit = { s, q: [oq[0] + t * dq[0], oq[1] + t * dq[1], oq[2] + t * dq[2]] }; }
      }
      if (!hit) continue;
      const { s, q } = hit;
      const n = toCam(norm([q[0] / s.r[0], q[1] / s.r[1], q[2] / s.r[2]]));
      const col = s.shade?.(q, n) ?? s.base;
      // Soft toon light: a smoothed two-tone lambert, a warm bounce from below, a faint rim.
      const l = Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
      const band = castPass ? .71+.23*Math.min(1,l*1.8)+.08*Math.max(0,n[1]) : 0.74 + 0.26 * Math.min(1, Math.max(0, (l - 0.18) / 0.3));
      const rim = Math.max(0, 1 - n[2]) ** 3 * (castPass ? .05+.25*Math.max(0,n[1]-.45*n[0]) : .12);
      const spec = (s.spec ?? 0) * Math.max(0, l - 0.85) * 4;
      r += Math.min(255, col[0] * band + 255 * (rim + spec));
      g += Math.min(255, col[1] * band + 245 * (rim + spec));
      b += Math.min(255, col[2] * band + 230 * (rim + spec));
      a++;
    }
    if (!a) continue;
    const k = (py * fw + px) * 4;
    out[k] = r / a; out[k + 1] = g / a; out[k + 2] = b / a; out[k + 3] = (255 * a) / (SS * SS);
  }
  return out;
}

// ---- the sheet ----
// Side and ¾ views cheat the face a little toward the camera, or the profile would hide it.
const VIEWS: Record<'S' | 'SE' | 'E' | 'NE' | 'N', number> = { S: 0, SE: 0.62, E: 1.2, NE: 2.3, N: Math.PI };
const WALK = [
  { legs: 7, lift: 0, arms: -7, bob: 0 },
  { legs: 0, lift: 3, arms: 0, bob: 2 },
  { legs: -7, lift: 0, arms: 7, bob: 0 },
  { legs: 0, lift: -3, arms: 0, bob: 2 },
];
const FW = 96, FH = 150, FEET = 142;

/** Renders the sheet and its animations; returns a description shaped like the dwellers'. */
export function buildToon(scene: Phaser.Scene) {
  const key = 'toon';
  const views = Object.keys(VIEWS) as (keyof typeof VIEWS)[];
  const perView = 6; // idle open, idle blink, walk ×4
  const canvas = document.createElement('canvas');
  canvas.width = FW * perView; canvas.height = FH * views.length;
  const ctx = canvas.getContext('2d')!;
  const headTop: number[] = [];
  views.forEach((v, row) => {
    const poses = [
      { legs: 0, lift: 0, arms: 0, bob: 0, blink: false },
      { legs: 0, lift: 0, arms: 0, bob: 0, blink: true },
      ...WALK.map((w) => ({ ...w, blink: false })),
    ];
    poses.forEach((pose, col) => {
      const px = render(figure(pose), VIEWS[v], FW, FH, FEET);
      ctx.putImageData(new ImageData(px, FW, FH), col * FW, row * FH);
      let top = 0;
      for (let y = 0; y < FH && !top; y++) for (let x = 0; x < FW; x++) if (px[(y * FW + x) * 4 + 3] > 60) { top = y; break; }
      headTop[row * perView + col] = top;
    });
  });
  const tex = scene.textures.addCanvas(key, canvas)!;
  for (let i = 0; i < perView * views.length; i++) tex.add(i, 0, (i % perView) * FW, Math.floor(i / perView) * FH, FW, FH);
  // The 8 facings: W, SW, NW are E, SE, NE mirrored (the Dweller flips them).
  const viewOf: Record<Dir, keyof typeof VIEWS> = { S: 'S', SE: 'SE', E: 'E', NE: 'NE', N: 'N', SW: 'SE', W: 'E', NW: 'NE' };
  const anims = { walk: {} as Record<Dir, number[]>, idle: {} as Record<Dir, number[]> };
  for (const d of DIRS) {
    const base = views.indexOf(viewOf[d]) * perView;
    anims.walk[d] = [2, 3, 4, 5].map((i) => base + i);
    anims.idle[d] = [...Array(12).fill(base), base + 1]; // a blink every couple of seconds
    scene.anims.create({ key: `${key}-walk-${d}`, frames: anims.walk[d].map((frame) => ({ key, frame })), frameRate: 8, repeat: -1 });
    scene.anims.create({ key: `${key}-idle-${d}`, frames: anims.idle[d].map((frame) => ({ key, frame })), frameRate: 5, repeat: -1 });
  }
  return {
    name: key, head: 1, frameWidth: FW, frameHeight: FH, columns: perView, frames: perView * views.length,
    anchor: { x: FW / 2, y: FEET }, layers: [], overlays: [], anims, headTop, mirror: true,
  };
}

// ---- a toon head on its own, for the kit body (the "hybrid") ----
export const HEAD_VIEWS = ['S', 'SE', 'E', 'NE', 'N'] as const;
export const MOODS: Mood[] = ['smile', 'blink', 'grin'];
// Seen from higher up than the toon, the head turns its face toward the camera a bit more.
const HEAD_YAW: Record<(typeof HEAD_VIEWS)[number], number> = { S: 0, SE: 0.55, E: 1.0, NE: 2.25, N: Math.PI };

/**
 * Renders texture `key`: the toon head (radius R, in the kit's pixels) in the 5 views × 3
 * moods, frame index view * 3 + mood. Each frame's origin is the neck point: put it on the
 * body's neck. Returns how far the head reaches above the neck, per view, for bubbles.
 */
export function portrait(e:Employee,v:typeof HEAD_VIEWS[number],mood:Mood){
 const R=51.7,fw=150,fh=150,neckY=128;
 const px=render(headShapes(R,R*.78,mood==='smile'&&e.traits.mood===1?'grin':mood,e),HEAD_YAW[v],fw,fh,neckY,.28);
 return new ImageData(px,fw,fh)
}
export function buildToonHead(scene: Phaser.Scene, key: string, R: number, employee?: Employee) {
  const work = paintHead(scene, key, R, employee);
  for (;;) { const step = work.next(); if (step.done) return step.value; }
}
/** The same, a face at a time. */
export function* paintHead(scene: Phaser.Scene, key: string, R: number, employee?: Employee): Generator<void, { fw: number; fh: number; neckY: number; above: number[] }> {
  const fw = Math.ceil(R * 2.9), fh = Math.ceil(R * 2.9), neckY = Math.round(fh - R * 0.42);
  const canvas = document.createElement('canvas');
  canvas.width = fw * MOODS.length; canvas.height = fh * HEAD_VIEWS.length;
  const ctx = canvas.getContext('2d')!;
  const above: number[] = [];
  for (const [row, v] of HEAD_VIEWS.entries()) for (const [col, mood] of MOODS.entries()) {
    // The kit is seen from higher up than the toon: tilt a little more, not so much the
    // face hides.
    // With a gold collar round the neck, on the head so the big head can't hide it.
    const collar: Shape = { c: [0, -R * 0.1, 0], r: [R * 0.74, R * 0.14, R * 0.6], base: GOLD, spec: 0.5 };
    const px = render(studio ? headShapes(R,R*.78,mood==="smile"&&employee?.traits.mood===1?"grin":mood,employee) : [...headShapes(R, R * 0.72, mood), collar], HEAD_YAW[v], fw, fh, neckY, studio ? .28 : .42);
    ctx.putImageData(new ImageData(px, fw, fh), col * fw, row * fh);
    if (col === 0) {
      let top = 0;
      for (let y = 0; y < fh && !top; y++) for (let x = 0; x < fw; x++) if (px[(y * fw + x) * 4 + 3] > 60) { top = y; break; }
      above[row] = neckY - top;
    }
    yield;
  }
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.addCanvas(key, canvas)!;
  for (let i = 0; i < HEAD_VIEWS.length * MOODS.length; i++) tex.add(i, 0, (i % MOODS.length) * fw, Math.floor(i / MOODS.length) * fh, fw, fh);
  return { fw, fh, neckY, above };
}
