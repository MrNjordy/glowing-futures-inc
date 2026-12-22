// How close others are drawn to where the server had them, and what its passes cost. One pair of pages, nothing beside it.
//   WORLD_SITE=<shared build> node world/tests/measure-history.mjs [slow]
import { inside, sleep } from './browsers.mjs';
import { against, dance, drew, pct, record, Seen, summary } from './history.mjs';

const line = process.argv[2] === 'slow' ? { delay: 100, jitter: 60 } : {}, c = new Seen();
try {
  await c.start(); const [a, b] = await Promise.all([c.open('alice', { line }), c.open('bob', { line })]); await Promise.all([inside(a), inside(b)]); await sleep(1500); await record(a); await record(b); await dance(a, 4); await sleep(600);
  const pictures = await drew(b), passes = c.passes(), ms = passes.slice(20).map((p) => p.ms); console.log(JSON.stringify({ line, 'Bob sees Alice': summary(against(passes, pictures)), 'server passes, ms': { n: ms.length, p95: pct(ms, 0.95), p99: pct(ms, 0.99), max: pct(ms, 1) }, errors: [...a.errors, ...b.errors] }));
} finally { await c.close(); }
