import {active, DuplicateEmployee, readRoster, saveKey, updateRoster} from './roster';
import logoUrl from '../../website/assets/logo.webp';
import {activeKey,rosterKey,validate,fresh,keys,choices,atlasPath,paintSuit,paceOf,idleOf,widthOf,heightOf,type Employee,type Trait} from './employee';
import {portrait,HEAD_VIEWS} from './toon';
import {strideNecks} from './stride-data';
import {framed} from './site';
import {allowedName,setupWallet,type NameState,type Wallet} from './wallet';
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
$<HTMLImageElement>('badge').src=logoUrl;
const name=$<HTMLInputElement>('name'), job=$<HTMLInputElement>('job'), canvas=document.querySelector('canvas')!,ctx=canvas.getContext('2d')!;
const saved=document.querySelector('dialog')!;
let duplicates=new Set<string>();
let e=active()??fresh(), roster:Employee[]=[],dirty=false;
refreshRoster();
const tabs:Record<string,Trait[]>={
 Face:['skin','face','eyes','eyeColour','age'], Hair:['hair','colour','facial','brow'],Gear:['glasses','hat','nose'],Uniform:['outfit','fabric','trim','boots'],Motion:['build','height','walk','idle','mood']
};
const labels:Partial<Record<Trait,string>>={face:'Face shape',skin:'Skin tone',eyeColour:'Eye colour',hair:'Hairstyle',colour:'Hair colour',facial:'Facial hair',glasses:'Eyewear',hat:'Headwear',build:'Build',fabric:'Uniform colour',brow:'Brows',idle:'At rest',mood:'Expression',walk:'Walking style'};
const swatches:Partial<Record<Trait,string[]>>={skin:['Porcelain','Sand','Honey','Copper','Umber','Espresso'],colour:['Chestnut','Midnight','Auburn','Copper','Honey','Silver','Berry','Teal'],eyeColour:['Brown','Blue','Green','Hazel'],fabric:['Company teal','Navy','Brick','Amber','Plum','Olive','Ivory','Charcoal'],trim:['Gold','Pearl','Ice','Coral','Mint'],boots:['Brown','Black','Blue','Red']};
let tab='Face',dir=0,pose='idle',sheet:HTMLImageElement|undefined,loading='',time=0;
const part=document.createElement('canvas');part.width=152;part.height=184;
const pc=part.getContext('2d',{willReadFrequently:true})!;
const frames=new Map<number,HTMLCanvasElement>(),heads=new Map<string,HTMLCanvasElement>();
function message(text:string,error=false){$('notice').textContent=text;$('notice').classList.toggle('error',error)}
function button(text:string,action:()=>void){
 const b=document.createElement('button');b.textContent=text;b.onclick=action;return b
}
function select(b:Element,v:boolean){b.setAttribute('aria-pressed',String(v))}
function loadBody(){
 const url=atlasPath(e);frames.clear();if(url===loading)return;
 sheet=undefined;loading=url;const image=new Image();
 image.onload=()=>{if(loading===url)sheet=image};
 image.onerror=()=>{if(loading===url){loading='';message('Uniform could not load. Try another outfit.',true)}};
 image.src=url;
}
function body(i:number){
 if(!frames.has(i)){
  pc.clearRect(0,0,152,184);pc.drawImage(sheet!,i%25*152,Math.floor(i/25)*184,152,184,0,0,152,184);
  const m=document.createElement('canvas');m.width=152;m.height=184;
  m.getContext('2d')!.putImageData(paintSuit(pc.getImageData(0,0,152,184),e),0,0);frames.set(i,m)
 }
 return frames.get(i)!
}
function head(v:typeof HEAD_VIEWS[number],m:'smile'|'grin'|'blink'){
 const key=v+m;if(!heads.has(key)){
  const cv=document.createElement('canvas');cv.width=cv.height=150;
  cv.getContext('2d')!.putImageData(portrait(e,v,m),0,0);heads.set(key,cv)
 }
 return heads.get(key)!
}
function draw(now:number){
 requestAnimationFrame(draw);
 if(!sheet){ctx.clearRect(0,0,720,720);return}
 const t=now*.001,walking=pose==='walk',p=(t-time)*paceOf(e)*1.38;
 const frame=[0,6,2,7,3,5,1,4][dir]*25+(walking?Math.round(p*24)%24+1:0);
 const [nx,ny]=strideNecks[frame],phase=p*Math.PI*2;
 const tilt=walking?0:Math.sin(t*1.15*idleOf(e))*.028*idleOf(e);
 const nod=walking?.024*Math.sin(phase-.7)-.026+.008*Math.sin(2*phase-.4):tilt*.72;
 const mood=pose==='grin'?'grin':t%4.1<.12?'blink':'smile';
 const face=head(HEAD_VIEWS[Math.min(dir,8-dir)],mood);
 const w=widthOf(e),h=heightOf(e)*(walking?1:1+.008*Math.sin(t*2.4));
 ctx.clearRect(0,0,720,720);ctx.save();ctx.translate(360,592);
 ctx.save();ctx.scale(1,.24);const g=ctx.createRadialGradient(0,0,0,0,0,144);g.addColorStop(0,'#011712dc');g.addColorStop(1,'#01171200');ctx.fillStyle=g;ctx.fillRect(-145,-145,290,290);ctx.restore();
 ctx.scale(2.42,2.42);ctx.rotate(tilt);ctx.drawImage(body(frame),-76*w,-145*h,152*w,184*h);
 ctx.translate((nx-76)*w,(ny-145)*h);ctx.rotate(nod);if(dir>4)ctx.scale(-1,1);ctx.drawImage(face,-75,-128);ctx.restore()
}
function invalidate(){heads.clear();loadBody()}
function rotate(i:number){dir=(i+8)%8;Array.from($('dots').children).forEach((b,j)=>select(b,j===dir))}
function motion(m:string){pose=m;time=performance.now()/1000;document.querySelectorAll<HTMLElement>('[data-pose]').forEach(b=>select(b,b.dataset.pose===m))}
function resetView(){rotate(0);motion('idle')}
function change(k:Trait,i:number){
 e.traits[k]=i;dirty=true;
 if((k==='eyes'||k==='eyeColour')&&e.traits.glasses===0){
  e.traits.glasses=3;message('Shades removed to show your eyes. Restore them in Gear.')
 }else if(k==='hair'&&e.traits.hat){
  e.traits.hat=0;message('Headwear removed to show your hair. Restore it in Gear.')
 }else message('Unsaved changes.')
 if(['skin','fabric','trim','boots','outfit'].includes(k))loadBody();
 // Hats, headscarves and caps use the uniform fabric and trim.
 if(!['boots','outfit','walk','idle','build','height'].includes(k))heads.clear();
 if(k==='walk')motion('walk');else if(k==='idle'||k==='mood')motion('idle');
 if(['hair','facial','skin','eyes','face','hat','glasses','brow','nose','mood','eyeColour'].includes(k)&&dir>=2&&dir<=6)rotate(0);
}
function renderFields(){
 Array.from($('tabs').children).forEach(b=>select(b,b.textContent===tab));
 $('fields').replaceChildren();
 for(const k of tabs[tab]){
  const field=document.createElement('fieldset'),l=document.createElement('legend');l.textContent=labels[k]||k[0].toUpperCase()+k.slice(1);field.append(l);
  choices[k].forEach((text,i)=>{
   const colour=swatches[k]?.[i];
   const b=button(colour?'':text,()=>{change(k,i);field.querySelectorAll('button').forEach((x,j)=>select(x,i===j))});
   if(colour){b.className='swatch';b.title=colour;b.setAttribute('aria-label',colour);b.style.setProperty('--tone',text)}
   select(b,e.traits[k]===i);field.append(b)
  });$('fields').append(field)
 }
}
function update(){name.value=e.name;job.value=e.job;$('count').textContent=String(roster.length);invalidate();renderFields();resetView();checkName()}
function ok(){return !dirty||confirm('Discard your unsaved changes?')}
function showCount(data: ReturnType<typeof readRoster>) {
 roster=data.employees;
 duplicates=data.duplicates;
 $('count').textContent=String(roster.length);
 if(duplicates.size)message('Duplicate employee IDs found. Use Copy to save each under a new ID.',true);
 else if(data.preserved.length)message('Some saved employees could not be displayed. Their records have been kept.',true);
}
function refreshRoster() {
 try {
  showCount(readRoster(localStorage));
  if(saved.open)showFiles();
 } catch {
  message('Cannot read saved employees. Export your employee before continuing.',true);
 }
}
function persist(id:string, replacement?:Employee) {
 try {
  const data=updateRoster(localStorage,id,replacement);
  showCount(data);
  return true;
 } catch (error) {
  if(error instanceof DuplicateEmployee)message('Shared ID. Open saved employees and copy this record before editing.',true);
  else message('Could not update browser storage. Export your employee to keep a copy.',true);
  return false;
 }
}
// ---------- the wallet (src/wallet.ts) ----------
const RULE='Names take letters, digits, spaces, - _ and . (up to 20).';
let wallet:Wallet|null=null,state:NameState|undefined,typing=0;
// What was last sent to the wallet, and whether it is still being asked: Enter bunker never waits for it twice.
let sent='',asking=0,entering=false;
const enter=()=>location.assign('./');
function showWallet(){
 const n=name.value.trim(),w=$('wallet'),bad=!!n&&!allowedName(n);
 w.hidden=!framed&&!bad;$('connect').hidden=!!wallet||!framed;
 w.classList.toggle('bad',bad||state==='taken');w.classList.toggle('good',!bad&&!!wallet&&(state==='ok'||state==='mine'));
 w.querySelector('span')!.textContent=bad?RULE
  :!wallet?'Without a wallet, the name isn’t reserved and your employee is only saved on this browser.'
  :!n?'Saving reserves the name for your wallet, '+wallet.short+'.'
  :state==='mine'?'This name is reserved for you.'
  :state==='ok'?'This name is free. Saving reserves it for your wallet.'
  :state==='taken'?'Another worker has this name. Choose a different one.'
  :state==='unknown'?'The chain doesn’t answer, so the name can’t be checked now.':'Checking the name…';
}
function checkName(){
 clearTimeout(typing);state=undefined;showWallet();
 const n=name.value.trim();
 if(wallet&&n&&allowedName(n))typing=window.setTimeout(()=>line.check(n),250);
}
const line=setupWallet({
 wallet(w){wallet=w;checkName()},
 name(n,s){if(n===name.value.trim()){state=s;showWallet()}},
 step(words){message(words+' You can also enter the bunker meanwhile.')},
 saved(o){asking=0;message(o.words,!o.ok);checkName();if(o.ok&&entering)enter()}
});
$('connect').onclick=()=>line.connect();

function checked(){
 for(const f of [name,job])if(!f.value.trim()){message(f===name?'Give your employee a name first.':'Add an occupation first.',true);f.focus();return}
 // (An employee from before the rule keeps their longer name until it is changed.)
 if(!allowedName(e.name.trim())&&!roster.some(p=>p.id===e.id&&p.name===e.name.trim())){message(RULE,true);name.focus();return}
 return validate(e)
}
window.addEventListener('storage',event=>{
 if(event.key===saveKey || event.key===activeKey || event.key===rosterKey || event.key===null)refreshRoster();
});
function save(play=false){
 const p=checked();
 if(!p || !persist(p.id,p))return;
 dirty=false;
 const same=sent===JSON.stringify(p);entering=play;
 if(play&&(!wallet||same)){enter();return}
 if(!wallet){message('Saved '+p.name+' on this browser.'+(framed?' The name isn’t reserved yet.':''));return}
 if(same&&Date.now()-asking<20000)return;
 sent=JSON.stringify(p);asking=Date.now();line.save(p)
}
function showFiles(){
 $('roster').replaceChildren();
 for(const p of roster){
  const row=document.createElement('div'),title=document.createElement('strong'),job=document.createElement('small');row.className='file';title.textContent=p.name;job.textContent=duplicates.has(p.id)?p.job+' · Shared ID, use Copy':p.job;title.append(job);
  row.append(title,button('Load',()=>{if(ok()){e=validate(p);dirty=false;update();saved.close();message('Editing '+p.name)}}),button('Copy',()=>{if(ok()){e=validate(p);e.id=fresh().id;e.name=(p.name.slice(0,15).trim()+' copy');dirty=true;update();saved.close();message('Save to keep this new employee.')}}),button('Remove',()=>{
    if(!confirm('Remove '+p.name+' from this browser?'))return;
    if(!persist(p.id))return;
    if(e.id===p.id){e.id=fresh().id;dirty=true;message('Removed from saved employees.')}showFiles()
  }));
  if(duplicates.has(p.id)){
   const actions=row.querySelectorAll('button');
   actions[0].disabled=actions[2].disabled=true;
  }
  $('roster').append(row)
 }
 if(!saved.open)saved.showModal()
}
$('files').onclick=showFiles;$('close').onclick=()=>saved.close();
$('new').onclick=()=>{if(ok()){e=fresh();dirty=false;update();saved.close();message('New employee. Enter a name to save.')}}
$('save').onclick=()=>save();$('enter').onclick=()=>save(true);
$('random').onclick=()=>{
 for(const k of keys)e.traits[k]=Math.floor(Math.random()*choices[k].length);
 if(!name.value.trim())e.name=['Frank','Betty','Ray','Marion','Kit','Lou','Jean','Ed'][Math.floor(Math.random()*8)]+' '+['Pike','Baker','Bell','Frost','Watts','Green','Brooks','Price'][Math.floor(Math.random()*8)];
 dirty=true;update();message('Appearance randomised. Reset restores the standard uniform.')
}
$('reset').onclick=()=>{e.traits=fresh().traits;dirty=true;update();message('Restored the default appearance.')}
name.oninput=job.oninput=()=>{e.name=name.value;e.job=job.value;dirty=true};
name.addEventListener('input',checkName);
$('export').onclick=()=>{
 const p=checked();if(!p)return;
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(p,null,2)],{type:'application/json'}));
 a.download='Employee-'+p.name.replace(/[^a-z0-9_-]+/ig,'-')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
};
const upload=$<HTMLInputElement>('upload');$('import').onclick=()=>upload.click();
upload.onchange=async()=>{
 const file=upload.files?.[0];if(!file)return;
 try{
  if(file.size>32000)throw Error();
  const p=validate(JSON.parse(await file.text()));if(!ok())return;
  p.id=fresh().id;e=p;dirty=true;update();message('Imported as a new employee. Save to keep it.')
 }catch{message('Choose a valid Glowing Futures employee JSON file.',true)}
 finally{upload.value=''}
};
for(const t of Object.keys(tabs))$('tabs').append(button(t,()=>{tab=t;renderFields()}));
for(let i=0;i<8;i++){const b=button('',()=>rotate(i));b.setAttribute('aria-label','View '+i*45+' degrees');$('dots').append(b)}
$('left').onclick=()=>rotate(dir-1);$('right').onclick=()=>rotate(dir+1);
document.querySelectorAll<HTMLElement>('[data-pose]').forEach(b=>b.onclick=()=>motion(b.dataset.pose!));
let start=0,initial=0;
canvas.onpointerdown=ev=>{canvas.setPointerCapture(ev.pointerId);start=ev.clientX;initial=dir};
canvas.onpointermove=ev=>{if(canvas.hasPointerCapture(ev.pointerId))rotate(initial+Math.round((ev.clientX-start)/42))};
update();requestAnimationFrame(draw)
