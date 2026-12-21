# The shared world

One bunker for everyone: the same staff, the same Doris and the same clock, on a server.
`core/` is that world without a network. `server/` keeps it on a disk and lets browsers on
**this machine only** connect to it, as made-up employees. Nothing here is used by the game or
the website yet: no page connects to it, only tests do.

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
| `server/gateway.ts` | connections: the way in, one tab at a time, limits, who gets what, frames. No socket or timer of its own |
| `server/wire.ts` | exactly which fields may come in and go out |
| `server/tickets.ts` | pretend sign-in: Alice and Bob (remembered), Carol, Dave and nameless visitors (not) |
| `server/node.ts` | all that on Node: one local address for the page, the tickets and the socket |
| `run.mjs` | starts it |

`core/` uses no Node, browser or network code.

## Using it

```ts
const world = World.open(store, { ids: () => crypto.randomUUID(), log: console.log });
world.send({ type: 'join', conn, key, permanent, look });   // a connection already verified
world.send({ type: 'message', conn, message });             // whatever that browser sent
const out = world.pass(performance.now(), Date.now());      // about ten times a second
```

`pass` returns what to send: `private` to one connection each, `room` to everyone in a room,
`all` to everyone, and `events` and `erased` for the server alone. `deliver` is the same
messages as one ordered list, each already addressed: which connection, and for which stay
(`visit`). **Send from `deliver`**: it was worked out as things happened, so someone who changed
room halfway through a pass gets each room's news only while they were in it. `view(room)` is
what that room sees now, `frame(room)` the same with whether Doris is in her seat, and
`where(conn)` where someone is, the last message handled (`seq`) and the last step accepted
(`moved`). `close()` saves and stops.

`send(input, at)` takes the moment the input arrived, on the same steady clock as `pass`.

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
- **Grace is 15 seconds of real time**, from when the loss arrived to when the return did,
  however late either is handled: 14,999 ms is in time, 15,000 is not.
- **Every time someone comes in is a new occupation**, numbered once and never again, even after a
  reload. `welcome` carries it in `deliver`, for the server alone; hand it back with `resume`. If
  that occupation is over, the answer is `gone`, whoever is here under the same key by then.
- **One room a pass.** A second door or journey in the same pass is refused as `too-fast`.
- **A door names the step that led to it** (`after`): if that step was refused, so is the door.
- **A look** keeps only the creator's own traits, each within its choices.
- **Storage it can't trust is refused**, never repaired or overwritten.
- `core/store.ts` is the only file that knows how the simulation's checkpoint is laid out
  (version 2).

## Running it here

```
npm install --prefix world                         # once: `ws`, the only package
node world/run.mjs --mock                          # Node 22 or later; --port, --data, --site
```

It listens on 127.0.0.1:8092 and nowhere else, keeps its world in `.runtime/world/` and stops
cleanly on Ctrl-C. `--mock` has to be said because **anyone who can reach it can be anyone**: it is
for trying things out, never for the internet. It opens only worlds it made itself, answers only
its own page (Host and Origin are both checked), and with `--site` serves that folder and nothing
outside it.

- **The way in:** `POST /ticket` gives a ticket, good once and for a minute. `hello` with it opens
  the socket and answers with a secret that gives this place back after a cut. The secret changes
  every time; the one before works again only if the new one never arrived. Either opens that
  occupation and no later one: once it is over, only a new ticket will do.
- **In time means when the words arrive:** 5 seconds to say `hello`, 60 to take up a challenge, even
  if the server itself stood still. Only silence makes allowance for that.
- **One tab at a time.** A second is told `taken` and gets the place only by asking for it with the
  challenge it was given. The first is told `replaced`, and its secret is worthless.
- **Frames** go out five times a second: the whole room first, then what changed. A look comes
  with the whole room and when someone first appears. `resync` asks for the whole room again.
- **Too much closes that line, never drops a message quietly:** 2 KB each, 20 a second (40 at
  once), 40 waiting for a pass, 8 connections. Its place is kept as after any cut.
- **Room for 16 employees**, here, on their way in, or within their 15 seconds; and 16 logins waiting
  for a pass, whoever hung up included. Past either: `full` (4007). Coming back or taking over needs
  no new place, so it is never refused for that. News of a lost line is never refused either.
- **Doris can't be talked to yet:** the gateway answers `unavailable` and the world never hears.

## Tests

```
node --test world/tests/*.test.mjs        # from the repo root, after npm install in bunker/ and world/
```

About 30 seconds. The SQLite and socket ones need Node 22 or later and are skipped without it.
They compile with the TypeScript in `bunker/`, use no browser, and keep to temporary files and
free ports. Type check alone: `bunker/node_modules/.bin/tsc -p world`.
