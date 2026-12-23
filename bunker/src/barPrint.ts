import type { BunkerScene } from './BunkerScene';
import { iso } from './iso';

// Flat copies of the lettering for touch screens. A stationary hold longer
// than touch.ts's tap window reads the print without consuming the gesture.
type Print = [x:number,y:number,up:number,width:number,words:string];
export function smallPrint(scene:BunkerScene, signs:Print[]) {
  const canvas=scene.game.canvas, options={signal:scene.life,passive:true};
  const card=document.createElement('div');
  card.hidden=true;
  card.style.cssText='position:fixed;left:50%;transform:translateX(-50%);pointer-events:none;max-width:85vw;width:max-content;white-space:pre-line;text-align:center;padding:10px 15px;background:#fff1cf;color:#19312e;border:3px double #925f27;border-radius:5px;box-shadow:0 4px 12px #12070899;font:bold 16px/1.35 sans-serif';
  scene.hud.append(card);
  let finger:PointerEvent|undefined;
  function clear() { finger=undefined; card.hidden=true; }
  canvas.addEventListener('pointerdown',e=>{
    if (e.pointerType==='touch'&&!e.isPrimary) clear(); // (two fingers are for the zoom)
    if (e.pointerType!=='touch'||!e.isPrimary||scene.hud.hidden||scene.hold) return;
    const cam=scene.cameras.main, r=canvas.getBoundingClientRect();
    const x=cam.worldView.x+(e.clientX-r.left)/cam.zoom;
    const y=cam.worldView.y+(e.clientY-r.top)/cam.zoom;
    let best=Infinity;
    for(const [gx,gy,up,width,words] of signs) {
      const p=iso(gx,gy);
      const along=Math.max(-width/2,Math.min(width/2,x-p.x));
      const slope=gx===0?-.71:.71;
      const distance=Math.hypot(x-p.x-along,y-p.y+up-along*slope);
      if(distance<best && distance<Math.max(26,16/cam.zoom)) {
        best=distance; card.textContent=words;
        card.style.top=e.clientY>innerHeight*.5?'18%':'62%';
        finger=e;
      }
    }
  },options);
  window.addEventListener('pointermove',e=>{
    if(finger && e.pointerId===finger.pointerId && Math.hypot(e.clientX-finger.clientX,e.clientY-finger.clientY)>=10) clear();
  },options);
  const end=(e:PointerEvent)=>{ if(e.pointerId===finger?.pointerId) clear(); };
  window.addEventListener('pointerup',end,options);
  window.addEventListener('pointercancel',end,options);
  window.addEventListener('blur',clear,options);
  document.addEventListener('visibilitychange',clear,options);
  return ()=>{
    if(!finger) return;
    if(scene.hud.hidden||scene.hold) clear();
    else if(card.hidden && performance.now()-finger.timeStamp>=450) card.hidden=false;
  };
}
