# Bunker

A look test for the Glowing Futures Inc. bunker: isometric shelter rooms you can walk
around, starting in the Main Lobby with its giant bottle-cap door to the surface.
Built with Phaser 3, TypeScript and Vite. The Lobby staff run locally. There is no wallet or simulation server.

## Run it

```bash
cd bunker
npm install
npm run dev
```

Then open http://localhost:5180: the game opens in the Lobby. Walk with WASD or the arrow keys, or click a spot on the floor.
On a phone, put a thumb anywhere and drag (see "On a phone" below).
You play the bobblehead employee (see "The employee" below); the camera is about 25% closer
than the whole room and follows him. `?player=pixel` brings back our pixel player.

- `npm run build` writes a static build to `dist/` with placeholder room art. The local dev server still uses installed PVGames art.
- `npm run shot` takes Playwright screenshots into `shots/`. Run `npx playwright install chromium` once first.
- `node scripts/shot-works.mjs` does the same for the Works and the map.
- Add `?noart` to the URL to preview the placeholder look.

The shared bunker, where two browsers on this machine meet, is built from the same source with
`npx vite build -c vite.world.config.ts`: see [world/README.md](../world/README.md). The ordinary build has
none of it.

## Talking to Doris

Approach Doris at reception or on her rounds. Press E or tap her, then choose a question or type up to 180 characters. Try “Staff news”, “Where’s the Mine?” or “Do you remember me?” Press Enter or Send to ask, then Done or Escape to leave. Close the conversation before opening the map.

The camera moves in to frame you both above the dialogue panel. Tap a line to finish it instantly. The typing clicks follow the sound switch. Reduced motion shows each line immediately.

Replies use local keywords and written lines. Doris can remember your manners and follow up on staff news across rooms until reload. Closing the conversation discards the transcript. No messages leave the game.

## Staff rounds

Doris leaves reception to check the notice board, take the West Corridor to the Pension Office and pick up Glow-Cola on separate rounds. Talk to her along the way or ring the brass bell at the empty desk to call her back. She walks back through the same doors. The bell respects the sound switch. In quiet mode she stays at reception.

Bea Bell runs morale errands between reception and the vending machine. Len Pike checks the surface door. Kit Vale gathers copy for The Daily Glow. Click or tap a colleague to walk over and talk, or stand nearby and press E. Try opening the surface door and asking again.

Watch the Lobby rug between rounds. Two colleagues can stop for a chat, turn to face each other and take turns speaking. Approach one to interrupt. Ask someone about their work or break while they are taking a detour. Energy, morale, company and job satisfaction influence what they choose.

Come back to the same colleague after a conversation. They can recognise you even in another room. Listen for Len and Kit making up over a seal report, or Bea taking Len’s door watch. If they finish both turns, Len will remember the favour. Kit can pass the story along once someone tells her.

Follow Kit west through the Pension Office to the Vault, or follow Len to the elevator. Each colleague visits the Mine. On layouts with the full Works loop open, they also visit the Rail Tunnel, Hydroponics, Cooling Tunnel and Reactor Room. They return to the Lobby between errands. They keep moving while you are elsewhere. You see them in your current room. Reloading the page restarts the shift. These routines do not change your saved employees. Add `?quiet` to leave the three off duty. Legacy and comparison views keep their previous cast.

## Rooms

Each room is a setting. In `src/roomData.ts`: its size in tiles, wall height, where you
start, its name on the HUD. In `src/rooms.ts`: how the camera frames it, and its own
look: its floor, its wall colours, its light (ambient colour and how dark the screen's
edges go) and its one landmark. A room is a rectangle unless its look gives the floor
its own outline (the mine's is uneven all round); he stays inside it, and its cut edges
get the floor's thickness. The gold stripe, the signs and the wear are common to every
room. The scene builds the player, walking, the camera, lamps, posters and the notice
board the same way everywhere; what fills a room comes from its own builder. `?whole`
zooms out to show the whole room.

Everything you can use follows one rule, built once in `src/interact.ts` (a room only
registers what can be used, with `scene.interact.add`):
- nothing shows a name tag until it's lit; then a small tag with its name (a character's
  is placed so it never covers them, and nothing is drawn over it);
- lit means the cursor is on it (the cursor becomes a pointer), or he stands close enough
  to use it (for phones); of those in reach only the nearest lights up, and only that one
  shows its "E · …" prompt;
- a lit thing gets a thin, soft green (#c8ff7a) glow round its real outline (not its
  floor shadow), fading in and out quickly; something made of several parts can give one
  outline for the whole (`outline`), as the elevator does;
- clicking one from across the room walks him there, then uses it.

Only things with an action are registered, so only they glow. In the Lobby: the door,
Doris, the Glow-Cola machine (a bottle drops, the window flashes, it says so), the shift
board, the map, The Daily Glow and its newspaper box, the TV (changes channel), the
posters, the notice board, the elevator and the doorways. In the Mine Shaft: the elevator
and its tunnel. Elsewhere: the doorways.

### The layout

Where everything is lives in one place, at the bottom of `src/roomData.ts` (plain data
and sums, no Phaser, so a server can load it; the game still imports it all from
`src/rooms.ts`): `FLOORS`, the elevator's stops, and `PLAN`, every room and corridor,
built or not, floor by floor, west to east, each with where its back corner stands on
its floor's plan (`at`, in tiles) and its doorways (`doors`: any of the four sides, as
many as it needs, each with where it leads, its size, its sign and how its door looks).
Rooms stand side by side on the plan, and a doorway in one lines up exactly with the
doorway that faces it; where two walls don't quite touch, as between the Pension Office
and the Vault, a short passage is drawn between them. `planProblems` checks all that
when the game starts and says in the console what doesn't fit. The elevator, the doors
(their signs and tags, open or closed) and the wall map all read from the list: moving
or reconnecting a room is editing it, and building a room that's on it opens every way
to it.

- LEVEL 0 · MAIN FLOOR: The Vault · Pension Office · West Corridor · **Lobby** · East
  Corridor · Break Room · Residential Wing.
- LEVEL 1 · THE WORKS, a loop: **Mine Shaft** · Rail Tunnel · Hydroponics · Cooling
  Tunnel · Reactor Room · and the Mine Shaft again.
- LEVEL 2 · LOWER LEVELS: sealed.

Built so far: the Vault, the Pension Office, the West Corridor, the Lobby and all of the
Works (the new four are first versions: the room, its light and its landmark, no working
panels yet). Every built room opens directly with `?room=<id>` (`?room=west`, `?room=pension`,
`?room=vault`, `?room=mine`, `?room=rail`, `?room=hydroponics`, `?room=reactor`,
`?room=cooling`).

### Doorways

A floor is one continuous place: rooms are joined by real doors (`src/doors.ts`) that
open as he gets close and close behind him, each in the style of the wall it's in: two
steel plates that slide apart between the Lobby and the corridor, a wooden door with
frosted glass to the Pension Office, the thick square bank door, wheel and all, to the
Vault. In the Works: plank gates to the mine, a misted greenhouse door to Hydroponics,
two lead slabs to the Reactor Room, a frosted steel hatch between the Cooling Tunnel and
the farm. A door belongs to the room whose back wall it's in; from the other side it's cut
low, with the wall. A doorway follows the same rule as everything else: lit when he's near
it or the cursor is on it, tagged with where it goes. Walk through it, press E, click it,
or click a spot he can see in the next room: he walks there. One that leads somewhere not
built yet has a striped trestle across it: "UNDER CONSTRUCTION. MIND THE PAINT." (and a
pot of it).

### Seeing the next room

The room he's in is fully lit. The rooms it opens onto are there beside it, dimmed and a
little blue, with no tags or prompts; anything further is dark (`src/neighbours.ts`).

- *Still pictures:* only his own room is alive. A room next door is a picture of itself,
  taken once by the graphics card when it's ready.
- *Walls:* a wall of the next room that would hide him or his room drops to a low edge,
  and rises again as he walks in; the one he leaves behind sinks if it's in the way.
- *Walking through:* half way through the doorway the two rooms swap. Over half a second
  the new one lights up, the old one dims and the camera glides across; the room's name
  and the address follow.
- *Nothing hides him:* anything tall that comes between him and the camera goes
  see-through while he's behind it (`src/cover.ts`).

Round and between the rooms is the earth they're dug into (`src/earth.ts`): dark rock,
pipes running from room to room, roots, buried caps, the odd bone, fading to black further
out. One picture per floor, painted once from the layout.

The wall map in the Lobby is a real floor plan of both levels (`src/map.ts`), drawn to
scale from the layout, doorways and all, and E opens it large: rooms that are open are
lit, the others are dashed and say UNDER CONSTRUCTION, the elevator's stops are marked,
and a click on an open room takes him straight there, with a quick fade. On a phone the
rooms on the plan are numbered, with a list to tap under it.

### The elevator

The same cage elevator stands in every room it stops at (`src/elevator.ts`), set into
the back-right wall, about two tiles wide: a teal steel frame, riveted, a gold band, a
little rust, "ELEVATOR · CAR No. 2" on its header, a folding brass gate, the car behind
it lit by its own bulb, and over the top a half-round floor dial whose arrow points at
the floor you're on. It only goes between floors. E or a click opens its brass button
panel: 0 MAIN FLOOR (the Lobby) · 1 THE WORKS (the Mine Shaft) · 2 LOWER LEVELS, which
says SEALED. DO NOT ASK. (the number keys work too). He steps in, the gate folds shut,
the car rattles and drops, the landings slide past in the dark through the gate with the
dial turning, and the gate opens on the other floor with him stepping out. About four
seconds; a click skips it. The sound (gate, motor, rattle, a ding on arrival) follows the
HUD's switch.

### Going from room to room

Rooms change inside the running game, never by reloading the page (`src/world.ts`), so
whatever lives on the page carries on from room to room (later, a connected wallet and
any transaction it's in the middle of). Each room is its own scene. The one he's in runs;
the ones next to it are made ready a few milliseconds a frame (a room's builder stops,
`yield`, between pieces) and then sleep until he walks in. Two rooms away, a room is freed:
it is shut down and removed with everything it made:
its objects, timers, tweens, lights, the textures and animations it drew, the page
listeners it added (added with `{ signal: scene.life }`, which is aborted then),
its tags and speech bubbles (added to `scene.hud`, shown only while he's there). What was loaded from files stays, for the next visit, as do
the few things made once for the whole game (`KEEP` in `src/draw.ts`). Shared for as
long as the page is open: one company feed (`companyFeed` in `src/company.ts`, which a
room listens to while it's up and gets the last reading from at once) and one sound
switch with one audio context (`src/sound.ts`). The address follows him (`?room=mine`),
so a room's link can be shared, and the browser's back and forward buttons take him
between the rooms he's been in, with a quick fade or by the elevator. An elevator ride
still hides the next floor being built.

Every sign and bit of lettering painted in the world (RECEPTION, WELCOME HOME, the door
sign, GLOW-COLA, the notices) is in Bebas Neue, the website's headline face; the pixel
font stays for the HUD, prompts and speech.

Shared by every room: the Glow-Cola machine (`makeGlowCola` in `src/decor.ts`, with its
front on either wall), in the brand's colours from its posters: pale mint and cream, dark
teal lettering, the red "Refreshingly Radioactive" tagline, a teal band, green bottles
glowing on chrome shelves, a coin slot priced in caps, buttons, a dispenser with a bottle
waiting and a cap catcher, some wear and a note taped on; posters and the Company Notice Board (`hangPoster`,
`hangNoticeBoard` and `onWall` in the scene), lamps (`addLamp`) and furniture placement
(`prop`).

- **Lobby** (the default, `src/lobby.ts`): the main hall, a wide 20×12 rectangle.
  - *Christmas in solo play.* A spruce with red baubles, gold trim and a glowing star
    fills one bench planter. It fades when you pass behind it and keeps the planter’s
    footprint. Both walls have garlands. At Reception, Doris’s Santa hat replaces
    her scarf and bow, with auburn curls below the brim. Staff and Isotope wear
    Santa hats automatically while `CHRISTMAS` is on in
    `src/season.ts`. Gear → Headwear → Santa hat stays available all year.
  - *Landmark:* the door to the surface in the middle of the long back wall, a giant
    crimped bottle cap (21 crimps, worn silver, the company badge from
    `website/assets/logo.webp` in the middle) in a heavy teal and rust frame, about twice
    his height. Press E in front of it, or click it, and it rolls aside along its track,
    turning as it goes, with the warning beacons spinning and dust falling. Behind it is
    a short dark tunnel with a faint green glow from the surface; the green stays by the
    door. Press again to close it. You can't go through yet.
  - *Floor:* big grey-teal steel plates riveted at the corners, three vents, light
    scuffs, two replaced plates. In the middle, in line with the door, a round rug about
    5 tiles across: dark teal, the company logo (`website/assets/logo.webp`) woven in the
    middle, a frayed gold edge.
  - *Walls:* steel-teal panels riveted along their seams, a narrow cream band under the
    cornice, the teal wainscot and gold stripe; rust at the bases, patched pipes and the
    flickering "WELCOME HOME" sign on the left wall.
  - *Light:* the brightest room: an even, warm white light from wide soft lights near the
    ceiling that aren't drawn, so there are no hot spots or pools on the floor, and a
    lighter vignette. The lamps you see are tube lamps on the walls, above the gold
    stripe; one of them stutters now and then.
  - *Solo atmosphere:* steam escapes at the two patched joints, the three floor vents
    breathe, dust catches the tube light and a loose contact occasionally sparks.
    Reception has two independent switchboard lights and a warm sign. The surface
    door vents only when it breaks the seal and kicks up dust on full closure.
    `src/atmosphere.ts` reuses scene images for steam, sparks and dust bursts
    (30 maximum, 14 on small screens). Reduced motion skips the new effects.
    After changes, run `npm run build:site` from `bunker/` for the port 8080 preview.
  - *Exits:* a doorway in the middle of each short side: in the left wall, onto the West
    Corridor ("Offices · Vault"); on the open right-hand side, where no wall is drawn,
    marked on the floor ("Break Room · Residential"), closed for now.
  - *Along the walls:* left of the door, the lounge's lamp in the corner and its sofa, the
    Glow-Cola machine, a bin, then the map of the shelter, big
    and framed under a "SHELTER MAP · YOU ARE HERE" plate and a brass picture lamp (E
    opens it large, and a click on a lit room goes there). Over the sofa, a large Glow-Cola
    poster. Between the door and the elevator, a large sign with advice for going
    out, which the door rolls over in part when it opens; under it, a bench with surface boots, a helmet and a Geiger counter,
    then the elevator at the end of the wall. On the left wall, behind Reception, the Lost
    Property cabinet and the Company Notice Board, where Doris stops on her rounds. On the
    open front edge, in line with the rug, a low bench between two planters.
    He can sit on it, on the sofa and on the two-seater (`src/seats.ts`): E sits him down, E again or walking off
    gets him up.
    (Not in the shared build yet.) The space round the rug stays open. The small furniture is drawn in `src/lobbyThings.ts`. Long free-standing
    things are sorted in slices along their length so he can walk behind one end and in
    front of the other.
  - *Easter eggs:* a red and a blue Glow-Cola on the coffee table, the advice by the cap
    door, and what's in Lost Property. Their lines show in one speech bubble (`src/aside.ts`).
  - *The Production Office board* (`src/board.ts`, figures from `src/company.ts`): right
    of the rug, a 1950s station split-flap board on two steel posts: dark teal case, gold
    stripe, cream letters (Bebas Neue) on black flaps, a little rust, a brass plate saying
    PRODUCTION OFFICE and a lamp on top. It shows who is on shift at the mine (their Shift
    Name, or the short address), how many minutes they've held it (counting), the jackpot
    pot and what the shift costs now. The price falls all the time: the flaps follow it every
    30 seconds, the full-size view as it goes. A flap turns only when its
    letter changes, rippling left to right, with a soft clatter if the sound is on (on by
    default; the switch is in the HUD's status panel). When a new worker takes the shift
    the flaps ripple, the lamp on top turns for a few seconds, and Doris has a line ready
    about it. E or a click opens it full size, with a "Report for your shift" link to
    glowingfutures.xyz.
    The figures are read only, from Robinhood Chain's public endpoint: the same contracts
    and calls as the website's shift terminal, every 30 seconds while the tab is showing,
    no wallet, no keys. Shift Names are typed by strangers, so only plain letters, digits
    and simple punctuation show, 20 at most, and the address instead if the name is empty
    or rude; shift messages are never shown. If the chain doesn't answer the board keeps
    what it had, or says LINE DOWN if it never had anything; nothing waits on it.
  - *The Daily Glow* (`src/newsstand.ts`): at the front right, between the floor exit and
    the front corner, a small 1950s street kiosk with its open side to the camera: teal
    wood, a striped cream and orange awning, papers on racks, magazines pegged on a
    string, yesterday's papers in a stack tied with twine, an honesty tin with a slot
    marked "1 CAP", a patch or two and some rust. Nobody behind it, just a card: "BACK IN
    5 MINUTES. SINCE 1957." E or a click opens its reading view: the Company Bulletin and
    the Whitepaper (each opens on the website in a new tab), and the poster collection,
    every poster in the game full size, previous and next (the arrow keys too), and the
    latest papers. Beside it, a mustard coin-op newspaper box with the newest paper
    behind its glass; E or a click there opens the papers straight away, newest first:
    Doris's Wasteland Weather, shift reports, notices, memos, investor notes and the
    Bunker Gazette.
  - *Reception* (`src/reception.ts`): on the left, between the left doorway and the rug
    but clear of the walk between them, a curved 1950s desk facing the rug: teal front,
    worn wood top, chrome trim, gold stripe, rust at the base, and a RECEPTION sign on
    two posts above it. On it: a brass bell, a small switchboard with its cables, a stack
    of papers, a Geiger counter, and a ticket dispenser with its "PLEASE TAKE A NUMBER"
    card. Beside it, Kevin, a fern in a small pot with his name on a tag.
  - *Doris Atwell, Director of Morale*, standing behind the desk, which comes to her
    waist so her yellow polka-dot dress (round white collar, puffed sleeves, red belt)
    shows: an adult, with a slimmer face than the player's, a visible neck and shoulders,
    smaller eyes with lashes, defined brows and red lips. Deep auburn hair in two victory
    rolls, with dark lines between the curls, above a teal headscarf worn as a band across
    the front of her hair and tied in a bow on her right side. She breathes, blinks, now
    and then taps her papers straight, and turns her head to him when he comes near. When
    she's lit, her name shows on the floor below the desk front. At the desk, E or a click opens the conversation.
    She uses all six greetings in random order before repeating one. A queued
    supervisor announcement comes first.
  - *Lounge* (`src/waiting.ts`): on the back-left wall beside the Glow-Cola machine, set
    like a stage and kept open: a rounded dark red leather sofa against the wall facing
    into the room (plump cushions, short wooden legs, a neat patch on one cushion), the
    old wooden TV on a low stand against the left wall, flickering with the company test
    card and lighting the floor in front of it (E changes channel: the test card, please
    stand by, off), a red leather two-seater facing it across
    a small wooden table with a magazine, the radio and two Glow-Colas on it, a worn teal rug under them,
    and a standing lamp in the corner beside the sofa, the one warm pool of light in the
    room. It stays clear of the walk from the left doorway to the rug and of the door's
    track. All of it is drawn in code.
  - *Sound in solo play.* On from the start, and it remembers being switched off. The readings panel has Music
    and Environment. All three settings persist.
    Music has finer control at low volumes across all rooms so footsteps and machinery stay audible.
    The shared solo output boosts ordinary levels by 9.54 dB and softens loud peaks. Master-only
    effects also pass through this output. The classic website has its own volume settings.
    GFR plays three original instrumentals and the website radio recording throughout
    the bunker. The website song comes second. Room sounds carry on through the
    five seconds between songs. Walk towards the coffee table to hear it clearly. It softens during dialogue.
    The TV, machine, leather seats, vents, desk, footsteps and cap gate follow
    the action. The Lobby mix fades out when you leave. The song continues.
    The hidden page and the classic site pause audio. Desktop and phone checks
    are pending. After building, run
    `node --test scripts/check-sound.mjs` for offline rendering and mock playback tests.
- **Mine Shaft No. 1** (`?room=mine`, `src/mine.ts`), level 1 on the elevator: a cave cut
  into the rock, about 18×13 tiles, nothing like the Lobby.
  - *Landmark:* at the back, the old deep borer that dug the place, half buried in the
    rock face: a long riveted body in worn mustard paint with teal bands, our badge on its
    side with "DEEP BORER · No. 1" under it, an exhaust stack, rubble heaped where it
    comes out of the rock, and a long fluted bit, still slowly turning. Bottle caps, crimped,
    gold and silver, are stuck in the broken rock round it (a few big ones half dug out)
    and catch the light now and then; a heap of loose ones lies under the bit, just dug
    up. A sign on a stake: "BORER No. 1 · RUNNING SINCE 1957 · PLEASE DO NOT FEED".
  - *Floor:* uneven all round, cut into the rock: packed earth, gravel and stone showing
    through, worn plank walkways (one plank missing here and there) from the elevator and
    round the room, and a rail track across the front that goes out by the plank gates in
    the left wall, on through the Rail Tunnel. Heaps of rock in the corners and at the end
    of the back wall.
  - *Walls:* rough rock with a ragged top, held up by heavy timber sets and steel props,
    a pipe run and cables slung between the timbers, faint green veins glowing in the
    rock. The gold stripe only on a few steel plates, the big one round the elevator.
  - *Light:* dark, the walls lifted just enough for the timber, rock and pipes to read.
    Six warm work lamps hang high on cords from the rock overhead, in old green enamel
    shades or wire cages, each with its pool of light right under it and dust drifting
    through; green from the veins, slowly pulsing; and a soft light that goes where he
    goes, so he's always easy to see.
  - *To use:* the Shift Console (`src/console.ts`), where a shift is reported for: a dark
    riveted desk with a wide green screen leaning back in its hood (who is on shift and the
    jackpot, live), a boiler with two gauges and a chimney, and an iron lever. It opens the
    shift screen on the website.
  - *Furniture* (drawn in `src/mineThings.ts` and `src/mineStores.ts`; placed in
    `src/mine.ts`): the cap sorter, whose crank sends a bear up the belt and back into the
    NOT A CAP bin; the supervisor's board (the same live reading as the console's); half a
    cart to sit in; a canary that glows; a crowbar behind glass, and what floats when it's
    tapped; an asteroid with a hole through it; a mole that takes a cap and moves to another
    of its three hills; three stacks of cases, one "CAPS (PROBABLY)"; a scale that weighs him
    in caps; the workers' corner and its bottle. Only to look at: a full cart, spare tunnel,
    tools, planks, cable.
  - *Graphics approved 23 December.* Worn boards, contact shadows, brass gauges and
    green CRT, clearer case lettering, drifting dust and two-stage steam. Helmets, lamps
    and tools hang upright from angled rails. The bottle has thick olive glass. The mole
    wears goggles and keeps the respirator under its chin.
  - *Sound approved, 23 December.* Solo Environment creates
    `src/mineAudio.ts` on demand. The borer follows the cough and Shift load.
    Tunnel air, boiler, cart and earth, plank and rail steps respond to position
    or movement. Footstep zones approximate the walks including missing boards.
    The crank interrupts automatic acceptance. Belt, cap impacts, rejection,
    bear landing, glass, gravity return, lever, scale, bottle and mole follow
    room actions. Tap the crowbar glass for the gravity Easter egg. Only the
    Mine ambience softens while objects float. The two canary events
    and asteroid pulse stay silent. Other ambient cues use the events below.
    Keep sound outside redraws and use actual frame crossings for impacts.
  - *Random animations* (`idling` in `src/mine.ts`). First attempt after 4 eligible seconds,
    then a shuffled bag with no immediate repeat. Wait 4.5–8.5 eligible seconds after
    success or 1 after a blocked attempt. The countdown pauses during the borer cough,
    sorter run by itself, theft, lamp swing and floating puzzle. Test with `act(name)`
    and check its return value. The 11 events are `cough` (borer spits caps), `lamp`
    (swing and dust), `heist` (rolling cap), `doze` (sorter accepts one), `dim` (canary),
    `steam` (console), `fizz` (bottle), `peek` (mole), `hop` (canary), `weigh` (empty
    scale) and `pulse` (asteroid). Player actions can interrupt the ambient movement.
  - *Keep clear:* the staff's way, (14.5, 0) to (14.5, 5.6) to (10.9, 5.6), then the rails
    (gy 9.95) or the south door (gx 10.9); the console's spot (7.3, 8.25); the arrival spots
    (`world/core/spots.ts`). The console's left side stays low: the sorter's bins are behind it.
- **Rail Tunnel** (`?room=rail`, `src/rail.ts`): from the mine to Hydroponics, 10×3: rough
  rock and timber, the mine's rails running through, one lamp swinging on its cord,
  violet light from the farm's end.
  - *Landmark:* an ore cart heaped with bottle caps ("CAPS · CART 7"), parked on a siding
    by the wall so the way through stays clear. Over it: "CARTS HAVE RIGHT OF WAY".
  - *Furniture* (drawn in `src/railThings.ts`; placed and moved in `src/railLife.ts`). To
    use: the waiting bench, "PASSENGERS, IF ANY" (two seats); the departures board, which
    flips to another cancelled train; Cart 7, to push; Cart 8, "SELF-PROPELLED", to knock on;
    and the load-bearing bear, to thank. Only to look at: tools on pegs.
  - *Random animations* (`idling` in `src/railLife.ts`), one at a time, at least 8 seconds
    apart, never the same twice running: `shuffle` (Cart 8 walks a little), `flip` (the
    board) and `tremor` (the lamp swings, dust falls). Test with `act(name)`.
  - *Finish and sound:* Shaded fittings, raised signs and layered dust use the shared
    drawing helpers in `src/tunnelFinish.ts` and the room artwork. Listen for the track
    ringing under the draft, flaps settling, Cart 7 rolling back and caps shifting.
    Cart 8's boots follow its stride. The bench creaks and the timbers strain under load.
    `src/tunnelAudio.ts` follows the existing animation clocks through Environment.
  - *Keep clear:* the Hydroponics door swings in up to gx 1.6; the way past Cart 7 is the
    narrowest, 1.99 tiles; the arrival spots (`world/core/spots.ts`).
- **Hydroponics** (`?room=hydroponics`, `src/hydro.ts`): the farm, 20×9, humid and alive:
  wet white tiles gone green at the joints, puddles, dripping pipes, misted windows, mossy
  cream walls with the gold stripe, five long troughs (LETTUCE, BEANS, DO NOT LICK), each
  with a violet grow lamp on posts, and a drain down the middle. By the Rail Tunnel's door stands the mixing
  tank (`src/feeder.ts`): a glass of ETH and a glass of CAPS piped into a glowing tank of
  plant feed. It opens Hazard Pay on the website.
  - *Landmark:* one enormous tomato plant that has burst its planter and climbed both
    walls, its tomatoes glowing, and its award beside it: "EMPLOYEE OF THE MONTH (PLANT
    DIVISION)". Congratulate it and it glows brighter.
  - *Furniture* (drawn in `src/hydroThings.ts`; placed in `src/hydro.ts`): at the far end, a
    film of a cornfield at sunset, shown to a row of corn seedlings, with a straw bale to sit
    and watch from. It sticks now and then, burns through and starts again by itself, or when
    the projector is thumped. Against the back wall, the potting bench and its briefcase
    ("INSTANT GARDEN"), out of which a garden springs for seven seconds, and the mushrooms
    ("DO NOT EAT. DO NOT LET THEM EAT."), which turn to face him. In the front corner, one
    tomato on a sack truck. One of the lettuces is a bear.
  - *Artwork:* the projector, briefcase and truck labels fit their plates. The lawn follows
    the bench, with a hedge behind the fence. Window recesses, pipe fittings, raised signs
    and screen mounts are painted once, outside the film's ten-frame-per-second loop.
  - *Ambient animation:* beads slide down the windows, valves release steam, grow lamps
    briefly dim, mushrooms sneeze glowing spores, the bear blinks, tomatoes wobble and
    leaves fall. Each runs on its own random timer in the room, independent of the film.
  - *Sound:* `src/hydroAudio.ts` mixes water, pump, air and lamps with local projector
    chatter through Environment. The motor continues through a jam. Countdown clicks,
    drips, steam, lamp dips, sneezes and leaves follow the existing room events. Steps
    distinguish tile, puddles and drain. Straw, plant, garden, mushrooms and bear respond
    to use. The tank keeps its own gurgle. Both builds and offline suites passed.
    Sound approved on 23 December 2026. Live navigation and precise
    audiovisual sync remain for release checks.
  - *Keep clear:* the staff's stop (15.5, 2) and their way from it to the east door (gy 1.5)
    and the south door (gx 15.5), the tank's spot (18, 6.05) and the arrival spots
    (`world/core/spots.ts`).
- **Reactor Room** (`?room=reactor`, `src/reactor.ts`): 15×14, the tallest walls in the
  shelter, catwalks across them and their shadows; steel grating over a deep green glow,
  so the light comes from below; gauges, valve wheels, pipes as thick as a man, and a wall
  dial: "RADIATION LEVEL: CHEERFUL".
  - *To use:* the reactor controls (`src/controls.ts`), by the mine's door: a bench with a
    grating for a top, a fuel rod in a glass, an output dial, a tray of CAPS and a red
    valve wheel. It opens the page's screen for bonding, redeeming and claiming
    (`service('bonds')`); when something goes through, the wheel spins, the rod goes down
    and the counter ticks.
  - *Landmark:* a round railed pool of clear water, the core glowing at the bottom, slow
    bubbles: "REACTOR No. 1". Beside it a smaller capped base: "No. 2 · RESERVED".
  - *Furniture* (drawn in `src/reactorThings.ts`; placed and moved in `src/reactorLife.ts`).
    To use: Turbine No. 1, "PLEASE HUM ALONG", whose flywheel speeds up; the hot cell, where
    two robot arms give Sample 14, a bear, his tea; the rinse shower; the warm bench, to sit
    on; the heavy suit, which lights up, stands and runs flat; the night desk, with a clock
    that counts down from 108 minutes and a button that resets it; the pool, where something
    swims past; and No. 2, to knock on. Only to look at: coolant pumps, the crane, fresh fuel
    rods, a spent fuel cask, drums, and a puddle, a hose and a glove on the floor.
  - *Graphics review, 23 December 2026.* Suit study approved. The
    lead wrap hangs over worn canvas, with one air hose and heavy rubber gloves. Keep
    the visor and battery on the SUIT anchors as the sprite rises. The smaller plates
    now keep their letter height and fit the width separately. Check the desk, cask
    and drum on a phone. The desk instruction spans three lines. No timing changes.
  - *Second pass, 23 December 2026.* The Reactor bench alone opts into
    `Seat.openBench` for the SE uniform. The lap in `dweller.ts` joins each knee to
    its own boot and clips the near hand from the left of the frame. Check both
    places on the bench, then stand up and walk. Wall instruments have recessed
    housings and projecting handwheels. The two original name plates have brass
    edges and fixings. No. 2 has a tiered lid. The pool, controls action, standing
    spots and clocks are unchanged. The controls use the room’s metal finishes.
  - *Sound* (`src/reactorAudio.ts`). A steady turbine note carries through the room.
    Pumps, pool circulation and bubbles follow the listener. Steps ring on grating
    and land more heavily on the solid paths and pool rim. The bench settles on use.
    The flywheel, arms, shower, suit, desk, swimmer, crane, vent and lights follow
    existing actions and animation clocks. Manual use takes over from the bird or
    bow adjustment. New sounds follow Environment. The controls tick is unchanged.
  - *Random animations* (`idling` in `src/reactorLife.ts`), one at a time, 6 to 12 seconds
    apart, from a shuffled bag, never the same twice running: `bird` (presses the button),
    `crane` (dips a rod, the core brightens), `steam` (turbine), `swim`, `bow` (an arm
    straightens the bear's) and `dim` (the lamps). Test with `act(name)`. Each has its own
    clock and `pose` sets every position from it, so it ends where it began.
  - *Keep clear:* the staff's way, (10.9, 0) to (10.9, 4) to (3, 4) to (3, 5.5) to the west
    door; the controls' spot (12.9, 3.4); the arrival spots (`world/core/spots.ts`).
  - *Fishing* (`src/fishing/`), in the shared bunker and alone as a test. Anywhere along the pool's railing, standing (E, "Fish
    here"), or on one of two folding stools, west and north of the pool, each with a rod in its
    bracket and a bucket. Then one button, or Space, Enter or E: Cast, Strike when the float
    goes under, hold to Reel and let go when it pulls. The line slips, it never breaks, but a
    fish runs for as long as he holds on. The inspection machine puts out a card (a cross, Esc
    or a click beside it closes it) and the next cast can follow at once. Esc, any step or the
    small button ends it at any moment; clicks and taps on the room do nothing meanwhile. Twenty
    catches in four rarities; the pool's nine-metre occupant passes now and then and is never
    one of them. Six only bite in one of the core's three conditions (PLEASANT, COSY,
    EXCEPTIONALLY COSY), which its gauge on the far railing and the label above the button show.
    Every card says how long it is and what that means for its kind.
    - *The Angler's Handbook* (`book.ts`, `book.css`; the HANDBOOK button or B): a page for each
      of the twenty, with the card of his biggest and how many there were; blanks for the rest,
      with a hint about the core. A card can be sent on as a picture, 1080 by 1350 (`picture.ts`):
      a phone's own share sheet, or Copy, Save and Post on X. Only when he presses it.
    - *The pool's light* (`glow.ts`, `glowAt` in `catches.ts`) goes by the core: blue while it's
      PLEASANT, its own green while it's COSY, amber while it's EXCEPTIONALLY COSY, slowly from one
      to the next and the same for everybody. The blue and the amber are the pool's own painting in
      other colours, laid over it; the core's light and the lamp over the pool turn with them. The
      gauge and its word say the same for whoever can't tell the colours apart.
    - *Other anglers' names* (`others.ts`) stand beside their catch, off the buttons, the prompt, each
      other and each other's fish, and stay where they are while it swings.
    - *Shared:* always there, the server settles and keeps what is caught, and everybody sees it
      (`world/README.md`, Fishing). `src/net/angler.ts` is the page's line to it, `others.ts`
      draws everybody else's rod, line and catch.
    - *Alone, only with `?fishing`*, on this computer or its own network, in `npm run dev` or a
      build made with `npm run build:fishing` (into `website/bunker/`, like `build:site`). The
      handbook is kept until the page closes. The ordinary build leaves all of it out
      (`__FISHING__` in `vite.config.ts`, `on.ts`): keep what runs as a file loads free of calls,
      or it ends up in there. Run `npm run build:site` again before publishing anything.
    - *Ways to try it alone:* `?fishing` has kind odds and a core that goes round in nine minutes,
      `?fishing=real` the real odds and seven hours, `?fishing=each` one of each in turn.
    - *Files:* `numbers.ts` every time, chance and strength; `catches.ts` the catches and what
      a cast brings; `round.ts` one round, step by step; `remarks.ts` the comments on the size.
      `places.ts` the pool and where one can fish at it. None of the five draws anything or
      needs a browser: the shared bunker's server uses them too.
      `things.ts` the drawings, `specimens.ts` fourteen of the catches (the other six are in
      `things.ts`), `sounds.ts` the sounds (Environment slider), `panel.ts` and
      `panel.css` the button and gauge, `card.ts` the card, `stands.ts` how he holds the rod
      in each place, `railing.ts` what moves.
    - *Reduced motion:* the camera, the button and the water stay calm.
    - *Test:* `node --test scripts/check-fishing.mjs` (`LOOK=1` prints times and odds).
- **Cooling Tunnel** (`?room=cooling`, `src/cooling.ts`): from the Reactor Room round to
  Hydroponics, 16×3: rings of curved concrete, two huge pipes (one steaming, one furred
  with frost), low mist, green light from the Reactor end.
  - *Landmark:* halfway, a heavy floor hatch in chains: "LOWER LEVELS. SEALED. DO NOT
    ASK." Something knocks on it now and then, only with the sound on.
  - *Furniture* (drawn in `src/coolingThings.ts`; placed and moved in `src/coolingLife.ts`).
    To use: the water recycler, "WATER CHIP ON ORDER. DELIVERY: 150 DAYS."; a block of ice,
    "DO NOT DEFROST"; a bear between the hot and the cold pipe, "ON AVERAGE, COMFORTABLE.";
    Glow-Colas frozen to the pipe; and the hatch, to knock on (it moves with the sound off
    too). Only to look at: the staff's lunch on the hot pipe, and the gauges.
  - *Random animations* (`idling` in `src/coolingLife.ts`), as in the Rail Tunnel: `steam`
    (a joint lets go), `blink` (the eye in the ice) and `party` (light round the hatch).
  - *Finish and sound:* Bolted flanges close the pipe ends beside the recycler. Frost,
    layered ice and shaded hardware distinguish the two temperatures. In `src/tunnelAudio.ts`
    the fan and pump fade with distance. Pressure rises with the gauges, metal ticks as it
    cools and the counter clicks both ways. Ice, bear and bottles respond to touch.
    The existing hatch effects stay separate.
  - *Keep clear:* the pipes start at gx 3.95, right after the recycler, which has to stay
    shallow or it hides the Hydroponics door; the arrival spots (`world/core/spots.ts`).
- **West Corridor** (`?room=west`, `src/corridor.ts`): from the Lobby to the offices, 12×3,
  long, narrow and low (its walls 200 px against the rooms' 280 and up), wide enough for
  two to pass. Tidy and official, but old.
  - *Landmark:* a long window down into the mine shaft far below: darkness, a few tiny
    warm lamps, a slow green glow coming up ("PLEASE DO NOT TAP THE GLASS").
  - Cream walls over a teal dado with the gold stripe between, two pipes along the top,
    dark green lino with a long worn teal runner. Everything stands against the back wall,
    from the offices' end: one big poster, a chained cupboard under a clock stopped at
    11:57, the window with a bench under it (two seats, `scene.addSeats`) and "PATIENCE
    THIS WAY" on the dado, the water cooler, and a cinema case. The way through, both
    doorways and the whole front edge stay clear. The furniture is drawn in
    `src/corridorThings.ts`.
  - *Chet's place:* the cinema case by the Lobby's end is kept for his film poster. It
    reads "NEXT ATTRACTION. STILL NEXT." until `public/posters/` has `poster-high-noon`,
    then shows it and opens it full size by itself. The random posters in other rooms
    could pick it too: keeping it out of them is still to do in `hangPoster`.
  - *Easter eggs:* "DO NOT OPEN. DAVE INSIDE." (knock, he answers) · his lunch is at 12:00,
    by a clock that never gets there · a bear in a hard hat rides the mine lift past the
    window every minute or so; tap the glass three times and he stops to see who it was.
    A late third tap brings him back up to the window. Dave's chained steel door has
    a recessed meal hatch with yesterday's plate on the ledge.
  - *Solo sound* (`src/corridorAudio.ts`). Knock for chains and a muffled reply.
    The glass answers once, then twice. The third tap brings the lift to a stop.
    Hear the shaft behind the glass, a sputtering tube, softer steps on the runner,
    the bench creaking and bubbles breaking over the cooler’s B-flat hum.
    The stopped clock stays silent. GFR keeps playing through both exits.
  - *Cooler* stays dim. Three reusable bubbles rise and flatten into rings every few
    seconds and whenever someone takes a drink.
  - *Light:* one long light on short chains, from a rail above the window, that stutters
    every few seconds, and a softer one at each end so he's always easy to see.
- **Pension Office** (`?room=pension`, `src/pension.ts`): 11×9, snug: a quiet, cosy old
  savings office, warm and a little sleepy. Its furniture is drawn in `src/pensionThings.ts`.
  - *Approved graphics, 23 December 2026.* Rolled leather chair arms overlap the seated
    player. Steam curls above the tea, dust drifts in the lamp and window light, and a
    reflection crosses the brass Vault sign. The suit hangs out from the wall. The rota
    stands on a triangular foot beside the register. The tear-off calendar deliberately
    stays on 23 October for the joke, independent of UTC.
  - *Sound, 23 December 2026.* Faint ventilation, softer steps on the runner and rug,
    bench and leather settling, tea, papers, hairpins and a latch. The false window
    powers down on the fifth correct note. No extra repeating cues. The softened
    clock tick, shelf tune and lock notes now follow Environment. Savings bell and
    GFR unchanged. Sound and shelf reveal approved.
  - *Landmark:* the brass seniority clock on the back wall: a tall walnut and brass case,
    a great dial of time served marked DAY 0 · 1x, DAY 3 · 1.5x, DAY 7 · 2x, DAY 14 · 2.5x,
    DAY 28 · 3x, its pendulum swinging slowly behind glass (a soft tick at each end with
    the sound on), and a plate: "PATIENCE IS PAID." Either side, walls of small numbered
    brass drawers (PERSONAL ACCOUNTS) right up against its case, each with a brass picture
    lamp on its crown, one drawer a little open with a bottle cap showing. The
    savings counter sits below the clock in the savings screen. Keep access to the
    counter and savings book clear where available.
  - *Floor:* worn herringbone wood under a long faded green runner, from the vault's door
    to the corridor.
  - *Walls:* dark wood panelling below, faded mustard wallpaper with a small atom pattern
    above (peeling here and there, neatly taped back), bare riveted steel where a panel is
    missing, the gold stripe between. A false window ("SCENIC VIEW · DO NOT OPEN") with a
    sunny landscape painted on it, lit from behind, its paint flaking to show a glowing
    green ruined skyline underneath.
  - *Light:* warm, from green-shaded wall lamps and a bank lamp on the writing desk; a
    warm light on the clock, and a soft one each over the bench and the armchairs.
  - *Somewhere to wait:* a green bench under the right drawers, its far end taken by a bear
    with a long white beard and ticket number 2; two old armchairs on a braided rug in the
    front right corner, with tea that is still warm. Sit on any of them. A plant, doing
    very well, by the corridor's door.
  - *Under the window:* a shelf with a radio, a jug, a gnome, a brick and a bottle. Each
    gives a note when dusted. In the order on the dusting rota (on the writing desk) the
    painting goes for a few seconds and shows the same view, some time later.
  - *Small things:* the birthday register and its one candle, where Doris checks her list; a
    calendar still at 23 October; drawer 1045, locked, and a box of bent hairpins (the
    third one does it); the open drawer's bottle cap; a hazard suit marked RETIREMENT WEAR.
    At Christmas (`src/season.ts`) a garland along the drawers, never on the clock.
  - *Kept clear:* the runner, the staff's stop on it, Doris's way to the desk, the front of
    the counter, and the tile centres between the armchairs, which he walks along.
  - *The way to the vault:* in the left wall, a thick square steel frame, bolted, and the
    vault's door in it: a heavy square slab, rivets round its face, a six-spoked wheel,
    an edge nearly as thick as a wall. It swings open as he comes up to it.
- **The Vault** (`?room=vault`, `src/vault.ts`): 16×12, its walls about a third taller
  than the other rooms' (390 px), so he feels small in there: the company's treasure room.
  Grand, silent and proud.
  - *Sound* (`src/vaultAudio.ts`, solo): faint electrical hum, steel footsteps with soft reflections and a bench creak.
    Opening each card gives the glass a distinct sound, from a low reactor note to a tube ping.
    The desk engages quietly. Only treasury events trigger the existing master-only gavel and coins.
    The retired case ticks once. Box 1957 unlatches and clicks shut six seconds later. A muffled squeak follows 3.5 seconds later on 15% of closures.
    The terminal responds to guesses and only sounds its moves and draws while the large screen is open.
    Stand still near Peace of Mind for three seconds to hear the lens focus. Sit for 30 seconds for two knocks.
    Stay seated four seconds longer for the reply. Each happens once per visit.
    New effects use Environment. GFR fades out inside and fades back in on exit, keeping its place.
  - *To use:* the treasury desk (`src/treasury.ts`), against the back wall, facing the way in: a steel desk with
    safe-deposit boxes, an auction dial, a gavel and a brass balance. It opens the page's
    screen for holdings, auctions and operations (`service('vault')`); when something goes
    through, the balance tips and coins ring.
  - *Landmark:* five tall glass display columns in a half circle round the seal, each on
    a steel base with a brass plate and something glowing inside, floating a little:
    POWER (a small reactor core in three rings), PROTECTION (a polished riveted shield),
    PEACE OF MIND (a large watching lens that slowly turns), PORTABLE POWER (a reactor in
    a suitcase, with a handle), THINKING MACHINES (vacuum tubes packed into the shape of
    a brain). Each opens its holding's card full size (`public/cards/<ticker>.webp`, fetched
    only then; not in `public/posters`, which `npm run posters` wipes).
  - *Furniture* (drawn in `src/vaultThings.ts`; few things, on purpose, and the front of the room
    left empty): the glass case of retired caps on the left wall, which says how many CAPS
    are retired, to the cap (`companyFeed`); a bench on the open
    side to sit and look across the seal.
  - *Easter eggs:* the old terminal (`src/vaultTerminal.ts`): guess the password in four
    tries, it says how many letters are right; open, it plays noughts and crosses with
    itself, always a draw, on its small screen too. It locks again when the page is reloaded.
    And box 1957 in the back wall, not quite shut: the bear lives there.
  - *Keep clear:* the way in along gy 6 and the staff's stop (10, 6.3).
  - *Floor:* big plates of dark polished steel, softly reflecting the columns, the company
    seal inlaid in brass at the centre (a rising sun with an orbit across it, and
    GLOWING FUTURES INC. · PATIENCE IS PAID round it). Brass lines join the
    five columns, and lead from the door to the seal.
  - *Walls:* dark teal steel, riveted, lined with banks of numbered safe-deposit boxes,
    big ones below a thick gold stripe and small ones above it rising into the dark, and a few welded patches, their seams burnt blue and straw.
    Each weld sits in a separate bank. Keep the suitcase inside the glass highlights,
    the two lines on the retired caps plate legible and the bear's face clear at phone size.
    The brass lids share the original outline. Keep the click shape and CRT alignment in sync with the art.
  - *Light:* dark, no warm lamps: gold spotlights from above, the columns' own glow, and
    a soft light that goes where he goes. Keep the beams behind the furniture and the
    column glows behind the exhibits so the lens and metal retain their contrast.
  - *The way in:* the bank door's frame, thick steel, bolted (its near side cut away low,
    like the room's front, so it never hides him).
- **Residential Wing** and everybody's own room (`src/homes/`), in the shared bunker only: the ordinary build has nothing of
  them. What they are and who decides what: `world/README.md`, Rooms of their own.
  - *The wing* (`?room=wing-1`, `wing.ts`): 20×3, eight doors, each with a number, a light and room for a name, the
    directory on the wall (`directory.ts`), and at the end the way to the next stretch, or the stores.
  - *A room* (`?room=home-1`, `room.ts`): 6×5, the broom cupboard with six pieces of furniture. `stands.ts` is one piece
    as it stands there: sorted among people (the bed in slices), something to sit or lie on, a light, a fish.
  - *The furniture* is drawn in code (`art.ts` with `model.ts`), all four sides of each. **A new piece is one entry in
    `PIECES` (`pieces.ts`) and its picture in `art.ts`.** Nothing of it needs the pack.
  - *Arranging* (`arrange.ts`), only in his own: drag with a mouse or a thumb, half a tile at a time. A thumb's piece hangs
    above it. Dropped on another piece the two change places if each fits where the other was. R turns, Delete puts away, Esc ends.
  - *The inventory* (`inventory.ts`; I, or its button in every room): cards four by four, sixteen a page, fish and furniture apart.
- **Dormitory** (`?room=dormitory`, `src/dormitory.ts`): the first test room, 10×10, kept
  as it was only until it's deleted. Everything that is only its own is in that file;
  deleting it and its entry in `src/rooms.ts` leaves the rest of the game working.

People other than the player are built in `src/cast.ts` from layers: body, outfit, head,
hair and accessories. Each layer adds shapes for the same ray tracer that draws the
player's head (`src/toon.ts`) and can paint onto a surface another layer made (the face
on the head, a dress on the torso, a scarf over the hair), so a new character is mostly a
new outfit, hair and accessories on the same body and head. Each is two sprites, the
body in a few poses and the head at several turns with eyes open and shut, rendered once
and kept.

### On a phone

`src/touch.ts` (the thumb), `src/screen.ts` (the page) and the end of `src/style.css`.
Two classes on `<html>` switch it all: `touch` (the last thing used was a finger) and
`small` (a phone, or a window 640 px wide or less). With a mouse and keys nothing changes.
- **Walking:** a thumb put down anywhere and dragged brings up a joystick under it. He
  goes that way, slower for a small drag and faster for a big one, and stops when it
  lifts; he slides along walls and round furniture, and into a doorway he's beside. It
  carries on from one room into the next.
- **Using things:** a short tap on something usable walks him there and uses it. What's in
  reach is also a round button, bottom right, with the prompt's first word (or the
  usable's own `verb`). A tap on bare floor does nothing.
- **The screen:** the room's name slides in for two seconds; the readings, the sound and
  the brightness are behind the Geiger button; whatever is opened to read fills the screen.
  Upright, about 6 tiles show across and he stands a little below the middle.

**Light:** every room's base light is lifted a quarter over its own colours (`LIFT` in
`src/BunkerScene.ts`). The BRIGHTNESS slider, beside the sound switch, brightens the whole
picture and is remembered on the device.

**Closer and further** (`src/touch.ts`): two fingers put down together pinch the view, from 0.6 to 1.7
times the usual, remembered on the device (`bunker-zoom`). The usual view upright is 6.1 tiles across.

**Edges and back:** a drag that starts within 24 px of either side of the screen doesn't walk him, because a phone's
browser takes it for "back" (`EDGE` in `src/touch.ts`). Inside the website, back from the first room asks before he leaves
the bunker, and back once more leaves (`lay` in `website/bunker-entrance.js`).

**Pictures are held once** (`src/spare.ts`): once the graphics card has a big picture (1 MB and up), the canvas it was
painted on is let go, and the array of its dots that Phaser makes of every canvas is never made. If something asks for a
picture that's gone, it's read back from the card. A canvas that will be painted again goes in `repainted`, or is made with
`fineTexture`. To undo all of it: `LET_GO = false`, then build again. `?spare=1` does it for one visit. The shared bunker
(`src/net/boot.ts`) doesn't use it yet.

**When the graphics are lost** (`src/relight.ts`): a phone can take the graphics card away from a page and give it back
empty. The game then starts again in the same room, and the page round it stays, with any screen that's open. After three
times in 90 seconds it stops, and the page says so.

**Sharp and fluid** (`src/sharp.ts`; phones only, everything else is drawn as it always was):
- The picture is drawn with up to two dots to each page px. Only the renderer knows: the
  camera, taps, tags and speech bubbles still count in page px.
- The lamps are added up once a frame in a small picture of the light, which everything lit
  then uses, with the same sums as Phaser's own lights. BRIGHTNESS is a last wash over the
  picture instead of a page filter.
- If frames stay slow for a while, the picture is drawn a step less sharp. If that doesn't
  help, it goes back and stays.
- The rooms next door are made in smaller pieces with a few free frames between them, and the
  glow round everything usable is drawn in advance. So a room's builder should `yield` often.
- The room shows as soon as the player's own sheet is there. The staff, the cat and Doris's walk are
  fetched after that (`src/later.ts`), and the staff drawn a piece at a time (`src/ready.ts`), then
  kept on a phone. The game loads the uniforms as WebP: after `tools/shift-suit.mjs`, run
  `node tools/web-sheets.mjs`. Someone walking by
  has a new glow drawn a few times a second, not every frame.
- `?speed` shows the numbers: frame rate, the game's own time, drawing size, lights, pictures
  in memory, and the slowest frames through and after the last door. START OVER clears them.
  `?sharp=1` draws at the old size (up to `?sharp=3`) and stops it changing by itself.

### Later, room by room

For when each room is personalised:
- **Posters:** they need a cosmetic pass when opened on a phone.

## Posters

The posters on the walls are our own published visuals: every `propaganda-*`,
`glowcola-*` and `poster-*` image. Each visit picks a different set at random, never the
same poster twice, a Glow-Cola poster by the left doorway, and where it can, each from
a different group. The Company Notice Board shows the newest one (in the Lobby, the newest that isn't a Glow-Cola advert). Stand in front of a poster and press E, or
click it, to read it full size. Esc or a click closes it.

To refresh them after posting new ones:

```bash
npm run posters                      # reads ~/Desktop/Glowing Futures Inc
npm run posters -- /path/to/folder   # or any other folder
```

This writes a small wall copy and a larger viewing copy of each poster (WebP) to
`public/posters/`, plus `manifest.json` (id, title, date, paths). The same command copies
the papers for The Daily Glow's newspaper box the same way into `public/news/`: every
`weather-*` (Doris's Wasteland Weather), `shift-report-*`, `report-*`, `notice-*`,
`memo-*`, `ceo-memo-*`, `investor-note-*` and `decommissioned-*` image and the Gazette
(`meme-gazette`); new ones with those names are picked up when it's run again. Those copies are
committed. The source folder is only read, never changed or committed. Without
`public/posters/`, the room falls back to code-drawn posters.

## Art

The real art is the PVGames Doomsday Tiles pack (itch.io), bought separately. It is not
in this repository and must never be committed or redistributed. To use it, unzip
`Doomsday Tiles Bunker.zip` into `bunker/assets/pvgames/`, so that the files end up in
`bunker/assets/pvgames/Doomsday Tiles Bunker/*.png`.

Without that folder the game still runs and draws simple placeholder shapes instead.
Only `npm run dev` loads the purchased pack. Restart it after installing the art.
Production builds and `npm run preview` use the placeholders even if the pack is
installed. The sculpted employee and creator use the project's own sprite sheets.
Keep the purchased source files out of `public/` and distribution archives.
A future release with licensed art needs a separate review of the permitted runtime files.

### Player

The optional `?player=pixel` character is our own art in the "round-head family" style. It lives in the
repo: `public/sprites/` (body sheet, hair sheet, `player.json`). It is drawn by

```bash
npm run sprites
```

from `tools/player-ref.mjs`, our reference figure (front, side and back) written out
pixel for pixel. Five views are drawn, head, hair and body turning together: front (S),
front-¾ (SE), side (E), back-¾ (NE) and back (N); the game flips them for SW, W and NW
and picks the view from the way he moves on screen. Each view has an idle with a blink
and a 4-frame walk. The figure is split into a body and a hair layer per hairdo, and
skin and hair colours are swapped at load time. He is drawn at a whole number of screen
pixels per art pixel (3× at a usual window size) so he stays crisp.

Hairdos (mop, buzz, quiff, bob, bun, spiky) are drawn in `tools/player-hairdos.mjs`.
Preview one with `?hair=quiff`, colours with `?hairColour=7a4a2a` and `?skin=c68a5e`,
every hairdo side by side with `?lineup`, or all 8 facings with `?facings`.

He isn't lit by the room's lights (they would blow out his flat colours). Instead the
lamps and the reactor near him tint him slightly, warmer and brighter on the side
facing them, and put a one-pixel rim of their colour on his lit edge; both fade with
distance. A small dark contact shadow sits under his feet.

### Pixel filter

Off by default now (the employee is smooth art like the room); `?px=2`…`?px=6` turns it on
at a block size and `?px=auto` sizes it to the pixel player, for testing. When it's on, the room is drawn through a pixel filter whose blocks are the size of his pixels (his
integer scale: 3 at 1440×900, 4 on bigger screens, down to 1 on a phone, where the filter then does nothing), so the smooth room
art and the pixel player share one grid. It follows the window as it resizes. He is drawn by a second,
unfiltered camera on top, snapped to the same grid; furniture in front of him is
redrawn over him through the same filter. The HUD and the poster overlay are HTML, so
they stay sharp.

### Dweller experiment (A/B)

A bobblehead "dweller" built from the PVGames Doomsday kit, to compare with our pixel
player. Nothing is replaced.

- `npm run dweller` packs him (`tools/dweller.mjs`, kit needed, output gitignored) with
  two head sizes: 1.3× and 1.8×. Per frame the head and hair are scaled up from the neck,
  found at a fixed place on the head per direction, so the head never jitters on the neck.
  In the views facing us (S, SE, SW) the kit's fringe is trimmed back into a pompadour,
  and there's a bottle-cap badge on the chest. The face is the kit's own, scaled with
  the head: the kit is drawn from so high up that its faces barely show (a hand-drawn
  pixel face on top was tried and dropped: with no face under it, it looked like a creature).
- At load the suit becomes a clean teal jumpsuit with gold trim and the hair turns
  glossy dark brown.
- He has a bouncy walk (up on every step, a squash as each foot lands), breathes, and now
  and then hops, looks around or stretches. When you come close he turns to watch you
  and says hello with a bubble.
- Keys `1` `2` `3` make every dweller emote (a hop and a bubble): radiation, surprise, love.
- `?compare=1`: our player, the 1.3× dweller and the 1.8× dweller side by side: front,
  walking SE, back.
- `?head=1.3` or `?head=1.8` puts that one in the room (the hybrid is there otherwise).
  `?as=dweller` lets you walk around as him.

He's lit by the room's lamps and goes through the room's pixel filter, like the furniture.

### Toon experiment (A/B)

A smooth, round-headed character in a cosy life-sim style, to fit the painted room
without a pixel filter: a big round head, dot eyes with a shine, blush, a small smile, a
teal jumpsuit with gold collar and trim, a belt, the bottle-cap badge and a dark
pompadour. `src/toon.ts` renders him at load with a tiny ray tracer: a dozen ellipsoids
with soft toon shading, seen from a little above like the room. The face, trim and badge
are painted onto the surfaces, so they turn with him. There are 5 views (S, SE, E, NE, N;
the rest mirrored; the side views cheat the face toward the camera), a 4-frame walk and a
blink. He shares the dweller's bounce, fidgets and emotes, and the room's lamps light him.

- `?compare=1` shows him second in each row, after our pixel player.
- `?as=toon` lets you walk around as him.

### The employee

The standard player wears the sculpted teal uniform with brass trim, the rounded
toon head and the relaxed eight-direction walk. The Lobby uses the finished deck
and lighting by default. Select **Create employee** or open `/creator.html` to
customise a hire. **Enter bunker** saves locally and returns to the Lobby.
The employee name reopens the editor. A saved choice follows this browser origin.
Use Export JSON to move a hire between ports or devices.

See [Employee art and implementation](EMPLOYEES.md) for the data format,
rendering path, regeneration steps and checks. Use `?stride` to see the standard
look without changing your save, or `?legacy` for the original Lobby and kit player (requires the local pack for the kit body).

### Earlier employee (`?legacy`)

The original player. The kit's painted body (attached arms, real folds) with the toon's head and
face (the packer's `hybrid` variant). The packer takes the kit body without its head and
softens the kit's heroic build into a compact, friendly one: squashed toward the feet
(0.7), shoulders and arms brought in toward the body's centre (0.87), the legs a little
slimmer and, in the side and diagonal views, pulled in more for a shorter stride. Every
factor is taken from fixed anchors (the feet row and centre, the hip row), so the feet
stay planted and the neck point it records for every frame doesn't jitter.

He wears the kit's one-piece coverall (its hood cut off). The game smooths its camouflage
away into a flat jumpsuit in the brand's deep teal (#12302c family), and colours gold a
trim mask the packer draws: a thick belt and a zip down the front, with a bottle-cap
badge on the chest. The game renders a toon head (`buildToonHead` in `src/toon.ts`: 5
views × smile, blink, grin) with a gold collar round its neck, so the big head can't hide
the collar, sizes it to the body, and puts it on that neck every frame. An adult 1950s
cut: a high hairline receding a little at the temples, a side part with a small wave
lifted off the forehead, short sides clear of the ears fading into the skin, and a tidy
short back. Dark thick-rimmed sunglasses with a glint (the eyes, two shines each, are
under them), bold brows, an open friendly grin, and a bigger grin on emotes.

He doesn't stand to attention: at rest his weight shifts slowly from foot to foot (a
small sway, the head leaning with it); walking, he takes short quick steps with a bounce
and a waddle. Emotes on 1 / 2 / 3.

`?player=pixel` puts him back by the reactor as a bystander, with our pixel player to
walk around; `?compare=1` shows him third in each row.

### PVGames characters (for later)

`tools/character.mjs` and `src/character.ts` pack and recolour a character from the
PVGames Doomsday Character Creator Kit 1, bought separately and never committed. They
are kept for the crawler enemies and are not used by the game yet. Unzip both parts
into `bunker/assets/pvgames/chars/` and run `npm run character`; the packed sheets go
to `assets/pvgames/chars/packed/`, which git ignores.
