import { useEmployee } from './polish';
export const choices={
 face:['Classic','Round','Narrow'],
 skin:['#f8d4b4','#f2be96','#d49769','#b77650','#8c5036','#603725'],
 hair:['Pompadour','Pixie','Victory rolls','Curls','Bob','Bun','Receding','Bald'],
 colour:['#3a2418','#151b25','#86432c','#bc5427','#e8b760','#a6a5a0','#743652','#186b66'],
 eyes:['Classic','Bright','Sleepy'],
 eyeColour:['#2a1c16','#1f6472','#48643a','#68407d'],
 brow:['Arched','Straight','Raised'],
 nose:['Button','Small','Wide'],
 age:['Adult','Young adult','Senior'],
 facial:['Clean cut','Moustache','Beard'],
 glasses:['Shades','Round','Goggles','None'],
 hat:['None','Hard hat','Headscarf','Service cap'],
 build:['Regular','Slim','Broad'],
 height:['Medium','Short','Tall'],
 outfit:['Standard','Utility','Lab','Dress'],
 fabric:['#277972','#355180','#953e39','#da8433','#7e5088','#5b7241','#d9d8be','#39424d'],
 trim:['#f0ab43','#fff0c9','#b2d7db','#ff8556','#81e1be'],
 boots:['#834731','#382c31','#294955','#9f352d'],
 walk:['Swagger','Brisk','Easy','March'],
 idle:['Relaxed','Alert','Dreamy'],
 mood:['Smile','Grin','Serious']
} as const;
export type Trait=keyof typeof choices;
export const keys=Object.keys(choices) as Trait[];
export type Employee={version:1,id:string,name:string,job:string,traits:Record<Trait,number>};
export const activeKey='gfi.employee.active.v1', rosterKey='gfi.employee.roster.v1';
// Local phone previews over HTTP may lack randomUUID.
function newId(){
 if(crypto.randomUUID)return crypto.randomUUID();
 const b=crypto.getRandomValues(new Uint8Array(16));
 b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;
 return Array.from(b,(v,i)=>([4,6,8,10].includes(i)?'-':'')+v.toString(16).padStart(2,'0')).join('');
}
export const fresh=():Employee=>({version:1,id:newId(),name:'',job:'Bunker employee',traits:Object.fromEntries(keys.map(k=>[k,0])) as Employee['traits']});
export function validate(input:unknown):Employee{
 const p=input as Employee;
 if(!p||p.version!==1||typeof p.id!=='string'||!p.id.match(/^[0-9a-f-]{36}$/i)||typeof p.name!=='string'||!p.name.trim()||p.name.length>30||typeof p.job!=='string'||!p.job.trim()||p.job.length>32)throw Error('Invalid employee file');
 const result=fresh();Object.assign(result,{name:p.name.trim(),job:p.job.trim(),id:p.id});
 for(const k of keys){
  const v=p.traits?.[k];if(!Number.isInteger(v)||v<0||v>=choices[k].length)throw Error('Invalid '+k);
  result.traits[k]=v;
 }
 return result;
}
export function active():Employee|undefined{
 try{return validate(JSON.parse(localStorage.getItem(activeKey)||'null'))}catch{return}
}
export const player=useEmployee ? active() : undefined;
export const colours=(e:Employee,k:Trait)=>choices[k][e.traits[k]];
export const atlasPath=(e:Employee)=>'sprites/crew-'+colours(e,'outfit').toLowerCase()+'.png';
export const widthOf=(e?:Employee)=>e?[1,.87,1.16][e.traits.build]:1;
export const heightOf=(e?:Employee)=>e?[1,.89,1.13][e.traits.height]:1;
export const paceOf=(e?:Employee)=>e?[1,1.19,.82,1.08][e.traits.walk]:1;
export const idleOf=(e?:Employee)=>e?[1,.32,1.6][e.traits.idle]:1;
export function paintSuit(data:ImageData,e:Employee){
 const rgb=(s:string)=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16));
 const scale=(v:number[],f:number)=>v.map(x=>x*f);
 const fabric=rgb(colours(e,'fabric')),boots=rgb(colours(e,'boots'));
 const palette=[[0,0,0],fabric,scale(fabric,.66),e.traits.outfit===2?[28,62,64]:scale(fabric,.78),rgb(colours(e,'trim')),[255,225,161],[16,47,52],scale(boots,.8),boots,[52,37,42],scale(rgb(colours(e,'skin')),.95)];
 const d=data.data;
 for(let i=0;i<d.length;i+=4){
  if(!d[i+3])continue;
  const col=palette[Math.round(d[i]/20)]||fabric,lum=d[i+1]/175,shine=d[i+2];
  for(let c=0;c<3;c++)d[i+c]=col[c]*lum+shine;
 }
 return data;
}
