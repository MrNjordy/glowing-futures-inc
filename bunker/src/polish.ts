const options = new URLSearchParams(location.search);
const legacy = options.has('legacy');
const editor = location.pathname.endsWith('creator.html');
const study = ['optionC','studio','castPass'].some(k => options.has(k));
export const lobbyPass = !legacy || options.has('lobbyPass');
export const relaxed = editor || options.has('stride') || options.has('employee') || (!legacy && !study);
export const optionC = relaxed || options.has('optionC');
export const studio = optionC || options.has('studio');
export const castPass = studio || options.has('castPass');
export const useEmployee = relaxed && !editor && !['head','compare','stride'].some(k => options.has(k))
  && options.get('player') !== 'pixel' && (options.get('as') ?? 'hybrid') === 'hybrid';

// Paint once into the existing steel deck, in tile coordinates.
export function finishDeck(c: CanvasRenderingContext2D) {
  c.save(); c.scale(100,100); c.beginPath(); c.rect(0,0,20,12); c.clip();
  function soft(x:number,y:number,w:number,h:number,colour:string,alpha:number) {
    c.save(); c.translate(x,y); c.scale(w,h);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,colour); g.addColorStop(1,colour+'00');
    c.fillStyle=g; c.globalAlpha=alpha; c.fillRect(-1,-1,2,2); c.restore();
  }
  // Recess the wall returns. Leave the middle of the hall bright.
  for(let i=0;i<4;i++){
    const d=i%2?12:20;
    const g=c.createLinearGradient(0,0,0,i<2?2.1:1.3);
    g.addColorStop(0,'#06262ad9');g.addColorStop(.12,'#12353975');g.addColorStop(1,'#12353900');
    c.fillStyle=g;c.fillRect(0,0,d,2.2);c.translate(d,0);c.rotate(Math.PI/2);
  }
  // Inlaid strip around the perimeter, with brass pinstripes.
  c.globalAlpha=.8;
  for(const [inset,width,colour] of [[.46,.36,'#173f41'],[.32,.025,'#efc378'],[.6,.025,'#efc378']] as const){
    c.strokeStyle=colour;c.lineWidth=width;c.strokeRect(inset,inset,20-2*inset,12-2*inset);
  }
  c.translate(10,6);
  function ring(r:number,w:number,col:string){
    c.lineWidth=w;c.strokeStyle=col;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();
  }
  ring(2.91,.28,'#174246'); ring(2.8,.025,'#edc684');ring(3.02,.025,'#edc684');
  for(let i=0;i<64;i++){
    c.rotate(Math.PI/32);c.fillStyle='#edc684';
    if(i%8)c.fillRect(-.012,2.86,.024,.1);
    else {c.beginPath();c.moveTo(0,2.8);c.lineTo(.09,2.91);c.lineTo(0,3.02);c.lineTo(-.09,2.91);c.fill()}
  }
  c.translate(-10,-6);c.globalAlpha=1;
  soft(10,6,3.1,3.1,'#10272c',.85);
  ringShadow();
  function ringShadow(){c.save();c.translate(10,6);for(let i=0;i<10;i++)ring(2.5,.02+i*.037,'#0c21212b');c.restore()}
  // Broad occlusion and a tighter contact layer at the feet of each fixture.
  for(const [x,y,w,h] of [[2,.6,2.4,.85],[3.75,2.55,.85,1.6],[4.42,.38,1.1,.9],[5.56,.33,.48,.5],[3.95,8.4,1.5,2.8],[3.8,10.2,.7,.7],[15.35,5.16,4.2,.19],[18.8,9.18,1.6,1.3],[17.6,9.2,.65,.55],[10,.15,3.8,.6]]){
    soft(x+.18,y+.23,w*.82+.5,h*.82+.5,'#122329',.62);
    soft(x,y,w*.73+.1,h*.73+.1,'#081d20',x===15.35?.35:.74);
  }
  for(const x of [13.48,17.22])soft(x,5.19,.36,.38,'#071517',.9);
  c.globalCompositeOperation='screen';
  soft(4.46,1.2,.62,1.65,'#71ffd9',.38);
  soft(4.95,8.35,1.65,1.85,'#ffae4d',.36);
  soft(10,1.1,2.2,2,'#ffc678',.26);
  soft(1.15,1.2,2.8,2.4,'#ffc473',.37);
  for(let i=0;i<3;i++)soft(4.2+i*.23,1.13,.064,1.2,'#d2fff1',.32);
  c.restore();
}
