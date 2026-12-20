import Phaser from 'phaser';
import type { BunkerScene } from './BunkerScene';
import { phone, sharpness } from './sharp';
import { crossed, jobs } from './timing';

// ?speed: how fast the game really runs on this device, in the corner of the screen, to
// read out. Off unless asked for. Tap START OVER to forget the worst so far.
//
//   FPS     frames a second now, and the slowest single frame of the last five seconds
//   GAME    how long the game itself works on a frame (the rest is the graphics card, or waiting)
//   DRAWN   the picture's size in dots, dots to a page px (and what the screen has), the page
//   LIGHTS  lamps lighting the view, of the room's; pictures held by the graphics card, in MB
//   DOOR    the last doorway: the slowest frame, and how many took over 25 ms, as he goes
//           through (a second) and then while the rooms beyond are made ready (four)
//   WORST   the same over every doorway since the start; BUSIEST the three longest jobs, in ms

type Frame = { at: number; ms: number; work: number };

export function setupSpeed(game: Phaser.Game) {
  if (!new URLSearchParams(location.search).has('speed')) return;
  const el = document.createElement('div');
  el.id = 'speed';
  el.innerHTML = '<pre></pre><button type="button">START OVER</button>';
  document.body.append(el);
  const pre = el.firstElementChild as HTMLPreElement;

  const frames: Frame[] = [];
  let last = performance.now(), began = last, doors = 0, shown = 0;
  const none = { slow: 0, many: 0 };
  let through = none, after = none, worst = { ...none }, seen = 0;
  const busiest = new Map<string, number>(); // each kind of job, and the longest it took
  el.querySelector('button')!.addEventListener('click', () => { worst = { ...none }; busiest.clear(); through = after = none; doors = 0; seen = performance.now(); });

  game.events.on(Phaser.Core.Events.PRE_STEP, () => {
    const now = performance.now();
    if (now - last < 1000) frames.push({ at: now, ms: now - last, work: 0 }); // (longer: the page was away)
    last = began = now;
    while (frames.length && frames[0].at < now - 6000) frames.shift();
  });
  game.events.on(Phaser.Core.Events.POST_RENDER, () => {
    const now = performance.now(), f = frames[frames.length - 1];
    if (f) f.work = now - began;
    if (now - shown < 500) return;
    shown = now; write(now);
  });

  const of = (list: Frame[]) => ({ slow: Math.max(0, ...list.map((f) => f.ms)), many: list.filter((f) => f.ms > 25).length });
  const n = (v: number) => v.toFixed(0);

  function write(now: number) {
    const second = frames.filter((f) => f.at > now - 1000), five = frames.filter((f) => f.at > now - 5000);
    const x = crossed.at;
    if (x > seen) {
      if (crossed.n !== doors) { doors = crossed.n; through = after = none; }
      if (now - x < 5500) { // (then they're past)
        through = of(frames.filter((f) => f.at > x - 400 && f.at <= x + 600));
        after = of(frames.filter((f) => f.at > x + 600 && f.at < x + 4600));
        worst = { slow: Math.max(worst.slow, through.slow, after.slow), many: Math.max(worst.many, through.many + after.many) };
      }
    }
    for (const j of jobs) if (j.at > seen && j.ms > (busiest.get(j.what) ?? 0)) busiest.set(j.what, j.ms);
    const scene = (window as unknown as { __bunker?: BunkerScene }).__bunker, c = game.canvas;
    const lights = scene && (scene.lights as unknown as { visibleLights: number; lights: unknown[] });
    const t = textures(game), work = second.map((f) => f.work).sort((a, b) => a - b);
    const mean = second.reduce((a, f) => a + f.ms, 0) / (second.length || 1);
    pre.textContent = [
      `FPS ${n(1000 / (mean || 1))} · slowest ${n(of(five).slow)} ms`,
      `GAME ${(work[work.length >> 1] ?? 0).toFixed(1)} ms · most ${n(Math.max(0, ...five.map((f) => f.work)))}`,
      `DRAWN ${c.width}×${c.height} · ${sharpness().toFixed(2)} of ${devicePixelRatio.toFixed(2)} · ${innerWidth}×${innerHeight}${phone ? '' : ' · not a phone'}`,
      `LIGHTS ${lights?.visibleLights ?? '-'} of ${lights?.lights.length ?? '-'} · ${t.n} pictures ${n(t.mb)} MB`,
      `DOOR ${crossed.to || '-'} · through ${n(through.slow)} ms (${through.many}) · after ${n(after.slow)} ms (${after.many})`,
      `WORST ${n(worst.slow)} ms (${worst.many})`,
      `BUSIEST ${[...busiest].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([what, ms]) => `${what} ${n(ms)}`).join(' · ') || '-'}`,
    ].join('\n');
  }
}

/** What the pictures take on the graphics card (four bytes a dot). */
function textures(game: Phaser.Game) {
  const seen = new Set<unknown>(); let dots = 0;
  for (const k of game.textures.getTextureKeys()) for (const s of game.textures.get(k).source) {
    if (seen.has(s.glTexture)) continue;
    seen.add(s.glTexture); dots += s.width * s.height;
  }
  return { n: seen.size, mb: (dots * 4) / 1048576 };
}
