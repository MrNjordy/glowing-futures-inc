import type { Ctx } from '../works';
import type { Kind } from './numbers';

// The same ink goes on the card, into the tray and onto the end of the line.
// Each plate gives the centre and scale, then the hook in the artist's local coordinates.

type Paint = string | CanvasGradient;
export type Specimen = { at: [x: number, y: number, scale: number, hookX: number, hookY: number]; draw(p: Pen): void };
const INK = '#142e29', CREAM = '#fff3ce', BLACK = '#111d1e', BRASS = ['#6d3d16', '#ffdf96', '#cf9239', '#7a4a1c'];

/** What they're drawn with: bold ink round everything, light from above. */
class Pen {
  constructor(readonly g: Ctx) {}
  down(y0: number, y1: number, ...tones: string[]) { const t = this.g.createLinearGradient(0, y0, 0, y1); tones.forEach((c, i) => t.addColorStop(i / (tones.length - 1), c)); return t; }
  path(d: string, fill: Paint | null, edge: string | null = INK, w = 3) { const p = new Path2D(d); if (fill) { this.g.fillStyle = fill; this.g.fill(p); } if (edge) { this.g.strokeStyle = edge; this.g.lineWidth = w; this.g.stroke(p); } }
  line(d: string, col: string, w: number) { this.path(d, null, col, w); }
  oval(x: number, y: number, a: number, b: number, fill: Paint | null, edge: string | null = null, w = 2, turn = 0) { const { g } = this; g.beginPath(); g.ellipse(x, y, a, b, turn, 0, Math.PI * 2); if (fill) { g.fillStyle = fill; g.fill(); } if (edge) { g.strokeStyle = edge; g.lineWidth = w; g.stroke(); } }
  at(x: number, y: number, s: number, turn: number, fn: () => void) { const { g } = this; g.save(); g.translate(x, y); g.rotate(turn); g.scale(s, s); fn(); g.restore(); }
  inside(d: string, fn: () => void) { const { g } = this; g.save(); g.clip(new Path2D(d)); fn(); g.restore(); }
  eye(x: number, y: number, r = 8) { this.oval(x, y, r, r, CREAM, INK, 2); this.oval(x - r * 0.24, y, r * 0.58, r * 0.63, BLACK); this.oval(x - r * 0.41, y - r * 0.3, r * 0.17, r * 0.17, 'white'); }
  /** A fan of a fin, as on the finished ones: opening to the right of x, y. */
  fin(x: number, y: number, s: number, col: string, turn = 0) { this.at(x, y, s, turn, () => { this.path('M0 0 Q6 -15 32 -23 Q23 -6 28 1 L34 21 Q11 19 0 0', this.down(-20, 20, CREAM, col, '#5d3423')); this.line('M5 0L24 -14 M6 1L25 3 M6 2L25 13', '#3b2a2088', 1.5); }); }
  word(t: string, x: number, y: number, px: number, col = INK) { const { g } = this; g.font = `bold ${px}px Georgia, serif`; g.textAlign = 'center'; g.fillStyle = col; g.fillText(t, x, y); }
  stud(x: number, y: number, r = 1.8, col = '#ffe6ac') { this.oval(x, y + 0.6, r + 0.7, r + 0.7, '#2b1d12'); this.oval(x, y, r, r, col); }
}
// The unlit side of a rolled edge and the narrow reflection on its lip.
function rim(p: Pen, d: string, metal: string, shine: string, w: number) {
  p.line(d, INK, w + 3); p.line(d, metal, w);
  p.at(-.4, -.8, 1, 0, () => p.line(d, shine, w * .28));
}

export const SPECIMENS: Partial<Record<Kind, Specimen>> = {
  butterfin: { at: [104, 80, 1.52, -54, 9], draw(p) {
    // A square cut pat, with one corner slipping over the shoulder.
    p.path('M26 2Q46 -23 63 -13L54 2Q69 15 61 23Q39 24 26 2Z', p.down(-15, 23, '#fff795', '#ffb52f', '#da591e'));
    p.line('M36 3l18 -11M38 6l16 9', '#aa5423', 2);
    p.path('M-56 6Q-44 -29 -10 -23Q18 -22 36 0L34 11C9 32 -39 43 -56 6Z', p.down(-24, 32, '#bf481b', '#ff922b', '#ffc260', '#fff4bc'));
    p.path('M-28 -20L-24 -36L-9 -43L19 -39L17 -19Q22 -5 14 -5C6 -5 13 -18 5 -15C-2 -13 6 3 -4 3C-14 3 -6 -16 -15 -12Q-29 -9 -28 -20Z', p.down(-43, 3, '#fffef2', '#fff08b', '#ffdc4a'), '#633b16', 2.6);
    p.path('M-24 -36L6 -32L19 -39L-9 -43Z', '#fffbdc', '#bc8026', 1.5);
    p.line('M6 -31L4 -21M-21 -31l-2 12', '#e49f26', 2);
    p.oval(-5,-4,1.6,3,'#fffcef'); p.oval(16,3,3,4,'#ffe573','#995a19',1.4);
    p.eye(-39, 1); p.line('M-54 9q7 6 14 0M-27 2q4 7 -3 13', INK, 2);
    p.fin(-19, 11, .58, '#ff9826', .55);
  } },
  sardine: { at: [109, 70, 1.58, -59, 6], draw(p) {
    // Foreshortened pipe, its near flange open round the sardine.
    p.path('M29 0L61 -19L55 0L62 20Z', p.down(-19,20,'#d8f8ef','#5299af','#336075'));
    p.line('M39 0l14 -9M39 0l15 11','#e5fffa',1.6);
    p.path('M-20 -22L35 -17Q46 0 35 17L-20 23Z', p.down(-22,23,...BRASS));
    p.line('M-14 -12l50 3M-12 14l47 -3','#77441b',2);
    p.path('M26 -20L35 -20Q47 0 35 20H26Q36 0 26 -20Z',p.down(-20,20,...BRASS));
    p.path('M-26 -29H-15C9 -29 9 29 -15 29H-26Z',p.down(-29,29,...BRASS));
    p.oval(-25,0,18,29,p.down(-29,29,'#ffe29c','#b06a25','#ffda78'),INK,2.7);
    p.oval(-25,0,12,21,'#263430',INK);
    for(const y of [-24,24]) p.stud(-25,y,1.7);
    p.stud(-10,0); p.stud(17,0,2.5);
    p.path('M-61 3Q-52 -17 -24 -15Q-13 0 -24 15Q-50 21 -61 3Z',p.down(-15,17,'#397e94','#a2dae2','#fffde3'));
    p.eye(-44,-2,7); p.line('M-59 6q5 3 10 1M-33 -8q6 9 -1 17',INK,2);
  } },
  bream: { at: [103, 72, 1.41, -55, 8], draw(p) {
    p.path('M-29 -22Q-15 -47 2 -48L3 -41L12 -46L14 -38L23 -40L26 -32L36 -32L38 -6Z',p.down(-48,-10,'#b8ff4b','#128641','#074731'));
    p.line('M-8 -39l3 12M8 -36l3 12M22 -31l2 12','#b1ea65',1.6);
    p.path('M-9 26Q2 47 25 42L27 20Z','#3f9b47');
    p.fin(33,1,1.02,'#53c441');
    const body='M-57 7C-47 -5 -43 -33 -12 -36Q20 -41 42 -5L42 9C11 49 -34 49 -57 7Z';
    p.path(body,p.down(-36,39,'#045c38','#00b54b','#81de45','#f2faaa','#fffae6'));
    p.inside(body,()=>{
      for(let j=0;j<4;j++) for(let i=0;i<5;i++) p.at(-14+i*11+(j%2)*5,-25+10*j,1,0,()=>{
        p.line('M0 0q8 4 0 9','#146c4288',1.8); p.line('M1 1q3 1 2 4','#ecff9d99',1.4);
      });
    });
    p.line('M-25 -15Q-15 1 -29 19M-55 8q7 4 12 0',INK,2.3);
    p.eye(-37,-3,9); p.fin(-17,10,.78,'#159450',.26);
    p.line('M-34 -17Q-22 -32 -5 -31','#c0fd76',2.6);
  } },
  carp: { at: [102, 84, 1.36, -58, 11], draw(p) {
    p.path('M-3 -43C-8 -53 6 -62 13 -54C18 -63 31 -57 29 -50C43 -52 44 -37 32 -37Q22 -33 17 -42Q10 -46 7 -39Z','#fffdf3e6','#658c88',1.8);
    p.path('M-9 -46H10L14 -22H-11Z',p.down(-46,-22,'#26383a','#616962','#272e2e'));
    rim(p,'M-10 -45H11','#dc8930',CREAM,4);
    p.fin(35,4,1,'#af4124');
    const hull='M-59 8Q-50 -15 -29 -23Q3 -37 28 -14L42 -5V13L21 25Q-26 50 -59 8Z';
    p.path(hull,p.down(-30,34,'#782410','#f27429','#b03518','#70251a','#ff9c4c'));
    p.inside(hull,()=>{
      p.line('M-23 -30Q-13 0 -23 36M22 -24Q15 0 23 33','#5b2817',5);
      p.line('M-24 -30Q-14 0 -24 36M21 -24Q14 0 22 33','#ffc778',1.6);
      for(const x of [-15,15]) for(const y of [-18,-9,17,26]) p.stud(x,y,1.5);
      p.line('M24 -9l12 5M25 -2l11 4M25 6l11 3',INK,2);
    });
    p.oval(0,2,16,16,p.down(-14,18,...BRASS),INK,2.8);
    p.oval(0,2,12,12,CREAM,INK,1.8);
    p.line('M-9 4A9 9 0 0 1 3 -6','#3b8c80',2.8); p.line('M5 -5Q9 -2 9 4','#e04420',3);
    p.line('M-2 6L6 -4',INK,2.2); p.stud(0,2);
    p.eye(-37,-3); p.line('M-58 11q9 2 16 -2M-52 12q-12 22 -3 17M-44 13q-7 19 3 15',INK,2.5);
  } },
  sprat: { at: [108, 71, 1.63, -51, 10], draw(p) {
    // Two different buttons from the same sewing tin.
    p.fin(24,6,1,'#4688b9');
    p.path('M-12 -16Q-4 -38 17 -33L12 -12Z','#5499bf');
    p.path('M-53 7Q-38 -34 -2 -20Q17 -15 34 4C12 33 -34 46 -53 7Z',p.down(-22,32,'#274570','#6daed5','#c6eced','#fff1d3'));
    p.g.setLineDash([3,3]); p.line('M-32 20Q-5 36 27 6','#ba332a',2); p.g.setLineDash([]);
    for(const [x,y,r,colour] of [[-36,-12,12,'#efad26'],[-13,-4,17,'#cc382b']] as const) {
      p.oval(x,y,r,r,p.down(y-r,y+r,'#fff6c6',colour,colour,'#7d271c'),INK,2.8);
      p.oval(x,y,r*.72,r*.72,null,'#652818',1.6);
      p.at(x,y,r/16,.18,()=>{
        for(const u of [-5,5]) for(const v of [-5,5]) p.oval(u,v,2.7,2.7,INK);
        p.line('M-5 -5L5 5M-5 5L5 -5',CREAM,2.3);
      });
    }
    p.line('M-51 10q8 9 16 0',INK,2.6); p.fin(4,7,.46,'#569dcc',.47);
  } },
  haddock: { at: [104, 79, 1.52, -57, 9], draw(p) {
    const copper=p.down(-23,24,'#69331d','#c65727','#ffbb86','#bf603b','#6e3122');
    p.path('M-32 -11L-23 -39L-5 -15L7 -30L18 -12L31 -20L34 -4Z',p.down(-39,-6,'#f2a87e','#a94123','#633423'));
    p.fin(33,5,.96,'#c06840');
    const body='M-59 5Q-44 -20 -17 -20Q9 -21 39 -4L40 11C17 16 -21 41 -59 5Z';
    p.path(body,copper);
    p.inside(body,()=>{
      p.line('M-31 -26Q-22 -4 -32 19M-2 -22L-10 27M22 -17L14 24','#5d2e21',4);
      p.line('M-30 -26Q-21 -4 -31 19M-1 -22L-9 27M23 -17L15 24','#ffce94',1.4);
      p.path('M-10 -24L5 -21L2 -11L-4 -15L-9 -7L-12 -15Z M8 25L12 9L18 12L22 3L25 11L37 8V20Z','#44b39a',null);
      for(const [x,y] of [[-25,-11],[-25,11],[-1,-10],[-5,12],[24,-5],[21,11]]) p.stud(x,y,1.5,'#ffba86');
      p.line('M-24 1Q-7 -4 40 2','#73341f',1.7);
    });
    p.oval(-16,-4,7,8,'#341e1a',null,0,.2); p.fin(-17,10,.56,'#c77342',.56);
    p.eye(-42,0,7); p.line('M-57 9q6 1 13 -1M-48 13l-2 8',INK,2.3);
  } },
  trout: { at: [102, 71, 1.55, -54, 12], draw(p) {
    p.path('M-13 -16Q-6 -37 12 -33L16 -15Z', '#98a656');
    p.fin(35,4,1,'#ed774d');
    const body='M-55 8C-57 -17 -20 -35 21 -14L42 -3V13Q20 9 -3 21Q-37 31 -55 8Z';
    p.path(body,p.down(-23,25,'#4a7447','#aebb6b','#f9d487','#fff4cd'));
    p.inside(body,()=>p.line('M-38 6Q-10 0 44 4','#ee755d',9));
    for (const [x,y] of [[-30,-11],[-21,-15],[-11,-9],[-4,-16],[5,-11],[13,-13],[21,-7],[28,-4],[-22,-1],[-14,4],[-4,0],[8,-2],[16,4],[29,5],[-24,14],[-7,13],[4,10],[38,4],[50,-4],[53,7],[59,18],[1,-25],[9,-27]]) {
      const r=2.1+.75*Math.sin(x*y);
      p.oval(x,y,r,r,'#30261e'); p.oval(x-.6,y-.7,.6,.6,'#e9bd82');
    }
    p.fin(-15,13,.58,'#dc684c',.43);
    p.oval(-50,2,10,8,'#ed563e',INK,2.3); p.oval(-54,-1,3,1.5,'#ffd9a0');
    p.line('M-46 -12q5 -6 12 -1M-42 -8l8 6 -9 2M-54 12q4 -4 7 0t7 0M-31 2q5 6 0 11',INK,2.7);
    p.line('M-60 -12l-4 -4M-54 -15v-6','#8d361f',2.2);
  } },
  eel: { at: [107, 73, 1.33, -65, 5], draw(p) {
    // A return bend, right down to the compression nuts.
    const pipe='M-44 -4H-23Q-3 -4 -3 16C-3 40 35 43 35 16V-6Q35 -24 53 -24';
    p.line(pipe,INK,24); p.line(pipe,'#2e5668',19); p.line(pipe,'#6898ad',12);
    p.at(-2,-2,1,0,()=>p.line(pipe,'#bbe3df',3));
    p.path('M49 -33L66 -44L62 -24L68 -7L47 -15Z',p.down(-44,-7,'#91dfd7','#508098','#163957'));
    for(const [x,y,a] of [[-25,-4,0],[-3,13,1.57],[16,34,0],[35,9,1.57],[47,-24,0]]) p.at(x,y,1,a,()=>{
      p.path('M-4 -13H4L6 -9V10L3 13H-4L-6 10V-9Z',p.down(-13,13,...BRASS),INK,2.2);
      p.line('M-4 -5h8','#fff2a1',2);
    });
    rim(p,'M-24 -15V-29','#ab7126','#ffd680',5);
    p.oval(-24,-36,17,12,null,INK,8);
    p.line('M-41 -36H-7M-24 -48V-24',INK,6);
    p.oval(-24,-36,17,12,null,'#e2331e',4.6);
    p.line('M-41 -36H-7M-24 -48V-24','#ef4327',3.5);
    p.line('M-39 -40Q-34 -49 -20 -48','#ffaf63',1.6); p.stud(-24,-36,3);
    p.path('M-67 3Q-63 -23 -33 -15Q-27 -3 -34 9Q-59 22 -67 3Z',p.down(-17,15,'#31566e','#75aac0','#daffdf'));
    p.eye(-52,-5,7); p.line('M-65 5q8 4 18 -1',INK,2.3);
  } },
  strainer: { at: [109, 61, 1.47, -66, -20], draw(p) {
    // A rolled rim, two crossing weaves and a single drop of very strong tea.
    p.oval(-60,-20,7,6,null,INK,7); p.oval(-60,-20,7,6,null,'#d7dfce',3);
    rim(p,'M-53 -17L-10 -1','#879996','#eefaf1',6);
    p.path('M-53 -24L-21 -12L-25 1L-57 -11Z',p.down(-22,-2,'#652815','#ee7642','#78331f'));
    p.line('M-50 -19l23 8','#ffcd87',1.8); p.stud(-49,-15);
    rim(p,'M51 -8Q74 -12 65 1L55 4','#94a699','#f9ffef',3);
    const cup='M-18 -5H57Q54 34 20 34Q-13 34 -18 -5Z';
    p.path(cup,p.down(-5,35,'#637d76','#dae4ce','#9daf9e','#405d55'));
    p.inside(cup,()=>{
      for(let x=-55;x<99;x+=6) p.line('M'+x+' -4l36 41M'+x+' -4l-36 41','#263f38',1.15);
      p.line('M-8 8Q-1 25 13 28','#fffbe199',4);
    });
    p.oval(19,-6,39,15,p.down(-21,9,'#fffaea','#889e9c','#ffffec'),INK,2.8);
    p.oval(19,-6,33,10,p.down(-16,4,'#182f30','#658980','#c2cdb3'),INK);
    p.path('M-5 -2Q0 -9 10 -4L15 -8L25 -5L33 -8L43 -1Q21 7 -5 -2Z','#6b371c',null);
    p.line('M4 -3l4 1M21 -2l4 -1M31 -4l5 1','#df9b45',1.6);
    p.path('M20 34Q10 48 20 49Q30 48 20 34Z','#bd6425',INK,1.9); p.oval(18,44,1,2,CREAM);
  } },
  sole: { at: [101, 81, 1.54, -55, 9], draw(p) {
    p.path('M36 6L61 -9Q73 7 62 23Z','#c47540');
    // A pleated fringe around a very flat fish.
    let hem='';
    for(let i=0;i<96;i++) {
      const a=i*Math.PI/48, r=i%2 ? .92 : 1;
      hem+=(i?'L':'M')+(55*r*Math.cos(a))+' '+(6+30*r*Math.sin(a));
    }
    p.path(hem+'Z',p.down(-24,36,'#e89248','#ffdfa1','#a05625'),INK,2.4);
    p.oval(-2,5,46,23,p.down(-18,28,'#9c5127','#cd8451','#edb879'),'#754320',1.9);
    for(const [x,y,r] of [[6,-7,4],[24,0,6],[12,10,3],[32,10,3],[0,19,3],[17,20,2]]) p.oval(x,y,r,r*.78,'#86472b','#f8c277',1.2);
    p.path('M-36 13Q-24 18 -7 4L0 20L-16 28L-33 23Z',CREAM,INK,1.7);
    p.eye(-37,0,7); p.eye(-20,-5,8);
    p.line('M-55 9q10 1 16 3q6 2 12 -3',INK,2);
    p.at(-22,-17,1,-.23,()=>{
      p.path('M-15 0L-12 -19Q0 -27 14 -19L16 0Z',p.down(-23,0,'#527069','#1d3838','#162227'));
      p.path('M-15 -8H15L16 -1H-15Z','#a63426',INK,1.4);
      p.oval(0,0,24,4,'#253f3d',INK,2.3); p.line('M-11 -18q8 -4 17 -2','#94ae9d',1.5);
    });
    p.path('M-18 17L-30 12V27L-18 20L-6 26V10Z','#c43226',INK,2);
    p.oval(-18,19,4,4,'#ff7041',INK,1.8);
  } },
  submarine: { at: [109, 83, 1.41, -65, 4], draw(p) {
    rim(p,'M-9 -26V-48H-21','#708588','#f7ffed',7);
    p.oval(-21,-48,4,7,'#a4f2df',INK,2);
    p.path('M-25 -17L-22 -36H7L12 -16Z',p.down(-36,-16,'#f9e3a2','#e28c26','#805222'));
    p.line('M-19 -30H3',INK,4);
    p.path('M49 4Q45 -21 64 -20Q73 -10 56 5Q68 14 63 26Q47 28 49 4Z',p.down(-21,26,...BRASS));
    p.stud(54,4,3);
    const hull='M-57 5Q-58 -21 -23 -23H14Q31 -23 47 -5L52 8Q41 30 15 31H-22Q-53 31 -57 5Z';
    p.path(hull,p.down(-23,31,'#728b8d','#f0eedf','#acbdb5','#5d726b','#303f3c'));
    p.inside(hull,()=>{
      p.path('M-60 7H50V23H-60Z','#e59a31','#734521',1.6);
      p.line('M-49 10H21','#ffe5a0',1.4);
      p.path('M21 -19L41 -13L35 3L17 -3Z','#b66b41','#603a29',1.8);
      for(const [x,y] of [[23,-16],[36,-11],[33,0],[20,-5],[-49,3],[-43,24],[26,25]]) p.stud(x,y,1.4);
      p.line('M-51 -2l6 -4M28 11l-6 5M38 6l-7 7M-27 26l7 -1','#5d4b38',2);
    });
    for(const x of [-33,-14,5]) {
      p.oval(x,-6,9,9,p.down(-15,3,...BRASS),INK,1.9);
      p.oval(x,-6,5.8,5.8,p.down(-12,0,'#164556','#72ebdd'),INK,1.5);
      p.oval(x-2,-8,2,1.3,'white');
    }
    p.word('POCKET',-10,20,11);
    p.oval(-61,4,5,5,null,INK,5); p.oval(-61,4,5,5,null,'#ebc066',2);
  } },
  koi: { at: [99, 69, 1.41, -56, 7], draw(p) {
    const silk=p.down(-38,44,'#ff7235','#ffdbc0','#fff9eb','#ffe2bf','#df582c');
    p.path('M25 1C55 -2 45 -41 76 -43C63 -28 82 -15 48 4Q80 22 68 42C59 24 42 45 25 1Z',silk);
    p.line('M35 3Q65 -11 65 -30M36 5Q47 24 61 28M38 3Q53 7 62 19','#cf7749',1.8);
    p.path('M-31 -14C-13 -47 17 -21 38 -39Q31 -15 3 -9Z',silk);
    p.path('M-7 13Q9 31 34 24Q27 47 -7 35Z',silk);
    const body='M-57 3C-51 -24 -21 -30 11 -13Q25 -4 36 -4L36 9Q12 11 -4 22Q-42 33 -57 3Z';
    p.path(body,p.down(-25,26,'#ecd3a8','#fffdf3','#fff5e3','#e6bd98'));
    p.inside(body,()=>{
      p.path('M-57 -5Q-38 -2 -29 -11L-26 -27H-57ZM-13 -24Q-13 -1 4 -4T22 -17ZM17 4Q22 -4 37 1L34 17L16 19Z','#e64a21',null);
      p.oval(5,9,9,6,'#243a33'); p.oval(12,-6,4,3,'#242e2c');
    });
    p.path(body,null);
    p.eye(-39,-1,7);
    p.path('M-47 -4Q-40 -16 -31 -4Z','#f29051',INK,1.9);
    p.line('M-56 7q7 2 12 -1M-53 9q-10 14 2 13M-48 10q-6 14 3 16',INK,2);
    p.path('M-32 1L-15 -3L-15 7L-19 10L-8 31L-15 42L-27 34L-26 12Z',p.down(-2,41,'#fff08c','#d49313','#ffce39','#ad6718'),INK,2.6);
    p.line('M-26 11l8 -3M-25 22l8 -5M-24 32l12 -7','#89551e',2);
  } },
  mackerel: { at: [99, 71, 1.46, -60, 5], draw(p) {
    p.path('M-25 -13L-10 -33L3 -13M-8 14L14 32L9 10','#598995');
    const body='M-62 3Q-33 -33 26 -10L49 -6V9Q30 7 7 16Q-40 33 -62 3Z';
    p.path(body,p.down(-20,23,'#134259','#548c9f','#fbffff','#94b3b1','#e9f4e8'));
    p.inside(body,()=>{
      for(let x=-28;x<32;x+=9) p.line('M'+x+' -23q-5 6 0 12t0 10','#123341',3.4);
      p.line('M-26 5L27 1','#e1ffff',2.3);
    });
    p.eye(-44,0,7); p.line('M-60 5q7 3 14 1M-33 -6q5 9 -2 15',INK,2);
    p.path('M-15 0H-3L-8 8H2L-19 25L-14 12H-22Z','#ffda4a',INK,2);
    // A ducted rotor in place of a caudal fin.
    p.oval(47,1,25,29,p.down(-28,30,'#f0fffd','#597882','#d8eeea'),INK,3);
    p.oval(47,1,21,24,'#183741',INK);
    for(let j=0;j<6;j++) p.at(47,1,1,j*Math.PI/3,()=>{
      p.path('M0 0Q-6 -8 1 -20L14 -14Q6 -14 4 0Z',p.down(-20,0,'#f3fffc','#70a6b5','#254351'),INK,1.3);
    });
    p.oval(47,1,7,7,p.down(-6,8,...BRASS),INK,2.5); p.stud(47,1,2);
  } },
  constellation: { at: [106, 71, 1.48, -56, 6], draw(p) {
    const edge='#292c62', glass=p.down(-40,40,'#5046aeaa','#5237a5d9','#4ea9cc99');
    p.path('M-28 -18Q-12 -51 15 -43L24 -17Z',glass,edge);
    p.path('M32 2Q44 -24 67 -32L57 -1Q58 19 68 32Q45 28 32 2Z',glass,edge);
    p.path('M-56 5Q-46 -33 -10 -31C14 -31 22 -12 39 -6L39 9Q18 14 5 27Q-31 46 -56 5Z',p.down(-32,34,'#343a91d8','#241955dc','#3655a2c0','#53c8d07a'),edge);
    p.line('M-42 -13Q-25 -34 0 -26M-32 23Q-17 31 -5 27M44 -7L60 -24','#c1f9ffbb',1.8);
    p.eye(-40,0,7); p.line('M-56 6q6 6 13 4','#17224f',2);
    // One in the crest, thirteen in the body and three in the tail.
    const lights = [[-4,-36],[-26,-12],[-12,-21],[2,-13],[17,-10],[29,0],[16,7],[4,1],[-11,-6],[-24,2],[-18,15],[-6,10],[-1,21],[9,15],[53,-13],[47,3],[55,16]];
    p.line('M-26 -12L-12 -21L2 -13L17 -10L29 0L16 7L4 1L-11 -6L-24 2L-18 15L-6 10L-1 21L9 15L16 7M2 -13L4 1M53 -13L47 3L55 16','#c3eaff99',1);
    for(const [i,[x,y]] of lights.entries()) {
      const size=i%4===2 ? 1.32 : .85;
      p.at(x,y,size,.1,()=>{
        p.oval(0,0,6,6,'#fff29a28');
        p.path('M0 -6L1.5 -1.5L5 0L1.5 1.5L0 6L-1.5 1.5L-5 0L-1.5 -1.5Z','#fff8bc','#fffce2',.7);
      });
    }
  } },
};
export const drawSpecimen = (g: Ctx, s: Specimen) => s.draw(new Pen(g));
