// A plain socket that answers the server's "is anybody there?" as a page does (session.ts). `answers = false`: it says nothing.
import { createRequire } from 'node:module';
const { WebSocket: Plain } = createRequire(new URL('../package.json', import.meta.url))('ws');
export class WebSocket extends Plain {
  answers = true; asked = 0;
  constructor(...how) {
    super(...how);
    this.on('message', (d) => { const text = String(d); if (!text.startsWith('{"type":"ping"')) return; this.asked++; if (this.answers && this.readyState === 1) this.send(JSON.stringify({ type: 'pong', n: JSON.parse(text).n })); });
  }
}
