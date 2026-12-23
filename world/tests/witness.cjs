// Loaded into a test's server before it starts (node --require): after every pass it writes down where the
// world itself has everyone, when that was, and how long the pass took. The server's own code is not changed.
const { appendFileSync } = require('node:fs'), { join } = require('node:path');
const { WORLD_WITNESS: file, WORLD_BUILD: built } = process.env;
if (file && built && /run\.mjs$/.test(process.argv[1] ?? '')) {
  const { Gateway } = require(join(built, 'world/server/gateway.js')), { ROOMS } = require(join(built, 'bunker/src/roomData.js')), pass = Gateway.prototype.pass;
  Gateway.prototype.pass = function () {
    const from = performance.now(); pass.call(this); const ms = performance.now() - from, rooms = {}; let tick;
    for (const room of Object.keys(ROOMS)) { const f = this.world.frame(room); if (!f) continue; tick = f.tick; if (f.actors.some((a) => a.kind === 'human')) rooms[room] = f.actors.map(({ id, kind, x, y, facing, moving, busy, home, left, frame }) => ({ id, kind, x, y, facing, moving, busy, home, left, frame })); }
    appendFileSync(file, JSON.stringify({ at: performance.timeOrigin + from, ms, tick, rooms }) + '\n');
  };
}
