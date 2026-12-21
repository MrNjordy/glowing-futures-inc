# The shared world

One bunker for everyone: the same staff, the same Doris and the same clock, on a server.
This folder is that world **without a network**: it runs, remembers and survives a restart,
driven by tests. Nothing here is used by the game or the website yet.

It runs the game's own staff simulation (`bunker/src/simulation.ts`) and floor plan
(`bunker/src/roomData.ts`) as they are.

| File | Holds |
| --- | --- |
| `protocol.ts` | what a browser and the world say to each other: types only |
| `core/world.ts` | the world: who comes and goes, what they ask, one pass of the loop, saving and reloading |
| `core/clock.ts` | elapsed time to ticks (30 a second), the UTC calendar, the activity cycle |
| `core/presence.ts` | who is here and on which connection, 15 s of grace, movement and doors |
| `core/view.ts` | what a room may see, written out field by field |
| `core/store.ts` | what is stored, the checks on loading it, and storage in memory |
| `server/sqlite.ts` | the same storage on SQLite |

`core/` uses no Node, browser or network code.

## Using it

```ts
const world = World.open(store, { ids: () => crypto.randomUUID(), log: console.log });
world.send({ type: 'join', conn, key, permanent, look });   // a connection already verified
world.send({ type: 'message', conn, message });             // whatever that browser sent
const out = world.pass(performance.now(), Date.now());      // about ten times a second
```

`pass` returns what to send: `private` to one connection each, `room` to everyone in a room,
`all` to everyone, and `events` and `erased` for the server alone. `view(room)` is what that
room sees now. `close()` saves and stops.

- **The server decides who someone is.** `key` is its own opaque ID for an employee, never a
  wallet. `conn` is its name for a connection and is never used twice. A session employee
  (`permanent: false`) is forgotten when they go.
- **Nothing is told before it is stored.** A tick that changed something worth keeping is
  written in one go: the world, the people it changed, the event and the receipts of the acts
  done. If that fails, the world goes back to what is stored, everyone gets `stale` and joins
  again.
- **An act is done once.** Every talk and every turn with Doris carries an `act` name from the
  browser. It is held from the moment it is accepted and stored with what it changed, until
  the employee is erased: sent again, from anywhere, at any time, it is refused as `repeated`.
- **Grace is 15 seconds of real time** (450 ticks of the steady clock, stalls included), from
  the pass that handles the lost connection to the pass that handles the resume.
- **A look** keeps only the creator's own traits, each within its choices.
- **Storage it can't trust is refused**, never repaired or overwritten.
- `core/store.ts` is the only file that knows how the simulation's checkpoint is laid out
  (version 2).

## Tests

```
node --test world/tests/*.test.mjs        # from the repo root, after npm install in bunker/
```

About 20 seconds, 76 tests. The SQLite ones need Node 22 or later and are skipped without it. They
compile with the TypeScript in `bunker/`; there is nothing else to install. Type check alone:
`bunker/node_modules/.bin/tsc -p world`.
