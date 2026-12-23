import { localHit } from './sound';

export function stone(moving=false) {
  const hit=localHit('mine');
  if (!hit) return;
  if (!moving) {
    hit(1,1,185,.107,.19,0,98);
    hit(1,1,372,.032,.11);
    hit(1,1,-1620,.082,.12);
    return;
  }
  for (let i=0;i<8;i++) {
    const t=i*.081;
    hit(1,1,-280-i*28,.19,.38,t);
    hit(1,1,78+i%3*12,.039,.29,t,48);
    hit(1,1,610+i%4*183,.012,.097,t+.045,370);
  }
}

// Crossings keep the sounds aligned even when a frame is skipped.
export function counterCue(action:string, was:number, now:number) {
  const past=(t:number)=>was<=t && now>t;
  const hit=localHit('bar');
  if (!hit) return;
  if (action==='thump' && past(0)) {
    hit(1,1,124,.095,.27,0,55); hit(1,1,-710,.14,.18);
    hit(1,1,-2350,.06,.28,.24); hit(1,1,550,.023,.09,.32,190);
  }
  if (action==='pour') {
    if (past(0)) {
      for (let i=0;i<12;i++) {
        hit(4.6,1,-1280-i*75,.044,.36,i*.079);
        hit(4.6,1,280+i*31,.019,.17,i*.079,490+i*41);
      }
    }
    if (past(1.1)) {
      hit(4.6,1.6,1480,.021,.32);
      hit(4.6,1.6,322,.044,.12);
      hit(4.6,1.6,-860,.071,.69,.1);
    }
  }
  if (action==='polish') {
    for (let i=0;i<19;i++) if (past(i*Math.PI/12)) {
      hit(4.6,1,-2180,.06,.31);
      if (!(i%3)) hit(4.6,1,1170,.012,.16,0,1420);
    }
  }
  if (action==='rumble') {
    for (let i=0;i<27;i++) if (past(i*.122)) {
      const k=Math.min(1,(i+1)/4,(27-i)/10);
      hit(5,3,-155,.42*k,.68);
      hit(5,3,82+i%3*4,.085*k,.44,0,54);
      if (i%5===1) hit(5,1,1730,.009*k,.21);
    }
  }
  if (action==='cap') {
    for (const t of [.62,.62+Math.PI/5,1.82,2.05,2.23,2.38,2.5,2.6]) if (past(t)) {
      const x=4.7+(t-.62)*1.25, k=t===.62?1:t<1.82?.55:.23;
      hit(x,5.4,1830,.048*k,.24);
      hit(x,5.4,2745,.024*k,.13);
      hit(x,5.4,-4100,.05*k,.11);
    }
    if (past(4.9)) hit(8.2,4.6,1250,.014,.12);
  }
  if (action==='sip' && past(3.2)) hit(9.87,1.54,1570,.014,.31);
}

export function airCue(action:'puff'|'tea'|'burp'|'release') {
  const hit=localHit('den');
  if (!hit) return;
  if (action==='tea') {
    for (let i=0;i<9;i++) {
      hit(2.65,2.65,-2600,.023,.24,.065*i);
      hit(2.65,2.65,590+i*47,.011,.14,.065*i,920+i*41);
    }
    hit(2.65,2.65,1960,.019,.35,.64); hit(2.65,2.65,3160,.009,.28,.65);
  } else if (action==='burp') {
    hit(2,.55,133,.042,.29,0,78); hit(2,.55,265,.028,.26,.11,465);
    hit(2,.55,-650,.062,.32,.08);
  } else if (action==='puff') {
    hit(2,.55,820,.028,.1,0,310);
    for (let i=0;i<9;i++) hit(2,.55,-3200+i*220,.051,.48,i*.105);
  } else hit(2,1,-930,.068,1.6);
}
