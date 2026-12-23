# The shared world

One bunker for everyone: the same staff, the same Doris and the same clock, on a server.
`core/` is that world without a network. `server/` keeps it on a disk and lets browsers on
**this machine only** connect to it, as made-up employees. The game people play and the website
use none of it: only a build of its own does ("The game in it", below).

It runs the game's own staff simulation (`bunker/src/simulation.ts`) and floor plan
(`bunker/src/roomData.ts`) as they are.

| File | Holds |
| --- | --- |
| `protocol.ts` | what a browser and the world say to each other: types only |
| `core/world.ts` | the world: who comes and goes, what they ask, one pass of the loop, saving and reloading |
| `core/desk.ts` | Doris's time: who has it, who waits, one offer, one question under way. What she may say is `Rules`, handed in |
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
- **Doris has one listener at a time** (`core/desk.ts`). Whoever asks while she's busy gets a place in one line, and
  hears only their own number. When it's their turn they have 10 seconds to say yes, and she stands still for it. The
  first in line loses the connection: she waits, 15 seconds at most from the first drop, however often they come back.
  It ends on goodbye, on leaving, after 90 idle seconds, or after five minutes once somebody is waiting.
- **What is said to her goes to one connection.** Every `talk.*` message is made for one (`only` in `deliver`) and
  `server/wire.ts` drops one that isn't. The room sees `busy`, and she looks at whoever is nearest, her listener or not.
  None of it is stored or logged but what a finished turn changed.
- **Turns are numbered.** No answer in 5 seconds: `talk.stalled`, and that turn is dead whatever arrives later. A retry
  names the turn it replaces, so it counts once. An answer is sent again after a cut only if the page never said
  `talk.heard`, and only if she may still say it.
- **Who she is comes from outside:** `World.open(store, { rules })`, the `Rules` in `core/desk.ts`. Without them she has the
  solo game's simple replies. With `ask` something else picks one of her written options and sends its number back as
  `{ type: 'written', conv, turn, pick }`. Nothing asks for one yet.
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
- **Nobody is asked about a tab that never was.** If the line goes as someone first comes in, before
  anything was heard from them, that place was never known to be anyone's: the same employee's next
  ticket takes it back at once. Not so once a tab has spoken, or was chosen by a click.
- **A tab knows itself, and is told who has the place.** Each tab makes up a secret `claim` and sends it
  with every `hello`. If the place was last given to that very tab and nothing was heard from it since,
  its answer was lost: it is let in again at once, even while the server still believes in its old line.
  Once it has been heard, or another tab has the place, the claim opens nothing. If that same tab comes
  twice before the world has answered, by its secret or a ticket, the second is closed with `waited`
  (4005): it keeps its secret and tries again. `taken` and `replaced`
  carry `holder`, a name for the tab that has the place: the same through its cuts, another for any other.
- **The server says what is a new start.** `session` carries `fresh`: true for a place begun by a ticket,
  and again if that answer was lost, until some tab is known to have heard it (by anything it says, or by
  coming back with that very secret). Never for a place gone back to or taken over. The page goes by that
  alone to say "Please report to the Lobby". The sign keeps that until it has been in sight for six
  seconds, however often the line goes meanwhile. Another tab in his place ends it, and so does any
  place the world gives him outside the Lobby: it goes from the screen there and then, looked at or
  not, also when he only hears of it on coming back. A journey refused, or never asked, changes nothing.
- **Frames** go out five times a second: the whole room first, then what changed. A look comes
  with the whole room and when someone first appears. `resync` asks for the whole room again.
- **Too much closes that line, never drops a message quietly:** 2 KB each, 20 a second (40 at
  once), 40 waiting for a pass, 8 connections. Its place is kept as after any cut.
- **Room for 16 employees**, here, on their way in, or within their 15 seconds; and 16 logins waiting
  for a pass, whoever hung up included. Past either: `full` (4007). Coming back or taking over needs
  no new place, so it is never refused for that. News of a lost line is never refused either.

## The game in it

```
cd bunker && npx vite build -c vite.world.config.ts      # into .runtime/world-build
cd .. && node world/run.mjs --mock --site .runtime/world-build
```

Then http://127.0.0.1:8092/?who=alice in one window and `?who=bob` in another (carol and dave too;
without `?who=`, a new visitor each time). `?room=mine` asks to be taken to a room.

It is the ordinary game started by `bunker/src/net/boot.ts` instead of `src/main.ts`. The game
itself knows one small file, `net/seam.ts`, which is empty unless that page fills it, so the
website's build has none of this in it.

- **The world says where everyone is.** Your own steps show at once and are sent ten times a
  second; a step it refuses is eased back. A door opens for you straight away and is undone if the
  world says no. The map, the elevator and the back button wait for its answer in the dark, or
  with the doors shut. Back always works as the map does.
- **The others** are drawn a quarter of a second ago, between two known places, never guessed
  ahead. Someone who leaves the room goes at once.
- **No news for a second and a half** and everything stands still under a sign: nobody walks on in
  a world that isn't there. The map can still be read. It tries again by itself, more and more
  slowly, and carries on where it was within 15 seconds, or in the Lobby after that, and says so once
  the page is looked at. Whatever was open over the room he was in (the map, a poster) is closed if he
  is moved to another, and a room asked for before the line went is forgotten, drawn or not meanwhile.
- **One tab.** A second asks first; the first then stops for good, until somebody presses its button.
  The press is for the tab he was told about. If that one still has the place it is enough, however long
  the question has stood there and even if the answer is lost (for 20 seconds, looked at as it is sent,
  so a page whose timers run late asks again instead). If another has it by
  then, or the server has been restarted, he is asked again.
- **Bea, Len, Kit, Doris and the cat live on the server** and are drawn like everyone else: every
  page shows the same moment, and they come and go through doors in step. Nothing about them runs in
  the page (`net/cast.ts`). What is said out loud shows on every page; it is not said again to
  somebody who comes in later or looks back at the page.
- **On a frame's own tick everyone is exactly as that frame has them**, whether or not the next has
  come. Between two, whoever has moved is walking from the first instant after the one to the tick
  of the other. Doris is away from her desk from that instant and back on the tick that says so; the
  desk, the bell and her walk all go by that one answer.
- **If Doris's walk picture won't load**, one is put together from the pictures of her at the desk,
  out of sight and a little at a time. The game has it only once all 200 pictures are in it.
- **Asking a colleague something** is between the two of you: the answer comes down your line only,
  and others just see them busy. A question lost with the line is asked again under the same number,
  so it is answered once, and never after a door or a new login.
- **The bell** is there when Doris isn't. The ringer is told she is on her way; it is never rung
  twice by itself.
- **Nobody is put on top of anybody.** Coming in, from the map and out of the elevator, he gets the usual
  spot, or the free one next to it (`core/spots.ts`, one for each of the 16). Two who walk onto one
  spot are drawn one in front of the other, each whole (`bunker/src/net/layers.ts`).
- **Talking to Doris** goes by her rules in `world/character/`, which `server/node.ts` hands to the world. `net/talk.ts` is the page's side of it: what
  is so is in `now` and `held`, and what he can do is `request`, `leave`, `accept`, `pass`, `say`, `retry` and `end`. The panel
  (`src/dorisChat.ts`) opens once she is his, on her first words, and again after a reload. The game's own Doris never answers here.
- **The cat's picture is asked for again** a few seconds later if it didn't come, as when the server was just starting.
- A picture that never arrives holds a room for 20 seconds at most; it opens without it.

## Tests

```
node --test world/tests/*.test.mjs        # from the repo root, after npm install in bunker/ and world/
```

The ones with real pages need the build above and Brave, which stays hidden, each with a profile
of its own; without `WORLD_SITE` they are skipped. `ONLY` picks some by name:

```
WORLD_SITE=$PWD/.runtime/world-build ONLY='tabs|elevator' node --test world/tests/two-browsers.test.mjs
WORLD_SITE=$PWD/.runtime/world-build node world/tests/measure-pages.mjs path     # or slow, leave, leave-slow, frames, long
```

`acceptance-pages.test.mjs` is the whole of it in one sitting, on a desktop line and on a phone with a slow one: coming in, walking,
the bell, a private answer, doors, map and elevator, the line lost for 5 and for 20 seconds, another tab, and the server restarted.
Everything the pages drew is held against the server's own record of where everyone was, which `witness.cjs` writes down after every
pass (`history.mjs` compares them; the server's code isn't changed for it). With `WORLD_SOLO=<ordinary build>` it also checks that the
ordinary game asks the server for nothing. About two and a half minutes. `measure-history.mjs [slow]` gives the same comparison for one
pair of pages with nothing beside it, and what the server's passes cost.

`spots.test.mjs` and, in real pages, `spots-pages.test.mjs` are where people are put. The second also tries every spot in
`core/spots.ts` in the real rooms: run it after moving furniture.

`desk.test.mjs` is Doris's line, offers, refusals, lost lines and late answers, with pretend rules. `private.test.mjs` is that nobody
else gets a word or a clue: the same shift twice with only the words changed, marked words looked for on every other line, in the log and
in what is stored, and 40 storms (`STORMS`, `SEED`). Each has a leak put in on purpose that it must catch. `talk.test.mjs` is
the page's side without a browser, and `talk-pages.test.mjs` the panel in real pages.

`cast-pages.test.mjs` is the staff, Doris and the cat in two pages, run the same way. Its worlds are
wound forward first to just before what it wants to see. `SHOTS=<folder>` keeps pictures. Run a few
cases at a time: a Mac with too many browsers open is late with everything.

The rest: about 30 seconds. `errands-*.test.mjs` follow Doris and the others for many errands and
compare every page with the server. `boundaries.test.mjs` is the very ticks of the frames, just
before, on and just after, and Doris's walk made without its picture. The SQLite and socket ones need Node 22 or later and are skipped without it.
`recovery.test.mjs` is lines cut on the way in and back, late clicks, failing storage and restarts with
several tabs. `choice.test.mjs` is whom a click is for,
answers that are lost, and Back pressed before a cut, on the game's own `world.ts` with nothing drawn
(`screen.mjs`). `sign.test.mjs` is what he gets to read, on the game's own sign (`sign.mjs`). `storms.test.mjs` is all of it at random moments: 60 storms with one tab each, 60 with
two and 60 with two whose timers run late (`STORMS=1000` for more, `SEED=12` for one again); afterwards both must be in, once, where the
world has them, and able to go on, and no click was ever used for another tab than the one it was about, or after its 20 seconds,
and each was told of a new start exactly when it was one. `recovery-pages.test.mjs` is the same in real pages.
They compile with the TypeScript in `bunker/`, use no browser (`page.test.mjs` runs the page's own
code against the server without one), and keep to temporary files and
free ports. `measure-pages.mjs` says how each run did against the aim: others drawn within 0.35 tiles
of their path (p95). Up to 0.40 will do for the delayed local trial for now, and for nothing else.
Type check alone: `bunker/node_modules/.bin/tsc -p world`.
