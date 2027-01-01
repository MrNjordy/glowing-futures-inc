# The shared world

One bunker for everyone: the same staff, the same Doris and the same clock, on a server.
`core/` is that world without a network. `server/` keeps it on a disk and lets browsers on
**this machine only** connect to it, signed in with their own wallet, as visitors, or as made-up employees for tests. `cloud/` is the same server
for Cloudflare, for a private trial ("On Cloudflare", below): the same rules, the same gateway, the same storage code. The game people play and the website
use none of it: only a build of its own does ("The game in it", below).

It runs the game's own staff simulation (`bunker/src/simulation.ts`) and floor plan
(`bunker/src/roomData.ts`) as they are.

| File | Holds |
| --- | --- |
| `protocol.ts` | what a browser and the world say to each other: types only |
| `core/world.ts` | the world: who comes and goes, what they ask, one pass of the loop, saving and reloading |
| `core/desk.ts` | Doris's time: who has it, who waits, one offer, one question under way. What she may say is `Rules`, handed in |
| `core/notes.ts` | what Doris has noted about each person: counting, fading, corrections, how much there is room for |
| `core/news.ts` | what she may pass on of what the staff said in front of her |
| `core/clock.ts` | elapsed time to ticks (30 a second), the UTC calendar, the activity cycle |
| `core/presence.ts` | who is here and on which connection, 15 s of grace, movement and doors |
| `core/spots.ts` | where people are put, so that nobody is put on somebody |
| `core/furniture.ts` | what stands in each room, copied from the real rooms: nobody stands in it |
| `core/seats.ts` | where people can sit, copied from the real rooms: a seat's place in the list is its number |
| `core/angling.ts` | fishing at the Reactor Room's pool: who may, what a cast brings, and when it is a catch |
| `core/creel.ts` | what everybody has caught: which kinds, how many, the biggest of each |
| `core/homes.ts` | everybody's own room and all their things: one record for each, in one place only |
| `core/view.ts` | what a room may see, written out field by field |
| `core/store.ts` | what is stored, the checks on loading it, and storage in memory |
| `server/rows.ts` | the same storage in SQL, whatever runs it (`server/database.ts`) |
| `server/sqlite.ts` | that on a file of this machine |
| `server/list.ts` | who was erased: the list's rules, and what an older copy still has to do |
| `server/erased.ts` | that list in a file beside the world |
| `server/own-lines.ts`, `server/lines.ts` | the check on her private lines, and reading them from a file that isn't in Git |
| `server/chance.ts` | the chance a cast is settled by: numbers nobody can work out from the ones before |
| `server/keys.ts` | `wallets.key` on this machine |
| `character/words.ts` | every word she can note, whom it can be about, and which staff news may be repeated |
| `server/gateway.ts` | connections: the way in, one tab at a time, limits, who gets what, frames. No socket or timer of its own |
| `server/queue.ts` | who waits for a place, whose turn it is, offers. No sockets or timers of its own |
| `server/wire.ts` | exactly which fields may come in and go out |
| `server/tickets.ts` | what a way of signing in has to give, and the pretend one: Alice and Bob (remembered), Carol, Dave and nameless visitors (not) |
| `server/signing.ts` | what a page may ask about signing in, and the answers: the same here and on Cloudflare |
| `server/limits.ts` | how much one internet address may ask. Used on Cloudflare: here everybody has the same one |
| `server/wallets.ts` | the real one: the text to sign, one use, the pass, tickets, limits, forgetting. No sockets, files or timers of its own |
| `server/accounts.ts` | which employee a wallet is, and which browsers are signed in: codes only, in the world's own file |
| `server/node.ts` | all that on Node: one local address for the page, the tickets and the socket |
| `run.mjs` | starts it |
| `cloud/` | all that on Cloudflare: its own table is below |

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
  solo game's simple replies. `server/node.ts` gives her own rules no way to the world: what they know of anyone is the `Listener`
  the desk hands them, about the person in front of her. It holds `notes`, `bond`, `news`, `day` and `alone`, all copies.
- **A memory is part of a reply.** An option can carry `leaves`: notes, moves of the bond, the story it told. They are stored in
  the same write as that turn, before the reply is sent, for the employee and the visit the turn belongs to. Closed, late, stalled or
  repeated: nothing, or once. A reply that would leave something that can't be stored isn't said (`unfit` in the log). `ask` never sees them.
- **A note is a word from `character/words.ts`** with days and counts, never what was said. Six kinds: trifles, manners, promises (and
  whose), boundaries, claims, corrections. A trifle is gone 14 days after its last mention, and a habit after three visits on three days.
  A correction takes the wrong version out and says what it was. 32 a person: 12 at most are trifles, claims and settled promises,
  so what has to stay always fits. Never rename or take out a word: a stored one that isn't there stops the start.
- **She repeats staff news only if she heard it herself**, its kind is in `SHAREABLE`, and every step back to the event is on record
  between staff. Anything else, or anything more about an event than she knows how to judge, stays with her. `from` says who told it.
  By way of two people it is still one story (`original`). What a player claims is never in it. With `ask` something else picks one of her written options and sends its number back as
  `{ type: 'written', conv, turn, pick }`. Nothing asks for one yet.
- **One room a pass.** A second door or journey in the same pass is refused as `too-fast`.
- **A door names the step that led to it** (`after`): if that step was refused, so is the door.
- **A look** keeps only the creator's own traits, each within its choices.
- **Storage it can't trust is refused**, never repaired or overwritten.
- **An older world is brought up to date the first time it is opened.** Schema 1 had no notes, schema 2 no catches, schema 3 no rooms and no things, schema 4 no bunker accounts, no larger rooms and nothing on the walls, schema 5 no materials, nothing made and nothing that opens. All of it is checked, a copy is set
  aside (`<file>.schema-1.revision-<n>`), and only then the schema number changes: nobody's row does. Older code refuses it from then on.
  The copy has everyone in it, so erasing somebody goes through it as well.
- **Erased is erased, also from an older copy put back.** `erase` takes out a person's row (notes, bond, visits), receipts and name on
  events. What the staff did stays: no player is in it. With `SqliteStore(db, path, list)` they are first put on a list beside the
  world (`server/erased.ts`). Every copy of a world says how far down that list it has got, so `load` does what is missing before anybody
  reads it, whatever stopped halfway. Somebody who came back since is a new employee, and is left alone. Each time it is done the file's
  revision goes up, also in a copy set aside, so a server that has it open can't write from memory what is gone.
- **Erased by somebody else while it runs** (the command), a world asks its store for it before every tick (`erased`) and forgets them
  itself. Whoever it is gets `gone`; nobody else notices anything. If it lands in the very moment of a write, that write is refused:
  everybody gets `stale` and comes in again, and nothing counts twice.
- `core/store.ts` is the only file that knows how the simulation's checkpoint is laid out
  (version 2).

## Running it here

```
npm install --prefix world                         # once: `ws`, and Cloudflare's tool for "On Cloudflare"
node world/run.mjs --wallets                       # Node 22 or later; --port, --data, --site, --lines, --rpc, --employees
node world/run.mjs --mock                          # the same with made-up employees, for tests
node world/run.mjs --mock --erase alice            # forget Alice or Bob, for good; --data for another file
```

It listens on 127.0.0.1:8092 and nowhere else, keeps its world in `.runtime/world/` and stops
cleanly on Ctrl-C. One of the two ways in has to be said, never both. With `--mock`, **anyone who can reach it can be anyone**: it is
for trying things out, never for the internet. It opens only worlds it made itself, answers only
its own page (Host and Origin are both checked), and with `--site` serves that folder and nothing
outside it.

- **Erasing** works with the server running or stopped. A running one goes on, and so does whoever else is talking to Doris. It goes through the world, the copies an upgrade set aside, and any older file put back **in that folder**.
- **`erased.sqlite` is the list. Never put an older one back, never delete it.** A world that had more of it than is there doesn't open.
  Each line is sealed with all before it: with one missing or changed, or the file empty, no world opens and nothing is added. The first
  one is made under another name and put there whole, so an empty file never comes from a command that was cut short. What nobody can see
  is a list that is gone altogether, or an older one, beside a world that never had what is missing from it, so put a backup back **with the latest list beside it**.
  It holds no names, only codes made with a secret in that same file. With wallets those are codes of random numbers, so trying
  every address there is finds nobody. With `--mock` whoever has the file can still test a name they guess.
  What it can't do: reach a backup kept somewhere else until that is put back here, or notice when the world and the list are
  *both* replaced by older ones. A world opened in another folder needs the list beside it.
- **Doris's private lines** are in `private/doris.json` if they are on this machine: `{ "version": 1, "lines": { "<name>": "…" } }`, with
  the names in `character/words.ts`. Keep `/private/` in `.git/info/exclude`. Without the file she has her ordinary lines. With anything wrong
  in it, it is refused whole, and the log says `refused` and nothing else.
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
- **Too much closes that line, never drops a message quietly:** 2,048 bytes each (counted by the gateway itself, so also behind a host that lets more through), 20 a second (40 at
  once), 40 waiting for a pass, 48 connections (each of the 16 may have a second tab and a line that is gone but not
  known to be). One employee can have four tabs with the question on them; past that the oldest line is closed, and its page keeps the question.
  Its place is kept as after any cut.
- **Tickets:** the latest four of each named employee and the latest 256 of nameless visitors count, so nobody can use up anybody else's.
  The page asks again after 1.2 and 2.4 seconds without an answer, takes the first that comes, and gives up after 5 (`net/ticket.ts`).
- **A line that was held up may catch up:** somebody can have 1.8 seconds of walking in hand, 0.6 through a door. Nobody can stand in
  furniture. A step in it is refused (`out-of-bounds`), 0.02 tiles short of where the game stops you.
- **The door to the surface** is one door for everybody (`surface`): from beside it, at most once a second. Frames of the Lobby carry
  `surface: true` while it's open. It shuts when nobody is left there, and a restart finds it shut.
- **Room for 16 employees**, here, on their way in, or within their 15 seconds; and 16 logins waiting
  for a pass, whoever hung up included. Past either: a place in the queue for a `hello` that says `queue`, else `full` (4007).
  Coming back or taking over needs no new place, so it is never refused for that. News of a lost line is never refused either.
- **The queue** (`server/queue.ts`) holds 64, past that `full`. `hello` with `queue: 'full'` takes a place if there is one and nobody
  is before him; `'always'` waits for an offer in any case. The answer is `waiting` with a secret (`wait`) that keeps his spot, then
  `queue { place }`: his own number and nothing about anybody else. One spot for each employee, whatever tab.
- **An offer** (`offer { ms }`) lasts 60 seconds. `take` holds the place for 45 more, while his page starts again, and
  `hello { wait, take }` goes in with it. `quit`, or no answer (`missed`, 4009), and it goes to the next. The place is held for whoever it was
  offered to: nobody else gets it meanwhile. `hold` says something still waits in his wallet, and never what: he keeps his
  number and those after him are offered first. A lost line keeps the spot for 2 minutes. A restart of the server forgets the queue.
- **Nobody there:** 16 minutes without `active` and the server frees the place itself (`idle`, 4008). The page says `active` when somebody does
  something, at most every 30 seconds, and goes by itself at 15 (`leave`). That is for a page that sleeps or no longer runs.

## Signing in with a wallet

`--wallets`. One gasless signature, no transaction. The signature check is the website's own (`signedBy` in `website/_worker.js`, smart wallets
included): `run.mjs` loads a temporary copy of that file, as it exports nothing. `--rpc` is the chain it asks, `--employees` the site whose
saved employees it reads. Both are only ever read from: what the local page saves stays in memory.

- **Asks, all `POST`, from its own page only:** `/challenge { wallet, for: 'in' | 'forget' }` gives a text and a token, `/sign-in` and `/forget`
  take `{ token, signature }`, `/pass` says who is signed in, `/sign-out { wallet }` ends it only for the wallet shown, `/ticket` gives a ticket to whoever has a pass and
  `/ticket { visitor: true }` one for a visit. Refused: `forged` 401, `nobody` 401, `late` 410, `unsure` 503 (a smart wallet and the chain didn't answer: never a yes), `other` 409
  (to be forgotten is only for whoever this browser is signed in as, not for another wallet that happens to be connected).
- **The text** is the standard one (EIP-4361): this site, this wallet, what it is for, chain 4663, good for 10 minutes. The server keeps nothing
  when it is asked for one: the token is sealed with a key made at each start. Only a signature that was right is written down, so it
  can't be used again. After a restart people ask for a new one.
- **The employee number is random and no part of the wallet.** The world's file has the wallet only as a code, made with `wallets.key` beside it
  (readable by its owner only). **Keep that key with the world:** without it, or with another, the server doesn't start and changes nothing.
- **The pass** is a cookie no script can read, for 7 days, on the five latest browsers. It names the wallet, so the server needn't keep it: the
  file has only a checksum. On Cloudflare it is `__Host-gfi-pass`, with `Secure`. A ticket is good only as long as the pass it was given for.
- **An older copy put back signs everybody out, if anybody was signed out since.** Each time a pass is given up, a new mark goes into the world's file and into `<world>.passes`
  beside it. If the two differ, or one is missing, all passes go and everybody signs once more: what was given up since stays given up. Nobody's
  number or notes change by it. Leave `<world>.passes` where it is when you put a copy back.
- **Whoever only signed in** and did nothing that is kept is tidied away at a start, once no browser is signed in as them. They go by the list of who was erased, so an older copy
  can't bring them back after they asked to be forgotten.
- **Not covered: two copies put back in a row.** Older copy, somebody is forgotten there, then a newer copy from before that: they are back in it. So once an older
  copy is in use, delete every newer one. (On Cloudflare that happens by itself.)
- **No wallet goes to anybody else,** into a message, the log or the file. Rooms see a number made for that visit.
- **The look** is the one the website keeps with the wallet. Without one, or without an answer, what the browser says.
- **Two tabs share one cookie.** The page changes it one tab at a time (`navigator.locks`). Neither `/forget` nor `/sign-out` sets a cookie, as another tab may have a
  new one by then: the page has a dead one cleared with `/pass { clear: true }`, which leaves a good one alone. Without locks a revoked cookie expires on its own. If the browser turns out to be signed in as
  somebody else (`other`), the desk and the game both go on as that one, before anything can be asked again.
- **What a tab kept is no pass.** The secret for coming back, or for a spot in the queue, opens nothing for a permanent employee unless the browser on that line is
  signed in as the same one (`still` in `server/wallets.ts`, by the cookie the socket opens with): signed out since, or in as another, it is `gone`. A ticket says
  whose it is, to the browser with the pass. The tab remembers who its secrets belong to (`who` in `net/boot.ts`) and lets go of them if `/pass` or a ticket
  names another. The game then starts again as that one, and the desk follows.
- **An open line is as good as the sign-in it came with, and no longer.** About once a second the gateway looks at that for every line of a permanent employee, in the
  room, with the question on the screen or in the queue. Signed out, in as another, or the week over: closed with `ended` (4012). Visitors are left alone, and so is everybody
  while the storage can't say. The page keeps its secret, waits a second and tries again, and the check above decides. Only signed in again as the same one: the same
  place, asked nothing, the game not started again. Otherwise the door, whoever is signed in here by now: `was` in `net/boot.ts` keeps who it was, so nobody else goes
  in from there by themselves. Only the game's frame starts again, so a terminal stays as it is, and never while something waits in the wallet: meanwhile he is out of
  the room, but still sees it.
- **Taking over and tickets go by the browser on the line too.** “Continue here” is refused once the sign-in is over, and a ticket opens nothing on another browser's line.
- **The Service Desk waits for nobody.** Around the shared game the loading screen is under its button and the terminals (`#bunker.shared` in `website/bunker-entrance.css`), and after 4 seconds
  it says so. A terminal opened before the first room is there stays open: the game goes on to its room.
- **Before it starts again the page asks whoever serves it,** and gives up after 5 seconds without an answer (`answers` in `net/ticket.ts`). Then it tries again 3 seconds later.
- **Forgetting is about whoever he was when he asked.** The employee's number is part of the text's seal (not readable in it). Somebody new on the same wallet since, or signed in
  as another in between: refused, and nothing is erased.
- **Forgetting** needs a signature of its own. In one write the person goes from the world, with number and passes, and onto the list. Whoever is inside
  gets `gone`, a spot in the queue is given up. The same wallet is somebody new afterwards, also if an older copy is put back.
- **Limits that don't trust the browser:** 8 signatures checked at once, 20 in a burst, then 5 a second, 8 seconds each; the latest four tickets of each employee.
  Asking for texts or visitor tickets costs no memory and pushes nobody out. Limits by address: "On Cloudflare".
- **The page** (`net/door.ts`, and "signing in" in `website/bunker-entrance.js`): the game asks, the website signs. Nothing is ever asked of a
  wallet without a click. Until he has chosen no room is drawn: the website shows its vault door (`.bk-vault`). The words are approved: change none
  without asking. The ordinary game shows none of it.

## On Cloudflare

For a private trial at an address of its own. **Nothing of it is online until somebody puts it there by hand.** The website itself knows nothing of it.

| File in `cloud/` | Holds |
| --- | --- |
| `wrangler.jsonc` | the settings: address, limits a day, what is a plain file |
| `worker.ts` | the way in: site address, keeper, door, then the world, or the website's own code |
| `door.ts` | invitations |
| `world.ts` | the one object that has the world, its gateway and who is signed in. It sleeps when nobody is in |
| `records.ts` | the other object, apart from it: who was erased, which state of the world is the latest, the daily copies, what a day has used, alerts |
| `beside.ts`, `copies.ts`, `database.ts`, `http.ts` | what those two share |
| `usage.ts` | a day's worth, and the words of the alerts |
| `keeper.ts`, `keeper.mjs` | looking after it: the server's side, and the tool on your own Mac |
| `build.mjs` | puts the website and the shared build together in `.runtime/cloud/` |

- **Signs of life are messages** (`ping`, `pong`), as Cloudflare has no other. No answer in 10 seconds: that line is gone. How far a page is behind
  is known from its answers too: first fewer pictures, then none, then cut. Each `ping` has a number nobody can guess: a page that answers one it can't have had is cut.
  The same on this machine, so page and server must be the same version (`PROTOCOL`).
- **One opening of the world, one end.** When it closes for the day or a copy is put back, everything that belongs to that opening ends together (`#end` in `world.ts`): its clock,
  its lines, its marks and its storage, which it only had on loan (`lent` in `database.ts`). Whatever still comes in for it, or was waiting halfway, can do nothing any more. `Records` numbers
  the openings and takes nothing from an earlier one.
- **It can stop at any moment** (a new version, a secret changed, Cloudflare moving it). What happened is stored, and pages come back by themselves.
- **The door:** a link `/invite#<code>`, for one person. What is behind # never goes to a server by itself. The browser gets a cookie for 30 days, `__Host-gfi-door`. The server has only
  hashes, in a secret. Without an invitation nothing answers but the door page, and the world isn't woken. Plain files (pictures, scripts) are open: they are the website's own.
- **One internet address** gets 4 places and 8 lines, queue included; the fifth person is told the bunker is full and has their own. For the newer addresses (IPv6) that is a whole
  /64, and twice as much for a /48. 16 of the 48 lines are only for browsers that are signed in. How fast it may ask: `RATES` in `server/limits.ts`; after five wrong
  signatures none is looked at for a while. An address is only in memory, as a code that changes at each start.
- **The world looks at the invitation as well,** not only the way in. A new version takes a moment to get round to all of Cloudflare, and until then an old way in could let a cancelled one by.
- **Only the latest state of the world opens.** Anything else there (an older one, another one, none) and it stays shut, says so, and everybody has their own bunker. Nothing is repaired by itself.
- **Copies:** once a day if something happened, seven kept, and one before a new layout. "Forget me" takes somebody out of all of them at once. Whoever only signed in is tidied away
  daily, after 7 days without coming back. If the copies can't be reached just then, "Forget me" says "not now" and never yes. **Putting one back is final:** what happened since is gone and
  so are the newer copies, and everybody signs in once more. A copy made just before wouldn't help: it would go too, as nothing left behind may ever bring back somebody forgotten.
- **Cloudflare's own history (30 days)** isn't used by any of this. If somebody does use it on the world, the bunker stays shut until `accept`. Whoever was forgotten stays forgotten. **A rule:
  never use it on `Records`.** Both put back together would bring back whoever was forgotten since, and nothing would notice.
- **A day's worth** (`DAILY`: requests, messages, rows written and rows read): at half and at four fifths of it somebody hears of it, in Discord. At the end the shared bunker closes until 00:00 UTC, saved, and everybody
  has their own. **The numbers are for the plan at US$5 a month, which has to be on first:** on the free one Cloudflare stops everything long before them. All reached every day: about US$5 a month more.
  Requests to the address are only told, as anybody can send those, and writing them down doesn't count towards closing either: past 10 million a month, the website's included, a further million is US$0.30. The rate rule (below) slows whoever does it.
- **If the storage itself stops,** somebody hears of it once a day, also when that can't be written down. It tries again by itself.
- **Nothing is put into its pages on the way** (`no-transform`, in `worker.ts` and `door.ts`): Cloudflare would add its visitor counter, which is on for the whole domain and which "What we keep" doesn't
  mention. Cloudflare then doesn't pack them either, so the server does. Plain files need neither.
- **Who is signed in** is asked of the storage once, then remembered until anything at all is written (`Signed` in `beside.ts`). Asked every second it would use up the day's rows.
- **The log** is what the server itself says: no names, wallets, addresses or codes, and no line for each request. Cloudflare keeps it 7 days at most.
- **The website by itself:** `website/_routes.json` lets its worker run only for the six addresses it knows. Everything else is plain files, free and there without it. With "Fail open" set
  the pages would also go on if the requests were used up (only the free plan has an end to them): prices and chain data then come from the public addresses, saved characters have to wait.
- **Never change `NAME`** in `wrangler.jsonc`: under another name there is another world, and the old one is out of reach. Records would keep it shut.

**Looking after it:** `.runtime/node/bin/node world/cloud/keeper.mjs`, from the repo root (Node 22 or later). Without a word behind it, it says what it can do. Keys, names and
the list of invitations are in `private/cloud/`, never in Git: back it up, and `wallets.key` above all. Without that key nobody is known any more and no copy opens. `invite <name>` shows a link once. A
changed invitation counts from the moment the secrets are up. Use the command `secrets` shows: it starts the bunker again at once, so whoever was cancelled is out. `wrangler secret put` or
`secret bulk` would let them stay for up to 5 minutes. `secrets` says what is missing, and stops rather than shut everybody out. `back` and `accept` say what will be lost and want a word typed.

**After going back to an older version of the server** (`wrangler rollback`): put the right one up with a proper `deploy` before the secrets are changed again. The command for the secrets builds
on the version last sent up, not on the one that runs, so it would bring back the one you went back from.

**The secrets:** `WALLETS_KEY`, `KEEPER`, `INVITES` and `LINES` come from the keeper's tool. By hand, with `npx wrangler secret put <name>`: `ALERTS` (a Discord webhook), `RPC_URL` and `RPC_URL_2` (as the website
has; only for smart wallets, an ordinary wallet's signature is asked of nobody; without them the chain's public address is tried, `RPC_PUBLIC` in `wrangler.jsonc`, which often turns servers away), and if wanted `ACCOUNT` and `USAGE_TOKEN` (a token that may only read the account's analytics), so that the website's share is counted as well.

**The rate rule** (one is free; it can only look at the path): `/world /ticket /challenge /sign-in /sign-out /forget /pass /door /invite /keeper`, which the website itself doesn't have. 40 in 10 seconds from
one address, then blocked for 10.

**Trying it here:** the tests run it in Cloudflare's own simulator, with the real settings and nothing going out. What the simulator doesn't have: Cloudflare's own history, the rate
rule, "Fail open", its real limits, and how often it really moves an object.

## The game in it

```
cd bunker && npx vite build -c vite.world.config.ts      # into .runtime/world-build
cd .. && node world/run.mjs --mock --site .runtime/world-build
```

Music and the rooms' sounds are the ordinary bunker's (`src/sound.ts`). Each page makes its own, and nothing of it goes over the line. When the website shows
another of its pages the game sleeps (`rest`): it is quiet, and `boot.ts` tells the server that he stands, or he'd walk on the spot for everybody else.

For signing in it needs the website round it, as the wallet is there. Open it as `http://localhost:<port>/#bunker`.

With the website round it, terminals and all: `node world/tests/website.mjs .runtime/world-build <folder>` puts the two together in a folder
of its own, for `--site`. Then `/?who=alice#bunker`. **The terminals there talk to the real chain:** sign in, but send nothing.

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
- **A short stall costs nothing:** he walks on for up to a second and a half, and what he walked counts once the line is back, also if it had
  to be a new line. If the page itself stood still, as when a slow machine draws a room, that isn't taken for silence, once.
- **No news for a second and a half** and everything stands still under a sign: nobody walks on in
  a world that isn't there. The map can still be read. It tries again by itself, more and more
  slowly, and carries on where it was within 15 seconds, or in the Lobby after that, and says so once
  the page is looked at. Whatever was open over the room he was in (the map, a poster) is closed if he
  is moved to another, and a room asked for before the line went is forgotten, drawn or not meanwhile.
- **His own bunker** is the ordinary game, in the same page (`net/boot.ts`, `alone`), with nothing from the server but his number in the queue.
  He gets it when the shared one is full, when the line doesn't come within 10 seconds at the door or is gone for 30, when the page is older than the
  server, and after 15 minutes without a click, key or touch, with a warning in the last (`net/idle.ts`, on the clock on the wall, so sleep counts).
  Only the game's frame starts again: the website round it keeps the wallet, the open terminal and what was typed.
  Never while something waits in the wallet or on the chain, and out of sight not before he looks (his place is given up in time all the same).
- **Back is always his own click:** "Join the others" (`net/queue.ts`). Straight in if there is a place, else in the queue. An offer never takes him by itself.
- **What he's told** is in `net/notice.ts`. The words are approved: change none without asking. The website shows it (`#bk-place` in `website/bunker-entrance.js`),
  beside or above an open terminal; without the website the page does.
- **The website and the shared game** talk as with the ordinary one, and more once the game has said `shared` (`net/page.ts`): `active`, `busy` (a transaction is
  waiting: only that, never which) and `pressed` go in, `notice` and `asking` come out. The ordinary game never says `shared`, so none of it happens there.
- **A terminal opened from the Service Desk or an address:** he is taken to the room, and walks to it (`BunkerScene.stepUp`). Nobody is put anywhere.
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
- **If Doris's walk picture hasn't come after a second and a half**, one is put together from the pictures of her at the desk, with a back
  of its own, out of sight and a little at a time. The game has it only once all 200 pictures are in it. The real one takes over when it comes.
  No room waits for it.
- **Asking a colleague something** is between the two of you: the answer comes down your line only,
  and others just see them busy. A question lost with the line is asked again under the same number,
  so it is answered once, and never after a door or a new login.
- **The bell** is there when Doris isn't. The ringer is told she is on her way; it is never rung
  twice by itself.
- **Nobody is put on top of anybody.** Coming in, from the map and out of the elevator, he gets the usual
  spot, or the free one next to it (`core/spots.ts`, one for each of the 16), or if those are taken the nearest place with 0.7 tiles round it. Two who walk onto one
  spot, together or through one doorway are drawn beside each other (`bunker/src/net/apart.ts`), and each whole (`net/layers.ts`). Where they are doesn't change.
- **Talking to Doris** goes by her rules in `world/character/`, which `server/node.ts` hands to the world. `net/talk.ts` is the page's side of it: what
  is so is in `now` and `held`, and what he can do is `request`, `leave`, `accept`, `pass`, `say`, `retry` and `end`. The panel
  (`src/dorisChat.ts`) opens once she is his, on her first words, and again after a reload. The game's own Doris never answers here.
- **The cat's picture is asked for again** a few seconds later if it didn't come, as when the server was just starting.
- A picture that never arrives holds a room for 20 seconds at most; it opens without it.

### Morale

In a shared room choose **Morale** for a picture or a fixed phrase. Tab and Enter work too. On a phone swipe along the strip.
**Quiet** puts a speaker above each visible colleague. Select one to silence or restore them for this visit, through a lost line too.
The menu and limits are in `morale.ts`. The server checks the code and visit, supplies the room and actor and sends one live event to
those present. Five seconds between choices, thirty for a repeat. No history or catch-up. Test with two different employees as above.

### Sitting

Every bench, sofa and armchair is a seat here too, as in the ordinary bunker. **One person to a seat**, and everybody in the room sees who sits where, also whoever comes
in later. Somebody sitting still stands beside the seat as far as walking and distances go. So a seat is part of what the page says anyway about where its player stands
(`seat` in `move`), and leaving it out gets them up: a step, a door or a page that starts again puts it right by itself. The server gives a seat to whoever stands by it
if nobody else has it (`core/presence.ts`). If it can't, the rest of the move counts all the same, and the page gets up when it sees that (`upright` in
`bunker/src/net/session.ts`). A lost line keeps its seat for as long as it keeps its place, 15 s. Nothing of it is stored.

### Fishing

The Reactor Room's fishing (`bunker/README.md`, Reactor Room), together. The page plays the round; **the server settles what a cast brings** (`core/angling.ts`), by the
same rules and drawings-free files as the page (`bunker/src/fishing/catches.ts`, `numbers.ts`, `places.ts`). Real odds, and the core's seven hours by the server's calendar, the same for everybody.

- A page says it takes a rod (`fish.rod`), and the server gives one to whoever stands at the railing or sits on a stool, one to a place. Any step, a door or a page that starts again puts it down.
- `fish.cast` is answered with how the cast plays (`fish.line`: seconds, pulls, about how large), `fish.strike` with what it is (`fish.on`), `fish.land` with the card (`fish.card`) once
  it is stored. Nobody hears earlier what is on a line, whoever has it included. Nothing is landed sooner than it can be.
- **Casting again brings nothing better:** a fish that is settled waits for him until he lands it or lets its whole bite go by. The same word said twice, after a lost line for instance, gets the same answer
  and counts once (`bunker/src/net/angler.ts` asks again by itself).
- Everybody in the room sees the rod, the line and what comes out, with its name and length (`rod` on a person; `bunker/src/fishing/others.ts` draws it). When the pool's occupant passes, it passes for all.
- **Kept, for whoever is signed in:** how many of each kind and the biggest, in millimetres (`core/creel.ts`, `fish` in their row since schema 3). No dates, no places, nobody else's name. It goes with "Forget me". A visitor's goes when they do.
- **The handbook** (`bunker/src/fishing/book.ts`): a page for each kind with the card of the biggest. A card can be shared or saved as a picture, made in the page (`picture.ts`): nothing of it goes to the server.

### Rooms of their own

Behind the Lobby's east door, here only, is the Residential Wing: eight doors a stretch, as many stretches as it takes (`wing-1`, `wing-2`), and behind each door somebody's room
(`home-1`, by the number on it). **Whoever is signed in has one from the first time they come in,** and everybody may walk into every room, also when its owner is away. `bunker/src/homes/plan.ts`
is where all that is, `pieces.ts` every piece of furniture there is and the sums that say where one may stand. The page and the server use the same two files; the server has the last word.

- **Everything somebody owns is a list of things** (`core/homes.ts`, `home` in their row since schema 4): a number, what it is, and for a fish its length. Where it is, is written on the thing itself:
  standing in the room, in that tank, or neither, and then it is in the inventory. So nothing can be in two places. As long as nobody has touched anything, only the room's number is stored.
- Only the owner moves things: `home.put` (with `and`: the two change places, both or neither), `home.away`, `home.fill` (a fish in a tank, or out of it; into a full one only with `out`, who makes room), `things.free` ("Let it go"). Anybody in the room may
  switch a lamp (`home.lamp`) and open or shut what opens (`home.open`). Each says how things are to be, not what to change, so the same word twice does nothing twice. It is stored before anybody is told.
- **Refused:** outside the room, on another piece (only a rug may be stood on), in the way of the door, where somebody is standing, or so that anybody in there couldn't get out. At most 40 pieces and 6 lit lamps
  a room and 100 fish (`MOST` in `pieces.ts`). Past that a fish goes back in the water, and the handbook counts it all the same. Whoever has more already keeps them all.
- Everybody in the room sees what stands in it, live (`home` in the room's view). **Only the owner is told what is put away** (`things`).
- The name is on the door, and in the directory, only while they want it there (`home.name`). The light over a door is on while its owner is in the bunker, unless they are to be left out of the map's numbers.
- Somebody's seat is their piece's number and the place on it (`seatOf`), so moving other furniture gets nobody up. Lying down is a seat too.
- "Forget me" takes the room and everything in it. Whoever is in there finds themselves before its door, and the next new employee gets its number.
- The page: `bunker/src/homes/` (the wing, the room, `stands.ts` one piece that stands there, `arrange.ts` moving them, `inventory.ts`) and `bunker/src/net/household.ts`, its line to the server.

- **On the walls** (`wall` in `PIECES`) things hang along the two at the back, all at one height, half a tile at a time, clear of the door, the pipes and the vent (`HANG` in `plan.ts`). They stand in nobody's way.
- **Some pieces show something** (`looks`): which poster, or the meadow or the real view. The owner says which (`home.look`). Anybody there may take a bottle from a cooler (`home.bottle`): everybody sees it, nothing is kept.
- **The Standard Residence** is the same room, 8 by 6 instead of 6 by 5: door and back corner stay, so every piece keeps its place.

**A new piece of furniture** is one entry in `PIECES` (`pieces.ts`) and its picture in `ART` (`art.ts` and `goods.ts`), from all four sides, or from both walls.

### The Company Store

Between the Lobby and the Residential Wing, here only: a room to walk through (`store`), with its goods standing in it. `bunker/src/store/` is the page's side, `core/homes.ts` and `#buy` in `core/world.ts` the server's.

- **Every price is in `bunker/src/store/prices.ts`,** what the counter pays, what the store asks and which two pieces are there on which day. The page shows them and the server goes by them. A day begins at midnight UTC.
- **A bunker account** is one number in the employee's row (`caps` in `home`, since schema 5). It goes up by selling, and by a bed of mushrooms (below), and down by buying. Nothing goes in or out any other way, and it has nothing to do with the CAPS in anybody's wallet.
- **Selling** (`things.sell`): which fish or pieces, and what the page said they come to. All of them or none. A piece from the store goes back for part of its price (`BACK`), only out of the inventory; what everybody starts with, and the larger room, never. If the sum isn't the same here, nothing is sold. The handbook stays as it is.
- **Buying** (`buy`): only in the store, only what is there that day, only at the price that was shown, and never below zero.
- **Exactly once:** a sale names each fish or piece, so it can't be done twice; a purchase carries a word of its own (`act`), and its receipt is stored with it, as for the bell and what is said to Doris. After a dropped line the page asks again, and `repeated` means it was done the first time. Stored before anybody is told.
- Whoever moves to the larger room: everything comes along, and guests find themselves before the door.
- Everybody may try the stool and the armchair, visitors too. Seats, spots and furniture of the room are in `core/`, like every other room's.

### Finding and making things

Here only, for whoever is signed in. `bunker/src/crafting/` is the page's side and holds the two files both go by: **`numbers.ts` has every number** (what lies there on which day, the recipes, the rhythm, what a bed pays),
`places.ts` every place something can lie, and where the workbench and the bathtub stand. The Workshop, a small room off the Mine, is in `bunker/src/homes/plan.ts` and `crafting/workshop.ts`. The server's side is in `core/homes.ts` and `core/world.ts`.

- **About six things a day,** in four rooms, for each employee their own. Nobody else is told of them (`salvage`, to that one connection). What lies there follows a fixed plan by how many days somebody has picked something up, and where
  it lies follows from their room's number and the day (`findsOf`). So only what was picked up is stored, and a restart moves nothing. A day begins at midnight UTC, and what was left is replaced.
- **Picking up** (`find`): its number and its day, beside it and in its room. The same one twice is `repeated`, one of yesterday's `changed`.
- **Recipes:** two from the start, four found in a fixed order, one on every second day somebody plays. Each waits until it is found.
- **The workbench** (`craft`), in the Workshop: each piece has a rhythm of its own (`RHYTHM`), the rarer the more blows and the less time for each. That is the page's alone (`rhythm.ts`) and decides nothing but when, and whether there was no mistake. The server takes the materials and adds the piece in one go, at the last blow, with a word of its own (`act`) and its receipt, as for a purchase. Too little is `short`, a full inventory `full`, and nothing is taken.
- **The maker's plate** (`plate` on a piece): with a new one, if the page says there was no mistake (`clean`). It can't be had any other way: a piece that is there already never gets one, and each new one costs all its materials. It stays for good, and everybody in the room sees it, and the brass light around it (`shimmer` in `homes/stands.ts`, which is no lamp and counts as none). The server takes the page's word for it, so it is for the looks alone: it is worth nothing and decides nothing. Keep it so, or have the server judge the blows first.
- **What is made** is furniture like any other, but the store neither sells nor buys it. Three pieces open, for everybody in the room. An open Drinks Cabinet is a light, and counts as one. What is put away is shut.
- **A tank holds as many fish as `PIECES` says** (`holds`, one if it says nothing). Each fish knows its tank, so one is never in two.
- **The mushroom bed,** in Hydroponics: one bathtub, in which each sees their own. `bed.plant` notes the day, `bed.pick` names that day and is paid once. It is ready from the next midnight UTC and waits for as long as it takes.
- **Kept** (`craft` in `home`, since schema 6): the materials, how many recipes were found, on how many days something was picked up, the last of those days and what was found on it, and the day the bed was planted. "Forget me" takes all of it.

**A new place for something to lie** is one pair in `LYING` (`places.ts`), a new recipe one line in `RECIPES`. Run `crafting-pages.test.mjs` after moving furniture in the four rooms: it looks for a way to every place.

### What the rooms do for the fun of it

`bunker/src/quirks/`: the small effects of the Workshop, the Company Store, the Residential Wing and everybody's own room, one file a room, with their words at the top. `things.ts` has every drawing, `sounds.ts` every sound, `kit.ts` what they share.
It is the page's alone: the server hears nothing of it, each sees their own, and nothing is earned. What stands on the floor is in `core/furniture.ts` all the same. Every effect ends by itself and leaves the room as it was, and there is a calm version of each for whoever asked their device for less movement.
`__bunker.content.quirks.act('cart')` in the console of a local build sets off what otherwise comes by itself: `cart`, `sign`, `lamps`, `eyes`, `bear`, each in its own room.

### Who is where, on the map

The map says how many people are in each room, and how many there are in all (`crowd`, once a second at most and only when it changes). Numbers alone, no names.
**Show me on the map** leaves whoever wants out of their room's number, for everybody; the total still counts them, and whoever is in the same room sees them. The
choice stays in that browser. The page says it on every line (`map`), and until it has, the server shows nobody (`#count` in `server/gateway.ts`). Whoever is in a private room counts
in the Residential Wing, and any other room that isn't on the map is never named. The ordinary bunker's map has none of this.

## Tests

```
node --test world/tests/*.test.mjs        # from the repo root, after npm install in bunker/ and world/
```

The ones with real pages need the build above and Brave, which stays hidden, each with a profile
of its own; without `WORLD_SITE` they are skipped. Two such files at a time at most: a busy computer makes them fail for nothing. `ONLY` picks some by name:

```
WORLD_SITE=$PWD/.runtime/world-build ONLY='tabs|elevator' node --test world/tests/two-browsers.test.mjs
WORLD_SITE=$PWD/.runtime/world-build node world/tests/measure-pages.mjs path     # or slow, leave, leave-slow, frames, long
```

`cloud-*.test.mjs` are the server on Cloudflare, in its simulator (`cloud.mjs`, about a minute each at most): the lines and restarts, storage and copies, signing in, the door and the limits by
address, a day's worth and alerts, a world that is over, the keeper's tool. `cloud-parts.test.mjs` is a few parts alone. `cloud-pages.test.mjs` is the trial site in real pages, its sound, the map's numbers, and the website with its worker gone. `limits.test.mjs` is the limits alone.

`acceptance-pages.test.mjs` is the whole of it in one sitting, on a desktop line and on a phone with a slow one: coming in, walking,
the bell, a private answer, doors, map and elevator, the line lost for 5 and for 20 seconds, another tab, and the server restarted.
Everything the pages drew is held against the server's own record of where everyone was, which `witness.cjs` writes down after every
pass (`history.mjs` compares them; the server's code isn't changed for it). With `WORLD_SOLO=<ordinary build>` it also checks that the
ordinary game asks the server for nothing. About two and a half minutes. `measure-history.mjs [slow]` gives the same comparison for one
pair of pages with nothing beside it, and what the server's passes cost.

`spots.test.mjs` and, in real pages, `spots-pages.test.mjs` are where people are put. The second also tries every spot in
`core/spots.ts` in the real rooms, and compares `core/furniture.ts` with them: run it after moving furniture. It prints the list as it should be. `seats-pages.test.mjs` does the same for
`core/seats.ts`, and sits two people down on every seat of every room.

`fishing.test.mjs` is fishing without a browser: the rules, what is stored and erased, an older world, and the page's own round against the server with the line going at every moment of a cast.
`fishing-pages.test.mjs` is two people at the pool in real pages, the handbook, a cut line and a server that starts again. It also puts the game in the website and looks on 24 sizes of screen
that nothing of the fishing is on another button, the website's Service Desk included, and that a full handbook keeps every name in its tile: run it after moving any of them.

`homes.test.mjs` is rooms and things without a browser: where a piece may stand, two that change places, what is stored, every fish in one place, an older world, "Forget me". `homes-pages.test.mjs` is the same
in real pages: the wing and the directory, arranging with a mouse and with a thumb while a guest looks on, sitting and lying down, the inventory, a line that goes halfway.

`shop.test.mjs` is bunker accounts, selling and buying without a browser: exactly once with two tabs, a dropped line and a restart, never below zero, an older world, "Forget me". `store.test.mjs` is the room and the days.
`store-pages.test.mjs` walks through the store on a computer, on a phone and on a phone on its side, finds it on the map, buys, sells and moves into the larger room with everything in sight, and looks at the store's windows on ten other screens. `shop-pages.test.mjs` buys, tries, sells fish and furniture at the counter and from the inventory, and a fish from the card of a catch, hangs things on the walls
with a mouse and with a thumb, moves to the larger room, and uses every new piece while a guest looks on.

`crafting.test.mjs` is finding, making and growing without a browser: the plan of days, each thing once with two tabs, a dropped line and a restart, each piece's rhythm played right, wrong and blindly, the maker's plate, an older world, "Forget me".
`crafting-pages.test.mjs` is the same in real pages: a way to every place, a whole day's finds, the Workshop and its door, the hammer by key, mouse and thumb with a lamp missed on purpose, a guest who sees which piece has the maker's plate, the six pieces while a guest looks on, five fish in one tank, the bed, and the windows on eight sizes of phone.
`quirks-pages.test.mjs` uses everything in those four rooms in real pages: there is a way to each, each ends and leaves the room as it was, no CAP changes hands, nobody else sees it, and with little movement nothing flies about.

`held-up.test.mjs` is stalls, hanging tickets, a host that never answers and pages that stand still. `crowd.test.mjs` is 16 people with extra tabs, all coming back at once.
`surface.test.mjs` is the door to the surface, `apart.test.mjs` stepping aside, and `faults-pages.test.mjs` all of these in real pages.

`queue.test.mjs` is the queue on the server: order, leaving, offers that run out, lost lines, a wallet that is waiting, idling. `waiting.test.mjs` is the page's side
of it without a browser, also when a sign-in ends while a line is open. `private-pages.test.mjs` is all of it in real pages, in the website, with a clock that is put on and a pretend wallet that sends nothing
(`WORLD_SOLO=<ordinary build>` adds the ordinary game in the website, which must hear and ask nothing new).

`website-worker.test.mjs` is the website's own worker keeping an employee with a wallet: whose signature it is, worked out without asking anybody, and whom it asks about a smart wallet's.
`wallets.test.mjs` is signing in and being forgotten: signatures used twice, too late, by somebody else, for something else or for another site, first by the rules with
a clock at will, then on the real server. The wallets are made up, their signatures are real (`signer.mjs`, which also plays the chain).
`wallet-pages.test.mjs` is the same in real pages, in the website, with two tabs (one of them simply left open) and with and without Web Locks. `pass-races.test.mjs` is the order of their answers without a browser.
`morale.test.mjs` and `morale-ui.test.mjs` are Morale without a browser, `morale-pages.test.mjs` in real pages: keys, a finger, 16 in a doorway (`bots.mjs`).

`desk.test.mjs` is Doris's line, offers, refusals, lost lines and late answers, with pretend rules. `private.test.mjs` is that nobody
else gets a word or a clue: the same shift twice with only the words changed, marked words looked for on every other line, in the log and
in what is stored, and 40 storms (`STORMS`, `SEED`). Each has a leak put in on purpose that it must catch. `talk.test.mjs` is
the page's side without a browser, and `talk-pages.test.mjs` the panel in real pages.

`memory.test.mjs` is what she notes, for how long, and that it counts once, with days that go by at will, and older worlds.
`writes-notes*.test.mjs` stop inside every write. `known.test.mjs` is that nobody else gets any of it: her rules there say aloud
everything they were handed, and all Bob receives must be the same to the letter whatever is between Alice and her (`remembers.mjs`).
`erase.test.mjs` is erasing and older copies put back, stopped at every step, with the server running (on the
world or on a copy set aside), with a damaged list, without one, and with Bob in the middle of his turn.
`replies.test.mjs` is Bob after Alice again, with Doris's real replies and the private lines on this Mac if there are any
(`shifts.mjs`): only checksums of what he gets are compared, so a failure never prints one.
`private-lines.test.mjs` is the file, and that no line of it is in the code.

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
Type check alone: `bunker/node_modules/.bin/tsc -p world`, and `-p world/cloud`.
