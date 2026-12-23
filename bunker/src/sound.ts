import { roomAudio } from './roomAudio';
import { tunnelAudio } from './tunnelAudio';
import { reactorAudio } from './reactorAudio';
import { mineAudio } from './mineAudio';
import { hydroAudio } from './hydroAudio';
import { vaultAudio } from './vaultAudio';
// The page owns the context. Rooms only supply the listener and their own events.
import { station } from './station';
import { pensionAudio } from './pensionAudio';
import { corridorAudio } from './corridorAudio';
import { lobbyAudio } from './lobbyAudio';

const btn = () => document.getElementById('sound') as HTMLButtonElement | null;
let on = false, chosen: string | null = null, solo = false, ready = false, resting = false;
try { chosen = localStorage.getItem('bunker-sound'); on = chosen === 'on'; } catch { /* private mode */ }
let ctx: AudioContext | null = null;
let effects: GainNode, music: GainNode;
let master: WaveShaperNode | undefined;
let radio: ReturnType<typeof station> | undefined;
let tunnel: ReturnType<typeof tunnelAudio> | undefined;
let reactor: ReturnType<typeof reactorAudio> | undefined;
let shaft: ReturnType<typeof mineAudio> | undefined;
let farm: ReturnType<typeof hydroAudio> | undefined;
let vault: ReturnType<typeof vaultAudio> | undefined;
let office: ReturnType<typeof pensionAudio> | undefined;
let west: ReturnType<typeof corridorAudio> | undefined;
let hall: ReturnType<typeof lobbyAudio> | undefined;
let room = '', next = 0;
let local: ReturnType<typeof roomAudio> | undefined;
let listener = {x:0,y:0};
export function localHit(id:'mine'|'bar'|'den') {
  if (!solo || room!==id || !audio() || !ctx) return;
  if (!local) { local=roomAudio(ctx,effects); local.start(); }
  local.position(listener.x,listener.y);
  return local.hit;
}
function stopLocal(immediate=false) { local?.leave(immediate); local=undefined; }
let currentLife: AbortSignal | undefined;
const levels = { music: 68, environment: 85 };
// Give quiet music settings finer control, with headroom for the room effects.
const musicGain = (percent:number) => .2 * (percent / 100) ** 2;
export const soundOn = () => on;
const audible = () => on && !resting && !document.hidden;
export const environment = (a:AudioContext) => effects ?? a.destination;

// Older effects follow the master switch without passing through the Environment slider.
export const masterOutput = (a:AudioContext) => master ?? a.destination;

function soloOutput(a:AudioContext) {
  // +9.54 dB for the normal mix. Round off only the peaks above 0.5 after gain.
  const out = a.createWaveShaper();
  const curve = new Float32Array(4097);
  for (let i=0; i<curve.length; i++) {
    const v = 3 * (2*i/(curve.length-1) - 1);
    const peak = Math.abs(v);
    curve[i] = peak <= .5 ? v : Math.sign(v) * (.5 + .38 * Math.tanh((peak-.5)/.38));
  }
  out.curve = curve;
  out.connect(a.destination);
  return out;
}

function wake() {
  if (!audible() || (solo && !ready)) return;
  try {
    if (!ctx) {
      ctx = new AudioContext();
      if (solo) {
        effects = ctx.createGain(); music = ctx.createGain();
        effects.gain.value = levels.environment/100;
        music.gain.value = musicGain(levels.music);
        master = soloOutput(ctx);
        effects.connect(master); music.connect(master);
        hall = lobbyAudio(ctx,effects);
        radio = station(ctx,music);
      }
    }
    if (ctx.state !== 'running') void ctx.resume().catch(()=>{});
  } catch { /* Keep the game usable without Web Audio or workers. */ }
}

export function audio(): AudioContext | null {
  if (!solo && !ctx) wake();
  return audible() && ctx?.state === 'running' ? ctx : null;
}

export function enterSound(id:string, life:AbortSignal) {
  if (!solo) return;
  stopLocal();
  currentLife = life;
  room = id;
  next = 0;
  hall?.leave(); west?.leave(); office?.leave(); vault?.leave(); farm?.leave(); shaft?.leave(); reactor?.leave(); tunnel?.leave();
  if (!ready) requestAnimationFrame(()=>requestAnimationFrame(()=>{ ready = true; wake(); }));   // the click on the way in counts; otherwise it starts at his first tap or key
}

export function leaveSound(life:AbortSignal) {
  if (currentLife!==life) return;
  stopLocal();
  currentLife=undefined;
  room='';
  hall?.leave(); west?.leave(); office?.leave(); vault?.leave(); farm?.leave(); shaft?.leave(); reactor?.leave(); tunnel?.leave();
}

export function listen(id:string, pos:{x:number;y:number}, talking:boolean, seated:boolean) {
  if (room!==id || !audio() || !ctx) return;
  listener=pos;
  if (id==='lobby') hall?.move(pos.x,pos.y,seated);
  if (id==='rail' || id==='cooling') {
    if (tunnel?.id!==id) tunnel=tunnelAudio(ctx,effects,id);
    tunnel.move(pos.x,pos.y,seated);
  }
  if (id==='reactor') {
    reactor ??= reactorAudio(ctx,effects);
    reactor.move(pos.x,pos.y,seated);
  }
  if (id==='mine') {
    shaft ??= mineAudio(ctx,effects);
    shaft.move(pos.x,pos.y,seated);
  }
  if (id==='hydroponics') {
    farm ??= hydroAudio(ctx,effects);
    farm.move(pos.x,pos.y,seated);
  }
  if (id==='vault') {
    vault ??= vaultAudio(ctx,effects);
    vault.move(pos.x,pos.y,seated,currentLife);
  }
  if (id==='pension') {
    office ??= pensionAudio(ctx,effects);
    office.move(pos.x,pos.y,seated);
  }
  if (id==='west') {
    west ??= corridorAudio(ctx,effects);
    west.move(pos.x,pos.y,seated);
  }
  if (ctx.currentTime < next) return;
  next = ctx.currentTime+.07;
  radio?.(room,pos.x,pos.y,talking);
  if (id==='lobby') hall?.mix();
  if (id==='west') west?.mix();
  if (id===tunnel?.id) tunnel.mix();
  if (id==='reactor') reactor?.mix();
  if (id==='mine') shaft?.mix();
  if (id==='hydroponics') farm?.mix();
  if (id==='vault') vault?.mix();
  if (id==='pension') office?.mix();
}

/** For Rock Bottom's jukebox and the den behind it (src/barMusic.ts): the Music slider's own output, only while he's in there. */
export const jukebox = (where='bar') => room===where && audio() && ctx && music ? { ctx, out: music } : undefined;
export const tunnelSound = (id:'rail'|'cooling') => room===id && tunnel?.id===id && audio() ? tunnel : undefined;
export const reactorSound = () => room==='reactor' && audio() ? reactor : undefined;
export const mineSound = () => room==='mine' && audio() ? shaft : undefined;
export const hydroSound = () => room==='hydroponics' && audio() ? farm : undefined;
export const vaultSound = () => room==='vault' && audio() ? vault : undefined;
export const pensionSound = () => room==='pension' && audio() ? office : undefined;
export const corridorSound = () => room==='west' && audio() ? west : undefined;
export const lobbySound = () => room==='lobby' && audio() ? hall : undefined;

function show() {
  const b = btn();
  if (b) { b.textContent = on ? 'SOUND ON' : 'SOUND OFF'; b.setAttribute('aria-pressed', String(on)); }
  const panel = document.getElementById('levels');
  if (panel) panel.hidden = !on || !solo;
}

function sync() {
  if (!audible()) {
    stopLocal(true);
    hall?.leave(); west?.leave(); office?.leave(); vault?.leave(); farm?.leave(true); shaft?.leave(true); reactor?.leave(true); tunnel?.leave(true);
    next=0;
    void ctx?.suspend().catch(()=>{});
  }
  else if (ctx || solo) wake();
}

export function restSound(value:boolean) { resting=value; sync(); }

export function setupSound(singlePlayer=false) {
  solo = singlePlayer;
  if (solo) on = chosen !== 'off';   // on from the start, unless he has switched it off
  show();
  for (const key of ['music','environment'] as const) {
    const input = document.getElementById(key) as HTMLInputElement | null;
    if (!input || !solo) continue;
    const name='bunker-'+key;
    try {
      const saved=localStorage.getItem(name);
      if (saved!==null && Number.isFinite(+saved)) levels[key]=Math.max(0,Math.min(100,+saved));
    } catch { /* private mode */ }
    input.value=String(levels[key]);
    input.addEventListener('input',()=>{
      levels[key]=Number(input.value);
      if (ctx) {
        if (key==='music') music.gain.setTargetAtTime(musicGain(levels.music),ctx.currentTime,.025);
        else effects.gain.setTargetAtTime(levels.environment/100,ctx.currentTime,.025);
      }
      try { localStorage.setItem(name,input.value); } catch { /* private mode */ }
    });
    input.addEventListener('keydown',e=>e.stopPropagation());
    input.addEventListener('pointerup',()=>input.blur());
  }
  btn()?.addEventListener('click', (e) => {
    e.stopPropagation();
    on = !on;
    try { localStorage.setItem('bunker-sound', on ? 'on' : 'off'); } catch { /* private mode */ }
    if (on) wake(); else sync();
    show();
  });
  document.addEventListener('visibilitychange',sync);
  for (const event of ['pointerdown','pointerup','keydown','click'])
    window.addEventListener(event,wake,{capture:true});
}
