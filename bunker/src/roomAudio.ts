// Tile coordinates, projected onto the isometric screen for gentle left/right placement.
export function roomAudio(a:AudioContext, output:AudioNode) {
  const noise = a.createBuffer(1, a.sampleRate*2, a.sampleRate);
  const data = noise.getChannelData(0);
  for (let i=0;i<data.length;i++) data[i]=Math.random()*2-1;
  let x=0,y=0;
  let bus:GainNode | undefined;
  const beds: {src:AudioScheduledSourceNode; update:()=>void}[]=[];
  const near = (u:number,v:number) => 1/(1+.084*((u-x)**2+(v-y)**2));
  const pan = (u:number,v:number) => Math.max(-.72,Math.min(.72,(u-x-v+y)*.16));
  function hiss(hz:number) {
    const src=a.createBufferSource(), f=a.createBiquadFilter();
    src.buffer=noise; src.loop=true;
    f.type='bandpass'; f.frequency.value=hz; f.Q.value=.8;
    src.connect(f);
    return {src,node:f};
  }
  function hum(hz:number) {
    const src=a.createOscillator();
    src.frequency.value=hz;
    return {src,node:src};
  }
  function loop(buffer:AudioBuffer) {
    const src=a.createBufferSource();
    src.buffer=buffer; src.loop=true;
    return {src,node:src};
  }
  function bed(hz:number|AudioBuffer, level:()=>number, balance=()=>0) {
    const {src,node}=typeof hz==='number'?(hz<0?hiss(-hz):hum(hz)):loop(hz);
    const g=a.createGain(), p=a.createStereoPanner();
    g.gain.value=0;
    node.connect(p).connect(g).connect(bus!);
    src.start();
    beds.push({src,update:()=>{
      g.gain.setTargetAtTime(level(),a.currentTime,.17);
      p.pan.setTargetAtTime(balance(),a.currentTime,.16);
    }});
  }
  // Positive frequencies ring, negative ones filter a short burst of air.
  function hit(u:number,v:number,hz:number,volume:number,len:number,delay=0,end=hz) {
    if (!bus) return;
    const t=a.currentTime+delay;
    const {src,node}=hz<0?hiss(-hz):hum(hz);
    if ('frequency' in src) {
      src.frequency.setValueAtTime(hz,t);
      src.frequency.exponentialRampToValueAtTime(end,t+len);
    }
    const g=a.createGain(), p=a.createStereoPanner();
    p.pan.value=pan(u,v);
    g.gain.setValueAtTime(0,t);
    g.gain.linearRampToValueAtTime(volume*(.12+.88*near(u,v)),t+Math.min(.008,len*.2));
    g.gain.exponentialRampToValueAtTime(.00001,t+len);
    node.connect(g).connect(p).connect(bus);
    src.start(t); src.stop(t+len);
  }
  return {
    near, pan, hit, bed,
    start() { bus=a.createGain(); bus.connect(output); },
    position(u:number,v:number) { x=u; y=v; },
    mix() { beds.forEach(b=>b.update()); },
    leave(immediate=false) {
      if (!bus) return;
      const old=bus;
      if (immediate) old.gain.value=0;
      else old.gain.setTargetAtTime(0,a.currentTime,.05);
      for (const {src} of beds) src.stop(a.currentTime+.32);
      beds.length=0;
      bus=undefined;
    }
  };
}
