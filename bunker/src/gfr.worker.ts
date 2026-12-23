// GFR house band. Render one mono side at a time away from the game thread.
// Each row of the score is a bar. Melody pitches are MIDI notes, zero is a rest.
const rate = 22050;
const tau = Math.PI * 2;
const sides = [
  { title: 'Another Beautiful Tomorrow', bpm: 154, swing: .66,
    changes: 'C A7 Dm G7 Em A7 Dm G7 F Fm C A7 Dm G7 C G7',
    lines: [
      [64,67,69,72,76],[73,69,67,64],[65,69,72,76,74],[71,69,67,62],
      [67,71,74,76],[79,76,73,69],[72,69,65,62],[59,62,67,69,71],
      [72,77,76,72],[68,72,75,72],[76,72,67,64,67],[69,73,76,79],
      [77,76,74,69],[71,74,77,79],[76,72,69,67],[0,62,65,67,71]] },
  { title: 'Coffee with Doris', bpm: 106, swing: .61,
    changes: 'F Dm Gm C7 Am D7 Gm C7 Bb Bbm Am D7 Gm C7 F C7',
    lines: [
      [0,69,72,76],[77,76,72],[70,69,67,62],[64,67,70],
      [72,76,79,76],[78,74,72],[70,74,69,67],[0,64,67],
      [65,69,70,74],[73,70,65],[64,67,69,72],[74,72,69,66],
      [67,70,74,77],[76,70,67],[69,67,65],[0,60,64,67]] },
  { title: 'Somewhere Above Us', bpm: 82, swing: .51,
    changes: 'G Bm C G Em Am D7 D7 C Cm G Em Am D7 G D7',
    lines: [
      [71,74,79],[78,74],[76,72,67],[71,69,67],
      [64,67,71],[72,76,81],[78,76,74],[0,69,72],
      [76,79,83],[82,79,75],[74,71,67],[64,67,71],
      [69,72,76],[74,72,66],[67,71,74],[69,66]] },
];
const roots: Record<string,number> = {C:36,D:38,E:40,F:41,G:43,A:45,Bb:46,B:47};
type Voice = 'piano'|'horn'|'steel'|'bass'|'brush'|'kick';

function play(side: number) {
  const {bpm, swing, changes, lines} = sides[side];
  const beat = 60 / bpm;
  const tape = new Float32Array(Math.ceil((132 * beat + 1) * rate));
  let seed = 812 + side;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  function note(v: Voice, key: number, start: number, length: number, level: number, bend = 0) {
    if (!key) return;
    const offset = Math.round((.06 + start * beat + random() * .012) * rate);
    const hz = 440 * 2 ** ((key-69)/12);
    const seconds = length * beat, attack = v === 'horn' ? .042 : v === 'steel' ? .024 : .004;
    const volume = level * (.9 + random()*.15);
    let phase = 0, prev = 0;
    for (let i=0; i<seconds*rate; i++) {
      const t = i/rate, env = Math.min(1,t/attack,(seconds-t)/Math.min(.12,seconds*.3));
      let s: number;
      if (v === 'brush') {
        const white = random()-.5;
        s = (white-prev)*Math.exp(-15*t); prev = white;
      } else if (v === 'kick') {
        s = Math.sin(tau*(56*t-2*Math.exp(-32*t))) * Math.exp(-17*t);
      } else {
        const singing = v === 'steel' || v === 'horn';
        const vibrato = singing ? Math.sin(33*t)*Math.min(.004,t*.009) : 0;
        phase += tau*hz/rate*(1+vibrato-bend*Math.exp(-t*17));
        const p = phase;
        if (v === 'horn') {
          const bite = .64 + .46*Math.exp(-t*6);
          s = .76*Math.sin(p)+bite*(.47*Math.sin(2*p)+.36*Math.sin(3*p)+.19*Math.sin(4*p)+.13*Math.sin(5*p));
        } else if (v === 'steel') {
          s = (.7*Math.sin(p)+.35*Math.sin(p*1.002)+.26*Math.sin(2*p)+.17*Math.sin(3*p)*Math.exp(-5*t))*Math.exp(-.65*t);
        } else if (v === 'piano') {
          s = (.65*Math.sin(p)+.35*Math.sin(1.002*p)+.43*Math.sin(2.001*p)*Math.exp(-3*t)
            + .24*Math.sin(3.005*p)*Math.exp(-5*t)+.15*Math.sin(5.02*p)*Math.exp(-12*t))*Math.exp(-2.3*t);
        } else {
          s = (Math.sin(p)+.7*Math.sin(2*p)+.3*Math.sin(3*p)*Math.exp(-6*t))*Math.exp(-3*t);
        }
      }
      tape[offset+i] += s * volume * env;
    }
  }
  const chart = changes.split(' ');
  const root = (name:string) => roots[name.replace(/[m7]/g,'')];
  for (let bar=0; bar<=32; bar++) {
    const end = bar===32, b=bar*4, j=bar%16, second=bar>=16;
    const chord=chart[j], r=root(chord), third=chord.endsWith('m')?3:4;
    const colour=chord.endsWith('7')||third===3?10:9;
    const keys=[r+12+third,r+19,r+12+colour,r+26].map(k=>k>72?k-12:k);
    if (end) {
      note('bass',r,b,3,.34);
      keys.forEach((k,i)=>note('piano',k,b+i*.045,3.5,.18));
      note(side===2?'steel':'horn',r+36,b,2.8,.28,.028);
      break;
    }
    const next=root(chart[(j+1)%16]);
    const walk = [r,r+third,r+7,next+(next>r?-1:1)];
    for (let i=0;i<4;i++) {
      if (side===0 || i%2===0 || (second && side===1))
        note('bass',walk[i],b+i,.94,.32);
      if (!(i%2)) note('kick',36,b+i,.55,.18);
      note('brush',1,b+i,.45,i%2?.15:.064);
      if (i%2 && side!==2) note('brush',1,b+i+swing,.3,.078);
    }
    if (side===2) {
      [0,1,2,3,1,2,0,1].forEach((n,i)=>note('piano',keys[n],b+i/2,1.25,.106));
    } else {
      const hits = bar%2 ? [swing,2,3+swing] : [0,1+swing,3];
      for (const hit of hits) keys.forEach((k,i)=>note('piano',k,b+hit+i*.011,side?.78:.43,.115));
    }
    const line=lines[j];
    const times = line.length===5 ? [0,swing,1,2,2+swing] : line.length===4 ? [0,1,1+swing,2+swing] :
      line.length===3 ? [0,1+swing,2.5] : [0,2.5];
    const soloBreak = second && j<8;
    const lead = side===2 ? 'steel' : (side===1)!==soloBreak ? 'piano' : 'horn';
    line.forEach((k,i)=>{
      if (!k) return;
      const len=((times[i+1]??4)-times[i])*(side===0?.79:.97);
      const bend=lead==='steel'?(i===0?.106:.035):lead==='horn'?.018:0;
      note(lead,k,b+times[i],len,lead==='piano'?.42:.31,bend);
      if (second && i===0) note('piano',k-12,b,len,.15);
      if (second && side===2 && i===1) note('steel',k-12,b+times[i],len,.13,.02);
    });
    if (second && j%2 && side!==2) note('piano',next+36,b+3+swing,.29,.22);
  }
  // Short tiled-room reflections and gentle tape saturation.
  let power=0;
  for (let i=0;i<tape.length;i++) {
    const s=tape[i]+.13*(tape[i-1381]||0)+.09*(tape[i-2137]||0);
    const dust = random()<.00015 ? (random()-.5)*.085 : 0;
    tape[i]=Math.tanh(s*1.45)+dust+(random()-.5)*.004;
    power+=tape[i]**2;
  }
  const trim=.15/Math.sqrt(power/tape.length);
  for (let i=0;i<tape.length;i++) tape[i]*=trim;
  return tape;
}
self.onmessage = ({data}: MessageEvent<number>) => {
  const samples=play(data);
  self.postMessage({samples,rate}, {transfer:[samples.buffer]});
};
export {};
