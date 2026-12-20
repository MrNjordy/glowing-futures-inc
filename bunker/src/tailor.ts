import {strideNecks} from './stride-data';
import {relaxed} from './polish';
import type Phaser from 'phaser';
import type {Dir,Meta} from './dweller';
import {KEEP} from './draw';

// Eight views, with fore/aft motion projected along the worker's local heading.
export function tailor(scene:Phaser.Scene,dirs:readonly Dir[]):Meta {
  const name='shiftSuit', frameWidth=152,frameHeight=184, columns=8;
  const anims:Meta['anims']={idle:{} as Record<Dir,number[]>,walk:{} as Record<Dir,number[]>};
  const necks:Meta['anchor'][]=[];
  const sheet=document.createElement('canvas');
  const build=!scene.textures.exists(name);
  if(build){sheet.width=frameWidth*columns;sheet.height=frameHeight*8}
  const c=sheet.getContext('2d')!;
  const angles={S:0,SE:1,E:2,NE:3,N:4,NW:-3,W:-2,SW:-1};
  const outline='#092b30',gold='#efae42', leather='#663829';
  const oval=(x:number,y:number,a:number,b:number,fill:string|CanvasGradient,edge='',line=.75)=>{
    c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);c.fillStyle=fill;c.fill();
    if(edge){c.strokeStyle=edge;c.lineWidth=line;c.stroke()}
  };
  function shade(x:number,w:number,...cols:string[]){
    const g=c.createLinearGradient(x-w,0,x+w,0);cols.forEach((k,i)=>g.addColorStop(i/(cols.length-1),k));return g
  }
  function box(x:number,y:number,w:number,h:number,r:number,fill:string|CanvasGradient,stroke='',lw=.8){
    c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();
    if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke()}
  }
  const teal=(x:number,r:number)=>shade(x,r,'#08383f','#30847e','#196260','#0b353e');
  dirs.forEach((d,row)=>{
    const a=angles[d]*Math.PI/4,s=Math.sin(a),z=Math.cos(a);
    const frames=Array.from({length:8},(_,j)=>row*8+j);
    anims.walk[d]=frames;anims.idle[d]=[frames[0]];
    frames.forEach((f,j)=>{
      necks.push({x:76,y:34});if(!build)return;
      c.save();c.translate(j*frameWidth+76,row*frameHeight+144);c.scale(2,2);
      const phase=Math.sin(j*Math.PI/4),r=12+2*Math.abs(z);
      function limb(side:number,arm:boolean){
        const swing=phase*side*(arm?-1:1),spread=arm?r+.8:7.3;
        const x=side*spread*z,y=side*spread*s*.26;
        const dx=swing*s*(arm?9:10)+side*z*(arm?1.8:1.55),dy=swing*z*3.5-(arm?0:Math.max(0,-Math.cos(j*Math.PI/4)*side)*Math.abs(phase)*5);
        c.save();c.translate(x,y+(arm?-49:-27));c.rotate(-Math.atan2(dx,21+dy));
        if(arm){
          box(-5.2,0,10.4,21+dy,5,teal(0,5),outline);
          box(-5.1,11+dy,10.2,2.2,.7,gold);
          box(-5.2,15+dy,10.4,4,1.1,'#0d383b',outline);
          oval(.3,21+dy,4.9,5.3,shade(0,5,'#ca7951','#ffcc96','#ba6548'),'#733e2c');
          oval(-side*3.6,20+dy,1.9,2.9,'#e7a070');
        }else{
          box(-6.5,-3,13,23+dy,5,shade(0,7,'#0b3437','#225653','#092c33'),outline);
          box(-6,12+dy,12,3,1,'#113236');
          box(-6.1,15+dy,12.2,9,2,leather,'#281e20');
          const toe=s*3.4+side*z*.65;
          if(z<-.1){
            box(-6.7,17+dy,13.4,10,3,shade(0,7,'#45241e','#81462c','#49241d'),'#2d1d1c');
            box(-6.9,24+dy,13.8,3,1.3,'#271b20');
            box(-1.2,17+dy,2.4,6,.8,'#ad7248');
            c.restore();return;
          }
          oval(toe,24+dy,7.5,3.45,'#211b20');
          oval(toe,21.7+dy,7.2,4.3,shade(toe,7,'#542c24','#a76540','#42221c'),'#352022');
          oval(toe-2.2,20+dy,2.9,.65,'#dc9760');
        }
        c.restore()
      }
      const near=Math.abs(s)<.1 ? (phase*z>=0?1:-1) : s>0?1:-1;
      limb(-near,false);limb(near,false);limb(-near,true);
      if(Math.abs(s)<.1)limb(near,true);
      box(-r,-55,2*r,32,8,teal(0,r),outline,1.1);
      box(-r,-31,2*r,5,1.9,'#50352a','#18272a');
      box(-r+.8,-30,2*r-1.6,.85,.4,'#a66c41');
      const cx=s*(r-1);
      if(z>.1){
        box(cx-1,-51,2,20,.6,gold);box(cx-.35,-49,.7,18,.3,'#ffe1a1');
        box(cx-3.5,-31.6,7,5.8,1.1,gold,leather);
        box(cx-2,-30.3,4,3,.6,'#4b3628');
        const bx=cx+6.8*z;
        box(bx-3.9*z,-40,7.8*z,6,1,'#12504e',outline,.5);
        oval(bx,-40.5,3.9*z,3.9,gold,'#603d1d');
        oval(bx,-40.5,2.7*z,2.7,outline);
        oval(bx,-40.5,1.45*z,1.45,'#ffcd69');
        box(cx-11*z,-42,8*z,2.2,.5,'#ffe2a2',outline,.45);
      }else if(z<-.1){
        box(-r+2,-44,2*r-4,2,1,gold);
        c.fillStyle='#ffdb82';c.font='bold 10px sans-serif';c.textAlign='center';c.fillText('C',-cx*.52,-33);
      }
      if(Math.abs(s)>.1)limb(near,true);
      oval(0,-51,r,5,'#082f33');oval(0,-52,r-1,4.6,gold);
      c.restore()
    });
  });
  if(build){
    KEEP.add(name);const tex=scene.textures.addCanvas(name,sheet)!;
    for(let i=0;i<64;i++)tex.add(i,0,i%8*frameWidth,Math.floor(i/8)*frameHeight,frameWidth,frameHeight);
    for(const d of dirs)for(const k of ['idle','walk'] as const)scene.anims.create({key:name+'-'+k+'-'+d,frames:anims[k][d].map(frame=>({key:name,frame})),frameRate:14.4,repeat:-1});
  }
  return {name,frameWidth,frameHeight,columns,frames:64,anims,anchor:{x:76,y:144},necks,head:1,headTop:[],layers:[],overlays:[],toonHead:true};
}

export function shiftC(scene:Phaser.Scene,dirs:readonly Dir[],name='shiftC'): Meta {
  const columns=relaxed?25:17;
  const anims:Meta['anims']={idle:{} as Record<Dir,number[]>,walk:{} as Record<Dir,number[]>};
  const necks:Meta['anchor'][]=[];
  KEEP.add(name);
  dirs.forEach((dir,i)=>{
    const base=i*columns;
    anims.idle[dir]=[base];
    anims.walk[dir]=Array.from({length:columns-1},(_,j)=>base+j+1);
    for(let j=0;j<columns;j++){
      if(relaxed && j){const [x,y]=strideNecks[base+j];necks.push({x,y});continue}
      const w=j?Math.sin((j-1)*Math.PI/8):0;
      const yaw=([0,-2,2,4,-1,-3,1,3][i])*Math.PI/4;
      necks.push({x:76+2.9*w*Math.cos(yaw),y:34-(j?2*(1.45*w*w-.65):0)-.91*w*Math.sin(yaw)});
    }
    for(const mode of ['walk','idle'] as const){
      const key=name+'-'+mode+'-'+dir;
      if(!scene.anims.exists(key))scene.anims.create({key,frames:anims[mode][dir].map(frame=>({key:name,frame})),frameRate:relaxed?33.12:28.8,repeat:-1});
    }
  });
  return {name,shiftUniform:true,frameWidth:152,frameHeight:184,columns,frames:8*columns,anims,anchor:{x:76,y:144},necks,head:1,headTop:[],layers:[],overlays:[],toonHead:true};
}
