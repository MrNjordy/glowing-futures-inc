// Bake a three-dimensional uniform into a directional sprite atlas.
// Units are half-size sprite pixels. Y is up, Z points towards the wearer's front.
import {garmentFrame} from './garment.mjs';
import sharp from 'sharp';
import {writeFileSync} from 'node:fs';
const outfit=process.argv.find(a=>a.startsWith('--outfit='))?.slice(9);
const relaxed=!!outfit||process.argv.includes('--relaxed'), necks=[];
const steps=relaxed?24:16,cols=steps+1;
const atlas=Buffer.alloc(152*cols*184*8*4);
const {sin,cos,PI,sqrt,max,min,abs}=Math;
const clamp=x=>max(0,min(1,x));
const suit=0x277972,deep=0x164c51,pants=0x205c58,brass=0xf0ab43,cream=0xffe1a1,ink=0x102f34,hide=0x68392b,boot=0x834731,sole=0x34252a,skin=0xf7bd92;
function frame(row,index){

 const yaw=[0,-2,2,4,-1,-3,1,3][row]*PI/4;
 const t=(index-1)*2*PI/steps,walk=index>0?1:0,stride=walk*cos(t),weight=walk*sin(t),loose=relaxed && walk;
 const roll=loose?sin(t-.15):0;
 const shift=loose?2.25*roll:weight*1.45;
 // Compress just after heel strike, then rise over the supporting leg.
 const bob=loose?-.8*cos(2*t-.58)+.18*sin(t-.2):walk*(1.45*sin(t)**2-.65);
 const twist=loose?.19*cos(t-.15):-.15*stride;
 const materials=outfit?[suit,deep,pants,brass,cream,ink,hide,boot,sole,skin]:null;
 const {project,ball,loft,finish}=garmentFrame(yaw,.32,atlas,cols,row,index,brass,boot,materials);
 const body=(x,y,z)=>{
   const height=clamp((y-30)/21);
   const turn=loose?-.105*stride+height*(twist+.105*stride):twist;
   const lean=loose?.9*sin(t-.55)*height:0;
   const drop=loose?x*roll*(.044-.114*height):0;
   return project(shift+lean+x*cos(turn)+z*sin(turn),y+bob+drop,z*cos(turn)-x*sin(turn)+(loose?height*1.25:0))
 };
 if(relaxed){
   const [x,y]=body(0,55,0);
   necks.push([+(x/2).toFixed(2),+(y/2-5.6).toFixed(2)]);
 }
 for(const side of [-1,1]){
  // The planted boot travels backwards at constant speed relative to the pelvis.
  // Only the recovering foot swings freely. Heel and toe take turns as pivots.
  const phase=((index-1)/steps+(side<0?.5:0)+1)%1;
  const stance=13/24,recover=clamp((phase-stance)/(1-stance));
  const f=loose?(phase<stance?1-2*phase/stance:-cos(PI*recover)):side*stride;
  const up=loose?sin(PI*recover)**2:max(0,-side*weight);
  const toe=loose?.26*max(0,1-abs(phase-.54)/.15)**2:0;
  const heel=loose?.11*max(0,1-min(phase,1-phase)/.095):0;
  // The original Option C walk lifts the ankle higher and keeps the boot flat at rest.
  const ankle=8.4+up*(loose?4.2:5.1)+toe*10+heel*6;
  const hip=28+bob+(loose?side*roll*.55:0),footZ=(loose?11.65:9.4)*f,drop=hip-ankle;
  const spread=loose?6.5+1.35*up:7.95;
  const bend=sqrt(max(0,11.25**2-(drop*drop+footZ*footZ)/4));
  const kneeZ=footZ/2+bend*.72,kneeY=max(ankle+6,ankle+drop/2+bend*footZ/23);
  const leg=(x,y,z)=>{
    const k=clamp((y-ankle)/drop);
    const forward=y<kneeY?footZ+(kneeZ-footZ)*clamp((y-ankle-3)/(kneeY-ankle-3)):kneeZ*(hip-y)/(hip-kneeY);
    return project(x+shift*k+side*(spread+(6.1-spread)*k),y,z+forward)
  };
  loft([[ankle,4.6,4.6],[ankle+3,5.3,5],[ankle+4,5.9,5.3],[ankle+5,5.3,5],[kneeY,5.8,5.6],[kneeY+1.1,5.35,5.25],[kneeY+2.3,6.1,5.9],[hip,6.6,6.5],[hip+4,5,5]],leg,pants,(y,a)=>1+.035*sin(a*4+y*.55));
  const foot=(x,y,z)=>project(side*spread+x+z*side*.12,y+ankle-8.4+z*(loose?heel-toe-.12*up*cos(PI*recover):up*.17),footZ+z);
  loft([[.1,0,0,2],[.4,6.3,9.4,2],[2,6.6,9.8,2],[2.55,6.5,9.5,2,hide],[3.1,6.4,9.5,2,boot],[5.6,6.25,9.1,2,boot],[6.7,5.9,8.2,1.6,boot],[7.7,5.7,6.3,.6,boot],[10.9,5.6,5.5,0,hide],[11.4,6,5.9,0,boot],[12.8,6,5.9,0,boot],[13,4.3,4,0,hide]],foot,sole);
  for(let i=0;i<2;i++)ball(foot,0,7.6+i*1.4,6.3-i,3,.36,.5,0xbc8051)
 }
 // Uniform, waistband, piping, folded collar and a small enamel pin.
 loft([[24,0,0],[25,9,6],[27,12,7.7],[30,12.2,8.1],[32,11.7,8.4],[33,12.4,8.8],[34,12.9,9.4],[35,12.6,9.2],[36,12.4,9],[38,12.8,9.3],[42,13.7,9.7],[47,14.2,9.2],[51,13.8,8.6],[53,12,8],[55,7,6],[56,0,0]],body,suit,(y,a)=>1+.028*sin(a*7+y*.45)+.03*cos(3*a+y)*clamp((39-y)/5));
 loft([[28,11.7,8],[28.5,12.7,8.7],[31.9,12.7,8.9],[32.4,12.1,8.5]],body,hide);
 ball(body,0,30.3,8.9,3.55,2.45,.8,brass);ball(body,0,30.3,9.55,1.9,1.05,.25,hide);
 loft([[49,12,8.7],[50,12.3,9.8],[51.2,12,10.3,0,brass],[53.7,11.4,9.9,0,brass],[54.2,11,9.6,0,cream],[55,9,8]],body,deep);
 ball(body,0,41,9.35,.85,9.8,.62,brass);
 for(const side of [-1,1]){
  const pocket=(x,y,z)=>body(side*6+x,y,9.25-side*x*.32+z);
  loft([[37,2.6,.33],[38,3.8,.5],[42,3.8,.52],[43.5,3.8,.7,0,suit],[44,3.6,.45,0,suit]],pocket,deep);
  ball(body,side*5.7,30,8,1,2.9,.6,deep);
 }
 ball(body,6.1,42.1,9.95,3.25,3.25,.85,brass);ball(body,6.1,42.1,10.61,2.2,2.2,.5,ink);ball(body,6.1,42.1,11.06,1.15,1.15,.28,cream);
 ball(body,-6,43,10,3.4,.91,.45,cream);
 ball(body,0,45,-9.3,10,.78,.76,brass);
 for(const side of [-1,1]){
  const swing=-side*stride;
  const arm=(x,y,z)=>{
   const d=clamp((51-y)/26);
   if(loose){
     // The wrist trails the elbow. One arm swings a little more freely.
     const a=-side*cos(t-.24-.38*d), flex=max(0,d-.46)/.54;
     const reach=side===1?12.8:10.4;
     const hand=a*d*reach+flex*(3.2+2.1*a);
     return body(side*(13+3*d+1.65*sin(d*PI)+.65*a*d)+x,
       y+hand*hand/54+side*roll*.54*d,z+hand-1.3*sin(d*PI));
   }
   return body(side*(13+3*d+1.3*sin(d*PI))+x,y+abs(swing)*d*2,z+swing*d*11+max(0,d-.48)*6-1.9*sin(d*PI))
  };
  loft([[26,3.6,3.9],[28,4.8,5],[30,5.05,5.2],[31.1,4.8,5.1],[33,5.1,5.35],[35,5.2,5.4],[37,4.85,5],[38,5.3,5.4],[40,4.8,4.9],[45,5.4,5.6],[48,5.75,6],[51,5.1,5.2],[53,3.5,3.7],[54,0,0]],arm,suit,(y,a)=>1+.045*sin(a*3+y*.7));
  loft([[27,4.6,5],[27.5,5.4,5.6],[30,5.4,5.6],[31.9,5.32,5.62,0,brass]],arm,deep);
  ball(arm,0,24.6,0,4.26,4.9,4.55,skin);ball(arm,-side*2.25,25.5,3.25,2.2,2.6,2,skin);
  ball(arm,side*5.1,44,0,1,3.3,3.4,deep);ball(arm,side*5.95,44,0,.5,2.1,2.3,brass)
 }
 if(outfit==='lab' || outfit==='dress'){
   const dress=outfit==='dress';
   const length=dress?15:19;
   loft([[length,16.2,12.9],[length+.8,16.1,12.85,0,brass],[length+2,16,12.7],[26,14.4,10.6],[28,13,9],[31,11,7]],body,suit,(y,a)=>1+.032*sin(10*a));
   if(!dress){
     ball(body,0,25,11,1,6,1,deep);
     for(const side of [-1,1])ball(body,side*6,24,10.2,4,2.6,1,deep)
   }
   for(const side of [-1,1])ball(body,side*3.5,47,9,3.3,4.1,1.1,cream)
 }
 if(outfit==='utility'){
   for(const side of [-1,1]){
    ball(body,side*10.6,30,6.8,4,4,2.8,hide);
    ball(body,side*10.6,31,9.4,1.15,1.15,.5,brass);
    ball(body,side*7,45,8.9,1.8,7,1.6,hide);
    ball(body,side*7,45,10.4,1.4,1.6,.54,brass)
   }
   ball(body,0,42,-10,11,12,5,deep);
   ball(body,0,42,-14.3,7,1,1,brass)
 }
 finish();
}
for(let i=0;i<8;i++)for(let j=0;j<cols;j++)frame(i,j);
await sharp(atlas,{raw:{width:cols*152,height:184*8,channels:4}}).png().toFile(outfit?'public/sprites/crew-'+outfit+'.png':relaxed?'public/sprites/stride.png':'public/sprites/shift-c.png');
if(relaxed&&!outfit)writeFileSync('src/stride-data.ts','// Generated by tools/shift-suit.mjs --relaxed\nexport const strideNecks='+JSON.stringify(necks)+';\n');
