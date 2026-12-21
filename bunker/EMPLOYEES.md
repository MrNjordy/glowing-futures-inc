# Employees and Lobby art

## Visual direction

Keep the round, expressive head and compact, volumetric uniform. At gameplay zoom, the silhouette, dark glasses, teal cloth, brass edging and badge should read before small details. Keep the boots grounded and the gaze steady as the shoulders swing. The default Swagger uses the relaxed walk. A rigid, evenly swinging gait made the earlier version look like a puppet.

The Lobby establishes the light and material reference. The inlaid floor ring centres the rug. Tight contact shadows ground fixtures, with softer shadows farther away and local colour around the lamps. Keep routes, signs and interactable objects readable. Deck shading in `src/polish.ts` uses fixed Lobby tile coordinates. Revisit these if moving furniture in `src/lobby.ts`.

## Runtime map

- `src/polish.ts` selects the visual defaults. Plain launch uses the active employee or the standard uniform. `?stride` shows the standard walk without reading the active hire. `?legacy` restores the original player and Lobby. The older `?studio`, `?optionC` and `?castPass` studies remain available. Compare with `?player=pixel`, `?as=toon` or `?compare=1` as needed.
- `src/main.ts` adds the editor link. `vite.config.ts` builds both HTML entries. `creator.html`, `src/creator.css` and `src/creator.ts` provide the intake form, preview and roster. Enter bunker saves and loads the Lobby. It does not restore a previous room position.
- `src/employeeData.ts` defines profile choices and types. `src/employee.ts` re-exports them and handles validation, scale, animation timing and material colours. `src/toon.ts` renders the head for the preview and game. `src/cast.ts` changes the painted eyes and cheeks on existing cast members. Those characters still have their own renderer.
- `src/dweller.ts` prepares the selected body texture and positions the head. `src/tailor.ts` registers directional frames and provides a procedural fallback. `src/stride-data.ts` stores baked neck anchors. Preserve direction order S, W, E, N, SW, NW, SE, NE. Each relaxed row has one standing pose and 24 walking frames at 152 × 184 pixels each.
- The editor tints individual frames. Phaser tints the whole selected material sheet once. Both call `paintSuit`. The red channel identifies the material, green controls brightness and blue carries highlights. Keep the palette and generator in sync. Walking styles currently change cadence and share the same poses.

## Multiple employees

### Headless simulation

Import `Simulation` and `TICKS_PER_SECOND` from `src/simulation.ts`. Each `step(frame)` advances one fixed tick. Supply validated room positions and interaction targets with unique opaque keys. Collect the optional completed event after every tick. Observer keys and private recall belong inside the world. Never broadcast them or serialize the simulation directly. Call `forget(key)` on expiry. This module has no clock, network or storage.

Run `node scripts/check-simulation.mjs` from `bunker/` for strict ES-only compilation, two visitors, private follow-ups, interrupted events and fixed-step replay. The browser still drives its own solo routines.

### Solo browser

The desk and walking actor both open `src/dorisChat.ts` with their own greeting. Its native dialog participates in the existing overlay check. The visitor and Doris pause movement during the conversation while staff routines continue. The dialog closes on room sleep, scene shutdown and parent service, navigation or rest messages. Keep the bubble fallback for browsers without modal dialog support.

`composeShot` in dorisChat.ts frames both actors above the lower panel. BunkerScene eases both cameras together and gives service panels priority. Check narrow and landscape views, the parent visual viewport with a keyboard, skipping a line, reduced motion and close during typing.

`src/dorisConversation.ts` holds one anonymous session per game. SocialLife returns the completed record and Community exposes it for one step. DorisView passes it along only when Doris is in the Lobby and free at completion. Keep staff meetings in the Lobby or update that check. Recheck cross-room recall, missed and interrupted exchanges, keyboard focus, panel interruption and delayed replies with `node scripts/check-employees.mjs` after building.

Doris has one route per game in `src/doris.ts`. The Lobby starts it once the walking sheet is available. RoomCrew ticks the route even outside the Lobby. `src/dorisView.ts` manages the walking actor and short staff greetings. `src/reception.ts` owns her desk poses, shift news and bell. Keep only one representation visible. Add destinations in errands() using through() for each connected doorway and clear waypoints on both sides. Recheck furniture and visitor approaches after room changes.

Run `node tools/doris.mjs` from bunker to bake both desk and walk sprites. The 19-column WebP holds 25 poses in each of eight directions in DIRS order. The sprite origin is 236/268 from the top. Keep the two generated assets together. Missing walk art leaves the desk functional.

Incidental traffic and deliberate interactions are separate. A passer-by waits briefly for a colleague or visitor. At an occupied rug junction staff can turn off early and steer around a stationary visitor. In narrow passages they resume the authored line, so brief overlap is possible. Active approaches, speech and closed doors retain priority. Someone returning to the junction alone can cover one extra 20-second duty. Retest the occupied rug at 30 and 60 Hz when changing paths.

Isotope follows a separate local circuit in `src/isotope.ts`. One cat clock runs per game, including while away. The Lobby loads the sheet once and owns the sprite. The file texture stays cached for subsequent visits. The cat wakes near visitors, hides for snapshots and is omitted in quiet mode. Check the rug, reception and vending area after furniture changes.

Call `preloadEmployee(scene, profile)` during preload for each additional resident. After loading, use `buildDweller(scene, 'hybrid', profile)` and pass the returned metadata to a new Dweller in that scene. Use validated, stable profiles for the lifetime of the scene. Each actor has its own movement and emotes. The default is still the active hire. Three colleagues start in the Lobby and travel through all nine connected rooms.

`src/shift.ts` defines the local staff. `src/travel.ts` joins stops through real door centres and lift locations, using hand-placed bends to clear furniture. Extend the tours when opening new rooms. `src/lobbyCrew.ts` keeps one Community per game and owns scene-specific sprites. Only the active scene advances time. Staff are hidden before neighbour snapshots. Floor changes use a timed transfer independent of the player’s ride. Staff wait for the player during an approach and pause while speaking. They yield to a player ahead without adding obstacles to the player’s path. Adjust the routes and fixture checks together when moving furniture. The crew uses two uniforms and three heads. Add `?quiet` for a comparison without them.

`src/community.ts` advances every routine once per active update, including off-screen colleagues. Pass a second constructor argument to tune need changes in simulated minutes per second (default 0.5). This leaves walking, speech and lifts in real time. At the Lobby hub each colleague weighs a job task, a break and a possible chat. Detours return to the same junction. Keep the role list, paired dialogue and travel indices aligned with the three cast members. Retest the clear paths to work, break and meeting points after furniture changes.

Run `node tools/isotope.mjs` from bunker to bake the original cat model with the employee ray tracer in `src/toon.ts`. Keep `public/sprites/isotope.png` with the code. The sheet has 16 columns of 96 × 88 frames, feet at y=65. Each of the five views (front through back, mirrored for left) has 8 idle, 12 walk, 2 sleep, 5 stretch and 5 grooming poses. Travel distance drives the gait. The shadow and glow are baked in. Check facing, the sheet edges and the production copy with the employee tests.

One pair can reserve the rug. An invitation expires after 15 seconds. Two three-second turns restore social connection and morale only on completion. Each participant then waits at least 45 seconds before another invitation. Player approaches, direct speech and door alerts cancel the exchange. Interrupted pairs wait 12 seconds and gain no credit.

Each Community owns one SocialLife in `src/social.ts`. Solo has one visitor per game session. Repeat conversations can prompt a greeting, with door, job and break lines taking priority. No identity lookup or storage. Room changes retain the session and reloading clears it.

The cast keys bea, len and kit identify the speakers in cast order. Plan once when both arrive. Only complete the event after six seconds. Each speaker retains eight recent events and independent opinions from −3 to +3. Friendship starts at +2 and rivalry at −2. Opinions and outstanding favours affect invitations. Bea covering the watch and Len returning the favour each restore up to 35 fulfilment for the colleague helped. One outstanding watch survives history eviction. Kit learns the story from a participant and retains the original event number and both parties alongside the teller. Keep structured events separate from the two display lines when adding stories.

`src/appearance.ts` keys the body and head separately by the traits that affect each image. Each scene holds one reference per key, including while asleep. The last scene shutdown frees the custom animations and textures. A unique uniform still needs a full sheet. Measure mobile memory before populating rooms.

## Save compatibility

The version 1 employee has a UUID, name, job and 21 integer trait indices. Append options to each list. Reordering entries changes existing saves. Migrate before adding required traits or changing meanings. Jobs are descriptive. The storage format is independent of the exported character format. Storage is specific to scheme, host and port. Save updates the current ID and selects it. Use New or Copy before making a second hire. JSON import validates the file and assigns a fresh ID. Export before changing browsers or clearing local data.

`src/roster.ts` reads the latest stored list before each save or removal. It shows valid employees and keeps unreadable entries, including unknown versions, in storage. The first successful edit stores the selected ID and all rows together in `gfi.employee.save.v2`. The old `gfi.employee.active.v1` and `gfi.employee.roster.v1` keys remain untouched and are read only when the new key is absent. Older app versions cannot see new edits. Reload old tabs before continuing. If a write fails, retry or export the unsaved hire. Copy each duplicate ID to a fresh record before editing. The ambiguous originals stay protected. A malformed save document blocks writes. Export any unsaved employee and back up the original stored value before attempting recovery.

## Regenerating original art

The default command reproduces the original 16-step Option C walk. The relaxed walk and four material sheets use 24 steps with a lower ankle lift. The six PNGs under `public/sprites` and neck data ship with the source. Only regenerate when changing geometry or animation. Run from the bunker directory with the existing Sharp dependency.

```sh
node tools/shift-suit.mjs
node tools/shift-suit.mjs --relaxed
for outfit in standard utility lab dress
do
  node tools/shift-suit.mjs --outfit="$outfit"
done
npm run build
```

Keep licensed PVGames files and local build output out of version control. The generator creates the uniforms procedurally. The older kit and room art retain their existing licence restrictions.

## Regression checks and next steps

From `bunker/`, run `npm run build` then `node --test scripts/check-employees.mjs`. This checks migration, failed writes, duplicate IDs, simulated multi-actor movement and texture lifetime, staff routes, scene handoff and interactions, the production bundle and byte-for-byte regeneration in a temporary directory. Half-hour simulations at 30 and 60 Hz check all pairs, cooldowns, needs, room visits, detours and the sequence of completed social events. Other tests compare completed and interrupted favours, bounded recall, source attribution and repeat visits. Mock scenes check speech order and interruptions. Verify actual speech placement separately. Use the same Sharp version as the project lockfile.

With Playwright Chromium installed, run `node scripts/check-game.mjs` for a headless check of the production build. It uses a fresh browser profile, intercepts requests locally and checks the Lobby, a saved employee, emotes, room crossings and touch movement. It does not test licensed room art or replace visual review.

Additional checks

1. Launch with and without a saved employee. Check the Lobby floor, lamp pools and shadows. Compare with `?legacy`.
2. Rotate eight ways, try short and broad builds, change skin and uniform, then walk. Look for collar gaps, foot sliding, mismatched hands and head wobble.
3. Save, reload, copy, export and import. Check that a malformed file leaves the previous employee intact. Verify the in-game link opens the chosen hire.
4. Walk through a doorway and back. Check scene reuse, emotes on 1–3, click movement and touch controls on a phone. Check that overlays cover the editor link.
5. Before populating rooms, check real texture reuse across doorways and memory after leaving a floor. Keep simulation state separate from cosmetic traits.
