// One broadcast per page. Keep only the playing record and its successor in memory.
export function station(ctx: AudioContext, output: AudioNode) {
  const filter = ctx.createBiquadFilter(), pan = ctx.createStereoPanner(), gain = ctx.createGain();
  filter.frequency.value = 3200;
  gain.gain.value = 0;
  filter.connect(pan).connect(gain).connect(output);
  const worker = new Worker(new URL('./gfr.worker.ts', import.meta.url), { type: 'module' });
  const rotation = [0, 'website', 1, 2] as const;
  const gap = 5;
  let next = 0, finish = 0, pending = 0, loading = false;

  // Keep the two asynchronous sources in order, even on a slow connection.
  function request() {
    pending++;
    load();
  }
  function load() {
    if (loading || !pending) return;
    loading = true;
    pending--;
    const track = rotation[next++ % rotation.length];
    if (track !== 'website') { worker.postMessage(track); return; }
    const controller = new AbortController();
    const timeout = window.setTimeout(()=>controller.abort(),12000);
    const url = new URL('../../website/assets/radio.mp3', import.meta.url);
    fetch(url,{signal:controller.signal})
      .then(response=>{
        if (!response.ok) throw new Error('Company radio unavailable');
        return response.arrayBuffer();
      })
      .then(bytes=>ctx.decodeAudioData(bytes))
      .then(buffer=>{
        // Match the mono recording to the band without boosting quiet passages.
        const pcm=buffer.getChannelData(0);
        let power=0;
        for (let i=0;i<pcm.length;i+=16) power+=pcm[i]*pcm[i];
        const rms=Math.sqrt(power/Math.ceil(pcm.length/16));
        schedule(buffer,Math.min(1.4,.15/Math.max(.01,rms)));
      },()=>{ loading=false; request(); }) // Skip a missing recording without stopping GFR.
      .finally(()=>window.clearTimeout(timeout));
  }
  worker.onmessage = ({data: {samples,rate}}) => {
    const buffer = ctx.createBuffer(1,samples.length,rate);
    buffer.getChannelData(0).set(samples);
    schedule(buffer,1);
  };
  function schedule(buffer:AudioBuffer, level:number) {
    const src=ctx.createBufferSource(), trim=ctx.createGain();
    src.buffer=buffer;
    trim.gain.value=level;
    src.connect(trim).connect(filter);
    const start=Math.max(ctx.currentTime,finish);
    src.start(start);
    finish=start+buffer.duration+gap;
    src.onended=()=>{src.disconnect(); trim.disconnect(); request();};
    loading=false;
    if (next===1) request();
    else load();
  }
  request();
  return (room:string, x:number, y:number, talking:boolean) => {
    const lobby = room==='lobby', industrial = ['mine','reactor','cooling','rail'].includes(room);
    const near = lobby ? 1/(1+Math.hypot(x-2.1,y-2.45)*.26) : industrial?.19:.38;
    const t=ctx.currentTime;
    // The broadcast keeps its place behind the thick Vault walls.
    const vault = room==='vault' || room==='bar' || room==='den'; // (nor does it reach Rock Bottom)
    gain.gain.setTargetAtTime(vault ? 0 : (.32+.63*near)*(talking?.23:1), t, vault ? .36 : talking?.09:.26);
    filter.frequency.setTargetAtTime(1550+3000*near,t,.21);
    pan.pan.setTargetAtTime(lobby?Math.max(-.56,Math.min(.56,(y-x-.35)*.085)):0,t,.18);
  };
}
