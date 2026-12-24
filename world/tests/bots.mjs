// Pretend players on real sockets, standing where they're told.
import { createRequire } from 'node:module';
import { Picture, PROTOCOL } from './lines.mjs';
import { route } from './route.mjs';
const { WebSocket } = createRequire(new URL('../package.json', import.meta.url))('ws');
const sleep = ms => new Promise(ok => setTimeout(ok, ms));
export class Bot extends Picture {
  seq = 0;
  static async in(port, as) {
    const b = new Bot(), own = `127.0.0.1:${port}`;
    const r = await fetch(`http://${own}/ticket`, { method: 'POST', headers: { origin: `http://${own}` }, body: JSON.stringify(as ? { as } : {}) });
    const { ticket } = await r.json();
    b.ws = new WebSocket(`ws://${own}/world`, { headers: { origin: `http://${own}` } });
    b.ws.on('message', d => b.hear(JSON.parse(d))); b.ws.on('close', c => { b.closed = c; });
    await new Promise(ok => b.ws.once('open', ok));
    b.ws.send(JSON.stringify({ type: 'hello', v: PROTOCOL, ticket }));
    while (!b.pose || !b.rev) { if (b.closed) throw new Error('closed ' + b.closed); await sleep(20); }
    b.at = { x: b.pose.x, y: b.pose.y }; return b;
  }
  send(m) { this.ws.send(JSON.stringify({ seq: ++this.seq, visit: this.visit, ...m })); }
  morale(code) { this.send({ type: 'morale', code }); }
  async walk(to) {
    for (const c of route(this.room, this.at, to)) for (;;) {
      const dx = c.x - this.at.x, dy = c.y - this.at.y, d = Math.hypot(dx, dy); if (d < 1e-9) break;
      const s = Math.min(d, 0.6); this.at.x += dx * s / d; this.at.y += dy * s / d; await sleep(200);
      this.send({ type: 'move', x: this.at.x, y: this.at.y, facing: 'S', moving: s < d });
    }
  }
}
