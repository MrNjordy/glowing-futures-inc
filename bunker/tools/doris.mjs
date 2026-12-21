// From bunker/ run node tools/doris.mjs. Bake reception and the compact walking sheet.
// Pass --study DIR to also render the full directional walk for review.
import sharp from 'sharp';
import {garmentFrame} from './garment.mjs';
import {join} from 'node:path';
import {mkdirSync} from 'node:fs';

const {cos,sin,PI,max,min,abs,sqrt}=Math;
const clamp=x=>min(1,max(0,x));
const gold=0xf6b441, cream=0xfff6dc, red=0xc3342b, shoe=0xa92a24, sole=0x4c2525;
const skin=0xf5c59f, yellow=0xf4bc2d, amber=0xce801d, teal=0x127d75;
const width=152,height=184,steps=24;
const views=[0,-2,2,4,-1,-3,1,3].map(i=>i*PI/4);

// Staggered dots follow the cloth around seams and through pleats.
function cotton(count,spacing) {
  return (a,y)=>{
    const v=y/spacing, row=Math.round(v), u=count*a/(2*PI)+row*.5;
    return (u-Math.round(u))**2+(v-row)**2<.044 ? cream : yellow;
  };
}
function pose(yaw,frame,desk=false) {
  const pixels=Buffer.alloc(width*height*4);
  const {project,ball,loft,finish}=garmentFrame(yaw,.42,pixels,1,0,0,gold,shoe);
  const walk=!desk && frame>0, t=(frame-1)*2*PI/steps;
  const sway=walk?1.65*sin(t-.12):0, bob=walk?-.86*cos(2*t-.55):0;
  const body=(x,y,z)=>{
    const h=clamp((y-38)/18), turn=walk?(.24*h-.1)*cos(t-.2):0;
    return project(sway*(1-.35*h)+x*cos(turn)+z*sin(turn),
      y+bob+x*sway*(.025-.05*h),z*cos(turn)-x*sin(turn)+(walk?h*.85:0));
  };
  for(const side of [-1,1]){
    // Thirteen planted frames at constant speed, then a bent-knee recovery.
    const p=((frame-1+steps+(side<0?12:0))%steps)/steps;
    const r=clamp((p-13/24)*24/11);
    const stride=walk?10.5*(p<13/24?1-48*p/13:-cos(PI*r)):side*1.3;
    const lift=walk?4.7*sin(PI*r)**2:0;
    const tilt=walk?.12*max(0,1-min(p,1-p)/.1)-.23*max(0,1-abs(p-.54)/.15):0;
    const rise=lift+max(-8*tilt,4*tilt), ankle=6+rise;
    const hip=34+bob, bend=sqrt(max(0,15**2-((hip-ankle)**2+stride**2)/4));
    const knee=(hip+ankle)/2+bend*stride/30, forward=stride*.5+bend*.8;
    const leg=(x,y,z)=>{
      const k=clamp((y-ankle)/(hip-ankle));
      const f=y<knee?stride+(forward-stride)*clamp((y-ankle)/(knee-ankle)):forward*(hip-y)/(hip-knee);
      return project(x+side*(5+1.1*k)+sway*k,y,z+f);
    };
    loft([[ankle-3,3,3],[ankle,3.1,3.3],[ankle+4,3.7,4],[knee,4.3,4.4],[hip,5,5]],leg,skin);
    const foot=(x,y,z)=>project(side*5+x+side*z*.08,y+rise+tilt*z,z+stride);
    loft([[.1,0,0,2],[.45,4.2,7.5,2],[1.4,4.45,7.8,2],[3.5,4.5,7.65,2,shoe],[5,4.2,6.9,1.6,shoe],[6.3,3.8,4,0,shoe]],foot,sole);
    ball(foot,0,5.1,5,2.3,.75,1.1,red);
    ball(foot,0,5.6,5,1,.55,.65,gold);
  }
  // Flared skirt. The hem follows the advancing knee with a small delay.
  const skirt=(x,y,z)=>{
    const k=clamp((38-y)/20);
    return body(x-.65*k*sway,y+(walk?k*(.9*sin(t-.55)*x/18+.35*cos(2*t)):0),
      z+(walk?k*(1.15+2.35*cos(t-.4)*x/17):0));
  };
  loft([[17,0,0],[17,18.4,14.2],[17.7,18.6,14.5,0,cream],[18.6,18.6,14.4,0,amber],
    [24,16.6,12.4],[30,14.3,10.6],[35,11.8,8.9],[39,10.8,8]],
    skirt,cotton(18,5.2),(y,a)=>1+(.019+.003*(38-y))*cos(10*a),60);
  loft([[37,10.4,8],[42,11,8.3],[49,12.8,10],[54,13.5,9.7],[58,12,8],[61,6,5],[61,0,0]],body,cotton(14,5));
  loft([[36,11.6,8.9],[36.6,11.9,9],[40,11.5,8.8],[40.6,11,8.5]],body,red);
  ball(body,0,38.4,9,3.4,2.25,.85,gold);
  ball(body,0,38.4,9.65,1.95,1.17,.4,red);
  ball(body,0,60,0,5,7,5,skin);
  for(const y of [43,47,51])ball(body,0,y,y===43?8.7:10,1,1,.76,cream);
  for(const side of [-1,1]){
    ball(body,side*4.6,56.5,8,5,3.8,2.1,cream);
    const swing=walk?-side*cos(t-.25):0;
    const raise=desk?[0,8,3][frame]:0;
    const arm=(x,y,z)=>{
      const d=clamp((56-y)/27), elbow=clamp((d-.48)/.52);
      const reach=desk?elbow*(15+raise*.25):swing*d*10+elbow*4;
      return body(x+side*(14+4*d+2*sin(d*PI)-(desk?9*elbow:0)),
        y+(desk?d*raise+13*elbow:2.4*d*swing*swing),z+reach);
    };
    if(desk){
      // Round the bent elbow and turn the forearm toward the stack of paper.
      for(let i=0;i<=12;i++){
        const u=i/12;
        ball(body,side*(18-9*u),43+raise*(.4+.6*u)-u,(15+raise*.25)*u,
          3.7-.55*u,3.8-.55*u,3.7-.55*u,skin);
      }
      ball(body,side*17,47+raise*.2,0,4,6,4,skin);
    }else loft([[28,3,3],[33,3.3,3.3],[40,3.9,3.9],[43,3.7,4],[52,4.3,4.3]],arm,skin);
    loft([[49,4.7,4.7],[50,5,5],[51,5.3,5],[53,6.5,6.6,0,cotton(8,4.5)],
      [56,6.8,6.9],[59,5.5,5.6],[61,2.9,3],[61.5,0,0]],arm,cotton(8,4.5));
    ball(arm,0,50,0,5.6,1.45,5.7,cream);
    if(side===1)ball(arm,0,33,0,3.8,1.55,3.9,gold);
    const hand=(x,y,z)=>desk?body(x+9*side,y+42+raise,z+15+raise*.25):arm(x,29+y,z);
    ball(hand,0,0,0,3.6,4.2,3.6,skin);
    ball(hand,-side*2.6,.6,2,1.9,2.35,1.9,skin);
  }
  ball(body,0,55,10,2.5,2.6,1,gold);
  ball(body,0,55,10.8,1.75,1.85,.8,teal);
  if(desk && frame){
    const y=frame===1?52:47;
    loft([[y-7,10,1,17],[y+7,10,1,17],[y+7,0,0,17]],body,cream);
    for(let j=-3;j<=3;j+=3)ball(body,0,y+j,18,6,.32,.24,teal);
  }
  finish();
  const [x,y]=body(0,64,0);
  return {pixels,neck:[Math.round(x/2),Math.round(y/2)]};
}
const raw={width,height,channels:4};
const desk=[0,1,2].map(i=>pose(.55,i,true));
await sharp({create:{width:width*3,height,channels:4,background:'#0000'}})
  .composite(desk.map(({pixels},i)=>({input:pixels,raw,left:i*width,top:0})))
  .png().toFile('public/sprites/doris-desk.png');

{
  const dir=process.argv.includes('--study') ? process.argv[process.argv.indexOf('--study')+1] : null;
  if(dir) mkdirSync(dir,{recursive:true});
  globalThis.location={pathname:'/',search:''};
  const {createServer}=await import('vite');
  const vite=await createServer({
    configFile:false, ssr:{noExternal:true}, server:{middlewareMode:true,watch:null,ws:false},
    optimizeDeps:{noDiscovery:true,include:[]},
    plugins:[{name:'offline-cast',enforce:'pre',
      resolveId(id){if(['phaser','./dweller','./draw'].includes(id))return '\0offline'},
      load(id){if(id==='\0offline')return 'export default {}; export const DIRS=[],KEEP=new Set();'}
    }]
  });
  const {compose,DORIS}=await vite.ssrLoadModule('/src/cast.ts');
  const {render}=await vite.ssrLoadModule('/src/toon.ts').finally(()=>vite.close());
  const head=yaw=>Buffer.from(render(compose(DORIS,'head',{arms:'rest',blink:false}),yaw,160,164,136,.42));
  const sheet=async (rows,cols,file)=>{
    const layers=[], atlas=[];
    for(const [row,yaw] of rows.entries()){
      const face=head(yaw);
      for(let i=0;i<cols;i++){
        const {pixels,neck}=cols===3?desk[i]:pose(yaw,i);
        const left=i*176,top=row*304;
        const pair=[{input:pixels,raw,left:12,top:112},
          {input:face,raw:{width:160,height:164,channels:4},left:12+neck[0]-80,top:112+neck[1]-136}];
        if(dir) layers.push(...pair.map(p=>({...p,left:left+p.left,top:top+p.top})));
        if(cols===3)continue;
        // Pack 200 poses within the 2048px texture limit on older phones.
        const flat=await sharp({create:{width:176,height:304,channels:4,background:'#0000'}})
          .composite(pair).png().toBuffer();
        const input=await sharp(flat).extract({left:12,top:20,width:152,height:268})
          .resize(104,184,{fit:'fill'}).png().toBuffer();
        const n=row*cols+i;
        atlas.push({input,left:n%19*104,top:Math.floor(n/19)*184});
      }
    }
    if(atlas.length)await sharp({create:{width:19*104,height:11*184,channels:4,background:'#0000'}})
      .composite(atlas).webp({quality:91,alphaQuality:100}).toFile('public/sprites/doris-walk.webp');
    if(!dir)return;
    return sharp({create:{width:cols*176,height:304*rows.length,channels:4,background:'#0000'}})
      .composite(layers).png().toFile(join(dir,file));
  };
  if(dir)await sheet([.44],3,'reception.png');
  await sheet(views,steps+1,'walk.png');
}
